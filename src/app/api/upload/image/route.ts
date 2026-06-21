import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import { urlHostname } from '@/lib/video-platform';

// POST /api/upload/image — Add a reference image to a prompt.
//
// Accepts multipart/form-data with:
//   - promptId: string (required)
//   - storageType: 'local' | 'external' (required)
//   - file: File (required when storageType === 'local')
//   - externalUrl: string (required when storageType === 'external')
//
// For 'local': the file is saved to /storage/images/<uuid>.<ext> and served
// via /api/files/images/<filename>.
// For 'external': the URL is stored verbatim (any URL is accepted — if it
// isn't a loadable image, the UI shows an "Open" link fallback).
//
// Returns the created ReferenceImage record (HTTP 201).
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
    let width = 0;
    let height = 0;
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

      // Determine extension from the original file name (fallback to .bin)
      const ext = path.extname(file.name).toLowerCase() || '.bin';
      const savedName = `${randomUUID()}${ext}`;
      const storageDir = '/home/z/my-project/storage/images';
      const filePath = path.join(storageDir, savedName);

      // Ensure the storage directory exists
      await mkdir(storageDir, { recursive: true });

      // Write the file
      const bytes = await file.arrayBuffer();
      await writeFile(filePath, Buffer.from(bytes));

      fileSize = file.size;
      url = `/api/files/images/${savedName}`;
      fileName = file.name;
      resolvedStorageType = 'local';

      // Try to read dimensions with sharp (best-effort, non-fatal)
      try {
        const meta = await sharp(filePath).metadata();
        width = meta.width || 0;
        height = meta.height || 0;
      } catch {
        // Not a valid image or sharp failed — leave dimensions at 0
      }
    }

    const referenceImage = await db.referenceImage.create({
      data: {
        promptId,
        url,
        storageType: resolvedStorageType,
        fileName,
        fileSize,
        width,
        height,
      },
    });

    return NextResponse.json(referenceImage, { status: 201 });
  } catch (error) {
    console.error('Error uploading reference image:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
