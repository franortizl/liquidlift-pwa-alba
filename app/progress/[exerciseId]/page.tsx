"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { LineChart } from "@/components/charts/LineChart";
import { formatKg } from "@/lib/units";

export default function ExerciseProgressPage() {
  const params = useParams<{ exerciseId: string }>();
  const exerciseId = params.exerciseId;

  const ex = useLiveQuery(() => db.exercises.get(exerciseId), [exerciseId]);
  const sets = useLiveQuery(async () => {
    const all = await db.sets.where("exerciseId").equals(exerciseId).toArray();
    // only done sets with weight
    return all.filter(s => s.done && s.weightKg != null).sort((a,b) => a.createdAt - b.createdAt);
  }, [exerciseId]);

  const workouts = useLiveQuery(async () => db.workouts.toArray(), []);

  const points = useMemo(() => {
    // group by dateISO, take max weight
    const m = new Map<string, number>();
    (sets ?? []).forEach(s => {
      const w = (workouts ?? []).find(x => x.id === s.workoutId);
      const date = w?.dateISO ?? new Date(s.createdAt).toISOString().slice(0,10);
      const val = Number(s.weightKg ?? 0);
      m.set(date, Math.max(m.get(date) ?? 0, val));
    });
    return Array.from(m.entries()).sort((a,b) => a[0].localeCompare(b[0]))
      .map(([date, val]) => ({ x: date.slice(5), y: val }));
  }, [sets, workouts]);

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">{ex?.name ?? "Ejercicio"}</h1>
      </div>

      <Card>
        <div className="label">Evolución (máximo por día)</div>
        <LineChart points={points} />
      </Card>

      <Card>
        <div className="label">Historial</div>
        <div className="stack tight">
          {(sets ?? []).slice().reverse().slice(0, 30).map((s) => {
            const w = (workouts ?? []).find(x => x.id === s.workoutId);
            return (
              <div key={s.id} className="rowBetween">
                <div className="muted">{w?.dateISO ?? "—"}</div>
                <div className="label">{formatKg(s.weightKg!)} × {s.reps}</div>
              </div>
            );
          })}
          {(sets ?? []).length === 0 && <div className="muted">Aún no hay sets marcados ✅.</div>}
        </div>
      </Card>
    </div>
  );
}
