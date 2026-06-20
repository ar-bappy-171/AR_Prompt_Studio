import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { unlink } from 'fs/promises';

// DELETE /api/prompts/[id]/reference-images/[imageId] — Delete a reference image
//
// This endpoint is IDEMPOTENT: if the reference image has already been deleted
// (e.g. the user double-clicked the delete button and the second request arrives
// after the first one completed), we return 200 instead of 404. This matches the
// REST semantics for DELETE and prevents spurious error toasts in the UI.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const { id, imageId } = await params;

    // Look up the reference image
    const referenceImage = await db.referenceImage.findUnique({
      where: { id: imageId },
    });

    // Idempotent: if it's already gone, that's still a success.
    if (!referenceImage) {
      return NextResponse.json({ message: 'Reference image already deleted' });
    }

    // Guard: make sure it belongs to the prompt in the URL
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
