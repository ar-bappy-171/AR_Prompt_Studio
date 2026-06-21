import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import {
  classifyVideoUrl,
  urlHostname,
} from '@/lib/video-platform';
import type { VideoPlatform } from '@/lib/types';

// POST /api/upload/video — Add a reference video to a prompt.
//
// Accepts multipart/form-data with:
//   - promptId: string (required)
//   - storageType: 'local' | 'external' (required)
//   - file: File (required when storageType === 'local')
//   - externalUrl: string (required when storageType === 'external')
//   - platform: 'auto' | 'youtube' | 'vimeo' | 'direct' (optional, external only)
//
// For 'local': the file is saved to /storage/videos/<uuid>.<ext>, platform='direct',
// and served via /api/files/videos/<filename>.
// For 'external': the URL is classified automatically (when platform='auto') or
// forced to the requested platform. Any URL is accepted:
//   - YouTube / Vimeo → embedded inline in the player
//   - direct (.mp4/.webm/...) → played natively
//   - any other web page → stored as 'link', embedded in a sandboxed iframe with
//     an "Open original page" fallback
//
// Returns the created ReferenceVideo record (HTTP 201).
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string | null) || 'local';

    if (!promptId) {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 }
      );
    }

    // Verify the prompt exists
    const prompt = await db.prompt.findUnique({ where: { id: promptId } });
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    let url: string;
    let fileName: string;
    let fileSize = 0;
    let platform: VideoPlatform;
    let resolvedStorageType: 'local' | 'external';

    if (storageType === 'external') {
      const externalUrl = (formData.get('externalUrl') as string | null)?.trim();
      if (!externalUrl) {
        return NextResponse.json(
          { error: 'externalUrl is required for external storage' },
          { status: 400 }
        );
      }

      // Basic URL validation
      try {
        new URL(externalUrl);
      } catch {
        return NextResponse.json(
          { error: 'Invalid URL' },
          { status: 400 }
        );
      }

      const requestedPlatform = (formData.get('platform') as string | null) || 'auto';

      // Resolve the final platform:
      // - 'auto' → classify the URL (youtube / vimeo / direct / link)
      // - explicit 'youtube'/'vimeo'/'direct' → honor it, but still normalize
      //   using the classifier when the URL clearly matches a different platform
      //   (e.g. user picks "direct" but pastes a YouTube link — trust the URL).
      if (requestedPlatform === 'auto') {
        platform = classifyVideoUrl(externalUrl);
      } else {
        const detected = classifyVideoUrl(externalUrl);
        // Trust explicit YouTube/Vimeo detections over the user's manual choice,
        // because a YouTube link cannot be played as a "direct" file.
        if (detected === 'youtube' || detected === 'vimeo') {
          platform = detected;
        } else {
          platform = requestedPlatform as VideoPlatform;
        }
      }

      url = externalUrl;
      fileName = urlHostname(externalUrl);
      resolvedStorageType = 'external';
    } else {
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json(
          { error: 'file is required for local storage' },
          { status: 400 }
        );
      }

      const ext = path.extname(file.name).toLowerCase() || '.mp4';
      const savedName = `${randomUUID()}${ext}`;
      const storageDir = '/home/z/my-project/storage/videos';
      const filePath = path.join(storageDir, savedName);

      // Ensure the storage directory exists
      await mkdir(storageDir, { recursive: true });

      const bytes = await file.arrayBuffer();
      await writeFile(filePath, Buffer.from(bytes));

      fileSize = file.size;
      url = `/api/files/videos/${savedName}`;
      fileName = file.name;
      platform = 'direct';
      resolvedStorageType = 'local';
    }

    const referenceVideo = await db.referenceVideo.create({
      data: {
        promptId,
        url,
        storageType: resolvedStorageType,
        platform,
        fileName,
        fileSize,
        duration: 0,
      },
    });

    return NextResponse.json(referenceVideo, { status: 201 });
  } catch (error) {
    console.error('Error uploading reference video:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
