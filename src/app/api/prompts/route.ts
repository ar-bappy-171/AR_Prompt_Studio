import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/prompts — List all prompts with relations, supports sort & filters
// Query params:
//   sort: newest | oldest | title-asc | title-desc | serial | most-refs | recently-updated (default)
//   favorite: 'true' to filter only favorite prompts
//   categoryId: filter by category id
//   showHidden: 'true' to include hidden prompts in the "All" view (default: excluded)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sort = searchParams.get('sort') || 'recently-updated';
    const favorite = searchParams.get('favorite');
    const categoryId = searchParams.get('categoryId');
    const showHidden = searchParams.get('showHidden') === 'true';

    // Build where clause for filters
    // Hidden prompt rule: hidden prompts are excluded from the "All" view unless showHidden=true.
    // When a specific categoryId is selected, hidden prompts ARE shown (they live in their category).
    const where: {
      isFavorite?: boolean;
      categoryId?: string;
      isHidden?: boolean;
    } = {};
    if (favorite === 'true') {
      where.isFavorite = true;
    }
    if (categoryId) {
      where.categoryId = categoryId;
    } else if (!showHidden) {
      // "All" view — hide hidden prompts unless explicitly requested
      where.isHidden = false;
    }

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

    const include = {
      referenceImages: true,
      referenceVideos: true,
      generatedVideos: true,
      categoryRef: { select: { id: true, name: true, icon: true } },
      tags: {
        include: {
          tag: true,
        },
      },
    };

    let prompts;
    if (sort === 'most-refs') {
      // Sort by total reference count (images + videos)
      prompts = await db.prompt.findMany({
        where,
        include,
      });
      prompts.sort((a, b) => {
        const aCount = a.referenceImages.length + a.referenceVideos.length;
        const bCount = b.referenceImages.length + b.referenceVideos.length;
        return bCount - aCount;
      });
    } else {
      prompts = await db.prompt.findMany({
        where,
        orderBy,
        include,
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
    const {
      title,
      promptText,
      negativePrompt,
      style,
      category,
      serialNumber,
      tags,
      isFavorite,
      colorLabel,
      isHidden,
      thumbnailType,
      thumbnailMediaId,
      categoryId,
    } = body;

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

    // Resolve category label from categoryId if provided (backward-compat display)
    let resolvedCategoryLabel: string | undefined = category;
    let categoryConnectId: string | null = null;
    if (categoryId) {
      const cat = await db.category.findUnique({
        where: { id: categoryId },
        select: { id: true, name: true },
      });
      if (cat) {
        categoryConnectId = cat.id;
        // Prefer the category name from the resolved category
        resolvedCategoryLabel = cat.name;
      } else {
        return NextResponse.json(
          { error: 'Referenced categoryId not found' },
          { status: 400 }
        );
      }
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
        category: resolvedCategoryLabel || 'general',
        status: 'draft',
        isFavorite: typeof isFavorite === 'boolean' ? isFavorite : false,
        colorLabel: typeof colorLabel === 'string' ? colorLabel : 'none',
        isHidden: typeof isHidden === 'boolean' ? isHidden : false,
        thumbnailType: typeof thumbnailType === 'string' ? thumbnailType : 'auto',
        thumbnailMediaId: typeof thumbnailMediaId === 'string' ? thumbnailMediaId : null,
        ...(categoryConnectId
          ? { categoryRef: { connect: { id: categoryConnectId } } }
          : {}),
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
        categoryRef: { select: { id: true, name: true, icon: true } },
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
