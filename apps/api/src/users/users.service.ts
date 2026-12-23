import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { User } from "@transcendence/api-schemas";
import { readCookie, sessionCookie } from "../auth/cookie.ts";
import { verifyToken } from "../auth/token.ts";
import { APP_DEPS, type AppDeps } from "../deps.ts";
import { toPublicUser } from "../auth/auth.service.ts";

@Injectable()
export class UsersService {
  constructor(@Inject(APP_DEPS) private readonly deps: AppDeps) {}

  /** The logged-in user, from the session cookie. 401 when there is no valid session. */
  async me(cookieHeader: string | undefined): Promise<User> {
    const token = readCookie(cookieHeader, sessionCookie);
    if (token === undefined) throw new UnauthorizedException("Not logged in");

    const { db, jwtSecret } = this.deps;
    if (!db || !jwtSecret) throw new ServiceUnavailableException("Login is not configured");

    const session = await verifyToken(token, jwtSecret);
    const user = session && (await db.user.findUnique({ where: { id: session.id } }));
    if (!user) throw new UnauthorizedException("Not logged in");

    return toPublicUser(user);
  }
}
