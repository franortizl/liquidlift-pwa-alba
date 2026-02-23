import { db } from "@/lib/db";
import { nanoid } from "nanoid";

const seedExercises = [
  { name: "Press banca", aliases: ["banca", "bench press", "press de banca"] },
  { name: "Sentadilla", aliases: ["squat", "sentadillas"] },
  { name: "Peso muerto", aliases: ["deadlift", "pm"] },
  { name: "Press militar", aliases: ["overhead press", "press hombro"] },
  { name: "Dominadas", aliases: ["pull ups", "dominada"] },
  { name: "Remo con barra", aliases: ["remo barra", "barbell row"] },
  { name: "Jalón al pecho", aliases: ["lat pulldown", "jalon"] },
  { name: "Curl bíceps", aliases: ["curl biceps", "curl"] },
  { name: "Fondos", aliases: ["dips", "fondo"] },
  { name: "Press inclinado", aliases: ["inclinado", "incline press"] },
  { name: "Elevaciones laterales", aliases: ["laterales", "lateral raise"] },
  { name: "Extensión tríceps", aliases: ["triceps", "pushdown"] },
  { name: "Prensa", aliases: ["leg press"] },
  { name: "Hip thrust", aliases: ["empuje cadera", "hipthrust"] },
  { name: "Gemelos", aliases: ["pantorrilla", "calf raise"] },
  { name: "Abdominales", aliases: ["abs", "crunch"] },
];

export async function seedIfEmpty() {
  const exCount = await db.exercises.count();
  if (exCount === 0) {
    await db.exercises.bulkAdd(
      seedExercises.map((e) => ({
        id: nanoid(),
        name: e.name,
        aliases: e.aliases,
        createdAt: Date.now(),
      }))
    );
  }

  const settings = await db.settings.get("app");
  if (!settings) {
    await db.settings.put({
      id: "app",
      defaultRestSec: 120,
      soundEnabled: false,
      vibrationEnabled: true,
      notificationsEnabled: false,
      rpeEnabled: true,
    });
  }

  // Default weekly plan (empty entries for 0..6)
  const wpCount = await db.weeklyPlan.count();
  if (wpCount === 0) {
    await db.weeklyPlan.bulkAdd(new Array(7).fill(0).map((_, i) => ({
      id: String(i),
      dayIndex: i,
      routineId: null,
    })));
  }
}
