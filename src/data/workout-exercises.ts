import "server-only";

import { auth } from "@clerk/nextjs/server";
import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { exercises, sets, workoutExercises, workouts } from "@/db/schema";

export type WorkoutExerciseWithSets = {
  id: string;
  order: number;
  exerciseId: string;
  exerciseName: string;
  sets: {
    id: string;
    setNumber: number;
    weight: string | null;
    reps: number | null;
  }[];
};

async function assertOwnsWorkout(workoutId: string, userId: string) {
  const [row] = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .limit(1);
  if (!row) throw new Error("Workout not found");
}

async function assertOwnsWorkoutExercise(
  workoutExerciseId: string,
  userId: string
) {
  const [row] = await db
    .select({ id: workoutExercises.id, workoutId: workoutExercises.workoutId })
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
  return row;
}

export async function getWorkoutExercisesWithSets(
  workoutId: string
): Promise<WorkoutExerciseWithSets[]> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await assertOwnsWorkout(workoutId, userId);

  const rows = await db
    .select({
      id: workoutExercises.id,
      order: workoutExercises.order,
      exerciseId: workoutExercises.exerciseId,
      exerciseName: exercises.name,
      setId: sets.id,
      setNumber: sets.setNumber,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(workoutExercises)
    .innerJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(eq(workoutExercises.workoutId, workoutId))
    .orderBy(asc(workoutExercises.order), asc(sets.setNumber));

  const byId = new Map<string, WorkoutExerciseWithSets>();
  for (const row of rows) {
    let entry = byId.get(row.id);
    if (!entry) {
      entry = {
        id: row.id,
        order: row.order,
        exerciseId: row.exerciseId,
        exerciseName: row.exerciseName,
        sets: [],
      };
      byId.set(row.id, entry);
    }
    if (row.setId && row.setNumber !== null) {
      entry.sets.push({
        id: row.setId,
        setNumber: row.setNumber,
        weight: row.weight,
        reps: row.reps,
      });
    }
  }

  return Array.from(byId.values());
}

export async function addWorkoutExercise(input: {
  workoutId: string;
  exerciseId: string;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await assertOwnsWorkout(input.workoutId, userId);

  const [{ maxOrder }] = await db
    .select({
      maxOrder: sql<number | null>`max(${workoutExercises.order})`,
    })
    .from(workoutExercises)
    .where(eq(workoutExercises.workoutId, input.workoutId));

  const nextOrder = (maxOrder ?? -1) + 1;

  const [row] = await db
    .insert(workoutExercises)
    .values({
      workoutId: input.workoutId,
      exerciseId: input.exerciseId,
      order: nextOrder,
    })
    .returning();

  return row;
}

export async function deleteWorkoutExercise(input: { id: string }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await assertOwnsWorkoutExercise(input.id, userId);

  await db.delete(workoutExercises).where(eq(workoutExercises.id, input.id));
}

export async function reorderWorkoutExercises(input: {
  workoutId: string;
  orderedIds: string[];
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await assertOwnsWorkout(input.workoutId, userId);

  await db.transaction(async (tx) => {
    for (let i = 0; i < input.orderedIds.length; i++) {
      await tx
        .update(workoutExercises)
        .set({ order: i })
        .where(
          and(
            eq(workoutExercises.id, input.orderedIds[i]),
            eq(workoutExercises.workoutId, input.workoutId)
          )
        );
    }
  });
}

export { assertOwnsWorkoutExercise };
