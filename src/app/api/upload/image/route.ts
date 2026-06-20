import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

// POST /api/upload/image
// Accepts FormData:
//   promptId     — required, the prompt to attach the image to
//   storageType  — 'local' | 'external'
//   externalUrl  — required if storageType === 'external' (ANY URL accepted)
//   file         — required if storageType === 'local' (the image File)
//
// For external URLs we accept ANY URL — the browser's <img> tag will attempt to
// render it. If it isn't actually an image, the UI shows a fallback with an
// "Open URL" link. This permissiveness is intentional: users want to save
// every possible reference by URL.
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string) || 'local';
    const externalUrl = (formData.get('externalUrl') as string) || '';
    const file = formData.get('file') as File | null;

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

    if (storageType === 'external') {
      if (!externalUrl.trim()) {
        return NextResponse.json(
          { error: 'URL is required' },
          { status: 400 }
        );
      }
      // Accept ANY URL — don't validate the extension. Per the product spec,
      // users should be able to save every possible URL as a reference.
      let normalized = externalUrl.trim();
      if (!/^https?:\/\//i.test(normalized)) {
        normalized = 'https://' + normalized;
      }
      url = normalized;
      // Derive a readable filename from the URL path
      try {
        const u = new URL(normalized);
        const seg = u.pathname.split('/').filter(Boolean).pop();
        fileName = seg ? decodeURIComponent(seg).slice(0, 60) : u.hostname;
      } catch {
        fileName = 'external-image';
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
      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const safeExt = /^[a-z0-9]+$/.test(ext) ? ext : 'png';
      const uuid = randomUUID();
      fileName = file.name;
      const dir = path.join(process.cwd(), 'storage', 'images');
      const filePath = path.join(dir, `${uuid}.${safeExt}`);

      try {
        await mkdir(dir, { recursive: true });
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(filePath, buffer);
      } catch (fsErr) {
        // On Vercel (read-only filesystem) this will fail. Give a clear error.
        console.error('Local image upload failed (read-only fs?):', fsErr);
        return NextResponse.json(
          {
            error:
              'Local file upload is not supported on this server (read-only filesystem). Please use a URL instead.',
          },
          { status: 500 }
        );
      }
      url = `/api/files/images/${uuid}.${safeExt}`;
      resolvedStorageType = 'local';
    }

    const image = await db.referenceImage.create({
      data: {
        promptId,
        url,
        storageType: resolvedStorageType,
        fileName,
        fileSize,
        width: 0,
        height: 0,
      },
    });

    return NextResponse.json(image, { status: 201 });
  } catch (error) {
    console.error('Error uploading image:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
