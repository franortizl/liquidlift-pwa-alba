import { db } from "@/lib/db";
import { nanoid } from "nanoid";
import type { Routine } from "@/lib/types";

export async function ensureTodayWorkout(dayRoutineId: string | null, routines: Routine[]) {
  const today = new Date();
  const iso = today.toISOString().slice(0, 10);

  // If we already have a workout today, reuse it
  const existing = await db.workouts.where("dateISO").equals(iso).first();
  if (existing) return { workoutId: existing.id };

  // choose routine
  const routine = dayRoutineId ? routines.find(r => r.id === dayRoutineId) : null;
  const id = nanoid();

  await db.workouts.add({
    id,
    dateISO: iso,
    routineId: routine?.id ?? null,
    routineName: routine?.name ?? "Libre",
    createdAt: Date.now(),
  });

  return { workoutId: id };
}
