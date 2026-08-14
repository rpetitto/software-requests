/**
 * Request detail — precedent first, then the submission, then every gate's
 * decision with who made it and when, then my own decision entry.
 *
 * A Deny cannot be submitted without a reason code. An unexplained no sends a
 * teacher off to buy the tool themselves, and then we lose the record entirely.
 */

import { useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { DATA } from '../dataSource';
import {
  decisionsFor,
  gatesFor,
  isDeny,
  overruled,
  segStateOf,
  statusOf,
  type Decision,
  type Gate,
  type GateDecision,
  type ReasonCode,
  type SoftwareRequest,
} from '../domain';
import { GateRail } from '../components/GateRail';
import { Chip, EmptyState, ErrorState, Loading, StatusPill } from '../components/Bits';
import { PrecedentBanner } from '../components/PrecedentBanner';
import { longDate, money, sinceLabel, todayIso } from '../lib/format';
import { nextStepFor } from '../lib/nextStep';
import { contestedDays, isContested, isGateRole } from '../lib/queries';

const REASONS: ReasonCode[] = [
  'Meets need - no objection',
  'Duplicate of endorsed tool',
  'Privacy / DPA gap',
  'No curricular alignment',
  'Unsupported platform',
  'Superseded by another tool',
  'Insufficient information',
  'Cost not justified',
];

const METHODS: NonNullable<Decision['recordedMethod']>[] = [
  'App',
  'Email',
  'Meeting / verbal',
  'Manual backfill',
];

const OVERRIDES = [
  'Blocked — awaiting vendor agreement',
  'Blocked — awaiting budget',
  'Withdrawn',
  'Superseded',
];

export default function RequestDetail() {
  const { id } = useParams();
  const { snap, loading, error, reload } = useData();

  if (loading) return <Loading label="Loading this request" rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const req = snap?.requests.find(r => r.id === id);
  if (!req) {
    return (
      <EmptyState title="We cannot find that request" action={{ to: '/queue', label: 'Back to the queue' }}>
        It may have been withdrawn, or you may not have access to it.
      </EmptyState>
    );
  }

  return <Detail req={req} />;
}

function Detail({ req }: { req: SoftwareRequest }) {
  const { snap, reload, me } = useData();
  const decisions = snap?.decisions ?? [];
  const catalog = snap?.catalog ?? [];

  const status = statusOf(req, decisions);
  const gates = gatesFor(req);
  const mine = decisions.filter(d => d.req === req.id);
  const contested = isContested(req, decisions);
  const next = nextStepFor(req, decisions);

  const isAS = me.role === 'Academic Software';
  const isRequester = req.email.toLowerCase() === me.email.toLowerCase();
  const myGate: Gate | null = isGateRole(me.role) && gates.includes(me.role) ? me.role : null;
  const alreadyRecorded = myGate ? mine.some(d => d.gate === myGate) : false;

  const openGates = gates.filter(g => !mine.some(d => d.gate === g));
  const canRecord = (myGate && !alreadyRecorded) || isAS;

  return (
    <div className="stack">
      <p>
        <Link to="/queue">← Back to the queue</Link>
      </p>

      {/* Precedent, above everything else. */}
      <PrecedentBanner req={req} catalog={catalog} />

      <header className="detail-head stack stack--tight">
        <div className="row row--between">
          <div>
            <h1>{req.tool}</h1>
            <p style={{ color: 'var(--ink-3)', marginTop: 'var(--sp-1)' }}>
              {req.requester} · {req.division} · {req.dept} · {req.id}
            </p>
          </div>
          <div className="row" style={{ gap: 'var(--sp-2)' }}>
            <StatusPill req={req} decisions={decisions} />
            <Chip kind="lane">{req.lane} lane</Chip>
            {contested && req.contestedSince && (
              <Chip kind="warn">Contested {sinceLabel(contestedDays(req))}</Chip>
            )}
          </div>
        </div>

        <GateRail req={req} decisions={decisions} large />
        <p style={{ color: 'var(--ink-2)', fontSize: 'var(--step--1)' }}>
          {gates.length} {gates.length === 1 ? 'gate' : 'gates'} apply · {status.n} of{' '}
          {status.m} recorded ·{' '}
          {openGates.length ? `still to review: ${openGates.join(', ')}` : 'all reviews in'}
        </p>

        <div className="banner banner--info">
          {!isRequester && (
            <p className="section-title" style={{ marginBottom: 'var(--sp-2)' }}>
              What {req.requester} is told right now
            </p>
          )}
          <p className="banner__headline">{next.headline}</p>
          <p className="banner__detail">{next.detail}</p>
        </div>
      </header>

      <div className="detail-grid">
        <div className="stack">
          <section className="card">
            <h2 className="section-title">What was asked for</h2>
            <p style={{ marginBottom: 'var(--sp-4)' }}>{req.purpose}</p>
            <dl className="facts">
              <div>
                <dt>Request type</dt>
                <dd>{req.type}</dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>{longDate(req.submitted)}</dd>
              </div>
              <div>
                <dt>Vendor</dt>
                <dd>{req.vendor || '—'}</dd>
              </div>
              <div>
                <dt>Cost</dt>
                <dd>
                  {money(req.cost)}
                  <span className="cell-sub">{req.paid}</span>
                </dd>
              </div>
              <div>
                <dt>Seats</dt>
                <dd>{req.seats || '—'}</dd>
              </div>
              <div>
                <dt>Paid by</dt>
                <dd>{req.owner}</dd>
              </div>
              <div>
                <dt>Students log in</dt>
                <dd>{req.studentLogins ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Student work or names</dt>
                <dd>{req.studentData ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Needs rostering</dt>
                <dd>{req.sso ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Requester</dt>
                <dd>{req.email}</dd>
              </div>
            </dl>
          </section>

          <section className="card">
            <h2 className="section-title">Gate decisions</h2>
            <div className="gate-log">
              {gates.map(gate => {
                const d = mine.find(x => x.gate === gate);
                if (!d) {
                  return (
                    <div className="gate-entry" key={gate}>
                      <p className="gate-entry__gate">{gate}</p>
                      <p className="gate-entry__who">No decision recorded yet.</p>
                    </div>
                  );
                }
                return <GateEntry key={gate} d={d} req={req} all={decisions} />;
              })}

              {mine
                .filter(d => d.gate === 'Deliberation')
                .map(d => (
                  <GateEntry key={d.id} d={d} req={req} all={decisions} />
                ))}
            </div>
          </section>

          {canRecord && (
            <DecisionForm
              req={req}
              gates={gates}
              openGates={openGates}
              myGate={myGate}
              isAS={isAS}
              contested={contested}
              reviewerName={me.label}
              onSaved={reload}
            />
          )}

          {!canRecord && myGate && alreadyRecorded && (
            <div className="card">
              <h2 className="section-title">Your review</h2>
              <p style={{ color: 'var(--ink-2)' }}>
                You already recorded a decision for {myGate}. To change it, ask Academic
                Software — decisions are kept rather than overwritten so the history stays
                honest.
              </p>
            </div>
          )}
        </div>

        <aside className="stack stack--tight">
          {isAS && <OverrideCard req={req} onSaved={reload} />}
          <div className="card">
            <h2 className="section-title">Routing</h2>
            <p style={{ color: 'var(--ink-2)', fontSize: 'var(--step--1)' }}>
              This is the <b>{req.lane}</b> lane because{' '}
              {req.studentLogins || req.studentData || req.sso
                ? 'students log in, their work is involved, or it connects to our rosters.'
                : req.endorsedAlt
                  ? `Woodward already endorses ${req.endorsedAlt} for this need.`
                  : 'no student information is involved and nothing endorsed covers it.'}{' '}
              Cost is not part of that calculation.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function GateEntry({
  d,
  req,
  all,
}: {
  d: Decision;
  req: SoftwareRequest;
  all: Decision[];
}) {
  const state = segStateOf(d);
  return (
    <div className={`gate-entry gate-entry--${state}`}>
      <div className="row row--between" style={{ gap: 'var(--sp-2)' }}>
        <p className="gate-entry__gate">
          {d.gate} — {d.decision}
        </p>
        <span className={`chip chip--${state === 'approve' ? 'ok' : state === 'deny' ? 'stop' : state === 'conditions' ? 'warn' : 'info'}`}>
          {d.reason}
        </span>
      </div>
      <p className="gate-entry__who">
        {d.reviewer} · {longDate(d.date)}
        {d.recordedMethod && d.recordedMethod !== 'App' && ` · recorded by ${d.recordedBy ?? d.reviewer} (${d.recordedMethod.toLowerCase()})`}
        {d.revisitAfter && ` · revisit window opens ${longDate(d.revisitAfter)}`}
      </p>
      {d.note && <p className="gate-entry__note">{d.note}</p>}
      {overruled(d, req, all) && (
        <p className="gate-entry__flag">
          Overruled — this objection is on the record and the request was approved anyway.
        </p>
      )}
    </div>
  );
}

function DecisionForm({
  req,
  gates,
  openGates,
  myGate,
  isAS,
  contested,
  reviewerName,
  onSaved,
}: {
  req: SoftwareRequest;
  gates: Gate[];
  openGates: Gate[];
  myGate: Gate | null;
  isAS: boolean;
  contested: boolean;
  reviewerName: string;
  onSaved: () => Promise<void>;
}) {
  const selectable: Gate[] = useMemo(() => {
    const list = isAS ? [...gates] : myGate ? [myGate] : [];
    if (isAS && contested) list.push('Deliberation');
    return list;
  }, [isAS, gates, myGate, contested]);

  const [gate, setGate] = useState<Gate>(
    myGate && openGates.includes(myGate) ? myGate : (openGates[0] ?? selectable[0] ?? 'Academic Software'),
  );
  const [decision, setDecision] = useState<GateDecision | ''>('');
  const [reason, setReason] = useState<ReasonCode | ''>('');
  const [note, setNote] = useState('');
  const [reviewer, setReviewer] = useState(reviewerName);
  const [method, setMethod] = useState<NonNullable<Decision['recordedMethod']>>('App');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const options = decisionsFor(gate);
  const denying = !!decision && isDeny(decision);
  const reasonMissing = !reason;

  function pickDecision(d: GateDecision) {
    setDecision(d);
    // A denial must be justified explicitly; an approval gets a sensible default.
    setReason(isDeny(d) ? '' : 'Meets need - no objection');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    setFailed(null);
    if (!decision || reasonMissing) return;

    setSaving(true);
    try {
      await DATA.saveDecision({
        req: req.id,
        gate,
        reviewer: reviewer.trim() || reviewerName,
        decision,
        reason: reason as ReasonCode,
        note: note.trim() || undefined,
        date: todayIso(),
        recordedMethod: method,
      });
      await onSaved();
      setDecision('');
      setReason('');
      setNote('');
      setShowErrors(false);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'That decision was not saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <h2 className="section-title">Record your review</h2>

      {gate === 'Academic Software' && (
        <p className="field__help">
          Academic Software recommends. This review is required before the request can
          complete, but it does not approve or deny the purchase.
        </p>
      )}

      {selectable.length > 1 && (
        <div className="field">
          <label htmlFor="d-gate">Recording for</label>
          <select
            id="d-gate"
            className="select"
            value={gate}
            onChange={e => {
              setGate(e.target.value as Gate);
              setDecision('');
              setReason('');
            }}
          >
            {selectable.map(g => (
              <option key={g} value={g}>
                {g}
                {g === 'Deliberation' ? ' (resolves the conflict)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="fieldset__legend">Decision</legend>
        <div className="choices" style={{ marginTop: 'var(--sp-2)' }}>
          {options.map(o => (
            <label className="choice" key={o}>
              <input
                type="radio"
                name="decision"
                value={o}
                checked={decision === o}
                onChange={() => pickDecision(o)}
              />
              {o}
            </label>
          ))}
        </div>
        {showErrors && !decision && <p className="field__error">Choose a decision.</p>}
      </fieldset>

      <div className="field">
        <label htmlFor="d-reason">
          Reason code{denying ? ' (required for a no)' : ''}
        </label>
        <select
          id="d-reason"
          className="select"
          value={reason}
          onChange={e => setReason(e.target.value as ReasonCode)}
          aria-invalid={showErrors && reasonMissing ? true : undefined}
        >
          <option value="">Choose a reason…</option>
          {REASONS.map(r => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        {denying && (
          <p className="field__help">
            The requester sees this. A no without a reason is the fastest way to lose the
            record entirely — they will buy it themselves.
          </p>
        )}
        {showErrors && reasonMissing && (
          <p className="field__error">
            {denying
              ? 'A denial cannot be saved without a reason code.'
              : 'Pick the reason code that fits.'}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="d-note">Note to the requester</label>
        <textarea
          id="d-note"
          className="textarea"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder={
            denying
              ? 'What would you say to them in the hallway? Say that, plus what to do instead.'
              : 'Anything they should know before they start.'
          }
        />
      </div>

      {isAS && (
        <div className="form-grid">
          <div className="field">
            <label htmlFor="d-reviewer">Reviewer</label>
            <input
              id="d-reviewer"
              className="input"
              value={reviewer}
              onChange={e => setReviewer(e.target.value)}
            />
            <p className="field__help">Change this when you are backfilling for somebody else.</p>
          </div>
          <div className="field">
            <label htmlFor="d-method">How was it given?</label>
            <select
              id="d-method"
              className="select"
              value={method}
              onChange={e => setMethod(e.target.value as NonNullable<Decision['recordedMethod']>)}
            >
              {METHODS.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {failed && <ErrorState message={failed} />}

      <div className="row">
        <button className="btn" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save this decision'}
        </button>
      </div>
    </form>
  );
}

function OverrideCard({ req, onSaved }: { req: SoftwareRequest; onSaved: () => Promise<void> }) {
  const [value, setValue] = useState(req.statusOverride ?? '');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  async function save(next: string) {
    setSaving(true);
    setFailed(null);
    try {
      await DATA.setOverride(req.id, next || null);
      await onSaved();
      setValue(next);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'That status was not saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card stack stack--tight">
      <h2 className="section-title">Set a status by hand</h2>
      <div className="field">
        <label htmlFor="o-status">Status</label>
        <select
          id="o-status"
          className="select"
          value={value}
          disabled={saving}
          onChange={e => void save(e.target.value)}
        >
          <option value="">Follow the gate decisions</option>
          {OVERRIDES.map(o => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <p className="field__help">
          Use this when something outside the gates is holding the request up. Gate decisions
          already recorded are kept either way.
        </p>
      </div>
      {failed && <p className="field__error">{failed}</p>}
    </div>
  );
}
