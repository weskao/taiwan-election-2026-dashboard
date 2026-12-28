# 驗收清單

- [x] 原始舊版網址 public/legacy.html 保留相容導向
- [x] 繁體中文 README 與專案 Banner
- [x] Vue 3 / TypeScript / Vite / Tailwind CSS v4 / shadcn-vue 專案架構
- [x] 22 縣市真實簡化行政區圖資內建，附來源及版本
- [x] 首屏地圖、政黨熱力圖、縣市選取、動態數字、圓環與柱狀圖
- [x] 分離議員、首長、候選人名錄及來源頁；CSV 匯出
- [x] 60 秒預設更新、自訂頻率、暫停、錯誤保留快照（已由每日 JSON 架構取代，預設 3600 秒）
- [x] 已確認席次不得超過含暫居席次的回歸測試（本地 Red → Green）
- [x] UI 整合版 f5af4390：CI 單元測試 21/21、正式建置成功、Playwright 130 通過／8 條件式略過，0 失敗（[CI #46172825122](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46172825122)）。
- [x] GitHub Pages 已由 GitHub Actions 部署正式 Vite dist；v0.7.0 [CI 46284202405](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46284202405) 的 artifact upload 和 deploy 均成功。
- [ ] GitHub About metadata（連接器無寫入操作）
- [x] 真實外部開票來源連線與解析驗證：已保存 22 縣市首長、221 議員選區的官方快照，failedKeys 為空（快照 2026-11-29 05:59:33 UTC+8）；每日收集 [CI 46272445025](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46272445025) 成功。
- [x] 官方 JSON 已涵蓋 221 選區、919 席及 1,493 筆候選人資料（2026-11-29 首次完整收集）
- [ ] 實際 Safari / iOS 實機驗收

## 暖黑銅金介面精修

- [x] 統一非藍綠介面色彩；政黨原始色僅限資料
- [x] 首長已確認／暫居統計分類（本地 Red → Green 2 項）
- [x] 互動 SVG 圓環圖、動態百分比、趨勢時間選擇、正常流圖例及縣市預覽
- [x] 新增圖表互動、統計一致性、圖面防遮擋及動畫回歸測試
- [x] 此輪 CI 及模擬裝置瀏覽器截圖驗收（實機另列）。

## 議員資料統一中選會
- [x] 依中選務字第1153150253號公告建立 22 縣市、221 選區（T1/T2/T3）、919 席對照；以固定白名單生成網址。
- [x] 清除舊議員席次、候選人資料及舊資料源；未取得選區列待確認。
- [x] 即時依官方選區結果及當選註記更新席次與名錄；名額不符拒絕，失敗保留上次成功官方資料。
- [x] 每縣市分批最多 6 個請求，全國輪巡；首長及議員更新狀態獨立，保留原本更新設定。
- [x] 221 個真實 HTML 回應及 919 席官方註記已核對；每日 JSON 架構取代前端 relay。
- [ ] 最新完整 CI 與實機驗收。

## Editorial Dashboard UI/UX

- [x] 共用數字字型、圓環與圖例、候選人得票列、暖色地圖及開放式資訊分區。
- [x] 總覽縣市快速選取、歷史游標保持與回到最新紀錄、局部互動動畫。
- [x] 新增 320px、手機固定導覽、縣市選取及歷史游標回歸測試。
- [x] 第二輪 HEAD 88c52253：單元測試、正式建置及 Playwright 100 通過／8 略過（CI #46169265399）。
- [x] 第三輪 review：短橫向導覽、地圖尺寸、席次圖表裁切、表格捲動、政黨標籤。
- [x] 第三輪 HEAD 24ab0279：全套 CI 通過（21 單元測試、130 E2E 通過／8 條件式略過、0 失敗），[CI #46170607020](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46170607020)。
- [x] 10 組 Playwright 環境與五頁共 50 張首屏截圖已完成 review；三種瀏覽器引擎（Chromium、WebKit、Firefox）。
- [x] 已整合 UI 的 main f5af4390 通過完整 CI（#46172825122）；保留 main 的 phone 指令、CI 每分支取消舊 run 規則。
- [x] 同步 main 後 HEAD 3d00c27：21 單元測試、130 E2E 通過／8 條件式略過、0 失敗（[CI #46173189057](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46173189057)）。
- [x] 統一互動控制、停用狀態、文字輸入與圖表的語意游標；加入跨裝置游標回歸測試。
- [x] 游標修正後的 v0.7.0 完整 CI 驗收：[CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760) 單元測試、build、Playwright 均成功；最新 HEAD 另列。
- [ ] 實體裝置驗收（下列清單；WebKit 模擬不等同 iOS 實機）。


## 發布前實體裝置驗收（不執行正式發布）

在相同 Wi-Fi 開發機上使用 `make phone`，或依 README 的正式建置 LAN 預覽步驟。從實機開啟終端列出的 Network URL，使用當前分支，不以正式網站代替。記錄 commit、裝置／OS／瀏覽器版本、測試日期及失敗項目截圖。

| 測試項目 | iPhone Safari | Android Chrome | iPad Safari |
| --- | --- | --- | --- |
| 五頁切換；橫直向、瀏海安全區及瀏覽器工具列伸縮 | 待實機 | 待實機 | 待實機 |
| 地圖點選小縣市、縣市選單、底部面板開關及查看詳情 | 待實機 | 待實機 | 待實機 |
| 圓環、柱狀、百分比及趨勢時間游標；無文字裁切 | 待實機 | 待實機 | 待實機 |
| 名錄搜尋／篩選、橫向表格捲動、CSV 下載或分享 | 待實機 | 待實機 | 待實機 |
| 更新狀態浮層、自動更新／暫停、失敗保留快照 | 待實機 | 待實機 | 待實機 |
| 系統減少動態、焦點／觸控、長頁面末端及 iPad Split View（適用時） | 待實機 | 待實機 | 待實機 |

- [ ] iPhone Safari 實機（可另測 iOS Chrome）。
- [ ] Android Chrome 實機。
- [ ] iPad Safari 實機（包含 Split View）。
- [ ] 記錄實機結果並修正發現的回歸，再確認 CI。
- [ ] 本輪實體裝置驗收後的發布決策（歷史驗收範圍；v0.7.0 已另行正式發布，不代表實機驗收通過）。

已知範圍：CI 使用模擬裝置及測試資料，不代表真實外部開票來源或實體裝置全部通過。新增測試的 Red CI 曾被後續提交取消，不宣稱完整 Red → Green 證據。

## 中選會官方名錄與搜尋式選單

- [x] 新增可搜尋的長選單，支援台／臺等寫法，沿用 Reka UI Combobox；短選單維持原樣。
- [x] 已定位中選會 8 個公開 T1 選區頁面（臺中第 1、2、3、7、11、12、13 選區及基隆第 1 選區），以固定白名單接入 relay / Vite proxy。
- [x] 新增官方得票、得票率、原始政黨、官方當選註記及選區可收合明細、全部展開／收合，失敗保留先前成功資料。
- [x] 依中選會名額公告建立全台選區與原住民分類；實際結果頁驗證另列。
- [ ] 真實 HTML 回應、正式 relay 更新及 CI 驗收（未部署）。

## 數據呈現動效

- [x] 共用 CountUp 數字動畫、百分比格式及長條／堆疊／柱狀 CSS 揭露，預設開啟。
- [x] 頁首 icon-only 顯示設定與 Reka Switch；localStorage 記憶偏好，系統減少動態優先。
- [x] 新增首幀、最終值、關閉、持久化與 reduced motion 回歸測試；保留靜默更新測試。
- [x] 同步 main 047039b9，修正上一輪 Vite proxy 建置語法錯誤。
- [ ] 最新 HEAD 完整 CI、動效跨裝置及實機驗收。

- [x] 縣市浮窗固定框架、避免遮蓋選中縣市／標籤、觸控固定高度與短橫向支援；新增定位及跨裝置測試。
- [ ] 浮窗最新 CI 與實機驗收。

- [x] 補齊全國圓環與趨勢圖揭露、全國縣市長數值、地圖著色指標及總覽 hover 離開恢復總席次。
- [ ] 最新完整 CI 與跨裝置視覺驗收。

- [x] 縣市長 hover、固定詳情、手機 sheet、地圖摘要、縣市長清單與縣市詳情顯示其他候選人姓名、政黨、票數及得票率，共用 CandidateVoteRow，以較低視覺權重區分。
- [x] 先前 7854072 的搜尋選單、跨裝置浮窗等回歸已由後續 v0.7.0 完整矩陣驗證（[CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)）；包含縣市框架、候選人預覽與選單測試。

- [x] 頁尾顯示 package.json 版本；全站共用、窄視窗可換行，加入五頁與各裝置版本字串及邊界回歸驗證。
- [ ] 版本號最新 HEAD CI 與實機驗收。

- [x] 全部縣市下拉切換共用資料動效；修正搜尋框重開時顯示內部 ID 的問題，新增 22 縣市與跨裝置測試。
- [x] 更新狀態及資料來源與方法頁重新排版，新增跨裝置閱讀與連結觸控目標測試。
- [ ] 最新完整 CI 及實機驗收。

## develop 整合驗收

- [x] 以 develop b9025739（包含最新 main 26d5e828 及 README 操作示範）與 feature/cec-council-results-directory 12442dc2 建立雙親整合提交，保留兩邊變更。
- [x] 修正 feature CI #46182786220 的 OverviewView nullable key TS2322；develop 加入推送 CI 驗證，未啟用部署。
- [ ] develop 最新 HEAD 完整 CI 與實機驗收；以實際 CI 結果為準。

## Election Atlas 品牌圖示

- [x] Import the exact year-free 1024px WebP artwork from fa71f931 into the canonical source path.
- [x] Prepare shared 192px header/browser/PWA wiring, dedicated maskable/Apple/ICO paths and a single `make icons ICON_SOURCE=...` workflow using towebp.
- [x] Implement and locally exercise the renderer with PNG/WebP inputs, repeat generation, staged converter failure protection and minimal native outputs.
- [x] Generate and commit the actual derived files from the canonical WebP; remove obsolete SVG and redundant PNG/WebP assets (develop dd407d3, generation run #46290040957).
- [x] Verify generated icon assets, npm test (120 passed, 1 skipped, 0 failed), and production build on develop dd407d3 ([generation and verification](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46290040957)).
- [x] Convert PWA maskable and Android launcher assets to WebP; verify opacity, transparency, size reduction, localized manifests and remove obsolete PNGs. Keep Apple PNGs and ICO. Four assets: 382286 → 65092 bytes (83.0% reduction).
- [x] Verify WebP conversion, repeatable generation, metadata synchronization, production build, 132 unit tests passed (1 skipped), and 72 cross-browser installation-brand tests passed ([CI #46292828568](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46292828568)).
- [x] Center the README header, reuse the 512px WebP at 200px, and retain existing screenshots and demos (develop 074ad93).
- [x] Confirm full integrated Playwright CI on develop: [#46294817120](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46294817120) (6f1fdc6) and [#46304044727](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46304044727) (43fe33a); unit tests, build and browser E2E passed. README retains centered 200 × 200px WebP.
- [ ] Verify PWA installation, launcher icon and launch appearance on physical Android devices.
- [ ] Verify Add to Home Screen, Apple touch icon and launch appearance on physical iOS devices. Browser emulation is not physical-device acceptance; native app projects do not exist yet.

- [x] 總覽桌面雙欄等高，右側詳情填滿剩餘空間；加入跨裝置測試。
- [x] 一般與搜尋式下拉選單共用深琥珀棕 hover 和鍵盤高亮，保留選取勾選標記。
- [ ] 最新完整 CI 及實機視覺驗收。

## 響應式橫向捲動提示

- [x] 共用 Table 顯示實際可捲動方向、文字提示及 44px 操作目標；覆蓋議員名錄、縣市詳細席次表，保留原生捲動與鍵盤。
- [x] 新增窄視窗、寬視窗、切換尺寸、首尾狀態與兩頁共用元件 E2E 測試。
- [ ] 最新 CI 及真實 iOS／Android 手勢驗收。

- [x] 地圖與總覽候選人預覽，各政黨／待確認篩選、共用候選人列、延遲載入與請求去重；新增跨裝置回歸測試。
- [ ] 最新 CI、正式中選會 relay 與實機視覺驗收。

- [x] 全站共用當選姓名徽章與最高票／領先區別；保留中選會首長當選註記及議員原始狀態碼。
- [ ] 最新完整 CI、手機實機與實際中選會當選註記驗收。

- [x] 明確點選與展開候選人適時 reveal 到新內容；縣市選擇導向詳情標題，保留 RWD 與 reduced motion。新增 viewport 回歸驗證。
- [ ] 最新完整 CI 與真實手機捲動驗收。

## Daily snapshot and performance release review

- [x] Centralized source configuration and collected all 243 official result pages; preserved verified data in public/data/cec.json.
- [x] Reuse unchanged district results, batch directory updates, defer map geometry and paginate candidate rows.
- [x] Validate published snapshot records before mutating application state.
- [ ] Recollect mayor results with the explicit official elected-marker parser and verify the new snapshot.
- [x] v0.7.0 full CI and production deployment job verified ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760); [CI 46284202405](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46284202405)). Current develop HEAD recheck tracked below.
- [ ] Physical device review and measured performance benchmark.

## Election-day live mode and optional traffic metrics

- [x] Implement election-day-only Cloudflare cron, a single SQLite Durable Object, bounded batches, shared cache, request deduplication, rate limiting, persisted circuit breaker and stale fallback.
- [x] Browser selects live or daily mode by Taiwan local date; merges valid records by observation timestamp and falls back to GitHub/local data.
- [x] Implement optional anonymous traffic heartbeat, server-only Firestore counters, App Check enforcement, denied client writes and responsive metrics UI.
- [ ] Deploy the new Worker with Wrangler >=4.36 after the compatible website rollout; verify cron, bindings, migration, CORS, quota and actual CEC live updates. Keep the existing Worker until rollout is coordinated; old /api/source endpoint is not exposed by the new deployment.
- [x] 2026-12-28: The `workers.dev` name of the Cloudflare account changed, so the existing Worker now answers at `https://taiwan-election-2026-relay.weskao.workers.dev` and its former address stopped. No file here holds the address.
- [ ] Before the next live window: set the repository variable `VITE_DATA_RELAY_URL` (Settings > Secrets and variables > Actions > Variables) to that address, without a trailing slash, and deploy Pages again. CI reads it at build time, so a published bundle keeps the former value. The daily mode reads the static snapshot and does not need the relay.
- [ ] Load-test distributed cache, per-IP rate limits, free-plan request/duration budgets, full council rotation and live-to-daily rollover; adjust batch sizes only within verified platform and CEC limits.
- [x] Install functions dependencies and commit `functions/package-lock.json`.
- [ ] Verify full latest CI, physical devices and coordinated release/deployment.

### Website traffic metrics

- [x] Keep Firebase on the free Spark plan and keep production traffic collection disabled with the current implementation. A public deployment of `trafficHeartbeat` requires Blaze and a linked Cloud Billing account. Free usage quotas still apply on Blaze, and container storage, Firestore TTL deletes and overages can incur charges. The Firebase Emulator can test the backend locally without billing. [Cloud Functions deployment requirements](https://firebase.google.com/docs/functions/get-started) · [Firestore usage and limits](https://firebase.google.com/docs/firestore/quotas)
- [x] Verified on 2026-11-29 that the published GitHub Pages build had all four traffic settings empty, which makes the UI display `—` for both counters and show 「統計尚未啟用」. Local dev and localhost preview do not count traffic. The current gate requires a production build served under `https://weskao.github.io/taiwan-election-2026-dashboard/`. All counties share site-wide counters, with no visitor location or election-date restriction.
- [ ] If public counters are needed while staying on a free plan, replace the Firebase Functions backend with a backend that can serve GitHub Pages within its free limits without enabling billing. Keep writes server-controlled, avoid storing IP addresses or personal profiles, and verify how the site behaves when the backend is unavailable or its quota is exhausted.
- [ ] Verify the counting rules end to end before enabling collection. Visible pages send a heartbeat roughly every two minutes. Online counts anonymous sessions seen in the last three minutes, and total visits increment on the first heartbeat or after at least 30 minutes of inactivity for the same anonymous identity. Verify deduplication across tabs and county navigation, and measure request and storage usage under load.
- [ ] Firebase activation is deferred under the free-only decision. If that decision changes, use a separate Firebase project with approved Blaze billing and a budget alert, a privacy notice, anonymous authentication, and enforced App Check with reCAPTCHA v3 registered for `weskao.github.io`. Create the default Firestore database, deploy its rules and TTL policy, and deploy `trafficHeartbeat` to `asia-east1`. Use dedicated credentials and verify security and transactions in the emulator first.
- [ ] For a future Firebase rollout, set `VITE_TRAFFIC_PROJECT_ID`, `VITE_TRAFFIC_API_KEY`, `VITE_TRAFFIC_APP_ID`, and `VITE_TRAFFIC_RECAPTCHA_SITE_KEY` as GitHub repository variables for the same Firebase Web App. Rebuild and publish Pages from `main` with `deploy_pages=true`. On the public site, verify anonymous sign-in, App Check and a successful heartbeat, then verify that a failed heartbeat after activation shows 「統計暫未更新」.

## Post-release synchronization

- [x] Back-merge the exact released commit after verified Pages deployment; preserve divergent develop changes and fail safely on conflicts or concurrent remote pushes.
- [x] Add regression tests for fast-forward, divergent merge, conflict safety and idempotence.
- [x] Verify the v0.7.0 release CI, successful Pages deployment and synchronization: released main and the subsequent develop checkpoint both use ebc92fa248c2 ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760); [CI 46284202405](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46284202405)). Independent live-version inspection remains separate.

## Cross-device first-activation regression

- [x] Gate map, donut, party legend and candidate preview by pointer type and keyboard-visible focus; restrict map and legend hover CSS to fine hover-capable pointers and retain native click activation.
- [x] Add actual touch-tap regression on overview, council and mayor with pending data, reopening after close, party legend and candidate tiles.
- [ ] Confirm latest browser CI and physical iOS/Android first-tap behavior, including desktop hover and keyboard preservation; publish through the normal release flow after verification.

## Interactive national seat columns

- [x] Interactive desktop hover, native mobile tap, keyboard selection, county breakdown and responsive detail layout.
- [x] First visible plot reveal through existing data-motion settings and deferred CountUp; document global motion contract.
- [x] Add regression tests for first viewport entry, no replay on return, persisted switch, hover and tap.
- [ ] Verify latest complete CI and real desktop/mobile visual review; integrate only after approval.

## Dashboard performance (feature/dashboard-performance)

- [x] Eliminate duplicate validation in snapshot merge; targeted Node Red/Green test observed.
- [x] Cache the validated baseline in memory and keep newer observations after storage failure; targeted Node Red/Green test observed.
- [x] Move map parsing/projection to a bounded, cancellable worker; worker lifecycle and error-propagation Node tests observed Red/Green (worker mocked).
- [x] Verify real worker, map reuse and imported geometry in Playwright across configured browsers, including compatibility fallback (CI 46250684720; neither case was among its failures). Final HEAD rerun remains required.
- [x] Reuse bounded locale-aware number formatters in common text and CountUp; avoid re-rendering identical formatted frames. Formatter identity and output tests pass locally.
- [x] Memoize trend SVG series independently of the selected history cursor (browser verification pending).
- [ ] Audit snapshot parsing/persistence, chart rendering, visibility-based animations and large lists with a production performance trace.
- [ ] Measure cold and warm navigation, long tasks, frame timing, memory, request count and responsiveness on desktop and physical iOS/Android; publish before/after evidence.
- [ ] Full npm test, production build and Playwright CI on the final HEAD; do not merge until verified.

### P0–P2 deep performance checklist

- [x] Fix the paused-snapshot disclosure test setup and move user-requested list expansion off the animation frame scheduler; 101-row completion/cancellation regression observed Red/Green, 26/26 targeted tests passed. Added browser regression with animation frames unavailable.
- [x] Verify the prior 12 browser failures through the later integrated full CI: [CI 46280552646](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46280552646) and [CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760) passed the configured Playwright matrix after fixture/expansion fixes.

- [x] Preserve unchanged merged snapshot identity, avoid serializing history for comparison and scope observer cleanup to the exact registration. Three local Red/Green regressions; 23/23 targeted Node tests passed.
- [x] Consolidate generic performance rules into `.claude/rules/performance.md` and link from `CLAUDE.md`.

- [x] Avoid redundant validation of the trusted in-memory baseline and worker-validated refreshes; guard stale idle/observer callbacks and flush pending cache on pagehide. Three targeted local Red/Green tests; 17/17 targeted Node tests passed. Browser integration remains a separate gate.

- [x] P0 implementation: Parse and validate remote snapshot JSON in a bounded Worker; parser unit Red/Green, npm test and build verified on f3572da.
- [x] P0 implementation: Propagate refresh cancellation through request and snapshot Worker; targeted abort/terminate Red/Green test passed (18/18 targeted tests).
- [x] P0 browser acceptance: Snapshot Worker, unsupported Worker fallback and imported geography tests passed in CI 46250684720; final HEAD rerun remains required.
- [x] P0 instrumentation: Add a repeatable production Long Task profile and JSON attachment.
- [x] P0 initial analysis: Record candidate desktop/phone production profile; 11/10 long tasks, max 110/90 ms; one snapshot/map request each. See docs/performance.md and CI 46248005308.
- [x] P0 instrumentation: Add same-runner baseline comparison, identical fixture checksums, three repeated profiles and median summary; two local Red/Green tests, 20/20 targeted tests pass.
- [x] P0 instrumentation: Attribute Long Tasks by cold/route phase and provide optional Chromium CPU profile; two more targeted Red/Green tests, 25/25 targeted Node tests passed.
- [x] P0 measured comparison: Same-runner baseline/candidate comparison completed in CI 46250684720; desktop/Android Long Task totals fell 44.65%/18.90%, with mixed route timing results. Recorded in docs/performance.md.
- [x] P0 instrumentation: Capture Chromium CPU and layout traces automatically in a diagnostic CI run separate from timings.
- [ ] P0 final analysis: Inspect CPU/layout traces and remeasure the final candidate, especially cold startup and council rendering.
- [x] P0 implementation: Coalesce background cache persistence; scheduler unit Red/Green, npm test and build verified on f3572da.
- [x] P0 browser acceptance: Delayed remote, cross-tab and pagehide persistence regressions passed in CI 46250684720; final HEAD rerun remains required.
- [x] P1 implementation: Bound and progressively render large DOM lists without truncating search/export; 100-row pagination retained and four-district expansion batches. Unit Red/Green, npm test and build verified on f3572da.
- [x] P1 test coverage: Add browser regressions for district and candidate-preview expansion/collapse, cancellation and full CSV export.
- [x] P1 browser acceptance: integrated v0.7.0 Playwright matrix passed ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); covers district/candidate disclosure and directory regressions. Current HEAD recheck tracked below.
- [x] P1 implementation: Share numeric animation frame scheduling; queue unit Red/Green, npm test and build verified on f3572da.
- [x] P1 implementation: Defer offscreen CountUp, donut, trend and shared progress/rank bars until first viewport entry; shared observer unit Red/Green, npm test and build verified on f3572da.
- [ ] P1 browser acceptance: Verify every chart family, motion switch, viewport entry, reduced motion and no replay; include the final candidate/column bars and finite skeleton pulse. Previous traces showed offscreen zero-value regression; fix and dedicated test added, rerun required.
- [x] P1 implementation: Reduce deep reactive work on immutable large collections with raw replacement-only candidate rows and shallow history; npm test and build verified on f3572da.
- [x] P1: Optimize candidate search/sorting/filtering; precompute searchable fields, preserve original ordering rules and CSV input. Targeted Node Red/Green verified; browser integration pending.
- [x] P2: Evaluate IndexedDB against the synchronous startup contract and cache size; retain the single versioned memory/localStorage cache, document migration triggers in docs/performance.md.
- [x] P2 implementation: Idle prefetch one route resource per navigation without extra data polling; skip hidden/slow/data-saver and unsupported idle API. Unit Red/Green, npm test and build verified on f3572da.
- [x] P2 browser acceptance: Same-runner comparison and repeated route resource counts passed in CI 46250684720; one snapshot/map request and no active checkpoint workers. Final HEAD rerun remains required.
- [x] P2 instrumentation: Add repeatable DOM/worker lifecycle, optional heap and frame-interval measurements; abort and stale-callback regressions pass locally.
- [x] P2 instrumentation: Add per-route heap checkpoints, DOM/worker comparison summary, and configurable 3–30 navigation cycles.
- [x] P2 instrumentation: Run 30-cycle navigation diagnostics automatically and capture retained Chromium heap after controlled GC at equivalent route checkpoints.
- [ ] P2: Inspect 30-cycle diagnostic results and verify bounded memory; physical-device trace remains separate.
- [ ] P2: Physical iOS Safari and Android performance review.

## County party-seat disclosures

- [x] Share expandable elected-candidate rows across county details and full map panels; keep compact hover tooltips unchanged.
- [x] Add motion-gated open/close transitions and English-only engineering rules for all disclosures.
- [ ] Verify full latest CI and physical mobile/desktop behavior.

- [x] Link county seat bar segments and party disclosures with native hover/tap, true proportions, inline preview and lighter rounded layout.
- [ ] Verify latest browser CI and physical-device visual review.

- [x] Remove ordinal candidate labels and obsolete translations across mayor comparisons and CSV; preserve all candidate data and responsive hierarchy.
- [ ] Verify latest complete CI for the updated comparison layout.

## UX/UI editorial refinement (feature/ux-ui-editorial-refinement)

### 1. Text and information cleanup
- [x] E01 Simplify UI copy, sorting, map labels, status, source notices and export labels; preserve official result semantics; rename the visible data-motion label without changing its persisted preference. (Implementation: UI copy and data-motion name; browser acceptance tracked in E24.)
- [x] E02 Remove duplicate confirmed/projected council mode controls where equivalent; preserve mayor mode and all data definitions. (Implementation: Equivalent council mode control already hidden without changing definitions; browser acceptance tracked in E24.)
- [x] E03 Collapse identical seat counts (29 / 29 to 29), avoid duplicated county headings and status labels; retain distinctions when values differ. (Implementation: Collapse identical seat counts and remove repeated elected text, preserve reserved-seat semantics and distinct values; browser acceptance tracked separately.)
- [x] E04 Refine candidate rows: name and elected badge, party identification, right-aligned percentage and votes, subtle dividers, no ordinal labels. (Implementation: Shared mayor comparison hierarchy and gaps; browser acceptance tracked in E24.)

### 2. Candidate and directory UX
- [x] E05 Add elected/all/unsuccessful/pending status filtering using original official status codes; align navigation title, count and CSV with filtered data. (Implementation: Official status filtering and complete filtered CSV; browser acceptance tracked in E24.)
- [x] E06 Add responsive list/table preference (automatic mobile list and desktop table), preserve all columns, accessible controls, no duplicate DOM and 100-row pagination. (Implementation: Responsive directory list/table preference; browser acceptance tracked in E24.)
- [x] E07 Group long district candidate lists by county/district where appropriate; preserve explicit sort order and official marks. (Implementation: Region-sorted mobile directory group headings; explicit vote/rate sorting retained; browser acceptance tracked in E24.)
- [x] E08 Add direct page-number input with Enter/Go, numeric mobile keyboard, validation, previous/next, explicit reveal and filter reset; keep full filtered CSV independent of page size. (Implementation: Direct-page input and bounded rendering; browser acceptance tracked in E24.)

Initial Red/Green evidence: CI 46269106299 failed the new status/text/map regressions, 46269293855 failed before direct-page parser existed; CI 46269556291 passed unit tests and production build at 0fa8899. Browser/physical validation remains E24.
- [x] E05 status-filter logic and E08 direct-page parser: targeted unit tests passed; UI acceptance remains open.
- [x] E08 implementation and regression coverage: reuse the existing page input; exercise actual mouse/touch jump, keyboard, first/last page, invalid values, row bounds, search/status reset and responsive targets.
- [ ] E08 browser acceptance: verify the expanded regression in the full CI matrix and physical mobile keyboard behavior.

### 3. Chart and map interactions
- [x] E09 Avoid competing native SVG title tooltips and custom map previews; preserve accessible names, desktop hover and mobile first tap.
- [x] E10 Place map color controls before the plot on mobile and desktop; avoid duplicate controls.
- [x] E11 Refine contiguous proportional bars and linked preview/selection, exact widths, zero-seat fallback controls. (Implementation: Shared continuous stacked-bar reveal; linked party controls retain zero-seat fallback; browser acceptance tracked separately.)
- [x] E12 Refine donut selection emphasis, column scale/ticks, selection hints and accessible values. (Implementation: Existing donut selection and column scale values; browser acceptance tracked in E24.)
- [x] E13 Audit trend dragging, time labels and data details; improve without inventing historical observations. (Implementation: Existing draggable native slider with date/time labels and real observation data; browser acceptance tracked in E24.)
- [x] E14 Consolidate national KPI hierarchy (mayor completion, council confirmed/pending); remove duplicate data without mixing denominators. (Implementation: Separate national KPI ratios and pending count; browser acceptance tracked in E24.)

### 4. Design system and update status
- [x] E15 Simplify refresh status UI, distinguish source data time from last check and retain usable cached data on failure; move advanced refresh settings into a disclosure. (Implementation: Summary and motion-gated advanced refresh disclosure, distinct source collection/check times; browser acceptance tracked in E24.)
- [x] E16 Improve nav transition/active state, dropdown selected check and search clear action. (Implementation: Navigation underline, searchable dropdown checks and clear actions; browser acceptance tracked in E24.)
- [x] E17 Reduce repeated borders, improve responsive spacing, typography, action labels and footer/source notice hierarchy. (Implementation: Simplify duplicate dividers and official notices; shared footer and quiet monitor layout; browser acceptance tracked separately.)
- [x] E18 Unify empty/loading/skeleton states and clear/retry controls; avoid layout shifts. (Implementation: Distinguish unavailable source from no matches, retry or clear action, shared finite skeleton; browser acceptance tracked separately.)
- [x] E19 Add useful persisted chart/directory view preferences without duplicate motion settings. (Implementation: Persisted directory and seat chart/legend view settings; browser acceptance tracked in E24.)

### 5. Motion and responsive audit
- [ ] E20 Audit every chart/indicator for shared first-visible motion, switch and reduced motion; preserve state on refresh and re-entry.
- [ ] E21 Audit animated disclosures, desktop hover, native iOS/Android tap, keyboard and smart scroll; cover rapid toggles.

### 6. Performance and accessibility
- [ ] E22 Verify contrast, keyboard/focus, touch target sizes, non-color cues and no overflow at 320px through desktop.
- [ ] E23 Measure rendering/layout shifts, request counts and bounded list performance on the final build; compare baseline.
  - [x] CI 46274914904 performance comparison, CPU/layout capture and 150 route transitions each on desktop, Android and iPhone WebKit passed at 5eecacf. One snapshot and one geometry fetch each; Sources DOM stayed at 202. Retained heap rose; do not claim leak-free. Recheck after UI changes and add explicit layout-shift reporting.
- [ ] E24 Complete full npm test, production build, Playwright matrix and physical iOS/Android visual acceptance; record evidence and remaining blockers before merge.

## Cross-device UI/UX follow-up (feature/ui-ux-requirements-followup)

Scope source: https://chatgpt.com/s/t_6b0c2ef41d7081918ead3484c3682008 — full requirements supplied in chat; E01–E24 above remain the single implementation ledger. Use this section for additional acceptance criteria.

- [x] Obtain the shared response and reconcile its six phases with E01–E24.
- [x] Record existing direct navigation implementation: previous/next, current/total page, direct input, Enter/Go, filter/sort reset, 100-row limit, full filtered CSV and explicit reveal.
- [x] Preserve raw page input for integer validation, including scientific notation and fractional spellings, with a numeric mobile keyboard. Source contract checked Red before implementation and Green after; full runtime CI remains pending.
- [x] Verify directory page-jump regression in the v0.7.0 configured browser matrix ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); physical mobile keyboard remains separately open.
- [ ] Verify all new UI across 320px phones, portrait/landscape, Android Chromium, iOS WebKit, tablets, desktop Chromium/Firefox and wide screens; maintain native first tap, hover, keyboard focus, 44px targets, safe areas, no clipping/overlap or document overflow.
- [ ] Verify both persisted data-motion settings and OS reduced motion for changed animated UI; avoid data loss, focus loss and unexpected scroll during refresh.
- [x] Run and verify npm test, production build and full configured Playwright CI for v0.7.0 ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); latest post-release icon revision requires a separate rerun.
- [ ] Complete physical iOS and Android validation separately; do not mark unverified acceptance complete.

### Detailed acceptance criteria (mapped to existing E-items)
- [x] E01: Use concise labels for completion (not elected), official elected markers, pending, selection/preview, official data time versus last check, sorting, map display, statistics, CSV, refresh, data animation, and loaded district coverage; preserve original result codes and source definitions.
- [x] E03/E04: Avoid repeated official badges and identical counts; use a consistent name/party/rate/votes hierarchy and vote/rate gaps, retain reserved-seat detail and distinct values.
- [x] E05–E08: Official all/elected/unsuccessful/pending filtering, desktop table and mobile list preference, county/district grouping only for regional sort, clear search, complete filtered CSV, bounded pagination, explicit navigation reveal.
- [x] E14/E15: Show mayor completion and confirmed council seats with correct separate denominators and pending seats; display usable cached data first, distinguish official source timestamps from checks, preserve refresh controls in an advanced disclosure.
- [x] E11–E13/E16: Continuous party bars, linked selection, donut dimming, column scale/ticks/baseline, draggable trend with actual observation dates and details, short navigation underline motion, dropdown selection and clear search, one map tooltip and controls above map.
- [x] E17–E19: Reduce redundant borders and notices, unify empty/loading states without shifts, quiet footer/version/traffic metrics, persisted directory/chart view preferences and shared motion.
- [ ] E20–E24: Test every route, data motion/reduced motion, first visible entry, native touch/mouse/keyboard, selection/refresh preservation, 320px to wide desktop, both orientations, safe areas, contrast, overflow, 44px controls, performance traces, complete CI and real-device acceptance.

Implementation wave 1/2/3: source contracts checked Red before production changes and Green afterward for editorial copy, mayor row reuse, regional group headings, separate national ratios, full trend observation time and persisted directory setting. Browser/runtime acceptance remains pending.

- [x] Wave 4 regression tests staged for the advanced refresh disclosure, chart scale/preferences and shared skeleton motion.

Wave 4: source-contract Red/Green checked for refresh disclosure, chart scale and preference, shared finite skeleton motion. Full browser verification remains open. Earlier wave Green evidence: CI 46272187967 completed npm test and npm run build successfully before a newer commit superseded the run.

### Latest regression repair
- [x] CI 46272471401: npm test and production build passed; Playwright 508 passed, 50 failed, 30 skipped. Diagnose failures before changing code: legacy table-only selectors, missing explicit snapshot initialization in directory tests, one portrait map overflow and one refresh test sampling initial count-up.
- [x] Repair responsive directory test setup (published fixture, explicit refresh, table preference for table-only test), preserve row bounds across list/table, allow initial count-up to settle before refresh assertions, reduce portrait map viewport budget. Existing failed browser tests are the Red evidence; rerun required for Green.
- [x] Verify repaired tests and full matrix at integrated v0.7.0 ([CI 46280552646](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46280552646); [CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); latest post-release HEAD recheck tracked below.

- [x] Stage regression coverage for contiguous bar reveal, source-empty retry, accessible page hints, motion-aware scrolling, quiet footer, persisted chart preference and rapid disclosures.

- [x] Implement single continuous stack reveal, explicit source-empty retry, page hint, motion-aware reveal scroll and shared footer. Source checks observed Red then Green. Browser regressions and all device acceptance remain open.
- [x] Schedule same-runner baseline/candidate profiles, CPU/layout and 30-cycle heap diagnostics for this feature branch via existing performance comparison job.

- [x] Add regressions for vertical chart ticks, pointer-drag trend inspection, legend-only percentages and warm theme contrast; update existing selectors to reflect the shared stack and explicit snapshot load.

- [x] Implement vertical integer axis ticks aligned with column tracks, retain percentage data in legend-only mode, and add native pointer-captured trend drag while preserving vertical touch scrolling and the keyboard slider. Source-contract checks Red/Green; browser acceptance pending.

- [x] Stage regression tests for motion-aware district/preview disclosures, keyboard and touch activation, inert collapsed panels, and reduced overlay motion.

- [x] Complete district and extra-candidate disclosure enter/exit using the shared transition, stable ARIA controls, inert collapsed content and batched rendering. Disable shared overlay transitions with data motion off; browser acceptance remains E20–E24.

### Cross-device UX audit follow-up
- [x] Record passing performance diagnostics at 5eecacf (see docs/performance.md).
- [x] Stage regression tests for 44px chart controls, clear-search focus, inert collapsed settings and populated five-route screenshots; add focused Android landscape and iPhone WebKit landscape projects.
- [x] Implement narrow chart/focus/disclosure fixes: 44px minimum column width, compact spacing, restore input focus, stable aria-controls and inert collapsed settings. Source contracts Red → Green.
- [x] Verify expanded 12-project configured browser matrix at v0.7.0 ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); populated UI regression passed. Independent visual inspection of screenshot artifacts remains open.

### CI 46276020565 follow-up
- [x] Diagnose iPhone WebKit long-session failure: 29 of 30 Sources checkpoints were 203 DOM nodes, cycle 27 sampled 1643 while the route-specific content was not awaited; the shared monitor existed on every route. Desktop and Android passed; normal comparison and CPU/layout capture passed.
- [x] Require actual route-specific content before timing/DOM/screenshot checkpoints and explicitly assert absence of the old map and directory on Sources. Keep the original DOM budget and 150 transitions. Existing failing browser CI is Red evidence; Green requires rerun.
- [x] Add explicit session-wide unexpected layout-shift metric to the profiling observer and summary, retaining null when unsupported (not the standardized CLS session-window score).
- [ ] Verify the latest full matrix and long-session Green; investigate any residual DOM growth or UI failures. Physical-device acceptance remains separate.

### Integration checkpoint
- [x] CI 46277104857: unit tests, build, performance comparison, CPU/layout capture and all three 150-transition profiles passed. Full E2E: 607 passed, 15 failed, 30 skipped.
- [x] Address reported failures: compare identical DOM text representation for the 12 page-jump cases; align explicit expansion scroll after animation and to safe viewport margins; prevent closing overlays from intercepting taps and centre map target for native compact-phone tap.
- [x] Verify integrated corrections on 540a64d5efc2 and v0.7.0 ([CI 46280552646](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46280552646); [CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)); retain E20–E24 physical and performance gates.

### Develop CI 46279698373
- [x] Diagnose the failing editorial source contract: the preview transition retained its required name and motion binding but added an after-enter hook, which the exact closing-angle assertion rejected.
- [x] Correct the contract to check both required attributes on the same Transition regardless of extra attributes or their ordering; assert the guarded after-enter reveal as well. Validate negative cases with incorrect or missing motion/name bindings.
- [x] Verify full develop CI after 46279698373: [CI 46280552646](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46280552646) and [CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760) succeeded, including the configured browser/device projects. Physical-device acceptance remains separate.

## 2026-11-30 evidence reconciliation

### README media
- [x] Store the desktop and mobile MP4 files in `docs/videos/` without modifying the original blobs (d3d236f20ba6).
- [x] Upload both recordings as native GitHub video attachments in [README media issue #1](https://github.com/weskao/taiwan-election-2026-dashboard/issues/1) and embed both standalone attachment URLs in README (bc59c6f85689; confirmed on 76ad17a72f45).
- [ ] Manually verify actual playback of both embedded videos in GitHub's rendered README.

### Release and CI
- [x] v0.7.0 integrated browser verification: npm test, production build and configured 12-project Playwright matrix passed on ebc92fa248c2 ([CI 46285458760](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46285458760)). Conditional skips are not physical-device acceptance.
- [x] v0.7.0 main Pages artifact upload and deployment succeeded ([CI 46284202405](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46284202405)); [release](https://github.com/weskao/taiwan-election-2026-dashboard/releases/tag/v0.7.0).
- [ ] Verify live deployed version independently; complete current develop CI after the icon workflow changes. [CI 46286908980](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46286908980) failed at npm test on 3d0f767cd14b; build and E2E were skipped. At audit time [CI 46288863758](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/46288863758) on 76ad17a72f45 was queued. Do not treat the historical green release as current HEAD acceptance.

### Brand and performance follow-up
- [x] Add multi-platform icon generator, installation/update scripts, brand/native export documentation and asset contract tests (3d0f767cd14b).
- [ ] Supply and install the final brand source and generated assets, pass icon contract tests, and verify all actual browser/native icon surfaces. The audited tree lacks `assets/branding/master.png` and generated native icon files; generator implementation alone is not acceptance.
- [x] Integrated feature CI 46277104857 performance comparison, CPU/layout capture and three 150-transition browser sessions passed, as recorded in the integration checkpoint.
- [ ] Review screenshot artifacts and final CPU/layout traces, remeasure after subsequent changes and investigate retained heap growth. Do not infer memory-leak absence or physical-device results from the emulated profiles.

Historical verification is scoped to the cited revisions. Remaining physical-device, Firebase/Worker deployment, visual acceptance, latest HEAD and final performance gates stay open.

## Election Watch brand and app-name localization

- [x] Create feature/app-name-i18n from develop; keep project identity and official election data unchanged.
- [x] Centralize Traditional Chinese and English brand metadata; update header, footer, browser route titles, HTML/OG, legacy page, README and banner copy.
- [x] Generate shared-identity PWA manifests and native localization resource templates; add Chinese-language resolution and fallback tests.
- [x] Unit tests and production build passed on c0909537 (126 passed, 0 failed, 1 skipped).
- [ ] Verify unit tests, production build and browser E2E on latest integrated HEAD (including app-brand locale and route title tests); confirm localization/install behavior on physical iOS and Android devices.
- [ ] Integrate generated Android and iOS resources into native projects if native shells are introduced; verify system-language launcher labels and upgrade identity.
- [ ] Verify full English UI translation, locale key parity, system/manual language selection, persistence and all-route RWD.
- [x] Initial production media capture succeeded (run 46290256332, commit 24f8d972); all 9 assets committed.
- [ ] Re-capture media with integrated canonical icon; inspect actual media and README playback.
- [x] Add mandatory i18n/RWD UI/UX contract to CLAUDE.md, DESIGN.md and .claude/rules/i18n-ui-ux.md.

### Donut interaction outline
- [x] Suppress native rectangular SVG outlines and tap highlights in the shared seat donut; retain arc emphasis, pointer and keyboard selection, ARIA and party colours.
- [x] Add a source contract and real painted-arc hover/click/tap/keyboard regressions for overview and council, including both landscape smoke projects.
- [ ] Verify the latest browser matrix and physical-device visual appearance.

## Mobile and desktop lens feedback

- [x] Use one shared page-level segmented lens, a persistent checked selected state and fine-pointer-only hover.
- [x] Filter visible national summaries and county details consistently without changing map coloring or data sources.
- [x] Reuse the shared reveal helper for the relevant heading and preserve keyboard focus; align scroll margins with actual navigation breakpoints.
- [ ] Verify regression tests, production build, first-tap and unobscured scroll targets across device projects and full exact-HEAD CI; verify physical devices separately.

- [x] Fix English lens padding using the shared container-width rule, keeping 44px targets and hiding the decorative check only in compact containers. Reconstructed Chromium fixture: baseline overflow reproduced at 198px, 60 viewport/container/selection cases passed after change.
- [ ] Verify the actual English county floating-card and sheet label bounds in the latest full browser CI and on physical devices.

- [x] Centralize responsive segmented and wrapping filter controls, selected styling, label wrapping and touch-safe feedback in the shared primitives; migrate council map and people status filters and reuse the label style in route navigation.
- [x] Document the common control contract in CLAUDE.md, DESIGN.md and .claude/rules/i18n-ui-ux.md; add bilingual shared-filter regression tests.
- [ ] Verify the integrated exact-HEAD full CI and physical Android/iOS devices before closing acceptance.

- [x] Separate inspector pointer preview and keyboard focus from committed selection, clear hover on group exit and remove selected-tile color transitions. Local reconstructed Chromium event fixture reproduced A → B → A → B before and A → B → B → B after, including hover exit and keyboard selection.
- [ ] Verify the actual inspector regression and all shared-filter E2E on exact-HEAD CI.

## Live data motion

- [ ] Verify shared visible-only delta count-up, interruption, unchanged/offscreen values and motion setting in CI.
- [ ] Verify hover/pinned map, charts, directory list/table and candidate identity on rank swaps across browser projects.
- [ ] Measure equivalent before/after refresh profiles on desktop and mobile, then verify physical devices.

## Live Data Motion Phase 2
- [ ] Verify mayor third-place replacement and rank swaps in hover, pinned card, sheet, detail and race list.
- [ ] Verify council top-two preview per district, candidate replacement and full directory updates without cross-district comparisons.
- [ ] Verify finite refresh cues, geometry transitions, actual-change-only status cues, and Settings / reduced-motion cancellation.
- [ ] Verify history inspection, selection, scroll, pagination, accessibility and hidden/offscreen cancellation.
- [ ] Run cross-browser CI, measure before/after refresh performance and verify physical devices.

- [ ] Verify actual switch off/on does not replay completed chart entrance; verify visible small-list move/enter transitions and stable vote column width.

- [ ] Share a compact semantic mayor counting-status badge across hover, pinned, sheet, inspector, detail and race list; distinguish completion from official election and verify live transition.

- [x] Implement shared MayorCountStatus component across all six contexts; source and E2E regression tests added. Full browser acceptance tracked above.

- [x] Preserve irreversible chart reveal state on disabled/hidden entry and reuse the shared visibility observer; add unit and browser regression cases.

- [x] Add opt-in equivalent baseline/candidate live-refresh profile for mayor, council and directory (desktop, Android and iPhone WebKit; identical fixture and six refreshes). CI measurement output pending; physical devices remain separate.

- [x] Move targeted live-motion regression cases to the dedicated browser spec and include it in every configured browser/device project, including landscape; exact-HEAD results remain pending.

- [x] Stabilize column scale across small live deltas, cue material axis changes, remove conflicting browser fixture defaults and count cold map requests in live profile; acceptance remains pending.

- [x] Address observed iPhone WebKit profiling failure (detached previous-route map inspector) by waiting for route-specific UI before measuring; extend rank-swap and historical-selection regression coverage. Re-run acceptance pending.

## Mobile live data resilience
- [ ] Verify visibility lifecycle suspends all periodic timers and coalesces hidden refresh results; no resume request burst.
- [ ] Verify shared mobile counter pacing, large snapshot updates, unchanged rows and responsiveness during touch interactions.
- [ ] Verify mobile sheet safe area, narrow/landscape scroll, dialog controls and accessibility on Android and iOS.
- [ ] Run browser matrix, comparable live refresh profiling and physical thermal/device acceptance.

- [ ] Verify continuous stacked bar edges (including zero-to-positive shares), no horizontal clipping or overlapping candidate text during large live updates, stable mobile sheet and reachable close/details controls.

- [x] Implement visibility-paused election/traffic timers, deferred hidden result publication, mobile-paced numeric frame queue, sheet-only active motion and linear district top-two selection. Regression tests added; exact-HEAD browser verification pending.
- [x] Add narrow candidate layout fallback, safe-area sheet padding, stable district selection and clipped stacked-bar geometry; add browser layout sampling and screenshot attachment for large refresh. Exact-HEAD acceptance pending.

- [x] Add whole-official-snapshot mobile/desktop refresh test, sampling stacked segment adjacency, overflow and stable width; check bounded directory rows and runtime errors and attach actual browser screenshots. Full matrix results pending.

## Shared motion policy
- [x] Centralize CSS, JS, visibility and reduced-motion cancellation in one shared policy and scope lifecycle; remove per-component preference watchers (implementation and unit/build verified; browser acceptance below).
- [ ] Verify actual settings toggle, OS override, active animation cancellation and portal/pseudo-element CSS coverage on all configured browsers.

- [x] Implement shared motion policy/scope and imperative-effect strategy, root CSS kill switch, bilingual setting hint, and preference/OS regression tests. Exact-HEAD full browser acceptance pending.

- [x] Shared motion policy Red/Green and production build verified on 4cdfd95 (CI 46450655150); browser matrix still requires exact-HEAD confirmation.
- [x] Previous full refresh comparison produced 18 valid samples (3 per revision/device; CI 46448502321). Desktop/Android P95 frame intervals ~16.8ms; iPhone WebKit emulation median 205→230ms, Android total long-task median 194→220ms. One map and seven snapshot requests per sample. Re-measure after the shared policy and directory optimization; do not claim physical thermal acceptance.
- [x] Preserve directory row references for progress-only snapshots, normalize search strings once per index, cache localized region aliases per rebuild and use an explicit covered-surface CSS marker. Tests added; exact-HEAD acceptance pending.

- [x] Latest completed CI 46451447856 (f87a904): npm test and production build pass; 911 E2E pass, 52 fail, 43 skip. Performance comparison passes; Android median total long tasks 221→248ms, iPhone WebKit P95 233→273ms, desktop/Android frame P95 ~16.8ms. No physical thermal claim.
- [x] Address observed failures: synchronous removal of retired roster rows, first-frame timing for numeric animations, persistent first-entry evidence, stale locator assumptions, no-replay expectations and deterministic refresh fixtures. Exact-HEAD re-run pending.

- [x] Skip unchanged race and directory row rendering with identity/rank/group/locale-aware memoization; avoid SVG filter effects in live map cues. Add regression coverage for unrelated-county roster layout reads. Exact-HEAD verification pending.

- [x] CI 46464840700 (8226d5a): unit/build/performance comparison pass; 940 browser cases passed, 35 failed, 43 skipped. Corrected modal-aware test scheduling (no synthetic outside click or ARIA-hidden button lookup), first-entry evidence, full-document overview lens setup and deterministic numeric animation sampling. Re-run full matrix before merging.

- [x] Listener lifecycle hardening: independent same-callback subscriptions, idempotent scope cleanup, registration-specific observer/frame cleanup, generation-guarded timer/frame callbacks and modal ownership. Seven isolated Node regression tests reproduced all seven failures before the fix and passed afterward; exact-HEAD full CI and browser acceptance pending.

## Mobile map readability and manual refresh feedback
- [ ] Verify 22 real county labels at readable physical CSS-pixel sizes in both locales, compact portrait and landscape, across all map routes; use native search and sheet activation, no clipped/overlapping labels or page overflow.
- [ ] Verify shared manual refresh controls show busy, changed, unchanged and failed/partial states using actual accepted snapshot changes, with motion on/off and reduced motion; retain valid data and avoid duplicate network requests.

- [ ] Shared vote-gap row across mayor hover/pin/sheet/inspector/details/races and same-district top-two council previews; exact gap, tie/missing semantics, stable identity, motion gate and bilingual browser verification.

- [x] Implement shared bilingual readable map labels/search and pointer-selectable label callouts; remove overview viewport height compression. Add map-label layout unit and real browser geometry checks.
- [x] Implement shared manual refresh controls and outcome feedback from accepted snapshot differences (mayor counties, council districts, affected counties, history); no extra requests. Add outcome and control integration tests.
- [x] Implement shared VoteGap across all mayor top-two surfaces and council district top-two; stable unordered pair identity, no fake zero for missing data. Add regression tests. Browser/CI acceptance remains separate and pending.

- [x] Replace arbitrary mobile/English map label slots with geographic anchor-aligned, latitude-ordered coast callouts and explicit island insets; shared compact/full candidate name typography. Geometry and typography regression tests added. Browser acceptance pending.

- [x] Remove latitude/longitude decoration from the shared map, crop unused standard-view whitespace, enlarge the readable mainland uniformly (.78 → .86), and let phone landscape use up to 680px width rather than 440px. Two test-first CI failures reproduced in run 46486721899; exact-HEAD verification pending.

- [x] Chromium text-width audit identified Hsinchu Co. selected width 146.33 SVG units exceeding its 144-unit west rail. Preserve 25-unit font size and add small English tracking adjustment; browser selected-label boundary check added.

- [x] Implement first-viewport MapStage across overview, mayor and council, wide landscape geometry, complete island bounds, measured label legibility fallback and no browser zoom requirement. RED run 46489855041 reproduced missing stage/fit contract; exact-HEAD browser verification pending.

- [x] Replace scale-triggered missing labels with a fitted 22-label layout in CSS pixel coordinates; worker-computed geographic bounds, measured bilingual name widths, geographic rails and aspect-aware island insets. Reuse the stage heading for county search to reclaim map space. RED run 46491532704 reproduced both missing behavior tests; exact-HEAD verification pending.

- [ ] Verify direct interior county labels, collision-only callouts and shared geographic island projection across all map routes. Geometry regression reproduced zero direct names at 760×600 on 37ee2c5; implementation and browser tests added. Full CI, rendered screenshots and physical-device acceptance pending.

- [x] Measure the shared map from its independent HTML frame before rendering paths and county names; group search and map filters above the visual, keep legends in normal flow and use a bounded sidebar only in short landscape. Source regression checks added.
- [ ] Verify cold-load, scroll and rotation geometry and label paint on Chromium, WebKit and physical devices; inspect screenshots and confirm latest CI.

- [x] CI 46660549541: unit tests, production build and performance comparison passed; E2E 1060 passed, 76 failed, 46 skipped. Logs show SVG hit-target interception, obsolete landscape height requirement, WebKit fit timing and additional live-motion/disclosure failures.
- [ ] Reverify actual hit-tested native county interactions, first-viewport landscape bounds, WebKit geometry and live-motion/disclosure regressions on the next full CI run.

- [x] 恢復澎湖、金門、連江獨立離島虛線框，依容器尺寸排列；本島保持置中並以不碰撞框為前提放大；框內整區 hover／click／tap。
- [ ] 離島框、文字、首次觸控、旋轉及各路由完整 CI 和實機驗收。

- [x] 尋找縣市與地圖點擊共用桌面資訊卡／手機 Sheet；手機開關 Sheet 不主動改變背景捲動；花蓮縣標籤改至地理中部。
- [ ] 完整瀏覽器回歸驗收（桌面搜尋、手機背景位置、花蓮文字和旋轉、焦點還原）。

- [x] Shared sliding toggle indicator with global motion preference; explicit lens entry replay.
- [x] Shared county scroll overflow gradient without additional copy.
- [x] Common Overview/Mayor/Council dashboard grid and compact map toolbar.
- [x] Consistent visible candidate row hover (official district rows, directory table/list).
- [ ] Verify full CI, screenshots, intermediate sliding animation, map dimensions and iOS/Android real-device behavior.

## Shared loading UI / UX

- [x] Implement shared loading state and Shimmer / Static / None strategies, persisted display setting and bilingual labels.
- [x] Reuse map geometry, directory list/table, council and mayor comparison rows, county overlays, numeric fields, national/rank/trend charts and asynchronous select trigger.
- [x] Bound loading sweeps, preserve valid snapshots and dispose loading observers when ready.
- [x] Document future loading implementation rules and add policy/geometry/browser regression tests.
- [ ] Verify exact HEAD unit suite, typecheck, production build and full Playwright device matrix (including motion/none/error and delayed network).
- [ ] Verify actual physical iOS/Android/tablet scrolling, thermal and energy behavior; measure cold-start bundle and frame costs against develop.

## Taiwan election compliance, disclosures and trust (release backlog)

Scope: the current site presents official CEC election results, historical observations, derived statistics and candidate information. It is not a polling or forecasting service. Keep official-result functionality separate from any future polling, simulation or prediction feature. The following are open requirements, not claims of legal compliance or completed implementation.

### P0 — Current site: legal disclosures, privacy and election integrity

- [ ] Publish a bilingual Disclaimer page with a stable hash route and shared footer link on every page. Clearly identify the site as unofficial and independent of election authorities; official announcements and certified results prevail. Explain informational purpose, possible source errors, delayed or incomplete snapshots, derived calculations, outages, third-party links and limitations of reliance. Limit liability only to the extent permitted by applicable law; preserve non-waivable rights and do not purport to exclude liability for intent or gross negligence. Have Taiwan counsel review the wording before release.
- [x] Retain a concise unofficial/CEC-source notice near election results and in the footer; ensure it is visible in both locales, mobile and desktop, and on direct links. Distinguish official upstream data from site-generated calculations and visualizations.
- [ ] Audit all map, chart, candidate, history, CSV and share surfaces for source timestamp (Taiwan time), coverage, pending/missing data, stale/offline state, counting completion and official elected marks. Never infer winners or treat missing values as zero. Preserve the latest validated snapshot and make corrections traceable; do not silently rewrite historical observations.
- [ ] Verify future election configurations against official election dates and actual polling cutoff in Asia/Taipei. Ensure live result publication does not expose simulated or unverified results before the relevant lawful publication time; official candidate lists and historical certified results remain separate. Review election-day content for prohibited campaigning or endorsements under Public Officials Election and Recall Act Art. 56.
- [ ] Audit publicly reachable fixtures, screenshots, demo videos, preview deployments, metadata, exports and PWA caches. Label synthetic candidate/result data prominently as demonstration data; avoid realistic current-election mock polls or misleading shares. Keep test fixtures out of production data paths.
- [ ] Inventory actual personal data and network flows across GitHub Pages, Cloudflare, Firebase anonymous authentication, App Check/reCAPTCHA, server logs, localStorage, service workers and error reporting. Confirm enabled production integrations, data categories, purposes, lawful grounds, recipients, processing regions, retention, deletion and security controls; do not claim that no personal data is collected solely because there are no user accounts or application-level IP fields.
- [ ] Publish bilingual Privacy Policy and collection notices as applicable under the Personal Data Protection Act (including Arts. 3, 5, 8, 9, 19 and 20); verify effective versions of amended provisions. Identify the actual operator and usable contact, data categories, purposes, period, region, recipients, processing methods, rights/request procedure, optional-data consequences and third-party service disclosures. Audit local preferences, anonymous identifiers, cookie/storage use and cross-border processing. Provide appropriate controls and consent/opt-out where required; do not activate optional analytics before the applicable notice/choice and legal basis are established.
- [ ] Audit public candidate information and CSV exports for purpose limitation, lawful source and necessary fields only. Do not add private contact details, IDs, addresses, inferred political preferences or individual voter profiles. Establish a correction/removal/request review workflow and assess indirect-collection notice exceptions rather than assuming public data is unrestricted.
- [ ] Verify each source's actual reuse terms and attribution (CEC results and announcements, administrative geometry, photographs, logos, fonts, icons and dependencies). Record source URL, license/version, retrieval date and transformations; avoid implying that all government-hosted materials share the same license. Preserve required attribution in relevant exports and redistribution.
- [ ] Establish an election misinformation and correction contact; verify incoming reports against official records, publish material corrections with timestamp and affected data, and preserve an audit trail. Define escalation, urgent removal/restriction and applicable candidate deepfake notification handling; verify statutory duties based on the site's actual role before introducing media or user submissions.
- [ ] Review production security and privacy: least privilege, no secrets in public builds, App Check and server-only counters, CSP and other feasible security headers, dependency audit, bounded requests, retention/deletion schedules, incident response and applicable breach notification. Verify deployed configuration rather than assuming repository defaults.

### P1 — Transparency, editorial standards and governance

- [ ] Publish bilingual Terms of Use covering site scope, permitted use, data reuse, third-party links, availability, prohibited abuse, changes, contact and applicable law. Avoid blanket exclusions of statutory rights and misleading mandatory acceptance language; confirm operator and legal review.
- [x] Extend the existing Sources/Methodology page rather than duplicating it. Explain vote-share denominators, district/seat coverage, official elected criteria, missing/partial results, geographic data, historical snapshot methodology, refresh and cache behavior, correction procedures and limitations of derived statistics.
- [ ] Publish a concise editorial and independence policy: consistent criteria across parties and candidates, neutral wording, transparent sorting/color/aggregation conventions, conflicts of interest and actual funding/sponsorship disclosures. Do not assert independence or absence of funding without confirmation.
- [ ] Publish a correction policy and material change log with verified operator contact, scope, timestamps and response workflow. Avoid promising a response SLA that cannot be met.
- [ ] If AI is used in published text, translations, analysis or imagery, disclose the actual use and limitations, retain source traceability and human verification for consequential election claims, and prevent synthetic media from masquerading as official results. Do not claim AI use if none exists.
- [ ] If advertising, political sponsorship, donations, user accounts, comments or subscriptions are introduced, assess the applicable election advertising, funding, identity/disclosure, consumer, privacy and moderation obligations before activation; keep paid content clearly distinct and disable prohibited campaigning on election day.

### Conditional P0 — Required before adding polls, predictions or public opinion aggregation

- [ ] Do not introduce polling or predictive features merely to satisfy this backlog. Obtain Taiwan-specific legal review first, including the Public Officials Election and Recall Act Art. 53 and, if presidential elections are supported, the applicable Presidential and Vice Presidential Election and Recall Act provisions. Assess the substance and appearance of survey-like material, including poll averages, online votes, sentiment aggregation, AI/model predictions, win probabilities, simulated vote shares and third-party embeds; a disclaimer or renaming is not a compliance mechanism.
- [ ] For regulated polls during the legally permitted disclosure period, require the statutory survey metadata before publication: responsible organization, lead researcher, fieldwork dates, sampling method, population size, sample size, margin of error and funding source. Reject incomplete or otherwise prohibited material; validate sources and retain publication history.
- [ ] If regulated content is ever supported, implement a centralized, fail-closed publication policy from the local start of the tenth day before voting through the official voting cutoff, including any legally applicable changes. Enforce on server/build/publication paths and direct assets/API/CSV/share previews/search metadata/CDN/PWA caches, not just CSS or client clocks. Remove or restrict already-published regulated content where required; keep lawful official historical results distinct. Provide emergency takedown and verified operator override only where lawful.
- [ ] Add test-first coverage for boundary seconds, Taiwan timezone, multiple elections, changed or missing cutoff configuration, offline caches, direct routes, exports, stale deployments and publication failures. Verify the restriction applies to all relevant surfaces and cannot be bypassed through static assets; require legal sign-off before enabling any prediction or poll feature.
- [ ] If forecasting is lawfully introduced, document actual model inputs, assumptions, validation, uncertainty, calibration, limitations and revision history; distinguish model outputs from observed official counts and avoid guarantees.

### P2 — Accessibility and acceptance

- [x] Keep all legal and transparency copy in matching zh-TW/en locale keys, with clear headings, stable routes, keyboard-accessible 44px touch targets, readable text, wrapping, contrast and focus treatment; preserve the existing five primary tabs and mobile safe areas. Avoid obstructive consent banners unless required by the actual data flows.
- [x] Add regression tests before implementation for direct legal-page navigation, footer links on all existing routes, locale switching, unavailable data, stale state, source attribution, status semantics, export provenance, optional analytics controls and relevant policy gates.
- [ ] Run npm test, npm run build and the complete Playwright matrix (Chromium, WebKit, Firefox; 320px through desktop, landscape, touch and keyboard); verify actual physical devices separately. Record exact commit, CI evidence, unresolved legal/operator inputs and production checks. Do not check items off without evidence.
- [ ] Recheck applicable Taiwan law, CEC guidance, source licenses and privacy practices before each election and whenever data sources or site features change. Obtain legal review before treating the site as compliant.

Official legal references for implementation review:
- Public Officials Election and Recall Act: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0020010
- CEC election guidance: https://info.cec.gov.tw/vote2026/question/
- Personal Data Protection Act: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021
- Civil Code: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001 (Art. 222)

### Branch evidence and release blockers

Verified: 4/26 (15.4%). The remainder includes prerequisites for inactive or future features and work that cannot be marked as verified on a feature branch.

- Verified UI steps: shared unofficial/CEC-source notice on result routes and footer; expanded existing Sources page with actual boundary attribution, refresh configuration, history/coverage and CEC reuse/results links. See the bilingual transparency, cold-start and CSV regression suites.
- Implementation ready for review, not marked as release-complete: bilingual Disclaimer/Privacy/Terms/Editorial/Corrections routes; optional traffic stays off; validated observation-only startup; source- and status-aware CSV; election-day cutoff gating; dated media and branding-only share card.
- Standalone engineering follow-up: bilingual result provenance on map/directory routes, an explicit distinction between collector trigger and actual collection, audited public correction records, and a production module-graph guard. See the [scope and limits](docs/election-transparency.md#engineering-controls-implemented-without-release-sign-off). This does not close operator, legal, physical-device or deployed-environment prerequisites.
- Certified data: the CEC announcement verifies council winners and votes. Separately, the CEC district candidate tables verify all 1,493 names, vote totals and per-row marks across 221 districts, including the sole reserved and displaced marks shown in the snapshot. The snapshot was not changed. See the [evidence and scope](docs/election-release-evidence.md#中選會公告交叉核對). The broader release checklist is unchanged.
- **Deferred release prerequisites (TODO only):** Outstanding operator and acceptance details are deferred in this implementation pass. Do not invent them, publish personal identifiers, add a placeholder contact, or treat these items as approved. Keep them unchecked.
  - Site operations: confirm the public corrections contact and a private personal-data-rights channel; confirm actual vendor processing, retention, regions, deletion, and Firestore TTL. The site is personally operated and noncommercial; verify funding, sponsorship, and conflicts separately.
  - Legal and licensing: confirm the collector identification appropriate to the privacy notice without assuming the editorial handle is legally sufficient; verify data and asset reuse terms, Taiwan legal review, policy wording, and effective dates.
  - Device acceptance: verify on physical iPhone and Android devices, including directly legible county labels in both locales without tapping or zooming. See the [release runbook](docs/election-release-evidence.md). Browser emulation does not satisfy this step.
- No applicable poll, forecast, approval/enablement, political advertising, subscriptions or community publishing feature currently exists. Their checklist items remain unchecked and gated by future legal review. Recheck law, provider settings, data and licenses before a subsequent election or material feature change.
- At code commit `0d465c3`, `npm test`: 227 passed, 1 existing optional test skipped; production build passed. The focused Playwright run passed 114 tests across Chromium, iPhone/iPad WebKit and Firefox, including 320 px, keyboard and touch. Full CI [run #518](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/47684113211) was still running when this evidence was recorded.
- No production deployment was performed for this branch. See [engineering audit](docs/election-transparency.md) and [capture provenance](docs/media-integrity.md).
