export type NewsItem = {
  slug: string; category: string; date: string; title: string; summary: string;
  source: string; sourceLabel: string; characters: string[];
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  extraSources?: { label: string; url: string }[];
};

export const news: NewsItem[] = [
  {
    slug: 'sano-popup-2026', category: 'イベント', date: '2026-12-03',
    title: 'ちいかわPOP UP STOREが佐野に登場！12月11日から開催',
    summary: 'イオンモール佐野新都市の1階で12月11日から27日まで開催。会場と期間をまとめました。',
    source: 'https://chiikawa-info.jp/p26/pus_asmn/index.html', sourceLabel: 'ちいかわインフォ｜佐野新都市の開催案内', characters: [],
    sections: [
      { heading: '佐野の開催期間と会場', paragraphs: ['ちいかわPOP UP STOREが、イオンモール佐野新都市で2026年12月11日（金）から12月27日（日）まで開催されます。会場は1階のグランサックス前です。'], bullets: ['期間：2026年12月11日（金）〜12月27日（日）', '会場：イオンモール佐野新都市 1F グランサックス前', '所在地：栃木県佐野市高萩町1324-1'] },
      { heading: 'グッズや入場方法を確認', paragraphs: ['公式のポップアップ一覧では、イベント開催記念グッズや新商品を案内しています。佐野会場の取扱商品や在庫、入場方法は、会場の案内をお出かけ前に確認してください。', '混雑状況などによって運営方法が変更される可能性があります。開催時間や当日の案内も、公式情報をご確認ください。'] },
      { heading: '水戸の会場との違い', paragraphs: ['水戸エクセル本館では12月4日から20日まで開催予定です。佐野会場は12月11日から27日までで、開始日と終了日が異なります。訪問先を間違えないよう、会場名と日程をチェックしましょう。'] },
    ],
    extraSources: [{ label: 'ちいかわPOP UP STORE 開催会場一覧', url: 'https://chiikawa-info.jp/pus.html' }, { label: 'イオンモール佐野新都市 施設情報', url: 'https://www.aeonmall.com/facility/detail/1385/' }],
  },
  {
    slug: 'anime-chiikawa-carddass-2026', category: '発売', date: '2026-12-03',
    title: 'カードダス アニメちいかわは12月4日発売！パックと自販機の違い',
    summary: 'パックは12月4日発売で税込220円。自販機版の時期や価格とあわせて紹介します。',
    source: 'https://toy.bandai.co.jp/ja/item/01_21097/', sourceLabel: 'BANDAI TOYS｜カードダス アニメちいかわ（パック）', characters: [],
    sections: [
      { heading: 'パック版は12月4日発売', paragraphs: ['バンダイの「カードダス アニメちいかわ（パック）」は、2026年12月4日発売予定です。メーカー希望小売価格は税込220円で、1セットにカードが3枚入っています。'], bullets: ['発売日：2026年12月4日', '価格：220円（税込・メーカー希望小売価格）', '内容：1セット3枚入り、カード全30種', '対象年齢：15才以上'] },
      { heading: 'パック版と自販機版の違い', paragraphs: ['パック版の発売日は12月4日、価格は税込220円です。自販機版は12月上旬発売予定で、価格は税込200円と案内されています。自販機版は日付を特定せず、上旬として確認しましょう。', '入荷日や取扱状況は店舗によって異なる場合があります。購入前には各商品の公式ページや販売店の案内を確認してください。'] },
      { heading: 'カードの種類と購入前の確認', paragraphs: ['パック版は全30種。公式案内によると、箔押しやホログラムを使ったカードのほか、めくると別のカードが現れるシークレット仕様もあります。', '欲しい絵柄を選んで購入できる商品か、取扱店舗がどこかは、確認できた公式情報だけでは分かりませんでした。販売条件や在庫は店頭で確認してください。'] },
    ],
    extraSources: [{ label: 'BANDAI TOYS｜カードダス アニメちいかわ（自販機）', url: 'https://toy.bandai.co.jp/ja/item/01_21096/' }],
  },
  {
    slug: 'clinic-nurse-mascot-2026', category: 'グッズ', date: '2026-12-03',
    title: 'ちいかわクリニックのナースマスコット全12種｜予約と発送の注意点',
    summary: 'ちいかわ、ハチワレ、うさぎたちのナース姿のマスコット。予約と発送条件を整理しました。',
    source: 'https://chiikawamarket.jp/collections/chiikawaclinic-nurse-mascot', sourceLabel: 'ちいかわマーケット｜ナースなマスコット一覧',
    characters: ['ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'シーサー', 'ラッコ', '古本屋', 'カブトムシ', 'オデ', 'ポシェットの鎧さん', 'あのこ'],
    sections: [
      { heading: 'ナース姿のキャラクターは全12種', paragraphs: ['ちいかわマーケットの「おだいじにね。マスコット」は、ナース姿のキャラクター全12種が掲載されています。ちいかわ、ハチワレ、うさぎのほか、モモンガやラッコなどのラインアップです。', 'ちいかわ・ハチワレ・うさぎの各商品は税込1,980円。価格はキャラクターによって異なるため、購入前に各商品ページでご確認ください。'] },
      { heading: '予約商品は発送予定と購入条件を確認', paragraphs: ['ハチワレの商品ページでは、2026年11月27日11時からの先行予約と、12月中旬頃からの順次出荷が案内されています。店頭で先に発売される可能性もあるとのことです。', '同ページでは、1会計につき各1個まで、数量限定で受注生産ではないと案内されています。通常商品との同時購入や配送希望日の指定にも制限があります。'] },
      { heading: '在庫は商品ページで確認', paragraphs: ['12月3日の確認時点で、公式ページには売り切れの表示がありました。在庫や販売方法は変わることがあるため、再入荷や購入可否は公式ページでご確認ください。', '12月中旬は予約分の発送予定であり、新たな発売日や再入荷日を示すものではありません。'] },
    ],
    extraSources: [{ label: 'ちいかわマーケット｜ナースなハチワレの商品詳細', url: 'https://chiikawamarket.jp/collections/preorder/products/4571609408703-01' }],
  },
  {
    slug: 'mito-popup-2026', category: 'イベント', date: '2026-12-02',
    title: 'ちいかわPOP UP STORE、水戸エクセル本館で12月4日から開催',
    summary: '水戸エクセル本館で12月4日から20日まで開催。お出かけ前に公式案内を確認しましょう。',
    source: 'https://chiikawa-info.jp/p26/pus_mtes/index.html', sourceLabel: 'ちいかわインフォ｜水戸エクセル本館の開催案内', characters: [],
    sections: [{ heading: '開催期間と会場', paragraphs: ['ちいかわPOP UP STOREが、茨城県の水戸エクセル本館で開催されます。開催期間は2026年12月4日（金）から12月20日（日）まで。会場は本館3階の特設会場です。', '販売商品や入場方法などは変更される場合があります。お出かけ前に公式案内をご確認ください。'] }],
  },
];
