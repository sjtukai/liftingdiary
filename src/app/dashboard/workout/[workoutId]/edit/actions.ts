"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { updateWorkout } from "@/data/workouts";

const UpdateWorkoutSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  startedAt: z.coerce.date(),
});

export async function updateWorkoutAction(
  input: z.infer<typeof UpdateWorkoutSchema>,
) {
  const parsed = UpdateWorkoutSchema.parse(input);
  const workout = await updateWorkout(parsed);
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/workout/${parsed.id}`);
  return workout;
}
