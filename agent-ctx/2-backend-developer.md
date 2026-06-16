---
Task ID: 2
Agent: Backend Developer
Task: Build backend API routes

Work Log:
- Explored project structure: Next.js 16 with App Router, Prisma/SQLite, shadcn/ui
- Read Prisma schema: Prompt, ReferenceImage, ReferenceVideo, GeneratedVideo, Tag, PromptTag models
- Read z-ai-web-dev-sdk type definitions: ZAI.create() factory, video.generations.create() for generation, async.result.query() for polling
- Confirmed storage directories exist at /home/z/my-project/storage/images/ and /home/z/my-project/storage/videos/
- Created 9 API route files:
  1. /api/prompts/route.ts — GET (list all with relations), POST (create with optional tags)
  2. /api/prompts/[id]/route.ts — GET (single with relations), PUT (update including tags), DELETE (cascade delete with local file cleanup)
  3. /api/upload/image/route.ts — POST (multipart upload with sharp for dimensions, local/external storage)
  4. /api/upload/video/route.ts — POST (multipart upload with local/external storage)
  5. /api/files/images/[...path]/route.ts — GET (serve images with content-type and caching headers)
  6. /api/files/videos/[...path]/route.ts — GET (serve videos with range request support for streaming)
  7. /api/prompts/[id]/reference-images/[imageId]/route.ts — DELETE (remove image record and local file)
  8. /api/prompts/[id]/reference-videos/[videoId]/route.ts — DELETE (remove video record and local file)
  9. /api/generate/route.ts — POST (async AI video generation using z-ai-web-dev-sdk with polling)
- Pushed Prisma schema (already in sync)
- Ran ESLint: 0 errors, 2 warnings (in unrelated frontend files)
- Tested all CRUD endpoints via curl: GET list, POST create, GET single, PUT update, DELETE — all working correctly

Stage Summary:
- All 9 API route files created and functional
- Full CRUD for prompts with tag support (upsert tags, manage PromptTag junction records)
- Image upload with sharp metadata extraction (width/height)
- Video upload with local file storage
- File serving with proper content types, caching, and range request support for video streaming
- AI video generation endpoint using ZAI SDK with async polling pattern
- All routes handle edge cases: missing fields, not found, unauthorized access, file system errors
- Database is in sync, no migration issues
