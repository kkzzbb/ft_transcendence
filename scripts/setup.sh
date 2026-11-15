#!/usr/bin/env bash
# One-time (and safe to re-run) development setup. Run from anywhere:
#   bash scripts/setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ok() { printf '  \033[32m✓\033[0m %s\n' "$1"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; }
fail() { printf '  \033[31m✗\033[0m %s\n' "$1"; missing=1; }
missing=0

echo "Checking tools"
if command -v node >/dev/null && [[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ]]; then
  ok "node $(node -v)"
else
  fail "Node 22 or newer (see docs/wsl-quickstart.md)"
fi
command -v pnpm >/dev/null && ok "pnpm $(pnpm -v)" || fail "pnpm (run: corepack enable)"
command -v cmake >/dev/null && ok "$(cmake --version | head -1)" || fail "cmake"
command -v c++ >/dev/null && ok "C++ compiler: $(c++ --version | head -1)" || fail "a C++20 compiler"
command -v clang-format >/dev/null && ok "clang-format" ||
  warn "clang-format not found: needed to format C++ before committing (CI checks it)"
command -v docker >/dev/null && ok "docker" || fail "docker (Docker Desktop with WSL integration)"
if [[ $missing -ne 0 ]]; then
  echo "Install the missing tools above, then run this script again."
  exit 1
fi

echo "Creating .env"
if [[ -f .env ]]; then
  ok ".env already exists, left as is"
else
  cp .env.example .env
  ok "copied .env.example to .env (change POSTGRES_PASSWORD)"
fi

echo "Installing TypeScript dependencies"
pnpm install --frozen-lockfile

echo "Building the game server (debug)"
(cd apps/game && cmake --preset debug >/dev/null && cmake --build --preset debug -j"$(nproc)")

echo "Running checks"
pnpm lint
pnpm typecheck
pnpm test
(cd apps/game && ctest --preset debug)

echo
echo "All set. Start everything with:  docker compose up --build --detach --wait"
echo "Then open https://localhost:8443"
