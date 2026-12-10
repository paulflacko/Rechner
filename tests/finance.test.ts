import { describe, expect, it } from 'vitest';
import {
  savingsPlan,
  savings,
  savingsGoal,
  withdrawalPlan,
  monthsUntilEmpty,
  possibleWithdrawal,
  cagr,
  inflationCalc,
  doubling,
  stockTrade,
  loan,
  amortization,
  annuityPayment,
  effectiveRate,
  rentalYield,
  capitalGainsTax,
  capitalTax,
  vat,
} from '../src/calc/finance';
import { val, text } from './helpers';

describe('Sparplan', () => {
  it('Einmalanlage: 10.000 € · 1,05^10 = 16.288,95 €', () => {
    const r = savingsPlan({ start: 10000, monthly: 0, rate: 0.05, years: 10 });
    expect(r.at(-1)!.balance).toBeCloseTo(16288.95, 2);
  });
  it('ohne Zins = Summe der Einzahlungen', () => {
    const r = savingsPlan({ start: 1000, monthly: 100, rate: 0, years: 5 });
    expect(r.at(-1)!.balance).toBeCloseTo(7000, 6);
  });
  it('Sparrate mit jährlicher Gutschrift: 100 €/Monat, 3 %, 1 Jahr', () => {
    // Einzahlung zum Monatsanfang: Zinsen = 100 · 3 %/12 · (12+11+…+1) = 100 · 0,0025 · 78 = 19,50 €
    const r = savingsPlan({ start: 0, monthly: 100, rate: 0.03, years: 1 });
    expect(r[0].balance).toBeCloseTo(1219.5, 6);
  });
  it('Dynamik erhöht die Rate ab dem 2. Jahr', () => {
    const r = savingsPlan({ start: 0, monthly: 100, rate: 0, years: 2, dynamic: 0.1 });
    expect(r.at(-1)!.deposits).toBeCloseTo(1200 + 1320, 6);
  });
  it('Kosten mindern die Rendite', () => {
    const a = savingsPlan({ start: 10000, monthly: 0, rate: 0.06, years: 20 }).at(-1)!.balance;
    const b = savingsPlan({ start: 10000, monthly: 0, rate: 0.06, years: 20, costs: 0.002 }).at(-1)!.balance;
    expect(b).toBeLessThan(a);
    expect(b).toBeCloseTo(10000 * Math.pow(1.058, 20), 2);
  });
  it('Rechner liefert Tabelle und Kaufkraft', () => {
    const o = savings.compute({ start: 10000, monthly: 0, rate: 5, years: 10, costs: 0, inflation: 2, compounding: 'yearly' });
    expect(val(o, '€', 'Endkapital')).toBeCloseTo(16288.95, 2);
    expect(val(o, '€', 'Kaufkraft')).toBeCloseTo(16288.95 / Math.pow(1.02, 10), 2);
    expect(o.table?.rows.length).toBe(10);
  });
  it('Sparziel findet die passende Rate', () => {
    const o = savingsGoal.compute({ goal: 50000, start: 0, rate: 4, years: 10 });
    const rate = val(o, '€', 'Sparrate');
    const end = savingsPlan({ start: 0, monthly: rate, rate: 0.04, years: 10 }).at(-1)!.balance;
    expect(end).toBeCloseTo(50000, 4);
  });
});

describe('Entnahmeplan', () => {
  it('ohne Zins: 120.000 € / 1.000 € = 120 Monate', () => {
    expect(monthsUntilEmpty(120000, 1000, 0)).toBe(120);
  });
  it('dauerhaft, wenn die Erträge reichen', () => {
    expect(monthsUntilEmpty(500000, 1000, 0.05)).toBe(Infinity);
    expect(text(withdrawalPlan.compute({ mode: 'duration', capital: 500000, rate: 5, withdrawal: 1000 }), 'reicht')).toMatch(/dauerhaft/);
  });
  it('mögliche Entnahme leert das Kapital genau', () => {
    const w = possibleWithdrawal(200000, 0.04, 25);
    expect(monthsUntilEmpty(200000, w, 0.04)).toBe(300);
    expect(possibleWithdrawal(120000, 0, 10)).toBeCloseTo(1000, 6);
  });
});

describe('Rendite, Inflation, Aktie', () => {
  it('CAGR', () => {
    expect(cagr(100, 200, 10)).toBeCloseTo(0.071773, 5);
  });
  it('Inflation', () => {
    const o = inflationCalc.compute({ amount: 1000, inflation: 2, years: 10 });
    expect(val(o, '€', 'Kaufkraft')).toBeCloseTo(820.35, 2);
  });
  it('Verdopplung bei 7 %', () => {
    const o = doubling.compute({ rate: 7 });
    expect(val(o, 'Jahren', 'exakt')).toBeCloseTo(10.24, 2);
    expect(val(o, 'Jahren', '72er')).toBeCloseTo(10.29, 2);
  });
  it('Aktie mit Gebühren', () => {
    const o = stockTrade.compute({ qty: 10, buy: 100, sell: 115, feeBuy: 1, feeSell: 1 });
    expect(val(o, '€', 'Gewinn')).toBeCloseTo(148, 6);
    expect(val(o, '€', 'Break-even')).toBeCloseTo(100.2, 6);
  });
});

describe('Kredit', () => {
  it('200.000 €, 4 % Zins, 2 % Tilgung → 1.000 € Rate', () => {
    const o = loan.compute({ principal: 200000, rate: 4, mode: 'tilgung', tilgung: 2, extra: 0, fixed: 10 });
    expect(val(o, '€', 'Monatsrate')).toBeCloseTo(1000, 6);
    // Restschuld nach 10 Jahren (Annuitätenformel): K·qⁿ − R·(qⁿ−1)/i mit i = 0,04/12, n = 120
    const i = 0.04 / 12;
    const q = Math.pow(1 + i, 120);
    expect(val(o, '€', 'Restschuld')).toBeCloseTo(200000 * q - (1000 * (q - 1)) / i, 2);
  });
  it('Laufzeit-Vorgabe tilgt vollständig', () => {
    const rate = annuityPayment(100000, 0.05, 15);
    const r = amortization({ principal: 100000, rate: 0.05, monthlyPayment: rate });
    expect(r.months).toBe(180);
    expect(r.rows.at(-1)!.balance).toBeCloseTo(0, 4);
  });
  it('Sondertilgung verkürzt die Laufzeit', () => {
    const a = amortization({ principal: 200000, rate: 0.04, monthlyPayment: 1000 });
    const b = amortization({ principal: 200000, rate: 0.04, monthlyPayment: 1000, extraPerYear: 5000 });
    expect(b.months).toBeLessThan(a.months);
    expect(b.totalInterest).toBeLessThan(a.totalInterest);
  });
  it('Rate unter den Zinsen → Fehler', () => {
    expect(() => amortization({ principal: 200000, rate: 0.06, monthlyPayment: 900 })).toThrow(/Zinsen/);
  });
  it('Effektivzins', () => {
    expect(val(effectiveRate.compute({ mode: 'toEff', rate: 4, m: '12' }), '%')).toBeCloseTo(4.074, 3);
    expect(val(effectiveRate.compute({ mode: 'toNom', rate: 4.074154, m: '12' }), '%')).toBeCloseTo(4, 3);
  });
  it('Mietrendite', () => {
    const o = rentalYield.compute({ price: 250000, side: 10, rent: 900, costs: 120 });
    expect(val(o, '%', 'Brutto')).toBeCloseTo(4.32, 2);
    expect(val(o, '%', 'Netto')).toBeCloseTo(((10800 - 1440) / 275000) * 100, 6);
    expect(val(o, 'Jahresmieten')).toBeCloseTo(23.15, 2);
  });
});

describe('Steuern', () => {
  it('Abgeltungsteuer ohne Kirche: 2.000 € − 1.000 € → 263,75 €', () => {
    const r = capitalGainsTax({ income: 2000, allowance: 1000, exemption: 0, church: 0 });
    expect(r.kapest).toBeCloseTo(250, 6);
    expect(r.soli).toBeCloseTo(13.75, 6);
    expect(r.total).toBeCloseTo(263.75, 6);
  });
  it('mit 9 % Kirchensteuer: Satz ≈ 27,995 %', () => {
    const r = capitalGainsTax({ income: 1000, allowance: 0, exemption: 0, church: 0.09 });
    expect(r.total / 1000).toBeCloseTo(0.27995, 4);
  });
  it('mit 8 % Kirchensteuer: Satz ≈ 27,82 %', () => {
    const r = capitalGainsTax({ income: 1000, allowance: 0, exemption: 0, church: 0.08 });
    expect(r.total / 1000).toBeCloseTo(0.2782, 3);
  });
  it('Teilfreistellung Aktien-ETF 30 %', () => {
    const o = capitalTax.compute({ income: 3000, exemption: '30', allowance: 1000, church: '0' });
    expect(val(o, '€', 'Steuerpflichtig')).toBeCloseTo(1100, 6);
    expect(val(o, '€', 'Steuer gesamt')).toBeCloseTo(1100 * 0.26375, 6);
  });
  it('unter dem Pauschbetrag keine Steuer', () => {
    expect(capitalGainsTax({ income: 800, allowance: 1000, exemption: 0, church: 0.09 }).total).toBe(0);
  });
  it('Mehrwertsteuer', () => {
    expect(val(vat.compute({ amount: 119, kind: 'gross', rate: '19' }), '€', 'Netto')).toBeCloseTo(100, 6);
    expect(val(vat.compute({ amount: 100, kind: 'net', rate: '7' }), '€', 'Brutto')).toBeCloseTo(107, 6);
    expect(val(vat.compute({ amount: 100, kind: 'net', rate: 'custom', custom: 20 }), '€', 'Mehrwertsteuer')).toBeCloseTo(20, 6);
  });
});
