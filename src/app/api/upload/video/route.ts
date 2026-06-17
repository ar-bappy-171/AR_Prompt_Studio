import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const STORAGE_DIR = '/home/z/my-project/storage/videos';

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-matroska',
]);

const EXT_BY_TYPE: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
  'video/x-matroska': 'mkv',
};

type VideoPlatform = 'direct' | 'youtube' | 'vimeo';

// Extract YouTube video ID from various URL formats
function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

// Extract Vimeo video ID from various URL formats
function extractVimeoId(url: string): string | null {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /vimeo\.com\/video\/(\d+)/,
    /player\.vimeo\.com\/video\/(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

// Detect platform from a URL
function detectPlatform(url: string): { platform: VideoPlatform; videoId: string | null } {
  const youTubeId = extractYouTubeId(url);
  if (youTubeId) {
    return { platform: 'youtube', videoId: youTubeId };
  }
  const vimeoId = extractVimeoId(url);
  if (vimeoId) {
    return { platform: 'vimeo', videoId: vimeoId };
  }
  return { platform: 'direct', videoId: null };
}

// Build the canonical embed/storage URL for each platform
function buildPlatformUrl(platform: VideoPlatform, videoId: string | null, rawUrl: string): string {
  if (platform === 'youtube' && videoId) {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
  if (platform === 'vimeo' && videoId) {
    return `https://vimeo.com/${videoId}`;
  }
  return rawUrl;
}

// Build a friendly file name for external platforms
function buildPlatformFileName(platform: VideoPlatform, videoId: string | null, rawUrl: string): string {
  if (platform === 'youtube' && videoId) {
    return `YouTube · ${videoId}`;
  }
  if (platform === 'vimeo' && videoId) {
    return `Vimeo · ${videoId}`;
  }
  return rawUrl.split('/').pop()?.split('?')[0] || 'external-video';
}

// POST /api/upload/video — Upload a reference video (local file or external URL with platform detection)
// Form data:
//   - promptId: string (required)
//   - storageType: 'local' | 'external'
//   - file: File (when storageType=local)
//   - externalUrl: string (when storageType=external)
//   - platform: 'auto' | 'direct' | 'youtube' | 'vimeo' (optional, defaults to 'auto' for external)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string) || 'local';
    const requestedPlatform = (formData.get('platform') as string) || 'auto';

    if (!promptId) {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 }
      );
    }

    // Verify prompt exists
    const prompt = await db.prompt.findUnique({
      where: { id: promptId },
      select: { id: true },
    });
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    let url = '';
    let fileName = '';
    let fileSize = 0;
    let platform: VideoPlatform = 'direct';

    if (storageType === 'external') {
      const externalUrl = (formData.get('externalUrl') as string) || '';
      if (!externalUrl.trim()) {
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

      // Determine platform: explicit choice wins over auto-detect
      if (requestedPlatform === 'youtube' || requestedPlatform === 'vimeo' || requestedPlatform === 'direct') {
        const detected = detectPlatform(externalUrl);
        // If user explicitly picked a platform, trust them but still extract id
        platform = requestedPlatform as VideoPlatform;
        // For explicit youtube/vimeo, extract the video id from the URL
        if (platform === 'youtube') {
          const id = extractYouTubeId(externalUrl);
          if (!id) {
            return NextResponse.json(
              { error: 'Could not extract YouTube video ID from the URL. Please paste a valid YouTube link.' },
              { status: 400 }
            );
          }
          url = buildPlatformUrl('youtube', id, externalUrl);
          fileName = buildPlatformFileName('youtube', id, externalUrl);
        } else if (platform === 'vimeo') {
          const id = extractVimeoId(externalUrl);
          if (!id) {
            return NextResponse.json(
              { error: 'Could not extract Vimeo video ID from the URL. Please paste a valid Vimeo link.' },
              { status: 400 }
            );
          }
          url = buildPlatformUrl('vimeo', id, externalUrl);
          fileName = buildPlatformFileName('vimeo', id, externalUrl);
        } else {
          // explicit direct
          url = externalUrl.trim();
          fileName = buildPlatformFileName('direct', null, externalUrl);
        }
        // suppress unused warning
        void detected;
      } else {
        // auto-detect
        const detected = detectPlatform(externalUrl);
        platform = detected.platform;
        url = buildPlatformUrl(platform, detected.videoId, externalUrl);
        fileName = buildPlatformFileName(platform, detected.videoId, externalUrl);
      }
    } else {
      // Local upload — always direct
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json(
          { error: 'file is required for local storage' },
          { status: 400 }
        );
      }

      if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported video type: ${file.type}. Supported: mp4, webm, mov, ogg, mkv` },
          { status: 400 }
        );
      }

      const ext = EXT_BY_TYPE[file.type] || 'mp4';
      const uniqueName = `${randomUUID()}.${ext}`;
      const filePath = path.join(STORAGE_DIR, uniqueName);

      // Ensure storage dir exists
      await mkdir(STORAGE_DIR, { recursive: true });

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filePath, buffer);

      url = `/api/files/videos/${uniqueName}`;
      fileName = file.name || uniqueName;
      fileSize = file.size;
      platform = 'direct';
    }

    const video = await db.referenceVideo.create({
      data: {
        promptId,
        url,
        storageType,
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
