// birth-fields.ts — 主站所有表單共用的生日、時辰、性別欄位（老師 2026-12-31：六站統一，只差顏色）。
// 五個子站同一套規格在 ai-divination：decision-worker/src/birth-fields.ts。改一邊要改兩邊。
//  - 生日一律國曆；年份 1930 起到今年，新的排前面（跨年不用重新建置，BIRTH_FIELDS_JS 會補上新的一年）。
//  - 時辰必選（老師 2026-12-31）：一打開停在「請選擇」，要自己選時辰或「不確定」。不確定就存成不確定（後端只存日期），排盤時才用午時。
//  - 性別：女生在前，不預選；存的值照舊是「女／男」。
// 下拉式表單用 components/BirthFields.astro；占卜逐題問、登入補填性別用這裡的 window.ZFBirth。樣式在 styles/birth-fields.css。

export const BIRTH_MIN_YEAR = 1930;
export const birthYears = (now = Date.now()) => {
  const max = new Date(now + 8 * 3600e3).getUTCFullYear();
  return Array.from({ length: max - BIRTH_MIN_YEAR + 1 }, (_, i) => max - i);
};
const ZHI = [...'子丑寅卯辰巳午未申酉戌亥'];
/** 十二時辰給客人看的寫法：先寫幾點到幾點，時辰放後面（老師 2027-01-01：只寫子丑寅卯會選錯，存了又不能改）。子站和 member-profile.js 也各有一份，改一邊要一起改 */
const SHI_WHEN = ['晚上 11 點到 1 點', '凌晨 1 點到 3 點', '凌晨 3 點到 5 點', '早上 5 點到 7 點', '早上 7 點到 9 點', '早上 9 點到 11 點', '中午 11 點到 1 點', '下午 1 點到 3 點', '下午 3 點到 5 點', '傍晚 5 點到 7 點', '晚上 7 點到 9 點', '晚上 9 點到 11 點'];
export const SHI = ZHI.map((c, i) => `${SHI_WHEN[i]}（${c}）`);
/** 法器訂單存的時辰文字「子時 23–01」，跟以前的訂單同一種寫法，不要跟著上面改 */
export const SHI_SAVE = ZHI.map((c, i) => {
  const h = (n: number) => String((n + 24) % 24).padStart(2, '0');
  return `${c}時 ${h(i * 2 - 1)}–${h(i * 2 + 1)}`;
});
const SEXES = [['女', '女生'], ['男', '男生']] as const;

/** 女生／男生兩顆長按鈕（單選）；name 一頁不能重複 */
export const sexButtons = (name: string) =>
  `<div class="bf-sex" role="radiogroup" aria-label="性別">${SEXES.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"><span>${t}</span></label>`).join('')}</div>`;

/** 每頁先載入的小工具：
 *  ZFBirth.MIN／maxYear()；sex(name, 選中值, onchange 字串) 回按鈕 HTML；err(格子, 字) 標紅並捲過去、clear(容器) 收起；
 *  hour(下拉) 時辰，還停在「請選擇」就標紅回 ''；
 *  confirm({birth, shi, gender}, 按「沒錯」, 按「回去改」) 第一次存之前給他看一次（老師 2026-12-31：存了就不能自己改）；
 *  ask({title, html, yes, no}, 是, 否) 同一個樣子的小視窗；LOCK 已登記的生日旁邊那句話；
 *  date(y, m, d) 三個下拉 → 'YYYY-MM-DD'，沒選完或沒有這一天就標紅回 ''；pick(表單, name) 性別，沒選標紅回 ''。 */
export const BIRTH_FIELDS_JS = `(function(){
var MIN=${BIRTH_MIN_YEAR};
function maxYear(){return new Date(Date.now()+288e5).getUTCFullYear()}
function box(el){return el.closest('[data-bf]')}
function clear(b){if(!b)return;b.classList.remove('invalid');var h=b.querySelector('[data-bf-err]');if(h){h.textContent='';h.hidden=true}}
function err(el,msg){var b=box(el);if(b){b.classList.add('invalid');var h=b.querySelector('[data-bf-err]');if(h){h.textContent=msg;h.hidden=false}}try{el.focus({preventScroll:true})}catch(e){}el.scrollIntoView({behavior:'smooth',block:'center'});return ''}
var CS='<a href="https://lin.ee/tQHsgWB" target="_blank" rel="noopener">用 LINE 找客服</a>',SHI=${JSON.stringify(SHI)};
function ask(o,yes,no){var w=document.createElement('div'),old=document.activeElement;w.className='bf-ask';
w.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="bfAskT" tabindex="-1"><h2 id="bfAskT">'+o.title+'</h2>'+o.html+'<div class="bf-ask-b"><button type="button" class="zf-btn primary lg">'+o.yes+'</button><button type="button" class="zf-btn secondary lg">'+o.no+'</button></div></div>';
var b=w.querySelectorAll('.bf-ask-b button');function end(f){document.removeEventListener('keydown',key);w.remove();try{if(old&&old.focus)old.focus({preventScroll:true})}catch(e){}if(f)f()}
function key(e){if(e.key==='Escape')end(no);if(e.key==='Tab'){e.preventDefault();b[document.activeElement===b[0]?1:0].focus()}}
b[0].onclick=function(){end(yes)};b[1].onclick=function(){end(no)};document.addEventListener('keydown',key);document.body.appendChild(w);w.firstChild.focus({preventScroll:true})}
function confirmBirth(v,yes,no){var a=v.birth.split('-');ask({title:'存之前，再看一次',yes:'沒錯，存起來',no:'回去改',
html:'<dl><dt>生日（國曆）</dt><dd>'+(+a[0])+' 年 '+(+a[1])+' 月 '+(+a[2])+' 日</dd><dt>出生時辰</dt><dd>'+(v.shi>=0?SHI[v.shi]:'不確定')+'</dd>'+(v.gender?'<dt>性別</dt><dd>'+(v.gender==='女'?'女生':'男生')+'</dd>':'')+'</dl><p><b>存好以後就不能自己更改。</b>填錯了要請客服更正。'+(v.shi>=0?'':'時辰之後查到了，可以補填一次。')+'</p>'},yes,no)}
window.ZFBirth={MIN:MIN,SHI:SHI,CS:CS,LOCK:'生日、時辰、性別登記過就不能更改，填錯了請'+CS+'。',ask:ask,confirm:confirmBirth,maxYear:maxYear,err:err,clear:clear,
sex:function(name,val,on){return '<div class="bf-sex" role="radiogroup" aria-label="性別">'+${JSON.stringify(SEXES)}.map(function(x){return '<label><input type="radio" name="'+name+'" value="'+x[0]+'"'+(val===x[0]?' checked':'')+(on?' onchange="'+on+'"':'')+'><span>'+x[1]+'</span></label>'}).join('')+'</div>'},
date:function(y,m,d){clear(box(y));if(!y.value||!m.value||!d.value)return err(!y.value?y:!m.value?m:d,'年、月、日都要選');
if(new Date(+y.value,m.value-1,+d.value).getMonth()+1!==+m.value)return err(d,'沒有這一天，再看一下');
return y.value+'-'+('0'+m.value).slice(-2)+'-'+('0'+d.value).slice(-2)},
hour:function(h){clear(box(h));return h.value||err(h,'時辰要選一個，不知道就選「不確定」')},
pick:function(f,name){var a=f.querySelectorAll('input[name="'+name+'"]'),v='';for(var i=0;i<a.length;i++)if(a[i].checked)v=a[i].value;if(a[0])clear(box(a[0]));return v||err(a[0],'選一下女生或男生')}};
function years(){document.querySelectorAll('select[data-bf-year]').forEach(function(s){var o=s.options[1];if(!o)return;for(var y=+o.value+1,m=maxYear();y<=m;y++){var n=new Option(y+' 年',y);s.insertBefore(n,s.options[1])}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',years);else years();
document.addEventListener('change',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-bf].invalid');if(b)clear(b)});
})();`;
