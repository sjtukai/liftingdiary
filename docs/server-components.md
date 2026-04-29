# Server Components

This document defines coding standards for React Server Components in this application.

## Rule 1: `params` MUST Be Awaited

**In Next.js 15+, `params` is a `Promise`. It MUST be awaited before accessing its properties.**

- ❌ **NOT** `params.workoutId` — this will not work; `params` is a Promise, not a plain object.
- ❌ **NOT** destructuring `params` directly — `{ workoutId }` from a Promise-shaped object is wrong.
- ✅ Await `params` first, then access its properties.

### Why

- Next.js 15 made `params` a Promise to support future rendering optimizations (async route resolution).
- Accessing properties on an un-awaited Promise will produce incorrect values at runtime.
- TypeScript catches this at compile time with the correct page prop types.

### Example Shape

```tsx
// ✅ Good — await params first
export default async function Page({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { workoutId } = await params;
  // ...
}
```

```tsx
// ❌ Bad — direct access (params is a Promise, not an object)
export default async function Page({
  params,
}: {
  params: { workoutId: string };
}) {
  const { workoutId } = params; // broken at runtime
}
```

## Rule 2: `searchParams` MUST Be Awaited

**In Next.js 15+, `searchParams` is also a `Promise`. It MUST be awaited before use.**

- ✅ Await `searchParams` before reading any query string values.
- ❌ Never access `searchParams` properties without awaiting first.

### Example Shape

```tsx
// ✅ Good
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  // ...
}
```
