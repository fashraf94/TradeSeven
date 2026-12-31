// api/_utils/sharedResearch/formRoute.asideFrom.test.js
//
// A DIRECTION THAT LEAVES COMPANIES OUT, AT THE ROUTE (formRoute.js formRouteOf with asideFrom.js; the plan thread's page
// of 29 Dec 2026). Each made-up sentence is given with the model's reading as "direction", and the row holds what code
// makes of it, on both lists. A company that stands only in a leave-out phrase no longer turns a direction into an
// idea; any other company named still does; the event words, the figures and `named` are read on the whole sentence;
// the other three readings of the model are untouched; and a sentence with no such phrase is stored as before.

import { describe, it, expect } from 'vitest';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { companiesNamedBy } from './form.js';
import { formRouteOf, threwRouteOf } from './formRoute.js';
import { asideFromOf } from './asideFrom.js';
import { FORM_AREA_WORDS_MAX } from '../../../src/constants/sharedResearch.js';

const LISTS = [['the game list', gameUniverse], ['the research list', RESEARCH_SESSION_UNIVERSE]];
/** The read call's answer, as runTurn returns it. */
const read = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'How I read it.', ...extra } });
const route = (sentence, turn, universe) => formRouteOf({ sentence, turn, universe });
const direction = (sentence, universe, area = 'the area') => route(sentence, read('direction', { area }), universe);
/** The fields every route block has had since beta task 1.5, in the order they are stored. */
const KEYS = ['state', 'said', 'failed', 'named', 'eventWord', 'figure', 'area', 'company', 'noneKind', 'line', 'shown', 'wordsVersion', 'kind', 'overrode'];
const FOUNDERS = 'give me other semi stocks aside from NVDA, AVGO, and AMD';

describe.each(LISTS)('the founder\'s sentence (%s)', (_list, universe) => {
  it('is a direction now, with the three companies it left out kept on its route block', () => {
    const r = direction(FOUNDERS, universe, 'semiconductor stocks');
    expect(r).toMatchObject({ state: 'read', kind: 'direction', said: 'direction', overrode: null, failed: null, area: 'semiconductor stocks', eventWord: null, figure: null });
    expect(r.asideFrom).toEqual({
      companies: [
        { symbol: 'NVDA', name: 'NVIDIA Corporation', by: 'strict' }, { symbol: 'AVGO', name: 'Broadcom Inc', by: 'strict' }, { symbol: 'AMD', name: 'Advanced Micro Devices Inc', by: 'strict' },
      ],
      classes: [],
      rest: 'give me other semi stocks',
    });
    // `named` is stored as it was: every company the whole sentence names, by symbol, with how each was read
    expect(r.named.map((n) => [n.symbol, n.by])).toEqual([['AMD', 'strict'], ['AVGO', 'strict'], ['NVDA', 'strict']]);
    expect(r.named).toEqual(companiesNamedBy(FOUNDERS, { universe }).map(({ symbol, name, by }) => ({ symbol, name, by })));
    // one new field, after the fields it had
    expect(Object.keys(r)).toEqual([...KEYS, 'asideFrom']);
  });
  it('the masked text is never stored', () => {
    expect(JSON.stringify(direction(FOUNDERS, universe))).not.toMatch(/qqq|masked/);
  });
  it('the words on the two sides of the cut never join into a company\'s name', () => {
    for (const [left, right, symbol] of [['General', 'Motors', 'GM'], ['Texas', 'Instruments', 'TXN'], ['Union', 'Pacific', 'UNP'], ['Morgan', 'Stanley', 'MS']]) {
      // five words after the comma: a short run that begins with a capital there would be a name nobody read
      const sentence = `${left} aside from Nvidia, ${right} stocks are what I mean`;
      const r = direction(sentence, universe);
      // the sentence without the phrase would name that company; the names test never reads it so
      expect(companiesNamedBy(r.asideFrom?.rest ?? '', { universe }).map((n) => n.symbol), sentence).toContain(symbol);
      expect(r, sentence).toMatchObject({ kind: 'direction', overrode: null });
      expect(r.named.map((n) => n.symbol), sentence).toEqual(['NVDA']);
    }
  });
});

describe.each(LISTS)('these become a direction with the right companies left out (%s)', (_list, universe) => {
  it.each([
    [FOUNDERS, ['NVDA', 'AVGO', 'AMD'], [], 'give me other semi stocks'],
    ['chip makers other than nvidia and amd', ['NVDA', 'AMD'], [], 'chip makers'],
    ['Chip makers besides Nvidia, Broadcom or AMD that sell to phone makers', ['NVDA', 'AVGO', 'AMD'], [], 'Chip makers that sell to phone makers'],
    ['drug companies except Johnson and Johnson', ['JNJ'], [], 'drug companies'],
    ['drug companies except for J&J, Pfizer and Eli Lilly', ['JNJ', 'PFE', 'LLY'], [], 'drug companies'],
    ['banks excluding JPMorgan Chase, Bank of America and Wells Fargo please', ['JPM', 'BAC', 'WFC'], [], 'banks please'],
    ['home repair stores apart from Home Depot & Lowe\'s', ['HD', 'LOW'], [], 'home repair stores'],
    ['phone carriers other than AT&T and Verizon', ['T', 'VZ'], [], 'phone carriers'],
    ['AI chips other than Nvidia\'s', ['NVDA'], [], 'AI chips'],
    ['ad companies other than Google', ['GOOGL'], ['GOOG'], 'ad companies'],
    ['chip stocks aside from NVDA/AMD', ['NVDA', 'AMD'], [], 'chip stocks'],
    ['semi stocks other than Nvidia stock', ['NVDA'], [], 'semi stocks'],
    ['Aside from Nvidia, which chip stocks are there?', ['NVDA'], [], 'which chip stocks are there?'],
  ])('"%s"', (sentence, companies, classes, rest) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'direction', said: 'direction', overrode: null, area: 'the area' });
    expect(r.asideFrom.companies.map((c) => c.symbol)).toEqual(companies);
    expect(r.asideFrom.classes.map((c) => c.symbol)).toEqual(classes);
    expect(r.asideFrom.rest).toBe(rest);
    // before this build every one of them was an idea: each names a listed company by a reading that counts
    expect(r.named.length).toBeGreaterThan(0);
  });
});

describe.each(LISTS)('these stay an idea (%s)', (_list, universe) => {
  it.each([
    ['companies that sell to Nvidia but not AMD', 'names_company', 'Nvidia stands outside the phrase'],
    ['chip makers besides Apple\'s suppliers', 'names_company', 'it leaves out the suppliers, not Apple'],
    ['chip makers other than Nvidia customers', 'names_company', 'it leaves out the customers, not Nvidia'],
    ['chip stocks aside from Nvidia, Intel is cheap', 'names_company', 'the name begins a claim'],
    ['chip stocks aside from Nvidia, but Intel is the one I like', 'names_company', 'Intel stands outside the phrase'],
    ['chip stocks other than the big ones like Nvidia', 'names_company', 'no listed company stands right after the phrase'],
    ['Sales fell 20% at chip makers other than Nvidia', 'figure', 'a figure, read on the whole sentence'],
    ['chip stocks without Nvidia', 'names_company', '"without" is no phrase'],
    ['everyone but Nvidia is losing money', 'names_company', '"but" alone is no phrase'],
  ])('"%s" (%s: %s)', (sentence, overrode) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode, area: null });
    // every form that is not such a direction is stored with the fields it had, and no new one
    expect(Object.keys(r)).toEqual(KEYS);
  });
  it('the same company named outside the phrase as well still makes it an idea', () => {
    for (const sentence of ['Nvidia suppliers other than Nvidia', 'I like Nvidia, and chip stocks other than Nvidia', 'chip stocks other than Nvidia, such as Nvidia\'s rivals']) {
      expect(direction(sentence, universe), sentence).toMatchObject({ kind: 'idea', overrode: 'names_company' });
    }
  });
  it('a sentence that is nothing but the phrase is read as it was: an idea', () => {
    for (const sentence of ['Other than Nvidia', 'excluding NVDA, AVGO and AMD.']) {
      const r = direction(sentence, universe);
      expect(r, sentence).toMatchObject({ kind: 'idea', overrode: 'names_company' });
      expect(Object.keys(r), sentence).toEqual(KEYS);
    }
  });
  it('an event word makes it an idea wherever it stands, a following word of the phrase too ("today")', () => {
    expect(direction('chip stocks other than Nvidia today', universe)).toMatchObject({ kind: 'idea', overrode: 'event_word', eventWord: 'today' });
    expect(direction('Just give me chip stocks other than Nvidia', universe)).toMatchObject({ kind: 'idea', overrode: 'event_word', eventWord: 'just' });
    expect(direction('chip stocks worth $10 billion other than Nvidia', universe)).toMatchObject({ kind: 'idea', overrode: 'figure', figure: '$10 billion' });
  });
});

describe.each(LISTS)('only where the model said "direction" (%s)', (_list, universe) => {
  const sentence = 'chip stocks other than Nvidia';
  it('none: a company in a leave-out phrase still makes it an idea, as before', () => {
    const r = route(sentence, read('none', { noneKind: 'too_loose' }), universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'none', overrode: 'names_company' });
    expect(Object.keys(r)).toEqual(KEYS);
  });
  it('one company: the company the phrase names is the one company, as before', () => {
    const r = route(sentence, read('one_company', { company: { name: 'Nvidia', symbol: 'NVDA' } }), universe);
    expect(r).toMatchObject({ kind: 'one_company', said: 'one_company', overrode: null, company: { symbol: 'NVDA' } });
    expect(Object.keys(r)).toEqual(KEYS);
  });
  it('idea, a read that failed, a reading code does not know, and a decision that threw: as before, with no new field', () => {
    for (const turn of [read('idea'), { ok: false, reason: 'aborted' }, null, read('sideways')]) {
      const r = route(sentence, turn, universe);
      expect(r.kind).toBe('idea');
      expect(Object.keys(r)).toEqual(KEYS);
    }
    const threw = threwRouteOf({ sentence, turn: read('direction', { area: 'chip stocks' }), universe });
    expect(threw).toMatchObject({ kind: 'idea', overrode: 'read_failed', failed: 'route_threw' });
    expect(threw).not.toHaveProperty('asideFrom');
  });
});

describe.each(LISTS)('the area words the model wrote, for the founder\'s sentence (%s)', (_list, universe) => {
  it.each([
    ['semiconductor stocks (excluding NVDA, AVGO, AMD)', 'semiconductor stocks'],
    ['chip stocks, not Nvidia', 'chip stocks'],
    ['chip stocks without NVDA or AMD', 'chip stocks'],
    ['Semiconductor stocks other than Nvidia, Broadcom and AMD', 'Semiconductor stocks'],
  ])('"%s" is stored as "%s"', (wrote, area) => {
    expect(direction(FOUNDERS, universe, wrote)).toMatchObject({ kind: 'direction', overrode: null, area });
  });
  it.each(['chip stocks beyond Nvidia', 'ex-NVDA chip stocks', 'non-Nvidia chip makers', 'chip stocks that are not Nvidia-sized', 'chip makers smaller than Nvidia'])('"%s" stays a direction as it is: a company the sentence left out does not count as named there', (wrote) => {
    expect(direction(FOUNDERS, universe, wrote)).toMatchObject({ kind: 'direction', overrode: null, area: wrote });
  });
  it.each([
    ['Intel and other chip stocks', 'another company is named'],
    ['chip stocks beyond Nvidia and Intel', 'another company is named beside one left out'],
    ['other than Nvidia', 'nothing is left'],
    ['not Nvidia, Broadcom or AMD', 'nothing is left'],
    ['semiconductor stocks excluding Nvidia, Broadcom, AMD and Intel', 'the model left out a company the player did not'],
    ['chip stocks other than Intel', 'the model left out a company the player did not'],
  ])('"%s" makes it an idea (%s)', (wrote) => {
    const r = direction(FOUNDERS, universe, wrote);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'area_words', area: null });
    expect(Object.keys(r)).toEqual(KEYS);
  });
  it('the tests the area words had run on what is left: its length, a figure, the honesty rules', () => {
    // the phrase alone took the words past their limit; what is left fits
    const long = `${'semiconductor makers '.repeat(2)}(excluding Nvidia, Broadcom and Advanced Micro Devices)`;
    expect(long.length).toBeGreaterThan(FORM_AREA_WORDS_MAX);
    expect(direction(FOUNDERS, universe, long)).toMatchObject({ kind: 'direction', area: 'semiconductor makers semiconductor makers' });
    // what is left is still past the limit, holds a figure, or breaks an honesty rule: an idea
    expect(direction(FOUNDERS, universe, `${'semiconductor makers '.repeat(5)}not Nvidia`)).toMatchObject({ kind: 'idea', overrode: 'area_words' });
    expect(direction(FOUNDERS, universe, 'chip stocks up 40%, not Nvidia')).toMatchObject({ kind: 'idea', overrode: 'area_words' });
    expect(direction(FOUNDERS, universe, 'chip stocks that will surely double, not Nvidia')).toMatchObject({ kind: 'idea', overrode: 'area_words' });
  });
  it('a sentence that left nothing out: the area words are read as before, a leave-out phrase in them too', () => {
    // "chip stocks" names no company, so nothing is set aside: Nvidia in the area words counts, cut or not
    for (const wrote of ['chip stocks other than Nvidia', 'chip stocks, not Nvidia', 'chip stocks beyond Nvidia']) {
      const r = direction('I like chip stocks', universe, wrote);
      expect(r, wrote).toMatchObject({ kind: 'idea', overrode: 'area_words' });
      expect(Object.keys(r), wrote).toEqual(KEYS);
    }
  });
  it('the other share class of a company left out does not count in the area words either', () => {
    for (const wrote of ['ad companies beyond Alphabet', 'ad companies other than Alphabet', 'ad companies (not GOOG or GOOGL)']) {
      expect(direction('ad companies other than Google', universe, wrote).kind, wrote).toBe('direction');
    }
    expect(direction('ad companies other than Google', universe, 'ad companies other than Alphabet').area).toBe('ad companies');
  });
});

// Review round 1 (ASD1-1 to ASD1-5, ASDV-new-1): how a name ends, at the route.
describe.each(LISTS)('a name\'s end, at the route (%s)', (_list, universe) => {
  it.each([
    'chip makers other than Apple Inc. suppliers', 'chip stocks other than Nvidia Corp. customers', 'chip stocks other than Nvidia co. is cheap', 'drug companies besides Pfizer Inc. partners',
    'banks other than JPMorgan Chase & Co. clients', 'retailers other than Amazon.com, Inc. sellers', 'stocks other than Berkshire holdings', 'chip makers other than Nvidia holdings',
    'ETFs other than Apple holdings', 'chip makers other than Nvidia Inc', 'chip makers other than Nvidia, Inc.', 'chip stocks other than Nvidia Corp. Intel is cheap',
  ])('"%s" stays an idea, stored as before: a word of a claim follows the name, or a company-form word that is not its own', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it.each([
    ['chip stocks other than Nvidia Corp., AMD and Intel', ['NVDA', 'AMD', 'INTC'], 'chip stocks'],
    ['chip makers besides Apple Inc., Nvidia Corp. and AMD', ['AAPL', 'NVDA', 'AMD'], 'chip makers'],
    ['banks other than JPMorgan Chase & Co., Bank of America Corp. and Wells Fargo', ['JPM', 'BAC', 'WFC'], 'banks'],
    ['retailers other than Conagra Brands, Inc.', ['CAG'], 'retailers'],
    ['chip stocks other than Nvidia (NVDA), Broadcom (AVGO) and AMD', ['NVDA', 'AVGO', 'AMD'], 'chip stocks'],
    ['chip stocks other than Nvidia Corp. What else is there?', ['NVDA'], 'chip stocks. What else is there?'],
    ['chip stocks. Other than Nvidia. What else is there?', ['NVDA'], 'chip stocks. What else is there?'],
  ])('"%s" is a direction with %j left out; what stays: "%s"', (sentence, companies, rest) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest } });
    expect(r.asideFrom.companies.map((c) => c.symbol)).toEqual(companies);
  });
  it.each([
    ['semiconductor stocks (excluding Nvidia Corp.)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia Corp., Broadcom Inc. and AMD)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Advanced Micro Devices, Inc.)', 'semiconductor stocks'],
    ['semiconductor stocks excluding Nvidia Corp., AMD', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia (NVDA))', 'semiconductor stocks'],
    ['semiconductor stocks excluding Nvidia (NVDA), Broadcom (AVGO) and AMD', 'semiconductor stocks'],
    ['semiconductor stocks, not Nvidia (NVDA)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia [NVDA], AMD)', 'semiconductor stocks'],
    // a company form the list does not give the company: the phrase does not count, and the words are stored as written
    ['semiconductor stocks excluding Nvidia, Inc.', 'semiconductor stocks excluding Nvidia, Inc.'],
    ['semiconductor stocks (not Nvidia Co., Ltd.)', 'semiconductor stocks (not Nvidia Co., Ltd.)'],
  ])('the founder\'s sentence with the area words "%s": a direction, its area stored as "%s"', (area, stored) => {
    const r = direction(FOUNDERS, universe, area);
    expect(r).toMatchObject({ kind: 'direction', overrode: null, area: stored });
    // where the phrase was cut, what is stored holds no bracket left empty, no comma left at an end, and no mark twice
    if (stored !== area) expect(r.area).not.toMatch(/\(\s*\)|\[\s*\]|^[\s,]|[\s,(]$|[.,]{2}/);
  });
});

// Review round 2 (ASD2-2 to ASD2-4, ASD2-6), at the route.
describe.each(LISTS)('a word that says no before the phrase, a dash that ties a word on, and no stray bracket, at the route (%s)', (_list, universe) => {
  it.each([
    'chip stocks, not excluding Nvidia', 'chip stocks without excluding Nvidia', 'chip stocks, never excluding Nvidia', 'nothing other than Nvidia', 'none other than Nvidia', 'no chip stocks except Nvidia',
    'I don\'t want anything except Nvidia', 'nothing besides Nvidia and its peers', 'chip stocks other than Apple Inc.\u2013linked names', 'chip stocks other than Nvidia (NVDA)\u2013linked names',
  ])('"%s" stays an idea, stored as before', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it.each([
    ['Chip stocks (other than Nvidia.)', 'Chip stocks'],
    ['Which chip stocks (besides Nvidia?) should I see?', 'Which chip stocks should I see?'],
    ['chip stocks excluding: NVDA, AMD,.', 'chip stocks.'],
  ])('"%s" is a direction; what stays, and is searched with: "%s"', (sentence, rest) => {
    expect(direction(sentence, universe)).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest } });
  });
  it.each([
    ['chip stocks (other than Nvidia.)', 'chip stocks'],
    ['chip stocks (excluding Nvidia and AMD.)', 'chip stocks'],
    ['chip stocks (not Nvidia!)', 'chip stocks'],
    // a word that says no before the phrase: the words are stored as the model wrote them, and Nvidia does not count as named there
    ['chip stocks, not excluding Nvidia', 'chip stocks, not excluding Nvidia'],
  ])('the founder\'s sentence with the area words "%s": a direction, its area stored as "%s"', (area, stored) => {
    expect(direction(FOUNDERS, universe, area)).toMatchObject({ kind: 'direction', overrode: null, area: stored });
  });
});

describe.each(LISTS)('a sentence with no such phrase is stored as before (%s)', (_list, universe) => {
  it.each([
    ['I like AI stocks. How can we play them?', 'direction', 'AI chips and servers'],
    ['I like quantum computing stocks.', 'direction', 'quantum computing'],
    ['I like waste management stocks.', 'direction', 'waste management'],
    ['chip stocks, but which ones?', 'direction', 'chip stocks'],
    ['stocks outside the US', 'direction', 'stocks outside the US'],
    ['anything except for the obvious', 'direction', 'less obvious stocks'],
    ['I like Nvidia and its rivals', 'idea', 'chips'],
    ['Nvidia\'s rivals are catching up', 'idea', 'chips'],
  ])('"%s": %s, with the fields it had and no other', (sentence, kind, area) => {
    expect(asideFromOf(sentence, { universe })).toBeNull();
    const r = direction(sentence, universe, area);
    expect(r.kind).toBe(kind);
    expect(Object.keys(r)).toEqual(KEYS);
    expect(r.area).toBe(kind === 'direction' ? area : null);
  });
});

describe('a name inside which the list\'s reader reads another company too (the research list)', () => {
  const research = RESEARCH_SESSION_UNIVERSE;
  it('"banks other than U.S. Bancorp": a direction; the company whose name it is, is left out; `named` is stored as it was read', () => {
    const r = direction('banks other than U.S. Bancorp', research);
    expect(r).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest: 'banks', classes: [] } });
    expect(r.asideFrom.companies.map((c) => c.symbol)).toEqual(['USB']);
    // the reader reads The Bancorp in "Bancorp" too, as it did
    expect(r.named.map((n) => n.symbol)).toEqual(['TBBK', 'USB']);
    expect(direction('banks other than U.S. Bancorp', gameUniverse).asideFrom.companies.map((c) => c.symbol)).toEqual(['USB']);
  });
  it('that other company named for itself, outside the phrase, still makes it an idea', () => {
    expect(direction('I like Bancorp, and banks other than U.S. Bancorp', research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
    expect(direction('hotel owners other than Apple Hospitality REIT', research)).toMatchObject({ kind: 'direction', asideFrom: { rest: 'hotel owners' } });
    expect(direction('Apple suppliers other than Apple Hospitality REIT', research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
  });
});

describe('the rule on a capital that carries no information reads the same sentence as before', () => {
  const research = RESEARCH_SESSION_UNIVERSE;
  it('the first word\'s capital carries none, with a leave-out phrase after it as without one', () => {
    // on the research list "Uranium" with its capital is a company's name by the strict reading (the rule of 24 Dec 2026)
    expect(direction('Uranium stocks', research)).toMatchObject({ kind: 'direction' });
    expect(direction('I like Uranium stocks', research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
    expect(direction('Uranium stocks other than Nvidia', research)).toMatchObject({ kind: 'direction', asideFrom: { rest: 'Uranium stocks' } });
  });
  it('a capital inside the sentence keeps its weight when the phrase comes first: the masked phrase still stands before it', () => {
    // `rest` alone would begin with "Uranium" and lose that capital; the test runs on the masked sentence, where it is not first
    const sentence = 'Other than Nvidia, I like Uranium stocks';
    expect(asideFromOf(sentence, { universe: research }).rest).toBe('I like Uranium stocks');
    expect(asideFromOf('Aside from Nvidia: Uranium producers, which are there?', { universe: research }).rest).toBe('Uranium producers, which are there?');
    expect(direction('Uranium producers, which are there?', research).kind).toBe('direction');
    expect(direction('Aside from Nvidia: Uranium producers, which are there?', research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
    expect(direction(sentence, research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
  });
  it('a sentence wholly in capitals, and one where every word begins with a capital, stay so with the phrase masked', () => {
    for (const universe of [gameUniverse, research]) {
      expect(direction('CHIP STOCKS OTHER THAN NVDA AND AMD', universe)).toMatchObject({ kind: 'direction', asideFrom: { rest: 'CHIP STOCKS' } });
      expect(direction('Chip Stocks Other Than Nvidia', universe)).toMatchObject({ kind: 'direction', asideFrom: { rest: 'Chip Stocks' } });
    }
    // every word begins with a capital, so "Uranium" carries none; in ordinary case after the phrase it does
    expect(direction('Uranium Stocks Other Than Nvidia', research).kind).toBe('direction');
    expect(direction('Stocks Other Than Nvidia In Uranium', research).kind).toBe('direction');
    expect(direction('stocks other than Nvidia in Uranium', research)).toMatchObject({ kind: 'idea', overrode: 'names_company' });
  });
});

// Review round 3 (ASD3-1 to ASD3-5, ASD3-8, ASD3V-1), at the route.
describe.each(LISTS)('review round 3 at the route: the words that say no and their clause, an em dash, quotation marks (%s)', (_list, universe) => {
  it.each([
    'I wouldnt hold anything except Nvidia', 'I don\x60t want anything except Nvidia', 'nowhere to go besides Nvidia', 'no U.S. chip stocks except Nvidia', 'no 5.5 rated chips except Nvidia',
    'I don\'t want any (large) chip stocks except Nvidia', 'no chip stocks w/ fabs except Nvidia', 'no chip stocks, except Nvidia', 'no chip stocks (other than Nvidia)',
  ])('"%s" stays an idea, stored as before', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it.each([
    ['chips besides Nvidia\u2014which ones?', 'chips \u2014which ones?'],
    ['chips besides Nvidia--any ideas?', 'chips --any ideas?'],
    ['the \u201cbesides Nvidia, chips\u201d list', 'the \u201cchips\u201d list'],
    ['chip stocks "other than Nvidia"', 'chip stocks'],
    ['chips (besides Nvidia) and (besides AMD)', 'chips'],
    ['chips (besides Nvidia) or [besides AMD]', 'chips'],
    ['chips, "other than Nvidia," he said', 'chips he said'],
    ['chips \'other than Nvidia\' for more', 'chips for more'],
    ['chips (other than Nvidia', 'chips'],
    ['I don\'t like banks. Other than Nvidia, which chips are good?', 'I don\'t like banks. which chips are good?'],
  ])('"%s" is a direction; what stays, and is searched with: "%s"', (sentence, rest) => {
    expect(direction(sentence, universe)).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest } });
  });
  it.each([
    ['chip stocks (other than Nvidia', 'chip stocks'],
    ['chip stocks (not Nvidia', 'chip stocks'],
    ['chip stocks "excluding Nvidia"', 'chip stocks'],
  ])('the founder\'s sentence with the area words "%s": a direction, its area stored as "%s"', (area, stored) => {
    expect(direction(FOUNDERS, universe, area)).toMatchObject({ kind: 'direction', overrode: null, area: stored });
  });
});

// Review round 4 (ASD4-1 to ASD4-7), at the route.
describe.each(LISTS)('review round 4 at the route: a hyphen beside a word that says no or after the name, what sets the phrase off, the area words (%s)', (_list, universe) => {
  it.each([
    'I want nothing--except Nvidia', 'nothing- except Nvidia', 'no chip stocks, "except Nvidia"', 'no chip stocks, but not including Nvidia', 'chips except Nvidia- and AMD-linked names',
    'stocks with no debt besides Apple', 'Other than Nvidia?',
  ])('"%s" stays an idea, stored as before', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it.each([
    ['chips except Nvidia; and except AMD', 'chips'],
    ['\'chip stocks other than Nvidia\'', '\'chip stocks\''],
    ['Other than Nvidia! Which chip stocks?', 'Which chip stocks?'],
    ['Which chip makers in the U.S. besides Nvidia?', 'Which chip makers in the U.S.?'],
    ['I like chips but not Nvidia', 'I like chips'],
  ])('"%s" is a direction; what stays, and is searched with: "%s"', (sentence, rest) => {
    expect(direction(sentence, universe)).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest } });
  });
  it('the area words: a word that says no stops a phrase there only right before it, and the direction stands either way', () => {
    expect(direction('drug companies other than Pfizer', universe, 'drugs without a prescription, not Pfizer')).toMatchObject({ kind: 'direction', overrode: null, area: 'drugs without a prescription' });
    expect(direction(FOUNDERS, universe, 'chip stocks with no fabs, excluding Nvidia')).toMatchObject({ kind: 'direction', overrode: null, area: 'chip stocks with no fabs' });
    expect(direction(FOUNDERS, universe, 'chip stocks, not excluding Nvidia')).toMatchObject({ kind: 'direction', overrode: null, area: 'chip stocks, not excluding Nvidia' });
  });
});

// The plan thread's rule of 30 Dec 2026, at the route: a phrase whose list goes on with words nobody read as a company
// does not count, and the sentence is routed and stored as it is on main.
describe.each(LISTS)('the plan thread\'s rule of 30 Dec 2026 at the route: a list that goes on with words nobody read (%s)', (_list, universe) => {
  const research = universe === RESEARCH_SESSION_UNIVERSE;
  it.each([
    // the seven sentences of the build's first question but the one for the research list, and the two the rule adds
    'chip stocks other than Nvidia and its suppliers', 'chip stocks other than Nvidia and the like', 'tech stocks except Apple and the other big names',
    'chip stocks other than Nvidia, AMD and Broadcomm', 'chips other than Nvidia and Coke', 'banks other than JPMorgan and insurers',
    'chip stocks other than Nvidia and', 'chip stocks other than Nvidia, Broadcomm',
    // behind a comma, a slash, and with a later phrase in the same sentence
    'chip stocks other than Nvidia, AMD, and Broadcomm', 'chip stocks other than Nvidia/Broadcomm', 'chip stocks other than Nvidia and banks other than JPMorgan',
    // the limit the plan thread wrote down, and the comma half's own cost
    'Which stocks other than Tesla make electric cars?', 'Aside from Nvidia, AI chip stocks', 'Other than Tesla, EV makers',
    // the one reader's look (review ASD6-5): a second phrase typed with a capital after the comma, written down as a limit
    'chip stocks other than Nvidia, Besides AMD',
  ])('"%s" stays an idea, stored as before', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it.each(['airlines except Delta and United', 'airlines except Delta, United', 'airlines except Delta, United and Southwest', 'airlines except Delta/United'])(
    '"%s": on the research list Delta is read, so it stays an idea; on the game list nobody is read, and it is the direction it was, with no new field', (sentence) => {
      const r = direction(sentence, universe);
      expect(r).toMatchObject(research ? { kind: 'idea', said: 'direction', overrode: 'names_company' } : { kind: 'direction', overrode: null });
      expect(r.named.map((n) => n.symbol)).toEqual(research ? ['DAL'] : []);
      expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
    });
  it.each([
    ['chip stocks aside from Nvidia, please', 'chip stocks, please'],
    ['semis aside from NVDA, AVGO, AMD, etc.', 'semis, etc.'],
    ['Aside from Nvidia, which chip stocks are there?', 'which chip stocks are there?'],
    ['banks besides JPMorgan and besides Citigroup', 'banks'],
    ['chip stocks other than Nvidia and AMD and that pay a dividend', 'chip stocks and that pay a dividend'],
    ['chips besides Nvidia and except AMD', 'chips'],
    ['chip stocks other than Nvidia and AMD', 'chip stocks'],
    ['chips (other than Nvidia) and banks', 'chips and banks'],
    // the one reader's look (review ASD6-1, ASD6-2): limits written down, as they were before the rule
    ['chip stocks (other than Nvidia) and its suppliers', 'chip stocks and its suppliers'],
    ['chip stocks other than Nvidia, "Broadcomm"', 'chip stocks, "Broadcomm"'],
  ])('"%s" is a direction still; what stays, and is searched with: "%s"', (sentence, rest) => {
    expect(direction(sentence, universe)).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest } });
  });
  it.each([
    // "waste management" in small letters is read by the whole sentence alone, which never made an idea. Before the
    // mend the first two stayed a direction with fewer companies left out, and the third became one it had never been
    'stocks other than waste management and its peers, besides Nvidia', 'Aside from Nvidia, which stocks other than waste management and its peers are cheap?',
    'stocks "other than waste management and no peers" besides Nvidia',
  ])('"%s": a phrase the rule stops takes the sentence with it, so it is the idea it is on main, with no new field', (sentence) => {
    const r = direction(sentence, universe);
    expect(r).toMatchObject({ kind: 'idea', said: 'direction', overrode: 'names_company' });
    expect(r.named.map((n) => n.symbol)).toEqual(['NVDA', 'WM']);
    expect(Object.keys(r).sort()).toEqual([...KEYS].sort());
  });
  it('a phrase that a word that says no stops is as it was, and the next one is read: the rule is not asked there', () => {
    const r = direction('no stocks except waste management and its peers, so what besides Nvidia', universe);
    expect(r).toMatchObject({ kind: 'direction', overrode: null, asideFrom: { rest: 'no stocks except waste management and its peers, so what' } });
    expect(r.asideFrom.companies.map((c) => c.symbol)).toEqual(['NVDA']);
  });
  it('the model\'s area words are cut as they were: there a list that goes on leaves the left-out companies out of what is stored and searched with', () => {
    expect(direction(FOUNDERS, universe, 'semiconductor stocks excluding NVDA, AVGO, AMD and similar names')).toMatchObject({ kind: 'direction', overrode: null, area: 'semiconductor stocks and similar names' });
    expect(direction(FOUNDERS, universe, 'semiconductor stocks (excluding NVDA, AVGO, AMD, Others)')).toMatchObject({ kind: 'direction', overrode: null, area: 'semiconductor stocks (Others)' });
  });
  // ROWS OF THIS FILE THAT MOVED WITH THE RULE: each sentence stood in a row above, where another one stands now. The
  // sentence, then its route and what stayed of it before the rule, and now. MOVED-BEGIN
  it.each([
    ['General aside from Nvidia, Motors stocks', ['direction', 'General, Motors stocks'], ['idea', null]],
    ['Texas aside from Nvidia, Instruments stocks', ['direction', 'Texas, Instruments stocks'], ['idea', null]],
    ['Union aside from Nvidia, Pacific stocks', ['direction', 'Union, Pacific stocks'], ['idea', null]],
    ['Morgan aside from Nvidia, Stanley stocks', ['direction', 'Morgan, Stanley stocks'], ['idea', null]],
    ['chips \'other than Nvidia\' and more', ['direction', 'chips and more'], ['idea', null]],
  ])('"%s" moved with the rule: before %j, now %j', (sentence, _before, now) => {
    const r = direction(sentence, universe);
    expect([r.kind, r.asideFrom?.rest ?? null]).toEqual(now);
    expect(r.overrode).toBe('names_company');
  });
  // MOVED-END
});
