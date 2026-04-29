# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Code Generation Guidelines

**Before generating or modifying any code, Claude Code MUST ALWAYS first read the relevant documentation file(s) in the `/docs` directory at the repository root.** These files are the source of truth for project conventions, design decisions, and implementation guidelines.

- Always check `/docs` for a file matching the domain of the task before writing code.
- If multiple docs apply, read all relevant ones.
- If no matching doc exists, proceed based on the rest of this file and existing code conventions — but mention which `/docs` topic would have been useful so it can be added later.
- Treat `/docs` guidance as overriding general defaults whenever there is a conflict.

- /docs/ui.md
- /docs/auth.md
- /docs/routing.md
- /docs/data-fetching.md
- /docs/data-mutations.md
- /docs/server-components.md

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
npm start        # Start production server (requires build first)
```

No test framework is configured yet.

## Architecture

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4

All application code lives under `src/app/` using the Next.js App Router convention:

- `src/app/layout.tsx` — root HTML shell; loads Geist/Geist Mono fonts, applies `globals.css`
- `src/app/page.tsx` — root route (`/`)
- `src/app/globals.css` — Tailwind import + CSS custom properties for light/dark theming via `prefers-color-scheme`

**Path alias:** `@/*` maps to `./src/*` — use for all imports (e.g. `@/components/...`).

**Theming:** Light/dark mode is handled via CSS custom properties (`--background`, `--foreground`) defined in `globals.css` with a `@theme inline` block wiring them into Tailwind.

**Tailwind v4 note:** Config is PostCSS-only (`postcss.config.mjs` using `@tailwindcss/postcss`). There is no `tailwind.config.*` file — customizations go in `globals.css` under `@theme`.
