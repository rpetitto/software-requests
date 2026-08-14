/** Renewals — the ledger by renewal date, with the DPA status and the call. */

import { useMemo, useState } from 'react';
import { useData } from '../data/DataProvider';
import { DATA } from '../dataSource';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { dollars, longDate } from '../lib/format';
import type { LedgerRow } from '../domain';

const DECISIONS: LedgerRow['decision'][] = [
  'TBD',
  'Renew',
  'Renegotiate',
  'Consolidate into existing license',
  'Sunset',
];

const DPA_KIND: Record<string, string> = {
  'Signed - on file': 'ok',
  'Not required': 'ok',
  Requested: 'warn',
  Unknown: 'warn',
  Missing: 'stop',
};

export default function Renewals() {
  const { snap, loading, error, reload } = useData();
  const [saving, setSaving] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const rows = useMemo(() => {
    const ledger = snap?.ledger ?? [];
    return [...ledger].sort((a, b) => {
      if (!a.renewal && !b.renewal) return a.tool.localeCompare(b.tool);
      if (!a.renewal) return 1;
      if (!b.renewal) return -1;
      return a.renewal.localeCompare(b.renewal);
    });
  }, [snap]);

  async function setDecision(row: LedgerRow, decision: LedgerRow['decision']) {
    setSaving(row.id);
    setFailed(null);
    try {
      await DATA.confirmRenewal(row.id, decision);
      await reload();
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'That decision was not saved.');
    } finally {
      setSaving(null);
    }
  }

  if (loading) return <Loading label="Loading the renewal ledger" rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Renewals</h1>
        <p>
          Every line item we know about, soonest renewal first. An auto-renew with no data
          agreement is the one to look at twice.
        </p>
      </header>

      {failed && <ErrorState message={failed} />}

      {rows.length === 0 ? (
        <EmptyState title="The ledger is empty">
          Ledger rows are visible to Academic Software only.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Subscription ledger by renewal date</caption>
            <thead>
              <tr>
                <th scope="col">Renews</th>
                <th scope="col">Tool</th>
                <th scope="col">Owner</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col">Data agreement</th>
                <th scope="col">Decision</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td>
                    {r.renewal ? longDate(r.renewal) : 'No date on file'}
                    {r.autoRenew && <span className="cell-sub">Auto-renews</span>}
                  </td>
                  <td>
                    <b>{r.tool}</b>
                    <span className="cell-sub">
                      {r.fy} · {r.unit} · {r.division}
                    </span>
                  </td>
                  <td>
                    {r.owner}
                    <span className="cell-sub">{r.confidence}</span>
                  </td>
                  <td className="num">
                    {dollars(r.amount)}
                    <span className="cell-sub">{r.seats} seats</span>
                  </td>
                  <td>
                    <span className={`chip chip--${DPA_KIND[r.dpa] ?? 'mute'}`}>{r.dpa}</span>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`dec-${r.id}`}>
                      Renewal decision for {r.tool}
                    </label>
                    <select
                      id={`dec-${r.id}`}
                      className="select"
                      value={r.decision}
                      disabled={saving === r.id}
                      onChange={e => void setDecision(r, e.target.value as LedgerRow['decision'])}
                    >
                      {DECISIONS.map(d => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
