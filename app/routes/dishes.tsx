import type { Route } from "./+types/dishes";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Dania" };
export const meta: Route.MetaFunction = () => [{ title: "Dania · Freezly" }];

export default function Dishes() {
  return (
    <section className="placeholder">
      <h2>Tu będzie lista Twoich dań</h2>
      <p className="note">Z terminem przydatności, partiami i historią wyjęć.</p>
    </section>
  );
}
