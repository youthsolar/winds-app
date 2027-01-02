// 建置前檢查：從子站按進來的登入頁——哪一站、返回鍵只回自己的網址、不繞圈、小字看得清楚。
// 也可以單獨跑：node --test scripts/login/check.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(fileURLToPath(import.meta.url), '../../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
await import('../../public/assets/login-site.js');
const L = globalThis.ZFLoginSite, KEYS = ['love', 'home', 'food', 'wine', 'beauty'];
const NOW = 1_800_000_000_000, ORIGIN = 'https://winds.tw';
const pick = (url, store = {}) => { const u = new URL(url, ORIGIN); return L.pick({ pathname: u.pathname, search: u.search, origin: ORIGIN }, (k) => (store[k] === undefined ? null : JSON.stringify(store[k])), NOW); };
const tx = (o) => ({ winds_sub_sso: { s: 'x'.repeat(24), t: NOW - 1000, lg: 1, ...o } });
const SUB = '/login/?return=%2Fsso%2Fsub';

test('五站的站名、網址跟 site-footer.json 一樣，一站都不少', () => {
  const foot = Object.fromEntries(JSON.parse(read('public/site-footer.json')).columns.flatMap((c) => c.links).map((l) => [l.href, l.label]));
  assert.deepEqual(Object.keys(L.SITES), KEYS);
  for (const k of KEYS) { assert.equal(foot[`https://${k}.winds.tw/`], L.SITES[k].title); assert.equal('找風問' + L.SITES[k].name, L.SITES[k].title); assert.ok(L.SITES[k].say.length <= 16); }
});

test('哪一站：網址的 site 優先，沒有就看 10 分鐘內的交易', () => {
  for (const k of KEYS) { assert.equal(pick(`${SUB}&site=${k}`).key, k); assert.equal(pick(SUB, tx({ site: k })).key, k); assert.equal(pick(`/sso/sub?site=${k}&s=abc`).key, k); }
  assert.equal(pick(`${SUB}&site=food`, tx({ site: 'love', from: '/recs' })).back, 'https://food.winds.tw/');   // 另一個分頁的交易不拿來用
  assert.equal(pick('/auth/line-start?return=%2Fsso%2Fsub', tx({ site: 'wine' })).key, 'wine');
  assert.equal(pick('/auth/line-callback?code=1&state=S1', { ...tx({ site: 'wine' }), 'winds_line_txn:S1': { ret: '/sso/sub' } }).key, 'wine');
  assert.equal(pick('/auth/facebook-callback?code=1&state=S1', { ...tx({ site: 'home' }), 'winds_fb_txn:S1': { ret: '/sso/sub' } }).key, 'home');
});

test('主站、LINE、商城、APP、亂寫的：都當主站，不換樣子', () => {
  for (const u of ['/login/', '/login/?return=%2Fhistory', '/login/?return=%2Fsso%2Fwp&sso=1', '/login/?site=food', '/login/?return=%2Fhistory&site=food',
    `${SUB}&site=app`, `${SUB}&site=evil`, `${SUB}&site=constructor`, `${SUB}&site=__proto__`, `${SUB}&site=FOOD`, '/login/?return=https%3A%2F%2Fevil.com%2Fsso%2Fsub&site=food', '/login/?return=%2F%2Fevil.com%2Fsso%2Fsub&site=food',
    '/auth/line-callback?state=S1']) assert.equal(pick(u), null, u);
  assert.equal(pick('/login/?return=%2Fhistory', tx({ site: 'food' })), null);   // 之前從好食來過，這次是主站的登入
  assert.equal(pick(SUB, tx({ site: 'app' })), null);
  assert.equal(pick(SUB, { winds_sub_sso: { site: 'food', t: NOW - 11 * 60 * 1000 } }), null);   // 過期
  assert.equal(pick('/auth/line-callback?state=S1', { ...tx({ site: 'food' }), 'winds_line_txn:S1': { ret: '/history' } }), null);
});

test('返回鍵：只回那一站自己的網址，其他一律回那一站首頁', () => {
  const ok = { '/': '/', '/cook?cat=%E6%B9%AF': '/cook?cat=%E6%B9%AF', 'https://food.winds.tw/c/abc': '/c/abc', 'HTTPS://FOOD.WINDS.TW/cook': '/cook', '/cook#x': '/cook' };
  for (const [raw, want] of Object.entries(ok)) assert.equal(L.backUrl(raw, 'food'), 'https://food.winds.tw' + want, raw);
  for (const raw of ['', null, undefined, 42, '//evil.com', '///evil.com', '/\\evil.com', '\\\\evil.com', 'https:\\\\evil.com', 'https:/evil.com', 'https:evil.com', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x',
    'https://evil.com', 'http://food.winds.tw/cook', 'https://winds.tw.evil.com/', 'https://food.winds.tw.evil.com/', 'https://evilwinds.tw/', 'https://evil.winds.tw/', 'https://food.winds.tw@evil.com/', 'https://a:b@food.winds.tw/cook', 'https://a@food.winds.tw/cook',
    'https://food.winds.tw:8443/cook', 'https://food.winds.tw./cook', 'https://winds.tw%2eevil.com/', 'https://food.winds.tw%2f@evil.com/', '%2F%2Fevil.com', '/%2F%2Fevil.com', '/%5Cevil.com', '/%5cevil.com', '/%252F%252Fevil.com', '/.//evil.com', 'https://food.winds.tw//evil.com', '/%09/evil.com', '/\n/evil.com', '/a b', '/%E0%A4%A',
    'https://winds.tw/booking', 'https://love.winds.tw/', 'cook', '/' + 'a'.repeat(600)]) assert.equal(L.backUrl(raw, 'food'), 'https://food.winds.tw/', String(raw));
  assert.equal(L.ours('https://winds.tw/x').hostname, 'winds.tw');
  for (const k of KEYS) assert.equal(L.ours(`https://${k}.winds.tw/`).hostname, `${k}.winds.tw`);
  for (const h of ['wp', 'crm', 'api', 'constructor']) assert.equal(L.ours(`https://${h}.winds.tw/`), null, h);
});

test('返回鍵不指向要登入的頁（不然馬上又被帶回來）', () => {
  for (const p of ['/ask', '/ask/', '/ASK', '/%61sk', '/x/../ask', '/week', '/cards', '/cards/12', '/portrait', '/join', '/me', '/recs', '/u/3', '/chats', '/chat?listing=3', '/chat/9', '/agent/new', '/agent/edit/3', '/login?next=%2Fask', '/auth/winds', '/admin'])
    for (const k of KEYS) assert.equal(L.backUrl(p, k), `https://${k}.winds.tw/`, p);
  for (const p of ['/rent/12', '/my', '/agent?as=owner', '/try?mode=hair', '/colors', '/places', '/askme']) assert.equal(L.backUrl(p, 'home'), 'https://home.winds.tw' + p);
  assert.equal(pick(`${SUB}&site=home`, tx({ site: 'home', from: '/rent/12' })).back, 'https://home.winds.tw/rent/12');
});

/* 放進假的瀏覽器跑一次：第一眼就掛好顏色，字也換好；主站什麼都不動 */
function open(url, store = {}) {
  const el = () => ({ textContent: '', hidden: true, kids: [], setAttribute(k, v) { this[k] = v; }, appendChild(c) { this.kids.push(c); }, querySelector() { return this.span || null; } });
  const logo = el(), back = Object.assign(el(), { span: el() }), h1 = el(), sub = el(), html = {}, u = new URL(url, ORIGIN);
  const document = { title: '登入 · 找風問幸福', documentElement: { setAttribute: (k, v) => { html[k] = v; } }, createElement: el, getElementById: (i) => (i === 'lgBack' ? back : null), querySelector: (s) => ({ '.zf-nav .zf-logo': logo, '.lg-h1': h1, '.lg-sub': sub }[s]) };
  const window = { document, location: u, localStorage: { getItem: (k) => (store[k] ? JSON.stringify(store[k]) : null) } };
  vm.runInNewContext(read('public/assets/login-site.js'), { window, URL, URLSearchParams, Date: { now: () => NOW }, decodeURIComponent });
  window.ZFLoginSite.paint();
  return { html, logo, back, h1, sub, title: document.title };
}
test('畫面：好食來的換成好食；主站來的一個字都不變', () => {
  const f = open(`${SUB}&site=food`);
  assert.deepEqual([f.html['data-site'], f.title, f.logo.href, f.logo.kids[0].textContent, f.back.href, f.back.hidden, f.back.span.textContent, f.h1.textContent, f.sub.textContent],
    ['food', '登入 · 找風問好食', 'https://food.winds.tw/', '找風問好食', 'https://food.winds.tw/', false, '回好食', '登入找風問好食', '登入後就能抽食卡']);
  const m = open('/login/?return=%2Fhistory');
  assert.deepEqual([m.html['data-site'], m.title, m.logo.href, m.logo.kids.length, m.back.hidden, m.h1.textContent, m.sub.textContent], [undefined, '登入 · 找風問幸福', undefined, 0, true, '', '']);
});

test('五站淺色、深色的小字對比都有 4.5:1', () => {
  const vars = (b) => Object.fromEntries([...b.matchAll(/(--[\w-]+):([^;}]+)/g)].map((m) => [m[1], m[2]]));
  const css = read('src/styles/site-themes.css'), ds = read('public/assets/zf-ds.css');
  const block = (src, sel) => vars(src.slice(src.indexOf(sel + '{') + sel.length + 1).split('}')[0]);
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  for (const k of KEYS) for (const dark of [false, true]) {
    const v = { ...block(ds, ':root'), ...(dark ? block(ds, '[data-theme="dark"]') : {}), ...block(css, `html[data-site=${k}]`), ...(dark ? block(css, `html[data-site=${k}][data-theme="dark"]`) : {}) };
    const hex = (n) => { let x = v[n]; while (/^var\(/.test(x)) x = v[/--[\w-]+/.exec(x)[0]]; return x; };
    const ratio = (a, b) => { const [hi, lo] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
    // 返回鍵、站名、條款連結／條款字／副標、正在前往 Google／打不開 Google 的說明
    for (const [a, b] of [['--accent-press', '--surface-page'], ['--text-muted', '--surface-page'], ['--text-secondary', '--surface-card'], ['--ink-700', '--surface-sunken'], ['--text-on-accent', '--accent']])
      assert.ok(ratio(a, b) >= 4.5, `${k} ${dark ? '深' : '淺'} ${a} 在 ${b} 上只有 ${ratio(a, b).toFixed(2)}`);
  }
});

test('/sso/sub 有把站別帶給登入頁，也有記下他從哪一頁來', () => {
  const s = read('src/pages/sso/sub.astro');
  assert.match(s, /'\/login\?return=%2Fsso%2Fsub' \+ \(SITES\[tx\.site\]\.app \? '' : '&site=' \+ tx\.site\)/);
  assert.match(s, /tx\.from = String\(q\.get\('from'\)\)/);
});
