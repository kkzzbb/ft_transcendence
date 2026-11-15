# Setting up on a fresh WSL machine

Run these in an Ubuntu terminal inside WSL, not in Windows PowerShell.

## 1. Packages

```bash
sudo apt update && sudo apt install -y git curl build-essential cmake clang-format
```

Use Ubuntu 24.04 (check with `lsb_release -d`): its `clang-format --version` is 18, the same as CI.
Other versions format some C++ differently and the CI check fails.

## 2. Node 22 and pnpm (no sudo needed)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.8/install.sh | bash
```

Close the terminal, open a new one, then:

```bash
nvm install 22 && nvm alias default 22
```

```bash
corepack enable && corepack prepare pnpm@10.28.0 --activate
```

## 3. Docker

Install Docker Desktop on Windows, enable **Settings → Resources → WSL integration** for your
Ubuntu, then check inside WSL:

```bash
docker run --rm hello-world
```

## 4. Git identity and GitHub login

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

```bash
gh auth login
```

Choose GitHub.com, HTTPS, and log in through the browser.

## 5. Get the project

```bash
git clone https://github.com/kkzzbb/SAUNA.git
cd SAUNA
```

## 6. Install and check

```bash
bash scripts/setup.sh
```

It checks your tools, creates `.env`, installs everything, builds the game server and runs all the
tests. Edit `.env` and change `POSTGRES_PASSWORD`.

## 7. Run it

The whole project, as evaluators will run it:

```bash
docker compose up --build --detach --wait
```

Open <https://localhost:8443> and accept the self-signed certificate.

For development with instant reload, run each part in its own terminal instead:

```bash
docker compose -f compose.yaml -f compose.dev.yaml up --detach --wait db
```

```bash
pnpm --filter @sauna/api dev
```

```bash
apps/game/build/debug/sauna_game
```

```bash
pnpm --filter @sauna/web dev
```

Then open <http://localhost:5173>.
