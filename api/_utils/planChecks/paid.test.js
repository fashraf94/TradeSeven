// api/_utils/planChecks/paid.test.js
//
// The paid step's contract (paid.js, beta task 3.2): what a model is handed, what must come back, and the checks on
// it (rules 7, 8 and 9). No model is called here: every answer is written in the row.

import { describe, it, expect } from 'vitest';
import {
  PROMPT_VERSIONS, STEP_ONE_SCHEMA, STEP_ONE_SYSTEM, STEP_TWO_SCHEMA, STEP_TWO_SYSTEM, STEP_TWO_VERDICTS, checkStepOne, checkStepTwo, lineCheckOf,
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
    expect(check({ verdict: 'read_through', item: 2, quote: 'DE reported earnings per share of 4.77', line: 'Deere reported earnings per share of 4.77.' })).toMatchObject({ ok: true, n: 2, line: 'Deere reported earnings per share of 4.77.' });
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

describe('the task\'s own three rules read the sentence as it will be stored: an unusual hyphen or space hides nothing', () => {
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

  it('a reported figure named with an unusual space is still named: "earnings per share" is read on the stored sentence', () => {
    const text = 'Deere (DE) reported earnings per share of 4.77 for the quarter, against an estimate of 5.2.';
    const plain = lineOf('Deere reported earnings per share of 4.77.', { itemText: text, figures: true });
    expect(plain).toEqual({ text: 'Deere reported earnings per share of 4.77.', removed: [] });
    const odd = lineOf(`Deere reported earnings per${NB_SPACE}share of 4.77.`, { itemText: text, figures: true });
    expect(odd.removed).toEqual([]);
    expect(odd.text.replace(/\s/g, ' ')).toBe('Deere reported earnings per share of 4.77.');
    // planted: with the figure not named at all, the sentence is removed
    expect(lineOf('Deere reported 4.77 for the quarter.', { itemText: text, figures: true }).removed.map((r) => r.code)).toEqual(['figures_not_named']);
  });

  it('a space and then a soft hyphen after the full stop: the sentence as the model wrote it is read too, and it is removed', () => {
    const SOFT_HYPHEN = ch(0xad);
    const plain = 'Deere dealers said farms cancelled orders for large tractors.';
    const line = `${plain} ${SOFT_HYPHEN}`;
    // folded, this reads as one sentence (the fold drops a soft hyphen): only the sentence as it was written shows
    // that its full stop has something after it. This row holds that one case and no more: an invisible character
    // with no space before it, or a zero-width one inside a word, is NOT caught by these three rules (the build
    // record of session 2, section 4, question 6).
    const out = lineOf(line);
    expect(out.text).toBe(null);
    expect(out.removed).toEqual([{ code: 'more_than_one_sentence', length: line.length, hash: sha256(line) }]);
    // planted: the same sentence with nothing after its full stop passes
    expect(lineOf(plain)).toEqual({ text: plain, removed: [] });
  });

  it('planted: the same sentences with the plan\'s words taken out pass', () => {
    expect(lineOf('Deere dealers said farms cancelled orders for large tractors.').removed).toEqual([]);
  });
});
