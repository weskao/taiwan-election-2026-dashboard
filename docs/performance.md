# Dashboard performance verification

## Scope and decisions

The production snapshot at the start of this branch is approximately 417 KB (the exact fixture byte count is captured by the profile). It is one versioned, public snapshot, not an unbounded database. Keep the existing synchronous validated startup contract and the small in-memory baseline; defer and coalesce persistence after rendering. IndexedDB was evaluated but is not introduced: it would require asynchronous hydration, a migration and a new failure mode. Reassess when measured storage/parse stalls, quota failures, or materially larger/multiple snapshots justify it; do not add IndexedDB merely to duplicate localStorage.

The worker handles remote JSON parse/validation; initial bundled/cached hydration and final reactive application still run on the main thread to preserve immediate startup. Native localStorage writes are still synchronous inside an idle callback. Route prefetch is speculative and bounded to one chunk per navigation, not an upstream request or an unconditional startup waterfall. Browsers without requestIdleCallback skip speculative prefetch. No dependencies, cloud services or billing changes.

## Repeatable production profile

Run the same fixture, browser version, device profile and machine for base and candidate. Do not compare CI timings from different runners as a guaranteed speedup.

```bash
npm ci
npm run build
npx playwright install --with-deps chromium webkit
npx playwright test e2e/performance-profile.spec.ts --project=desktop --project=Android --project='iPhone WebKit'
```

For a base worktree, copy the profile spec and the corresponding project configuration from this branch before running the command; do not merge the application optimizations. For an unchanged fixture, use the same public/data/cec.json in both worktrees. The JSON attachment records cold directory load (including one manual snapshot refresh), three navigation cycles, route wall times, DOM counts, worker counts, network request counts, supported Long Task totals/maximum and optional JS heap size. Unsupported browser metrics are null, not zero. The repeated route test detects gross DOM accumulation and unreleased workers; it is not proof of no memory leak. Wall times include Playwright overhead and are not INP. Use DevTools Performance traces for script/layout attribution and the Memory panel for retained objects.

## Physical device acceptance

- iOS Safari (and optionally iOS Chrome), Android Chrome: run the same production build via LAN, cold and warm, portrait and landscape, with motion on/off. Record device, OS, browser, commit, network and fixture.
- Check map/route entry, candidate search and CSV, rapid switches while a delayed snapshot is pending, partial/failing refresh, collapse/expand during background work, and first-viewport chart animations.
- Use Safari Web Inspector or Chrome DevTools remote debugging to record long tasks/frames, heap snapshots before/after repeated navigation, and 15–30 minutes of normal use. Check that the site remains interactive and no worker, timer, stale data or detached DOM accumulates.
- Report actual numbers and artifacts before marking physical-device or before/after verification complete. Playwright WebKit is not a real iPhone.

## Evidence ledger

- Local targeted Red/Green: parser, coalesced persistence scheduler, shared frame queue, candidate index, first-entry observer, bounded expansion and prefetch policy (seven new tests; 14 targeted tests total).
- CI run 46247372369: unit suite passed, build failed on old CountUp frame variable. Fixed in d9ba240.
- CI run 46247566770 (d9ba240): unit suite and production build passed; full browser suite not confirmed before superseding commit.
- CI run 46248005308 (f3572da): complete npm test and production build passed; browser test and profile pending at this checkpoint.
- Final HEAD profile, full CI, and physical-device before/after evidence: pending. Do not interpret these harnesses as measured improvements until results are available.
