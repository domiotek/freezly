import { useCallback } from "react";
import { Form, Link, useLocation, useNavigate, useNavigation } from "react-router";

import type { BoxDetailData } from "~/lib/box-actions.server";
import { SIZE_NAMES } from "~/lib/boxes";

import { BoxTag, Sheet } from "./box-ui";

/**
 * One box's state, used by `/b/:id` and the Pudełka detail panel. The retire
 * confirmation opens with `?confirm=retire`, so it works without JavaScript.
 */
export function BoxDetail({ box }: { box: BoxDetailData }) {
  const location = useLocation();
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";

  const params = new URLSearchParams(location.search);
  const confirming = params.get("confirm") === "retire" && box.state === "empty";
  params.delete("confirm");
  const withoutConfirm = location.pathname + (params.size ? `?${params}` : "");
  params.set("confirm", "retire");
  const withConfirm = `${location.pathname}?${params}`;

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

  return (
    <>
      <div className="hero-state">
        <BoxTag id={box.id} xl />
        <span className="sizeword">pudełko {SIZE_NAMES[box.size]}</span>
        <h2>Pudełko jest puste</h2>
        <p>Możesz je napełnić z zakładki Napełnij.</p>
      </div>
      <div className="center">
        <Link to={withConfirm} className="link quiet" replace preventScrollReset>
          Wycofaj pudełko
        </Link>
      </div>
      {confirming && (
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
