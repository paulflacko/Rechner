// Formel-Engine: Ein Rechner wird als Daten beschrieben (Eingaben + Berechnung).
// Eingaben mit `quantity` kann man in jeder Einheit dieser Größe eingeben –
// die Berechnung bekommt den Wert immer in der Basiseinheit der Größe
// (z. B. Länge in m, Querschnitt in mm², Leistung in W, Ladung in C, Energie in J).

export type InputValue = number | string | number[] | undefined;
export type Inputs = Record<string, InputValue>;

export interface CalcInput {
  key: string;
  label: string;
  kind?: 'number' | 'select' | 'list' | 'date' | 'time';
  /** Größe aus quantities.ts → Einheit wählbar */
  quantity?: string;
  /** Vorausgewählte Einheit (bei quantity) */
  unit?: string;
  /** Feste Einheit als Text (ohne quantity), z. B. "m/(Ω·mm²)" */
  fixedUnit?: string;
  options?: { value: string; label: string }[];
  /** Vorgabe; bei kind 'date' bedeutet 'today' das heutige Datum, 'today+30' heute plus 30 Tage */
  default?: string;
  optional?: boolean;
  placeholder?: string;
  hint?: string;
  /** Bei kind 'list': Text in Zahlen zerlegen (Standard: durch Leerzeichen/Semikolon getrennte Zahlen) */
  parseList?: (raw: string) => number[];
  /** Bei kind 'list': einzeiliges Eingabefeld statt Textbereich (z. B. für „4,7k“) */
  single?: boolean;
  /** Nur anzeigen, wenn die Bedingung erfüllt ist */
  showIf?: (v: Inputs) => boolean;
}

export interface CalcResult {
  label: string;
  /** Zahl (wird formatiert) oder fertiger Text */
  value: number | string;
  unit: string;
  digits?: number;
  primary?: boolean;
}

export interface CalcTable {
  title: string;
  columns: { label: string; unit?: string; digits?: number }[];
  rows: (number | string)[][];
}

export interface CalcOutput {
  results: CalcResult[];
  table?: CalcTable;
  warnings?: string[];
  notes?: string[];
}

export interface Calculator {
  id: string;
  label: string;
  category: string;
  description: string;
  keywords?: string[];
  inputs: CalcInput[];
  /** Formel(n) als Text für die Anzeige */
  formula?: string;
  compute(v: Inputs): CalcOutput;
}

/** Fehler, der dem Nutzer angezeigt wird (z. B. fehlende Eingabe). */
export class CalcError extends Error {}

export function num(v: Inputs, key: string, label = key): number {
  const x = v[key];
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new CalcError(`Bitte „${label}“ eingeben.`);
  return x;
}

export function optNum(v: Inputs, key: string): number | undefined {
  const x = v[key];
  return typeof x === 'number' && Number.isFinite(x) ? x : undefined;
}

export function positive(x: number, label: string): number {
  if (!(x > 0)) throw new CalcError(`„${label}“ muss größer als 0 sein.`);
  return x;
}

export function str(v: Inputs, key: string, label = key): string {
  const x = v[key];
  if (typeof x !== 'string' || !x.trim()) throw new CalcError(`Bitte „${label}“ eingeben.`);
  return x;
}

/** Prozentwert (z. B. 5 für 5 %) → Faktor 0,05 */
export const pct = (x: number) => x / 100;
