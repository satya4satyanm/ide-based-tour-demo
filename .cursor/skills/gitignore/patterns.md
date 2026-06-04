# Gitignore pattern sets

Use section headers from SKILL.md when merging. Lines are relative to repo root unless noted.

## universal

```
# Dependencies
# (stack-specific dependency dirs added below)

# Build output
# (stack-specific build dirs added below)

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

# Environment & secrets
.env
.env.*
!.env.example

# Test & coverage
coverage/
.nyc_output/
*.lcov

# Caches & temp
.cache/
.parcel-cache/
.turbo/
.tmp/
temp/
tmp/
*.tmp
*.temp

# OS
.DS_Store
.AppleDouble
.LSOverride
Thumbs.db
ehthumbs.db
Desktop.ini

# Editors & IDEs
.idea/
*.iml
*.swp
*.swo
*~
.project
.classpath
.settings/
*.sublime-workspace
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
```

## node

```
node_modules/
jspm_packages/
.npm
.yarn/cache
.yarn/unplugged
.yarn/build-state.yml
.yarn/install-state.gz
.pnp.*
bower_components/
```

## node-build

```
dist/
build/
out/
.next/
.nuxt/
.output/
.svelte-kit/
.vercel/
.netlify/
*.tsbuildinfo
```

## typescript

```
*.tsbuildinfo
```

## vite

```
dist/
dist-ssr/
*.local
```

## webpack / rollup

```
# (usually covered by dist/ / build/)
```

## next

```
.next/
out/
```

## nuxt

```
.nuxt/
.output/
.data/
```

## react / vue / angular (SPA)

```
# Use node + node-build; add if present:
.angular/
```

## python

```
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
venv/
.venv/
env/
ENV/
.env/
pip-log.txt
pip-delete-this-directory.txt
.pytest_cache/
.mypy_cache/
.ruff_cache/
htmlcov/
.tox/
.nox/
*.egg-info/
.eggs/
dist/
build/
*.egg
.coverage
.coverage.*
.hypothesis/
.ipynb_checkpoints/
.python-version
uv.lock
```

## poetry

```
poetry.lock
# Omit poetry.lock from ignore if the team commits it; default: do NOT ignore poetry.lock
```

## go

```
*.exe
*.exe~
*.dll
*.so
*.dylib
*.test
*.out
vendor/
```

## rust

```
/target/
**/*.rs.bk
Cargo.lock
# Omit Cargo.lock ignore for application crates if team commits it
```

## ruby

```
*.gem
*.rbc
.bundle/
vendor/bundle
.ruby-version
.ruby-gemset
Gemfile.lock
# Omit Gemfile.lock ignore if committed
```

## php

```
/vendor/
composer.phar
.phpunit.result.cache
```

## java / kotlin

```
*.class
*.jar
*.war
*.ear
hs_err_pid*
.gradle/
build/
target/
!.mvn/wrapper/maven-wrapper.jar
```

## dotnet

```
[Bb]in/
[Oo]bj/
[Ll]og/
[Ll]ogs/
*.user
*.suo
*.userosscache
*.sln.docstates
project.lock.json
project.fragment.lock.json
artifacts/
```

## docker

```
# Local override only; do not ignore Dockerfile
docker-compose.override.yml
.docker/
```

## terraform

```
.terraform/
*.tfstate
*.tfstate.*
crash.log
crash.*.log
override.tf
override.tf.json
*_override.tf
*_override.tf.json
.terraformrc
terraform.rc
```

## deno

```
.deno/
```

## turborepo

```
.turbo/
```

## ios / macos (xcode)

```
DerivedData/
*.pbxuser
!default.pbxuser
*.mode1v3
!default.mode1v3
*.mode2v3
!default.mode2v3
*.perspectivev3
!default.perspectivev3
xcuserdata/
*.xccheckout
*.moved-aside
*.hmap
*.ipa
*.dSYM.zip
*.dSYM
Pods/
Carthage/Build/
```

## unity

```
[Ll]ibrary/
[Tt]emp/
[Oo]bj/
[Bb]uild/
[Bb]uilds/
[Ll]ogs/
[Uu]ser[Ss]ettings/
[Mm]emory[Cc]aptured/
[Rr]ecordings/
```

## media / large assets (optional)

```
# Only add when repo has generated or local-only large media:
*.mp4
*.mov
*.avi
```

## lockfiles

Do **not** ignore lockfiles by default (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `Cargo.lock`, `Gemfile.lock`, `poetry.lock`) unless the user or project convention requires it.
