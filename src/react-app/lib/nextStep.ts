/**
 * nextStep.ts — turns a status into the sentence a teacher actually needs.
 *
 * Status itself is never computed here: this calls statusOf() and gatesFor()
 * from domain.ts and only chooses the wording. A denial must always say why
 * and what to do next — an unexplained no sends people off to buy the tool
 * themselves, and then we have lost the record entirely.
 */

import {
  gatesFor,
  isDeny,
  statusOf,
  type Decision,
  type SoftwareRequest,
} from '../domain';
import { longDate } from './format';

export interface NextStep {
  headline: string;
  detail: string;
}

export function nextStepFor(
  req: SoftwareRequest,
  decisions: Decision[],
): NextStep {
  const status = statusOf(req, decisions);
  const mine = decisions.filter(d => d.req === req.id);
  const gates = gatesFor(req);
  const undecided = gates.filter(g => !mine.some(d => d.gate === g));

  if (req.statusOverride) {
    if (req.statusOverride.startsWith('Blocked')) {
      return {
        headline: 'On hold, not denied',
        detail: `${req.statusOverride}. Academic Software will restart the review as soon as that clears — you do not need to resubmit.`,
      };
    }
    if (req.statusOverride === 'Withdrawn') {
      return {
        headline: 'You withdrew this request',
        detail: 'Start a new request whenever you are ready. Nothing is held against it.',
      };
    }
    if (req.statusOverride === 'Superseded') {
      return {
        headline: 'Replaced by a newer request',
        detail: 'A later request covers this need. Follow that one instead.',
      };
    }
    return { headline: req.statusOverride, detail: 'Academic Software set this status by hand.' };
  }

  if (status.label.startsWith('Awaiting review')) {
    return {
      headline: `Waiting on ${undecided.length === 1 ? undecided[0] : `${undecided.length} reviewers`}`,
      detail:
        undecided.length === 1
          ? `${undecided[0]} has not recorded a decision yet. Submitted ${longDate(req.submitted)}. Nothing is needed from you.`
          : `Still to review: ${undecided.join(', ')}. Submitted ${longDate(req.submitted)}. Nothing is needed from you.`,
    };
  }

  if (status.label.startsWith('Contested')) {
    return {
      headline: 'Reviewers disagreed — it is being worked out',
      detail: `One gate approved and another objected, so the decision moves to deliberation${
        req.resolutionMode ? ` (${req.resolutionMode.toLowerCase()})` : ''
      }. Academic Software will come back to you with an answer, not silence.`,
    };
  }

  if (status.label === 'Denied') {
    const denial = mine.find(d => isDeny(d.decision));
    const because = denial
      ? `${denial.gate} said no: ${denial.reason.toLowerCase()}.${denial.note ? ` ${denial.note}` : ''}`
      : 'A reviewer recorded an objection.';
    const alt = req.endorsedAlt
      ? ` Woodward already licenses ${req.endorsedAlt} for this — ask Academic Software to set you up, usually same week.`
      : ' If the need has changed or you can answer the objection, reply to Academic Software and it can be reopened.';
    return { headline: `Not approved — ${denial?.reason ?? 'see below'}`, detail: because + alt };
  }

  if (status.label.startsWith('Approved')) {
    const conditional = status.label.includes('conditions');
    const conditions = mine.filter(d => d.decision.includes('conditions'));
    if (conditional) {
      return {
        headline: 'Approved, with conditions to meet',
        detail:
          conditions
            .map(d => `${d.gate}: ${d.note ?? d.reason}`)
            .join(' · ') || 'Check the reviewer notes below before you start.',
      };
    }
    return {
      headline: 'Approved — here is how to start',
      detail:
        req.cost > 0
          ? 'Academic Software will place the order and email you when the account is ready. Do not buy it yourself — a personal purchase cannot be renewed or supported.'
          : 'No purchase needed. Academic Software will send setup instructions and add it to the catalog.',
    };
  }

  return { headline: status.label, detail: 'Academic Software can tell you more.' };
}
