import { events } from './events';
import { formatEventArticleTitle, type EventTitleTemplate } from './event-title';
import type { NewsCategory } from './categories';
export type NewsItem = {
  slug: string; category: NewsCategory; date: string; title: string; summary: string;
  source: string; sourceLabel: string; characters: string[];
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  extraSources?: { label: string; url: string }[];
  updatedDate?: string; updateLog?: { date: string; text: string }[];
  share?: boolean; calendarEventId?: string; relatedSlugs?: string[]; eventTitle?: EventTitleTemplate;
  noindex?: boolean;
};

type NewsInput = Omit<NewsItem, 'title'> & { title?: string };
const newsItems: NewsInput[] = [
  {
    slug: 'chiikawa-bakery-nagoya-2026', category: 'ポップアップ', date: '2026-12-12', updatedDate: '2026-12-12',
    share: true, calendarEventId: 'chiikawa-bakery-nagoya-2026',
    eventTitle: { eventName: 'ちいかわベーカリー NAGOYA POP UP SHOP', venue: '名古屋PARCO' },
    summary: '名古屋PARCO西館8Fで12月11日〜1月11日開催。名古屋限定食パン、年末年始の営業、デジタル整理券の公式案内をまとめました。',
    source: 'https://chiikawabakery.jp/topics/20261124/', sourceLabel: 'ちいかわベーカリー｜NAGOYA POP UP SHOP公式告知',
    extraSources: [{ label: '会場・入場方法の公式案内', url: 'https://chiikawabakery.jp/information-popup_nagoya/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'], sections: [],
  },
  {
    slug: 'chiikawa-9090-popup-2027', category: 'ポップアップ', date: '2026-12-12', updatedDate: '2026-12-12',
    share: true,
    title: '9090×ちいかわ POPUP TOUR｜国内4会場の日程・LINE抽選と入場方法',
    summary: 'ZeroBase渋谷、心斎橋PARCO、福岡PARCO、名古屋PARCOの会期と営業時間、LINE「mogily」の申込日程・本人確認を公式情報から整理。',
    source: 'https://yz-store.com/en/pages/9090-chiikawa', sourceLabel: '9090×ちいかわ｜公式特設ページ',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ'], sections: [],
    relatedSlugs: ['chiikawa-pocket-app-guide-2026'],
  },
  {
    slug: 'chiikawa-sushi-kyoto-takashimaya-2026', category: 'ポップアップ', date: '2026-12-10',
    share: true, calendarEventId: 'chiikawa-sushi-kyoto-takashimaya-2026',
    relatedSlugs: ['chiikawa-sushi-kawagoe-2026', 'chiikawa-sushi-chitose-2026', 'nara-popup-2026'],
    eventTitle: { eventName: 'むちゃうま!!ちいかわ寿司', venue: '京都髙島屋S.C.' },
    summary: '京都髙島屋S.C.（百貨店）7階催会場で12月23日〜1月6日開催。年末年始の営業時間・休館日（1/1・1/2）や同時開催情報をまとめました。',
    source: 'https://chiikawa-info.jp/', sourceLabel: 'ちいかわインフォ｜公式サイト',
    extraSources: [{ label: '京都髙島屋S.C.｜公式サイト', url: 'https://www.takashimaya.co.jp/kyoto/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋'], sections: [],
  },
  {
    slug: 'chiikawa-sushi-kawagoe-2026', category: 'ポップアップ', date: '2026-12-10',
    share: true, calendarEventId: 'chiikawa-sushi-kawagoe-2026',
    relatedSlugs: ['chiikawa-sushi-chitose-2026', 'omiya-popup-2026', 'hanyu-popup-2026'],
    eventTitle: { eventName: 'むちゃうま!!ちいかわ寿司', venue: 'まるひろ川越店' },
    summary: '埼玉県のまるひろ川越店5階催場で12月23日〜1月11日開催。全日程の整理券案内、年末年始の営業時間、税込2,200円ごとのカード特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/muchauma-chiikawasushi/kawagoe/', sourceLabel: 'ちいかわインフォ｜まるひろ川越店会場',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋'], sections: [],
  },
  {
    slug: 'chiikawa-seven-eleven-winter-2026', category: 'コラボ', date: '2026-12-08',
    share: true,
    title: 'セブン-イレブン「冬もちいかわとワクワクしよっ！」開催中｜商品・チャーム・クリアファイル',
    summary: '全国のセブン-イレブンでコラボフード全12品や12/8〜のシャカプニチャーム、12/10〜のA4クリアファイル配布を実施。',
    source: 'https://www.sej.co.jp/cmp/ck2612/', sourceLabel: 'セブン-イレブン｜冬もちいかわとワクワクしよっ！',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ'], sections: [],
  },
  {
    slug: 'chiikawa-permanent-shops-guide-2026', category: '店舗・カフェ', date: '2026-12-08',
    share: true,
    title: 'ちいかわ常設店・カフェまとめ｜ちいかわらんど・レストラン・もぐもぐ本舗の予約と店舗',
    summary: 'ちいかわらんど、ちいかわレストラン、ラーメン豚、ベーカリー、もぐもぐ本舗など全国の公式常設店と予約方法を整理。',
    source: 'https://chiikawa-info.jp/', sourceLabel: 'ちいかわインフォ｜公式サイト',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'シーサー', 'ラッコ'], sections: [],
  },
  {
    slug: 'chiikawa-anime-broadcast-streaming-guide', category: 'アニメ・映画', date: '2026-12-08',
    share: true,
    title: 'アニメ『ちいかわ』放送時間と見逃し配信まとめ｜めざましテレビ・TVer・YouTube',
    summary: 'フジテレビ系『めざましテレビ』（火・金7:38頃）の放送予定と、放送後8:00〜1週間の無料見逃し配信・全話配信サービスを案内。',
    source: 'https://www.anime-chiikawa.jp/', sourceLabel: 'アニメ『ちいかわ』公式サイト',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'], sections: [],
  },
  {
    slug: 'chiikawa-pocket-app-guide-2026', category: 'ゲーム', date: '2026-12-08',
    share: true,
    title: '『ちいかわぽけっと（ちいぽけ）』とは？第5弾グッズ・シリアルコード特典まとめ',
    summary: 'スマホゲーム『ちいかわぽけっと』の基本情報、12/19〜の第5弾グッズ・POP UP STORE連動、ヤカンとストーブのシリアル入力手順を解説。',
    source: 'https://jp.chiikawa-pocket.com/', sourceLabel: 'ちいかわぽけっと公式サイト',
    extraSources: [{ label: 'シリアルコード入力ページ', url: 'https://jp.chiikawa-pocket.com/ja/serial-code/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'omiya-popup-2026', category: 'ポップアップ', date: '2026-12-08',
    share: true, calendarEventId: 'omiya-popup-2026',
    relatedSlugs: ['nara-popup-2026', 'sano-popup-2026', 'ikebukuro-popup-2026'],
    summary: 'そごう大宮店7階催事場で12月18日〜1月12日開催。12/18〜20の入場整理券、年末年始の営業時間、ステッカー・ショッパー特典を案内。',
    source: 'https://chiikawa-info.jp/p26/pus_sgom/', sourceLabel: 'ちいかわインフォ｜そごう大宮店会場',
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜大宮開催告知', url: 'https://x.com/chiikawa_popup/status/2128821170996941153' }],
    characters: [], sections: [],
  },
  {
    slug: 'nara-popup-2026', category: 'ポップアップ', date: '2026-12-08',
    share: true, calendarEventId: 'nara-popup-2026',
    relatedSlugs: ['omiya-popup-2026', 'kyoto-popup-2026'],
    summary: '近鉄百貨店奈良店3階催事場で12月18日〜1月4日開催。12/18〜20の入場整理券、年末年始の営業時間、ステッカー・ショッパー特典を案内。',
    source: 'https://chiikawa-info.jp/p26/pus_kthn/', sourceLabel: 'ちいかわインフォ｜近鉄百貨店奈良店会場',
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜奈良開催告知', url: 'https://x.com/chiikawa_popup/status/2128820959604048339' }],
    characters: [], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-ikebukuro-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-ikebukuro-2026',
    relatedSlugs: ['chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '西武池袋本店' },
    summary: '西武池袋本店1階特設会場で2026年12月19日〜2027年1月17日に開催。第5弾グッズや購入特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/tokyo.html', sourceLabel: 'ちいかわインフォ｜西武池袋本店会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-sendai-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-sendai-2026',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '仙台PARCO' },
    summary: '仙台PARCO1/5Fで2026年12月25日〜2027年1月11日に開催。第5弾グッズや購入特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/sendai.html', sourceLabel: 'ちいかわインフォ｜仙台PARCO会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-tennoji-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-tennoji-2026',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '天王寺ミオ' },
    summary: '天王寺ミオ本館6Fミオラボで2026年12月26日〜2027年1月12日に開催。第5弾グッズや購入特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/osaka.html', sourceLabel: 'ちいかわインフォ｜天王寺ミオ会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-nagoya-2027', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-nagoya-2027',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '名古屋PARCO' },
    summary: '名古屋PARCO西館8Fイベントスペースで2027年1月16日〜1月31日に開催。第5弾グッズや購入特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/nagoya.html', sourceLabel: 'ちいかわインフォ｜名古屋PARCO会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-hakata-2027', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-hakata-2027',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '博多マルイ' },
    summary: '博多マルイ7Fイベントスペースで2027年1月29日〜2月14日に開催。第5弾グッズや購入特典をまとめました。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/fukuoka.html', sourceLabel: 'ちいかわインフォ｜博多マルイ会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  { slug: 'chiikawa-sushi-chitose-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-08', updateLog: [{ date: '2026-12-08', text: '公式X（12/7）の完売・配布終了情報（ノベルティカード全8種・2個セットポーチ・エコバッグ）を追記' }, { date: '2026-12-03', text: '公式Xの整理券案内を反映。LINE申込先・受付開始時刻・有効期限・期間中1人1回の入場条件を追記' }, { date: '2026-12-03', text: '整理券の確認状況を整理し、公式告知と来場者の投稿を追加' }], share: true, calendarEventId: 'chiikawa-sushi-chitose-2026', relatedSlugs: ['asahikawa-popup-2026', 'shimoda-popup-2026', 'sano-popup-2026', 'mizonokuchi-popup-2026'], eventTitle: { eventName: 'ちいかわ寿司', venue: '新千歳空港' }, summary: '2026年12月20日まで開催。全日程のLINE整理券の取り方と、12/7発表のノベルティ・一部グッズ完売状況をまとめました。', source: 'https://chiikawa-info.jp/p26/muchauma-chiikawasushi/new_chitose/', sourceLabel: 'ちいかわインフォ｜新千歳空港会場', characters: [], sections: [], extraSources: [{ label: '新千歳空港｜イベント案内', url: 'https://www.hokkaido-airports.com/ja/new-chitose/spend/event/7956.html' }, { label: 'ちいかわPOP UP STORE公式X｜欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2129747126163030297' }] },
  { slug: 'taichung-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-12', updateLog: [{ date: '2026-12-12', text: '公式Xの開催開始告知を追記' }], noindex: true, title: 'ちいかわポップアップが台湾・台中に登場｜12月12日から', summary: '臺中驛鐵道文化園區 A2で2026年12月12日に開催開始。2027年2月14日まで開催。', source: 'https://chiikawa-info.jp/p26/pus_ticg/index.html', sourceLabel: 'ちいかわインフォ｜台湾・台中会場', extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催開始のお知らせ', url: 'https://x.com/chiikawa_popup/status/2131566875503153425' }], characters: [], sections: [] },
  { slug: "hanyu-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール羽生｜開催期間・整理券情報", summary: "イオンモール羽生で12月13日まで開催中。入場整理券の有無や会場フロア、購入特典の最新案内をまとめました。", source: "https://chiikawa-info.jp/p26/pus_ahny/index.html", sourceLabel: "ちいかわインフォ｜イオンモール羽生会場", characters: [], sections: [] },
  { slug: "narita-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール成田｜開催期間・整理券情報", summary: "イオンモール成田で12月14日まで開催中。入場方法・整理券情報と、会場へのアクセス・特典案内を確認できます。", source: "https://chiikawa-info.jp/p26/pus_anrt/index.html", sourceLabel: "ちいかわインフォ｜イオンモール成田会場", characters: [], sections: [] },
  { slug: "kyoto-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ エキマル ア・ラ・モードJR京都駅西口店｜開催期間・整理券情報", summary: "京都府京都市のエキマル ア・ラ・モードJR京都駅西口店で2026年11月26日〜2026年12月10日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ekky/index.html", sourceLabel: "ちいかわインフォ｜エキマル ア・ラ・モードJR京都駅西口店会場", characters: [], sections: [] },
  { slug: "ikebukuro-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, updatedDate: '2026-12-04', updateLog: [{ date: '2026-12-04', text: '整理券の受付時刻・申込先と通知設定を追加' }], title: "ちいかわポップアップ JR池袋駅｜開催期間・整理券情報", summary: "東京都豊島区のJR池袋駅で2026年11月24日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ikek/index.html", sourceLabel: "ちいかわインフォ｜JR池袋駅会場", characters: [], sections: [] },
  { slug: "asahikawa-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール旭川駅前｜開催期間・整理券情報", summary: "北海道旭川市のイオンモール旭川駅前で2026年11月21日〜2026年12月6日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_aake/index.html", sourceLabel: "ちいかわインフォ｜イオンモール旭川駅前会場", characters: [], sections: [] },
  { slug: "hamamatsu-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール浜松市野｜開催期間・整理券情報", summary: "静岡県浜松市のイオンモール浜松市野で2026年11月20日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ahmi/index.html", sourceLabel: "ちいかわインフォ｜イオンモール浜松市野会場", characters: [], sections: [] },
  { slug: "ota-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール太田｜開催期間・整理券情報", summary: "群馬県太田市のイオンモール太田で2026年11月20日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_amot/index.html", sourceLabel: "ちいかわインフォ｜イオンモール太田会場", characters: [], sections: [] },
  { slug: "naha-popup-2026", category: 'ポップアップ', date: '2026-12-03', title: "ちいかわポップアップ 0%NAHA｜開催期間・整理券情報", summary: "沖縄・那覇市の「0%NAHA（0パーセント那覇）」で2027年2月14日までロングラン開催中。入場整理券・会場案内をまとめました。", source: "https://chiikawa-info.jp/p26/pus_naha/index.html", sourceLabel: "ちいかわインフォ｜0%NAHA会場", characters: [], sections: [] },
  {
    slug: 'shinrifu-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわポップアップが新利府に登場｜12月18日から・整理券情報',
    summary: 'イオンモール新利府で12月18日から開催。開始日が変更され、12月18日〜20日は整理券が案内されています。',
    source: 'https://chiikawa-info.jp/p26/pus_amsr/', sourceLabel: 'ちいかわインフォ｜新利府会場', characters: [], sections: [],
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催期間変更', url: 'https://x.com/chiikawa_popup/status/2128106441043231224' }],
  },
  {
    slug: 'takasaki-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわポップアップが高崎髙島屋に登場｜12月16日から・整理券情報',
    summary: '高崎髙島屋6階で12月16日から開催。12月16日〜20日の入場整理券と購入特典を確認。',
    source: 'https://chiikawa-info.jp/p26/pus_tsts/', sourceLabel: 'ちいかわインフォ｜高崎髙島屋会場', characters: [], sections: [],
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催案内', url: 'https://x.com/chiikawa_popup/status/2128061590385877447' }],
  },
  {
    slug: 'kisarazu-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわポップアップが木更津に登場｜12月16日から・整理券情報',
    summary: 'イオンモール木更津で12月16日から27日まで。12月16日〜20日の入場整理券と購入特典を確認。',
    source: 'https://chiikawa-info.jp/p26/pus_aksr/', sourceLabel: 'ちいかわインフォ｜木更津会場', characters: [], sections: [],
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催案内', url: 'https://x.com/chiikawa_popup/status/2128061041452241257' }],
  },
  {
    slug: 'tsukuccho-2026', category: 'グッズ', date: '2026-12-03',
    title: 'アニメちいかわ つくっチョは12月7日発売｜全4種のチョコ作りキット',
    summary: '溶かしたチョコをトレイに流して作るキット。価格や内容を紹介します。',
    source: 'https://heart-ltd.jp/product/113156/', sourceLabel: '株式会社ハート｜アニメちいかわ つくっチョ', characters: [],
    sections: [
      { heading: 'つくっチョは12月7日発売、税込302円', paragraphs: ['株式会社ハートの「アニメちいかわ つくっチョ」は、2026年12月7日発売予定です。価格は税込302円。発売日は地域や店舗によって異なります。'], bullets: ['発売日：2026年12月7日予定', '価格：302円（税込）', '内容：チョコレートとトレイ・スティック', 'トレイとスティック：全4種類'] },
      { heading: 'チョコを流してキャラクターの形に', paragraphs: ['溶かしたチョコをトレイに流し、固めて作るキットです。トレイは全4種類のうち1つ入り。スティックは同じものが2本入っています。', 'どの種類が入っているかは開封後のお楽しみです。商品ページで材料や作り方、アレルギー情報などを確認してから楽しみましょう。'] },
      { heading: 'どこで買える？', paragraphs: ['メーカーは発売予定日を案内していますが、店舗ごとの入荷状況は異なります。取扱店や在庫は、購入したい店舗でご確認ください。'] },
    ],
  },
  {
    slug: 'chocolate-pouch-2027', category: 'グッズ', date: '2026-12-03',
    title: 'ちいかわポーチギフトは1月11日発売｜刺繍入りポーチとチョコ',
    summary: 'ちいかわ・ハチワレ・うさぎの刺繍入りポーチに、チョコが2個入ります。',
    source: 'https://heart-ltd.jp/product/popular/112098/', sourceLabel: '株式会社ハート｜ちいかわポーチギフト', characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    sections: [
      { heading: 'ポーチギフトは2027年1月11日発売予定', paragraphs: ['「ちいかわポーチギフト」は2027年1月11日発売予定で、税込価格は1,650円です。メーカーによると発売日は地域・店舗によって異なります。'], bullets: ['価格：1,650円（税込）', '内容：準チョコレート2個入り', 'サイズ：幅155×高さ155×奥行き50mm'] },
      { heading: 'ちいかわたちの刺繍と大きなリボン', paragraphs: ['ポーチには大きなリボンが付き、ちいかわ、ハチワレ、うさぎの刺繍が入っています。お菓子を食べた後もポーチとして使えるギフトです。', '商品画像は実物と多少異なる場合があります。取扱店舗や入荷の有無は購入先へご確認ください。'] },
    ],
  },
  {
    slug: 'chocolate-wrapping-tin-2027', category: 'グッズ', date: '2026-12-03',
    title: 'ちいかわチョコラッピング缶は1月11日発売｜チョコ9個入り',
    summary: 'キャラクターをあしらった缶に転写チョコなど9個入り。価格とサイズをまとめました。',
    source: 'https://heart-ltd.jp/product/112100/', sourceLabel: '株式会社ハート｜ちいかわチョコラッピング缶', characters: [],
    sections: [
      { heading: 'チョコラッピング缶は2027年1月11日発売予定', paragraphs: ['株式会社ハートの「ちいかわチョコラッピング缶」は、2027年1月11日発売予定。税込価格は2,268円です。地域や店舗で発売日が異なる場合があります。'], bullets: ['価格：2,268円（税込）', '内容：転写チョコなど9個', '缶のサイズ：幅155×高さ155×奥行き35mm'] },
      { heading: 'ポーチギフトとの違い', paragraphs: ['同じ1月11日発売予定の「ちいかわポーチギフト」は、リボンと刺繍入りのポーチにチョコ2個入りで税込1,650円です。缶とポーチで入れ物や個数が異なります。', '缶のデザインや中身の詳しい内容は、購入前にメーカー公式ページで確認できます。'] },
    ],
    extraSources: [{ label: '株式会社ハート｜ちいかわポーチギフト', url: 'https://heart-ltd.jp/product/popular/112098/' }],
  },
  {
    slug: 'wafer-yell-card-2026', category: 'グッズ', date: '2026-12-03',
    title: 'ちいかわウエハース エールカードは12月発売｜全25種・176円',
    summary: 'いちごクリーム味ウエハースにメタリックカード1枚付き。発売日は月単位で案内されています。',
    source: 'https://www.bandai.co.jp/candy/products/2026/4570117930188000.html', sourceLabel: 'バンダイ キャンディ｜商品情報', characters: [],
    sections: [
      { heading: '発売時期は2026年12月', paragraphs: ['バンダイの「ちいかわ ウエハース エールカードコレクション」は2026年12月発売予定。メーカー希望小売価格は税込176円です。12月3日の確認時点では、公式案内に日付の記載はありません。'], bullets: ['発売時期：2026年12月', '価格：176円（税込・メーカー希望小売価格）', '売場：全国量販店の菓子売場など', '対象年齢：3才以上'] },
      { heading: 'カード全25種、いちごクリーム味', paragraphs: ['メタリックプラカード1枚と、いちごクリーム味ウエハース1枚が入ります。カードはシークレット1種を含む全25種類です。', '公式ページでは店頭の取扱開始日が店舗によって異なる場合があると案内しています。購入時は食品表示もご確認ください。'] },
    ],
  },
  {
    slug: 'shimoda-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわPOP UP STOREが下田に登場｜12月11日から',
    summary: 'イオンモール下田の1階で12月11日から27日まで開催。整理券対象日や車・バスのアクセスをまとめました。',
    source: 'https://chiikawa-info.jp/p26/pus_amsd/index.html', sourceLabel: 'ちいかわインフォ｜下田会場', characters: [],
    sections: [], // 本文は src/content/blog/shimoda-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわインフォ｜POP UP STORE開催一覧', url: 'https://chiikawa-info.jp/pus' }],
  },
  {
    slug: 'mizonokuchi-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: '公式Xの整理券対象日の延長と受付時刻を反映' }, { date: '2026-12-10', text: '公式LINEミニアプリの整理券申込リンクと営業時間（10:30〜19:00）・休館日（12/31〜1/3）を反映' }],
    title: 'ちいかわPOP UP STOREが溝口に登場｜12月11日から',
    summary: 'マルイファミリー溝口の4階で2027年1月10日まで開催。整理券対象日や駅からのアクセス、年末年始の注意点をまとめました。',
    source: 'https://chiikawa-info.jp/p26/pus_mfmg/index.html', sourceLabel: 'ちいかわインフォ｜溝口会場', characters: [],
    sections: [], // 本文は src/content/blog/mizonokuchi-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわインフォ｜POP UP STORE開催一覧', url: 'https://chiikawa-info.jp/pus' }, { label: 'マルイ｜店舗一覧', url: 'https://www.0101.co.jp/stores/' }],
  },
  {
    slug: 'sano-popup-2026', category: 'ポップアップ', date: '2026-12-03',
    title: 'ちいかわPOP UP STOREが佐野に登場｜12月11日から',
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: '公式Xの整理券受付時刻・申込方法を追記' }, { date: '2026-12-12', text: '公式Xの案内に基づき、「Kiramekko Teddy Bear Christmas」3種の完売・再入荷未定情報を追記' }, { date: '2026-12-12', text: '公式Xの案内に基づき、12月12日16:30からのフリー入場を追記' }, { date: '2026-12-03', text: '整理券とアクセス情報を追記' }],
    share: true, calendarEventId: 'sano-popup-2026', relatedSlugs: ['mizonokuchi-popup-2026', 'shimoda-popup-2026', 'mito-popup-2026', 'takasaki-popup-2026'],
    summary: 'イオンモール佐野新都市1階で12月11日〜27日開催。12/11〜13の入場整理券、ステッカー・ショッパー購入特典、アクセスを解説。',
    source: 'https://chiikawa-info.jp/p26/pus_asmn/index.html', sourceLabel: 'ちいかわインフォ｜佐野新都市の開催案内', characters: [],
    sections: [], // 本文は src/content/blog/sano-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜12月12日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2131660737420685360' }, { label: 'ちいかわPOP UP STORE公式X｜12月12日16:30からフリー入場', url: 'https://x.com/chiikawa_popup/status/2131641641144651924' }, { label: 'ちいかわPOP UP STORE 開催会場一覧', url: 'https://chiikawa-info.jp/pus.html' }, { label: 'イオンモール佐野新都市｜開催・購入特典の案内', url: 'https://aeon.jp/sc/sanoshintoshi/event/event_e95397_as.html' }, { label: 'イオンモール佐野新都市 施設情報', url: 'https://www.aeonmall.com/facility/detail/1385/' }, { label: '佐野市｜路線バス時刻表', url: 'https://www.city.sano.lg.jp/material/files/group/107/20260401_01ueshimotakahagi.pdf' }, { label: 'イオン銀行｜佐野新都市店アクセス', url: 'https://map.aeonbank.co.jp/aeonbank/spot/detail?code=0000000831' }],
  },
  {
    slug: 'anime-chiikawa-carddass-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-06', updateLog: [{ date: '2026-12-06', text: '通販での取扱例と在庫確認時点を追記' }],
    title: 'カードダス アニメちいかわは12月4日発売！パックと自販機の違い',
    summary: 'パックは12月4日発売で税込220円。自販機版との違いや通販での取扱例を紹介します。',
    source: 'https://toy.bandai.co.jp/ja/item/01_21097/', sourceLabel: 'BANDAI TOYS｜カードダス アニメちいかわ（パック）', characters: [],
    sections: [
      { heading: 'パック版は12月4日発売', paragraphs: ['バンダイの「カードダス アニメちいかわ（パック）」は、2026年12月4日発売予定です。メーカー希望小売価格は税込220円で、1セットにカードが3枚入っています。'], bullets: ['発売日：2026年12月4日', '価格：220円（税込・メーカー希望小売価格）', '内容：1セット3枚入り、カード全30種', '対象年齢：15才以上'] },
      { heading: 'パック版と自販機版の違い', paragraphs: ['パック版の発売日は12月4日、価格は税込220円です。自販機版は12月上旬発売予定で、価格は税込200円と案内されています。自販機版は日付を特定せず、上旬として確認しましょう。', '入荷日や取扱状況は店舗によって異なる場合があります。購入前には各商品の公式ページや販売店の案内を確認してください。'] },
      { heading: '取扱店舗は？', paragraphs: ['ヨドバシ.comには20パック入りBOXの商品ページがあります。12月6日の確認時点では販売終了と表示されていました。通販での取扱例であり、実店舗での販売や在庫を示すものではありません。', '販売状況は変わります。店頭での取扱いは各店舗に確認してください。'] },
      { heading: 'カードの種類と購入前の確認', paragraphs: ['パック版は全30種。公式案内によると、箔押しやホログラムを使ったカードのほか、めくると別のカードが現れるシークレット仕様もあります。', '欲しい絵柄を選んで購入できる商品か、取扱店舗がどこかは、確認できた公式情報だけでは分かりませんでした。販売条件や在庫は店頭で確認してください。'] },
    ],
    extraSources: [{ label: 'BANDAI TOYS｜カードダス アニメちいかわ（自販機）', url: 'https://toy.bandai.co.jp/ja/item/01_21096/' }, { label: 'ヨドバシ.com｜パック版20パック入りBOX', url: 'https://www.yodobashi.com/product/100000001010084790/' }],
  },
  {
    slug: 'clinic-nurse-mascot-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-08', updateLog: [{ date: '2026-12-08', text: 'タイトル・要約を改善' }, { date: '2026-12-06', text: 'ハチワレの予約・受注生産の条件を追記' }],
    title: 'ちいかわクリニック ナースマスコット全12種｜予約条件と購入制限・特典',
    summary: 'ナース姿のマスコット全12種の予約条件（数量限定・受注生産なし）や購入制限、ちいかわクリニックの特典案内をまとめました。',
    source: 'https://chiikawamarket.jp/collections/chiikawaclinic-nurse-mascot', sourceLabel: 'ちいかわマーケット｜ナースなマスコット一覧',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'シーサー', 'ラッコ', '古本屋', 'カブトムシ', 'オデ', 'ポシェットの鎧さん', 'あのこ'],
    sections: [
      { heading: '受注生産？予約商品の販売条件', paragraphs: ['ちいかわマーケットのナースなハチワレの予約商品は、数量限定で受注生産ではありません。12月6日の公式商品ページに記載された条件です。', 'この条件は確認したハチワレの商品についてのものです。ほかの商品や再販売の条件は、それぞれの公式商品ページをご確認ください。'] },
      { heading: 'ナース姿のキャラクターは全12種', paragraphs: ['ちいかわマーケットの「おだいじにね。マスコット」は、ナース姿のキャラクター全12種が掲載されています。ちいかわ、ハチワレ、うさぎのほか、モモンガやラッコなどのラインアップです。', 'ちいかわ・ハチワレ・うさぎの各商品は税込1,980円。価格はキャラクターによって異なるため、購入前に各商品ページでご確認ください。'] },
      { heading: '予約商品は発送予定と購入条件を確認', paragraphs: ['ハチワレの商品ページでは、2026年11月27日11時からの先行予約と、12月中旬頃からの順次出荷が案内されています。店頭で先に発売される可能性もあるとのことです。', '同ページでは、1会計につき各1個まで、数量限定で受注生産ではないと案内されています。通常商品との同時購入や配送希望日の指定にも制限があります。'] },
      { heading: '在庫は商品ページで確認', paragraphs: ['12月3日の確認時点で、公式ページには売り切れの表示がありました。在庫や販売方法は変わることがあるため、再入荷や購入可否は公式ページでご確認ください。', '12月中旬は予約分の発送予定であり、新たな発売日や再入荷日を示すものではありません。'] },
    ],
    extraSources: [{ label: 'ちいかわマーケット｜ナースなハチワレの商品詳細', url: 'https://chiikawamarket.jp/collections/preorder/products/4571609408703-01' }],
  },
  {
    slug: 'mito-popup-2026', category: 'ポップアップ', date: '2026-12-02', updatedDate: '2026-12-04', updateLog: [{ date: '2026-12-04', text: '整理券の受付時刻・申込先と通知設定を追加' }],
    title: 'ちいかわPOP UP STORE、水戸エクセル本館で12月4日から開催',
    summary: '水戸エクセル本館で12月4日から20日まで開催。お出かけ前に公式案内を確認しましょう。',
    source: 'https://chiikawa-info.jp/p26/pus_mtes/index.html', sourceLabel: 'ちいかわインフォ｜水戸エクセル本館の開催案内', characters: [],
    sections: [{ heading: '開催期間と会場', paragraphs: ['ちいかわPOP UP STOREが、茨城県の水戸エクセル本館で開催されます。開催期間は2026年12月4日（金）から12月20日（日）まで。会場は本館3階の特設会場です。', '販売商品や入場方法などは変更される場合があります。お出かけ前に公式案内をご確認ください。'] }],
  },
];

export const news: NewsItem[] = newsItems.map(item => {
  if (item.eventTitle) {
    const event = events.find(entry => entry.id === item.calendarEventId);
    if (!event) throw new Error(`タイトルの日程が見つかりません: ${item.slug}`);
    return { ...item, title: formatEventArticleTitle(item.eventTitle, event) };
  }
  if (item.category === 'ポップアップ') {
    const event = events.find(entry => entry.id === item.slug);
    if (event) {
      const venue = event.venueLabel || event.title.replace(/^ちいかわPOP UP STORE\s*/, '');
      const topics = item.slug === 'mito-popup-2026' ? ['開催情報'] : ['整理券', 'グッズ', '購入特典'];
      return { ...item, calendarEventId: item.slug, share: true, title: formatEventArticleTitle({ eventName: 'ちいかわPOP UP STORE', venue, topics }, event) };
    }
  }
  if (!item.title) throw new Error(`記事タイトルが未設定です: ${item.slug}`);
  return { ...item, title: item.title };
});
