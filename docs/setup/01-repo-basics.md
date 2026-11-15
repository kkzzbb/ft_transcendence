# Step 1: Repository basics

## What

Four small files at the root of the repository:

| File             | Purpose                                                         |
| ---------------- | --------------------------------------------------------------- |
| `.gitignore`     | Keeps generated files and secrets out of git                    |
| `.editorconfig`  | Tells every editor to use the same indentation and line endings |
| `.gitattributes` | Forces Unix line endings in the repository                      |
| `README.md`      | The skeleton of the README the 42 subject requires              |

## How

- `.gitignore` lists `node_modules/`, build folders (`dist/`, `build/`), and every `.env` file
  except `.env.example`.
- `.editorconfig` sets 2 spaces for everything and 4 spaces for C++. Most editors read it
  automatically; VS Code needs the "EditorConfig" extension.
- `.gitattributes` has `* text=auto eol=lf`, so files are stored with `\n` line endings no
  matter who commits them.
- `README.md` starts with the exact first line the subject asks for and has every required
  section as a heading, most of them still empty.

## Why

- **Secrets must never be committed.** The subject requires credentials in a local `.env` that git
  ignores, plus an `.env.example`. Ignoring `.env` from the very first commit makes a leak
  impossible later.
- **Line endings matter on WSL.** Windows tools write `\r\n`. A shell script with `\r\n` fails in
  Linux with confusing errors. Forcing `\n` in git avoids that for the whole team.
- **One style, no arguments.** With `.editorconfig`, nobody's editor reformats a file by accident,
  so diffs show only real changes.
- **The README is graded.** Having the headings in place from day one means each of us fills in
  our part as we go instead of writing everything the night before evaluation.
