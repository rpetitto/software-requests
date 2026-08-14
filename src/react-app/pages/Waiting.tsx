/** Waiting on me — the daily view. Requests where my gate has recorded nothing. */

import { useData } from '../data/DataProvider';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { RequestCard } from '../components/RequestCard';
import { awaitingGate, forQueue, isGateRole, visibleTo } from '../lib/queries';

export default function Waiting() {
  const { snap, loading, error, reload, me } = useData();

  if (loading) return <Loading label="Loading what is waiting on you" />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  if (!isGateRole(me.role)) {
    return (
      <EmptyState title="This view is for reviewers" action={{ to: '/my-requests', label: 'See your own requests' }}>
        You are signed in as faculty, so nothing routes to you for a decision.
      </EmptyState>
    );
  }

  const decisions = snap?.decisions ?? [];
  const rows = forQueue(
    awaitingGate(visibleTo(snap?.requests ?? [], me), decisions, me.role),
    decisions,
  );

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Waiting on you</h1>
        <p>
          {rows.length === 0
            ? `Nothing is waiting on ${me.role} right now.`
            : `${rows.length} ${rows.length === 1 ? 'request needs' : 'requests need'} a decision from ${me.role}.`}{' '}
          {me.role === 'Academic Software' &&
            'Your review is required before a request can complete, but it recommends — it does not approve or deny the purchase.'}
        </p>
      </header>

      {rows.length === 0 ? (
        <EmptyState title="You are clear" action={{ to: '/queue', label: 'See everything' }}>
          Teachers tolerate a no far better than silence, so an empty queue here is the goal,
          not a slow day.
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
