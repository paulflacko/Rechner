import { CalcError, num, optNum, positive, type Calculator, type Inputs } from './types';

// Kategorien liegen in electrical2.ts – hier als Text, um Kreisimporte zu vermeiden
const CAT_EL_BASE = 'Elektrotechnik Grundlagen';
const CAT_EL_INST = 'Elektroinstallation';
const CAT_EL_PV = 'Photovoltaik & Akkus';


const SQRT3 = Math.sqrt(3);

const systemOptions = [
  { value: 'ac1', label: 'Wechselstrom 1~ (z. B. 230 V)' },
  { value: 'ac3', label: 'Drehstrom 3~ (z. B. 400 V)' },
  { value: 'dc', label: 'Gleichstrom (DC)' },
];

/** Leitfähigkeit κ in m/(Ω·mm²). 70 °C = Betriebstemperatur bei PVC-Leitungen unter Volllast. */
export const conductivity: Record<string, { label: string; kappa: number }> = {
  cu20: { label: 'Kupfer, 20 °C (κ = 56)', kappa: 56 },
  cu70: { label: 'Kupfer, 70 °C (κ ≈ 46,8)', kappa: 46.8 },
  al20: { label: 'Aluminium, 20 °C (κ = 35)', kappa: 35 },
  al70: { label: 'Aluminium, 70 °C (κ ≈ 29,1)', kappa: 29.1 },
};

const isAc = (v: Inputs) => v.system !== 'dc';

/** Liest "4,7k; 10k 2.2M 470 4k7" → Ohm-Werte. Präfixe: m, k, M, G; Schreibweise „4k7“ = 4,7 k. */
export function parseResistorList(raw: string): number[] {
  const mult: Record<string, number> = { '': 1, R: 1, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
  return raw
    .split(/[;\s|]+/)
    .map((p) => p.trim().replace(/(Ω|ohm)$/i, ''))
    .filter(Boolean)
    .map((p) => {
      const t = p.replace(/^(\d+)([RmkKMG])(\d+)$/, '$1.$3$2');
      const m = /^(\d+(?:[.,]\d+)?)([RmkKMG]?)$/.exec(t);
      if (!m) throw new CalcError(`„${p}“ ist kein gültiger Widerstandswert.`);
      return Number(m[1].replace(',', '.')) * mult[m[2]];
    });
}

export const ohm: Calculator = {
  id: 'ohm',
  label: 'Ohmsches Gesetz & Leistung',
  category: CAT_EL_BASE,
  description: 'Zwei beliebige Werte eingeben – die anderen beiden werden berechnet (Gleichstrom bzw. ohmsche Last).',
  keywords: ['ohm', 'u = r · i', 'urip', 'spannung', 'strom', 'widerstand', 'leistung', 'watt'],
  formula: 'U = R · I    P = U · I = I² · R = U² / R',
  inputs: [
    { key: 'U', label: 'Spannung U', quantity: 'spannung', unit: 'V', optional: true },
    { key: 'I', label: 'Strom I', quantity: 'strom', unit: 'A', optional: true },
    { key: 'R', label: 'Widerstand R', quantity: 'widerstand', unit: 'Ohm', optional: true },
    { key: 'P', label: 'Leistung P', quantity: 'leistung', unit: 'W', optional: true },
  ],
  compute(v) {
    let U = optNum(v, 'U');
    let I = optNum(v, 'I');
    let R = optNum(v, 'R');
    let P = optNum(v, 'P');
    const given = [U, I, R, P].filter((x) => x !== undefined).length;
    if (given < 2) throw new CalcError('Bitte genau zwei Werte eingeben.');
    if (given > 2) throw new CalcError('Bitte nur zwei Werte eingeben – die übrigen Felder leer lassen.');
    if (U !== undefined && I !== undefined) {
      R = U / I;
      P = U * I;
    } else if (U !== undefined && R !== undefined) {
      I = U / R;
      P = (U * U) / R;
    } else if (U !== undefined && P !== undefined) {
      I = P / U;
      R = (U * U) / P;
    } else if (I !== undefined && R !== undefined) {
      U = R * I;
      P = I * I * R;
    } else if (I !== undefined && P !== undefined) {
      U = P / I;
      R = P / (I * I);
    } else if (R !== undefined && P !== undefined) {
      if (P < 0 || R <= 0) throw new CalcError('R muss größer 0 und P darf nicht negativ sein.');
      U = Math.sqrt(P * R);
      I = Math.sqrt(P / R);
    }
    return {
      results: [
        { label: 'Spannung U', value: U!, unit: 'V' },
        { label: 'Strom I', value: I!, unit: 'A' },
        { label: 'Widerstand R', value: R!, unit: 'Ω' },
        { label: 'Leistung P', value: P!, unit: 'W' },
      ],
    };
  },
};

export const power: Calculator = {
  id: 'leistung-strom',
  label: 'Leistung & Strom (DC, 1~, 3~)',
  category: CAT_EL_BASE,
  description: 'Aus Strom die Leistung berechnen – oder aus der Leistung den Strom. Für Wechsel- und Drehstrom mit Leistungsfaktor cos φ.',
  keywords: ['drehstrom', 'wechselstrom', 'scheinleistung', 'blindleistung', 'wirkleistung', 'cos phi', 'leistungsfaktor', 'nennstrom'],
  formula: 'DC: P = U·I    1~: P = U·I·cos φ    3~: P = √3·U·I·cos φ',
  inputs: [
    { key: 'system', label: 'Netz', kind: 'select', options: systemOptions, default: 'ac3' },
    { key: 'U', label: 'Spannung U (bei 3~: Außenleiterspannung)', quantity: 'spannung', unit: 'V', default: '400' },
    { key: 'cosphi', label: 'Leistungsfaktor cos φ', fixedUnit: '', default: '1', showIf: isAc },
    { key: 'I', label: 'Strom I', quantity: 'strom', unit: 'A', optional: true, hint: 'Entweder Strom oder Leistung eingeben.' },
    { key: 'P', label: 'Wirkleistung P', quantity: 'leistung', unit: 'kW', optional: true },
  ],
  compute(v) {
    const system = String(v.system ?? 'ac3');
    const U = positive(num(v, 'U', 'Spannung'), 'Spannung');
    const cos = system === 'dc' ? 1 : num(v, 'cosphi', 'cos φ');
    if (!(cos > 0 && cos <= 1)) throw new CalcError('cos φ muss zwischen 0 und 1 liegen.');
    const k = system === 'ac3' ? SQRT3 : 1;
    let I = optNum(v, 'I');
    let P = optNum(v, 'P');
    if (I === undefined && P === undefined) throw new CalcError('Bitte Strom oder Leistung eingeben.');
    if (I !== undefined && P !== undefined) throw new CalcError('Bitte nur Strom oder nur Leistung eingeben.');
    if (I !== undefined) P = k * U * I * cos;
    else I = P! / (k * U * cos);
    const S = k * U * I;
    const Q = S * Math.sqrt(Math.max(0, 1 - cos * cos));
    const results = [
      { label: 'Strom I', value: I, unit: 'A', primary: v.P !== undefined },
      { label: 'Wirkleistung P', value: P! / 1000, unit: 'kW', primary: v.I !== undefined },
    ];
    if (system !== 'dc') {
      results.push({ label: 'Scheinleistung S', value: S / 1000, unit: 'kVA', primary: false });
      results.push({ label: 'Blindleistung Q', value: Q / 1000, unit: 'kvar', primary: false });
    }
    return { results };
  },
};

export const voltageDrop: Calculator = {
  id: 'spannungsfall',
  label: 'Spannungsfall',
  category: CAT_EL_INST,
  description: 'Spannungsfall einer Leitung (einfache Länge) für Gleich-, Wechsel- und Drehstrom – ohne induktiven Anteil.',
  keywords: ['spannungsabfall', 'delta u', 'leitungslänge', 'querschnitt', 'kabel', 'leitung', 'verlustleistung'],
  formula: 'DC/1~: ΔU = 2·L·I·cos φ / (κ·A)    3~: ΔU = √3·L·I·cos φ / (κ·A)',
  inputs: [
    { key: 'system', label: 'Netz', kind: 'select', options: systemOptions, default: 'ac1' },
    { key: 'U', label: 'Nennspannung U (bei 3~: Außenleiterspannung)', quantity: 'spannung', unit: 'V', default: '230' },
    { key: 'I', label: 'Strom I', quantity: 'strom', unit: 'A', default: '16' },
    { key: 'L', label: 'Leitungslänge L (einfach)', quantity: 'laenge', unit: 'm', default: '25' },
    { key: 'A', label: 'Querschnitt A', quantity: 'querschnitt', unit: 'mm2', default: '2,5' },
    {
      key: 'material',
      label: 'Leitermaterial',
      kind: 'select',
      options: Object.entries(conductivity).map(([value, c]) => ({ value, label: c.label })),
      default: 'cu20',
    },
    { key: 'cosphi', label: 'Leistungsfaktor cos φ', fixedUnit: '', default: '1', showIf: isAc },
  ],
  compute(v) {
    const system = String(v.system ?? 'ac1');
    const U = positive(num(v, 'U', 'Nennspannung'), 'Nennspannung');
    const I = positive(num(v, 'I', 'Strom'), 'Strom');
    const L = positive(num(v, 'L', 'Leitungslänge'), 'Leitungslänge');
    const A = positive(num(v, 'A', 'Querschnitt'), 'Querschnitt');
    const mat = conductivity[String(v.material ?? 'cu20')];
    if (!mat) throw new CalcError('Unbekanntes Leitermaterial.');
    const cos = system === 'dc' ? 1 : num(v, 'cosphi', 'cos φ');
    if (!(cos > 0 && cos <= 1)) throw new CalcError('cos φ muss zwischen 0 und 1 liegen.');
    const f = system === 'ac3' ? SQRT3 : 2;
    const dU = (f * L * I * cos) / (mat.kappa * A);
    const pct = (dU / U) * 100;
    const Rconductor = L / (mat.kappa * A);
    const conductors = system === 'ac3' ? 3 : 2;
    const Pv = conductors * I * I * Rconductor;
    const warnings: string[] = [];
    if (pct > 3) {
      warnings.push(
        `Spannungsfall über 3 %. Für Endstromkreise in Wohngebäuden wird häufig max. 3 % ab Zähler empfohlen (DIN 18015-1) – bitte die für dich geltenden Vorgaben prüfen.`,
      );
    }
    if (A > 16) warnings.push('Bei Querschnitten über 16 mm² wird der induktive Leitungsanteil relevant – das Ergebnis ist dann etwas zu günstig.');
    return {
      results: [
        { label: 'Spannungsfall ΔU', value: dU, unit: 'V', digits: 2, primary: true },
        { label: 'Spannungsfall ΔU', value: pct, unit: '%', digits: 2, primary: true },
        { label: 'Spannung am Leitungsende', value: U - dU, unit: 'V', digits: 1 },
        { label: 'Leiterwiderstand (je Leiter)', value: Rconductor * 1000, unit: 'mΩ', digits: 1 },
        { label: 'Verlustleistung der Leitung', value: Pv, unit: 'W', digits: 1 },
      ],
      warnings,
      notes: ['Die Strombelastbarkeit (Verlegeart, Häufung, Umgebungstemperatur) wird hier nicht geprüft.'],
    };
  },
};

export const resistors: Calculator = {
  id: 'widerstaende',
  label: 'Widerstände in Reihe & parallel',
  category: CAT_EL_BASE,
  description: 'Gesamtwiderstand mehrerer Widerstände. Werte mit Leerzeichen oder Semikolon trennen, z. B. „4,7k; 10k 470“.',
  keywords: ['reihenschaltung', 'parallelschaltung', 'ersatzwiderstand', 'gesamtwiderstand'],
  formula: 'Reihe: R = R₁ + R₂ + …    Parallel: 1/R = 1/R₁ + 1/R₂ + …',
  inputs: [{ key: 'list', label: 'Widerstände (Ω, k, M erlaubt)', kind: 'list', default: '4,7k 10k 2,2k', parseList: parseResistorList }],
  compute(v) {
    const list = v.list;
    if (!Array.isArray(list) || list.length === 0) throw new CalcError('Bitte mindestens einen Widerstand eingeben.');
    if (list.some((r) => !(r > 0))) throw new CalcError('Alle Widerstände müssen größer als 0 sein.');
    const series = list.reduce((a, b) => a + b, 0);
    const parallel = 1 / list.reduce((a, b) => a + 1 / b, 0);
    return {
      results: [
        { label: 'Reihenschaltung', value: series, unit: 'Ω', primary: true },
        { label: 'Parallelschaltung', value: parallel, unit: 'Ω', primary: true },
        { label: 'Anzahl Widerstände', value: list.length, unit: '', digits: 0 },
      ],
    };
  },
};

export const battery: Calculator = {
  id: 'akku',
  label: 'Akku: Ah ↔ Wh',
  category: CAT_EL_PV,
  description: 'Umrechnung zwischen Ladung (Ah/mAh) und Energie (Wh) über die Nennspannung. Eins von beiden eingeben.',
  keywords: ['akku', 'batterie', 'powerbank', 'mah', 'wh', 'kapazität', 'energie'],
  formula: 'E = U · Q',
  inputs: [
    { key: 'U', label: 'Nennspannung', quantity: 'spannung', unit: 'V', default: '3,7' },
    { key: 'Q', label: 'Kapazität', quantity: 'ladung', unit: 'mAh', optional: true, placeholder: 'z. B. 10000' },
    { key: 'E', label: 'Energie', quantity: 'energie', unit: 'Wh', optional: true },
  ],
  compute(v) {
    const U = positive(num(v, 'U', 'Nennspannung'), 'Nennspannung');
    let Q = optNum(v, 'Q'); // C
    let E = optNum(v, 'E'); // J
    if (Q === undefined && E === undefined) throw new CalcError('Bitte Kapazität oder Energie eingeben.');
    if (Q !== undefined && E !== undefined) throw new CalcError('Bitte nur Kapazität oder nur Energie eingeben.');
    if (Q !== undefined) E = U * Q;
    else Q = E! / U;
    return {
      results: [
        { label: 'Kapazität', value: Q / 3.6, unit: 'mAh', primary: v.E !== undefined, digits: 0 },
        { label: 'Kapazität', value: Q / 3600, unit: 'Ah', primary: v.E !== undefined },
        { label: 'Energie', value: E! / 3600, unit: 'Wh', primary: v.Q !== undefined },
      ],
      notes: ['Flugreisen: Powerbanks bis 100 Wh sind im Handgepäck meist ohne Genehmigung erlaubt – Regeln der Airline prüfen.'],
    };
  },
};

export const electricalCalculators: Calculator[] = [ohm, power, voltageDrop, resistors, battery];
