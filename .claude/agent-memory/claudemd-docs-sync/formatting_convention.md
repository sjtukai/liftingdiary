---
name: /docs list formatting convention in CLAUDE.md
description: Exact bullet style, path format, and ordering used for /docs entries in CLAUDE.md
type: project
---

Entries in the CLAUDE.md docs list use the format `- /docs/filename.md` (hyphen, single space, leading slash, lowercase filename, `.md` extension).

Ordering is **not alphabetical** — it appears to be logical/topical. Observed order as of 2026-04-29:
1. ui.md
2. auth.md
3. routing.md  (added 2026-04-29, placed near auth since routing docs cover middleware-based Clerk protection)
4. data-fetching.md
5. data-mutations.md
6. server-components.md

**Why:** Preserving the topical grouping keeps related concerns adjacent (auth/routing together, data-fetching/data-mutations together).

**How to apply:** When adding a new doc, place it near topically-related entries rather than forcing alphabetical order. Match the `- /docs/name.md` format exactly.
