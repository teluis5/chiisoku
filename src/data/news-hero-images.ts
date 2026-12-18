import type { PressReleaseImage } from './press-release-images';
import { downloadedNewsPressImages } from './news-press-image-files';
import sushiPost from './x-posts/2121171933580705825.json';

export type NewsHero = {
  kind: 'press' | 'illustration' | 'photo' | 'x';
  url: string;
  alt: string;
  credit?: string;
  creditUrl?: string;
  caption?: string;
};

const customHeroes: Record<string, NewsHero> = {
  'chiikawa-bakery-mini-daimaru-tokyo-2026': {
    kind: 'photo',
    url: '/news-heroes/bakery-mini-daimaru-visit.webp',
    alt: 'ちいかわベーカリー mini の店内。映り込みを削除するためAIで補完・合成した写真',
    caption: 'オープン初日の店内。映り込みの削除にあたり、AIによる補完・合成を行っています。',
  },
  'chiikawa-simple-series-december-2026': {
    kind: 'illustration',
    url: '/news-heroes/simple-series.webp',
    alt: 'ミニリュックと衣類を棚に並べたイメージ図',
  },
  'chiikawa-tempozan-photo-party-2026': {
    kind: 'illustration',
    url: '/news-heroes/photo-party.webp',
    alt: 'カメラと参加券を描いた撮影会のイメージ図',
  },
};

export function newsHeroFor(item: { slug: string; articleImage?: PressReleaseImage }): NewsHero | undefined {
  if (item.articleImage) {
    const image = item.articleImage;
    return {
      ...image,
      kind: 'press',
      url: downloadedNewsPressImages[image.url] ?? image.url,
      credit: image.credit === 'そごう・西武' ? 'そごう・西武／©nagano' : image.credit,
    };
  }
  if (customHeroes[item.slug]) return customHeroes[item.slug];
  if (item.slug === 'chiikawa-sushi-chitose-2026') {
    const photo = sushiPost.media.find(media => media.type === 'photo');
    if (photo) return {
      kind: 'x', url: photo.url, alt: photo.alt || 'ちいかわPOP UP STORE公式の開催告知画像',
      credit: sushiPost.author.name + '（X）', creditUrl: sushiPost.url,
    };
  }
  return undefined;
}
