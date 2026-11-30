import { env } from "cloudflare:workers";

/** Resource route proving the D1 binding works; behind the session gate like every route. */
export async function loader() {
  try {
    await env.DB.prepare("SELECT 1").first();
    return new Response("ok", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("healthz: D1 check failed", error);
    return new Response("db error", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  }
}
