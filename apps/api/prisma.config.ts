// Settings for the Prisma CLI (generate, migrate). The API itself never reads this file.
import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Outside Docker, the database URL comes from the root .env, like for `pnpm dev`.
// Inside Docker there is no .env and compose sets DATABASE_URL.
const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
