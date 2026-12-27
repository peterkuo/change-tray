# change-tray 接手紀錄

## 目標與使用情境
- **擺攤找零托盤（Change Tray）** `v002 · Beta`：日系深色皮革零錢托盤美學的市集／園遊會找零神器，主要服務單手操作手機或平板／筆電的攤主。
- 核心流程：輸入應收總額（內建觸控鍵盤或實體鍵盤）→ 點擊客人給的等比例台幣紙鈔／硬幣 → 托盤高對比視覺化亮出找零組成 → 一鍵「完成結帳」累計 → 「盤點」分頁填寫開攤備鈔、核對理論與實盤差額並一鍵複製盤點明細。

## 施工前查核與適用條件
- 查核日期：2026-12-25，完整閱讀 `../webapp-kit/AGENTS.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`。
- 裝置優先：全裝置支援，行動端單手直握優化（390×844 一屏完成操作），桌面端（1280×800）左右雙區並排顯示皮革托盤與輸入區。
- R053 分享歸類：純個人即時工具，分享按鈕位於「？」說明頁頂端。
- 多份安裝／Siri 捷徑：未提供 Siri 捷徑；本工具已含 `manifest.webmanifest` 支援加入主畫面獨立開啟。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `currencies.js` / `locales.js`：零建置、零外部 CDN 純靜態架構。
- `localStorage` 鍵：`change-tray.language`（語言偏好）、`change-tray.state`（`schemaVersion: 1`，含幣別、自訂面額、停用清單、提示偏好、當前單筆、各幣別交易紀錄、開攤備鈔與實盤數），全面包覆 `try/catch` 並附全域錯誤自救橫幅。
- 版號：`version.js` 固定 `const RELEASE = 'v002';`，頁首顯示 `v002 · Beta by TaiOne`（純文字可選取、不可點擊）。
- 快取隔離：沿用 `webapp-kit` 雙軌 `sw.js`（瀏覽器自動查版 vs 主畫面安裝版手動檢查更新），已納入 `./currencies.js`。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/offline.mjs` 產生，內嵌 `style.css`、`version.js`、`locales.js`、`currencies.js`、`app.js` 與完整 MIT `LICENSE`，保留 `#feedback` 與 `#directoryLink`，不含 `sw.js` / `site.js` / `versions.js` / `download.js`。
- 圖示：`tools/icons.mjs` 原創程式生成（180 / 192 / 512 PNG）。
- 授權與統計：見 `docs/RIGHTS.md`；GoatCounter 僅限 `https://peterkuo.github.io/change-tray/` 及其 `index.html`。

## 預覽編號與歷史版本
- 本輪版本：`v002 · Beta`（2026-12-26 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 全量修繕）。
- 修繕摘要：
  1. **找零演算法升級**：`currencies.js` `calculateChange()` 由純貪婪改為帶 GCD 壓縮與大額預縮之有界 DP（最小件數優先、平手大面額優先、不可湊整時餘額最小），解決 USD/EUR/HKD 停用零錢時誤報無法湊整問題。
  2. **小數幣別自然輸入**：`decimals === 2` 幣別於 `#keypad` 底列顯示 `.` 鍵並支援實體鍵盤 `.`，直覺輸入元角分（`5` → `$5.00`、`12.5` → `$12.50`），不再盲打分位；同步修補桌面鍵盤未收足時按 `Enter` 誤觸焦點鍵風險。
  3. **盤點防呆與舊面額保護**：`computeLedgerSummary()` 實盤留空改為未盤點（`actual: null, diff: null`，顯示 `待盤點 N 項` 與 `—`），不再默默假裝平帳；新增「全填應有數」主動帶入鈕、統一備鈔與實盤監聽 `input` 即時更新，並於修改自訂幣別面額後保留舊帳面額列（`legacy` 標記）。
  4. **單手首屏與減法整合**：手機端（`< 860px`）重排 `.action-bar` 至最底緣拇指區並將清除鈕置最左防誤觸、`#receivedStrip` 空態折疊、多面額幣別（USD/EUR/HKD）單列橫滑保首屏；`#roundUpTip` 改為一鍵補收按鈕、`#disabledNotice` 改為直開幣別庫存按鈕；移除跨幣別重複的 `#prefHide500`、將 `#language` 收進「？」偏好區、`#toast` 補齊 `popover="manual"`（R098）與 44px 熱區（R100）。
- `history/index.json` 為空陣列 `[]`（尚無更舊封存）。

## 共用測試清單與 GitHub 公開目錄狀態
- `tools/directory-names.json` 已填妥完整 18 語系自然名稱，通過 `validateDirectoryNames`。
- Local 測試清單（`webapp-kit/webApps.html`）：已登記 `change-tray`（「擺攤找零托盤」）。
- GitHub 儲存庫／Pages 正式網址：`https://github.com/peterkuo/change-tray` / `https://peterkuo.github.io/change-tray/`（**暫緩待續**：首版 `v001 · Beta` 本機已提交 `c5fc59f`，建倉前遭遇工作區共用 `gh-throttle` `createRepository` 二次限流冷卻至 `2026-12-25T09:08:29.923Z` / `17:08:29+08:00`，冷卻解除後自動續跑建倉、推送、Pages 啟用與投遞箱入列）。
- 公開目錄（`webApps`）同步狀態：待 GitHub Pages 上線後以 `publish-app.mjs change-tray --sync --queue`（或 `directory-queue.mjs enqueue`）投遞佇列。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、實機待測項目
- `node tools/offline.mjs`：已重建 `v002` 單檔離線版 `offline.html`。
- `node --test tools/verify.mjs`：**24/24 PASS**（含新增 USD/EUR/HKD 非貪婪找零反例、小數幣別輸入解析、盤點留空不假平帳與自訂幣別舊面額保留測試，以及 18 語系全量補齊檢查）。
- `node ../webapp-kit/tools/stability-lint.mjs change-tray --strict`：**PASS（0 error, 0 warn）**（含 R098 Top Layer Toast）。
- `node ../webapp-kit/tools/stability-smoke.mjs change-tray`：**PASS（5/5 gates）**。
- 實機待測：iPhone Safari / 主畫面獨立開啟、Android Chrome 安裝與觸控手感、實機螢幕安全區邊緣間距。

## 已知限制與下一步
- 目前為 `v001 · Beta` 試作版，本機 Git（`main`）已完成提交且工作區乾淨；待 `gh-throttle` 冷卻於 `2026-12-25 17:08:29+08:00` 結束後執行建倉、推送、啟用 Pages、線上煙霧驗收、投遞 `webApps` 佇列與更新收尾狀態為 `done`。
- 日後轉正式版前須依規範通過 5 角色黑盒假人驗貨（Persona QA），再移除 `· Beta` 標記。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
