import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/import-export — Export all data as JSON (v1.1)
// Includes categories array + per-prompt isFavorite/colorLabel/categoryName
export async function GET() {
  try {
    const [categories, prompts] = await Promise.all([
      db.category.findMany({
        orderBy: { name: 'asc' },
        include: {
          parent: { select: { name: true } },
        },
      }),
      db.prompt.findMany({
        orderBy: { serialNumber: 'asc' },
        include: {
          referenceImages: true,
          referenceVideos: true,
          generatedVideos: true,
          categoryRef: { select: { id: true, name: true } },
          tags: {
            include: {
              tag: true,
            },
          },
        },
      }),
    ]);

    // Build id -> name map for categories (so prompts can reference parentName)
    const categoryIdToName = new Map<string, string>();
    for (const c of categories) {
      categoryIdToName.set(c.id, c.name);
    }

    const exportedCategories = categories.map((c) => ({
      name: c.name,
      icon: c.icon,
      parentName: c.parent?.name ?? null,
    }));

    const exportedPrompts = prompts.map((prompt) => ({
      serialNumber: prompt.serialNumber,
      title: prompt.title,
      promptText: prompt.promptText,
      negativePrompt: prompt.negativePrompt,
      style: prompt.style,
      categoryName: prompt.categoryRef?.name ?? prompt.category ?? null,
      status: prompt.status,
      isFavorite: prompt.isFavorite,
      colorLabel: prompt.colorLabel,
      isHidden: prompt.isHidden,
      thumbnailType: prompt.thumbnailType,
      thumbnailMediaId: prompt.thumbnailMediaId,
      tags: prompt.tags.map((pt) => pt.tag.name),
      referenceImages: prompt.referenceImages.map((img) => ({
        url: img.url,
        storageType: img.storageType,
        fileName: img.fileName,
        fileSize: img.fileSize,
        width: img.width,
        height: img.height,
      })),
      referenceVideos: prompt.referenceVideos.map((vid) => ({
        url: vid.url,
        storageType: vid.storageType,
        platform: vid.platform,
        fileName: vid.fileName,
        fileSize: vid.fileSize,
        duration: vid.duration,
      })),
      generatedVideos: prompt.generatedVideos.map((gv) => ({
        url: gv.url,
        fileName: gv.fileName,
        fileSize: gv.fileSize,
        status: gv.status,
      })),
      createdAt: prompt.createdAt.toISOString(),
      updatedAt: prompt.updatedAt.toISOString(),
    }));

    const exportData = {
      version: '1.3',
      exportedAt: new Date().toISOString(),
      categories: exportedCategories,
      prompts: exportedPrompts,
    };

    // Silence unused var (kept for reference / future use)
    void categoryIdToName;

    return NextResponse.json(exportData);
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}

// POST /api/import-export — Import data from JSON (v1.1)
// 1. Upsert categories by name (resolving parentId from parentName)
// 2. Import prompts (resolving categoryId from categoryName)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { version, categories, prompts } = body;

    // Allow both v1.0 (no categories array) and v1.1
    if (!version) {
      return NextResponse.json(
        { error: 'Invalid import format: version is required' },
        { status: 400 }
      );
    }
    if (!Array.isArray(prompts)) {
      return NextResponse.json(
        { error: 'Invalid import format: prompts array is required' },
        { status: 400 }
      );
    }

    // ----- 1. Import categories -----
    let categoriesCount = 0;
    const nameToId = new Map<string, string>();

    const categoryList: Array<{
      name: string;
      icon?: string;
      parentName?: string | null;
    }> = Array.isArray(categories) ? categories : [];

    // Two-pass import: top-level first (parentName === null), then children.
    // Repeat until no progress is made (handles arbitrary nesting depth).
    const pending = [...categoryList];
    let progressMade = true;
    while (pending.length > 0 && progressMade) {
      progressMade = false;
      for (let i = pending.length - 1; i >= 0; i--) {
        const c = pending[i];
        const name = typeof c.name === 'string' ? c.name.trim() : '';
        if (!name) {
          pending.splice(i, 1);
          continue;
        }
        const parentName =
          typeof c.parentName === 'string' && c.parentName.trim()
            ? c.parentName.trim()
            : null;

        // If parent is required but not yet imported, defer
        if (parentName && !nameToId.has(parentName)) {
          continue;
        }

        const parentId = parentName ? nameToId.get(parentName) ?? null : null;
        const icon =
          typeof c.icon === 'string' && c.icon.trim() ? c.icon.trim() : '📂';

        const upserted = await db.category.upsert({
          where: { name },
          update: {
            icon,
            ...(parentId !== null ? { parentId } : {}),
          },
          create: {
            name,
            icon,
            ...(parentId !== null ? { parentId } : {}),
          },
        });
        nameToId.set(name, upserted.id);
        pending.splice(i, 1);
        progressMade = true;
        categoriesCount++;
      }
    }

    // Any leftover could not be resolved (missing parent); skip silently.

    // ----- 2. Import prompts -----
    // Get existing max serialNumber to handle duplicates
    const maxResult = await db.prompt.aggregate({
      _max: {
        serialNumber: true,
      },
    });
    let nextSerialNumber = (maxResult._max.serialNumber ?? 0) + 1;

    // Track which serialNumbers are already in use in the DB
    const existingSerials = new Set(
      (
        await db.prompt.findMany({
          select: { serialNumber: true },
        })
      ).map((p) => p.serialNumber)
    );

    let importedCount = 0;

    for (const promptData of prompts) {
      if (!promptData.title || !promptData.promptText) {
        continue; // Skip invalid entries
      }

      // Determine serialNumber: if the provided one conflicts, reassign
      let assignedSerial: number;
      if (
        promptData.serialNumber !== undefined &&
        !existingSerials.has(Number(promptData.serialNumber))
      ) {
        assignedSerial = Number(promptData.serialNumber);
      } else {
        assignedSerial = nextSerialNumber++;
      }
      existingSerials.add(assignedSerial);

      // Handle tags: upsert them
      const tagConnections: { tagId: string }[] = [];
      if (promptData.tags && Array.isArray(promptData.tags)) {
        for (const tagName of promptData.tags) {
          const trimmedName = String(tagName).trim();
          if (!trimmedName) continue;

          const tag = await db.tag.upsert({
            where: { name: trimmedName },
            update: {},
            create: { name: trimmedName },
          });
          tagConnections.push({ tagId: tag.id });
        }
      }

      // Resolve categoryId from categoryName (or `category` field for v1.0)
      const categoryName =
        typeof promptData.categoryName === 'string'
          ? promptData.categoryName.trim()
          : typeof promptData.category === 'string'
          ? promptData.category.trim()
          : '';

      const categoryId = categoryName ? nameToId.get(categoryName) ?? null : null;
      const categoryLabel = categoryName || promptData.category || 'general';

      // Handle isFavorite / colorLabel defaults
      const isFavorite =
        typeof promptData.isFavorite === 'boolean' ? promptData.isFavorite : false;
      const colorLabel =
        typeof promptData.colorLabel === 'string' ? promptData.colorLabel : 'none';
      const isHidden =
        typeof promptData.isHidden === 'boolean' ? promptData.isHidden : false;
      const thumbnailType =
        typeof promptData.thumbnailType === 'string' ? promptData.thumbnailType : 'auto';
      const thumbnailMediaId =
        typeof promptData.thumbnailMediaId === 'string' && promptData.thumbnailMediaId
          ? promptData.thumbnailMediaId
          : null;

      // Create the prompt
      const prompt = await db.prompt.create({
        data: {
          serialNumber: assignedSerial,
          title: promptData.title,
          promptText: promptData.promptText,
          negativePrompt: promptData.negativePrompt || '',
          style: promptData.style || 'cinematic',
          category: categoryLabel,
          status: promptData.status || 'draft',
          isFavorite,
          colorLabel,
          isHidden,
          thumbnailType,
          thumbnailMediaId,
          ...(categoryId
            ? { categoryRef: { connect: { id: categoryId } } }
            : {}),
          tags: {
            create: tagConnections.map((tc) => ({
              tagId: tc.tagId,
            })),
          },
        },
      });

      // Create reference images
      if (promptData.referenceImages && Array.isArray(promptData.referenceImages)) {
        for (const img of promptData.referenceImages) {
          await db.referenceImage.create({
            data: {
              promptId: prompt.id,
              url: img.url || '',
              storageType: img.storageType || 'external',
              fileName: img.fileName || 'unknown',
              fileSize: img.fileSize || 0,
              width: img.width || 0,
              height: img.height || 0,
            },
          });
        }
      }

      // Create reference videos
      if (promptData.referenceVideos && Array.isArray(promptData.referenceVideos)) {
        for (const vid of promptData.referenceVideos) {
          await db.referenceVideo.create({
            data: {
              promptId: prompt.id,
              url: vid.url || '',
              storageType: vid.storageType || 'external',
              platform: typeof vid.platform === 'string' ? vid.platform : 'direct',
              fileName: vid.fileName || 'unknown',
              fileSize: vid.fileSize || 0,
              duration: vid.duration || 0,
            },
          });
        }
      }

      // Create generated videos
      if (promptData.generatedVideos && Array.isArray(promptData.generatedVideos)) {
        for (const gv of promptData.generatedVideos) {
          await db.generatedVideo.create({
            data: {
              promptId: prompt.id,
              url: gv.url || '',
              fileName: gv.fileName || 'unknown',
              fileSize: gv.fileSize || 0,
              status: gv.status || 'pending',
            },
          });
        }
      }

      importedCount++;
    }

    return NextResponse.json({
      message: 'Import completed successfully',
      importedCount,
      categoriesCount,
    });
  } catch (error) {
    console.error('Error importing data:', error);
    return NextResponse.json(
      { error: 'Failed to import data' },
      { status: 500 }
    );
  }
}
