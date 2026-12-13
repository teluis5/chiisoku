export const areas = [
  { slug: 'tokyo', label: '東京', prefecture: '東京都', intro: '池袋・原宿・東京駅周辺を巡るなら、まず時間指定のある会場を選び、近くの常設店を組み合わせてみてください。池袋では西武池袋本店と池袋パルコが別の会場です。' },
  { slug: 'osaka', label: '大阪', prefecture: '大阪府', intro: '梅田・心斎橋の常設店と、天王寺や府内の商業施設で開かれるイベントをまとめました。整理券のある日は入場時間に合わせて巡る順番を決められます。' },
  { slug: 'aichi', label: '愛知', prefecture: '愛知県', intro: '名古屋パルコでは企画によって会場の館や階が異なります。期間限定ショップと常設店を同じ日に訪ねるときは、会場名と休館日を見比べてください。' },
  { slug: 'fukuoka', label: '福岡', prefecture: '福岡県', intro: '博多マルイと天神の福岡パルコでは、入場の案内が企画ごとに異なります。福岡市外のイベントも含め、行きたい日から会場を探せます。' },
  { slug: 'hokkaido', label: '北海道', prefecture: '北海道', intro: '札幌の期間限定ショップと常設店、新千歳空港の催事、小樽のお店を探せます。空港に立ち寄るときは、搭乗時刻と整理券の入場枠を先に確認しておきましょう。' },
].map(area => ({ ...area, url: `/events/area/${area.slug}/`, title: `${area.label}のちいかわイベント・ポップアップと常設店｜開催予定・整理券` }));

export const guides = [
  { slug: 'sushi', label: 'ちいかわ寿司', title: 'ちいかわ寿司の開催場所・期間と整理券｜ポップアップ会場一覧', intro: '新千歳空港、川越、京都の「むちゃうま!!ちいかわ寿司」について、営業日と整理券の対象日を会場別に比べられます。' },
  { slug: 'bakery', label: 'ちいかわベーカリー', title: 'ちいかわベーカリーの店舗と入店方法｜東京・大阪・名古屋', intro: '表参道のパン売り場、原宿のポップアップ、大丸東京店のmini、大阪店と名古屋の期間限定ショップ。お目当てのパンやグッズに合わせて行き先を選べます。' },
  { slug: 'land', label: 'ちいかわらんど', title: 'ちいかわらんどの店舗一覧｜地域別の場所・限定企画の探し方', intro: 'ちいかわらんどの常設店を地域ごとに掲載。行きたい店舗を保存して、同じ地域で開かれるイベントと一緒におでかけ計画を作れます。' },
  { slug: 'market', label: 'ちいかわマーケット', title: 'ちいかわマーケットの新商品・予約・再入荷情報｜公式通販の探し方', intro: '公式通販で新たに発売される商品、予約商品、再入荷した商品を分けて紹介します。気になる商品があれば、公式の商品ページで販売状況と発送時期を確認できます。' },
].map(guide => ({ ...guide, url: `/guides/${guide.slug}/` }));

export const features = [
  ...guides,
  { label: 'ちいかわぽけっと', title: 'ちいかわぽけっと POP UP STORE 第5弾', url: '/events/chiikawa-pocket-5/', intro: '池袋・仙台・天王寺・名古屋・博多の会期と整理券、グッズと特典。' },
  { label: 'ちいかわクリニック', title: 'ちいかわクリニックの開催場所と入店予約', url: '/clinic/', intro: '開催場所・入店予約・グッズ・購入特典。' },
];

export function featureForSeries(series?: string) {
  return features.find(feature => feature.label === (series === 'ちいぽけ第5弾' ? 'ちいかわぽけっと' : series));
}
