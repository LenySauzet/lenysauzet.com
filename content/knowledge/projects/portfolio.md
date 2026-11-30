---
slug: portfolio
title: The Portfolio
year: '2026'
status: shipped
role: solo
context: personal
stack: [Next.js, React, TypeScript, Tailwind, shadcn/ui, Motion, next-intl, AI SDK, AI Gateway, Upstash Redis, Cloudflare Workers, Durable Objects, Vitest, Vercel]
repo: https://github.com/LenySauzet/lenysauzet.com
summary: >-
  The site you are on: one page in English and French, with a Dynamic Island and a command
  palette, the live cursors of the other visitors, and an AI version of me that answers about
  my work from what I have written, with its sources.
---

## Context

A portfolio usually says what someone can build. I wanted mine to show it: the page itself
is a small product, built with the same care as the work it presents, and its source is open.

## What I built

- **A page that behaves like an app**: a Dynamic Island that carries hints and announcements,
  a command palette with keyboard shortcuts, a masonry of projects laid out at build time so
  nothing moves on load, and media that sharpen out of a blurred placeholder as they come
  into view.
- **Live cursors**: the other visitors on the page appear as cursors, anonymously, with their
  selections and clicks, relayed by a Cloudflare Worker with one Durable Object room per
  language.
- **Ask Lény**: an assistant that answers as me, from a knowledge base I wrote by hand. Each
  answer is planned first (what to read, what to say, which button to offer), then written,
  with its sources, a call or an email when it makes sense, and follow-up questions. It runs
  on Claude through Vercel's AI Gateway, with rate limits, bot protection, zero data
  retention and a spending cap, and it is measured by a suite of evals scored by rules and
  by a model of another family.
- **Two languages and two themes**, with the same attention in each.

## Hard parts

Keeping the assistant honest and short: it must never invent a fact, never leak what it is
told to keep private, and still be useful when a question is not covered. That meant a
prompt of principles and examples rather than rules, a plan step before every answer, and
evals run before every change to it.
