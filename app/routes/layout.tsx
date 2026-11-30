import { Form, Link, Outlet, data, useLocation, useMatches } from "react-router";

import { Toast } from "~/components/box-ui";
import { BackIcon, BoxesIcon, DishIcon, FreezerIcon, LogoMark, LogoutIcon, PlusIcon, PrintIcon } from "~/components/icons";
import { clearFlashCookieHeader, readFlash } from "~/lib/flash.server";

import type { Route } from "./+types/layout";

/**
 * Pages export `handle: PageHandle` to title the shell header and, on phones,
 * offer a back link. `title` may be a function of the route's loader data
 * (e.g. "Pudełko M6").
 */
export type PageHandle<Data = never> = { title: string | ((data: Data) => string); back?: string };

export async function loader({ request }: Route.LoaderArgs) {
  const flash = readFlash(request);
  return data({ flash }, flash ? { headers: { "Set-Cookie": clearFlashCookieHeader(request) } } : undefined);
}

type TitledMatch = { title: string; back?: string };

/** Header titles: the deepest page's title (phones) and its section's title (desktop, where the list stays visible beside a detail). */
function useTitles(): { page?: TitledMatch; section?: TitledMatch } {
  const titled = useMatches().flatMap((m) => {
    const h = m.handle as PageHandle<unknown> | undefined;
    if (!h?.title) return [];
    if (typeof h.title === "string") return [{ title: h.title, back: h.back }];
    return m.loaderData === undefined ? [] : [{ title: h.title(m.loaderData), back: h.back }];
  });
  return { page: titled.at(-1), section: titled[0] };
}

const SECTIONS = [
  { to: "/", label: "Zamrażarka", Icon: FreezerIcon, tab: true },
  { to: "/fill", label: "Napełnij", Icon: PlusIcon, tab: true },
  { to: "/dishes", label: "Dania", Icon: DishIcon, tab: true },
  { to: "/boxes", label: "Pudełka", Icon: BoxesIcon, tab: true },
  { to: "/boxes/print", label: "Druk naklejek", Icon: PrintIcon, tab: false },
];

export default function AppLayout({ loaderData }: Route.ComponentProps) {
  const { page: handle, section } = useTitles();
  const { pathname } = useLocation();
  /**
   * Which section a path belongs to. A scanned box (/b/…) opens inside
   * Zamrażarka. Druk naklejek has its own sidebar entry on desktop but lives
   * under the Pudełka tab on phones.
   */
  const isCurrent = (to: string, layout: "sidebar" | "tabbar") => {
    if (to === "/") return pathname === "/" || pathname.startsWith("/b/");
    if (to === "/boxes" && layout === "sidebar" && pathname.startsWith("/boxes/print")) return false;
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Sekcje">
        <Link to="/" className="brandrow">
          <LogoMark />
          Freezly
        </Link>
        {SECTIONS.map(({ to, label, Icon }) => {
          const current = isCurrent(to, "sidebar");
          return (
            <Link key={to} to={to} className={`side-link${current ? " active" : ""}`} aria-current={current ? "page" : undefined}>
              <Icon />
              {label}
            </Link>
          );
        })}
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
          <h1>
            {section && section.title !== handle?.title ? (
              <>
                <span className="title-page">{handle?.title}</span>
                <span className="title-section">{section.title}</span>
              </>
            ) : (
              (handle?.title ?? "Freezly")
            )}
          </h1>
          <Form method="post" action="/logout" className="header-logout">
            <button className="iconbtn" type="submit" aria-label="Wyloguj">
              <LogoutIcon />
            </button>
          </Form>
        </header>
        <main className="page">
          <Outlet />
        </main>
        <Toast message={loaderData.flash} />
      </div>

      <nav className="tabbar" aria-label="Sekcje">
        {SECTIONS.filter((s) => s.tab).map(({ to, label, Icon }) => {
          const current = isCurrent(to, "tabbar");
          return (
            <Link
              key={to}
              to={to}
              className={`tab${to === "/fill" ? " primary" : ""}${current ? " active" : ""}`}
              aria-current={current ? "page" : undefined}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
