# Election Atlas 設計規範

以選舉結果觀測、查詢及比較為核心的操作型介面，非簡報或促銷頁面。

## 視覺系統

- 暖黑石墨 `#151214`、炭棕 `#211c20`、象牙白 `#f8eee5`、銅金 `#e6ae83`、酒紅 `#7e3d54`。禁止用藍綠色作為網站品牌、背景、主要按鈕或控制項強調色。
- 政黨資料色保留既有藍、綠及民眾黨辨識色，僅用於實際政黨數據。其他及無黨籍為灰紫，待確認／並列為暖灰；文字標籤永遠與顏色並存。
- 以真實台灣地圖為首屏主角，地圖控制、圖例與縣市檢視器（MapInspector）皆在正常文件流，常駐元素不遮擋地圖。
- 唯一例外是暫時性的縣市浮動卡片：滑鼠懸停時跟隨游標（不攔截指標事件、離開即消失）；點擊、觸控或 Enter／Space 時固定於縣市中心，成為 `role="dialog"` 並移入焦點，Esc、點擊外部或再點同一縣市關閉並將焦點還給縣市。卡片以 flip／shift 限制在地圖範圍內，150ms 淡入縮放，reduced motion 時停用。完整資訊仍以地圖下方的檢視器為準。
- 縣市名稱標籤錨點由實際圖資計算（最大多邊形內距邊界最遠的點），文字垂直置中；僅臺北市、基隆市、新竹市、嘉義市等過小縣市使用引線。
- 全國、縣市及首長統計採等寬數字、階層分明的標題與留白。圓環圖及明細可鍵盤操作、懸停及點擊，數字僅在首次載入時跑分（見〈靜默更新〉）。
- 各圖表與地圖使用同一統計口徑，待確認不冒充已當選。歷史曲線只顯示成功擷取的觀測點，不填造數據。
- 響應式設計以內容重排、原生表格水平捲動、44px 主要觸控控制及明確焦點樣式避免覆蓋、溢位。尊重 reduced motion。
- 介面文字一律使用繁體中文；畫面精緻、現代，但不為裝飾犧牲資料可讀性。
- 地圖、圖表及主要控制項皆可鍵盤操作，觸控目標至少 44px，焦點樣式清楚可見；`prefers-reduced-motion` 時停用跑分及轉場動畫。

## 靜默更新

背景自動更新不可被使用者察覺為「畫面重載」：

- 骨架與載入狀態只在首次載入出現；更新時數值原地替換，不用 `v-if`／`v-show` 切換、不重設 `key`、不清空陣列（只替換有變動的縣市）。
- 更新造成的數字變化不跑分，圓環、長條、席次及地圖填色不做轉場；地圖幾何不因更新重算，只改填色。跑分與進場動畫只在整頁首次載入播放一次（模組層級旗標），切換分頁／路由直接顯示最終畫面。
- 滑鼠懸停、固定的縣市卡片、已選縣市及捲動位置在更新後維持不變。
- 唯一的忙碌提示是狀態鈕內 14px 的 `RefreshCw` 圖示（空間常駐、僅更新中旋轉、reduced motion 不旋轉）；不使用 toast、遮罩或變暗。
- 更新失敗時保留既有資料，只改變狀態文字與顏色。`aria-live="polite"` 只放在簡短的狀態文字，不放在整個區塊。

## 更新資訊彈窗

- 標頭的狀態膠囊是 44px 按鈕（`aria-haspopup="dialog"`、`aria-expanded`、清楚焦點樣式），開啟 shadcn Popover（Reka UI），具碰撞處理，寬度不超過 `calc(100vw - 32px)`。彈窗不會自行開啟，更新時保持開啟並原地更新內容。
- `role="dialog"`、`aria-label="更新資訊"`；Esc、點擊外部或再按一次膠囊關閉並將焦點還給膠囊。
- 內容（等寬數字）：「每 N 秒／分鐘自動更新」或「已暫停自動更新」（間隔非預設時加註「預設每 1 分鐘」）、最後成功更新時間、下次更新倒數（僅更新自己的文字節點）、縣市長（中選會）成功縣市數與失敗摘要、議員即時資料暫停說明、「背景靜默更新，數字自動調整，不影響瀏覽」，以及「立即更新」與「暫停／繼續」按鈕。

## 技術堆疊

Vue 3.5、TypeScript、Vite、Pinia、Vue Router（hash 路由）、Tailwind CSS v4、shadcn-vue（Reka UI）、lucide 圖示、@vueuse/core、SVG。色票以 `src/styles/main.css` 的 CSS 變數（design tokens）定義，元件只引用 token，不寫死品牌色；不使用 Bootstrap，不增加 WebGL。

## 分層規則

- `views/` 只組合元件與讀取 store，不直接抓取資料。
- `components/` 只透過 props／emit 運作，不呼叫 services、不發出網路請求；`components/ui/` 為 shadcn-vue 產生的基礎元件。
- 只有 `stores/` 可匯入 `services/`；所有網路請求集中在 `services/`。
- `domain/` 為純 TypeScript（資料模型、圖資、格式化、政黨定義），不得匯入 Vue。

參考 [Impeccable](https://github.com/pbakaus/impeccable) 的 operate / polish / craft floor、[Reuters Graphics](https://graphics.thomsonreuters.com/) 選舉資料視覺化與 [Datawrapper 選舉圓環圖](https://www.datawrapper.de/docs/how-to-create-an-election-donut)、[圖例配置](https://www.datawrapper.de/docs/customizing-your-color-legend)、[無障礙](https://www.datawrapper.de/docs/how-we-make-sure-our-charts-maps-and-tables-are-accessible) 指引。未直接複製網站或宣稱已完成外部工具的自動審核。
