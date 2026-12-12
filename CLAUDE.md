# Election Watch engineering rules

- Follow DESIGN.md. Use Vue, TypeScript, Tailwind CSS v4 and shadcn-vue; preserve the existing Pinia, i18n and domain/service layers.
- Write a failing regression test before implementation and refactoring. Run npm test, npm run build and npm run test:e2e; never claim passing tests without observing the results.
- Place all UI copy, hints and accessibility labels in both src/i18n/zh-TW.json and src/i18n/en.json with matching keys and parameters; never use source election data as translation keys.
- Unify design tokens, numeric typography, legends and charts. Avoid duplicate components, unnecessary dependencies, repetitive same-size cards, page-wide horizontal overflow and occlusion by fixed elements.
- Support 320px through wide displays, both orientations, safe areas, 44px touch targets and keyboard focus. Respect prefers-reduced-motion; background updates replace values in place and preserve selection, focus, scroll and geometry.
- Do not change party data colors, sources or statistical definitions. Never equate leading with confirmed, fabricate historical observations or hide source status.
- CI on develop and feature branches verifies only, never deploys. Do not merge into main without authorization.
- Fixed navigation ancestors must not use transform, filter, backdrop-filter or other properties that create a fixed-position containing block. Overlays in short viewports must scroll internally.
- Preserve manual history selection by timestamp; refresh adds only actual observations and never resets inspection. Data motion defaults on; follow the global motion contract for entrance, live deltas, cancellation and exact values.
- Avoid duplicate fixed navigation in short landscape viewports. Never clip chart percentages into incorrect numbers; hide internal labels in narrow segments while preserving complete legends and accessible details. Focus the actual scrollable table region.
- Base UI review on actual tests across all five pages, narrow phones, landscape, tablets and desktop in Chromium, WebKit and Firefox. Record outstanding physical-device validation.

- Use shared semantic cursor rules in main.css: pointer for actionable buttons, links, options and SVG controls; not-allowed for disabled controls that must not activate; text for inputs, ew-resize for time sliders and crosshair for trend charts. Do not imply static cards or noninteractive charts are clickable.

- Pinned county cards must not flip or shift in response to lens content height. Determine the fixed frame from map and county label bounds, scroll only the content, and use a viewport-bounded floating card on desktop when space is insufficient; use a fixed-height sheet on touch or narrow layouts without moving the background.

- Donuts, columns, trends and all data progress indicators share motion settings and reduced-motion support. On desktop, leaving an overview donut party clears the selection; touch retains a dismissible preview. Quantitative map coloring must match legends, units and real data.

- Mayor previews and details show the top two candidates with lower visual emphasis but complete information for the secondary candidate. Do not display ordinal rank labels beside candidate names; communicate hierarchy through spacing, dividers, typography and the official elected badge. Keep CSV headers descriptive rather than ordinal. Reuse candidate rows and motion settings; hover opens with actual values and animates subsequent updates for the same candidate only.

- Read the site version only from package.json. Use a shared, quiet footer without adding fixed layout or hard-coded versions; allow wrapping on narrow viewports but never clip the version string.

- Reuse data motion for county changes. Present long text and status information with semantic paragraphs, appropriate line height and responsive columns; never clip mobile text.

- Whenever navigation, summaries, details, filters or explanations include both mayors and councilors, put mayors first. Preserve individual lenses and original data. Do not use CSS order to create a mismatch between visual and keyboard order.

- The Central Election Commission (CEC) is the sole external election data source. Validate council district seat allocations against the announcement; never infer winners from missing or unmarked data. Preserve the last successful official district results on failure and never mix in old third-party snapshots.

- On desktop Overview, keep county details immediately below the map in the same left column, and national summary/lens in the right column. Use independent natural content heights instead of forced equal-height columns; never stretch the map to accommodate detail content. Mobile uses a single natural-flow column with map, summary controls and county details; preserve one detail instance, accessible focus and the shared reveal behavior.
- Use shared select-item/select-trigger styles and amber-brown tokens for dropdown hover and keyboard highlights. Do not use individual overrides or red/pink highlights.

- Use English for new code, identifiers, comments, and engineering documentation; localized UI strings and original source data are exceptions.
- Centralize external source URLs in config/sources.json. Only the daily collector may request CEC results; the browser reads the published static snapshot. Preserve last valid observations and never infer missing results.

- Keep unchanged official district results referentially stable, batch candidate updates once per snapshot, and load shared map geometry only on map routes. Preserve explicit refresh and imported map behavior; avoid speculative dependencies.

- Use the shared Table component to detect actual horizontal overflow with scrollWidth/clientWidth. Show a text hint, 44px left/right buttons and edge gradients in available scroll directions only when overflow exists. Preserve native gestures, keyboard focus on the actual scroll region, table semantics and every data column; avoid per-page duplication.

- Each Map Inspector party or pending-seat tile supports hover, keyboard, click-to-pin and mobile tap. Present official candidates by district and official marks; never rank votes across districts or infer missing names. Reuse CouncilCandidateRow, the national JSON snapshot and the 60-second global preview request cooldown with hover debounce. Never request additional upstream county data. Respect shared motion settings and reduced motion.

- Bound candidate table rendering to 100 rows per page without restricting search or CSV export. Pause periodic refresh and traffic timers in hidden documents; manual refresh remains available in the visible page.

- Use shared CandidateName with gold text and a solid check badge for elected candidates, independently of party colors. A mayor is marked elected only when counting is complete and the unique highest-vote candidate has the CEC elected mark. Highest votes and leading are not elected. Retain original council candidate status codes rather than interpreting translated labels.

- Only explicit detail navigation or intentional expansion may use shared reveal to inspect visibility and scroll to new candidates or detail headings. Hover, background updates and already-visible content must not move the viewport. Preserve fixed navigation, safe areas, keyboard focus and reduced motion.

- Validate all published snapshot records before applying any state changes; never infer a mayor's elected marker from completion alone.

- Election date and UTC offset are configured in config/sources.json. After the local election day ends, collect once per local day and default browser checks to one hour. Publication failures retain the newest validated cached or bundled snapshot; report failure without clearing data.

- Cloudflare live mode is restricted to the configured election day. Only scheduled collection may fetch CEC upstreams; public snapshot reads must be bounded, cached and never trigger collection. Preserve last valid observations and retain static fallback. Optional traffic metrics require a separate Firebase project, anonymous authentication and enforced App Check; deny client database access, avoid storing IP or personal profiles, never enable with unreviewed credentials or billing.

- When `$release` starts on `develop`, recommend 「先將 develop 合併到 main，保留 develop，再發布」 as the first branch option. After the user authorizes the merge, merge `develop` into `main` with `--no-ff`, push `main`, and wait for CI on that commit. Keep `develop` locally and on `origin`.
- A release runs from clean main: release gate, shared version/tag/GitHub Release, Pages deployment and live version verification, then back-merge the exact released commit into origin/develop using a temporary worktree and a normal push. Never force-push or choose a conflicting side blindly. A conflict stops synchronization with a file list; resolve it explicitly and retry only synchronization, not the release.

## Cross-device interaction contract (all UI)

- Every enabled control must perform its intended action on the first deliberate native click or tap. Never require a preliminary hover, focus, second tap or data refresh. Keep actions available during asynchronous loading when their UI can render independently; show explicit loading/error/empty states without losing the user's selection.
- Preserve desktop mouse hover previews, tooltips, highlighting and click/pin behavior. On touch, use direct tap to open, select or toggle; do not require hover. Detect actual PointerEvent pointerType for input behavior and hover/pointer capabilities for CSS, not user-agent strings, OS names or screen width alone. Hybrid devices must retain mouse, touch and keyboard access.
- Gate hover-driven state or layout changes to real hover-capable input; compatibility mouse/focus events from touch must not preempt click. Keep keyboard focus-visible feedback, Enter/Space activation, Escape dismissal and accessible native control semantics. Use one activation path; do not bind overlapping touchend/pointerup/click actions that can fire twice. Avoid unconditional preventDefault on touch or pointer events.
- Project-wide focus visuals: do not draw enclosing focus outlines, rings or focus-only borders in the normal theme, including after Tab/Shift+Tab, arrow navigation, pointer/touch, dialog restoration and programmatic focus. Use the shared focus contract in `src/styles/main.css`: a single internal underline for ordinary controls, native option highlighting, and data-mark emphasis for charts/maps (never the outer hit-area box). Do not add local `focus-visible:ring-*`, `focus-visible:border-*`, outline offsets, or focus-only corner rounding; keep intentional selected, validation and structural borders independent of focus. Preserve native focus, keyboard activation, focus traps/restoration and visible keyboard cues; never blur controls to hide focus. Keep a system-color focus fallback in forced-colors mode. Regress actual Tab/Shift+Tab, mouse clicks and native taps, including stacked seat segments and narrow overlays; verify no enclosing outline/ring, stable geometry, and visible keyboard feedback.
- Prefer native buttons, links and existing accessible shared controls. Keep touch targets usable (44px where applicable), native vertical/horizontal scrolling, pinch zoom and safe areas; do not open a dialog while the user is scrolling, and do not steal focus or scroll position on hover or background data updates. Reuse shared interaction logic rather than per-page or platform-specific patches.
- Verify every changed interaction with actual Playwright locator.tap() on Android Chromium and iOS WebKit touch projects and mouse hover/click plus keyboard tests on desktop. Include cold load, delayed/failed network, repeated open/close, selection/deselection, orientation and hybrid-input cases where applicable. Synthetic click or Enter alone is not touch coverage. Record real-device limitations and do not claim physical-device or complete CI verification without evidence.

- Hydrate the published app's shared election store from the validated build-time CEC JSON and any newer cached observations before mounting route content, even when automatic refresh is paused. Remote refresh must merge with that baseline, retain valid districts on partial or failed responses, and never gate map colors, counts, candidate lists or tab navigation. Keep initial snapshot provenance distinct from a successful network refresh; cover all five tabs on desktop, touch and WebKit with the remote publication delayed or unavailable.

## Global motion and live data contract

- Follow [.claude/rules/live-data-motion.md](.claude/rules/live-data-motion.md) for every data visualization, ranking, animated status, overlay, disclosure and new motion effect. Use the single persisted Settings switch, OS reduced motion and page visibility via the shared MotionPolicy, MotionScope and root CSS gate.
- Show accurate values immediately when motion is disabled or unavailable. Never restart entrance motion on refresh or re-enable; preserve candidate identity, open panels, selection, history, scroll and focus. Background updates must not compromise native interactions, data semantics or responsive geometry.
- Use the shared policy/effect/visibility/frame primitives, not duplicate per-feature settings watchers or direct imperative animations. Verify actual settings, automatic refresh while a modal is open, live rank replacement, and device/browser coverage before merging.

## Performance and asynchronous data contract

- Follow [.claude/rules/performance.md](.claude/rules/performance.md) for the full performance contract. Keep valid data immediately readable, deduplicate network and CPU work, use bounded cancellable background tasks, and never replay entrance motion on silent refresh. Keep source truth, accessibility and responsiveness intact.
- TDD and verified before/after evidence are mandatory for performance work; implementation completion is not equivalent to browser or physical-device acceptance. Do not check unverified acceptance tasks.

## Universal disclosure and UI transition contract

- All expandable/collapsible UI (accordions, disclosures, detail rows, expandable cards, menus and future components) MUST use a purposeful, short enter AND exit transition rather than abruptly appearing or disappearing when motion is allowed. Prefer a restrained 180–280ms eased height/opacity transition and a synchronized disclosure icon. Preserve layout, avoid bounce, excessive delay, fixed-height clipping, perpetual animation and unrelated movement.
- Respect the shared Data motion switch and prefers-reduced-motion for disclosure motion; when disabled, settle the final open/closed state immediately. Do not delay activation or network-independent content behind animation. Use reusable CSS/Vue transitions, no extra animation libraries or fixed timeout hacks.
- Native buttons must expose aria-expanded and aria-controls, support keyboard and first touch activation, maintain hover styling on desktop, and keep focus stable. Hidden content must not remain keyboard-accessible. Rapid repeated toggles must reverse or settle correctly; background refresh must not reopen, close or animate unchanged details.
- For party-seat disclosures, show only candidates counted by the official seat aggregation, reuse CouncilCandidateRow and the shared validated snapshot. Distinguish incomplete coverage and pending seats from elected people. Keep transient hover tooltips noninteractive; use the same disclosure in full detail cards and fixed/mobile panels without resizing their outer frames.
- Regression tests must exercise opening and closing, keyboard, real mobile tap, data motion on/off, reduced motion, repeated toggles and responsive overflow. Preserve all data and functionality across desktop and mobile.

- Interactive seat bars and their legend/disclosure rows share one selection state. Real mouse hover previews values and highlights the matching row without expanding or scrolling; first click/tap toggles the same disclosure. Preserve exact proportions and provide full-size alternative row controls for tiny or zero segments. Prefer rounded proportional tracks, subtle separators and inline details over repeated boxed cards. Gate data reveal and visual transitions with the shared motion preference.

- Responsive directory views must preserve a single set of at most 100 rendered candidates; tests must explicitly choose the table when checking horizontal scrolling and use a validated snapshot rather than depending on remote timing. Treat source-unavailable and filtered-empty states differently. Do not use numeric inputs that silently normalize invalid page spellings; retain raw text and a numeric keyboard.
- Animate contiguous stacked charts as a single reveal, not independent segments that create temporary gaps. Keep party widths and colors exact, show true vertical column ticks, and preserve percentages in legend-only views. Use native pointer capture and a keyboard-operable range for trend inspection; vertical touch scrolling remains available.

- For source-contract regressions, assert required bindings and semantics independently of incidental attribute ordering, whitespace or added event hooks. Keep behavioral Playwright coverage; run unit tests after every template change, including integration fixes, before declaring CI green.

- Keep one canonical square, year-free WebP master at `assets/branding/master.webp`; update it and all derivatives using `make icons ICON_SOURCE=/path/icon.png` (PNG or WebP). Use the same 192px WebP for the 32 CSS px header, browser favicon and PWA; do not create redundant density copies. Preserve a 512px PWA WebP, opaque maskable WebP, Apple PNGs, and ICO fallback. Native Android uses one xxxhdpi legacy/round/foreground WebP set with system scaling and validated transparency, and iOS uses an opaque universal PNG. Generate and validate in temporary staging before replacing files. Use the maintainer's `towebp` by default; explicitly select `ICON_CONVERTER=pillow` only in portable development/CI. Preserve semantic Lucide icons and real party data colors. Native integration and actual devices remain separate acceptance steps.

## App identity and localization

- Keep localized brand names in locale resources (`src/i18n/zh-TW.json` and `src/i18n/en.json`). Use interpolation in translated UI copy; never hardcode brand names or years in components.
- Chinese language tags, regardless of script or region, and Cantonese/Mandarin aliases resolve to Traditional Chinese installation names; all other language tags use English. Do not infer language from the device region alone.
- Generate installation manifests, HTML metadata and native resource templates with `make i18n-sync`; CI verifies generated files and brand fallback. Retain the same PWA ID, scope, start URL, repository path, and shared text-free icon assets.
- Route tab titles use translated navigation labels and the current UI brand. Keep election data, identifiers and official candidate names unchanged. Do not confuse localized install labels with full UI language support or claim native integration until native projects and devices are verified.

- Keep locale key and interpolation parity; use a persistent system/Chinese/English UI preference independent of installation labels. Test every route in both languages on compact, landscape, tablet and desktop layouts. Never truncate essential navigation labels or numeric data.

- Regenerate README screenshots, animated demos and OG images from the real production build with `make media-capture`; do not fabricate data or keep stale public-facing brand media. Capture both supported UI locales for screenshots. Media-only CI writes must be scoped to the explicitly authorized source branch (develop or the brand feature branch), use fast-forward pushes, skip stale revisions, and never deploy.

- Follow [.claude/rules/i18n-ui-ux.md](.claude/rules/i18n-ui-ux.md) for mandatory localization, responsive UI/UX and TDD acceptance on all future UI changes.

- Shared segmented filters must show a persistent non-hover selected state (sliding fill and contrasting text, no decorative check), keep 44px targets and stable geometry, and update visible dependent content even before a county is selected. Keep map coloring independent of the overview lens. A lens/filter switch is not navigation: never auto-scroll, reveal a heading, or move focus on selection. Preserve page and overlay scroll offsets where content bounds permit. Only explicit detail-navigation actions may reveal a heading. Honor reduced motion; never scroll on hover or background updates.

- Size segmented-control padding by the actual container, not viewport width (a desktop floating card can be narrower than a phone). At every width, omit decorative selection checks while preserving selected fill, accessible pressed state, centered full labels and 44px targets. Test real English and Traditional Chinese controls inside narrow cards and sheets, not only page-level controls.

### Shared tabs and selection controls

- Reuse `components/ui/toggle-group/ToggleGroup.vue` and `ToggleGroupItem.vue` for ordinary mutually exclusive local tabs and filters. The shared primitives own selected styling, text-only selection (no decorative check), 44px minimum height, padding, label wrapping, pointer feedback, focus and motion. Feature wrappers such as `LensToggle` own only option labels and model validation; do not duplicate per-page elements or styles. Use the `wrap` layout for longer/more numerous options, preserve filter-specific deselection semantics, and keep route navigation as native RouterLinks with `aria-current`. Charts, disclosures and data-driven selection remain semantic specialized controls, not ordinary tabs.
- Follow `.claude/rules/i18n-ui-ux.md`: evaluate each control's actual container width (including desktop floating cards, dialogs, mobile sheets and settings), never viewport-only padding. Preserve complete labels, stable geometry, first-tap feedback, visible selection, keyboard focus, safe scroll targeting and reduced motion. Test all consumers and both locales; fix the shared root cause rather than adding one-off locale or device CSS.

- For hover-to-pin controls, pointer preview, keyboard focus preview and committed selection must not clear one another. Scope pointer exit to the control group when moving between siblings; guard blur by its own focus identity. Commit the selection and clear transient state together, without an intermediate fallback to the old selection. Update mutually exclusive selection highlights immediately (no fading old selected border/background); preserve keyboard focus indication and touch activation. Regress the actual pointer-down/blur/up event sequence, not only the final click state.

- Use the live-data-motion rules for numeric changes, rank identity, finite effects and lifecycle cleanup; use the performance rules for bounded processing and evidence.

- Listener ownership is mandatory: every subscription/observer/timer/frame registration returns an idempotent disposer tied to its own registration; stale cleanup or queued callbacks must never affect a newer registration. Prefer Vue scope cleanup and shared lifecycle primitives; follow the listener rules in `.claude/rules/live-data-motion.md`.

## Geographic map label contract

- Follow [.claude/rules/i18n-ui-ux.md#geographic-label-placement](.claude/rules/i18n-ui-ux.md#geographic-label-placement) for every map region label. Prefer a validated geometry-derived visual center, not merely the deepest interior point; keep labels and region transforms aligned across resizing, orientation and locales. Use verified interior alternatives or callouts only when necessary; never fix label placement with hard-coded screen-coordinate offsets. Require real-geometry and rendered-layout regression coverage.

## Shared interactive surfaces and dashboard layout

- Ordinary mutually exclusive tabs and filters reuse ToggleGroup/ToggleGroupItem with one continuous sliding selected background. Commit the selected state immediately, animate only the decorative indicator between measured item bounds, and obey the global Data motion switch and reduced-motion preference. Wrapped filters may move across rows; do not duplicate per-page animations.
- Explicit lens changes replay the revealed data entrance, using stable semantic lens keys; refresh, hover, resize and preference re-enable never replay it. Scrollable overlay bodies share ScrollRegion with an overflow-dependent, noninteractive bottom gradient (no text). Use one MapStage/dashboard grid across Overview, Mayor and Council; prioritize usable map space and preserve readable controls and 44px targets. Candidate rows share a clearly discernible fine-pointer hover style without changing party semantics or implying clickability.

- Shared ToggleGroup labels must remain geometrically centered in every state. Do not render decorative selection checks or reserve their space. Preserve semantic consumer-provided icons such as party color dots. Follow the responsive UI/UX rules.

- Bound all map hover previews to the visible map/viewport intersection, excluding fixed or sticky navigation. Flip, shift on both axes and cap height if necessary; never resolve clipping by raising overlays above navigation. Explicit selection exposes full scrollable details.

- For all selects, filters and adjacent controls, follow the shared compact-label contract in `.claude/rules/i18n-ui-ux.md`: use concise localized selected labels when full labels would unnecessarily increase control height; preserve full option names, accessible descriptions and readable fallback wrapping. Match heights within each toolbar row while retaining 44px touch targets.

- Mobile and coarse-pointer layouts hide native horizontal and vertical scrollbars throughout the app while retaining native scrolling and visual overflow cues. Desktop page/county scroll feedback must follow actual scroll events, not tab selection or content re-rendering. Keep stable scroll containers and release any feedback timers/listeners on disposal.

## Shared loading presentation contract

- Follow [.claude/rules/loading-ui.md](.claude/rules/loading-ui.md) for every loading, skeleton or shimmer surface. Use one capability-based loading strategy and the existing motion lifecycle; reuse actual responsive geometry and distinguish pending, valid data, empty and failed states. No per-feature mode switches, duplicate placeholder layouts, fake values or unbounded sweeps.

- Follow [.claude/rules/election-transparency.md](.claude/rules/election-transparency.md) for election publication cutoffs, legal copy, data provenance, privacy gates and evidence-based acceptance.
