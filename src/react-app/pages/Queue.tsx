/** Queue — every request I can see, contested ones first. */

import { useMemo, useState } from 'react';
import { useData } from '../data/DataProvider';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import { RequestCard } from '../components/RequestCard';
import { forQueue, isContested, visibleTo } from '../lib/queries';
import { DIVISIONS } from '../lib/catalog';
import { statusOf, type Division, type Lane } from '../domain';

const LANES: Lane[] = ['Endorsed match', 'Standard', 'Elevated'];
const STATUS_GROUPS = ['Awaiting review', 'Contested', 'Approved', 'Denied', 'On hold'] as const;
type StatusGroup = (typeof STATUS_GROUPS)[number];

function groupOf(label: string): StatusGroup {
  if (label.startsWith('Awaiting review')) return 'Awaiting review';
  if (label.startsWith('Contested')) return 'Contested';
  if (label.startsWith('Approved')) return 'Approved';
  if (label === 'Denied') return 'Denied';
  return 'On hold';
}

export default function Queue() {
  const { snap, loading, error, reload, me } = useData();
  const [lane, setLane] = useState<Lane | ''>('');
  const [division, setDivision] = useState<Division | ''>('');
  const [group, setGroup] = useState<StatusGroup | ''>('');

  const decisions = snap?.decisions ?? [];

  const rows = useMemo(() => {
    if (!snap) return [];
    const visible = visibleTo(snap.requests, me).filter(
      r =>
        (!lane || r.lane === lane) &&
        (!division || r.division === division) &&
        (!group || groupOf(statusOf(r, snap.decisions).label) === group),
    );
    return forQueue(visible, snap.decisions);
  }, [snap, me, lane, division, group]);

  const contestedCount = rows.filter(r => isContested(r, decisions)).length;

  return (
    <div className="stack">
      <header className="page__head">
        <h1>All requests</h1>
        <p>
          Everything you are allowed to see. The bar on each row is the gate rail — one
          segment per reviewer, so you can read the lane without a label.
          {contestedCount > 0 &&
            ` ${contestedCount} ${contestedCount === 1 ? 'request is' : 'requests are'} contested and sorted to the top.`}
        </p>
      </header>

      <div className="filters">
        <div className="field">
          <label htmlFor="q-lane">Lane</label>
          <select
            id="q-lane"
            className="select"
            value={lane}
            onChange={e => setLane(e.target.value as Lane | '')}
          >
            <option value="">All lanes</option>
            {LANES.map(l => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="q-division">Division</label>
          <select
            id="q-division"
            className="select"
            value={division}
            onChange={e => setDivision(e.target.value as Division | '')}
          >
            <option value="">All divisions</option>
            {DIVISIONS.map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="q-status">Status</label>
          <select
            id="q-status"
            className="select"
            value={group}
            onChange={e => setGroup(e.target.value as StatusGroup | '')}
          >
            <option value="">Any status</option>
            {STATUS_GROUPS.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {(lane || division || group) && (
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => {
              setLane('');
              setDivision('');
              setGroup('');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {loading && <Loading label="Loading the queue" />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && rows.length === 0 && (
        <EmptyState title="Nothing matches those filters">
          Clear a filter to widen the view.
        </EmptyState>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="req-list">
          {rows.map(r => (
            <RequestCard key={r.id} req={r} decisions={decisions} to={`/request/${r.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}
