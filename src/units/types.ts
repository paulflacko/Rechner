export interface Unit {
  id: string;
  symbol: string;
  label: string;
  /** Linear: Basiswert = Wert · factor + offset */
  factor?: number;
  offset?: number;
  /** Nichtlinear (z. B. AWG): eigene Umrechnung in die Basiseinheit und zurück */
  toBase?: (v: number) => number;
  fromBase?: (v: number) => number;
}

export interface Quantity {
  id: string;
  label: string;
  category: string;
  keywords?: string[];
  /** Einheit, die beim Öffnen vorausgewählt ist */
  defaultUnit: string;
  units: Unit[];
  hint?: string;
}
