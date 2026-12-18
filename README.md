<p align="center">
  <img src="public/icon-512.webp" alt="選舉觀測站 / Election Watch App Icon" width="200" height="200" />
</p>

<h1 align="center">選舉觀測站｜Election Watch</h1>

<p align="center"><em><strong>非官方雙語選舉資料觀測平台 — 以互動式台灣地圖探索選舉結果、政黨席次與候選人資訊。<br>An unofficial bilingual election data dashboard: explore results, party seats and candidates on an interactive map of Taiwan.</strong></em></p>

<p align="center">
  <a href="https://weskao.github.io/taiwan-election-2026-dashboard/"><strong>線上版 · Live Demo</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Web%20%2F%20PWA-lightgrey" alt="Web / PWA">
  <img src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&amp;logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/languages-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87%20%2F%20English-64748b" alt="繁體中文 / English">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a>
</p>

<p align="center">
  <img src="public/og-image.png" alt="選舉觀測站社群分享預覽，顯示雙語名稱、「台灣選舉資料與分析」標語與 App 圖示 / Election Watch social preview showing the bilingual name, the tagline Taiwan election data and analysis, and the app icon" width="800" />
</p>

---

選舉觀測站（Election Watch）以互動式台灣地圖呈現 2026 年地方選舉結果，涵蓋 22 縣市、221 個議員選區與 919 席議員席次。

<p align="center">
  <a href="docs/videos/desktop-demo.mp4"><img src="docs/screenshots/desktop.jpeg?v=20261203" alt="桌面版總覽 — 查看桌面版操作影片" width="72%"></a>
  <a href="docs/videos/mobile-demo.mp4"><img src="docs/screenshots/mobile.jpeg?v=20261203" alt="手機版總覽 — 查看手機版操作影片" width="22%"></a>
</p>

## 操作展示

以下截圖與短片由 Playwright 擷取，使用當時內建的中選會快照；畫面標示觀測時間，不是即時資料或正式公告。

### 桌面版操作展示

[查看桌面互動短片](docs/videos/desktop-demo.mp4)


### 手機版操作展示

[查看手機互動短片](docs/videos/mobile-demo.mp4)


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

選舉日於中選會投票截止時間 16:00（臺灣時間）起才啟用每分鐘分批收集官方資料，網站於即時模式預設每分鐘檢查共用快照；其他日期 GitHub Actions 排定每小時第 23 分執行，網站預設每小時檢查快照 JSON。這只是排程觸發時間，不等於每小時抓取：臺灣時間 03:23 前不執行例行收集；當日已取得快照則略過，否則可於後續排程重試。這不是資料發布時間。瀏覽器不直接請求中選會。更新失敗時保留最後有效資料，並顯示更新狀態。官方當選註記與開票完成、領先狀態分開呈現。

來源：[中央選舉委員會](https://vote.cec.gov.tw/2026-local/zh-TW/indexM.html)、[議員開票](https://vote.cec.gov.tw/2026-local/zh-TW/indexP.html?cr=0)、[行政區圖資](public/maps/README.md)。

本專案為非官方資料分析工具，正式當選結果以中選會公告為準。

選用瀏覽統計目前停用，僅設定服務金鑰不會啟用。網站及資料服務仍會接收一般連線資訊。雙語頁尾有政策與統計方法，工程審查及正式發布前待確認事項見 [選舉合規與透明度審查](docs/election-transparency.md)。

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

## License / 授權

The original source code and software documentation that Wes Kao has the right to license are licensed under the [MIT License](./LICENSE).

Copyright (c) 2026 Wes Kao.

Third-party software, assets, fonts, data, and trademarks remain subject to their respective licenses and ownership rights. Election data, candidate information, geographic datasets, maps, images and branding are excluded from this MIT grant; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [ASSET_LICENSE.md](ASSET_LICENSE.md).

Wes Kao 有權授權的原創程式碼及軟體文件採用 MIT 授權；選舉資料、地圖、候選人資訊、圖片、品牌及第三方素材不在本 MIT 授權範圍內，原有授權及權利不變。
