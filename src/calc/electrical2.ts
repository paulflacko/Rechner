// Elektrotechnik v0.3: Installation, Grundlagen, Motoren & Trafos, Elektronik, PV & Akkus.
import { CalcError, num, optNum, pct, positive, type Calculator, type CalcTable } from './types';
import { conductivity } from './electrical';

export const CAT_EL_BASE = 'Elektrotechnik Grundlagen';
export const CAT_EL_INST = 'Elektroinstallation';
export const CAT_EL_ELEC = 'Elektronik & Bauteile';
export const CAT_EL_MOTOR = 'Motoren & Transformatoren';
export const CAT_EL_PV = 'Photovoltaik & Akkus';

const SQRT3 = Math.sqrt(3);
const fmtDe = (n: number, d = 3) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

const systemOptions = [
  { value: 'ac1', label: 'Wechselstrom 1~ (z. B. 230 V)' },
  { value: 'ac3', label: 'Drehstrom 3~ (z. B. 400 V)' },
  { value: 'dc', label: 'Gleichstrom (DC)' },
];
const materialOptions = Object.entries(conductivity).map(([value, c]) => ({ value, label: c.label }));
const isAc = (v: Record<string, unknown>) => v.system !== 'dc';

/** Genormte Leiterquerschnitte in mm² */
export const NORM_CROSS_SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

// =====================================================================
// SI-Präfixe & E-Reihen
// =====================================================================

const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, m: 1e-3, '': 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };

/** "4,7µ" → 4.7e-6, "100n" → 1e-7, "2k2" → 2200, "4µ7" → 4.7e-6 */
export function parseSi(token: string): number {
  let t = token.trim().replace(/(F|H|Ω|Ohm|V|A)$/i, '');
  t = t.replace(/^(\d+)([pnuµmkKMGR])(\d+)$/, '$1.$3$2').replace(/R$/, '');
  const m = /^(\d+(?:[.,]\d+)?)([pnuµmkKMG]?)$/.exec(t);
  if (!m) throw new CalcError(`„${token}“ ist kein gültiger Wert (Beispiele: 4,7µ · 100n · 2k2).`);
  return Number(m[1].replace(',', '.')) * PREFIX[m[2]];
}

export const parseSiList = (raw: string) => raw.split(/[;\s|]+/).filter(Boolean).map(parseSi);

/** Formatiert mit SI-Präfix: 4.7e-6 → "4,7 µ" */
export function fmtSi(x: number, unit: string, digits = 4): string {
  if (x === 0) return `0 ${unit}`;
  const steps: [number, string][] = [
    [1e9, 'G'],
    [1e6, 'M'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'µ'],
    [1e-9, 'n'],
    [1e-12, 'p'],
  ];
  const [f, p] = steps.find(([f]) => Math.abs(x) >= f * 0.9999) ?? steps[steps.length - 1];
  return `${Number((x / f).toPrecision(digits)).toLocaleString('de-DE')} ${p}${unit}`;
}

export const E_SERIES: Record<string, number[]> = {
  E6: [10, 15, 22, 33, 47, 68],
  E12: [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82],
  E24: [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91],
  E96: [
    100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210, 215, 221,
    226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499,
    511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976,
  ],
};

/** Nächstgelegene Normwerte (darunter, darüber, nächster) einer E-Reihe. */
export function nearestE(x: number, series: keyof typeof E_SERIES) {
  if (!(x > 0)) throw new CalcError('Der Wert muss größer als 0 sein.');
  const base = E_SERIES[series];
  const scale = series === 'E96' ? 100 : 10;
  const decade = Math.pow(10, Math.floor(Math.log10(x)));
  const candidates: number[] = [];
  for (const d of [decade / 10, decade, decade * 10]) for (const b of base) candidates.push(Number(((b / scale) * d).toPrecision(3)));
  candidates.sort((a, b) => a - b);
  const below = [...candidates].reverse().find((c) => c <= x * (1 + 1e-9)) ?? candidates[0];
  const above = candidates.find((c) => c >= x * (1 - 1e-9)) ?? candidates[candidates.length - 1];
  const nearest = Math.abs(Math.log(x / below)) <= Math.abs(Math.log(above / x)) ? below : above;
  return { below, above, nearest };
}

// =====================================================================
// Elektroinstallation
// =====================================================================

/** Auslösestrom (magnetisch, sicher) von LS-Schaltern als Vielfaches von In */
export const TRIP_FACTOR: Record<string, number> = { B: 5, C: 10, D: 20 };

export const disconnection: Calculator = {
  id: 'abschaltbedingung',
  label: 'Abschaltbedingung (LS-Schalter)',
  category: CAT_EL_INST,
  description: 'Löst der Leitungsschutzschalter im Fehlerfall schnell genug aus? Schleifenimpedanz Zs gemessen oder aus Vorimpedanz + Leitung berechnet, mit Kurzschlussstrom.',
  keywords: ['abschaltbedingung', 'schleifenimpedanz', 'zs', 'ls schalter', 'sicherungsautomat', 'kurzschlussstrom', 'ik', 'fehlerschutz', 'auslösestrom', 'vde 0100-600', 'tn-system'],
  formula: 'Zs ≤ U₀ / Ia    Ia = 5·In (B), 10·In (C), 20·In (D)    Messwert: Zs ≤ ⅔ · U₀ / Ia',
  inputs: [
    { key: 'U0', label: 'Spannung gegen Erde U₀', quantity: 'spannung', unit: 'V', default: '230' },
    {
      key: 'char',
      label: 'Auslösecharakteristik',
      kind: 'select',
      options: [
        { value: 'B', label: 'B (5 × In)' },
        { value: 'C', label: 'C (10 × In)' },
        { value: 'D', label: 'D (20 × In)' },
      ],
      default: 'B',
    },
    { key: 'In', label: 'Bemessungsstrom In', quantity: 'strom', unit: 'A', default: '16' },
    {
      key: 'mode',
      label: 'Schleifenimpedanz',
      kind: 'select',
      options: [
        { value: 'measured', label: 'gemessen (Zs)' },
        { value: 'calc', label: 'berechnen (Vorimpedanz + Leitung)' },
      ],
      default: 'measured',
    },
    { key: 'Zs', label: 'Gemessene Schleifenimpedanz Zs', quantity: 'widerstand', unit: 'Ohm', default: '0,8', showIf: (v) => v.mode !== 'calc' },
    { key: 'Ze', label: 'Vorimpedanz (z. B. am Verteiler gemessen)', quantity: 'widerstand', unit: 'Ohm', default: '0,3', showIf: (v) => v.mode === 'calc' },
    { key: 'L', label: 'Leitungslänge (einfach)', quantity: 'laenge', unit: 'm', default: '25', showIf: (v) => v.mode === 'calc' },
    { key: 'A', label: 'Querschnitt (L und PE gleich)', quantity: 'querschnitt', unit: 'mm2', default: '2,5', showIf: (v) => v.mode === 'calc' },
    { key: 'material', label: 'Leitermaterial', kind: 'select', options: materialOptions, default: 'cu70', showIf: (v) => v.mode === 'calc' },
  ],
  compute(v) {
    const U0 = positive(num(v, 'U0', 'U₀'), 'U₀');
    const In = positive(num(v, 'In', 'Bemessungsstrom'), 'Bemessungsstrom');
    const char = String(v.char ?? 'B');
    const Ia = TRIP_FACTOR[char] * In;
    const ZsMax = U0 / Ia;
    let Zs: number;
    let measured = true;
    if (v.mode === 'calc') {
      measured = false;
      const mat = conductivity[String(v.material ?? 'cu70')];
      const Rl = (2 * positive(num(v, 'L', 'Länge'), 'Länge')) / (mat.kappa * positive(num(v, 'A', 'Querschnitt'), 'Querschnitt'));
      Zs = num(v, 'Ze', 'Vorimpedanz') + Rl;
    } else {
      Zs = positive(num(v, 'Zs', 'Schleifenimpedanz'), 'Schleifenimpedanz');
    }
    // Bei Messung im kalten Zustand wird oft der Faktor 2/3 angesetzt (Erwärmung der Leiter im Fehlerfall)
    const limit = measured ? (2 / 3) * ZsMax : ZsMax;
    const ok = Zs <= limit;
    const Ik = U0 / Zs;
    return {
      results: [
        { label: 'Ergebnis', value: ok ? `✓ Abschaltbedingung erfüllt (${char}${fmtDe(In, 1)})` : `✗ NICHT erfüllt – Zs zu groß für ${char}${fmtDe(In, 1)}`, unit: '', primary: true },
        { label: measured ? 'Zulässig (gemessen, ⅔-Regel)' : 'Zulässiges Zs', value: limit, unit: 'Ω', digits: 3, primary: true },
        { label: measured ? 'Gemessenes Zs' : 'Berechnetes Zs', value: Zs, unit: 'Ω', digits: 3 },
        { label: 'Auslösestrom Ia', value: Ia, unit: 'A', digits: 0 },
        { label: 'Kurzschlussstrom Ik (1-polig)', value: Ik, unit: 'A', digits: 0 },
        { label: 'Max. Zs nach Formel U₀/Ia', value: ZsMax, unit: 'Ω', digits: 3 },
      ],
      warnings: ok ? [] : ['Abhilfe: größerer Querschnitt, kürzere Leitung, kleinerer Bemessungsstrom, andere Charakteristik oder zusätzlicher RCD (Prüfung durch Elektrofachkraft).'],
      notes: ['Gilt für LS-Schalter im TN-System, Abschaltzeit 0,4 s (Endstromkreise ≤ 32 A). Für Schmelzsicherungen gelten Kennlinien aus der Norm.'],
    };
  },
};

export const maxLength: Calculator = {
  id: 'leitungslaenge',
  label: 'Max. Leitungslänge & Mindestquerschnitt',
  category: CAT_EL_INST,
  description: 'Wie lang darf die Leitung bei zulässigem Spannungsfall sein – und welcher Querschnitt ist für eine Länge mindestens nötig?',
  keywords: ['leitungslänge', 'maximale länge', 'mindestquerschnitt', 'querschnitt berechnen', 'spannungsfall', 'kabel dimensionieren', 'leitung auslegen'],
  formula: 'L = ΔU·κ·A / (f·I·cos φ)    A = f·L·I·cos φ / (κ·ΔU)    f = 2 (1~/DC), √3 (3~)',
  inputs: [
    { key: 'system', label: 'Netz', kind: 'select', options: systemOptions, default: 'ac1' },
    { key: 'U', label: 'Nennspannung', quantity: 'spannung', unit: 'V', default: '230' },
    { key: 'I', label: 'Strom', quantity: 'strom', unit: 'A', default: '16' },
    { key: 'dUpct', label: 'Zulässiger Spannungsfall', fixedUnit: '%', default: '3' },
    { key: 'material', label: 'Leitermaterial', kind: 'select', options: materialOptions, default: 'cu20' },
    { key: 'cosphi', label: 'Leistungsfaktor cos φ', fixedUnit: '', default: '1', showIf: isAc },
    { key: 'A', label: 'Querschnitt (für max. Länge)', quantity: 'querschnitt', unit: 'mm2', default: '2,5', optional: true },
    { key: 'L', label: 'Leitungslänge (für Mindestquerschnitt)', quantity: 'laenge', unit: 'm', default: '40', optional: true },
  ],
  compute(v) {
    const system = String(v.system ?? 'ac1');
    const U = positive(num(v, 'U', 'Nennspannung'), 'Nennspannung');
    const I = positive(num(v, 'I', 'Strom'), 'Strom');
    const dU = (U * positive(num(v, 'dUpct', 'Spannungsfall'), 'Spannungsfall')) / 100;
    const kappa = conductivity[String(v.material ?? 'cu20')].kappa;
    const cos = system === 'dc' ? 1 : num(v, 'cosphi', 'cos φ');
    const f = system === 'ac3' ? SQRT3 : 2;
    const A = optNum(v, 'A');
    const L = optNum(v, 'L');
    if (A === undefined && L === undefined) throw new CalcError('Bitte Querschnitt und/oder Leitungslänge eingeben.');
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [{ label: 'Zulässiger Spannungsfall', value: dU, unit: 'V', digits: 2 }];
    if (A !== undefined) results.unshift({ label: `Max. Länge bei ${fmtDe(A, 1)} mm²`, value: (dU * kappa * A) / (f * I * cos), unit: 'm', digits: 1, primary: true });
    if (L !== undefined) {
      const Amin = (f * L * I * cos) / (kappa * dU);
      const norm = NORM_CROSS_SECTIONS.find((n) => n >= Amin);
      results.unshift({ label: `Mindestquerschnitt für ${fmtDe(L, 1)} m`, value: Amin, unit: 'mm²', digits: 2, primary: true });
      results.splice(1, 0, { label: 'Nächster Normquerschnitt', value: norm ? `${fmtDe(norm, 1)} mm²` : 'über 300 mm²', unit: '', primary: true });
    }
    return {
      results,
      notes: ['Nur Spannungsfall – Strombelastbarkeit (Verlegeart, Häufung), Abschaltbedingung und Kurzschlussfestigkeit separat prüfen.'],
    };
  },
};

export const lighting: Calculator = {
  id: 'beleuchtung',
  label: 'Beleuchtung: Anzahl Leuchten',
  category: CAT_EL_INST,
  description: 'Wie viele Leuchten braucht ein Raum für eine bestimmte Beleuchtungsstärke? Vereinfachtes Wirkungsgradverfahren.',
  keywords: ['beleuchtung', 'leuchten', 'lux', 'lumen', 'beleuchtungsstärke', 'lichtplanung', 'wirkungsgradverfahren', 'led panel'],
  formula: 'n = E · A / (Φ · UF · MF)',
  inputs: [
    { key: 'A', label: 'Raumfläche', quantity: 'flaeche', unit: 'm2', default: '30' },
    {
      key: 'E',
      label: 'Beleuchtungsstärke (Wartungswert)',
      fixedUnit: 'lx',
      default: '500',
      hint: 'Richtwerte: Flur/Lager 100–200, Wohnen 150–300, Büro 500, Werkstatt fein 750–1000, Prüfplatz 1000+.',
    },
    { key: 'phi', label: 'Lichtstrom je Leuchte', fixedUnit: 'lm', default: '3600' },
    { key: 'uf', label: 'Raumwirkungsgrad (UF)', fixedUnit: '', default: '0,6', hint: 'Helle, kompakte Räume 0,6–0,8; dunkle oder hohe Räume 0,4–0,5.' },
    { key: 'mf', label: 'Wartungsfaktor (MF)', fixedUnit: '', default: '0,8' },
    { key: 'watt', label: 'Leistung je Leuchte', fixedUnit: 'W', default: '30', optional: true },
  ],
  compute(v) {
    const A = positive(num(v, 'A', 'Fläche'), 'Fläche');
    const E = positive(num(v, 'E', 'Beleuchtungsstärke'), 'Beleuchtungsstärke');
    const phi = positive(num(v, 'phi', 'Lichtstrom'), 'Lichtstrom');
    const uf = positive(num(v, 'uf', 'UF'), 'UF');
    const mf = positive(num(v, 'mf', 'MF'), 'MF');
    const exact = (E * A) / (phi * uf * mf);
    const n = Math.ceil(exact - 1e-9);
    const w = optNum(v, 'watt');
    return {
      results: [
        { label: 'Benötigte Leuchten', value: n, unit: 'Stück', digits: 0, primary: true },
        { label: 'Erreichte Beleuchtungsstärke', value: (n * phi * uf * mf) / A, unit: 'lx', digits: 0, primary: true },
        { label: 'Rechnerisch', value: exact, unit: 'Leuchten', digits: 2 },
        ...(w ? [{ label: 'Anschlussleistung', value: n * w, unit: 'W', digits: 0 }, { label: 'Leistungsdichte', value: (n * w) / A, unit: 'W/m²', digits: 1 }] : []),
      ],
      notes: ['Überschlag für die Planung. Gleichmäßigkeit und Blendung prüft eine Lichtberechnung (z. B. DIALux/Relux).'],
    };
  },
};

// =====================================================================
// Grundlagen
// =====================================================================

export const starDelta: Calculator = {
  id: 'stern-dreieck',
  label: 'Stern- & Dreieckschaltung',
  category: CAT_EL_BASE,
  description: 'Strang- und Leiterwerte im Drehstromnetz – für Verbraucher in Stern oder Dreieck.',
  keywords: ['stern', 'dreieck', 'strangspannung', 'strangstrom', 'leiterspannung', 'drehstrom', 'verkettet', 'außenleiter'],
  formula: 'Stern: U = √3 · U_Str, I = I_Str    Dreieck: U = U_Str, I = √3 · I_Str',
  inputs: [
    {
      key: 'conn',
      label: 'Schaltung',
      kind: 'select',
      options: [
        { value: 'star', label: 'Stern (Y)' },
        { value: 'delta', label: 'Dreieck (Δ)' },
      ],
      default: 'star',
    },
    { key: 'U', label: 'Außenleiterspannung U', quantity: 'spannung', unit: 'V', default: '400' },
    { key: 'R', label: 'Widerstand je Strang', quantity: 'widerstand', unit: 'Ohm', default: '50' },
  ],
  compute(v) {
    const U = positive(num(v, 'U', 'Spannung'), 'Spannung');
    const R = positive(num(v, 'R', 'Widerstand'), 'Widerstand');
    const star = v.conn !== 'delta';
    const Ustr = star ? U / SQRT3 : U;
    const Istr = Ustr / R;
    const I = star ? Istr : Istr * SQRT3;
    return {
      results: [
        { label: 'Strangspannung', value: Ustr, unit: 'V', digits: 1 },
        { label: 'Strangstrom', value: Istr, unit: 'A', digits: 2 },
        { label: 'Leiterstrom', value: I, unit: 'A', digits: 2, primary: true },
        { label: 'Gesamtleistung', value: 3 * Ustr * Istr, unit: 'W', digits: 0, primary: true },
      ],
      notes: ['Dieselben Widerstände nehmen in Dreieck die dreifache Leistung auf wie in Stern.'],
    };
  },
};

export const impedance: Calculator = {
  id: 'impedanz',
  label: 'Blindwiderstand, Impedanz & Resonanz',
  category: CAT_EL_BASE,
  description: 'Induktiver und kapazitiver Blindwiderstand, Impedanz einer RLC-Reihenschaltung und Resonanzfrequenz.',
  keywords: ['impedanz', 'blindwiderstand', 'xl', 'xc', 'resonanz', 'schwingkreis', 'rlc', 'induktivität', 'kapazität', 'frequenz'],
  formula: 'X_L = 2πfL    X_C = 1/(2πfC)    Z = √(R² + (X_L − X_C)²)    f₀ = 1/(2π√LC)',
  inputs: [
    { key: 'f', label: 'Frequenz', fixedUnit: 'Hz', default: '50' },
    { key: 'R', label: 'Widerstand R', fixedUnit: 'Ω', default: '10', optional: true },
    { key: 'L', label: 'Induktivität L in H (z. B. 100m)', kind: 'list', single: true, default: '100m', parseList: parseSiList, optional: true },
    { key: 'C', label: 'Kapazität C in F (z. B. 47µ)', kind: 'list', single: true, default: '47µ', parseList: parseSiList, optional: true },
  ],
  compute(v) {
    const f = positive(num(v, 'f', 'Frequenz'), 'Frequenz');
    const R = optNum(v, 'R') ?? 0;
    const L = Array.isArray(v.L) ? v.L[0] : undefined;
    const C = Array.isArray(v.C) ? v.C[0] : undefined;
    const XL = L ? 2 * Math.PI * f * L : 0;
    const XC = C ? 1 / (2 * Math.PI * f * C) : 0;
    const X = XL - XC;
    const Z = Math.sqrt(R * R + X * X);
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [];
    if (L) results.push({ label: 'Induktiver Blindwiderstand X_L', value: XL, unit: 'Ω', digits: 3 });
    if (C) results.push({ label: 'Kapazitiver Blindwiderstand X_C', value: XC, unit: 'Ω', digits: 3 });
    results.push({ label: 'Impedanz Z (Reihenschaltung)', value: Z, unit: 'Ω', digits: 3, primary: true });
    if (Z > 0) results.push({ label: 'Phasenwinkel φ', value: (Math.atan2(X, R) * 180) / Math.PI, unit: '°', digits: 1 });
    if (L && C) results.push({ label: 'Resonanzfrequenz f₀', value: fmtSi(1 / (2 * Math.PI * Math.sqrt(L * C)), 'Hz'), unit: '', primary: true });
    return { results };
  },
};

export const compensation: Calculator = {
  id: 'kompensation',
  label: 'Blindleistungskompensation',
  category: CAT_EL_BASE,
  description: 'Nötige Kondensatorleistung (kvar) und Kapazität, um den Leistungsfaktor von cos φ₁ auf cos φ₂ zu verbessern.',
  keywords: ['kompensation', 'blindleistung', 'kvar', 'cos phi', 'leistungsfaktor', 'kondensator', 'blindstrom'],
  formula: 'Q_C = P · (tan φ₁ − tan φ₂)    C = Q_C / (U² · 2πf) (je Strang bei Dreieck: Q_C/3)',
  inputs: [
    { key: 'P', label: 'Wirkleistung P', quantity: 'leistung', unit: 'kW', default: '30' },
    { key: 'cos1', label: 'cos φ vorher', fixedUnit: '', default: '0,75' },
    { key: 'cos2', label: 'cos φ Ziel', fixedUnit: '', default: '0,95' },
    { key: 'U', label: 'Netzspannung (Außenleiter)', quantity: 'spannung', unit: 'V', default: '400' },
    { key: 'f', label: 'Frequenz', fixedUnit: 'Hz', default: '50' },
  ],
  compute(v) {
    const P = positive(num(v, 'P', 'Wirkleistung'), 'Wirkleistung');
    const c1 = num(v, 'cos1', 'cos φ vorher');
    const c2 = num(v, 'cos2', 'cos φ Ziel');
    if (!(c1 > 0 && c1 <= 1 && c2 > 0 && c2 <= 1)) throw new CalcError('cos φ muss zwischen 0 und 1 liegen.');
    if (c2 <= c1) throw new CalcError('Der Ziel-cos φ muss größer als der bisherige sein.');
    const tan = (c: number) => Math.sqrt(1 - c * c) / c;
    const Qc = P * (tan(c1) - tan(c2));
    const U = positive(num(v, 'U', 'Spannung'), 'Spannung');
    const w = 2 * Math.PI * positive(num(v, 'f', 'Frequenz'), 'Frequenz');
    const Cdelta = Qc / 3 / (U * U * w); // je Kondensator in Dreieck
    return {
      results: [
        { label: 'Kompensationsleistung Q_C', value: Qc / 1000, unit: 'kvar', digits: 2, primary: true },
        { label: 'Kapazität je Strang (Dreieck)', value: fmtSi(Cdelta, 'F'), unit: '', primary: true },
        { label: 'Scheinleistung vorher', value: P / c1 / 1000, unit: 'kVA', digits: 2 },
        { label: 'Scheinleistung nachher', value: P / c2 / 1000, unit: 'kVA', digits: 2 },
        { label: 'Strom vorher (3~)', value: P / (SQRT3 * U * c1), unit: 'A', digits: 1 },
        { label: 'Strom nachher (3~)', value: P / (SQRT3 * U * c2), unit: 'A', digits: 1 },
      ],
    };
  },
};

// =====================================================================
// Motoren & Transformatoren
// =====================================================================

export const motor: Calculator = {
  id: 'drehstrommotor',
  label: 'Drehstrommotor',
  category: CAT_EL_MOTOR,
  description: 'Nennstrom, aufgenommene Leistung, synchrone Drehzahl, Schlupf und Drehmoment eines Asynchronmotors.',
  keywords: ['motor', 'asynchronmotor', 'nennstrom', 'drehzahl', 'schlupf', 'polpaare', 'drehmoment', 'anlaufstrom', 'stern dreieck anlauf', 'typenschild'],
  formula: 'I = P / (√3·U·cos φ·η)    n_s = 60·f / p    s = (n_s − n) / n_s    M = 9550·P/n',
  inputs: [
    { key: 'P', label: 'Nennleistung (an der Welle)', quantity: 'leistung', unit: 'kW', default: '7,5' },
    { key: 'U', label: 'Netzspannung', quantity: 'spannung', unit: 'V', default: '400' },
    { key: 'cos', label: 'cos φ (Typenschild)', fixedUnit: '', default: '0,85' },
    { key: 'eta', label: 'Wirkungsgrad η', fixedUnit: '%', default: '90' },
    { key: 'f', label: 'Netzfrequenz', fixedUnit: 'Hz', default: '50' },
    {
      key: 'p',
      label: 'Polpaarzahl',
      kind: 'select',
      options: [
        { value: '1', label: '1 (2-polig, ~3000 min⁻¹)' },
        { value: '2', label: '2 (4-polig, ~1500 min⁻¹)' },
        { value: '3', label: '3 (6-polig, ~1000 min⁻¹)' },
        { value: '4', label: '4 (8-polig, ~750 min⁻¹)' },
      ],
      default: '2',
    },
    { key: 'n', label: 'Nenndrehzahl (Typenschild)', fixedUnit: 'min⁻¹', default: '1450', optional: true },
    { key: 'ia', label: 'Anlaufstromverhältnis Ia/In', fixedUnit: '×', default: '7', optional: true },
  ],
  compute(v) {
    const P = positive(num(v, 'P', 'Nennleistung'), 'Nennleistung');
    const U = positive(num(v, 'U', 'Spannung'), 'Spannung');
    const cos = num(v, 'cos', 'cos φ');
    const eta = pct(positive(num(v, 'eta', 'Wirkungsgrad'), 'Wirkungsgrad'));
    if (eta > 1) throw new CalcError('Der Wirkungsgrad kann nicht über 100 % liegen.');
    const f = positive(num(v, 'f', 'Frequenz'), 'Frequenz');
    const p = Number(v.p ?? 2);
    const I = P / (SQRT3 * U * cos * eta);
    const ns = (60 * f) / p;
    const n = optNum(v, 'n');
    const ia = optNum(v, 'ia');
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [
      { label: 'Nennstrom', value: I, unit: 'A', digits: 1, primary: true },
      { label: 'Aufgenommene Wirkleistung', value: P / eta / 1000, unit: 'kW', digits: 2 },
      { label: 'Synchrondrehzahl', value: ns, unit: 'min⁻¹', digits: 0 },
    ];
    if (n) {
      results.push({ label: 'Schlupf', value: ((ns - n) / ns) * 100, unit: '%', digits: 2 });
      results.push({ label: 'Nenndrehmoment', value: (9550 * (P / 1000)) / n, unit: 'N·m', digits: 1, primary: true });
    }
    if (ia) {
      results.push({ label: 'Anlaufstrom direkt', value: I * ia, unit: 'A', digits: 0 });
      results.push({ label: 'Anlaufstrom Stern-Dreieck (⅓)', value: (I * ia) / 3, unit: 'A', digits: 0 });
    }
    return { results, notes: ['Typenschildwerte haben Vorrang. Motorschutz auf den Nennstrom vom Typenschild einstellen.'] };
  },
};

export const transformer: Calculator = {
  id: 'transformator',
  label: 'Transformator',
  category: CAT_EL_MOTOR,
  description: 'Übersetzungsverhältnis, Nennströme auf beiden Seiten und Kurzschlussstrom über die relative Kurzschlussspannung uk.',
  keywords: ['trafo', 'transformator', 'übersetzung', 'windungszahl', 'uk', 'kurzschlussspannung', 'nennstrom', 'steuertrafo'],
  formula: 'ü = U₁/U₂ = N₁/N₂    I = S / (√3·U) bzw. S/U    Ik ≈ In / uk',
  inputs: [
    {
      key: 'phase',
      label: 'Ausführung',
      kind: 'select',
      options: [
        { value: '3', label: 'Drehstrom (3~)' },
        { value: '1', label: 'Einphasig (1~)' },
      ],
      default: '3',
    },
    { key: 'S', label: 'Bemessungsleistung S', fixedUnit: 'kVA', default: '630' },
    { key: 'U1', label: 'Oberspannung U₁', quantity: 'spannung', unit: 'kV', default: '20' },
    { key: 'U2', label: 'Unterspannung U₂', quantity: 'spannung', unit: 'V', default: '400' },
    { key: 'uk', label: 'Kurzschlussspannung uk', fixedUnit: '%', default: '4' },
    { key: 'N1', label: 'Windungszahl N₁ (optional)', fixedUnit: '', optional: true },
  ],
  compute(v) {
    const S = positive(num(v, 'S', 'Leistung'), 'Leistung') * 1000;
    const U1 = positive(num(v, 'U1', 'U₁'), 'U₁');
    const U2 = positive(num(v, 'U2', 'U₂'), 'U₂');
    const uk = pct(positive(num(v, 'uk', 'uk'), 'uk'));
    const k = v.phase === '1' ? 1 : SQRT3;
    const I1 = S / (k * U1);
    const I2 = S / (k * U2);
    const N1 = optNum(v, 'N1');
    return {
      results: [
        { label: 'Übersetzungsverhältnis ü', value: U1 / U2, unit: ': 1', digits: 2, primary: true },
        { label: 'Nennstrom Oberspannung', value: I1, unit: 'A', digits: 2 },
        { label: 'Nennstrom Unterspannung', value: I2, unit: 'A', digits: 1, primary: true },
        { label: 'Kurzschlussstrom Unterspannung (Netz starr)', value: I2 / uk / 1000, unit: 'kA', digits: 2, primary: true },
        ...(N1 ? [{ label: 'Windungszahl N₂', value: N1 / (U1 / U2), unit: '', digits: 0 }] : []),
      ],
      notes: ['Ik ohne Vorimpedanz des Netzes und ohne Leitungen – also Obergrenze am Trafo.'],
    };
  },
};

// =====================================================================
// Elektronik & Bauteile
// =====================================================================

export const COLORS = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];
const MULT: Record<string, number> = { ...Object.fromEntries(COLORS.map((c, i) => [c, Math.pow(10, i)])), gold: 0.1, silber: 0.01 };
const TOL: Record<string, string> = { braun: '±1 %', rot: '±2 %', grün: '±0,5 %', blau: '±0,25 %', violett: '±0,1 %', grau: '±0,05 %', gold: '±5 %', silber: '±10 %', keine: '±20 %' };
const TC: Record<string, string> = { schwarz: '250 ppm/K', braun: '100 ppm/K', rot: '50 ppm/K', orange: '15 ppm/K', gelb: '25 ppm/K', blau: '10 ppm/K', violett: '5 ppm/K' };
const opt = (list: string[]) => list.map((c) => ({ value: c, label: c[0].toUpperCase() + c.slice(1) }));

/** Farbcode lesen: digits = Ziffernringe (2 oder 3) */
export function decodeColors(digits: string[], mult: string): number {
  const d = digits.map((c) => {
    const i = COLORS.indexOf(c);
    if (i < 0) throw new CalcError(`Unbekannte Farbe: ${c}`);
    return i;
  });
  return Number(d.join('')) * MULT[mult];
}

export const colorCode: Calculator = {
  id: 'farbcode',
  label: 'Widerstands-Farbcode',
  category: CAT_EL_ELEC,
  description: 'Farbringe eines Widerstands (4, 5 oder 6 Ringe) in Wert, Toleranz und Temperaturkoeffizient umrechnen.',
  keywords: ['farbcode', 'farbringe', 'widerstand', 'ringe', 'resistor color code', 'toleranz'],
  inputs: [
    {
      key: 'rings',
      label: 'Anzahl Ringe',
      kind: 'select',
      options: [
        { value: '4', label: '4 Ringe' },
        { value: '5', label: '5 Ringe' },
        { value: '6', label: '6 Ringe' },
      ],
      default: '4',
    },
    { key: 'r1', label: '1. Ring (Ziffer)', kind: 'select', options: opt(COLORS.slice(1)), default: 'gelb' },
    { key: 'r2', label: '2. Ring (Ziffer)', kind: 'select', options: opt(COLORS), default: 'violett' },
    { key: 'r3', label: '3. Ring (Ziffer)', kind: 'select', options: opt(COLORS), default: 'schwarz', showIf: (v) => v.rings !== '4' },
    { key: 'm', label: 'Multiplikator', kind: 'select', options: opt([...COLORS, 'gold', 'silber']), default: 'orange' },
    { key: 't', label: 'Toleranz', kind: 'select', options: opt(Object.keys(TOL)), default: 'gold' },
    { key: 'tc', label: 'Temperaturkoeffizient', kind: 'select', options: opt(Object.keys(TC)), default: 'braun', showIf: (v) => v.rings === '6' },
  ],
  compute(v) {
    const digits = [String(v.r1), String(v.r2)];
    if (v.rings !== '4') digits.push(String(v.r3));
    const R = decodeColors(digits, String(v.m));
    const results = [
      { label: 'Widerstand', value: fmtSi(R, 'Ω'), unit: '', primary: true },
      { label: 'Toleranz', value: TOL[String(v.t)] ?? '', unit: '' },
      { label: 'In Ohm', value: R, unit: 'Ω' },
    ];
    if (v.rings === '6') results.push({ label: 'Temperaturkoeffizient', value: TC[String(v.tc)] ?? '', unit: '' });
    return { results };
  },
};

const EIA96_MULT: Record<string, number> = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1000, E: 10000, F: 100000 };

/** SMD-Widerstandscode: "103" → 10000, "4702" → 47000, "4R7" → 4.7, "01C" → 10000 (EIA-96) */
export function decodeSmd(code: string): number {
  const c = code.trim().toUpperCase();
  let m = /^(\d{2})([ZYRXSABHCDEF])$/.exec(c);
  if (m) {
    const i = Number(m[1]);
    if (i < 1 || i > 96) throw new CalcError('EIA-96: Zahl von 01 bis 96.');
    return E_SERIES.E96[i - 1] * EIA96_MULT[m[2]];
  }
  if (/^\d*R\d+$/.test(c) || /^\d+R$/.test(c)) return Number(c.replace('R', '.'));
  if (/^\d+M\d+$/.test(c)) return Number(c.replace('M', '.')) / 1000; // mΩ, z. B. Shunts
  m = /^(\d{2,3})(\d)$/.exec(c);
  if (m) return Number(m[1]) * Math.pow(10, Number(m[2]));
  throw new CalcError(`„${code}“ ist kein bekannter SMD-Code (Beispiele: 103, 4702, 4R7, 01C).`);
}

export const smdCode: Calculator = {
  id: 'smd-code',
  label: 'SMD-Widerstandscode',
  category: CAT_EL_ELEC,
  description: 'Aufdruck auf SMD-Widerständen entschlüsseln: 3- und 4-stellig, R-Schreibweise und EIA-96.',
  keywords: ['smd', 'smd code', 'eia-96', 'eia96', 'widerstand aufdruck', '103', '4r7'],
  inputs: [{ key: 'code', label: 'Aufdruck', kind: 'list', single: true, default: '473', parseList: (s) => [decodeSmd(s)] }],
  compute(v) {
    const r = Array.isArray(v.code) ? v.code[0] : undefined;
    if (r === undefined) throw new CalcError('Bitte den Aufdruck eingeben.');
    return { results: [{ label: 'Widerstand', value: fmtSi(r, 'Ω'), unit: '', primary: true }, { label: 'In Ohm', value: r, unit: 'Ω' }] };
  },
};

/** Kondensatorcode: "104" → 100 nF, "4n7" → 4,7 nF, "22" → 22 pF */
export function decodeCap(code: string): number {
  const c = code.trim().replace(',', '.');
  if (/^\d+(\.\d+)?$/.test(c) && c.length <= 2) return Number(c) * 1e-12;
  const m = /^(\d{2})(\d)$/.exec(c);
  if (m) return Number(m[1]) * Math.pow(10, Number(m[2])) * 1e-12;
  const n = /^(\d*)([pnuµ])(\d*)$/i.exec(c);
  if (n && (n[1] || n[3])) return Number(`${n[1] || '0'}.${n[3] || '0'}`) * PREFIX[n[2].toLowerCase() === 'u' ? 'µ' : n[2].toLowerCase()];
  throw new CalcError(`„${code}“ ist kein bekannter Kondensatorcode (Beispiele: 104, 223, 4n7, 22).`);
}

export const capCode: Calculator = {
  id: 'kondensator-code',
  label: 'Kondensator-Code',
  category: CAT_EL_ELEC,
  description: 'Aufdruck auf Keramik- und Folienkondensatoren entschlüsseln, z. B. 104 = 100 nF oder 4n7 = 4,7 nF.',
  keywords: ['kondensator', 'kondensatorcode', '104', 'kapazität aufdruck', 'pf', 'nf', 'µf'],
  inputs: [{ key: 'code', label: 'Aufdruck', kind: 'list', single: true, default: '104', parseList: (s) => [decodeCap(s)] }],
  compute(v) {
    const c = Array.isArray(v.code) ? v.code[0] : undefined;
    if (c === undefined) throw new CalcError('Bitte den Aufdruck eingeben.');
    return {
      results: [
        { label: 'Kapazität', value: fmtSi(c, 'F'), unit: '', primary: true },
        { label: 'in pF', value: c / 1e-12, unit: 'pF' },
        { label: 'in nF', value: c / 1e-9, unit: 'nF' },
        { label: 'in µF', value: c / 1e-6, unit: 'µF' },
      ],
      notes: ['Ein Buchstabe nach dem Code gibt die Toleranz an: J = ±5 %, K = ±10 %, M = ±20 %.'],
    };
  },
};

export const eSeries: Calculator = {
  id: 'e-reihe',
  label: 'E-Reihe: nächster Normwert',
  category: CAT_EL_ELEC,
  description: 'Nächstgelegene Normwerte (E6, E12, E24, E96) für einen berechneten Widerstand oder Kondensator.',
  keywords: ['e-reihe', 'e12', 'e24', 'e96', 'normwert', 'normreihe', 'widerstandsreihe'],
  inputs: [
    { key: 'x', label: 'Berechneter Wert', kind: 'list', single: true, default: '3,3k', parseList: (s) => [parseSi(s)], hint: 'Mit Präfix möglich, z. B. 3,3k oder 470n' },
    {
      key: 'series',
      label: 'Reihe',
      kind: 'select',
      options: ['E6', 'E12', 'E24', 'E96'].map((s) => ({ value: s, label: s })),
      default: 'E12',
    },
  ],
  compute(v) {
    const x = Array.isArray(v.x) ? v.x[0] : undefined;
    if (x === undefined) throw new CalcError('Bitte einen Wert eingeben.');
    const r = nearestE(x, String(v.series ?? 'E12') as keyof typeof E_SERIES);
    return {
      results: [
        { label: 'Nächster Normwert', value: fmtSi(r.nearest, ''), unit: '', primary: true },
        { label: 'Abweichung', value: ((r.nearest - x) / x) * 100, unit: '%', digits: 2 },
        { label: 'Normwert darunter', value: fmtSi(r.below, ''), unit: '' },
        { label: 'Normwert darüber', value: fmtSi(r.above, ''), unit: '' },
      ],
    };
  },
};

export const ledResistor: Calculator = {
  id: 'led-vorwiderstand',
  label: 'LED-Vorwiderstand',
  category: CAT_EL_ELEC,
  description: 'Vorwiderstand und Verlustleistung für eine oder mehrere LEDs in Reihe, mit passendem E12-Normwert.',
  keywords: ['led', 'vorwiderstand', 'leuchtdiode', 'flussspannung', 'diode', 'widerstand led'],
  formula: 'R = (U − n · U_F) / I',
  inputs: [
    { key: 'U', label: 'Versorgungsspannung', quantity: 'spannung', unit: 'V', default: '12' },
    {
      key: 'uf',
      label: 'Flussspannung je LED',
      fixedUnit: 'V',
      default: '2',
      hint: 'Typisch: rot/gelb 1,8–2,2 V · grün 2,1–3,2 V · blau/weiß 2,9–3,4 V',
    },
    { key: 'n', label: 'LEDs in Reihe', fixedUnit: 'Stück', default: '1' },
    { key: 'I', label: 'LED-Strom', quantity: 'strom', unit: 'mA', default: '20' },
  ],
  compute(v) {
    const U = positive(num(v, 'U', 'Spannung'), 'Spannung');
    const uf = positive(num(v, 'uf', 'Flussspannung'), 'Flussspannung');
    const n = Math.round(positive(num(v, 'n', 'Anzahl'), 'Anzahl'));
    const I = positive(num(v, 'I', 'Strom'), 'Strom');
    const Ur = U - n * uf;
    if (Ur <= 0) throw new CalcError(`Die Spannung reicht nicht: ${n} LED(s) brauchen ${fmtDe(n * uf, 2)} V.`);
    const R = Ur / I;
    const above = nearestE(R, 'E12').above;
    const P = Ur * I;
    return {
      results: [
        { label: 'Vorwiderstand (rechnerisch)', value: fmtSi(R, 'Ω'), unit: '', primary: true },
        { label: 'Normwert E12 (nächstgrößer)', value: fmtSi(above, 'Ω'), unit: '', primary: true },
        { label: 'Strom mit Normwert', value: (Ur / above) * 1000, unit: 'mA', digits: 1 },
        { label: 'Verlustleistung', value: P * 1000, unit: 'mW', digits: 0 },
        { label: 'Widerstand mindestens für', value: P * 2 >= 1 ? `${fmtDe(Math.ceil(P * 2), 0)} W` : P * 2 >= 0.5 ? '1 W' : P * 2 >= 0.25 ? '0,5 W' : '0,25 W', unit: '' },
      ],
      notes: ['Belastbarkeit mit Faktor 2 Reserve gewählt.'],
    };
  },
};

export const divider: Calculator = {
  id: 'spannungsteiler',
  label: 'Spannungsteiler',
  category: CAT_EL_ELEC,
  description: 'Ausgangsspannung eines unbelasteten oder belasteten Spannungsteilers.',
  keywords: ['spannungsteiler', 'teiler', 'r1 r2', 'potentiometer', 'messbereich'],
  formula: 'U₂ = U₁ · R₂ / (R₁ + R₂)    belastet: R₂ ∥ R_L',
  inputs: [
    { key: 'U', label: 'Eingangsspannung U₁', quantity: 'spannung', unit: 'V', default: '12' },
    { key: 'R1', label: 'R₁ (oben)', kind: 'list', single: true, default: '10k', parseList: (s) => [parseSi(s)] },
    { key: 'R2', label: 'R₂ (unten)', kind: 'list', single: true, default: '4,7k', parseList: (s) => [parseSi(s)] },
    { key: 'RL', label: 'Lastwiderstand (optional)', kind: 'list', single: true, default: '', parseList: (s) => [parseSi(s)], optional: true },
  ],
  compute(v) {
    const U = num(v, 'U', 'Eingangsspannung');
    const R1 = Array.isArray(v.R1) ? v.R1[0] : NaN;
    const R2 = Array.isArray(v.R2) ? v.R2[0] : NaN;
    if (!(R1 > 0 && R2 > 0)) throw new CalcError('Bitte R₁ und R₂ eingeben.');
    const RL = Array.isArray(v.RL) ? v.RL[0] : undefined;
    const R2eff = RL ? (R2 * RL) / (R2 + RL) : R2;
    const U2 = (U * R2eff) / (R1 + R2eff);
    return {
      results: [
        { label: RL ? 'Ausgangsspannung (belastet)' : 'Ausgangsspannung', value: U2, unit: 'V', digits: 3, primary: true },
        ...(RL ? [{ label: 'Unbelastet wäre', value: (U * R2) / (R1 + R2), unit: 'V', digits: 3 }] : []),
        { label: 'Querstrom', value: (U / (R1 + R2eff)) * 1000, unit: 'mA', digits: 3 },
        { label: 'Teilerverhältnis', value: U2 / U, unit: '', digits: 4 },
      ],
    };
  },
};

export const capInd: Calculator = {
  id: 'kondensatoren-spulen',
  label: 'Kondensatoren & Spulen: Reihe/parallel',
  category: CAT_EL_ELEC,
  description: 'Gesamtkapazität bzw. Gesamtinduktivität mehrerer Bauteile. Werte mit Präfix eingeben, z. B. „10µ 4,7µ 100n“.',
  keywords: ['kondensator reihe', 'kondensator parallel', 'gesamtkapazität', 'spule', 'induktivität', 'parallelschaltung', 'reihenschaltung'],
  formula: 'C parallel = C₁ + C₂ + …    C Reihe: 1/C = 1/C₁ + 1/C₂ + …    (Spulen umgekehrt)',
  inputs: [
    {
      key: 'kind',
      label: 'Bauteil',
      kind: 'select',
      options: [
        { value: 'C', label: 'Kondensatoren (F)' },
        { value: 'L', label: 'Spulen (H), ohne Kopplung' },
      ],
      default: 'C',
    },
    { key: 'list', label: 'Werte', kind: 'list', default: '10µ 4,7µ 2,2µ', parseList: parseSiList },
  ],
  compute(v) {
    const list = v.list;
    if (!Array.isArray(list) || !list.length) throw new CalcError('Bitte mindestens einen Wert eingeben.');
    if (list.some((x) => !(x > 0))) throw new CalcError('Alle Werte müssen größer als 0 sein.');
    const sum = list.reduce((a, b) => a + b, 0);
    const inv = 1 / list.reduce((a, b) => a + 1 / b, 0);
    const unit = v.kind === 'L' ? 'H' : 'F';
    const [par, ser] = v.kind === 'L' ? [inv, sum] : [sum, inv];
    return {
      results: [
        { label: 'Parallelschaltung', value: fmtSi(par, unit), unit: '', primary: true },
        { label: 'Reihenschaltung', value: fmtSi(ser, unit), unit: '', primary: true },
      ],
    };
  },
};

export const rc: Calculator = {
  id: 'rc-glied',
  label: 'RC-Glied: Zeitkonstante & Grenzfrequenz',
  category: CAT_EL_ELEC,
  description: 'Zeitkonstante τ, Lade-/Entladezeit (5τ) und Grenzfrequenz eines RC-Tiefpasses bzw. -Hochpasses.',
  keywords: ['rc glied', 'zeitkonstante', 'tau', 'grenzfrequenz', 'tiefpass', 'hochpass', 'filter', 'ladezeit kondensator'],
  formula: 'τ = R · C    f_g = 1 / (2π · R · C)',
  inputs: [
    { key: 'R', label: 'Widerstand R', kind: 'list', single: true, default: '10k', parseList: (s) => [parseSi(s)] },
    { key: 'C', label: 'Kapazität C', kind: 'list', single: true, default: '100n', parseList: (s) => [parseSi(s)] },
  ],
  compute(v) {
    const R = Array.isArray(v.R) ? v.R[0] : NaN;
    const C = Array.isArray(v.C) ? v.C[0] : NaN;
    if (!(R > 0 && C > 0)) throw new CalcError('Bitte R und C eingeben.');
    const tau = R * C;
    const table: CalcTable = {
      title: 'Ladekurve',
      columns: [{ label: 'Zeit' }, { label: 'Ladung', unit: '%', digits: 1 }],
      rows: [1, 2, 3, 4, 5].map((k) => [`${k} τ = ${fmtSi(k * tau, 's')}`, (1 - Math.exp(-k)) * 100]),
    };
    return {
      results: [
        { label: 'Zeitkonstante τ', value: fmtSi(tau, 's'), unit: '', primary: true },
        { label: 'Grenzfrequenz f_g', value: fmtSi(1 / (2 * Math.PI * tau), 'Hz'), unit: '', primary: true },
        { label: 'Nahezu voll geladen (5τ, 99,3 %)', value: fmtSi(5 * tau, 's'), unit: '' },
      ],
      table,
    };
  },
};

// =====================================================================
// Photovoltaik & Akkus
// =====================================================================

export const pvString: Calculator = {
  id: 'pv-strang',
  label: 'PV-Strangauslegung',
  category: CAT_EL_PV,
  description: 'Wie viele Module passen in Reihe an den Wechselrichter? Leerlaufspannung bei Kälte und MPP-Spannung bei Hitze prüfen.',
  keywords: ['photovoltaik', 'pv', 'strang', 'string', 'wechselrichter', 'leerlaufspannung', 'voc', 'mpp', 'module in reihe', 'solar'],
  formula: 'U(T) = U(25 °C) · (1 + β · (T − 25 °C))',
  inputs: [
    { key: 'voc', label: 'Modul: Leerlaufspannung Voc (STC)', fixedUnit: 'V', default: '41,5' },
    { key: 'vmpp', label: 'Modul: MPP-Spannung Vmpp (STC)', fixedUnit: 'V', default: '34,6' },
    { key: 'beta', label: 'Temperaturkoeffizient Voc', fixedUnit: '%/K', default: '-0,27' },
    { key: 'tmin', label: 'Tiefste Modultemperatur', fixedUnit: '°C', default: '-10' },
    { key: 'tmax', label: 'Höchste Modultemperatur', fixedUnit: '°C', default: '70' },
    { key: 'umax', label: 'WR: max. DC-Eingangsspannung', fixedUnit: 'V', default: '1000' },
    { key: 'mppMin', label: 'WR: MPP-Bereich von', fixedUnit: 'V', default: '200' },
    { key: 'mppMax', label: 'WR: MPP-Bereich bis', fixedUnit: 'V', default: '800' },
    { key: 'n', label: 'Geplante Module in Reihe (optional)', fixedUnit: 'Stück', optional: true },
  ],
  compute(v) {
    const voc = positive(num(v, 'voc', 'Voc'), 'Voc');
    const vmpp = positive(num(v, 'vmpp', 'Vmpp'), 'Vmpp');
    const beta = num(v, 'beta', 'Temperaturkoeffizient') / 100;
    const vocCold = voc * (1 + beta * (num(v, 'tmin', 'Tmin') - 25));
    const vmppHot = vmpp * (1 + beta * (num(v, 'tmax', 'Tmax') - 25));
    const vmppCold = vmpp * (1 + beta * (num(v, 'tmin', 'Tmin') - 25));
    const umax = positive(num(v, 'umax', 'Umax'), 'Umax');
    const mppMin = num(v, 'mppMin', 'MPP min');
    const mppMax = num(v, 'mppMax', 'MPP max');
    const nMax = Math.min(Math.floor(umax / vocCold), Math.floor(mppMax / vmppCold));
    const nMin = Math.ceil(mppMin / vmppHot);
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [
      { label: 'Module je Strang', value: nMin <= nMax ? `${nMin} bis ${nMax}` : 'keine gültige Anzahl', unit: '', primary: true },
      { label: 'Voc je Modul bei Kälte', value: vocCold, unit: 'V', digits: 1 },
      { label: 'Vmpp je Modul bei Hitze', value: vmppHot, unit: 'V', digits: 1 },
    ];
    const warnings: string[] = [];
    const n = optNum(v, 'n');
    if (n) {
      results.push({ label: `Strang-Voc bei Kälte (${n} Module)`, value: n * vocCold, unit: 'V', digits: 0, primary: true });
      results.push({ label: `Strang-Vmpp bei Hitze (${n} Module)`, value: n * vmppHot, unit: 'V', digits: 0 });
      if (n * vocCold > umax) warnings.push('Die maximale DC-Spannung des Wechselrichters wird bei Kälte überschritten – Gefahr für den Wechselrichter!');
      if (n * vmppHot < mppMin) warnings.push('Bei Hitze fällt die Strangspannung unter den MPP-Bereich – Ertragsverluste.');
    }
    return { results, warnings, notes: ['Datenblattwerte von Modul und Wechselrichter haben Vorrang. Auch Strom (Isc) und Stränge je MPP-Tracker prüfen.'] };
  },
};

export const pvYield: Calculator = {
  id: 'pv-ertrag',
  label: 'PV & Balkonkraftwerk: Ertrag & Amortisation',
  category: CAT_EL_PV,
  description: 'Jahresertrag, Ersparnis und Amortisationszeit einer PV-Anlage oder eines Balkonkraftwerks.',
  keywords: ['balkonkraftwerk', 'photovoltaik', 'pv ertrag', 'amortisation', 'eigenverbrauch', 'solaranlage', 'einspeisung', 'stecker solar'],
  formula: 'Ertrag = kWp · spezifischer Ertrag;  Ersparnis = Eigenverbrauch · Strompreis + Einspeisung · Vergütung',
  inputs: [
    { key: 'kwp', label: 'Modulleistung', fixedUnit: 'kWp', default: '0,8' },
    { key: 'spec', label: 'Spezifischer Ertrag', fixedUnit: 'kWh/kWp·a', default: '900', hint: 'Deutschland: ca. 800–1.100 je nach Region und Ausrichtung; senkrechter Balkon eher 600–750.' },
    { key: 'self', label: 'Eigenverbrauchsanteil', fixedUnit: '%', default: '70' },
    { key: 'price', label: 'Strompreis', fixedUnit: 'ct/kWh', default: '35' },
    { key: 'feed', label: 'Einspeisevergütung', fixedUnit: 'ct/kWh', default: '0', optional: true },
    { key: 'cost', label: 'Anschaffungskosten', fixedUnit: '€', default: '500' },
  ],
  compute(v) {
    const kwh = positive(num(v, 'kwp', 'Leistung'), 'Leistung') * positive(num(v, 'spec', 'Ertrag'), 'Ertrag');
    const self = Math.min(1, pct(num(v, 'self', 'Eigenverbrauch')));
    const save = (kwh * self * num(v, 'price', 'Strompreis') + kwh * (1 - self) * (optNum(v, 'feed') ?? 0)) / 100;
    const cost = num(v, 'cost', 'Kosten');
    return {
      results: [
        { label: 'Jahresertrag', value: kwh, unit: 'kWh', digits: 0, primary: true },
        { label: 'Ersparnis pro Jahr', value: save, unit: '€', digits: 2, primary: true },
        { label: 'Amortisation nach', value: save > 0 ? cost / save : Infinity, unit: 'Jahren', digits: 1, primary: true },
        { label: 'Selbst verbraucht', value: kwh * self, unit: 'kWh', digits: 0 },
        { label: 'Eingespeist', value: kwh * (1 - self), unit: 'kWh', digits: 0 },
        { label: 'Ersparnis über 20 Jahre', value: save * 20 - cost, unit: '€', digits: 0 },
      ],
      notes: ['Ohne Strompreissteigerung, Modulalterung und Wartung – Überschlagsrechnung.'],
    };
  },
};

export const batteryRuntime: Calculator = {
  id: 'akku-laufzeit',
  label: 'Akku: Laufzeit & Ladezeit',
  category: CAT_EL_PV,
  description: 'Wie lange hält ein Akku (Powerstation, USV, Wohnmobil) mit einer Last – und wie lange dauert das Laden?',
  keywords: ['akku laufzeit', 'usv', 'powerstation', 'batterie', 'ladezeit', 'wohnmobil', 'camping', 'wechselrichter', 'entladetiefe', 'lifepo4'],
  formula: 'Laufzeit = Kapazität · Spannung · Entladetiefe · η / Last',
  inputs: [
    { key: 'Ah', label: 'Kapazität', fixedUnit: 'Ah', default: '100' },
    { key: 'U', label: 'Nennspannung', fixedUnit: 'V', default: '12,8' },
    { key: 'dod', label: 'Nutzbare Entladetiefe', fixedUnit: '%', default: '90', hint: 'LiFePO₄ ca. 90–100 %, Blei-Säure/AGM ca. 50 %' },
    { key: 'P', label: 'Last', fixedUnit: 'W', default: '150' },
    { key: 'eta', label: 'Wirkungsgrad Wechselrichter', fixedUnit: '%', default: '90', optional: true },
    { key: 'Icharge', label: 'Ladestrom', fixedUnit: 'A', default: '20', optional: true },
  ],
  compute(v) {
    const Wh = positive(num(v, 'Ah', 'Kapazität'), 'Kapazität') * positive(num(v, 'U', 'Spannung'), 'Spannung');
    const usable = Wh * pct(num(v, 'dod', 'Entladetiefe')) * pct(optNum(v, 'eta') ?? 100);
    const P = positive(num(v, 'P', 'Last'), 'Last');
    const h = usable / P;
    const Ic = optNum(v, 'Icharge');
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [
      { label: 'Laufzeit', value: `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min`, unit: '', primary: true },
      { label: 'Nutzbare Energie', value: usable, unit: 'Wh', digits: 0 },
      { label: 'Energieinhalt (nominal)', value: Wh, unit: 'Wh', digits: 0 },
    ];
    if (Ic) {
      const Ah = num(v, 'Ah', 'Kapazität') * pct(num(v, 'dod', 'Entladetiefe'));
      results.push({ label: 'Ladezeit (ca., inkl. 20 % Verlust)', value: (Ah / Ic) * 1.2, unit: 'h', digits: 1 });
    }
    return { results };
  },
};

export const electrical2Calculators: Calculator[] = [
  disconnection,
  maxLength,
  lighting,
  starDelta,
  impedance,
  compensation,
  motor,
  transformer,
  colorCode,
  smdCode,
  capCode,
  eSeries,
  ledResistor,
  divider,
  capInd,
  rc,
  pvString,
  pvYield,
  batteryRuntime,
];
