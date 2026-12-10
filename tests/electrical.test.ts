import { describe, expect, it } from 'vitest';
import { ohm, power, voltageDrop, resistors, battery, parseResistorList } from '../src/calc/electrical';
import { CalcError } from '../src/calc/types';

const val = (out: { results: { label: string; value: number; unit: string }[] }, unit: string, label?: string) =>
  out.results.find((r) => r.unit === unit && (!label || r.label.includes(label)))!.value;

describe('Ohmsches Gesetz', () => {
  it('U und I', () => {
    const o = ohm.compute({ U: 230, I: 10 });
    expect(val(o, 'Ω')).toBeCloseTo(23);
    expect(val(o, 'W')).toBeCloseTo(2300);
  });
  it('R und P', () => {
    const o = ohm.compute({ R: 100, P: 4 });
    expect(val(o, 'V')).toBeCloseTo(20);
    expect(val(o, 'A')).toBeCloseTo(0.2);
  });
  it('verlangt genau zwei Werte', () => {
    expect(() => ohm.compute({ U: 1 })).toThrow(CalcError);
    expect(() => ohm.compute({ U: 1, I: 2, R: 3 })).toThrow(/nur zwei/);
  });
});

describe('Leistung & Strom', () => {
  it('3~: 11 kW Wallbox bei 400 V → ≈ 15,9 A', () => {
    const o = power.compute({ system: 'ac3', U: 400, cosphi: 1, P: 11000 });
    expect(val(o, 'A')).toBeCloseTo(15.877, 2);
  });
  it('1~: 16 A, 230 V, cos φ 0,8', () => {
    const o = power.compute({ system: 'ac1', U: 230, cosphi: 0.8, I: 16 });
    expect(val(o, 'kW')).toBeCloseTo(2.944, 3);
    expect(val(o, 'kVA')).toBeCloseTo(3.68, 3);
    expect(val(o, 'kvar')).toBeCloseTo(2.208, 3);
  });
  it('DC ignoriert cos φ', () => {
    const o = power.compute({ system: 'dc', U: 24, I: 2, cosphi: 0.5 });
    expect(val(o, 'kW')).toBeCloseTo(0.048);
  });
});

describe('Spannungsfall', () => {
  it('Referenz aus Issue #1: 3~, 400 V, 16 A, 30 m, 2,5 mm² Cu', () => {
    const o = voltageDrop.compute({ system: 'ac3', U: 400, I: 16, L: 30, A: 2.5, material: 'cu20', cosphi: 1 });
    expect(val(o, 'V', 'ΔU')).toBeCloseTo(5.94, 2);
    expect(val(o, '%')).toBeCloseTo(1.48, 2);
  });
  it('1~: 230 V, 16 A, 25 m, 1,5 mm² Cu → über 3 % mit Warnung', () => {
    const o = voltageDrop.compute({ system: 'ac1', U: 230, I: 16, L: 25, A: 1.5, material: 'cu20', cosphi: 1 });
    expect(val(o, 'V', 'ΔU')).toBeCloseTo(9.524, 3);
    expect(val(o, '%')).toBeCloseTo(4.14, 2);
    expect(o.warnings?.length).toBeGreaterThan(0);
  });
  it('Aluminium ergibt mehr Spannungsfall', () => {
    const cu = voltageDrop.compute({ system: 'ac1', U: 230, I: 10, L: 10, A: 2.5, material: 'cu20', cosphi: 1 });
    const al = voltageDrop.compute({ system: 'ac1', U: 230, I: 10, L: 10, A: 2.5, material: 'al20', cosphi: 1 });
    expect(val(al, '%')).toBeGreaterThan(val(cu, '%'));
  });
  it('fehlende Länge → verständlicher Fehler', () => {
    expect(() => voltageDrop.compute({ system: 'ac1', U: 230, I: 16, A: 1.5, material: 'cu20', cosphi: 1 })).toThrow(/Leitungslänge/);
  });
});

describe('Widerstände', () => {
  it('liest verschiedene Schreibweisen', () => {
    expect(parseResistorList('4,7k; 10k 470 2.2M 4k7 1R5 100mΩ')).toEqual([4700, 10000, 470, 2200000, 4700, 1.5, 0.1]);
    expect(() => parseResistorList('abc')).toThrow(CalcError);
  });
  it('Reihe und parallel', () => {
    const o = resistors.compute({ list: [100, 100] });
    expect(o.results[0].value).toBe(200);
    expect(o.results[1].value).toBeCloseTo(50);
  });
});

describe('Akku', () => {
  it('10.000 mAh bei 3,7 V = 37 Wh', () => {
    const o = battery.compute({ U: 3.7, Q: 10000 * 3.6 });
    expect(val(o, 'Wh')).toBeCloseTo(37);
  });
  it('100 Wh bei 3,6 V ≈ 27.778 mAh', () => {
    const o = battery.compute({ U: 3.6, E: 100 * 3600 });
    expect(val(o, 'mAh')).toBeCloseTo(27777.8, 0);
  });
});
