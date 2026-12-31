import test from 'node:test';
import assert from 'node:assert/strict';
import { productChanges, productLabel, ticketStops, summarizeStops, mid } from '../src/data/life-stats.ts';

const sold = 'sold-out-reported';
const plan = 'restock-announced';
const restocked = 'restock-confirmed';
test('a variant-only notice includes its product once', () => {
  assert.equal(productLabel('和紙ステッカー','和装なうさぎ'), '和紙ステッカー（和装なうさぎ）');
  assert.equal(productLabel('ステッカー','ステッカー（うさぎ）'), 'ステッカー（うさぎ）');
  assert.equal(productLabel('ステッカー（うさぎ）','ステッカー(うさぎ)'), 'ステッカー(うさぎ)');
});
function post(day, status, hour = '10:00') {
  return { reportId: status + '/' + day, status, reportedAt: '2026-12-' + day + 'T' + hour + ':00+09:00' };
}

test('intervals use the first repeated notice for the same product, store and variant only', () => {
  const item = {id:'i-ab', name:'ポーチ', stores:[
    { id:'one',variants:[
      { name:'うさぎ',events:[post('09',sold), post('06',restocked),post('05',plan),post('04',sold),post('02',sold,'23:59')] },
      { name:'モモンガ',events:[post('06',restocked),post('03',plan)] },
    ]},
    { id:'two',variants:[{name:'うさぎ',events:[post('03',restocked)]}]},
  ]};
  const {pairs, charactersByReport} = productChanges([item], name => [name]);
  assert.deepEqual(pairs.map(r => [r.shop, r.restocked, r.days]), [['one', true, 4], ['one', false, 3]]);
  assert.deepEqual([...charactersByReport.get(restocked + '/06')], ['うさぎ','モモンガ']);
  assert.equal(mid([4,3]),3.5);
  assert.equal(mid([]),null);
});

test('crossing midnight in Japan counts one calendar day and a plan alone does not establish a restock', () => {
  const records = events => productChanges([{ id:'i-a',name:'item',stores:[{id:'shop',variants:[{name:'blue',events}]}]}], () => []).pairs;
  assert.equal(records([post('01',sold,'23:59'),post('02',restocked,'00:01')])[0].days,1);
  assert.deepEqual(records([post('01',sold),post('02',plan)]),[]);
  assert.equal(records([post('01',sold),post('01',restocked,'15:00')])[0].days,0);
});

test('only a first same-store, same-day distribution cutoff counts, with a prior limit if actually posted', () => {
  const note = (storeId, day, time, kind) => ({storeId,kind,sourceUrl:'https://example.org/' + time,
    announcedAt: '2026-12-' + day + 'T' + time + ':00+09:00'});
  const rows = ticketStops([
    note('one','01','16:02','tickets-ended'), note('one','01','15:29','tickets-ended'),
    note('one','01','09:00','ticket-limit'), note('one','02','16:00','entry-ended'),
    note('one','02','12:00','queue-ended'), note('one','03','13:00','tickets-ended'),
    note('two','01','14:00','tickets-ended'), note('two','01','18:00','ticket-limit'),
  ]);
  assert.deepEqual(summarizeStops(rows), {count:3, paired:1, early:'13:00',late:'15:29',median:'14:00'});
  assert.equal(summarizeStops([]).median,'—');
  assert.equal(rows.find(r => r.limitedAt).source,'https://example.org/15:29');
});
