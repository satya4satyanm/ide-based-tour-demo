---
name: gitignore
description: Creates or updates .gitignore with comprehensive ignore entries inferred from the workspace (languages, package managers, build tools, OS, IDEs). Use when the user invokes /gitignore, asks for a .gitignore, wants ignore rules for the repo, or says "add all gitignore entries".
---

# Gitignore

Create or update the repository root `.gitignore` so it includes every applicable standard ignore pattern for this workspace—without duplicating lines or dropping existing custom rules.

## Workflow

Copy and track progress:

```
- [ ] Step 1: Detect workspace stack(s)
- [ ] Step 2: Select pattern sets (see patterns.md)
- [ ] Step 3: Read existing .gitignore (if any)
- [ ] Step 4: Merge, dedupe, and write
- [ ] Step 5: Sanity-check (no tracked secrets/build artifacts left unignored)
```

### Step 1: Detect workspace stack(s)

Scan the repo root and common subfolders (one level deep is enough unless monorepo signals appear):

| Signal | Stack / tool |
|--------|----------------|
| `package.json` | Node.js / npm / yarn / pnpm |
| `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `bun.lock` | Lockfile-specific (see patterns.md) |
| `tsconfig.json`, `*.ts`, `*.tsx` | TypeScript |
| `vite.config.*`, `webpack.config.*`, `rollup.config.*` | Bundler output dirs |
| `next.config.*` | Next.js |
| `nuxt.config.*` | Nuxt |
| `angular.json` | Angular |
| `pyproject.toml`, `requirements.txt`, `Pipfile`, `setup.py` | Python |
| `poetry.lock` | Poetry |
| `.python-version`, `uv.lock` | pyenv / uv |
| `go.mod` | Go |
| `Cargo.toml` | Rust |
| `Gemfile` | Ruby |
| `composer.json` | PHP |
| `pom.xml`, `build.gradle*`, `settings.gradle*` | Java / Gradle / Maven |
| `*.csproj`, `*.sln` | .NET |
| `Dockerfile`, `docker-compose*.yml` | Docker (local override files) |
| `terraform.tfstate*`, `.terraform/` | Terraform |
| `.github/workflows/` | CI artifacts (optional `actions` caches) |
| `*.xcodeproj`, `Podfile` | iOS / CocoaPods |
| `*.unity` under `Assets/` | Unity |
| `deno.json`, `deno.lock` | Deno |
| `turbo.json` | Turborepo |
| `vercel.json` | Vercel |
| `netlify.toml` | Netlify |

If multiple stacks apply (e.g. Node + Python monorepo), include **all** matching pattern sets.

### Step 2: Select pattern sets

Read [patterns.md](patterns.md). Always include:

- **universal** — OS, editors, env/secrets, logs, temp
- Every stack block that matched Step 1

Do not add stack blocks with no evidence in the repo (avoid bloating with unused language rules).

### Step 3: Read existing `.gitignore`

- If missing → build from selected pattern sets only.
- If present → treat as source of truth for **custom** lines:
  - Keep user comments and non-standard paths verbatim.
  - Keep intentional negations (`!path`).
  - Do not delete project-specific rules even if redundant.

### Step 4: Merge, dedupe, and write

1. **Structure** — Group entries with `# Section` headers in this order when possible:
   - Dependencies
   - Build / compile output
   - Framework-specific (Next, Nuxt, etc.)
   - Test & coverage
   - Caches & package managers
   - Environment & secrets
   - Logs
   - OS
   - Editors & IDEs
   - Language/runtime-specific (Python, Go, …)
   - Infrastructure (Docker, Terraform)
   - Project-specific (preserve from old file last)

2. **Dedupe** — Same pattern once; prefer the more general rule if equivalent (`dist/` vs `dist`).

3. **Secrets** — Always include `.env`, `.env.*`, with `!.env.example` when the repo has `.env.example` or documents env templates.

4. **IDE** — For VS Code, use the project-friendly pattern when `.vscode/` has committed config:
   ```
   .vscode/*
   !.vscode/extensions.json
   !.vscode/settings.json
   ```
   Only add `!.vscode/launch.json` etc. if those files exist and are tracked.

5. **Write** — Single root `.gitignore` unless the user asked for nested/monorepo files.

### Step 5: Sanity-check

- Run `git status` if the repo is a git worktree; confirm build dirs (`dist/`, `node_modules/`, `__pycache__/`, etc.) are ignored.
- If large generated folders are already tracked, tell the user they need `git rm -r --cached <path>` (do not run destructive git commands unless asked).

## Rules

- **Minimize scope** — Only change `.gitignore` (and nested ones only if monorepo or user requested).
- **No empty sections** — Omit section headers with zero entries.
- **No time-sensitive URLs** — Do not fetch external gitignore templates; use patterns.md.
- **Monorepo** — If multiple `package.json` files exist at different roots, consider root + per-package `.gitignore` only when layouts clearly require it; default to one comprehensive root file.

## Examples

**User:** `/gitignore`

**Agent:** Detect `package.json` + `tsconfig.json` → apply universal + node + typescript + (vite/webpack if config found) → merge with existing file → write sorted sections.

**User:** "Add all possible gitignore entries for this repo"

Same workflow; include every pattern set justified by workspace signals, not every block in patterns.md blindly.

## Additional resources

- Stack-specific globs and lockfile lines: [patterns.md](patterns.md)
