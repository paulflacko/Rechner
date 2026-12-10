// Zentrales Verzeichnis aller Werkzeuge (Umrechner + Rechner) für Startseite und Suche.
import { quantities } from './units/quantities';
import { electricalCalculators } from './calc/electrical';
import type { Calculator } from './calc/types';
import type { Quantity } from './units/types';

export type Tool =
  | { kind: 'unit'; id: string; label: string; category: string; group: string; keywords: string[]; quantity: Quantity }
  | { kind: 'calc'; id: string; label: string; category: string; group: string; keywords: string[]; calc: Calculator };

export const GROUP_UNITS = 'Umrechner';
export const GROUP_CALC = 'Rechner';

export const calculators: Calculator[] = [...electricalCalculators];

export const tools: Tool[] = [
  ...calculators.map<Tool>((c) => ({
    kind: 'calc',
    id: `c/${c.id}`,
    label: c.label,
    category: c.category,
    group: GROUP_CALC,
    keywords: c.keywords ?? [],
    calc: c,
  })),
  ...quantities.map<Tool>((q) => ({
    kind: 'unit',
    id: `u/${q.id}`,
    label: q.label,
    category: q.category,
    group: GROUP_UNITS,
    keywords: [...(q.keywords ?? []), ...q.units.flatMap((u) => [u.symbol, u.label])],
    quantity: q,
  })),
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss');

/** Einfache Suche: alle Suchwörter müssen in Name, Kategorie oder Stichwörtern vorkommen. */
export function search(query: string): Tool[] {
  const terms = norm(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return tools;
  return tools
    .map((t) => {
      const label = norm(t.label);
      const hay = norm([t.label, t.category, ...t.keywords].join(' '));
      if (!terms.every((term) => hay.includes(term))) return null;
      const score = terms.reduce((s, term) => s + (label.startsWith(term) ? 3 : label.includes(term) ? 2 : 1), 0);
      return { t, score };
    })
    .filter((x): x is { t: Tool; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.t);
}
