"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { createWorkout } from "@/data/workouts";

const CreateWorkoutSchema = z.object({
  name: z.string().min(1).max(100),
  startedAt: z.coerce.date(),
});

export async function createWorkoutAction(
  input: z.infer<typeof CreateWorkoutSchema>,
) {
  const parsed = CreateWorkoutSchema.parse(input);
  const workout = await createWorkout(parsed);
  revalidatePath("/dashboard");
  return workout;
}
