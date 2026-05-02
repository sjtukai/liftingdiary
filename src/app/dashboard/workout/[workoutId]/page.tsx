import { auth } from "@clerk/nextjs/server";
import { format } from "date-fns";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { listExercises } from "@/data/exercises";
import { getWorkoutExercisesWithSets } from "@/data/workout-exercises";
import { getWorkoutById } from "@/data/workouts";

import { WorkoutLogger } from "./logger";

export default async function WorkoutDetailPage({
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

  const [workoutExercises, catalog] = await Promise.all([
    getWorkoutExercisesWithSets(workoutId),
    listExercises(),
  ]);

  return (
    <main className="flex flex-1 flex-col px-6 py-16 bg-zinc-50 dark:bg-black">
      <div className="mx-auto w-full max-w-2xl flex flex-col gap-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">
              {workout.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Started {format(workout.startedAt, "do MMM yyyy")} at{" "}
              {format(workout.startedAt, "h:mm a")}
            </p>
          </div>
          <Link
            href={`/dashboard/workout/${workout.id}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            Edit details
          </Link>
        </div>

        <WorkoutLogger
          workoutId={workout.id}
          workoutExercises={workoutExercises}
          catalog={catalog}
        />
      </div>
    </main>
  );
}
