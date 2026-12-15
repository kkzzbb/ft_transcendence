import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { HealthService } from "./health.service.ts";

async function serviceWith(deps: AppDeps): Promise<HealthService> {
  const moduleRef = await Test.createTestingModule({
    providers: [HealthService, { provide: APP_DEPS, useValue: deps }],
  }).compile();
  return moduleRef.get(HealthService);
}

describe("HealthService", () => {
  it("says up when the database answers", async () => {
    const health = await serviceWith({ db: undefined, isDatabaseUp: () => Promise.resolve(true) });
    await expect(health.check()).resolves.toEqual({ status: "ok", db: "up" });
  });

  it("says down when the database check returns false", async () => {
    const health = await serviceWith({ db: undefined, isDatabaseUp: () => Promise.resolve(false) });
    await expect(health.check()).resolves.toEqual({ status: "ok", db: "down" });
  });
});
