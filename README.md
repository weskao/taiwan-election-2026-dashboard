# Election Atlas 2026 | 台灣地方選舉儀表板

![Election Atlas 2026 project banner](docs/banner.svg)

Interactive dashboard for Taiwan's 2026 local elections. Explore council seats, mayoral races, candidate records and county-level geography independently.

- 22縣市議員席次、首長選情、候選人搜尋及 CSV 匯出。
- 真實行政區 GeoJSON 地圖、政黨比例與可設定的自動更新。
- 開票暫估與來源標記當選分開呈現；失敗時保留舊資料。

## Usage

Open `index.html` in a browser. Live requests may require a same-origin data relay because of CORS.

## Sources & limitations

- [中央選舉委員會](https://vote.cec.gov.tw/2026-local/zh-TW/indexM.html)
- [Poliwave council results](https://www.poliwave.com/tw/live/local-2026-councils?lang=zh-Hant)
- [Poliwave mayor results](https://www.poliwave.com/tw/live/local-2026?lang=zh-Hant)
- [GeoData Taiwan](https://geo.maderaojen.me/)

The bundled historical snapshot is provisional and not independently audited. Candidate coverage is incomplete; the official CEC announcement prevails. Live parsing and geographic downloads require external connectivity. The banner is illustrative, not a statistical graphic.
