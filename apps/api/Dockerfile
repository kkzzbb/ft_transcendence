# Built from the repository root (the API needs the shared packages):
#   docker build -f apps/api/Dockerfile .
FROM node:22-trixie-slim
RUN corepack enable
WORKDIR /app

# Manifests first, so the install layer is cached until a dependency changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/api-schemas/package.json packages/api-schemas/
RUN pnpm install --frozen-lockfile --prod --filter "@transcendence/api..."

COPY tsconfig.base.json ./
COPY packages/api-schemas/src packages/api-schemas/src
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/src apps/api/src

ENV NODE_ENV=production
USER node
WORKDIR /app/apps/api
EXPOSE 3000
# NestJS decorators are not erasable TypeScript, so SWC compiles each file as it loads (reading
# tsconfig.json) instead of Node's built-in type stripping.
CMD ["node", "--import", "@swc-node/register/esm-register", "src/main.ts"]
