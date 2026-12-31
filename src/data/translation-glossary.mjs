import { translationLocales } from './i18n.mjs';
import { places } from './place-labels.mjs';
import { labelDictionary } from './translation-labels.mjs';

// The actual spellings are shared with the UI. Do not hide dates, numbers or eligibility.
const dictionaries = translationLocales.map(labelDictionary);
const names = [
  'ちいそく', 'ちいかわ', 'ハチワレ', 'うさぎ', 'モモンガ', 'くりまんじゅう', 'ラッコ',
  'ランチ巾着', '巾着ポーチ', '巾着',
  'シーサー', '古本屋', 'あのこ', 'オデ', 'でかつよ', 'ナガノ',
  'ちいかわらんど', 'ちいかわパーク', 'ちいかわパークストア', 'ちいかわぽけっと',
  'ちいかわマーケット', 'ちいかわクリニック', 'ちいかわ寿司', 'ちいかわレストラン',
  'ちいかわもぐもぐ本舗', 'もぐもぐ本舗', 'ちいかわ焼き', 'ちいかわベーカリー',
  'シーサーのおみやげやさん', '西武池袋本店', 'そごう大宮店', '高崎髙島屋',
  ...places.map(([key]) => key).filter(key =>
    /^(?:ちいかわらんど |ちいかわもぐもぐ本舗 |ちいかわ焼き |ちいかわラーメン 豚 |イオンモール)/u.test(key)
    && !/[\d０-９]/u.test(key)),
];
const entries = new Map(names.map(name => {
  const row = dictionaries.map(dictionary => dictionary.get(name));
  if (row.some(value => !value || /[\d０-９]/u.test(value))) throw new Error('Invalid name: ' + name);
  return [name, row];
}));
const escapePattern = text => text.replace(/[.*+?^$(){}|[\]\\]/gu, '\\$&');
const pattern = new RegExp([...entries.keys()].sort((a, b) => b.length - a.length).map(escapePattern).join('|'), 'gu');
const marker = /(__NAME_[A-Z]+__)/gu;
const koreanMarker = /(__NAME_[A-Z]+__)(?:(은|는|이|가|을|를|과|와|으로|로)(?=$|[\s\p{P}]))?/gu;
const markerFragment = /__name_/iu;

// Only a standalone particle immediately attached to the restored name is inflected.
function koreanSuffix(name, particle) {
  if (!particle || !/[가-힣]$/u.test(name)) return particle;
  const final = (name.charCodeAt(name.length - 1) - 0xAC00) % 28;
  if (particle.endsWith('로')) return final && final !== 8 ? '으로' : '로';
  const pair = ['은는', '이가', '을를', '과와'].find(pair => pair.includes(particle));
  return pair[final ? 0 : 1];
}

function token(index) {
  let letters = '';
  do {
    letters = String.fromCharCode(65 + index % 26) + letters;
    index = Math.floor(index / 26) - 1;
  } while (index >= 0);
  return '__NAME_' + letters + '__';
}

export function protectNames(source) {
  if (markerFragment.test(source)) throw new Error('Reserved translation marker in source');
  const slots = new Map();
  const text = source.replace(pattern, (name, offset) => {
    const before = source.slice(0, offset);
    const after = source.slice(offset + name.length);
    // Unrelated titles and longer words can contain the same syllables.
    if (name === '巾着' && /^[ァ-ヶー一-龯]/u.test(after)) return name;
    if (name === 'うさぎ' && /(?:めがね|おぱんちゅ|ねこ )$/u.test(before)) return name;
    if (name === 'シーサー' && /熊 $/u.test(before)) return name;
    if (name === 'オデ' && /^[ァ-ヶー]/u.test(after) && !after.startsWith('マスコット')) return name;
    if (name === 'あのこ' && /^(?:と|ろ)/u.test(after)) return name;
    const id = token(slots.size);
    slots.set(id, entries.get(name));
    return id;
  });
  return { text, slots };
}

export function restoreNames(source, row) {
  const { slots } = protectNames(source);
  if (row.length !== translationLocales.length) throw new Error('Incomplete translation');
  return row.map((value, index) => {
    const remaining = new Map(slots);
    const korean = translationLocales[index] === 'ko';
    const result = value.replace(korean ? koreanMarker : marker, (_, id, suffix) => {
      const spelling = remaining.get(id)?.[index];
      if (!spelling) throw new Error('Unexpected or duplicate translation marker: ' + id);
      remaining.delete(id);
      return spelling + (korean ? koreanSuffix(spelling, suffix ?? '') : '');
    });
    if (remaining.size || markerFragment.test(result)) throw new Error('Missing or malformed translation marker');
    return result;
  });
}

// Reservation conditions stay visible to the translator, including negations and exceptions.
export function checkTerminology(source, value, locale) {
  const wrong = markerFragment.test(value)
    || (source.includes('入店') && locale === 'ko' && /입점\s*(?:예약|방법|제한|시각|신청|분)/u.test(value))
    || (/(?:\{\d+\}|\d+)人(?:\{\d+\}|\d+)(?:回|枠)/u.test(source) && locale === 'en' && /each (?:party|group) of/i.test(value))
    || (/整理券の?対象日以外/u.test(source) && /(?:无需|無需|無須)整理券的指定日期/u.test(value))
    || (/整理券(?:は)?不要(?:です|を確認)?[。.]?$/u.test(source)
      && !/불필요|필요하지 않|필요 없|없이|无需|不需要|無需|無須|免.*整理券|no (?:numbered |entry )*tickets?|not (?:required|needed)|without|do not need/iu.test(value))
    || (source.includes('抽選') && !source.includes('先着') && /선착순|先到先得|first[- ]come/iu.test(value))
    || (source.includes('先着') && !source.includes('抽選') && /추첨|抽签|抽籤|lottery/iu.test(value))
    || (/フリー入場|整理券不要/u.test(source) && !source.includes('無料')
      && /免费入场|免費入場|무료\s*입장|(?<!-)\bfree (?:entry|admission)\b/iu.test(value));
  if (wrong) throw new Error('Check terminology (' + locale + '): ' + source.slice(0, 80));
}
