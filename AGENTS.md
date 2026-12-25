# change-tray 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md`、`../webapp-kit/docs/TASTE.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區；預設嚴格隔離不讀其他專案。
- 版號採小寫 `v` 加至少三位整數（`version.js` 維持 `const RELEASE = 'v001';`）；Beta 期間於頁首版號旁顯示低調 `· Beta` 與純文字不可點 `by TaiOne`。
- 交付內容修改後執行 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`，並跑共用庫 `stability-lint.mjs` 與 `stability-smoke.mjs`。
- 公開收錄前須維持 `tools/directory-names.json` 完整 18 語系名稱，同步公開目錄優先走投遞箱 `node ../webapp-kit/tools/publish-app.mjs change-tray --publish --queue`。

## 本專案特有需求

- **美學與色彩例外**：本專案依 W2-A #26 定位採用「日系深色皮革零錢托盤（カルトン）」暗色高對比材質（`#1b1815` 深咖啡皮革、`#13100d` 絨布內槽、`#f5f0e6` 米白字、`#d6b16a` 黃銅強調色），並對齊 `TASTE.md`（零 emoji、等寬數字不抖動、單手好按）。
- **整數最小單位計算**：所有幣別金額一律以整數 minor units 運算，避免小數幣別（USD/EUR/HKD/自訂 2 位小數）浮點誤差。
- **隱私與分享二分（R053）**：屬於純個人即時工具，分享按鈕置於「？」說明頁頂端；交易、備鈔、實盤與自訂幣別僅存本機 `localStorage`（`change-tray.state`），絕不上傳或寫入網址。
