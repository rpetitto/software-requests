/**
 * DataProvider — one load of the snapshot, shared by every screen.
 *
 * Components never fetch. They call useData(), which reads from
 * dataSource.ts (DATA.*) and nowhere else. Every consumer gets loading and
 * error state, plus reload() to call after a write.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DATA, type Snapshot } from '../dataSource';
import type { Division, Gate } from '../domain';

export type Role = Gate | 'Faculty';

export interface Identity {
  email: string;
  role: Role;
  division: Division;
  label: string;
}

interface DataContextValue {
  snap: Snapshot | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** The identity the UI is rendering for — the signed-in user unless previewing. */
  me: Identity;
  signedInAs: Identity;
  previewing: boolean;
  previewAs: (email: string | null) => void;
  identities: Identity[];
}

const FALLBACK: Identity = {
  email: '—',
  role: 'Faculty',
  division: 'Other',
  label: 'Signed out',
};

const DataContext = createContext<DataContextValue | null>(null);

const PREVIEW_KEY = 'wa-academic-software:preview-as';

export function DataProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Survives a reload so a deep link keeps whichever face you were looking at.
  const [preview, setPreview] = useState<string | null>(
    () => sessionStorage.getItem(PREVIEW_KEY),
  );

  const previewAs = useCallback((email: string | null) => {
    setPreview(email);
    if (email) sessionStorage.setItem(PREVIEW_KEY, email);
    else sessionStorage.removeItem(PREVIEW_KEY);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSnap(await DATA.all());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the data source.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const signedInAs = useMemo<Identity>(() => {
    if (!snap) return FALLBACK;
    return {
      email: snap.me.email,
      role: (snap.me.role || 'Faculty') as Role,
      division: (snap.me.division || 'Academy-wide') as Division,
      label: nameFromEmail(snap.me.email),
    };
  }, [snap]);

  /**
   * Demo affordance, not part of the data contract: the seeded snapshot signs
   * you in as Academic Software, which can see every screen. Previewing as a
   * teacher or a principal is the only way to walk the faculty face of the app
   * without a live backend. In live mode the server derives identity and this
   * list is informational only.
   */
  const identities = useMemo<Identity[]>(() => {
    if (!snap) return [];
    const out: Identity[] = [signedInAs];
    const seen = new Set([signedInAs.email.toLowerCase()]);

    for (const r of snap.requests) {
      const key = r.email.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ email: r.email, role: 'Faculty', division: r.division, label: r.requester });
    }

    for (const division of [...new Set(snap.requests.map(r => r.division))]) {
      const email = `${division.toLowerCase().replace(/[^a-z]+/g, '.')}.principal@woodward.edu`;
      if (seen.has(email)) continue;
      seen.add(email);
      out.push({ email, role: 'Building Admin', division, label: `${division} principal` });
    }

    out.push({
      email: 'it.reviewer@woodward.edu',
      role: 'IT',
      division: 'Academy-wide',
      label: 'IT reviewer',
    });
    out.push({
      email: 'ci.reviewer@woodward.edu',
      role: 'Curriculum & Instruction',
      division: 'Academy-wide',
      label: 'Curriculum & Instruction reviewer',
    });

    return out;
  }, [snap, signedInAs]);

  const me = useMemo<Identity>(() => {
    if (!preview) return signedInAs;
    return identities.find(i => i.email === preview) ?? signedInAs;
  }, [preview, identities, signedInAs]);

  const value = useMemo<DataContextValue>(
    () => ({
      snap,
      loading,
      error,
      reload: load,
      me,
      signedInAs,
      previewing: !!preview && preview !== signedInAs.email,
      previewAs,
      identities,
    }),
    [snap, loading, error, load, me, signedInAs, preview, previewAs, identities],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? email;
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map(p => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}
