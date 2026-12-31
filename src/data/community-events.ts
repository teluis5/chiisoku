/**
 * 会場が直接告知する単発の撮影会・館内イベントなど。
 * 各公式ページを確認して日程・参加方法を登録し、終了後は開催記録として残す。
 * 確認日: 2026-12-12
 */
export type CommunityEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  prefecture: string;
  venueLabel: string;
  openingHours?: string;
  fee: {
    type: 'free' | 'fixed' | 'conditional' | 'varied' | 'unknown';
    amountYen?: number;
    condition?: string;
  };
  admission: {
    ticket: 'none' | 'same-day' | 'required-entry' | 'unknown';
    distributionNote?: string;
    capacity?: string;
  };
  additionalNotes?: string[];
  officialUrl: string;
};

export function describeParticipation(event: CommunityEvent): string {
  const details: string[] = [];
  if (event.fee.type === 'free') details.push('参加無料');
  else if (event.fee.type === 'fixed' && event.fee.amountYen !== undefined) details.push(`参加費${event.fee.amountYen.toLocaleString('ja-JP')}円`);
  else if (event.fee.type === 'conditional' && event.fee.condition) details.push(`参加条件：${event.fee.condition}`);
  else if (event.fee.type === 'varied') details.push(event.fee.condition ?? '参加費は内容により異なります');
  else if (event.fee.type === 'unknown') details.push('参加費は公式案内をご確認ください');

  if (event.admission.ticket === 'none') details.push('整理券なし');
  else if (event.admission.ticket === 'same-day') {
    details.push(`当日整理券あり${event.admission.distributionNote ? `（${event.admission.distributionNote}）` : ''}`);
  } else if (event.admission.ticket === 'required-entry') details.push('施設の入場チケットが必要');
  else details.push('整理券の有無は公式案内をご確認ください');

  if (event.admission.capacity) details.push(`定員：${event.admission.capacity}`);
  if (event.additionalNotes?.length) details.push(...event.additionalNotes);
  return `${details.join('。')}。`;
}

export const communityEvents: CommunityEvent[] = ([
  {
    id: 'chiikawa-photo-party-tempozan-2026-12-19',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2026-12-19', end: '2026-12-19', prefecture: '大阪府',
    venueLabel: '天保山マーケットプレース（撮影会は3階ロタンダステージ）',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00（新規受付15:30まで）',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00から正面玄関、列が途切れ次第10:00以降は3階ロタンダステージ後方', capacity: '撮影会は各回50組、ARラリーの景品引換券は先着300名' },
    additionalNotes: ['撮影会は当日参加券とカメラが必要。参加券は1組1枚、各回の時間を選べます', 'ARラリーにはスマートフォンが必要です。景品の受け取りには引換券が必要で、配布終了後もラリーは遊べます'],
    officialUrl: 'https://www.kaiyukan.com/thv/marketplace/news/20829.html',
  },
  {
    id: 'chiikawa-mucha-photo-party-kumiyama-2026-12-12',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2026-12-12', end: '2026-12-12', prefecture: '京都府',
    venueLabel: 'イオンモール久御山 1階 憩いの広場',
    openingHours: 'ARラリー 10:00〜17:00／撮影会 11:00・14:00・16:00',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00', capacity: '撮影会は各回50組、ARラリーは先着300名' },
    officialUrl: 'https://www.aeon.jp/sc/kumiyama/event/event_e96653_as.html',
  },
  {
    id: 'chiikawa-kakurenbo-ibaraki-2026-12-29',
    title: 'ちいかわとかくれんぼ！',
    start: '2026-12-29', end: '2026-12-30', prefecture: '大阪府',
    venueLabel: 'イオンモール茨木 1階 ジョイプラザ',
    openingHours: '12/29 10:00〜21:00、12/30 10:00〜18:00',
    fee: { type: 'free' },
    admission: { ticket: 'none' },
    additionalNotes: ['館内のQRコードをスマートフォンで読み取るスタンプラリー'],
    officialUrl: 'https://www.aeon.jp/sc/ibaraki/event/event_e95633_as.html',
  },
  {
    id: 'chiikawa-workshop-fujidera-2026-12-12',
    title: 'ちいかわ わーくしょっぷのじかん ビニペタ工作',
    start: '2026-12-12', end: '2026-12-12', prefecture: '大阪府',
    venueLabel: 'イオン藤井寺ショッピングセンター 2階 ニトリエクスプレス前',
    openingHours: '10:00〜17:00（最終受付16:30）',
    fee: { type: 'fixed', amountYen: 800 },
    admission: { ticket: 'same-day', distributionNote: '9:30', capacity: '先着100名' },
    additionalNotes: ['イオンモールアプリクーポンで300円引き'],
    officialUrl: 'https://fujiidera-sc.aeonmall.jp/event/229c4489-6ca6-447d-ba64-0721d2df1888',
  },
  {
    id: 'chiikawa-workshop-suma-patio-2026-12-13',
    title: 'ちいかわ わーくしょっぷのじかん ビニペタ工作',
    start: '2026-12-13', end: '2026-12-13', prefecture: '兵庫県',
    venueLabel: '須磨パティオ 1番館1階 センターコート',
    openingHours: '11:00〜（全7回、最終17:00）',
    fee: { type: 'conditional', condition: '当日の対象店舗レシート税込1,000円ごとに1回' },
    admission: { ticket: 'same-day', distributionNote: '列が100名を超えた場合は10:00までに配布開始', capacity: '先着100名' },
    officialUrl: 'https://www.patio.gr.jp/event/christmas-workshop/',
  },
  {
    id: 'chiikawa-photo-party-kobekita-2026-12-19',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2026-12-19', end: '2026-12-19', prefecture: '兵庫県',
    venueLabel: 'イオンモール神戸北 専門店街1階 さざんかコート',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00', capacity: '撮影会は各回50組、ARラリーは先着300名' },
    officialUrl: 'https://kobekita.aeonmall.jp/event/8cc86691-efd0-47b2-b709-93bdb95473e6',
  },
  {
    id: 'chiikawa-photo-party-tamadaira-2026-12-26',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2026-12-26', end: '2026-12-27', prefecture: '東京都',
    venueLabel: 'イオンモール多摩平の森 1階 センターコート',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00', capacity: '撮影会は各回50組、ARラリーは各日先着300名' },
    officialUrl: 'https://tamadairanomori.aeonmall.jp/event/541c7bde-2b03-48d7-b984-c4ff7e492154',
  },
  {
    id: 'chiikawa-photo-party-kisarazu-2026-12-26',
    title: 'ちいかわ＆ハチワレ＆うさぎ 写真撮影会',
    start: '2026-12-26', end: '2026-12-26', prefecture: '千葉県',
    venueLabel: 'イオンモール木更津 1階 サウスアトリウム',
    openingHours: '11:00・13:00・15:00',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:30頃', capacity: '各回50組' },
    officialUrl: 'https://kisarazu.aeonmall.jp/event/625a51fb-3fb4-4eaf-9f83-2fd64693839f',
  },
  {
    id: 'chiikawa-workshop-higashiura-2026-12-26',
    title: 'ちいかわ わーくしょっぷのじかん（ビニペタ工作）',
    start: '2026-12-26', end: '2026-12-26', prefecture: '愛知県',
    venueLabel: 'イオンモール東浦 1階 よりどこコート',
    openingHours: '10:10〜16:10（全7回、最終受付16:20）',
    fee: { type: 'fixed', amountYen: 800 },
    admission: { ticket: 'same-day', distributionNote: '10:00', capacity: '先着200名' },
    additionalNotes: ['対象レシート税込1,000円以上の提示で100円引き'],
    officialUrl: 'https://higashiura.aeonmall.jp/event/1cfcc6c3-e399-4ef0-942d-459e59d36bcf',
  },
  {
    id: 'chiikawa-workshop-higashiura-2026-12-27',
    title: 'ちいかわ わーくしょっぷのじかん（アートタオル工作）',
    start: '2026-12-27', end: '2026-12-27', prefecture: '愛知県',
    venueLabel: 'イオンモール東浦 1階 よりどこコート',
    openingHours: '10:10〜16:10（全7回、最終受付16:20）',
    fee: { type: 'fixed', amountYen: 1500 },
    admission: { ticket: 'same-day', distributionNote: '10:00', capacity: '先着200名' },
    additionalNotes: ['対象レシート税込1,000円以上の提示で100円引き'],
    officialUrl: 'https://higashiura.aeonmall.jp/event/1cfcc6c3-e399-4ef0-942d-459e59d36bcf',
  },
  {
    id: 'chiikawa-photo-party-sano-shintoshi-2026-12-19',
    title: 'ちいかわ＆ハチワレ＆うさぎ写真撮影会',
    start: '2026-12-19', end: '2026-12-19', prefecture: '栃木県',
    venueLabel: 'イオンモール佐野新都市 1階 セントラルコート',
    openingHours: '11:00・13:00・15:00',
    fee: { type: 'unknown' },
    admission: { ticket: 'same-day', distributionNote: '9:30頃、専門店正面入口', capacity: '各回50組' },
    officialUrl: 'https://aeon.jp/sc/sanoshintoshi/event/event_e95396_as.html',
  },
  {
    id: 'chiikawa-photo-party-shimoda-2026-12-20',
    title: 'ちいかわ＆ハチワレ＆うさぎ写真撮影会',
    start: '2026-12-20', end: '2026-12-20', prefecture: '青森県',
    venueLabel: 'イオンモール下田 1階 西コート',
    openingHours: '11:00・13:00・15:00',
    fee: { type: 'unknown' },
    admission: { ticket: 'same-day', distributionNote: '9:30頃、西コート', capacity: '各回50組' },
    officialUrl: 'https://shimoda.aeonmall.jp/event/49c2d09b-4fc7-4895-ba47-5dc79dcaf023',
  },
  {
    id: 'chiikawa-photo-party-omuta-2026-12-26',
    title: 'ちいかわむちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2026-12-26', end: '2026-12-26', prefecture: '福岡県',
    venueLabel: 'イオンモール大牟田 1階 ありあけコートステージ',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00（新規受付15:30まで）',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:30、A-1入口外（列が途切れ次第10:00以降は会場）', capacity: '撮影会は各回50組、ARラリーは先着300名' },
    additionalNotes: ['ARラリー参加にはスマートフォンが必要'],
    officialUrl: 'https://omuta.aeonmall.jp/event/6abbcbb4-f787-45ce-8933-acb460a398eb',
  },
  {
    id: 'chiikawa-photo-party-tsurumiryokuchi-2027-01-03',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2027-01-03', end: '2027-01-03', prefecture: '大阪府',
    venueLabel: 'イオンモール鶴見緑地 3階 サンシャインコート',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00（新規受付15:30まで）',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00、立体駐車場5階32番出入口付近', capacity: '撮影会は各回50組、ARラリーは先着300名' },
    additionalNotes: ['ARラリー参加にはスマートフォンが必要'],
    officialUrl: 'https://tsurumiryokuchi.aeonmall.jp/event/5d6a3295-4bac-4f1b-b604-39eacb4eb1b1',
  },
  {
    id: 'chiikawa-photo-party-yamatokoriyama-2027-01-09',
    title: 'ちいかわ むちゃフォトパーティ!!（撮影会・ARラリー）',
    start: '2027-01-09', end: '2027-01-09', prefecture: '奈良県',
    venueLabel: 'イオンモール大和郡山 1階 北小路コート',
    openingHours: '撮影会 11:00・13:00・15:00／ARラリー 10:00〜16:00（新規受付15:30まで）',
    fee: { type: 'free' },
    admission: { ticket: 'same-day', distributionNote: '9:00、地下1階中央入口', capacity: '撮影会は各回50組、ARラリーは先着300名' },
    additionalNotes: ['ARラリー参加にはスマートフォンが必要'],
    officialUrl: 'https://yamatokoriyama.aeonmall.jp/event/86239361-a025-400f-b94a-3a7cca3bc8f2',
  },
  {
    id: 'chiikawa-kakurenbo-hamamatsu-shitoro-2027-01-09',
    title: 'ちいかわとかくれんぼ！',
    start: '2027-01-09', end: '2027-01-11', prefecture: '静岡県',
    venueLabel: 'イオンモール浜松志都呂 専門店街1階 セントラルコート',
    openingHours: '10:00〜21:00（最終日は17:00まで）',
    fee: { type: 'free' },
    admission: { ticket: 'none' },
    additionalNotes: ['館内10か所を巡るデジタルスタンプラリー。参加にはスマートフォンが必要'],
    officialUrl: 'https://hamamatsushitoro.aeonmall.jp/event/dcd77ac0-0c6d-4b3f-99b4-ac4732fe3645',
  },
  {
    id: 'chiikawa-workshop-green-city-2026-12-13',
    title: 'ちいかわ わーくしょっぷのじかん（ビニペタ工作）',
    start: '2026-12-13', end: '2026-12-13', prefecture: '愛知県',
    venueLabel: 'グリーンシティ',
    openingHours: '10:15〜17:30',
    fee: { type: 'unknown' },
    admission: { ticket: 'unknown' },
    additionalNotes: ['工作体験の受付時間や定員は公式案内をご確認ください'],
    officialUrl: 'https://www.e-greencity.co.jp/event/event.html',
  },
  {
    id: 'chiikawa-park-new-character-greeting-2026-12-26',
    title: 'ちいかわパーク 期間限定グリーティング（新キャラクター登場）',
    start: '2026-12-26', end: '2027-01-13', prefecture: '東京都',
    venueLabel: 'サンシャインシティアネックス B1F・1F（ちいかわパーク）',
    fee: { type: 'unknown' },
    admission: { ticket: 'required-entry' },
    additionalNotes: [
      'ちいかわ、ハチワレ、うさぎ、モモンガ、くりまんじゅう、ラッコ、シーサー、古本屋のうち、常時2キャラクターが登場',
      '登場キャラクターと実施時間は固定されていません。運営状況により変更・中止となる場合があります',
    ],
    officialUrl: 'https://chiikawapark-tokyo.jp/news/3d0vlu8v1egb/',
  },
  {
    id: 'chiikawa-everland-holiday-wish-2026',
    title: 'エバーランド × ちいかわ「Holiday Wish」',
    start: '2026-12-19', end: '2027-03-24', prefecture: '韓国・京畿道',
    venueLabel: 'エバーランド (韓国・京畿道龍仁市)',
    fee: { type: 'unknown', condition: 'パーク入場券が必要です。料金・営業日・営業時間は公式案内をご確認ください' },
    admission: { ticket: 'required-entry' },
    additionalNotes: ['冬の園内にちいかわ・ハチワレ・うさぎのフォトスポットや体験企画、グッズが登場予定'],
    officialUrl: 'https://web.everland.com/pick/2026/holiday-wish/index.html',
  },
  {
    id: 'chiikawa-caribbean-bay-winter-spa-cabi-2026',
    title: 'キャリビアンベイ × ちいかわ「Winter Spa Cabi」',
    start: '2026-12-03', end: '2027-03-01', prefecture: '韓国・京畿道',
    venueLabel: 'キャリビアンベイ (韓国・京畿道龍仁市)',
    fee: { type: 'unknown', condition: '施設入場券が必要です。料金・営業日・営業時間は公式案内をご確認ください' },
    admission: { ticket: 'required-entry' },
    additionalNotes: ['ちいかわの温浴エリア、サウナ、フォトスポット、限定フード・グッズを展開'],
    officialUrl: 'https://web.everland.com/pick/2026/winter-spa-cabi/index.html',
  },
] satisfies CommunityEvent[]).sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));

const communityEventIds = new Set<string>();
for (const event of communityEvents) {
  if (communityEventIds.has(event.id)) throw new Error(`Duplicate community event id: ${event.id}`);
  communityEventIds.add(event.id);

  for (const date of [event.start, event.end]) {
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== date) {
      throw new Error(`Invalid community event date (${event.id}): ${date}`);
    }
  }
  if (event.end < event.start) throw new Error(`Community event ends before it starts: ${event.id}`);
  if (!event.venueLabel.trim()) throw new Error(`Community event has no venue: ${event.id}`);
  if (!event.officialUrl.startsWith('https://')) throw new Error(`Community event must use an official HTTPS URL: ${event.id}`);
}
