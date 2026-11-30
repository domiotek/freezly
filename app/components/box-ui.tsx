/* Box UI pieces ported from the mockups (design/mockups/index.html). Styles live in app.css. */
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Link } from "react-router";

import type { UseByStatus } from "~/lib/use-by";

/** Sticker-like monospace box ID. `ghost` = dashed, for retired or unknown boxes. */
export function BoxTag({ id, xl, ghost }: { id: string; xl?: boolean; ghost?: boolean }) {
  return <span className={`tag${xl ? " xl" : ""}${ghost ? " ghost" : ""}`}>{id}</span>;
}

/**
 * A box in the Pudełka grid: dashed and "puste" when empty, otherwise the dish
 * with a status dot. `selected` marks the box open in the detail panel.
 */
export function BoxTile({
  id,
  to,
  dishName,
  status,
  selected,
}: {
  id: string;
  to: string;
  dishName: string | null;
  status: UseByStatus | null;
  selected?: boolean;
}) {
  const full = dishName !== null;
  return (
    <Link
      to={to}
      className={`tile${full ? "" : " empty"}${selected ? " sel" : ""}`}
      aria-current={selected ? "page" : undefined}
      preventScrollReset
    >
      <span className="tid">
        <i className={`dot${full && status ? ` ${status}` : ""}`} aria-hidden="true" />
        {id}
      </span>
      <span className="tst">
        {full ? dishName : "puste"}
        {full && status && status !== "ok" && status !== "none" && <span className="visually-hidden">, {STATUS_WORDS[status]}</span>}
      </span>
    </Link>
  );
}

const STATUS_WORDS: Record<UseByStatus, string> = {
  ok: "w terminie",
  soon: "termin się zbliża",
  expired: "po terminie",
  none: "bez terminu",
};

/** Segmented control whose options are links, so the choice lives in the URL and works without JavaScript. */
export function SegmentedLinks({ label, options }: { label: string; options: { to: string; label: string; on: boolean }[] }) {
  return (
    <nav className="seg" aria-label={label}>
      {options.map((o) => (
        <Link key={o.to} to={o.to} className={o.on ? "on" : undefined} aria-current={o.on ? "true" : undefined} replace preventScrollReset>
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

/** Segmented control for a form field: styled radio buttons. */
export function SegmentedRadios<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="field">
      <legend className="step-h">{label}</legend>
      <div className="seg">
        {options.map((o) => (
          <label key={o.value} className={o.value === value ? "on" : undefined}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="visually-hidden"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Number input with −/+ buttons; without JavaScript it is a plain number input. */
export function Stepper({
  name,
  label,
  value,
  min,
  max,
  onChange,
  invalid,
}: {
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  invalid?: boolean;
}) {
  const id = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="field">
      <label htmlFor={id} className="step-h">
        {label}
      </label>
      <div className="stepper">
        <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label="Mniej">
          −
        </button>
        <input
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={Number.isNaN(value) ? "" : value}
          onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
          aria-invalid={invalid || undefined}
        />
        <button type="button" onClick={() => onChange(clamp((Number.isNaN(value) ? 0 : value) + 1))} disabled={value >= max} aria-label="Więcej">
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Bottom sheet on phones, centered dialog on desktop. Opened by a URL (a child
 * route or a search param), so it works without JavaScript: its content must
 * include a cancel link to the URL without it. Escape and a click on the scrim
 * call `onClose` when JS runs.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    // Focus the dialog itself, not its first button: in a confirmation that would be the destructive one.
    // Leave focus alone if the owner already clicked into the sheet before React hydrated.
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}>
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Short confirmation after an action; fades after a few seconds. */
export function Toast({ message }: { message: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => ref.current?.classList.add("gone"), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  if (!message) return null;
  return (
    <p className="toast" role="status" ref={ref} key={message}>
      {message}
    </p>
  );
}
