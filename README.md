## Overview

assistant-glass is a research chat interface where users search the web by voice or text, and select result cards by looking at them. It pairs a webcam-based eye tracker with an AI agent that performs parallel web searches, renders results as a card grid, and resolves deictic references ("summarize this article") using the card the user is gazing at.

## Key capabilities

- Webcam eye tracking via WebGazer and MediaPipe Face Mesh with 300 ms dwell-based card selection
- AI research agent (Claude) that runs parallel web searches and fetches articles on demand
- Generative UI: search results render as a gaze-optimized two-column card grid via `@json-render/react`
- Voice input through the Web Speech Recognition API, piped directly into the chat prompt
- Privacy-first design: camera access is opt-in, toggled from the action bar

## Tech stack

| Layer        | Technology                                           |
|--------------|------------------------------------------------------|
| Framework    | Next.js 16 (App Router)                              |
| AI           | Vercel AI SDK (`ai`, `@ai-sdk/react`), Claude        |
| Eye tracking | WebGazer, MediaPipe Face Mesh                        |
| Rendering    | `@json-render/core`, `@json-render/react`, Shadcn UI |
| Search       | `@parallel-web/ai-sdk-tools`                         |
| Styling      | Tailwind CSS v4                                      |
| Testing      | Vitest, Testing Library                              |

## Getting started

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. Append `?demo=1` to load sample results without making live searches.

## Project structure

```text
app/            Next.js routes and API handler
components/     React components (chat, gaze tracking, UI primitives)
lib/agents/     AI agent definition and system prompt
lib/gaze/       Dwell-latch logic and coordinate normalization
lib/speech/     Web Speech Recognition hook
lib/tools/      AI SDK tool wrappers (search, article fetch)
lib/render/     json-render catalog and registry for result cards
public/         Static assets for WebGazer and MediaPipe
```

## Scripts

| Command          | Purpose              |
|------------------|----------------------|
| `pnpm dev`       | Start dev server     |
| `pnpm build`     | Production build     |
| `pnpm start`     | Serve production     |
| `pnpm test`      | Run tests once       |
| `pnpm test:watch` | Run tests in watch  |
