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

---
## Iteration 2 — v3 Features (Category CRUD, Favorites, Color Labels, Re-seed)

Work Log:
- Updated `prisma/schema.prisma`:
  - Added `Category` model with self-relation `CategoryHierarchy` (onDelete: Cascade for children; SetNull for prompts)
  - Added to `Prompt`: `isFavorite Boolean @default(false)`, `colorLabel String @default("none")`, `categoryId String?`, `categoryRef Category? @relation(...)` (named `categoryRef` to avoid name collision with the existing `category String` field)
- Ran `bun run db:push` + `bun run db:generate` successfully
- Created `src/app/api/categories/route.ts` (GET flat list / POST create with parentId validation + 409 dupe)
- Created `src/app/api/categories/[id]/route.ts` (GET / PUT with cycle protection / DELETE with cascade)
- Updated `src/app/api/prompts/route.ts`: GET now supports `?favorite=true` and `?categoryId=xxx` filters; POST accepts `isFavorite`, `colorLabel`, `categoryId` (auto-syncs denormalized `category` string from resolved category name)
- Updated `src/app/api/prompts/[id]/route.ts`: PUT accepts `isFavorite`, `colorLabel`, `categoryId`; auto-syncs `category` string when categoryId changes
- Updated `src/app/api/import-export/route.ts`: bumped to v1.1, exports `categories` array (name/icon/parentName), exports per-prompt `categoryName`/`isFavorite`/`colorLabel`; import handles both v1.0 and v1.1, two-pass category upsert by name, returns `{ message, importedCount, categoriesCount }`
- Created `scripts/seed.ts` and ran it — DB now has exactly 1 demo prompt ("Golden Hour Drone Sweep") and 5 categories (Cinematic + Slow Motion sub, Animation, Nature, General)
- Dev server had stale PrismaClient after schema regen; cleared `.next/` and restarted via `setsid bash -c 'exec bun run dev' < /dev/null > /tmp/dev4.log 2>&1 &`
- All endpoints tested via curl (categories CRUD, prompts CRUD with new fields, favorite/categoryId filters, import-export v1.1) — all working
- `bun run lint` — zero errors, zero warnings

Files touched:
- `prisma/schema.prisma` (modified)
- `src/app/api/categories/route.ts` (new)
- `src/app/api/categories/[id]/route.ts` (new)
- `src/app/api/prompts/route.ts` (modified)
- `src/app/api/prompts/[id]/route.ts` (modified)
- `src/app/api/import-export/route.ts` (modified)
- `scripts/seed.ts` (new)

Notes for frontend agent:
- API responses for prompts now include `categoryRef: { id, name, icon } | null` (relation field). The denormalized `category: string` field is preserved for backward-compat with existing filter code, and is auto-synced server-side whenever `categoryId` is set/changed.
- `GET /api/prompts?favorite=true` and `?categoryId=xxx` are available for sidebar filtering.
- `GET /api/categories` returns a flat array (frontend must build the tree using `parentId`).
- `POST /api/categories` body: `{ name, icon?, parentId? }` → 201 with the created category, 409 if name exists, 400 if name empty or parent missing.
- `DELETE /api/categories/[id]` cascades to subcategories; prompts in the deleted category have their `categoryId` set to null (the `category` string stays as a stale label until next PUT).
- `PUT /api/categories/[id]` body: `{ name?, icon?, parentId? }` — set parentId to null/"" to make top-level; cycle protection rejects parent = self or descendant.
- Export format is now `v1.1`; import accepts both v1.0 (no `categories` array, falls back to prompt.category) and v1.1.
