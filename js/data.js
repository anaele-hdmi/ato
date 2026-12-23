// 樹種・道具・場所・実績の定義。数値はゲーム用の相対値（実測値ではない）。
// dur:燃焼時間 ign:火つきやすさ split:割りにくさ smoke:煙 spark:爆ぜ ember:熾の残りやすさ
export const WOODS = {
  sugi:  { name:'杉',   dur:.72, ign:1.45, split:.7, smoke:.9, spark:1.0, ember:.10, bark:0x5b3a29, wood:0xd59a6a, note:'軽く、すぐ燃える。焚き付け向き。' },
  matsu: { name:'赤松', dur:.85, ign:1.35, split:.9, smoke:1.5, spark:1.5, ember:.12, bark:0x7a4530, wood:0xdcae72, note:'脂が多く火力が強い。煤と煙も多い。' },
  shira: { name:'白樺', dur:.90, ign:1.25, split:.8, smoke:.7, spark:.5, ember:.15, bark:0xe6e0d4, wood:0xe2c496, note:'樹皮に油分があり着きがよい。炎が明るい。' },
  sakura:{ name:'桜',   dur:1.1, ign:.95, split:1.1, smoke:.6, spark:.5, ember:.22, bark:0x5e3630, wood:0xc98a68, note:'香りがよい。ゆっくり燃える。' },
  nara:  { name:'楢',   dur:1.35,ign:.78, split:1.35,smoke:.6, spark:.6, ember:.28, bark:0x4d4336, wood:0xb98d5c, note:'火持ちと熾のバランスがよい定番の広葉樹。' },
  kashi: { name:'樫',   dur:1.7, ign:.60, split:1.8, smoke:.6, spark:.5, ember:.33, bark:0x3f3b34, wood:0xa87a52, note:'硬く重い。着きにくいが非常に長く燃える。' },
};
export const SIZES = {
  tinder:  { name:'火口',   m:.02,  burn:150, grow:15,   C:26,   loss:.02, vol:.05 },
  feather: { name:'フェザースティック', m:.05, burn:260, grow:26,  C:55, loss:.12, vol:.15 },
  kindling:{ name:'細割',   m:.075, burn:640, grow:60,  C:125,  loss:.5,  vol:.35 },
  mid:     { name:'中割',   m:.45,  burn:2300, grow:210, C:800,  loss:1.5, vol:1 },
  log:     { name:'太割',   m:1.1,  burn:4800, grow:480, C:2000, loss:3.2, vol:2.1 },
};
// spark:火花での着きやすさ flame:炎での着きやすさ hum:湿気の影響
export const TINDERS = {
  asa:   { name:'麻ひも',     spark:.55, flame:1.1, hum:1.0, col:0xcfae78, note:'ほぐすと火花でも着く' },
  suginoha:{ name:'杉の枯葉', spark:.12, flame:1.3, hum:1.3, col:0x8a4a24, note:'炎で勢いよく燃える' },
  kaba:  { name:'白樺の樹皮', spark:.22, flame:1.5, hum:.3,  col:0xe8dcc6, note:'湿気に強い' },
  matsu: { name:'松ぼっくり', spark:.04, flame:.7,  hum:.8,  col:0x6d4a30, note:'着きは遅いが長くもつ' },
};
export const GEAR = {
  pit: { label:'焚火台', items:{
    mesh:  { name:'メッシュの折りたたみ台', need:0,   air:1.05, keep:.75, smoke:1, note:'X脚に金網を張った入門型。空気はよく通るが熾が冷めやすい。' },
    pyramid:{name:'四角錐のステンレス台',  need:30,  air:.95, keep:1.1, smoke:1, note:'厚板を逆ピラミッドに開く定番型。熾がよく残る。' },
    slit:  { name:'薄板スリットの軽量台',  need:75,  air:1.15, keep:.9, smoke:.9, note:'細いフレームに薄板を渡す型。長い薪がそのまま載る。' },
    drum:  { name:'二重壁の筒型ストーブ',  need:150, air:1.3, keep:1.15, smoke:.25, note:'上縁の穴から熱い空気が出る二次燃焼型。煙が少ない。' },
    bowl:  { name:'鋳鉄のファイヤーボウル',need:260, air:.9, keep:1.4, smoke:1, note:'重い鉄の浅鉢。熱を蓄え、熾が長くもつ。' },
    stone: { name:'石組みの炉',            need:380, air:.85, keep:1.5, smoke:1, note:'川石を環に組んだ炉。（現実では直火禁止の場所が多い）' } } },
  fire:{ label:'着火具', items:{
    match: { name:'マッチ',             need:0,   note:'擦る速さと、風から守ることが要点。' },
    torch: { name:'ガストーチ',         need:0,   note:'確実に着く。落ち着きたい夜に。' },
    ferro: { name:'ファイヤースチール', need:15,  note:'火花で着ける。ほぐした麻ひもが要る。' },
    bow:   { name:'弓きり',             need:200, note:'摩擦で火種を作る。最も難しい。' } } },
  axe: { label:'刃物', items:{
    hatchet:{ name:'小さな手斧',       need:0,   power:1,   width:.8, note:'軽い。硬い木は何度も打つ。' },
    maul:   { name:'くさび形の薪割り斧',need:50, power:1.7, width:.9, note:'重さで割る。' },
    cracker:{ name:'鋳鉄の薪割り台',   need:120, power:1.45, width:1.7, note:'上向きの刃に薪を当てて叩く。狙いがぶれにくい。' } } },
  kettle:{ label:'湯沸かし', items:{
    enamel:{ name:'琺瑯のケトル',   need:0,   heat:1,   col:0x2c5a6b, note:'深い青の琺瑯。' },
    copper:{ name:'銅のケトル',     need:100, heat:1.6, col:0xb8683a, note:'熱の回りが速い。' },
    black: { name:'煤けた鉄瓶',     need:220, heat:.8,  col:0x25262a, note:'沸くのは遅いが冷めにくい。' } } },
  chair:{ label:'椅子', items:{
    low:   { name:'木肘のローチェア', need:0,   note:'布と木肘の低い椅子。' },
    stump: { name:'丸太の腰掛け',     need:20,  note:'ただの丸太。' },
    kermit:{ name:'組み立て式の木製椅子',need:180, note:'無垢材と革のような布の椅子。' } } },
  light:{ label:'灯り', items:{
    none:  { name:'持たない',         need:0,   note:'火と空だけ。' },
    candle:{ name:'ろうそくのランタン',need:40, power:.5, note:'小さく揺れる灯り。' },
    oil:   { name:'真鍮のオイルランタン',need:90,power:1.1, note:'油芯の安定した灯り。' } } },
  shelter:{ label:'幕', items:{
    tent:  { name:'三角テント',       need:0,   note:'小さな三角の幕。' },
    tarp:  { name:'テントとタープ',   need:60,  note:'雨の日に薪と火を守る。' } } },
  ext: { label:'消火具', items:{
    bucket:{ name:'水のバケツ',       need:0,   note:'確実。ただし灰が舞い、台が傷む。' },
    pot:   { name:'火消し壺',         need:35,  note:'熾を密閉して消す。消し炭は次の夜の焚き付けになる。' } } },
};
export const PLACES = {
  lake:  { name:'湖畔', sub:'秋・針葉樹と白樺', temp:9,  hum:58, note:'風が止むと、対岸がそのまま映る。' },
  sea:   { name:'海辺', sub:'晩夏・砂浜と岬',   temp:20, hum:72, note:'湿った潮風。火はつきにくい。' },
  river: { name:'渓流', sub:'初夏・森の河原',   temp:16, hum:70, note:'水音が近い。夜は蛍が出る。' },
  snow:  { name:'雪の湖', sub:'冬・凍りかけの水辺', temp:-6, hum:45, note:'空気は乾き、空が深い。' },
};
export const WEATHERS = {
  clear:{ name:'快晴', cloud:.12, hum:-6, wind:.7, mist:.15 },
  cloud:{ name:'薄雲', cloud:.5,  hum:0,  wind:1,  mist:.25 },
  mist: { name:'霧',   cloud:.35, hum:18, wind:.35,mist:1 },
  wind: { name:'風',   cloud:.4,  hum:-4, wind:2.6,mist:.08 },
  rain: { name:'小雨', cloud:.95, hum:24, wind:1,  mist:.6 },
};
export const STARTS = { dusk:{name:'夕方',h:16.8}, night:{name:'宵',h:19.2}, deep:{name:'深夜',h:23.5}, dawn:{name:'明け方',h:4.2} };
export const ACH = {
  first:['はじめての火','焚火を燃え上がらせる'], one:['一本のマッチ','マッチ一本で着ける'], ferro:['火花から','ファイヤースチールで着ける'], bow:['火を熾す','弓きりで着ける'],
  windy:['風の夜','風の強い日に着ける'], rainy:['雨の火','小雨の中で着ける'], relight:['息を吹く','炎が消えたあと、熾から炎を戻す'],
  chop10:['木を読む','芯を十回とらえる'], clean5:['一打','一打で割ることを五回'], kashi:['樫を割る','樫の玉を割る'], feather:['羽根','フェザースティックを三本削る'],
  coffee:['一杯','火でコーヒーを淹れる'], coffee90:['よい一杯','九十点以上で淹れる'], mello:['きつね色','マシュマロをむらなく焼く'], burnt:['炭','マシュマロを燃やす'],
  oki:['熾火','炎のない熾火を十分に育てる'], long:['長い夜','一晩で六時間、火を保つ'], dawn:['夜明け','火のそばで朝を迎える'], fullmoon:['満ちた月','満月に近い夜に焚火をする'], firefly:['蛍','渓流で蛍の時間に居合わせる'], aurora:['極光','雪の湖で空の帯を見る'],
  places:['四つの水辺','すべての場所で火を焚く'], species:['六つの木','六種の薪を燃やす'], trace:['跡を残さない','ごみも灰も残さず帰る'], charcoal:['消し炭','火消し壺で熾を消す'], ten:['十夜','十回、火を焚く'], photo:['一枚','写真を撮る'], sleep:['おやすみ','おやすみタイマーで終える'],
};
