# Setting up on a fresh WSL machine

Run these in an Ubuntu terminal inside WSL, not in Windows PowerShell.

## 1. Packages

```bash
sudo apt update && sudo apt install -y git curl build-essential cmake clang-format
```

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
pnpm install
```

```bash
pnpm lint && pnpm typecheck && pnpm test
```

## 7. Run it

```bash
cp .env.example .env
```

```bash
pnpm --filter @sauna/api dev
```

In a second terminal: `curl http://localhost:3000/api/health`.
