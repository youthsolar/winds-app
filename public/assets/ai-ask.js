/* 網站預約時問一次「同意用 AI 整理我的資料」（老師 2026-12-24 同意）。用在 /booking、/lp/老師、/booking-confirm。
   同一個信箱在這個瀏覽器回答過就不再問。沒回答照樣能預約，也不送 ai_consent，後端照舊。
   文字跟手機 APP 的預約頁一樣，改一邊要改兩邊；規則見 ai-divination cloudflare-worker/src/ai-consent.ts。 */
(function () {
  var KEY = 'winds_ai_asked', pick = {}, sent = {};
  function k(e) { return String(e || '').trim().toLowerCase(); }
  function asked() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  /* 只記雜湊，不把信箱留在瀏覽器裡 */
  function h(e) { var s = k(e), x = 5381; for (var i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0; return x.toString(36); }
  window.ZFAiAsk = {
    html: function (email) {
      if (!k(email) || sent[k(email)] || asked().indexOf(h(email)) >= 0) return '';
      var v = pick[k(email)];
      function b(ok, t) { return '<button type="button" class="zf-chip sm' + (v === ok ? ' selected' : '') + '" aria-pressed="' + (v === ok) + '" data-ai="' + (ok ? 1 : 0) + '">' + t + '</button>'; }
      return '<div class="zf-aiask" role="group" aria-labelledby="zfAiT"><b id="zfAiT">同意用 AI 整理我的資料嗎？</b>' +
        '<p>你的姓名、聯絡方式、生辰、想問的事和往來紀錄，會傳給 AI 公司 Anthropic，幫老師在問事前後整理重點。不同意也能預約。<a href="/privacy/" target="_blank" rel="noopener">隱私權政策</a></p>' +
        '<div class="zf-aiask-b">' + b(true, '同意') + b(false, '不同意') + '</div></div>';
    },
    /* root＝剛畫好的那一塊 */
    wire: function (root, email) {
      var bs = root.querySelectorAll('[data-ai]');
      bs.forEach(function (b) { b.addEventListener('click', function () {
        pick[k(email)] = b.dataset.ai === '1';
        bs.forEach(function (c) { c.classList.toggle('selected', c === b); c.setAttribute('aria-pressed', String(c === b)); });
      }); });
    },
    /* 有回答才帶 */
    into: function (payload, email) { var v = pick[k(email)]; if (typeof v === 'boolean') payload.ai_consent = v; return payload; },
    /* 送成功才算問過；沒回答的下次再問 */
    done: function (email) {
      if (typeof pick[k(email)] !== 'boolean') return;
      sent[k(email)] = true;
      try { var a = asked(); if (a.indexOf(h(email)) < 0) { a.push(h(email)); localStorage.setItem(KEY, JSON.stringify(a.slice(-20))); } } catch (e) {}
    }
  };
  var st = document.createElement('style');
  st.textContent = '.zf-aiask{margin-top:16px;padding:14px 16px;border:1px solid var(--border-soft);border-radius:var(--radius-md);background:var(--surface-card);font-family:var(--font-serif)}' +
    '.zf-aiask b{font-size:15px;font-weight:500;color:var(--ink-900)}.zf-aiask p{margin:6px 0 12px;font-size:13.5px;line-height:1.7;color:var(--text-secondary)}.zf-aiask a{display:inline-block;white-space:nowrap;color:var(--rose-600)}' +
    '.zf-aiask-b{display:flex;gap:8px}.zf-aiask-b .zf-chip{min-height:44px;min-width:88px;justify-content:center}';
  document.head.appendChild(st);
})();
