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
export const SHI = [...'子丑寅卯辰巳午未申酉戌亥'].map((c, i) => {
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
 *  date(y, m, d) 三個下拉 → 'YYYY-MM-DD'，沒選完或沒有這一天就標紅回 ''；pick(表單, name) 性別，沒選標紅回 ''。 */
export const BIRTH_FIELDS_JS = `(function(){
var MIN=${BIRTH_MIN_YEAR};
function maxYear(){return new Date(Date.now()+288e5).getUTCFullYear()}
function box(el){return el.closest('[data-bf]')}
function clear(b){if(!b)return;b.classList.remove('invalid');var h=b.querySelector('[data-bf-err]');if(h){h.textContent='';h.hidden=true}}
function err(el,msg){var b=box(el);if(b){b.classList.add('invalid');var h=b.querySelector('[data-bf-err]');if(h){h.textContent=msg;h.hidden=false}}try{el.focus({preventScroll:true})}catch(e){}el.scrollIntoView({behavior:'smooth',block:'center'});return ''}
window.ZFBirth={MIN:MIN,maxYear:maxYear,err:err,clear:clear,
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
