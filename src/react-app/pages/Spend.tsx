/** Spend — tool by fiscal year, straight from ledgerPivot(). Duplicate buys in red. */

import { useMemo } from 'react';
import { useData } from '../data/DataProvider';
import { duplicateBuys, ledgerPivot } from '../domain';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { dollars } from '../lib/format';

export default function Spend() {
  const { snap, loading, error, reload } = useData();
  const ledger = snap?.ledger ?? [];

  const pivot = useMemo(() => ledgerPivot(ledger), [ledger]);
  const dupes = useMemo(() => duplicateBuys(ledger), [ledger]);
  const dupeTools = useMemo(() => new Set(dupes.map(d => d.tool)), [dupes]);

  if (loading) return <Loading label="Loading spend" rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  if (ledger.length === 0) {
    return (
      <EmptyState title="Nothing in the ledger yet">
        Spend is visible to Academic Software only.
      </EmptyState>
    );
  }

  const totals = pivot.fys.map(fy =>
    ledger.filter(l => l.fy === fy).reduce((a, b) => a + b.amount, 0),
  );

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Spend</h1>
        <p>
          What we pay, by tool and fiscal year. Rows in red were bought more than once in the
          same year — usually a department and a teacher paying separately for the same thing.
        </p>
      </header>

      {dupes.length > 0 && (
        <div className="banner banner--prior-denial">
          <p className="banner__headline">
            {dupeTools.size} {dupeTools.size === 1 ? 'tool is' : 'tools are'} being bought
            more than once in the same year
          </p>
          <p className="banner__detail">
            {[...dupeTools].join(', ')}. Consolidating these is usually the cheapest thing on
            this page.
          </p>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <caption className="sr-only">Spend by tool and fiscal year</caption>
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">Bought by</th>
              {pivot.fys.map(fy => (
                <th scope="col" className="num" key={fy}>
                  {fy}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pivot.rows.map(row => (
              <tr key={row.tool} className={dupeTools.has(row.tool) ? 'is-duplicate' : undefined}>
                <th scope="row" style={{ textAlign: 'left', fontWeight: 700 }}>
                  {row.tool}
                </th>
                <td>{row.units.join(', ')}</td>
                {row.cells.map(cell => (
                  <td className="num" key={cell.fy}>
                    {cell.count === 0 ? (
                      <span style={{ color: 'var(--ink-3)' }}>—</span>
                    ) : (
                      <>
                        {dollars(cell.total)}
                        {cell.count > 1 && (
                          <span className="cell-sub">{cell.count} separate purchases</span>
                        )}
                      </>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" style={{ textAlign: 'left' }}>
                Total
              </th>
              <td />
              {totals.map((t, i) => (
                <td className="num" key={pivot.fys[i]}>
                  <b>{dollars(t)}</b>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
