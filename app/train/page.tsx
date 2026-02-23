"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { TimerPill } from "@/components/TimerPill";
import { startRest, useRestTimer } from "@/components/timer/useRestTimer";
import type { ParsedLine } from "@/lib/parser";
import { parseQuickEntry, resolveExercisesForParsed } from "@/lib/parser";
import { nanoid } from "nanoid";
import { weekdayMon0 } from "@/lib/time";
import { formatKg } from "@/lib/units";
import { ensureTodayWorkout } from "@/lib/workout";

export default function TrainPage() {
  const settings = useLiveQuery(() => db.settings.get("app"), []);
  const routines = useLiveQuery(() => db.routines.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const weekly = useLiveQuery(() => db.weeklyPlan.toArray(), []);
  const rest = useRestTimer();

  const [workoutId, setWorkoutId] = useState<string | null>(null);
  const workout = useLiveQuery(async () => workoutId ? db.workouts.get(workoutId) : null, [workoutId]);

  const routine = useLiveQuery(async () => {
    if (!workout?.routineId) return null;
    return db.routines.get(workout.routineId);
  }, [workout?.routineId]);

  const sets = useLiveQuery(async () => {
    if (!workoutId) return [];
    return db.sets.where("workoutId").equals(workoutId).sortBy("createdAt");
  }, [workoutId]);

  const dayRoutineId = useMemo(() => {
    const d = weekdayMon0(new Date());
    return (weekly ?? []).find(x => x.dayIndex === d)?.routineId ?? null;
  }, [weekly]);

  useEffect(() => {
    (async () => {
      const res = await ensureTodayWorkout(dayRoutineId, routines ?? []);
      setWorkoutId(res.workoutId);
    })();
  }, [dayRoutineId, (routines ?? []).length]);

  const byExercise = useMemo(() => {
    const m = new Map<string, typeof sets>();
    (sets ?? []).forEach(s => {
      const arr = m.get(s.exerciseId) ?? [];
      arr.push(s);
      m.set(s.exerciseId, arr);
    });
    return m;
  }, [sets]);

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickText, setQuickText] = useState("");
  const [parsed, setParsed] = useState<ParsedLine[]>([]);
  const [pendingNew, setPendingNew] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setParsed(parseQuickEntry(quickText));
  }, [quickText]);

  const routineName = workout?.routineName ?? (routine?.name ?? "Entreno");

  async function changeRoutine() {
    // quick picker: choose a routine and attach to today's workout
    const pick = prompt("Escribe el nombre exacto de la rutina (o vacío para quitar):\n" + (routines ?? []).map(r=>`- ${r.name}`).join("\n"));
    if (!workoutId) return;
    if (!pick) {
      await db.workouts.update(workoutId, { routineId: null, routineName: "Libre" });
      return;
    }
    const r = (routines ?? []).find(x => x.name.trim().toLowerCase() === pick.trim().toLowerCase());
    if (!r) {
      alert("No encontrada. Ve a Rutinas para editar/crear.");
      return;
    }
    await db.workouts.update(workoutId, { routineId: r.id, routineName: r.name });
  }

  async function addSet(exerciseId: string, reps: number, weightKg: number | null, rpe: number | null) {
    if (!workoutId) return;
    const id = nanoid();
    await db.sets.add({
      id,
      workoutId,
      exerciseId,
      reps,
      weightKg,
      rpe,
      done: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  async function toggleDone(setId: string, done: boolean, restSec: number) {
    await db.sets.update(setId, { done, updatedAt: Date.now() });
    if (done) {
      startRest(restSec, settings);
    }
  }

  async function deleteSet(setId: string) {
    await db.sets.delete(setId);
  }

  function restForExercise(exerciseId: string) {
    const def = settings?.defaultRestSec ?? 120;
    const inRoutine = routine?.items.find(i => i.exerciseId === exerciseId)?.defaultRestSec;
    return inRoutine ?? def;
  }

  const routineExercises = useMemo(() => {
    if (routine?.items?.length) {
      return routine.items.map(i => (exercises ?? []).find(e => e.id === i.exerciseId)).filter(Boolean);
    }
    // fallback: show exercises that have sets in this workout
    const ids = new Set((sets ?? []).map(s => s.exerciseId));
    return (exercises ?? []).filter(e => ids.has(e.id));
  }, [routine, exercises, sets]);

  async function applyQuickEntry() {
    if (!workoutId) return;
    const resolved = resolveExercisesForParsed(parsed, exercises ?? []);
    // Create missing exercises if user toggled them (default yes)
    for (const item of resolved) {
      if (item.matchType === "new") {
        if (pendingNew[item.lineKey] === false) continue;
        await db.exercises.add({
          id: item.exerciseId,
          name: item.exerciseName,
          aliases: item.exerciseAliases,
          createdAt: Date.now(),
        });
      }
    }
    // Add sets
    for (const item of resolved) {
      const setsN = item.sets ?? 1;
      const reps = item.reps ?? 10;
      for (let i=0;i<setsN;i++) {
        await addSet(item.exerciseId, reps, item.weightKg ?? null, item.rpe ?? null);
      }
    }
    setQuickOpen(false);
    setQuickText("");
  }

  const resolvedPreview = useMemo(() => resolveExercisesForParsed(parsed, exercises ?? []), [parsed, exercises]);

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="title">{routineName}</h1>
          <p className="muted">✅ Marca la serie → descanso automático</p>
        </div>
        <Button size="lg" onClick={() => setQuickOpen(true)}>Entrada rápida</Button>
      </div>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">Rutina de hoy</div>
            <div className="muted">{routine?.name ?? "Libre / sin rutina"}</div>
          </div>
          <Button variant="ghost" onClick={changeRoutine}>Cambiar</Button>
        </div>
      </Card>

      <div className="stack">
        {routineExercises.map((ex: any) => {
          const exSets = byExercise.get(ex.id) ?? [];
          const last = exSets.slice().reverse().find(s => s.done) ?? exSets.slice().reverse()[0];
          const defaultReps = routine?.items.find(i => i.exerciseId === ex.id)?.defaultReps ?? 10;
          const restSec = restForExercise(ex.id);

          return (
            <Card key={ex.id}>
              <div className="rowBetween">
                <div>
                  <div className="label">{ex.name}</div>
                  <div className="muted">Descanso: {restSec}s</div>
                </div>
                <Button variant="ghost" onClick={() => addSet(ex.id, defaultReps, last?.weightKg ?? null, last?.rpe ?? null)}>+ Serie</Button>
              </div>

              <div className="stack tight">
                {exSets.map((s) => (
                  <div key={s.id} className="setRow">
                    <button
                      className={"check " + (s.done ? "on" : "")}
                      onClick={() => toggleDone(s.id, !s.done, restSec)}
                      aria-label="Marcar serie"
                    >
                      {s.done ? "✓" : ""}
                    </button>
                    <div className="setMain">
                      <div className="setTop">
                        <span className="setVal">{s.reps} reps</span>
                        <span className="dot">•</span>
                        <span className="setVal">{s.weightKg == null ? "—" : formatKg(s.weightKg)}</span>
                        {s.rpe != null && settings?.rpeEnabled && (
                          <>
                            <span className="dot">•</span>
                            <span className="setVal">RPE {s.rpe}</span>
                          </>
                        )}
                      </div>
                      {!s.done && (
                        <div className="setEdit">
                          <Input
                            inputMode="numeric"
                            value={String(s.reps)}
                            onChange={(e) => db.sets.update(s.id, { reps: Math.max(1, Number(e.target.value || 1)), updatedAt: Date.now() })}
                            aria-label="Reps"
                          />
                          <Input
                            inputMode="decimal"
                            value={s.weightKg == null ? "" : String(s.weightKg)}
                            onChange={(e) => db.sets.update(s.id, { weightKg: e.target.value === "" ? null : Number(String(e.target.value).replace(",", ".")), updatedAt: Date.now() })}
                            placeholder="kg"
                            aria-label="Peso"
                          />
                          {settings?.rpeEnabled && (
                            <Input
                              inputMode="numeric"
                              value={s.rpe == null ? "" : String(s.rpe)}
                              onChange={(e) => db.sets.update(s.id, { rpe: e.target.value === "" ? null : Math.min(10, Math.max(1, Number(e.target.value))), updatedAt: Date.now() })}
                              placeholder="RPE"
                              aria-label="RPE"
                            />
                          )}
                          <Button variant="ghost" onClick={() => deleteSet(s.id)}>Borrar</Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {exSets.length === 0 && (
                  <div className="muted">Sin series aún. Tap en “+ Serie”.</div>
                )}
              </div>
            </Card>
          );
        })}

        {(routineExercises.length === 0) && (
          <Card>
            <div className="muted">
              No hay rutina asignada para hoy o está vacía. Ve a <b>Plan</b> o <b>Rutinas</b>.
            </div>
          </Card>
        )}
      </div>

      <TimerPill state={rest} />

      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title="Entrada rápida (texto)">
        <div className="rowGap">
          <textarea
            className="textarea"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={"Ejemplos:\nPress banca 4x8 60kg\nSentadilla 3x10 80\nCurl bíceps 3x12 12,5kg RPE8"}
            rows={6}
          />
          <div className="label">Confirmación</div>

          <div className="stack tight">
            {resolvedPreview.map((p) => (
              <Card key={p.lineKey}>
                <div className="rowBetween">
                  <div>
                    <div className="label">
                      {p.exerciseName}
                      {p.matchType === "new" && <span className="pillWarn">Nuevo</span>}
                      {p.matchType === "fuzzy" && <span className="pillInfo">Sugerido</span>}
                    </div>
                    <div className="muted">
                      {(p.sets ?? 1)}×{p.reps ?? "—"} · {p.weightKg == null ? "—" : formatKg(p.weightKg)} {p.rpe != null ? `· RPE ${p.rpe}` : ""}
                    </div>
                  </div>
                  {p.matchType === "new" && (
                    <label className="toggle">
                      <input
                        type="checkbox"
                        checked={pendingNew[p.lineKey] !== false}
                        onChange={(e) => setPendingNew(prev => ({ ...prev, [p.lineKey]: e.target.checked }))}
                      />
                      <span>Crear</span>
                    </label>
                  )}
                </div>
              </Card>
            ))}
            {resolvedPreview.length === 0 && <div className="muted">Escribe una línea para ver el parseo.</div>}
          </div>

          <Button size="lg" onClick={applyQuickEntry} disabled={resolvedPreview.length === 0}>Aplicar</Button>
          <Button variant="ghost" onClick={() => setQuickOpen(false)}>Cerrar</Button>
        </div>
      </Modal>
    </div>
  );
}
