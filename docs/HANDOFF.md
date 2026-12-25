# change-tray 接手紀錄

## 目標與使用情境
- **擺攤找零托盤（Change Tray）** `v001 · Beta`：日系深色皮革零錢托盤美學的市集／園遊會找零神器，主要服務單手操作手機或平板／筆電的攤主。
- 核心流程：輸入應收總額（內建觸控鍵盤或實體鍵盤）→ 點擊客人給的等比例台幣紙鈔／硬幣 → 托盤高對比視覺化亮出找零組成 → 一鍵「完成結帳」累計 → 「盤點」分頁填寫開攤備鈔、核對理論與實盤差額並一鍵複製盤點明細。

## 施工前查核與適用條件
- 查核日期：2026-12-25，完整閱讀 `../webapp-kit/AGENTS.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`。
- 裝置優先：全裝置支援，行動端單手直握優化（390×844 一屏完成操作），桌面端（1280×800）左右雙區並排顯示皮革托盤與輸入區。
- R053 分享歸類：純個人即時工具，分享按鈕位於「？」說明頁頂端。
- 多份安裝／Siri 捷徑：未提供 Siri 捷徑；本工具已含 `manifest.webmanifest` 支援加入主畫面獨立開啟。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `currencies.js` / `locales.js`：零建置、零外部 CDN 純靜態架構。
- `localStorage` 鍵：`change-tray.language`（語言偏好）、`change-tray.state`（`schemaVersion: 1`，含幣別、自訂面額、停用清單、提示偏好、當前單筆、各幣別交易紀錄、開攤備鈔與實盤數），全面包覆 `try/catch` 並附全域錯誤自救橫幅。
- 版號：`version.js` 固定 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`（純文字可選取、不可點擊）。
- 快取隔離：沿用 `webapp-kit` 雙軌 `sw.js`（瀏覽器自動查版 vs 主畫面安裝版手動檢查更新），已納入 `./currencies.js`。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/offline.mjs` 產生，內嵌 `style.css`、`version.js`、`locales.js`、`currencies.js`、`app.js` 與完整 MIT `LICENSE`，保留 `#feedback` 與 `#directoryLink`，不含 `sw.js` / `site.js` / `versions.js` / `download.js`。
- 圖示：`tools/icons.mjs` 原創程式生成（180 / 192 / 512 PNG）。
- 授權與統計：見 `docs/RIGHTS.md`；GoatCounter 僅限 `https://peterkuo.github.io/change-tray/` 及其 `index.html`。

## 預覽編號與歷史版本
- 本輪版本：`v001 · Beta`（首版發布）。
- `history/index.json` 為空陣列 `[]`（首版無更舊發布）。

## 共用測試清單與 GitHub 公開目錄狀態
- `tools/directory-names.json` 已填妥完整 18 語系自然名稱，通過 `validateDirectoryNames`。
- 公開目錄（`webApps`）同步狀態：依授權走投遞箱 `directory-queue` 排隊（待發布步驟完成後更新結果於此）。
- GitHub 儲存庫／Pages 正式網址：`https://github.com/peterkuo/change-tray` / `https://peterkuo.github.io/change-tray/`（待推送後回填實測結果）。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、實機待測項目
- 待本輪執行 `verify.mjs`、`stability-lint.mjs`、`stability-smoke.mjs` 與無頭瀏覽器互動驗證後更新。
- 實機待測：iPhone Safari / 主畫面獨立開啟、Android Chrome 安裝與觸控手感、實機震動／螢幕安全區邊緣間距。

## 已知限制與下一步
- 目前為 `v001 · Beta` 試作版；日後轉正式版前須依規範通過 5 角色黑盒假人驗貨（Persona QA），再移除 `· Beta` 標記。
- 日後可評估增加「交易紀錄單筆刪除」或「CSV 匯出盤點表」等進階需求（視實戰擺攤回饋決定）。
