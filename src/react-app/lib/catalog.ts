/**
 * catalog.ts — catalog search + the client-side mirror of the server's
 * endorsed-alternative lookup.
 *
 * Nothing here duplicates domain.ts. `endorsedAltFor()` mirrors
 * `precedentFor()` in backend/Code.gs so the request form can show the lane
 * live, before the server has seen the submission. It is declared once, here,
 * and imported everywhere it is needed.
 */

import type { CatalogTool, Division } from '../domain';

/** How a Division maps onto the abbreviations used in CatalogTool.divisions. */
const DIVISION_CODE: Record<Division, string> = {
  'Primary School': 'PS',
  'Lower School': 'LS',
  'Middle School': 'MS',
  'Upper School': 'US',
  'Woodward North': 'WN',
  Athletics: 'ATH',
  'Academy-wide': 'All',
  Other: '',
};

export const DIVISIONS: Division[] = [
  'Primary School',
  'Lower School',
  'Middle School',
  'Upper School',
  'Woodward North',
  'Athletics',
  'Academy-wide',
  'Other',
];

/** Does this catalog entry cover the given division? */
export function servesDivision(tool: CatalogTool, division: Division): boolean {
  const raw = String(tool.divisions ?? '').trim();
  if (!raw || raw === '—') return false;
  if (/^all$/i.test(raw)) return true;
  if (division === 'Academy-wide') return true;
  const code = DIVISION_CODE[division];
  if (!code) return false;
  return raw
    .split(',')
    .map(s => s.trim().toUpperCase())
    .includes(code.toUpperCase());
}

export function categoriesOf(catalog: CatalogTool[]): string[] {
  return [...new Set(catalog.map(c => c.category))].sort();
}

/** Free-text match across name, vendor, category and note — "search by need". */
export function matchesQuery(tool: CatalogTool, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const terms = q.split(/\s+/);
  const hay = [tool.tool, tool.vendor, tool.category, tool.note, tool.audience]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return terms.every(t => hay.includes(t));
}

const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/**
 * The endorsed alternative for a tool name, mirroring backend/Code.gs:
 *   - the tool itself, if it is already endorsed
 *   - otherwise the first endorsed sibling in the same category
 *   - otherwise null
 * Feeds laneFor(); it is never computed inline in a component.
 */
export function endorsedAltFor(
  toolName: string,
  catalog: CatalogTool[],
): string | null {
  const t = norm(toolName);
  if (!t) return null;
  const exact = catalog.find(c => norm(c.tool) === t);
  if (exact?.endorsed) return exact.tool;
  if (exact?.category) {
    const sibling = catalog.find(c => c.category === exact.category && c.endorsed);
    if (sibling) return sibling.tool;
  }
  return null;
}

export const findTool = (catalog: CatalogTool[], name?: string | null) =>
  name ? catalog.find(c => norm(c.tool) === norm(name)) : undefined;
