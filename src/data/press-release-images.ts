export type PressReleaseImage = {
  url: string;
  alt: string;
  credit: string;
  creditUrl: string;
  caption?: string;
};

const standardPopupSeriesReferenceImage: PressReleaseImage = {
  url: 'https://prcdn.freetls.fastly.net/release_image/24522/716/24522-716-276165da7f0d60e416efd8f41094f12e-1477x1108.jpg',
  alt: '中部国際空港セントレアで開催された「ちいかわ POP UP STORE」の売り場。キャラクターパネルと商品棚が並ぶ。',
  credit: '中部国際空港株式会社',
  creditUrl: 'https://prtimes.jp/main/html/rd/p/000000716.000024522.html',
  caption: '中部国際空港セントレアで開催された会場の様子（本記事の会場とは異なります）。',
};

export const pressReleaseImages: Partial<Record<string, PressReleaseImage>> = {
  'chiikawa-chiipla-bicycle-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/168561/74/168561-74-c2a0d6d0fadb2093b561dec52b2299c9-3900x3900.jpg',
    alt: 'ちいプラ「ちいかわと自転車」の商品画像',
    credit: 'グレイ・パーカー・サービス／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000074.000168561.html',
    caption: '画像は2026年10月の先行受注発表時の「ちいかわと自転車」です。',
  },
  'asahikawa-popup-2026': standardPopupSeriesReferenceImage,
  'hamamatsu-popup-2026': standardPopupSeriesReferenceImage,
  'hanyu-popup-2026': standardPopupSeriesReferenceImage,
  'ikebukuro-popup-2026': standardPopupSeriesReferenceImage,
  'kisarazu-popup-2026': standardPopupSeriesReferenceImage,
  'mito-popup-2026': standardPopupSeriesReferenceImage,
  'mizonokuchi-popup-2026': standardPopupSeriesReferenceImage,
  'naha-popup-2026': standardPopupSeriesReferenceImage,
  'narita-popup-2026': standardPopupSeriesReferenceImage,
  'ota-popup-2026': standardPopupSeriesReferenceImage,
  'sano-popup-2026': standardPopupSeriesReferenceImage,
  'shimoda-popup-2026': standardPopupSeriesReferenceImage,
  'shinrifu-popup-2026': standardPopupSeriesReferenceImage,
  'takasaki-popup-2026': standardPopupSeriesReferenceImage,
  'taichung-popup-2026': {
    ...standardPopupSeriesReferenceImage,
    caption: '中部国際空港セントレアで開催された国内会場の参考写真です（台中会場の売場・取扱商品・開催条件を示すものではありません）。',
  },
  'chiikawa-permanent-shops-guide-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/1117/397/1117-397-79d52df68036a3b3e91980040b8905c1-3900x2640.jpg',
    alt: 'ちいかわらんどのロゴと、ちいかわたちのイラスト',
    credit: '株式会社キデイランド／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000397.000001117.html',
    caption: 'ちいかわらんどのブランドイメージ（越谷レイクタウン店オープン告知資料。店舗一覧の一例として掲載）。',
  },
  'chiikawa-seven-cafe-cups-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/155396/1373/155396-1373-12e9e280f6e8dee8dcb0e8f09e7e5485-912x585.png',
    alt: 'セブンカフェのホットカフェラテに登場したちいかわコラボカップ',
    credit: 'セブン‐イレブン・ジャパン／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000001373.000155396.html',
  },
  'chiikawa-seven-eleven-winter-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/155396/1373/155396-1373-48fde62050cacf85ecb33df022f220a5-3900x2758.jpg',
    alt: 'セブン‐イレブン「冬もちいかわとワクワクしよっ！」のキャンペーン画像',
    credit: 'セブン‐イレブン・ジャパン／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000001373.000155396.html',
  },
  'chiikawa-bakery-nagoya-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/86964/339/86964-339-f903da990409626e57fc10154705eb8c-1920x1080.jpg',
    alt: 'ちいかわベーカリー NAGOYA POP UP SHOPの開催告知',
    credit: 'エルティーアール／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000339.000086964.html',
  },
  'chiikawa-9090-popup-2027': {
    url: 'https://prcdn.freetls.fastly.net/release_image/34263/211/34263-211-d8683460da9421d714e1ee2dd3e6f268-3900x2194.jpg',
    alt: '9090×ちいかわ第2弾コラボとPOPUP TOURの告知画像',
    credit: 'yutori',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000211.000034263.html',
  },
  'chiikawa-pocket-app-guide-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-7bcd6b47f03ebe07810ce31831dcb9a7-1200x630.jpg',
    alt: 'ちいかわぽけっと第5弾グッズとPOP UP STOREの告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'chiikawa-pocket5-ikebukuro-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-322e753dcfd57eae6ae4dc7c10f15822-1920x1080.png',
    alt: 'ちいかわぽけっと POP UP STORE第5弾の開催告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'chiikawa-pocket5-sendai-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-322e753dcfd57eae6ae4dc7c10f15822-1920x1080.png',
    alt: 'ちいかわぽけっと POP UP STORE第5弾の開催告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'chiikawa-pocket5-tennoji-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-322e753dcfd57eae6ae4dc7c10f15822-1920x1080.png',
    alt: 'ちいかわぽけっと POP UP STORE第5弾の開催告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'chiikawa-pocket5-nagoya-2027': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-322e753dcfd57eae6ae4dc7c10f15822-1920x1080.png',
    alt: 'ちいかわぽけっと POP UP STORE第5弾の開催告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'chiikawa-pocket5-hakata-2027': {
    url: 'https://prcdn.freetls.fastly.net/release_image/156996/49/156996-49-322e753dcfd57eae6ae4dc7c10f15822-1920x1080.png',
    alt: 'ちいかわぽけっと POP UP STORE第5弾の開催告知',
    credit: 'アプリボット／©nagano / chiikawa committee Developed by Applibot, Inc.',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000049.000156996.html',
  },
  'omiya-popup-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/31382/2578/31382-2578-065b731e9a573410c7238d5a40315261-1040x1040.jpg',
    alt: 'そごう大宮店のちいかわ POP UP STORE開催告知',
    credit: 'そごう・西武',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000002578.000031382.html',
  },
  'nara-popup-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/155220/207/155220-207-5a4d43a81bc55c2eb97a07685af071e1-842x1191.jpg',
    alt: '近鉄百貨店奈良店のちいかわ POP UP STORE開催告知',
    credit: '近鉄百貨店',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000207.000155220.html',
  },
  'kyoto-popup-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/26530/750/26530-750-292778d0d391acabeba0f9378b71eae3-1338x1893.jpg',
    alt: 'JR京都駅西口のちいかわ POP UP STORE開催告知',
    credit: 'ヘソホールディングス／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000750.000026530.html',
  },
  'clinic-nurse-mascot-2026': {
    url: 'https://prcdn.freetls.fastly.net/release_image/168561/83/168561-83-4d37502d9267ee10ce3aed79114fa38c-2677x2700.jpg',
    alt: 'ちいかわクリニックのナースなマスコット商品画像',
    credit: 'グレイ・パーカー・サービス／©nagano',
    creditUrl: 'https://prtimes.jp/main/html/rd/p/000000083.000168561.html',
  },
};
