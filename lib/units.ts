export function formatKg(v: number): string {
  // show decimals only when needed
  const rounded = Math.round(v * 100) / 100;
  const isInt = Math.abs(rounded - Math.round(rounded)) < 1e-9;
  return isInt ? `${Math.round(rounded)} kg` : `${String(rounded).replace(".", ",")} kg`;
}
