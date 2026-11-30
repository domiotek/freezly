import { env } from "cloudflare:workers";
import { useEffect, useRef } from "react";
import { Form, Link, redirect, useSubmit } from "react-router";

import { BoxPicker } from "~/components/fill-ui";
import { PrintIcon } from "~/components/icons";
import { LabelSheets } from "~/components/label-sheet";
import { BOX_SIZES, SIZE_NAMES, groupBySize, isBoxSize, parseBoxId, plural } from "~/lib/boxes";
import { listBoxes } from "~/lib/boxes.server";
import { todayIn } from "~/lib/dates";
import { labelUrl, paginate, qrSvg } from "~/lib/labels.server";
import { useHydrated } from "~/lib/use-hydrated";

import type { Route } from "./+types/print";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Druk naklejek", back: "/boxes" };
export const meta: Route.MetaFunction = () => [{ title: "Druk naklejek · Freezly" }];

/**
 * Selection lives in the URL: ?box=M1&box=M2. Shortcuts ?all=1 and ?size=M
 * redirect to the explicit list. Selecting changes no data, so GET is right.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const { boxes } = await listBoxes(todayIn());
  const inUse = groupBySize(boxes.filter((b) => !b.retired)).flatMap((g) => g.boxes);

  const size = params.get("size");
  if (params.get("all") === "1" || isBoxSize(size)) {
    const ids = inUse.filter((b) => !isBoxSize(size) || b.size === size).map((b) => b.id);
    throw redirect(`/boxes/print${ids.length ? `?${ids.map((id) => `box=${id}`).join("&")}` : ""}`);
  }

  // Unknown, retired and malformed IDs are ignored; order follows the box list.
  const wanted = new Set(params.getAll("box").flatMap((raw) => parseBoxId(raw)?.id ?? []));
  const selected = inUse.filter((b) => wanted.has(b.id));
  const labels = selected.map((b) => ({
    id: b.id,
    sizeName: SIZE_NAMES[b.size],
    qrSvg: qrSvg(labelUrl(env.PUBLIC_URL, b.id)),
  }));

  return {
    boxes: inUse.map(({ id, size, number }) => ({ id, size, number })),
    selected: selected.map((b) => b.id),
    sheets: paginate(labels),
  };
}

export default function Print({ loaderData: { boxes, selected, sheets } }: Route.ComponentProps) {
  const submit = useSubmit();
  const hydrated = useHydrated();
  const form = useRef<HTMLFormElement>(null);
  const count = selected.length;

  // Shortcut links change the URL while the checkboxes stay mounted: sync them.
  useEffect(() => {
    for (const input of form.current?.querySelectorAll<HTMLInputElement>('input[name="box"]') ?? []) {
      input.checked = selected.includes(input.value);
    }
  }, [selected]);

  if (boxes.length === 0) {
    return (
      <div className="placeholder">
        <h2>Nie masz jeszcze pudełek do druku</h2>
        <p className="note">Dodaj pudełka, a potem wydrukuj dla nich naklejki z kodami QR.</p>
        <Link to="/boxes/new" className="btn primary">
          Dodaj pudełka
        </Link>
      </div>
    );
  }

  return (
    <div className="print-page">
      <div className="print-controls">
        <p className="note">
          Zwykły papier A4, 24 naklejki na stronie. Drukuj w skali 100% („Rzeczywisty rozmiar”), potem wytnij po
          liniach. W zamrażarce warto okleić naklejkę przezroczystą taśmą.
        </p>
        <nav className="chips quick-select" aria-label="Szybki wybór">
          <Link to="/boxes/print?all=1" className="btn small" replace preventScrollReset>
            Wszystkie
          </Link>
          {BOX_SIZES.map((s) => (
            <Link key={s} to={`/boxes/print?size=${s}`} className="btn small" replace preventScrollReset>
              Tylko {s}
            </Link>
          ))}
          <Link to="/boxes/print" className="btn small" replace preventScrollReset>
            Wyczyść
          </Link>
        </nav>
        <Form
          method="get"
          ref={form}
          onChange={(e) => submit(e.currentTarget, { replace: true, preventScrollReset: true })}
        >
          <BoxPicker
            name="box"
            label="Pudełka"
            boxes={boxes}
            defaultSelected={selected}
            empty={<p className="note">Brak pudełek.</p>}
          />
          {!hydrated && (
            <button className="btn" type="submit">
              Pokaż podgląd
            </button>
          )}
        </Form>
      </div>

      <section className="print-preview" aria-label="Podgląd wydruku">
        <div className="section-h">
          <h2>Podgląd</h2>
          <span>
            {count
              ? `${count} ${plural(count, "naklejka", "naklejki", "naklejek")}, ${sheets.length} ${plural(sheets.length, "arkusz", "arkusze", "arkuszy")}`
              : "nic nie zaznaczono"}
          </span>
        </div>
        {count > 0 ? <LabelSheets sheets={sheets} /> : <p className="note">Zaznacz pudełka, dla których chcesz wydrukować naklejki.</p>}
      </section>

      {count > 0 && (
        <div className="actionbar print-controls">
          {hydrated ? (
            <button className="btn primary big" type="button" onClick={() => window.print()}>
              <PrintIcon />
              Drukuj {count} {plural(count, "naklejkę", "naklejki", "naklejek")}
            </button>
          ) : (
            <p className="note">Użyj polecenia Drukuj w przeglądarce (Ctrl+P).</p>
          )}
        </div>
      )}
    </div>
  );
}
