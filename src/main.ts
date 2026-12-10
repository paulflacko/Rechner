import './base.css';
import './app.css';
import { tools, search, sortCategories, ELECTRICAL_CATEGORIES, GROUP_CALC, GROUP_UNITS, type Tool } from './registry';
import { todayIso } from './calc/datetime';
import { metaFor, catSlug } from './categories';
import { findQuantity } from './units/quantities';
import { convertAll, findUnit, toBase } from './units/convert';
import { parseNum, fmt, fmtFixed } from './format';
import { CalcError, type Calculator, type CalcTable, type Inputs } from './calc/types';
import type { Quantity } from './units/types';

const app = document.getElementById('app')!;

// ---------- kleine Helfer ----------
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & Record<string, unknown> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('data-') || k.startsWith('aria-') || k === 'role' || k === 'for') el.setAttribute(k, String(v));
    else (el as unknown as Record<string, unknown>)[k] = v;
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(`rechner:${key}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(`rechner:${key}`, JSON.stringify(value));
    } catch {
      /* z. B. privater Modus – dann eben ohne Speichern */
    }
  },
};

let favorites = new Set<string>(store.get<string[]>('favorites', []));
function toggleFavorite(id: string) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  store.set('favorites', [...favorites]);
}

function favButton(id: string): HTMLButtonElement {
  const b = h('button', { class: 'fav', type: 'button' });
  const sync = () => {
    const on = favorites.has(id);
    b.textContent = on ? '★' : '☆';
    b.title = on ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen';
    b.setAttribute('aria-pressed', String(on));
  };
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(id);
    sync();
  });
  sync();
  return b;
}

const fmtResult = (value: number | string, digits?: number) =>
  typeof value === 'string' ? value : digits !== undefined ? fmtFixed(value, digits) : fmt(value);

/** 'today' / 'today+30' / 'today-7' → ISO-Datum */
function resolveDefault(def: string | undefined, kind?: string): string {
  if (kind !== 'date' || !def?.startsWith('today')) return def ?? '';
  const m = /^today([+-]\d+)?$/.exec(def);
  const d = new Date();
  if (m?.[1]) d.setDate(d.getDate() + Number(m[1]));
  return m?.[1] ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : todayIso();
}

function renderTable(t: CalcTable): HTMLElement {
  const head = h('tr', {}, ...t.columns.map((c) => h('th', {}, c.label, c.unit ? h('span', { class: 'th-unit' }, ` (${c.unit})`) : null)));
  const rows = t.rows.map((r) => h('tr', {}, ...r.map((cell, i) => h('td', { class: typeof cell === 'number' ? 'num' : '' }, fmtResult(cell, t.columns[i]?.digits)))));
  return h('details', { class: 'calc-table', open: t.rows.length <= 12 }, h('summary', {}, t.title), h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, head), h('tbody', {}, ...rows))));
}

// ---------- Startseite ----------
function toolCard(t: Tool): HTMLElement {
  const sub = t.kind === 'unit' ? t.quantity.units.slice(0, 5).map((u) => u.symbol).join(' · ') : t.calc.description;
  return h(
    'a',
    { class: 'tool', href: `#/${t.id}` },
    h('div', { class: 'tool-head' }, h('span', { class: 'tool-title' }, t.label), favButton(t.id)),
    h('div', { class: 'tool-sub' }, sub),
  );
}

function section(title: string, items: Tool[]): HTMLElement | null {
  if (!items.length) return null;
  return h('section', { class: 'sec' }, h('h2', {}, title), h('div', { class: 'tools' }, ...items.map(toolCard)));
}

function categoryTile(cat: string, count: number): HTMLElement {
  const m = metaFor(cat);
  return h(
    'a',
    { class: 'tile', href: `#/k/${catSlug(cat)}` },
    h('span', { class: 'tile-icon', 'aria-hidden': 'true' }, m.icon),
    h('span', { class: 'tile-title' }, cat),
    m.description ? h('span', { class: 'tile-sub' }, m.description) : null,
    h('span', { class: 'tile-count' }, `${count} ${count === 1 ? 'Werkzeug' : 'Werkzeuge'}`),
  );
}

function renderHome(query = '') {
  const input = h('input', {
    type: 'search',
    id: 'search',
    placeholder: 'Suchen: z. B. „psi“, „Spannungsfall“, „AWG“ …',
    value: query,
    'aria-label': 'Werkzeuge durchsuchen',
  });
  const list = h('div');

  const draw = () => {
    const q = input.value;
    list.replaceChildren();
    if (q.trim()) {
      const found = search(q);
      list.append(found.length ? section(`${found.length} Treffer`, found)! : h('p', { class: 'hint' }, 'Nichts gefunden.'));
      return;
    }
    const favs = tools.filter((t) => favorites.has(t.id));
    const sec = section('★ Favoriten', favs);
    if (sec) list.append(sec);
    for (const group of [GROUP_CALC, GROUP_UNITS]) {
      const inGroup = tools.filter((t) => t.group === group);
      const cats = sortCategories([...new Set(inGroup.map((t) => t.category))]);
      list.append(
        h('h2', { class: 'group' }, group),
        h('div', { class: 'tiles' }, ...cats.map((c) => categoryTile(c, inGroup.filter((t) => t.category === c).length))),
      );
    }
  };
  input.addEventListener('input', () => {
    history.replaceState(null, '', input.value ? `#/?q=${encodeURIComponent(input.value)}` : '#/');
    draw();
  });
  draw();
  app.replaceChildren(h('div', { class: 'card search-card' }, input), list);
  if (query) input.focus();
}

// ---------- Kategorie ----------
function renderCategory(cat: string) {
  const m = metaFor(cat);
  const items = tools.filter((t) => t.category === cat);
  app.replaceChildren(
    h('a', { href: '#/', class: 'back' }, '← Alle Kategorien'),
    h('div', { class: 'cat-head' }, h('span', { class: 'cat-icon', 'aria-hidden': 'true' }, m.icon), h('div', {}, h('h2', {}, cat), m.description ? h('p', { class: 'hint' }, m.description) : null)),
    h('div', { class: 'tools big' }, ...items.map(toolCard)),
  );
}

// ---------- Umrechner ----------
function renderConverter(q: Quantity) {
  const state = store.get<{ value: string; unit: string }>(`u:${q.id}`, { value: '1', unit: q.defaultUnit });
  if (!q.units.some((u) => u.id === state.unit)) state.unit = q.defaultUnit;

  const value = h('input', { type: 'text', inputMode: 'decimal', id: 'value', value: state.value, autocomplete: 'off' });
  const unit = h('select', { id: 'unit' });
  for (const u of q.units) unit.append(new Option(`${u.label} (${u.symbol})`, u.id));
  unit.value = state.unit;
  const tbody = h('tbody');
  const error = h('div', { class: 'error', role: 'alert' });
  const status = h('p', { class: 'hint', 'aria-live': 'polite' });

  const draw = () => {
    store.set(`u:${q.id}`, { value: value.value, unit: unit.value });
    const n = parseNum(value.value);
    tbody.replaceChildren();
    if (Number.isNaN(n)) {
      error.textContent = value.value.trim() ? 'Bitte eine Zahl eingeben.' : '';
      return;
    }
    error.textContent = '';
    for (const r of convertAll(q, n, unit.value)) {
      const text = fmt(r.value, 8);
      const row = h(
        'tr',
        { class: r.unit.id === unit.value ? 'sel' : '', title: 'Klicken zum Kopieren' },
        h('td', { class: 'num' }, text),
        h('td', { class: 'sym' }, r.unit.symbol),
        h('td', { class: 'muted' }, r.unit.label),
      );
      row.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = `${text} ${r.unit.symbol} kopiert.`;
        } catch {
          status.textContent = '';
        }
      });
      tbody.append(row);
    }
  };
  value.addEventListener('input', draw);
  unit.addEventListener('change', draw);
  draw();

  app.replaceChildren(
    backLink(q.category),
    h(
      'div',
      { class: 'card' },
      h('div', { class: 'title-row' }, h('h2', {}, q.label), favButton(`u/${q.id}`)),
      h('div', { class: 'row' }, h('div', {}, h('label', { for: 'value' }, 'Wert'), value), h('div', {}, h('label', { for: 'unit' }, 'Einheit'), unit)),
      error,
      q.hint ? h('p', { class: 'hint' }, q.hint) : null,
      h('table', { class: 'conv' }, tbody),
      status,
    ),
  );
  value.focus();
  value.select();
}

// ---------- Rechner ----------
function renderCalculator(calc: Calculator) {
  const saved = store.get<Record<string, string>>(`c:${calc.id}`, {});
  const raw: Record<string, string> = {};
  const units: Record<string, string> = {};
  for (const inp of calc.inputs) {
    raw[inp.key] = saved[inp.key] ?? resolveDefault(inp.default, inp.kind);
    units[inp.key] = saved[`${inp.key}__unit`] ?? inp.unit ?? '';
  }

  const form = h('div', { class: 'calc-form' });
  const out = h('div', { class: 'results' });

  const collect = (): Inputs => {
    const v: Inputs = {};
    for (const inp of calc.inputs) {
      const r = raw[inp.key];
      if (inp.kind === 'select' || inp.kind === 'date' || inp.kind === 'time') {
        if (r.trim()) v[inp.key] = r;
      }
      else if (inp.kind === 'list') {
        if (!r.trim()) continue;
        v[inp.key] = inp.parseList ? inp.parseList(r) : r.split(/[;\s]+/).filter(Boolean).map(parseNum);
      } else {
        if (!r.trim()) continue;
        const n = parseNum(r);
        if (Number.isNaN(n)) throw new CalcError(`„${inp.label}“: „${r}“ ist keine Zahl.`);
        v[inp.key] = inp.quantity ? toBase(findUnit(findQuantity(inp.quantity), units[inp.key]), n) : n;
      }
    }
    return v;
  };

  const compute = () => {
    store.set(`c:${calc.id}`, { ...raw, ...Object.fromEntries(Object.entries(units).map(([k, u]) => [`${k}__unit`, u])) });
    out.replaceChildren();
    try {
      const v = collect();
      const res = calc.compute(v);
      out.append(
        h(
          'div',
          { class: 'res-grid' },
          ...res.results.map((r) =>
            h(
              'div',
              { class: `res${r.primary ? ' primary' : ''}` },
              h('div', { class: 'res-label' }, r.label),
              h('div', { class: typeof r.value === 'string' ? 'res-value text' : 'res-value' }, fmtResult(r.value, r.digits), r.unit ? h('span', { class: 'res-unit' }, ` ${r.unit}`) : null),
            ),
          ),
        ),
      );
      if (res.table) out.append(renderTable(res.table));
      for (const w of res.warnings ?? []) out.append(h('div', { class: 'warn', role: 'status' }, '⚠ ', w));
      for (const n of res.notes ?? []) out.append(h('p', { class: 'hint' }, n));
    } catch (e) {
      out.append(h('div', { class: e instanceof CalcError ? 'hint info' : 'error' }, e instanceof Error ? e.message : String(e)));
    }
  };

  const drawForm = () => {
    const v: Inputs = {};
    for (const inp of calc.inputs) v[inp.key] = raw[inp.key];
    form.replaceChildren(
      ...calc.inputs
        .filter((inp) => !inp.showIf || inp.showIf(v))
        .map((inp) => {
          const id = `in-${inp.key}`;
          let field: HTMLElement;
          if (inp.kind === 'select') {
            const s = h('select', { id });
            for (const o of inp.options ?? []) s.append(new Option(o.label, o.value));
            s.value = raw[inp.key];
            s.addEventListener('change', () => {
              raw[inp.key] = s.value;
              drawForm();
              compute();
            });
            field = s;
          } else if (inp.kind === 'date' || inp.kind === 'time') {
            const d = h('input', { id, type: inp.kind, value: raw[inp.key] });
            d.addEventListener('input', () => {
              raw[inp.key] = d.value;
              compute();
            });
            field = d;
          } else if (inp.kind === 'list') {
            const t = inp.single ? h('input', { id, type: 'text', value: raw[inp.key], autocomplete: 'off', placeholder: inp.placeholder ?? '' }) : h('textarea', { id, value: raw[inp.key], rows: 2 });
            t.addEventListener('input', () => {
              raw[inp.key] = t.value;
              compute();
            });
            field = t;
          } else {
            const i = h('input', { id, type: 'text', inputMode: 'decimal', value: raw[inp.key], autocomplete: 'off', placeholder: inp.placeholder ?? (inp.optional ? 'leer lassen = berechnen' : '') });
            i.addEventListener('input', () => {
              raw[inp.key] = i.value;
              compute();
            });
            field = i;
            if (inp.quantity) {
              const q = findQuantity(inp.quantity);
              const s = h('select', { class: 'unit-sel', 'aria-label': `Einheit für ${inp.label}` });
              for (const u of q.units) s.append(new Option(u.symbol, u.id));
              s.value = units[inp.key];
              s.addEventListener('change', () => {
                units[inp.key] = s.value;
                compute();
              });
              field = h('div', { class: 'with-unit' }, i, s);
            } else if (inp.fixedUnit) {
              field = h('div', { class: 'with-unit' }, i, h('span', { class: 'fixed-unit' }, inp.fixedUnit));
            }
          }
          return h('div', { class: 'field' }, h('label', { for: id }, inp.label), field, inp.hint ? h('p', { class: 'hint' }, inp.hint) : null);
        }),
    );
  };

  const reset = h('button', { type: 'button' }, 'Zurücksetzen');
  reset.addEventListener('click', () => {
    for (const inp of calc.inputs) {
      raw[inp.key] = resolveDefault(inp.default, inp.kind);
      units[inp.key] = inp.unit ?? '';
    }
    drawForm();
    compute();
  });

  drawForm();
  compute();

  app.replaceChildren(
    backLink(calc.category),
    h(
      'div',
      { class: 'grid2' },
      h(
        'div',
        { class: 'card' },
        h('div', { class: 'title-row' }, h('h2', {}, calc.label), favButton(`c/${calc.id}`)),
        h('p', { class: 'hint' }, calc.description),
        form,
        h('div', { class: 'actions' }, reset),
      ),
      h(
        'div',
        { class: 'card' },
        h('h2', {}, 'Ergebnis'),
        out,
        calc.formula ? h('details', { class: 'formula' }, h('summary', {}, 'Formel'), h('code', {}, calc.formula)) : null,
        h('p', { class: 'disclaimer' }, ELECTRICAL_CATEGORIES.includes(calc.category) ? 'Hilfsmittel ohne Gewähr – ersetzt keine Normen (z. B. DIN VDE) und keine Fachplanung.' : 'Hilfsmittel ohne Gewähr – ersetzt keine fachliche, steuerliche oder rechtliche Beratung.'),
      ),
    ),
  );
}

function backLink(category: string) {
  return h('a', { href: `#/k/${catSlug(category)}`, class: 'back' }, `← ${category}`);
}

// ---------- Routing ----------
function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [path, qs] = hash.split('?');
  const tool = tools.find((t) => t.id === path);
  const cat = path.startsWith('k/') ? [...new Set(tools.map((t) => t.category))].find((c) => catSlug(c) === path.slice(2)) : undefined;
  window.scrollTo(0, 0);
  if (cat) {
    document.title = `${cat} – Rechner`;
    renderCategory(cat);
  } else if (tool?.kind === 'unit') {
    document.title = `${tool.label} umrechnen – Rechner`;
    renderConverter(tool.quantity);
  } else if (tool?.kind === 'calc') {
    document.title = `${tool.label} – Rechner`;
    renderCalculator(tool.calc);
  } else {
    document.title = 'Rechner – Umrechner & Elektro-Rechner';
    renderHome(new URLSearchParams(qs ?? '').get('q') ?? '');
  }
}

window.addEventListener('hashchange', route);
route();
