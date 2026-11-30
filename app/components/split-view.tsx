import type { ReactNode } from "react";
import { Link } from "react-router";

/**
 * List with a detail panel: side by side above 760 px; on phones an open
 * detail replaces the list (the header back arrow returns to it). Used by
 * Zamrażarka, Dania and Pudełka. `detail` is the child route's outlet when one
 * is open; otherwise desktop shows `placeholder` (or nothing when null).
 */
export function SplitView({
  label,
  detail,
  placeholder,
  children,
}: {
  label: string;
  detail: ReactNode | null;
  placeholder: string | null;
  children: ReactNode;
}) {
  return (
    <div className={`split${detail ? " has-detail" : ""}`}>
      <section className="split-list" aria-label={label}>
        {children}
      </section>
      {detail ??
        (placeholder && (
          <aside className="detail detail-empty">
            <p className="empty-detail">{placeholder}</p>
          </aside>
        ))}
    </div>
  );
}

/** The detail side of a SplitView: a titled panel with a close link on desktop, the whole page on phones. */
export function DetailPanel({ kind, label, closeTo, children }: { kind: string; label: string; closeTo: string; children: ReactNode }) {
  return (
    <aside className="detail" aria-label={label}>
      <div className="detail-h">
        <span>{kind}</span>
        <Link to={closeTo} className="iconbtn" aria-label="Zamknij panel" preventScrollReset>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>
      <div className="detail-body">{children}</div>
    </aside>
  );
}
