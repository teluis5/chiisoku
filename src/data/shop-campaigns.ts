import { shops } from './shops';

export type ShopCampaign = {
  id: string;
  title: string;
  startsOn: string;
  endsOn?: string;
  shopIds: string[];
  officialUrl: string;
  checkedAt: string;
  stockNote: string;
};

/** Store-specific sales that share the permanent-store catalog. */
export const shopCampaigns: ShopCampaign[] = [
  {
    id: 'chiikawa-clinic-2026',
    title: 'ちいかわクリニック記念商品',
    startsOn: '2026-11-27',
    shopIds: [
      'chiikawa-land-harajuku',
      'chiikawa-land-shinjuku',
      'chiikawa-land-ikebukuro',
      'chiikawa-land-solamachi',
      'chiikawa-land-yokohama',
      'chiikawa-land-koshigaya',
      'chiikawa-land-kyoto',
      'chiikawa-land-shinsaibashi',
      'chiikawa-land-kanazawa',
      'chiikawa-land-fukuoka',
      'chiikawa-land-sapporo',
    ],
    officialUrl: 'https://prtimes.jp/main/html/rd/p/000000412.000001117.html',
    checkedAt: '2026-12-12',
    stockNote: '公式発表に終了日は記載されていません。商品は在庫状況により品切れの場合があります。',
  },
  {
    id: 'chiikawa-clinic-umeda-2026',
    title: 'ちいかわクリニック 12月11日発売商品',
    startsOn: '2026-12-11',
    shopIds: ['chiikawa-land-umeda'],
    officialUrl: 'https://chiikawa-info.jp/p26/chiikawaclinic/',
    checkedAt: '2026-12-13',
    stockNote: '大阪梅田の期間限定会場は12月9日に終了。12月11日発売商品の取扱店です。現在の在庫は店舗の案内をご確認ください。',
  },
];

const shopIds = new Set(shops.map(shop => shop.id));
const campaignIds = new Set<string>();
for (const campaign of shopCampaigns) {
  if (campaignIds.has(campaign.id)) throw new Error(`Duplicate store campaign id: ${campaign.id}`);
  campaignIds.add(campaign.id);
  if (!campaign.officialUrl.startsWith('https://')) throw new Error(`Store campaign "${campaign.id}" needs an official HTTPS source.`);
  const campaignShopIds = new Set<string>();
  for (const shopId of campaign.shopIds) {
    if (campaignShopIds.has(shopId)) throw new Error(`Duplicate shop "${shopId}" in campaign "${campaign.id}".`);
    if (!shopIds.has(shopId)) throw new Error(`Campaign "${campaign.id}" references unknown shop "${shopId}".`);
    campaignShopIds.add(shopId);
  }
  if (!campaign.shopIds.length) throw new Error(`Store campaign "${campaign.id}" has no participating stores.`);
}

export function getShopCampaigns(shopId: string): ShopCampaign[] {
  return shopCampaigns.filter(campaign => campaign.shopIds.includes(shopId));
}

export function getShopCampaign(campaignId: string): ShopCampaign | undefined {
  return shopCampaigns.find(campaign => campaign.id === campaignId);
}
