import { db } from "@/lib/db";

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportAllToCSV() {
  const exercises = await db.exercises.toArray();
  const workouts = await db.workouts.toArray();
  const sets = await db.sets.toArray();

  const exById = new Map(exercises.map(e => [e.id, e.name]));
  const wById = new Map(workouts.map(w => [w.id, w.dateISO]));

  const header = [
    "dateISO",
    "exercise",
    "reps",
    "weightKg",
    "rpe",
    "done",
    "createdAt",
  ];

  const rows = sets.map(s => [
    wById.get(s.workoutId) ?? "",
    exById.get(s.exerciseId) ?? "",
    String(s.reps),
    s.weightKg == null ? "" : String(s.weightKg).replace(".", ","),
    s.rpe == null ? "" : String(s.rpe),
    s.done ? "1" : "0",
    new Date(s.createdAt).toISOString(),
  ]);

  const csv = [header, ...rows].map(r => r.map(escapeCSV).join(";")).join("\n");
  download(`liquidlift-export-${new Date().toISOString().slice(0,10)}.csv`, csv, "text/csv;charset=utf-8");
}

function escapeCSV(v: string) {
  if (v.includes(";") || v.includes('"') || v.includes("\n")) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

export async function exportBackupJSON() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    routines: await db.routines.toArray(),
    weeklyPlan: await db.weeklyPlan.toArray(),
    workouts: await db.workouts.toArray(),
    sets: await db.sets.toArray(),
    prs: await db.prs.toArray(),
    settings: await db.settings.toArray(),
  };
  download(`liquidlift-backup-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload), "application/json;charset=utf-8");
}

export async function importBackupJSON(raw: string) {
  const data = JSON.parse(raw);
  if (!data || data.version !== 1) throw new Error("Unsupported");
  await db.transaction("rw", db.exercises, db.routines, db.weeklyPlan, db.workouts, db.sets, db.prs, db.settings, async () => {
    await Promise.all([
      db.exercises.clear(),
      db.routines.clear(),
      db.weeklyPlan.clear(),
      db.workouts.clear(),
      db.sets.clear(),
      db.prs.clear(),
      db.settings.clear(),
    ]);
    await db.exercises.bulkAdd(data.exercises ?? []);
    await db.routines.bulkAdd(data.routines ?? []);
    await db.weeklyPlan.bulkAdd(data.weeklyPlan ?? []);
    await db.workouts.bulkAdd(data.workouts ?? []);
    await db.sets.bulkAdd(data.sets ?? []);
    await db.prs.bulkAdd(data.prs ?? []);
    await db.settings.bulkAdd(data.settings ?? []);
  });
}
