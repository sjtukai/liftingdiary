import "server-only";

import { auth } from "@clerk/nextjs/server";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { sets, workoutExercises, workouts } from "@/db/schema";

async function resolveSetOwner(setId: string, userId: string) {
  const [row] = await db
    .select({ id: sets.id })
    .from(sets)
    .innerJoin(
      workoutExercises,
      eq(workoutExercises.id, sets.workoutExerciseId)
    )
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(and(eq(sets.id, setId), eq(workouts.userId, userId)))
    .limit(1);
  if (!row) throw new Error("Set not found");
}

async function resolveWorkoutExerciseOwner(
  workoutExerciseId: string,
  userId: string
) {
  const [row] = await db
    .select({ id: workoutExercises.id })
    .from(workoutExercises)
    .innerJoin(workouts, eq(workouts.id, workoutExercises.workoutId))
    .where(
      and(
        eq(workoutExercises.id, workoutExerciseId),
        eq(workouts.userId, userId)
      )
    )
    .limit(1);
  if (!row) throw new Error("Workout exercise not found");
}

export async function addSet(input: {
  workoutExerciseId: string;
  weight: number;
  reps: number;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await resolveWorkoutExerciseOwner(input.workoutExerciseId, userId);

  const [{ maxSetNumber }] = await db
    .select({
      maxSetNumber: sql<number | null>`max(${sets.setNumber})`,
    })
    .from(sets)
    .where(eq(sets.workoutExerciseId, input.workoutExerciseId));

  const nextSetNumber = (maxSetNumber ?? 0) + 1;

  const [row] = await db
    .insert(sets)
    .values({
      workoutExerciseId: input.workoutExerciseId,
      setNumber: nextSetNumber,
      weight: input.weight.toString(),
      reps: input.reps,
    })
    .returning();

  return row;
}

export async function deleteSet(input: { id: string }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await resolveSetOwner(input.id, userId);

  await db.delete(sets).where(eq(sets.id, input.id));
}
