import { shops } from './shops';

const fushimi = shops.find(shop => shop.id === 'mogumogu-fushimi');
if (!fushimi) throw new Error('Missing Kyoto Fushimi shop record');

export const storeGuides = [{
  ...fushimi,
  place: '伏見稲荷大社の参道',
  address: '京都府京都市伏見区深草稲荷中之町46-1',
  hours: '9:30〜17:30',
  hoursNote: undefined as string | undefined,
  phone: '075-643-0050',
  access: '京阪本線 伏見稲荷駅から徒歩10分、JR奈良線 稲荷駅から徒歩5分。京都市バス南5系統「稲荷大社前」から徒歩5分。',
  officialUrl: 'https://www.chiikawamogumogu.jp/stores/fushimi/',
  facilityUrl: undefined as string | undefined,
  opening: undefined as string | undefined,
  entryNote: '2026年12月25日〜2027年1月11日は、入店にデジタルチケットの事前取得が必要です。公式LINEで来店前日の20時から先着受付。1人1枚、入店は1日1回までです。小学生以下は同伴できますが、会計は申込者のみ1回です。チケットは商品の購入を保証するものではありません。',
  entryUrl: 'https://www.chiikawamogumogu.jp/2026/12/04/post-2857/',
}];
export const storeGuideIds = new Set(storeGuides.map(shop => shop.id));
