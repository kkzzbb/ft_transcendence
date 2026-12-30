import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { SaveMatchRequest } from "@transcendence/api-schemas";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { Prisma } from "../generated/prisma/client.ts";

/** Prisma's code for a foreign key that points to nothing: here, a player who does not exist. */
const foreignKeyError = "P2003";

@Injectable()
export class MatchesService {
  constructor(@Inject(APP_DEPS) private readonly deps: AppDeps) {}

  /** Saves a finished game. Sending the same game (same id) again changes nothing. */
  async save(match: SaveMatchRequest): Promise<void> {
    const { db } = this.deps;
    if (!db) throw new ServiceUnavailableException("Database is not available");

    try {
      await db.match.createMany({ data: [match], skipDuplicates: true });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === foreignKeyError) {
        throw new BadRequestException("Unknown player");
      }
      throw error;
    }
  }
}
