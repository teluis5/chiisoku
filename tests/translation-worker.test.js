import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../workers/crawler-logger.js';
import { labelDictionary } from '../src/data/translation-labels.mjs';
import { preservesNumbers, translationLocales } from '../src/data/i18n.mjs';

test('application and visit times cannot swap places', () => {
  const source = '12月26日 19:00受付・12月27日 13:00入場';
  assert.equal(preservesNumbers(source, 'Apply 12/27 at 13:00. Enter 12/26 at 19:00.'), false);
  assert.equal(preservesNumbers(source, 'Apply 12/26 at 19:00. Enter 12/27 at 13:00.'), true);
});

const endpoint = 'https://chiisoku.com/api/translate/en/' + 'a'.repeat(64);

test('only published batches are translated and changes to numbers are rejected', async () => {
  const texts = ['受付は19:00から', '12月26日', '入場方法を確認'];
  let calls = 0;
  const env = {
    ASSETS: { fetch: async url => {
      assert.equal(url.pathname, '/_i18n/text/' + 'a'.repeat(64) + '.json');
      return Response.json(texts);
    } },
    AI: { run: async (_, input) => {
      calls++;
      assert.deepEqual(JSON.parse(input.messages[1].content), texts);
      const content = JSON.stringify({ translations: ['Opens at 19:00', 'December 27', 'Check admission'] });
      return { choices: [{ message: { content } }] };
    } },
  };
  for (const url of [endpoint + '?text=private', endpoint.replace('/en/', '/ja/'), endpoint.slice(0, -1)]) {
    assert.equal((await worker.fetch(new Request(url), env, {})).status, 404);
  }
  assert.equal((await worker.fetch(new Request(endpoint, { method: 'POST' }), env, {})).status, 404);
  assert.equal(calls, 0);
  const result = await worker.fetch(new Request(endpoint), env, {});
  assert.deepEqual(await result.json(), ['Opens at 19:00', null, 'Check admission']);
  assert.equal(calls, 1);
});

test('edition brackets in article titles survive translation without HTML', async () => {
  const env = {
    ASSETS: { fetch: async () => Response.json(['＜第5弾＞ 1月17日まで']) },
    AI: { run: async (_, input) => {
      assert.deepEqual(JSON.parse(input.messages[1].content), ['【第5弾】 1月17日まで']);
      return { response: { translations: ['<Edition 5> Until 1/17'] } };
    } },
  };
  const result = await worker.fetch(new Request(endpoint), env, {});
  assert.deepEqual(await result.json(), ['【Edition 5】 Until 1/17']);
});

test('a missing or invalid translation does not replace the original with unverified data', async () => {
  const env = { ASSETS: { fetch: async () => Response.json(['入場案内']) },
    AI: { run: async () => ({ response: { translations: [] } }) } };
  const response = await worker.fetch(new Request(endpoint), env, {});
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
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
