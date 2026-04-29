import "server-only";

import { auth } from "@clerk/nextjs/server";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { startOfDay, endOfDay } from "date-fns";

import { db } from "@/db";
import { sets, workoutExercises, workouts } from "@/db/schema";

export async function createWorkout(input: { name: string; startedAt: Date }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [row] = await db
    .insert(workouts)
    .values({
      name: input.name,
      startedAt: input.startedAt,
      userId,
    })
    .returning();

  return row;
}

export type WorkoutForDay = {
  id: string;
  name: string;
  startedAt: Date;
  exerciseCount: number;
  setCount: number;
};

export async function getWorkoutById(id: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [row] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, id), eq(workouts.userId, userId)));

  if (!row) throw new Error("Workout not found");
  return row;
}

export async function updateWorkout(input: {
  id: string;
  name?: string;
  startedAt?: Date;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const [row] = await db
    .update(workouts)
    .set({
      ...(input.name !== undefined && { name: input.name }),
      ...(input.startedAt !== undefined && { startedAt: input.startedAt }),
    })
    .where(and(eq(workouts.id, input.id), eq(workouts.userId, userId)))
    .returning();

  if (!row) throw new Error("Workout not found");
  return row;
}

export async function getMyWorkoutsForDate(
  date: Date
): Promise<WorkoutForDay[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const dayStart = startOfDay(date);
  const dayEnd = endOfDay(date);

  const rows = await db
    .select({
      id: workouts.id,
      name: workouts.name,
      startedAt: workouts.startedAt,
      workoutExerciseId: workoutExercises.id,
      setId: sets.id,
    })
    .from(workouts)
    .leftJoin(
      workoutExercises,
      eq(workoutExercises.workoutId, workouts.id)
    )
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.startedAt, dayStart),
        lt(workouts.startedAt, dayEnd)
      )
    )
    .orderBy(asc(workouts.startedAt));

  const byId = new Map<
    string,
    {
      id: string;
      name: string;
      startedAt: Date;
      exerciseIds: Set<string>;
      setIds: Set<string>;
    }
  >();

  for (const row of rows) {
    let entry = byId.get(row.id);
    if (!entry) {
      entry = {
        id: row.id,
        name: row.name,
        startedAt: row.startedAt,
        exerciseIds: new Set(),
        setIds: new Set(),
      };
      byId.set(row.id, entry);
    }
    if (row.workoutExerciseId) entry.exerciseIds.add(row.workoutExerciseId);
    if (row.setId) entry.setIds.add(row.setId);
  }

  return Array.from(byId.values()).map((w) => ({
    id: w.id,
    name: w.name,
    startedAt: w.startedAt,
    exerciseCount: w.exerciseIds.size,
    setCount: w.setIds.size,
  }));
}
