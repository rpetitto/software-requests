/**
 * GateRail — the signature element.
 *
 * One segment per applicable gate, straight from railFor(). The count is the
 * lane: 1 = Endorsed match, 2 = Standard, 4 = Elevated, so you can read the
 * routing without a label. Every segment names its gate and decision.
 */

import { railFor, type Decision, type SoftwareRequest } from '../domain';

const STATE_WORD: Record<string, string> = {
  na: 'no decision yet',
  approve: 'approved',
  conditions: 'approved with conditions',
  deny: 'objected',
  info: 'asked for more information',
};

export function GateRail({
  req,
  decisions,
  large = false,
}: {
  req: SoftwareRequest;
  decisions: Decision[];
  large?: boolean;
}) {
  const rail = railFor(req, decisions);
  const summary = rail
    .map(s => `${s.gate}: ${s.decision?.decision ?? 'no decision yet'}`)
    .join('; ');

  return (
    <div
      className={large ? 'rail rail--lg' : 'rail'}
      role="img"
      aria-label={`${req.lane} lane, ${rail.length} ${
        rail.length === 1 ? 'gate' : 'gates'
      }. ${summary}`}
    >
      {rail.map(seg => (
        <span
          key={seg.gate}
          className="seg"
          data-s={seg.state}
          title={`${seg.gate} — ${
            seg.decision ? seg.decision.decision : STATE_WORD[seg.state]
          }`}
        />
      ))}
    </div>
  );
}
