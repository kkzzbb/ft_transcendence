import { describe, expect, it } from "vitest";
import { createDatabase } from "./database.ts";

describe("createDatabase", () => {
  it("rejects queries quickly when nothing answers at the URL", async () => {
    // Port 1 on localhost is closed, so the connection is refused at once.
    const db = createDatabase("postgresql://user:pass@127.0.0.1:1/none");
    try {
      await expect(db.$queryRaw`SELECT 1`).rejects.toThrow();
    } finally {
      await db.$disconnect();
    }
  });
});
