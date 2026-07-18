import { defineConfig } from "drizzle-kit";

const sqlitePath = process.env.SQLITE_PATH ?? "./data/valora.sqlite";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/lib/db/schema.ts",
  out: "./src/lib/db/migrations",
  dbCredentials: {
    url: sqlitePath,
  },
  strict: true,
  verbose: true,
});
