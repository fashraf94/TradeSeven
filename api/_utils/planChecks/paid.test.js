// api/_utils/planChecks/paid.test.js
//
// The paid step's contract (paid.js, beta task 3.2): what a model is handed, what must come back, and the checks on
// it (rules 7, 8 and 9). No model is called here: every answer is written in the row.

import { describe, it, expect } from 'vitest';
import {
  INVISIBLE_CHARACTER, PROMPT_VERSIONS, REPORT_LINE_IS_CODES, STEP_ONE_SCHEMA, STEP_ONE_SYSTEM, STEP_TWO_SCHEMA, STEP_TWO_SYSTEM, STEP_TWO_VERDICTS, checkStepOne, checkStepTwo, lineCheckOf,
  moveSentenceOf, planBlockOf, reportSentenceOf, stepOneRequestOf, stepTwoRequestOf, textOfThing,
} from './paid.js';
import { STEP_ONE_MAX_BYTES, STEP_TWO_MAX_BYTES, sha256 } from './model.js';

const universe = { has: (s) => ['DE', 'CNH'].includes(s) };
const BODY = '(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. '
  + 'The dealers said the cancellations came mostly from farms that grow corn and soybeans, and that orders for smaller machines had held up. Deere did not comment.';
const headline = (id, o = {}) => ({ kind: 'headline', id, title: `Deere (DE) dealers report cancelled spring tractor orders ${id}`, url: `https://finance.example.com/${id}`, source: 'finance.example.com', publishedAt: '2027-02-11T13:40:00.000Z', publishedDate: '2027-02-11', body: BODY, ...o });
const report = { kind: 'report', id: 'DE|2027-01-31|2027-02-11', symbol: 'DE', as: 'stock', date: '2027-02-11', period: '2027-01-31', timing: 'BeforeMarket', epsActual: 4.77, epsEstimate: 5.2, figures: 'earnings_per_share_only' };
const move = { kind: 'move', id: 'move:2027-02-11', day: '2027-02-11', move: -0.094, fundSymbol: 'XLI', fundMove: -0.012, marketSymbol: 'SPY', marketMove: 0.004 };
const plan = (wrongIf) => ({
  choice: { symbol: 'DE', name: 'Deere & Company' },
  research: { fields: { question: { text: 'Do rising orders show up in the next report?' }, fact: { text: 'Deere said large tractor orders were ahead of last year.' }, wrongIf } },
});
const NEWS = { state: 'filled', check: 'news', text: 'Deere says spring orders have fallen below last year.', value: null };
const PRICE = { state: 'filled', check: 'price', text: 'Deere falls 15% from its latest close.', value: { level: 435.54 } };
const block = (wrongIf = NEWS) => planBlockOf({ plan: plan(wrongIf), counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CNH', as: 'peer' }], wokenBy: ['check_date'], sinceDay: '2027-02-08', first: false, moves: null });

describe('the prompts', () => {
  it('each has a version: a name and the hash of its words, so a changed word is a changed version', () => {
    expect(PROMPT_VERSIONS).toEqual({ one: `plan-check-one/1:${sha256(STEP_ONE_SYSTEM).slice(0, 12)}`, two: `plan-check-two/1:${sha256(STEP_TWO_SYSTEM).slice(0, 12)}` });
    // the words as session 1 wrote them. A change of either prompt is a change the Gate B sitting must be run on again.
    expect(PROMPT_VERSIONS).toEqual({ one: 'plan-check-one/1:a8f037a22f5f', two: 'plan-check-two/1:a706c5bb9708' });
    // and the two answers' shapes, whole: the round of 27 Dec 2026 changes what code does with a sentence, and neither
    // what the model is asked nor where in its answer the sentence stands
    expect([STEP_ONE_SCHEMA, STEP_TWO_SCHEMA].map((s) => sha256(JSON.stringify(s)).slice(0, 12))).toEqual(['8e52cdf7e6a7', 'f53d0f040866']);
  });
  it('neither asks the model about a price level or a date: both say code checks those (rule 7)', () => {
    for (const system of [STEP_ONE_SYSTEM, STEP_TWO_SYSTEM]) {
      expect(system).toContain('Do not judge whether a price level was reached or a date has passed. Code checks those.');
      expect(system).toContain('You give no advice and make no forecast.');
      expect(system).not.toMatch(/end(s|ed)? the plan|stop the plan|sell|buy/i);
    }
  });
  it('step one answers numbers only; step two one verdict of four, an item, a quote and a sentence: closed shapes, every key required', () => {
    expect(STEP_ONE_SCHEMA).toEqual({ type: 'object', properties: { flagged: { type: 'array', items: { type: 'integer' }, description: expect.any(String) } }, required: ['flagged'], additionalProperties: false });
    expect([...STEP_TWO_VERDICTS]).toEqual(['none', 'read_through', 'strained', 'wrong_if_claim']);
    expect(STEP_TWO_SCHEMA.properties.verdict).toEqual({ type: 'string', enum: ['none', 'read_through', 'strained', 'wrong_if_claim'] });
    expect(STEP_TWO_SCHEMA.required).toEqual(['verdict', 'item', 'quote', 'line']);
    expect(STEP_TWO_SCHEMA.additionalProperties).toBe(false);
    for (const key of ['item', 'quote', 'line']) expect(STEP_TWO_SCHEMA.properties[key].anyOf[1]).toEqual({ type: 'null' });
    // no result a model can name is an ended plan
    expect(JSON.stringify([STEP_ONE_SCHEMA, STEP_TWO_SCHEMA])).not.toMatch(/"wrong_if"|ended|broken/);
  });
});

describe('what the model reads of the plan', () => {
  it('the plan\'s own words, its peers, and whether the wrong-if may be claimed: yes for news and figure, no for price and date', () => {
    expect(block(NEWS).split('\n')).toEqual([
      'PLAN',
      'Stock: DE (Deere & Company)',
      'Question: Do rising orders show up in the next report?',
      'Reason: Deere said large tractor orders were ahead of last year.',
      'Wrong-if (kind: news): Deere says spring orders have fallen below last year.',
      'The wrong-if may be claimed: yes',
      'Peers that count: CNH',
      'SINCE THE LAST CHECK (2027-02-08)',
      'Woken by: check_date',
    ]);
    expect(block({ ...NEWS, check: 'figure' })).toContain('The wrong-if may be claimed: yes');
    expect(block(PRICE)).toContain('Wrong-if (kind: price): Deere falls 15% from its latest close.\nThe wrong-if may be claimed: no');
    expect(block({ state: 'filled', check: 'date', text: 'No report by February 12.', value: { date: '2027-02-12' } })).toContain('The wrong-if may be claimed: no');
    expect(block({ state: 'not_set' })).toContain('Wrong-if (kind: none): not stated\nThe wrong-if may be claimed: no');
  });
  it('a first check says so; the three moves are side by side with no word between them', () => {
    const moves = { stock: { symbol: 'DE', move: -0.094 }, fund: { symbol: 'XLI', move: -0.012 }, market: { symbol: 'SPY', move: 0.004 } };
    const text = planBlockOf({ plan: plan(NEWS), counted: ['DE'], wokenBy: ['unusual_move', 'request'], sinceDay: '2027-02-01', first: true, moves });
    expect(text).toContain('THIS IS THE FIRST CHECK\nWoken by: unusual_move, request\nMoves over the same closes: DE -9.4%; XLI -1.2%; SPY +0.4%');
    expect(text).toContain('Peers that count: none');
    // a move that could not be said is left out, never written as zero
    const part = planBlockOf({ plan: plan(NEWS), counted: ['DE'], wokenBy: [], sinceDay: '2027-02-01', first: false, moves: { stock: { symbol: 'DE', move: null }, fund: { symbol: 'XLI', move: 0.01 }, market: { symbol: null, move: 0.01 } } });
    expect(part).toContain('Woken by: not stated\nMoves over the same closes: XLI +1.0%');
  });
  it('a report and a move are read as one sentence of code\'s: the figures say they are earnings per share only, the moves compare nothing', () => {
    expect(reportSentenceOf(report)).toBe('DE reported earnings per share of 4.77 for the period ending 2027-01-31, on 2027-02-11. The expected figure was 5.2. Earnings per share only: no other figure of the report was read.');
    expect(reportSentenceOf({ ...report, epsEstimate: null, period: null })).toBe('DE reported earnings per share of 4.77 for the period ending not stated, on 2027-02-11. No expected figure was given. Earnings per share only: no other figure of the report was read.');
    expect(moveSentenceOf(move, 'DE')).toBe('DE closed -9.4% on 2027-02-11. Its sector fund XLI moved -1.2% and the market SPY +0.4%.');
    expect(moveSentenceOf({ ...move, fundSymbol: null, fundMove: null }, 'DE')).toBe('DE closed -9.4% on 2027-02-11. Its sector fund moved not stored and the market SPY +0.4%.');
    expect(textOfThing(report, { symbol: 'DE' })).toBe(reportSentenceOf(report));
    expect(textOfThing(move, { symbol: 'DE' })).toBe(moveSentenceOf(move, 'DE'));
    expect(textOfThing(headline('a'), { symbol: 'DE' })).toBe(`${headline('a').title}\n${BODY}`);
    expect(textOfThing(headline('a', { body: null }), { symbol: 'DE' })).toBe(headline('a').title);
  });
});

describe('step one: a numbered list in, numbers out', () => {
  it('the list is numbered from 1 in the order handed; a headline goes as title, publication and day, never its body', () => {
    const request = stepOneRequestOf({ block: block(), things: [report, move, headline('a')], symbol: 'DE' });
    expect(request.handed.map((h) => [h.n, h.thing.id])).toEqual([[1, report.id], [2, 'move:2027-02-11'], [3, 'a']]);
    expect(request.user.split('NEW ITEMS\n')[1].split('\n')).toEqual([
      `1. [figures] ${reportSentenceOf(report)}`,
      `2. [move] ${moveSentenceOf(move, 'DE')}`,
      '3. [headline] Deere (DE) dealers report cancelled spring tractor orders a (finance.example.com, 2027-02-11)',
    ]);
    expect(request.user).not.toContain('Several large Deere dealers');
    expect([request.system, request.schema, request.maxOutputTokens, request.maxBytes, request.left]).toEqual([STEP_ONE_SYSTEM, STEP_ONE_SCHEMA, 300, 8000, []]);
  });
  it('a list that would pass the byte ceiling is cut from the oldest end, and what was left out is named', () => {
    const things = Array.from({ length: 20 }, (_, k) => headline(`h${k}`, { title: `Deere (DE) ${'long headline words '.repeat(15)}${k}` }));
    const request = stepOneRequestOf({ block: block(), things, symbol: 'DE' });
    expect(Buffer.byteLength(request.system) + Buffer.byteLength(request.user)).toBeLessThanOrEqual(STEP_ONE_MAX_BYTES);
    expect(request.handed.length).toBeGreaterThan(5);
    expect(request.handed.length).toBeLessThan(20);
    expect(request.handed.map((h) => h.thing.id)).toEqual(things.slice(0, request.handed.length).map((t) => t.id));
    expect(request.left.map((t) => t.id)).toEqual(things.slice(request.handed.length).map((t) => t.id));
  });
  it('the answer: the numbers that were handed in, each once, in the list\'s order; a number that was not is refused and counted', () => {
    const handed = stepOneRequestOf({ block: block(), things: [report, move, headline('a')], symbol: 'DE' }).handed;
    expect(checkStepOne({ flagged: [3, 1] }, handed)).toEqual({ ok: true, flagged: [1, 3], refused: 0 });
    expect(checkStepOne({ flagged: [] }, handed)).toEqual({ ok: true, flagged: [], refused: 0 });
    expect(checkStepOne({ flagged: [2, 2, 7, 0, -1, 1.5, '3', null] }, handed)).toEqual({ ok: true, flagged: [2], refused: 6 });
    expect(checkStepOne({ flagged: [4] }, handed)).toEqual({ ok: true, flagged: [], refused: 1 });
  });
  it('an answer of the wrong shape is unreadable, never "nothing flagged"', () => {
    for (const output of [null, undefined, 'none', [], {}, { flagged: null }, { flagged: '1' }, { flagged: { 0: 1 } }, { items: [1] }]) {
      expect(checkStepOne(output, [{ n: 1, thing: report }]), JSON.stringify(output)).toEqual({ ok: false, code: 'unreadable' });
    }
  });
});

describe('step two: the text in, one tied claim out', () => {
  const request = (things = [headline('a'), report, move]) => stepTwoRequestOf({ block: block(), things, symbol: 'DE' });
  const check = (output, o = {}) => checkStepTwo(output, { handed: request().handed, wrongIfKind: 'news', universe, ...o });
  const good = { verdict: 'strained', item: 1, quote: 'farms had cancelled about one in ten spring orders for large tractors', line: 'Deere dealers said farms cancelled about one in ten spring orders for large tractors.' };

  it('at most three things, each with the text a quote may come from; a headline with its body, a report or a move with its sentence', () => {
    const r = request([headline('a'), report, move, headline('b')]);
    expect(r.handed.map((h) => [h.n, h.thing.id])).toEqual([[1, 'a'], [2, report.id], [3, 'move:2027-02-11']]);
    expect(r.handed[0].text).toBe(`${headline('a').title}\n${BODY}`);
    expect(r.handed[1].text).toBe(reportSentenceOf(report));
    expect(r.user).toContain(`1. [headline] ${headline('a').title} (finance.example.com, 2027-02-11)\n${BODY}\n---\n2. [figures] `);
    expect([r.system, r.schema, r.maxOutputTokens, r.maxBytes]).toEqual([STEP_TWO_SYSTEM, STEP_TWO_SCHEMA, 600, 30000]);
  });
  it('bodies are cut further, at a word break, until the request fits; a quote from the part that was cut off is refused', () => {
    const long = (id) => headline(id, { body: `${'opening words of the article '.repeat(40)}${'middle '.repeat(1800)}the closing sentence names a secret figure` });
    const r = request([long('a'), long('b'), long('c')]);
    expect(Buffer.byteLength(r.system) + Buffer.byteLength(r.user)).toBeLessThanOrEqual(STEP_TWO_MAX_BYTES);
    expect(r.handed[0].text).toContain('opening words of the article');
    expect(r.handed[0].text).not.toContain('secret figure');
    expect(r.user).not.toContain('secret figure');
    expect(checkStepTwo({ ...good, quote: 'the closing sentence names a secret figure' }, { handed: r.handed, wrongIfKind: 'news', universe })).toEqual({ ok: false, code: 'quote_not_in_item' });
    expect(checkStepTwo({ ...good, quote: 'opening words of the article', line: null }, { handed: r.handed, wrongIfKind: 'news', universe })).toMatchObject({ ok: true, quote: 'opening words of the article' });
  });
  it('a claim that passes: the verdict, the item, the quote, and the model\'s sentence', () => {
    expect(check(good)).toEqual({ ok: true, verdict: 'strained', n: 1, thing: headline('a'), quote: good.quote, line: good.line, removed: [] });
    expect(check({ ...good, verdict: 'read_through' })).toMatchObject({ ok: true, verdict: 'read_through' });
    // a quote from the title, and one from a report's sentence
    expect(check({ ...good, quote: 'dealers report cancelled spring tractor orders', line: null })).toMatchObject({ ok: true, n: 1 });
    expect(check({ verdict: 'read_through', item: 2, quote: 'DE reported earnings per share of 4.77', line: null })).toMatchObject({ ok: true, n: 2, quote: 'DE reported earnings per share of 4.77' });
  });
  it('on a report the line is code\'s, always: whatever sentence the model wrote is neither judged nor kept, and the verdict, the item and the quote stand', () => {
    const quote = 'DE reported earnings per share of 4.77';
    const answer = { ok: true, verdict: 'strained', n: 2, thing: report, quote, line: null, removed: [], lineIsCodes: 'report_line_is_codes' };
    // one that would have passed, one with two dates in it, one of advice, one with a tail, and none
    for (const line of ['Deere reported earnings per share of 4.77.', 'Deere reported earnings per share for the period ending 2027-01-31 on 2027-02-11.', 'You should sell your Deere shares now.', 'Deere reported earnings per share of 4.77.}', null, undefined, '', 7]) {
      expect(check({ verdict: 'strained', item: 2, quote, line }), String(line)).toEqual(answer);
    }
    expect(REPORT_LINE_IS_CODES).toBe('report_line_is_codes');
    // the verdict, the item and the quote are judged as on any other item
    expect(check({ verdict: 'strained', item: 2, quote: 'DE reported revenue of 4.77 billion', line: null })).toEqual({ ok: false, code: 'quote_not_in_item' });
    expect(check({ verdict: 'wrong_if_claim', item: 2, quote, line: null }, { wrongIfKind: 'price' })).toEqual({ ok: false, code: 'wrong_if_not_the_models' });
    // and a move's or a headline's sentence is still the model's
    expect(Object.hasOwn(check(good), 'lineIsCodes')).toBe(false);
    expect(check({ verdict: 'strained', item: 3, quote: moveSentenceOf(move, 'DE').slice(0, 40), line: good.line })).toMatchObject({ ok: true, n: 3, line: good.line });
  });
  it('"none" is nothing found, whatever else the answer carries', () => {
    expect(check({ verdict: 'none', item: null, quote: null, line: null })).toEqual({ ok: true, verdict: 'none' });
    expect(check({ verdict: 'none', item: 9, quote: 'anything', line: 'Sell.' })).toEqual({ ok: true, verdict: 'none' });
  });
  it('an item that was not handed in is refused (rule 9)', () => {
    for (const item of [0, 4, 7, -1, 1.5, '1', null, undefined]) expect(check({ ...good, item }), String(item)).toEqual({ ok: false, code: 'item_not_handed' });
  });
  it('a quote that is not in that item\'s text is refused, as is one from another item, an empty one, and one past 200 characters (rule 9, ruling 4)', () => {
    expect(check({ ...good, quote: 'Deere will close three factories next month' })).toEqual({ ok: false, code: 'quote_not_in_item' });
    // in item 2's text, cited for item 1
    expect(check({ ...good, quote: 'DE reported earnings per share of 4.77' })).toEqual({ ok: false, code: 'quote_not_in_item' });
    for (const quote of [null, undefined, '', '   ', 7]) expect(check({ ...good, quote }), String(quote)).toEqual({ ok: false, code: 'quote_not_in_item' });
    // 201 characters, every one of them in the item: still refused, for its length
    const longQuote = BODY.slice(10, 211);
    expect(longQuote).toHaveLength(201);
    expect(check({ ...good, quote: longQuote })).toEqual({ ok: false, code: 'quote_too_long' });
    expect(check({ ...good, quote: BODY.slice(10, 210), line: null })).toMatchObject({ ok: true });
    // under ten characters shows nothing (a single letter is "in the text" of anything): refused, for its length
    for (const quote of ['a', 'the', BODY.slice(10, 19)]) expect(check({ ...good, quote }), quote).toEqual({ ok: false, code: 'quote_too_short' });
    expect(check({ ...good, quote: BODY.slice(10, 20), line: null })).toMatchObject({ ok: true });
  });
  it('"the wrong-if was met" is the model\'s to say only of a news or figure wrong-if; of a price or a date it is refused (rule 7)', () => {
    const claim = { ...good, verdict: 'wrong_if_claim' };
    expect(check(claim, { wrongIfKind: 'news' })).toMatchObject({ ok: true, verdict: 'wrong_if_claim' });
    expect(check(claim, { wrongIfKind: 'figure' })).toMatchObject({ ok: true, verdict: 'wrong_if_claim' });
    for (const wrongIfKind of ['price', 'date', null, undefined, 'other']) expect(check(claim, { wrongIfKind }), String(wrongIfKind)).toEqual({ ok: false, code: 'wrong_if_not_the_models' });
  });
  it('a verdict that is not one of the four is unreadable: no word of the model\'s can be an ended plan', () => {
    for (const output of [null, 'strained', {}, { verdict: 'wrong_if' }, { verdict: 'ended' }, { verdict: 'broken' }, { verdict: 'STRAINED', item: 1 }, { ...good, verdict: ['strained'] }]) {
      expect(check(output), JSON.stringify(output)).toEqual({ ok: false, code: 'unreadable' });
    }
  });
  it('a refusal never carries the words that were refused', () => {
    const secret = 'ZEBRA-QUOTE the model invented';
    for (const output of [{ ...good, item: 9, quote: secret, line: secret }, { ...good, quote: secret, line: secret }, { ...good, verdict: 'wrong_if_claim', quote: secret }]) {
      expect(JSON.stringify(check(output, { wrongIfKind: 'price' }))).not.toContain('ZEBRA');
    }
  });
});

describe('the model\'s one sentence, held to the form\'s word rules; a sentence that fails is kept nowhere', () => {
  const itemText = `Deere (DE) dealers report cancelled spring tractor orders\n${BODY}`;
  const lineOf = (line) => lineCheckOf(line, { universe, itemText, itemDate: '2027-02-11' });
  it('a plain sentence about what the item reports passes', () => {
    expect(lineOf('Deere dealers said farms cancelled about one in ten spring orders for large tractors.')).toEqual({ text: 'Deere dealers said farms cancelled about one in ten spring orders for large tractors.', removed: [] });
  });
  it.each([
    ['advice', 'You should sell your Deere shares before the next report.', 'forbidden'],
    ['a price target', 'Deere shares could reach $400 after the cancellations.', 'names_a_price'],
    ['a ticker on no list', 'Deere dealers said farms cancelled orders and ZZQX fell.', 'stray_ticker'],
    ['a date, which code sets', 'Deere dealers said farms cancelled orders on February 11.', 'names_a_date'],
    ['a number the item does not state', 'Deere dealers said farms cancelled 40% of spring orders.', 'unsupported_number'],
    ['more than 240 characters', `Deere dealers said ${'farms had cancelled about one in ten spring orders for large tractors after crop prices fell and '.repeat(3)}more.`, 'too_long'],
  ])('%s is removed: only why, its length and a hash are kept', (_name, line, code) => {
    const out = lineOf(line);
    expect(out.text).toBe(null);
    expect(out.removed).toEqual([{ code, length: line.length, hash: sha256(line) }]);
    expect(JSON.stringify(out)).not.toContain(line.slice(0, 20));
  });
  it('one unit that fails drops the whole line, not only that unit', () => {
    const out = lineOf('Deere dealers said farms cancelled orders. You should sell the shares now.');
    expect(out.text).toBe(null);
    expect(out.removed.map((r) => r.code)).toEqual(['forbidden']);
  });
  it('no sentence at all is no line', () => {
    for (const line of [null, undefined, '', '   ', 7]) expect(lineOf(line)).toEqual({ text: null, removed: [{ code: 'no_line', length: 0, hash: sha256('') }] });
  });
  it('a sentence that fails does not undo the claim: the verdict, item and quote stand, and the line is code\'s to write', () => {
    const handed = stepTwoRequestOf({ block: block(), things: [headline('a')], symbol: 'DE' }).handed;
    const out = checkStepTwo({ verdict: 'strained', item: 1, quote: 'farms had cancelled about one in ten spring orders', line: 'You should sell your Deere shares before the next report.' }, { handed, wrongIfKind: 'news', universe });
    expect(out).toMatchObject({ ok: true, verdict: 'strained', n: 1, line: null, removed: [{ code: 'forbidden' }] });
    expect(JSON.stringify(out)).not.toContain('You should sell');
  });
});

// ── the rows the review of the job added (docs/audits/20261223_PLAN_CHECK_SESSION2_REVIEW.md) ─────────────────────
describe('a page the one search found is read with the passages the search returned', () => {
  const found = (o = {}) => ({ kind: 'found', id: 'found:0123456789abcdef', title: 'Stocks slip at midday', url: 'https://markets.example.com/wrap', source: 'markets.example.com', publishedDate: '2027-02-11', body: '(made up) Machinery makers fell with the wider market.', ...o });
  const request = (things) => stepTwoRequestOf({ block: block(), things, symbol: 'DE' });

  it('its passages are in the request under its head line, and they are the text a quote is tested against: what the model is shown is what it may quote', () => {
    const r = request([move, found()]);
    expect(r.user).toContain('2. [headline] Stocks slip at midday (markets.example.com, 2027-02-11)\n(made up) Machinery makers fell with the wider market.');
    expect(r.handed[1].text).toContain('(made up) Machinery makers fell with the wider market.');
    expect(r.user).toContain(r.handed[1].text.split('\n').pop());
    expect(checkStepTwo({ verdict: 'read_through', item: 2, quote: 'Machinery makers fell with the wider market', line: null }, { handed: r.handed, wrongIfKind: 'news', universe })).toMatchObject({ ok: true, n: 2, verdict: 'read_through' });
  });

  it('every thing a quote may come from is shown whole in the request: no item\'s text is tested that the model did not read', () => {
    const r = request([headline('a'), found(), move]);
    for (const h of r.handed) for (const part of h.text.split('\n')) expect(r.user, h.thing.id).toContain(part);
  });

  it('a page with no date says so: never an empty date, never the word null', () => {
    const r = request([move, found({ publishedDate: null })]);
    expect(r.user).toContain('2. [headline] Stocks slip at midday (markets.example.com, date not stated)');
    expect(r.user).not.toMatch(/\bnull\b|, \)/);
    const one = stepOneRequestOf({ block: block(), things: [found({ publishedDate: null })], symbol: 'DE' });
    expect(one.user).toContain('1. [headline] Stocks slip at midday (markets.example.com, date not stated)');
  });

  it('a page with no passage goes as its head line alone, with nothing under it', () => {
    const r = request([move, found({ body: null })]);
    expect(r.user.endsWith('2. [headline] Stocks slip at midday (markets.example.com, 2027-02-11)')).toBe(true);
  });
});

describe('the task\'s own rule on the plan\'s words reads the sentence as it will be stored: an unusual hyphen or space hides nothing', () => {
  const itemText = `Deere (DE) dealers report cancelled spring tractor orders\n${BODY}`;
  const lineOf = (line, o = {}) => lineCheckOf(line, { universe, itemText, itemDate: '2027-02-11', ...o });
  const ch = (code) => String.fromCharCode(code);
  const NB_HYPHEN = ch(0x2011);
  const EN_DASH = ch(0x2013);
  const NB_SPACE = ch(0xa0);
  const THIN_SPACE = ch(0x2009);

  it.each([
    ['a non-breaking hyphen in "wrong-if"', `Deere dealers said the wrong${NB_HYPHEN}if was met by cancelled orders.`],
    ['an en dash in "wrong-if"', `Deere dealers said the wrong${EN_DASH}if was met by cancelled orders.`],
    ['a non-breaking space in "this plan"', `Deere dealers said cancelled orders weigh on this${NB_SPACE}plan.`],
    ['two spaces in "the plan"', 'Deere dealers said cancelled orders weigh on the  plan.'],
    ['a thin space in "plan is"', `Deere dealers said cancelled orders mean the idea behind a plan${THIN_SPACE}is weaker.`],
    ['the plain words, as before', 'Deere dealers said the wrong-if was met by cancelled orders.'],
  ])('%s is still the plan\'s word: the sentence is removed, kept only as why, its length and a hash', (_name, line) => {
    const out = lineOf(line);
    expect(out.text).toBe(null);
    expect(out.removed).toEqual([{ code: 'plan_words', length: line.length, hash: sha256(line) }]);
  });

  it('a footnote mark right after "you": the sentence as the model wrote it is read too, and it is removed', () => {
    // Folded, a superscript two becomes the digit 2 and the word reads "you2", which is no plan word. Only the
    // sentence as it was written shows the reader's own word "you" with a mark after it. (Until session 3 this row
    // used a soft hyphen after the full stop; a sentence that holds one is now refused before any other rule reads
    // it, by the rows of the next section.)
    const SUPERSCRIPT_TWO = ch(0xb2);
    const line = `Deere dealers told you${SUPERSCRIPT_TWO} that farms cancelled orders for large tractors.`;
    const out = lineOf(line);
    expect(out.text).toBe(null);
    expect(out.removed).toEqual([{ code: 'plan_words', length: line.length, hash: sha256(line) }]);
    // planted: the same sentence without the reader's word passes, mark and all
    expect(lineOf(`Deere dealers told them${SUPERSCRIPT_TWO} that farms cancelled orders for large tractors.`).removed).toEqual([]);
  });

  it('planted: the same sentences with the plan\'s words taken out pass', () => {
    expect(lineOf('Deere dealers said farms cancelled orders for large tractors.').removed).toEqual([]);
  });
});

// ── session 3's first commit: a character nobody can see (the plan thread's answer 6 of 23 Dec 2026) ─────────────
// "Refuse, never strip": a sentence that holds any character of Unicode's format class or of its control class is not
// kept. Every character below is built from its number: none is typed into this file.
describe('a sentence that holds a character nobody can see is refused, never stripped: code\'s line stands in, with a reason of its own', () => {
  const itemText = `Deere (DE) dealers report cancelled spring tractor orders\n${BODY}`;
  const lineOf = (line, o = {}) => lineCheckOf(line, { universe, itemText, itemDate: '2027-02-11', ...o });
  const cp = (code) => String.fromCodePoint(code);
  const PLAIN = 'Deere dealers said farms cancelled orders for large tractors.';
  const inside = (c) => `Deere dealers said farms cancel${c}led orders for large tractors.`;
  const refused = (line, category = 'other') => ({ text: null, removed: [{ code: 'invisible_character', category, length: line.length, hash: sha256(line) }] });
  const ZERO_WIDTH_SPACE = cp(0x200b);

  it('the reason has a name of its own, and the plain sentence these rows are built on passes', () => {
    expect(INVISIBLE_CHARACTER).toBe('invisible_character');
    expect(lineOf(PLAIN)).toEqual({ text: PLAIN, removed: [] });
    expect(inside('')).toBe(PLAIN);
  });

  it('the builder\'s own example: "your plan has" with a zero-width space inside "your" and inside "plan" is no plan word to any other rule, and it is refused', () => {
    const line = `Deere dealers said y${ZERO_WIDTH_SPACE}our pl${ZERO_WIDTH_SPACE}an has more cancelled orders.`;
    const out = lineOf(line);
    expect(out).toEqual(refused(line));
    // nothing of it is kept: not its words, and not a copy with the character taken out
    expect(JSON.stringify(out)).not.toMatch(/Deere|dealers|cancelled|orders/);
    // planted: the same words in plain letters are the plan's words, so it was the character that hid them
    expect(lineOf('Deere dealers said your plan has more cancelled orders.').removed.map((r) => r.code)).toEqual(['plan_words']);
  });

  it('it is the first rule to read the sentence: advice hidden behind a zero-width space is refused for the character, and the claim stands', () => {
    const line = `You sh${ZERO_WIDTH_SPACE}ould sell your Deere shares before the next report.`;
    expect(lineOf(line)).toEqual(refused(line));
    expect(lineOf('You should sell your Deere shares before the next report.').removed.map((r) => r.code)).toEqual(['forbidden']);
    const handed = stepTwoRequestOf({ block: block(), things: [headline('a')], symbol: 'DE' }).handed;
    const out = checkStepTwo({ verdict: 'strained', item: 1, quote: 'farms had cancelled about one in ten spring orders', line }, { handed, wrongIfKind: 'news', universe });
    expect(out).toMatchObject({ ok: true, verdict: 'strained', n: 1, line: null, removed: [{ code: 'invisible_character', length: line.length, hash: sha256(line) }] });
    expect(JSON.stringify(out)).not.toContain('sell your Deere');
  });

  // one row for each class, and under each the kinds the ruling names
  describe.each([
    ['the format class', [
      ['a zero-width space', 0x200b], ['a zero-width non-joiner', 0x200c], ['a zero-width joiner', 0x200d], ['a word joiner', 0x2060],
      ['the soft hyphen', 0xad], ['a left-to-right mark', 0x200e], ['a right-to-left mark', 0x200f], ['a right-to-left override', 0x202e],
      ['a direction isolate', 0x2066], ['the Arabic letter mark', 0x61c], ['the byte-order mark', 0xfeff], ['an invisible times sign', 0x2062],
      ['the Mongolian vowel separator', 0x180e], ['a tag letter, outside the first 65,536 characters', 0xe0041],
    ]],
    ['the control class', [
      ['a tab', 0x09, 'tab'], ['a line feed', 0x0a, 'line_break_then_word'], ['a carriage return', 0x0d, 'line_break_then_word'], ['the null character', 0x00], ['the bell', 0x07], ['escape', 0x1b],
      ['delete', 0x7f], ['the next-line control', 0x85, 'line_break_then_word'], ['the last control', 0x9f],
    ]],
  ])('%s', (_class, kinds) => {
    it.each(kinds)('%s: refused inside a word, before the sentence and after it', (_kind, code, category = 'other') => {
      const c = cp(code);
      for (const line of [inside(c), `${c}${PLAIN}`, `${PLAIN}${c}x`]) expect(lineOf(line), JSON.stringify(line)).toEqual(refused(line, category));
      // with nothing behind it, three of them are the end of the model's own answer and are dropped (sentence.test.js, 2b)
      for (const line of [`${PLAIN}${c}`, `${PLAIN} ${c}`]) {
        if ([0x09, 0x0a, 0x0d].includes(code)) expect(lineOf(line), JSON.stringify(line)).toMatchObject({ text: PLAIN, removed: [], dropped: { code: 'tail_dropped' } });
        else expect(lineOf(line), JSON.stringify(line)).toEqual(refused(line, category === 'line_break_then_word' ? 'line_break_then_other' : category));
      }
    });
  });

  it('every character of both classes, from a list written out here and not from the rule itself: 170 format characters and 65 controls', () => {
    // Unicode 15's list of the format class (Cf), as ranges; a later Unicode only adds to it
    const FORMAT = [[0xad, 0xad], [0x600, 0x605], [0x61c, 0x61c], [0x6dd, 0x6dd], [0x70f, 0x70f], [0x890, 0x891], [0x8e2, 0x8e2], [0x180e, 0x180e], [0x200b, 0x200f],
      [0x202a, 0x202e], [0x2060, 0x2064], [0x2066, 0x206f], [0xfeff, 0xfeff], [0xfff9, 0xfffb], [0x110bd, 0x110bd], [0x110cd, 0x110cd], [0x13430, 0x1343f],
      [0x1bca0, 0x1bca3], [0x1d173, 0x1d17a], [0xe0001, 0xe0001], [0xe0020, 0xe007f]];
    const CONTROL = [[0x00, 0x1f], [0x7f, 0x9f]];
    const listOf = (ranges) => ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
    expect([listOf(FORMAT).length, listOf(CONTROL).length]).toEqual([170, 65]);
    const kept = [...listOf(FORMAT), ...listOf(CONTROL)].filter((code) => lineOf(inside(cp(code))).removed[0]?.code !== 'invisible_character');
    expect(kept.map((code) => code.toString(16))).toEqual([]);
  });

  it('a character a reader can see is not refused: an accent, a curly quote, a dash, a space that does not break, an emoji', () => {
    const lines = [
      `Deere${cp(0x2019)}s dealers said farms cancelled orders for large tractors, na${cp(0xef)}ve or not.`,
      `Deere dealers said farms ${cp(0x201c)}cancelled${cp(0x201d)} orders for large tractors.`,
      `Deere dealers said farms cancelled orders ${cp(0x2014)} for large tractors.`,
      `Deere dealers${cp(0xa0)}said farms cancelled orders for large tractors.`,
      `Deere dealers said farms cancelled orders for large tractors ${cp(0x1f69c)}.`,
    ];
    for (const line of lines) {
      const out = lineOf(line);
      expect(out.removed, JSON.stringify(line)).toEqual([]);
      expect(out.text, JSON.stringify(line)).not.toBe(null);
    }
  });

  it('nothing but white space is still no line at all; nothing but zero-width spaces is refused for the character', () => {
    expect(lineOf('\n').removed.map((r) => r.code)).toEqual(['no_line']);
    const line = `${ZERO_WIDTH_SPACE}${ZERO_WIDTH_SPACE}`;
    expect(lineOf(line)).toEqual(refused(line));
  });

  it('WRITTEN LIMIT, held here so that nobody reads more into the rule than it does: a look-alike letter is not refused', () => {
    // it hides "your plan has" from the plan's-words rule and is KEPT today. A row here that goes red means the limit
    // was closed: change the row, and the build record's list of limits, together.
    const CYRILLIC_O = cp(0x43e);
    const CYRILLIC_A = cp(0x430);
    expect(lineOf(`Deere dealers said y${CYRILLIC_O}ur pl${CYRILLIC_A}n has more cancelled orders.`).removed).toEqual([]);
  });

  it('a mark that draws nothing, of neither class: the limit of 24 Dec 2026, closed by the word round (29 Dec 2026)', () => {
    // each of these hid "your plan has" from the plan's-words rule, and was kept until then
    const hidden = [
      ['a variation selector (a combining mark, not a format character)', `Deere dealers said y${cp(0xfe0f)}our pl${cp(0xfe0f)}an has more cancelled orders.`],
      ['the combining grapheme joiner (a combining mark)', `Deere dealers said y${cp(0x34f)}our pl${cp(0x34f)}an has more cancelled orders.`],
      ['a filler letter (a letter that draws nothing)', `Deere dealers said y${cp(0x3164)}our pl${cp(0x3164)}an has more cancelled orders.`],
    ];
    for (const [what, line] of hidden) expect(lineOf(line), what).toEqual({ text: null, removed: [{ code: 'invisible_character', category: 'mark_in_word', length: line.length, hash: sha256(line) }] });
  });
});
