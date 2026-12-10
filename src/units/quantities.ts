// Alle Größen und Einheiten. Eine neue Größe = ein neuer Eintrag in dieser Liste.
// Faktoren beziehen sich jeweils auf die erste (Basis-)Einheit mit factor 1.
import type { Quantity, Unit } from './types';

const u = (id: string, symbol: string, label: string, factor: number, offset = 0): Unit => ({ id, symbol, label, factor, offset });

// ---------- AWG (American Wire Gauge) ----------
// d [mm] = 0,127 · 92^((36 − n)/39);  A = π/4 · d²
export const awgToMm2 = (n: number) => {
  const d = 0.127 * Math.pow(92, (36 - n) / 39);
  return (Math.PI / 4) * d * d;
};
export const mm2ToAwg = (a: number) => {
  const d = Math.sqrt((4 * a) / Math.PI);
  return 36 - 39 * (Math.log(d / 0.127) / Math.log(92));
};

export const CAT = {
  mech: 'Mechanik & Raum',
  energy: 'Energie & Wärme',
  elec: 'Elektrische Größen',
  digital: 'Digital',
} as const;

export const quantities: Quantity[] = [
  // ---------- Mechanik & Raum ----------
  {
    id: 'laenge',
    label: 'Länge',
    category: CAT.mech,
    keywords: ['meter', 'zoll', 'inch', 'fuß', 'feet', 'meile', 'strecke', 'distanz'],
    defaultUnit: 'm',
    units: [
      u('m', 'm', 'Meter', 1),
      u('nm', 'nm', 'Nanometer', 1e-9),
      u('um', 'µm', 'Mikrometer', 1e-6),
      u('mm', 'mm', 'Millimeter', 1e-3),
      u('cm', 'cm', 'Zentimeter', 1e-2),
      u('dm', 'dm', 'Dezimeter', 1e-1),
      u('km', 'km', 'Kilometer', 1e3),
      u('mil', 'mil', 'Mil (Thou)', 2.54e-5),
      u('in', 'in', 'Zoll (Inch)', 0.0254),
      u('ft', 'ft', 'Fuß (Feet)', 0.3048),
      u('yd', 'yd', 'Yard', 0.9144),
      u('mi', 'mi', 'Meile', 1609.344),
      u('nmi', 'sm', 'Seemeile', 1852),
    ],
  },
  {
    id: 'flaeche',
    label: 'Fläche',
    category: CAT.mech,
    keywords: ['quadratmeter', 'hektar', 'ar', 'acre', 'grundstück'],
    defaultUnit: 'm2',
    units: [
      u('m2', 'm²', 'Quadratmeter', 1),
      u('mm2', 'mm²', 'Quadratmillimeter', 1e-6),
      u('cm2', 'cm²', 'Quadratzentimeter', 1e-4),
      u('dm2', 'dm²', 'Quadratdezimeter', 1e-2),
      u('a', 'a', 'Ar', 100),
      u('ha', 'ha', 'Hektar', 1e4),
      u('km2', 'km²', 'Quadratkilometer', 1e6),
      u('in2', 'in²', 'Quadratzoll', 6.4516e-4),
      u('ft2', 'ft²', 'Quadratfuß', 0.09290304),
      u('yd2', 'yd²', 'Quadratyard', 0.83612736),
      u('acre', 'ac', 'Acre', 4046.8564224),
      u('mi2', 'mi²', 'Quadratmeile', 2589988.110336),
    ],
  },
  {
    id: 'volumen',
    label: 'Volumen',
    category: CAT.mech,
    keywords: ['liter', 'kubikmeter', 'gallone', 'barrel', 'inhalt', 'raum'],
    defaultUnit: 'l',
    units: [
      u('m3', 'm³', 'Kubikmeter', 1),
      u('mm3', 'mm³', 'Kubikmillimeter', 1e-9),
      u('ml', 'ml', 'Milliliter (cm³)', 1e-6),
      u('cl', 'cl', 'Zentiliter', 1e-5),
      u('dl', 'dl', 'Deziliter', 1e-4),
      u('l', 'l', 'Liter (dm³)', 1e-3),
      u('hl', 'hl', 'Hektoliter', 0.1),
      u('in3', 'in³', 'Kubikzoll', 1.6387064e-5),
      u('ft3', 'ft³', 'Kubikfuß', 0.028316846592),
      u('floz', 'fl oz', 'Flüssigunze (US)', 2.95735295625e-5),
      u('galus', 'gal (US)', 'Gallone (US)', 3.785411784e-3),
      u('galuk', 'gal (UK)', 'Gallone (UK)', 4.54609e-3),
      u('bbl', 'bbl', 'Barrel (Öl)', 0.158987294928),
    ],
  },
  {
    id: 'masse',
    label: 'Masse (Gewicht)',
    category: CAT.mech,
    keywords: ['gewicht', 'kilogramm', 'gramm', 'tonne', 'pfund', 'pound', 'unze'],
    defaultUnit: 'kg',
    units: [
      u('kg', 'kg', 'Kilogramm', 1),
      u('mg', 'mg', 'Milligramm', 1e-6),
      u('g', 'g', 'Gramm', 1e-3),
      u('t', 't', 'Tonne', 1e3),
      u('ct', 'ct', 'Karat', 2e-4),
      u('oz', 'oz', 'Unze', 0.028349523125),
      u('lb', 'lb', 'Pfund (Pound)', 0.45359237),
      u('st', 'st', 'Stone', 6.35029318),
    ],
  },
  {
    id: 'zeit',
    label: 'Zeit',
    category: CAT.mech,
    keywords: ['sekunde', 'minute', 'stunde', 'tag', 'woche', 'jahr', 'dauer'],
    defaultUnit: 'h',
    units: [
      u('s', 's', 'Sekunde', 1),
      u('us', 'µs', 'Mikrosekunde', 1e-6),
      u('ms', 'ms', 'Millisekunde', 1e-3),
      u('min', 'min', 'Minute', 60),
      u('h', 'h', 'Stunde', 3600),
      u('d', 'd', 'Tag', 86400),
      u('wk', 'Wo', 'Woche', 604800),
      u('a', 'a', 'Jahr (365 Tage)', 31536000),
    ],
  },
  {
    id: 'geschwindigkeit',
    label: 'Geschwindigkeit',
    category: CAT.mech,
    keywords: ['km/h', 'mph', 'knoten', 'tempo'],
    defaultUnit: 'kmh',
    units: [
      u('ms', 'm/s', 'Meter pro Sekunde', 1),
      u('mmin', 'm/min', 'Meter pro Minute', 1 / 60),
      u('kmh', 'km/h', 'Kilometer pro Stunde', 1 / 3.6),
      u('fts', 'ft/s', 'Fuß pro Sekunde', 0.3048),
      u('mph', 'mph', 'Meilen pro Stunde', 0.44704),
      u('kn', 'kn', 'Knoten', 1852 / 3600),
    ],
  },
  {
    id: 'kraft',
    label: 'Kraft',
    category: CAT.mech,
    keywords: ['newton', 'kilopond', 'lbf'],
    defaultUnit: 'N',
    units: [
      u('N', 'N', 'Newton', 1),
      u('mN', 'mN', 'Millinewton', 1e-3),
      u('kN', 'kN', 'Kilonewton', 1e3),
      u('MN', 'MN', 'Meganewton', 1e6),
      u('kp', 'kp', 'Kilopond', 9.80665),
      u('lbf', 'lbf', 'Pound-force', 4.4482216152605),
      u('dyn', 'dyn', 'Dyn', 1e-5),
    ],
  },
  {
    id: 'druck',
    label: 'Druck',
    category: CAT.mech,
    keywords: ['bar', 'pascal', 'psi', 'atmosphäre', 'wassersäule', 'reifendruck'],
    defaultUnit: 'bar',
    units: [
      u('Pa', 'Pa', 'Pascal', 1),
      u('hPa', 'hPa', 'Hektopascal', 100),
      u('kPa', 'kPa', 'Kilopascal', 1e3),
      u('MPa', 'MPa', 'Megapascal (N/mm²)', 1e6),
      u('mbar', 'mbar', 'Millibar', 100),
      u('bar', 'bar', 'Bar', 1e5),
      u('psi', 'psi', 'Pound per Square Inch', 6894.757293168),
      u('atm', 'atm', 'Physikalische Atmosphäre', 101325),
      u('at', 'at', 'Technische Atmosphäre (kp/cm²)', 98066.5),
      u('mmHg', 'mmHg', 'Millimeter Quecksilbersäule', 133.322387415),
      u('mWS', 'mWS', 'Meter Wassersäule', 9806.65),
    ],
  },
  {
    id: 'drehmoment',
    label: 'Drehmoment',
    category: CAT.mech,
    keywords: ['nm', 'anzugsmoment', 'newtonmeter'],
    defaultUnit: 'Nm',
    units: [
      u('Nm', 'N·m', 'Newtonmeter', 1),
      u('Ncm', 'N·cm', 'Newtonzentimeter', 0.01),
      u('kNm', 'kN·m', 'Kilonewtonmeter', 1e3),
      u('kpm', 'kp·m', 'Kilopondmeter', 9.80665),
      u('lbfft', 'lbf·ft', 'Pound-force-Foot', 1.3558179483314004),
      u('lbfin', 'lbf·in', 'Pound-force-Inch', 0.1129848290276167),
    ],
  },

  // ---------- Energie & Wärme ----------
  {
    id: 'energie',
    label: 'Energie & Arbeit',
    category: CAT.energy,
    keywords: ['kwh', 'joule', 'kalorie', 'btu', 'wärmemenge', 'arbeit'],
    defaultUnit: 'kWh',
    units: [
      u('J', 'J', 'Joule (Ws)', 1),
      u('kJ', 'kJ', 'Kilojoule', 1e3),
      u('MJ', 'MJ', 'Megajoule', 1e6),
      u('Wh', 'Wh', 'Wattstunde', 3600),
      u('kWh', 'kWh', 'Kilowattstunde', 3.6e6),
      u('MWh', 'MWh', 'Megawattstunde', 3.6e9),
      u('cal', 'cal', 'Kalorie', 4.1868),
      u('kcal', 'kcal', 'Kilokalorie', 4186.8),
      u('BTU', 'BTU', 'British Thermal Unit', 1055.05585262),
      u('eV', 'eV', 'Elektronenvolt', 1.602176634e-19),
    ],
  },
  {
    id: 'leistung',
    label: 'Leistung',
    category: CAT.energy,
    keywords: ['watt', 'ps', 'pferdestärke', 'hp', 'btu/h', 'kw'],
    defaultUnit: 'kW',
    units: [
      u('W', 'W', 'Watt', 1),
      u('mW', 'mW', 'Milliwatt', 1e-3),
      u('kW', 'kW', 'Kilowatt', 1e3),
      u('MW', 'MW', 'Megawatt', 1e6),
      u('PS', 'PS', 'Pferdestärke (metrisch)', 735.49875),
      u('hp', 'hp', 'Horsepower (mechanisch)', 745.69987158227022),
      u('BTUh', 'BTU/h', 'BTU pro Stunde', 0.29307107017),
      u('kcalh', 'kcal/h', 'Kilokalorie pro Stunde', 1.163),
    ],
  },
  {
    id: 'temperatur',
    label: 'Temperatur',
    category: CAT.energy,
    keywords: ['celsius', 'fahrenheit', 'kelvin', 'grad'],
    defaultUnit: 'C',
    units: [
      u('K', 'K', 'Kelvin', 1),
      u('C', '°C', 'Grad Celsius', 1, 273.15),
      u('F', '°F', 'Grad Fahrenheit', 5 / 9, (459.67 * 5) / 9),
      u('R', '°R', 'Grad Rankine', 5 / 9),
    ],
  },

  // ---------- Elektrische Größen ----------
  {
    id: 'spannung',
    label: 'Spannung',
    category: CAT.elec,
    keywords: ['volt', 'kv', 'mv'],
    defaultUnit: 'V',
    units: [u('V', 'V', 'Volt', 1), u('uV', 'µV', 'Mikrovolt', 1e-6), u('mV', 'mV', 'Millivolt', 1e-3), u('kV', 'kV', 'Kilovolt', 1e3), u('MV', 'MV', 'Megavolt', 1e6)],
  },
  {
    id: 'strom',
    label: 'Stromstärke',
    category: CAT.elec,
    keywords: ['ampere', 'ma', 'ka'],
    defaultUnit: 'A',
    units: [u('A', 'A', 'Ampere', 1), u('uA', 'µA', 'Mikroampere', 1e-6), u('mA', 'mA', 'Milliampere', 1e-3), u('kA', 'kA', 'Kiloampere', 1e3)],
  },
  {
    id: 'widerstand',
    label: 'Widerstand',
    category: CAT.elec,
    keywords: ['ohm', 'kiloohm', 'megaohm', 'isolationswiderstand'],
    defaultUnit: 'Ohm',
    units: [
      u('Ohm', 'Ω', 'Ohm', 1),
      u('mOhm', 'mΩ', 'Milliohm', 1e-3),
      u('kOhm', 'kΩ', 'Kiloohm', 1e3),
      u('MOhm', 'MΩ', 'Megaohm', 1e6),
      u('GOhm', 'GΩ', 'Gigaohm', 1e9),
    ],
  },
  {
    id: 'ladung',
    label: 'Ladung & Akkukapazität',
    category: CAT.elec,
    keywords: ['ah', 'mah', 'coulomb', 'akku', 'batterie', 'kapazität'],
    defaultUnit: 'Ah',
    hint: 'Für Wattstunden (Wh) zusätzlich die Spannung nötig – siehe Rechner „Akku: Ah ↔ Wh“.',
    units: [u('C', 'C', 'Coulomb (As)', 1), u('mAh', 'mAh', 'Milliamperestunde', 3.6), u('Ah', 'Ah', 'Amperestunde', 3600)],
  },
  {
    id: 'querschnitt',
    label: 'Leiterquerschnitt (AWG)',
    category: CAT.elec,
    keywords: ['awg', 'mm²', 'kcmil', 'mcm', 'kabel', 'draht', 'durchmesser'],
    defaultUnit: 'mm2',
    hint: 'AWG 0 = 1/0, −1 = 2/0, −2 = 3/0, −3 = 4/0. Durchmesser bezieht sich auf einen massiven Rundleiter.',
    units: [
      u('mm2', 'mm²', 'Quadratmillimeter', 1),
      { id: 'awg', symbol: 'AWG', label: 'American Wire Gauge', toBase: awgToMm2, fromBase: mm2ToAwg },
      u('kcmil', 'kcmil', 'Kilo Circular Mil (MCM)', 0.506707479),
      {
        id: 'dmm',
        symbol: 'mm Ø',
        label: 'Durchmesser (massiv)',
        toBase: (d) => (Math.PI / 4) * d * d,
        fromBase: (a) => Math.sqrt((4 * a) / Math.PI),
      },
    ],
  },

  // ---------- Digital ----------
  {
    id: 'daten',
    label: 'Datenmenge',
    category: CAT.digital,
    keywords: ['byte', 'bit', 'megabyte', 'gigabyte', 'gib', 'mib', 'speicher'],
    defaultUnit: 'GB',
    hint: 'kB/MB/GB = Dezimal (1000), KiB/MiB/GiB = Binär (1024).',
    units: [
      u('bit', 'bit', 'Bit', 1),
      u('kbit', 'kbit', 'Kilobit', 1e3),
      u('Mbit', 'Mbit', 'Megabit', 1e6),
      u('Gbit', 'Gbit', 'Gigabit', 1e9),
      u('B', 'B', 'Byte', 8),
      u('kB', 'kB', 'Kilobyte', 8e3),
      u('MB', 'MB', 'Megabyte', 8e6),
      u('GB', 'GB', 'Gigabyte', 8e9),
      u('TB', 'TB', 'Terabyte', 8e12),
      u('KiB', 'KiB', 'Kibibyte', 8 * 1024),
      u('MiB', 'MiB', 'Mebibyte', 8 * 1024 ** 2),
      u('GiB', 'GiB', 'Gibibyte', 8 * 1024 ** 3),
      u('TiB', 'TiB', 'Tebibyte', 8 * 1024 ** 4),
    ],
  },
];

export function findQuantity(id: string): Quantity {
  const q = quantities.find((x) => x.id === id);
  if (!q) throw new Error(`Unbekannte Größe: ${id}`);
  return q;
}
