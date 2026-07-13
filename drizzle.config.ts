import { defineConfig } from "drizzle-kit";

const sqlitePath = process.env.SQLITE_PATH ?? "./data/valora.sqlite";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/lib/auth/backend/db/schema.ts",
  out: "./src/lib/auth/backend/db/migrations",
  dbCredentials: {
    url: sqlitePath,
  },
  strict: true,
  verbose: true,
});
