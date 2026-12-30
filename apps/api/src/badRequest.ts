import { BadRequestException } from "@nestjs/common";

/** 400 with one readable line per problem, e.g. "password: Too small: ...". */
export function badRequest(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  return new BadRequestException(
    issues.map((issue) => `${issue.path.map(String).join(".")}: ${issue.message}`),
  );
}
