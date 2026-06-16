import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import ZAI from 'z-ai-web-dev-sdk';

// POST /api/generate — AI Video Generation
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { promptId } = body;

    if (!promptId) {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 }
      );
    }

    // Verify prompt exists and get its data
    const prompt = await db.prompt.findUnique({
      where: { id: promptId },
      include: {
        referenceImages: true,
        referenceVideos: true,
      },
    });

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 }
      );
    }

    if (!prompt.promptText) {
      return NextResponse.json(
        { error: 'Prompt text is required for video generation' },
        { status: 400 }
      );
    }

    // Update prompt status to generating
    await db.prompt.update({
      where: { id: promptId },
      data: { status: 'generating' },
    });

    // Create a GeneratedVideo record with pending status
    const generatedVideo = await db.generatedVideo.create({
      data: {
        promptId,
        url: '',
        fileName: '',
        fileSize: 0,
        status: 'pending',
      },
    });

    // Start video generation asynchronously
    generateVideoAsync(promptId, prompt.promptText, generatedVideo.id, prompt.referenceImages).catch(
      (error) => {
        console.error('Video generation failed:', error);
      }
    );

    return NextResponse.json(
      {
        message: 'Video generation started',
        promptId,
        generatedVideoId: generatedVideo.id,
      },
      { status: 202 }
    );
  } catch (error) {
    console.error('Error starting video generation:', error);
    return NextResponse.json(
      { error: 'Failed to start video generation' },
      { status: 500 }
    );
  }
}

async function generateVideoAsync(
  promptId: string,
  promptText: string,
  generatedVideoId: string,
  referenceImages: { url: string; storageType: string }[]
) {
  try {
    // Create ZAI client
    const client = await ZAI.create();

    // Prepare image URLs for the video generation
    const imageUrls: string[] = [];
    for (const img of referenceImages) {
      if (img.storageType === 'external') {
        imageUrls.push(img.url);
      } else {
        // For local images, construct the full URL
        // The API serves images at /api/files/images/...
        const fullUrl = img.url.startsWith('/')
          ? `http://localhost:3000${img.url}`
          : img.url;
        imageUrls.push(fullUrl);
      }
    }

    // Call video generation API
    const generationBody: Record<string, unknown> = {
      prompt: promptText,
      quality: 'quality',
      with_audio: false,
      watermark_enabled: false,
    };

    if (imageUrls.length > 0) {
      generationBody.image_url = imageUrls.length === 1 ? imageUrls[0] : imageUrls;
    }

    // Update generated video status to processing
    await db.generatedVideo.update({
      where: { id: generatedVideoId },
      data: { status: 'processing' },
    });

    const response = await client.video.generations.create(generationBody as any);

    if (!response || !response.id) {
      throw new Error('No task ID returned from video generation API');
    }

    const taskId = response.id;

    // Poll for result with timeout (max 5 minutes)
    const maxAttempts = 60; // 60 attempts * 5 seconds = 5 minutes
    const pollInterval = 5000; // 5 seconds

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, pollInterval));

      const result = await client.async.result.query(taskId);

      if (result.task_status === 'SUCCESS') {
        // Get the video URL from the result
        const videoUrl =
          result.video_result?.[0]?.url ||
          result.video_url ||
          result.url ||
          result.video ||
          '';

        if (!videoUrl) {
          throw new Error('No video URL found in generation result');
        }

        // Download the video and save it locally
        const videoFileName = `generated-${Date.now()}.mp4`;
        const uniqueName = `${crypto.randomUUID()}-${videoFileName}`;

        try {
          const videoResponse = await fetch(videoUrl);
          if (!videoResponse.ok) {
            throw new Error(`Failed to download generated video: ${videoResponse.status}`);
          }
          const videoBuffer = Buffer.from(await videoResponse.arrayBuffer());

          const { writeFile } = await import('fs/promises');
          const path = await import('path');
          const storageDir = '/home/z/my-project/storage/videos';
          const localPath = path.join(storageDir, uniqueName);
          await writeFile(localPath, videoBuffer);

          const localUrl = `/api/files/videos/${uniqueName}`;

          // Update generated video record
          await db.generatedVideo.update({
            where: { id: generatedVideoId },
            data: {
              url: localUrl,
              fileName: videoFileName,
              fileSize: videoBuffer.length,
              status: 'completed',
            },
          });
        } catch (downloadError) {
          // If download fails, store the external URL
          console.error('Failed to download generated video, storing external URL:', downloadError);
          await db.generatedVideo.update({
            where: { id: generatedVideoId },
            data: {
              url: videoUrl,
              fileName: `generated-${Date.now()}.mp4`,
              fileSize: 0,
              status: 'completed',
            },
          });
        }

        // Update prompt status to completed
        await db.prompt.update({
          where: { id: promptId },
          data: { status: 'completed' },
        });

        console.log(`Video generation completed for prompt ${promptId}`);
        return;
      }

      if (result.task_status === 'FAIL') {
        throw new Error(`Video generation task failed: ${JSON.stringify(result)}`);
      }

      // Still processing, continue polling
      console.log(`Video generation in progress for prompt ${promptId}, attempt ${attempt + 1}/${maxAttempts}`);
    }

    throw new Error('Video generation timed out');
  } catch (error) {
    console.error('Video generation error:', error);

    // Update generated video status to failed
    try {
      await db.generatedVideo.update({
        where: { id: generatedVideoId },
        data: { status: 'failed' },
      });
    } catch (dbError) {
      console.error('Failed to update generated video status:', dbError);
    }

    // Update prompt status to failed
    try {
      await db.prompt.update({
        where: { id: promptId },
        data: { status: 'failed' },
      });
    } catch (dbError) {
      console.error('Failed to update prompt status:', dbError);
    }
  }
}
