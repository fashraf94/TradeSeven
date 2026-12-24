// api/_utils/evidence/eodhdNews.withText.test.js
//
// Beta task 3.2, the plan thread's ruling 4 of 22 Dec 2026 ("The added option on the news reader must leave every other
// caller's answer byte for byte the same, held by a test.") and its small default (the check's read asks up to 50
// headlines through the same added option, and says when the vendor's answer was cut).
//
//   WITHOUT the option: the request's address, the answer's keys, each item's keys and the whole answer's text are what
//     they were, whether or not the vendor's rows carry `content`. The address and the key lists of before are written out
//     here by hand, so a change is a red row.
//   WITH it (`withText: true`, exactly): the address asks for NEWS_LIMIT_WITH_TEXT, each kept item also has `body` (the
//     row's `content`, or null when it gives none), and an `ok` answer says `returned` and `cut`.
//
// The key and the network are always handed in: no row reads the environment or reaches EODHD.

import { describe, it, expect } from 'vitest';
import { fetchEodhdNews, parseEodhdNews, parseEodhdNewsItem, newsIdOf, bestEffortEventId, NEWS_LIMIT, NEWS_LIMIT_WITH_TEXT } from './eodhdNews.js';
import { EODHD_NEWS_CAPTURE } from '../__fixtures__/eodhdNewsCapture.js';

const KEY = 'test-key-with-text';
const SYMBOL = 'DE';
/** A row as the vendor's file gives it (the capture's seven keys). */
const rowOf = (n, { content = `Deere said orders rose again, part ${n}. Dealers reported lower inventories.`, noContent = false, day = '2026-12-18' } = {}) => ({
  date: `${day}T${String(10 + (n % 10)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}:00+00:00`,
  title: `Deere (NYSE: DE) order book, part ${n}`,
  ...(noContent ? {} : { content }),
  link: `https://www.reuters.com/markets/deere-orders-${n}`,
  symbols: ['DE.US'], tags: ['EARNINGS'], sentiment: { polarity: 0.4, neg: 0, neu: 0.6, pos: 0.4 },
});
const rows = (count, over) => Array.from({ length: count }, (_, i) => rowOf(i + 1, over));
const withoutContent = (list) => list.map((row) => { const copy = { ...row }; delete copy.content; return copy; });

/** A fake vendor that keeps every address and option it was asked with. */
function vendorOf(payload, { ok = true, status = 200 } = {}) {
  const asked = [];
  return { asked, fetchImpl: async (url, opts) => { asked.push({ url, opts }); return { ok, status, json: async () => payload }; } };
}
const read = (payload, options = {}) => {
  const vendor = vendorOf(payload);
  return fetchEodhdNews({ symbol: SYMBOL, sinceMs: null, fromDate: '2026-12-11', apiKey: KEY, fetchImpl: vendor.fetchImpl, ...options }).then((answer) => ({ answer, vendor }));
};

// what an item and an answer held before the option existed, written by hand
const ITEM_KEYS_BEFORE = ['newsId', 'eventId', 'publishedAt', 'eventTime', 'sourceKind', 'source', 'title', 'url', 'primaryReleaseUrl'];
const ANSWER_KEYS_BEFORE = ['status', 'items', 'drops'];
const URL_BEFORE = `https://eodhd.com/api/news?s=DE.US&limit=10&fmt=json&from=2026-12-11&api_token=${KEY}`;

describe('the news reader, not asked for text: byte for byte as before (ruling 4)', () => {
  it('the request is the address it was: the old limit, and nothing of the option in it', async () => {
    expect(NEWS_LIMIT).toBe(10);
    const { vendor } = await read(rows(3));
    expect(vendor.asked.map((a) => a.url)).toEqual([URL_BEFORE]);
    // anything that is not exactly `true` is "not asked"
    for (const withText of [false, 'true', 1, null, undefined, {}]) {
      const again = await read(rows(3), { withText });
      expect(again.vendor.asked.map((a) => a.url)).toEqual([URL_BEFORE]);
    }
    // planted: asked, the address is another one (so the rows above can fail)
    expect((await read(rows(3), { withText: true })).vendor.asked[0].url).not.toBe(URL_BEFORE);
  });
  it('the answer is the same text whether or not the vendor\'s rows carry `content`; it holds no `body`, `returned` or `cut`', async () => {
    const payload = [...rows(4), { ...rowOf(5), link: null }, { ...rowOf(6), symbols: ['DE.US', 'CAT.US', 'AGCO.US'], title: 'Farm equipment makers rally' }];
    const withContent = (await read(payload)).answer;
    const bare = (await read(withoutContent(payload))).answer;
    expect(JSON.stringify(withContent)).toBe(JSON.stringify(bare));
    expect(Object.keys(withContent)).toEqual(ANSWER_KEYS_BEFORE);
    expect(withContent.items.map((i) => Object.keys(i))).toEqual(withContent.items.map(() => ITEM_KEYS_BEFORE));
    expect(JSON.stringify(withContent)).not.toMatch(/"body"|"returned"|"cut"|Dealers reported/);
    // the whole answer, written out: the items newest first, each field as before; the two drops with their reasons
    const url = (n) => `https://www.reuters.com/markets/deere-orders-${n}`;
    const itemOf = (n) => ({
      newsId: newsIdOf(url(n)), eventId: bestEffortEventId(SYMBOL, `Deere (NYSE: DE) order book, part ${n}`, Date.parse(rowOf(n).date)),
      publishedAt: new Date(Date.parse(rowOf(n).date)).toISOString(), eventTime: null, sourceKind: 'coverage', source: 'reuters.com',
      title: `Deere (NYSE: DE) order book, part ${n}`, url: url(n), primaryReleaseUrl: null,
    });
    expect(withContent).toEqual({
      status: 'ok',
      items: [itemOf(4), itemOf(3), itemOf(2), itemOf(1)],
      drops: [{ source: 'eodhd', reason: 'no_url' }, { source: 'eodhd', reason: 'not_about_symbol' }],
    });
  });
  it('anything that is not exactly `true` gives the same text as not asking at all', async () => {
    const plain = JSON.stringify((await read(rows(4))).answer);
    for (const withText of [false, 'true', 1, null, undefined, {}]) {
      expect(JSON.stringify((await read(rows(4), { withText })).answer)).toBe(plain);
    }
    expect(JSON.stringify((await read(rows(4), { withText: true })).answer)).not.toBe(plain);
  });
  it('still at most the old limit of items, however many the vendor sends', async () => {
    const { answer } = await read(rows(25));
    expect(answer.items).toHaveLength(NEWS_LIMIT);
    expect(Object.keys(answer)).toEqual(ANSWER_KEYS_BEFORE);
  });
  it('the parser, not asked: the same text with or without `content`, on made-up rows and on the vendor\'s own captured ones', () => {
    const made = rows(12);
    expect(JSON.stringify(parseEodhdNews(made, { symbol: SYMBOL }))).toBe(JSON.stringify(parseEodhdNews(withoutContent(made), { symbol: SYMBOL })));
    expect(parseEodhdNews(made, { symbol: SYMBOL }).items).toHaveLength(NEWS_LIMIT);
    expect(Object.keys(parseEodhdNewsItem(rowOf(1), { symbol: SYMBOL }).item)).toEqual(ITEM_KEYS_BEFORE);
    let captured = 0;
    for (const { symbol, items } of EODHD_NEWS_CAPTURE) {
      // every captured row carries `content`
      expect(items.every((i) => typeof i.content === 'string' && i.content.length > 0)).toBe(true);
      const kept = parseEodhdNews(items, { symbol });
      expect(JSON.stringify(kept)).toBe(JSON.stringify(parseEodhdNews(withoutContent(items), { symbol })));
      for (const item of kept.items) expect(Object.keys(item)).toEqual(ITEM_KEYS_BEFORE);
      captured += items.length;
    }
    expect(captured).toBeGreaterThan(0);
  });
  it('a failed read, a payload that is not a list and no key answer as before, asked or not', async () => {
    for (const options of [{}, { withText: true }]) {
      const failed = vendorOf({}, { ok: false, status: 503 });
      expect(await fetchEodhdNews({ symbol: SYMBOL, apiKey: KEY, fetchImpl: failed.fetchImpl, ...options })).toEqual({ status: 'error', items: [], drops: [], reason: 'http_503' });
      expect(await fetchEodhdNews({ symbol: SYMBOL, apiKey: KEY, fetchImpl: vendorOf({ news: [] }).fetchImpl, ...options })).toEqual({ status: 'error', items: [], drops: [], reason: 'not_an_array' });
      const never = async () => { throw new Error('called'); };
      expect(await fetchEodhdNews({ symbol: SYMBOL, apiKey: '', fetchImpl: never, ...options })).toEqual({ status: 'skipped', items: [], drops: [], reason: 'no_api_key' });
      expect(await fetchEodhdNews({ symbol: SYMBOL, apiKey: KEY, fetchImpl: never, ...options })).toEqual({ status: 'error', items: [], drops: [], reason: 'request_failed' });
    }
  });
});

describe('the news reader, asked withText (the plan check\'s read)', () => {
  it('asks for up to 50 headlines: the address differs from the old one in its limit alone', async () => {
    expect(NEWS_LIMIT_WITH_TEXT).toBe(50);
    const { vendor } = await read(rows(3), { withText: true });
    expect(vendor.asked.map((a) => a.url)).toEqual([URL_BEFORE.replace('limit=10', 'limit=50')]);
  });
  it('each kept item also has `body`: the row\'s own text word for word, or null when the row gives none', async () => {
    const payload = [
      rowOf(1, { content: '  Deere raised its forecast.\n\nDealers reported lower inventories.  ' }),
      rowOf(2, { content: '' }),
      rowOf(3, { content: '   \n ' }),
      rowOf(4, { noContent: true }),
      rowOf(5, { content: 4.77 }),
    ];
    const { answer } = await read(payload, { withText: true });
    expect(answer.items.map((i) => Object.keys(i))).toEqual(answer.items.map(() => [...ITEM_KEYS_BEFORE, 'body']));
    const bodyOf = Object.fromEntries(answer.items.map((i) => [i.url.split('-').pop(), i.body]));
    // the text is kept as the vendor wrote it, its own spaces included; empty, blank, absent or not text is null
    expect(bodyOf).toEqual({ 1: '  Deere raised its forecast.\n\nDealers reported lower inventories.  ', 2: null, 3: null, 4: null, 5: null });
    // every other field of an item is what it is without the option
    const plain = (await read(payload)).answer;
    expect(answer.items.map((i) => { const copy = { ...i }; delete copy.body; return copy; })).toEqual(plain.items);
    expect(answer.drops).toEqual(plain.drops);
  });
  it.each([
    [0, false], [1, false], [49, false], [50, true], [51, true], [80, true],
  ])('the vendor sent %i rows: `returned` says so, and `cut` is %s (true exactly when it sent as many as were asked, or more)', async (count, cut) => {
    const { answer } = await read(rows(count), { withText: true });
    expect(Object.keys(answer)).toEqual([...ANSWER_KEYS_BEFORE, 'returned', 'cut']);
    expect([answer.returned, answer.cut]).toEqual([count, cut]);
    expect(answer.items).toHaveLength(Math.min(count, NEWS_LIMIT_WITH_TEXT));
  });
  it('`returned` counts the rows the vendor sent, kept or dropped: a row dropped for another company still counts toward `cut`', async () => {
    const payload = [...rows(48), { ...rowOf(49), link: null }, { ...rowOf(50), symbols: ['DE.US', 'CAT.US', 'AGCO.US'], title: 'Farm equipment makers rally' }];
    const { answer } = await read(payload, { withText: true });
    expect([answer.returned, answer.cut, answer.items.length, answer.drops.length]).toEqual([50, true, 48, 2]);
  });
  it('the parser, asked: up to 50 items, each with its body; not asked, the same rows give 10 with none', () => {
    const made = rows(60);
    const asked = parseEodhdNews(made, { symbol: SYMBOL, withText: true });
    expect(asked.items).toHaveLength(NEWS_LIMIT_WITH_TEXT);
    expect(asked.items.every((i) => typeof i.body === 'string' && i.body.includes('Dealers reported'))).toBe(true);
    const plain = parseEodhdNews(made, { symbol: SYMBOL });
    expect(plain.items).toHaveLength(NEWS_LIMIT);
    expect(plain.items.some((i) => 'body' in i)).toBe(false);
    // the first ten are the same items, in the same order
    expect(asked.items.slice(0, NEWS_LIMIT).map((i) => i.newsId)).toEqual(plain.items.map((i) => i.newsId));
  });
});
