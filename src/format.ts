// Zahlen lesen und schreiben im deutschen Format.

/** Liest "1.234,5", "1234.5", "1,5e3" oder "  12 " – gibt NaN zurück, wenn es keine Zahl ist. */
export function parseNum(raw: string): number {
  let s = raw.trim().replace(/\s/g, '').replace(/[−–]/g, '-');
  if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) {
    // Das letzte Trennzeichen ist das Dezimalzeichen
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else {
    s = s.replace(',', '.');
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
  return Number(s);
}

/** Formatiert mit bis zu `sig` signifikanten Stellen, bei sehr großen/kleinen Zahlen wissenschaftlich. */
export function fmt(n: number, sig = 6): string {
  if (!Number.isFinite(n)) return '–';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-6) {
    const [m, e] = n.toExponential(sig - 1).split('e');
    const mant = Number(m).toLocaleString('de-DE', { maximumFractionDigits: sig - 1 });
    return `${mant} · 10^${Number(e)}`;
  }
  const rounded = Number(n.toPrecision(sig));
  return rounded.toLocaleString('de-DE', { maximumFractionDigits: 12 });
}

/** Formatiert mit fester Anzahl Nachkommastellen. */
export function fmtFixed(n: number, digits: number): string {
  if (!Number.isFinite(n)) return '–';
  return n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
