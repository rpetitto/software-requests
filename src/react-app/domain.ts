/**
 * domain.ts — types, configuration, and derived logic.
 *
 * This file is the contract. Do NOT let a UI generator rewrite it.
 * Every rule the PRD describes lives here exactly once. Components read
 * from these functions; they never re-implement the rules inline.
 */

/* ------------------------------------------------------------------ types */

export type Gate =
  | 'Building Admin'
  | 'Academic Software'
  | 'IT'
  | 'Curriculum & Instruction'
  | 'Deliberation';

export type Lane = 'Endorsed match' | 'Standard' | 'Elevated';

export type Division =
  | 'Primary School' | 'Lower School' | 'Middle School'
  | 'Upper School' | 'Woodward North' | 'Athletics'
  | 'Academy-wide' | 'Other';

export type GateDecision =
  | 'Approve' | 'Approve with conditions' | 'Deny' | 'Needs more info'
  | 'Recommend' | 'Recommend with conditions' | 'Do not recommend';

export type ReasonCode =
  | 'Duplicate of endorsed tool' | 'Privacy / DPA gap'
  | 'No curricular alignment' | 'Unsupported platform'
  | 'Superseded by another tool' | 'Insufficient information'
  | 'Cost not justified' | 'Meets need - no objection';

export type StatusKind = 'mute' | 'ok' | 'warn' | 'stop';

export type OwningUnit = 'Academy' | 'Division' | 'Department' | 'Grade Level' | 'Individual';

export type DpaStatus =
  | 'Signed - on file' | 'Requested' | 'Not required' | 'Missing' | 'Unknown';

export type ResolutionMode = 'Direct (two gates)' | 'Standing group' | 'VP of Academics';

export interface CatalogTool {
  id: string;
  tool: string;
  vendor?: string;
  category: string;
  endorsed: boolean;
  divisions: string;
  audience?: string;
  seats?: string;
  url?: string;
  note?: string;
  dpa?: DpaStatus;
}

export interface SoftwareRequest {
  id: string;                    // REQ-0007 — stable, never reused
  tool: string;
  vendor?: string;
  requester: string;
  email: string;
  division: Division;
  dept: string;
  type: 'New tool' | 'Renewal' | 'Additional seats'
      | 'Registering a tool I already use' | 'Not sure';
  purpose: string;
  submitted: string;             // ISO date

  /* lane inputs — see laneFor() */
  studentLogins: boolean;
  studentData: boolean;
  sso: boolean;
  endorsedAlt: string | null;    // catalog tool name, or null

  /* commercial */
  paid: 'Paid' | 'Free' | 'Freemium' | 'Not sure';
  cost: number;
  seats: number;
  owner: OwningUnit;

  /* routing + precedent */
  lane: Lane;
  priorRequestId?: string | null;
  priorDecision?: { date: string; reason: ReasonCode; expires: string } | null;

  /* workflow */
  statusOverride?: string | null;   // 'Blocked — …', 'Withdrawn', 'Superseded'
  contestedSince?: string | null;
  resolutionMode?: ResolutionMode;
}

export interface Decision {
  id: string;
  req: string;                   // FK -> SoftwareRequest.id
  gate: Gate;
  reviewer: string;
  reviewerEmail?: string;
  decision: GateDecision;
  reason: ReasonCode;
  note?: string;
  date: string;                  // ISO date
  recordedBy?: string;           // differs from reviewer on backfill
  recordedMethod?: 'App' | 'Email' | 'Meeting / verbal' | 'Manual backfill';
  revisitAfter?: string | null;  // set by revisitAfter()
}

export interface LedgerRow {
  id: string;                    // LED-0001
  fy: string;                    // 'FY2025-26'
  tool: string;
  catalogId?: string;
  vendor?: string;
  unit: OwningUnit;
  division: Division;
  dept?: string;
  owner: string;                 // named account owner
  chargeCode?: string;
  amount: number;
  seats: number;
  source: 'Institutional' | 'Department' | 'Individual/Teacher'
        | 'Free/No-Cost' | 'Unknown';
  method?: string;
  purchased?: string;
  renewal?: string;
  autoRenew?: boolean;
  dpa: DpaStatus;
  confidence: 'Verified' | 'Inferred from P-card' | 'Self-reported' | 'Unknown';
  decision: 'Renew' | 'Renegotiate' | 'Consolidate into existing license'
          | 'Sunset' | 'TBD';
  linkedRequestId?: string;
}

/* ---------------------------------------------------------- configuration */

export const GATE_ORDER: Gate[] =
  ['Building Admin', 'Academic Software', 'IT', 'Curriculum & Instruction'];

export const LANE_GATES: Record<Lane, Gate[]> = {
  'Endorsed match': ['Academic Software'],
  'Standard':       ['Building Admin', 'Academic Software'],
  'Elevated':       GATE_ORDER,
};

/** Academic Software recommends; it cannot approve or veto. */
export const AS_DECISIONS: GateDecision[] =
  ['Recommend', 'Recommend with conditions', 'Do not recommend', 'Needs more info'];

export const APPROVER_DECISIONS: GateDecision[] =
  ['Approve', 'Approve with conditions', 'Deny', 'Needs more info'];

export const decisionsFor = (gate: Gate): GateDecision[] =>
  gate === 'Academic Software' ? AS_DECISIONS : APPROVER_DECISIONS;

export const DENIAL_EXPIRY_MONTHS = 24;

/* ------------------------------------------------------------ derived logic */

export const isDeny = (d: GateDecision) => d === 'Deny' || d === 'Do not recommend';
export const isOk = (d: GateDecision) =>
  d.startsWith('Approve') || (d.startsWith('Recommend') && d !== 'Do not recommend');

/**
 * Lane is computed from risk, never from cost.
 * A free tool with student logins is Elevated. A paid staff-only tool is Standard.
 */
export function laneFor(r: Pick<SoftwareRequest,
  'studentLogins' | 'studentData' | 'sso' | 'endorsedAlt'>): Lane {
  if (r.studentLogins || r.studentData || r.sso) return 'Elevated';
  if (r.endorsedAlt) return 'Endorsed match';
  return 'Standard';
}

export const gatesFor = (r: SoftwareRequest): Gate[] => LANE_GATES[r.lane] ?? [];

export interface Status { label: string; kind: StatusKind; n: number; m: number }

export function statusOf(req: SoftwareRequest, all: Decision[]): Status {
  const gates = gatesFor(req);
  const m = gates.length;
  const mine = all.filter(d => d.req === req.id && d.gate !== 'Deliberation');
  const n = mine.length;

  if (req.statusOverride) {
    const kind: StatusKind =
      req.statusOverride.startsWith('Blocked') ? 'warn'
      : req.statusOverride === 'Withdrawn' || req.statusOverride === 'Superseded' ? 'mute'
      : 'mute';
    return { label: req.statusOverride, kind, n, m };
  }

  // Deliberation resolves without erasing the gate votes that conflicted.
  const delib = all.find(d => d.req === req.id && d.gate === 'Deliberation');
  if (delib) return isDeny(delib.decision)
    ? { label: 'Denied', kind: 'stop', n, m }
    : { label: 'Approved', kind: 'ok', n, m };

  if (n < m) return { label: `Awaiting review (${n} of ${m})`, kind: 'mute', n, m };

  const denies = mine.filter(d => isDeny(d.decision)).length;
  const oks = mine.filter(d => isOk(d.decision)).length;

  // No short-circuit: disagreement escalates, it does not resolve.
  if (denies > 0 && oks > 0)
    return { label: 'Contested — deliberation required', kind: 'warn', n, m };
  if (denies > 0) return { label: 'Denied', kind: 'stop', n, m };

  return mine.some(d => d.decision.includes('conditions'))
    ? { label: 'Approved with conditions', kind: 'ok', n, m }
    : { label: 'Approved', kind: 'ok', n, m };
}

export type SegState = 'na' | 'approve' | 'conditions' | 'deny' | 'info';

export function segStateOf(d?: Decision): SegState {
  if (!d) return 'na';
  if (d.decision === 'Needs more info') return 'info';
  if (isDeny(d.decision)) return 'deny';
  if (d.decision.includes('conditions')) return 'conditions';
  return 'approve';
}

/** Gate rail: one segment per applicable gate. Count === lane. */
export function railFor(req: SoftwareRequest, all: Decision[]) {
  return gatesFor(req).map(gate => {
    const d = all.find(x => x.req === req.id && x.gate === gate);
    return { gate, state: segStateOf(d), decision: d ?? null };
  });
}

export function revisitAfter(decisionDate: string): string {
  const d = new Date(decisionDate);
  d.setMonth(d.getMonth() + DENIAL_EXPIRY_MONTHS);
  return d.toISOString().slice(0, 10);
}

export const isExpired = (iso?: string | null) =>
  !!iso && new Date(iso) < new Date();

/** Flagged when a request is approved despite a recorded objection. */
export function overruled(d: Decision, req: SoftwareRequest, all: Decision[]): boolean {
  return isDeny(d.decision) && statusOf(req, all).label.startsWith('Approved');
}

export interface Precedent {
  kind: 'endorsed' | 'prior-denial' | 'prior-denial-expired' | 'clear';
  headline: string;
  detail: string;
}

/** Drives the banner that must appear above the fold and in the email. */
export function precedentFor(req: SoftwareRequest, catalog: CatalogTool[]): Precedent[] {
  const out: Precedent[] = [];

  if (req.priorDecision) {
    const expired = isExpired(req.priorDecision.expires);
    out.push({
      kind: expired ? 'prior-denial-expired' : 'prior-denial',
      headline: `Previously denied ${req.priorDecision.date}${expired ? ' (expired)' : ''}`,
      detail: expired
        ? `${req.priorDecision.reason}. The ${DENIAL_EXPIRY_MONTHS}-month revisit window has passed.`
        : `${req.priorDecision.reason}. Revisit window opens ${req.priorDecision.expires}.`,
    });
  }

  if (req.endorsedAlt) {
    const alt = catalog.find(c => c.tool === req.endorsedAlt);
    out.push({
      kind: 'endorsed',
      headline: `Woodward already endorses ${req.endorsedAlt}`,
      detail: [alt?.category, alt?.seats, alt?.note].filter(Boolean).join(' · ')
              || 'Already licensed.',
    });
  }

  if (!out.length) out.push({
    kind: 'clear',
    headline: 'No endorsed equivalent and no prior decision on file',
    detail: 'This appears to be a genuinely new request.',
  });

  return out;
}

/** Same tool bought more than once in the same fiscal year. */
export function duplicateBuys(ledger: LedgerRow[]): LedgerRow[] {
  return ledger.filter(l =>
    ledger.filter(x => x.tool === l.tool && x.fy === l.fy).length > 1);
}

export function ledgerPivot(ledger: LedgerRow[]) {
  const fys = [...new Set(ledger.map(l => l.fy))].sort().reverse();
  const tools = [...new Set(ledger.map(l => l.tool))].sort();
  return {
    fys,
    rows: tools.map(tool => ({
      tool,
      units: [...new Set(ledger.filter(l => l.tool === tool).map(l => l.unit))],
      cells: fys.map(fy => {
        const rows = ledger.filter(l => l.tool === tool && l.fy === fy);
        return { fy, total: rows.reduce((a, b) => a + b.amount, 0), count: rows.length };
      }),
    })),
  };
}

/* Visibility. Enforce server-side too — this is convenience, not security. */
export function canSee(role: Gate | 'Faculty', user: string,
                       req: SoftwareRequest, userDivision?: Division): boolean {
  if (role === 'Academic Software') return true;
  if (role === 'Faculty') return req.email === user;
  if (role === 'Building Admin') return req.division === userDivision;
  return true; // IT, C&I see all
}
