import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/prompts — List all prompts with relations, supports sort
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sort = searchParams.get('sort') || 'recently-updated';

    let orderBy: Record<string, string> = {};
    switch (sort) {
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'title-asc':
        orderBy = { title: 'asc' };
        break;
      case 'title-desc':
        orderBy = { title: 'desc' };
        break;
      case 'serial':
        orderBy = { serialNumber: 'asc' };
        break;
      case 'recently-updated':
        orderBy = { updatedAt: 'desc' };
        break;
      case 'newest':
      default:
        orderBy = { createdAt: 'desc' };
        break;
    }

    let prompts;
    if (sort === 'most-refs') {
      // Sort by total reference count (images + videos)
      prompts = await db.prompt.findMany({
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
      prompts.sort((a, b) => {
        const aCount = a.referenceImages.length + a.referenceVideos.length;
        const bCount = b.referenceImages.length + b.referenceVideos.length;
        return bCount - aCount;
      });
    } else {
      prompts = await db.prompt.findMany({
        orderBy,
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
    }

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
    const { title, promptText, negativePrompt, style, category, serialNumber, tags } = body;

    if (!title || !promptText) {
      return NextResponse.json(
        { error: 'Title and promptText are required' },
        { status: 400 }
      );
    }

    // Auto-assign serial number if not provided
    let assignedSerialNumber = serialNumber;
    if (!assignedSerialNumber) {
      const maxPrompt = await db.prompt.findFirst({
        orderBy: { serialNumber: 'desc' },
        select: { serialNumber: true },
      });
      assignedSerialNumber = (maxPrompt?.serialNumber || 0) + 1;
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
        serialNumber: assignedSerialNumber,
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
