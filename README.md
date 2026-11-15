_This project has been created as part of the 42 curriculum by kkzzbb, <login2>, <login3>._

# SAUNA

A multiplayer browser game with a C++ game server and a TypeScript web app.
The game itself is still being chosen; this repository currently holds the project setup.

## Description

_To be written once the game is chosen: goal, overview, key features._

## Instructions

### Requirements

- Docker with Docker Compose
- For development: Node 22, pnpm 10, CMake 3.20+, a C++20 compiler, clang-format

### Run everything

```bash
cp .env.example .env
docker compose up --build --detach --wait
```

Then open <https://localhost:8443> and accept the self-signed certificate.

### Develop

```bash
bash scripts/setup.sh
```

See [docs/wsl-quickstart.md](docs/wsl-quickstart.md) for a fresh WSL machine and
[docs/setup/](docs/setup/00-overview.md) for what each part of the setup does and why.

## Team Information

| Member  | Role(s) | Responsibilities |
| ------- | ------- | ---------------- |
| kkzzbb  | _TBD_   | _TBD_            |
| _TBD_   | _TBD_   | _TBD_            |
| _TBD_   | _TBD_   | _TBD_            |

## Project Management

_How work is organized, tools, communication channels._

## Technical Stack

| Part        | Technology                                  |
| ----------- | ------------------------------------------- |
| Web app     | TypeScript, React, Vite, Tailwind CSS       |
| API         | TypeScript, Node, Express                   |
| Game server | C++20, CMake                                |
| Database    | PostgreSQL                                  |
| Deployment  | Docker Compose, nginx with HTTPS            |

## Database Schema

_To be written._

## Features List

_To be written._

## Modules

_Chosen modules, points, justification, who worked on each._

## Individual Contributions

_To be written._

## Resources

_References, and how AI was used: for which tasks and which parts of the project._
