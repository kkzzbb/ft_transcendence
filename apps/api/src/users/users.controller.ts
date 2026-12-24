import { Controller, Get, Headers } from "@nestjs/common";
import type { User } from "@transcendence/api-schemas";
import { UsersService } from "./users.service.ts";

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** GET /api/users/me → the logged-in user, or 401. */
  @Get("me")
  me(@Headers("cookie") cookie: string | undefined): Promise<User> {
    return this.users.me(cookie);
  }
}
