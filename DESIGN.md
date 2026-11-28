# Election Atlas 設計規範

以選舉結果觀測、查詢及比較為核心的操作型介面，非簡報或促銷頁面。

## 視覺系統

- 暖黑石墨 `#151214`、炭棕 `#211c20`、象牙白 `#f8eee5`、銅金 `#e6ae83`、酒紅 `#7e3d54`。禁止用藍綠色作為網站品牌、背景、主要按鈕或控制項強調色。
- 政黨資料色保留既有藍、綠及民眾黨辨識色，僅用於實際政黨數據。其他及無黨籍為灰紫，待確認／並列為暖灰；文字標籤永遠與顏色並存。
- 以真實台灣地圖為首屏主角，地圖控制、圖例與縣市檢視器（MapInspector）皆在正常文件流，常駐元素不遮擋地圖。
- 唯一例外是暫時性的縣市浮動卡片（精確指標）：滑鼠懸停時跟隨游標顯示精簡預覽（不攔截指標事件、離開即消失）；點擊或 Enter／Space 時固定於縣市旁（優先右側，依序退到左、上、下），成為 `role="dialog"` 並移入焦點，Esc、點擊外部或再點同一縣市關閉並將焦點還給縣市。卡片以 flip／shift／size 限制在地圖範圍內，過高時卡片內捲動、「查看詳情」固定於底部；150ms 淡入縮放，reduced motion 時停用。完整資訊仍以正常文件流的詳情卡為準。
- 觸控（`pointer: coarse`）或寬度 < 640px 時改用底部面板（Reka Dialog）：拖曳把手樣式、最高約 85dvh 內部捲動、頂端視角切換、44px 關閉鈕、焦點鎖定，Esc 或點背景關閉，焦點回到縣市且不造成版面位移；面板內「查看詳情」先關閉面板再捲動至詳情卡。
- 縣市名稱標籤錨點由實際圖資計算（最大多邊形內距邊界最遠的點），文字垂直置中；僅臺北市、基隆市、新竹市、嘉義市等過小縣市使用引線。
- 全國、縣市及首長統計採等寬數字、階層分明的標題與留白。圓環圖及明細可鍵盤操作、懸停及點擊。數字、圓環與長條掛載時直接顯示最終值，不跑分、不淡入、不長條生長。
- 各圖表與地圖使用同一統計口徑，待確認不冒充已當選。歷史曲線只顯示成功擷取的觀測點，不填造數據。
- 響應式設計以內容重排、原生表格水平捲動、44px 主要觸控控制及明確焦點樣式避免覆蓋、溢位。尊重 reduced motion。
- 介面文字一律使用繁體中文；畫面精緻、現代，但不為裝飾犧牲資料可讀性。
- 地圖、圖表及主要控制項皆可鍵盤操作，觸控目標至少 44px，焦點樣式清楚可見；切換分頁或路由沒有轉場動畫（無 Transition／KeepAlive），`prefers-reduced-motion` 時另停用所有互動轉場並以 `auto` 捲動。

## 總覽與資料視角

- `/` 導向 `/overview`（總覽），同時呈現議員與縣市長。導覽順序：總覽・議員・縣市長・名錄・來源。
- 資料視角（全部／議員／縣市長）為 shadcn ToggleGroup：44px 分段、方向鍵移動，狀態存於 Pinia 並同步 `?lens=`，同時驅動浮動卡片、底部面板與總覽詳情卡。`/council`、`/mayor` 固定視角並隱藏控制。全部時詳情分「議員」（堆疊席次條：實色確認、淡色含領先，標示應選與過半）與「縣市長」（前兩名得票條、票數、得票率及「開票完成・最高票／開票中」徽章）兩段；單一視角只顯示該段並展開。
- 桌面（lg+）兩欄：左欄地圖 sticky，地圖上方為「地圖著色」（縣市長領先政黨／議會最大黨，並列時暖灰）；右欄依序為全國摘要（議員席次圓環、縣市長各黨確定／含領先）、視角切換、縣市詳情卡或空白提示。
- 手機（< md）單欄、無 sticky：地圖（靜止時完整位於底部分頁列之上）→ 視角與地圖著色 → 全國摘要直排 → 縣市詳情。
- 點擊選取縣市（查看詳情、名次或列表列）或切換頁面視角時，詳情卡未完整可見才平滑捲動（`block: nearest`，比視窗高時 `start`），以 scroll-margin 避開頂部列與底部分頁列，並將焦點移到標題（切換視角時保留在切換鈕）；懸停或資料更新絕不捲動。
- 手機底部分頁列：固定、lucide 圖示加短標籤、`grid-cols-5` 等寬、44px 以上觸控、safe-area 內距；`main` 預留底部空間，避免遮住最後內容與連江插圖。

## 技術堆疊

Vue 3.5、TypeScript、Vite、Pinia、Vue Router（hash 路由）、Tailwind CSS v4、shadcn-vue（Reka UI）、lucide 圖示、@vueuse/core、SVG。色票以 `src/styles/main.css` 的 CSS 變數（design tokens）定義，元件只引用 token，不寫死品牌色；不使用 Bootstrap，不增加 WebGL。

## 分層規則

- `views/` 只組合元件與讀取 store，不直接抓取資料。
- `components/` 只透過 props／emit 運作，不呼叫 services、不發出網路請求；`components/ui/` 為 shadcn-vue 產生的基礎元件。
- 只有 `stores/` 可匯入 `services/`；所有網路請求集中在 `services/`。
- `domain/` 為純 TypeScript（資料模型、圖資、格式化、政黨定義），不得匯入 Vue。

參考 [Impeccable](https://github.com/pbakaus/impeccable) 的 operate / polish / craft floor、[Reuters Graphics](https://graphics.thomsonreuters.com/) 選舉資料視覺化與 [Datawrapper 選舉圓環圖](https://www.datawrapper.de/docs/how-to-create-an-election-donut)、[圖例配置](https://www.datawrapper.de/docs/customizing-your-color-legend)、[無障礙](https://www.datawrapper.de/docs/how-we-make-sure-our-charts-maps-and-tables-are-accessible) 指引。未直接複製網站或宣稱已完成外部工具的自動審核。
