import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { classifyVideoUrl, extractYouTubeId, extractVimeoId, urlHostname } from '@/lib/video-platform';

// POST /api/upload/video
// Accepts FormData:
//   promptId     — required
//   storageType  — 'local' | 'external'
//   externalUrl  — required if storageType === 'external' (ANY URL accepted)
//   file         — required if storageType === 'local'
//   platform     — 'auto' | 'youtube' | 'vimeo' | 'direct' (optional override)
//
// For external URLs we accept ANY URL and auto-classify it:
//   - YouTube link     → platform 'youtube', canonical URL stored
//   - Vimeo link       → platform 'vimeo', canonical URL stored
//   - Direct video file (.mp4/.webm/...) → platform 'direct'
//   - Anything else    → platform 'link' (a web page we'll try to embed / link to)
// Per the product spec: "save every possible url to store reference by any means".
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string) || 'local';
    const externalUrl = (formData.get('externalUrl') as string) || '';
    const file = formData.get('file') as File | null;
    const platformChoice = (formData.get('platform') as string) || 'auto';

    if (!promptId) {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 }
      );
    }

    const prompt = await db.prompt.findUnique({ where: { id: promptId } });
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt not found' }, { status: 404 });
    }

    let url: string;
    let fileName: string;
    let fileSize = 0;
    let resolvedStorageType: 'local' | 'external';
    let platform: string;

    if (storageType === 'external') {
      if (!externalUrl.trim()) {
        return NextResponse.json(
          { error: 'URL is required' },
          { status: 400 }
        );
      }
      let normalized = externalUrl.trim();
      if (!/^https?:\/\//i.test(normalized)) {
        normalized = 'https://' + normalized;
      }

      // Determine platform: explicit override or auto-classify
      if (platformChoice === 'youtube' || platformChoice === 'vimeo' || platformChoice === 'direct') {
        platform = platformChoice;
      } else {
        platform = classifyVideoUrl(normalized);
      }

      // Canonicalize known platforms
      if (platform === 'youtube') {
        const ytId = extractYouTubeId(normalized);
        if (ytId) {
          url = `https://www.youtube.com/watch?v=${ytId}`;
          fileName = `YouTube · ${ytId}`;
        } else {
          // User forced YouTube but URL didn't match — store raw, treat as link
          url = normalized;
          fileName = `YouTube · ${urlHostname(normalized)}`;
        }
      } else if (platform === 'vimeo') {
        const vId = extractVimeoId(normalized);
        if (vId) {
          url = `https://vimeo.com/${vId}`;
          fileName = `Vimeo · ${vId}`;
        } else {
          url = normalized;
          fileName = `Vimeo · ${urlHostname(normalized)}`;
        }
      } else if (platform === 'direct') {
        url = normalized;
        const seg = normalized.split('/').filter(Boolean).pop() || 'video';
        fileName = decodeURIComponent(seg).split('?')[0].slice(0, 60) || 'video';
      } else {
        // 'link' — arbitrary web page. Always accepted.
        url = normalized;
        fileName = urlHostname(normalized);
      }
      resolvedStorageType = 'external';
    } else {
      // Local file upload
      if (!file) {
        return NextResponse.json(
          { error: 'File is required for local upload' },
          { status: 400 }
        );
      }
      fileSize = file.size;
      const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
      const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : 'mp4';
      const uuid = randomUUID();
      fileName = file.name;
      const dir = path.join(process.cwd(), 'storage', 'videos');
      const filePath = path.join(dir, `${uuid}.${safeExt}`);

      try {
        await mkdir(dir, { recursive: true });
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);
      } catch (fsErr) {
        console.error('Local video upload failed (read-only fs?):', fsErr);
        return NextResponse.json(
          {
            error:
              'Local file upload is not supported on this server (read-only filesystem). Please use a URL instead.',
          },
          { status: 500 }
        );
      }
      url = `/api/files/videos/${uuid}.${safeExt}`;
      resolvedStorageType = 'local';
      platform = 'direct';
    }

    const video = await db.referenceVideo.create({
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

    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    console.error('Error uploading video:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
