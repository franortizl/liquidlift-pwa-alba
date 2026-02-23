export function weekdayMon0(d: Date): number {
  // JS: 0=Sun..6=Sat → convert to Monday=0..Sunday=6
  const w = d.getDay();
  return (w + 6) % 7;
}

export function mmss(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function formatEsDate(d: Date): string {
  return d.toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}
