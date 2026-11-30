import type { Route } from "./+types/freezer";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Zamrażarka" };
export const meta: Route.MetaFunction = () => [{ title: "Zamrażarka · Freezly" }];

export default function Freezer() {
  return (
    <section className="placeholder">
      <h2>Tu zobaczysz, co masz w zamrażarce</h2>
      <p className="note">Pełne pudełka pogrupowane w partie, posortowane od najkrótszego terminu.</p>
    </section>
  );
}
