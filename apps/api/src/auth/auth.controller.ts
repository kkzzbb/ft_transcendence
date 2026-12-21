import { BadRequestException, Body, Controller, Post } from "@nestjs/common";
import { signupRequestSchema, type User } from "@transcendence/api-schemas";
import { AuthService } from "./auth.service.ts";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("signup")
  signup(@Body() body: unknown): Promise<User> {
    const parsed = signupRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      );
    }
    return this.auth.signup(parsed.data);
  }
}
