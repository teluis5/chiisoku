type GoodsRelevanceInput = {
  title: string;
  reviewCount?: number;
  reviewAverage?: number;
};

// Marketplace listings often combine many character variants in one product.
// Keep those listings searchable, but place clearly Chiikawa-focused products first.
const otherFranchiseTerms = [
  'ポケモン', 'ピカチュウ', 'アンパンマン', 'パウパト', 'トミカ', 'プラレール',
  'トトロ', 'ジブリ', 'ディズニー', 'ミッキー', 'ミニー', 'スヌーピー',
  'ピクミン', 'マリオ', 'キティ', 'クロミ', 'マイメロ', 'シナモロール',
  'すみっコぐらし', 'ドラえもん', 'ミッフィー', 'カービィ', 'パンどろぼう',
  'プリンセス', 'マインクラフト', 'スプラトゥーン', 'クレヨンしんちゃん',
  'トムとジェリー', 'ミニオン', 'しまじろう', 'ムーミン', 'パウパトロール',
];

const broadListingTerms = [
  'キャラクター', 'おまかせ', '選べる', '全種類', '全種', '各種', 'ランダム', 'アソート',
];

export function getGoodsRelevanceScore(item: GoodsRelevanceInput): number {
  const title = item.title.toLocaleLowerCase('ja-JP');
  const chiikawaPosition = title.indexOf('ちいかわ');
  if (chiikawaPosition < 0) return -1000;

  let score = 100 - Math.min(chiikawaPosition, 60);
  const otherFranchiseCount = otherFranchiseTerms.filter((term) => title.includes(term)).length;
  const isBroadListing = broadListingTerms.some((term) => title.includes(term));

  if (otherFranchiseCount >= 6) score -= 45;
  else if (otherFranchiseCount >= 3) score -= 25;
  else if (otherFranchiseCount >= 2) score -= 10;

  if (isBroadListing && otherFranchiseCount >= 2) score -= 15;
  if (/ちいかわ.{0,24}(公式ライセンス|ライセンス品|公式グッズ)/.test(title)) score += 15;

  return score;
}

export function compareChiikawaGoods(a: GoodsRelevanceInput, b: GoodsRelevanceInput): number {
  return getGoodsRelevanceScore(b) - getGoodsRelevanceScore(a)
    || (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
    || (b.reviewAverage ?? 0) - (a.reviewAverage ?? 0);
}
