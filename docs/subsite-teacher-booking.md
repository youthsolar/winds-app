# 子站老師預約卡：子站怎麼接（2026-12-19）

老師的要求：五個子站（好宅、好愛、好食、好酒、好美）結果頁下面放同一張「推薦老師卡」，樣式跟 DS 對齊、明暗兩版；
按「預約」要**留在子站完成預約**，不要跳到 winds.tw 主站；預約資料還是進主站的 Amelia，由主站負責接起。

## 分工

| 哪裡 | 做什麼 |
|---|---|
| 子站（ai-divination `decision-worker/src/teacher-card.ts`，五站共用一份） | 老師卡 `teacherCard(site)`；按「預約」開同網域的 `/teacher-booking?t=<老師>` |
| 子站 `/teacher-booking` | 子站自己的頁面（子站選單、頁尾、網址都不變），中間嵌主站預約視窗 |
| 主站（本 repo `src/pages/booking.astro`） | `?embed=<站>` 時只留預約視窗：選地點→項目→時間→資料→確認，送單走 api.winds.tw `/sb-book`（Amelia＋綠界），跟主站預約同一條 |
| 後端（ai-divination `cloudflare-worker/src/sb.ts`） | 付款網址帶 `?back=<站>` 時，綠界付完送回 `https://<站>.winds.tw/teacher-booking?paid=<單號>` |

## 流程

1. 子站結果頁放 `${teacherCard('home')}`（CSS 用 `TEACHER_CARD_CSS`）。
2. 客人按某位老師的「預約」→ `https://home.winds.tw/teacher-booking?t=qianlan`。
3. 頁中 iframe：`https://winds.tw/booking/?book=30&embed=home&utm_…`。主站視窗用 postMessage 跟子站頁講話（只送給 `https://<站>.winds.tw`；子站只收 `https://winds.tw` 來的）：
   - `height`：視窗高度變了，子站把 iframe 調成一樣高（不會有框內捲軸）。
   - `close`：客人按 ✕，子站回上一頁。
   - `pay`：付訂金。綠界的銀行驗證頁不能放在框裡，所以由子站整頁前往 `https://api.winds.tw/pay-booking/BK…?back=home`（子站只放行這個網址）。
4. 綠界付完 → `https://home.winds.tw/teacher-booking?paid=BK…`，框內顯示「已收到訂金，預約完成／還在確認／沒有完成」。

## 要改推薦哪幾位老師

改 `decision-worker/src/teacher-card.ts` 的 `SITE_PICKS`。老師名單（`TEACHERS` 的 `id`＝主站預約系統老師編號，同 `api.winds.tw/sb-providers`）有異動時一起改。

## 上線順序

1. 主站（winds-app）先部署：`/booking/?embed=` 才存在。
2. 再部署 divination-worker（`?back=` 送回子站）。
3. 最後部署 decision-worker（老師卡改連子站 `/teacher-booking`）。
順序反過來的話，客人會看到空的預約框或付完回到 LINE 預約頁。
