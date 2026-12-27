# stopwatch 接手紀錄

## v015（Wave 3 `R114` 儲存鍵遷移）

- **日期／狀態**：2026-12-27。`v014` → `v015`，重建 `offline.html`。`app.js` 與 `tools/layout.cjs` 由舊 `webStopwatch.*` 遷至 `stopwatch.language`、`stopwatch.session`（依憲法保留 `.brand` 顯示字 `webStopwatch` 與資料夾／Repo／Pages 網址）；`tools/history.mjs` 未來封存下載檔名與前綴改為 `stopwatch-vXXX.html` 與 `archive:stopwatch:<ver>:`（既有 `history/*.html` 唯讀不動，`tools/history.test.mjs` 相容舊／新前綴）。

## v014（依 REVIEW.md 完成 Top 3 修繕：Wake Lock、Space/L 鍵、分圈複製與高亮）

- **日期／狀態**：2026-12-26，依 `docs/REVIEW.md` 完成 Top 3 與關鍵細節修繕、離線單檔重建（`offline.html`）、全套自動化驗收與 `main` 提交發布。
- **本次變更**：
  - **自動螢幕恆亮（Screen Wake Lock）**：`app.js` 新增 `syncWakeLock()`／`releaseWakeLock()`，計時進行中（`watch.running && !document.hidden`）自動請求 `navigator.wakeLock.request('screen')`，暫停、歸零或頁面隱藏時自動釋放，切回前景自動續借，不支援或受限環境靜默降級且不增加主頁開關。
  - **桌面全域鍵盤流**：無彈窗開啟且焦點不在表單控制項時，按 `Space` 起／停／續（避開按鈕／連結原生焦點與長按連發），計時中按 `L` 記圈（暫停狀態不觸發，維持防誤觸原則）。
  - **分圈彈窗升級（`#history`）**：計算各圈單圈時間，當圈數 ≥ 2 且有快慢差異時標記最快圈（`.best` 綠字＋標籤）與最慢圈（`.worst` 紅字＋標籤）；新增 `#copyLaps` 一鍵複製純文字分圈成績單（≥44px 熱區），並於 `<dialog id="history">` 內以 Top Layer `#lapsToast`（R098）提示複製結果。
  - **確認歸零與說明彈窗細節**：`#confirmReset` 內 `#result` 補齊 `font-variant-numeric: tabular-nums` 並於有分圈時顯示 `#resetLaps` 清除圈數提醒；`#info` 內 iPhone/iPad 與 Android 安裝步驟收折進 `<details id="installGuide">`；依 `docs/KNOWLEDGE.md` 憲法保留 `.brand` 為 `webStopwatch` 以免 320px 窄螢幕衝突；全部新增文案補齊 18 語系（`locales.js`）。
- **如何測試與本次結果**：
  - `node tools/offline.mjs` 重建 `offline.html` 與 18 份 manifest 成功；全部 `.js` 語法檢查通過。
  - `node --test tools/verify.mjs`：**25/25 通過**（新增 `v014` 測試涵蓋 `lapSplits`／`lapExtremes`／`formatLapsText`、Wake Lock、`Space`/`L` 快捷鍵、18 語系新鍵值與 DOM 檢查）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs stopwatch`：**PASS（0 error, 0 warn）**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs stopwatch`：**PASS（5/5 gates）**。

## v013（R2 規範升級、UI/UX 微互動打磨、CI 與封存 v012）

- **日期／狀態**：2026-12-25，依 `webapp-kit` `d6540e5`（R2 規範）完成升級、UI 打磨、封存 `v012`（`history/v012.html`）、GitHub Actions CI 與 `main` 發布（正式網址 `https://peterkuo.github.io/stopwatch/`）。
- **本次變更**：
  - **四層知識庫**：`docs/KNOWLEDGE.md` 對齊 `webapp-kit/template/docs/KNOWLEDGE.md` 四層結構（願景／憲法／真人原話 → 給人看的技術真相 → 核心決策與踩坑 → 近期收件區），壓縮精簡 ≤ 150 行。
  - **穩健性底線（防禦性前端）**：`webStopwatch.session` 新增 `schemaVersion: 1`，`restore()` 向後相容遷移無版號舊資料、損毀 JSON 或未知更高版本安全降級不白屏；新增全域 `error` / `unhandledrejection` 逃生出口 `#fatalNotice`（忽略跨網域廣告攔截與 `ResizeObserver` 雜訊，提供 ≥44×44px「重設設定」與「重新載入」按鈕，只清除本 App 兩把 key、不使用 `localStorage.clear()` 或 `location.reload()`，補齊 18 語系翻譯）；確認 Zero CDN Drift。
  - **系列一致性與 UI/UX 打磨**：
    - `style.css` 對齊共用 Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min:44px`）與 `@media (prefers-reduced-motion: reduce)`；停用副按鍵文字提亮 `#b6b8be` 通過 WCAG AA（≥ 4.5:1）。
    - R053 `#share` 升級為帶線條分享圖示與低調橘調細框；複製成功改以 `<dialog id="info">` 內不擠動版面的浮動 `.toast` 顯示並於約 1.8 秒自動淡出，剪貼簿失敗時才顯示可全選複製的 `#shareStatus`。
    - 補齊 `?` 快捷鍵開說明（原生 `Esc` 關彈窗、`Ctrl/⌘+S` 存離線單檔）、非破壞性彈窗（`#info`/`#history`）點擊 backdrop 關閉（`#confirmReset` 保留防誤觸）；sticky header 加上 `z-index:2` 與分隔底線並修正關閉鍵焦點外框間距；補齊桌機 `@media (hover: hover)` 微回饋與純 `opacity` 對話框淡入。
    - `index.html`（`web:head`）補齊 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`；`#notice` 改用不裁切的 `position:fixed` 圓角提示。
  - **歷史封存與 CI**：以真實發布提交 `e09b215` 封存 `history/v012.html` 並更新 `history/index.json`（共 12 筆）；新增 `.github/workflows/verify.yml`（執行 `node --test tools/verify.mjs`、`node tools/layout.cjs` 與部署後 Pages 版本檢查）。
  - **公開清單同步**：本輪未修改 `webApps` 目錄（待協調者批次同步）。
- **如何測試與本次結果**：
  - `node tools/offline.mjs`、`node --check` 全部 `.js`/`.mjs`/`.cjs` 語法全過、`node --test tools/verify.mjs` **24/24 通過**（新增 `schemaVersion` 遷移／降級與 R2 tokens／OG／toast／recovery 測試）。
  - 無頭 Edge（暫存腳本，已刪）：HTTP 與離線 `file://` 0 筆 `console.error`/`pageerror`/失敗請求；`1280×800`、`390×844`、`320×568` × 18 語系無溢位／重疊／位移；`?` / `Esc` / `Ctrl+S` / backdrop 行為、R053 分享三分支與 1.8s 零位移 Toast、舊版 `schemaVersion` 遷移與跨小時重整還原、歷史版本 12 筆含 `v012`、全域逃生出口 `#fatalReset` 保留他鍵皆 PASS。
  - 本機預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）。
- **已知限制與下一步**：
  - 實機待測：iPhone／iPad Safari、Android Chrome 與主畫面模式（原生分享選單、安全區、鎖屏補算、雙快取交替升級）、macOS `⌘S`、18 語系母語校對與 Search Console HTML 驗證。

## v012（R037 清單入口、R053 說明頂端分享鍵、R034 說明重點粗體）

- **日期／狀態**：2026-12-25，已完成 `v012` 實作、離線重建、測試與 `main` 提交發布（正式網址 `https://peterkuo.github.io/stopwatch/`）。
- **本次變更**：
  - **R037 `from=webApps`**：`sw.js` 與 `site.js` 辨識 `from=webApps`，即使於獨立視窗亦優先走 `browser` 自動查版快取、隱藏手動更新鈕，不改寫 `manual` 安裝版快取，並透過 `history.replaceState` 清除 `from`／`__launch` 內部參數（保留 `?lang=`）。
  - **R053 分享按鈕**：於「？」說明頁頂端新增 `#share` 按鈕（線上版與離線單檔皆可用），依序使用原生 `navigator.share` → 剪貼簿複製 → 可選取網址回退，只分享公開正式網址 `https://peterkuo.github.io/stopwatch/`，不增加主頁按鈕（18 語系翻譯）。
  - **R034 說明重點粗體**：`app.js` 新增安全 `setRichText()`（無 `innerHTML`）將 `**...**` 轉為 `<strong>`，補齊 18 語系 `how` 與 `limits` 重點加粗。
  - **頁首品牌拍板**：維持精簡固定寬度 `webStopwatch`（`dir="ltr"`），避免 320px 頁首因長譯名與 `v012 by TaiOne` 衝突；分頁標題與主畫面名稱持續採用 18 語 `home-names.js`。
  - 版號預編 `v012`（`version.js`），執行 `node tools/offline.mjs` 重建 `offline.html`，並壓縮更新 `docs/KNOWLEDGE.md`。
- **如何測試與本次結果**：
  - `node tools/offline.mjs`、`node --check` 8 支 JS 全過、`node --test tools/verify.mjs` **23/23 通過**（含 R037、R053、R034、R042 測試）。
  - 無頭瀏覽器（Python Playwright + 系統 Edge，已刪暫存腳本）：HTTP 與離線 `file://` 0 筆 `console.error`/`pageerror`/失敗請求；R037 參數清除、R053 分享回饋與重開清除、R034 `<strong>` 渲染（無殘留 `**`）；`1280×800`、`390×844`、`320×568` × 18 語系無溢位或重疊。
  - 本機預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）。
- **已知限制與下一步**：
  - 實機待測：iPhone／iPad Safari、Android Chrome 與主畫面模式（含原生分享選單、安全區、鎖屏補算、雙快取交替升級）、macOS `⌘S`、18 語系母語校對與 Search Console HTML 驗證。

## v011（R042 署名與公開清單連結、知識庫建置與發行前驗收）

- **日期／狀態**：2026-12-25，已完成 `v011` 修補、測試、本機提交並進入發布與清單同步流程（正式網址 `https://peterkuo.github.io/stopwatch/`，分支 `main`）。
- **本次變更**：
  - 補齊 **R042** 署名與目錄連結：頁首版號後新增可選取純文字 `<span class="release" dir="ltr"><small id="version"></small> <small class="credit">by TaiOne</small></span>`（`#version` 僅含 `v011`，`.credit` 色碼 `#8c8e94`；`@media (max-width:360px)` 微調 `.brand` 字級至 `.875rem`、`gap:4px` 以免 320px 溢位）；「？」底部新增 `#moreApps` 連結指向 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`，含 18 語系 `moreApps` 與註明另開分頁的 `moreAppsAria`）。
  - 同步更新 `tools/verify.mjs` 與 `tools/history.mjs`：改採精確白名單放行上述單一 R042 連結，仍嚴格阻擋其他 `href=`/`src=`；新增 R042 單元測試。
  - 版號升至 `v011`（`version.js`），執行 `node tools/offline.mjs` 重建 `offline.html`。
  - 新增 `docs/KNOWLEDGE.md`（三層位階整理本專案憲法、決策與踩坑）。
  - 已向共通規範立案討論兩項跨專案提案：**R067**（範本預置 R042 與離線／封存白名單）與 **R068**（共用零安裝無頭煙霧驗收工具）。
- **如何測試與本次結果**：
  - 離線重建與單元測試：`node tools/offline.mjs`、`node --test tools/verify.mjs`（**21/21 通過**）；`node --check` 8 支 JS 全過；`fixedHTML('v011')` 白名單放行與額外 `href`/`src` 攔截通過。
  - 無頭瀏覽器（Python Playwright + 系統 Edge，已清理暫存腳本）：無重複 `id`、無根絕對路徑、0 筆 `console.error`/`pageerror`/失敗請求；`1280×800`、`390×844`、`320×568` × 18 語系（含 `ar` RTL）無頁首溢位／重疊或水平溢位、主副按鍵可見；核心流程（開始／記圈／分圈彈窗／暫停重整還原／歸零取消與確認／歷史版本展開 3→9 筆／損壞 `localStorage` 復原／跨小時 `01:00:00.xx`／離線 `offline.html` `file://`）及線上／離線 R042 檢查全數通過。
  - 本機預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）。
- **已知限制與實機待測**：
  - 實機待測：iPhone／iPad Safari、Android 手機／平板 Chrome 及主畫面模式（頂端安全區清晰度、觸控穩定、鎖屏恢復、離線冷啟動、雙快取交替升級）、macOS `⌘S` 與 18 語系母語校對。
  - Search Console HTML 驗證仍待使用者於登入後處理。
- **下一步（待使用者拍板）**：
  - **R053 分享按鈕位置**：本工具屬「純個人即時工具」，建議置於「？」說明頁頂端顯眼處、不加主頁按鍵。
  - **R037 `from=webApps` 清單來源辨識**：`sw.js` 目前僅辨識 `__launch=browser`/`installed`。
  - **R034 使用說明重點加粗**：`how`、`limits` 等說明段落目前為純文字，待確認是否改寫 18 語系加粗重點。
  - **頁首品牌字樣**：`.brand` 仍顯示舊名 `webStopwatch`，保留或與 `/stopwatch/`／18 語在地名對齊待拍板。

## v008 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v005 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 16 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v004，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「分圈碼錶」。Node 測試 15 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v004，沿用 https://peterkuo.github.io/webStopwatch/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-19，獨立專案 main，首版 v001，來自相鄰 webapp-kit。開始時讀 [AGENTS.md](../AGENTS.md)、共用庫、[README](../README.md) 和 [來源](RIGHTS.md)，確認工作區。本次黑底、碼表、兩鍵配置是產品需求與設計決策，未變更全域偏好、webTimer 或其他 App。

## 操作與結構

- 使用者要的是適合手機和平板的極簡實體碼表感，黑底、大字、方便長者閱讀與操作。這版選擇圓形秒刻度、白色分秒和較小的橘色百分秒，滿一小時才顯示小時。直向主鍵在右，橫向寬螢幕改為錶面右側上鍵。
- 橘鍵負責起停與繼續。另一鍵計時中記圈，暫停後才開啟歸零確認，預設焦點在取消。點最後一圈可以看每圈與累計，最新在上方。沒有響鈴、倒數或設定頁。
- index.html 和 style.css 控制版面，app.js 維護狀態、繪製原創刻度和處理按鍵。讀數依實際錶面寬度保留刻度間隙，避免拿 SVG 群組的零寬度計算縮放。顯示採等寬數字，轉動指標和時間不影響按鈕位置。
- 依裝置時鐘差值計算時間，畫面重繪頻率不參與累加。手動改時間會影響結果。webStopwatch.session 保存本次狀態和累計圈點，webStopwatch.language 保存語言。允許儲存時可從同來源還原。儲存受阻則提示保持開啟。沒有跨裝置同步。
- locales.js 含 18 語系。version.js 提供版號。sw.js 以 scope 區隔快取，一般分頁開啟或重載時自動查版，安裝版由問號手動更新。計時或暫停期間下載新版，重開才套用。區網 HTTP 可試用碼表與下載，網站離線快取與更新需 localhost 或 HTTPS。
- 執行指令見 README。更動內容後用 `node tools/offline.mjs` 產生 offline.html 並一起提交，下載檔名為 webStopwatch.html。此檔不含使用者資料、更新機制或統計，內含 MIT 全文。圖示由 tools/icons.mjs 產生。

## 驗證結果

- Node.js 24，`node --test tools/verify.mjs` 共 14 項通過。包含統計範圍、網站地圖、進位、跨小時、還原、分圈、儲存損壞、翻譯、安裝資產、更新和單檔一致性。
- Windows 無頭 Edge 159，`node tools/layout.cjs msedge` 通過。單檔斷網模擬 14 種視窗含 320×480、390×844、768×1024、800×1280、橫向與桌面。18 語系檢查按鍵穩定、讀數寬度、說明溢出。觸控模擬跨小時、記圈、取消和確認歸零。另用 CSS 模擬六組安全區尺寸，檢視直橫向截圖。
- Edge 另測有效網址語言、手選、重載、自動回退、阿拉伯文方向、Ctrl+S、模擬 Meta+S、點擊下載。三份檔案均與建置結果相同。獨立暫存資料夾以 file:// 在斷網環境計時、記圈、改語言、重載及查看 MIT 均通過。
- localhost 實測 Service Worker 斷網重載、無新版與失敗提示。隔離的本機伺服器模擬 v002，復線與開說明維持 v001，下載中斷保留原版，手動安裝後重開保留計時與分圈。此為首版時的本機模擬。
- 待實機驗證 iPhone、iPad 的 Safari 和 Android 手機、平板的 Chrome，以及各自主畫面模式。檢查直橫向、頂部模糊、工具列伸縮、觸感、鎖屏恢復與離線冷啟動。Mac ⌘S 尚未實測。各語系待母語校對。

## 共用清單與發布

- 已確認公開 [peterkuo/webStopwatch](https://github.com/peterkuo/webStopwatch)，origin 指向該庫，從 main 根目錄發布至 [正式站](https://peterkuo.github.io/webStopwatch/)，首次 v001。後續依明確指示執行 `node tools/publish.mjs`，比對 `git rev-parse HEAD`、`git ls-remote origin refs/heads/main` 和 Pages 部署提交，再驗收網站版本、操作與離線檔。
- 已登記共用 webApps.html「碼表」。本機已核對 v001，每次部署後刷新並比對 Local 與 Pages，不把清單及私人網路位址納入 Git。
- 首頁與 18 個語言網址由 index.html、site.js 和 sitemap.xml 對應。正式 [sitemap.xml](https://peterkuo.github.io/webStopwatch/sitemap.xml) 已回應 HTTP 200，共 19 個網址。

## v002 統計與搜尋設定

- 使用者已明確授權將本次設定存檔並發布 v002，沿用 webTimer 的 taione.goatcounter.com，路徑固定 /webStopwatch/，標題 webStopwatch。僅正式站連線且頁面可見時載入一次。透過官方 filter 和 url，保留停用和機器人判斷，移除查詢字串與來源頁。未修改 webTimer 或共用規則。
- 本機 Edge 模擬正式路徑，實際載入官方腳本，攔截統計請求未送出。起停、記圈和開啟說明後仍只有一筆，僅含 p、t、s、b、rnd。localhost 無統計。正式站請求和後台入帳待上線核驗。
- 內建瀏覽器待使用者登入。確認 Search Console 資源為 https://peterkuo.github.io/webStopwatch/，如需 HTML 標記，從該資源取得並放在 index.html 的 web:head 內。不能套用其他專案的驗證碼。依本次發布指示先發布已完成的統計設定，搜尋驗證仍待處理。發布前 14 項 Node 測試與 Edge 14 組視窗 × 18 語系、跨小時、記圈及歸零通過。

## v009 · 直接更名

- webStopwatch 移至 [stopwatch](https://peterkuo.github.io/stopwatch/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
