import type { Route } from "./+types/fill";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Napełnij pudełka" };
export const meta: Route.MetaFunction = () => [{ title: "Napełnij pudełka · Freezly" }];

export default function Fill() {
  return (
    <section className="placeholder">
      <h2>Tu zamrozisz nową partię</h2>
      <p className="note">Wybierzesz danie, datę zamrożenia i puste pudełka.</p>
    </section>
  );
}
