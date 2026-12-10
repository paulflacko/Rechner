import { describe, expect, it } from 'vitest';
import { percentCalc, discount, unitPrice, ruleOfThree, splitBill, wage, workTime, parseTime } from '../src/calc/everyday';
import { daysBetween, dateAdd, age, parseDate, weekdaysBetween, addMonths, ymdDiff, fmtDate } from '../src/calc/datetime';
import { CalcError } from '../src/calc/types';
import { val, text } from './helpers';

describe('Prozent', () => {
  it('alle Varianten', () => {
    expect(val(percentCalc.compute({ mode: 'anteil', p: 19, G: 250 }), '')).toBeCloseTo(47.5);
    expect(val(percentCalc.compute({ mode: 'satz', W: 50, G: 250 }), '%')).toBeCloseTo(20);
    expect(val(percentCalc.compute({ mode: 'grund', p: 20, W: 50 }), '')).toBeCloseTo(250);
    expect(val(percentCalc.compute({ mode: 'change', A: 80, B: 100 }), '%')).toBeCloseTo(25);
    expect(val(percentCalc.compute({ mode: 'change', A: 100, B: 80 }), '%')).toBeCloseTo(-20);
    const plus = percentCalc.compute({ mode: 'plus', G: 200, p: 10 });
    expect(val(plus, '', '+')).toBeCloseTo(220);
    expect(val(plus, '', '−')).toBeCloseTo(180);
  });
});

describe('Einkaufen', () => {
  it('Rabatt und Skonto nacheinander', () => {
    const o = discount.compute({ price: 100, rabatt: 20, skonto: 2 });
    expect(val(o, '€', 'Endpreis')).toBeCloseTo(78.4);
  });
  it('Grundpreis', () => {
    const o = unitPrice.compute({ unit: 'g', priceA: 2.49, qtyA: 500, priceB: 3.99, qtyB: 750 });
    expect(val(o, '€', 'A: Preis pro kg')).toBeCloseTo(4.98);
    expect(val(o, '€', 'B: Preis pro kg')).toBeCloseTo(5.32);
    expect(text(o, 'Ergebnis')).toMatch(/Angebot A/);
  });
  it('Dreisatz', () => {
    expect(val(ruleOfThree.compute({ mode: 'prop', A: 3, B: 6, C: 5 }), '')).toBeCloseTo(10);
    expect(val(ruleOfThree.compute({ mode: 'anti', A: 4, B: 6, C: 3 }), '')).toBeCloseTo(8);
  });
  it('Rechnung teilen mit Aufrunden', () => {
    const o = splitBill.compute({ bill: 86.4, tip: 10, people: 3, round: '1' });
    expect(val(o, '€', 'Pro Person')).toBe(32); // 31,68 → 32
    expect(val(o, '€', 'Gesamt')).toBe(96);
  });
});

describe('Arbeit', () => {
  it('Stundenlohn → Monat', () => {
    const o = wage.compute({ mode: 'hour', amount: 20, hours: 40, salaries: 12 });
    expect(val(o, '€', 'Monatsgehalt')).toBeCloseTo(3466.67, 2);
    expect(val(o, '€', 'Jahresgehalt')).toBeCloseTo(41600, 6);
  });
  it('Monat → Stundenlohn', () => {
    const o = wage.compute({ mode: 'month', amount: 3466.67, hours: 40, salaries: 12 });
    expect(val(o, '€', 'Stundenlohn')).toBeCloseTo(20, 2);
  });
  it('Arbeitszeit mit Pause und über Mitternacht', () => {
    const o = workTime.compute({ start: '07:00', end: '16:15', pause: 45 });
    expect(text(o, 'Arbeitszeit')).toBe('8:30 h');
    expect(val(o, 'h', 'Dezimal')).toBeCloseTo(8.5);
    const night = workTime.compute({ start: '22:00', end: '06:00', pause: 30 });
    expect(val(night, 'h', 'Dezimal')).toBeCloseTo(7.5);
  });
  it('warnt bei zu kurzer Pause', () => {
    const o = workTime.compute({ start: '07:00', end: '15:00', pause: 15 });
    expect(o.warnings?.[0]).toMatch(/30 Minuten/);
  });
  it('prüft Uhrzeiten', () => {
    expect(parseTime('7:05')).toBe(425);
    expect(() => parseTime('25:00')).toThrow(CalcError);
  });
});

describe('Datum', () => {
  it('liest und prüft Daten', () => {
    expect(() => parseDate('2026-02-30')).toThrow(CalcError);
    expect(fmtDate(parseDate('2026-12-10'))).toBe('Donnerstag, 10.12.2026');
  });
  it('Werktage', () => {
    // Mo 07.12.2026 bis Mo 14.12.2026 (exklusiv) = 5 Werktage
    expect(weekdaysBetween(parseDate('2026-12-07'), parseDate('2026-12-14'))).toBe(5);
    expect(weekdaysBetween(parseDate('2026-12-12'), parseDate('2026-12-14'))).toBe(0); // Sa + So
  });
  it('Tage zwischen', () => {
    const o = daysBetween.compute({ from: '2026-01-01', to: '2026-12-31', inclusive: 'yes' });
    expect(val(o, 'Tage', 'Kalendertage')).toBe(365);
    expect(val(o, 'Tage', 'Werktage')).toBe(261);
  });
  it('Monate addieren kappt am Monatsende', () => {
    expect(fmtDate(addMonths(parseDate('2026-01-31'), 1))).toBe('Samstag, 28.02.2026');
    expect(fmtDate(addMonths(parseDate('2028-01-31'), 1))).toBe('Dienstag, 29.02.2028');
    expect(text(dateAdd.compute({ date: '2026-12-10', op: 'plus', amount: 30, unit: 'd' }), 'Ergebnis')).toBe('Samstag, 09.01.2027');
    expect(text(dateAdd.compute({ date: '2026-12-10', op: 'minus', amount: 1, unit: 'y' }), 'Ergebnis')).toBe('Mittwoch, 10.12.2025');
  });
  it('Alter', () => {
    expect(ymdDiff(parseDate('1990-06-15'), parseDate('2026-12-10'))).toEqual({ y: 36, m: 5, d: 25 });
    const o = age.compute({ birth: '1990-06-15', ref: '2026-12-10' });
    expect(text(o, 'Alter')).toBe('36 Jahre, 5 Monate, 25 Tage');
    expect(text(o, 'Wochentag')).toBe('Freitag');
  });
});
