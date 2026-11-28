# Shortcuts for the common taiwan-election-2026-dashboard commands. Run from the repo root.
NPM := npm
.DEFAULT_GOAL := dev

.PHONY: help setup dev build preview test e2e verify deploy release

# --bypass-lock lets a second dev server start; Vite then falls back to the next free port.
dev: node_modules ## `make dev`: Vite dev server on 127.0.0.1 (next free port if 5173 is taken)
	$(NPM) run dev -- --bypass-lock

build: node_modules ## `make build`: type-check and compile the site into dist/ without publishing
	$(NPM) run build

preview: build ## `make preview`: serve the production build locally
	$(NPM) run preview

test: node_modules ## `make test`: unit tests
	$(NPM) test

e2e: node_modules ## `make e2e`: Playwright browser tests (installs Chromium on first run)
	npx playwright install chromium
	$(NPM) run test:e2e

# Same steps as .github/workflows/ci.yml, so a green `make verify` predicts a green CI run.
verify: node_modules ## `make verify`: unit tests, production build and browser tests (the CI gate)
	$(NPM) test
	$(NPM) run build
	$(MAKE) e2e

# Requires an authenticated GitHub CLI and Pages source set to GitHub Actions; CI verifies before deploying.
deploy: ## `make deploy`: run CI on remote main and deploy the verified build to GitHub Pages
	gh workflow run ci.yml --ref main -f deploy_pages=true

# scripts/release.sh gates on a clean main that matches origin/main with a green CI run, then the shared
# release flow bumps package.json, writes CHANGELOG.md, tags, pushes and creates the GitHub Release.
release: node_modules ## `make release version=X.Y.Z`: gated GitHub release (changelog, tag, push, gh release)
	@test -n "$(version)" || { echo "usage: make release version=X.Y.Z"; exit 1; }
	scripts/release.sh $(version)

setup: node_modules ## `make setup`: install npm dependencies; other targets do this too

# Lists every target that carries a `## description`.
help: ## `make help`: list these commands
	@awk -F':.*## ' '/^[a-z-]+:.*## /{printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

# Installs dependencies on first run and whenever package.json or package-lock.json changes.
node_modules: package.json package-lock.json
	$(NPM) install
	@touch $@
