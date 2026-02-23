"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useParams } from "next/navigation";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { normalize } from "@/lib/text";
import type { Exercise, RoutineItem } from "@/lib/types";

export default function RoutineDetailPage() {
  const params = useParams<{ id: string }>();
  const routineId = params.id;

  const routine = useLiveQuery(async () => db.routines.get(routineId), [routineId]);
  const exercises = useLiveQuery(async () => db.exercises.orderBy("name").toArray(), []);

  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  useEffect(() => {
    if (routine) setName(routine.name);
  }, [routine]);

  const filtered = useMemo(() => {
    const q = normalize(search);
    if (!q) return exercises ?? [];
    return (exercises ?? []).filter((e) => normalize(e.name).includes(q) || (e.aliases ?? []).some(a => normalize(a).includes(q)));
  }, [exercises, search]);

  async function saveName() {
    if (!routine) return;
    await db.routines.update(routine.id, { name: name.trim() || "Rutina", updatedAt: Date.now() });
  }

  async function addExercise(ex: Exercise) {
    if (!routine) return;
    const items: RoutineItem[] = [...routine.items, { exerciseId: ex.id, defaultSets: 3, defaultReps: 10, defaultRestSec: null }];
    await db.routines.update(routine.id, { items, updatedAt: Date.now() });
    setIsPickerOpen(false);
    setSearch("");
  }

  async function removeAt(idx: number) {
    if (!routine) return;
    const items = routine.items.filter((_, i) => i !== idx);
    await db.routines.update(routine.id, { items, updatedAt: Date.now() });
  }

  async function updateItem(idx: number, patch: Partial<RoutineItem>) {
    if (!routine) return;
    const items = routine.items.map((it, i) => i === idx ? { ...it, ...patch } : it);
    await db.routines.update(routine.id, { items, updatedAt: Date.now() });
  }

  async function delRoutine() {
    if (!routine) return;
    if (!confirm("¿Eliminar rutina?")) return;
    await db.routines.delete(routine.id);
    window.location.href = "/routines";
  }

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">Editar rutina</h1>
        <Button variant="ghost" onClick={delRoutine}>Eliminar</Button>
      </div>

      <Card>
        <div className="label">Nombre</div>
        <div className="rowGap">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre de rutina" />
          <Button onClick={saveName} size="lg">Guardar</Button>
        </div>
      </Card>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">Ejercicios</div>
            <div className="muted">Tap para ajustar series/reps por defecto.</div>
          </div>
          <Button size="lg" onClick={() => setIsPickerOpen(true)}>+ Añadir</Button>
        </div>
      </Card>

      <div className="stack">
        {(routine?.items ?? []).map((it, idx) => {
          const ex = (exercises ?? []).find(e => e.id === it.exerciseId);
          return (
            <Card key={`${it.exerciseId}-${idx}`}>
              <div className="rowBetween">
                <div>
                  <div className="label">{ex?.name ?? "Ejercicio"}</div>
                  <div className="muted">{it.defaultSets}×{it.defaultReps}</div>
                </div>
                <Button variant="ghost" onClick={() => removeAt(idx)}>Quitar</Button>
              </div>
              <div className="row3">
                <div>
                  <div className="tiny">Series</div>
                  <Input
                    inputMode="numeric"
                    value={String(it.defaultSets)}
                    onChange={(e) => updateItem(idx, { defaultSets: Math.max(1, Number(e.target.value || 1)) })}
                  />
                </div>
                <div>
                  <div className="tiny">Reps</div>
                  <Input
                    inputMode="numeric"
                    value={String(it.defaultReps)}
                    onChange={(e) => updateItem(idx, { defaultReps: Math.max(1, Number(e.target.value || 1)) })}
                  />
                </div>
                <div>
                  <div className="tiny">Descanso (s)</div>
                  <Input
                    inputMode="numeric"
                    value={it.defaultRestSec == null ? "" : String(it.defaultRestSec)}
                    onChange={(e) => updateItem(idx, { defaultRestSec: e.target.value ? Math.max(0, Number(e.target.value)) : null })}
                    placeholder="(auto)"
                  />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={isPickerOpen} onClose={() => setIsPickerOpen(false)} title="Añadir ejercicio">
        <div className="rowGap">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar..." />
          <div className="stack">
            {filtered.map((ex) => (
              <button key={ex.id} className="listItem" onClick={() => addExercise(ex)}>
                <div className="label">{ex.name}</div>
                <div className="muted">{(ex.aliases ?? []).slice(0, 2).join(" · ")}</div>
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={() => setIsPickerOpen(false)}>Cerrar</Button>
        </div>
      </Modal>
    </div>
  );
}
