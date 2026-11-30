import { defineConfig } from "drizzle-kit";

// Only used to generate SQL migrations; Wrangler applies them to D1 (see db:migrate:* scripts).
export default defineConfig({
  dialect: "sqlite",
  schema: "./app/db/schema.ts",
  out: "./migrations",
});
