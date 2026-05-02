import "server-only";

import { auth } from "@clerk/nextjs/server";
import { asc, sql } from "drizzle-orm";

import { db } from "@/db";
import { exercises } from "@/db/schema";

export async function listExercises() {
  return db.select().from(exercises).orderBy(asc(exercises.name));
}

export async function createExercise(input: { name: string }) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const name = input.name.trim();
  if (!name) throw new Error("Exercise name is required");

  const [existing] = await db
    .select()
    .from(exercises)
    .where(sql`lower(${exercises.name}) = lower(${name})`)
    .limit(1);

  if (existing) return existing;

  const [row] = await db.insert(exercises).values({ name }).returning();
  return row;
}
