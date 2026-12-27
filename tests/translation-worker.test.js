import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../workers/crawler-logger.js';
import { labelDictionary } from '../src/data/translation-labels.mjs';
import { preservesNumbers, translationLocales } from '../src/data/i18n.mjs';
import { places } from '../src/data/place-labels.mjs';
import shops from '../src/data/shop-master.json' with { type: 'json' };
import phrases from '../src/data/translations/phrases.json' with { type: 'json' };
import { lookupTranslation, phrase } from '../src/scripts/page-translation.mjs';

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
