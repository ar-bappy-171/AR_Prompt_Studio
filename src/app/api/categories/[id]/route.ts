import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

// GET /api/categories/[id] — Get a single category
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const category = await db.category.findUnique({
      where: { id },
      include: {
        children: true,
        prompts: {
          select: { id: true, title: true },
        },
      },
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error('Error fetching category:', error);
    return NextResponse.json(
      { error: 'Failed to fetch category' },
      { status: 500 }
    );
  }
}

// PUT /api/categories/[id] — Update a category (rename / change icon / move parent)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, icon, parentId } = body;

    // Prevent setting parentId to own id (would create a cycle)
    if (parentId && parentId === id) {
      return NextResponse.json(
        { error: 'A category cannot be its own parent' },
        { status: 400 }
      );
    }

    // If parentId is being set, verify the parent exists and isn't a descendant
    if (parentId !== undefined && parentId !== null) {
      if (parentId !== '') {
        const parent = await db.category.findUnique({
          where: { id: parentId },
        });
        if (!parent) {
          return NextResponse.json(
            { error: 'Parent category not found' },
            { status: 400 }
          );
        }

        // Prevent moving a category under one of its own descendants (cycle)
        // Walk up from the proposed parent to root, checking we don't hit `id`
        let cursor: { id: string; parentId: string | null } | null = parent;
        const seen = new Set<string>();
        while (cursor && !seen.has(cursor.id)) {
          seen.add(cursor.id);
          if (cursor.id === id) {
            return NextResponse.json(
              { error: 'Cannot move a category under one of its own descendants' },
              { status: 400 }
            );
          }
          if (!cursor.parentId) break;
          cursor = await db.category.findUnique({
            where: { id: cursor.parentId },
            select: { id: true, parentId: true },
          });
        }
      }
    }

    const data: Prisma.CategoryUpdateInput = {};
    if (typeof name === 'string') {
      const trimmed = name.trim();
      if (!trimmed) {
        return NextResponse.json(
          { error: 'Name cannot be empty' },
          { status: 400 }
        );
      }
      data.name = trimmed;
    }
    if (typeof icon === 'string' && icon.trim()) {
      data.icon = icon.trim();
    }
    if (parentId !== undefined) {
      // Empty string or null -> clear parent (top-level)
      const normalizedParentId =
        parentId === '' || parentId === null ? null : parentId;
      if (normalizedParentId === null) {
        data.parent = { disconnect: true };
      } else {
        data.parent = { connect: { id: normalizedParentId } };
      }
    }

    const category = await db.category.update({
      where: { id },
      data,
    });

    return NextResponse.json(category);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 unique constraint (name already exists)
      if (error.code === 'P2002') {
        return NextResponse.json(
          { error: 'A category with this name already exists' },
          { status: 409 }
        );
      }
    }
    console.error('Error updating category:', error);
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    );
  }
}

// DELETE /api/categories/[id] — Delete a category (cascade deletes subcategories,
// prompts in this category have their categoryId set to null)
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    await db.category.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
