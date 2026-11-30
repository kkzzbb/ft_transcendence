import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.ts";
import type { AppDeps } from "./deps.ts";

/** Builds the Nest app around `deps`. Does not listen; `main.ts` and the tests do that. */
export async function createApp(deps: AppDeps): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(deps), {
    bodyParser: false,
    logger: ["error", "warn"],
  });
  app.setGlobalPrefix("api");
  app.disable("x-powered-by");
  app.useBodyParser("json", { limit: "100kb" });
  return app;
}
