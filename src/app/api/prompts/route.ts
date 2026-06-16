import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/prompts — List all prompts with relations
export async function GET() {
  try {
    const prompts = await db.prompt.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        referenceImages: true,
        referenceVideos: true,
        generatedVideos: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    // Transform tags to be cleaner
    const result = prompts.map((prompt) => ({
      ...prompt,
      tags: prompt.tags.map((pt) => pt.tag),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching prompts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompts' },
      { status: 500 }
    );
  }
}

// POST /api/prompts — Create a new prompt
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, promptText, negativePrompt, style, category, tags } = body;

    if (!title || !promptText) {
      return NextResponse.json(
        { error: 'Title and promptText are required' },
        { status: 400 }
      );
    }

    // Handle tags: create them if they don't exist
    const tagConnections: { tagId: string }[] = [];

    if (tags && Array.isArray(tags) && tags.length > 0) {
      for (const tagName of tags) {
        const trimmedName = tagName.trim();
        if (!trimmedName) continue;

        // Upsert the tag
        const tag = await db.tag.upsert({
          where: { name: trimmedName },
          update: {},
          create: { name: trimmedName },
        });
        tagConnections.push({ tagId: tag.id });
      }
    }

    const prompt = await db.prompt.create({
      data: {
        title,
        promptText,
        negativePrompt: negativePrompt || '',
        style: style || 'cinematic',
        category: category || 'general',
        status: 'draft',
        tags: {
          create: tagConnections.map((tc) => ({
            tagId: tc.tagId,
          })),
        },
      },
      include: {
        referenceImages: true,
        referenceVideos: true,
        generatedVideos: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    const result = {
      ...prompt,
      tags: prompt.tags.map((pt) => pt.tag),
    };

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating prompt:', error);
    return NextResponse.json(
      { error: 'Failed to create prompt' },
      { status: 500 }
    );
  }
}
