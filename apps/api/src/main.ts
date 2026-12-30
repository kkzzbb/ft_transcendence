import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createDatabase } from "./database.ts";

const config = readConfig(process.env);
const db = config.databaseUrl ? createDatabase(config.databaseUrl) : undefined;

const app = await createApp({
  db,
  jwtSecret: config.jwtSecret,
  internalSecret: config.internalSecret,
  isDatabaseUp: async () => {
    if (!db) return false;
    await db.$queryRaw`SELECT 1`;
    return true;
  },
});

await app.listen(config.port);
console.log(`api listening on :${String(config.port)}`);

// Docker stops containers with SIGTERM; close cleanly so no request is cut off.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    void app
      .close()
      .then(() => db?.$disconnect())
      .finally(() => process.exit(0));
  });
}
