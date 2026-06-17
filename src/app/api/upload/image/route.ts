import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const STORAGE_DIR = '/home/z/my-project/storage/images';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'image/bmp',
]);

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
};

// POST /api/upload/image — Upload a reference image (local file or external URL)
// Form data:
//   - promptId: string (required)
//   - storageType: 'local' | 'external'
//   - file: File (when storageType=local)
//   - externalUrl: string (when storageType=external)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string) || 'local';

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
    let width = 0;
    let height = 0;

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
      url = externalUrl.trim();
      fileName = externalUrl.split('/').pop()?.split('?')[0] || 'external-image';
    } else {
      // Local upload
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json(
          { error: 'file is required for local storage' },
          { status: 400 }
        );
      }

      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported image type: ${file.type}` },
          { status: 400 }
        );
      }

      const ext = EXT_BY_TYPE[file.type] || 'bin';
      const uniqueName = `${randomUUID()}.${ext}`;
      const filePath = path.join(STORAGE_DIR, uniqueName);

      // Ensure storage dir exists
      await mkdir(STORAGE_DIR, { recursive: true });

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filePath, buffer);

      url = `/api/files/images/${uniqueName}`;
      fileName = file.name || uniqueName;
      fileSize = file.size;
    }

    const image = await db.referenceImage.create({
      data: {
        promptId,
        url,
        storageType,
        fileName,
        fileSize,
        width,
        height,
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
