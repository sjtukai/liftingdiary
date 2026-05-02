import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";

import { getWorkoutById } from "@/data/workouts";
import { EditWorkoutForm } from "./form";

export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const { workoutId } = await params;
  let workout;
  try {
    workout = await getWorkoutById(workoutId);
  } catch {
    notFound();
  }

  return (
    <main className="flex flex-1 flex-col px-6 py-16 bg-zinc-50 dark:bg-black">
      <div className="mx-auto w-full max-w-2xl flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Edit workout</h1>
          <p className="text-sm text-muted-foreground">
            Update the workout name or start time.
          </p>
        </div>

        <EditWorkoutForm workout={workout} />
      </div>
    </main>
  );
}
