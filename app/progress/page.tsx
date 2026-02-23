"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { formatKg } from "@/lib/units";

export default function ProgressPage() {
  const exercises = useLiveQuery(async () => db.exercises.orderBy("name").toArray(), []);
  const prs = useLiveQuery(async () => db.prs.toArray(), []);

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">Progreso</h1>
      </div>

      <div className="stack">
        {(exercises ?? []).map((ex) => {
          const pr = (prs ?? []).find(p => p.exerciseId === ex.id);
          return (
            <Link key={ex.id} href={`/progress/${ex.id}`} className="noLink">
              <Card>
                <div className="rowBetween">
                  <div>
                    <div className="label">{ex.name}</div>
                    <div className="muted">{pr ? `PR: ${formatKg(pr.bestWeightKg)} × ${pr.reps}` : "Sin PR aún"}</div>
                  </div>
                  <div className="chev">›</div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
