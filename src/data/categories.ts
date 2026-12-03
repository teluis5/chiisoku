export const categories = [
  { slug: 'goods', name: 'グッズ', description: '新商品や予約、販売情報' },
  { slug: 'popup', name: 'ポップアップ', description: '期間限定ショップや催事' },
  { slug: 'shops', name: '店舗・カフェ', description: '常設店やカフェ、飲食店' },
  { slug: 'collaboration', name: 'コラボ', description: '企業や施設とのコラボ情報' },
  { slug: 'anime-movie', name: 'アニメ・映画', description: '放送や映画に関する情報' },
  { slug: 'games', name: 'ゲーム', description: 'ゲームやアプリの情報' },
] as const;
export type NewsCategory = typeof categories[number]['name'];
