import { Module } from "@nestjs/common";
import { MatchesController } from "./matches.controller.ts";
import { MatchesService } from "./matches.service.ts";

@Module({ controllers: [MatchesController], providers: [MatchesService] })
export class MatchesModule {}
