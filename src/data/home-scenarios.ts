// 2026-10-02 Jeffery：首頁塔羅抽牌換成活動頁的水鏡起卦。情境＝① 的四個選項；head／lede＝選了哪個，hero 大標題與副句就換成哪句
// （Jeffery 選項卡：大標題跟著選項換，同舊版首頁；原本 hero 問句＋副句，「抽一張牌」改成起卦）；預設選「有沒有未來」。
// 2026-10-03 Jeffery：四個情境照老師多年問事的四大類改成「財、情、健康、入煞」各一個（文案 OpenAI 修過、選項卡逐題拍板）。
// dir／sub／ask／service＝交給 /divination 的題目（dir、sub 對 FunnelDocument TOPICS 的 key，ask 是寫進問題字串給老師看的那句）
// 2026-12-18 占卜包裝檢討（老師選「只改文案」）：前面加兩個日常情境，沒煩惱的人也有理由起一卦；原本四大類不動，預設改選「看看今天」。
export const SCENARIOS = [
  { key: '看看今天', head: '今天，想先知道什麼？', lede: '沒什麼特別的事也行，起一卦當今天的小提醒。', dir: 'self', sub: 'luck', service: 'fortune', ask: '沒有特別的事，想看看今天整體的運勢。' },
  { key: '見面之前', head: '等一下要見他，有點緊張？', lede: '出門前起一卦，看看今天怎麼相處比較自在。', dir: 'love', sub: 'crush', service: 'fortune', ask: '等一下要跟對方見面，想知道今天怎麼相處比較好。' },
  { key: '錢總留不住', head: '明明有在賺錢，怎麼月底又沒剩多少？', lede: '先別急著怪自己，起一卦看看財運卡在哪裡。', dir: 'work', sub: 'wealth', service: 'karma', ask: '我最近錢一直留不住，想知道問題出在哪裡。' },
  { key: '有沒有未來', head: '你們還有沒有可能？', lede: '先不用急著決定，起一卦看看你在這段關係裡的猶豫。', dir: 'love', sub: 'reunion', service: 'fortune', ask: '我們還有沒有可能？' },
  { key: '累卻睡不好', head: '白天累得要命，躺上床卻又睡不好？', lede: '身體不舒服請找醫師；心裡掛著事，就起一卦看看。', dir: 'self', sub: 'mind', service: 'fortune', ask: '最近總是很累、睡不好，想知道是怎麼了。' },
  { key: '總覺得怪怪的', head: '最近總覺得怪怪的，又說不上來？', lede: '先別往壞處想，起一卦，把在意的事說清楚。', dir: 'self', sub: 'luck', service: 'karma', ask: '最近總覺得哪裡怪怪的，想請老師幫我看看是不是沖到了。' },
];
/** 題目那句 → 大類：從占卜紀錄回看時只剩題目那句，結果頁（FunnelDocument）靠這張表認出是哪一類（2027-01-02） */
export const SCENARIO_DIR: Record<string, string> = Object.fromEntries(SCENARIOS.map((s) => [s.ask, s.dir]));
