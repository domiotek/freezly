import { Form, Link, NavLink, Outlet, useMatches } from "react-router";

import { BackIcon, BoxesIcon, DishIcon, FreezerIcon, LogoMark, LogoutIcon, PlusIcon, PrintIcon } from "~/components/icons";

/** Pages export `handle: PageHandle` to title the shell header and, on phones, offer a back link. */
export type PageHandle = { title: string; back?: string };

const SECTIONS = [
  { to: "/", label: "Zamrażarka", Icon: FreezerIcon, tab: true },
  { to: "/fill", label: "Napełnij", Icon: PlusIcon, tab: true },
  { to: "/dishes", label: "Dania", Icon: DishIcon, tab: true },
  { to: "/boxes", label: "Pudełka", Icon: BoxesIcon, tab: true },
  { to: "/boxes/print", label: "Druk naklejek", Icon: PrintIcon, tab: false },
];

export default function AppLayout() {
  const handle = useMatches()
    .map((match) => match.handle as PageHandle | undefined)
    .findLast((h) => h?.title);

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Sekcje">
        <Link to="/" className="brandrow">
          <LogoMark />
          Freezly
        </Link>
        {SECTIONS.map(({ to, label, Icon }) => (
          // On desktop Druk naklejek has its own entry, so Pudełka must not light up for /boxes/print.
          <NavLink key={to} to={to} end className={({ isActive }) => `side-link${isActive ? " active" : ""}`}>
            <Icon />
            {label}
          </NavLink>
        ))}
        <Form method="post" action="/logout" className="side-foot">
          <button className="side-link" type="submit">
            <LogoutIcon />
            Wyloguj
          </button>
        </Form>
      </nav>

      <div className="main">
        <header className="app-header">
          {handle?.back && (
            <Link to={handle.back} className="iconbtn header-back" aria-label="Wstecz">
              <BackIcon />
            </Link>
          )}
          <h1>{handle?.title ?? "Freezly"}</h1>
          <Form method="post" action="/logout" className="header-logout">
            <button className="iconbtn" type="submit" aria-label="Wyloguj">
              <LogoutIcon />
            </button>
          </Form>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>

      <nav className="tabbar" aria-label="Sekcje">
        {SECTIONS.filter((s) => s.tab).map(({ to, label, Icon }) => (
          // On phones Druk naklejek lives under Pudełka, so that tab stays marked there.
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `tab${to === "/fill" ? " primary" : ""}${isActive ? " active" : ""}`}
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
