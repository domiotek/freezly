import type { Route } from "./+types/print";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Druk naklejek", back: "/boxes" };
export const meta: Route.MetaFunction = () => [{ title: "Druk naklejek · Freezly" }];

export default function Print() {
  return (
    <section className="placeholder">
      <h2>Tu wydrukujesz naklejki z kodami QR</h2>
      <p className="note">Arkusz A4 dla wybranych pudełek.</p>
    </section>
  );
}
