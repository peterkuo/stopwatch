# webStopwatch 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 行動裝置依 iPhone → iPad → Android 手機 → Android 平板的順序設計與驗收。黑底大字、實體碼表感與低誤觸是本產品設計目標。保持兩顆按鍵的位置、分秒與百分秒的層次。歸零只在暫停後開放，經確認才清除計時和分圈。
- 主畫面、網頁與單檔都要檢查起停、記圈、重開與跨小時。用 README 的 tools/layout.cjs 驗證實際字寬、觸控位置與 18 語系，不能只斷言 DOM 文字。
- 本專案與 webTimer 各自獨立，禁止套用其 GitHub、統計與搜尋驗證設定。
