# Data Fetching

This document defines **the only supported way** to fetch data in this application. These rules are not suggestions — they are strict requirements.

## Rule 1: Server Components Only

**ALL data fetching MUST be done via Server Components.**

This is non-negotiable. Do not fetch data in any of the following ways:

- ❌ **NOT** via Route Handlers (`app/api/**/route.ts`)
- ❌ **NOT** via Client Components (`"use client"`)
- ❌ **NOT** via `useEffect` + `fetch`
- ❌ **NOT** via client-side libraries like SWR, React Query, Apollo Client, etc.
- ❌ **NOT** via `getServerSideProps` / `getStaticProps` (these don't exist in the App Router anyway)
- ❌ **NOT** via any other mechanism

✅ **ONLY** via React Server Components (the default in the App Router).

### Why

- A single, predictable data-fetching path makes the app easier to reason about.
- Server Components keep database credentials, query logic, and sensitive data off the client entirely.
- Data flows top-down through the component tree, colocated with the UI that uses it.
- We avoid client-side loading states, waterfalls, and auth-bypass surface area that route handlers introduce.

### What About Mutations?

Mutations (create/update/delete) should use **Server Actions**, not route handlers. Server Actions run on the server and are the write-side equivalent of Server Components.

## Rule 2: All Database Queries Live in `/data`

**Every database query MUST go through a helper function in the `/data` directory.**

- Server Components and Server Actions call helpers from `/data`.
- They do **not** import Drizzle or talk to the database directly.
- Each helper is a small, focused function (e.g. `getWorkoutsForUser`, `getExerciseById`).

### Why

- Centralizes authorization checks (see Rule 4) in one place.
- Makes it trivial to audit every query against the database.
- Keeps UI code free of ORM concerns.

## Rule 3: Drizzle ORM Only — No Raw SQL

**All queries MUST use Drizzle ORM.**

- ❌ **NO** raw SQL strings.
- ❌ **NO** `db.execute(sql\`...\`)` with user-supplied values.
- ❌ **NO** query builders other than Drizzle.
- ✅ Use Drizzle's typed query API (`db.select().from(...)`, `db.query.xxx.findMany(...)`, etc.).

### Why

- Type safety across the schema.
- Uniform query style across the codebase.
- Eliminates an entire class of SQL-injection bugs.

## Rule 4: Users Can ONLY Access Their Own Data

This rule is **the most important one in this document.**

**A logged-in user MUST be able to access only their own data. They MUST NOT be able to access any other user's data under any circumstances.**

Every helper in `/data` that reads or writes user-scoped data MUST:

1. Resolve the current user's ID from the authenticated session (e.g. Clerk's `auth()` / `currentUser()`).
2. Include that user ID as a `WHERE` clause on every query that touches user-scoped tables.
3. **Never** accept a user ID as a function argument from the caller as the source of truth. Always derive it from the session inside the helper.

### Example Shape

```ts
// /data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { workouts } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getMyWorkouts() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  return db.select().from(workouts).where(eq(workouts.userId, userId));
}
```

### What This Prevents

- A bug in a component passing the wrong ID cannot leak another user's data — the helper ignores caller-supplied IDs.
- A missing `WHERE userId = ...` clause is a bug that MUST be caught in review.
- IDOR (Insecure Direct Object Reference) vulnerabilities are structurally impossible when every query is scoped to `session.userId`.

### Reviewer Checklist

When reviewing any change in `/data`:

- [ ] Does the helper resolve `userId` from the session (not from an argument)?
- [ ] Does every query include a `userId` predicate?
- [ ] For single-record lookups (e.g. `getWorkoutById`), does the query filter by BOTH the record ID AND the session `userId`?
- [ ] Are there any code paths that bypass the auth check?

If any answer is "no" or "unsure", the change MUST NOT be merged.

## Summary

| Concern | Allowed | Not Allowed |
|---|---|---|
| Fetching data | Server Components | Route handlers, client components, `useEffect` |
| Mutations | Server Actions | Route handlers, client-side `fetch` to APIs |
| Database access | Helpers in `/data` | Direct DB access from components/actions |
| Query style | Drizzle ORM | Raw SQL, other ORMs |
| Authorization | `WHERE userId = session.userId` on every query | Trusting caller-supplied IDs |
