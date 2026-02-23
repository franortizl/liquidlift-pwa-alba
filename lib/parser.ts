import { nanoid } from "nanoid";
import { normalize, similarity } from "@/lib/text";
import type { Exercise } from "@/lib/types";

export type ParsedLine = {
  raw: string;
  lineKey: string;
  exerciseText: string;
  sets: number | null;
  reps: number | null;
  weightKg: number | null;
  rpe: number | null;
};

type Resolved = {
  lineKey: string;
  exerciseId: string;
  exerciseName: string;
  exerciseAliases: string[];
  matchType: "exact" | "fuzzy" | "new";
  sets: number | null;
  reps: number | null;
  weightKg: number | null;
  rpe: number | null;
};

export function parseQuickEntry(text: string): ParsedLine[] {
  const lines = (text || "")
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  return lines.map((raw) => parseLine(raw));
}

function parseLine(raw: string): ParsedLine {
  const lineKey = nanoid(8);

  // Normalize decimals: "12,5" -> "12.5" for parsing
  const cleaned = raw.replace(/(\d),(\d)/g, "$1.$2");

  // Capture RPE
  let rpe: number | null = null;
  const rpeMatch = cleaned.match(/\brpe\s*([0-9]+(?:\.[0-9]+)?)\b/i);
  if (rpeMatch) rpe = clampNum(parseFloat(rpeMatch[1]), 1, 10);

  // Capture kg
  let weightKg: number | null = null;
  const kgMatch = cleaned.match(/\b([0-9]+(?:\.[0-9]+)?)\s*kg\b/i);
  if (kgMatch) weightKg = parseFloat(kgMatch[1]);

  // If no "kg", accept trailing number as possible weight (e.g. "sentadilla 3x10 80")
  // but avoid grabbing reps counts (12 reps)
  let trailingNum: number | null = null;
  const trail = cleaned.match(/(?:\s|^)([0-9]+(?:\.[0-9]+)?)\s*$/);
  if (trail) trailingNum = parseFloat(trail[1]);

  // Capture AxB pattern: 4x8 or 3×10
  let sets: number | null = null;
  let reps: number | null = null;
  const axb = cleaned.match(/\b(\d+)\s*[x×]\s*(\d+)\b/i);
  if (axb) {
    sets = parseInt(axb[1], 10);
    reps = parseInt(axb[2], 10);
  }

  // Capture "12 reps" or "reps 12"
  if (reps == null) {
    const repsMatch = cleaned.match(/\b(\d+)\s*reps\b/i) || cleaned.match(/\breps\s*(\d+)\b/i);
    if (repsMatch) reps = parseInt(repsMatch[1], 10);
  }

  // If still no reps but there's a single number and no kg, treat it as reps (e.g., "jalon 12 45kg" already handled, or "plank 60s" not supported)
  // We'll keep simple: do nothing.

  // Determine if trailing num is weight when weightKg absent
  if (weightKg == null && trailingNum != null) {
    // If we have reps and trailing num equals reps, skip
    if (reps != null && trailingNum === reps) {
      // ignore
    } else {
      // heuristics: if >= 15 it's likely weight in kg for gym exercises
      if (trailingNum >= 15) weightKg = trailingNum;
    }
  }

  // Exercise text: remove parsed tokens
  let exerciseText = cleaned
    .replace(/\brpe\s*[0-9]+(?:\.[0-9]+)?\b/ig, " ")
    .replace(/\b[0-9]+(?:\.[0-9]+)?\s*kg\b/ig, " ")
    .replace(/\b\d+\s*[x×]\s*\d+\b/ig, " ")
    .replace(/\b\d+\s*reps\b/ig, " ")
    .replace(/\breps\s*\d+\b/ig, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!exerciseText) exerciseText = raw.trim();

  return {
    raw,
    lineKey,
    exerciseText,
    sets,
    reps,
    weightKg,
    rpe,
  };
}

export function resolveExercisesForParsed(parsed: ParsedLine[], exercises: Exercise[]): Resolved[] {
  return parsed.map((p) => {
    const exText = p.exerciseText.trim();
    const norm = normalize(exText);

    let best: { ex: Exercise; score: number; match: "exact" | "fuzzy" } | null = null;

    for (const ex of exercises) {
      const candidates = [ex.name, ...(ex.aliases ?? [])];
      for (const c of candidates) {
        const s = similarity(norm, c);
        if (s >= 0.999) {
          best = { ex, score: s, match: "exact" };
          break;
        }
        if (!best || s > best.score) best = { ex, score: s, match: "fuzzy" };
      }
      if (best?.match === "exact") break;
    }

    const threshold = 0.58; // tuned for short Spanish names
    if (best && (best.match === "exact" || best.score >= threshold)) {
      return {
        lineKey: p.lineKey,
        exerciseId: best.ex.id,
        exerciseName: best.ex.name,
        exerciseAliases: best.ex.aliases ?? [],
        matchType: best.match === "exact" ? "exact" : "fuzzy",
        sets: p.sets,
        reps: p.reps,
        weightKg: p.weightKg,
        rpe: p.rpe,
      };
    }

    // New exercise
    const newId = nanoid();
    return {
      lineKey: p.lineKey,
      exerciseId: newId,
      exerciseName: titleCase(exText),
      exerciseAliases: [],
      matchType: "new",
      sets: p.sets,
      reps: p.reps,
      weightKg: p.weightKg,
      rpe: p.rpe,
    };
  });
}

function clampNum(v: number, min: number, max: number) {
  if (Number.isNaN(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function titleCase(s: string) {
  const t = (s || "").trim();
  if (!t) return "Ejercicio";
  return t.charAt(0).toUpperCase() + t.slice(1);
}
