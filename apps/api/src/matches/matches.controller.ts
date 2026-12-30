import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { saveMatchRequestSchema } from "@transcendence/api-schemas";
import { badRequest } from "../badRequest.ts";
import { InternalGuard } from "./internal.guard.ts";
import { MatchesService } from "./matches.service.ts";

/** Only for the game server. Served outside /api (see app.ts), so nginx never forwards it. */
@Controller("internal/matches")
@UseGuards(InternalGuard)
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  /** POST /internal/matches → 201 when saved, 400 for a bad body, 401 without the secret. */
  @Post()
  save(@Body() body: unknown): Promise<void> {
    const parsed = saveMatchRequestSchema.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues);
    return this.matches.save(parsed.data);
  }
}
