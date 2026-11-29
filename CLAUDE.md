# Election Atlas engineering rules

- Follow DESIGN.md. Use Vue, TypeScript, Tailwind CSS v4 and shadcn-vue; preserve the existing Pinia, i18n and domain/service layers.
- Write a failing regression test before implementation and refactoring. Run npm test, npm run build and npm run test:e2e; never claim passing tests without observing the results.
- Place all UI copy, hints and accessibility labels in src/i18n/zh-TW.json; never use source election data as translation keys.
- Unify design tokens, numeric typography, legends and charts. Avoid duplicate components, unnecessary dependencies, repetitive same-size cards, page-wide horizontal overflow and occlusion by fixed elements.
- Support 320px through wide displays, both orientations, safe areas, 44px touch targets and keyboard focus. Respect prefers-reduced-motion; background updates replace values in place and preserve selection, focus, scroll and geometry.
- Do not change party data colors, sources or statistical definitions. Never equate leading with confirmed, fabricate historical observations or hide source status.
- CI on develop and feature branches verifies only, never deploys. Do not merge into main without authorization.
- Fixed navigation ancestors must not use transform, filter, backdrop-filter or other properties that create a fixed-position containing block. Overlays in short viewports must scroll internally.
- Preserve manual history selection by timestamp; refresh adds only actual observations and never resets inspection. Data motion defaults on and uses shared CountUp, CSS reveals and persisted settings. First visible entry and explicit detail switches may animate from zero, while background updates show real values in place. Disabled or reduced motion renders final values on the first frame.
- Avoid duplicate fixed navigation in short landscape viewports. Never clip chart percentages into incorrect numbers; hide internal labels in narrow segments while preserving complete legends and accessible details. Focus the actual scrollable table region.
- Base UI review on actual tests across all five pages, narrow phones, landscape, tablets and desktop in Chromium, WebKit and Firefox. Record outstanding physical-device validation.

- Use shared semantic cursor rules in main.css: pointer for actionable buttons, links, options and SVG controls; not-allowed for disabled controls that must not activate; text for inputs, ew-resize for time sliders and crosshair for trend charts. Do not imply static cards or noninteractive charts are clickable.

- Pinned county cards must not flip or shift in response to lens content height. Determine the fixed frame from map and county label bounds, scroll only the content, and use a fixed-height sheet when space is insufficient.

- Donuts, columns, trends and all data progress indicators share motion settings and reduced-motion support. On desktop, leaving an overview donut party clears the selection; touch retains a dismissible preview. Quantitative map coloring must match legends, units and real data.

- Mayor previews and details show the top two candidates, with lower visual emphasis but complete information for the runner-up. Reuse candidate rows and motion settings; hover displays static real values.

- Read the site version only from package.json. Use a shared, quiet footer without adding fixed layout or hard-coded versions; allow wrapping on narrow viewports but never clip the version string.

- Reuse data motion for county changes. Present long text and status information with semantic paragraphs, appropriate line height and responsive columns; never clip mobile text.

- Whenever navigation, summaries, details, filters or explanations include both mayors and councilors, put mayors first. Preserve individual lenses and original data. Do not use CSS order to create a mismatch between visual and keyboard order.

- The Central Election Commission (CEC) is the sole external election data source. Validate council district seat allocations against the announcement; never infer winners from missing or unmarked data. Preserve the last successful official district results on failure and never mix in old third-party snapshots.

- Keep the overview map and statistics columns equal in outer height using natural CSS Grid stretch; single-column mobile layouts retain natural content height.
- Use shared select-item/select-trigger styles and amber-brown tokens for dropdown hover and keyboard highlights. Do not use individual overrides or red/pink highlights.

- Use English for new code, identifiers, comments, and engineering documentation; localized UI strings and original source data are exceptions.
- Centralize external source URLs in config/sources.json. Only the daily collector may request CEC results; the browser reads the published static snapshot. Preserve last valid observations and never infer missing results.

- Keep unchanged official district results referentially stable, batch candidate updates once per snapshot, and load shared map geometry only on map routes. Preserve explicit refresh and imported map behavior; avoid speculative dependencies.

- Use the shared Table component to detect actual horizontal overflow with scrollWidth/clientWidth. Show a text hint, 44px left/right buttons and edge gradients in available scroll directions only when overflow exists. Preserve native gestures, keyboard focus on the actual scroll region, table semantics and every data column; avoid per-page duplication.

- Each Map Inspector party or pending-seat tile supports hover, keyboard, click-to-pin and mobile tap. Present official candidates by district and official marks; never rank votes across districts or infer missing names. Reuse CouncilCandidateRow, the national JSON snapshot and the 60-second global preview request cooldown with hover debounce. Never request additional upstream county data. Respect shared motion settings and reduced motion.

- Bound candidate table rendering to 100 rows per page without restricting search or CSV export. Pause automatic network polling in hidden tabs; manual refresh remains available.

- Use shared CandidateName with gold text and a solid check badge for elected candidates, independently of party colors. A mayor is marked elected only when counting is complete and the unique highest-vote candidate has the CEC elected mark. Highest votes and leading are not elected. Retain original council candidate status codes rather than interpreting translated labels.

- Only explicit selection or expansion may use shared reveal to inspect visibility and scroll to new candidates or detail headings. Hover, background updates and already-visible content must not move the viewport. Preserve fixed navigation, safe areas, keyboard focus and reduced motion.

- Validate all published snapshot records before applying any state changes; never infer a mayor's elected marker from completion alone.

- Election date and UTC offset are configured in config/sources.json. After the local election day ends, collect once per local day and default browser checks to one hour. Publication failures retain the newest validated cached or bundled snapshot; report failure without clearing data.

- Cloudflare live mode is restricted to the configured election day. Only scheduled collection may fetch CEC upstreams; public snapshot reads must be bounded, cached and never trigger collection. Preserve last valid observations and retain static fallback. Optional traffic metrics require a separate Firebase project, anonymous authentication and enforced App Check; deny client database access, avoid storing IP or personal profiles, never enable with unreviewed credentials or billing.

- A release runs from clean main: release gate, shared version/tag/GitHub Release, Pages deployment and live version verification, then back-merge the exact released commit into origin/develop using a temporary worktree and a normal push. Never force-push or choose a conflicting side blindly. A conflict stops synchronization with a file list; resolve it explicitly and retry only synchronization, not the release.

## Cross-device interaction contract (all UI)

- Every enabled control must perform its intended action on the first deliberate native click or tap. Never require a preliminary hover, focus, second tap or data refresh. Keep actions available during asynchronous loading when their UI can render independently; show explicit loading/error/empty states without losing the user's selection.
- Preserve desktop mouse hover previews, tooltips, highlighting and click/pin behavior. On touch, use direct tap to open, select or toggle; do not require hover. Detect actual PointerEvent pointerType for input behavior and hover/pointer capabilities for CSS, not user-agent strings, OS names or screen width alone. Hybrid devices must retain mouse, touch and keyboard access.
- Gate hover-driven state or layout changes to real hover-capable input; compatibility mouse/focus events from touch must not preempt click. Keep keyboard focus-visible feedback, Enter/Space activation, Escape dismissal and accessible native control semantics. Use one activation path; do not bind overlapping touchend/pointerup/click actions that can fire twice. Avoid unconditional preventDefault on touch or pointer events.
- Prefer native buttons, links and existing accessible shared controls. Keep touch targets usable (44px where applicable), native vertical/horizontal scrolling, pinch zoom and safe areas; do not open a dialog while the user is scrolling, and do not steal focus or scroll position on hover or background data updates. Reuse shared interaction logic rather than per-page or platform-specific patches.
- Verify every changed interaction with actual Playwright locator.tap() on Android Chromium and iOS WebKit touch projects and mouse hover/click plus keyboard tests on desktop. Include cold load, delayed/failed network, repeated open/close, selection/deselection, orientation and hybrid-input cases where applicable. Synthetic click or Enter alone is not touch coverage. Record real-device limitations and do not claim physical-device or complete CI verification without evidence.

- Hydrate the published app's shared election store from the validated build-time CEC JSON and any newer cached observations before mounting route content, even when automatic refresh is paused. Remote refresh must merge with that baseline, retain valid districts on partial or failed responses, and never gate map colors, counts, candidate lists or tab navigation. Keep initial snapshot provenance distinct from a successful network refresh; cover all five tabs on desktop, touch and WebKit with the remote publication delayed or unavailable.

## Global data motion contract (all charts and data visuals)

- All charts and data visualizations (bar/column, donut/pie, line/trend, stacked bars, progress bars, gauges, KPI count-ups, chart highlights, tooltips with data transitions and future chart types) MUST respect the single persisted Settings switch “Data motion” via useDisplayStore().effectiveMotion and the shared html[data-data-motion] token. Do not create independent switches or hard-code animation outside this gate. OS prefers-reduced-motion always takes precedence.
- When disabled, show final real values and geometry immediately: no count-up, reveal, tween, stagger, data-driven pulse or chart transition; cancel running data animations. Maintain accurate accessible labels and full interactive hover/tap/focus behavior regardless of motion preference. Non-data UI feedback must still respect reduced motion.
- **Mandatory first-viewport-entry animation (all chart and data visualizations):** when effectiveMotion is enabled, every chart, progress bar, gauge and associated count-up MUST play its entrance animation only when the actual visual first enters the viewport, including after scrolling, tab navigation or opening a detail panel. Above-the-fold visuals may animate immediately once visible; below-the-fold visuals MUST NOT start or finish their animation during route mount. Use a one-shot IntersectionObserver or an equivalent shared visibility helper, not scroll-event polling or arbitrary timers.
- Play once per mounted visualization. Scrolling away and back, resizing, orientation changes, hover and background refresh MUST NOT replay the entrance animation. Preserve selection, focus, scroll and chart scale. Explicit user-triggered replay is allowed only when effectiveMotion is enabled.
- If the global motion switch is off or reduced motion is requested, render the final values and geometry immediately, including offscreen content; switching motion off must cancel active or queued animations and settle values. Unsupported observers must fall back to readable final values, never permanently hidden or zero-valued content. Apply the same policy to desktop, iOS and Android; reuse shared visibility and animation logic rather than duplicating observers per datum.
- Verify enabled, disabled, persistence after reload, reduced motion, first viewport entry, repeated scrolling and live data updates in regression tests. Preserve desktop hover, native mobile tap and keyboard interaction in both motion modes.

## Performance and asynchronous data contract

- Keep the first render independent of network requests: hydrate the validated bundled/last-known snapshot synchronously. Never clear valid results, map colors, selection, scroll position or focus during background revalidation. Only validated observations may replace existing data; compare per-observation timestamps and retain partial results.
- Reuse validated immutable input and derived results where possible. Deduplicate identical in-flight requests and avoid re-parsing unchanged serialized caches, repeated full validation, repeated sorting or deep reactive conversion of immutable large collections. Preserve source provenance, explicit retry and corruption/storage failure handling.
- Perform expensive pure parsing, geometry, aggregation or sorting off the main thread when profiling justifies it. Use bounded Web Workers with cancellation/termination, a compatibility fallback, and explicit error states. Async functions alone do not move CPU-bound computation off the main thread. Keep independent resources independent; never block ready sections on unrelated requests. Bound concurrency and never fan out browser requests to individual CEC districts.
- Use computed derived chart series, cached locale-aware formatters, stable keys/props and bounded lists. Batch coherent snapshot updates and avoid layout reads/writes per animation frame or per row. Do not restart data animations on background updates; honor the global motion and first-viewport-entry contracts.
- Add regression tests for delayed/failed responses, stale data, request deduplication, cancellation, unchanged data and large lists. Compare cold/warm startup, tab switches, search, scrolling, chart interaction, network volume, long tasks and memory with identical fixtures on desktop and mobile; document actual before/after measurements rather than asserting unmeasured speedups.

- Remote JSON parsing/validation should run in a bounded worker when feasible; do not delay validated startup hydration. Persist only the latest valid snapshot after rendering, coalesce pending writes, preserve newer cross-tab observations and handle storage failures without breaking UI.
- Share animation frame scheduling; cancel callbacks when a visual unmounts or motion is disabled. Keep per-frame work bounded and avoid creating independent perpetual loops for individual values.
- Track implementation, unit verification, browser verification and physical-device measurements separately. Only check a task when its acceptance evidence exists; an interrupted or queued CI run is not a pass.

- Render large expand-all lists in cancellable frame-sized batches without changing the complete search/export data. Use shallow/raw state only for replacement-only immutable collections; never mutate them in place.
- Use one-shot shared viewport observation for chart entrance and clean it up on unmount. Unsupported observers must show actual final values. Respect reduced motion and never require offscreen animations to finish before interacting.
- Speculative prefetch is optional, idle-only, bounded and disabled for hidden tabs, data-saver or slow connections; it must not trigger upstream data requests. Prefer the existing cache until measured capacity or latency requires a storage migration.
- Performance profiles must record fixture size, cold/warm route timings, request counts, long tasks (unsupported = null), DOM/worker lifetime and optional heap data. Distinguish driver wall time from user INP and real-device measurements; compare identical fixtures and environments.

- Offscreen numeric values must remain truthful before first viewport entry. Start the visible entrance animation only on actual intersection, not on mount; a data refresh updates real values even if the observer is waiting. Do not leave offscreen counters at zero as a placeholder or replay animations merely because data changed. Test actual visible animation start separately from pre-entry data correctness.

## Universal disclosure and UI transition contract

- All expandable/collapsible UI (accordions, disclosures, detail rows, expandable cards, menus and future components) MUST use a purposeful, short enter AND exit transition rather than abruptly appearing or disappearing when motion is allowed. Prefer a restrained 180–280ms eased height/opacity transition and a synchronized disclosure icon. Preserve layout, avoid bounce, excessive delay, fixed-height clipping, perpetual animation and unrelated movement.
- Respect the shared Data motion switch and prefers-reduced-motion for disclosure motion; when disabled, settle the final open/closed state immediately. Do not delay activation or network-independent content behind animation. Use reusable CSS/Vue transitions, no extra animation libraries or fixed timeout hacks.
- Native buttons must expose aria-expanded and aria-controls, support keyboard and first touch activation, maintain hover styling on desktop, and keep focus stable. Hidden content must not remain keyboard-accessible. Rapid repeated toggles must reverse or settle correctly; background refresh must not reopen, close or animate unchanged details.
- For party-seat disclosures, show only candidates counted by the official seat aggregation, reuse CouncilCandidateRow and the shared validated snapshot. Distinguish incomplete coverage and pending seats from elected people. Keep transient hover tooltips noninteractive; use the same disclosure in full detail cards and fixed/mobile panels without resizing their outer frames.
- Regression tests must exercise opening and closing, keyboard, real mobile tap, data motion on/off, reduced motion, repeated toggles and responsive overflow. Preserve all data and functionality across desktop and mobile.

- Interactive seat bars and their legend/disclosure rows share one selection state. Real mouse hover previews values and highlights the matching row without expanding or scrolling; first click/tap toggles the same disclosure. Preserve exact proportions and provide full-size alternative row controls for tiny or zero segments. Prefer rounded proportional tracks, subtle separators and inline details over repeated boxed cards. Gate data reveal and visual transitions with the shared motion preference.

- Validate untrusted network/storage input once at the boundary. Only typed, already validated, replacement-only snapshots may use the internal merge path; never bypass validation on imported or persisted raw data. Coalesced persistence must flush the latest pending value on pagehide and ignore obsolete callbacks. Observer generations must not act on registrations from a newer observer.

- Propagate request cancellation through network reads and snapshot Workers. Store disposal must abort active requests, release workers and timers, and prevent late results from mutating disposed state. Re-read the latest valid cross-tab cache before applying a remote refresh; never replace newer observations with an older request.

- Compare performance using the same runner, byte-identical data/map fixtures, pinned browser version, sequential samples and repeated medians. Keep raw evidence and exact revisions; unsupported values are null and no cross-runner speedup or physical-device conclusion may be inferred.
