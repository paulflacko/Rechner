// Finanzen & Geldanlage, Kredit & Immobilie, Steuern & Abgaben.
// Die Rechenkerne sind als eigene Funktionen exportiert und getestet.
import { CalcError, num, optNum, pct, positive, type Calculator, type CalcTable } from './types';

export const CAT_INVEST = 'Finanzen & Geldanlage';
export const CAT_LOAN = 'Kredit & Immobilie';
export const CAT_TAX = 'Steuern & Abgaben';

const EUR = '€';
const money = (label: string, value: number, primary = false) => ({ label, value, unit: EUR, digits: 2, primary });
const percent = (label: string, value: number, primary = false, digits = 2) => ({ label, value: value * 100, unit: '%', digits, primary });
const FIN_NOTE = 'Modellrechnung ohne Gewähr – keine Anlage- oder Steuerberatung. Tatsächliche Renditen schwanken.';

// =====================================================================
// Sparplan & Zinseszins
// =====================================================================

export interface SavingsParams {
  start: number;
  monthly: number;
  /** Rendite/Zins p. a. als Faktor (0,05 = 5 %) */
  rate: number;
  years: number;
  /** jährliche Erhöhung der Sparrate als Faktor */
  dynamic?: number;
  /** laufende Kosten p. a. als Faktor (werden von der Rendite abgezogen) */
  costs?: number;
  /** 'yearly' = Zinsgutschrift am Jahresende (unterjährig linear), 'monthly' = monatlich mit Zins/12 */
  compounding?: 'yearly' | 'monthly';
}

export interface SavingsYear {
  year: number;
  deposits: number; // kumuliert inkl. Startkapital
  interest: number; // kumuliert
  balance: number;
}

/** Sparplan mit Einzahlung jeweils zum Monatsanfang. */
export function savingsPlan(p: SavingsParams): SavingsYear[] {
  const r = p.rate - (p.costs ?? 0);
  const years = Math.round(p.years);
  if (years < 1 || years > 100) throw new CalcError('Laufzeit: 1 bis 100 Jahre.');
  let balance = p.start;
  let deposits = p.start;
  let monthly = p.monthly;
  const rows: SavingsYear[] = [];
  for (let y = 1; y <= years; y++) {
    if (y > 1) monthly *= 1 + (p.dynamic ?? 0);
    let pending = 0; // aufgelaufene, noch nicht gutgeschriebene Zinsen (jährliche Gutschrift)
    for (let m = 0; m < 12; m++) {
      balance += monthly;
      deposits += monthly;
      if (p.compounding === 'monthly') balance *= 1 + r / 12;
      else pending += (balance * r) / 12;
    }
    if (p.compounding !== 'monthly') balance += pending;
    rows.push({ year: y, deposits, interest: balance - deposits, balance });
  }
  return rows;
}

const compoundingOptions = [
  { value: 'yearly', label: 'jährlich (Sparbuch, Festgeld, Faustregel für ETFs)' },
  { value: 'monthly', label: 'monatlich (Zins / 12)' },
];

export const savings: Calculator = {
  id: 'sparplan',
  label: 'Sparplan & Zinseszins',
  category: CAT_INVEST,
  description: 'Wie wächst das Vermögen mit Startkapital, monatlicher Sparrate und Zinseszins? Mit Dynamik, Kosten (TER) und Inflation.',
  keywords: ['zinseszins', 'etf', 'sparplan', 'vermögen', 'anlage', 'zinsen', 'tagesgeld', 'festgeld', 'rendite', 'vermögensaufbau'],
  formula: 'Kₙ = K₀·(1+r)ⁿ + Sparrate mit unterjähriger Verzinsung',
  inputs: [
    { key: 'start', label: 'Startkapital', fixedUnit: EUR, default: '5000' },
    { key: 'monthly', label: 'Monatliche Sparrate', fixedUnit: EUR, default: '200' },
    { key: 'rate', label: 'Rendite / Zins p. a.', fixedUnit: '%', default: '6' },
    { key: 'years', label: 'Laufzeit', fixedUnit: 'Jahre', default: '20' },
    { key: 'dynamic', label: 'Dynamik (Erhöhung der Rate pro Jahr)', fixedUnit: '%', default: '0', optional: true },
    { key: 'costs', label: 'Laufende Kosten (z. B. TER)', fixedUnit: '% p. a.', default: '0,2', optional: true },
    { key: 'inflation', label: 'Inflation (für Kaufkraft)', fixedUnit: '% p. a.', default: '2', optional: true },
    { key: 'compounding', label: 'Zinsgutschrift', kind: 'select', options: compoundingOptions, default: 'yearly' },
  ],
  compute(v) {
    const years = positive(num(v, 'years', 'Laufzeit'), 'Laufzeit');
    const rows = savingsPlan({
      start: num(v, 'start', 'Startkapital'),
      monthly: num(v, 'monthly', 'Sparrate'),
      rate: pct(num(v, 'rate', 'Rendite')),
      years,
      dynamic: pct(optNum(v, 'dynamic') ?? 0),
      costs: pct(optNum(v, 'costs') ?? 0),
      compounding: v.compounding === 'monthly' ? 'monthly' : 'yearly',
    });
    const last = rows[rows.length - 1];
    const inflation = pct(optNum(v, 'inflation') ?? 0);
    const real = last.balance / Math.pow(1 + inflation, Math.round(years));
    const table: CalcTable = {
      title: 'Entwicklung pro Jahr',
      columns: [{ label: 'Jahr' }, { label: 'Einzahlungen', unit: EUR, digits: 0 }, { label: 'Zinsen/Erträge', unit: EUR, digits: 0 }, { label: 'Kapital', unit: EUR, digits: 0 }],
      rows: rows.map((r) => [r.year, r.deposits, r.interest, r.balance]),
    };
    return {
      results: [
        money('Endkapital', last.balance, true),
        money('Summe Einzahlungen', last.deposits),
        money('Zinsen / Erträge', last.interest),
        ...(inflation > 0 ? [money(`Kaufkraft in heutigem Geld (${(inflation * 100).toLocaleString('de-DE')} % Inflation)`, real)] : []),
      ],
      table,
      notes: ['Steuern (Abgeltungsteuer, Vorabpauschale) sind nicht berücksichtigt – dafür gibt es den Rechner „Abgeltungsteuer“.', FIN_NOTE],
    };
  },
};

export const savingsGoal: Calculator = {
  id: 'sparziel',
  label: 'Sparziel: nötige Sparrate',
  category: CAT_INVEST,
  description: 'Wie viel muss ich monatlich sparen, um ein Ziel zu erreichen?',
  keywords: ['sparziel', 'sparrate', 'ziel', 'wie viel sparen', 'notgroschen', 'altersvorsorge'],
  inputs: [
    { key: 'goal', label: 'Zielbetrag', fixedUnit: EUR, default: '100000' },
    { key: 'start', label: 'Bereits vorhanden', fixedUnit: EUR, default: '0' },
    { key: 'rate', label: 'Rendite / Zins p. a.', fixedUnit: '%', default: '5' },
    { key: 'years', label: 'Zeitraum', fixedUnit: 'Jahre', default: '15' },
  ],
  compute(v) {
    const goal = positive(num(v, 'goal', 'Zielbetrag'), 'Zielbetrag');
    const base = { start: num(v, 'start', 'Bereits vorhanden'), rate: pct(num(v, 'rate', 'Rendite')), years: positive(num(v, 'years', 'Zeitraum'), 'Zeitraum') };
    // Endkapital ist linear in der Sparrate → zwei Stützstellen genügen
    const a = savingsPlan({ ...base, monthly: 0 }).at(-1)!.balance;
    const b = savingsPlan({ ...base, monthly: 1 }).at(-1)!.balance - a;
    const monthly = (goal - a) / b;
    if (monthly <= 0) {
      return { results: [{ label: 'Ergebnis', value: `Das Ziel wird schon ohne Sparrate erreicht (Endkapital ${a.toLocaleString('de-DE', { maximumFractionDigits: 0 })} €).`, unit: '', primary: true }] };
    }
    const deposits = base.start + monthly * 12 * Math.round(base.years);
    return {
      results: [money('Nötige monatliche Sparrate', monthly, true), money('Summe Einzahlungen', deposits), money('Davon Zinsen / Erträge', goal - deposits)],
      notes: [FIN_NOTE],
    };
  },
};

// =====================================================================
// Entnahmeplan
// =====================================================================

/** monatlicher Zins aus effektivem Jahreszins */
const monthlyFromAnnual = (r: number) => Math.pow(1 + r, 1 / 12) - 1;

/** Monate, bis das Kapital aufgebraucht ist (Entnahme jeweils zum Monatsanfang). Infinity = reicht dauerhaft. */
export function monthsUntilEmpty(capital: number, withdrawal: number, rate: number): number {
  const i = monthlyFromAnnual(rate);
  if (withdrawal <= 0) return Infinity;
  if (capital * i >= withdrawal * (1 + i) - 1e-9) return Infinity;
  let bal = capital;
  for (let m = 1; m <= 1200; m++) {
    bal -= withdrawal;
    if (bal <= 1e-9) return m;
    bal *= 1 + i;
  }
  return Infinity;
}

/** Mögliche monatliche Entnahme (Monatsanfang) über n Jahre bis auf Restwert. */
export function possibleWithdrawal(capital: number, rate: number, years: number, rest = 0): number {
  const i = monthlyFromAnnual(rate);
  const n = Math.round(years * 12);
  if (i === 0) return (capital - rest) / n;
  const q = 1 + i;
  // vorschüssige Rente: K·qⁿ − R·q·(qⁿ−1)/i = Rest
  return ((capital * Math.pow(q, n) - rest) * i) / (q * (Math.pow(q, n) - 1));
}

export const withdrawalPlan: Calculator = {
  id: 'entnahmeplan',
  label: 'Entnahmeplan',
  category: CAT_INVEST,
  description: 'Wie lange reicht mein Kapital bei monatlicher Entnahme – oder wie viel kann ich über einen Zeitraum entnehmen?',
  keywords: ['entnahme', 'rente', 'auszahlplan', 'kapitalverzehr', 'privatrente', 'ruhestand'],
  inputs: [
    {
      key: 'mode',
      label: 'Was möchtest du wissen?',
      kind: 'select',
      options: [
        { value: 'duration', label: 'Wie lange reicht das Geld?' },
        { value: 'amount', label: 'Wie viel kann ich monatlich entnehmen?' },
      ],
      default: 'duration',
    },
    { key: 'capital', label: 'Kapital', fixedUnit: EUR, default: '200000' },
    { key: 'rate', label: 'Rendite / Zins p. a.', fixedUnit: '%', default: '4' },
    { key: 'withdrawal', label: 'Monatliche Entnahme', fixedUnit: EUR, default: '1000', showIf: (v) => v.mode !== 'amount' },
    { key: 'years', label: 'Entnahmezeitraum', fixedUnit: 'Jahre', default: '25', showIf: (v) => v.mode === 'amount' },
    { key: 'rest', label: 'Restkapital am Ende', fixedUnit: EUR, default: '0', optional: true, showIf: (v) => v.mode === 'amount' },
  ],
  compute(v) {
    const capital = positive(num(v, 'capital', 'Kapital'), 'Kapital');
    const rate = pct(num(v, 'rate', 'Rendite'));
    const perpetual = capital * monthlyFromAnnual(rate) / (1 + monthlyFromAnnual(rate));
    if (v.mode === 'amount') {
      const years = positive(num(v, 'years', 'Entnahmezeitraum'), 'Entnahmezeitraum');
      const w = possibleWithdrawal(capital, rate, years, optNum(v, 'rest') ?? 0);
      return {
        results: [money('Mögliche monatliche Entnahme', w, true), money('Summe der Entnahmen', w * Math.round(years * 12)), money('Dauerhaft möglich (nur Erträge)', perpetual)],
        notes: [FIN_NOTE],
      };
    }
    const w = positive(num(v, 'withdrawal', 'Entnahme'), 'Entnahme');
    const months = monthsUntilEmpty(capital, w, rate);
    const text = Number.isFinite(months) ? `${Math.floor(months / 12)} Jahre und ${months % 12} Monate` : 'dauerhaft (die Erträge decken die Entnahme)';
    return {
      results: [
        { label: 'Das Geld reicht', value: text, unit: '', primary: true },
        ...(Number.isFinite(months) ? [money('Summe der Entnahmen', w * months)] : []),
        money('Dauerhaft möglich (nur Erträge)', perpetual),
      ],
      notes: [FIN_NOTE],
    };
  },
};

// =====================================================================
// Rendite, Inflation, Verdopplung, Aktie, Dividende
// =====================================================================

export const cagr = (startValue: number, endValue: number, years: number) => Math.pow(endValue / startValue, 1 / years) - 1;

export const returnCalc: Calculator = {
  id: 'rendite',
  label: 'Rendite p. a. (CAGR)',
  category: CAT_INVEST,
  description: 'Durchschnittliche jährliche Rendite aus Anfangs- und Endwert – z. B. für Depot, Immobilie oder Sammlerstück.',
  keywords: ['cagr', 'rendite', 'wertentwicklung', 'performance', 'jährliche rendite'],
  formula: 'r = (Endwert / Anfangswert)^(1/n) − 1',
  inputs: [
    { key: 'start', label: 'Anfangswert', fixedUnit: EUR, default: '10000' },
    { key: 'end', label: 'Endwert', fixedUnit: EUR, default: '18000' },
    { key: 'years', label: 'Zeitraum', fixedUnit: 'Jahre', default: '8' },
  ],
  compute(v) {
    const s = positive(num(v, 'start', 'Anfangswert'), 'Anfangswert');
    const e = positive(num(v, 'end', 'Endwert'), 'Endwert');
    const n = positive(num(v, 'years', 'Zeitraum'), 'Zeitraum');
    return { results: [percent('Rendite p. a.', cagr(s, e, n), true), percent('Gesamtrendite', e / s - 1), money('Gewinn / Verlust', e - s)] };
  },
};

export const inflationCalc: Calculator = {
  id: 'inflation',
  label: 'Inflation & Kaufkraft',
  category: CAT_INVEST,
  description: 'Was ist ein Betrag in Zukunft noch wert – und wie viel braucht man dann für dieselbe Kaufkraft?',
  keywords: ['inflation', 'kaufkraft', 'geldentwertung', 'teuerung', 'realwert'],
  formula: 'Kaufkraft = Betrag / (1 + i)ⁿ',
  inputs: [
    { key: 'amount', label: 'Betrag heute', fixedUnit: EUR, default: '1000' },
    { key: 'inflation', label: 'Inflation', fixedUnit: '% p. a.', default: '2' },
    { key: 'years', label: 'Zeitraum', fixedUnit: 'Jahre', default: '10' },
  ],
  compute(v) {
    const a = num(v, 'amount', 'Betrag');
    const i = pct(num(v, 'inflation', 'Inflation'));
    const n = positive(num(v, 'years', 'Zeitraum'), 'Zeitraum');
    const f = Math.pow(1 + i, n);
    return {
      results: [money('Kaufkraft in heutigem Geld', a / f, true), money('Nötiger Betrag für gleiche Kaufkraft', a * f, true), percent('Kaufkraftverlust', 1 - 1 / f)],
    };
  },
};

export const doubling: Calculator = {
  id: 'verdopplung',
  label: 'Verdopplungszeit (72er-Regel)',
  category: CAT_INVEST,
  description: 'Nach wie vielen Jahren verdoppelt sich Geld bei gegebenem Zins – exakt und nach der 72er-Faustregel.',
  keywords: ['72er regel', 'verdoppeln', 'verdopplung', 'faustregel'],
  formula: 'n = ln 2 / ln(1 + r)    Faustregel: n ≈ 72 / Zins in %',
  inputs: [{ key: 'rate', label: 'Zins / Rendite p. a.', fixedUnit: '%', default: '7' }],
  compute(v) {
    const r = positive(num(v, 'rate', 'Zins'), 'Zins');
    return {
      results: [
        { label: 'Verdopplung nach (exakt)', value: Math.log(2) / Math.log(1 + r / 100), unit: 'Jahren', digits: 1, primary: true },
        { label: '72er-Regel', value: 72 / r, unit: 'Jahren', digits: 1 },
        { label: 'Verdreifachung nach', value: Math.log(3) / Math.log(1 + r / 100), unit: 'Jahren', digits: 1 },
      ],
    };
  },
};

export const stockTrade: Calculator = {
  id: 'aktie-gewinn',
  label: 'Aktie / ETF: Gewinn & Verlust',
  category: CAT_INVEST,
  description: 'Gewinn oder Verlust eines Wertpapiergeschäfts inklusive Ordergebühren, dazu der Break-even-Kurs.',
  keywords: ['aktie', 'etf', 'gewinn', 'verlust', 'kurs', 'gebühren', 'break even', 'trade', 'depot'],
  inputs: [
    { key: 'qty', label: 'Stückzahl', fixedUnit: 'Stück', default: '10' },
    { key: 'buy', label: 'Kaufkurs', fixedUnit: EUR, default: '100' },
    { key: 'sell', label: 'Verkaufskurs', fixedUnit: EUR, default: '115' },
    { key: 'feeBuy', label: 'Gebühren Kauf', fixedUnit: EUR, default: '1', optional: true },
    { key: 'feeSell', label: 'Gebühren Verkauf', fixedUnit: EUR, default: '1', optional: true },
  ],
  compute(v) {
    const n = positive(num(v, 'qty', 'Stückzahl'), 'Stückzahl');
    const buy = positive(num(v, 'buy', 'Kaufkurs'), 'Kaufkurs');
    const sell = num(v, 'sell', 'Verkaufskurs');
    const fb = optNum(v, 'feeBuy') ?? 0;
    const fs = optNum(v, 'feeSell') ?? 0;
    const invested = buy * n + fb;
    const proceeds = sell * n - fs;
    return {
      results: [
        money('Gewinn / Verlust (vor Steuern)', proceeds - invested, true),
        percent('Rendite auf Einsatz', (proceeds - invested) / invested, true),
        money('Eingesetztes Kapital', invested),
        money('Verkaufserlös', proceeds),
        money('Break-even-Kurs', (invested + fs) / n),
      ],
    };
  },
};

export const dividend: Calculator = {
  id: 'dividendenrendite',
  label: 'Dividendenrendite',
  category: CAT_INVEST,
  description: 'Dividendenrendite einer Aktie und Ausschüttung für deinen Bestand.',
  keywords: ['dividende', 'ausschüttung', 'dividendenrendite', 'passives einkommen'],
  formula: 'Dividendenrendite = Dividende je Aktie / Kurs',
  inputs: [
    { key: 'dividend', label: 'Dividende je Aktie (pro Jahr)', fixedUnit: EUR, default: '2,5' },
    { key: 'price', label: 'Aktienkurs', fixedUnit: EUR, default: '80' },
    { key: 'qty', label: 'Anzahl Aktien', fixedUnit: 'Stück', default: '50', optional: true },
  ],
  compute(v) {
    const d = num(v, 'dividend', 'Dividende');
    const p = positive(num(v, 'price', 'Kurs'), 'Kurs');
    const q = optNum(v, 'qty');
    return {
      results: [percent('Dividendenrendite', d / p, true), ...(q ? [money('Ausschüttung pro Jahr (brutto)', d * q), money('Wert des Bestands', p * q)] : [])],
    };
  },
};

// =====================================================================
// Kredit & Immobilie
// =====================================================================

export interface LoanParams {
  principal: number;
  /** Sollzins p. a. als Faktor */
  rate: number;
  monthlyPayment: number;
  /** Sondertilgung je Jahr (am Jahresende) */
  extraPerYear?: number;
}

export interface LoanYear {
  year: number;
  interest: number;
  repayment: number;
  balance: number;
}

export function amortization(p: LoanParams): { rows: LoanYear[]; months: number; totalInterest: number } {
  const i = p.rate / 12;
  if (p.monthlyPayment <= p.principal * i) throw new CalcError('Die Rate deckt nicht einmal die Zinsen – der Kredit würde nie getilgt.');
  let bal = p.principal;
  let months = 0;
  let totalInterest = 0;
  const rows: LoanYear[] = [];
  for (let y = 1; y <= 100 && bal > 1e-6; y++) {
    let yi = 0;
    let yr = 0;
    for (let m = 0; m < 12 && bal > 1e-6; m++) {
      const interest = bal * i;
      const repay = Math.min(p.monthlyPayment - interest, bal);
      bal -= repay;
      yi += interest;
      yr += repay;
      months++;
    }
    if (bal > 1e-6 && p.extraPerYear) {
      const extra = Math.min(p.extraPerYear, bal);
      bal -= extra;
      yr += extra;
    }
    totalInterest += yi;
    rows.push({ year: y, interest: yi, repayment: yr, balance: Math.max(0, bal) });
  }
  return { rows, months, totalInterest };
}

/** Monatsrate für vollständige Tilgung in n Jahren (nachschüssig). */
export const annuityPayment = (principal: number, rate: number, years: number) => {
  const i = rate / 12;
  const n = Math.round(years * 12);
  return i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));
};

export const loan: Calculator = {
  id: 'kredit',
  label: 'Kredit & Baufinanzierung',
  category: CAT_LOAN,
  description: 'Annuitätendarlehen: Monatsrate, Laufzeit, Gesamtzinsen, Restschuld nach der Zinsbindung, mit Sondertilgung und Tilgungsplan.',
  keywords: ['kredit', 'darlehen', 'annuität', 'baufinanzierung', 'hypothek', 'tilgung', 'tilgungsplan', 'restschuld', 'ratenkredit', 'zinsbindung', 'sondertilgung'],
  formula: 'Rate = Darlehen · (Sollzins + anfängliche Tilgung) / 12',
  inputs: [
    { key: 'principal', label: 'Darlehensbetrag', fixedUnit: EUR, default: '300000' },
    { key: 'rate', label: 'Sollzins p. a.', fixedUnit: '%', default: '3,5' },
    {
      key: 'mode',
      label: 'Vorgabe',
      kind: 'select',
      options: [
        { value: 'tilgung', label: 'Anfängliche Tilgung in %' },
        { value: 'payment', label: 'Monatsrate in €' },
        { value: 'years', label: 'Laufzeit in Jahren (Volltilgung)' },
      ],
      default: 'tilgung',
    },
    { key: 'tilgung', label: 'Anfängliche Tilgung', fixedUnit: '% p. a.', default: '2', showIf: (v) => (v.mode ?? 'tilgung') === 'tilgung' },
    { key: 'payment', label: 'Monatsrate', fixedUnit: EUR, default: '1400', showIf: (v) => v.mode === 'payment' },
    { key: 'years', label: 'Laufzeit', fixedUnit: 'Jahre', default: '20', showIf: (v) => v.mode === 'years' },
    { key: 'extra', label: 'Sondertilgung pro Jahr', fixedUnit: EUR, default: '0', optional: true },
    { key: 'fixed', label: 'Zinsbindung', fixedUnit: 'Jahre', default: '10', optional: true },
  ],
  compute(v) {
    const P = positive(num(v, 'principal', 'Darlehensbetrag'), 'Darlehensbetrag');
    const r = pct(num(v, 'rate', 'Sollzins'));
    if (r < 0) throw new CalcError('Der Sollzins darf nicht negativ sein.');
    const mode = String(v.mode ?? 'tilgung');
    let payment: number;
    if (mode === 'payment') payment = positive(num(v, 'payment', 'Monatsrate'), 'Monatsrate');
    else if (mode === 'years') payment = annuityPayment(P, r, positive(num(v, 'years', 'Laufzeit'), 'Laufzeit'));
    else payment = (P * (r + pct(positive(num(v, 'tilgung', 'Tilgung'), 'Tilgung')))) / 12;
    const extra = optNum(v, 'extra') ?? 0;
    const { rows, months, totalInterest } = amortization({ principal: P, rate: r, monthlyPayment: payment, extraPerYear: extra });
    const fixed = optNum(v, 'fixed');
    const results = [
      money('Monatsrate', payment, true),
      { label: 'Laufzeit bis schuldenfrei', value: `${Math.floor(months / 12)} Jahre, ${months % 12} Monate`, unit: '', primary: true },
      money('Zinsen gesamt', totalInterest),
      money('Gesamtaufwand (Zinsen + Tilgung)', P + totalInterest),
    ];
    if (fixed && fixed > 0) {
      const row = rows[Math.round(fixed) - 1];
      results.splice(2, 0, money(`Restschuld nach ${Math.round(fixed)} Jahren Zinsbindung`, row ? row.balance : 0, true));
    }
    return {
      results,
      table: {
        title: 'Tilgungsplan pro Jahr',
        columns: [{ label: 'Jahr' }, { label: 'Zinsen', unit: EUR, digits: 0 }, { label: 'Tilgung', unit: EUR, digits: 0 }, { label: 'Restschuld', unit: EUR, digits: 0 }],
        rows: rows.map((y) => [y.year, y.interest, y.repayment, y.balance]),
      },
      notes: ['Annahme: gleichbleibender Sollzins über die gesamte Laufzeit, Sondertilgung jeweils am Jahresende. Nach der Zinsbindung gilt in der Praxis ein neuer Zins.', FIN_NOTE],
    };
  },
};

export const effectiveRate: Calculator = {
  id: 'effektivzins',
  label: 'Effektivzins ↔ Nominalzins',
  category: CAT_LOAN,
  description: 'Umrechnung zwischen Nominal- (Soll-)Zins und Effektivzins bei unterjähriger Zahlung (ohne Gebühren).',
  keywords: ['effektivzins', 'nominalzins', 'sollzins', 'jahreszins', 'zinsumrechnung'],
  formula: 'eff = (1 + nom/m)^m − 1',
  inputs: [
    {
      key: 'mode',
      label: 'Umrechnung',
      kind: 'select',
      options: [
        { value: 'toEff', label: 'Nominalzins → Effektivzins' },
        { value: 'toNom', label: 'Effektivzins → Nominalzins' },
      ],
      default: 'toEff',
    },
    { key: 'rate', label: 'Zins p. a.', fixedUnit: '%', default: '4' },
    {
      key: 'm',
      label: 'Zahlungen pro Jahr',
      kind: 'select',
      options: [
        { value: '12', label: 'monatlich (12)' },
        { value: '4', label: 'vierteljährlich (4)' },
        { value: '2', label: 'halbjährlich (2)' },
        { value: '1', label: 'jährlich (1)' },
      ],
      default: '12',
    },
  ],
  compute(v) {
    const r = pct(num(v, 'rate', 'Zins'));
    const m = Number(v.m ?? 12);
    if (v.mode === 'toNom') return { results: [percent('Nominalzins p. a.', m * (Math.pow(1 + r, 1 / m) - 1), true, 3)] };
    return { results: [percent('Effektivzins p. a.', Math.pow(1 + r / m, m) - 1, true, 3)] };
  },
};

export const rentalYield: Calculator = {
  id: 'mietrendite',
  label: 'Mietrendite & Kaufpreisfaktor',
  category: CAT_LOAN,
  description: 'Lohnt sich die Wohnung als Kapitalanlage? Brutto- und Nettomietrendite sowie Kaufpreisfaktor.',
  keywords: ['mietrendite', 'immobilie', 'kapitalanlage', 'vermietung', 'kaufpreisfaktor', 'wohnung kaufen'],
  inputs: [
    { key: 'price', label: 'Kaufpreis', fixedUnit: EUR, default: '250000' },
    { key: 'side', label: 'Kaufnebenkosten', fixedUnit: '% vom Kaufpreis', default: '10', hint: 'Grunderwerbsteuer (je nach Bundesland 3,5–6,5 %), Notar/Grundbuch ca. 2 %, ggf. Makler.' },
    { key: 'rent', label: 'Kaltmiete pro Monat', fixedUnit: EUR, default: '900' },
    { key: 'costs', label: 'Nicht umlagefähige Kosten pro Monat', fixedUnit: EUR, default: '120', hint: 'Verwaltung, Instandhaltungsrücklage, Mietausfallwagnis.' },
  ],
  compute(v) {
    const price = positive(num(v, 'price', 'Kaufpreis'), 'Kaufpreis');
    const side = pct(num(v, 'side', 'Kaufnebenkosten'));
    const rentY = num(v, 'rent', 'Kaltmiete') * 12;
    const costsY = (optNum(v, 'costs') ?? 0) * 12;
    const total = price * (1 + side);
    return {
      results: [
        percent('Bruttomietrendite', rentY / price, true),
        percent('Nettomietrendite', (rentY - costsY) / total, true),
        { label: 'Kaufpreisfaktor', value: price / rentY, unit: 'Jahresmieten', digits: 1 },
        money('Gesamtinvestition', total),
        money('Reinertrag pro Jahr', rentY - costsY),
      ],
      notes: ['Faustregel: Kaufpreisfaktor unter 20 gilt oft als günstig, über 25 als teuer – regional sehr unterschiedlich. Finanzierung und Steuern sind nicht berücksichtigt.'],
    };
  },
};

// =====================================================================
// Steuern & Abgaben
// =====================================================================

export interface CapitalTaxParams {
  income: number;
  allowance: number;
  /** Teilfreistellung als Faktor (0,3 = 30 %) */
  exemption: number;
  /** Kirchensteuersatz als Faktor (0, 0,08, 0,09) */
  church: number;
}

/** Abgeltungsteuer nach § 32d EStG (Stand 2026): 25 % + 5,5 % Soli + ggf. Kirchensteuer. */
export function capitalGainsTax(p: CapitalTaxParams) {
  const afterExemption = p.income * (1 - p.exemption);
  const taxable = Math.max(0, afterExemption - p.allowance);
  // Mit Kirchensteuer mindert diese die Bemessungsgrundlage: KapESt = e / (4 + k)
  const kapest = taxable / (4 + p.church);
  const soli = kapest * 0.055;
  const church = kapest * p.church;
  const total = kapest + soli + church;
  return { taxable, kapest, soli, church, total, net: p.income - total };
}

export const capitalTax: Calculator = {
  id: 'abgeltungsteuer',
  label: 'Abgeltungsteuer (Kapitalerträge)',
  category: CAT_TAX,
  description: 'Steuer auf Zinsen, Dividenden und Kursgewinne mit Sparerpauschbetrag, Solidaritätszuschlag, Kirchensteuer und Teilfreistellung für Fonds/ETFs. Stand 2026.',
  keywords: ['abgeltungsteuer', 'kapitalertragsteuer', 'sparerpauschbetrag', 'freistellungsauftrag', 'soli', 'kirchensteuer', 'teilfreistellung', 'etf steuer', 'dividende steuer'],
  formula: 'Steuer = 25 % + 5,5 % Soli darauf (+ Kirchensteuer: KapESt = e / (4 + k))',
  inputs: [
    { key: 'income', label: 'Kapitalerträge im Jahr', fixedUnit: EUR, default: '2000' },
    {
      key: 'exemption',
      label: 'Art der Erträge',
      kind: 'select',
      options: [
        { value: '0', label: 'Zinsen, Aktien, Dividenden (keine Teilfreistellung)' },
        { value: '30', label: 'Aktienfonds/-ETF (30 % steuerfrei)' },
        { value: '15', label: 'Mischfonds (15 % steuerfrei)' },
        { value: '60', label: 'Immobilienfonds (60 % steuerfrei)' },
        { value: '80', label: 'Auslands-Immobilienfonds (80 % steuerfrei)' },
      ],
      default: '0',
    },
    { key: 'allowance', label: 'Verfügbarer Sparerpauschbetrag', fixedUnit: EUR, default: '1000', hint: '1.000 € pro Person, 2.000 € bei Zusammenveranlagung (Stand 2026).' },
    {
      key: 'church',
      label: 'Kirchensteuer',
      kind: 'select',
      options: [
        { value: '0', label: 'keine' },
        { value: '8', label: '8 % (Bayern, Baden-Württemberg)' },
        { value: '9', label: '9 % (übrige Bundesländer)' },
      ],
      default: '0',
    },
  ],
  compute(v) {
    const income = num(v, 'income', 'Kapitalerträge');
    const r = capitalGainsTax({
      income,
      allowance: Math.max(0, num(v, 'allowance', 'Sparerpauschbetrag')),
      exemption: pct(Number(v.exemption ?? 0)),
      church: pct(Number(v.church ?? 0)),
    });
    return {
      results: [
        money('Steuer gesamt', r.total, true),
        money('Netto nach Steuern', r.net, true),
        money('Steuerpflichtiger Ertrag', r.taxable),
        money('Kapitalertragsteuer', r.kapest),
        money('Solidaritätszuschlag', r.soli),
        ...(r.church > 0 ? [money('Kirchensteuer', r.church)] : []),
        percent('Belastung bezogen auf alle Erträge', income > 0 ? r.total / income : 0),
      ],
      notes: [
        'Vorabpauschale, Verlustverrechnung und Günstigerprüfung sind nicht berücksichtigt.',
        'Stand der Werte: 2026. Keine Steuerberatung.',
      ],
    };
  },
};

export const vat: Calculator = {
  id: 'mehrwertsteuer',
  label: 'Mehrwertsteuer: brutto ↔ netto',
  category: CAT_TAX,
  description: 'Netto, Mehrwertsteuer und Brutto berechnen – mit 19 %, 7 % oder eigenem Satz.',
  keywords: ['mehrwertsteuer', 'mwst', 'umsatzsteuer', 'ust', 'brutto', 'netto', '19 prozent', '7 prozent', 'rechnung'],
  formula: 'Brutto = Netto · (1 + Satz)',
  inputs: [
    { key: 'amount', label: 'Betrag', fixedUnit: EUR, default: '100' },
    {
      key: 'kind',
      label: 'Der Betrag ist',
      kind: 'select',
      options: [
        { value: 'net', label: 'netto (ohne MwSt.)' },
        { value: 'gross', label: 'brutto (inkl. MwSt.)' },
      ],
      default: 'net',
    },
    {
      key: 'rate',
      label: 'Steuersatz',
      kind: 'select',
      options: [
        { value: '19', label: '19 % (Regelsteuersatz)' },
        { value: '7', label: '7 % (ermäßigt, z. B. Lebensmittel, Bücher, Speisen in der Gastronomie)' },
        { value: 'custom', label: 'anderer Satz' },
      ],
      default: '19',
    },
    { key: 'custom', label: 'Eigener Steuersatz', fixedUnit: '%', default: '20', showIf: (v) => v.rate === 'custom' },
  ],
  compute(v) {
    const a = num(v, 'amount', 'Betrag');
    const rate = v.rate === 'custom' ? pct(num(v, 'custom', 'Steuersatz')) : pct(Number(v.rate ?? 19));
    const net = v.kind === 'gross' ? a / (1 + rate) : a;
    const gross = net * (1 + rate);
    return { results: [money('Netto', net, v.kind === 'gross'), money('Mehrwertsteuer', gross - net, true), money('Brutto', gross, v.kind !== 'gross')] };
  },
};

export const financeCalculators: Calculator[] = [
  savings,
  savingsGoal,
  withdrawalPlan,
  returnCalc,
  inflationCalc,
  doubling,
  stockTrade,
  dividend,
  loan,
  effectiveRate,
  rentalYield,
  capitalTax,
  vat,
];
