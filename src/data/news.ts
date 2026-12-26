import { events } from './events.ts';
import { updatesFor } from './editorial-updates.ts';
import automatedNews from './automated-news.json' with { type: 'json' };
import { formatEventArticleTitle, type EventTitleTemplate } from './event-title.ts';
import type { NewsCategory } from './categories';
import { pressReleaseImages, type PressReleaseImage } from './press-release-images.ts';
export type NewsItem = {
  slug: string; category: NewsCategory; date: string; title: string; summary: string;
  source: string; sourceLabel: string; characters: string[];
  articleImage?: PressReleaseImage;
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  extraSources?: { label: string; url: string }[];
  updatedDate?: string; updateLog?: { date: string; text: string }[];
  share?: boolean; calendarEventId?: string; relatedSlugs?: string[]; eventTitle?: EventTitleTemplate;
  noindex?: boolean;
};

type NewsInput = Omit<NewsItem, 'title'> & { title?: string };
const newsItems: NewsInput[] = [
  {
    slug: 'chiikawa-simple-series-december-2026', category: 'グッズ', date: '2026-12-17', updatedDate: '2026-12-17',
    title: 'ちいかわのシンプルシリーズ新作は12月18日から｜ミニリュック・Tシャツ・スウェット',
    summary: 'ちいかわグッズ公式Xが案内した新商品をまとめて紹介。トリオのミニリュックをはじめ、刺繍シンプルシリーズのTシャツとハーフジップスウェットの発売情報やラインナップを、公式案内とあわせて確認できます。',
    source: 'https://x.com/chiikawa_kouhou/status/2133110630798503978', sourceLabel: 'ちいかわグッズ公式X｜ミニリュック',
    extraSources: [
      { label: 'ちいかわグッズ公式X｜Tシャツ', url: 'https://x.com/chiikawa_kouhou/status/2133110379480043520' },
      { label: 'ちいかわグッズ公式X｜ハーフジップスウェット', url: 'https://x.com/chiikawa_kouhou/status/2133110127951556634' },
      { label: 'スパイラルキュート｜ちいかわらんど案内', url: 'https://chiikawa-info.jp/ck_land.html' },
    ],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    sections: [
      { heading: 'ミニリュックとTシャツ', paragraphs: ['ミニリュックはトリオのシンプルシリーズ。Tシャツはちいかわ、ハチワレ、うさぎの刺繍シンプルシリーズで、サイズはM・L・XLです。'] },
      { heading: 'ハーフジップスウェットも登場', paragraphs: ['ハーフジップスウェットは刺繍シンプルシリーズの「DAILY LIFE」と「トリオ」で、サイズはM・Lです。'] },
      { heading: '12月18日から順次発売', paragraphs: ['公式Xによると、いずれもちいかわらんど、ちいかわマーケット、トーキングほかで12月18日（金）から順次発売予定です。取り扱いと発売日の詳細は各公式案内をご確認ください。'] },
    ],
  },
  {
    slug: 'chiikawa-chiipla-bicycle-2026', category: 'グッズ', date: '2026-12-17', updatedDate: '2026-12-17',
    share: true,
    title: 'ちいプラ「ちいかわと自転車」「ハチワレと自転車」｜12月18日11時から先行予約',
    summary: '組み立てて楽しむ「ちいプラ」のちいかわ自転車2商品を解説。2026年12月18日に公式通販で始まった先行予約の詳細に加え、各商品の税込価格と12月25日からの順次発売予定をわかりやすくまとめました。',
    source: 'https://x.com/chiikawa_kouhou/status/2128817762730721685', sourceLabel: 'ちいかわグッズ公式X｜ちいプラ自転車',
    extraSources: [
      { label: 'ちいかわマーケット｜ちいかわと自転車', url: 'https://chiikawamarket.jp/products/4571609412267' },
      { label: 'ちいかわマーケット｜ハチワレと自転車', url: 'https://chiikawamarket.jp/products/4571609412274' },
    ],
    characters: ['ちいかわ', 'ハチワレ'],
    sections: [
      { heading: '公式通販では12月18日11時から', paragraphs: ['ちいかわマーケットでは、12月18日（金）11時に先行予約の販売開始予定です。公式Xは12月25日（金）からちいかわらんどほかで順次発売と案内しています。店舗ごとの取り扱いと発売日は公式案内をご確認ください。', '通販の商品ページでは、2商品とも12月25日以降に順次お届け、1会計につき各1個までと案内されています。'] },
      { heading: 'ちいかわと自転車は1,650円、ハチワレと自転車は1,980円', paragraphs: ['価格はいずれも税込です。ちいプラは作品の場面を組み立てて再現するプラキット。ちいかわ版には本体と自転車、ハチワレ版には本体と自転車、二輪自転車が入っています。'] },
    ],
  },
  {
    slug: 'chiikawa-tempozan-photo-party-2026', category: 'コラボ', date: '2026-12-17', updatedDate: '2026-12-17',
    share: true,
    title: 'ちいかわ むちゃフォトパーティ!! が天保山で12月19日｜撮影会の整理券とARラリー',
    summary: '大阪・天保山マーケットプレースで2026年12月19日に開催されたちいかわイベントの案内記録。写真撮影会の参加券配布方法や各回の開催時間、ARラリーの受付場所・参加手順をまとめています。',
    source: 'https://www.kaiyukan.com/thv/marketplace/news/20829.html', sourceLabel: '天保山マーケットプレース公式｜クリスマスイベント',
    extraSources: [{ label: 'ちいかわグッズ公式X｜天保山開催告知', url: 'https://x.com/chiikawa_kouhou/status/2132694641535590750' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    sections: [
      { heading: '12月19日に写真撮影会を開催', paragraphs: ['「ちいかわ むちゃフォトパーティ!!」は大阪市港区の天保山マーケットプレースで12月19日（土）に開催予定です。参加無料で、ちいかわ、ハチワレ、うさぎの撮影会は3階ロタンダステージで11時・13時・15時から、各回約30分です。', '撮影会は各回50組、合計150組。撮影には当日配布のイベント参加券と、お手持ちのカメラが必要です。参加券は9時から正面玄関で配布し、列が途切れ次第、10時以降は3階ロタンダステージ後方で残りを配布します。配布時間は混雑状況で前後する場合があります。', '参加券は各回の時間を選べ、1組1枚までです。撮影会への案内は券の番号順ではなく、会場に戻った順です。参加券に記載された公演以降は無効です。'] },
      { heading: '館内を巡るちいかわARラリー', paragraphs: ['ARラリーは10時〜16時、新規受付は15時30分まで。スマートフォンで館内のARポイントを巡ります。景品の受け取りには引換券が必要で、3階ロタンダステージ北側で交換します。引換券は先着300名で配布終了となります。配布終了後もARラリーは遊べます。', '景品引換券も9時から正面玄関で配布し、列が途切れ次第、10時以降は3階ロタンダステージ後方で残りを配布します。変更や中止の可能性があるため、当日は公式案内をご確認ください。'] },
    ],
  },
  {
    slug: 'chiikawa-bakery-mini-daimaru-tokyo-2026', category: '店舗・カフェ', date: '2026-12-17', updatedDate: '2026-12-18',
    share: true,
    title: 'ちいかわベーカリー mini 大丸東京店に初日訪問！店内・パン・グッズを写真で紹介',
    summary: '2026年12月18日にオープンした「ちいかわベーカリー mini」の初日訪問レポート。ピンク色の店内の雰囲気や食品・グッズ売り場の様子、見かけたアイテムを現地写真とともに詳しく紹介しています。',
    source: 'https://chiikawabakery.jp/information-mini/', sourceLabel: 'ちいかわベーカリー公式｜mini 店舗・整理券案内',
    extraSources: [
      { label: 'ちいかわベーカリー公式｜オープン告知', url: 'https://chiikawabakery.jp/topics/20261127/' },
      { label: 'ちいかわベーカリーTOKYO公式X｜整理券実施日の告知', url: 'https://x.com/chiikawabakery' },
      { label: '公式X｜12月26日のデジタル整理券', url: 'https://x.com/chiikawabakery/status/2136416666577666414' },
      { label: '公式X｜12月18日のデジタル整理券', url: 'https://x.com/chiikawabakery/status/2133117429933072473' },
      { label: '公式X｜店舗へのアクセス', url: 'https://x.com/chiikawabakery/status/2133124991940173985' },
    ],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    relatedSlugs: ['chiikawa-bakery-nagoya-2026', 'chiikawa-permanent-shops-guide-2026'],
    sections: [
      { heading: '大丸東京店の地下1階にオープン', paragraphs: ['ちいかわベーカリー mini は2026年12月18日（金）、大丸東京店の地下1階「ほっぺタウン」内にオープンしました。住所は東京都千代田区丸の内1-9-1。営業時間は10時〜20時で、休業日は施設に準じます。'] },
      { heading: '初日の整理券は8時から発行可能', paragraphs: ['公式ページでは、オープンから当面はデジタル整理券で案内するとしています。公式Xによると、12月18日の整理券は当日8時から発行可能で、発券後の日程変更は受け付けないと案内されています。最新の発券方法は公式Xでご確認ください。'] },
      { heading: 'mini 限定の3種セット', paragraphs: ['「ちいかわベーカリー mini set」は税込1,770円。ちいかわ、ハチワレ、うさぎのお顔パンがオリジナルBOXに入ったセットです。公式案内では、お顔パンの単品販売はなく、3種セットのみの販売です。'] },
    ],
  },
  {
    slug: 'chiikawa-ramen-buta-shibuya-closing-2027', category: '店舗・カフェ', date: '2026-12-17', updatedDate: '2026-12-17',
    share: true,
    title: 'ちいかわラーメン 豚 渋谷PARCO店は2027年1月31日で営業終了｜シーサーのスタンプは池袋へ',
    summary: '「ちいかわラーメン 豚 渋谷PARCO店」は2027年1月31日をもって営業終了と案内されています。シーサーのスタンプは2月1日から池袋PARCO店で押せるため、今後の来店やスタンプ集めの確認に役立ちます。',
    source: 'https://x.com/chiikawaramenSB/status/2133124985153519642', sourceLabel: 'ちいかわラーメン 豚 渋谷PARCO店公式X｜営業終了とスタンプ変更',
    extraSources: [
      { label: 'PARCO CAFE｜店舗案内（終了日は公式Xを参照）', url: 'https://cafe.parco.jp/event/information/chiikawaramenbuta_shibuya?area=029979' },
      { label: 'LivePocket｜渋谷PARCO店の待機列整理券', url: 'https://livepocket.jp/t/chiikawaramen_shibuya' },
      { label: '渋谷PARCO｜年末年始の営業時間', url: 'https://shibuya.parco.jp/pnews/detail/?id=39457' },
    ],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'シーサー'],
    relatedSlugs: ['chiikawa-permanent-shops-guide-2026'],
    sections: [
      { heading: '渋谷PARCO店は2027年1月31日まで', paragraphs: ['期間限定で営業している「ちいかわラーメン 豚」渋谷PARCO店は、2027年1月31日（日）に営業を終了します。店舗は渋谷PARCOの地下1階です。', '訪問前には公式Xと店舗案内で、当日の営業や入店方法を確認してください。'] },
      { heading: 'シーサーのスタンプは2月1日から池袋PARCO店へ', paragraphs: ['渋谷PARCO店で使用していた「シーサー」のスタンプは、2027年2月1日（月）から池袋PARCO店で押せると公式Xが案内しています。渋谷店の終了後にスタンプを集める方は、押印場所の変更にご注意ください。'] },
    ],
  },
  {
    slug: 'chiikawa-mogumogu-kamakura-2026', category: '店舗・カフェ', date: '2026-12-17', updatedDate: '2026-12-26',
    share: true,
    title: 'ちいかわもぐもぐ本舗 鎌倉店が12月21日オープン｜入店予約と購入ノベルティ',
    summary: '2026年12月21日に開店した「ちいかわもぐもぐ本舗 鎌倉店」のオープン情報。2027年1月31日までの入店抽選日程と、店頭購入額に応じてもらえるアクリルカード・サコッシュの案内をわかりやすくまとめました。',
    source: 'https://www.chiikawamogumogu.jp/2026/12/25/post-3024/', sourceLabel: 'ちいかわもぐもぐ本舗｜鎌倉店の1月12日〜31日の予約日程',
    extraSources: [
      { label: '鎌倉店公式｜店舗情報', url: 'https://www.chiikawamogumogu.jp/stores/kamakura/' },
      { label: '公式X｜鎌倉店限定の大仏なぬいぐるみ', url: 'https://x.com/chiikawamgmg/status/2133366604582826376' },
      { label: '公式X｜鎌倉店のグッズラインナップ', url: 'https://x.com/chiikawamgmg/status/2132279674130608395' },
      { label: '公式｜鎌倉店の事前入店予約スケジュール', url: 'https://www.chiikawamogumogu.jp/2026/12/10/post-2908/' },
      { label: '公式｜年末年始の入店方法と空き枠の案内', url: 'https://www.chiikawamogumogu.jp/2026/12/23/post-3003/' },
      { label: '公式X｜鎌倉店オープン記念ノベルティ', url: 'https://x.com/chiikawamgmg/status/2132287047943528708' },
      { label: '公式X｜ノベルティの配布条件', url: 'https://x.com/chiikawamgmg/status/2132287410809553215' },
      { label: '公式X｜オンラインストアのサンクスカード', url: 'https://x.com/chiikawamgmg/status/2132281178992296311' },
    ],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    relatedSlugs: ['chiikawa-permanent-shops-guide-2026'],
    sections: [
      { heading: '鎌倉店の場所と営業時間', paragraphs: ['ちいかわもぐもぐ本舗の鎌倉店は2026年12月21日（月）にオープンしました。住所は神奈川県鎌倉市小町2丁目10-18 二の鳥居ビル1F。公式ページでは営業時間を10時〜18時、JR鎌倉駅から徒歩3分と案内しています。営業時間は状況により変更される場合があります。'] },
      { heading: '1月31日までの入店は事前予約制', paragraphs: ['12月21日（月）〜2027年1月31日（日）は、ちいかわもぐもぐ本舗のLINE公式アカウントで事前入店予約の抽選を行います。12月21日〜27日入店分の申込は12月7日18時〜10日18時で終了し、結果は12日に発表されました。12月28日〜1月3日入店分の申込は12月14日18時〜17日18時、結果発表は19日です。', '1月4日〜11日入店分は12月21日18時〜24日18時に申込み、26日に結果発表予定です。1月11日までの入店分は、空き枠がある場合に限り、来店前日の20時から公式LINEで先着受付があります。', '1月12日〜17日分は12月28日〜31日、1月18日〜24日分は1月4日〜7日、1月25日〜31日分は1月11日〜14日に抽選を受け付けます。各期間とも初日の18時に受付開始、最終日の18時に締め切ります。結果発表は順に1月2日、9日、16日です。2月1日以降に入場制限を行う場合は、公式サイトやSNSで改めて告知されます。'] },
      { heading: '店頭購入のオープン記念ノベルティ', paragraphs: ['12月21日から、税込3,000円以上でアクリルカード、税込8,000円以上でアクリルカードとテントクロス撥水サコッシュが案内されています。カードは全3種から選べません。なくなり次第終了で、1人1会計につき各1点まで、会計の分割はできません。オンラインストアでの購入は対象外です。'] },
      { heading: 'オンラインストアは特別デザインのサンクスカード', paragraphs: ['公式Xによると、12月21日以降に出荷するオンラインストアの荷物に、鎌倉店オープン記念のサンクスカードを同梱します。なくなり次第終了です。対象の基準は注文日ではなく出荷日です。'] },
    ],
  },
  {
    slug: 'chiikawa-rubber-strap-keyholders-2026', category: 'グッズ', date: '2026-12-17', updatedDate: '2026-12-23',
    share: true,
    title: 'ちいかわ ラバーストラップキーホルダーは全8種｜12月18日から順次発売',
    summary: 'ちいかわたち8キャラクターの「ラバーストラップキーホルダー」新商品情報を紹介。全8種のラインナップ、各税込770円、カラビナとU字ナスカンの仕様、単品・複数を連ねる使い方を確認できます。',
    source: 'https://x.com/chiikawa_market/status/2132760092680532211', sourceLabel: 'ちいかわマーケット公式X｜ラバーストラップ発売告知',
    extraSources: [{ label: 'ちいかわグッズ公式X｜ラバーストラップ発売案内', url: 'https://x.com/chiikawa_kouhou/status/2133109875299275076' }, { label: 'ちいかわマーケット｜ちいかわの商品ページ', url: 'https://chiikawamarket.jp/collections/chiikawa/products/4571609419914' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋'],
    sections: [
      { heading: '全8キャラクターのラバーストラップ', paragraphs: ['ちいかわ、ハチワレ、うさぎ、モモンガ、くりまんじゅう、ラッコ、シーサー、古本屋の全8種です。ちいかわマーケットでは各税込770円、1会計につき各1個まで購入できると案内されています。カラビナとU字ナスカンが付き、単品で付けたり、複数を連ねたりできる仕様です。'] },
      { heading: '発売日は取り扱い先で確認', paragraphs: ['公式案内では、12月18日（金）からちいかわらんど、ちいかわマーケットほかで順次発売。ちいかわマーケットでは同日11時から販売開始と案内されていました。店舗ごとの取り扱いと発売日は公式案内をご確認ください。'] },
    ],
  },
  {
    slug: 'chiikawa-seven-cafe-cups-2026', category: 'コラボ', date: '2026-12-14',
    share: true,
    title: 'セブンカフェ×ちいかわカップは全2種｜ホットカフェラテR・Lのデザイン・価格',
    summary: '2026年12月4日から順次登場したセブンカフェのちいかわコラボカップ全2種を紹介。ホットカフェラテR・Lの価格やデザインの違い、店舗ごとの切り替え時期、関連コラボフェアの公式案内をわかりやすくまとめました。',
    source: 'https://www.sej.co.jp/cmp/ck2612/collabo.html', sourceLabel: 'セブン‐イレブン｜ちいかわコラボ商品（セブンカフェ）',
    extraSources: [{ label: 'セブン‐イレブン・ジャパン｜コラボフェア公式ニュースリリース', url: 'https://www.sej.co.jp/company/news_release/news/2026/20261124.html' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'], sections: [],
    relatedSlugs: ['chiikawa-seven-eleven-winter-2026'],
  },
  {
    slug: 'chiikawa-bakery-nagoya-2026', category: 'ポップアップ', date: '2026-12-12', updatedDate: '2026-12-12',
    share: true, calendarEventId: 'chiikawa-bakery-nagoya-2026',
    eventTitle: { eventName: 'ちいかわベーカリー NAGOYA POP UP SHOP', venue: '名古屋PARCO' },
    summary: '名古屋PARCO西館8階で2026年12月11日〜2027年1月11日に開催されるちいかわベーカリー NAGOYA POP UP SHOPの公式案内。名古屋限定食パンや年末年始の営業時間、デジタル整理券の申込方法を確認できます。',
    source: 'https://chiikawabakery.jp/topics/20261124/', sourceLabel: 'ちいかわベーカリー｜NAGOYA POP UP SHOP公式告知',
    extraSources: [{ label: '会場・入場方法の公式案内', url: 'https://chiikawabakery.jp/information-popup_nagoya/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'], sections: [],
  },
  {
    slug: 'chiikawa-9090-popup-2027', category: 'ポップアップ', date: '2026-12-12', updatedDate: '2026-12-12',
    share: true,
    title: '9090×ちいかわ POPUP TOUR｜国内4会場の日程・LINE抽選と入場方法',
    summary: '9090×ちいかわ POPUP TOURの国内4会場（ZeroBase渋谷・心斎橋PARCO・福岡PARCO・名古屋PARCO）の会期と営業時間、LINE「mogily」による事前抽選・先着申込日程、本人確認条件を公式情報から整理しました。',
    source: 'https://yz-store.com/en/pages/9090-chiikawa', sourceLabel: '9090×ちいかわ｜公式特設ページ',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ'], sections: [],
    relatedSlugs: ['chiikawa-pocket-app-guide-2026'],
  },
  {
    slug: 'chiikawa-sushi-kyoto-takashimaya-2026', category: 'ポップアップ', date: '2026-12-10', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: '京都会場の公式案内をもとに開場時刻と整理券対象日を更新。' }, { date: '2026-12-13', text: '京都髙島屋S.C.で同期間に開催される「ちいかわ POP UP STORE」の公式X告知を追記。寿司企画とは別企画として案内。' }, { date: '2026-12-13', text: 'むちゃうま!!ちいかわ寿司 POP UP STOREの京都開催について、公式X投稿を出典に追加。' }],
    share: true, calendarEventId: 'chiikawa-sushi-kyoto-takashimaya-2026',
    relatedSlugs: ['chiikawa-sushi-kawagoe-2026', 'chiikawa-sushi-chitose-2026', 'nara-popup-2026'],
    eventTitle: { eventName: 'むちゃうま!!ちいかわ寿司', venue: '京都髙島屋S.C.' },
    summary: '京都髙島屋S.C.（百貨店）7階催会場で2026年12月23日〜2027年1月6日に開催されるむちゃうま!!ちいかわ寿司 POP UP STOREの情報。開場時刻や整理券対象日、年末年始の休業日（1/1・1/2）と別企画の同時開催をまとめています。',
    source: 'https://chiikawa-info.jp/p26/muchauma-chiikawasushi/kyoto_tk/', sourceLabel: 'むちゃうま!!ちいかわ寿司 POP UP STORE｜京都会場公式案内',
    extraSources: [{ label: '今回の京都開催告知｜ちいかわPOP UP STORE公式X', url: 'https://x.com/chiikawa_popup/status/2130591906505818348' }, { label: '京都髙島屋S.C.｜公式サイト', url: 'https://www.takashimaya.co.jp/kyoto/' }, { label: 'ちいかわPOP UP STORE公式X｜京都開催のお知らせ（別企画）', url: 'https://x.com/chiikawa_popup/status/2130592121719783611' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋'], sections: [],
  },
  {
    slug: 'chiikawa-sushi-kawagoe-2026', category: 'ポップアップ', date: '2026-12-10',
    share: true, calendarEventId: 'chiikawa-sushi-kawagoe-2026',
    relatedSlugs: ['chiikawa-sushi-chitose-2026', 'omiya-popup-2026', 'hanyu-popup-2026'],
    eventTitle: { eventName: 'むちゃうま!!ちいかわ寿司', venue: 'まるひろ川越店' },
    summary: '埼玉県川越市のまるひろ川越店5階催場で2026年12月23日〜2027年1月11日に開催されるむちゃうま!!ちいかわ寿司の会場案内。全日程の入場整理券、年末年始の営業時間、税込2,200円ごとのカード特典を詳しくまとめました。',
    source: 'https://chiikawa-info.jp/p26/muchauma-chiikawasushi/kawagoe/', sourceLabel: 'ちいかわインフォ｜まるひろ川越店会場',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋'], sections: [],
  },
  {
    slug: 'chiikawa-seven-eleven-winter-2026', category: 'コラボ', date: '2026-12-08', updatedDate: '2026-12-22',
    share: true,
    title: 'セブン-イレブン「冬もちいかわとワクワクしよっ！」開催中｜商品・チャーム・クリアファイル',
    summary: 'セブン-イレブンのちいかわコラボ。12/3から対象チョコ菓子2個でシャカプニチャーム、12/8から対象飲料2本でチャーム、12/10 10:00から対象アイス2個でA4クリアファイル。店頭販売とセブンネットの案内も紹介します。',
    updateLog: [{ date: '2026-12-22', text: '店頭特典3種の配布期間・購入条件と限定雑貨の販売先を公式情報に合わせて訂正。' }],
    source: 'https://www.sej.co.jp/cmp/ck2612/', sourceLabel: 'セブン-イレブン｜冬もちいかわとワクワクしよっ！',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ'], sections: [],
  },
  {
    slug: 'chiikawa-permanent-shops-guide-2026', category: '店舗・カフェ', date: '2026-12-08', updatedDate: '2026-12-21',
    share: true,
    title: 'ちいかわ常設店・カフェの選び方｜グッズだけの入場と近くの2軒を回るコツ',
    summary: 'ちいかわらんど、ちいかわレストラン、ちいかわラーメン 豚、ちいかわベーカリー、ちいかわもぐもぐ本舗などの公式ショップや飲食店を紹介。全国の店舗一覧と、入店・予約方法の確認先を案内します。',
    source: 'https://chiikawa-info.jp/', sourceLabel: 'ちいかわインフォ｜公式サイト',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'シーサー', 'ラッコ'], sections: [],
  },
  {
    slug: 'chiikawa-anime-broadcast-streaming-guide', category: 'アニメ・映画', date: '2026-12-08',
    share: true,
    title: 'アニメ『ちいかわ』放送時間と見逃し配信まとめ｜めざましテレビ・TVer・YouTube',
    summary: 'フジテレビ系『めざましテレビ』（火・金7:38頃）で放送中のアニメ『ちいかわ』の放送予定を案内。放送後8:00から1週間楽しめる無料見逃し配信や、過去のエピソードを視聴できる全話配信サービスもまとめて確認できます。',
    source: 'https://www.anime-chiikawa.jp/', sourceLabel: 'アニメ『ちいかわ』公式サイト',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ'], sections: [],
  },
  {
    slug: 'chiikawa-pocket-app-guide-2026', category: 'ゲーム', date: '2026-12-08',
    share: true,
    title: '『ちいかわぽけっと（ちいぽけ）』とは？第5弾グッズ・シリアルコード特典まとめ',
    summary: 'スマホゲーム『ちいかわぽけっと（ちいぽけ）』の基本情報を初心者向けに解説。2026年12月19日開始の第5弾グッズ・POP UP STORE連動企画や、ヤカンとストーブのシリアルコード入力手順までわかりやすくまとめています。',
    source: 'https://jp.chiikawa-pocket.com/', sourceLabel: 'ちいかわぽけっと公式サイト',
    extraSources: [{ label: 'シリアルコード入力ページ', url: 'https://jp.chiikawa-pocket.com/ja/serial-code/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'omiya-popup-2026', category: 'ポップアップ', date: '2026-12-08', updatedDate: '2026-12-14',
    share: true, calendarEventId: 'omiya-popup-2026',
    relatedSlugs: ['nara-popup-2026', 'sano-popup-2026', 'ikebukuro-popup-2026'],
    updateLog: [{ date: '2026-12-14', text: '公式Xの案内をもとに12/18〜20の整理券受付時刻・有効期限・申込先を追記。' }],
    summary: '埼玉県さいたま市のそごう大宮店7階催事場で2026年12月18日〜2027年1月12日に開催されるちいかわPOP UP STOREの案内。12月18日〜20日の入場整理券、年末年始の営業時間、ステッカー・ショッパー特典を確認できます。',
    source: 'https://chiikawa-info.jp/p26/pus_sgom/', sourceLabel: 'ちいかわインフォ｜そごう大宮店会場',
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜大宮開催告知', url: 'https://x.com/chiikawa_popup/status/2128821170996941153' }, { label: 'ちいかわPOP UP STORE公式X｜12/18〜20の整理券案内', url: 'https://x.com/chiikawa_popup/status/2132376852174143696' }],
    characters: [], sections: [],
  },
  {
    slug: 'nara-popup-2026', category: 'ポップアップ', date: '2026-12-08', updatedDate: '2026-12-22',
    share: true, calendarEventId: 'nara-popup-2026',
    relatedSlugs: ['omiya-popup-2026', 'kyoto-popup-2026'],
    updateLog: [{ date: '2026-12-22', text: '12月18日〜20日分のLINE整理券の受付時刻と入場条件を追記。' }, { date: '2026-12-13', text: '公式Xの訂正を反映し、会期最終日の曜日を2027年1月4日（月）と明記。' }],
    summary: '近鉄百貨店奈良店3階催事場で12月18日〜1月4日開催。12月18日〜20日分のLINE整理券（初回受付は12月17日19:00）、年末年始の営業時間、ステッカー・ショッパー特典を案内します。',
    source: 'https://chiikawa-info.jp/p26/pus_kthn/', sourceLabel: 'ちいかわインフォ｜近鉄百貨店奈良店会場',
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜12月18日〜20日の整理券案内', url: 'https://x.com/chiikawa_popup/status/2133054862615355424' }, { label: 'ちいかわPOP UP STORE公式X｜奈良開催告知', url: 'https://x.com/chiikawa_popup/status/2128820959604048339' }, { label: 'ちいかわPOP UP STORE公式X｜会期訂正', url: 'https://x.com/chiikawa_popup/status/2130923935554510973' }],
    characters: [], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-ikebukuro-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-ikebukuro-2026',
    relatedSlugs: ['chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '西武池袋本店' },
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: '池袋駅から会場への行き方と休館日の確認先を追加。共通のグッズ・特典情報を特集に集約' }],
    summary: '西武池袋本店1階・明治通り側で開催のちいかわぽけっと POP UP STORE＜第5弾＞会場案内。池袋駅からのアクセス、2027年1月1日の休館日、入場整理券の対象日を確認できます。共通のグッズ・購入特典情報も特集へ案内しています。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/tokyo.html', sourceLabel: 'ちいかわインフォ｜西武池袋本店会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-sendai-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-sendai-2026',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '仙台PARCO' },
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: 'PARCO1の会場案内と休館日の確認先を追加。共通のグッズ・特典情報を特集に集約' }],
    summary: '仙台PARCO1の5階で開催のちいかわぽけっと POP UP STORE＜第5弾＞会場案内。PARCO2との場所の違いや1月1日の休館日、入場整理券の対象日を確認できます。共通のグッズ・購入特典は全国5会場まとめ特集で確認できます。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/sendai.html', sourceLabel: 'ちいかわインフォ｜仙台PARCO会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-tennoji-2026', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-tennoji-2026',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-nagoya-2027', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '天王寺ミオ' },
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: '本館へのアクセスと年末年始の休館・受付の違いを追加。共通のグッズ・特典情報を特集に集約' }],
    summary: '天王寺ミオ本館6階で開催のちいかわぽけっと POP UP STORE＜第5弾＞会場案内。本館への行き方、12月31日・1月1日の休館日、13時入場を境に変わる整理券の受付時刻を確認できます。グッズ・購入特典の特集リンクも掲載しています。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/osaka.html', sourceLabel: 'ちいかわインフォ｜天王寺ミオ会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-nagoya-2027', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-nagoya-2027',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-hakata-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '名古屋PARCO' },
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: '西館の施設情報を追加。共通のグッズ・特典情報を特集に集約' }],
    summary: '名古屋PARCO西館8階で開催のちいかわぽけっと POP UP STORE＜第5弾＞会場案内。入場整理券の対象日に加え、西館にあるベビー休憩室や多目的トイレなどの施設情報を確認できます。共通グッズ・特典情報も特集で確認できます。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/nagoya.html', sourceLabel: 'ちいかわインフォ｜名古屋PARCO会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-pocket5-hakata-2027', category: 'ポップアップ', date: '2026-12-07',
    share: true, calendarEventId: 'chiikawa-pocket5-hakata-2027',
    relatedSlugs: ['chiikawa-pocket5-ikebukuro-2026', 'chiikawa-pocket5-sendai-2026', 'chiikawa-pocket5-tennoji-2026', 'chiikawa-pocket5-nagoya-2027'],
    eventTitle: { eventName: 'ちいかわぽけっと POP UP STORE＜第5弾＞', venue: '博多マルイ' },
    updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: '博多駅からの出口と所要時間を追加。共通のグッズ・特典情報を特集に集約' }],
    summary: '博多マルイ7階で開催のちいかわぽけっと POP UP STORE＜第5弾＞会場案内。JR博多駅・地下鉄からの出口や所要時間、2月7日までの入場整理券対象日を確認できます。第5弾の共通グッズ・購入特典情報も特集ページでチェックできます。',
    source: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/fukuoka.html', sourceLabel: 'ちいかわインフォ｜博多マルイ会場',
    extraSources: [{ label: 'ちいかわインフォ｜第5弾特設ページ', url: 'https://chiikawa-info.jp/p26/chiikawa_pocket052612/' }],
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー'], sections: [],
  },
  {
    slug: 'chiikawa-sushi-chitose-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [
      { date: '2026-12-13', text: '公式X（12/10）の完売・再入荷未定情報（シーサー／えびのマスコット、箸）を追記' },
      { date: '2026-12-13', text: '公式X（12/8）で案内された10項目の完売・再入荷未定情報を追記' },
      { date: '2026-12-08', text: '公式X（12/7）の完売・配布終了情報（ノベルティカード全8種・2個セットポーチ・エコバッグ）を追記' },
      { date: '2026-12-03', text: '公式Xの整理券案内を反映。LINE申込先・受付開始時刻・有効期限・期間中1人1回の入場条件を追記' },
      { date: '2026-12-03', text: '整理券の確認状況を整理し、公式告知と来場者の投稿を追加' },
    ],
    share: true, calendarEventId: 'chiikawa-sushi-chitose-2026', relatedSlugs: ['asahikawa-popup-2026', 'shimoda-popup-2026', 'sano-popup-2026', 'mizonokuchi-popup-2026'],
    eventTitle: { eventName: 'ちいかわ寿司', venue: '新千歳空港' },
    summary: '新千歳空港で2026年12月20日まで開催のむちゃうま!!ちいかわ寿司 POP UP STORE情報。全日程のLINE入場整理券の取り方に加え、12月7日・8日・10日に公式Xで案内された完売・ノベルティ配布終了情報もまとめました。',
    source: 'https://chiikawa-info.jp/p26/muchauma-chiikawasushi/new_chitose/', sourceLabel: 'ちいかわインフォ｜新千歳空港会場', characters: [], sections: [],
    extraSources: [
      { label: '新千歳空港｜イベント案内', url: 'https://www.hokkaido-airports.com/ja/new-chitose/spend/event/7956.html' },
      { label: 'ちいかわPOP UP STORE公式X｜12月10日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2130821479688499512' },
      { label: 'ちいかわPOP UP STORE公式X｜12月8日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2130221426909348214' },
      { label: 'ちいかわPOP UP STORE公式X｜12月7日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2129747126163030297' },
    ],
  },
  { slug: 'taichung-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-12', updateLog: [{ date: '2026-12-12', text: '公式Xの開催開始告知を追記' }], noindex: true, title: 'ちいかわポップアップが台湾・台中に登場｜12月12日から', summary: '臺中驛鐵道文化園區 A2で2026年12月12日に開催開始。2027年2月14日まで開催。', source: 'https://chiikawa-info.jp/p26/pus_ticg/index.html', sourceLabel: 'ちいかわインフォ｜台湾・台中会場', extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催開始のお知らせ', url: 'https://x.com/chiikawa_popup/status/2131566875503153425' }], characters: [], sections: [] },
  { slug: "hanyu-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール羽生｜開催期間・整理券情報", summary: "イオンモール羽生で12月13日まで開催中。入場整理券の有無や会場フロア、購入特典の最新案内をまとめました。", source: "https://chiikawa-info.jp/p26/pus_ahny/index.html", sourceLabel: "ちいかわインフォ｜イオンモール羽生会場", characters: [], sections: [] },
  { slug: "narita-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール成田｜開催期間・整理券情報", summary: "イオンモール成田で12月14日まで開催中。入場方法・整理券情報と、会場へのアクセス・特典案内を確認できます。", source: "https://chiikawa-info.jp/p26/pus_anrt/index.html", sourceLabel: "ちいかわインフォ｜イオンモール成田会場", characters: [], sections: [] },
  { slug: "kyoto-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ エキマル ア・ラ・モードJR京都駅西口店｜開催期間・整理券情報", summary: "京都府京都市のエキマル ア・ラ・モードJR京都駅西口店で2026年11月26日〜2026年12月10日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ekky/index.html", sourceLabel: "ちいかわインフォ｜エキマル ア・ラ・モードJR京都駅西口店会場", characters: [], sections: [] },
  { slug: "ikebukuro-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, updatedDate: '2026-12-04', updateLog: [{ date: '2026-12-04', text: '整理券の受付時刻・申込先と通知設定を追加' }], title: "ちいかわポップアップ JR池袋駅｜開催期間・整理券情報", summary: "東京都豊島区のJR池袋駅で2026年11月24日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ikek/index.html", sourceLabel: "ちいかわインフォ｜JR池袋駅会場", characters: [], sections: [] },
  { slug: "asahikawa-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール旭川駅前｜開催期間・整理券情報", summary: "北海道旭川市のイオンモール旭川駅前で2026年11月21日〜2026年12月6日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_aake/index.html", sourceLabel: "ちいかわインフォ｜イオンモール旭川駅前会場", characters: [], sections: [] },
  { slug: "hamamatsu-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール浜松市野｜開催期間・整理券情報", summary: "静岡県浜松市のイオンモール浜松市野で2026年11月20日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_ahmi/index.html", sourceLabel: "ちいかわインフォ｜イオンモール浜松市野会場", characters: [], sections: [] },
  { slug: "ota-popup-2026", category: 'ポップアップ', date: '2026-12-03', noindex: true, title: "ちいかわポップアップ イオンモール太田｜開催期間・整理券情報", summary: "群馬県太田市のイオンモール太田で2026年11月20日〜2026年12月7日に開催。会場と整理券の案内を確認。", source: "https://chiikawa-info.jp/p26/pus_amot/index.html", sourceLabel: "ちいかわインフォ｜イオンモール太田会場", characters: [], sections: [] },
  { slug: "naha-popup-2026", category: 'ポップアップ', date: '2026-12-03', title: "ちいかわポップアップ 0%NAHA｜開催期間・整理券情報", summary: "沖縄県那覇市の「0%NAHA（0パーセント那覇）」で2026年8月13日〜2027年2月14日にロングラン開催中のちいかわPOP UP STORE案内。ゆいレール牧志駅からのアクセス、整理券やステッカー・ショッパー特典情報をまとめました。", source: "https://chiikawa-info.jp/p26/pus_naha/index.html", sourceLabel: "ちいかわインフォ｜0%NAHA会場", characters: [], sections: [] },
  {
    slug: 'shinrifu-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわポップアップが新利府に登場｜12月18日から・整理券情報',
    summary: '宮城県のイオンモール新利府で2026年12月18日から開催のちいかわPOP UP STORE案内。当初予定からの開始日変更や12月18日〜20日の入場整理券、南館・北館の駐車場・アクセス、購入特典の情報をまとめて確認できます。',
    source: 'https://chiikawa-info.jp/p26/pus_amsr/', sourceLabel: 'ちいかわインフォ｜新利府会場', characters: [], sections: [],
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜開催期間変更', url: 'https://x.com/chiikawa_popup/status/2128106441043231224' }],
  },
  {
    slug: 'takasaki-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-22',
    calendarEventId: 'takasaki-popup-2026', share: true,
    eventTitle: { eventName: 'ちいかわPOP UP STORE', venue: '高崎髙島屋', topics: ['整理券', '年始の休業日', '駐車場'] },
    title: 'ちいかわポップアップが高崎髙島屋に登場｜12月16日から・整理券情報',
    summary: '群馬県の高崎髙島屋6階で2026年12月16日〜2027年1月4日に開催のちいかわPOP UP STORE情報。1月1日・2日の全館休業や通常営業時間、整理券対象日、本館地下駐車場と特約駐車場の無料優待サービスの違いを確認できます。',
    updateLog: [{ date: '2026-12-22', text: '初回10:10入場枠の集合を9:50・1階東口玄関に訂正。' }, { date: '2026-12-13', text: '髙島屋公式の案内に基づき、1月1日・2日の全館休業と通常営業時間、駐車場ごとの無料時間を反映' }],
    source: 'https://chiikawa-info.jp/p26/pus_tsts/', sourceLabel: 'ちいかわインフォ｜高崎髙島屋会場', characters: [], sections: [],
    extraSources: [
      { label: 'ちいかわPOP UP STORE公式X｜初回枠の集合案内変更', url: 'https://x.com/chiikawa_popup/status/2132760768647172471' },
      { label: 'ちいかわPOP UP STORE公式X｜開催案内', url: 'https://x.com/chiikawa_popup/status/2128061590385877447' },
      { label: '高崎髙島屋｜営業時間と休業日', url: 'https://www.takashimaya.co.jp/takasaki/businesshours/' },
      { label: '高崎髙島屋｜アクセス・駐車場', url: 'https://www.takashimaya.co.jp/takasaki/access/' },
    ],
  },
  {
    slug: 'kisarazu-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-13',
    title: 'ちいかわポップアップが木更津に登場｜12月16日から・整理券情報',
    summary: '千葉県のイオンモール木更津1階で2026年12月16日〜27日に開催のちいかわPOP UP STORE情報。12月16日〜20日の2期間ごと各1回のLINE整理券の取り方、ステッカー・ショッパー特典、車・バスのアクセスをまとめています。',
    source: 'https://chiikawa-info.jp/p26/pus_aksr/', sourceLabel: 'ちいかわインフォ｜木更津会場', characters: [], sections: [],
    extraSources: [
      { label: 'ちいかわPOP UP STORE公式X｜整理券案内（12月11日）', url: 'https://x.com/chiikawa_popup/status/2131314643062956268' },
      { label: 'ちいかわPOP UP STORE公式X｜開催案内', url: 'https://x.com/chiikawa_popup/status/2128061041452241257' },
    ],
    updateLog: [{ date: '2026-12-13', text: '12月11日の公式X告知を出典に追加し、LINE整理券の申込先を案内' }],
  },
  {
    slug: 'tsukuccho-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: '1箱で使える型の数、複数人で作るときの目安と商品番号を追記' }],
    title: 'アニメちいかわ つくっチョ｜1箱に型はいくつ？ 2人分の選び方',
    summary: '2026年12月7日発売の「アニメちいかわ つくっチョ」（税込302円）の選び方を解説。1箱にトレイは1つ、同じデザインのスティックが2本入りで、2人で同時に別々の型を使う場合は2箱（税込604円）が必要です。JANコードも掲載。',
    source: 'https://heart-ltd.jp/product/113156/', sourceLabel: 'ハート｜アニメちいかわ つくっチョ', characters: [],
    relatedSlugs: ['chocolate-pouch-2027', 'chocolate-wrapping-tin-2027'],
    sections: [
      { heading: '「全4種類」で、箱に入っているのは1種類', paragraphs: ['トレイに溶かしたチョコを流して、キャラクターの形に固めるキットです。型のデザインは開けるまで分かりません。スティックは2本とも同じ柄なので、1箱で2種類の絵柄を選べるわけではありません。'] },
      { heading: '一緒に作るなら、型を同時にいくつ使いたい？', paragraphs: ['順番に同じ型を使うなら、メーカーはトレイとピックを繰り返し使えると案内しています。チョコを追加で用意するときは、箱にある作り方を確認してください。'], bullets: ['型を1つずつ使いたい2人なら、2箱で税込604円。型の柄は重なることがあります。', '4箱の合計は税込1,208円。4種類すべてがそろう保証はありません。'] },
      { heading: '店頭で探すときの目印', paragraphs: ['ハートの発売日は2026年12月7日です。取り扱いは地域や店舗によって異なります。お店で問い合わせるときは「アニメちいかわ つくっチョ」とJANコード 4977629316132 を伝えると、ほかのちいかわチョコと区別できます。'] },
    ],
  },
  {
    slug: 'chocolate-pouch-2027', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: '同日発売の缶と重さ・奥行き・予算を比較し、商品番号を追記' }],
    title: 'ちいかわポーチギフトは1月11日発売｜缶と比べた軽さとサイズ',
    summary: '2027年1月11日発売予定の「ちいかわポーチギフト」（税込1,650円）を紹介。刺繍入りポーチとチョコ2個入りで、同日発売のチョコラッピング缶と幅・高さは同じながら重さは164g軽く、奥行きは15mm大きい点が特徴です。',
    source: 'https://heart-ltd.jp/product/popular/112098/', sourceLabel: 'ハート｜ちいかわポーチギフト', characters: ['ちいかわ', 'ハチワレ', 'うさぎ'],
    extraSources: [{ label: 'ハート｜ちいかわチョコラッピング缶', url: 'https://heart-ltd.jp/product/112100/' }],
    relatedSlugs: ['chocolate-wrapping-tin-2027', 'tsukuccho-2026'],
    sections: [
      { heading: 'ポーチを贈りたいときの目印', paragraphs: ['大きなリボンと、ちいかわ・ハチワレ・うさぎの刺繍が目印です。中に入っているのは準チョコレート2個。2027年1月11日発売予定で、地域や店舗によって店頭に並ぶ日は異なります。'], bullets: ['商品名　ちいかわポーチギフト', '税込価格　1,650円', 'JANコード　4977629664431'] },
      { heading: '手渡し用の袋を選ぶときは、奥行きも確認', paragraphs: ['ポーチギフトとチョコラッピング缶は、どちらも幅と高さが15.5cmです。違いが出るのは横から見た厚み。ポーチは奥行き5cmで、缶の3.5cmより1.5cm厚くなります。袋を選ぶときは、リボンや包装の分も見込んでおくと安心です。', 'メーカー記載の重量はポーチが60g、缶が224g。2人分を持ち歩くなら、ポーチ2個は計120g、缶2個は計448gです。記載のサイズは商品全体の寸法です。メーカーの商品ページでは、ポーチの内寸や開口部の幅までは確認できません。'] },
      { heading: '予算2,000円ならどちらが収まる？', paragraphs: ['商品代だけで比べると、ポーチは予算内で350円残ります。チョコ9個入りのラッピング缶は2,268円で、予算を268円超えます。入れ物を使う楽しみと、チョコの数のどちらを優先するかで選べます。'] },
    ],
  },
  {
    slug: 'chocolate-wrapping-tin-2027', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: '同日発売のチョコデコ缶と価格・チョコの数・商品サイズを比較' }],
    title: 'ちいかわチョコラッピング缶とチョコデコ缶の違い｜9個入りと4個入りを比較',
    summary: '2027年1月11日発売予定のちいかわ缶入りチョコ2種を比較。9個入りで税込2,268円のチョコラッピング缶と、4個入りで税込1,404円のチョコデコ缶について、寸法・厚み・予算別の選び方とJANコードをわかりやすくまとめました。',
    source: 'https://heart-ltd.jp/product/112100/', sourceLabel: 'ハート｜ちいかわチョコラッピング缶', characters: [],
    extraSources: [{ label: 'ハート｜ちいかわチョコデコ缶', url: 'https://heart-ltd.jp/product/112095/' }],
    relatedSlugs: ['chocolate-pouch-2027', 'tsukuccho-2026'],
    sections: [
      { heading: 'どちらも1月11日発売。名前が似た2缶の見分け方', paragraphs: ['ハートが2027年1月11日に発売を予定している2商品です。名前で迷ったら、正面の大きさと中身の数を見比べてください。どちらも転写チョコなどが入っていて、店頭での発売日は地域や店舗により異なります。'], bullets: ['ラッピング缶　9個入り、税込2,268円。幅15.5×高さ15.5×奥行き3.5cm。JANコード 4977629664448', 'デコ缶　4個入り、税込1,404円。幅10×高さ10×奥行き4.8cm。JANコード 4977629664424'] },
      { heading: '同じ予算で、1缶を囲むか、2人に1缶ずつ贈るか', paragraphs: ['ラッピング缶はデコ缶より864円高く、チョコは5個多く入っています。3人で同じ数ずつ楽しむなら、9個入りのラッピング缶は1人3個ずつに分けられます。', '予算3,000円で2人に缶ごと渡したいなら、デコ缶2点で税込2,808円です。ラッピング缶を2点にすると計4,536円になります。いずれも送料やラッピング代を含まない商品代の合計です。'] },
      { heading: '引き出しにしまうなら厚みはどれくらい？', paragraphs: ['正面が小さいデコ缶のほうが、奥行きは1.3cm大きくなります。例えば深さ4cmの引き出しに平置きする場合、公表寸法で厚みが収まるのはラッピング缶です。幅と奥行きにはそれぞれ15.5cm以上のスペースが必要です。'] },
    ],
  },
  {
    slug: 'wafer-yell-card-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13',
    updateLog: [{ date: '2026-12-13', text: 'バンダイの発売日を12月7日に更新。カードダスとの違いを追記' }],
    title: 'ちいかわウエハース エールカードは12月7日発売｜売り場とカードダスとの違い',
    summary: '2026年12月7日発売のバンダイ「ちいかわ ウエハース エールカードコレクション」（税込176円）を解説。全25種のカードや菓子売り場での探し方に加え、同じ12月発売のカードダス（全30種・15才以上対象）との違いを整理しました。',
    source: 'https://www.bandai.co.jp/candy/products/2026/4570117930188000.html', sourceLabel: 'バンダイ キャンディ｜ちいかわ ウエハース エールカードコレクション', characters: [],
    extraSources: [{ label: 'BANDAI TOYS｜カードダス アニメちいかわ（パック）', url: 'https://toy.bandai.co.jp/ja/item/01_21097/' }],
    relatedSlugs: ['anime-chiikawa-carddass-2026'],
    sections: [
      { heading: '菓子売り場では「エールカード」が目印', paragraphs: ['バンダイの発売日は2026年12月7日。全国の量販店の菓子売り場などで扱う商品で、店舗によって取り扱い開始日が異なります。メーカー希望小売価格は税込176円です。', '1袋にいちごクリーム味のウエハース1枚とメタリックプラカード1枚が入っています。全25種のうち1種がシークレットなので、通常の絵柄は24種です。'] },
      { heading: '同じ12月の「カードダス」とどう違う？', paragraphs: ['「全30種」「1セット3枚」と書かれているのは別シリーズのカードダスです。手元のカードの続きを集めたいときは、商品名と全体の種類数を照らし合わせてください。'], bullets: ['ウエハース　全25種。1袋にカード1枚とお菓子。対象年齢は3才以上。', 'カードダスのパック版　全30種。1パックにカード3枚、税込220円。対象年齢は15才以上。'] },
      { heading: 'カードを3枚集める場合の予算', paragraphs: ['エールカードを3枚手に入れるには3袋で税込528円です。3枚がすべて違う絵柄になるとは限りません。カードダスの1パックにも3枚入っていますが、エールカードのコレクションとは別です。'] },
    ],
  },
  {
    slug: 'shimoda-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-16',
    updateLog: [{ date: '2026-12-16', text: '公式Xの12月18日〜20日の整理券案内を追記' }, { date: '2026-12-13', text: '公式Xの12月11日欠品案内（Kiramekko Teddy Bear Christmas うさぎ）を追記。12月11日17:00からのフリー入場案内も掲載' }, { date: '2026-12-13', text: '公式Xが案内した12月13日15:30からのフリー入場情報を追記' }],
    title: 'ちいかわPOP UP STOREが下田に登場｜12月11日から',
    summary: '青森県おいらせ町のイオンモール下田1階で2026年12月11日〜27日に開催のちいかわPOP UP STORE案内。整理券対象日やフリー入場・欠品告知の公式X情報、下田百石IC・駐車場・下田駅からのアクセスを詳しくまとめました。',
    source: 'https://chiikawa-info.jp/p26/pus_amsd/index.html', sourceLabel: 'ちいかわインフォ｜下田会場', characters: [],
    sections: [], // 本文は src/content/blog/shimoda-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜12月18日〜20日の整理券案内', url: 'https://x.com/chiikawa_popup/status/2133116554653122605' }, { label: 'ちいかわPOP UP STORE公式X｜12月11日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2131256864658845718' }, { label: 'ちいかわPOP UP STORE公式X｜12月11日17:00からフリー入場', url: 'https://x.com/chiikawa_popup/status/2131276122239455352' }, { label: 'ちいかわPOP UP STORE公式X｜12月13日15:30からフリー入場', url: 'https://x.com/chiikawa_popup/status/2131980903077617720' }, { label: 'ちいかわインフォ｜POP UP STORE開催一覧', url: 'https://chiikawa-info.jp/pus' }],
  },
  {
    slug: 'mizonokuchi-popup-2026', category: 'ポップアップ', date: '2026-12-03', updatedDate: '2026-12-14',
    calendarEventId: 'mizonokuchi-popup-2026', share: true,
    eventTitle: { eventName: 'ちいかわポップアップストア', venue: '溝の口（マルイファミリー溝口）', topics: ['整理券', '休館日', '行き方'] },
    updateLog: [{ date: '2026-12-14', text: '12月18日〜20日の追加整理券と初回受付（12月17日19:00）を追記' }, { date: '2026-12-14', text: '公式Xの当日案内を反映。12月14日は13:00からフリー入場' }, { date: '2026-12-13', text: '公式X（12/11）の開催開始告知を開催情報の出典に追加' }, { date: '2026-12-13', text: '公式Xの整理券対象日の延長と受付時刻を反映。マルイの案内からJR・東急の出口と徒歩時間を追記' }, { date: '2026-12-10', text: '公式LINEミニアプリの整理券申込リンクと営業時間（10:30〜19:00）・休館日（12/31〜1/3）を反映' }],
    title: 'ちいかわポップアップストア 溝の口（マルイファミリー溝口）｜整理券・休館日・行き方',
    summary: '神奈川県川崎市のマルイファミリー溝口4階で2026年12月11日〜2027年1月10日に開催のちいかわPOP UP STORE案内。整理券対象日やLINE申込、会場の休業日（12/31〜1/3）、JR武蔵溝ノ口・東急溝の口駅からの行き方を解説。',
    source: 'https://chiikawa-info.jp/p26/pus_mfmg/index.html', sourceLabel: 'ちいかわインフォ｜溝口会場', characters: [],
    sections: [], // 本文は src/content/blog/mizonokuchi-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜12月18日〜20日の整理券案内', url: 'https://x.com/chiikawa_popup/status/2132376622791872685' }, { label: 'ちいかわインフォ｜POP UP STORE開催一覧', url: 'https://chiikawa-info.jp/pus' }, { label: 'マルイファミリー溝口｜アクセス情報', url: 'https://www.0101.co.jp/078/access/' }, { label: 'ちいかわPOP UP STORE公式X｜溝口会場の開催開始告知', url: 'https://x.com/chiikawa_popup/status/2131200393501884696' }, { label: 'ちいかわPOP UP STORE公式X｜12月14日13:00からフリー入場', url: 'https://x.com/chiikawa_popup/status/2132307992016277843' }],
  },
  {
    slug: 'sano-popup-2026', category: 'ポップアップ', date: '2026-12-03',
    title: 'ちいかわPOP UP STOREが佐野に登場｜12月11日から',
    updatedDate: '2026-12-16', updateLog: [{ date: '2026-12-16', text: '公式Xの12月18日〜20日の整理券案内を追記' }, { date: '2026-12-13', text: '公式Xの当日案内に基づき、12月13日15:30からのフリー入場を追記' }, { date: '2026-12-13', text: '公式Xの整理券受付時刻・申込方法を追記' }, { date: '2026-12-12', text: '公式Xの案内に基づき、「Kiramekko Teddy Bear Christmas」3種の完売・再入荷未定情報を追記' }, { date: '2026-12-12', text: '公式Xの案内に基づき、12月12日16:30からのフリー入場を追記' }, { date: '2026-12-03', text: '整理券とアクセス情報を追記' }],
    share: true, calendarEventId: 'sano-popup-2026', relatedSlugs: ['mizonokuchi-popup-2026', 'shimoda-popup-2026', 'mito-popup-2026', 'takasaki-popup-2026'],
    summary: '栃木県のイオンモール佐野新都市1階で2026年12月11日〜27日に開催のちいかわPOP UP STORE案内。12月11日〜13日・18日〜20日の入場整理券やフリー入場、購入特典、バス・車アクセスをわかりやすく解説します。',
    source: 'https://chiikawa-info.jp/p26/pus_asmn/index.html', sourceLabel: 'ちいかわインフォ｜佐野新都市の開催案内', characters: [],
    sections: [], // 本文は src/content/blog/sano-popup-2026/index.mdx
    extraSources: [{ label: 'ちいかわPOP UP STORE公式X｜12月18日〜20日の整理券案内', url: 'https://x.com/chiikawa_popup/status/2133116811055083966' }, { label: 'ちいかわPOP UP STORE公式X｜12月12日欠品のお知らせ', url: 'https://x.com/chiikawa_popup/status/2131660737420685360' }, { label: 'ちいかわPOP UP STORE公式X｜12月12日16:30からフリー入場', url: 'https://x.com/chiikawa_popup/status/2131641641144651924' }, { label: 'ちいかわPOP UP STORE公式X｜12月13日15:30からフリー入場', url: 'https://x.com/chiikawa_popup/status/2131981169696833659' }, { label: 'ちいかわPOP UP STORE 開催会場一覧', url: 'https://chiikawa-info.jp/pus.html' }, { label: 'イオンモール佐野新都市｜開催・購入特典の案内', url: 'https://aeon.jp/sc/sanoshintoshi/event/event_e95397_as.html' }, { label: 'イオンモール佐野新都市 施設情報', url: 'https://www.aeonmall.com/facility/detail/1385/' }, { label: '佐野市｜路線バス時刻表', url: 'https://www.city.sano.lg.jp/material/files/group/107/20260401_01ueshimotakahagi.pdf' }, { label: 'イオン銀行｜佐野新都市店アクセス', url: 'https://map.aeonbank.co.jp/aeonbank/spot/detail?code=0000000831' }],
  },
  {
    slug: 'anime-chiikawa-carddass-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: 'パック版・自販機版の封入枚数と、予算別の購入例を追記' }, { date: '2026-12-06', text: '通販での取扱例と在庫確認時点を追記' }],
    title: 'カードダス アニメちいかわ｜パックと自販機は何が違う？ 1,000円で買える枚数を比較',
    summary: '2026年12月発売「カードダス アニメちいかわ」のパック版（税込220円）と自販機版（税込200円）の違いを比較。どちらも全30種・1セット3枚入りで、予算500円や1,000円で買える枚数の違いと通販取扱例をわかりやすく整理しました。',
    source: 'https://toy.bandai.co.jp/ja/item/01_21097/', sourceLabel: 'BANDAI TOYS｜カードダス アニメちいかわ（パック）', characters: [],
    relatedSlugs: ['wafer-yell-card-2026'],
    sections: [
      { heading: 'パックは12月4日、自販機は12月上旬から', paragraphs: ['バンダイの案内では、パック版と自販機版はどちらも全30種、1セット3枚入り、対象年齢は15才以上です。発売時期の表記と価格に違いがあります。'], bullets: ['パック版　2026年12月4日発売。1パック税込220円。', '自販機版　2026年12月上旬発売。1回税込200円。公式の商品ページには設置場所ごとの販売開始日は載っていません。'] },
      { heading: '予算が500円と1,000円では、買える枚数が変わる', paragraphs: ['500円なら、パックは2セット440円、自販機は2回400円。どちらも6枚手に入るので、送料や移動の負担が小さいほうを選びやすい金額です。', '1,000円なら、パックは4セット880円で12枚。自販機は5回ちょうど1,000円で15枚です。いずれも公式の税込価格で計算し、送料は含めていません。'] },
      { heading: '全30種なら10セットでそろう？', paragraphs: ['10セットでカードは30枚になりますが、絵柄の重複があれば全種類はそろいません。公式が紹介しているのは、箔押しやホログラムのカードと、めくると別のカードが現れるシークレット仕様です。', '通販ではヨドバシ.comに20パック入りBOXの掲載例があります。1パック3枚なので合計60枚です。2026年12月6日に確認した時点では販売終了の表示でした。現在の通販在庫や実店舗の取り扱いは別途ご確認ください。'] },
    ],
    extraSources: [{ label: 'BANDAI TOYS｜カードダス アニメちいかわ（自販機）', url: 'https://toy.bandai.co.jp/ja/item/01_21096/' }, { label: 'ヨドバシ.com｜パック版20パック入りBOX', url: 'https://www.yodobashi.com/product/100000001010084790/' }],
  },
  {
    slug: 'clinic-nurse-mascot-2026', category: 'グッズ', date: '2026-12-03', updatedDate: '2026-12-13', updateLog: [{ date: '2026-12-13', text: 'ナースなハチワレの予約分の出荷時期と、一般販売ページの見分け方を追記' }, { date: '2026-12-08', text: 'タイトル・要約を改善' }, { date: '2026-12-06', text: 'ハチワレの予約・受注生産の条件を追記' }],
    title: 'ちいかわクリニックのマスコットはいつ発送？ ナースなハチワレの予約条件と全12種',
    summary: 'ちいかわマーケットの「ナースなハチワレ」先行予約分（数量限定・受注生産外）は2026年12月中旬頃から順次出荷予定。キャンセル不可などの購入条件や、予約用ページと一般販売用ページの見分け方、全12種の確認先を解説しています。',
    source: 'https://chiikawamarket.jp/collections/chiikawaclinic-nurse-mascot', sourceLabel: 'ちいかわマーケット｜おだいじにね。マスコット（ナースな全12種）',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'シーサー', 'ラッコ', '古本屋', 'カブトムシ', 'オデ', 'ポシェットの鎧さん', 'あのこ'],
    sections: [
      { heading: '予約済みなら、注文した商品名と出荷予定を照合', paragraphs: ['ちいかわマーケットの「ナースなハチワレ」で、商品名に「予約・数量限定」とある先行予約分が対象です。受付開始は11月27日11時で、入荷次第、12月中旬頃から順次出荷と案内されています。', '「中旬」は出荷を始める時期の目安です。配送希望日の指定はできず、全員に届く日も決まっていません。贈りたい日がある場合は、商品ページの予定と自分の注文の発送状況を分けて確認してください。'] },
      { heading: '店頭で見つけたのに、予約分がまだ届かないとき', paragraphs: ['公式は、予約分が届く前に店頭で販売する可能性も案内しています。店頭での目撃情報だけでは、自分の注文が遅れているかは判断できません。', 'ハチワレの予約ページには、発送が延期された場合を含め、注文後のキャンセルはできないと記載されています。店頭で同じものを買い足す前に、注文履歴でキャラクターと個数を見直しておきましょう。'] },
      { heading: 'これから探す人は、予約用と一般販売用のページを区別', paragraphs: ['ハチワレには予約商品と一般商品のページが別々にあります。12月中旬という日付から、一般販売の再入荷日は分かりません。記事末尾に両方の公式ページを掲載しています。'], bullets: ['先行予約分　数量限定で1会計につき各1個まで。受注生産ではなく、まとめて注文できるのは同じ「予約」扱いのちいかわクリニック商品だけです。', '一般商品　製品番号は4571609408703、税込1,980円。現在の販売状況は一般商品ページで確認できます。'] },
      { heading: 'ほかのキャラクターの発送時期は？', paragraphs: ['「おだいじにね。マスコット」のナース姿は全12種です。ここで紹介した日程と購入条件はハチワレの予約ページで確認したものです。ほかのキャラクターは、全12種の一覧から注文した商品と同じ名前のページを開き、予約の表記と出荷予定を確認してください。'] },
    ],
    extraSources: [{ label: 'ちいかわマーケット｜ナースなハチワレ（先行予約・出荷条件）', url: 'https://chiikawamarket.jp/collections/preorder/products/4571609408703-01' }, { label: 'ちいかわマーケット｜ナースなハチワレ（一般販売）', url: 'https://chiikawamarket.jp/products/4571609408703' }],
  },
  {
    slug: 'mito-popup-2026', category: 'ポップアップ', date: '2026-12-02', updatedDate: '2026-12-04', updateLog: [{ date: '2026-12-04', text: '整理券の受付時刻・申込先と通知設定を追加' }],
    title: 'ちいかわPOP UP STORE、水戸エクセル本館で12月4日から開催',
    summary: '茨城県水戸市の水戸エクセル本館3階で2026年12月4日〜20日に開催のちいかわPOP UP STORE案内。JR水戸駅北口直結のアクセスや専用・提携駐車場の無料割引サービス、整理券対象日と公式確認先をわかりやすくまとめました。',
    source: 'https://chiikawa-info.jp/p26/pus_mtes/index.html', sourceLabel: 'ちいかわインフォ｜水戸エクセル本館の開催案内', characters: [],
    sections: [{ heading: '開催期間と会場', paragraphs: ['ちいかわPOP UP STOREが、茨城県の水戸エクセル本館で開催されます。開催期間は2026年12月4日（金）から12月20日（日）まで。会場は本館3階の特設会場です。', '販売商品や入場方法などは変更される場合があります。お出かけ前に公式案内をご確認ください。'] }],
  },
];

const allNewsItems: NewsInput[] = [...newsItems, ...(automatedNews as NewsInput[])].map(item => ({
  ...item,
  articleImage: item.articleImage ?? pressReleaseImages[item.slug],
  updatedDate: [item.updatedDate, updatesFor('/news/' + item.slug + '/')[0]?.date]
    .filter((date): date is string => Boolean(date)).sort().at(-1),
}));

export const news: NewsItem[] = allNewsItems.map(item => {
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
