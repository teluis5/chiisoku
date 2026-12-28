const stockLabels = {
  'restock-announced': '再入荷の告知',
  'restock-confirmed': '再入荷',
  'sold-out-reported': '品切れ告知',
};
export const stockStatusLabel = (event: { status: keyof typeof stockLabels; announcementWording?: string }) =>
  event.status === 'restock-announced' && event.announcementWording === '再入荷いたします'
    ? '再入荷' : event.status === 'restock-announced' && event.announcementWording === '再入荷予定' ? '再入荷予定' : stockLabels[event.status];
type Latest = Parameters<typeof stockStatusLabel>[0] & { restockDate?: string };
export const planDate = (event: Latest) =>
  event.status === 'restock-announced' && event.announcementWording === '再入荷予定' ? event.restockDate : undefined;
export function latestStatusLabel(event: Latest, today: string) {
  const day = planDate(event);
  return day && day < today ? '予定日経過・入荷未確認' : stockStatusLabel(event);
}
export function updatePlanLabels(today: string) {
  for (const label of document.querySelectorAll<HTMLElement>('[data-plan-date]')) {
    const restockDate = label.dataset.planDate;
    label.textContent = latestStatusLabel({ status: 'restock-announced', announcementWording: '再入荷予定', restockDate }, today);
  }
}
export const dateLabel = (iso: string) => iso.slice(0, 10).replaceAll('-', '.');
export const postTime = (iso: string) => `${dateLabel(iso)} ${iso.slice(11, 16)}`;
export const stockNoteDetails = (note: string, reportedAt: string, restockDate?: string) => {
  if (note === '品切れとして告知。再入荷予定ですが、日付は未定です。') return '';
  if (note === '公式Xで品切れを告知。投稿時点の報告であり、現在の販売状況は未確認です。') return '';
  if (note === '公式Xで再入荷を告知。現在の販売状況は未確認です。') return '';
  if (note === '京都伏見店で再入荷したと公式Xで告知。現在の販売状況は未確認です。') return '';
  const scheduled = note.match(/^公式Xで(\d{4}-\d{2}-\d{2})の再入荷予定を告知。実際の入荷・現在の販売状況は未確認です。$/u);
  if (scheduled && restockDate === scheduled[1]) return '';
  const definite = note.match(/^公式Xで(\d{4}-\d{2}-\d{2})の再入荷を告知。実際の入荷・現在の販売状況は未確認です。$/u);
  if (definite && restockDate === definite[1]) return '';
  const completed = note.match(/^公式Xで(\d{4}-\d{2}-\d{2})の再入荷を告知。現在の販売状況は未確認です。$/u);
  if (completed && reportedAt.slice(0, 10) === completed[1]) return '';
  const scheduledShort = note.match(/^(\d{1,2})月(\d{1,2})日の再入荷予定として告知。再度品切れになる場合があります。$/u);
  if (scheduledShort && restockDate && Number(restockDate.slice(5, 7)) === Number(scheduledShort[1]) && Number(restockDate.slice(8, 10)) === Number(scheduledShort[2])) return '';
  return note;
};

export const characterNames = [
  'ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ', 'シーサー', '古本屋',
  'ポシェットの鎧さん', 'オデ', 'カブトムシ', 'あのこ',
];
export const normalizeSearch = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s+/gu, '')
  .replace(/[ァ-ヶ]/gu, char => String.fromCharCode(char.charCodeAt(0) - 96));
export function namedCharacters(value: string) {
  const query = normalizeSearch(value).replace(/まじかるちいかわ(?:すとあ)?|しーさーのおみやげやさん|ちいかわ(?:焼き|くりにっく|らんど|ぱーく|べーかりー|べびーかすてら|もぐもぐ本舗|れすとらん)/gu, '');
  return characterNames.filter(name => query.includes(normalizeSearch(name)));
}
export function searchedCharacter(value: string) {
  const hits = namedCharacters(value);
  return hits.length === 1 ? hits[0] : '';
}
export function matchHistory(variant: string, character: string) {
  return !character || namedCharacters(variant).includes(character);
}

export function filterSoldOutLinks(container: HTMLElement, character: string) {
  for (const a of container.querySelectorAll<HTMLAnchorElement>('a[data-search-character]')) {
    a.hidden = !!character && a.dataset.searchCharacter !== character;
  }
}

export function categoryFor(rawName: string) {
  const name = rawName.replaceAll('くりまんじゅう', '');
  if (/ぬいぐるみ/.test(name)) return 'ぬいぐるみ';
  if (/マスコット/.test(name)) return 'マスコット';
  if (/ファイル|ステッカー|シール|テープ|ふせん|メモ|ボールペン|ノート/.test(name)) return '文房具';
  if (/スウェット|Tシャツ|パーカー|ボクサーパンツ|ルームウェア|カーディガン|ソックス/.test(name)) return '衣類';
  if (/ボーロ|キャンディ入り|金平糖|チョコクランチ|キャラメルバッジ缶|ちいかわ焼き (ちいかわ|うさぎ|ハチワレ|モモンガ|ラッコ|くりまんじゅう)（/.test(rawName)) return 'お菓子';
  if (/はちみつ|シロップ|抹茶バター/.test(name)) return '食品';
  if (/珈琲|コーヒー|紅茶|茶葉|コーンスープ|河越茶|煎茶|カレー|タコライス|ランチ$|ハンバーグ|パフェ|ソーダ|バーガー|ジャム|ティラミス|デザート|ドリンク|サングリア|バナナスプリット|ホワイトモカ|^郎（/.test(name)) return '食品';
  if (/バッグ|ポーチ|ポシェット|巾着|がま口|トート|リュック/.test(name)) return 'バッグ';
  if (/キーホルダー|チャーム|マグネット|タオル|缶バッジ|のぼり|マット|トレー|スタンド|Tシャツ/.test(name)) return '雑貨';
  if (/クッキー|せんべい|ゴーフレット|カステラ|かすてら|まんじゅう|キャンディ|パン|ばうむ|バウム|もなか|ようかん|大福|デニッシュ|焼きかま|琥珀糖|ソフト|飴|ケーキ|ラスク|ワッフル|ベーカリー mini set/.test(name)) return 'お菓子';
  return '雑貨';
}
