# Data Mutations

This document defines **the only supported way** to perform data mutations (create/update/delete) in this application. These rules are not suggestions — they are strict requirements.

See also: [`data-fetching.md`](./data-fetching.md) for the read-side equivalent rules.

## Rule 1: Mutations Run via Server Actions Only

**ALL data mutations MUST be performed via Server Actions.**

This is non-negotiable. Do not mutate data in any of the following ways:

- ❌ **NOT** via Route Handlers (`app/api/**/route.ts`)
- ❌ **NOT** via client-side `fetch` / `axios` calls to an API
- ❌ **NOT** via Client Components talking directly to the database
- ❌ **NOT** via client-side libraries like SWR mutations, React Query mutations, Apollo mutations, etc.
- ❌ **NOT** via any other mechanism

✅ **ONLY** via Next.js Server Actions.

### Why

- A single, predictable write path makes the app easier to reason about and audit.
- Server Actions run on the server, keeping database credentials, query logic, and authorization checks off the client entirely.
- Eliminates the auth-bypass surface area that route handlers introduce.
- Mirrors the read-side rule (Server Components for reads, Server Actions for writes).

## Rule 2: Server Actions Live in Colocated `actions.ts` Files

**Every Server Action MUST be declared in a file named `actions.ts`, colocated with the route or feature that uses it.**

- Place `actions.ts` next to the page/component that calls the action (e.g. `src/app/workouts/new/actions.ts` alongside `src/app/workouts/new/page.tsx`).
- Each file MUST begin with `"use server"` at the top.
- Do **NOT** create a global `actions/` directory or scatter actions into arbitrary filenames.
- Do **NOT** mix Server Actions with unrelated server-only utilities in the same file.

### Why

- Colocation makes the relationship between UI and the mutations it triggers obvious.
- A consistent filename (`actions.ts`) makes every Server Action easy to find, grep, and review.
- Feature-local actions stay scoped to the feature that owns them.

### Example Layout

```
src/app/workouts/new/
├── page.tsx          // Server Component rendering the form
├── actions.ts        // "use server" — createWorkout action
└── form.tsx          // Client Component that calls createWorkout
```

## Rule 3: Server Actions Call Helpers in `/data` — Never the Database Directly

**Every mutation MUST go through a helper function in the `src/data` directory that wraps the Drizzle ORM call.**

- Server Actions call helpers from `src/data` (e.g. `createWorkout`, `updateExercise`, `deleteSet`).
- Server Actions do **NOT** import Drizzle, the `db` client, or schema tables directly.
- Each helper is a small, focused function that performs exactly one logical mutation.
- Helpers MUST use Drizzle ORM — no raw SQL, no other query builders.

### Why

- Centralizes authorization checks (see Rule 6) in one place — the `/data` layer.
- Makes it trivial to audit every write against the database.
- Keeps Server Action files focused on validation, orchestration, and revalidation.
- Mirrors the read-side rule: all DB access — read or write — funnels through `/data`.

### Example Shape

```ts
// src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { workouts } from "@/db/schema";

export async function createWorkout(input: { name: string; date: Date }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [row] = await db
    .insert(workouts)
    .values({ ...input, userId })
    .returning();
  return row;
}
```

```ts
// src/app/workouts/new/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createWorkout } from "@/data/workouts";

const CreateWorkoutSchema = z.object({
  name: z.string().min(1).max(100),
  date: z.coerce.date(),
});

export async function createWorkoutAction(input: z.infer<typeof CreateWorkoutSchema>) {
  const parsed = CreateWorkoutSchema.parse(input);
  const workout = await createWorkout(parsed);
  revalidatePath("/workouts");
  return workout;
}
```

## Rule 4: Server Action Parameters MUST Be Typed — No `FormData`

**Every Server Action MUST accept typed parameters. `FormData` is NOT allowed as a parameter type.**

- ❌ **NOT** `async function createWorkout(formData: FormData)`
- ❌ **NOT** passing actions directly as `<form action={createWorkout}>` where the action receives raw `FormData`
- ✅ Accept a typed object whose shape matches the Zod schema (see Rule 5).
- ✅ Invoke actions from Client Components that have already shaped the input into a typed object (e.g. via `react-hook-form` + a submit handler that calls the action).

### Why

- `FormData` is untyped and stringly-typed — it defeats TypeScript end-to-end.
- Forcing a typed parameter surface means the contract between caller and action is explicit and checkable at compile time.
- Validation (Rule 5) is cleaner when the input is already a structured object.

### Example Shape

```ts
// ✅ Good
export async function updateWorkoutAction(input: {
  id: string;
  name: string;
}) { ... }

// ❌ Bad — FormData param
export async function updateWorkoutAction(formData: FormData) { ... }
```

## Rule 5: Every Server Action MUST Validate Its Input with Zod

**Every Server Action MUST validate its arguments using a Zod schema before doing any work.**

- Define a Zod schema at the top of the `actions.ts` file (or import one from a shared location).
- Call `schema.parse(input)` (or `safeParse` with explicit error handling) as the **first** step inside the action body.
- Never trust the caller — even though Server Actions are called from your own Client Components, the transport is still the network and the payload can be forged.
- Derive the action's parameter type from the schema using `z.infer<typeof Schema>` so the types and runtime validation cannot drift apart.

### Why

- Server Actions are network endpoints. Any authenticated user can craft a request with arbitrary payloads — TypeScript types alone offer zero runtime protection.
- Zod produces clear error messages for malformed input and cleans/coerces values (e.g. `z.coerce.date()`).
- A single schema at the top of the action is the obvious place for a reviewer to check input constraints.

### Example Shape

```ts
"use server";

import { z } from "zod";
import { updateWorkout } from "@/data/workouts";

const UpdateWorkoutSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  notes: z.string().max(2000).optional(),
});

export async function updateWorkoutAction(
  input: z.infer<typeof UpdateWorkoutSchema>,
) {
  const parsed = UpdateWorkoutSchema.parse(input);
  return updateWorkout(parsed);
}
```

## Rule 6: Do NOT Call `redirect()` Inside Server Actions

**Server Actions MUST NOT use Next.js's `redirect()` function. Redirects MUST happen on the client, after the Server Action call resolves.**

- ❌ **NOT** `import { redirect } from "next/navigation"` inside an `actions.ts` file
- ❌ **NOT** calling `redirect("/somewhere")` at the end of a Server Action
- ✅ Return data (or a status) from the Server Action, then navigate client-side using `useRouter().push(...)` in the Client Component that invoked it.

### Why

- `redirect()` works by throwing a special error, which muddles error handling in the calling Client Component — legitimate errors and redirects become indistinguishable at the call site.
- Client-side navigation keeps control flow explicit: the component sees the action's result and decides what to do next (navigate, show a toast, reset the form, etc.).
- It keeps Server Actions pure: they mutate data and return a result, without coupling to routing concerns.

### Example Shape

```ts
// ✅ Good — action returns the new row, client navigates
// src/app/workouts/new/actions.ts
"use server";

import { z } from "zod";
import { createWorkout } from "@/data/workouts";

const CreateWorkoutSchema = z.object({ name: z.string().min(1) });

export async function createWorkoutAction(
  input: z.infer<typeof CreateWorkoutSchema>,
) {
  const parsed = CreateWorkoutSchema.parse(input);
  return createWorkout(parsed);
}
```

```tsx
// src/app/workouts/new/form.tsx
"use client";

import { useRouter } from "next/navigation";
import { createWorkoutAction } from "./actions";

export function NewWorkoutForm() {
  const router = useRouter();

  async function onSubmit(values: { name: string }) {
    const workout = await createWorkoutAction(values);
    router.push(`/workouts/${workout.id}`);
  }

  // ...
}
```

```ts
// ❌ Bad — redirect inside the action
"use server";
import { redirect } from "next/navigation";

export async function createWorkoutAction(input: { name: string }) {
  const workout = await createWorkout(input);
  redirect(`/workouts/${workout.id}`); // ❌ do this on the client instead
}
```

## Rule 7: Users Can ONLY Mutate Their Own Data

This rule is **the most important one in this document**, and it mirrors Rule 4 of `data-fetching.md`.

**A logged-in user MUST be able to mutate only their own data. They MUST NOT be able to create, update, or delete any other user's data under any circumstances.**

Every helper in `src/data` that writes user-scoped data MUST:

1. Resolve the current user's ID from the authenticated session (e.g. Clerk's `auth()` / `currentUser()`).
2. Attach that user ID to inserted rows, and include it as a `WHERE` predicate on every update/delete.
3. **Never** accept a user ID as a function argument from the caller as the source of truth. Always derive it from the session inside the helper.

### Example Shape

```ts
// src/data/workouts.ts
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { workouts } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function updateWorkout(input: { id: string; name: string }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [row] = await db
    .update(workouts)
    .set({ name: input.name })
    .where(and(eq(workouts.id, input.id), eq(workouts.userId, userId)))
    .returning();

  if (!row) throw new Error("Workout not found");
  return row;
}
```

### What This Prevents

- A malicious or buggy client cannot mutate another user's row by passing their ID — the helper ignores caller-supplied user IDs.
- Missing `WHERE userId = ...` clauses on updates/deletes are bugs that MUST be caught in review.
- IDOR (Insecure Direct Object Reference) vulnerabilities on the write side are structurally impossible when every mutation is scoped to `session.userId`.

### Reviewer Checklist

When reviewing any Server Action or `/data` mutation helper:

- [ ] Is the action declared in a colocated `actions.ts` file with `"use server"` at the top?
- [ ] Are the action's parameters typed as a structured object (NOT `FormData`)?
- [ ] Is there a Zod schema, and is `.parse()` the first thing the action body does?
- [ ] Is the action's parameter type derived from the schema via `z.infer`?
- [ ] Does the action delegate the actual DB write to a helper in `src/data` (no direct Drizzle/`db` imports in the action)?
- [ ] Does the `/data` helper resolve `userId` from the session (not from an argument)?
- [ ] For updates/deletes, does the query filter by BOTH the record ID AND the session `userId`?
- [ ] For inserts, is the session `userId` attached to the new row?
- [ ] Does the action call `revalidatePath` / `revalidateTag` where appropriate?
- [ ] Does the action avoid calling `redirect()` — with any required navigation handled client-side after the action resolves?

If any answer is "no" or "unsure", the change MUST NOT be merged.

## Summary

| Concern | Allowed | Not Allowed |
|---|---|---|
| Performing mutations | Server Actions | Route handlers, client-side `fetch`, direct DB from client |
| File location | Colocated `actions.ts` with `"use server"` | Global `actions/` dir, arbitrary filenames |
| Database access | Helpers in `src/data` using Drizzle ORM | Drizzle/`db` imports inside `actions.ts` |
| Action parameters | Typed object (`z.infer<typeof Schema>`) | `FormData` |
| Input validation | Zod `.parse()` as the first step in every action | Trusting caller-supplied input |
| Post-action navigation | Client-side `router.push(...)` after the action resolves | `redirect()` inside Server Actions |
| Authorization | `userId` from session, attached/enforced in `/data` | Trusting caller-supplied user IDs |
