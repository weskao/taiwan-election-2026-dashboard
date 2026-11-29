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

### Initial measured production sample (f3572da)

Source: CI run [46248005308](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46248005308), browser profile output collected before a superseding commit cancelled the suite. Fixture: 417,121 bytes, one manual snapshot refresh and three cycles of all five routes; motion disabled for the profiling run. This is a candidate-only sample, not a before/after comparison.

| Metric | Desktop Chromium | Phone portrait Chromium |
|---|---:|---:|
| Cold directory wall time (ms) | 586 | 471 |
| Long tasks (count) | 11 | 10 |
| Long task maximum (ms) | 110 | 90 |
| Long task total (ms) | 810 | 692 |
| Snapshot requests | 1 | 1 |
| Geometry requests | 1 | 1 |
| Active workers at all 15 route checkpoints | 0 | 0 |
| Sources DOM nodes, cycle 1 → 3 | 212 → 212 | 212 → 212 |
| Council DOM nodes, last cycle | 1610 | 1620 |
| Council wall time, last cycle (ms) | 202 | 209 |

The single-request and worker-release checks held in these samples. Council has the largest DOM tree; it remains a priority for actual browser CPU/layout tracing. Long tasks above 50 ms persist, so this result is not a no-jank or INP claim. The same run reported offscreen CountUp values remaining at zero; traces identified this regression and the counter now preserves real data until the actual entrance animation starts. A full rerun, baseline comparison and physical device profile remain open.

### Same-runner baseline comparison

Run from a clean feature branch with the baseline revision present locally:

```bash
git fetch origin develop
bash scripts/profile-compare.sh "$(git merge-base HEAD origin/develop)"
```

The branch CI also runs this independently of the full verification job. Both production builds use byte-identical snapshot and map fixtures, the same Playwright version and browser engine installation, one worker, three repeats per project, and the same runner. The temporary baseline worktree is removed afterward. The output directory contains exact revisions and SHA-256 fixture checksums, raw logs and a median comparison JSON. Missing/unsupported metrics remain null; timing comparisons are diagnostic, not a pass threshold or a real-device INP result. The updated profile additionally samples p95 requestAnimationFrame intervals; these are frame intervals during the scripted session, not input delay. Browser DevTools tracing remains necessary to attribute the remaining long tasks to specific script/layout call stacks.

This comparison is queued by branch CI; no result is asserted until the artifact is available.

### Route attribution and longer-session diagnostics

The profile now assigns Long Tasks to the cold load or individual route by their start time; gaps are explicitly reported as unassigned. Each navigation checkpoint includes DOM count, worker count and optional heap bytes. The comparison summary includes route DOM counts, peak checkpoint workers and phase-level Long Task medians. This is temporal attribution, not proof of the underlying call stack.

For a separate diagnostic run (not a timing comparison), optionally capture a Chromium JavaScript CPU profile and exercise a longer navigation session:

```bash
npm run build
PROFILE_CYCLES=30 PROFILE_CPU_TRACE=1 npx playwright test e2e/performance-profile.spec.ts --project=desktop --workers=1
```

Open the attached `navigation.cpuprofile` in DevTools Performance or the JavaScript profiler to inspect hot functions. The CPU profile does not measure all browser layout/paint costs; use native Performance/Memory traces on real devices for those. Heap samples without forced GC and active-worker checkpoint counts are diagnostic only and do not prove absence of memory leaks. WebKit does not provide this Chromium CDP capture. Standard baseline comparison remains three cycles with no CPU profiler.

### Same-runner results (b6da762)

CI [46250684720](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46250684720), performance-compare job passed. Integrated develop baseline `24c1d18`, candidate `b6da762`, three samples per project, same runner, identical fixtures. Medians:

| Metric | Desktop baseline → candidate | Android emulation baseline → candidate | iPhone WebKit baseline → candidate |
|---|---:|---:|---:|
| Cold directory (ms) | 527 → 504 | 545 → 533 | 760 → 769 |
| Long Task count | 6 → 3 | 4 → 3 | unsupported |
| Long Task total (ms) | 374 → 207 | 254 → 206 | unsupported |
| Maximum Long Task (ms) | 79 → 73 | 74 → 73 | unsupported |
| Warm overview (ms) | 77 → 84 | 100 → 93 | 129 → 143 |
| Warm council (ms) | 155 → 157 | 150 → 165 | 228 → 236 |
| Warm mayor (ms) | 126 → 114 | 162 → 161 | 211 → 205 |
| Warm people (ms) | 144 → 135 | 152 → 157 | 187 → 181 |
| Warm sources (ms) | 67 → 61 | 86 → 95 | 100 → 115 |
| P95 frame interval (ms, rounded) | 33.3 → 33.3 | 16.8 → 16.8 | 176 → 166 |

The desktop/Android Long Task totals fell 44.65%/18.90%, and the people-phase median count fell to zero in both Chromium profiles. Some warm routes regressed; no universal speedup is claimed. Council remains a target: 68 ms/65 ms max phase task in desktop/Android and 1,676 DOM nodes in the last Android/WebKit council checkpoint. Startup still has two Long Tasks on both Chromium profiles. No active workers at navigation checkpoints. Heap median stayed 18.2 MB in Chromium; not a leak proof. This baseline already includes integrated non-performance features, not the original project before every optimization.

The independent verify job passed 88 unit tests (one skipped) and production build, but failed 12 browser cases (506 passed, 30 skipped): the disclosure test asserted nonzero fixture seats before requesting data while auto-refresh was paused, and two WebKit candidate expansion tests reached 100/101 rows within the assertion window. The follow-up explicitly requests the fixture and schedules data batches independently of animation frames; the full browser rerun is required. CPU/layout stack attribution and physical-device checks remain open.

### Automated diagnostic follow-up

After the standard comparison succeeds, the feature branch's comparison job runs two separate diagnostic sessions and uploads their attachments with the raw comparison. The three-cycle desktop session records a JavaScript CPU profile and Chromium DevTools timeline (`navigation.trace.json`) for actual script/layout/paint attribution. The longer session runs 30 cycles (150 route transitions) on desktop, Android emulation and iPhone WebKit. Chromium additionally runs controlled GC at the first and last Sources checkpoints and records retained JS heap; WebKit does not provide CDP heap sampling. Neither diagnostic session feeds into the standard comparison medians. These are browser-runner diagnostics, not physical device validation.

Local commands after a production build:

```bash
PROFILE_CPU_TRACE=1 PROFILE_LAYOUT_TRACE=1 npx playwright test e2e/performance-profile.spec.ts --project=desktop --workers=1
PROFILE_CYCLES=30 PROFILE_HEAP_GC=1 npx playwright test e2e/performance-profile.spec.ts --project=desktop --project=Android --project='iPhone WebKit' --workers=1
```

The 30-cycle profile checks the highest Sources DOM checkpoint count (not just the last). Retained heap samples are descriptive, not a hard threshold. The final traces and long-session results are not yet available.

### Editorial UI comparison (5eecacf)

CI [46274914904](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46274914904) passed the comparison, CPU/layout capture and long-session steps. Three samples per browser, same fixture and runner. Cold directory medians (baseline → candidate): desktop 562 → 587 ms; Android 577 → 537 ms; iPhone WebKit 855 → 870 ms. Long Task totals: desktop 626 → 668 ms; Android 535 → 468 ms; unsupported on WebKit. Mobile directory DOM 1351 → 1263, desktop 1426 → 1458. Sources DOM 211 → 202. Each of the three 150-transition sessions fetched one snapshot and one map, and Sources DOM stayed at 202 for all 30 checkpoints. Controlled GC retained heap: desktop 7,555,772 → 9,454,276 bytes, Android 7,447,116 → 9,586,236 bytes; WebKit unsupported. No universal speedup or leak-free claim. [Raw profiles and traces](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46274914904/artifacts/15315353176). Final revision and explicit layout-shift metrics remain to be verified.

### Checkpoint race correction (CI 46276020565)
The 30-cycle WebKit run failed at Sources cycle 27 (1,643 nodes versus 203 at every other checkpoint), while desktop and Android passed. The old readiness condition checked a persistent global monitor instead of the Sources article. The corrected spec awaits route-specific content and asserts that old map/directory nodes are absent; the maximum-DOM assertion is unchanged. It also records the sum of unexpected layout shifts across the scripted session (not standardized CLS; null if unsupported). A rerun is necessary before attributing the outlier solely to timing or claiming the fix is verified.
