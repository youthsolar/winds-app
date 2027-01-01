# 給每一個在這個 repo 做事的人（和 Claude）

- **要客人填資料的表單：姓、名一定分兩格**，用 `src/components/NameFields.astro`；前端畫的用 `public/assets/member-name.js` 的 `ZFName.html()`，送出前用 `ZFName.read()`。送給後端的是 `last_name`、`first_name`。
- 其他欄位（手機、信箱、生日、時辰、性別）的格式和存法：`ai-divination` 的 `docs/member-fields.md`，六站、LINE、APP、CRM 都照那一張。
- `npm run build` 會先跑 `scripts/forms/check.mjs`，姓名又放成一格就停下來。
