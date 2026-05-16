# GitStory

Type any GitHub username and watch AI turn their commits into a developer
narrative — an editorial, magazine-style story page generated from public
GitHub activity.

Built with **Next.js 15** (App Router), **TypeScript**, **Tailwind CSS**,
**Framer Motion**, **Mongoose/MongoDB**, and the **Anthropic API**.

## Features

- **Landing page** — editorial hero, live counter, username input with example chips.
- **Story page** (`/u/[username]`) — AI-written narrative, tech-evolution timeline,
  pure-SVG language donut, signature project cards, and a share button.
- **AI stories** via Anthropic Claude, with a deterministic local fallback when
  no API key is configured.
- **24h caching** of generated stories in MongoDB (optional — degrades gracefully).
- Loading skeleton, not-found, and error states throughout.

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

| Variable            | Required | Purpose                                                              |
| ------------------- | -------- | -------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | No\*     | Generates AI stories. Without it, a local fallback story is used.    |
| `GITHUB_TOKEN`      | No       | Raises the GitHub API rate limit from 60 → 5,000 req/hr.             |
| `MONGODB_URI`       | No       | Enables 24h story caching. Without it, stories regenerate each time. |

\* The app runs without any keys, but real AI stories need `ANTHROPIC_API_KEY`.
The AI model is configured in [`src/services/ai.service.ts`](src/services/ai.service.ts)
(`ANTHROPIC_MODEL`).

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
