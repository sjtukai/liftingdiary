"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createExercise } from "@/data/exercises";
import {
  addWorkoutExercise,
  deleteWorkoutExercise,
  reorderWorkoutExercises,
} from "@/data/workout-exercises";
import { addSet, deleteSet } from "@/data/sets";

const AddExerciseSchema = z
  .object({
    workoutId: z.string().uuid(),
    exerciseId: z.string().uuid().optional(),
    newExerciseName: z.string().min(1).max(100).optional(),
  })
  .refine(
    (v) =>
      (v.exerciseId && !v.newExerciseName) ||
      (!v.exerciseId && v.newExerciseName),
    { message: "Provide exactly one of exerciseId or newExerciseName" }
  );

export async function addExerciseToWorkoutAction(
  input: z.infer<typeof AddExerciseSchema>
) {
  const parsed = AddExerciseSchema.parse(input);

  let exerciseId = parsed.exerciseId;
  if (!exerciseId && parsed.newExerciseName) {
    const exercise = await createExercise({ name: parsed.newExerciseName });
    exerciseId = exercise.id;
  }

  const row = await addWorkoutExercise({
    workoutId: parsed.workoutId,
    exerciseId: exerciseId!,
  });

  revalidatePath(`/dashboard/workout/${parsed.workoutId}`);
  revalidatePath("/dashboard");
  return row;
}

const DeleteWorkoutExerciseSchema = z.object({
  id: z.string().uuid(),
  workoutId: z.string().uuid(),
});

export async function deleteWorkoutExerciseAction(
  input: z.infer<typeof DeleteWorkoutExerciseSchema>
) {
  const parsed = DeleteWorkoutExerciseSchema.parse(input);
  await deleteWorkoutExercise({ id: parsed.id });
  revalidatePath(`/dashboard/workout/${parsed.workoutId}`);
  revalidatePath("/dashboard");
}

const ReorderSchema = z.object({
  workoutId: z.string().uuid(),
  orderedIds: z.array(z.string().uuid()).min(1),
});

export async function reorderWorkoutExercisesAction(
  input: z.infer<typeof ReorderSchema>
) {
  const parsed = ReorderSchema.parse(input);
  await reorderWorkoutExercises(parsed);
  revalidatePath(`/dashboard/workout/${parsed.workoutId}`);
}

const AddSetSchema = z.object({
  workoutExerciseId: z.string().uuid(),
  workoutId: z.string().uuid(),
  weight: z.number().nonnegative(),
  reps: z.number().int().nonnegative(),
});

export async function addSetAction(input: z.infer<typeof AddSetSchema>) {
  const parsed = AddSetSchema.parse(input);
  const row = await addSet({
    workoutExerciseId: parsed.workoutExerciseId,
    weight: parsed.weight,
    reps: parsed.reps,
  });
  revalidatePath(`/dashboard/workout/${parsed.workoutId}`);
  revalidatePath("/dashboard");
  return row;
}

const DeleteSetSchema = z.object({
  id: z.string().uuid(),
  workoutId: z.string().uuid(),
});

export async function deleteSetAction(
  input: z.infer<typeof DeleteSetSchema>
) {
  const parsed = DeleteSetSchema.parse(input);
  await deleteSet({ id: parsed.id });
  revalidatePath(`/dashboard/workout/${parsed.workoutId}`);
  revalidatePath("/dashboard");
}
