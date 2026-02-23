import { db } from "@/lib/db";
import type { SetEntry } from "@/lib/types";

let attached = false;

/**
 * Best-effort PR tracker: when a set is marked done ✅ with weight,
 * update a simple PR (max weight) per exercise.
 *
 * Note: Dexie hooks should stay sync; we fire-and-forget writes.
 */
export function attachPRListener() {
  if (attached) return;
  attached = true;

  db.sets.hook("updating", (mods, primKey, obj) => {
    const next: SetEntry = { ...(obj as any), ...(mods as any) };
    if (!next.done) return;
    if (next.weightKg == null) return;

    void (async () => {
      const pr = await db.prs.get(next.exerciseId);
      if (!pr || next.weightKg > pr.bestWeightKg) {
        await db.prs.put({
          id: next.exerciseId,
          exerciseId: next.exerciseId,
          bestWeightKg: next.weightKg!,
          reps: next.reps,
          achievedAt: Date.now(),
        });
      }
    })();
  });
}
