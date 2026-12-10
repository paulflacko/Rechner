// Datum & Zeit. Alle Rechnungen in UTC, damit Sommer-/Winterzeit nichts verfälscht.
import { CalcError, num, str, type Calculator } from './types';

export const CAT_DATE = 'Datum & Zeit';

const DAY = 86_400_000;
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** "2026-12-10" → UTC-Zeitstempel (Mitternacht) */
export function parseDate(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) throw new CalcError(`„${s}“ ist kein gültiges Datum.`);
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(t);
  if (d.getUTCDate() !== Number(m[3])) throw new CalcError(`„${s}“ ist kein gültiges Datum.`);
  return t;
}

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const fmtDate = (t: number) => {
  const d = new Date(t);
  return `${WEEKDAYS[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
};

/** Werktage Mo–Fr im Intervall [a, b) */
export function weekdaysBetween(a: number, b: number): number {
  const days = Math.round((b - a) / DAY);
  const full = Math.floor(days / 7);
  let count = full * 5;
  const startDow = new Date(a).getUTCDay();
  for (let i = 0; i < days % 7; i++) {
    const dow = (startDow + full * 7 + i) % 7;
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
}

/** Monate/Jahre addieren; am Monatsende wird gekappt (31.01. + 1 Monat = 28./29.02.) */
export function addMonths(t: number, months: number): number {
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + months;
  const target = new Date(Date.UTC(y, m, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(d.getUTCDate(), last));
}

/** Differenz in Jahren, Monaten, Tagen (wie beim Alter) */
export function ymdDiff(a: number, b: number): { y: number; m: number; d: number } {
  if (b < a) throw new CalcError('Das zweite Datum liegt vor dem ersten.');
  const da = new Date(a);
  const db = new Date(b);
  let y = db.getUTCFullYear() - da.getUTCFullYear();
  let m = db.getUTCMonth() - da.getUTCMonth();
  let d = db.getUTCDate() - da.getUTCDate();
  if (d < 0) {
    m--;
    d += new Date(Date.UTC(db.getUTCFullYear(), db.getUTCMonth(), 0)).getUTCDate();
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  return { y, m, d };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const daysBetween: Calculator = {
  id: 'tage-zwischen',
  label: 'Tage zwischen zwei Daten',
  category: CAT_DATE,
  description: 'Kalendertage, Wochen und Werktage (Mo–Fr) zwischen zwei Daten – z. B. für Fristen, Urlaub oder Projekte.',
  keywords: ['tage zählen', 'datum differenz', 'zeitraum', 'werktage', 'arbeitstage', 'frist', 'countdown', 'wie viele tage'],
  inputs: [
    { key: 'from', label: 'Von', kind: 'date', default: 'today' },
    { key: 'to', label: 'Bis', kind: 'date', default: 'today+30' },
    {
      key: 'inclusive',
      label: 'Enddatum mitzählen',
      kind: 'select',
      options: [
        { value: 'no', label: 'nein (Differenz)' },
        { value: 'yes', label: 'ja (z. B. Urlaubstage)' },
      ],
      default: 'no',
    },
  ],
  compute(v) {
    let a = parseDate(str(v, 'from', 'Von'));
    let b = parseDate(str(v, 'to', 'Bis'));
    const sign = b < a ? -1 : 1;
    if (b < a) [a, b] = [b, a];
    if (v.inclusive === 'yes') b += DAY;
    const days = Math.round((b - a) / DAY);
    const work = weekdaysBetween(a, b);
    const { y, m, d } = ymdDiff(a, b);
    return {
      results: [
        { label: sign < 0 ? 'Kalendertage (rückwärts)' : 'Kalendertage', value: days, unit: 'Tage', digits: 0, primary: true },
        { label: 'Werktage (Mo–Fr)', value: work, unit: 'Tage', digits: 0, primary: true },
        { label: 'Wochen', value: `${plural(Math.floor(days / 7), 'Woche', 'Wochen')} und ${plural(days % 7, 'Tag', 'Tage')}`, unit: '' },
        { label: 'Jahre, Monate, Tage', value: `${y} J, ${m} M, ${d} T`, unit: '' },
      ],
      notes: ['Gesetzliche Feiertage sind nicht berücksichtigt – sie unterscheiden sich je Bundesland.'],
    };
  },
};

export const dateAdd: Calculator = {
  id: 'datum-plus',
  label: 'Datum plus/minus Zeitraum',
  category: CAT_DATE,
  description: 'Welches Datum ist in 90 Tagen, in 6 Wochen oder vor 3 Monaten? Mit Wochentag.',
  keywords: ['datum rechnen', 'datum addieren', 'in tagen', 'fälligkeit', 'kündigungsfrist', 'zahlungsziel', 'wochentag'],
  inputs: [
    { key: 'date', label: 'Ausgangsdatum', kind: 'date', default: 'today' },
    {
      key: 'op',
      label: 'Rechnung',
      kind: 'select',
      options: [
        { value: 'plus', label: 'plus' },
        { value: 'minus', label: 'minus' },
      ],
      default: 'plus',
    },
    { key: 'amount', label: 'Anzahl', default: '30' },
    {
      key: 'unit',
      label: 'Einheit',
      kind: 'select',
      options: [
        { value: 'd', label: 'Tage' },
        { value: 'w', label: 'Wochen' },
        { value: 'm', label: 'Monate' },
        { value: 'y', label: 'Jahre' },
      ],
      default: 'd',
    },
  ],
  compute(v) {
    const t = parseDate(str(v, 'date', 'Ausgangsdatum'));
    const n = Math.round(num(v, 'amount', 'Anzahl')) * (v.op === 'minus' ? -1 : 1);
    const unit = String(v.unit ?? 'd');
    const r = unit === 'd' ? t + n * DAY : unit === 'w' ? t + n * 7 * DAY : addMonths(t, unit === 'm' ? n : n * 12);
    return { results: [{ label: 'Ergebnis', value: fmtDate(r), unit: '', primary: true }, { label: 'Ausgangsdatum', value: fmtDate(t), unit: '' }] };
  },
};

export const age: Calculator = {
  id: 'alter',
  label: 'Alter & Wochentag',
  category: CAT_DATE,
  description: 'Genaues Alter in Jahren, Monaten und Tagen, Wochentag der Geburt und Tage bis zum nächsten Geburtstag.',
  keywords: ['alter', 'geburtstag', 'wie alt', 'geburtsdatum', 'wochentag', 'jahrestag', 'jubiläum'],
  inputs: [
    { key: 'birth', label: 'Geburtsdatum (oder anderes Startdatum)', kind: 'date', default: '1990-06-15' },
    { key: 'ref', label: 'Stichtag', kind: 'date', default: 'today' },
  ],
  compute(v) {
    const b = parseDate(str(v, 'birth', 'Geburtsdatum'));
    const r = parseDate(str(v, 'ref', 'Stichtag'));
    const { y, m, d } = ymdDiff(b, r);
    const bd = new Date(b);
    const rd = new Date(r);
    let next = Date.UTC(rd.getUTCFullYear(), bd.getUTCMonth(), bd.getUTCDate());
    if (next < r) next = Date.UTC(rd.getUTCFullYear() + 1, bd.getUTCMonth(), bd.getUTCDate());
    const toNext = Math.round((next - r) / DAY);
    return {
      results: [
        { label: 'Alter', value: `${plural(y, 'Jahr', 'Jahre')}, ${plural(m, 'Monat', 'Monate')}, ${plural(d, 'Tag', 'Tage')}`, unit: '', primary: true },
        { label: 'Wochentag', value: WEEKDAYS[bd.getUTCDay()], unit: '' },
        { label: 'Tage insgesamt', value: Math.round((r - b) / DAY), unit: 'Tage', digits: 0 },
        { label: 'Nächster Jahrestag', value: toNext === 0 ? 'heute 🎉' : `in ${plural(toNext, 'Tag', 'Tagen')}`, unit: '' },
      ],
    };
  },
};

export const dateCalculators: Calculator[] = [daysBetween, dateAdd, age];
