# stopwatch 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `stopwatch` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 打開即用、黑底大字、具實體碼表感與低誤觸的離線分圈碼表，讓手機、平板與桌面使用者（含長者）都能在單手或遠距離下安心計時。

### 🏛️ 不可動憲法原則
- 黑底大字、實體碼表感與低誤觸：維持兩顆大按鍵位置穩定，讀數分秒（白）與百分秒（橘）層次清楚；歸零只在暫停後開放並須確認（預設焦點在取消，且不允許點背景誤關）。
- 計時只依裝置時鐘差值（`Date.now()`）計算，畫面重繪頻率不參與累加；鎖屏或切 App 後自動補算。
- 裝置設計與驗收順序：iPhone → iPad → Android 手機 → Android 平板（同時兼顧桌面滑鼠與鍵盤）。
- 與 `webTimer` 嚴格獨立，禁止套用其 GitHub、統計或搜尋驗證設定；保留既有儲存鍵（`webStopwatch.session`、`webStopwatch.language`、`archive:webStopwatch:*`）。
- 離線單檔 `offline.html` 不含使用者資料、更新程式、外部 CDN 或統計，保留 MIT 全文與 R042 署名／公開清單連結。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- 2026-12-19：追求適合手機與平板的極簡實體碼表感，黑底、大字、方便長者閱讀與操作。
- 2026-12-25：維持主頁 80/20 極簡，純個人即時工具之分享按鈕置於「？」說明頁頂端；頁首 `.brand` 保留 `webStopwatch` 以免長譯名在窄螢幕衝突。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-25`｜計時準確度與系統時鐘｜碼表不是硬體石英震盪器，而是靠記錄起跑時的 `Date.now()` 與現在相減來補算；好處是鎖屏／切 App 回來完全不漏秒，代價是若使用者途中手動改系統時間或 NTP 跳變，讀數會跟著變｜若未來追求抗校時偏差，可在同次開啟內改用 `performance.now()` 輔以 `Date.now()` 跨重開對齊。
- `2026-12-25`｜雙快取與離線單檔邊界｜瀏覽器一般分頁與 `from=webApps` 入口會自動查版升級，主畫面安裝版則維持手動更新以防計時中被換版；`offline.html` 固定在下載當下版本，永不連網也不會自動更新｜代價是必須同時維護 `browser`／`manual` 雙快取與 `sw.js` 參數清洗邏輯。
- `2026-12-25`｜封存器對 `localStorage` 與重載語法的硬性限制｜`tools/history.mjs` 會自動將舊版封存檔改寫為 `archive:webStopwatch:<ver>:` 隔離鍵，並阻擋 `localStorage.clear()` 與 `tools/verify.mjs` 對 `offline.html` 禁用 `location.reload`｜因此錯誤逃生出口只能逐一 `removeItem` 兩把既定鍵，並以 `window.location.assign(window.location.href)` 重新載入。
- `2026-12-25`｜`localStorage` 並無雲端同步｜所有計時與語言只存在同瀏覽器同來源；無痕模式或配額滿時會切換至「無法儲存，請保持頁面開啟」臨時模式而不白屏｜跨裝置同步不在本工具範圍內。
- `2026-12-25`｜`<dialog>` top-layer 與動畫限制｜`showModal()` 開啟後，`body` 下的 `position:fixed` 元素會被壓在 `::backdrop` 下方，且對 `<dialog>` 加 `transform` 動畫會改變後代 `position:fixed` 的定位基準｜因此複製成功 Toast 放在 `<dialog id="info">` 內，對話框開啟僅用純 `opacity` 淡入。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-19`｜極簡雙鍵與圓形秒刻度錶面｜橘鍵負責起停與繼續，另一鍵計時中記圈、暫停後開啟歸零確認；滿 1 小時才顯示小時；點錶面最新一圈查看全部（最新在上）｜省略倒數、響鈴、設定頁以維持打開即用。
- `2026-12-20`｜雙快取隔離與 R037 清單入口優先（`v005`、`v012`）｜一般分頁與自 `webApps` 清單開啟（`from=webApps`）走 `browser` 自動查版快取，主畫面獨立安裝版維持 `manual` 手動更新；`sw.js` 與 `site.js` 處理後清除 `from`／`__launch` 參數，不改寫 `manual` 快取。
- `2026-12-20`｜歷史版本按需載入與快取補檔（`v006`–`v007`）｜`versions.js` 展開後才讀取 `history/index.json`，舊版加 CSP 與 `archive:webStopwatch:<ver>:` 隔離；`sw.js` 啟用時僅補缺 `versions.js` 而不升版。
- `2026-12-21`｜路徑更名至 `/stopwatch/` 與頁首品牌字樣（`v009`、`v012`）｜保留 Git 歷史、舊版封存與既有儲存鍵；分頁與主畫面名稱採 18 語在地名（`home-names.js`），頁首 `.brand` 維持精簡固定寬度 `webStopwatch`（`dir="ltr"`），避免他語長標題在 320px 頁首與 `vXXX by TaiOne` 衝突。
- `2026-12-25`｜R042 署名與目錄連結（`v011`）｜頁首以可選取純文字 `<span class="release" dir="ltr">` 顯示 `vXXX by TaiOne`（`#version` 僅含版號，`.credit` 色碼 `#8c8e94`）；「？」底部新增 `#moreApps` 另開分頁連至 `https://peterkuo.github.io/webApps/`（18 語系與無障礙提示）。
- `2026-12-25`｜R053 分享按鈕、R034 重點粗體與 R2 防禦性升級（`v012`–`v013`）｜`#share` 置於「？」頂端（原生 Web Share → 剪貼簿複製觸發不擠動版面的 1.8s 浮動 Toast → 可選取網址回退，只分享公開正式網址）；`how`／`limits` 以安全 DOM 解析 `**...**` 轉 `<strong>`；`webStopwatch.session` 帶 `schemaVersion: 1` 且安全遷移無版號舊資料；加入全域 `error`／`unhandledrejection` 自救出口、`og:*` 預覽卡、共用 CSS Design Tokens、`prefers-reduced-motion`、`?` 開說明與 GitHub Actions CI。

### 踩坑與解法（防重踩）
- 錶面讀數縮放異常｜曾以 SVG `<g>` 的零寬度計算縮放導致數字消失｜`fitReading()` 改以 `dial.clientWidth * .75` 依實際錶面寬度預留刻度間隙，搭配等寬數字防止抖動。
- `offline.html` 與封存器攔截 R042 連結｜`tools/verify.mjs` 與 `tools/history.mjs` 原本禁止所有 `href=`/`src=`｜改採精確匹配 `#moreApps` 連結後方執行違規屬性檢查，不放寬整體安全限制。
- `320px` 窄螢幕頁首寬度吃緊｜加入 `by TaiOne` 後易超出 `300px` 可用寬度｜在 `@media (max-width:360px)` 調整 `.brand` 為 `.875rem`、`gap:4px` 並保留 `.release` 單行不換行，不縮減 46px 觸控按鈕。
- GoatCounter 官方 `count.js` 會夾帶 `location.search`｜`site.js` 設 `no_onload:true`，於 `onload` 刪除 `q`/`r` 後手動送固定路徑 `/stopwatch/`，避免洩漏語言或私人參數。
- 停用副按鍵對比度偏低｜`#a4a5a9` 在 `#414246` 按鍵內圈約 4.13:1（略低於 WCAG AA 4.5:1）｜`v013` 提亮為 `#b6b8be`（≥ 5:1），兼顧沉穩停用感與清晰度。
- `dialog` 內 Toast 擠動版面與 `transform` 偏移｜舊版 `#shareStatus:not(:empty)` 出現時會推擠下方說明，且 `dialog[open]` 使用 `transform` 動畫會短暫偏移 `position:fixed`｜`v013` 改為 `<dialog id="info">` 內固定浮層 `.toast`（1.8s 淡出、零位移），對話框開啟改純 `opacity` 淡入。
- `site.js` VM 測試環境無 `URLSearchParams`｜`app.js` 與 `site.js` 讀取啟動參數時皆守衛 `typeof URLSearchParams === 'function'`，區網 HTTP 無 SW 則保持 `#update` 隱藏（R030）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
