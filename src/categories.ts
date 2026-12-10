// Darstellung der Kategorien als Kacheln: Symbol und Kurzbeschreibung.
// Neue Kategorie ohne Eintrag hier? Dann erscheint ein neutrales Symbol.

export interface CategoryMeta {
  icon: string;
  description: string;
}

export const categoryMeta: Record<string, CategoryMeta> = {
  Elektrotechnik: { icon: '⚡', description: 'Ohm, Leistung, Spannungsfall, Widerstände, Akkus' },
  'Alltag & Einkaufen': { icon: '🛒', description: 'Prozent, Rabatt, Grundpreis, Dreisatz, Trinkgeld' },
  'Finanzen & Geldanlage': { icon: '📈', description: 'Sparplan, Zinseszins, Entnahme, Rendite, Aktien' },
  'Kredit & Immobilie': { icon: '🏠', description: 'Baufinanzierung, Tilgungsplan, Effektivzins, Mietrendite' },
  'Steuern & Abgaben': { icon: '🧾', description: 'Abgeltungsteuer, Mehrwertsteuer' },
  'Arbeit & Gehalt': { icon: '💼', description: 'Stundenlohn, Gehalt, Arbeitszeit' },
  'Datum & Zeit': { icon: '📅', description: 'Tage zählen, Datum rechnen, Alter' },
  'Mechanik & Raum': { icon: '📏', description: 'Länge, Fläche, Volumen, Masse, Druck, Kraft' },
  'Energie & Wärme': { icon: '🔥', description: 'Energie, Leistung, Temperatur' },
  'Elektrische Größen': { icon: '🔌', description: 'Spannung, Strom, Widerstand, AWG' },
  Digital: { icon: '💾', description: 'Bit, Byte, KiB, MB, GB' },
};

export const metaFor = (cat: string): CategoryMeta => categoryMeta[cat] ?? { icon: '🧮', description: '' };

/** URL-tauglicher Name: "Finanzen & Geldanlage" → "finanzen-geldanlage" */
export const catSlug = (cat: string) =>
  cat
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
