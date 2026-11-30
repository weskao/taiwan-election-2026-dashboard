# Performance and asynchronous data rules

- Keep the first render independent of network requests: hydrate the validated bundled/last-known snapshot synchronously. Never clear valid results, map colors, selection, scroll position or focus during background revalidation. Only validated observations may replace existing data; compare per-observation timestamps and retain partial results.
- Reuse validated immutable input and derived results where possible. Deduplicate identical in-flight requests and avoid re-parsing unchanged serialized caches, repeated full validation, repeated sorting or deep reactive conversion of immutable large collections. Preserve source provenance, explicit retry and corruption/storage failure handling.
- Perform expensive pure parsing, geometry, aggregation or sorting off the main thread when profiling justifies it. Use bounded Web Workers with cancellation/termination, a compatibility fallback, and explicit error states. Async functions alone do not move CPU-bound computation off the main thread. Keep independent resources independent; never block ready sections on unrelated requests. Bound concurrency and never fan out browser requests to individual CEC districts.
- Use computed derived chart series, cached locale-aware formatters, stable keys/props and bounded lists. Batch coherent snapshot updates and avoid layout reads/writes per animation frame or per row. Do not restart entrance animations on background updates; animate only changed visible values with the shared scheduler; honor the global motion and first-viewport-entry contracts.
- Add regression tests for delayed/failed responses, stale data, request deduplication, cancellation, unchanged data and large lists. Compare cold/warm startup, tab switches, search, scrolling, chart interaction, network volume, long tasks and memory with identical fixtures on desktop and mobile; document actual before/after measurements rather than asserting unmeasured speedups.

- Remote JSON parsing/validation should run in a bounded worker when feasible; do not delay validated startup hydration. Persist only the latest valid snapshot after rendering, coalesce pending writes, preserve newer cross-tab observations and handle storage failures without breaking UI.
- Share animation frame scheduling; cancel callbacks when a visual unmounts or motion is disabled. Keep per-frame work bounded and avoid creating independent perpetual loops for individual values.
- Track implementation, unit verification, browser verification and physical-device measurements separately. Only check a task when its acceptance evidence exists; an interrupted or queued CI run is not a pass.

- Render large expand-all lists in cancellable frame-sized batches without changing the complete search/export data. Use shallow/raw state only for replacement-only immutable collections; never mutate them in place.
- Use one-shot shared viewport observation for chart entrance and clean it up on unmount. Unsupported observers must show actual final values. Respect reduced motion and never require offscreen animations to finish before interacting.
- Speculative prefetch is optional, idle-only, bounded and disabled for hidden tabs, data-saver or slow connections; it must not trigger upstream data requests. Prefer the existing cache until measured capacity or latency requires a storage migration.
- Performance profiles must record fixture size, cold/warm route timings, request counts, long tasks (unsupported = null), DOM/worker lifetime and optional heap data. Distinguish driver wall time from user INP and real-device measurements; compare identical fixtures and environments.

- Offscreen numeric values must remain truthful before first viewport entry. Start the visible entrance animation only on actual intersection, not on mount; a data refresh updates real values even if the observer is waiting. Do not leave offscreen counters at zero as a placeholder or replay entrance animations merely because data changed. Test actual visible animation start separately from pre-entry data correctness.

- Validate untrusted network/storage input once at the boundary. Only typed, already validated, replacement-only snapshots may use the internal merge path; never bypass validation on imported or persisted raw data. Coalesced persistence must flush the latest pending value on pagehide and ignore obsolete callbacks. Observer generations must not act on registrations from a newer observer.

- Propagate request cancellation through network reads and snapshot Workers. Store disposal must abort active requests, release workers and timers, and prevent late results from mutating disposed state. Re-read the latest valid cross-tab cache before applying a remote refresh; never replace newer observations with an older request.

- Compare performance using the same runner, byte-identical data/map fixtures, pinned browser version, sequential samples and repeated medians. Keep raw evidence and exact revisions; unsupported values are null and no cross-runner speedup or physical-device conclusion may be inferred.

- Preserve reference identity when immutable snapshot observations and bounded history have not changed. Compare structured history points directly instead of serializing arrays for equality. Cleanup callbacks must be scoped to the exact registration they own, not merely the element or resource identifier.

- Attribute performance samples to specific user flows. Preserve raw timing evidence, report unassigned Long Tasks, and keep CPU profiling separate from normal timing comparisons. Heap samples without controlled GC are diagnostic only, not proof of leak freedom. Do not impose candidate-only optimized resource budgets on baseline measurements.

- User-requested data rendering must not depend on requestAnimationFrame. Use cancellable bounded task batches that can finish even when animation frames are throttled. Keep requestAnimationFrame for visual animation only. When tests pause automatic updates, explicitly load their mocked snapshot before asserting nonzero official data; never weaken data assertions or fabricate a nonzero segment to satisfy a test.

- Keep diagnostic profiling (CPU, layout tracing and controlled garbage collection) separate from timing benchmarks. Record equivalent route checkpoints and inspect maximum DOM growth as well as final counts. Do not use Chromium-only diagnostics as WebKit or physical-device evidence.

- Live counter deltas use one shared persistent IntersectionObserver and frame queue; cancel on unmount, viewport exit or motion disable. Retarget from the current displayed value and keep the accessible target exact. Offscreen/hidden/unchanged data requires no animation. Do not introduce per-row timers, per-frame layout reads, rank calculations or extra network polling.

- Keep live visual transitions viewport-scoped: 420ms for geometry and deltas, 220ms rank cue, 250ms map cue, 350ms result badge. Preserve zero-width stacked segments while they transition so shares remain contiguous. Reuse one persistent observer, one visibility listener, shared frame queue; never add polling, per-frame sorting or full-chart redraw loops. Display new entrants at real values; animate membership changes separately. A new historical point must not reset an inspected observation.

- Entry reveal state is separate from live geometry. Once the motion preference is disabled, mounted reveal groups settle and cannot replay merely because the preference is enabled again. Reserve numeric columns where practical and limit layout measurement to bounded small ranking groups.

- Mobile live refresh: use the shared paced frame queue; do not animate hidden, obscured or unchanged values. Stop periodic election and traffic timers while hidden. Publish a deferred validated result on visibility return; skip missed ticks rather than replay them. Top-two district selection scans once without sorting or copying the whole candidate list. Avoid backdrop blur on the frequently refreshed floating preview. Preserve sheet size/controls, selection and scroll while testing large updates.

- MotionPolicy broadcasts preference changes once, MotionScope joins it with shared visibility, and the reusable effect strategy owns imperative animation cancellation. Use the root CSS kill switch for all transitions, including UI primitives; use the scope gate for live geometry. Keep numeric and chart data independent of motion state.

- Keep candidate directory row identity when district progress changes without candidate changes. Normalize searchable text at index construction and reuse locale aliases per region. Use the explicit covered-surface marker rather than document-wide relational CSS selectors.

- For large live collections, memoize immutable candidate rows and unchanged race cards with rank, grouping and locale dependencies. Keep settings and visibility in the shared motion policy, not in per-row render dependencies. Do not use SVG filters for refresh cues when an opacity cue suffices.
