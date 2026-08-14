/**
 * dataSource.ts — the ONLY module that knows where data comes from.
 *
 * Components must never fetch. They call useData() / DATA.*.
 * Switching mock -> live changes this file's CONFIG and nothing else.
 */

import type { CatalogTool, SoftwareRequest, Decision, LedgerRow } from './domain';
import { MOCK } from './mockData';

export const CONFIG = {
  /** 'mock' = no network, instant reload. 'live' = Apps Script web app. */
  mode: (import.meta as any).env?.VITE_MODE ?? 'mock',

  /** Apps Script /exec URL. Required when mode === 'live'. */
  endpoint: (import.meta as any).env?.VITE_ENDPOINT ?? '',

  /** In live mode the server derives identity; these are mock-only. */
  currentUser: 'bob.petitto@woodward.edu',
  currentRole: 'Academic Software' as const,
  currentDivision: 'Academy-wide' as const,

  /** Fallback intake if the in-app form isn't built yet. */
  formUrl: '',
  formToolField: 'entry.000000',
};

export interface Snapshot {
  catalog: CatalogTool[];
  requests: SoftwareRequest[];
  decisions: Decision[];
  ledger: LedgerRow[];
  me: { email: string; role: string; division: string };
}

async function call<T>(resource: string): Promise<T> {
  if (CONFIG.mode === 'mock') {
    await new Promise(r => setTimeout(r, 120));      // keep loading states honest
    return structuredClone((MOCK as any)[resource]);
  }
  const res = await fetch(`${CONFIG.endpoint}?resource=${resource}`,
    { credentials: 'include' });
  if (!res.ok) throw new Error(`${resource} failed: ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(body.error);
  return body.data as T;
}

async function post<T>(action: string, payload: unknown): Promise<T> {
  if (CONFIG.mode === 'mock') {
    (MOCK as any).__apply?.(action, payload);
    return { ok: true } as T;
  }
  // text/plain avoids a CORS preflight Apps Script cannot answer.
  const res = await fetch(CONFIG.endpoint, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, payload }),
  });
  if (!res.ok) throw new Error(`${action} failed: ${res.status}`);
  return res.json();
}

export const DATA = {
  catalog:   () => call<CatalogTool[]>('catalog'),
  requests:  () => call<SoftwareRequest[]>('requests'),
  decisions: () => call<Decision[]>('decisions'),
  ledger:    () => call<LedgerRow[]>('ledger'),
  me:        () => call<Snapshot['me']>('me'),

  async all(): Promise<Snapshot> {
    const [catalog, requests, decisions, ledger, me] = await Promise.all([
      this.catalog(), this.requests(), this.decisions(), this.ledger(), this.me(),
    ]);
    return { catalog, requests, decisions, ledger, me };
  },

  submitRequest: (r: Partial<SoftwareRequest>) => post<{ id: string }>('submitRequest', r),
  saveDecision:  (d: Partial<Decision>)        => post<{ ok: true }>('saveDecision', d),
  setOverride:   (requestId: string, status: string | null) =>
                   post<{ ok: true }>('setOverride', { requestId, status }),
  confirmRenewal: (ledgerId: string, decision: LedgerRow['decision']) =>
                   post<{ ok: true }>('confirmRenewal', { ledgerId, decision }),
  upsertCatalog: (t: Partial<CatalogTool>) => post<{ ok: true }>('upsertCatalog', t),
};
