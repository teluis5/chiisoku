import { shops } from './shops.ts';
import { landNewYearTicketEvents } from './land-new-year-tickets.ts';
import { clinicBenefits } from './clinic-benefits.ts';
import benefitData from './clinic-benefit-notices.json' with { type: 'json' };
import reports from './stock-reports.json' with { type: 'json' };
import type { StoreNotice } from './store-database';

export const storeNews: (StoreNotice & { storeId: string })[] = [];
const include = (storeId: string, ...notices: StoreNotice[]) => {
  storeNews.push(...notices.map(notice => ({ storeId, ...notice })));
};

include('mogumogu-fushimi',
  { date: '2026-12-04', tag: '入店予約', title: '年末年始は毎日予約制', text: '12月25日〜翌年1月11日が対象。各日の前日20時から公式LINEで先着受付です。', url: 'https://www.chiikawamogumogu.jp/2026/12/04/post-2857/', showUntil: '2027-01-11' },
  { date: '2026-11-28', tag: '配布終了', title: '3周年記念の特典はどちらも終了', text: '税込3,000円以上のアクリルコネクタチャームと、税込8,000円以上のダイカットハンドタオルは配布を終えました。', url: 'https://www.chiikawamogumogu.jp/2026/11/28/2600/' },
  { date: '2026-11-11', tag: '期間終了', title: '11月16日〜20日の先着予約', text: '新商品発売後の混雑対策で、この期間は平日も前日20時から予約を受け付けました。', url: 'https://www.chiikawamogumogu.jp/2026/11/11/post-2807/' },
  { date: '2026-10-30', tag: '期間終了', title: '11月13日〜15日の抽選予約', text: '3周年前後の3日間は、11月1日〜5日に申し込みを受け付け、7日に結果を発表しました。', url: 'https://www.chiikawamogumogu.jp/2026/10/30/post-2496/' },
  { date: '2026-10-23', tag: '入店予約', title: '土日祝の入店にデジタルチケットを導入', text: '10月31日以降の土日祝は前日20時から先着順。申し込み時の位置情報による制限はありません。', url: 'https://www.chiikawamogumogu.jp/2026/10/23/post-2472/' },
  { date: '2026-08-20', tag: '配布終了', title: '夏のコットントートバッグ', text: '8月7日から税込5,000円以上の購入でもらえた特典は配布を終えました。', url: 'https://www.chiikawamogumogu.jp/2026/08/20/post-2247/' },
);

for (const shop of shops.filter(s => ['mogumogu-otaru', 'mogumogu-kawagoe'].includes(s.id))) {
  include(shop.id, {
    date: '2026-12-04', showUntil: '2027-01-11', tag: '入店予約', title: '年末年始は毎日予約制',
    text: '12月25日から翌年1月11日までは、前日の20時から公式LINEで先着受付。小学生以下は同伴でき、会計は申込者が1回だけできます。',
    url: shop.visit!.admissionUrl!,
  });
}
include('mogumogu-kamakura', {
  date: '2026-12-25', showUntil: '2027-01-31', tag: '入店予約', title: '1月12日〜31日も事前抽選',
  text: '1月12日〜17日分は12月28日〜31日、1月18日〜24日分は1月4日〜7日、1月25日〜31日分は1月11日〜14日に公式LINEで受け付けます。各回とも初日の18時から最終日の18時までです。',
  url: 'https://www.chiikawamogumogu.jp/2026/12/25/post-3024/',
}, {
  date: '2026-12-10', showUntil: '2027-01-11', tag: '入店予約', title: '12月21日から1月11日までは事前抽選',
  text: '1月4日〜11日の入店分は12月21日18時から24日18時まで公式LINEで抽選受付。結果発表は12月26日です。',
  url: 'https://www.chiikawamogumogu.jp/2026/12/10/post-2908/',
}, {
  date: '2026-12-14', tag: '購入特典', title: '鎌倉店オープン記念の購入特典',
  text: '12月21日から、税込3,000円以上でアクリルカード（全3種から1点）、税込8,000円以上でテントクロス撥水サコッシュを用意。数量限定で、現在の配布状況は未確認です。',
  url: 'https://www.chiikawamogumogu.jp/2026/12/14/post-2890/',
});
include('baby-castella-nishiki', {
  date: '2026-12-21', tag: '入店予約', title: '1月4日から31日までは先着予約制',
  text: '京都錦店は1月3日までの抽選制から先着順に変わります。1月4日〜31日の来店分は、各日の前日20時からもぐもぐ本舗の公式LINEで受け付けます。',
  url: 'https://x.com/chiikawamgmg/status/2134846590195995087', showUntil: '2027-01-31',
});
include('chiikawa-park-store-osaka', {
  date: '2026-10-23', tag: '購入特典', title: '開店記念のチケット風マルチクリアファイル',
  text: '11月24日の開店時に税込3,300円以上で1枚を配布。レシート合算はできません。なくなり次第終了で、現在の配布状況は未確認です。',
  url: 'https://chiikawapark-tokyo.jp/news/x0e64eb94v/',
});
include('chiikawa-yaki-makuhari', {
  date: '2026-12-24', showUntil: '2027-01-01', tag: '営業時間', title: '大みそかは短縮営業、元日は9時開店',
  text: '12月31日は10:00〜20:00、1月1日は9:00〜21:00です。元日は9:00〜10:00のみ店頭整理券を配布し、10:00からは事前予約制です。',
  url: 'https://x.com/chiikawayaki/status/2136038913110372484',
}, {
  date: '2026-12-25', showUntil: '2027-01-26', tag: '入店予約', title: '幕張の1月の入店予定',
  text: '運営会社の発表では1月11日までと1月22日〜26日が先着予約制、1月12日〜21日は自由入店です。1月22日〜25日は公式サイトの記載が重複しているため、予約リンクと最新案内をご確認ください。',
  url: 'https://prtimes.com/main/html/rd/p/000000030.000157539.html',
}, {
  date: '2026-12-14', showUntil: '2027-01-11', tag: '販売期間', title: '期間限定の3種類がそろう日程',
  text: '公式の販売予定では12月14日〜翌年1月11日が、モモンガ（メープルバターあん）・くりまんじゅう（甘酒ミルククリーム）・ラッコ（キャラメルクリーム）の重なる期間です。',
  url: 'https://www.chiikawa-yaki.com/',
});
for (const id of ['chiikawa-yaki-nagoya', 'chiikawa-yaki-yokohama']) {
  include(id, {
    date: '2026-12-14', showUntil: '2027-01-11', tag: '販売期間', title: '週によって変わる限定メニュー',
    text: '12月14日〜20日と翌年1月4日〜11日はラッコ（キャラメルクリーム）、12月21日〜27日はモモンガ（メープルバターあん）、12月28日〜翌年1月3日はくりまんじゅう（甘酒ミルククリーム）が販売予定です。',
    url: 'https://www.chiikawa-yaki.com/',
  });
}
include('chiikawa-yaki-nagoya', {
  date: '2026-12-25', showUntil: '2027-01-26', tag: '入店予約', title: '名古屋店は1月26日まで営業日すべて予約制',
  text: '12月26日〜1月26日は公式サイトで来店前日の10時から先着受付。当日も空き枠があれば予約できます。12月31日・1月1日は全館休館に伴い休業です。',
  url: 'https://prtimes.com/main/html/rd/p/000000030.000157539.html',
});
for (const id of ['chiikawa-bakery-omokado', 'chiikawa-bakery-osaka', 'chiikawa-bakery-mini']) {
  include(id, {
    date: '2026-12-22', tag: '新商品', title: '1月8日にボンボンドロップシールが登場',
    text: 'スタッフ姿のちいかわたちがデザインされたシールです。税込550円で1人1個まで。数量限定で、なくなり次第終了です。',
    url: 'https://chiikawabakery.jp/topics/20261222_02/',
  });
}
const bakeryHours = 'https://chiikawabakery.jp/20261125_news/';
for (const id of ['chiikawa-bakery-omokado', 'chiikawa-bakery-osaka']) {
  include(id, {
    date: '2026-11-25', showUntil: '2027-01-02', tag: '営業時間', title: '大みそかは短縮営業、元日は休業',
    text: '12月31日は11時〜18時の営業です。1月1日はお休みで、2日から通常営業に戻ります。', url: bakeryHours,
  }, {
    date: '2026-11-02', showUntil: '2026-12-27', tag: '限定メニュー', title: 'サンタパンは12月27日まで',
    text: '11月13日から、ちいかわ・ハチワレ・うさぎのサンタパンを各660円で販売。3個の購入で専用ボックスに入ります。数量限定で、なくなり次第終了です。',
    url: 'https://chiikawabakery.jp/topics/20261102/',
  });
}
include('chiikawa-bakery-mini', {
  date: '2026-11-25', showUntil: '2027-01-03', tag: '営業時間', title: 'クリスマスと年末年始の営業時間',
  text: '12月23日〜25日は10時〜20時30分、31日は10時〜18時。1月1日・2日は休業で、3日は9時30分〜20時です。', url: bakeryHours,
});
for (const [id, text] of [
  ['magical-shinjuku', '12月31日〜1月3日は休館です。1月4日の初売りは11時〜20時です。'],
  ['magical-umeda', '12月31日と1月1日は休館です。1月2日の初売りは10時〜20時。3日から11時〜21時です。'],
  ['magical-nagoya', '12月31日と1月1日は休館です。1月2日の初売りは9時〜20時。3日から10時〜20時です。'],
]) {
  include(id, {
    date: '2026-12-17', announcedAt: '2026-12-17T18:08:59+09:00', showUntil: '2027-01-04',
    tag: '営業時間', title: '年末年始の休館日と初売り', text: text + '混雑により開店が早まる場合があります。',
    url: 'https://x.com/magi_chiikawa/status/2133489626354798596',
  });
}
for (const event of landNewYearTicketEvents) {
  const shop = shops.find(s => s.brand === 'ちいかわらんど' && s.name === event.venueLabel && s.prefecture === event.prefecture);
  if (!shop) throw new Error('Missing New Year shop: ' + event.venueLabel);
  const start = Number(event.start.slice(8, 10));
  const end = Number(event.end.slice(8, 10));
  include(shop.id, {
    date: '2026-12-17', announcedAt: '2026-12-17T18:21:21+09:00', showUntil: event.end, tag: '入店予約',
    title: '2027年初売りは1月' + start + '日' + (end === start ? '' : '〜' + end + '日') + 'が入店予約制',
    text: event.participationNote!, url: event.officialUrl!,
  }, {
    date: event.start, tag: '配布開始日', title: 'お正月カードと招福クリップ（しめ飾り）',
    text: '初売りから、ちいかわ関連商品の購入でお正月カード1枚、税込3,300円以上で招福クリップ1個。ハッピーバッグ2027（未年）とカプセルトイは対象外です。1人1会計につき各1点まで。会計の合算・分割はできず、なくなり次第終了です。',
    url: shop.officialUrl!,
  });
}
for (const shop of shops.filter(s => s.visit)) {
  const notices = benefitData.notices[shop.id as keyof typeof benefitData.notices];
  if (!notices) continue;
  for (const [id, end] of Object.entries(notices)) {
    const benefit = clinicBenefits.find(row => row.id === id);
    if (benefit) include(shop.id, {
      date: end.announcedOn, tag: '配布終了', title: 'クリニック特典「' + benefit.name + '」の配布終了',
      text: 'この店舗での配布終了の案内です。ほかの特典の配布状況は個別にご確認ください。', url: end.url,
    });
  }
}
const daily: Record<string, [string, string]> = {
  'ticket-limit': ['混雑のため入場を制限', '混雑により整理券での入場に切り替わりました。'],
  'tickets-ended': ['当日分の整理券を配布終了', '当日分の整理券は配布終了と案内されました。実際に配り終えた時刻は不明です。'],
  'entry-ended': ['当日の入店受付を終了', '混雑のため、この日の入店受付を終了したと案内されました。'],
  'queue-ended': ['並んでいる方で当日の入店受付を終了', 'この時点で並んでいた方を最後に、この日の受付が終了しました。'],
};
const known = new Set<string>();
for (const row of reports.storeNotices ?? []) {
  const shop = shops.find(s => s.id === row.storeId);
  const owner = /^https:\/\/x\.com\/(\w+)\/status\/\d{19}$/.exec(row.sourceUrl)?.[1];
  if (!daily[row.kind] || !owner || !shop?.handles?.includes(owner) || known.has(row.sourceUrl)
    || !row.announcedAt.endsWith('+09:00') || !Number.isFinite(Date.parse(row.announcedAt))) {
    throw new Error('Invalid daily notice: ' + row.sourceUrl);
  }
  known.add(row.sourceUrl);
  const [title, text] = daily[row.kind];
  include(row.storeId, {
    date: row.announcedAt.slice(0, 10), announcedAt: row.announcedAt, tag: '当日限り',
    title, text: '掲載日当日の案内です。' + text, url: row.sourceUrl,
  });
}
