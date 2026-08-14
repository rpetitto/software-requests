/** Presentation helpers only. No business rules live here — those are in domain.ts. */

export const money = (n: number): string =>
  n === 0
    ? 'No cost'
    : n.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      });

export const dollars = (n: number): string =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

/** '2026-08-10' -> 'Aug 10, 2026'. Parsed as local noon so the date never slips. */
export function longDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function daysSince(iso?: string | null): number {
  if (!iso) return 0;
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000));
}

export function dayCount(n: number): string {
  if (n === 0) return 'today';
  return n === 1 ? '1 day' : `${n} days`;
}

/** "since today" reads wrong; "for 4 days" reads right. */
export function sinceLabel(n: number): string {
  return n === 0 ? 'since today' : `for ${dayCount(n)}`;
}

export const todayIso = (): string => new Date().toISOString().slice(0, 10);
