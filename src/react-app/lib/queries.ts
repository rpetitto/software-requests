/**
 * queries.ts — list shaping for the approver screens. Declared once here so no
 * screen re-implements "which requests can I see" or "is this contested".
 * All of it delegates to domain.ts for the actual rules.
 */

import {
  canSee,
  gatesFor,
  statusOf,
  type Decision,
  type Gate,
  type SoftwareRequest,
} from '../domain';
import type { Identity } from '../data/DataProvider';
import { daysSince } from './format';

export const GATE_ROLES: Gate[] = [
  'Building Admin',
  'Academic Software',
  'IT',
  'Curriculum & Instruction',
];

export const isGateRole = (role: string): role is Gate =>
  (GATE_ROLES as string[]).includes(role);

/** Convenience mirror of the server-side filter. Security is enforced there. */
export function visibleTo(requests: SoftwareRequest[], me: Identity): SoftwareRequest[] {
  return requests.filter(r => canSee(me.role, me.email, r, me.division));
}

/** Contested = the domain says so, or the record has been flagged for deliberation. */
export function isContested(req: SoftwareRequest, decisions: Decision[]): boolean {
  return !!req.contestedSince || statusOf(req, decisions).label.startsWith('Contested');
}

export const contestedDays = (req: SoftwareRequest): number =>
  daysSince(req.contestedSince ?? req.submitted);

/** Contested first, longest-contested at the very top, then newest submissions. */
export function forQueue(
  requests: SoftwareRequest[],
  decisions: Decision[],
): SoftwareRequest[] {
  return [...requests].sort((a, b) => {
    const ac = isContested(a, decisions);
    const bc = isContested(b, decisions);
    if (ac !== bc) return ac ? -1 : 1;
    if (ac && bc) return contestedDays(b) - contestedDays(a);
    return b.submitted.localeCompare(a.submitted);
  });
}

/** Requests where my gate applies and has recorded nothing yet. */
export function awaitingGate(
  requests: SoftwareRequest[],
  decisions: Decision[],
  gate: Gate,
): SoftwareRequest[] {
  return requests.filter(
    r =>
      gatesFor(r).includes(gate) &&
      !r.statusOverride &&
      !decisions.some(d => d.req === r.id && d.gate === gate),
  );
}
