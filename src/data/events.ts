/** 日付は日本時間の暦日。終了日は開催最終日を含む。 */
export type CalendarCategory = '発売' | 'イベント';
export type CalendarEvent = { id: string; title: string; category: CalendarCategory; start: string; end: string; url: string };
export const events: CalendarEvent[] = [
  { id: 'sano-popup-2026', title: 'ちいかわPOP UP STORE イオンモール佐野新都市', category: 'イベント', start: '2026-12-11', end: '2026-12-27', url: '/news/sano-popup-2026/' },
  { id: 'anime-chiikawa-carddass-2026', title: 'カードダス アニメちいかわ（パック）発売', category: '発売', start: '2026-12-04', end: '2026-12-04', url: '/news/anime-chiikawa-carddass-2026/' },
  { id: 'mito-popup-2026', title: 'ちいかわPOP UP STORE 水戸エクセル本館', category: 'イベント', start: '2026-12-04', end: '2026-12-20', url: '/news/mito-popup-2026/' },
];
