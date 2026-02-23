import Dexie, { type Table } from "dexie";
import type { Exercise, Routine, Workout, SetEntry, PR, Settings, WeeklyPlanEntry } from "@/lib/types";

class LiquidLiftDB extends Dexie {
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  workouts!: Table<Workout, string>;
  sets!: Table<SetEntry, string>;
  prs!: Table<PR, string>;
  settings!: Table<any, string>; // app + timer
  weeklyPlan!: Table<WeeklyPlanEntry, string>;

  constructor() {
    super("liquidlift");
    this.version(1).stores({
      exercises: "id, name",
      routines: "id, name, updatedAt",
      workouts: "id, dateISO, routineId",
      sets: "id, workoutId, exerciseId, createdAt, done",
      prs: "id, exerciseId",
      settings: "id",
      weeklyPlan: "id, dayIndex, routineId",
    });
  }
}

export const db = new LiquidLiftDB();
