import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_DEPS, type AppDeps } from "./deps.ts";
import { HealthModule } from "./health/health.module.ts";
import { AuthModule } from "./auth/auth.module.ts";
import { MatchesModule } from "./matches/matches.module.ts";
import { UsersModule } from "./users/users.module.ts";

/**
 * The root module. `forRoot(deps)` makes the outside dependencies injectable everywhere with
 * `@Inject(APP_DEPS)`, so no module reads the environment or opens a connection itself.
 */
@Global()
@Module({})
export class AppModule {
  static forRoot(deps: AppDeps): DynamicModule {
    return {
      module: AppModule,
      imports: [AuthModule, HealthModule, MatchesModule, UsersModule],
      providers: [{ provide: APP_DEPS, useValue: deps }],
      exports: [APP_DEPS],
    };
  }
}
