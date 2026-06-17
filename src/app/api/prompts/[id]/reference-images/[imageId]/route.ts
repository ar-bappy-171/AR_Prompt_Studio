import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { unlink } from 'fs/promises';

// DELETE /api/prompts/[id]/reference-images/[imageId] — Delete a reference image
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const { id, imageId } = await params;

    // Verify the reference image exists and belongs to the prompt
    const referenceImage = await db.referenceImage.findUnique({
      where: { id: imageId },
    });

    if (!referenceImage) {
      return NextResponse.json(
        { error: 'Reference image not found' },
        { status: 404 }
      );
    }

    if (referenceImage.promptId !== id) {
      return NextResponse.json(
        { error: 'Reference image does not belong to this prompt' },
        { status: 403 }
      );
    }

    // Delete local file if storage type is local
    if (referenceImage.storageType === 'local') {
      try {
        const filePath = referenceImage.url.replace(
          '/api/files/images/',
          '/home/z/my-project/storage/images/'
        );
        await unlink(filePath);
      } catch {
        // Ignore file deletion errors (file might not exist on disk)
      }
    }

    // Delete the database record
    await db.referenceImage.delete({
      where: { id: imageId },
    });

    return NextResponse.json({ message: 'Reference image deleted successfully' });
  } catch (error) {
    console.error('Error deleting reference image:', error);
    return NextResponse.json(
      { error: 'Failed to delete reference image' },
      { status: 500 }
    );
  }
}
