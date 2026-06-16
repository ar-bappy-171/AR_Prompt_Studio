import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { writeFile } from 'fs/promises';
import path from 'path';

const STORAGE_DIR = '/home/z/my-project/storage/videos';

// POST /api/upload/video — Upload reference video
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const promptId = formData.get('promptId') as string | null;
    const storageType = (formData.get('storageType') as string) || 'local';
    const externalUrl = formData.get('externalUrl') as string | null;

    if (!promptId) {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 }
      );
    }

    // Verify prompt exists
    const prompt = await db.prompt.findUnique({ where: { id: promptId } });
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    let url = '';
    let fileName = '';
    let fileSize = 0;

    if (storageType === 'external') {
      // External URL storage
      if (!externalUrl) {
        return NextResponse.json(
          { error: 'externalUrl is required for external storage type' },
          { status: 400 }
        );
      }
      url = externalUrl;
      fileName = externalUrl.split('/').pop() || 'external-video';
    } else {
      // Local file storage
      if (!file) {
        return NextResponse.json(
          { error: 'file is required for local storage type' },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      fileSize = buffer.length;
      fileName = file.name;

      // Generate unique filename
      const uniqueName = `${uuidv4()}-${fileName}`;
      const filePath = path.join(STORAGE_DIR, uniqueName);

      // Save the file
      await writeFile(filePath, buffer);

      // Store the API URL path
      url = `/api/files/videos/${uniqueName}`;
    }

    // Create ReferenceVideo record (duration defaults to 0, can be updated later)
    const referenceVideo = await db.referenceVideo.create({
      data: {
        promptId,
        url,
        storageType,
        fileName,
        fileSize,
        duration: 0,
      },
    });

    return NextResponse.json(referenceVideo, { status: 201 });
  } catch (error) {
    console.error('Error uploading video:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
