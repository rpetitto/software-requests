/** My requests — what I asked for, where it stands, and what happens next. */

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { RequestCard } from '../components/RequestCard';

export default function MyRequests() {
  const { snap, loading, error, reload, me } = useData();
  const [params, setParams] = useSearchParams();
  const [toast, setToast] = useState(params.get('submitted') === '1');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => {
      setToast(false);
      params.delete('submitted');
      setParams(params, { replace: true });
    }, 5000);
    return () => clearTimeout(t);
  }, [toast, params, setParams]);

  if (loading) return <Loading label="Loading your requests" />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const mine = (snap?.requests ?? []).filter(
    r => r.email.toLowerCase() === me.email.toLowerCase(),
  );
  const decisions = snap?.decisions ?? [];

  return (
    <div className="stack">
      {toast && (
        <div className="toast" role="status">
          Request sent. Reviewers have been notified.
        </div>
      )}

      <header className="page__head">
        <h1>Your requests</h1>
        <p>
          Everything you have asked for, and the one thing that happens next. If a request is
          waiting on somebody, it says who.
        </p>
      </header>

      {mine.length === 0 ? (
        <EmptyState
          title="You have not asked for anything yet"
          action={{ to: '/', label: 'Look through the catalog' }}
        >
          Start in the catalog — a good share of requests turn out to be something Woodward
          already licenses, which you can have this week.
        </EmptyState>
      ) : (
        <div className="req-list">
          {mine.map(r => (
            <RequestCard
              key={r.id}
              req={r}
              decisions={decisions}
              to={`/request/${r.id}`}
              showNextStep
            />
          ))}
        </div>
      )}
    </div>
  );
}
