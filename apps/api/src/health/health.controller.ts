import { Controller, Get } from "@nestjs/common";
import type { HealthResponse } from "@transcendence/api-schemas";
import { HealthService } from "./health.service.ts";

@Controller("health")
export class HealthController {
  // Injected by its class: Nest reads the parameter type from the decorator metadata.
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): Promise<HealthResponse> {
    return this.health.check();
  }
}
