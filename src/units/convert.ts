import type { Quantity, Unit } from './types';

export function toBase(u: Unit, v: number): number {
  if (u.toBase) return u.toBase(v);
  return v * (u.factor ?? 1) + (u.offset ?? 0);
}

export function fromBase(u: Unit, v: number): number {
  if (u.fromBase) return u.fromBase(v);
  return (v - (u.offset ?? 0)) / (u.factor ?? 1);
}

export function findUnit(q: Quantity, id: string): Unit {
  const u = q.units.find((x) => x.id === id);
  if (!u) throw new Error(`Einheit ${id} gibt es bei ${q.label} nicht`);
  return u;
}

/** Rechnet einen Wert von einer Einheit in eine andere derselben Größe um. */
export function convert(q: Quantity, value: number, from: string, to: string): number {
  return fromBase(findUnit(q, to), toBase(findUnit(q, from), value));
}

/** Rechnet einen Wert in alle Einheiten der Größe um. */
export function convertAll(q: Quantity, value: number, from: string): { unit: Unit; value: number }[] {
  const base = toBase(findUnit(q, from), value);
  return q.units.map((unit) => ({ unit, value: fromBase(unit, base) }));
}
