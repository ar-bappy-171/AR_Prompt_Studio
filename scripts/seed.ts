import { db } from '../src/lib/db';

async function seed() {
  // Clean up all existing data
  await db.promptTag.deleteMany();
  await db.generatedVideo.deleteMany();
  await db.referenceVideo.deleteMany();
  await db.referenceImage.deleteMany();
  await db.prompt.deleteMany();
  await db.tag.deleteMany();
  await db.category.deleteMany();

  // Create categories
  const cinematic = await db.category.create({
    data: { name: 'Cinematic', icon: '🎬' },
  });
  await db.category.create({
    data: { name: 'Slow Motion', icon: '🐌', parentId: cinematic.id },
  });
  await db.category.create({
    data: { name: 'Animation', icon: '✨' },
  });
  await db.category.create({
    data: { name: 'Nature', icon: '🌿' },
  });
  await db.category.create({
    data: { name: 'General', icon: '📝' },
  });

  // Upsert tags
  const tagNames = ['cinematic', 'drone', 'nature'];
  const tags = [];
  for (const name of tagNames) {
    tags.push(
      await db.tag.upsert({ where: { name }, update: {}, create: { name } })
    );
  }

  // Create the 1 demo prompt
  await db.prompt.create({
    data: {
      serialNumber: 1,
      title: 'Golden Hour Drone Sweep',
      promptText:
        'Aerial drone shot sweeping over a misty mountain range at golden hour, sun flares piercing through pine trees, cinematic color grading, smooth forward dolly motion, 4K quality, volumetric light',
      negativePrompt: 'blurry, low quality, shaky, overexposed',
      style: 'cinematic',
      status: 'draft',
      category: 'Cinematic',
      categoryId: cinematic.id,
      isFavorite: false,
      colorLabel: 'none',
      tags: {
        create: tags.map((t) => ({ tagId: t.id })),
      },
    },
  });

  // Also clean up orphan local storage files
  const fs = await import('fs/promises');
  const path = await import('path');
  const imgDir = '/home/z/my-project/storage/images';
  const vidDir = '/home/z/my-project/storage/videos';
  try {
    const imgs = await fs.readdir(imgDir);
    for (const f of imgs) await fs.unlink(path.join(imgDir, f)).catch(() => {});
  } catch {
    // dir may not exist
  }
  try {
    const vids = await fs.readdir(vidDir);
    for (const f of vids) await fs.unlink(path.join(vidDir, f)).catch(() => {});
  } catch {
    // dir may not exist
  }

  // Verify
  const promptCount = await db.prompt.count();
  const categoryCount = await db.category.count();
  console.log(
    `Seed complete: ${promptCount} prompt(s), ${categoryCount} categories`
  );
  await db.$disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
