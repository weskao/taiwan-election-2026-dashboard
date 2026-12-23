# 選舉觀測站：上線驗收與交接

這份紀錄把「程式已完成」、「有測試證據」和「允許上線」分開。進度仍以 [TODO.md](../TODO.md#taiwan-election-compliance-disclosures-and-trust-release-backlog) 的 26 項原始條件為準。暫未啟用的功能不算驗收通過。本分支不得藉驗收合併至 main 或部署。

## 已取得的證據

- 分支 `28e584b5da8baa036b52c92df5e7175e578b9979` 的 [CI #519](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/47684312090)：單元測試 227 通過、1 跳過；建置成功；完整 Playwright 矩陣 1,417 通過、59 跳過、0 失敗。[瀏覽器測試報告](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/47684312090/artifacts/16004880011) 是該 SHA 的產物，不能當作後續 SHA 或實體裝置的執行證明。後續 run 由 [Draft PR #3](https://github.com/weskao/taiwan-election-2026-dashboard/pull/3) 記錄。
- 2026-12-07（台灣時間），從公開 [既有 Pages 網站](https://weskao.github.io/taiwan-election-2026-dashboard/) 只讀查核：首頁、`legacy.html`、manifest、`data/cec.json` 回 200；抽查 `fixtures/example.json` 回 404。公開 JSON 是 schema 1，觀測時間 `2026-12-01 14:59:48.473 UTC+08:00`，22 組市長、221 組議員資料。這是抽樣結果，不代表所有歷史附件、快取、預覽或資料權利均已確認。
- 上述既有線上版仍有 `fonts.googleapis.com` / `fonts.gstatic.com` 的外部字型宣告；新分支已改本機字型。公開首頁該次回應未觀察到 `Set-Cookie`、`Content-Security-Policy` 或 `Referrer-Policy` 標頭。這不代表所有路由或操作不會有其他請求，也不能從公開回應推斷主機業者的資料留存、區域或管理設定。

## 中選會公告交叉核對

- 保留的快照（2026-12-01 14:59:48.473 臺灣時間）與[中選會 2026-12-04 正式當選人名單](https://web.cec.gov.tw/central/article/66572)（中選務字第 1153150417 號）是不同時間的資料。核對時使用公告 PDF，未更改快照或將其觀測時間當作公告日期。
- 22 筆市長／縣市長按縣市比對，當選標記、姓名及得票數與公告相符。議員部分按 221 個選區逐人比對，快照 919 筆「當選／保障名額當選」均能對到公告姓名及票數；918 筆在合併跨行姓名、統一空白與姓名標點後直接相符，另 1 筆中文姓名、選區及票數相同，但公告多列羅馬字姓名。公告 PDF 不區分一般與保障名額；分類另以下列選區表核對。未更改快照。
- 另於 2026-12-08 獨立核對中選會選區結果表：從 `relay/upstreams.ts` 的 221 個選區網址讀取候選人表身（不讀圖例），按選區及號次核對姓名、票數與原始註記。官方頁面資料時間均為 12/04 13:02（臺灣時間）。快照 1,493 筆全數相符：918 筆一般當選、1 筆婦女應當選、1 筆排擠、573 筆空白註記；未發現遺漏或錯分的註記。
- 兩筆特殊註記都在雲林縣第 1 選舉區（[中選會繁中](https://vote.cec.gov.tw/2026-local/zh-TW/T1/10009010000000000.html)／[英文](https://vote.cec.gov.tw/2026-local/en/T1/10009010000000000.html)）：15 號 4,513 票為婦女應當選；5 號 4,788 票為排擠。這核對的是候選人列的註記，不是全國婦女名額總數。該頁投票所欄位顯示 0/128，未用於驗證覆蓋率、更新新鮮度或取代歷史快照。
- [2026-12-07 排程收集紀錄](https://github.com/weskao/taiwan-election-2026-dashboard/actions/runs/47737101870/job/146359597547)記錄上游回傳較不完整時保留最後有效資料。後台排定每小時第 23 分執行；成功執行不表示取得較新資料，也不應更新保留資料的觀測時間。

重跑議員核對：從上方中選會公告下載「中選務字第 1153150417 號公告」文字版 PDF。以獨立 Python 環境安裝 `pdfplumber==0.11.9`，執行 `git show 650fce7:public/data/cec.json > /tmp/cec-dec04-snapshot.json`，再執行 `python scripts/audit-cec-certification.py /path/to/notice.pdf --snapshot /tmp/cec-dec04-snapshot.json`。這是歷史核對，勿用重行審定後的快照和舊公告比較。腳本核對 PDF 雜湊並輸出總數，不下載或匯出候選人個資；原快照 SHA-256 為 `16c29fc04e021ae96513df8422d81f4911858354d057dfb6ac8886b14300bf0a`。

## 重跑產物查核

```sh
npm ci
npm test
npm run build
npm run verify:public-build
npx playwright install chromium webkit firefox
npm run test:e2e
```

`verify:public-build` 已納入 CI 和本機 release gate。它檢查建置輸出的允許清單、快照與來源逐位元組一致且符合應用程式資料結構、公開頁面的初始資源，以及最低安全 metadata。額外的資料／預覽／fixture／source map 等檔案須先明確覆核再納入允許清單。HTML 增加 `no-referrer` 與限制 base URI、object、表單目的地的 CSP；這只補強靜態頁，不是完整的 CSP，也不是 HTTP 安全標頭驗證。此檢查不會辨識來源數值是否被偽造，也不能替代瀏覽器網路盤點、面板驗證或人工授權。

## 實機簽核（尚未執行）

在可指定 **相同 git SHA** 的本機或私用測試環境執行，不以正式網站作為本分支的替代驗收。開新分頁或無痕視窗：

1. iPhone Safari／Chrome 與 Android Chrome 各測直向與橫向，從網址直接進入 `/#/privacy`、`/#/sources`；檢查主導覽、底部安全區、頁尾與繁中／英文。切換語系後頁面不應跳回首頁；頁尾可點且不應致橫向捲動。
2. 進入總覽與縣市圖，收合瀏覽器工具列、轉向後再開圖；圖與點選範圍應完整，說明不應擋圖。 在總覽、市長、議員三頁以兩種語系確認縣市名稱直接可讀，不須點按、縮放或開啟提示；遇字樣遮擋或難辨識請附截圖。桌面僅用鍵盤操作導覽與語言設定，焦點應可見。
3. 匯出中文及英文 CSV，核對來源、台灣時間、缺值和 0。已載入頁面切離網路後，確認畫面保留有效快照並提示狀態；全新離線開啟不是本案保證。
4. 記錄 SHA、裝置／OS／瀏覽器版本、方向、截圖及問題。安全／網路紀錄只保留必要欄位，刪除 cookie、識別碼和帳戶資訊再分享。

## 上線前仍需有權人確認

- 營運者已確認為個人，網站不以營利為目的，並核准公開署名為 `weskao`。此署名不代替法定告知所需的蒐集者身分資訊。更正地址與非公開個資權利申請方式尚待確認。可共用一個管道，但權利申請資料不得張貼在公開 issues。無營利不代表無贊助或無利益衝突，也不一概免除適用的個資義務。
- 實際生產設定：主機、Cloudflare、Firebase／App Check 或功能是否啟用；留存期限、資料所在／傳輸區域、刪除、事故應對與真正有效的 Firestore TTL。選用統計預設關閉，未覆核不得打開。
- 經費或贊助／利益衝突、現有素材的授權證明、選務資料使用與個資權利流程。僅在官方檔案註明適用的授權，不把所有素材一概視為開放授權。
- 台灣法律審閱及正式生效日期；最新法規與採用的選務期限見 [工程審查](election-transparency.md)。本紀錄沒有代替實機或法務簽核。
