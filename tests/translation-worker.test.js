import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../workers/crawler-logger.js';
import { labelDictionary } from '../src/data/translation-labels.mjs';
import { preservesNumbers, translationLocales } from '../src/data/i18n.mjs';
import { places } from '../src/data/place-labels.mjs';
import shops from '../src/data/shop-master.json' with { type: 'json' };
import phrases from '../src/data/translations/phrases.json' with { type: 'json' };
import { lookupTranslation, phrase } from '../src/scripts/page-translation.mjs';
import { protectNames, restoreNames, checkTerminology } from '../src/data/translation-glossary.mjs';
import { checkNewRows, renderLanguage } from '../src/data/localized-pages.mjs';

test('restored Korean names take the right particle without rewriting longer words', () => {
  const ko = '__NAME_A__과 함께 __NAME_B__는 __NAME_C__가 __NAME_D__으로 __NAME_E__에서';
  const other = '__NAME_A__ __NAME_B__ __NAME_C__ __NAME_D__ __NAME_E__';
  assert.equal(restoreNames('もぐもぐ本舗・古本屋・ちいかわらんど 原宿店・モモンガ・うさぎ', [ko, other, other, other])[0],
    '모구모구혼포와 함께 헌책방은 치이카와랜드 하라주쿠점이 모몽가로 우사기에서');
});

test('English prose keeps word boundaries across inline links', () => {
  const source = '<p>最新情報は<a href="https://example.org">公式X</a>で確認してください。</p>';
  const labels = new Map([['最新情報は', 'Check'], ['公式X', 'official X'], ['で確認してください。', 'for updates.']]);
  assert.equal(renderLanguage(source, '/', new Set(), 'en', labels, new Set()),
    '<p>Check <a href="https://example.org">official X</a> for updates.</p>');
});

test('replace longest names before translation and restore each original row independently', () => {
  const first = 'ちいかわらんど 原宿店・ちいかわパークストア・うさぎ・うさぎ';
  const second = first.replace('原宿', '新宿');
  const { text } = protectNames(first);
  assert.equal(text, '__NAME_A__・__NAME_B__・__NAME_C__・__NAME_D__');
  assert.equal(protectNames(second).text, text);
  const translated = translationLocales.map(() => text);
  assert.deepEqual(restoreNames(first, translated), [
    '치이카와랜드 하라주쿠점・치이카와 파크 스토어・우사기・우사기',
    '吉伊卡哇LAND 原宿店・吉伊卡哇公园商店・乌萨奇・乌萨奇',
    '吉伊卡哇LAND 原宿店・吉伊卡哇公園商店・兔兔・兔兔',
    'Chiikawa Land Harajuku Store・Chiikawa Park Store・Usagi・Usagi',
  ]);
  assert.match(restoreNames(second, translated)[3], /Shinjuku/);
  assert.equal(protectNames('めがねうさぎ・おぱんちゅうさぎ・あのころ・オデッセイ').slots.size, 0);
  assert.equal(protectNames('ランチ巾着').text, '__NAME_A__');
  assert.equal(protectNames('巾着ポーチ、巾着ショルダーバッグ').text, '__NAME_A__、巾着ショルダーバッグ');
  assert.equal(protectNames('モモンガは{1}月{2}日から整理券不要').text, '__NAME_A__は{1}月{2}日から整理券不要');
  const many = 'モモンガ'.repeat(27);
  assert.equal(restoreNames(many, translationLocales.map(() => protectNames(many).text))[1], '飞鼠'.repeat(27));
});

test('unknown, missing and duplicate markers fail before dictionary updates', () => {
  const text = 'ハチワレとうさぎ';
  const valid = '__NAME_A__ & __NAME_B__';
  for (const bad of ['__NAME_A__', '__NAME_A__ & __NAME_A__', valid + '__NAME_X__', valid + '__name_a__']) {
    assert.throws(() => restoreNames(text, [valid, bad, valid, valid]), /marker/);
  }
  assert.throws(() => protectNames('__NAME_A__'), /Reserved/);
  assert.throws(() => checkNewRows({ '入店予約': ['입점 예약', '进店预约', '入店預約', 'Store entry reservation'] }));
  for (const [ja, value, locale] of [
    ['1人1回限り', 'Each party of 1 may enter 1 time', 'en'],
    ['フリー入場', 'Free admission', 'en'],
    ['フリー入場', '免費入場', 'zh-Hant'],
    ['整理券不要', 'Numbered ticket required', 'en'],
    ['整理券の対象日以外', '无需整理券的指定日期以外', 'zh-Hans'],
    ['先着受付', '추첨 신청', 'ko'],
    ['抽選受付', 'First come, first served', 'en'],
  ]) assert.throws(() => checkTerminology(ja, value, locale), /terminology/);
  checkTerminology('参加無料・整理券不要', 'Free admission, no numbered tickets required', 'en');
  checkTerminology('抽選後の先着受付', 'First come, first served after the lottery', 'en');
});

test('daily ticket summaries work for changing dates, lengths and application methods', () => {
  const source = '1/1（金） 抽選制 抽選締切 12/19 18時 1/4（月） 予約制 1/3 20時〜 1/5（火） 抽選制 空き枠のみ 1/4 20時〜 1/6（水） 整理券必要 1/5 19時〜 1/7（木） 休業';
  for (const [i, locale] of translationLocales.entries()) {
    const dictionary = new Map([...Object.entries(phrases).map(([k, row]) => [k, row[i]]), ...labelDictionary(locale)]);
    const value = lookupTranslation(source, locale, dictionary);
    assert.ok(preservesNumbers(source, value));
    assert.equal(value.split(' | ').length, 5);
    assert.doesNotMatch(value, /予約制|抽選|時〜|[ぁ-ゖァ-ヺ]/u);
    assert.ok(value.includes(['금', '周五', '週五', 'Fri'][i]));
    assert.ok(value.includes(['정리권', '整理券', '整理券', 'Numbered entry ticket'][i]));
    assert.equal(lookupTranslation(source.replace('休業', '未知の受付方法'), locale, dictionary), undefined);
    const other = lookupTranslation('1/19（火） 通常入店 1/22（金） 予約制の案内あり（要公式確認） 1/21 10時〜', locale, dictionary);
    assert.ok(other.includes(['공식 확인 필요', '需确认官方信息', '需確認官方資訊', 'check official guidance'][i]));
  }
});

test('dynamic ticket details and upcoming events reuse all four language dictionaries', () => {
  for (const [index, locale] of translationLocales.entries()) {
    const dictionary = new Map([...Object.entries(phrases).map(([key, row]) => [key, row[index]]), ...labelDictionary(locale)]);
    const text = '1/9(土) 09:00から ／ 9:00、地下1階中央入口（当日会場で配布）';
    const result = lookupTranslation(text, locale, dictionary);
    assert.ok(result && preservesNumbers(text, result), locale);
    assert.doesNotMatch(result, /[ぁ-ゖァ-ヺ]/u);
    assert.match(lookupTranslation('0%NAHAで開催', locale, dictionary), /0%NAHA/u);
  }
});

test('shared translations cover each language and keep the original numeric slots in order', () => {
  for (const [source, row] of Object.entries(phrases)) {
    assert.equal(row.length, translationLocales.length, source);
    for (const value of row) {
      assert.ok(value.trim(), source);
      assert.deepEqual(value.match(/\{\d+\}/gu), source.match(/\{\d+\}/gu), source);
    }
  }
  for (const [index, locale] of translationLocales.entries()) {
    const dictionary = new Map(Object.entries(phrases).map(([source, row]) => [source, row[index]]));
    for (const text of ['12/26(土) 19:00から', '12月19日〜12月31日入場分', '12:30入場までの入場枠は前日19:00に受付開始']) {
      const translated = phrase(text, dictionary);
      assert.ok(translated && preservesNumbers(text, translated), locale + ' ' + text);
      assert.doesNotMatch(translated, /入場分|入場枠|受付開始|\(土\)/u);
    }
    assert.ok(dictionary.has('URLコピー') && dictionary.has('♡ 行きたい'));
  }
});

test('place labels cover all prefectures and store locations, preserving floor and street numbers', () => {
  const keys = new Set(places.map(row => row[0]));
  assert.equal(keys.size, places.length);
  assert.equal([...keys].filter(key => /^(北海道|.{2,3}[都府県])$/u.test(key)).length, 47);
  for (const locale of translationLocales) {
    const labels = labelDictionary(locale);
    for (const [source] of places) {
      const value = labels.get(source);
      assert.ok(value, source);
      if (/\d/.test(source)) assert.ok(preservesNumbers(source, value), source);
      if (locale === 'ko' || locale === 'en') {
        assert.doesNotMatch(value, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, source);
      }
    }
    for (const shop of shops) {
      for (const text of [shop.prefecture, shop.name, shop.place, shop.visit?.address]) {
        if (text && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) {
          assert.ok(labels.has(text), text);
        }
      }
    }
  }
});

test('the retired translation endpoint has no special Worker handling', async () => {
  const request = new Request('https://chiisoku.com/api/translate/ko/' + 'a'.repeat(64));
  const response = await worker.fetch(request, {
    ASSETS: { fetch: async incoming => {
      assert.equal(incoming, request);
      return new Response(null, { status: 404 });
    } },
  }, {});
  assert.equal(response.status, 404);
});

test('application and visit times cannot swap places', () => {
  const source = '12月26日 19:00受付・12月27日 13:00入場';
  assert.equal(preservesNumbers(source, 'Apply 12/27 at 13:00. Enter 12/26 at 19:00.'), false);
  assert.equal(preservesNumbers(source, 'Apply 12/26 at 19:00. Enter 12/27 at 13:00.'), true);
});

test('the four dictionaries cover all controls and separate entry and stock conditions', () => {
  for (const locale of translationLocales) {
    const labels = labelDictionary(locale);
    for (const key of ['受付日で見る', '来場日で見る', '整理券不要', '整理券が必要', '入場方法は未確認',
      '施設入場券が必要', '再入荷の告知', '再入荷を確認', '品切れ報告', '販売状況は未確認']) {
      assert.ok(labels.get(key));
    }
    assert.notEqual(labels.get('整理券不要'), labels.get('入場方法は未確認'));
    assert.notEqual(labels.get('再入荷の告知'), labels.get('再入荷を確認'));
  }
});
