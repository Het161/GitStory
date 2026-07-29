# GitStory

Type any GitHub username and watch AI turn their commits into a developer
narrative — an editorial, magazine-style story page generated from public
GitHub activity.

Built with **Next.js 15** (App Router), **TypeScript**, **Tailwind CSS**,
**Framer Motion**, **Mongoose/MongoDB**, and the **Groq API**.

## Features

- **Landing page** — editorial hero, real generated-stories count, username
  input with example chips.
- **Story permalinks** (`/story/[username]`) — server-rendered, shareable
  URLs. AI-written narrative, tech-evolution timeline, pure-SVG language
  donut, signature project cards, share and PDF buttons.
- **AI stories** via Groq, with a deterministic local fallback when no API key
  is configured. Fallbacks are stored as *provisional* and upgrade themselves
  once generation works again.
- **Caching** in MongoDB — both the story and the GitHub snapshot it was
  written from, with a 7-day TTL. A cache hit costs one read instead of ~50
  GitHub API calls. Optional; degrades gracefully.
- **Dynamic OG images** per story via `next/og`, served from cache only so
  crawlers can never trigger a fetch or a generation.
- **Refresh story** control, rate-limited to once per 24h server-side.
- Staged loader, 404 with inline search, rate-limit and error states.

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# then edit .env.local (see below)

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Copy `.env.local.example` to `.env.local` and fill in:

| Variable               | Required | Purpose                                                                       |
| ---------------------- | -------- | ----------------------------------------------------------------------------- |
| `GROQ_API_KEY`         | No\*     | Generates AI stories. Without it, a local fallback story is used.             |
| `GROQ_MODEL`           | No       | Overrides the model. Defaults to `llama-3.3-70b-versatile`.                   |
| `GITHUB_TOKEN`         | No       | Raises the GitHub API rate limit from 60 → 5,000 req/hr. Server-only.         |
| `MONGODB_URI`          | No       | Enables story + snapshot caching and the landing-page count.                  |
| `NEXT_PUBLIC_SITE_URL` | No       | Absolute base URL for canonical links, OG images, and the PDF footer link.    |

\* The app runs without any keys, but real AI stories need `GROQ_API_KEY`.

A note on model choice: the prompt in
[`src/services/ai.service.ts`](src/services/ai.service.ts) embeds its writing
instructions *inside* the JSON values it asks for. `llama-3.3-70b-versatile`
follows that pattern; the `openai/gpt-oss-*` reasoning models on Groq echo the
instructions back as content instead. Test before switching `GROQ_MODEL`.

## Scripts

```bash
npm run dev     # start the dev server
npm run build   # production build
npm run start   # serve the production build
npm run lint    # run ESLint
```

## API

| Route                       | Method | Description                                              |
| --------------------------- | ------ | -------------------------------------------------------- |
| `/api/github?username=xxx`  | GET    | Returns processed GitHub data for a user.                |
| `/api/story`                | POST   | `{ username }` → cached or freshly generated story.      |

## Project structure

```
src/
├── app/
│   ├── layout.tsx              # fonts, metadata, global Toast
│   ├── page.tsx                # landing page
│   ├── u/[username]/
│   │   ├── page.tsx            # story page (server component)
│   │   └── loading.tsx         # loading skeleton
│   └── api/{github,story}/route.ts
├── components/                 # UI components (server + client)
├── services/                   # github.service.ts, ai.service.ts
├── lib/                        # mongodb.ts, utils.ts
└── types/                      # shared TypeScript types
```

## License

MIT
