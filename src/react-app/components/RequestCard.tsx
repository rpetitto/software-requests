/** One request in a list: rail, status, and — for the requester — the next step. */

import { Link } from 'react-router-dom';
import { statusOf, type Decision, type SoftwareRequest } from '../domain';
import { GateRail } from './GateRail';
import { Chip, StatusPill } from './Bits';
import { daysSince, longDate, money, sinceLabel } from '../lib/format';
import { nextStepFor } from '../lib/nextStep';

export function RequestCard({
  req,
  decisions,
  to,
  showNextStep = false,
}: {
  req: SoftwareRequest;
  decisions: Decision[];
  to: string;
  showNextStep?: boolean;
}) {
  const status = statusOf(req, decisions);
  const contested = !!req.contestedSince || status.label.startsWith('Contested');
  const next = showNextStep ? nextStepFor(req, decisions) : null;

  return (
    <Link className={`req-card${contested ? ' req-card--contested' : ''}`} to={to}>
      <div>
        <p className="req-card__title">{req.tool}</p>
        <p className="req-card__meta">
          {req.requester} · {req.division} · {req.dept} · {money(req.cost)} · submitted{' '}
          {longDate(req.submitted)}
        </p>
        <p className="req-card__purpose">{req.purpose}</p>
      </div>

      <div className="req-card__right">
        <GateRail req={req} decisions={decisions} />
        <StatusPill req={req} decisions={decisions} />
        <Chip kind="lane">{req.lane}</Chip>
        {contested && req.contestedSince && (
          <Chip kind="warn">Contested {sinceLabel(daysSince(req.contestedSince))}</Chip>
        )}
      </div>

      {next && (
        <p className="req-card__next">
          <b>{next.headline}.</b> {next.detail}
        </p>
      )}
    </Link>
  );
}
