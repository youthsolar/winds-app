// 2026-12-26 每小時自動重建（rebuild-from-wp.yml 的排程）用：算一個「文章指紋」，文章沒變就不重建。
// 只讀，不改 WP／CRM 任何東西。讀的範圍跟 src/wp-blog-loader.ts 一樣：
//   預設（2026-12-27 起）→ crm.winds.tw/pub/posts.json 整份內容
//   WINDS_BLOG_SOURCE=wp → WP 的文章（已發布＋草稿）每篇的 id／slug／狀態／發佈時間／最後修改時間，加上分類名稱
// 指紋寫進 GITHUB_OUTPUT 的 fp=，也印在 log。讀不到就失敗（不要把「讀不到」當成「沒變」）。
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';

const source = process.env.WINDS_BLOG_SOURCE === 'wp' ? 'wp' : 'crm';  // 2026-12-27 起預設 CRM
const sha = (s) => createHash('sha256').update(s).digest('hex');

async function withRetry(fn) {
  let err;
  for (let i = 0; i < 3; i++) {
    try { return await fn(); } catch (e) { err = e; await new Promise((r) => setTimeout(r, 10_000 * (i + 1))); }
  }
  throw err;
}

async function wpFingerprint() {
  const site = process.env.WP_SITE, user = process.env.WP_USER, pass = process.env.WP_APP_PASSWORD;
  if (!site || !user || !pass) throw new Error('需要 WP_SITE／WP_USER／WP_APP_PASSWORD');
  const headers = { Authorization: 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64'), 'User-Agent': 'winds-build/1.0' };
  const get = async (path) => {
    const r = await fetch(site + '/wp-json' + path, { headers, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`WP ${path} → ${r.status}`);
    return { data: await r.json(), pages: Number(r.headers.get('X-WP-TotalPages') || '1') };
  };
  const all = async (path) => {
    const first = await get(`${path}&per_page=100&page=1`);
    let items = first.data;
    for (let p = 2; p <= first.pages; p++) items = items.concat((await get(`${path}&per_page=100&page=${p}`)).data);
    return items;
  };
  const posts = await all('/wp/v2/posts?context=edit&status=publish,draft&_fields=id,slug,status,date_gmt,modified_gmt');
  const cats = await all('/wp/v2/categories?_fields=id,name');
  if (!posts.length) throw new Error('WP 回 0 篇文章');
  const rows = posts.map((p) => [p.id, p.slug, p.status, p.date_gmt, p.modified_gmt].join('|')).sort();
  const catRows = cats.map((c) => `${c.id}|${c.name}`).sort();
  console.log(`WP 文章 ${posts.length} 篇、分類 ${cats.length} 個`);
  return sha(rows.join('\n') + '\n--\n' + catRows.join('\n'));
}

async function crmFingerprint() {
  const base = process.env.CRM_SITE || 'https://crm.winds.tw';
  const r = await fetch(base + '/pub/posts.json', { headers: { 'User-Agent': 'winds-build/1.0' }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`CRM /pub/posts.json → ${r.status}`);
  const body = await r.text();
  console.log(`CRM posts.json ${body.length} bytes`);
  return sha(body);
}

const fp = await withRetry(source === 'crm' ? crmFingerprint : wpFingerprint);
const out = `${source}-${fp.slice(0, 32)}`;
console.log(`文章指紋：${out}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `fp=${out}\n`);
