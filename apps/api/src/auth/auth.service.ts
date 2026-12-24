import {
  ConflictException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  userSchema,
  type LoginRequest,
  type SignupRequest,
  type User,
} from "@transcendence/api-schemas";
import type { Database } from "../database.ts";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { hashPassword, verifyPassword } from "./password.ts";
import { createToken } from "./token.ts";

export interface LoginResult {
  user: User;
  token: string;
}

interface UserRow {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

/** The user as the API sends it. Parsing strips passwordHash and anything else not in the schema. */
export function toPublicUser(row: UserRow): User {
  return userSchema.parse({ ...row, createdAt: row.createdAt.toISOString() });
}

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
    return toPublicUser(user);
  }

  async login(body: LoginRequest): Promise<LoginResult> {
    const db = this.#db();
    const secret = this.#secret();

    const where = body.login.includes("@") ? { email: body.login } : { username: body.login };
    const user = await db.user.findUnique({ where });

    if (!user || !(await verifyPassword(user.passwordHash, body.password))) {
      throw new UnauthorizedException("Wrong login or password");
    }

    const token = await createToken({ id: user.id, username: user.username }, secret);
    return { user: toPublicUser(user), token };
  }

  #db(): Database {
    if (!this.deps.db) throw new ServiceUnavailableException("Database is not available");
    return this.deps.db;
  }

  #secret(): string {
    if (!this.deps.jwtSecret) throw new ServiceUnavailableException("Login is not configured");
    return this.deps.jwtSecret;
  }
}
