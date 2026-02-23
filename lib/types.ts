export type Exercise = {
  id: string;
  name: string;
  aliases?: string[];
  createdAt: number;
};

export type RoutineItem = {
  exerciseId: string;
  defaultSets: number;
  defaultReps: number;
  defaultRestSec: number | null;
};

export type Routine = {
  id: string;
  name: string;
  items: RoutineItem[];
  createdAt: number;
  updatedAt: number;
};

export type Workout = {
  id: string;
  dateISO: string; // YYYY-MM-DD (Europe/Madrid semantics, stored as ISO date string)
  routineId: string | null;
  routineName: string;
  createdAt: number;
};

export type SetEntry = {
  id: string;
  workoutId: string;
  exerciseId: string;
  reps: number;
  weightKg: number | null;
  rpe: number | null;
  done: boolean;
  createdAt: number;
  updatedAt: number;
};

export type PR = {
  id: string; // exerciseId
  exerciseId: string;
  bestWeightKg: number;
  reps: number;
  achievedAt: number;
};

export type Settings = {
  id: "app";
  defaultRestSec: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  rpeEnabled: boolean;
};

export type WeeklyPlanEntry = {
  id: string; // dayIndex string
  dayIndex: number; // 0 = Monday ... 6 = Sunday
  routineId: string | null;
};
