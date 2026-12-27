export const defaultLocale = 'ja';
export const translationLocales = Object.freeze(['ko', 'zh-Hans', 'zh-Hant', 'en']);

export function originalPath(path) {
  return path.replace(/^\/(?:ko|zh-hans|zh-hant|en)(?=\/|$)/u, '') || '/';
}

export function pathFor(locale, route) {
  return locale === defaultLocale ? route : '/' + locale.toLowerCase() + route;
}

export function localLink(href, routes, locale) {
  if (!href?.startsWith('/') || href.startsWith('//')) return href;
  const path = href.split(/[?#]/u)[0];
  if (!routes.has(path.replace(/\/?$/u, '/'))) return href;
  return pathFor(locale, href);
}

export function preservesNumbers(source, translation) {
  const numbers = text => text.normalize('NFKC').replace(/(?<=\d),(?=\d)/g, '').match(/\d+/g)?.map(Number).join(',') ?? '';
  return numbers(source) === numbers(translation);
}

// Admission status and application status describe different things.
export const messages = {
  ja: {
    visitDate: '来場日',
    applicationStarts: '受付開始',
    applicationCloses: '受付締切',
    officialApplication: '公式申込先',
    japanTime: '日本時間（JST）',
    lottery: '抽選',
    firstCome: '先着',
    required: '整理券が必要',
    'reservation-priority': '予約優先',
    'entry-required': '施設入場券が必要',
    free: '整理券不要',
    closed: '休業・休催',
    unknown: '入場方法は未確認',
    applicationEnded: '受付終了',
  },
  ko: {
    visitDate: '방문일',
    applicationStarts: '신청 시작',
    applicationCloses: '신청 마감',
    officialApplication: '공식 신청 페이지',
    japanTime: '일본 시간(JST)',
    lottery: '추첨',
    firstCome: '선착순',
    required: '입장 정리권 필요',
    'reservation-priority': '예약자 우선',
    'entry-required': '시설 입장권 필요',
    free: '입장 정리권 불필요',
    closed: '휴점·행사 미개최',
    unknown: '입장 방법 미확인',
    applicationEnded: '신청 종료',
  },
  'zh-Hans': {
    visitDate: '到访日期',
    applicationStarts: '开始申请',
    applicationCloses: '申请截止',
    officialApplication: '官方申请页面',
    japanTime: '日本时间（JST）',
    lottery: '抽签',
    firstCome: '先到先得',
    required: '需领取入场整理券',
    'reservation-priority': '预约优先',
    'entry-required': '需持场馆门票',
    free: '无需领取入场整理券',
    closed: '休业或活动暂停',
    unknown: '入场方式尚未确认',
    applicationEnded: '申请已结束',
  },
  'zh-Hant': {
    visitDate: '到訪日期',
    applicationStarts: '開始申請',
    applicationCloses: '申請截止',
    officialApplication: '官方申請頁面',
    japanTime: '日本時間（JST）',
    lottery: '抽籤',
    firstCome: '先到先得',
    required: '須領取入場整理券',
    'reservation-priority': '預約優先',
    'entry-required': '須持場館門票',
    free: '無須領取入場整理券',
    closed: '店休或活動暫停',
    unknown: '入場方式尚未確認',
    applicationEnded: '申請已結束',
  },
  en: {
    visitDate: 'Visit date',
    applicationStarts: 'Applications open',
    applicationCloses: 'Application deadline',
    officialApplication: 'Official application page',
    japanTime: 'Japan Standard Time (JST)',
    lottery: 'Lottery',
    firstCome: 'First come, first served',
    required: 'Numbered entry ticket required',
    'reservation-priority': 'Reservations take priority',
    'entry-required': 'Venue admission ticket required',
    free: 'No numbered entry ticket required',
    closed: 'Closed or event not held',
    unknown: 'Admission requirements unconfirmed',
    applicationEnded: 'Applications have closed',
  },
};
