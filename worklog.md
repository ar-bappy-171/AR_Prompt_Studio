---
Task ID: 2
Agent: Backend Developer
Task: Update backend APIs

Work Log:
- Read existing API route files and Prisma schema to understand current code structure
- Updated `/src/app/api/prompts/route.ts`:
  - POST: Added auto-assign serialNumber logic (finds max serialNumber in DB, adds 1). If user provides serialNumber, uses that instead.
  - GET: Added query parameter support for sorting via `?sort=` parameter:
    - `newest`: orderBy createdAt desc
    - `oldest`: orderBy createdAt asc
    - `title-asc`: orderBy title asc
    - `title-desc`: orderBy title desc
    - `serial`: orderBy serialNumber asc
    - `most-refs`: JS-side sort by (referenceImages.length + referenceVideos.length) desc
    - `recently-updated`: orderBy updatedAt desc (default)
- Updated `/src/app/api/prompts/[id]/route.ts`:
  - PUT: Added `serialNumber` to destructured body fields
  - PUT: Added conditional spread for serialNumber update with Number() conversion
  - serialNumber is already included in response via existing include/transform logic
- Created `/src/app/api/import-export/route.ts`:
  - GET: Exports all prompts with full relations as JSON with version "1.0", exportedAt timestamp, and complete prompt data including tags (as name strings), referenceImages, referenceVideos, generatedVideos, and ISO date strings
  - POST: Imports prompts from JSON body, handles duplicate serialNumbers by reassigning, upserts tags, creates referenceImages/referenceVideos/generatedVideos for each prompt, returns importedCount
- Regenerated Prisma client after schema had serialNumber field added
- Cleared Next.js build cache to resolve stale Prisma client issues
- Tested all endpoints via curl: GET with all sort options, POST with auto/explicit serialNumber, PUT with serialNumber update, export and import
- All lint checks pass with zero errors

Stage Summary:
- `/src/app/api/prompts/route.ts` — POST auto-assigns serialNumber, GET supports 7 sort modes (default: recently-updated)
- `/src/app/api/prompts/[id]/route.ts` — PUT accepts serialNumber in update body, included in response
- `/src/app/api/import-export/route.ts` — Full export (version "1.0" format) and import with duplicate serialNumber reassignment
- All endpoints tested and verified working correctly
- Zero lint errors on modified files

---
Task ID: 2
Agent: Backend Developer (v3 features)
Task: Add Category management, Favorites, Color Labels, and re-seed 1 demo prompt

Work Log:
- Read previous worklog and existing API routes/types to understand context
- Updated `/prisma/schema.prisma`:
  - Added `Category` model (id, name @unique, icon default "📂", parentId self-relation "CategoryHierarchy" with onDelete: Cascade, children, prompts, createdAt)
  - Added to `Prompt` model: `isFavorite Boolean @default(false)`, `colorLabel String @default("none")`, `categoryId String?`, `categoryRef Category? @relation(fields: [categoryId], references: [id], onDelete: SetNull)`
  - Kept the existing denormalized `category String @default("general")` field for backward-compat with existing frontend filter logic. Named the relation field `categoryRef` (not `category`) to avoid Prisma field-name collision with the existing String `category` field.
- Ran `bun run db:push` (accepted default, schema synced) and `bun run db:generate` (Prisma client regenerated)
- Created `/src/app/api/categories/route.ts`:
  - GET: returns flat array of all categories ordered by name asc (select id, name, icon, parentId, createdAt). Frontend builds the tree.
  - POST: creates a category. Body `{ name, icon?, parentId? }`. Validates name non-empty, verifies parentId exists if provided. Returns 409 on duplicate name (P2002), 400 on missing parent.
- Created `/src/app/api/categories/[id]/route.ts`:
  - GET: returns a single category with children + prompt title/id list
  - PUT: updates `{ name?, icon?, parentId? }`. Prevents setting parentId to own id, and walks up the parent chain to prevent moving under a descendant (cycle prevention). 409 on duplicate name.
  - DELETE: deletes by id. Self-relation onDelete:Cascade removes subcategories; prompts' categoryId becomes null via SetNull. 404 if not found.
- Updated `/src/app/api/prompts/route.ts`:
  - GET: added `where` filters — `?favorite=true` filters isFavorite=true, `?categoryId=xxx` filters by category. Added `categoryRef` (id/name/icon) to include. Kept all existing sort modes.
  - POST: accepts `isFavorite` (default false), `colorLabel` (default 'none'), `categoryId` (optional). When categoryId is provided, verifies it exists, sets `categoryRef`, and auto-syncs the denormalized `category` string field to the resolved category's name. Returns 400 if categoryId doesn't exist.
- Updated `/src/app/api/prompts/[id]/route.ts`:
  - GET/PUT/DELETE: added `categoryRef` include to all responses
  - PUT: accepts `isFavorite`, `colorLabel`, `categoryId`. When categoryId changes, auto-syncs the `category` string field to the new category's name (or 'general' if null/empty). Validates categoryId existence.
- Updated `/src/app/api/import-export/route.ts`:
  - GET (export): bumped version to "1.1". Added a top-level `categories` array (each with `name`, `icon`, `parentName` — null if top-level). Each prompt now exports `categoryName` (resolved from categoryRef, fallback to denormalized category field), `isFavorite`, `colorLabel`. Drops the old `category` field on prompts in favor of `categoryName`.
  - POST (import): handles both v1.0 (no categories array, uses prompt.category) and v1.1 (with categories array). Two-pass category import (top-level first, then children, repeat until no progress) to handle arbitrary nesting. Builds a name→id map for categoryId resolution. Imports prompts with isFavorite/colorLabel/categoryId from the v1.1 payload. Returns `{ message, importedCount, categoriesCount }`.
- Created `/scripts/seed.ts`:
  - Wipes PromptTag, GeneratedVideo, ReferenceVideo, ReferenceImage, Prompt, Tag, Category tables
  - Creates 5 categories: Cinematic (🎬), Slow Motion (🐌, parent Cinematic), Animation (✨), Nature (🌿), General (📝)
  - Upserts 3 tags: cinematic, drone, nature
  - Creates exactly 1 demo prompt: serialNumber=1, "Golden Hour Drone Sweep", in Cinematic category, with the exact prompt text from the task spec
  - Cleans orphan files in storage/images and storage/videos
  - Reports final counts (verified: 1 prompt, 5 categories)
  - Imports db from `../src/lib/db` (project root-relative)
- Ran `bun run scripts/seed.ts` — completed successfully with "Seed complete: 1 prompt(s), 5 categories"
- After schema changes, the dev server had a stale in-memory PrismaClient (because globalThis.prisma was cached). Cleared `.next/` and restarted the dev server (`setsid bash -c 'exec bun run dev' < /dev/null > /tmp/dev4.log 2>&1 &`) so the new client took effect. Dev server now listening on port 3000.
- Re-ran the seed script after destructive tests to restore the canonical initial state.

Verification (curl tests):
- GET /api/categories -> 5 categories, Slow Motion's parentId points to Cinematic ✓
- POST /api/categories (create + subcategory + duplicate-name 409 + empty-name 400) ✓
- PUT /api/categories/[id] (rename + self-parent 400 cycle protection) ✓
- DELETE /api/categories/[id] (200 + 404 + cascade delete verified: deleting Cinematic removed both subcategories and SetNull'd the prompt's categoryId while keeping the denormalized `category="Cinematic"` string for backward compat) ✓
- POST /api/prompts with isFavorite/colorLabel/categoryId -> returned correct fields, `category` auto-synced to category name ✓
- PUT /api/prompts/[id] toggling isFavorite/colorLabel works; changing categoryId syncs `category` string; setting categoryId=null resets `category` to 'general' ✓
- GET /api/prompts?favorite=true filters favorites correctly ✓
- GET /api/prompts?categoryId=xxx filters by category ✓
- GET /api/import-export returns v1.1 format with `categories` array (parentName) + prompts with categoryName/isFavorite/colorLabel ✓
- POST /api/import-export imports v1.1 payload: upserts categories by name (parent resolution), imports prompts with categoryId resolved from categoryName, returns `{ importedCount, categoriesCount }` ✓

Lint: `bun run lint` passes with zero errors and zero warnings.

Stage Summary:
- Files created: `prisma/schema.prisma` (modified), `src/app/api/categories/route.ts`, `src/app/api/categories/[id]/route.ts`, `src/app/api/prompts/route.ts` (modified), `src/app/api/prompts/[id]/route.ts` (modified), `src/app/api/import-export/route.ts` (modified), `scripts/seed.ts`
- `bun run db:push` and `bun run db:generate` succeeded
- Seed script run successfully — DB now has exactly 1 demo prompt ("Golden Hour Drone Sweep") and 5 categories (Cinematic + Slow Motion subcategory, Animation, Nature, General)
- All endpoints tested via curl and verified working
- Zero lint errors
- The dev server was restarted (after schema/client regeneration) so the frontend can immediately consume the new endpoints
