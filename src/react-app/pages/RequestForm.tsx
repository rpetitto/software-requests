/**
 * Request form — branching. A free tool asks nine questions; a purchase asks
 * fourteen. The student-data questions are asked in plain language, "Not sure"
 * is always on offer, and choosing it never routes you anywhere worse.
 *
 * The lane and the gates that will review are shown live while you fill it in.
 * People comply with a process they can see.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../data/DataProvider';
import { DATA } from '../dataSource';
import {
  LANE_GATES,
  laneFor,
  type Division,
  type OwningUnit,
  type SoftwareRequest,
} from '../domain';
import { DIVISIONS, endorsedAltFor, findTool } from '../lib/catalog';
import { ErrorState, Loading } from '../components/Bits';
import { todayIso } from '../lib/format';

type Tri = 'yes' | 'no' | 'unsure';
type Paid = SoftwareRequest['paid'];
type ReqType = SoftwareRequest['type'];
type Similar = 'not-meeting' | 'would-replace' | 'no' | 'unknown';

const SIMILAR_OPTIONS: { value: Similar; label: string }[] = [
  { value: 'not-meeting', label: "Yes — and it's not meeting the need" },
  { value: 'would-replace', label: 'Yes — this would replace it' },
  { value: 'no', label: 'No' },
  { value: 'unknown', label: "I don't know what the Academy already has" },
];

const TYPES: ReqType[] = [
  'New tool',
  'Renewal',
  'Additional seats',
  'Registering a tool I already use',
  'Not sure',
];

const OWNERS: OwningUnit[] = ['Academy', 'Division', 'Department', 'Grade Level', 'Individual'];
const PAID_OPTIONS: Paid[] = ['Free', 'Freemium', 'Paid', 'Not sure'];

/** "Not sure" is recorded as "no" for routing and flagged for Academic Software
 *  to confirm. It never pushes a request into a stricter lane on its own. */
const asBool = (t: Tri) => t === 'yes';

export default function RequestForm() {
  const { snap, loading, error, reload, me } = useData();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [tool, setTool] = useState(params.get('tool') ?? '');
  const [vendor, setVendor] = useState('');
  const [requester, setRequester] = useState('');
  const [division, setDivision] = useState<Division | ''>('');
  const [dept, setDept] = useState('');
  const [type, setType] = useState<ReqType>((params.get('type') as ReqType) ?? 'New tool');
  const [purpose, setPurpose] = useState('');
  const [studentLogins, setStudentLogins] = useState<Tri | ''>('');
  const [studentData, setStudentData] = useState<Tri | ''>('');
  const [sso, setSso] = useState<Tri | ''>('');
  const [paid, setPaid] = useState<Paid | ''>('');
  const [freemiumPaidTier, setFreemiumPaidTier] = useState<Tri | ''>('');
  const [cost, setCost] = useState('');
  const [seats, setSeats] = useState('');
  const [owner, setOwner] = useState<OwningUnit>('Individual');
  const [similar, setSimilar] = useState<Similar | ''>('');
  const [similarNote, setSimilarNote] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [moreNotes, setMoreNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  // Seed from the signed-in identity once it arrives, without clobbering edits.
  // Skipped while loading — otherwise this fires first with the placeholder
  // "Signed out" identity and then never corrects itself once the real one loads.
  useEffect(() => {
    if (loading) return;
    setRequester(prev => prev || me.label);
    setDivision(prev => prev || me.division);
  }, [me, loading]);

  const catalog = snap?.catalog ?? [];
  const endorsedAlt = useMemo(() => endorsedAltFor(tool, catalog), [tool, catalog]);
  const altEntry = findTool(catalog, endorsedAlt);
  const exactEntry = findTool(catalog, tool);

  // Freemium asks a follow-up: if the free tier will not cover the need, it is
  // effectively a purchase and gets the same cost questions "Paid" does. Left
  // unanswered ("" ) it stays free until the teacher says otherwise.
  const wantsPaidTier = paid === 'Freemium' && freemiumPaidTier !== '' && freemiumPaidTier !== 'no';
  const isPurchase = paid === 'Paid' || paid === 'Not sure' || wantsPaidTier;
  // Additional seats always needs a number, even for a free or freemium tool —
  // it is not "cost" information, it is "how many more".
  const asksSeatCount = isPurchase || type === 'Additional seats';

  const lane = laneFor({
    studentLogins: asBool(studentLogins || 'no'),
    studentData: asBool(studentData || 'no'),
    sso: asBool(sso || 'no'),
    endorsedAlt,
  });
  const gates = LANE_GATES[lane];
  const anyUnsure = [studentLogins, studentData, sso].includes('unsure');

  const problems: Record<string, string> = {};
  if (!tool.trim()) problems.tool = 'Tell us the name of the tool.';
  if (!purpose.trim()) problems.purpose = 'A sentence about what you want to do is enough.';
  if (!division) problems.division = 'Which division is this for?';
  if (!dept.trim()) problems.dept = 'Which department or grade is this for?';
  if (!studentLogins) problems.studentLogins = 'Pick one — "Not sure" is fine.';
  if (!studentData) problems.studentData = 'Pick one — "Not sure" is fine.';
  if (!sso) problems.sso = 'Pick one — "Not sure" is fine.';
  if (!paid) problems.paid = 'Pick one — "Not sure" is fine.';
  if (paid === 'Freemium' && !freemiumPaidTier)
    problems.freemiumPaidTier = 'Pick one — "Not sure" is fine.';
  if (isPurchase) {
    if (!vendor.trim()) problems.vendor = 'Who sells it?';
    if (!requester.trim()) problems.requester = 'Who should the licence be under?';
    if (cost === '' || Number.isNaN(Number(cost)) || Number(cost) < 0)
      problems.cost = 'A best estimate is fine — use 0 if you do not know yet.';
  }
  if (asksSeatCount && (seats === '' || Number(seats) < 1))
    problems.seats =
      type === 'Additional seats' ? 'How many more seats do you need?' : 'How many people would use it?';
  if (!similar) problems.similar = 'Pick one — "I don\'t know" is fine.';
  const valid = Object.keys(problems).length === 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    setFailed(null);
    if (!valid) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setSubmitting(true);

    // domain.ts has one free-text field for context; these three questions
    // fold into it, clearly labeled, rather than adding fields to the contract.
    const extra: string[] = [];
    if (similar === 'not-meeting' || similar === 'would-replace') {
      extra.push(
        `Already using something similar${similarNote.trim() ? `: ${similarNote.trim()}` : ' (no detail given).'}`,
      );
    } else if (similar === 'no') {
      extra.push('Not currently using anything similar.');
    } else if (similar === 'unknown') {
      extra.push("Requester doesn't know what the Academy already has for this.");
    }
    if (neededBy) extra.push(`Needed by ${neededBy}.`);
    if (moreNotes.trim()) extra.push(moreNotes.trim());
    const fullPurpose = [purpose.trim(), ...extra].join('\n\n');

    const payload: Partial<SoftwareRequest> = {
      tool: tool.trim(),
      vendor: vendor.trim() || exactEntry?.vendor || '',
      requester: requester.trim() || me.label,
      email: me.email,
      division: (division || 'Academy-wide') as Division,
      dept: dept.trim(),
      type,
      purpose: fullPurpose,
      submitted: todayIso(),
      studentLogins: asBool(studentLogins || 'no'),
      studentData: asBool(studentData || 'no'),
      sso: asBool(sso || 'no'),
      endorsedAlt,
      paid: (paid || 'Not sure') as Paid,
      cost: isPurchase ? Number(cost || 0) : 0,
      seats: asksSeatCount ? Number(seats || 0) : 0,
      owner: isPurchase ? owner : 'Individual',
      lane,
      priorDecision: null,
    };

    try {
      await DATA.submitRequest(payload);
      await reload();
      navigate('/my-requests?submitted=1');
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'The request did not go through.');
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Getting the catalog" />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const err = (key: string) => (showErrors && problems[key] ? problems[key] : null);
  const invalid = (key: string) => (showErrors && problems[key] ? true : undefined);

  return (
    <div className="stack">
      <header className="page__head">
        <h1>Start a request</h1>
        <p>
          Nothing here is a test. Answer what you know, choose “Not sure” where you do not,
          and Academic Software will fill in the rest. The panel on the right shows who will
          review it as you go.
        </p>
      </header>

      <div className="detail-grid detail-grid--form">
        <form className="stack" onSubmit={onSubmit} noValidate>
          <section className="card stack">
            <h2 className="section-title">The tool</h2>
            <div className="form-grid">
              <div className="field span-2">
                <label htmlFor="f-tool">What tool do you want to use?</label>
                <input
                  id="f-tool"
                  className="input"
                  value={tool}
                  onChange={e => setTool(e.target.value)}
                  aria-invalid={invalid('tool')}
                  aria-describedby="f-tool-help"
                />
                <p className="field__help" id="f-tool-help">
                  The name is enough. If you are not sure of the exact name, describe it.
                </p>
                {err('tool') && <p className="field__error">{err('tool')}</p>}
              </div>

              <div className="field span-2">
                <label htmlFor="f-purpose">What would you do with it?</label>
                <textarea
                  id="f-purpose"
                  className="textarea"
                  value={purpose}
                  onChange={e => setPurpose(e.target.value)}
                  aria-invalid={invalid('purpose')}
                  placeholder="e.g. Interactive simulations for the force and motion unit in 6th grade science."
                />
                {err('purpose') && <p className="field__error">{err('purpose')}</p>}
              </div>

              <div className="field">
                <label htmlFor="f-division">Division</label>
                <select
                  id="f-division"
                  className="select"
                  value={division}
                  onChange={e => setDivision(e.target.value as Division)}
                  aria-invalid={invalid('division')}
                >
                  {DIVISIONS.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="f-dept">Department or grade</label>
                <input
                  id="f-dept"
                  className="input"
                  value={dept}
                  onChange={e => setDept(e.target.value)}
                  aria-invalid={invalid('dept')}
                  placeholder="e.g. 6th Grade Science"
                />
                {err('dept') && <p className="field__error">{err('dept')}</p>}
              </div>

              <div className="field span-2">
                <label htmlFor="f-type">What kind of request is this?</label>
                <select
                  id="f-type"
                  className="select"
                  value={type}
                  onChange={e => setType(e.target.value as ReqType)}
                >
                  {TYPES.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="card stack">
            <h2 className="section-title">Students and their information</h2>
            <p className="field__help">
              These three answers decide who reviews the request. They are not about whether
              you are trusted — they are about what the law and our agreements require.
            </p>

            <TriField
              id="f-logins"
              legend="Will students log in, or create an account?"
              help="Joining with a class code and a nickname counts as logging in."
              value={studentLogins}
              onChange={setStudentLogins}
              error={err('studentLogins')}
            />
            <TriField
              id="f-data"
              legend="Will students type in their name, or upload their own work?"
              help="Anything a student writes, records, draws or uploads counts."
              value={studentData}
              onChange={setStudentData}
              error={err('studentData')}
            />
            <TriField
              id="f-sso"
              legend="Does it need to connect to our class rosters or Woodward logins?"
              help="Sometimes called SSO, Google sign-in, Clever or ClassLink."
              value={sso}
              onChange={setSso}
              error={err('sso')}
            />
          </section>

          <section className="card stack">
            <h2 className="section-title">Cost</h2>
            <fieldset>
              <legend className="fieldset__legend">Is there a cost?</legend>
              <div className="choices" style={{ marginTop: 'var(--sp-2)' }}>
                {PAID_OPTIONS.map(p => (
                  <label className="choice" key={p}>
                    <input
                      type="radio"
                      name="paid"
                      value={p}
                      checked={paid === p}
                      onChange={() => {
                        setPaid(p);
                        if (p !== 'Freemium') setFreemiumPaidTier('');
                      }}
                    />
                    {p}
                  </label>
                ))}
              </div>
              {err('paid') && <p className="field__error">{err('paid')}</p>}
            </fieldset>
            <p className="field__help">
              Cost does not decide how hard this is to approve. A free tool where students log
              in gets more review than a paid tool only staff touch.
            </p>

            {paid === 'Freemium' && (
              <TriField
                id="f-freemium-tier"
                legend="Would you need the paid tier, or does the free version cover it?"
                help="If you are not sure yet, say so — reviewers will still see a cost estimate in case it turns out you need it."
                value={freemiumPaidTier}
                onChange={setFreemiumPaidTier}
                error={err('freemiumPaidTier')}
              />
            )}

            {isPurchase && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="f-vendor">Who sells it?</label>
                  <input
                    id="f-vendor"
                    className="input"
                    value={vendor}
                    onChange={e => setVendor(e.target.value)}
                    aria-invalid={invalid('vendor')}
                  />
                  {err('vendor') && <p className="field__error">{err('vendor')}</p>}
                </div>

                <div className="field">
                  <label htmlFor="f-requester">Whose name should the licence be under?</label>
                  <input
                    id="f-requester"
                    className="input"
                    value={requester}
                    onChange={e => setRequester(e.target.value)}
                    aria-invalid={invalid('requester')}
                  />
                  {err('requester') && <p className="field__error">{err('requester')}</p>}
                </div>

                <div className="field">
                  <label htmlFor="f-cost">
                    {wantsPaidTier ? 'What would the paid tier cost per year?' : 'Cost per year (US dollars)'}
                  </label>
                  <input
                    id="f-cost"
                    className="input"
                    inputMode="decimal"
                    value={cost}
                    onChange={e => setCost(e.target.value)}
                    aria-invalid={invalid('cost')}
                    placeholder="1200"
                  />
                  {err('cost') && <p className="field__error">{err('cost')}</p>}
                </div>

                <div className="field span-2">
                  <label htmlFor="f-owner">Who would pay for it?</label>
                  <select
                    id="f-owner"
                    className="select"
                    value={owner}
                    onChange={e => setOwner(e.target.value as OwningUnit)}
                  >
                    {OWNERS.map(o => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  <p className="field__help">
                    If you are not certain, pick the closest one. Academic Software confirms
                    the charge code before anything is bought.
                  </p>
                </div>
              </div>
            )}

            {asksSeatCount && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="f-seats">
                    {type === 'Additional seats' ? 'How many more seats do you need?' : 'How many people would use it?'}
                  </label>
                  <input
                    id="f-seats"
                    className="input"
                    inputMode="numeric"
                    value={seats}
                    onChange={e => setSeats(e.target.value)}
                    aria-invalid={invalid('seats')}
                    placeholder={type === 'Additional seats' ? '30' : '120'}
                  />
                  {err('seats') && <p className="field__error">{err('seats')}</p>}
                </div>
              </div>
            )}
          </section>

          <section className="card stack">
            <h2 className="section-title">Why this tool</h2>

            <fieldset>
              <legend className="fieldset__legend">Are you already using something similar?</legend>
              <div className="choices" style={{ marginTop: 'var(--sp-2)' }}>
                {SIMILAR_OPTIONS.map(o => (
                  <label className="choice" key={o.value}>
                    <input
                      type="radio"
                      name="similar"
                      value={o.value}
                      checked={similar === o.value}
                      onChange={() => setSimilar(o.value)}
                    />
                    {o.label}
                  </label>
                ))}
              </div>
              {err('similar') && <p className="field__error">{err('similar')}</p>}
            </fieldset>

            {(similar === 'not-meeting' || similar === 'would-replace') && (
              <div className="field">
                <label htmlFor="f-similar-note">Which tool — and what's missing from it?</label>
                <input
                  id="f-similar-note"
                  className="input"
                  value={similarNote}
                  onChange={e => setSimilarNote(e.target.value)}
                  placeholder="e.g. Quizlet — no live game mode for review days"
                />
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="f-needed-by">When do you need it by? (optional)</label>
                <input
                  id="f-needed-by"
                  className="input"
                  type="date"
                  value={neededBy}
                  onChange={e => setNeededBy(e.target.value)}
                />
              </div>

              <div className="field span-2">
                <label htmlFor="f-more-notes">Anything else we should know? (optional)</label>
                <textarea
                  id="f-more-notes"
                  className="textarea"
                  value={moreNotes}
                  onChange={e => setMoreNotes(e.target.value)}
                />
              </div>
            </div>
          </section>

          {failed && <ErrorState message={failed} />}

          <div className="row">
            <button className="btn" type="submit" disabled={submitting}>
              {submitting ? 'Sending…' : 'Send this request'}
            </button>
            <button
              className="btn btn--quiet"
              type="button"
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
          {showErrors && !valid && (
            <p className="field__error" role="alert">
              A few answers are still missing — they are marked above.
            </p>
          )}
        </form>

        <aside className="stack stack--tight">
          {endorsedAlt && (
            <div className="banner banner--endorsed">
              <p className="banner__headline">Woodward already endorses {endorsedAlt}</p>
              <p className="banner__detail">
                {[altEntry?.category, altEntry?.seats, altEntry?.note]
                  .filter(Boolean)
                  .join(' · ') || 'Already licensed'}
                . You can still ask for {tool.trim() || 'this'} — reviewers will just want to
                know what {endorsedAlt} does not do.
              </p>
            </div>
          )}

          <div className="lane-preview">
            <p className="section-title" style={{ marginBottom: 'var(--sp-2)' }}>
              Who will review this
            </p>
            <p className="lane-preview__lane">{lane}</p>
            <ul className="gate-preview">
              {gates.map(g => (
                <li key={g}>
                  <span className="gate-preview__dot" />
                  {g}
                  {g === 'Academic Software' && (
                    <span style={{ color: 'var(--ink-3)', fontSize: 'var(--step--1)' }}>
                      (recommends)
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="field__help" style={{ marginTop: 'var(--sp-3)' }}>
              {gates.length === 1
                ? 'One review, because this matches something we already endorse.'
                : gates.length === 2
                  ? 'Two reviews, because no student information is involved.'
                  : 'Four reviews, because students log in or their information is involved.'}
            </p>
            {!(studentLogins && studentData && sso) && (
              <p className="field__help" style={{ marginTop: 'var(--sp-3)' }}>
                This updates as you answer the three questions about students. Cost never
                changes it.
              </p>
            )}
            {anyUnsure && (
              <p className="field__help" style={{ marginTop: 'var(--sp-3)' }}>
                You answered “Not sure” somewhere. That is recorded as a question for Academic
                Software, not as a “no” — if the answer turns out to be yes, they add the
                extra reviewers for you.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function TriField({
  id,
  legend,
  help,
  value,
  onChange,
  error,
}: {
  id: string;
  legend: string;
  help: string;
  value: Tri | '';
  onChange: (v: Tri) => void;
  error: string | null;
}) {
  return (
    <fieldset>
      <legend className="fieldset__legend">{legend}</legend>
      <p className="field__help" style={{ marginTop: 'var(--sp-1)' }}>
        {help}
      </p>
      <div className="choices" style={{ marginTop: 'var(--sp-3)' }}>
        {(
          [
            ['yes', 'Yes'],
            ['no', 'No'],
            ['unsure', 'Not sure'],
          ] as const
        ).map(([v, label]) => (
          <label className="choice" key={v}>
            <input
              type="radio"
              name={id}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
            />
            {label}
          </label>
        ))}
      </div>
      {error && <p className="field__error">{error}</p>}
    </fieldset>
  );
}
