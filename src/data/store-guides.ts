import { shops } from './shops';
import { fushimiCollections } from './mogumogu-fushimi-goods';

const fushimi = shops.find(shop => shop.id === 'mogumogu-fushimi');
if (!fushimi) throw new Error('Missing Kyoto Fushimi shop record');

export const storeGuides = [{
  ...fushimi,
  checkedAt: '2026-12-17',
  place: '伏見稲荷大社の参道',
  intro: '舞妓さんやきつねに扮したちいかわたちのグッズを扱うお店。京都伏見店限定のお菓子や雑貨のほか、記念撮影を楽しめるスポットもあります。',
  illustration: '/mogumogu-fushimi.svg',
  address: '〒612-0807 京都府京都市伏見区深草稲荷中之町46-1',
  hours: '9:30〜17:30',
  phone: '075-643-0050',
  servicePhone: '0120-975-316',
  serviceHours: '平日10:00〜17:00',
  facts: [
    ['営業日', '年中無休。季節や混雑状況などにより営業時間が変わることがあります。'],
    ['お支払い', '現金、クレジットカード、電子マネー、バーコード決済'],
    ['商品の取り置き', '取り置き・取り寄せともに受け付けていません。'],
    ['飲食スペース', 'お菓子や雑貨を販売する物販店です。カフェの営業はありません。'],
    ['駐車場・駐輪場', '専用スペースはありません。周辺の有料駐車場などを利用してください。'],
  ],
  map: { lat: 34.96799, lng: 135.77104 },
  landmark: '本町通と神幸道が交わる角。白い壁と格子、ピンクののれんが目印です。',
  routes: [
    { line: 'JR奈良線', stop: '稲荷駅', minutes: 5, directions: '改札を出て左へ。本町通を北に進み、神幸道との交差点を右に曲がるとすぐです。' },
    { line: '京阪本線', stop: '伏見稲荷駅', minutes: 10, directions: '伏見稲荷大社方面に向かい、稲荷橋とJRの踏切を渡ります。本町通を越えてすぐ左手です。' },
    { line: '京都市バス 南5系統', stop: '稲荷大社前', minutes: 5, directions: 'バス停から伏見稲荷大社方面へ。京阪の線路を越えたら、稲荷橋の方向へ進みます。' },
  ],
  officialUrl: 'https://www.chiikawamogumogu.jp/stores/fushimi/',
  faqUrl: 'https://www.chiikawamogumogu.jp/contact/',
  entry: [
    { when: '土・日・祝日', rule: '事前予約が必要', detail: '2026年10月31日からのルールです。予定枚数に達すると受付終了。予約したスマホを持参してください。' },
    { when: '2026年12月25日〜2027年1月11日', rule: '平日も事前予約が必要', detail: '毎日、入店は1人1回まで。初日の受付は12月24日20時からです。予定が変わったら取得後もキャンセルできます。' },
    { when: '上記以外の平日', rule: '混雑時は整理券を配布する場合あり', detail: '原則は通常入店です。混み具合によっては当日分の配布が終わることもあります。' },
  ],
  reservation: '予約が必要な日は、来店前日の20時から「ちいかわもぐもぐ本舗」公式LINEでデジタルチケットを取得します。受付は先着順です。',
  conditions: 'チケットは1人1枚。小学生以下は同伴できます。会計は申込者のみ1回です。入店できても、希望の商品を購入できるとは限りません。',
  notices: [
    { date: '2026-12-16', tag: '当日限り', title: '混雑のため入場を制限', text: '12月16日は整理券による入場制限が案内されました。', url: 'https://x.com/chiikawamgmg/status/2132991248969482295' },
    { date: '2026-12-15', announcedAt: '2026-12-15T17:00:37+09:00', tag: '当日限り', title: '当日分の整理券を配布終了', text: '12月15日は整理券による入場制限が続く中、当日分の配布が終了しました。実際に配布が終了した時刻は不明です。', url: 'https://x.com/chiikawamgmg/status/2132747642606121289' },
    { date: '2026-12-14', announcedAt: '2026-12-14T16:24:33+09:00', tag: '当日限り', title: '当日分の整理券を配布終了', text: '12月14日も混雑による入場制限があり、当日分の配布が終了しました。実際に配布が終了した時刻は不明です。', url: 'https://x.com/chiikawamgmg/status/2132376177704632564' },
    { date: '2026-12-04', tag: '入店予約', title: '年末年始は毎日予約制', text: '12月25日〜翌年1月11日が対象。各日の前日20時から公式LINEで先着受付です。', url: 'https://www.chiikawamogumogu.jp/2026/12/04/post-2857/', showUntil: '2027-01-11' },
    { date: '2026-11-28', tag: '配布終了', title: '3周年記念の特典はどちらも終了', text: '税込3,000円以上のアクリルコネクタチャームと、税込8,000円以上のダイカットハンドタオルは配布を終えました。', url: 'https://www.chiikawamogumogu.jp/2026/11/28/2600/' },
    { date: '2026-11-11', tag: '期間終了', title: '11月16日〜20日の先着予約', text: '新商品発売後の混雑対策で、この期間は平日も前日20時から予約を受け付けました。', url: 'https://www.chiikawamogumogu.jp/2026/11/11/post-2807/' },
    { date: '2026-10-30', tag: '期間終了', title: '11月13日〜15日の抽選予約', text: '3周年前後の3日間は、11月1日〜5日に申し込みを受け付け、7日に結果を発表しました。', url: 'https://www.chiikawamogumogu.jp/2026/10/30/post-2496/' },
    { date: '2026-10-23', tag: '入店予約', title: '土日祝の入店にデジタルチケットを導入', text: '10月31日以降の土日祝は前日20時から先着順。申し込み時の位置情報による制限はありません。', url: 'https://www.chiikawamogumogu.jp/2026/10/23/post-2472/' },
    { date: '2026-08-20', tag: '配布終了', title: '夏のコットントートバッグ', text: '8月7日から税込5,000円以上の購入でもらえた特典は配布を終えました。', url: 'https://www.chiikawamogumogu.jp/2026/08/20/post-2247/' },
  ],
  branch: '京都伏見店',
  goodsIntro: '「舞妓さんなみんな」のマスコットは全3種で各2,530円。1,000円以内のおみやげなら、京都伏見店限定の缶バッジやマスキングテープもあります。',
  collections: fushimiCollections,
}];

export const storeGuideIds = new Set(storeGuides.map(shop => shop.id));
