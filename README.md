<p align="center">
  <img src="public/icon-512.webp" alt="選舉觀測站 / Election Watch App Icon" width="200" height="200" />
</p>

<h1 align="center">選舉觀測站｜Election Watch</h1>

<p align="center"><em><strong>非官方雙語選舉資料觀測平台 — 以互動式台灣地圖探索選舉結果、政黨席次與候選人資訊。</strong></em></p>

<p align="center">
  <a href="https://weskao.github.io/taiwan-election-2026-dashboard/"><strong>線上版 · Live Demo</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Web%20%2F%20PWA-lightgrey" alt="Web / PWA">
  <img src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&amp;logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/languages-繁體中文%20%2F%20English-64748b" alt="繁體中文 / English">
</p>

---

選舉觀測站（Election Watch）以互動式台灣地圖呈現 2026 年地方選舉結果，涵蓋 22 縣市、221 個議員選區與 919 席議員席次。

<p align="center">
  <a href="docs/videos/desktop-demo.mp4"><img src="docs/screenshots/desktop.jpeg?v=20261203" alt="桌面版總覽 — 查看桌面版操作影片" width="72%"></a>
  <a href="docs/videos/mobile-demo.mp4"><img src="docs/screenshots/mobile.jpeg?v=20261203" alt="手機版總覽 — 查看手機版操作影片" width="22%"></a>
</p>

## 操作展示

以下截圖與影片由網站透過 Playwright 實際操作及錄製，使用模擬候選人與選舉數據，僅供介面展示，並非實際選舉結果。影片開啟資料動態效果。

### 桌面版操作展示

滑鼠移過縣市即時預覽、點擊釘選縣市卡片並切換檢視、數字與圖表進場動畫、向下捲動，以及五個分頁切換。

https://github.com/user-attachments/assets/2c0571f1-5372-44be-83b9-6dbc1a5ffd1a

### 手機版操作展示

點選任意縣市開啟底部面板、查看詳情、向下捲動，以及底部導覽切換（圈圈標示實際觸控點）。

https://github.com/user-attachments/assets/19f66eea-6253-4b82-a086-d388ed378947

### English UI

<p align="center">
  <img src="docs/screenshots/desktop-en.jpeg?v=20261203" alt="Election Watch desktop overview in English" width="72%">
  <img src="docs/screenshots/mobile-en.jpeg?v=20261203" alt="Election Watch mobile overview in English" width="22%">
</p>

重新產生素材：`make media-capture`（需要 Chromium、FFmpeg 及支援繁體中文的字型；預設使用內建中選會資料快照）。

## 功能

- 全國及各縣市的縣市長、議員選情與政黨席次分析。
- 互動地圖、候選人預覽、當選標示、圖表及歷史紀錄。
- 候選人名錄、搜尋、篩選、排序、分頁及 CSV 匯出。
- 響應式介面、繁體中文與英文（跟隨系統或手動切換）、鍵盤操作及減少動態效果設定。

## 資料與更新

選舉日為 **2026-11-28（UTC+8）**，可在 [config/sources.json](config/sources.json) 調整日期、來源網址及更新政策。

選舉日 Cloudflare 每分鐘分批收集官方資料，網站預設每分鐘檢查共用快照；其他日期 GitHub Actions 每日抓取一次（台灣時間 03:23 起），網站預設每小時檢查 JSON。瀏覽器不直接請求中選會。更新失敗時保留最後有效資料，並顯示更新狀態。官方當選註記與開票完成、領先狀態分開呈現。

來源：[中央選舉委員會](https://vote.cec.gov.tw/2026-local/zh-TW/indexM.html)、[議員開票](https://vote.cec.gov.tw/2026-local/zh-TW/indexP.html?cr=0)、[行政區圖資](public/maps/README.md)。

本專案為非官方資料分析工具，正式當選結果以中選會公告為準。

網站瀏覽統計為選用功能，使用獨立 Firebase 專案及受 App Check 保護的伺服器計數；設定及部署前不收集資料。

### 資料處理架構

```mermaid
flowchart TD
    A["內建快照 / 本機快取"] --> C["Pinia：有效選舉資料"]
    B["背景更新：官方 JSON 快照"] --> P["Web Worker：解析與驗證"] --> D["時間戳記合併"] --> C
    D --> S["閒置時寫入快取"]
    G["GeoJSON 圖資"] --> W["Web Worker：地圖投影"] --> M["互動地圖"]
    C --> M
    C --> E["圖表、統計與候選人名錄"]
```

內建快照優先呈現，背景刷新保留有效資料；地圖運算與選舉資料更新互不阻塞，圖表及名錄重用衍生資料。效能測試方式見 [docs/performance.md](docs/performance.md)。

## 開發

Vue 3 · TypeScript · Vite · Pinia · Tailwind CSS · shadcn-vue。需要 Node.js 22.12+。

```bash
npm ci
npm run dev
npm test
npm run build
npx playwright install --with-deps chromium webkit firefox
npm run test:e2e
```

其他指令：`make phone`（實機測試）、`npm run data:collect`（取得官方資料）、`make release version=X.Y.Z`（main 綠燈後發布、驗證 Pages，再回合併 develop）、`make deploy`（GitHub Pages）。

設計規範：[DESIGN.md](DESIGN.md) · 工程規範：[CLAUDE.md](CLAUDE.md) · 驗收：[TODO.md](TODO.md)。

Release synchronization preserves develop-only changes. If a merge conflicts, resolve the reported files on develop and run `bash scripts/sync-develop.sh <released-commit>` again; do not publish the same version again.


## 多國語系及安裝名稱

網站預設跟隨系統語言，可在右上角設定切換繁體中文或 English。中文系統語言（含簡體、繁體、粵語及華語）安裝名稱為「選舉觀測站」，其他語言為 VoteWatch。桌面安裝名稱由作業系統管理，切換語系後可能需要重新安裝。`make i18n-sync` 生成 metadata，`make i18n-check` 驗證。Android/iOS 目前提供原生資源範本，尚未建立原生工程。

## 品牌圖示

`make icons ICON_SOURCE="$HOME/Downloads/new-icon.webp"` 可從 PNG 或 WebP 原圖重新產生網站、PWA、Android 與 iOS 所需的圖示；詳見 [品牌圖示維護說明](assets/branding/README.md)。
