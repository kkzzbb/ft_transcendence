# Step 2: Workspace, TypeScript, lint and format

## What

The tooling every TypeScript package in the repository shares:

| File                  | Purpose                                                           |
| --------------------- | ----------------------------------------------------------------- |
| `package.json`        | Root scripts (`lint`, `format`, `typecheck`, `test`, `build`)     |
| `pnpm-workspace.yaml` | Says where packages live and pins every dependency version        |
| `pnpm-lock.yaml`      | Exact versions that were installed; generated, always committed   |
| `.nvmrc`              | The Node version (22)                                             |
| `tsconfig.base.json`  | TypeScript rules that every package extends                       |
| `eslint.config.js`    | Lint rules                                                        |
| `prettier.config.js`  | Formatting rules, plus `.prettierignore` for files Prettier skips |

## How

- **pnpm workspace.** The repository is a "monorepo": several packages in one repository.
  `pnpm-workspace.yaml` lists `apps/*` and `packages/*`. One `pnpm install` at the root installs
  everything, and `pnpm -r <script>` runs a script in every package.
- **Catalog.** Versions are written once, under `catalog:` in `pnpm-workspace.yaml`. A package
  then says `"zod": "catalog:"` instead of a version number.
- **`packageManager` field.** `package.json` names the exact pnpm version, so everyone and CI use
  the same one.
- **Strict TypeScript.** `tsconfig.base.json` turns on `strict` and `noUncheckedIndexedAccess`.
  It also sets `noEmit`: TypeScript only checks types here, it never writes `.js` files (Vite
  builds the web app, and Node runs the API's `.ts` files directly).
- **ESLint** uses the type-aware `strictTypeChecked` rules from `typescript-eslint`, so it can
  catch things like a forgotten `await`.
- **Prettier** formats everything it understands. `eslint-config-prettier` switches off the lint
  rules that would disagree with it.

Commands, all from the repository root:

```bash
pnpm install
```

```bash
pnpm lint
```

```bash
pnpm format
```

```bash
pnpm typecheck
```

## Why

- **One repository** means a change that touches the web app, the API and the shared schemas is
  a single pull request that CI checks as a whole.
- **pnpm** is fast, and stricter than npm: a package can only import what it declares.
- **One catalog** prevents the classic bug of two packages using two versions of the same
  library.
- **Strict types and lint from the first commit.** Turning them on later means fixing hundreds
  of old errors. Starting strict costs nothing.
- **A formatter ends style discussions.** Nobody reviews spaces or quotes; the tool decides.
- **Much of our code will be written with AI tools.** Strict checks are the cheapest way to catch
  their mistakes before a human has to.
