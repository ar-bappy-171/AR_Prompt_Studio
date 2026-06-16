import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/import-export — Export all data as JSON
export async function GET() {
  try {
    const prompts = await db.prompt.findMany({
      orderBy: { serialNumber: 'asc' },
      include: {
        referenceImages: true,
        referenceVideos: true,
        generatedVideos: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    const exportedPrompts = prompts.map((prompt) => ({
      serialNumber: prompt.serialNumber,
      title: prompt.title,
      promptText: prompt.promptText,
      negativePrompt: prompt.negativePrompt,
      style: prompt.style,
      category: prompt.category,
      status: prompt.status,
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
      version: '1.0',
      exportedAt: new Date().toISOString(),
      prompts: exportedPrompts,
    };

    return NextResponse.json(exportData);
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}

// POST /api/import-export — Import data from JSON
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { version, prompts } = body;

    if (!version || !Array.isArray(prompts)) {
      return NextResponse.json(
        { error: 'Invalid import format: version and prompts array are required' },
        { status: 400 }
      );
    }

    // Get existing max serialNumber to handle duplicates
    const maxResult = await db.prompt.aggregate({
      _max: {
        serialNumber: true,
      },
    });
    let nextSerialNumber = (maxResult._max.serialNumber ?? 0) + 1;

    // Track which serialNumbers are already in use in the DB
    const existingSerials = new Set(
      (await db.prompt.findMany({
        select: { serialNumber: true },
      })).map((p) => p.serialNumber)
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

      // Create the prompt
      const prompt = await db.prompt.create({
        data: {
          serialNumber: assignedSerial,
          title: promptData.title,
          promptText: promptData.promptText,
          negativePrompt: promptData.negativePrompt || '',
          style: promptData.style || 'cinematic',
          category: promptData.category || 'general',
          status: promptData.status || 'draft',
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
    });
  } catch (error) {
    console.error('Error importing data:', error);
    return NextResponse.json(
      { error: 'Failed to import data' },
      { status: 500 }
    );
  }
}
