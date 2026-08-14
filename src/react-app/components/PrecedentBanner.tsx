/**
 * PrecedentBanner — what we already know about this tool, above everything else.
 *
 * Straight from precedentFor(). Approvers who see the precedent first make
 * different decisions than approvers who find it three screens in.
 */

import { precedentFor, type CatalogTool, type SoftwareRequest } from '../domain';

export function PrecedentBanner({
  req,
  catalog,
}: {
  req: SoftwareRequest;
  catalog: CatalogTool[];
}) {
  const precedents = precedentFor(req, catalog);
  return (
    <section className="stack stack--tight" aria-label="What we already know">
      {precedents.map(p => (
        <div key={p.kind + p.headline} className={`banner banner--${p.kind}`}>
          <p className="banner__headline">{p.headline}</p>
          <p className="banner__detail">{p.detail}</p>
        </div>
      ))}
    </section>
  );
}
