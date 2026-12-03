# Built from the repository root:
#   docker build -f infra/nginx/Dockerfile .

# Stage 1: build the web app into static files.
FROM node:22-trixie-slim AS web
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY packages/api-schemas/package.json packages/api-schemas/
COPY packages/game-protocol/package.json packages/game-protocol/
RUN pnpm install --frozen-lockfile --filter "@transcendence/web..."
COPY packages/api-schemas/src packages/api-schemas/src
COPY packages/game-protocol/src packages/game-protocol/src
COPY apps/web apps/web
RUN pnpm --filter @transcendence/web build

# Stage 2: nginx serves the files and forwards /api and /game.
FROM nginx:1.30-alpine
RUN apk add --no-cache openssl
COPY infra/nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY infra/nginx/self-signed-cert.sh /docker-entrypoint.d/10-self-signed-cert.sh
COPY --from=web /app/apps/web/dist /usr/share/nginx/html
EXPOSE 443
