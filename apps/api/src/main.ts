import postgres from "postgres";
import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";

const config = readConfig(process.env);
const sql = config.databaseUrl ? postgres(config.databaseUrl, { connect_timeout: 3 }) : undefined;

const app = createApp({
  isDatabaseUp: async () => {
    if (!sql) return false;
    await sql`select 1`;
    return true;
  },
});

const server = app.listen(config.port, () => {
  console.log(`api listening on :${String(config.port)}`);
});

// Docker stops containers with SIGTERM; close cleanly so no request is cut off.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void sql?.end().finally(() => process.exit(0));
    });
  });
}
