/* 從子站按登入過來時，登入這幾頁換成那一站的樣子（2027-01-02 老師：「登入頁現在就改」）
 * 放在 <head> 同步載入：先在 <html> 掛 data-site，顏色（src/styles/site-themes.css）一開始就對，不會先閃米色。
 * 只管外觀和返回鍵。登入怎麼走、登完回哪裡（/sso/sub、line-login.js safeReturn、子站 cookie 裡的 next）都不在這裡。
 *
 * 怎麼知道是哪一站：這次登入一定是子站帶來的（登入頁 return=/sso/sub；過場頁看那筆交易的回去頁），再看
 *   ① 網址的 site＝（/sso/sub 轉來登入頁時帶；LINE 裡「用瀏覽器打開」換了瀏覽器也還在）② /sso/sub 存的 winds_sub_sso（10 分鐘內）
 *   看不出來、不在名單（例如 APP）→ 不掛 data-site，就是原本的主站登入頁，一個字都不變。
 * 返回鍵：子站帶來的 from（他按登入的那一頁）過得了 backUrl 就回那頁，其他一律回那一站首頁。
 * 站名、網址跟 public/site-footer.json 對，檢查在 scripts/login/check.mjs。
 */
(function (root) {
  var SITES = {
    love: { name: '好愛', title: '找風問好愛', say: '登入後就能加入好愛，看誰跟你合' },
    home: { name: '好宅', title: '找風問好宅', say: '登入後就能直接問房東' },
    food: { name: '好食', title: '找風問好食', say: '登入後就能抽食卡' },
    wine: { name: '好酒', title: '找風問好酒', say: '登入後就能抽酒卡' },
    beauty: { name: '好美', title: '找風問好美', say: '登入後就能抽色卡' }
  };
  var TTL = 10 * 60 * 1000;
  /* 子站這些頁沒登入就直接轉來登入：返回鍵指過去會馬上又被帶回來，改回首頁。子站多一頁要登入的，加在這裡（漏了也只多繞一次：第二次沒有 from，會回首頁） */
  var MEMBER = /^\/(login|auth|api|pay|ask|week|cards|portrait|join|me|recs|chats?|u|admin|agent\/[^/]+)(\/|$)/i;

  function has(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(SITES, k); }
  function homeOf(k) { return 'https://' + k + '.winds.tw/'; }
  function parse(s) { try { return JSON.parse(s || 'null'); } catch (e) { return null; } }

  /* 是不是我們自己的網址（winds.tw 和五個子站）：是就回 URL，不是回 null。先解析再比對整個主機名稱，不用字串比對 */
  function ours(raw, base) {
    var s = String(raw == null ? '' : raw);
    if (!s || s.length > 500 || /[\\\x00-\x20\x7f]/.test(s) || /%(5c|2f|0[0-9a-f]|1[0-9a-f]|25)/i.test(s.split(/[?#]/)[0])) return null;
    if (!/^(\/(?!\/)|https:\/\/)/i.test(s)) return null;
    var u; try { u = new URL(s, base); } catch (e) { return null; }
    if (u.protocol !== 'https:' || u.username || u.password || u.port || /^\/\//.test(u.pathname)) return null;
    return u.hostname === 'winds.tw' || (/^[a-z]+\.winds\.tw$/.test(u.hostname) && has(u.hostname.split('.')[0])) ? u : null;
  }
  /* 返回鍵去哪：只回「那一站」不用登入就看得到的頁，其他都回那一站首頁 */
  function backUrl(raw, key) {
    var home = homeOf(key), u = ours(raw, home), path;
    if (!u || u.hostname !== key + '.winds.tw') return home;
    try { path = decodeURIComponent(u.pathname); } catch (e) { return home; }
    return MEMBER.test(path) ? home : u.origin + u.pathname + u.search;
  }
  /* loc＝{ pathname, search, origin }；get(k)＝讀 localStorage。回 null＝主站 */
  function pick(loc, get, now) {
    var q = new URLSearchParams(loc.search), path = loc.pathname.replace(/\/+$/, ''), ret = null, t;
    if (path === '/sso/sub') ret = '/sso/sub';
    else if (path === '/auth/line-callback' || path === '/auth/facebook-callback') {
      t = parse(get((path === '/auth/line-callback' ? 'winds_line_txn:' : 'winds_fb_txn:') + q.get('state')));
      ret = t && t.ret;
    } else if (q.get('return')) {
      try { var r = new URL(q.get('return'), loc.origin); if (r.origin === loc.origin) ret = r.pathname; } catch (e) {}
    }
    if (String(ret || '').replace(/\/+$/, '') !== '/sso/sub') return null;
    var tx = parse(get('winds_sub_sso'));
    if (!tx || !(now - tx.t >= 0 && now - tx.t <= TTL)) tx = null;
    var key = q.get('site') || (tx && tx.site);
    if (!has(key)) return null;
    /* /sso/sub 剛打開時交易還沒換成這一次的，from 只在存好之後的頁用得到 */
    return { key: key, name: SITES[key].name, title: SITES[key].title, say: SITES[key].say, home: homeOf(key), back: backUrl(tx && tx.site === key ? tx.from : '', key) };
  }
  /* 頁首換成那一站（標誌旁寫站名、連回那一站），登入頁的返回鍵、標題、那句話。放在內文最前面叫，第一眼就是對的 */
  function paint() {
    var s = api.site, d = root.document;
    if (!s) return;
    d.title = d.title.replace('找風問幸福', s.title);
    var logo = d.querySelector('.zf-nav .zf-logo');
    if (logo && !logo.querySelector('.ls-name')) {
      logo.href = s.home; logo.setAttribute('aria-label', s.title + ' · 回首頁');
      var n = d.createElement('span'); n.className = 'ls-name'; n.textContent = s.title; logo.appendChild(n);
    }
    var b = d.getElementById('lgBack');
    if (b) { b.href = s.back; b.querySelector('span').textContent = '回' + s.name; b.hidden = false; }
    var h = d.querySelector('.lg-h1'), p = d.querySelector('.lg-sub');
    if (h) h.textContent = '登入' + s.title;
    if (p) p.textContent = s.say;
  }

  var api = { SITES: SITES, ours: ours, backUrl: backUrl, pick: pick, paint: paint, site: null };
  root.ZFLoginSite = api;
  if (!root.document) return;   /* node 跑檢查時只用上面的函式 */
  api.site = pick(root.location, function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }, Date.now());
  if (api.site) root.document.documentElement.setAttribute('data-site', api.site.key);
})(typeof window === 'undefined' ? globalThis : window);
