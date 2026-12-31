// 量版面用的假後端：只轉「看得到、不會改到東西」的查詢給正式 API，其他一律不送（不會寄信、收錢、留資料）。
// 用法：PORT=4309 node mock-api.mjs   PATCH=檔案.json＝把還沒跑的資料庫修改先套在回來的資料上（[{path,ids,from,to}]，放成 tools/layout-check/patch.json，只套在改後那一版）
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs';
const PORT = Number(process.env.PORT || 4309), READ = ['/sb-services', '/sb-providers', '/shop-products', '/config', '/sb-slots'];
const PATCH = process.env.PATCH && existsSync(process.env.PATCH) ? JSON.parse(readFileSync(process.env.PATCH, 'utf8')) : [];
const memo = new Map();
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), h = { 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'content-type,authorization,x-google-id-token,x-line-id-token', 'Content-Type': 'application/json; charset=utf-8' };
  if (req.method === 'OPTIONS') { res.writeHead(204, h); return res.end(); }
  if (req.method === 'GET' && READ.includes(u.pathname)) {
    const k = u.pathname + u.search;
    try { if (!memo.has(k)) { const r = await fetch('https://api.winds.tw' + k); if (!r.ok) throw new Error(r.status); let t = await r.text(); for (const p of PATCH) if (p.path === u.pathname) { const d = JSON.parse(t); for (const k in d) if (Array.isArray(d[k])) d[k] = d[k].map(x => p.ids.includes(String(x.id)) ? JSON.parse(JSON.stringify(x).replaceAll(p.from, p.to)) : x); t = JSON.stringify(d); } memo.set(k, t); } res.writeHead(200, h); return res.end(memo.get(k)); } catch (e) { res.writeHead(502, h); return res.end('{"ok":false}'); }
  }
  res.writeHead(u.pathname === '/hit' ? 200 : 404, h); res.end('{"ok":false,"error":"這是量版面用的，沒有接上正式服務"}');
}).listen(PORT, () => console.log('假後端 ' + PORT));
