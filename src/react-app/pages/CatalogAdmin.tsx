/** Catalog admin — the only write path into the catalog. Academic Software only. */

import { useState, type FormEvent } from 'react';
import { useData } from '../data/DataProvider';
import { DATA } from '../dataSource';
import { EmptyState, ErrorState, Loading } from '../components/Bits';
import type { CatalogTool, DpaStatus } from '../domain';

const DPA_OPTIONS: DpaStatus[] = [
  'Signed - on file',
  'Requested',
  'Not required',
  'Missing',
  'Unknown',
];

const BLANK: Partial<CatalogTool> = {
  tool: '',
  vendor: '',
  category: '',
  endorsed: false,
  divisions: '',
  seats: '',
  url: '',
  note: '',
  dpa: 'Unknown',
};

export default function CatalogAdmin() {
  const { snap, loading, error, reload, me } = useData();
  const [draft, setDraft] = useState<Partial<CatalogTool> | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  if (loading) return <Loading label="Loading the catalog" rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  if (me.role !== 'Academic Software') {
    return (
      <EmptyState title="Only Academic Software edits the catalog" action={{ to: '/', label: 'Back to the catalog' }}>
        The catalog is what everybody else trusts, so it has exactly one write path.
      </EmptyState>
    );
  }

  const catalog = snap?.catalog ?? [];

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft?.tool?.trim() || !draft.category?.trim()) return;
    setSaving(true);
    setFailed(null);
    try {
      await DATA.upsertCatalog(draft);
      await reload();
      setDraft(null);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'That entry was not saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Catalog</h1>
        <p>
          What teachers see when they search, and what the endorsed-alternative check reads
          from. Endorsing a tool is a commitment to pay for it, support it, and vouch for how
          it handles student data.
        </p>
      </header>

      <div className="row">
        <button type="button" className="btn" onClick={() => setDraft({ ...BLANK })}>
          Add a tool
        </button>
      </div>

      {failed && <ErrorState message={failed} />}

      {draft && (
        <form className="card stack" onSubmit={save}>
          <h2 className="section-title">{draft.id ? `Edit ${draft.tool}` : 'New catalog entry'}</h2>
          <div className="form-grid">
            <Text label="Tool name" value={draft.tool ?? ''} onChange={v => setDraft({ ...draft, tool: v })} required />
            <Text label="Vendor" value={draft.vendor ?? ''} onChange={v => setDraft({ ...draft, vendor: v })} />
            <Text label="Category" value={draft.category ?? ''} onChange={v => setDraft({ ...draft, category: v })} required />
            <Text label="Divisions" value={draft.divisions ?? ''} onChange={v => setDraft({ ...draft, divisions: v })} help="e.g. All, or MS, US" />
            <Text label="Seats" value={draft.seats ?? ''} onChange={v => setDraft({ ...draft, seats: v })} help="e.g. Academy-wide, 180 seats, Free" />
            <Text label="Website" value={draft.url ?? ''} onChange={v => setDraft({ ...draft, url: v })} />

            <div className="field">
              <label htmlFor="c-dpa">Data agreement</label>
              <select
                id="c-dpa"
                className="select"
                value={draft.dpa ?? 'Unknown'}
                onChange={e => setDraft({ ...draft, dpa: e.target.value as DpaStatus })}
              >
                {DPA_OPTIONS.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="fieldset__legend">Endorsement</span>
              <label className="choice" style={{ alignSelf: 'start' }}>
                <input
                  type="checkbox"
                  checked={!!draft.endorsed}
                  onChange={e => setDraft({ ...draft, endorsed: e.target.checked })}
                />
                Endorsed by Woodward
              </label>
            </div>

            <div className="field span-2">
              <label htmlFor="c-note">Note</label>
              <textarea
                id="c-note"
                className="textarea"
                value={draft.note ?? ''}
                onChange={e => setDraft({ ...draft, note: e.target.value })}
                placeholder="What a teacher needs to know in one line."
              />
            </div>
          </div>

          <div className="row">
            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save to the catalog'}
            </button>
            <button className="btn btn--quiet" type="button" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <caption className="sr-only">Catalog entries</caption>
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">Category</th>
              <th scope="col">Divisions</th>
              <th scope="col">Data agreement</th>
              <th scope="col">Endorsed</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {catalog.map(t => (
              <tr key={t.id}>
                <td>
                  <b>{t.tool}</b>
                  {t.vendor && <span className="cell-sub">{t.vendor}</span>}
                </td>
                <td>{t.category}</td>
                <td>{t.divisions}</td>
                <td>
                  <span
                    className={`chip chip--${
                      t.dpa === 'Missing' ? 'stop' : t.dpa === 'Signed - on file' || t.dpa === 'Not required' ? 'ok' : 'warn'
                    }`}
                  >
                    {t.dpa ?? 'Unknown'}
                  </span>
                </td>
                <td>
                  {t.endorsed ? (
                    <span className="chip chip--endorsed">Endorsed</span>
                  ) : (
                    <span className="chip">No</span>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => setDraft({ ...t })}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Text({
  label,
  value,
  onChange,
  help,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
  required?: boolean;
}) {
  const id = `c-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input id={id} className="input" value={value} onChange={e => onChange(e.target.value)} />
      {help && <p className="field__help">{help}</p>}
    </div>
  );
}
