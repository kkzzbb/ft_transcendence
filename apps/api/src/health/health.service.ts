import { Inject, Injectable } from "@nestjs/common";
import { healthResponseSchema, type HealthResponse } from "@transcendence/api-schemas";
import { APP_DEPS, type AppDeps } from "../deps.ts";

@Injectable()
export class HealthService {
  constructor(@Inject(APP_DEPS) private readonly deps: AppDeps) {}

  async check(): Promise<HealthResponse> {
    const up = await this.deps.isDatabaseUp().catch(() => false);
    return healthResponseSchema.parse({ status: "ok", db: up ? "up" : "down" });
  }
}
