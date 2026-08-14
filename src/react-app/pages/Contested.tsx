/** Contested — the deliberation queue, oldest first. Silence is the failure here. */

import { useData } from '../data/DataProvider';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { RequestCard } from '../components/RequestCard';
import { contestedDays, isContested, visibleTo } from '../lib/queries';
import { sinceLabel } from '../lib/format';

export default function Contested() {
  const { snap, loading, error, reload, me } = useData();

  if (loading) return <Loading label="Loading contested requests" />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const decisions = snap?.decisions ?? [];
  const rows = visibleTo(snap?.requests ?? [], me)
    .filter(r => isContested(r, decisions))
    .sort((a, b) => contestedDays(b) - contestedDays(a));

  const oldest = rows[0];

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Contested</h1>
        <p>
          One gate approved and another objected. Neither answer wins by default — these go to
          deliberation, oldest first.
          {oldest &&
            ` The one that has been waiting longest has been open ${sinceLabel(contestedDays(oldest))}.`}
        </p>
      </header>

      {rows.length === 0 ? (
        <EmptyState title="Nothing is contested" action={{ to: '/queue', label: 'Back to the queue' }}>
          Every request with a decision on it has a decision everybody could live with.
        </EmptyState>
      ) : (
        <div className="req-list">
          {rows.map(r => (
            <RequestCard key={r.id} req={r} decisions={decisions} to={`/request/${r.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}
