import { Show } from "@clerk/nextjs";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-2xl flex flex-col items-center text-center gap-6">
        <h1 className="text-5xl font-bold tracking-tight text-black dark:text-zinc-50">
          Lifting Diary
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400 max-w-md">
          Log every set, track every PR, and watch your strength compound over time.
        </p>

        <Show when="signed-out">
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            Sign in or sign up in the top right to get started.
          </p>
        </Show>
        <Show when="signed-in">
          <div className="mt-4 rounded-lg border border-black/10 dark:border-white/10 p-6 w-full">
            <h2 className="text-xl font-semibold mb-2">Welcome back</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your workouts will appear here once you start logging them.
            </p>
          </div>
        </Show>
      </div>
    </main>
  );
}
