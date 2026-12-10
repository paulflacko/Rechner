import { describe, expect, it } from 'vitest';
import { convert } from '../src/units/convert';
import { findQuantity, quantities, awgToMm2, mm2ToAwg } from '../src/units/quantities';
import { parseNum, fmt } from '../src/format';
import { search } from '../src/registry';

const c = (q: string, v: number, from: string, to: string) => convert(findQuantity(q), v, from, to);

describe('Einheiten', () => {
  it('Druck', () => {
    expect(c('druck', 1, 'bar', 'Pa')).toBe(100000);
    expect(c('druck', 1, 'bar', 'psi')).toBeCloseTo(14.5038, 4);
    expect(c('druck', 1, 'atm', 'bar')).toBeCloseTo(1.01325, 6);
    expect(c('druck', 10, 'mWS', 'bar')).toBeCloseTo(0.980665, 6);
  });
  it('Temperatur', () => {
    expect(c('temperatur', 0, 'C', 'F')).toBeCloseTo(32, 10);
    expect(c('temperatur', 0, 'C', 'K')).toBeCloseTo(273.15, 10);
    expect(c('temperatur', 100, 'C', 'F')).toBeCloseTo(212, 10);
    expect(c('temperatur', -40, 'F', 'C')).toBeCloseTo(-40, 10);
    expect(c('temperatur', 0, 'K', 'R')).toBeCloseTo(0, 10);
  });
  it('Länge, Volumen, Masse', () => {
    expect(c('laenge', 1, 'mi', 'km')).toBeCloseTo(1.609344, 9);
    expect(c('laenge', 1, 'in', 'mm')).toBeCloseTo(25.4, 9);
    expect(c('volumen', 1, 'galus', 'l')).toBeCloseTo(3.785411784, 9);
    expect(c('masse', 1, 'lb', 'g')).toBeCloseTo(453.59237, 6);
  });
  it('Energie & Leistung', () => {
    expect(c('energie', 1, 'kWh', 'MJ')).toBeCloseTo(3.6, 9);
    expect(c('energie', 1, 'kcal', 'kJ')).toBeCloseTo(4.1868, 9);
    expect(c('leistung', 1, 'PS', 'W')).toBeCloseTo(735.49875, 6);
    expect(c('leistung', 1, 'kW', 'PS')).toBeCloseTo(1.35962, 5);
  });
  it('Daten (dezimal vs. binär)', () => {
    expect(c('daten', 1, 'GiB', 'GB')).toBeCloseTo(1.073741824, 9);
    expect(c('daten', 1, 'MB', 'Mbit')).toBeCloseTo(8, 9);
  });
  it('Ladung', () => {
    expect(c('ladung', 10000, 'mAh', 'Ah')).toBeCloseTo(10, 9);
  });
  it('AWG ↔ mm²', () => {
    expect(awgToMm2(10)).toBeCloseTo(5.26, 2);
    expect(awgToMm2(12)).toBeCloseTo(3.31, 2);
    expect(awgToMm2(0)).toBeCloseTo(53.5, 1); // 1/0
    expect(mm2ToAwg(awgToMm2(14))).toBeCloseTo(14, 9);
    expect(c('querschnitt', 2.5, 'mm2', 'dmm')).toBeCloseTo(1.784, 3);
    expect(c('querschnitt', 250, 'kcmil', 'mm2')).toBeCloseTo(126.68, 2);
  });
  it('jede Einheit hin und zurück verlustfrei', () => {
    for (const q of quantities) {
      for (const u of q.units) {
        const x = 12.345;
        expect(convert(q, convert(q, x, u.id, q.defaultUnit), q.defaultUnit, u.id), `${q.id}/${u.id}`).toBeCloseTo(x, 8);
      }
    }
  });
  it('eindeutige IDs', () => {
    const ids = quantities.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of quantities) expect(new Set(q.units.map((u) => u.id)).size, q.id).toBe(q.units.length);
  });
});

describe('Zahlenformat', () => {
  it('liest deutsche und englische Schreibweise', () => {
    expect(parseNum('1,5')).toBe(1.5);
    expect(parseNum('1.5')).toBe(1.5);
    expect(parseNum('1.234,5')).toBe(1234.5);
    expect(parseNum('1,234.5')).toBe(1234.5);
    expect(parseNum('2e3')).toBe(2000);
    expect(parseNum('−3')).toBe(-3);
    expect(parseNum('abc')).toBeNaN();
    expect(parseNum('')).toBeNaN();
  });
  it('formatiert', () => {
    expect(fmt(1234.5678)).toBe('1.234,57');
    expect(fmt(1.234e-7)).toBe('1,234 · 10^-7');
    expect(fmt(0.000001234)).toBe('0,000001234');
    expect(fmt(0)).toBe('0');
  });
});

describe('Suche', () => {
  it('findet über Stichwörter und Einheiten', () => {
    expect(search('psi')[0].id).toBe('u/druck');
    expect(search('spannungsabfall')[0].id).toBe('c/spannungsfall');
    expect(search('awg')[0].id).toBe('u/querschnitt');
    expect(search('Länge').some((t) => t.id === 'u/laenge')).toBe(true);
  });
});

describe('Kategorien', () => {
  it('jede Kategorie hat ein Symbol und eine eindeutige Adresse', async () => {
    const { categoryMeta, catSlug } = await import('../src/categories');
    const { tools } = await import('../src/registry');
    const cats = [...new Set(tools.map((t) => t.category))];
    for (const c of cats) expect(categoryMeta[c], c).toBeDefined();
    expect(new Set(cats.map(catSlug)).size).toBe(cats.length);
    expect(catSlug('Finanzen & Geldanlage')).toBe('finanzen-geldanlage');
    expect(catSlug('Elektrische Größen')).toBe('elektrische-groessen');
  });
});
