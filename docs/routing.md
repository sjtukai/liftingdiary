# Routing

This document defines **the only supported way** to structure and protect routes in this application. These rules are strict requirements, not suggestions.

## Rule 1: All Application Routes Live Under `/dashboard`

**Every route in this app — other than the public landing page at `/` — MUST be served from `/dashboard` or a subpath of it.**

- ✅ `/dashboard` — the main application entry for signed-in users
- ✅ `/dashboard/workout/new` — sub-route for creating a workout
- ✅ `/dashboard/workout/[workoutId]` — sub-route for viewing/editing a specific workout
- ❌ `/workout/new` — top-level app routes outside `/dashboard` are **not allowed**
- ❌ `/settings`, `/profile`, etc. at the root — these MUST live at `/dashboard/settings`, `/dashboard/profile`, etc.

### Why

- A single URL namespace for authenticated app surface makes route protection trivial: one rule covers the whole app.
- It keeps the marketing/public surface (`/`) cleanly separated from the product surface (`/dashboard/*`).
- Middleware-based protection (Rule 2) becomes a simple prefix check, which is easier to reason about and harder to bypass than per-route gating.

### Folder Shape

All app code lives under `src/app/dashboard/`:

```
src/app/
  page.tsx                          # public landing at /
  layout.tsx                        # root shell (ClerkProvider lives here)
  dashboard/
    page.tsx                        # /dashboard
    workout/
      new/page.tsx                  # /dashboard/workout/new
      [workoutId]/page.tsx          # /dashboard/workout/:workoutId
```

## Rule 2: Route Protection Happens in Middleware

**All routes under `/dashboard` MUST be protected in `src/proxy.ts` (Next.js middleware) using Clerk's `auth.protect()`.**

- ✅ Protection is declarative, lives in one file, and runs before any route code executes.
- ❌ **DO NOT** re-implement auth gating in each `/dashboard/**` page with `auth()` + `redirect("/")`. Middleware is the single source of truth for "is this user allowed on this URL."
- ❌ **DO NOT** narrow or remove the middleware matcher such that `/dashboard/**` stops being covered.

### Why

- Middleware runs at the edge before the page renders, so unauthenticated users never trigger a server render or data fetch they shouldn't.
- Centralizing the protection rule in one place means adding a new `/dashboard/**` route automatically inherits protection — you cannot forget.
- Relying on per-page `auth()` checks is easy to forget on new routes and produces inconsistent redirect behavior across the app.

### Required Middleware Shape

```ts
// src/proxy.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
```

Key points:

- The matcher MUST still cover the whole app so the Clerk request context is available to every route (see `auth.md` Rule 2).
- The `/dashboard(.*)` route matcher MUST include the `(.*)` suffix so every nested path is covered.
- `auth.protect()` handles the redirect to sign-in; do not reimplement it.

## Rule 3: The Root Route Is the Only Public Route

**`/` is the only unauthenticated route.** It serves as the landing/sign-in entry point.

- Signed-out users landing on any `/dashboard/**` URL are redirected to sign-in by middleware.
- Signed-in users land on `/dashboard` as their effective home.
- If additional public routes are ever added (e.g. `/pricing`, `/about`), they MUST live at the root — **never** under `/dashboard` — so Rule 2's prefix check continues to hold.

## Rule 4: Do Not Duplicate Auth Checks in Pages

**Because middleware guarantees the user is signed-in for every `/dashboard/**` route, page components under `/dashboard` MUST NOT include redundant `auth()` + `redirect("/")` checks.**

- ✅ Call `auth()` in a page to **use** the `userId` (e.g. pass it to a `/data` helper).
- ❌ Do not re-check `if (!userId) redirect("/")` — middleware has already done this.
- ✅ Data-layer authorization (filtering by `session.userId`) still applies unconditionally — see `auth.md` Rule 6 and `data-fetching.md` Rule 4.

### Why

- Duplicated checks drift out of sync with middleware and create confusing redirect loops.
- They imply that middleware protection is optional, which it is not.

## Summary

| Concern | Allowed | Not Allowed |
|---|---|---|
| App route location | Everything under `/dashboard/**` | Top-level app routes outside `/dashboard` |
| Public routes | `/` only | Public pages under `/dashboard` |
| Route protection | `auth.protect()` in `src/proxy.ts` for `/dashboard(.*)` | Per-page `auth()` + `redirect()` gating |
| Middleware matcher | Covers the whole app; `/dashboard(.*)` protected subset | Narrowed matchers that exclude `/dashboard/**` |
| Page-level identity use | `auth()` to read `userId` for data calls | `auth()` used as a gate under `/dashboard` |
