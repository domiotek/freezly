import { Link } from "react-router";

import type { Route } from "./+types/boxes";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Pudełka" };
export const meta: Route.MetaFunction = () => [{ title: "Pudełka · Freezly" }];

export default function Boxes() {
  return (
    <>
      <section className="placeholder">
        <h2>Tu zarejestrujesz swoje pudełka</h2>
        <p className="note">Rozmiary S, M i L, z ID nadawanym przez aplikację.</p>
      </section>
      <Link to="/boxes/print" className="btn">
        Drukuj naklejki
      </Link>
    </>
  );
}
