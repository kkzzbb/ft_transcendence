# Built from the repository root (the API needs the shared packages):
#   docker build -f apps/api/Dockerfile .
FROM node:22-trixie-slim
RUN corepack enable
WORKDIR /app

# Manifests first, so the install layer is cached until a dependency changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/api-schemas/package.json packages/api-schemas/
COPY packages/game-protocol/package.json packages/game-protocol/
# The install runs `prisma generate` (the API's postinstall), which needs the schema and config.
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN pnpm install --frozen-lockfile --prod --filter "@transcendence/api..."

COPY tsconfig.base.json ./
COPY packages/api-schemas/src packages/api-schemas/src
COPY packages/game-protocol/src packages/game-protocol/src
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/src apps/api/src

ENV NODE_ENV=production
# No Prisma update checks or telemetry from inside the container.
ENV CHECKPOINT_DISABLE=1
USER node
WORKDIR /app/apps/api
EXPOSE 3000
# First apply any new database migrations, then start the API. `exec` makes node the main
# process, so it receives Docker's SIGTERM. NestJS decorators are not erasable TypeScript, so SWC
# compiles each file as it loads (reading tsconfig.json) instead of Node's built-in type stripping.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node --import @swc-node/register/esm-register src/main.ts"]
