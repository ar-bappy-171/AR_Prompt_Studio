import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/prompts/[id] — Get a single prompt with all relations
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const prompt = await db.prompt.findUnique({
      where: { id },
      include: {
        referenceImages: true,
        referenceVideos: true,
        generatedVideos: true,
        categoryRef: { select: { id: true, name: true, icon: true } },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    const result = {
      ...prompt,
      tags: prompt.tags.map((pt) => pt.tag),
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching prompt:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompt' },
      { status: 500 }
    );
  }
}

// PUT /api/prompts/[id] — Update a prompt
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.prompt.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      title,
      promptText,
      negativePrompt,
      style,
      category,
      status,
      tags,
      serialNumber,
      isFavorite,
      colorLabel,
      isHidden,
      thumbnailType,
      thumbnailMediaId,
      categoryId,
    } = body;

    // If tags are provided, update them
    if (tags && Array.isArray(tags)) {
      // Delete existing tag connections
      await db.promptTag.deleteMany({
        where: { promptId: id },
      });

      // Create new tag connections
      for (const tagName of tags) {
        const trimmedName = tagName.trim();
        if (!trimmedName) continue;

        const tag = await db.tag.upsert({
          where: { name: trimmedName },
          update: {},
          create: { name: trimmedName },
        });

        await db.promptTag.create({
          data: {
            promptId: id,
            tagId: tag.id,
          },
        });
      }
    }

    // Build update data
    const updateData: Record<string, unknown> = {
      ...(title !== undefined && { title }),
      ...(promptText !== undefined && { promptText }),
      ...(negativePrompt !== undefined && { negativePrompt }),
      ...(style !== undefined && { style }),
      ...(category !== undefined && { category }),
      ...(status !== undefined && { status }),
      ...(serialNumber !== undefined && { serialNumber: Number(serialNumber) }),
      ...(isFavorite !== undefined && { isFavorite: !!isFavorite }),
      ...(colorLabel !== undefined && { colorLabel }),
      ...(isHidden !== undefined && { isHidden: !!isHidden }),
      ...(thumbnailType !== undefined && { thumbnailType }),
      ...(thumbnailMediaId !== undefined && {
        thumbnailMediaId: thumbnailMediaId === null ? null : String(thumbnailMediaId),
      }),
    };

    // Handle categoryId changes: also sync the `category` string field
    if (categoryId !== undefined) {
      if (categoryId === null || categoryId === '') {
        // Detach from category
        updateData.categoryId = null;
        // Backward-compat: keep existing `category` string OR reset to 'general'
        if (category === undefined) {
          updateData.category = 'general';
        }
      } else {
        // Verify the category exists
        const cat = await db.category.findUnique({
          where: { id: categoryId },
          select: { id: true, name: true },
        });
        if (!cat) {
          return NextResponse.json(
            { error: 'Referenced categoryId not found' },
            { status: 400 }
          );
        }
        updateData.categoryId = cat.id;
        // Sync the denormalized category label to the new category name
        if (category === undefined) {
          updateData.category = cat.name;
        }
      }
    }

    const prompt = await db.prompt.update({
      where: { id },
      data: updateData,
      include: {
        referenceImages: true,
        referenceVideos: true,
        generatedVideos: true,
        categoryRef: { select: { id: true, name: true, icon: true } },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    const result = {
      ...prompt,
      tags: prompt.tags.map((pt) => pt.tag),
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating prompt:', error);
    return NextResponse.json(
      { error: 'Failed to update prompt' },
      { status: 500 }
    );
  }
}

// DELETE /api/prompts/[id] — Delete a prompt and all its relations
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.prompt.findUnique({
      where: { id },
      include: {
        referenceImages: true,
        referenceVideos: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    // Delete local files for reference images
    for (const img of existing.referenceImages) {
      if (img.storageType === 'local') {
        try {
          const fs = await import('fs/promises');
          const filePath = img.url.replace('/api/files/images/', '/home/z/my-project/storage/images/');
          await fs.unlink(filePath).catch(() => {});
        } catch {
          // Ignore file deletion errors
        }
      }
    }

    // Delete local files for reference videos
    for (const vid of existing.referenceVideos) {
      if (vid.storageType === 'local') {
        try {
          const fs = await import('fs/promises');
          const filePath = vid.url.replace('/api/files/videos/', '/home/z/my-project/storage/videos/');
          await fs.unlink(filePath).catch(() => {});
        } catch {
          // Ignore file deletion errors
        }
      }
    }

    // Cascade delete will handle related records
    await db.prompt.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Prompt deleted successfully' });
  } catch (error) {
    console.error('Error deleting prompt:', error);
    return NextResponse.json(
      { error: 'Failed to delete prompt' },
      { status: 500 }
    );
  }
}
