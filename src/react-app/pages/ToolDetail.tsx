/** Tool detail — what it is, who it is for, and how to get access. */

import { Link, useParams } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Chip, EmptyState, ErrorState, Loading } from '../components/Bits';
import { endorsedAltFor } from '../lib/catalog';

export default function ToolDetail() {
  const { id } = useParams();
  const { snap, loading, error, reload } = useData();

  if (loading) return <Loading label="Loading this tool" />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const tool = snap?.catalog.find(c => c.id === id);
  if (!tool) {
    return (
      <EmptyState title="We do not have that tool on file" action={{ to: '/', label: 'Back to the catalog' }}>
        It may have been removed from the catalog, or the link may be out of date.
      </EmptyState>
    );
  }

  const alt = tool.endorsed ? null : endorsedAltFor(tool.tool, snap?.catalog ?? []);

  return (
    <div className="stack">
      <p>
        <Link to="/">← All tools</Link>
      </p>

      <header className="page__head">
        <div className="row" style={{ gap: 'var(--sp-3)' }}>
          <h1>{tool.tool}</h1>
          {tool.endorsed ? <Chip kind="endorsed">Endorsed</Chip> : <Chip>Catalogued</Chip>}
        </div>
        {tool.vendor && <p>From {tool.vendor}</p>}
      </header>

      <div className="card">
        <dl className="facts">
          <div>
            <dt>Category</dt>
            <dd>{tool.category}</dd>
          </div>
          <div>
            <dt>Divisions</dt>
            <dd>{tool.divisions && tool.divisions !== '—' ? tool.divisions : 'Not in use'}</dd>
          </div>
          <div>
            <dt>Seats</dt>
            <dd>{tool.seats && tool.seats !== '—' ? tool.seats : 'None licensed'}</dd>
          </div>
          <div>
            <dt>Data agreement</dt>
            <dd>{tool.dpa ?? 'Unknown'}</dd>
          </div>
          {tool.audience && (
            <div>
              <dt>Who it is for</dt>
              <dd>{tool.audience}</dd>
            </div>
          )}
          {tool.url && (
            <div>
              <dt>Website</dt>
              <dd>
                <a href={tool.url} target="_blank" rel="noreferrer">
                  {tool.url}
                </a>
              </dd>
            </div>
          )}
        </dl>
        {tool.note && (
          <p style={{ marginTop: 'var(--sp-4)', color: 'var(--ink-2)' }}>{tool.note}</p>
        )}
      </div>

      <section className="card">
        <h2 className="section-title">How to get access</h2>
        {tool.endorsed ? (
          <>
            <p style={{ color: 'var(--ink-2)' }}>
              {tool.tool} is already licensed{' '}
              {tool.seats && tool.seats !== '—' ? `(${tool.seats.toLowerCase()})` : ''} and has
              been reviewed for privacy. Ask Academic Software to add you and you can usually
              start the same week — no purchase, no approval chain.
            </p>
            <p className="row" style={{ marginTop: 'var(--sp-4)' }}>
              <Link className="btn" to={`/request?tool=${encodeURIComponent(tool.tool)}&type=Additional%20seats`}>
                Ask for access
              </Link>
            </p>
          </>
        ) : (
          <>
            <p style={{ color: 'var(--ink-2)' }}>
              {tool.tool} is not endorsed, which means nobody has committed to paying for it,
              supporting it, or vouching for how it handles student data.{' '}
              {alt
                ? `Woodward endorses ${alt} for this kind of work — that is usually the faster route.`
                : 'If you need it, tell us what for and we will review it.'}
            </p>
            <p className="row" style={{ marginTop: 'var(--sp-4)' }}>
              <Link className="btn" to={`/request?tool=${encodeURIComponent(tool.tool)}`}>
                Start a request
              </Link>
              {alt && (
                <Link className="btn btn--ghost" to={`/?q=${encodeURIComponent(alt)}`}>
                  Look at {alt} first
                </Link>
              )}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
