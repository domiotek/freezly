/**
 * Secrets are not in wrangler.jsonc, so `wrangler types` only sees them where
 * a local .dev.vars exists. Declaring them here keeps the type identical in CI
 * (no .dev.vars) and locally. Set values with `npx wrangler secret put`.
 */
declare namespace Cloudflare {
  interface Env {
    /** Owner access secret; see CLAUDE.md "Access secret". */
    APP_SECRET: string;
  }
}
