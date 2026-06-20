import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { unlink } from 'fs/promises';

// DELETE /api/prompts/[id]/reference-videos/[videoId] — Delete a reference video
//
// This endpoint is IDEMPOTENT: if the reference video has already been deleted
// (e.g. the user double-clicked the delete button and the second request arrives
// after the first one completed), we return 200 instead of 404. This matches the
// REST semantics for DELETE and prevents spurious error toasts in the UI.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; videoId: string }> }
) {
  try {
    const { id, videoId } = await params;

    // Look up the reference video
    const referenceVideo = await db.referenceVideo.findUnique({
      where: { id: videoId },
    });

    // Idempotent: if it's already gone, that's still a success.
    if (!referenceVideo) {
      return NextResponse.json({ message: 'Reference video already deleted' });
    }

    // Guard: make sure it belongs to the prompt in the URL
    if (referenceVideo.promptId !== id) {
      return NextResponse.json(
        { error: 'Reference video does not belong to this prompt' },
        { status: 403 }
      );
    }

    // Delete local file if storage type is local
    if (referenceVideo.storageType === 'local') {
      try {
        const filePath = referenceVideo.url.replace(
          '/api/files/videos/',
          '/home/z/my-project/storage/videos/'
        );
        await unlink(filePath);
      } catch {
        // Ignore file deletion errors (file might not exist on disk)
      }
    }

    // Delete the database record
    await db.referenceVideo.delete({
      where: { id: videoId },
    });

    return NextResponse.json({ message: 'Reference video deleted successfully' });
  } catch (error) {
    console.error('Error deleting reference video:', error);
    return NextResponse.json(
      { error: 'Failed to delete reference video' },
      { status: 500 }
    );
  }
}
