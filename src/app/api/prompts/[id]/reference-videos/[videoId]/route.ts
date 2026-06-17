import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { unlink } from 'fs/promises';

// DELETE /api/prompts/[id]/reference-videos/[videoId] — Delete a reference video
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; videoId: string }> }
) {
  try {
    const { id, videoId } = await params;

    // Verify the reference video exists and belongs to the prompt
    const referenceVideo = await db.referenceVideo.findUnique({
      where: { id: videoId },
    });

    if (!referenceVideo) {
      return NextResponse.json(
        { error: 'Reference video not found' },
        { status: 404 }
      );
    }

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
