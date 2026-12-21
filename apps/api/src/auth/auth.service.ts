import { ConflictException, Inject, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { userSchema, type SignupRequest, type User } from "@transcendence/api-schemas";
import type { Database } from "../database.ts";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { hashPassword } from "./password.ts";

@Injectable()
export class AuthService {
  constructor(@Inject(APP_DEPS) private readonly deps: AppDeps) {}

  async signup(body: SignupRequest): Promise<User> {
    const db = this.#db();

    const taken = await db.user.findFirst({
      where: { OR: [{ username: body.username }, { email: body.email }] },
    });
    if (taken) {
      throw new ConflictException(
        taken.username === body.username ? "Username is already taken" : "Email is already in use",
      );
    }

    const user = await db.user.create({
      data: {
        username: body.username,
        email: body.email,
        passwordHash: await hashPassword(body.password),
      },
    });
    return userSchema.parse({ ...user, createdAt: user.createdAt.toISOString() });
  }

  #db(): Database {
    if (!this.deps.db) throw new ServiceUnavailableException("Database is not available");
    return this.deps.db;
  }
}
