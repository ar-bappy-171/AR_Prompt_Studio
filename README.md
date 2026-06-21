# AR Prompt Studio

A creative workspace for building, organizing, and refining **Augmented Reality (AR) generation prompts**.
Attach reference images and videos from anywhere on the web, iterate on prompts with AI assistance, and keep your whole prompt library neatly categorized — all in a fast, installable (PWA) web app.

> Designed for AR creators, prompt engineers, and content teams who juggle dozens of prompts and reference assets at once.

---

## What it does

- **Prompt library** — Create richly-documented prompts with title, prompt text, negative prompt, style, status, color labels, tags, and favorite / hide toggles.
- **Categories & subcategories** — Hierarchical organization with custom icons. Reorder, rename, and nest freely.
- **Universal reference links** — Paste *any* URL as a reference image or video.
  - YouTube & Vimeo links are embedded inline.
  - Direct media files (`.mp4`, `.webm`, images) play natively.
  - Any other web page is embedded in a sandboxed iframe with an **"Open original page"** fallback, so a link is never wasted.
- **Local uploads** — Drag-and-drop your own images and video files.
- **Smart thumbnails** — Pick `auto`, `image`, or `video` as the prompt's thumbnail. Reference videos can autoplay as the card thumbnail.
- **AI assistance** — One-click **negative-prompt suggestions** and **AI generation** powered by `z-ai-web-dev-sdk`.
- **Browse modes** — Grid or list view, with sort, search, and filter.
- **Image lightbox** — Full-screen viewer for inspecting reference images.
- **Video player** — Modal player with full controls for reference and generated videos.
- **Import / Export** — Back up or migrate your entire library as JSON.
- **PWA** — Installable on desktop and mobile, with maskable icons that match the app logo.
- **Dark / light theme** — Respects system preference, with a manual toggle.
- **Fully responsive** — Designed mobile-first, including a dedicated mobile bottom bar and category switcher.

---

## Tech stack

| Layer            | Technology                                               |
|------------------|----------------------------------------------------------|
| Framework        | Next.js 16 (App Router) + TypeScript                     |
| Styling          | Tailwind CSS 4 + shadcn/ui (New York) + Radix primitives |
| State            | Zustand (client) + TanStack Query (server)              |
| Database         | Prisma ORM — SQLite (local) / Turso libSQL (production)  |
| AI               | `z-ai-web-dev-sdk` (LLM + image/video generation)        |
| Animation        | Framer Motion                                            |
| Theming          | next-themes                                              |
| PWA              | Web App Manifest + maskable icons                        |

---

## Getting started (local)

**Prerequisites:** Node.js 18+ and [Bun](https://bun.sh) installed.

```bash
# 1. Install dependencies
bun install

# 2. Set up the database
cp .env.example .env          # then edit DATABASE_URL if needed
bun run db:push               # create SQLite tables

# 3. Start the dev server
bun run dev
```

Open <http://localhost:3000> in your browser.

### Environment variables

Create a `.env` file in the project root:

```env
# Local SQLite (default)
DATABASE_URL="file:./dev.db"

# For production / Vercel, use Turso:
# DATABASE_URL="libsql://your-db.turso.io"
# DATABASE_AUTH_TOKEN="your-turso-token"
```

---

## Deploying to Vercel

Vercel's serverless filesystem is read-only, so SQLite won't work there. Use **Turso** (hosted libSQL, SQLite-compatible) instead — no schema changes needed.

1. Create a free database at [turso.tech](https://turso.tech) and grab your `libsql://` URL + auth token.
2. Add them to Vercel as `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.
3. Push the schema once locally:
   ```bash
   bun run db:push
   ```
4. Deploy — `prisma generate` runs automatically via `postinstall`.

> Local file uploads are stored in `/storage`. On Vercel's read-only filesystem, prefer **URL references** (YouTube, Vimeo, direct media links, or any web page) — they work everywhere with zero setup.

---

## Project structure

```
src/
├── app/
│   ├── api/                # REST API routes
│   │   ├── categories/     # CRUD for categories & subcategories
│   │   ├── prompts/        # CRUD for prompts + AI negative-prompt suggest
│   │   ├── generate/       # AI image/video generation
│   │   ├── files/          # Local image & video uploads
│   │   └── import-export/  # JSON backup / restore
│   ├── layout.tsx          # Root layout, theme provider, PWA manifest
│   └── page.tsx            # Main studio UI (the only user-facing route)
├── components/
│   ├── ui/                 # shadcn/ui primitives
│   ├── prompt-dialog.tsx   # Create / edit prompt modal
│   ├── prompt-card.tsx     # Grid card
│   ├── prompt-detail.tsx   # Detail view
│   ├── media-upload.tsx    # Reference image/video uploader (local + URL)
│   ├── video-player-modal.tsx
│   ├── image-lightbox.tsx
│   ├── category-dropdown.tsx
│   ├── search-bar.tsx
│   └── install-prompt.tsx  # PWA install nudge
└── lib/
    ├── db.ts               # Prisma client (SQLite or Turso, auto-detected)
    ├── store.ts            # Zustand store
    └── video-platform.ts   # URL → youtube / vimeo / direct / link classifier

prisma/
└── schema.prisma           # Prompt, Category, ReferenceImage/Video, Tag…
```

---

## How it works (in 60 seconds)

1. **Create a category** (e.g. "Face Filters") and optional subcategories.
2. **Add a prompt** — write the prompt text, negative prompt, style, and metadata.
3. **Attach references** — drop in image/video files, or paste URLs from YouTube, Vimeo, direct media links, or *any* web page.
4. **Pick a thumbnail** — let the app auto-pick, or force image/video.
5. **Refine with AI** — generate negative-prompt suggestions, or produce an AI preview.
6. **Browse, search, and filter** your library in grid or list view, on desktop or mobile.
7. **Export** the whole library as JSON whenever you want a backup.

---

## License

Private project. All rights reserved.
