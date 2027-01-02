#!/usr/bin/env node
// 量版面：左右切齊、同列等高、按鈕高度、字有沒有擠成兩行、卡片樣式、對比、超出畫面。說明看 README.md。
// 不用裝任何套件：Node 22 內建 WebSocket 直接跟 Chrome 講話（GitHub Actions 的電腦本來就有 Chrome）。
// 用法：node measure.mjs --config pages.json --out out [--base before=…] [--only 好食] [--vp 390,820]
import { spawn } from 'node:child_process'; import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import path from 'node:path';
import { probe } from './probe.mjs'; import { audit } from './audit.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const cfg = JSON.parse(readFileSync(arg('config', new URL('pages.json', import.meta.url).pathname), 'utf8'));
const OUT = arg('out', 'layout-out'), ONLY = arg('only', ''), TABS = Number(arg('tabs', 4)), SHOTS = arg('shots', 'on') !== 'off';
export const VP = { 360: [360, 780, 2, true], 390: [390, 844, 2, true], 430: [430, 932, 2, true], 744: [744, 1133, 1.5, true], 820: [820, 1180, 1.5, true], 1180: [1180, 820, 1.5, true], 1440: [1440, 900, 1, false] };
const VPS = arg('vp', cfg.vps || '360,390,430,820,1180,1440').split(',');
const THEMES = arg('theme', 'light,dark').split(',');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function chrome() {
  const bin = process.env.CHROME || ['/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  if (!bin) throw new Error('這台電腦沒有 Chrome。請在 GitHub Actions 跑（layout-check），不要自己裝。');
  const dir = mkdtempSync(path.join(tmpdir(), 'layout-'));
  const p = spawn(bin, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', '--disable-gpu', '--disable-dev-shm-usage', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 300 && !port; i++) { await sleep(200); try { const t = readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n'); if (t[1]) port = t; } catch {} }
  if (!port) throw new Error('Chrome 一分鐘還沒開起來');
  const ws = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let n = 0; const wait = new Map(), ons = new Set();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else for (const f of ons) f(m); };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { const id = ++n; wait.set(id, [r, j]); ws.send(JSON.stringify({ id, method, params, sessionId })); setTimeout(() => { if (wait.delete(id)) j(new Error(method + ' 沒回應')); }, 45000); });
  return { send, on: (f) => { ons.add(f); return () => ons.delete(f); }, close: () => { p.kill(); setTimeout(() => rmSync(dir, { recursive: true, force: true }), 500); } };
}

// 不連統計和登入，量測不會變成假的瀏覽紀錄
const BLOCK = ['*googletagmanager.com*', '*google-analytics.com*', '*connect.facebook.net*', '*facebook.com/tr*', '*clarity.ms*', '*accounts.google.com*', '*access.line.me*', '*doubleclick.net*'];

// 主站假會員（member）：憑證是假的，只有 mock-api.mjs 認得
const token = (sub) => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'x' })}.${b({ sub, email: 'lin@example.com', name: '測試小林', given_name: '小林', exp: 4102444800, iat: 1 })}.x`; };
const CTX = new Map();   // 同一站、同一種深淺共用一個瀏覽器身分，字型只下載一次；會留草稿的頁面（fresh）每次換新的
async function one(c, job) {
  const [w, h, dpr, mobile] = VP[job.vp];
  const ck = [job.origin, job.theme, job.login || '', job.member || '', job.ls ? 'ls' : ''].join('|');
  if (!job.fresh && !CTX.has(ck)) CTX.set(ck, c.send('Target.createBrowserContext'));
  const { browserContextId } = await (job.fresh ? c.send('Target.createBrowserContext') : CTX.get(ck));
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: s } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => c.send(m, p, s); const errs = [];
  const off = c.on(m => { if (m.sessionId === s && m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]); });
  const ev = async (x) => { const r = await S('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200)); return r.result.value; };
  const go = async (u) => { let done; const p = new Promise(r => done = r); const o = c.on(m => { if (m.sessionId === s && m.method === 'Page.loadEventFired') done(); }); const n = await S('Page.navigate', { url: u }); await Promise.race([p, sleep(20000)]); o(); if (n.errorText) throw new Error('頁面沒開起來 ' + n.errorText); };
  try {
    await Promise.all([S('Page.enable'), S('Runtime.enable'), S('Network.enable')]);
    await S('Network.setBlockedURLs', { urls: job.google ? BLOCK.filter(x => !/accounts.google/.test(x)) : BLOCK }); if (job.ua) await S('Emulation.setUserAgentOverride', { userAgent: job.ua, platform: /iPhone/.test(job.ua) ? 'iPhone' : 'Linux armv81' });
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: job.google ? 1 : dpr, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: job.theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('zf_theme',${JSON.stringify(job.theme)})${job.member ? `;localStorage.setItem('winds_google_token',${JSON.stringify(token(job.member))})` : ''}}catch(e){}` });
    if (job.ls) await S('Page.addScriptToEvaluateOnNewDocument', { source: `try{const o=${JSON.stringify(job.ls)};for(const k in o)localStorage.setItem(k,o[k])}catch(e){}` });
    if (job.login) await go(job.origin + '/__login?u=' + job.login);
    await go(job.origin + job.path);
    const seq = []; if (job.google) for (let k = 0; k < 24; k++) { seq.push(k * 500 + ':' + await ev(`(()=>{const g=document.querySelector('#gfGmount,#gmount,[id*=Gmount],[id*=gsi]');if(!g)return 'none';return [...g.querySelectorAll('iframe,[role=button]')].map(e=>{const r=e.getBoundingClientRect();return (e.tagName==='IFRAME'?'正式':'暫代')+Math.round(r.width)+'x'+Math.round(r.height)+'@'+Math.round(r.top)+(e.checkVisibility()?'':'藏')}).join(' ')+' 框'+Math.round(g.getBoundingClientRect().height)})()`)); if (job.vp === '390') { const q = await S('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(path.join(OUT, 'shots', `${job.key}_t${k}.jpg`), Buffer.from(q.data, 'base64')); } await sleep(500); }
    await sleep(job.wait || 700);
    if (!job.plain && !(job.bare && job.tag !== (cfg.check || job.tag)) && !(await ev("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()"))) throw new Error('共用樣式沒載到，這頁不算');
    if (job.big) { await ev(`(()=>{const a=[...document.querySelectorAll('body *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);for(const [e,f] of a)e.style.setProperty('font-size',(f*1.2)+'px','important')})()`); await sleep(200); }
    for (const st of job.steps || []) { await ev(typeof st === 'string' ? st : st.do); await sleep(st.wait || 500); }
    await ev('document.fonts.ready.then(()=>1)');
    await ev(`(async()=>{const y0=scrollY;for(const i of document.images)i.loading='eager';for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo({top:${job.view ? 'y0' : 0},behavior:'instant'})})()`); await sleep(250);
    const imgs = await ev(`(async()=>{const t=Date.now();while(Date.now()-t<20000&&[...document.images].some(i=>!i.complete))await new Promise(r=>setTimeout(r,200));return [...document.images].filter(i=>i.currentSrc&&!i.naturalWidth).map(i=>i.currentSrc.slice(0,120))})()`);
    const fx = await ev(`(()=>{const f=document.querySelector('footer,.zf-foot,.zf-footer');const v=document.body.innerText;return {foot1925:/1925|1995|1980|打 119/.test(f?f.innerText:''),foot:!!f,page1925:(v.match(/1925/g)||[]).length,video:(v.match(/.{0,8}視訊.{0,8}/g)||[]).slice(0,5),zoom:/ZOOM|zoom\\.us/.test(v)}})()`);
    const m = await ev(`(${probe})(${JSON.stringify({ scope: job.scope || null, column: job.column || null, outer: job.outer || null, big: !!job.big, text: !!job.text, tablet: ['主站', 'LINE'].includes(job.site) ? 761 : 700 })})`);
    if (!job.big && ['390','820','1440'].includes(job.vp)) m.audit = await ev(`(${audit})()`);
    m.gg = await ev(`[...document.querySelectorAll('iframe')].map(f=>{const r=f.getBoundingClientRect();return [f.src.slice(0,60),Math.round(r.left),Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height),getComputedStyle(f).visibility]})`); m.allerr=errs.slice(0,8);
    m.seq = seq; m.noimg = imgs; m.fx = fx;
    m.errors = [...new Set(errs)].filter(x => !/Failed to fetch|NetworkError|liff/i.test(x)).slice(0, 3);
    for (const [i, sel] of (job.crops || []).entries()) if (SHOTS && job.vp === '390' && !job.big) {   // 只拍某一小塊（圖示、按鈕的改前改後）
      const b = await ev(`(()=>{const e=typeof ${JSON.stringify(sel)}==='string'&&${sel.startsWith('js:') ? sel.slice(3) : `document.querySelector(${JSON.stringify(sel)})`};if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+scrollX,r.top+scrollY,r.width,r.height]})()`);
      if (!b) { m.issues.push({ k: '找不到要拍的地方', t: sel.slice(0, 60) }); continue; }
      const r = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, b[0] - 8), y: Math.max(0, b[1] - 8), width: Math.min(w, b[2] + 16), height: b[3] + 16, scale: 1.5 } });
      writeFileSync(path.join(OUT, 'shots', `${job.key}_塊${i + 1}.png`), Buffer.from(r.data, 'base64'));
    }
    if (SHOTS && job.shot) {
      const full = Math.min(job.view ? h : await ev('Math.max(document.documentElement.scrollHeight,innerHeight)'), 5200);
      const r = await S('Page.captureScreenshot', { format: 'jpeg', quality: 62, captureBeyondViewport: !job.view, clip: { x: 0, y: job.view ? (await ev('scrollY')) : 0, width: w, height: full, scale: 1 } });
      m.shot = `${job.key}.jpg`; writeFileSync(path.join(OUT, 'shots', m.shot), Buffer.from(r.data, 'base64'));
    }
    return m;
  } catch (e) { return { fail: e.message, issues: [{ k: '打不開', t: e.message.slice(0, 120) }] }; }
  finally { off(); await (job.fresh ? c.send('Target.disposeBrowserContext', { browserContextId }) : c.send('Target.closeTarget', { targetId })).catch(() => {}); }
}

const jobs = [];
for (const [tag, bases] of Object.entries(cfg.bases)) for (const pg of cfg.pages) {
  if (ONLY && !(pg.site + pg.name).includes(ONLY)) continue;
  if (pg.only && !pg.only.includes(tag)) continue;
  for (const vp of [...VPS, ...(pg.mini && !VPS.includes('744') ? ['744'] : [])]) for (const theme of THEMES) for (const big of cfg.nobig ? [false] : [false, true]) { if (pg.vps && !pg.vps.includes(vp)) continue; if (pg.themes && !pg.themes.includes(theme)) continue;
    if (big && !(vp === '390' && theme === 'light')) continue;   // 大字級：手機一種寬度就夠
    jobs.push({ ...pg, tag, vp, theme, big, origin: bases[pg.site], shot: (vp === '390' || (theme === 'light' ? ['820', '1180', '1440'] : pg.desk ? ['820','1440'] : []).includes(vp)), key: [tag, pg.site, pg.name, vp, theme === 'dark' ? '深' : '淺', big ? '大字' : ''].filter(Boolean).join('_') });
  }
}
mkdirSync(path.join(OUT, 'shots'), { recursive: true });
let res = [];
if (arg('merge', '')) {   // 分幾台電腦量的，最後合成一份：--merge a,b,c
  for (const d of arg('merge', '').split(',')) res.push(...JSON.parse(readFileSync(path.join(d, 'result.json'), 'utf8')));
} else {
  const [si, sn] = arg('shard', '1/1').split('/').map(Number), mine = jobs.filter((_, k) => Math.floor(k / 26) % sn === si - 1);   // 同一頁的 13 種畫面留在同一台
  const c = await chrome(); let i = 0;
  await Promise.all(Array.from({ length: TABS }, async () => { while (i < mine.length) { const j = mine[i++]; const m = await one(c, j); res.push({ key: j.key, tag: j.tag, site: j.site, name: j.name, path: j.path, vp: +j.vp, theme: j.theme, big: j.big, ...m }); if (res.length % 50 === 0) console.log(res.length + '／' + mine.length); } }));
  c.close();
}
const order = new Map(jobs.map((j, k) => [j.key, k])); res.sort((a, b) => order.get(a.key) - order.get(b.key));
writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(res));
const px = (n) => n == null ? '—' : String(Math.round(n * 10) / 10);
const NAME = { 360: '手機 360', 390: '手機 390', 430: '手機 430', 744: 'iPad mini 直', 820: 'iPad 直', 1180: 'iPad 橫', 1440: '電腦 1440' };
const L = ['# 量版面的結果', '', `量了 ${res.length} 個畫面。`, ''];
for (const tag of Object.keys(cfg.bases)) {
  const R = res.filter(r => r.tag === tag), bad = R.filter(r => r.issues.length);
  L.push(`## ${tag}：${R.length - bad.length} 個過，${bad.length} 個有問題`, '');
  const seen = new Map(); for (const r of bad) for (const x of r.issues) { const k = `${r.site}｜${r.name}｜${x.k}｜${x.t}`; (seen.get(k) || seen.set(k, []).get(k)).push(`${NAME[r.vp]}${r.theme === 'dark' ? '深' : '淺'}${r.big ? '大字' : ''}`); }
  if (seen.size) { L.push('| 站 | 頁 | 哪裡 | 內容 | 哪幾種畫面 |', '|---|---|---|---|---|'); for (const [k, v] of seen) L.push(`| ${k.split('｜').map(x => x.replace(/\|/g, '／')).join(' | ')} | ${v.length > 6 ? v.slice(0, 5).join('、') + ` 等 ${v.length} 種` : v.join('、')} |`); L.push(''); }
  L.push('### 量到的數字', '', '| 站 | 頁 | 畫面 | 內容左右 | 主按鈕高 | 主按鈕對比 |', '|---|---|---|---|---|---|');
  for (const r of R) if (!r.big && !r.fail) L.push(`| ${r.site} | ${r.name} | ${NAME[r.vp]}${r.theme === 'dark' ? '深' : '淺'} | ${px(r.L)}–${px(r.R)} | ${r.btnH.join('、') || '—'} | ${r.contrast.join('、') || '—'} |`);
  L.push('');
}
writeFileSync(path.join(OUT, '量測結果.md'), L.join('\n') + '\n');
const fails = res.filter(r => r.tag === (cfg.check || Object.keys(cfg.bases).at(-1)) && r.issues.length);
console.log(`要檢查的那一版：${fails.length} 個畫面有問題。看 ${OUT}/量測結果.md`);
const dead = res.filter(r => r.fail); if (dead.length) { console.log(`${dead.length} 個畫面沒量到，例：${dead[0].key} ${dead[0].fail}`); process.exitCode = 2; }
if (process.argv.includes('--strict') && fails.length) process.exitCode = 1;
