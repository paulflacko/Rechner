import type { CalcOutput } from '../src/calc/types';

/** Zahl eines Ergebnisses anhand von Einheit (und optional Teil des Labels) */
export function val(out: CalcOutput, unit: string, label?: string): number {
  const r = out.results.find((x) => x.unit === unit && (!label || x.label.includes(label)));
  if (!r) throw new Error(`Kein Ergebnis mit Einheit ${unit} ${label ?? ''}`);
  if (typeof r.value !== 'number') throw new Error(`Ergebnis ${r.label} ist keine Zahl`);
  return r.value;
}

/** Text eines Ergebnisses anhand des Labels */
export function text(out: CalcOutput, label: string): string {
  const r = out.results.find((x) => x.label.includes(label));
  if (!r) throw new Error(`Kein Ergebnis ${label}`);
  return String(r.value);
}
