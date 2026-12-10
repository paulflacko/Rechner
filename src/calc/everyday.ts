// Alltag & Einkaufen, Arbeit & Gehalt
import { CalcError, num, optNum, pct, positive, str, type Calculator } from './types';

export const CAT_DAILY = 'Alltag & Einkaufen';
export const CAT_WORK = 'Arbeit & Gehalt';

const EUR = '€';
const money = (label: string, value: number, primary = false) => ({ label, value, unit: EUR, digits: 2, primary });
const fmtDe = (n: number, d = 2) => n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });

const pm = (mode: string) => (v: Record<string, unknown>) => (v.mode ?? 'anteil') === mode;

export const percentCalc: Calculator = {
  id: 'prozent',
  label: 'Prozentrechnung',
  category: CAT_DAILY,
  description: 'Alle Varianten: x % von, wie viel Prozent, Grundwert, prozentuale Veränderung, Auf- und Abschlag.',
  keywords: ['prozent', 'prozentrechnung', 'anteil', 'prozentsatz', 'grundwert', 'veränderung', 'zuwachs', 'aufschlag', 'abschlag'],
  inputs: [
    {
      key: 'mode',
      label: 'Was möchtest du berechnen?',
      kind: 'select',
      options: [
        { value: 'anteil', label: 'Wie viel sind p % von G?' },
        { value: 'satz', label: 'Wie viel Prozent sind W von G?' },
        { value: 'grund', label: 'W sind p % – wie viel sind 100 %?' },
        { value: 'change', label: 'Veränderung von A nach B in %' },
        { value: 'plus', label: 'G plus/minus p %' },
      ],
      default: 'anteil',
    },
    { key: 'p', label: 'Prozentsatz p', fixedUnit: '%', default: '19', showIf: (v) => ['anteil', 'grund', 'plus'].includes(String(v.mode ?? 'anteil')) },
    { key: 'G', label: 'Grundwert G', default: '250', showIf: (v) => ['anteil', 'satz', 'plus'].includes(String(v.mode ?? 'anteil')) },
    { key: 'W', label: 'Prozentwert W', default: '50', showIf: (v) => ['satz', 'grund'].includes(String(v.mode)) },
    { key: 'A', label: 'Alter Wert A', default: '80', showIf: pm('change') },
    { key: 'B', label: 'Neuer Wert B', default: '100', showIf: pm('change') },
  ],
  compute(v) {
    const mode = String(v.mode ?? 'anteil');
    if (mode === 'anteil') {
      const p = num(v, 'p', 'Prozentsatz');
      const G = num(v, 'G', 'Grundwert');
      return { results: [{ label: `${fmtDe(p)} % von ${fmtDe(G)}`, value: (G * p) / 100, unit: '', primary: true }] };
    }
    if (mode === 'satz') {
      const W = num(v, 'W', 'Prozentwert');
      const G = num(v, 'G', 'Grundwert');
      if (G === 0) throw new CalcError('Der Grundwert darf nicht 0 sein.');
      return { results: [{ label: `${fmtDe(W)} von ${fmtDe(G)} sind`, value: (W / G) * 100, unit: '%', digits: 2, primary: true }] };
    }
    if (mode === 'grund') {
      const p = num(v, 'p', 'Prozentsatz');
      const W = num(v, 'W', 'Prozentwert');
      if (p === 0) throw new CalcError('Der Prozentsatz darf nicht 0 sein.');
      return { results: [{ label: 'Grundwert (100 %)', value: (W / p) * 100, unit: '', primary: true }] };
    }
    if (mode === 'change') {
      const A = num(v, 'A', 'Alter Wert');
      const B = num(v, 'B', 'Neuer Wert');
      if (A === 0) throw new CalcError('Der alte Wert darf nicht 0 sein.');
      return {
        results: [
          { label: 'Veränderung', value: ((B - A) / Math.abs(A)) * 100, unit: '%', digits: 2, primary: true },
          { label: 'Differenz', value: B - A, unit: '' },
          { label: 'Faktor', value: B / A, unit: '×', digits: 4 },
        ],
      };
    }
    const G = num(v, 'G', 'Grundwert');
    const p = num(v, 'p', 'Prozentsatz');
    return {
      results: [
        { label: `${fmtDe(G)} + ${fmtDe(p)} %`, value: G * (1 + p / 100), unit: '', primary: true },
        { label: `${fmtDe(G)} − ${fmtDe(p)} %`, value: G * (1 - p / 100), unit: '', primary: true },
        { label: 'Änderungsbetrag', value: (G * p) / 100, unit: '' },
      ],
    };
  },
};

export const discount: Calculator = {
  id: 'rabatt',
  label: 'Rabatt & Skonto',
  category: CAT_DAILY,
  description: 'Endpreis nach Rabatt und Skonto – und wie viel du insgesamt sparst.',
  keywords: ['rabatt', 'skonto', 'preisnachlass', 'sale', 'angebot', 'reduziert', 'gutschein'],
  inputs: [
    { key: 'price', label: 'Ursprünglicher Preis', fixedUnit: EUR, default: '249' },
    { key: 'rabatt', label: 'Rabatt', fixedUnit: '%', default: '20' },
    { key: 'skonto', label: 'Skonto', fixedUnit: '%', default: '0', optional: true },
  ],
  compute(v) {
    const price = num(v, 'price', 'Preis');
    const afterR = price * (1 - pct(num(v, 'rabatt', 'Rabatt')));
    const final = afterR * (1 - pct(optNum(v, 'skonto') ?? 0));
    return {
      results: [
        money('Endpreis', final, true),
        money('Ersparnis gesamt', price - final, true),
        money('Preis nach Rabatt', afterR),
        ...(final !== afterR ? [money('Skontoabzug', afterR - final)] : []),
        { label: 'Ersparnis gesamt', value: price ? ((price - final) / price) * 100 : 0, unit: '%', digits: 2 },
      ],
    };
  },
};

const unitPriceUnits: Record<string, { label: string; base: string; factor: number; small?: { label: string; factor: number } }> = {
  g: { label: 'g', base: 'kg', factor: 1000, small: { label: '100 g', factor: 10 } },
  kg: { label: 'kg', base: 'kg', factor: 1 },
  ml: { label: 'ml', base: 'l', factor: 1000, small: { label: '100 ml', factor: 10 } },
  l: { label: 'l', base: 'l', factor: 1 },
  stk: { label: 'Stück', base: 'Stück', factor: 1 },
  m: { label: 'm', base: 'm', factor: 1 },
};

export const unitPrice: Calculator = {
  id: 'grundpreis',
  label: 'Grundpreis-Vergleich',
  category: CAT_DAILY,
  description: 'Welche Packung ist wirklich günstiger? Preis pro kg, Liter oder Stück vergleichen.',
  keywords: ['grundpreis', 'preisvergleich', 'packungsgröße', 'preis pro kg', 'preis pro liter', 'einkaufen', 'günstiger', 'großpackung'],
  inputs: [
    { key: 'unit', label: 'Mengeneinheit', kind: 'select', options: Object.entries(unitPriceUnits).map(([value, u]) => ({ value, label: u.label })), default: 'g' },
    { key: 'priceA', label: 'Angebot A: Preis', fixedUnit: EUR, default: '2,49' },
    { key: 'qtyA', label: 'Angebot A: Menge', default: '500' },
    { key: 'priceB', label: 'Angebot B: Preis', fixedUnit: EUR, default: '3,99' },
    { key: 'qtyB', label: 'Angebot B: Menge', default: '750' },
  ],
  compute(v) {
    const u = unitPriceUnits[String(v.unit ?? 'g')];
    const per = (p: number, q: number) => (p / q) * u.factor;
    const a = per(num(v, 'priceA', 'Preis A'), positive(num(v, 'qtyA', 'Menge A'), 'Menge A'));
    const b = per(num(v, 'priceB', 'Preis B'), positive(num(v, 'qtyB', 'Menge B'), 'Menge B'));
    const cheaper = a === b ? 'Beide kosten gleich viel.' : a < b ? `Angebot A ist ${fmtDe(((b - a) / b) * 100, 1)} % günstiger.` : `Angebot B ist ${fmtDe(((a - b) / a) * 100, 1)} % günstiger.`;
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [
      { label: 'Ergebnis', value: cheaper, unit: '', primary: true },
      { label: `A: Preis pro ${u.base}`, value: a, unit: EUR, digits: 2 },
      { label: `B: Preis pro ${u.base}`, value: b, unit: EUR, digits: 2 },
    ];
    if (u.small) {
      results.push({ label: `A: Preis pro ${u.small.label}`, value: a / u.small.factor, unit: EUR, digits: 3 });
      results.push({ label: `B: Preis pro ${u.small.label}`, value: b / u.small.factor, unit: EUR, digits: 3 });
    }
    return { results };
  },
};

export const ruleOfThree: Calculator = {
  id: 'dreisatz',
  label: 'Dreisatz',
  category: CAT_DAILY,
  description: 'Wenn A zu B gehört – was gehört dann zu C? Proportional („je mehr, desto mehr“) oder antiproportional („je mehr, desto weniger“).',
  keywords: ['dreisatz', 'verhältnis', 'proportional', 'antiproportional', 'umgekehrt proportional', 'regel'],
  formula: 'proportional: D = B · C / A    antiproportional: D = B · A / C',
  inputs: [
    {
      key: 'mode',
      label: 'Art',
      kind: 'select',
      options: [
        { value: 'prop', label: 'proportional (z. B. 3 kg kosten 6 € → 5 kg?)' },
        { value: 'anti', label: 'antiproportional (z. B. 4 Arbeiter brauchen 6 Tage → 3 Arbeiter?)' },
      ],
      default: 'prop',
    },
    { key: 'A', label: 'Wert A', default: '3' },
    { key: 'B', label: 'gehört zu B', default: '6' },
    { key: 'C', label: 'Wert C', default: '5' },
  ],
  compute(v) {
    const A = num(v, 'A', 'A');
    const B = num(v, 'B', 'B');
    const C = num(v, 'C', 'C');
    if (v.mode === 'anti') {
      if (C === 0) throw new CalcError('C darf nicht 0 sein.');
      return { results: [{ label: 'D', value: (B * A) / C, unit: '', primary: true }] };
    }
    if (A === 0) throw new CalcError('A darf nicht 0 sein.');
    return { results: [{ label: 'D', value: (B * C) / A, unit: '', primary: true }] };
  },
};

export const splitBill: Calculator = {
  id: 'rechnung-teilen',
  label: 'Rechnung teilen & Trinkgeld',
  category: CAT_DAILY,
  description: 'Trinkgeld berechnen und die Rechnung fair auf mehrere Personen aufteilen.',
  keywords: ['trinkgeld', 'rechnung teilen', 'restaurant', 'aufteilen', 'pro person', 'tip'],
  inputs: [
    { key: 'bill', label: 'Rechnungsbetrag', fixedUnit: EUR, default: '86,40' },
    { key: 'tip', label: 'Trinkgeld', fixedUnit: '%', default: '10' },
    { key: 'people', label: 'Personen', fixedUnit: '', default: '3' },
    {
      key: 'round',
      label: 'Betrag pro Person aufrunden auf',
      kind: 'select',
      options: [
        { value: '0', label: 'nicht runden' },
        { value: '0.5', label: '0,50 €' },
        { value: '1', label: '1 €' },
        { value: '5', label: '5 €' },
      ],
      default: '0',
    },
  ],
  compute(v) {
    const bill = num(v, 'bill', 'Rechnungsbetrag');
    const people = Math.round(positive(num(v, 'people', 'Personen'), 'Personen'));
    let per = (bill * (1 + pct(num(v, 'tip', 'Trinkgeld')))) / people;
    const step = Number(v.round ?? 0);
    if (step > 0) per = Math.ceil(per / step - 1e-9) * step;
    const total = per * people;
    return {
      results: [money('Pro Person', per, true), money('Gesamt inkl. Trinkgeld', total), money('Trinkgeld gesamt', total - bill), { label: 'Trinkgeld tatsächlich', value: bill ? ((total - bill) / bill) * 100 : 0, unit: '%', digits: 1 }],
    };
  },
};

// =====================================================================
// Arbeit & Gehalt
// =====================================================================

/** Durchschnittliche Wochen pro Monat: 52 / 12 */
export const WEEKS_PER_MONTH = 52 / 12;

export const wage: Calculator = {
  id: 'stundenlohn',
  label: 'Stundenlohn ↔ Monatsgehalt',
  category: CAT_WORK,
  description: 'Stundenlohn in Monats- und Jahresgehalt umrechnen – oder umgekehrt (brutto).',
  keywords: ['stundenlohn', 'gehalt', 'monatsgehalt', 'jahresgehalt', 'lohn', 'brutto', 'teilzeit', 'wochenstunden', 'mindestlohn'],
  formula: 'Monat = Stundenlohn · Wochenstunden · 52 / 12',
  inputs: [
    {
      key: 'mode',
      label: 'Gegeben ist',
      kind: 'select',
      options: [
        { value: 'hour', label: 'Stundenlohn' },
        { value: 'month', label: 'Monatsgehalt' },
        { value: 'year', label: 'Jahresgehalt' },
      ],
      default: 'hour',
    },
    { key: 'amount', label: 'Betrag (brutto)', fixedUnit: EUR, default: '20' },
    { key: 'hours', label: 'Wochenstunden', fixedUnit: 'h', default: '40' },
    { key: 'salaries', label: 'Gehälter pro Jahr', fixedUnit: '', default: '12', hint: 'z. B. 13 mit Weihnachtsgeld' },
  ],
  compute(v) {
    const a = positive(num(v, 'amount', 'Betrag'), 'Betrag');
    const h = positive(num(v, 'hours', 'Wochenstunden'), 'Wochenstunden');
    const n = positive(num(v, 'salaries', 'Gehälter pro Jahr'), 'Gehälter pro Jahr');
    const hoursYear = h * 52;
    let year: number;
    if (v.mode === 'month') year = a * n;
    else if (v.mode === 'year') year = a;
    else year = a * hoursYear;
    return {
      results: [
        money('Stundenlohn', year / hoursYear, v.mode !== 'hour'),
        money('Monatsgehalt', year / n, v.mode !== 'month'),
        money('Jahresgehalt', year, v.mode !== 'year'),
        { label: 'Arbeitsstunden pro Monat (Ø)', value: h * WEEKS_PER_MONTH, unit: 'h', digits: 1 },
      ],
      notes: ['Bruttobeträge. Bei mehr als 12 Gehältern wird der Stundenlohn aus dem Jahresgehalt berechnet.'],
    };
  },
};

/** "07:30" → Minuten seit Mitternacht */
export function parseTime(t: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new CalcError(`„${t}“ ist keine gültige Uhrzeit (Format hh:mm).`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export const hhmm = (min: number) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')} h`;

export const workTime: Calculator = {
  id: 'arbeitszeit',
  label: 'Arbeitszeit & Industrieminuten',
  category: CAT_WORK,
  description: 'Arbeitszeit aus Beginn, Ende und Pause – als Stunden:Minuten und in Dezimalstunden (Industrieminuten). Auch über Mitternacht.',
  keywords: ['arbeitszeit', 'stundenzettel', 'zeiterfassung', 'industrieminuten', 'dezimalstunden', 'pause', 'schicht', 'überstunden'],
  inputs: [
    { key: 'start', label: 'Beginn', kind: 'time', default: '07:00' },
    { key: 'end', label: 'Ende', kind: 'time', default: '16:15' },
    { key: 'pause', label: 'Pause', fixedUnit: 'min', default: '45' },
    { key: 'target', label: 'Soll-Arbeitszeit (für Überstunden)', fixedUnit: 'h', default: '8', optional: true },
  ],
  compute(v) {
    const s = parseTime(str(v, 'start', 'Beginn'));
    let e = parseTime(str(v, 'end', 'Ende'));
    if (e <= s) e += 24 * 60; // über Mitternacht
    const pause = optNum(v, 'pause') ?? 0;
    const presence = e - s;
    const work = presence - pause;
    if (work < 0) throw new CalcError('Die Pause ist länger als die Anwesenheit.');
    const target = optNum(v, 'target');
    const warnings: string[] = [];
    if (work > 9 * 60 && pause < 45) warnings.push('Bei mehr als 9 Stunden Arbeit sind laut Arbeitszeitgesetz (§ 4 ArbZG) mindestens 45 Minuten Pause vorgeschrieben.');
    else if (work > 6 * 60 && pause < 30) warnings.push('Bei mehr als 6 Stunden Arbeit sind laut Arbeitszeitgesetz (§ 4 ArbZG) mindestens 30 Minuten Pause vorgeschrieben.');
    if (work > 10 * 60) warnings.push('Mehr als 10 Stunden: Die werktägliche Höchstarbeitszeit nach § 3 ArbZG ist überschritten.');
    const results: { label: string; value: number | string; unit: string; digits?: number; primary?: boolean }[] = [
      { label: 'Arbeitszeit', value: hhmm(work), unit: '', primary: true },
      { label: 'Dezimal (Industriestunden)', value: work / 60, unit: 'h', digits: 2, primary: true },
      { label: 'Anwesenheit', value: hhmm(presence), unit: '' },
    ];
    if (target !== undefined) {
      const diff = work - target * 60;
      results.push({ label: diff >= 0 ? 'Überstunden' : 'Fehlstunden', value: hhmm(Math.abs(diff)), unit: '' });
    }
    return { results, warnings };
  },
};

export const everydayCalculators: Calculator[] = [percentCalc, discount, unitPrice, ruleOfThree, splitBill, wage, workTime];
