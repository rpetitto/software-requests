/** Small shared pieces: status pill, chips, loading / error / empty states. */

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { statusOf, type Decision, type SoftwareRequest, type StatusKind } from '../domain';

export function StatusPill({
  req,
  decisions,
}: {
  req: SoftwareRequest;
  decisions: Decision[];
}) {
  const status = statusOf(req, decisions);
  return <span className={`chip chip--${status.kind}`}>{status.label}</span>;
}

export function Chip({
  kind = 'mute',
  children,
}: {
  kind?: StatusKind | 'endorsed' | 'info' | 'lane';
  children: ReactNode;
}) {
  return <span className={`chip chip--${kind}`}>{children}</span>;
}

export function Loading({ label = 'Loading', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="stack" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state state--error" role="alert">
      <h3>We could not load this</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn--quiet" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: { to: string; label: string };
}) {
  return (
    <div className="state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && (
        <Link className="btn" to={action.to}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function SearchIcon() {
  return (
    <span className="searchbar__icon" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}
