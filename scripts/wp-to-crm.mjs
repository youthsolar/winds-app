// 2026-12-22 搬離 WP（文章）：把 WP 的文章（含草稿）抄一份到找風 CRM。只讀 WP，不改 WP 任何東西。
// 在 GitHub Actions（posts-to-crm.yml）跑：讀 WP 的方式跟 src/wp-blog-loader.ts 一樣（帳號＋應用程式密碼），
// 送 CRM 用 GitHub OIDC 身分（不用密鑰；CRM 只收 youthsolar/winds-app 的 main）。
// CRM 那邊：沒變的略過、在 CRM 改過的不蓋掉、wp-content 的圖搬到 cdn.winds.tw。可以重跑。
const site = process.env.WP_SITE, user = process.env.WP_USER, pass = process.env.WP_APP_PASSWORD;
const crm = process.env.CRM_SITE || 'https://crm.winds.tw';
const dry = process.env.DRY_RUN === '1';
if (!site || !user || !pass) throw new Error('需要 WP_SITE／WP_USER／WP_APP_PASSWORD');
const headers = { Authorization: 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64'), 'User-Agent': 'winds-build/1.0' };
const get = async (path) => {
  const r = await fetch(site + '/wp-json' + path, { headers });
  if (!r.ok) throw new Error(`WP ${path} → ${r.status}`);
  return { data: await r.json(), pages: Number(r.headers.get('X-WP-TotalPages') || '1') };
};
const all = async (path) => {
  const first = await get(`${path}&per_page=100&page=1`);
  let items = first.data;
  for (let p = 2; p <= first.pages; p++) items = items.concat((await get(`${path}&per_page=100&page=${p}`)).data);
  return items;
};
const decode = (s) => String(s).replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));

const cats = new Map((await all('/wp/v2/categories?_fields=id,name')).map((c) => [c.id, decode(c.name)]));
const posts = await all('/wp/v2/posts?context=edit&status=publish,draft,pending,private&_fields=id,slug,status,date_gmt,modified_gmt,title,excerpt,content,categories,meta');
for (const p of posts) {
  p.category_name = (p.categories || []).map((c) => cats.get(c)).find((n) => n && n !== 'Uncategorized') || null;
  // 表情符號在 GoDaddy 資料庫存成 &#x…; 實體，跟建站時一樣還原
  if (p.content?.rendered) p.content.rendered = String(p.content.rendered).replace(/&#x(1[0-9a-f]{4});/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  delete p.categories;
}
const byStatus = posts.reduce((m, p) => ((m[p.status] = (m[p.status] || 0) + 1), m), {});
console.log(`WP 文章 ${posts.length} 篇：`, JSON.stringify(byStatus));
if (dry) { console.log('DRY_RUN=1：只數，不送 CRM'); process.exit(0); }

async function oidc() {
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) throw new Error('拿不到 GitHub OIDC（workflow 要 permissions: id-token: write）');
  const r = await fetch(u + '&audience=winds-crm', { headers: { Authorization: 'bearer ' + t } });
  if (!r.ok) throw new Error('OIDC → ' + r.status);
  return (await r.json()).value;
}
const sum = { added: 0, updated: 0, same: 0, kept: 0, bad: 0, img: 0, imgFail: 0 };
const notes = [];
for (let i = 0; i < posts.length; i += 15) {
  const batch = posts.slice(i, i + 15);
  const token = await oidc();  // 每批重拿，避免長時間跑到過期
  const r = await fetch(crm + '/internal/posts-import', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(batch) });
  const text = await r.text();
  if (!r.ok) throw new Error(`CRM 匯入第 ${i + 1}–${i + batch.length} 篇失敗：${r.status} ${text.slice(0, 300)}`);
  const j = JSON.parse(text);
  for (const k of Object.keys(sum)) sum[k] += j[k] || 0;
  for (const it of j.items || []) notes.push(it.join('：'));
}
console.log('CRM 匯入結果：', JSON.stringify(sum));
if (notes.length) console.log(notes.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) {
  const fs = await import('node:fs');
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### WP → CRM 文章\n- WP：${posts.length} 篇 ${JSON.stringify(byStatus)}\n- 新增 ${sum.added}、更新 ${sum.updated}、沒變 ${sum.same}、CRM 改過沒蓋 ${sum.kept}、略過 ${sum.bad}\n- 搬圖 ${sum.img}（失敗 ${sum.imgFail}）\n`);
}
