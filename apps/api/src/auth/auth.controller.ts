import { BadRequestException, Body, Controller, HttpCode, Post, Res } from "@nestjs/common";
import { loginRequestSchema, signupRequestSchema, type User } from "@transcendence/api-schemas";
import type { CookieOptions, Response } from "express";
import { AuthService } from "./auth.service.ts";
import { sessionSeconds } from "./token.ts";
import { sessionCookie } from "./cookie.ts";

/** Cookie settings agreed in #40. Logout must use the same ones, or the browser keeps the cookie. */
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
};

/** 400 with one readable line per problem, e.g. "password: Too small: ...". */
function badRequest(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  return new BadRequestException(
    issues.map((issue) => `${issue.path.map(String).join(".")}: ${issue.message}`),
  );
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /api/auth/signup → 201 with the new user, 400 for a bad body, 409 if taken. */
  @Post("signup")
  signup(@Body() body: unknown): Promise<User> {
    const parsed = signupRequestSchema.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues);
    return this.auth.signup(parsed.data);
  }

  /** POST /api/auth/login → 200 with the user and the session cookie, 401 if wrong. */
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<User> {
    const parsed = loginRequestSchema.safeParse(body);
    if (!parsed.success) throw badRequest(parsed.error.issues);

    const { user, token } = await this.auth.login(parsed.data);
    res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionSeconds * 1000 });
    return user;
  }

  /** POST /api/auth/logout → 204, and the browser deletes the session cookie. */
  @Post("logout")
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(sessionCookie, cookieOptions);
  }
}
