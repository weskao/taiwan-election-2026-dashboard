# Shortcuts for the common taiwan-election-2026-dashboard commands. Run from the repo root.
NPM := npm
.DEFAULT_GOAL := dev

.PHONY: help setup dev phone build preview test e2e verify deploy release

# --bypass-lock lets a second dev server start; Vite then falls back to the next free port.
dev: node_modules ## `make dev`: Vite dev server on 127.0.0.1 (next free port if 5173 is taken)
	$(NPM) run dev -- --bypass-lock

# Same as eclipse-survivors: reuse the personal phone-dev skill where installed (branch menu, off and y=1).
# Without that skill, phone testing still works over the local Wi-Fi network.
PHONE_DEV := $(HOME)/.claude/skills/phone-dev/scripts/phone_dev.py
PHONE_BRANCH := $(filter-out phone,$(MAKECMDGOALS))
ifneq ($(filter phone,$(MAKECMDGOALS)),)
ifneq ($(PHONE_BRANCH),)
$(eval $(PHONE_BRANCH):;@:)
endif
endif

phone: node_modules ## `make phone [branch|off] [y=1]`: dev server reachable from a phone on the LAN/Tailscale
	@if [ -f "$(PHONE_DEV)" ]; then \
	  python3 "$(PHONE_DEV)" $(if $(filter off,$(PHONE_BRANCH)),--off,--interactive $(if $(y),--yes) $(if $(PHONE_BRANCH),--branch "$(PHONE_BRANCH)") --bypass-lock); \
	elif [ -n "$(PHONE_BRANCH)" ]; then \
	  echo "make phone $(PHONE_BRANCH) requires $(PHONE_DEV); plain make phone works without it."; exit 1; \
	else \
	  echo "Serving the dashboard on this computer's LAN (Ctrl+C to stop; trusted Wi-Fi only)."; \
	  npx vite --host 0.0.0.0 --bypass-lock; \
	fi

build: node_modules ## `make build`: type-check and compile the site into dist/ without publishing
	$(NPM) run build

preview: build ## `make preview`: serve the production build locally
	$(NPM) run preview

test: node_modules ## `make test`: unit tests
	$(NPM) test

e2e: node_modules ## `make e2e`: Playwright browser tests (installs Chromium, WebKit and Firefox)
	npx playwright install chromium webkit firefox
	$(NPM) run test:e2e

# Same steps as .github/workflows/ci.yml, so a green `make verify` predicts a green CI run.
verify: node_modules ## `make verify`: unit tests, production build, output audit and browser tests
	$(NPM) test
	$(NPM) run build
	$(NPM) run verify:public-build
	$(MAKE) e2e

# Requires an authenticated GitHub CLI and Pages source set to GitHub Actions; CI verifies before deploying.
deploy: ## `make deploy`: run CI on remote main, deploy to GitHub Pages and confirm the live version
	scripts/deploy-pages.sh

# scripts/release.sh gates on a clean main that matches origin/main with a green CI run, then the shared
# release flow bumps package.json, writes CHANGELOG.md, tags, pushes and creates the GitHub Release.
# After verified Pages deployment, synchronize the released commit to develop.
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

# One source image updates all brand assets; default converter is the local towebp command.
ICON_PYTHON ?= python3
.PHONY: icons
icons: ## `make icons ICON_SOURCE=/path/icon.webp`: refresh all web and native icon assets
	"$(ICON_PYTHON)" scripts/atlas-icon-assets.py "$(ICON_SOURCE)"

.PHONY: i18n-sync i18n-check
i18n-sync: ## Regenerate localized installation and native metadata
	node scripts/sync-app-metadata.mjs

i18n-check: ## Check generated localization metadata is up to date
	node scripts/sync-app-metadata.mjs --check

.PHONY: media-capture
media-capture: build ## Capture updated website screenshots, OG and demos
	npm run media:capture
