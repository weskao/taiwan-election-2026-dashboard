# Election Atlas 2026｜台灣地方選舉觀測站

![Election Atlas 2026 專案主視覺](docs/banner.svg)

**線上版：<https://weskao.github.io/taiwan-election-2026-dashboard/>**

以台灣行政區版圖為主視覺的地方選舉資料分析平台。透過互動式地圖、即時數字與圖表，分別呈現全國議員席次、縣市長選情及候選人名錄。

<p align="center">
  <img src="docs/screenshots/desktop.jpeg" alt="桌面版總覽" width="72%">
  <img src="docs/screenshots/mobile.jpeg" alt="手機版總覽" width="22%">
</p>
<p align="center"><sub>桌面版（左）與手機版（右）總覽頁</sub></p>

## 操作示範

從總覽點選地圖上的縣市，在詳情切換議員與縣市長視角，再到「名錄」搜尋候選人或選區。影片使用網站內建快照。

https://github.com/user-attachments/assets/b65ee4dc-7d49-43de-90e6-3de79ad6b9a0

## 主要功能

- **總覽**：首頁 `/#/overview` 同時呈現縣市長與議員，以「全部／縣市長／議員」視角切換（可用 `?lens=council` 等連結直接開啟）；手機點縣市開啟底部面板，並有固定底部分頁列。
- **互動式台灣地圖**：依 GeoJSON 行政區多邊形繪製，支援縣市點擊、滑鼠懸停、鍵盤操作及政黨佔比熱力圖。
- **議員席次**：各黨席次、縣市佔比、過半門檻及全國情勢分析。
- **縣市長選舉**：獨立顯示各縣市前兩名候選人、得票數、得票率與票差。
- **議員名錄**：支援縣市、政黨、姓名、選區篩選及 CSV 匯出。
- **資料視覺化**：圓環圖、柱狀圖、堆疊長條圖與即時觀測折線圖。
- **自動更新**：GitHub Actions 每日抓取中選會資料，瀏覽器預設每小時檢查靜態快照。
- **響應式設計**：支援桌面與手機版面，尊重系統減少動態效果設定。

## 技術架構

| 技術 | 用途 |
| --- | --- |
| Vue 3 | 響應式介面及元件 |
| TypeScript | 資料模型及核心統計邏輯 |
| Vite | 開發伺服器、代理及正式建置 |
| Pinia / Vue Router | 狀態管理及分頁路由 |
| Tailwind CSS v4 / shadcn-vue | 設計 token、元件及響應式樣式 |
| SVG / CSS | 行政區地圖、資料圖表及動畫 |

## 本機執行

需安裝 Node.js 22.12 或更新版本。

```bash
npm install
npm run dev
```

測試與正式建置（含瀏覽器驗收）：

```bash
npm test
npm run build
npx playwright install --with-deps chromium webkit firefox
npm run test:e2e
npm run preview
```

### 手機／平板實機驗收（不部署）

在已切換至待驗收分支、且與手機／平板位於同一個可信任 Wi-Fi 的開發機上：

```bash
make phone
```

使用終端顯示的 Network URL 從實機開啟開發版本。若要驗收正式建置的資產及路由而不發布，使用：

```bash
npm ci
npm run build
npx vite preview --host 0.0.0.0 --port 4173 --strictPort
```

在 iPhone Safari、Android Chrome、iPad Safari 開啟 Network URL，依 [TODO.md 的實體裝置驗收清單](TODO.md#發布前實體裝置驗收不執行正式發布) 記錄結果。測試完按 Ctrl+C 關閉伺服器；LAN 伺服器僅供可信任網路測試，不對公網開放。上述指令不會建立 Release 或部署 GitHub Pages。

Development and preview use the local JSON snapshot. Production reads the published snapshot URL in `config/sources.json`.

## 資料來源與統計口徑

- [中央選舉委員會：115 年地方公職人員選舉](https://vote.cec.gov.tw/2026-local/zh-TW/indexM.html)
- [中選會議員開票](https://vote.cec.gov.tw/2026-local/zh-TW/indexP.html?cr=0) · [選舉區及名額公告](https://web.cec.gov.tw/api/file/b8a3fa70-cdbd-470a-9622-e247faaa6ca0.pdf)
- [GeoData Taiwan：行政區圖資](https://geo.maderaojen.me/)

議員席次佔比以該縣市應選總席次為分母，縣市長席次佔比以 22 縣市為分母。議員僅計入官方當選註記，未註記或未取得者列為待確認，不推算當選。其他及無黨籍為合併分類，而非單一政黨。

**注意：**議員席次與名錄僅使用中選會取得的候選人資料；尚未取得或未出現官方註記者列為待確認。縣市長初始快照仍需即時更新核對，正式當選以中選會公告為準。趨勢圖僅使用每日成功取得的完整快照，不補造歷史數據。地圖內建源自政府開放圖資的22縣市簡化界線，不依賴外部圖資服務；詳見 [圖資來源及版本](public/maps/README.md)。若載入失敗仍可操作縣市選單。上方主視覺為設計示意，不是實際選舉結果。

本專案為非官方資料分析工具。

## Daily data collection

Edit [config/sources.json](config/sources.json) to replace CEC URLs, path templates, official district seat groups, geometry URLs or the published snapshot location. Run `npm run data:collect` to collect all 22 mayor pages and 221 council districts. The schedule checks hourly on the default branch. After the configured election date (2026-11-28, UTC+8), it collects at most one successful daily snapshot, starting at 03:23 local time. Before election day ends, scheduled checks collect hourly. Manual dispatch may recollect. The browser defaults to 60 seconds before the date ends and 3600 seconds afterward; explicit user preferences remain intact. Production falls back to the newest valid browser-cached or bundled snapshot if the remote publication fails, while displaying the failure status. The feature branch also has a bootstrap trigger. JSON observations are keyed by stable county codes and district numbers, carry collection timestamps, and preserve last valid data on failure. Only complete mayor rounds enter history. Official council marks determine seat totals; missing districts remain pending.

## GitHub 專案設定

若使用已授權的 GitHub CLI，可更新 About 與 Topics：

```bash
gh repo edit weskao/taiwan-election-2026-dashboard --description "台灣 2026 地方選舉互動觀測站：議員席次、首長選情、行政區地圖與即時資料視覺化" --add-topic taiwan --add-topic election --add-topic vue3 --add-topic typescript --add-topic vite --add-topic data-visualization
```

GitHub Pages 須先在設定中將來源切換為 GitHub Actions，並手動執行 CI（勾選 `deploy_pages`）。原有分支式 Jekyll 部署不能直接執行 Vue 原始碼。

## 介面設計

以台灣地圖為首頁核心，參考 [Impeccable](https://github.com/pbakaus/impeccable) 的操作型介面設計與精修指引：保留語意一致的政黨色彩、清晰的資料層級、可鍵盤操作的圖例篩選、不中斷閱讀的縣市預覽及減少動態設定。使用 Vue、TypeScript、Tailwind CSS 與 shadcn-vue，分層規則見 DESIGN.md。

### 暖黑銅金介面

採用石墨、銅金、象牙白及酒紅的資料觀測站風格；藍綠色僅保留於政黨資料編碼。互動圓環圖與政黨列表共用焦點、地圖圖例位於圖面外，議員及首長使用一致的當選／暫居統計口徑。視覺規範見 [DESIGN.md](DESIGN.md)。
