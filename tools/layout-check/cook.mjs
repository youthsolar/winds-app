// 正式站 309 道食譜：食材列、去買按鈕、水的空位、步驟數
import { writeFileSync } from 'node:fs';
const dec = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').trim(), out = []; let bad = 0;
const ids = ["r063", "r064", "r065", "r066", "r067", "r068", "r069", "r070", "r075", "r103", "r104", "r105", "r106", "r107", "r108", "r109", "r160", "r161", "r162", "r163", "r164", "r165", "r166", "r167", "r215", "r216", "r217", "r218", "r219", "r220", "r221", "r222", "r226", "r277", "r278", "r279", "r280", "r281", "r282", "r283"];
const run = async () => { while (ids.length) { const id = ids.shift(); let r; for (let i = 0; i < 3; i++) { r = await fetch('https://food.winds.tw/cook/' + id, { redirect: 'manual' }).catch(() => null); if (r && r.status < 500 && r.status !== 429) break; await new Promise(z => setTimeout(z, 20000)); }
  if (r?.status !== 200) { out.push({ id, status: r?.status || 0 }); continue; }
  await new Promise(z => setTimeout(z, 700)); const h = await r.text(), li = (h.split('<ul class="ck-ings">')[1] || '').split('</ul>')[0].split('<li').slice(1), rows = li.map(x => ({ n: dec(/class="n">([^<]*)/.exec(x)?.[1] || ''), q: dec(/class="q">(.*?)<\/span>/.exec(x)?.[1] || ''), buy: /<a class="buy"/.test(x), gap: /class="buy gap"/.test(x) }));
  const st = (h.match(/>(\d+)<[^>]*>\s*步/) || h.match(/(\d+)\s*步/) || [])[1];
  out.push({ id, status: 200, name: dec(/<h1[^>]*>(.*?)<\/h1>/s.exec(h)?.[1] || ''), rows, steps: st, icon: h.includes('ph-storefront'), pin: h.includes('ph-map-pin'), stepsText: id === 'r007' || id === 'r121' || id === 'r159' || id === 'r224' || id === 'r154' ? [...h.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(m => dec(m[1])).filter(t => t.length > 12) : undefined }); } };
await new Promise(z => setTimeout(z, 1000)); await run(); out.sort((a, b) => a.id < b.id ? -1 : 1);
writeFileSync('layout-out/cook.json', JSON.stringify(out)); const ok = out.filter(x => x.status === 200); console.log('ok', ok.length, 'no button', ok.filter(x => !x.rows.some(r => r.buy)).map(x => x.id));
