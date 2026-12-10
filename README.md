<div align="center">
  <img src="app/icon.svg" width="56" height="56" alt="">
  <h1>The Portfolio of Lény Sauzet</h1>
  <p><em>Turning complex challenges into delightful &amp; fast products.</em></p>
  <p>
    <a href="https://lenysauzet.com">lenysauzet.com</a> ·
    <a href="https://blog.lenysauzet.com">Blog</a> ·
    <a href="https://lenysauzet.com/resume">Resume</a>
  </p>
</div>

<a href="https://lenysauzet.com"><img src="https://cdn.lenysauzet.com/portfolio/projects/portfolio/readme-loop.webp" alt="The portfolio: the work, the live cursors and the assistant"></a>

One page, in English and French, that presents my work as an AI & Software Engineer.
The page itself is part of it: other visitors move across it in real time, and an
assistant answers questions about the projects, grounded in what I wrote about them.

## Features

- 🤖 **An assistant on the page**: it answers about the work from a hand-written corpus
  and the blog, streams its answer, suggests follow-ups and takes dictation.
- 👥 **Live cursors**: every visitor sees the others point, select and pull frames,
  anonymously, in real time.
- ⌨️ **A command palette** (⌘K or Ctrl+K) to jump anywhere, copy the email, book a call
  or switch the theme, the language and the cursors.
- 🏝️ **A dynamic island** that announces what happens: a copied link, a download, the
  other language.
- 🗂️ **The work as a wall**: projects with their demos, laid out shortest column first.
- 🌍 **Two languages**, every page static, the resume in the page's language at
  `/resume`.

## How it works

```mermaid
flowchart LR
  visitor([Visitor]) --> site["Next.js on Vercel"]
  visitor -- "WebSocket" --> worker["Presence worker<br/>one Durable Object room per language"]
  visitor -- "media" --> cdn[("Cloudflare R2<br/>cdn.lenysauzet.com")]
  site -- "/api/ask" --> gateway["AI Gateway<br/>Claude Haiku 5.5 and fallbacks"]
  site -- "limit per visitor" --> redis[("Upstash Redis")]
  site -- "RSS and Markdown" --> blog["blog.lenysauzet.com"]
```

- **A question** goes to `POST /api/ask` (`app/api/ask/route.ts`). Guards run first, in
  order: the switch, the same origin, BotID, then the limit per visitor in Redis. The
  model reads a core that is always in the prompt (the profile, the FAQ, each project's
  summary), plans with one tool which stories and posts to open, then answers in two
  steps. The knowledge lives in `content/knowledge/`, the logic in `lib/assistant/`.
- **A voice question** is transcribed by Voxtral through the same gateway
  (`POST /api/ask/transcribe`), behind the same guards.
- **A cursor** travels as a small message to `workers/presence`, a Cloudflare Worker
  that relays it to everyone in the same room. Only visitors on the same layout see each
  other, so what one points at is where the other sees it (`lib/presence/`).
- **Everything else is static**: both languages are prerendered, and media comes from
  the CDN.

## Built with

| Product | What it does here |
|---|---|
| [Next.js 16](https://nextjs.org) | The App Router, every page prerendered in both languages |
| [Vercel](https://vercel.com) | Hosting, AI Gateway for every model call, BotID against bots |
| [AI SDK](https://ai-sdk.dev) | The assistant's stream, its tools and its follow-ups |
| [Cloudflare Workers](https://workers.cloudflare.com) | The presence worker and its Durable Object rooms |
| [Cloudflare R2](https://developers.cloudflare.com/r2/) | Images, videos and the resume, behind `cdn.lenysauzet.com` |
| [Upstash Redis](https://upstash.com) | The assistant's limit per visitor |
| [next-intl](https://next-intl.dev) | English at `/`, French at `/fr` |
| [Cal.com](https://cal.com) | Booking a call without leaving the page |
| [Evalite](https://evalite.dev) | The assistant's evals |

Plus React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Motion, Zustand and Vitest.

## Getting started

### Prerequisites

- [Bun](https://bun.sh) 1.4 or later, and Node.js 24 or later, which Next.js runs on
- Optionally, [portless](https://portless.sh), to serve the site at
  `https://lenysauzet.localhost` instead of a port

### Setup

```bash
git clone https://github.com/LenySauzet/lenysauzet.com.git
cd lenysauzet.com
bun install
(cd workers/presence && bun install)
cp .env.example .env.local
bun dev
```

The site runs on [localhost:3000](http://localhost:3000) and the presence worker on
`localhost:8787`, both from `bun dev`. With portless installed, run `portless` instead.

### Environment

Every variable is optional locally.

| Variable | What it does |
|---|---|
| `AI_GATEWAY_API_KEY` | Lets the assistant call its models. `vercel env pull` writes the project's token instead |
| `ASK_ENABLED` | `true` or `false` forces the assistant on or off; unset, it shows everywhere but in production |
| `ASK_MODEL` | Overrides the model, as `provider/model` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | The limit per visitor. Without them the assistant has no limit locally, and refuses to answer in production |

## Scripts

| Command | What it does |
|---|---|
| `bun dev` | The site and the presence worker together |
| `bun run build` | A production build |
| `bun start` | Serves the production build |
| `bun lint` | ESLint |
| `bun run type-check` | Generates the route types, then runs TypeScript |
| `bun run test` | Vitest, once (`bun test` is Bun's own runner and will not work) |
| `bun run knowledge` | What the assistant knows: the projects still untold, the blog, the core's size |
| `bun run evals` | The assistant against its evals, with real model calls, so it costs |
| `bun run evals:smoke` | One eval per behaviour, to iterate on a prompt |

In `workers/presence`: `bun run dev`, `bun run test` (in the Workers runtime) and
`bun run type-check`. CI runs lint, types, tests and the build on every pull request,
and the worker's checks beside them.

## Project structure

```
app/
├── [locale]/            # The page and the resume, in each language
├── _components/         # The island, the palette, the home page and its parts
└── api/ask/             # The assistant's routes: answers and dictation
components/
├── ui/                  # shadcn/ui primitives
├── icons/               # Animated icons
└── shared/              # The logo, the hatching, the selection frame
content/
├── projects.ts          # The work, card by card
├── clients.ts           # The logos
└── knowledge/           # What the assistant knows: profile, stories, FAQ
lib/
├── assistant/           # Guards, instructions, tools, the answer stream, dictation
├── ask/                 # The assistant on the page: its protocol and conversation
├── presence/            # Live cursors: wire protocol, placement, motion
├── commands/            # The palette's commands and shortcuts
└── ...                  # Media, SEO, theme, and what every domain shares
messages/                # Every sentence, in English and French
evals/                   # The assistant's evals
workers/presence/        # The Cloudflare Worker behind the live cursors
```

[`CLAUDE.md`](CLAUDE.md) holds the conventions, and `.claude/rules/` the details by path.

## License

The code is under the [MIT License](LICENSE). The content (texts, images, videos, the
resume and the assistant's knowledge) is not: it stays © Lény Sauzet.
