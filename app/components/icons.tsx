/* Inline icons from the mockups; all are decorative (labels sit next to them). */

const base = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const FreezerIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" {...base}>
    <rect x="5" y="3" width="14" height="18" rx="2.5" />
    <path d="M5 10h14M8 6.5v1M8 13v2.5" />
  </svg>
);

export const PlusIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="2.2" {...base}>
    <path d="M12 6v12M6 12h12" />
  </svg>
);

export const DishIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" {...base}>
    <path d="M3 12h18a9 9 0 0 1-18 0z" />
    <path d="M9 8c0-1.5 1-1.5 1-3M14 8c0-1.5 1-1.5 1-3" />
  </svg>
);

export const BoxesIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" {...base}>
    <rect x="3.5" y="4" width="7.5" height="7" rx="1.5" />
    <rect x="13" y="4" width="7.5" height="7" rx="1.5" />
    <rect x="3.5" y="13" width="17" height="7" rx="1.5" />
  </svg>
);

export const PrintIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" {...base}>
    <path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" />
    <rect x="7" y="14" width="10" height="7" />
  </svg>
);

export const BackIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="2" {...base}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

export const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" strokeWidth="1.8" {...base}>
    <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 16l4-4-4-4M19 12H9" />
  </svg>
);

export const LogoMark = ({ className = "logo-mark" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 48 48" strokeWidth="2.6" {...base}>
    <rect x="3" y="3" width="42" height="42" rx="12" strokeWidth="2.2" />
    <path d="M24 11v26M12.7 17.5l22.6 13M12.7 30.5l22.6-13M20 13.5l4 3 4-3M20 34.5l4-3 4 3" />
  </svg>
);
