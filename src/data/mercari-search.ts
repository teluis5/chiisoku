// 通常検索専用。アンバサダーの発行済みリンクは組み立て直さない。
export function mercariSearchUrl(keyword: string) {
  return `https://jp.mercari.com/search?keyword=${encodeURIComponent(keyword)}&status=on_sale`;
}

export function releaseMercariUrl(
  product: { date: string; category: string; mercariKeyword?: string },
  now = Date.now(),
) {
  const keyword = product.mercariKeyword?.trim();
  if (!keyword || product.category === '食品') return null;
  const release = Date.parse(`${product.date}T00:00:00+09:00`);
  return release <= now ? mercariSearchUrl(keyword) : null;
}
