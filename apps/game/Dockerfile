# Built from the repository root (the game server needs the shared protocol package):
#   docker build -f apps/game/Dockerfile .
FROM node:22-trixie-slim
RUN corepack enable
WORKDIR /app

# Manifests first, so the install layer is cached until a dependency changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/game/package.json apps/game/
COPY packages/game-protocol/package.json packages/game-protocol/
RUN pnpm install --frozen-lockfile --prod --filter "@transcendence/game..."

COPY packages/game-protocol/src packages/game-protocol/src
COPY apps/game/src apps/game/src

ENV NODE_ENV=production
USER node
WORKDIR /app/apps/game
EXPOSE 4000
CMD ["node", "src/main.ts"]
