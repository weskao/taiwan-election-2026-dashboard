# Election Atlas 設計規範

以選舉結果觀測、查詢及比較為核心的操作型介面，非簡報或促銷頁面。

## 視覺系統

- 暖黑石墨 `#151214`、炭棕 `#211c20`、象牙白 `#f8eee5`、銅金 `#e6ae83`、酒紅 `#7e3d54`。禁止用藍綠色作為網站品牌、背景、主要按鈕或控制項強調色。
- 政黨資料色保留既有藍、綠及民眾黨辨識色，僅用於實際政黨數據。其他及無黨籍為灰紫，待確認／並列為暖灰；文字標籤永遠與顏色並存。
- 以真實台灣地圖為首屏主角，地圖控制、圖例與縣市預覽皆在正常文件流，不遮擋地圖。
- 全國、縣市及首長統計採等寬數字、階層分明的標題與留白。圓環圖及明細可鍵盤操作、懸停及點擊，數字使用連續動態跑分。
- 各圖表與地圖使用同一統計口徑，待確認不冒充已當選。歷史曲線只顯示成功擷取的觀測點，不填造數據。
- 響應式設計以內容重排、原生表格水平捲動、44px 主要觸控控制及明確焦點樣式避免覆蓋、溢位。尊重 reduced motion。
- 使用 Vue、TypeScript、Bootstrap、CSS、SVG；不增加不必要的 WebGL 或 UI 框架。

參考 [Impeccable](https://github.com/pbakaus/impeccable) 的 operate / polish / craft floor、[Reuters Graphics](https://graphics.thomsonreuters.com/) 選舉資料視覺化與 [Datawrapper 選舉圓環圖](https://www.datawrapper.de/docs/how-to-create-an-election-donut)、[圖例配置](https://www.datawrapper.de/docs/customizing-your-color-legend)、[無障礙](https://www.datawrapper.de/docs/how-we-make-sure-our-charts-maps-and-tables-are-accessible) 指引。未直接複製網站或宣稱已完成外部工具的自動審核。
