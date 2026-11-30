import { useCallback } from "react";
import { Form, Link, useLocation, useNavigate, useNavigation } from "react-router";

import type { BoxDetailData } from "~/lib/box-actions.server";
import { SIZE_NAMES } from "~/lib/boxes";
import { daysLabel, formatLong } from "~/lib/dates";
import { compareBoxIds } from "~/lib/dishes";

import { BoxTag, Sheet } from "./box-ui";
import { BoxChips, Facts, StatusPill, UseByBar } from "./freezer-ui";

type Confirm = "retire" | "take" | "undo";

/**
 * One box's state, used by `/b/:id` and the Pudełka detail panel. The retire
 * and take-out confirmations open with `?confirm=…`, so they work without
 * JavaScript.
 */
export function BoxDetail({ box }: { box: BoxDetailData }) {
  const location = useLocation();
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";

  const params = new URLSearchParams(location.search);
  const confirm = params.get("confirm") as Confirm | null;
  params.delete("confirm");
  const query = params.size ? `?${params}` : "";
  const withoutConfirm = location.pathname + query;
  const withConfirm = (step: Confirm) => {
    const p = new URLSearchParams(params);
    p.set("confirm", step);
    return `${location.pathname}?${p}`;
  };
  // Other boxes open in the same section: /b/M5 from /b/M2, /boxes/M5 from /boxes/M2.
  const base = location.pathname.slice(0, location.pathname.lastIndexOf("/"));
  const boxHref = (id: string) => `${base}/${id}${query}`;

  const closeConfirm = useCallback(
    () => navigate(withoutConfirm, { replace: true, preventScrollReset: true }),
    [navigate, withoutConfirm],
  );

  if (box.state === "missing") {
    return (
      <div className="hero-state">
        <BoxTag id={box.id || "?"} xl ghost />
        <h2>Takie pudełko nie istnieje</h2>
        <p>
          Nie ma pudełka {box.id} w Twojej zamrażarce. Sprawdź naklejkę albo dodaj pudełka w zakładce Pudełka.
        </p>
        <Link to="/boxes" className="btn">
          Przejdź do pudełek
        </Link>
      </div>
    );
  }

  if (box.state === "retired") {
    return (
      <div className="hero-state">
        <BoxTag id={box.id} xl ghost />
        <span className="sizeword">pudełko {SIZE_NAMES[box.size]}</span>
        <h2>Pudełko wycofane</h2>
        <p>To pudełko nie jest już używane. Jego historia została zachowana.</p>
        <Form method="post" preventScrollReset>
          <button className="btn" type="submit" name="intent" value="restore" disabled={busy}>
            Przywróć pudełko
          </button>
        </Form>
      </div>
    );
  }

  if (box.state === "full") {
    const { dish, batch, expiry, siblings } = box;
    const batchBoxIds = [box.id, ...siblings].map((id) => ({ id })).sort(compareBoxIds).map((b) => b.id);
    return (
      <>
        <div className="hero-state compact">
          <BoxTag id={box.id} xl />
          <span className="sizeword">pudełko {SIZE_NAMES[box.size]}</span>
        </div>
        <div className="card">
          <div className="card-top">
            <h3 className="dish-title">
              <Link to={`/dishes/${dish.id}`} className="card-title">
                {dish.name}
              </Link>
            </h3>
            <StatusPill expiry={expiry} />
          </div>
          <UseByBar expiry={expiry} />
          <Facts
            items={[
              ["Zamrożone", `${formatLong(batch.frozenOn)} (${batch.ageDays === 0 ? "dzisiaj" : `${daysLabel(batch.ageDays)} temu`})`],
              ["Zjeść do", expiry.useBy ? formatLong(expiry.useBy) : "bez terminu"],
              ...(batch.notes ? ([["Notatka", batch.notes]] as [string, string][]) : []),
            ]}
          />
        </div>
        {siblings.length > 0 ? (
          <div className="field">
            <span className="step-h">Z tej partii w zamrażarce</span>
            <BoxChips ids={siblings} to={boxHref} />
          </div>
        ) : (
          <p className="note">To ostatnie pudełko z tej partii.</p>
        )}
        <Link to={`/dishes/${dish.id}`} className="link">
          Zobacz danie i historię
        </Link>
        <Link to={withConfirm("take")} className="btn primary big" replace preventScrollReset>
          Wyjmij z zamrażarki
        </Link>
        {confirm === "take" && (
          <Sheet title={`Wyjąć ${dish.name} z ${box.id}?`} onClose={closeConfirm}>
            <p>Pudełko stanie się puste, a wyjęcie trafi do historii dania.</p>
            <Form method="post" className="btns" preventScrollReset>
              <button className="btn primary big" type="submit" name="intent" value="take" disabled={busy}>
                Wyjmij
              </button>
              <Link to={withoutConfirm} className="btn big" replace preventScrollReset>
                Anuluj
              </Link>
            </Form>
          </Sheet>
        )}
        <div className="center">
          <Link to={withConfirm("undo")} className="link quiet" replace preventScrollReset>
            Cofnij napełnienie
          </Link>
        </div>
        {confirm === "undo" && (
          <Sheet title={`Cofnąć napełnienie ${box.id}?`} onClose={closeConfirm}>
            <p>Pudełko stanie się puste, bez wpisu w historii. Jeśli danie zostało zjedzone, użyj „Wyjmij”.</p>
            <Form method="post" className="btns" preventScrollReset>
              {siblings.length > 0 ? (
                <>
                  <button className="btn big" type="submit" name="intent" value="undo" disabled={busy}>
                    Cofnij tylko {box.id}
                  </button>
                  <button className="btn big" type="submit" name="intent" value="undo-batch" disabled={busy}>
                    Cofnij całą partię ({batchBoxIds.join(", ")})
                  </button>
                </>
              ) : (
                <button className="btn big" type="submit" name="intent" value="undo" disabled={busy}>
                  Cofnij napełnienie
                </button>
              )}
              <Link to={withoutConfirm} className="btn big" replace preventScrollReset>
                Anuluj
              </Link>
            </Form>
          </Sheet>
        )}
      </>
    );
  }

  return (
    <>
      <div className="hero-state">
        <BoxTag id={box.id} xl />
        <span className="sizeword">pudełko {SIZE_NAMES[box.size]}</span>
        <h2>Pudełko jest puste</h2>
        <p>Możesz je napełnić nową partią.</p>
        <Link to={`/fill?box=${box.id}`} className="btn primary">
          Napełnij
        </Link>
      </div>
      <div className="center">
        <Link to={withConfirm("retire")} className="link quiet" replace preventScrollReset>
          Wycofaj pudełko
        </Link>
      </div>
      {confirm === "retire" && (
        <Sheet title={`Wycofać pudełko ${box.id}?`} onClose={closeConfirm}>
          <p>Nie będzie można go napełnić. Skan jego naklejki pokaże, że jest wycofane. Historia zostanie zachowana.</p>
          <Form method="post" className="btns" preventScrollReset>
            <button className="btn danger big" type="submit" name="intent" value="retire" disabled={busy}>
              Wycofaj
            </button>
            <Link to={withoutConfirm} className="btn big" replace preventScrollReset>
              Anuluj
            </Link>
          </Form>
        </Sheet>
      )}
    </>
  );
}
