# 選舉觀測站 / Election Watch 設計規範

以選舉結果觀測、查詢及比較為核心的操作型介面，非簡報或促銷頁面。

## 視覺系統

- 暖黑石墨 `#151214`、炭棕 `#211c20`、象牙白 `#f8eee5`、銅金 `#e6ae83`、酒紅 `#7e3d54`。禁止用藍綠色作為網站品牌、背景、主要按鈕或控制項強調色。
- 政黨資料色保留既有藍、綠及民眾黨辨識色，僅用於實際政黨數據。其他及無黨籍為灰紫，待確認／並列為暖灰；文字標籤永遠與顏色並存。
- 以真實台灣地圖為首屏主角，地圖控制、圖例與縣市檢視器（MapInspector）皆在正常文件流，常駐元素不遮擋地圖。
- 唯一例外是暫時性的縣市浮動卡片（精確指標）：滑鼠懸停時跟隨游標顯示精簡預覽（不攔截指標事件、離開即消失）；點擊或 Enter／Space 時固定於縣市旁（優先右側，依序退到左、上、下），成為 `role="dialog"` 並移入焦點，Esc、點擊外部或再點同一縣市關閉並將焦點還給縣市。卡片以 flip／shift／size 限制在地圖範圍內，過高時卡片內捲動、「查看詳情」固定於底部；150ms 淡入縮放，reduced motion 時停用。完整資訊仍以正常文件流的詳情卡為準。
- 觸控（`pointer: coarse`）或寬度 < 640px 時改用底部面板（Reka Dialog）：拖曳把手樣式、最高約 85dvh 內部捲動、頂端視角切換、44px 關閉鈕、焦點鎖定，Esc 或點背景關閉，焦點回到縣市且不造成版面位移；面板內「查看詳情」先關閉面板再捲動至詳情卡。
- 縣市名稱標籤錨點由實際圖資計算（最大多邊形內距邊界最遠的點），文字垂直置中；僅臺北市、基隆市、新竹市、嘉義市等過小縣市使用引線。
- 全國、縣市及首長統計採等寬數字、階層分明的標題與留白。圓環圖及明細可鍵盤操作、懸停及點擊。數字使用 JetBrains Mono（本機／網路字型不可用時使用等寬 fallback）及 tabular-nums、slashed-zero。數據動效預設啟用：主要數字首次掛載由 0 跑至真實值，長條以 650ms ease-out 從 0% 揭露到實際長度；不改變版面、資料與 ARIA 真實值。頁首齒輪設定可關閉，且尊重系統 reduced motion。背景更新直接顯示最終資料（見〈靜默更新〉）。
- 各圖表與地圖使用同一統計口徑，待確認不冒充已當選。歷史曲線只顯示成功擷取的觀測點，不填造數據。
- 響應式設計以內容重排、原生表格水平捲動、44px 主要觸控控制及明確焦點樣式避免覆蓋、溢位。尊重 reduced motion。
- 介面支援繁體中文與英文，預設跟隨系統，可在設定切換；畫面精緻、現代，但不為裝飾犧牲資料可讀性。
- 地圖、圖表及主要控制項皆可鍵盤操作，觸控目標至少 44px，焦點樣式清楚可見；切換分頁或路由沒有轉場動畫（無 Transition／KeepAlive），`prefers-reduced-motion` 時另停用所有互動轉場並以 `auto` 捲動。

## 總覽與資料視角

- `/` 導向 `/overview`（總覽），同時呈現議員與縣市長。導覽順序：總覽・議員・縣市長・名錄・來源。
- 資料視角（全部／議員／縣市長）為 shadcn ToggleGroup：44px 分段、方向鍵移動，狀態存於 Pinia 並同步 `?lens=`，同時驅動浮動卡片、底部面板與總覽詳情卡。`/council`、`/mayor` 固定視角並隱藏控制。全部時詳情分「議員」（堆疊席次條：實色確認、淡色含領先，標示應選與過半）與「縣市長」（前兩名得票條、票數、得票率及「開票完成・最高票／開票中」徽章）兩段；單一視角只顯示該段並展開。
- 桌面（lg+）三個地圖頁共用彈性兩欄，右側統計欄限制為 320–440px，左欄使用剩餘空間，摘要依實際容器寬度自動重排，短視窗取消 sticky：左欄地圖 sticky，地圖上方為「地圖著色」（縣市長領先政黨／議會最大黨，並列時暖灰）；右欄為資料視角切換與全國摘要，縣市詳情置於左欄地圖下方。
- 手機（< md）單欄、無 sticky：地圖（靜止時完整位於底部分頁列之上）→ 視角與地圖著色 → 全國摘要直排 → 縣市詳情。
- 點擊明確的詳情導覽（查看詳情、名次或列表列）時，詳情卡未完整可見才平滑捲動（`block: nearest`，比視窗高時 `start`），以 scroll-margin 避開頂部列與底部分頁列，並將焦點移到標題；切換視角時保留在切換鈕並不捲動，懸停或資料更新亦不捲動。
- 手機底部分頁列：固定、lucide 圖示加短標籤、`grid-cols-5` 等寬、44px 以上觸控、safe-area 內距；`main` 預留底部空間，避免遮住最後內容與連江插圖。

## 靜默更新

背景自動更新不可被使用者察覺為「畫面重載」：

- 骨架與載入狀態只在首次載入出現；更新時數值原地替換，不用 `v-if`／`v-show` 切換、不重設 `key`、不清空陣列（只替換有變動的縣市）。
- 背景更新造成的數字變化不重新跑分，圖表不從零重播；地圖幾何不因更新重算，只改填色。首次掛載及主動切換部分詳情允許設定控制的數據進場動畫；關閉或系統減少動態時從第一幀顯示最終值。
- 滑鼠懸停、固定的縣市卡片、已選縣市及捲動位置在更新後維持不變。
- 唯一的忙碌提示是狀態鈕內 14px 的 `RefreshCw` 圖示（空間常駐、僅更新中旋轉、reduced motion 不旋轉）；不使用 toast、遮罩或變暗。
- 更新失敗時保留既有資料，只改變狀態文字與顏色。`aria-live="polite"` 只放在簡短的狀態文字，不放在整個區塊。

## 更新資訊彈窗

- 標頭的狀態膠囊是 44px 按鈕（`aria-haspopup="dialog"`、`aria-expanded`、清楚焦點樣式），開啟 shadcn Popover（Reka UI），具碰撞處理，寬度不超過 `calc(100vw - 32px)`。彈窗不會自行開啟，更新時保持開啟並原地更新內容。
- `role="dialog"`、`aria-label="更新資訊"`；Esc、點擊外部或再按一次膠囊關閉並將焦點還給膠囊。
- 內容（等寬數字）：「每 N 秒／分鐘自動更新」或「已暫停自動更新」（間隔非預設時加註「預設每 1 分鐘」）、最後成功更新時間、下次更新倒數（僅更新自己的文字節點）、縣市長（中選會）成功縣市數與失敗摘要、議員（中選會）選區取得及完整註記數、「背景靜默更新，數字自動調整，不影響瀏覽」，以及「立即更新」與「暫停／繼續」按鈕。

## 技術堆疊

Vue 3.5、TypeScript、Vite、Pinia、Vue Router（hash 路由）、Tailwind CSS v4、shadcn-vue（Reka UI）、lucide 圖示、@vueuse/core、SVG。色票以 `src/styles/main.css` 的 CSS 變數（design tokens）定義，元件只引用 token，不寫死品牌色；不使用 Bootstrap，不增加 WebGL。

## 分層規則

- `views/` 只組合元件與讀取 store，不直接抓取資料。
- `components/` 只透過 props／emit 運作，不呼叫 services、不發出網路請求；`components/ui/` 為 shadcn-vue 產生的基礎元件。
- 只有 `stores/` 可匯入 `services/`；所有網路請求集中在 `services/`。
- `domain/` 為純 TypeScript（資料模型、圖資、格式化、政黨定義），不得匯入 Vue。

參考 [Impeccable](https://github.com/pbakaus/impeccable) 的 operate / polish / craft floor、[Reuters Graphics](https://graphics.thomsonreuters.com/) 選舉資料視覺化與 [Datawrapper 選舉圓環圖](https://www.datawrapper.de/docs/how-to-create-an-election-donut)、[圖例配置](https://www.datawrapper.de/docs/customizing-your-color-legend)、[無障礙](https://www.datawrapper.de/docs/how-we-make-sure-our-charts-maps-and-tables-are-accessible) 指引。未直接複製網站或宣稱已完成外部工具的自動審核。

## Editorial Dashboard 補充規範

- 內容以透明分區、細分隔線、暖色地圖主視覺、清楚的數字層級為主；僅地圖、暫時浮層和需要分隔的控制使用完整容器。禁止把所有資訊包成相同矩形卡片。
- 全站資料數字共用 `.count` / `.tabular-nums`；不對中文正文套用等寬字型。JetBrains Mono 可透過 Google Fonts 載入，必須保留離線 fallback，不因字型載入阻擋數值顯示。
- 所有新 UI 文字、ARIA 說明同步維護 zh-TW 與 en i18n。圖表以已存在的 SVG 與 HTML 實作；若未來導入 ECharts 或 Number Flow，需先驗證可存取性、bundle、靜默更新及 lockfile。
- 參考 AP Elections 的地圖與分區查詢、Reuters Graphics 的資訊層級、Datawrapper 的圖例；背景更新不自動跳動、閃爍或改變焦點。
- Playwright 必須覆蓋 320px、手機橫直向、平板、桌面、鍵盤、reduced motion，及背景資料更新不重新掛載。

## 第二輪互動與版面驗收

- 總覽詳情提供與地圖同步的縣市選擇器，所有縣市都可透過選單選取，無需點中小面積圖形；選擇器維持焦點。
- 歷史趨勢圖可直接點選觀測位置或以鍵盤操作時間滑桿；手動選取以時間戳記保存，新觀測到來不重設游標。若最舊紀錄已因容量上限移除，顯示最早仍保留的紀錄。可返回最新紀錄並恢復跟隨更新。
- 候選人得票列共用元件；政黨名稱及人名允許換行，票率保留完整數字。縣市長比較以水平分隔線代替重複矩形卡片。
- 圓環中心數字沿用共用 CountUp；首次掛載與主動選取可播放跑分，懸停預覽及背景更新直接呈現最終值。
- 固定底部導覽列的祖先禁止 filter、backdrop-filter、transform 等會改變定位包含區的屬性；短視窗狀態彈窗須可內捲動。

## 跨裝置 UI Review

- 640px 以上且高度不超過 500px 的短橫向螢幕：將原本底部導覽移入既有頂部列，避免雙層固定導覽；保留 44px 觸控面積，地圖可以垂直捲動並維持可讀尺寸，不強迫整個地圖塞進極矮的視窗。
- 縣市席次堆疊色條依原始席次比例分配寬度。僅在單一色塊空間足夠時顯示百分比，避免裁掉前導數字；完整政黨圖例、可存取名稱及明細表永遠保留。
- 柱狀圖短名稱和縣市摘要允許換行，不得以省略號隱藏政黨分類；橫向表格的實際捲動容器必須可聚焦。
- CI 維持 Chromium 四個完整裝置專案，另以 320px、Android、iPhone/iPad WebKit、Firefox 與 1920px 寬桌面執行五頁 smoke 及可讀性回歸；模擬器不等同實體裝置或 iOS Safari 完整驗收。

### 游標與操作回饋

統一由 `src/styles/main.css` 基礎層提供互動游標：可點擊按鈕、導覽、選項、地圖與圓環圖為 `pointer`；停用控制為 `not-allowed`（保留原生或 Reka 停用行為）；文字輸入為 `text`；水平時間滑桿為 `ew-resize`，趨勢圖為 `crosshair`。純資訊區塊、非點擊式柱狀圖不應顯示手形游標。觸控設備仍使用原有操作及焦點樣式。

## 數據動畫設定

- 頁首 44px 齒輪 icon button 不顯示文字，提供可存取名稱；設定 Popover 內使用 Reka Switch，預設開啟且存入 localStorage `election-data-motion`。
- CountUp 統一格式、650ms ease-out、可取消 RAF；表格密集資料、懸停摘要、時間與背景更新保留真實值。長條／堆疊／柱狀圖只做 clip-path 揭露，不動畫化實際統計或影響排版。
- 關閉設定時即刻顯示最終值並停止相關動畫；系統 prefers-reduced-motion 優先，不改寫使用者偏好。官方名錄收折時不掛載候選人數字，展開時才播放。

## 縣市詳情固定框架

- 點選時依地圖可見區域及縣市與標籤的實際邊界選擇不重疊的最大可用矩形。切換 lens 不重新定位或調整高度；僅中間內容捲動，標頭、tabs、關閉與查看詳情固定。地圖容器 resize 才重新定位，桌面空間不足使用受視窗限制的浮動卡，觸控或窄視窗使用底部 sheet。觸控 sheet 高度不隨 lens 改變，短橫向保留可操作空間與 safe area。

- 圓環 SVG 使用遮罩沿順時針揭露，趨勢線由左至右揭露，全部使用同一數據動效設定與 650ms；總覽圓環滑鼠離開政黨即恢復全國總數，觸控可點選取消，鍵盤可聚焦預覽。
- 地圖著色提供政黨分類、各黨議席比例、最大黨、確認與待確認比例、縣市長得票率、前兩名差距及開票完成狀態；指標顯示自己的圖例及縣市實際值，不混淆得票率與議席比。

- 縣市長候選人在所有預覽與詳細畫面共享 CandidateVoteRow：最高票者優先，其他候選人採次要字級、較細票條與分隔線，保留完整姓名、政黨、得票率與票數，不顯示名次標籤。缺少候選人時顯示缺少資料，不以 0 票假冒候選人。

- 網站版本 v{version} 隨 package.json，自動顯示於共用頁尾，使用 12px 次要文字與等寬數字；手機可自然換行、不遮擋固定導覽，所有頁面同樣呈現。

- 縣市下拉選單變更時只重新掛載統計內容，所有縣市共用 CountUp 與既有 CSS 長條動效；開關關閉或 reduced motion 直接呈現真實值。不得為各縣市個別撰寫動畫。
- 更新資訊使用主狀態及語意 dl 欄位；手機單欄、平板雙欄、桌面三欄。來源頁採三個清楚段落群組、舒適行高與獨立 44px 來源連結，不以長串內嵌連結擠壓文字。

- 縣市長優先：共用導覽、資料視角、全國總覽、縣市 hover／固定窗／手機 sheet／詳情及地圖著色分類統一縣市長在前、議員在後。使用 DOM 順序而非 CSS order，鍵盤及讀屏順序一致；僅調整資訊排列，不改統計口徑。

- 總覽雙欄（≥1024px）：地圖下方接續縣市詳情，右欄獨立顯示全國摘要；不強制等高或因詳情增加而放大地圖框。左欄實際內容寬度達 640px 時全部視角的縣市長／議員區塊並排；窄容器單欄。手機維持地圖、全國摘要、縣市詳情的自然閱讀與焦點順序，不複製資料區塊。
- 所有一般與搜尋式下拉選單共用 `--select-hover`（深琥珀棕 #4b3e24）及 `--select-hover-foreground`（暖象牙 #fff3d2）；hover 與鍵盤高亮一致，不使用紅／粉紅，也不改動政黨或警告色。

## 橫向內容的可發現性

- 議員名錄及縣市詳細席次表共用 Table：當欄位超出容器時在表頭前顯示「左右滑動，查看更多欄位」，左右按鈕各 44px，無法再捲動的方向停用；可捲動側以 14px 非互動淡漸層提示。原生手勢／觸控板及鍵盤均可操作，無溢位時完全隱藏提示及漸層，ResizeObserver 依旋轉／縮放與內容變動更新。保留欄位原始順序，不截斷內容或強制整頁橫向捲動。
- 其他圖表、導航、候選人卡片維持既有流式響應式配置，不為無溢位的區塊增加假滑動提示。

## 地圖議員候選人預覽

- 地圖下方及總覽縣市詳情的各政黨／待確認卡為可操作篩選器，滑鼠預覽、鍵盤聚焦、點選固定；全部可恢復完整清單。候選人預設四筆、可展開，姓名優先，票數與得票率右對齊，細長條及當選註記保留完整官方資訊。缺少資料與部分失敗顯示取得覆蓋率，已取得資料不清空；手機用自然流式版面，不遮擋地圖或強制橫向捲動。共用動畫開關控制數字、條形、進場及載入骨架。

- 當選姓名使用暖金色粗體及緊鄰的實色「✓ 當選」徽章（#f0cc83／深色文字）；婦女保障註記保留原有詳細說明，最高票及領先用低調外框標籤，不使用政黨色區別是否當選。手機換行時標籤不可截斷，無閃爍或持續動畫。

- 候選人篩選點擊、展開名單、選區展開與縣市下拉選擇僅在新內容不可完整見到時捲至首個相關項目，不將整個長清單強制置頂。既有 hover 預覽、資料刷新不得觸發自動頁面捲動。

## Interactive national seat columns

- Five native button columns with consistent baseline and max-category scale, full-name accessible labels, party colors only for data, restrained amber selection, and a normal-flow details panel. Hover is transient; click/tap toggles a persistent category; keyboard focus/activation remains available. Show real seats, percentage of all elected seats, and up to three categories/counties with actual nonzero seats; no inferred results. Pending remains a separate category.
- Reveal numbers and columns only on first plot intersection using shared data-motion preference and CountUp; retain final geometry on return scroll and update values in place. No moving tooltips or forced horizontal scrolling on small screens. Global data motion policy in CLAUDE.md applies to all chart types.

- County party seat lists use a shared inline disclosure with a rotating chevron, warm amber hover and 260ms natural-height/opacity transition. Only officially counted elected candidates appear, grouped in district order; pending and missing data are clearly identified. The same component works in full county details, pinned cards and mobile sheets, while transient hover summaries stay compact. Respect the shared data motion switch and reduced motion.

- County seat distribution is a rounded proportional track with a 44px interaction area, a stable inline preview and a lightweight list separated by hairlines. Hover previews the party and counted winners; tap/click toggles the matching disclosure. Preserve exact widths and majority marker. Round only the outer ends of a continuous stacked bar; internal boundaries must touch without shadows or gaps. Keep all segments at the same height during hover, focus and selection; use brightness and the existing focus indicator instead of resizing. Zero/tiny categories remain available through the full-size party rows.

- The year-free illustrated app mark can use decorative multicolor artwork for the map, ballot and analytics. These hues and illustrative map divisions are not official election data or party encodings. The dashboard retains its existing warm theme, semantic controls and real party colors. Reuse the same 192px asset at 32 CSS px in the header; do not maintain separate density copies of identical artwork.

- 新介面須同時考量中英文長度、320px 手機、橫向、平板與桌面，遵循 [.claude/rules/i18n-ui-ux.md](.claude/rules/i18n-ui-ux.md)。

- 資料視角使用單一共用分段控制，總覽在全國摘要之前呈現。選中項目有銅金滑動選取背景及深色置中文字（無裝飾勾選）；未選項目保留等寬、44px 以上點擊高度，僅精確指標可 hover，觸控首次點擊立即更新。全部顯示雙摘要；縣市長／議員只顯示對應摘要及縣市詳情，不變更地圖著色設定。主動切換僅更新資料及動畫，保留控制焦點與原本捲動位置，不觸發 reveal；浮動卡及手機面板維持固定框架。

- 資料視角的 padding 依控制項實際容器寬度調整，不使用 viewport breakpoint；所有容器皆以實色選取及文字置中呈現，不渲染裝飾勾選或預留其空間，保留 ARIA 狀態及 44px 觸控高度，中英文皆不得截斷或超出膠囊。

- 一般單選分段控制與篩選統一使用共用 ToggleGroup / ToggleGroupItem：短標籤等寬分段，較長政黨名稱與狀態選項採自然換行的膠囊；共用銅金色選取、可存取狀態、44px 高度、容器寬度內距與觸控回饋。路由導覽仍使用 RouterLink 與 aria-current，並共用文字不溢位規則；圖表選取及展開控制保留各自語意。不得以個別頁面或語系複製修正。

- 政黨席次預覽卡 hover 轉為點選時，不得短暫恢復舊選取；滑鼠預覽、鍵盤焦點預覽、已確認選取分開處理，卡片間移動不先清除群組預覽。選中底色與框線立即更新，不保留舊卡淡出殘影，保留鍵盤焦點提示及原本觸控/捲動行為。

- 地圖離島（澎湖、金門、連江）採左下獨立虛線 inset，極矮且窄容器改底部橫排；框內地理形狀維持比例，框表示位置已重新配置。本島等比置中並優先填滿容器，避免與離島框重疊。整框可 hover／點擊／觸控，鍵盤仍使用各縣市路徑。

- 尋找縣市與地圖點選共用裝置適應流程。桌面以縣市旁的非模態固定卡片顯示，空間不足時改為受視窗限制的浮動卡，非底部 Sheet。手機 Sheet 覆蓋原本畫面，不主動推移背景；只有使用者按查看詳情才捲動頁面。花蓮縣文字優先採行政區幾何中心內的錨點。

- Single-choice controls share one 260ms sliding selection indicator; the data motion switch and reduced-motion preference control both the indicator and explicit lens entry effects. County detail scroll regions use a conditional decorative bottom fade with no text. Candidate rows share a warm hover background and edge accent; the effect is fine-pointer only and preserves semantic party colors.
- Header route navigation uses one 2px copper sliding underline, centered beneath the active link with 6px inset on each side. Position and width transition together over 260ms on route changes; initial layout, resizing and motion-off states settle directly. Keep RouterLink semantics, focus visibility, 44px targets and the existing portrait bottom navigation.

- 手機及粗指標裝置全站隱藏原生橫向與垂直捲軸，維持自然捲動及既有溢出提示。桌面頁面與縣市詳情捲軸維持穩定空間，只有實際捲動才短暫顯示，切換資料視角不閃現捲軸、不重建捲動容器。

## Legal and transparency pages

- Keep the five primary data tabs. Put the policy links in a shared non-sticky footer; use a two-column wrap on narrow screens and native, keyboard-accessible links with 44px targets.
- Put an unobtrusive source notice near the election results. Legal articles use readable line lengths, semantic headings and existing theme tokens, not modals, consent overlays or data-driven motion.
- A language change keeps the same hash route, current locale and heading hierarchy. Provide the same information and related-page links in zh-TW and en; review the longer English text at 320px.
