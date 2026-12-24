# stopwatch 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔只記錄 `stopwatch` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 黑底大字、實體碼表感與低誤觸：維持兩顆大按鍵位置穩定，讀數分秒（白）與百分秒（橘）層次清楚；歸零只在暫停後開放並須確認（預設焦點在取消）。
- 計時只依裝置時鐘差值（`Date.now()`）計算，畫面重繪頻率不參與累加；鎖屏或切 App 後自動補算。
- 裝置設計與驗收順序：iPhone → iPad → Android 手機 → Android 平板（同時兼顧桌面滑鼠與鍵盤）。
- 與 `webTimer` 嚴格獨立，禁止套用其 GitHub、統計或搜尋驗證設定；保留既有儲存鍵（`webStopwatch.session`、`webStopwatch.language`、`archive:webStopwatch:*`）。
- 離線單檔 `offline.html` 不含使用者資料、更新程式或統計，保留 MIT 全文與 R042 署名／公開清單連結。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）

- `2026-12-19`｜極簡雙鍵與圓形秒刻度錶面｜橘鍵負責起停與繼續，另一鍵計時中記圈、暫停後開啟歸零確認；滿 1 小時才顯示小時；點錶面最新一圈查看全部（最新在上）｜省略倒數、響鈴、設定頁以維持打開即用。
- `2026-12-20`｜雙快取隔離與 R037 清單入口優先（`v005`、`v012`）｜一般分頁與自 `webApps` 清單開啟（`from=webApps`）走 `browser` 自動查版快取，主畫面獨立安裝版維持 `manual` 手動更新；`sw.js` 與 `site.js` 處理後清除 `from`／`__launch` 參數，不改寫 `manual` 快取。
- `2026-12-20`｜歷史版本按需載入與快取補檔（`v006`–`v007`）｜`versions.js` 展開後才讀取 `history/index.json`，舊版加 CSP 與 `archive:webStopwatch:<ver>:` 隔離；`sw.js` 啟用時僅補缺 `versions.js` 而不升版。
- `2026-12-21`｜路徑更名至 `/stopwatch/` 與頁首品牌字樣（`v009`、`v012`）｜保留 Git 歷史、舊版封存與既有儲存鍵；分頁與主畫面名稱採 18 語在地名（`home-names.js`），頁首 `.brand` 維持精簡固定寬度 `webStopwatch`（`dir="ltr"`），避免 20+ 字元他語長標題在 320px 頁首與 `vXXX by TaiOne` 衝突。
- `2026-12-25`｜R042 署名與目錄連結（`v011`）｜頁首以可選取純文字 `<span class="release" dir="ltr">` 顯示 `vXXX by TaiOne`（`#version` 僅含版號，`.credit` 色碼 `#8c8e94`）；「？」底部新增 `#moreApps` 另開分頁連至 `https://peterkuo.github.io/webApps/`（18 語系與無障礙提示）。
- `2026-12-25`｜R053 分享按鈕與 R034 說明重點粗體（`v012`）｜本工具屬純個人即時工具，將 `#share` 置於「？」說明頁頂端（原生 Web Share → 剪貼簿複製 → 可選取網址回退，只分享公開正式網址），不增加主頁按鈕；`how`／`limits` 以安全 DOM 解析 `**...**` 轉 `<strong>`（零 `innerHTML`）。

### 踩坑與解法（防重踩）

- 錶面讀數縮放異常｜曾以 SVG `<g>` 的零寬度計算縮放導致數字消失｜`fitReading()` 改以 `dial.clientWidth * .75` 依實際錶面寬度預留刻度間隙，搭配等寬數字防止抖動。
- `offline.html` 與封存器攔截 R042 連結｜`tools/verify.mjs` 與 `tools/history.mjs` 原本禁止所有 `href=`/`src=`｜改採精確匹配 `#moreApps` 連結後方執行違規屬性檢查，不放寬整體安全限制。
- `320px` 窄螢幕頁首寬度吃緊｜加入 `by TaiOne` 後易超出 `300px` 可用寬度｜在 `@media (max-width:360px)` 調整 `.brand` 為 `.875rem`、`gap:4px` 並保留 `.release` 單行不換行，不縮減 46px 觸控按鈕。
- GoatCounter 官方 `count.js` 會夾帶 `location.search`｜`site.js` 設 `no_onload:true`，於 `onload` 刪除 `q`/`r` 後手動送固定路徑 `/stopwatch/`，避免洩漏語言或私人參數。
- `site.js` VM 測試環境無 `URLSearchParams`｜`site.js` 讀取啟動參數時須守衛 `typeof URLSearchParams === 'function'`，維持防禦性相容。
- 區網 HTTP 無 Service Worker｜`site.js` 守衛 `'serviceWorker' in navigator`，無 SW 時保持 `#update` 隱藏並沿用一般更新說明（R030）。

## 📥 第三層：近期討論收件區（待壓縮）

（目前無）
