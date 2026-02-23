"use client";

import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { seedIfEmpty } from "@/lib/seed";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { formatEsDate } from "@/lib/time";

export default function HomePage() {
  useEffect(() => {
    seedIfEmpty();
  }, []);

  const todayWorkout = useLiveQuery(async () => {
    const today = new Date();
    const iso = today.toISOString().slice(0, 10);
    return db.workouts.where("dateISO").equals(iso).first();
  }, []);

  const stats = useLiveQuery(async () => {
    const exCount = await db.exercises.count();
    const rutCount = await db.routines.count();
    const wCount = await db.workouts.count();
    return { exCount, rutCount, wCount };
  }, []);

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="title">LiquidLift</h1>
          <p className="muted">{formatEsDate(new Date())}</p>
        </div>
      </div>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">Entrenar</div>
            <div className="muted">Carga automáticamente el plan de hoy.</div>
          </div>
          <Link href="/train"><Button size="lg">Empezar</Button></Link>
        </div>
      </Card>

      <div className="grid2">
        <Card>
          <div className="label">Ejercicios</div>
          <div className="big">{stats?.exCount ?? "—"}</div>
        </Card>
        <Card>
          <div className="label">Rutinas</div>
          <div className="big">{stats?.rutCount ?? "—"}</div>
        </Card>
        <Card>
          <div className="label">Entrenos</div>
          <div className="big">{stats?.wCount ?? "—"}</div>
        </Card>
        <Card>
          <div className="label">Hoy</div>
          <div className="big">{todayWorkout ? "✅" : "—"}</div>
          <div className="muted">{todayWorkout?.routineName ?? "Sin registro"}</div>
        </Card>
      </div>

      <Card>
        <div className="rowWrap">
          <Link href="/routines"><Button variant="ghost">Rutinas</Button></Link>
          <Link href="/plan"><Button variant="ghost">Plan</Button></Link>
          <Link href="/progress"><Button variant="ghost">Progreso</Button></Link>
          <Link href="/settings"><Button variant="ghost">Ajustes</Button></Link>
        </div>
      </Card>
    </div>
  );
}
