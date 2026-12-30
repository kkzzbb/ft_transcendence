import { createHash, timingSafeEqual } from "node:crypto";
import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import { APP_DEPS, type AppDeps } from "../deps.ts";

/** The header that carries INTERNAL_SECRET. nginx removes it from outside requests. */
export const internalSecretHeader = "x-internal-secret";

/** Lets a request through only if it carries the secret we share with the game server. */
@Injectable()
export class InternalGuard implements CanActivate {
  constructor(@Inject(APP_DEPS) private readonly deps: AppDeps) {}

  canActivate(context: ExecutionContext): boolean {
    const { internalSecret } = this.deps;
    if (!internalSecret) throw new ServiceUnavailableException("Internal API is not configured");

    const sent = context.switchToHttp().getRequest<Request>().get(internalSecretHeader);
    if (sent === undefined || !sameSecret(sent, internalSecret)) {
      throw new UnauthorizedException("Wrong or missing internal secret");
    }
    return true;
  }
}

/** Compares in constant time, so response times give no hints about the secret. */
function sameSecret(a: string, b: string): boolean {
  // timingSafeEqual needs equal lengths; hashing gives both 32 bytes.
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}
