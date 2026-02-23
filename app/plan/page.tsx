"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const days = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];

export default function PlanPage() {
  const routines = useLiveQuery(async () => db.routines.toArray(), []);
  const weekly = useLiveQuery(async () => db.weeklyPlan.toArray(), []);

  const map = useMemo(() => {
    const m = new Map<number, string | null>();
    (weekly ?? []).forEach(w => m.set(w.dayIndex, w.routineId));
    return m;
  }, [weekly]);

  const [openDay, setOpenDay] = useState<number | null>(null);

  async function setDayRoutine(dayIndex: number, routineId: string | null) {
    const existing = await db.weeklyPlan.where("dayIndex").equals(dayIndex).first();
    if (existing) {
      await db.weeklyPlan.update(existing.id, { routineId });
    } else {
      await db.weeklyPlan.add({ id: `${dayIndex}`, dayIndex, routineId });
    }
  }

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">Plan semanal</h1>
      </div>

      <Card>
        <div className="muted">Tap en un día → asigna rutina en 2 toques.</div>
      </Card>

      <div className="stack">
        {days.map((d, idx) => {
          const rid = map.get(idx) ?? null;
          const r = (routines ?? []).find(x => x.id === rid);
          return (
            <button key={d} className="noBtn" onClick={() => setOpenDay(idx)}>
              <Card>
                <div className="rowBetween">
                  <div>
                    <div className="label">{d}</div>
                    <div className="muted">{r ? r.name : "— Sin rutina —"}</div>
                  </div>
                  <div className="chev">›</div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <Modal open={openDay != null} onClose={() => setOpenDay(null)} title={openDay != null ? `Asignar: ${days[openDay]}` : "Asignar"}>
        <div className="rowGap">
          <Button size="lg" variant="ghost" onClick={async () => { if (openDay!=null) await setDayRoutine(openDay, null); setOpenDay(null); }}>Quitar rutina</Button>
          <div className="stack">
            {(routines ?? []).map((r) => (
              <Button key={r.id} size="lg" onClick={async () => { if (openDay!=null) await setDayRoutine(openDay, r.id); setOpenDay(null); }}>
                {r.name}
              </Button>
            ))}
            {(routines ?? []).length === 0 && (
              <Card><div className="muted">Primero crea rutinas.</div></Card>
            )}
          </div>
          <Button variant="ghost" onClick={() => setOpenDay(null)}>Cerrar</Button>
        </div>
      </Modal>
    </div>
  );
}
