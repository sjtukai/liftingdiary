# Authentication

This document defines **the only supported way** to handle authentication in this application. These rules are strict requirements, not suggestions.

## Rule 1: Clerk is the Only Auth Provider

**All authentication MUST be handled by [Clerk](https://clerk.com/) via `@clerk/nextjs`.**

- ❌ **NO** custom auth, password hashing, session tables, or JWT handling.
- ❌ **NO** other auth providers (NextAuth/Auth.js, Supabase Auth, Lucia, Better Auth, etc.).
- ❌ **NO** rolling our own sign-in / sign-up forms.
- ✅ Use Clerk's hosted components, hooks, and server helpers exclusively.

### Why

- A single source of truth for identity eliminates entire classes of auth bugs.
- Clerk handles session rotation, MFA, and account recovery so we don't have to.
- Every `/data` helper's authorization check (see `data-fetching.md`) assumes the Clerk session is the identity of record.

## Rule 2: Middleware Must Wrap Every Route

**`clerkMiddleware()` MUST be active for the entire app.**

The middleware lives at `src/proxy.ts` (Next.js treats `proxy.ts` / `middleware.ts` as the request interceptor entry point). It sets up the Clerk request context that `auth()` and `currentUser()` rely on.

- Do **not** remove or narrow the middleware matcher without reviewing every route that calls `auth()`.
- Do **not** call `auth()` / `currentUser()` from a file that is excluded by the matcher — it will return `null`.

## Rule 3: Use Clerk's Server Helpers in Server Code

**In Server Components, Server Actions, and `/data` helpers, resolve identity via `auth()` or `currentUser()` from `@clerk/nextjs/server`.**

```ts
import { auth, currentUser } from "@clerk/nextjs/server";

// Prefer auth() when you only need the userId — it is cheaper.
const { userId } = await auth();

// Use currentUser() only when you need the full user object (email, name, etc.).
const user = await currentUser();
```

- ❌ **NEVER** accept a `userId` as an argument in a `/data` helper as the source of truth. Always derive it from `auth()` inside the helper. See `data-fetching.md` Rule 4.
- ❌ **NEVER** trust a `userId` passed from the client in a form, URL, or request body.
- ✅ Always treat `auth()` as the sole source of the authenticated user's identity.

### Unauthenticated Requests

If `userId` is `null` in a context that requires auth, throw:

```ts
const { userId } = await auth();
if (!userId) throw new Error("Unauthorized");
```

Do not silently return empty data — that masks bugs and leaks the existence of data.

## Rule 4: Use Clerk's Client Helpers in Client Code

**In Client Components, use Clerk's provided components and hooks from `@clerk/nextjs`.**

- `<SignInButton>`, `<SignUpButton>`, `<UserButton>` for auth entry points.
- `<Show when="signed-in">` / `<Show when="signed-out">` for conditional rendering based on auth state.
- `useUser()`, `useAuth()` hooks when the user object or session is needed in a client component.

Do **not** build bespoke sign-in/sign-up forms. Use Clerk's hosted components (or Clerk's `<SignIn />` / `<SignUp />` if a dedicated page is needed).

## Rule 5: `<ClerkProvider>` Wraps the App

**`<ClerkProvider>` MUST wrap the app in `src/app/layout.tsx`** so Clerk's client hooks and components work anywhere in the tree. Do not add additional `<ClerkProvider>` instances deeper in the tree.

## Rule 6: Protecting Routes

Prefer **data-layer authorization** (see `data-fetching.md` Rule 4) over page-level redirects:

- Every `/data` helper filters by `session.userId`, so even if an unauthenticated or wrong user reaches a page, they cannot read another user's data.
- For pages that must be signed-in only, additionally gate them in the Server Component:

  ```ts
  import { auth } from "@clerk/nextjs/server";
  import { redirect } from "next/navigation";

  export default async function Page() {
    const { userId } = await auth();
    if (!userId) redirect("/");
    // ...
  }
  ```

- Do **not** rely on hiding UI with `<Show when="signed-in">` as a security boundary — it is a UX convenience only. Authorization always happens in `/data`.

## Rule 7: User IDs in the Database

- The `userId` column on any user-scoped table stores **Clerk's user ID string** (e.g. `user_2abc...`) directly.
- Do **not** maintain a separate `users` table that mirrors Clerk for identity purposes. If profile data beyond what Clerk provides is needed, store it in a table keyed by Clerk's `userId`.

## Rule 8: Environment Variables

Clerk requires the following env vars:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

Never commit these. Never log them. Never expose `CLERK_SECRET_KEY` to the client (it must not be prefixed with `NEXT_PUBLIC_`).

## Summary

| Concern | Allowed | Not Allowed |
|---|---|---|
| Auth provider | Clerk (`@clerk/nextjs`) | Custom auth, other providers |
| Server identity | `auth()` / `currentUser()` from `@clerk/nextjs/server` | Client-supplied user IDs, request-body IDs |
| Client identity | Clerk components & hooks (`<UserButton>`, `useUser`, `<Show>`) | Custom sign-in forms, bespoke session handling |
| Middleware | `clerkMiddleware()` in `src/proxy.ts` covering all routes | Narrowed matchers without a full audit |
| Authorization | `WHERE userId = session.userId` in every `/data` helper | Trusting caller-supplied IDs, UI-only gating |
| User ID storage | Clerk's `userId` string as the FK on user-scoped tables | Shadow `users` table as identity source |
