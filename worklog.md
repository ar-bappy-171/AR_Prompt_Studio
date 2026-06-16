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
