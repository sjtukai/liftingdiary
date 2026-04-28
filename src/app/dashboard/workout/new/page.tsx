import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { NewWorkoutForm } from "./form";

export default async function NewWorkoutPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  return (
    <main className="flex flex-1 flex-col px-6 py-16 bg-zinc-50 dark:bg-black">
      <div className="mx-auto w-full max-w-2xl flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">New workout</h1>
          <p className="text-sm text-muted-foreground">
            Start a new workout by giving it a name and a start time.
          </p>
        </div>

        <NewWorkoutForm />
      </div>
    </main>
  );
}
