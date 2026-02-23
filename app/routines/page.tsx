"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { nanoid } from "nanoid";

export default function RoutinesPage() {
  const routines = useLiveQuery(async () => db.routines.toArray(), []);

  async function createRoutine() {
    const id = nanoid();
    await db.routines.add({
      id,
      name: "Nueva rutina",
      items: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    // Navigate after creation (client side)
    window.location.href = `/routines/${id}`;
  }

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">Rutinas</h1>
        <Button size="lg" onClick={createRoutine}>+ Crear</Button>
      </div>

      <div className="stack">
        {(routines ?? []).map((r) => (
          <Link key={r.id} href={`/routines/${r.id}`} className="noLink">
            <Card>
              <div className="rowBetween">
                <div>
                  <div className="label">{r.name}</div>
                  <div className="muted">{r.items.length} ejercicios</div>
                </div>
                <div className="chev">›</div>
              </div>
            </Card>
          </Link>
        ))}

        {routines?.length === 0 && (
          <Card>
            <div className="muted">Crea tu primera rutina.</div>
          </Card>
        )}
      </div>
    </div>
  );
}
