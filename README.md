# lenysauzet.com

The portfolio of [Lény Sauzet](https://lenysauzet.com), AI & Software Engineer. Live at
**[lenysauzet.com](https://lenysauzet.com)**, in English and French.

[![The portfolio](https://cdn.lenysauzet.com/portfolio/projects/portfolio/cover.jpg)](https://lenysauzet.com)

## What's inside

- **One page of work**: projects with their demos, the clients, a footer that reads the
  visit live.
- **An assistant** that answers questions about the work, grounded in a story per
  project, the FAQ and the [blog](https://blog.lenysauzet.com), on the AI SDK through
  Vercel AI Gateway, with dictation.
- **Live cursors**: every visitor sees the others, through a Cloudflare Worker holding
  one Durable Object room.
- **A command palette** (⌘K or Ctrl+K) and a dynamic island, as on the
  blog.
- **The resume** at `/resume`, in the page's language.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Motion,
next-intl, the AI SDK, run with Bun, tested with Vitest and Evalite, deployed on Vercel.
The presence worker runs on Cloudflare Workers; media lives on Cloudflare R2 behind
`cdn.lenysauzet.com`.

## Running it

```bash
bun install
(cd workers/presence && bun install)
cp .env.example .env.local   # every variable is optional
bun dev                      # the site on :3000, the presence worker on :8787
```

| Variable | Without it |
|---|---|
| `AI_GATEWAY_API_KEY` | The assistant cannot answer (`vercel env pull` writes the project's token instead) |
| `ASK_ENABLED` | The assistant shows everywhere but in production |
| `ASK_MODEL` | The default model |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | No limit per visitor on the assistant |

Before a pull request, run what CI runs:

```bash
bun lint && bun run type-check && bun run test && bun run build
(cd workers/presence && bun run type-check && bun run test)
```

`bun run test`, not `bun test`, which is Bun's own runner. `bun run evals` runs the
assistant against its evals with real model calls, so it costs.

## Layout

```
app/[locale]/       the page and the resume, in each language
app/api/ask/        the assistant's route
components/         the shadcn primitives, the icons, what is not tied to a page
content/            the projects, the clients, what the assistant knows
lib/                logic by domain: assistant, commands, presence, media, seo
messages/, i18n/    every sentence, per language, and the routing between them
workers/presence/   the Cloudflare Worker behind the live cursors
```

[`CLAUDE.md`](CLAUDE.md) holds the conventions, and `.claude/rules` the details by path.

## License

The code is under the [MIT License](LICENSE). The content (texts, images, videos, the
resume and the assistant's knowledge) is not: it stays © Lény Sauzet.
