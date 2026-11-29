# Election Atlas engineering rules

- 遵守 DESIGN.md；Vue + TypeScript + Tailwind CSS v4 + shadcn-vue，沿用既有 Pinia、i18n、domain/services 分層。
- 先寫可失敗的回歸測試，再實作與重構。執行 npm test、npm run build、npm run test:e2e；未觀察到測試結果不可宣稱通過。
- 所有 UI 文字、提示及無障礙標籤放在 src/i18n/zh-TW.json；不將選舉來源資料當作翻譯鍵。
- 統一 design tokens、數字字型、圖例與圖表呈現；避免重複元件、非必要相依、等尺寸卡片堆疊、橫向頁面溢位及固定元素遮擋。
- 支援 320px 至寬螢幕、橫直向、safe area、44px 觸控目標與鍵盤焦點。動畫尊重 prefers-reduced-motion；背景更新數字直接原位替換，保留已選項、焦點、捲動與圖資。
- 不改動政黨資料色、資料來源或統計定義；不可將領先視為已確認、捏造歷史觀測或隱藏來源狀態。
- develop 與 feature branch CI 只驗證，不部署；不要未授權合併 main。
- 固定導覽的祖先不得使用 transform、filter、backdrop-filter 等會建立固定定位包含區的屬性；短視窗浮層必須可內捲。
- 歷史資料以時間戳記維持手動選取；刷新只增加真實觀測，不重設游標。數據動效預設開啟，由共用 CountUp、CSS reveal 及持久化設定控制；首次掛載／主動切換部分詳情可由零呈現，背景更新必須原位顯示真實值。停用或 reduced motion 時首幀為最終值。
- 短橫向視窗避免雙重固定導覽；圖表百分比不得被裁成錯誤數字，狹窄色塊隱藏內標籤但保留完整圖例及可存取明細。表格焦點應位於真正的捲動區。
- UI review 需以五頁、窄手機／橫向／平板／桌面及 Chromium、WebKit、Firefox 的實際測試為依據，記錄未完成的實機驗收。

- 游標使用 main.css 共用語意規則：可操作按鈕、連結、選項與可點擊 SVG 使用 pointer；停用控制使用 not-allowed 且不可執行操作；文字輸入用 text，時間滑桿用 ew-resize，趨勢圖用 crosshair。不可讓純資訊卡片或非互動圖表假裝可點擊。

- 縣市固定浮窗不得依 lens 內容高度重新 flip/shift；以地圖與縣市標籤邊界決定固定框架、只捲動內容；不足時使用固定高度 sheet。

- 圓環、柱狀、趨勢與所有數據進度共用動效設定及 reduced-motion；總覽圓環桌面離開政黨時清除選取，觸控保留可取消預覽。地圖量化著色須對應圖例、單位及實際資料。

- 縣市長預覽與詳情均呈現前兩名，第二名低視覺權重但資訊完整；沿用共用候選人列、資料動效設定，hover 靜態顯示真實值。

- 網站版本只從 package.json 的 version 讀取，頁尾共用、低視覺權重，不新增固定版面、不重複 hardcode 版本；窄視窗可換行但版本字串不可裁切。

- 縣市切換共用數據動效，不重複實作；長文與狀態資訊以語意段落、適當行高與響應式欄位呈現，手機不可裁切文字。

- 同時呈現縣市長與議員的導覽、摘要、詳情、篩選及說明一律縣市長在前、議員在後；保留單一視角功能與原資料，避免 CSS order 造成視覺及鍵盤順序不一致。

- 選舉資料唯一外部來源為中央選舉委員會。議員選區名額依公告核對；未取得或無官方註記不可推算當選。選區失敗保留上次成功官方結果，不混入舊第三方快照。

- 總覽雙欄地圖與統計區外緣等高，使用 CSS Grid 自然伸展，手機單欄保持內容高度。
- 下拉選單 hover／鍵盤高亮統一透過共用 select-item / select-trigger 樣式及琥珀棕 token，不個別覆寫、不用紅或粉紅。

- Use English for new code, identifiers, comments, and engineering documentation; localized UI strings and original source data are exceptions.
- Centralize external source URLs in config/sources.json. Only the daily collector may request CEC results; the browser reads the published static snapshot. Preserve last valid observations and never infer missing results.

- Keep unchanged official district results referentially stable, batch candidate updates once per snapshot, and load shared map geometry only on map routes. Preserve explicit refresh and imported map behavior; avoid speculative dependencies.

- 寬表格以共用 Table 元件依實際 scrollWidth/clientWidth 判斷橫向溢位，顯示文字提示、44px 左右按鈕及可捲動方向的邊緣漸層；無溢位不增加 UI。保留原生手勢、實際捲動區鍵盤焦點、表格語意及所有資料欄位，不各頁重複實作。

- Map Inspector 每個政黨／待確認席次卡支援 hover、鍵盤、點選固定及手機操作；官方候選人依選區與註記呈現，禁止跨選區票數排名或推算缺少人名。共用 CouncilCandidateRow、全國 JSON 快照與 60 秒全域預覽請求冷卻，快速 hover debounce；禁止額外縣市上游請求；動效遵循共用開關與 reduced motion。

- Bound candidate table rendering to 100 rows per page without restricting search or CSV export. Pause automatic network polling in hidden tabs; manual refresh remains available.

- 當選姓名統一 CandidateName 共用元件，金色姓名＋實色勾選徽章與政黨色分離。縣市長只有已完成且唯一最高票候選人具中選會當選註記才標「當選」；最高票與領先不能冒充當選。議員名錄保留原始狀態碼，不以翻譯文字判斷。

- 僅明確點選／展開時使用共用 reveal 檢查可視範圍，捲至新增候選人或詳情標題；hover、背景更新、已完整可見內容不移動視窗。保留固定導航、safe area、鍵盤焦點及 reduced motion。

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

- All charts and data visualizations (bar/column, donut/pie, line/trend, stacked bars, progress bars, gauges, KPI count-ups, chart highlights, tooltips with data transitions and future chart types) MUST respect the single persisted Settings switch “數據動態呈現” via useDisplayStore().effectiveMotion and the shared html[data-data-motion] token. Do not create independent switches or hard-code animation outside this gate. OS prefers-reduced-motion always takes precedence.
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
