import { describe, expect, it } from 'vitest';
import {
  disconnection,
  maxLength,
  lighting,
  starDelta,
  impedance,
  compensation,
  motor,
  transformer,
  colorCode,
  decodeSmd,
  decodeCap,
  nearestE,
  ledResistor,
  divider,
  capInd,
  rc,
  pvString,
  pvYield,
  batteryRuntime,
  parseSi,
  fmtSi,
  E_SERIES,
} from '../src/calc/electrical2';
import { CalcError } from '../src/calc/types';
import { val, text } from './helpers';

describe('Elektroinstallation', () => {
  it('Abschaltbedingung B16 mit gemessenem Zs', () => {
    const ok = disconnection.compute({ U0: 230, char: 'B', In: 16, mode: 'measured', Zs: 0.8 });
    expect(text(ok, 'Ergebnis')).toMatch(/erfüllt/);
    expect(val(ok, 'Ω', 'Zulässig')).toBeCloseTo((2 / 3) * 2.875, 4);
    expect(val(ok, 'A', 'Kurzschluss')).toBeCloseTo(287.5, 1);
    const bad = disconnection.compute({ U0: 230, char: 'C', In: 16, mode: 'measured', Zs: 1.2 });
    expect(text(bad, 'Ergebnis')).toMatch(/NICHT/);
  });
  it('Abschaltbedingung berechnet aus Vorimpedanz + Leitung', () => {
    const o = disconnection.compute({ U0: 230, char: 'B', In: 16, mode: 'calc', Ze: 0.3, L: 25, A: 2.5, material: 'cu70' });
    expect(val(o, 'Ω', 'Berechnetes')).toBeCloseTo(0.3 + 50 / (46.8 * 2.5), 6);
  });
  it('max. Länge und Mindestquerschnitt', () => {
    const o = maxLength.compute({ system: 'ac1', U: 230, I: 16, dUpct: 3, material: 'cu20', cosphi: 1, A: 2.5, L: 40 });
    expect(val(o, 'm', 'Max. Länge')).toBeCloseTo(30.1875, 4);
    expect(val(o, 'mm²', 'Mindestquerschnitt')).toBeCloseTo(3.3126, 3);
    expect(text(o, 'Normquerschnitt')).toBe('4 mm²');
  });
  it('Leuchtenanzahl', () => {
    const o = lighting.compute({ A: 30, E: 500, phi: 3600, uf: 0.6, mf: 0.8 });
    expect(val(o, 'Stück')).toBe(9);
  });
});

describe('Grundlagen', () => {
  it('Stern und Dreieck', () => {
    const y = starDelta.compute({ conn: 'star', U: 400, R: 50 });
    expect(val(y, 'A', 'Leiterstrom')).toBeCloseTo(4.6188, 3);
    expect(val(y, 'W')).toBeCloseTo(3200, 0);
    const d = starDelta.compute({ conn: 'delta', U: 400, R: 50 });
    expect(val(d, 'W')).toBeCloseTo(9600, 0);
  });
  it('Impedanz & Resonanz', () => {
    const o = impedance.compute({ f: 50, R: 10, L: [0.1], C: [47e-6] });
    expect(val(o, 'Ω', 'X_L')).toBeCloseTo(31.4159, 3);
    expect(val(o, 'Ω', 'X_C')).toBeCloseTo(67.7255, 3);
    expect(text(o, 'Resonanz')).toBe('73,41 Hz');
  });
  it('Kompensation', () => {
    const o = compensation.compute({ P: 30000, cos1: 0.75, cos2: 0.95, U: 400, f: 50 });
    expect(val(o, 'kvar')).toBeCloseTo(16.597, 2);
    expect(() => compensation.compute({ P: 30000, cos1: 0.95, cos2: 0.9, U: 400, f: 50 })).toThrow(CalcError);
  });
});

describe('Motoren & Trafos', () => {
  it('Drehstrommotor 7,5 kW', () => {
    const o = motor.compute({ P: 7500, U: 400, cos: 0.85, eta: 90, f: 50, p: '2', n: 1450, ia: 7 });
    expect(val(o, 'A', 'Nennstrom')).toBeCloseTo(14.15, 2);
    expect(val(o, 'min⁻¹')).toBe(1500);
    expect(val(o, '%', 'Schlupf')).toBeCloseTo(3.333, 2);
    expect(val(o, 'N·m')).toBeCloseTo(49.4, 1);
  });
  it('Transformator 630 kVA', () => {
    const o = transformer.compute({ phase: '3', S: 630, U1: 20000, U2: 400, uk: 4 });
    expect(val(o, ': 1')).toBe(50);
    expect(val(o, 'A', 'Unterspannung')).toBeCloseTo(909.3, 1);
    expect(val(o, 'kA')).toBeCloseTo(22.73, 2);
  });
});

describe('Elektronik', () => {
  it('SI-Präfixe', () => {
    expect(parseSi('2k2')).toBeCloseTo(2200);
    expect(parseSi('4µ7')).toBeCloseTo(4.7e-6, 12);
    expect(parseSi('100n')).toBeCloseTo(1e-7, 15);
    expect(parseSi('4,7kΩ')).toBeCloseTo(4700);
    expect(fmtSi(4.7e-6, 'F')).toBe('4,7 µF');
    expect(fmtSi(2200, 'Ω')).toBe('2,2 kΩ');
  });
  it('E96 entspricht der Normformel', () => {
    expect(E_SERIES.E96.length).toBe(96);
    E_SERIES.E96.forEach((x, i) => expect(x).toBe(Math.round(100 * Math.pow(10, i / 96))));
  });
  it('Farbcode', () => {
    expect(text(colorCode.compute({ rings: '4', r1: 'gelb', r2: 'violett', m: 'orange', t: 'gold' }), 'Widerstand')).toBe('47 kΩ');
    expect(text(colorCode.compute({ rings: '5', r1: 'braun', r2: 'schwarz', r3: 'schwarz', m: 'rot', t: 'braun' }), 'Widerstand')).toBe('10 kΩ');
  });
  it('SMD-Codes', () => {
    expect(decodeSmd('103')).toBe(10000);
    expect(decodeSmd('4702')).toBe(47000);
    expect(decodeSmd('4R7')).toBeCloseTo(4.7);
    expect(decodeSmd('R47')).toBeCloseTo(0.47);
    expect(decodeSmd('01C')).toBe(10000);
    expect(decodeSmd('68X')).toBeCloseTo(49.9); // EIA-96: 68 = 499
    expect(() => decodeSmd('ABC')).toThrow(CalcError);
  });
  it('Kondensator-Codes', () => {
    expect(decodeCap('104')).toBeCloseTo(100e-9, 15);
    expect(decodeCap('4n7')).toBeCloseTo(4.7e-9, 15);
    expect(decodeCap('22')).toBeCloseTo(22e-12, 18);
    expect(decodeCap('1u0')).toBeCloseTo(1e-6, 12);
  });
  it('E-Reihen', () => {
    expect(nearestE(3300, 'E12').nearest).toBe(3300);
    expect(nearestE(5000, 'E12')).toEqual({ below: 4700, above: 5600, nearest: 4700 });
    expect(nearestE(5000, 'E24').nearest).toBe(5100);
    expect(nearestE(0.05, 'E12').nearest).toBeCloseTo(0.047, 6);
  });
  it('LED-Vorwiderstand', () => {
    const o = ledResistor.compute({ U: 12, uf: 2, n: 1, I: 0.02 });
    expect(text(o, 'rechnerisch')).toBe('500 Ω');
    expect(text(o, 'Normwert')).toBe('560 Ω');
    expect(() => ledResistor.compute({ U: 5, uf: 3, n: 2, I: 0.02 })).toThrow(/reicht nicht/);
  });
  it('Spannungsteiler', () => {
    expect(val(divider.compute({ U: 12, R1: [10000], R2: [4700] }), 'V')).toBeCloseTo(3.8367, 3);
  });
  it('Kondensatoren parallel/Reihe', () => {
    const o = capInd.compute({ kind: 'C', list: [10e-6, 4.7e-6, 2.2e-6] });
    expect(text(o, 'Parallel')).toBe('16,9 µF');
  });
  it('RC-Glied', () => {
    const o = rc.compute({ R: [10000], C: [100e-9] });
    expect(text(o, 'τ')).toBe('1 ms');
    expect(text(o, 'Grenzfrequenz')).toBe('159,2 Hz');
  });
});

describe('PV & Akkus', () => {
  it('Strangauslegung', () => {
    const o = pvString.compute({ voc: 41.5, vmpp: 34.6, beta: -0.27, tmin: -10, tmax: 70, umax: 1000, mppMin: 200, mppMax: 800, n: 23 });
    expect(text(o, 'Module je Strang')).toBe('7 bis 21');
    expect(val(o, 'V', 'Voc je Modul')).toBeCloseTo(45.42, 2);
    expect(o.warnings?.length).toBeGreaterThan(0); // 23 Module: Voc bei Kälte ≈ 1045 V > 1000 V
  });
  it('Balkonkraftwerk', () => {
    const o = pvYield.compute({ kwp: 0.8, spec: 900, self: 70, price: 35, feed: 0, cost: 500 });
    expect(val(o, 'kWh', 'Jahresertrag')).toBe(720);
    expect(val(o, '€', 'Ersparnis pro Jahr')).toBeCloseTo(176.4, 6);
    expect(val(o, 'Jahren')).toBeCloseTo(2.834, 2);
  });
  it('Akku-Laufzeit', () => {
    const o = batteryRuntime.compute({ Ah: 100, U: 12.8, dod: 90, P: 150, eta: 90 });
    expect(text(o, 'Laufzeit')).toBe('6 h 55 min');
  });
});
