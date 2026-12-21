export type ShopItem = {
  id: string;
  brand: 'ちいかわらんど' | 'カフェ・飲食' | 'もぐもぐ本舗' | 'まじかるちいかわ' | 'その他公式店' | '海外公式店';
  area: '北海道・東北' | '関東' | '北陸・東海' | '関西' | '中国・九州・沖縄' | '海外';
  prefecture: string;
  name: string;
  place: string;
  openedOn?: string;
  openingHours?: string;
  note?: string;
  officialUrl?: string;
  /** The name used by the existing distance cache, without floor information. */
  locationKey?: string;
  temporary?: boolean;
  visit?: {
    address: string;
    access: string;
    accessUrl?: string;
    tip: string;
    tipUrl?: string;
    admission?: string;
    admissionUrl?: string;
    nearby?: string[];
    eventId?: string;
  };
};

// Confirmed independently for both restaurants. A different rule belongs on the individual store.
export const restaurantShopping = 'ちいかわレストランの併設ショップは、食事用の予約整理券がなくても利用できます。混雑時はショップ用の入場整理券が発行される場合があります。';
const restaurantAdmission = '食事を予約するときは、ローソンチケットで会場名と来店日を確認しましょう。' + restaurantShopping;

export const shops: ShopItem[] = [
  // 北海道・東北
  {
    id: 'chiikawa-land-sapporo', brand: 'ちいかわらんど', area: '北海道・東北', prefecture: '北海道',
    name: 'ちいかわらんど 札幌パルコ店', place: '札幌PARCO 本館地下2階',
    locationKey: '札幌PARCO',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/sapporo/index.html',
    visit: {
      address: '北海道札幌市中央区南1条西3-3',
      access: '地下鉄大通駅から直結。市電なら西4丁目で降りて徒歩約1分です。',
      accessUrl: 'https://sapporo.parco.jp/info/?gcd=access',
      tip: '地下街から向かうときは、札幌PARCO本館の地下2階を目指してください。',
      tipUrl: 'https://sapporo.parco.jp/shop/detail/?cd=028451',
    },
  },
  {
    id: 'mogumogu-otaru', brand: 'もぐもぐ本舗', area: '北海道・東北', prefecture: '北海道',
    name: 'ちいかわもぐもぐ本舗 小樽店', place: '小樽 堺町通り',
    locationKey: '北海道小樽市',
    openingHours: '9:30〜17:30', officialUrl: 'https://www.chiikawamogumogu.jp/stores/otaru/',
    visit: {
      address: '北海道小樽市堺町6-1',
      access: '南小樽駅から徒歩約8分。観光で堺町通りを歩くときにも立ち寄れます。',
      tip: '小樽店限定のグッズを扱う3号店です。限定品を探すときは、小樽店の投稿を選んで品切れや再入荷の案内を確認できます。',
      admission: '2026年12月25日〜2027年1月11日はデジタルチケットの事前取得が必要です。各日の前日20時から公式LINEで先着順に受け付けます。',
      admissionUrl: 'https://www.chiikawamogumogu.jp/2026/12/04/post-2868/',
    },
  },
  {
    id: 'chiikawa-land-sendai', brand: 'ちいかわらんど', area: '北海道・東北', prefecture: '宮城県',
    name: 'ちいかわらんど 仙台パルコ店', place: '仙台PARCO 本館（PARCO1）8階',
    locationKey: '仙台PARCO',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/sendai/index.html',
    visit: {
      address: '宮城県仙台市青葉区中央1-2-3',
      access: '仙台駅に直結した仙台マークワンの中にあります。駅から建物までは徒歩約3分です。',
      accessUrl: 'https://www.dai1bldg.co.jp/markone/',
      tip: '会場は駅の西口にあるPARCO1の8階です。駅前には別棟のPARCO2もあります。',
      tipUrl: 'https://sendai.parco.jp/shop/detail/?cd=028288',
    },
  },
  // 関東
  {
    id: 'chiikawa-land-koshigaya', brand: 'ちいかわらんど', area: '関東', prefecture: '埼玉県',
    name: 'ちいかわらんど 越谷レイクタウン店', place: 'イオンレイクタウンmori 3階',
    locationKey: 'イオンレイクタウン',
    openingHours: '10:00〜21:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/koshigaya/index.html',
    openedOn: '2026-06-19',
    visit: {
      address: '埼玉県越谷市レイクタウン3-1-1',
      access: 'JR越谷レイクタウン駅の北口を出て左前方に、mori行き無料シャトルバスの乗り場があります。',
      accessUrl: 'https://laketown.aeonmall.jp/access',
      tip: 'レイクタウンの中でもmoriにあるお店です。シャトルバスで到着したら、G5入口から館内に入ると便利です。',
    },
  },
  {
    id: 'mogumogu-kawagoe', brand: 'もぐもぐ本舗', area: '関東', prefecture: '埼玉県',
    name: 'ちいかわもぐもぐ本舗 川越店', place: '川越 菓子屋横丁',
    openingHours: '9:30〜17:30', officialUrl: 'https://www.chiikawamogumogu.jp/stores/kawagoe/',
    visit: {
      address: '埼玉県川越市元町2-7-9',
      access: '西武新宿線本川越駅から徒歩約20分。川越駅からバスを利用する場合は札の辻で下車し、徒歩約2分です。',
      tip: '菓子屋横丁でおみやげを選ぶなら、川越で扱うお芋のお菓子もチェック。バスで向かう日は、降りる停留所の「札の辻」を控えておくと便利です。',
      admission: '2026年12月25日〜2027年1月11日はデジタルチケットの事前取得が必要です。各日の前日20時から公式LINEで先着順に受け付けます。',
      admissionUrl: 'https://www.chiikawamogumogu.jp/2026/12/04/post-2863/',
    },
  },
  {
    id: 'chiikawa-land-harajuku', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都',
    name: 'ちいかわらんど 原宿店', place: 'キデイランド原宿店 1階',
    locationKey: 'キデイランド原宿店',
    openingHours: '11:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/harajuku/index.html',
    visit: {
      address: '東京都渋谷区神宮前6-1-9',
      access: '東京メトロ明治神宮前駅から徒歩約2分。JR原宿駅からは徒歩約6分です。',
      accessUrl: 'https://www.kiddyland.co.jp/event/lovelive202610/',
      tip: '売り場はキデイランドの1階。近くでパンも買うなら、明治神宮前駅側の東急プラザ表参道「オモカド」にベーカリーがあります。',
      tipUrl: 'https://www.kiddyland.co.jp/harajuku/',
      nearby: ['chiikawa-bakery-omokado'],
    },
  },
  {
    id: 'chiikawa-land-shinjuku', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都',
    name: 'ちいかわらんど 新宿店', place: '新宿オカダヤTFビル 2階 キデイランド新宿店',
    openingHours: '10:30〜20:30', officialUrl: 'https://chiikawa-info.jp/chiikawaland/shinjuku/index.html',
    visit: {
      address: '東京都新宿区新宿3-23-17',
      access: 'JR新宿駅東口から徒歩約2分。猫の大型ビジョンを目印に歌舞伎町方面へ進みます。',
      accessUrl: 'https://www.okadaya.co.jp/okadaya_blog/store/s100/',
      tip: '1階のキデイランド奥に上りエスカレーターがあります。階段を避けたい方は、駅のA8・A9出口以外の経路をご確認ください。',
      nearby: ['magical-shinjuku'],
    },
  },
  {
    id: 'chiikawa-land-ikebukuro', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都',
    name: 'ちいかわらんど 池袋パルコ店', place: '池袋PARCO 本館地下2階',
    locationKey: '池袋PARCO',
    openingHours: '11:00〜21:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/ikebukuro/index.html',
    openedOn: '2026-04-03',
    visit: {
      address: '東京都豊島区南池袋1-28-2',
      access: '池袋駅直結の池袋PARCO本館から地下2階の「POP CULTURE BASE」へ。駅前のP’PARCOとは別の建物です。',
      accessUrl: 'https://ikebukuro.parco.jp/feature/detail/?id=54132',
      tip: '同じ本館の7階にちいかわレストランがあります。両方の予約がある日は、フロア間の移動時間を見込んでください。',
      tipUrl: 'https://ikebukuro.parco.jp/shop/detail/?cd=030627',
      nearby: ['chiikawa-restaurant-ikebukuro'],
    },
  },
  {
    id: 'chiikawa-land-tokyo-station', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都',
    name: 'ちいかわらんど TOKYO Station', place: '東京駅一番街 東京キャラクターストリート 地下1階',
    locationKey: '東京駅一番街 東京キャラクターストリート',
    openingHours: '10:00〜20:30', officialUrl: 'https://chiikawa-info.jp/chiikawaland/tokyo/index.html',
    visit: {
      address: '東京都千代田区丸の内1-9-1',
      access: 'JR東京駅の改札外です。八重洲地下中央口の改札を出て、東京駅一番街の北側へ進みます。',
      accessUrl: 'https://www.tokyoeki-1bangai.co.jp/access/',
      tip: '現金のほかカード・電子マネー・コード決済に対応。TOKAI STATION POINTの対象店です。',
      tipUrl: 'https://www.tokyoeki-1bangai.co.jp/shop/detail/?cd=000198',
      nearby: ['chiikawa-bakery-mini'],
    },
  },
  {
    id: 'chiikawa-land-solamachi', brand: 'ちいかわらんど', area: '関東', prefecture: '東京都',
    name: 'ちいかわらんど 東京スカイツリータウン・ソラマチ店', place: '東京ソラマチ イーストヤード3階12番地 特設会場',
    locationKey: '東京ソラマチ',
    openingHours: '10:00〜21:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/solamachi/index.html',
    visit: {
      address: '東京都墨田区押上1-1-2',
      access: '押上駅ならB3・A2出口、とうきょうスカイツリー駅なら東改札・西改札からすぐに施設へ入れます。',
      accessUrl: 'https://www.tokyo-solamachi.jp/access/train/',
      tip: '館内図では3階のイーストヤード12番地が目印です。特設会場のため、訪問前に最新のフロアマップもご確認ください。',
      tipUrl: 'https://www.tokyo-solamachi.jp/pdf/floorguide/floorguide_ja.pdf#page=3',
    },
  },
  {
    id: 'magical-shinjuku', brand: 'まじかるちいかわ', area: '関東', prefecture: '東京都',
    name: 'まじかるちいかわストア 新宿マルイ店', place: '新宿マルイ 本館1階',
    locationKey: '新宿マルイ 本館',
    openingHours: '11:00〜20:00（施設の通常営業時間）', officialUrl: 'https://chiikawa-info.jp/magical_s.html',
    visit: {
      address: '東京都新宿区新宿3-30-13',
      access: '東京メトロ新宿三丁目駅から地下通路で本館地下1階へ入れます。売り場は1つ上の階です。',
      accessUrl: 'https://www.0101.co.jp/003/access/',
      tip: '新宿には複数のマルイがあります。まじかるちいかわストアは本館1階です。新宿駅東口のちいかわらんどと合わせて回る場合は建物が変わります。',
      tipUrl: 'https://www.0101.co.jp/003/info/tel.html',
      nearby: ['chiikawa-land-shinjuku'],
    },
  },
  {
    id: 'chiikawa-restaurant-ikebukuro', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都',
    name: 'ちいかわレストラン 池袋パルコ店', place: '池袋PARCO 本館7階',
    locationKey: '池袋PARCO',
    openingHours: 'カフェ 11:00〜21:30（ラストオーダー20:30）／ショップ 11:00〜21:00', officialUrl: 'https://cafe.parco.jp/event/information/chiikawarestaurant_tokyo?area=029439',
    visit: {
      address: '東京都豊島区南池袋1-28-2',
      access: '池袋駅直結の池袋PARCO本館へ入り、7階を目指します。',
      accessUrl: 'https://ikebukuro.parco.jp/info/',
      tip: 'カフェとショップは閉店時間が異なります。夜に食事と買い物を楽しみたい方は、料理の注文とショップでの買い物を済ませる時間を先に決めておきましょう。',
      admission: restaurantAdmission,
      admissionUrl: 'https://cafe.parco.jp/event/reservation/chiikawarestaurant_tokyo?area=029439',
      nearby: ['chiikawa-land-ikebukuro'],
    },
  },
  { id: 'chiikawa-ramen-ikebukuro', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都', name: 'ちいかわラーメン 豚 池袋パルコ店', place: '池袋PARCO', temporary: true, note: '期間限定・終了日未定。予約方法は店舗ごとに異なります。', officialUrl: 'https://cafe.parco.jp/event/chiikawaramenbuta_ikebukuro?area=029688' },
  {
    id: 'chiikawa-bakery-omokado', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都',
    name: 'ちいかわベーカリー', place: '東急プラザ表参道「オモカド」3階',
    locationKey: '東急プラザ表参道「オモカド」',
    openingHours: '11:00〜20:00（最終入店19:30）', officialUrl: 'https://chiikawabakery.jp/information/',
    visit: {
      address: '東京都渋谷区神宮前4-30-3',
      access: '東京メトロ明治神宮前駅5番出口から徒歩約1分、JR原宿駅から徒歩約4分です。',
      tip: '施設に着いたら3階のベーカリー入口へ。優先入場券を使う場合は、メールのQRコードを表示できるようにしておきましょう。',
      admission: '優先入場券をお持ちの方は、指定時間の15分前から入口で受け付けます。予約時刻を15分過ぎても到着されない場合はキャンセルになります。',
      nearby: ['chiikawa-land-harajuku'],
    },
  },
  {
    id: 'chiikawa-bakery-mini', brand: 'カフェ・飲食', area: '関東', prefecture: '東京都',
    name: 'ちいかわベーカリー mini', place: '大丸東京店 地下1階',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawabakery.jp/information-mini/',
    openedOn: '2026-12-18',
    visit: {
      address: '東京都千代田区丸の内1-9-1',
      access: '東京駅直結の大丸東京店へ。ベーカリー mini の売り場は地下1階です。',
      tip: 'ほかのベーカリーと品ぞろえが違うため、mini のメニューを確認してから向かいましょう。',
      admission: '開店から当面はデジタル整理券で案内されます。実施日は前日までに公式Xで告知され、当日8時に受付が始まります。',
      nearby: ['chiikawa-land-tokyo-station'],
      eventId: 'chiikawa-bakery-mini-daimaru-tokyo-2026',
    },
  },
  { id: 'chiikawa-park-ikebukuro', brand: 'その他公式店', area: '関東', prefecture: '東京都', name: 'ちいかわパーク', place: 'サンシャインシティ アネックス B1F・1F', note: '体験型施設・チケット要確認' },
  {
    id: 'chiikawa-land-yokohama', brand: 'ちいかわらんど', area: '関東', prefecture: '神奈川県',
    name: 'ちいかわらんど 横浜店', place: '横浜スカイビル 8階 キデイランド横浜店',
    openingHours: '10:30〜20:30', officialUrl: 'https://chiikawa-info.jp/chiikawaland/yokohama/index.html',
    visit: {
      address: '神奈川県横浜市西区高島2-19-12',
      access: '横浜駅東口から直結。JRの改札からは徒歩約3分、東横線・みなとみらい線からは約5分です。',
      accessUrl: 'https://www.yokohama-sky.co.jp/access/',
      tip: '駅の案内表示では「スカイビル」を探し、8階のキデイランドへ向かってください。',
      tipUrl: 'https://www.yokohama-sky.co.jp/shop/kiddyland',
    },
  },
  {
    id: 'mogumogu-kamakura', brand: 'もぐもぐ本舗', area: '関東', prefecture: '神奈川県',
    name: 'ちいかわもぐもぐ本舗 鎌倉店', place: '二の鳥居ビル 1階',
    openingHours: '10:00〜18:00', officialUrl: 'https://www.chiikawamogumogu.jp/stores/kamakura/',
    openedOn: '2026-12-21',
    visit: {
      address: '神奈川県鎌倉市小町2-10-18',
      access: 'JR鎌倉駅から徒歩約3分。鶴岡八幡宮の二の鳥居を目印に向かいます。',
      tip: '鎌倉店限定の商品コレクションがあります。開店時の事前入店予約については、鎌倉店の対象日と抽選スケジュールをご確認ください。',
      eventId: 'chiikawa-mogumogu-kamakura-2026',
    },
  },
  // 北陸・東海
  {
    id: 'chiikawa-land-kanazawa', brand: 'ちいかわらんど', area: '北陸・東海', prefecture: '石川県',
    name: 'ちいかわらんど 金沢フォーラス店', place: '金沢フォーラス 3階 キデイランド',
    locationKey: '金沢フォーラス',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/kanazawa/index.html',
    visit: {
      address: '石川県金沢市堀川新町3-1',
      access: 'JR金沢駅・北陸鉄道北鉄金沢駅から、それぞれ徒歩約1分です。',
      accessUrl: 'https://www.forus.co.jp/kanazawa/access',
      tip: '館内では「キデイランド／ちいかわらんど」の表示が目印。車で行くときは、専用・提携駐車場ごとに利用条件を確認できます。',
      tipUrl: 'https://www.forus.co.jp/kanazawa/shop/6589',
    },
  },
  {
    id: 'chiikawa-land-nagoya', brand: 'ちいかわらんど', area: '北陸・東海', prefecture: '愛知県',
    name: 'ちいかわらんど 名古屋パルコ店', place: '名古屋PARCO 東館3階',
    locationKey: '名古屋PARCO 東館3F',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/nagoya/index.html',
    visit: {
      address: '愛知県名古屋市中区栄3-29-1',
      access: '地下鉄名城線の矢場町駅からパルコ連絡通路を通って館内へ。東館の3階を目指します。',
      accessUrl: 'https://www.kotsu.city.nagoya.jp/rp/reader/trp0001096.htm',
      tip: 'まじかるちいかわストアも東館にあります。そちらの売り場は地下1階です。',
      tipUrl: 'https://nagoya.parco.jp/shop/detail/?cd=028146',
      nearby: ['magical-nagoya'],
    },
  },
  {
    id: 'magical-nagoya', brand: 'まじかるちいかわ', area: '北陸・東海', prefecture: '愛知県',
    name: 'まじかるちいかわストア 名古屋パルコ店', place: '名古屋PARCO 東館地下1階',
    locationKey: '名古屋PARCO 東館B1F',
    openingHours: '10:00〜20:00（施設の物販フロア）', officialUrl: 'https://chiikawa-info.jp/magical_s.html',
    visit: {
      address: '愛知県名古屋市中区栄3-29-1',
      access: '地下鉄名城線の矢場町駅から名古屋PARCOに直結しています。東館地下1階へ進みます。',
      accessUrl: 'https://nagoya.parco.jp/info/',
      tip: 'まじかるちいかわのグッズを先に見たら、同じ東館3階のちいかわらんどにも足を延ばせます。入場案内はそれぞれのお店で確認してください。',
      tipUrl: 'https://nagoya.parco.jp/shop/detail/?cd=029195',
      nearby: ['chiikawa-land-nagoya'],
    },
  },
  // 関西
  {
    id: 'chiikawa-land-kyoto', brand: 'ちいかわらんど', area: '関西', prefecture: '京都府',
    name: 'ちいかわらんど 京都四条河原町店', place: 'キデイランド京都四条河原町店 3階',
    locationKey: '京都河原町エリア',
    openingHours: '11:00〜21:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/kyoto/index.html',
    visit: {
      address: '京都府京都市中京区河原町通蛸薬師下ル塩屋町344',
      access: '阪急京都河原町駅から四条河原町交差点へ。京阪祇園四条駅からは四条大橋を渡って交差点へ向かいます。',
      accessUrl: 'https://ja.kyoto.travel/tourism/single01.php?category_id=8&tourism_id=2686',
      tip: '交差点から河原町通を北へ進み、蛸薬師通の手前でキデイランドを探してください。',
      tipUrl: 'https://www.kiddyland.co.jp/shoplist/kyoto_kawaramachi/',
    },
  },
  {
    id: 'mogumogu-fushimi', brand: 'もぐもぐ本舗', area: '関西', prefecture: '京都府',
    name: 'ちいかわもぐもぐ本舗 京都伏見店', place: '伏見稲荷大社の参道',
    locationKey: '伏見稲荷エリア',
    openingHours: '9:30〜17:30', officialUrl: 'https://www.chiikawamogumogu.jp/stores/fushimi/',
    visit: {
      address: '京都府京都市伏見区深草稲荷中之町46-1',
      access: 'JR稲荷駅から徒歩約5分、京阪伏見稲荷駅から徒歩約10分です。',
      tip: '京都伏見店限定のグッズや記念撮影スポットがあります。',
    },
  },
  {
    id: 'chiikawa-land-umeda', brand: 'ちいかわらんど', area: '関西', prefecture: '大阪府',
    name: 'ちいかわらんど 大阪梅田店', place: '阪急三番街 南館地下1階 キデイランド大阪梅田店',
    locationKey: 'キデイランド大阪梅田店',
    openingHours: '10:00〜21:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/osaka/index.html',
    visit: {
      address: '大阪府大阪市北区芝田1-1-3',
      access: '阪急大阪梅田駅直結。大阪メトロ御堂筋線の梅田駅からは北改札を出て右へ徒歩約1分です。',
      accessUrl: 'https://www.h-sanbangai.com/access/',
      tip: '阪急三番街には北館にもキデイランドの売り場があります。ちいかわらんどに行くときは南館を目印にしてください。',
      tipUrl: 'https://www.h-sanbangai.com/shop/detail/408',
      nearby: ['magical-umeda', 'chiikawa-bakery-osaka'],
    },
  },
  {
    id: 'chiikawa-land-shinsaibashi', brand: 'ちいかわらんど', area: '関西', prefecture: '大阪府',
    name: 'ちいかわらんど 心斎橋パルコ店', place: '心斎橋PARCO 6階',
    locationKey: '心斎橋PARCO',
    openingHours: '10:00〜20:00', officialUrl: 'https://chiikawa-info.jp/chiikawaland/shinsaibashi/index.html',
    visit: {
      address: '大阪府大阪市中央区心斎橋筋1-8-3',
      access: '大阪メトロ心斎橋駅の南改札から心斎橋PARCOへ直結しています。',
      accessUrl: 'https://shinsaibashi.parco.jp/space14/',
      tip: 'グッズを探すときは6階のキャラクターショップが集まるフロアへ。館内のちいかわラーメン 豚は地下2階です。',
      tipUrl: 'https://shinsaibashi.parco.jp/shop/popculture/',
    },
  },
  {
    id: 'magical-umeda', brand: 'まじかるちいかわ', area: '関西', prefecture: '大阪府',
    name: 'まじかるちいかわストア 梅田HEP FIVE店', place: 'HEP FIVE 地下1階 14番',
    locationKey: 'HEP FIVE',
    openingHours: '11:00〜21:00（施設の物販フロア）', officialUrl: 'https://chiikawa-info.jp/magical_s.html',
    visit: {
      address: '大阪府大阪市北区角田町5-15',
      access: '阪急大阪梅田駅から徒歩約3分、JR大阪駅御堂筋口から徒歩約4分です。',
      accessUrl: 'https://www.hepfive.jp/access',
      tip: 'まじかるちいかわストア限定商品を扱うお店です。地下1階のフロアマップでは14番。阪急三番街のちいかわらんどとは別の建物です。',
      tipUrl: 'https://www.hepfive.jp/shop_list/detail/315',
      nearby: ['chiikawa-land-umeda', 'chiikawa-bakery-osaka'],
    },
  },
  {
    id: 'chiikawa-bakery-osaka', brand: 'カフェ・飲食', area: '関西', prefecture: '大阪府',
    name: 'ちいかわベーカリー OSAKA', place: 'KITTE大阪 3階',
    openingHours: '11:00〜20:00（最終入店19:35）', officialUrl: 'https://chiikawabakery.jp/information-osaka/',
    visit: {
      address: '大阪府大阪市北区梅田3-2-2 JPタワー大阪',
      access: 'JR大阪駅直結のKITTE大阪へ。JPタワー大阪内の3階です。',
      tip: 'ベーカリーの優先入場券と、周辺で開催される期間限定ショップの入場方法は別々に確認してください。',
      admission: '優先入場券を使う場合は予約枠の開始15分前から入口付近で受け付けます。予約時間から15分以上過ぎるとキャンセルになります。',
      nearby: ['chiikawa-land-umeda', 'magical-umeda'],
    },
  },
  { id: 'chiikawa-ramen-shinsaibashi', brand: 'カフェ・飲食', area: '関西', prefecture: '大阪府', name: 'ちいかわラーメン 豚 心斎橋パルコ店', place: '心斎橋PARCO', temporary: true, note: '期間限定・終了日未定。予約方法は店舗ごとに異なります。', officialUrl: 'https://cafe.parco.jp/event/chiikawaramenbuta_shinsaibashi?area=029689' },
  // 中国・九州・沖縄
  {
    id: 'chiikawa-land-hiroshima', brand: 'ちいかわらんど', area: '中国・九州・沖縄', prefecture: '広島県',
    name: 'ちいかわらんど 広島パルコ店', place: '広島PARCO 本館地下1階',
    locationKey: '広島PARCO',
    openingHours: '10:00〜20:30', officialUrl: 'https://chiikawa-info.jp/chiikawaland/hiroshima/index.html',
    visit: {
      address: '広島県広島市中区本通10-1',
      access: '広島電鉄の八丁堀電停から広島PARCO本館まで徒歩約5分です。',
      accessUrl: 'https://www.club-quattro.com/hiroshima/',
      tip: '売り場は本館の地下1階です。車で行く場合は、施設が案内する直営・提携駐車場とサービス対象を確認しておきましょう。',
      tipUrl: 'https://hiroshima.parco.jp/info/',
    },
  },
  {
    id: 'chiikawa-land-fukuoka', brand: 'ちいかわらんど', area: '中国・九州・沖縄', prefecture: '福岡県',
    name: 'ちいかわらんど 福岡パルコ店', place: '福岡PARCO 本館8階 キデイランド',
    locationKey: '福岡PARCO',
    openingHours: '10:00〜20:30', officialUrl: 'https://chiikawa-info.jp/chiikawaland/fukuoka/index.html',
    visit: {
      address: '福岡県福岡市中央区天神2-11-1',
      access: '地下鉄天神駅の西口・7番出口直結。西鉄福岡（天神）駅からは北口改札を出てすぐです。',
      accessUrl: 'https://fukuoka.parco.jp/info/',
      tip: '本館8階の天神キャラパークへ。館内案内でキデイランドを探すと売り場の位置を確認できます。',
      tipUrl: 'https://fukuoka.parco.jp/shop/detail/?cd=006228',
    },
  },
  {
    id: 'chiikawa-restaurant-okinawa', brand: 'カフェ・飲食', area: '中国・九州・沖縄', prefecture: '沖縄県',
    name: 'ちいかわレストラン 沖縄PARCO CITY店', place: 'サンエー浦添西海岸 PARCO CITY 1階 グリーンゾーン',
    locationKey: 'サンエー浦添西海岸 PARCO CITY',
    openingHours: '10:00〜22:00（フードは21:00、ドリンクは21:30まで注文可）', officialUrl: 'https://www.parcocity.jp/floorguide/detail/index_scd-000535.html',
    visit: {
      address: '沖縄県浦添市西洲3-1-1',
      access: 'おもろまち駅前からカリー観光のシャトルバスが利用できます。施設には無料駐車場もあります。',
      accessUrl: 'https://www.parcocity.jp/access/',
      tip: '沖縄限定メニューがあるレストランです。同じグリーンゾーンの3階にはシーサーのおみやげやさんがあります。',
      admission: restaurantAdmission,
      admissionUrl: 'https://cafe.parco.jp/event/reservation/chiikawarestaurant_okinawa?area=030528',
      nearby: ['shisa-omiyage'],
    },
  },
  {
    id: 'shisa-omiyage', brand: 'その他公式店', area: '中国・九州・沖縄', prefecture: '沖縄県',
    name: 'シーサーのおみやげやさん', place: 'サンエー浦添西海岸 PARCO CITY 3階 グリーンゾーン',
    openingHours: '10:00〜22:00', officialUrl: 'https://www.parcocity.jp/floorguide/detail/index_scd-000440.html',
    openedOn: '2023-12-15',
    visit: {
      address: '沖縄県浦添市西洲3-1-1',
      access: 'おもろまち駅前からカリー観光のシャトルバスで施設へ。車で行く方は施設の駐車場を利用できます。',
      accessUrl: 'https://www.parcocity.jp/access/',
      tip: '沖縄でシーサーのおみやげを探せるお店です。ちいかわレストランのある1階からは、グリーンゾーン内で3階へ上がります。',
      nearby: ['chiikawa-restaurant-okinawa'],
    },
  },
  {
    id: 'shisa-omiyage-naha', brand: 'その他公式店', area: '中国・九州・沖縄', prefecture: '沖縄県',
    name: 'シーサーのおみやげやさん 那覇空港店', place: '那覇空港 国際線エリア2階',
    openingHours: '7:00〜20:30', officialUrl: 'https://www.naha-airport.co.jp/news/22093/',
    openedOn: '2026-08-12',
    visit: {
      address: '沖縄県那覇市字鏡水150 那覇空港',
      access: 'ゆいレール那覇空港駅からは国内線側の2階連絡通路を通り、国際線エリアへ向かいます。',
      accessUrl: 'https://www.naha-airport.co.jp/flight/route/internal_arrival/',
      tip: '開店時にはスッパイマンやオリオンビールとのコラボ商品も案内されました。現在の在庫は未確認です。搭乗前に寄る場合は、利用便の搭乗口とお店の位置を確認しておきましょう。',
    },
  },
  // 海外の常設公式店。営業時間・入店方法は訪問前に運営元の案内を確認する。
  { id: 'chiikawa-shop-yongsan-seoul', brand: '海外公式店', area: '海外', prefecture: '韓国・ソウル', name: 'ちいかわショップ 龍山店', place: 'アイパークモール龍山店 リビングパーク3F ドーパミンステーション', note: '営業時間 10:30〜22:00（現地時間）', officialUrl: 'https://korean.visitseoul.net/shopping/ChiikawaShop/KOPkptqaw' },
  { id: 'chiikawa-shop-hong-kong-moko', brand: '海外公式店', area: '海外', prefecture: '香港・旺角', name: 'CHIIKAWA SHOP in HONG KONG', place: 'MOKO 新世紀廣場 MTR階 M10號舖', note: '営業時間 11:30〜21:30（現地時間）', officialUrl: 'https://www.moko.com.hk/zh-hans/shoppings/chiikawa-shop-in-hong-kong/' },
  { id: 'chiikawa-shop-taipei', brand: '海外公式店', area: '海外', prefecture: '台湾・台北', name: 'CHIIKAWA SHOP in TAIPEI', place: '台北市中山區長安西路19號', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://linktr.ee/0percent.taipei' },
  { id: 'chiikawa-obanyaki-taipei', brand: '海外公式店', area: '海外', prefecture: '台湾・台北', name: 'CHIIKAWA OBANYAKI in TAIPEI', place: '台北市大同區赤峰街41巷9號', note: '2026年11月21日オープン。営業時間 12:00〜20:00（現地時間）', officialUrl: 'https://prtimes.jp/main/html/rd/p/000000004.000187317.html/' },
  // 中国本土の開店済み旗艦店。営業時間・入店方法は訪問前に公式案内を確認する。
  { id: 'chiikawa-shop-shanghai', brand: '海外公式店', area: '海外', prefecture: '中国・上海', name: 'ちいかわ 上海旗艦店', place: '上海黄浦区南京东路139号', openedOn: '2025-09-27', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024/Q50dMf72A' },
  { id: 'chiikawa-shop-hangzhou', brand: '海外公式店', area: '海外', prefecture: '中国・杭州', name: 'ちいかわ 杭州旗艦店', place: '湖滨in77（杭州市上城区东坡路2号）', openedOn: '2026-04-26', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-nanjing', brand: '海外公式店', area: '海外', prefecture: '中国・南京', name: 'ちいかわ 南京旗艦店', place: '南京新百中心（南京市中山南路1号）', openedOn: '2026-07-24', note: '営業時間・入店方法は公式案内をご確認ください', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-guangzhou', brand: '海外公式店', area: '海外', prefecture: '中国・広州', name: 'ちいかわ 広州旗艦店', place: '天河城购物中心1层108铺（广州市天河区天河路208号）', openedOn: '2026-09-24', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024' },
  { id: 'chiikawa-shop-shenzhen', brand: '海外公式店', area: '海外', prefecture: '中国・深圳', name: 'ちいかわ 深圳旗艦店', place: '海岸城购物中心L2 290-291铺（深圳市南山区文心五路33号）', openedOn: '2026-09-25', openingHours: '10:00〜22:00（現地時間）', officialUrl: 'https://weibo.com/7963282024' },
];

const shopIds = new Set<string>();
for (const shop of shops) {
  if (!shop.id.trim()) throw new Error('A permanent shop record has an empty id.');
  if (shopIds.has(shop.id)) throw new Error(`Duplicate permanent shop id: ${shop.id}`);
  if (shop.officialUrl && new URL(shop.officialUrl).protocol !== 'https:') throw new Error(`Permanent shop official URL must use HTTPS: ${shop.id}`);
  if (shop.openedOn && !/^\d{4}-\d{2}-\d{2}$/.test(shop.openedOn)) throw new Error(`Permanent shop openedOn must use YYYY-MM-DD: ${shop.id}`);
  if (shop.visit) {
    if (!shop.openingHours || !shop.officialUrl || shop.temporary || !shop.visit.address.startsWith(shop.prefecture)
      || !shop.visit.access || !shop.visit.tip) throw new Error('Incomplete shop guide: ' + shop.id);
    for (const url of [shop.visit.accessUrl, shop.visit.tipUrl, shop.visit.admissionUrl]) {
      if (url && new URL(url).protocol !== 'https:') throw new Error('Invalid shop source: ' + shop.id);
    }
  }
  shopIds.add(shop.id);
}

export const shopIndex = new Map(shops.map(shop => [shop.id, shop]));
export function getShopPath(id: string): string | undefined {
  if (id === 'chiikawa-park-ikebukuro') return '/chiikawa-park/';
  if (shopIndex.get(id)?.visit) return '/shops/' + id + '/';
}
export function getShopMap(shop: ShopItem): string {
  const place = shop.visit?.address ?? shop.prefecture + ' ' + shop.place;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop.name + ' ' + place);
}
for (const shop of shops) {
  for (const nearby of shop.visit?.nearby ?? []) {
    if (!getShopPath(nearby) || nearby === shop.id) throw new Error('Invalid nearby shop: ' + nearby);
  }
}
