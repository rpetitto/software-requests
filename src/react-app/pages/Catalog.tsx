/**
 * Catalog — the landing screen, and the front door to requesting.
 *
 * The request path only appears once a search has come back with no endorsed
 * match. Offering it sooner teaches people to skip the catalog.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { Chip, EmptyState, ErrorState, Loading, SearchIcon } from '../components/Bits';
import { DIVISIONS, categoriesOf, matchesQuery, servesDivision } from '../lib/catalog';
import type { CatalogTool, Division } from '../domain';

export default function Catalog() {
  const { snap, loading, error, reload } = useData();
  const [query, setQuery] = useState('');
  const [division, setDivision] = useState<Division | ''>('');
  const [category, setCategory] = useState('');

  const catalog = snap?.catalog ?? [];
  const categories = useMemo(() => categoriesOf(catalog), [catalog]);

  const results = useMemo(
    () =>
      catalog.filter(
        t =>
          matchesQuery(t, query) &&
          (!division || servesDivision(t, division)) &&
          (!category || t.category === category),
      ),
    [catalog, query, division, category],
  );

  const endorsed = results.filter(t => t.endorsed);
  const alsoKnown = results.filter(t => !t.endorsed);
  const searched = query.trim().length > 0;
  const noEndorsedMatch = searched && endorsed.length === 0;

  return (
    <div className="stack">
      <header className="page__head">
        <h1>What are you trying to do?</h1>
        <p>
          Search by the name of a tool or by what you need it for. Tools Woodward endorses
          are already licensed, already reviewed for privacy, and free to you — start there.
        </p>
      </header>

      <div className="stack stack--tight">
        <div className="searchbar">
          <div className="searchbar__field">
            <SearchIcon />
            <label className="sr-only" htmlFor="catalog-search">
              Search tools by name or need
            </label>
            <input
              id="catalog-search"
              className="input"
              type="search"
              placeholder="Try “quiz games”, “digital books”, or “Nearpod”"
              value={query}
              onChange={e => setQuery(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="filters">
          <div className="field">
            <label htmlFor="filter-division">Division</label>
            <select
              id="filter-division"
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
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select"
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {(query || division || category) && (
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => {
                setQuery('');
                setDivision('');
                setCategory('');
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && <Loading label="Loading the catalog" />}
      {error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <>
          {noEndorsedMatch && (
            <div className="banner banner--info">
              <p className="banner__headline">
                Nothing endorsed matches “{query.trim()}”
              </p>
              <p className="banner__detail">
                {alsoKnown.length > 0
                  ? 'We know about the tools below, but none of them is endorsed for your use. Tell us what you need and we will review it.'
                  : 'That is worth knowing about. Tell us what you need and we will review it — most requests are answered within two weeks.'}
              </p>
              <p style={{ marginTop: 'var(--sp-4)' }}>
                <Link className="btn" to={`/request?tool=${encodeURIComponent(query.trim())}`}>
                  Start a request for “{query.trim()}”
                </Link>
              </p>
            </div>
          )}

          {endorsed.length > 0 && (
            <section>
              <div className="group-head">
                <h2>Endorsed by Woodward</h2>
                <span className="group-head__line" />
                <span className="chip chip--endorsed">{endorsed.length}</span>
              </div>
              <div className="tool-list">
                {endorsed.map(t => (
                  <ToolCard key={t.id} tool={t} />
                ))}
              </div>
            </section>
          )}

          {alsoKnown.length > 0 && (
            <section>
              <div className="group-head">
                <h2>Also in use, not endorsed</h2>
                <span className="group-head__line" />
                <span className="chip">{alsoKnown.length}</span>
              </div>
              <div className="tool-list">
                {alsoKnown.map(t => (
                  <ToolCard key={t.id} tool={t} />
                ))}
              </div>
            </section>
          )}

          {results.length === 0 && !searched && (
            <EmptyState title="Nothing matches those filters yet">
              Widen the division or category, or search for what you want to do with
              students.
            </EmptyState>
          )}
        </>
      )}
    </div>
  );
}

function ToolCard({ tool }: { tool: CatalogTool }) {
  return (
    <Link
      to={`/tool/${tool.id}`}
      className={`tool-card${tool.endorsed ? ' tool-card--endorsed' : ''}`}
    >
      <div className="tool-card__top">
        <span className="tool-card__name">{tool.tool}</span>
        {tool.endorsed ? (
          <Chip kind="endorsed">Endorsed</Chip>
        ) : (
          <Chip>Catalogued</Chip>
        )}
        {tool.dpa === 'Missing' && <Chip kind="stop">No DPA</Chip>}
      </div>
      <p className="tool-card__meta">
        {[tool.category, tool.vendor, tool.divisions, tool.seats]
          .filter(v => v && v !== '—')
          .join(' · ')}
      </p>
      {tool.note && <p className="tool-card__note">{tool.note}</p>}
    </Link>
  );
}
