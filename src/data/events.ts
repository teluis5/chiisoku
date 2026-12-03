/** 日付は日本時間の暦日。終了日は開催最終日を含む。 */
export type CalendarCategory = '発売' | 'イベント';
export type CalendarEvent = { id: string; title: string; category: CalendarCategory; start: string; end: string; url: string; prefecture?: string };
export const events: CalendarEvent[] = [
  { id: 'shinrifu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール新利府', category: 'イベント', start: '2026-12-18', end: '2027-01-05', url: '/news/shinrifu-popup-2026/', prefecture: '宮城県' },
  { id: 'takasaki-popup-2026', title: 'ちいかわPOP UP STORE 高崎髙島屋', category: 'イベント', start: '2026-12-16', end: '2027-01-04', url: '/news/takasaki-popup-2026/', prefecture: '群馬県' },
  { id: 'kisarazu-popup-2026', title: 'ちいかわPOP UP STORE イオンモール木更津', category: 'イベント', start: '2026-12-16', end: '2026-12-27', url: '/news/kisarazu-popup-2026/', prefecture: '千葉県' },
  { id: 'tsukuccho-2026', title: 'アニメちいかわ つくっチョ発売', category: '発売', start: '2026-12-07', end: '2026-12-07', url: '/news/tsukuccho-2026/' },
  { id: 'chocolate-pouch-2027', title: 'ちいかわポーチギフト発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-pouch-2027/' },
  { id: 'chocolate-wrapping-tin-2027', title: 'ちいかわチョコラッピング缶発売', category: '発売', start: '2027-01-11', end: '2027-01-11', url: '/news/chocolate-wrapping-tin-2027/' },
  { id: 'shimoda-popup-2026', title: 'ちいかわPOP UP STORE イオンモール下田', category: 'イベント', start: '2026-12-11', end: '2026-12-27', url: '/news/shimoda-popup-2026/', prefecture: '青森県' },
  { id: 'mizonokuchi-popup-2026', title: 'ちいかわPOP UP STORE マルイファミリー溝口', category: 'イベント', start: '2026-12-11', end: '2027-01-10', url: '/news/mizonokuchi-popup-2026/', prefecture: '神奈川県' },
  { id: 'sano-popup-2026', title: 'ちいかわPOP UP STORE イオンモール佐野新都市', category: 'イベント', start: '2026-12-11', end: '2026-12-27', url: '/news/sano-popup-2026/', prefecture: '栃木県' },
  { id: 'anime-chiikawa-carddass-2026', title: 'カードダス アニメちいかわ（パック）発売', category: '発売', start: '2026-12-04', end: '2026-12-04', url: '/news/anime-chiikawa-carddass-2026/' },
  { id: 'mito-popup-2026', title: 'ちいかわPOP UP STORE 水戸エクセル本館', category: 'イベント', start: '2026-12-04', end: '2026-12-20', url: '/news/mito-popup-2026/', prefecture: '茨城県' },
];
