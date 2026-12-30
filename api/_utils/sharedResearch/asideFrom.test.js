// api/_utils/sharedResearch/asideFrom.test.js
//
// A DIRECTION THAT LEAVES COMPANIES OUT (asideFrom.js; the plan thread's page of 29 Dec 2026): the reader alone. Which
// companies a sentence leaves out, what stays of it, and the masked text the names test runs on. Every row runs on
// both lists (the game's 228 and the research list). What the route makes of it is in formRoute.asideFrom.test.js, and
// what the first look, the search text and the forms of a run make of it in form.asideFrom.test.js.

import { describe, it, expect } from 'vitest';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE, symbolsHoldingWord } from './sessionUniverse.js';
import { companiesNamedBy } from './form.js';
import { SHARE_CLASS_NAMES } from './shareClassNames.js';
import {
  asideFromOf, areaWithoutOf, asideSymbolsOf, ASIDE_PHRASES, ASIDE_AREA_PHRASES, ASIDE_JOINING_WORDS, ASIDE_FOLLOWING_WORDS, ASIDE_STOCK_WORDS, ASIDE_MASK_LETTER,
} from './asideFrom.js';

const LISTS = [['the game list', gameUniverse], ['the research list', RESEARCH_SESSION_UNIVERSE]];
const symbolsOf = (cut) => (cut ? cut.companies.map((c) => c.symbol) : null);
const read = (text, universe) => companiesNamedBy(text, { universe }).map((n) => n.symbol);

describe('the settings, as the page wrote them', () => {
  it('eleven phrases; "without" and a bare "not" are phrases in the area words alone; "but" alone is none', () => {
    expect([...ASIDE_PHRASES].sort()).toEqual(['apart from', 'aside from', 'besides', 'but not', 'except', 'except for', 'excluding', 'not counting', 'not including', 'other than', 'outside of']);
    expect(ASIDE_AREA_PHRASES).toEqual(['not', 'without']);
    expect(ASIDE_PHRASES).not.toContain('without');
    expect(ASIDE_PHRASES).not.toContain('but');
  });
  it('the joining words, the words that may follow the last name, and the words that go with a name', () => {
    expect(ASIDE_JOINING_WORDS).toEqual(['and', 'or', '&']);
    expect(ASIDE_FOLLOWING_WORDS).toEqual(['that', 'which', 'who', 'what', 'with', 'in', 'on', 'for', 'from', 'to', 'and', 'or', 'now', 'today', 'please']);
    expect(ASIDE_STOCK_WORDS).toEqual(['stock', 'stocks', 'share', 'shares']);
  });
});

describe.each(LISTS)('the page\'s sentences (%s)', (_list, universe) => {
  it.each([
    ['give me other semi stocks aside from NVDA, AVGO, and AMD', ['NVDA', 'AVGO', 'AMD'], [], 'give me other semi stocks'],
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
  ])('"%s" leaves out %j (and their other classes %j); what stays: "%s"', (sentence, companies, classes, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(companies);
    expect(cut.classes.map((c) => c.symbol)).toEqual(classes);
    expect(cut.rest).toBe(rest);
    // each company with its listed name and how it was read; each class with its listed name
    for (const c of cut.companies) expect(c).toEqual({ symbol: c.symbol, name: expect.any(String), by: expect.stringMatching(/^(strict|everyday|lower case|whole)$/) });
    for (const c of cut.classes) expect(c).toEqual({ symbol: c.symbol, name: expect.any(String) });
    // the masked text names none of them, and nothing else the sentence did not name outside the phrase
    expect(read(cut.masked, universe)).toEqual([]);
    expect(cut.masked).toHaveLength(sentence.length);
  });

  it.each([
    'chip makers besides Apple\'s suppliers',
    'chip makers other than Nvidia customers',
    'chip stocks aside from Nvidia, Intel is cheap',
    'chip stocks other than the big ones like Nvidia',
    'chip stocks without Nvidia',
    'everyone but Nvidia is losing money',
  ])('"%s": no phrase of it counts, so the reader answers nothing', (sentence) => {
    expect(asideFromOf(sentence, { universe })).toBeNull();
  });

  it('a phrase that counts beside a company that stands outside it: the reader leaves out the one, and the other still stands in the masked text', () => {
    const butNot = asideFromOf('companies that sell to Nvidia but not AMD', { universe });
    expect(symbolsOf(butNot)).toEqual(['AMD']);
    expect(butNot.rest).toBe('companies that sell to Nvidia');
    expect(read(butNot.masked, universe)).toEqual(['NVDA']);
    // "but Intel" is no second name left out: the list ends at Nvidia, and Intel stands in what is left
    const butIntel = asideFromOf('chip stocks aside from Nvidia, but Intel is the one I like', { universe });
    expect(symbolsOf(butIntel)).toEqual(['NVDA']);
    expect(butIntel.rest).toBe('chip stocks, but Intel is the one I like');
    expect(read(butIntel.masked, universe)).toEqual(['INTC']);
    const figure = asideFromOf('Sales fell 20% at chip makers other than Nvidia', { universe });
    expect(symbolsOf(figure)).toEqual(['NVDA']);
    expect(figure.rest).toBe('Sales fell 20% at chip makers');
  });
});

describe.each(LISTS)('the phrases (%s)', (_list, universe) => {
  it.each(ASIDE_PHRASES)('"%s" in any case, and with more than one space between its words', (phrase) => {
    const spaced = phrase.split(' ').join('   ');
    for (const written of [phrase, phrase.toUpperCase(), phrase[0].toUpperCase() + phrase.slice(1), spaced]) {
      const cut = asideFromOf(`chip stocks ${written} Nvidia`, { universe });
      expect(symbolsOf(cut), written).toEqual(['NVDA']);
      expect(cut.rest, written).toBe('chip stocks');
    }
  });
  it('a phrase is whole words: no part of a longer word is one', () => {
    for (const sentence of ['chip stocks unexcepting Nvidia customers', 'chip stocks besidesNvidia', 'chip stocks exceptNvidia']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
    // a word that ends in a phrase ("smoother than" ends in "other than"): only the test before the phrase keeps it out
    for (const sentence of ['returns smoother than Nvidia', 'chip stocks unbesides Nvidia', 'chip stocks inexcept Nvidia', 'chip stocks xexcluding Nvidia']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
  });
  it('the test after a phrase lets the shorter phrase be read where the longer one only seems to stand: "except Ford" is not "except for"', () => {
    expect(symbolsOf(asideFromOf('chip stocks except Ford', { universe }))).toEqual(['F']);
    const two = asideFromOf('car makers except Ford and General Motors', { universe });
    expect([symbolsOf(two), two.rest]).toEqual([['F', 'GM'], 'car makers']);
  });
  it('"without", a bare "not" and a bare "but" are no phrase of a sentence', () => {
    for (const sentence of ['chip stocks without Nvidia', 'chip stocks, not Nvidia', 'chip stocks but Nvidia']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
  });
  it('a "but" right before a phrase that counts is cut with it; a word that only ends in "but" is not', () => {
    for (const sentence of ['chip stocks but not including Nvidia', 'chip stocks, but excluding Nvidia', 'chip stocks but not Nvidia', 'chip stocks BUT other than Nvidia']) {
      expect(asideFromOf(sentence, { universe }).rest, sentence).toBe('chip stocks');
    }
    expect(asideFromOf('a rebut other than Nvidia', { universe }).rest).toBe('a rebut');
  });
  it('a phrase with no listed company right after it changes nothing', () => {
    for (const sentence of ['chip stocks other than the usual ones', 'chip stocks besides', 'Other than that, chip stocks', 'chip stocks, excluding anything Nvidia sells']) {
      expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
    }
  });
  it('two phrases in one sentence are both cut; a company left out twice is kept once', () => {
    const cut = asideFromOf('chip stocks other than Nvidia and banks except JPMorgan, excluding Nvidia', { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'JPM']);
    expect(cut.rest).toBe('chip stocks and banks');
  });
  it('a text that is not a sentence gives nothing', () => {
    for (const v of [null, undefined, '', '   ', 42, {}]) expect(asideFromOf(v, { universe })).toBeNull();
  });
});

describe.each(LISTS)('the list of names after the phrase (%s)', (_list, universe) => {
  it.each([
    ['Nvidia, AMD', 'a comma'], ['Nvidia,AMD', 'a comma with no space'], ['Nvidia/AMD', 'a slash'], ['Nvidia / AMD', 'a slash with spaces'],
    ['Nvidia and AMD', '"and"'], ['Nvidia or AMD', '"or"'], ['Nvidia & AMD', '"&"'], ['Nvidia, and AMD', 'a comma and "and"'], ['Nvidia, or AMD', 'a comma and "or"'],
    ['Nvidia AND AMD', '"and" in capitals'], ['$NVDA, $AMD', 'symbols written with "$"'],
  ])('"%s": two names joined by %s', (list) => {
    const cut = asideFromOf(`chip stocks other than ${list}`, { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'AMD']);
    expect(cut.rest).toBe('chip stocks');
  });
  it('two names with no joining word between them, or a quotation mark before a name, leave the sentence as it is', () => {
    for (const sentence of ['chip stocks other than Nvidia AMD', 'chip stocks other than "Nvidia"', 'chip stocks other than — Nvidia']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
  });
  it('a "$" before a symbol is no joining mark and no mark that follows: with nothing else between two names the sentence stays as it is', () => {
    for (const sentence of ['chip stocks other than $NVDA $AMD', 'chip stocks other than Nvidia $AMD', 'stocks other than AMD $50 and under']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
  });
  it('the first word that is neither part of a name nor a joining word ends the list', () => {
    const cut = asideFromOf('chip stocks other than Nvidia, AMD and whoever else makes graphics chips', { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'AMD']);
    expect(cut.rest).toBe('chip stocks and whoever else makes graphics chips');
  });
  it('"stock", "stocks", "share" and "shares" go with the name and are cut with it, after any name of the list', () => {
    for (const word of ASIDE_STOCK_WORDS) {
      expect(asideFromOf(`semi stocks other than Nvidia ${word}`, { universe }).rest, word).toBe('semi stocks');
      const two = asideFromOf(`semi stocks other than Nvidia ${word} and AMD ${word} please`, { universe });
      expect(symbolsOf(two), word).toEqual(['NVDA', 'AMD']);
      expect(two.rest, word).toBe('semi stocks please');
    }
    // the stock word does not let another word follow: "Nvidia stock is cheap" begins a claim
    expect(asideFromOf('semi stocks other than Nvidia stock is cheap', { universe })).toBeNull();
  });
});

describe.each(LISTS)('what follows the last name (%s)', (_list, universe) => {
  it.each(ASIDE_FOLLOWING_WORDS)('"%s" after the name: the phrase counts', (word) => {
    const cut = asideFromOf(`chip stocks other than Nvidia ${word} more to say`, { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA']);
    expect(cut.rest).toBe(`chip stocks ${word} more to say`);
    expect(symbolsOf(asideFromOf(`chip stocks other than Nvidia ${word.toUpperCase()} more to say`, { universe }))).toEqual(['NVDA']);
  });
  it.each(['customers', 'suppliers', 'rivals', 'is', 'are', 'looks', 'has', 'like', 'this', 'because', 'but', 'while', 'when', 'makes', 'the'])('"%s" after the name: the phrase does not count', (word) => {
    expect(asideFromOf(`chip stocks other than Nvidia ${word} more to say`, { universe })).toBeNull();
  });
  it.each([
    ['chip stocks other than Nvidia', 'chip stocks'], ['chip stocks other than Nvidia.', 'chip stocks.'], ['chip stocks other than Nvidia?', 'chip stocks?'],
    ['chip stocks other than Nvidia, as far as I can tell', 'chip stocks, as far as I can tell'], ['chip stocks other than Nvidia (the big one) are fine', 'chip stocks (the big one) are fine'],
    ['chip stocks other than Nvidia; nothing else', 'chip stocks; nothing else'], ['chip stocks other than Nvidia - the rest are fine', 'chip stocks - the rest are fine'],
  ])('"%s": the sentence ends there, or a mark follows, so the phrase counts ("%s")', (sentence, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA']);
    expect(cut.rest).toBe(rest);
  });
  it('a word joined to the name by a hyphen is no mark: "Nvidia-linked" is one word, and no name', () => {
    expect(asideFromOf('chip stocks other than Nvidia-linked names', { universe })).toBeNull();
    expect(asideFromOf('chip stocks other than Nvidia.Intel is cheap', { universe })).toBeNull();
  });
});

describe.each(LISTS)('a name is read whole, by the list\'s own reader (%s)', (_list, universe) => {
  it.each([
    ['JPMorgan Chase', ['JPM']], ['Johnson and Johnson', ['JNJ']], ['Johnson & Johnson', ['JNJ']], ['Nvidia\'s', ['NVDA']], ['Bank of America', ['BAC']],
    ['the Home Depot', ['HD']], ['Nvidia Corporation', ['NVDA']], ['Eli Lilly and Company', ['LLY']], ['Procter and Gamble', ['PG']], ['Exxon Mobil', ['XOM']],
    ['Coca-Cola', ['KO']], ['Amazon.com', ['AMZN']], ['Amazon', ['AMZN']], ['Lowe\'s', ['LOW']], ['AT&T', ['T']], ['J&J', ['JNJ']], ['nvda', ['NVDA']], ['Alphabet', ['GOOG', 'GOOGL']],
    // "&" typed for a listed "and", and "and" typed for a listed "&", where no everyday name gives the other spelling
    ['Air Products & Chemicals', ['APD']], ['Air Products & Chemicals Inc', ['APD']], ['Freeport-McMoran Copper and Gold', ['FCX']], ['International Flavors and Fragrances', ['IFF']],
  ])('"%s" is the whole name of %j: nothing of it is left standing', (name, symbols) => {
    const cut = asideFromOf(`big companies other than ${name}`, { universe });
    expect(symbolsOf(cut)).toEqual(symbols);
    expect(cut.rest).toBe('big companies');
  });
  it('"and" inside a name is the name\'s; "and" after a name joins the next: "Eli Lilly and Pfizer", "Johnson and Johnson and Pfizer"', () => {
    expect(symbolsOf(asideFromOf('drug companies other than Eli Lilly and Pfizer', { universe }))).toEqual(['LLY', 'PFE']);
    expect(symbolsOf(asideFromOf('drug companies other than Johnson and Johnson and Pfizer', { universe }))).toEqual(['JNJ', 'PFE']);
    expect(symbolsOf(asideFromOf('stores other than Procter and Gamble and Home Depot', { universe }))).toEqual(['PG', 'HD']);
  });
  it('a run that holds a word that is not the name\'s own is no name: "the big ones like Nvidia", "Nvidia customers"', () => {
    // the list's reader finds Nvidia in each, so only the rule on the name's own words keeps them out
    for (const run of ['the big ones like Nvidia', 'Nvidia customers', 'Nvidia and friends']) expect(read(run, universe), run).toEqual(['NVDA']);
    expect(asideFromOf('chip stocks other than the big ones like Nvidia', { universe })).toBeNull();
    expect(asideFromOf('chip stocks other than Nvidia customers', { universe })).toBeNull();
    // "and" may follow the last name, so here the phrase counts, and "friends" stays
    expect(asideFromOf('chip stocks other than Nvidia and friends', { universe }).rest).toBe('chip stocks and friends');
  });
  it('a comma never stands between the words of a name (only before a company-form tail): the list\'s reader would read one company across it, the phrase reads none', () => {
    for (const [run, symbol] of [['General, Motors', 'GM'], ['Texas, Instruments', 'TXN'], ['Morgan, Stanley', 'MS'], ['Union, Pacific', 'UNP']]) {
      expect(read(run, universe), run).toContain(symbol);
      expect(asideFromOf(`stocks other than ${run}`, { universe }), run).toBeNull();
    }
  });
  it('a period, an exclamation mark or a plus sign may stand inside a name: "U.S. Bancorp", "Yum! Brands"', () => {
    expect(symbolsOf(asideFromOf('banks other than U.S. Bancorp', { universe }))).toEqual(['USB']);
    expect(symbolsOf(asideFromOf('restaurant stocks other than Yum! Brands and McDonald\'s', { universe }))).toEqual(['YUM', 'MCD']);
    expect(asideFromOf('restaurant stocks other than Yum! Brands', { universe }).rest).toBe('restaurant stocks');
  });
  it('a company the list reads only by its whole name in small letters is left out too', () => {
    const cut = asideFromOf('banks other than bank of america', { universe });
    expect(cut.companies).toEqual([{ symbol: 'BAC', name: expect.any(String), by: 'whole' }]);
  });
  it('known limits: a name today\'s reader does not read is not left out by code', () => {
    for (const sentence of ['airlines other than United', 'airlines other than American', 'insurers other than BRK.B', 'drink makers other than Coke']) {
      expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
      // such a sentence names no company for the list's reader either, so the route reads it as it did
      expect(read(sentence, universe), sentence).toEqual([]);
    }
  });
});

// Review round 1 (ASD1-1 to ASD1-5, ASDV-new-1): how a name ends. A company-form word after a name is the name's own
// only where the company's listed name holds it; its period is its own; a comma may stand before it; the company's own
// symbol in brackets goes with the name.
describe.each(LISTS)('a name\'s end: company-form words, their period, a comma before them, a symbol in brackets (%s)', (_list, universe) => {
  it.each([
    ['Booking Holdings', ['BKNG'], []], ['Booking Holdings Inc', ['BKNG'], []], ['Goldman Sachs Group', ['GS'], []], ['Nvidia Corp', ['NVDA'], []], ['Nvidia Corporation', ['NVDA'], []],
    ['Apple Inc', ['AAPL'], []], ['AMD Inc', ['AMD'], []], ['Google Inc', ['GOOGL'], ['GOOG']], ['Alphabet Class A', ['GOOGL'], ['GOOG']], ['Alphabet Class C', ['GOOG'], ['GOOGL']],
    ['The Coca-Cola Company', ['KO'], []], ['Ford Motor Co', ['F'], []], ['Ford Motor Company', ['F'], []], ['JPMorgan Chase & Co', ['JPM'], []], ['Amazon.com Inc', ['AMZN'], []],
    // "&" and "and" are alike at a name's end too
    ['JPMorgan Chase and Co', ['JPM'], []], ['Eli Lilly & Co', ['LLY'], []], ['Eli Lilly & Company', ['LLY'], []], ['Merck and Co', ['MRK'], []],
  ])('"%s": a company-form word of the listed name itself is the name\'s own (%j, other classes %j)', (name, companies, classes) => {
    const cut = asideFromOf(`big companies other than ${name}`, { universe });
    expect(symbolsOf(cut)).toEqual(companies);
    expect(cut.classes.map((c) => c.symbol)).toEqual(classes);
    expect(cut.rest).toBe('big companies');
  });
  it.each([
    ['Berkshire holdings', 'BRK-B'], ['Berkshire Hathaway holdings', 'BRK-B'], ['Nvidia holdings', 'NVDA'], ['Nvidia group', 'NVDA'], ['Nvidia company', 'NVDA'], ['Nvidia LP', 'NVDA'],
    ['AMD holdings', 'AMD'], ['Apple holdings', 'AAPL'], ['Nvidia plc', 'NVDA'], ['Nvidia class a', 'NVDA'], ['Nvidia adr', 'NVDA'], ['Nvidia depositary shares', 'NVDA'],
    ['Nvidia Inc', 'NVDA'], ['Nvidia, Inc.', 'NVDA'], ['Nvidia Co., Ltd.', 'NVDA'], ['Apple Corp', 'AAPL'],
    // a tail of several words, after a comma too: no part of it is a mark's other side
    ['Nvidia, Class A', 'NVDA'], ['Nvidia, class a.', 'NVDA'], ['Nvidia, common stock', 'NVDA'], ['Nvidia, American Depositary Shares', 'NVDA'], ['Nvidia, Class A Ordinary Shares', 'NVDA'],
    ['Apple, ordinary shares', 'AAPL'], ['Apple, ADR', 'AAPL'], ['Apple, plc', 'AAPL'], ['Apple, Holdings', 'AAPL'], ['Nvidia, New York Registry Shares', 'NVDA'],
  ])('"%s": a company-form word the listed name does not hold is any other word, so the sentence stays as it is', (run, symbol) => {
    // the list's reader finds the company in the run, so only the rule on the name's own words keeps it out
    expect(read(run, universe)).toContain(symbol);
    expect(asideFromOf(`stocks other than ${run}`, { universe })).toBeNull();
  });
  it('a run whose kept words are not its first words is read as no name: its end cannot be told', () => {
    for (const run of ['the the Nvidia holdings', 'the the Nvidia']) {
      expect(read(run, universe), run).toEqual(['NVDA']);
      expect(asideFromOf(`stocks other than ${run}`, { universe }), run).toBeNull();
    }
    expect(symbolsOf(asideFromOf('stocks other than the Nvidia', { universe }))).toEqual(['NVDA']);
  });
  it.each([
    'chip makers other than Apple Inc. suppliers', 'chip stocks other than Nvidia Corp. customers', 'chip stocks other than Nvidia co. is cheap', 'drug companies besides Pfizer Inc. partners',
    'chip stocks other than Nvidia Ltd. rivals', 'banks other than JPMorgan Chase & Co. clients', 'retailers other than Amazon.com, Inc. sellers', 'chip stocks other than Apple Inc.-linked names',
    'chip stocks other than Nvidia Inc.-linked names', 'chip stocks other than Nvidia Corp. Intel is cheap', 'chip stocks other than Broadcom Inc. Smaller ones are fine',
    // a dash of any kind that ties the next word on, as a hyphen does
    'chip stocks other than Apple Inc.\u2013linked names', 'chip stocks other than Apple Inc.\u2014linked names', 'chip stocks other than Apple Inc.\u2010linked names',
  ])('"%s": the period of a short company form is the form\'s own, never the mark that follows the name', (sentence) => {
    expect(asideFromOf(sentence, { universe })).toBeNull();
  });
  it.each([
    ['chip makers other than Apple Inc.', ['AAPL'], 'chip makers'],
    ['chip stocks other than Nvidia Corp. What else is there?', ['NVDA'], 'chip stocks. What else is there?'],
    ['chip makers other than Apple Inc. that sell phones', ['AAPL'], 'chip makers that sell phones'],
    ['banks other than JPMorgan Chase & Co.', ['JPM'], 'banks'],
    ['banks other than JPMorgan Chase & Co. Please show the others', ['JPM'], 'banks. Please show the others'],
    ['retailers other than Amazon.com, Inc.', ['AMZN'], 'retailers'],
    ['retailers other than Conagra Brands, Inc.', ['CAG'], 'retailers'],
    ['stocks other than Meta Platforms, Inc. please', ['META'], 'stocks please'],
    ['chip stocks other than Nvidia Corp, please', ['NVDA'], 'chip stocks, please'],
    ['chip stocks other than Nvidia Corp., AMD and Intel', ['NVDA', 'AMD', 'INTC'], 'chip stocks'],
    ['chip makers besides Apple Inc., Nvidia Corp. and AMD', ['AAPL', 'NVDA', 'AMD'], 'chip makers'],
    ['chip stocks other than Nvidia Corp./AMD', ['NVDA', 'AMD'], 'chip stocks'],
    ['banks other than JPMorgan Chase & Co., Bank of America Corp. and Wells Fargo', ['JPM', 'BAC', 'WFC'], 'banks'],
    ['chip stocks other than Broadcom Inc. and AMD', ['AVGO', 'AMD'], 'chip stocks'],
    ['(other than Apple Inc.) phone makers', ['AAPL'], 'phone makers'],
  ])('"%s" leaves out %j; what stays: "%s"', (sentence, companies, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(companies);
    expect(cut.rest).toBe(rest);
    expect(read(cut.masked, universe)).toEqual([]);
    expect(cut.masked).toHaveLength(sentence.length);
  });
  it('the period after a name with no short form is the sentence\'s own mark, as it was', () => {
    expect(asideFromOf('chip stocks other than Nvidia. What else is there?', { universe }).rest).toBe('chip stocks. What else is there?');
    expect(asideFromOf('banks other than Goldman Sachs Group. Smaller ones are fine', { universe }).rest).toBe('banks. Smaller ones are fine');
  });
  it('a slash with no space may stand inside a name; two names a slash joins are still two', () => {
    const novo = asideFromOf('drug makers other than Novo Nordisk A/S', { universe });
    expect([symbolsOf(novo), novo.rest]).toEqual([['NVO'], 'drug makers']);
    expect(symbolsOf(asideFromOf('chip stocks other than NVDA/AMD/INTC', { universe }))).toEqual(['NVDA', 'AMD', 'INTC']);
    expect(symbolsOf(asideFromOf('stocks other than Apple/Google', { universe }))).toEqual(['AAPL', 'GOOGL']);
  });
  it('a dash that ties the next word on is no mark after brackets either; a dash with a space on each side is the mark it was', () => {
    expect(asideFromOf('chip stocks other than Nvidia (NVDA)\u2013linked names', { universe })).toBeNull();
    expect(asideFromOf('chip stocks other than Nvidia (NVDA)-linked names', { universe })).toBeNull();
    expect(asideFromOf('chip stocks other than Nvidia \u2014 the rest is fine', { universe }).rest).toBe('chip stocks \u2014 the rest is fine');
    expect(asideFromOf('chip stocks other than Apple Inc. \u2013 the rest is fine', { universe }).rest).toBe('chip stocks \u2013 the rest is fine');
  });
  it('a comma before any other word is the mark it was: "Nvidia, which ones", "Nvidia, class leaders are few"', () => {
    expect(asideFromOf('chip stocks other than Nvidia, class leaders are few', { universe }).rest).toBe('chip stocks, class leaders are few');
    expect(asideFromOf('chip stocks other than Nvidia, common ones', { universe }).rest).toBe('chip stocks, common ones');
    expect(asideFromOf('chip stocks other than Nvidia, including small ones', { universe }).rest).toBe('chip stocks, including small ones');
  });
  it.each([
    ['stocks other than Nvidia (NVDA)', ['NVDA'], 'stocks'],
    ['chip stocks other than Nvidia [NVDA]', ['NVDA'], 'chip stocks'],
    ['chip stocks other than Nvidia (NVDA), Broadcom (AVGO) and AMD', ['NVDA', 'AVGO', 'AMD'], 'chip stocks'],
    ['chip stocks other than Nvidia Corp. (NVDA) and AMD', ['NVDA', 'AMD'], 'chip stocks'],
    ['chip stocks other than Nvidia (NVDA) stock', ['NVDA'], 'chip stocks'],
    ['chip stocks other than Nvidia stock (NVDA)', ['NVDA'], 'chip stocks'],
    ['chip stocks other than Nvidia ($NVDA) that sell to phone makers', ['NVDA'], 'chip stocks that sell to phone makers'],
    ['ad companies other than Google (GOOGL and GOOG)', ['GOOGL', 'GOOG'], 'ad companies'],
    ['ad companies other than Alphabet (Google)', ['GOOG', 'GOOGL'], 'ad companies'],
  ])('"%s": the company\'s own symbol or name in brackets goes with the name (%j; what stays: "%s")', (sentence, companies, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(companies);
    expect(cut.rest).toBe(rest);
    expect(read(cut.masked, universe)).toEqual([]);
  });
  it('a bracket that holds another company, other words, or does not close is no part of the name: it stays', () => {
    const other = asideFromOf('chip stocks other than Nvidia (AMD)', { universe });
    expect([symbolsOf(other), other.rest, read(other.masked, universe)]).toEqual([['NVDA'], 'chip stocks (AMD)', ['AMD']]);
    expect(asideFromOf('chip stocks other than Nvidia (the chip maker)', { universe }).rest).toBe('chip stocks (the chip maker)');
    const open = asideFromOf('chip stocks other than Nvidia (NVDA]', { universe });
    expect([symbolsOf(open), open.rest, read(open.masked, universe)]).toEqual([['NVDA'], 'chip stocks (NVDA]', ['NVDA']]);
    const noEnd = asideFromOf('chip stocks other than Nvidia (NVDA and', { universe });
    expect([symbolsOf(noEnd), read(noEnd.masked, universe)]).toEqual([['NVDA'], ['NVDA']]);
    // one pair of brackets, never a bracket inside a bracket
    const nested = asideFromOf('chip stocks other than Nvidia (NVDA (NVDA))', { universe });
    expect([symbolsOf(nested), nested.rest, read(nested.masked, universe)]).toEqual([['NVDA'], 'chip stocks (NVDA (NVDA))', ['NVDA']]);
  });
});

// Review round 2 (ASD2-2, ASD2-4): a word that says no before the phrase.
describe.each(LISTS)('a word that says no before the phrase, in its own clause: it may mean the opposite, so the sentence stays as it is (%s)', (_list, universe) => {
  it.each([
    'chip stocks, not excluding Nvidia', 'chip stocks without excluding Nvidia', 'chip stocks, never excluding Nvidia', 'chip stocks, not other than Nvidia', 'chip stocks no excluding Nvidia',
    'chip stocks, no longer excluding Nvidia', 'chip stocks, I\'m not excluding Nvidia', 'chip stocks, not only besides Nvidia', 'nothing other than Nvidia', 'none other than Nvidia', 'no chip stocks except Nvidia',
    'I don\'t want anything except Nvidia', 'I don\u2019t want anything except Nvidia', 'I dont want anything except Nvidia', 'nothing besides Nvidia and its peers', 'no one other than Nvidia', 'never anything besides Nvidia',
    'only chip stocks, nothing except Nvidia', 'chip stocks that aren\'t banks other than Nvidia', 'neither banks nor chip stocks other than Nvidia', 'I cannot think of chip stocks other than Nvidia', 'NOT excluding Nvidia',
    'nobody wants chip stocks other than Nvidia', 'chip stocks but not excluding Nvidia', 'I don\'t want to see any chip stocks except Nvidia', 'stocks not in the S&P 500 other than Nvidia', 'no-brainers, never anything but not Nvidia',
  ])('"%s"', (sentence) => {
    expect(read(sentence, universe)).toContain('NVDA');
    expect(asideFromOf(sentence, { universe })).toBeNull();
  });
  it.each([
    'no', 'not', 'never', 'none', 'nothing', 'nobody', 'neither', 'nor', 'without', 'cannot', 'don\'t', 'doesn\u2019t', 'isn\'t', 'won\u2019t', 'can\'t', 'shouldn\'t',
    'dont', 'doesnt', 'didnt', 'isnt', 'arent', 'wasnt', 'werent', 'cant', 'wont', 'Not', 'NEVER',
  ])('"%s" alone in the phrase\'s clause is a word that says no', (word) => {
    expect(asideFromOf(`chip stocks, ${word} those other than Nvidia`, { universe })).toBeNull();
    // the same clause without it: the phrase counts
    expect(asideFromOf('chip stocks, those other than Nvidia', { universe }).rest).toBe('chip stocks, those');
  });
  it.each([
    ['a "$"', 'no $5 stocks other than Nvidia'], ['a hyphen inside a word', 'never the so-called leaders other than Nvidia'], ['a digit', 'no 5G stocks other than Nvidia'],
    ['an "&"', 'no R&D heavy stocks other than Nvidia'], ['an apostrophe', 'no one\'s favourites other than Nvidia'], ['a curly apostrophe', 'no one\u2019s favourites other than Nvidia'],
  ])('%s does not end the clause: "%s" stays as it is', (_what, sentence) => {
    expect(asideFromOf(sentence, { universe })).toBeNull();
  });
  it('the phrases that begin with "not" are phrases still, and a word that only holds a "no" is none', () => {
    for (const [sentence, rest] of [['chip stocks, not including Nvidia', 'chip stocks'], ['chip stocks not counting Nvidia', 'chip stocks'], ['chip stocks but not Nvidia', 'chip stocks'], ['chip stocks, but not including Nvidia', 'chip stocks'],
      ['Not counting Nvidia, which chip stocks are there?', 'which chip stocks are there?'], ['no-brainer chip stocks other than Nvidia', 'no-brainer chip stocks'], ['non-US notable piano makers other than Nvidia', 'non-US notable piano makers'],
      ['northern chip stocks other than Nvidia', 'northern chip stocks'], ['Nothing-special chip stocks other than Nvidia', 'Nothing-special chip stocks'],
      ['want front point amount chip stocks other than Nvidia', 'want front point amount chip stocks'], ['casino and volcano stocks other than Nvidia', 'casino and volcano stocks']]) {
      expect(asideFromOf(sentence, { universe })?.rest, sentence).toBe(rest);
    }
  });
  it.each([
    ['I don\'t want the big names, so semis other than NVDA, AVGO and AMD', ['NVDA', 'AVGO', 'AMD'], 'I don\'t want the big names, so semis'],
    ['Not sure what to buy. Chip stocks other than Nvidia?', ['NVDA'], 'Not sure what to buy. Chip stocks?'],
    ['chip stocks that aren\'t banks, other than Nvidia', ['NVDA'], 'chip stocks that aren\'t banks'],
    ['chip stocks. Not banks. Other than Nvidia', ['NVDA'], 'chip stocks. Not banks.'],
    ['no banks; chip stocks other than Nvidia', ['NVDA'], 'no banks; chip stocks'],
    ['nothing in banks (chip stocks other than Nvidia)', ['NVDA'], 'nothing in banks (chip stocks)'],
    ['No. 1 chip stocks other than Nvidia', ['NVDA'], 'No. 1 chip stocks'],
  ])('a mark between the word that says no and the phrase keeps the phrase: "%s"', (sentence, symbols, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect([symbolsOf(cut), cut.rest]).toEqual([symbols, rest]);
  });
  it.each([
    ['chip stocks other than Nvidia and other than AMD', ['NVDA', 'AMD'], 'chip stocks'],
    ['chip stocks other than Nvidia or besides AMD', ['NVDA', 'AMD'], 'chip stocks'],
    ['chip stocks other than Nvidia, and other than AMD', ['NVDA', 'AMD'], 'chip stocks'],
    ['chip stocks not counting Nvidia and other than AMD please', ['NVDA', 'AMD'], 'chip stocks please'],
    ['chip stocks other than Nvidia and AMD and excluding Intel, now', ['NVDA', 'AMD', 'INTC'], 'chip stocks, now'],
    ['chip stocks other than Nvidia Corp. and other than AMD', ['NVDA', 'AMD'], 'chip stocks'],
    // alone before the first phrase too
    ['And other than Nvidia, which chip stocks?', ['NVDA'], 'which chip stocks?'],
    ['or, excluding Nvidia, which chip stocks?', ['NVDA'], 'which chip stocks?'],
    // a word of the sentence's own between the two phrases stays, with its joining word
    ['chip stocks other than Nvidia and banks other than JPMorgan', ['NVDA', 'JPM'], 'chip stocks and banks'],
    ['chip stocks other than Nvidia and then other than AMD', ['NVDA', 'AMD'], 'chip stocks and then'],
  ])('a joining word that stood only between two phrases goes with them: "%s"', (sentence, symbols, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect([symbolsOf(cut), cut.rest]).toEqual([symbols, rest]);
    expect(cut.masked).toHaveLength(sentence.length);
    expect(read(cut.masked, universe)).toEqual([]);
  });
  it('"&" is no word that may follow a name, so a phrase that ends on it does not count, and its company stays named', () => {
    const cut = asideFromOf('chip stocks other than Nvidia & excluding AMD', { universe });
    expect([symbolsOf(cut), cut.rest]).toEqual([['AMD'], 'chip stocks other than Nvidia &']);
    expect(read(cut.masked, universe)).toEqual(['NVDA']);
  });
  it('a word that says no after the phrase, or inside an earlier phrase that counts, changes nothing', () => {
    expect(asideFromOf('Aside from Nvidia, which chip stocks are not too expensive?', { universe }).rest).toBe('which chip stocks are not too expensive?');
    const two = asideFromOf('chip stocks but not Nvidia, excluding AMD', { universe });
    expect([symbolsOf(two), two.rest]).toEqual([['NVDA', 'AMD'], 'chip stocks']);
    const three = asideFromOf('chip stocks not counting Nvidia, other than AMD, besides Intel', { universe });
    expect([symbolsOf(three), three.rest]).toEqual([['NVDA', 'AMD', 'INTC'], 'chip stocks']);
  });
  it('a phrase that does not count leaves its "not" standing, so a later phrase in the same clause does not count either', () => {
    expect(asideFromOf('chip stocks not including banks other than Nvidia', { universe })).toBeNull();
    expect(asideFromOf('chip stocks not including banks, other than Nvidia', { universe }).rest).toBe('chip stocks not including banks');
    // "excluding" is no word that may follow a name, so the first phrase does not count, and its "not" stops the second
    expect(asideFromOf('chip stocks but not Nvidia excluding AMD', { universe })).toBeNull();
    // two phrases that count with no mark between them: the first one's "not" is cut with it, and does not stop the second
    const both = asideFromOf('chip stocks but not Nvidia and excluding AMD', { universe });
    expect([symbolsOf(both), both.rest]).toEqual([['NVDA', 'AMD'], 'chip stocks']);
    // and one word that says no between two phrases stops the second alone
    const first = asideFromOf('chip stocks other than Nvidia, and nothing besides AMD', { universe });
    expect([symbolsOf(first), first.rest]).toEqual([['NVDA'], 'chip stocks, and nothing besides AMD']);
  });
  it('in the area words too, where "not" is itself a phrase: "not Nvidia" is cut, "not excluding Nvidia" stays as written', () => {
    const left = new Set(['NVDA', 'AMD']);
    expect(areaWithoutOf('chip stocks, not Nvidia', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks, not Nvidia, not AMD', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks without Nvidia, excluding AMD', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks, not excluding Nvidia', left, { universe })).toBe('chip stocks, not excluding Nvidia');
    expect(areaWithoutOf('chip stocks without excluding Nvidia', left, { universe })).toBe('chip stocks without excluding Nvidia');
  });
});

describe('a name\'s end, on the research list alone', () => {
  const universe = RESEARCH_SESSION_UNIVERSE;
  it.each([
    ['home builders other than M/I Homes', ['MHO'], 'home builders'],
    ['airlines other than Grupo Aerom\u00e9xico, S.A.B. de C.V.', ['AERO'], 'airlines'],
    ['chip gear makers other than ASML Holding N.V.', ['ASML'], 'chip gear makers'],
    ['chip gear makers other than ASML Holding N.V. and Nvidia Corp.', ['ASML', 'NVDA'], 'chip gear makers'],
  ])('"%s" leaves out %j; what stays: "%s"', (sentence, companies, rest) => {
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(companies);
    expect(cut.rest).toBe(rest);
    expect(read(cut.masked, universe)).toEqual([]);
  });
  it('a company form the list does not give the company leaves the sentence as it is: "Sanofi S.A."', () => {
    expect(read('Sanofi S.A.', universe)).toContain('SNY');
    expect(asideFromOf('drug makers other than Sanofi S.A.', { universe })).toBeNull();
    expect(symbolsOf(asideFromOf('drug makers other than Sanofi', { universe }))).toEqual(['SNY']);
  });
});

describe('a name inside which the list\'s reader reads another company too (the research list)', () => {
  const universe = RESEARCH_SESSION_UNIVERSE;
  // The reader finds two companies in each run: the one whose name it is, and one whose name is a part of it. The
  // company whose own words the whole run is, is left out; the other is not, and the masked text hides both.
  it.each([
    ['banks other than U.S. Bancorp', 'U.S. Bancorp', ['TBBK', 'USB'], ['USB']],
    ['hotel owners other than Apple Hospitality REIT', 'Apple Hospitality REIT', ['AAPL', 'APLE'], ['APLE']],
    ['drink makers other than Coca-Cola European Partners', 'Coca-Cola European Partners', ['CCEP', 'KO'], ['CCEP']],
    ['lenders other than Morgan Stanley Direct Lending Fund', 'Morgan Stanley Direct Lending Fund', ['MS', 'MSDL'], ['MSDL']],
    ['miners other than Freeport-McMoran Copper & Gold', 'Freeport-McMoran Copper & Gold', ['FCX', 'GOLD'], ['FCX']],
    ['eye care companies other than Bausch + Lomb', 'Bausch + Lomb', ['BLCO'], ['BLCO']],
  ])('"%s"', (sentence, run, reads, leftOut) => {
    expect(read(run, universe)).toEqual(reads);
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(leftOut);
    expect(read(cut.masked, universe)).toEqual([]);
    expect(cut.rest).toBe(sentence.slice(0, sentence.indexOf(' other than')));
  });
  it('the shorter name is still read when it stands alone: "Apple", "Morgan Stanley", "Coca-Cola"', () => {
    expect(symbolsOf(asideFromOf('phone makers other than Apple', { universe }))).toEqual(['AAPL']);
    expect(symbolsOf(asideFromOf('banks other than Morgan Stanley', { universe }))).toEqual(['MS']);
    expect(symbolsOf(asideFromOf('drink makers other than Coca-Cola', { universe }))).toEqual(['KO']);
  });
});

describe('the other share classes of a company left out', () => {
  it('"Google" is read as GOOGL alone; GOOG is on both lists and is left out as its other class', () => {
    for (const [list, universe] of LISTS) {
      expect(read('Google', universe), list).toEqual(['GOOGL']);
      expect(universe.has('GOOG'), list).toBe(true);
      const cut = asideFromOf('ad companies other than Google', { universe });
      expect(cut.companies.map((c) => [c.symbol, c.name]), list).toEqual([['GOOGL', 'Alphabet Inc Class A']]);
      expect(cut.classes, list).toEqual([{ symbol: 'GOOG', name: 'Alphabet Inc Class C' }]);
      expect([...asideSymbolsOf(cut)].sort(), list).toEqual(['GOOG', 'GOOGL']);
    }
  });
  it('a name the classes share leaves out every class as a company, and no class is counted twice', () => {
    for (const [list, universe] of LISTS) {
      const cut = asideFromOf('ad companies other than Alphabet', { universe });
      expect(symbolsOf(cut), list).toEqual(['GOOG', 'GOOGL']);
      expect(cut.classes, list).toEqual([]);
    }
  });
  it('every row of the share class table: one class left out by its symbol leaves out the others that are on the session\'s list', () => {
    let rows = 0;
    for (const [list, universe] of LISTS) {
      for (const [, , classes] of SHARE_CLASS_NAMES) {
        const listed = classes.filter((s) => universe.has(s) && !universe.retired(s));
        for (const symbol of listed) {
          const cut = asideFromOf(`stocks other than ${symbol}`, { universe });
          // a symbol the list's reader does not read alone is a known limit ("BF-B"): nothing is left out then
          if (!cut) continue;
          rows += 1;
          expect(symbolsOf(cut), `${list}: ${symbol}`).toEqual([symbol]);
          expect(cut.classes.map((c) => c.symbol).sort(), `${list}: ${symbol}`).toEqual(listed.filter((s) => s !== symbol).sort());
        }
      }
    }
    expect(rows).toBeGreaterThanOrEqual(6);
  });
  it('a class that is not on the session\'s list, or is retired there, is not added', () => {
    const noGoog = { ...gameUniverse, has: (s) => s !== 'GOOG' && gameUniverse.has(s) };
    expect(read('Google', noGoog)).toEqual(['GOOGL']);
    const cut = asideFromOf('ad companies other than Google', { universe: noGoog });
    expect([symbolsOf(cut), cut.classes]).toEqual([['GOOGL'], []]);
    const retired = { ...gameUniverse, retired: (s) => s === 'GOOG' || gameUniverse.retired(s) };
    expect(asideFromOf('ad companies other than Google', { universe: retired }).classes).toEqual([]);
    // and the list itself, unchanged, adds it
    expect(asideFromOf('ad companies other than Google', { universe: gameUniverse }).classes.map((c) => c.symbol)).toEqual(['GOOG']);
  });
  it('McCormick\'s two classes are on the research list alone: there MKC leaves out MKC-V too, and the game list reads neither', () => {
    expect(asideFromOf('spice makers other than MKC', { universe: gameUniverse })).toBeNull();
    const cut = asideFromOf('spice makers other than MKC', { universe: RESEARCH_SESSION_UNIVERSE });
    expect([symbolsOf(cut), cut.classes.map((c) => c.symbol)]).toEqual([['MKC'], ['MKC-V']]);
  });
  it('asideSymbolsOf reads a stored block as well as the reader\'s answer, and nothing from nothing', () => {
    expect([...asideSymbolsOf({ companies: [{ symbol: 'NVDA' }], classes: [{ symbol: 'GOOG' }] })]).toEqual(['NVDA', 'GOOG']);
    expect([...asideSymbolsOf(null)]).toEqual([]);
    expect([...asideSymbolsOf({})]).toEqual([]);
  });
});

describe.each(LISTS)('the two texts that come back (%s)', (_list, universe) => {
  it('the words on the two sides of the cut never join into a company\'s name: `rest` would read one, `masked` reads none', () => {
    for (const [left, right, symbol] of [['General', 'Motors', 'GM'], ['Texas', 'Instruments', 'TXN'], ['Union', 'Pacific', 'UNP'], ['Morgan', 'Stanley', 'MS']]) {
      const sentence = `${left} aside from Nvidia, ${right} stocks`;
      const cut = asideFromOf(sentence, { universe });
      expect(symbolsOf(cut), sentence).toEqual(['NVDA']);
      // the list's reader drops every mark, so the comma in `rest` does not keep the two words apart
      expect(cut.rest, sentence).toBe(`${left}, ${right} stocks`);
      expect(read(cut.rest, universe), sentence).toEqual([symbol]);
      expect(read(cut.masked, universe), sentence).toEqual([]);
    }
  });
  it('`masked` is the sentence letter for letter outside the phrase, and inside it keeps every capital, mark and space', () => {
    const sentence = 'Chip makers besides Nvidia, AT&T or 3M that sell to phone makers';
    const cut = asideFromOf(sentence, { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'T', 'MMM']);
    expect(cut.masked).toBe('Chip makers qqqqqqq Qqqqqq, QQ&Q qq 0Q that sell to phone makers');
    const capitals = 'CHIP STOCKS OTHER THAN NVDA AND AMD';
    expect(asideFromOf(capitals, { universe }).masked).toBe('CHIP STOCKS QQQQQ QQQQ QQQQ QQQ QQQ');
    const first = 'Aside from Nvidia, which chip stocks are there?';
    expect(asideFromOf(first, { universe }).masked).toBe('Qqqqq qqqq Qqqqqq, which chip stocks are there?');
  });
  it('no listed name holds a word made of the mask letter alone, and the list\'s reader reads no masked word as a company', { timeout: 30_000 }, () => {
    expect(ASIDE_MASK_LETTER).toBe('q');
    const q = ASIDE_MASK_LETTER;
    const Q = q.toUpperCase();
    for (let n = 1; n <= 40; n += 1) {
      expect(symbolsHoldingWord(q.repeat(n), { research: true }).size, `${n} letters`).toBe(0);
      for (const word of [q.repeat(n), Q.repeat(n), `${Q}${q.repeat(n - 1)}`, `${q.repeat(n)} ${Q.repeat(n)}`, `${Q}&${Q.repeat(n)}`, `0${Q.repeat(n)}`, `${q.repeat(n)}'${q}`]) {
        expect(read(word, universe), word).toEqual([]);
        expect(read(`chip stocks ${word}, Financial firms`, universe), word).toEqual([]);
      }
    }
  });
  it.each([
    ['chip stocks (excluding NVDA, AVGO, AMD)', 'chip stocks'],
    ['chip stocks (large caps, excluding NVDA)', 'chip stocks (large caps)'],
    ['chip stocks (excluding NVDA, in the US)', 'chip stocks (in the US)'],
    ['(other than Nvidia) chip stocks', 'chip stocks'],
    ['chip stocks, aside from Nvidia, that are cheap', 'chip stocks, that are cheap'],
    ['chip stocks - excluding Nvidia', 'chip stocks'],
    ['chip stocks: other than Nvidia', 'chip stocks'],
    ['chip stocks   other  than   Nvidia   in the US', 'chip stocks in the US'],
    ['chip stocks excluding: NVDA, AMD', 'chip stocks'],
    ['chip stocks aside from NVDA, AVGO, and AMD?', 'chip stocks?'],
    ['Other than Nvidia: chip stocks', 'chip stocks'],
    ['chip stocks. Other than Nvidia. What else is there?', 'chip stocks. What else is there?'],
    ['is that all? Aside from Nvidia! What else?', 'is that all? What else?'],
    ['chip stocks! Besides Nvidia, which ones?', 'chip stocks! which ones?'],
    ['Other than Nvidia Corp. What else is there?', 'What else is there?'],
    ['chip stocks other than Nvidia Please show the rest', 'chip stocks Please show the rest'],
    // a bracket that held the phrase alone goes with it, with the mark the phrase ended on inside it
    ['Chip stocks (other than Nvidia.)', 'Chip stocks'],
    ['chip stocks (other than Nvidia,) now ok', 'chip stocks now ok'],
    ['Which chip stocks (besides Nvidia?) should I see?', 'Which chip stocks should I see?'],
    ['chip stocks (except Nvidia!) please', 'chip stocks please'],
    ['chip stocks [other than Nvidia.]', 'chip stocks'],
    ['chip stocks (other than Nvidia...)', 'chip stocks'],
    ['chip stocks (other than Nvidia Corp..)', 'chip stocks'],
    ['chip stocks (other than Nvidia) .', 'chip stocks.'],
    ['chip stocks (large, other than Nvidia.)', 'chip stocks (large)'],
    // nothing but marks left on the right: a mark that ends the sentence stays, a comma or a dash does not
    ['chip stocks excluding: NVDA, AMD,.', 'chip stocks.'],
    ['chip stocks, other than Nvidia,', 'chip stocks'],
    ['chip stocks; other than Nvidia;', 'chip stocks'],
    ['chip stocks other than Nvidia.,', 'chip stocks.'],
    ['chip stocks other than Nvidia!?', 'chip stocks!?'],
    ['chip stocks - other than Nvidia -', 'chip stocks'],
    ['chip stocks. Other than Nvidia,', 'chip stocks.'],
    // a quotation mark that closes stands right after the last word
    ['"chip stocks other than Nvidia"', '"chip stocks"'],
    ['\u201cchip stocks other than Nvidia\u201d', '\u201cchip stocks\u201d'],
    ['chip stocks other than Nvidia "the rest" is fine', 'chip stocks "the rest" is fine'],
    ['chip stocks other than Nvidia Corp. please', 'chip stocks please'],
  ])('"%s": what stays is "%s", with no stray bracket or comma and no mark twice', (sentence, rest) => {
    expect(asideFromOf(sentence, { universe }).rest).toBe(rest);
  });
  it('a sentence that is nothing but the phrase: the reader answers, and nothing is left (the route reads such a sentence as it did)', () => {
    for (const sentence of ['Other than Nvidia', 'excluding NVDA, AVGO and AMD.', '(aside from Nvidia)']) expect(asideFromOf(sentence, { universe }).rest, sentence).toBe('');
  });
  it('a long sentence is read in good time', () => {
    const long = `${'chip stocks other than the big ones, and besides that, '.repeat(40)} other than Nvidia`;
    const t0 = Date.now();
    expect(symbolsOf(asideFromOf(long, { universe }))).toEqual(['NVDA']);
    expect(Date.now() - t0).toBeLessThan(4000);
  });
});

describe.each(LISTS)('the model\'s area words (%s)', (_list, universe) => {
  const founders = asideSymbolsOf(asideFromOf('give me other semi stocks aside from NVDA, AVGO, and AMD', { universe }));
  it.each([
    ['semiconductor stocks (excluding NVDA, AVGO, AMD)', 'semiconductor stocks'],
    ['chip stocks, not Nvidia', 'chip stocks'],
    ['chip stocks without NVDA or AMD', 'chip stocks'],
    ['chip stocks, but not Nvidia or Broadcom', 'chip stocks'],
    ['semiconductor makers other than Nvidia, Broadcom and AMD', 'semiconductor makers'],
    ['Semiconductor stocks, not including Nvidia', 'Semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia Corp.)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia Corp., Broadcom Inc. and AMD)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Advanced Micro Devices, Inc.)', 'semiconductor stocks'],
    ['semiconductor stocks excluding Nvidia Corp., AMD', 'semiconductor stocks'],
    ['semiconductor stocks [excluding Nvidia Corp.]', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia (NVDA))', 'semiconductor stocks'],
    ['semiconductor stocks excluding Nvidia (NVDA), Broadcom (AVGO) and AMD', 'semiconductor stocks'],
    ['semiconductor stocks, not Nvidia (NVDA)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia [NVDA], AMD)', 'semiconductor stocks'],
    ['semiconductor stocks (excluding Nvidia Corporation (NVDA), Broadcom Inc. (AVGO), and Advanced Micro Devices, Inc. (AMD))', 'semiconductor stocks'],
    ['chip stocks (other than Nvidia.)', 'chip stocks'],
    ['chip stocks (excluding Nvidia and AMD.)', 'chip stocks'],
    ['chip stocks (excluding Nvidia, AMD.)', 'chip stocks'],
    ['chip stocks (not Nvidia.)', 'chip stocks'],
    ['chip stocks (without Nvidia!)', 'chip stocks'],
    ['chip stocks, excluding Nvidia,', 'chip stocks'],
  ])('"%s" becomes "%s"', (area, rest) => {
    expect(areaWithoutOf(area, founders, { universe })).toBe(rest);
  });
  it.each(['chip stocks beyond Nvidia', 'ex-NVDA chip stocks', 'non-Nvidia chip makers', 'Intel and other chip stocks', 'chip stocks beyond Nvidia and Intel', 'semiconductor stocks'])('"%s" holds no phrase, so it comes back as written', (area) => {
    expect(areaWithoutOf(area, founders, { universe })).toBe(area);
  });
  it('a company form the list does not give the company: the phrase does not count, and the words come back as written, with no stray piece', () => {
    for (const area of ['semiconductor stocks excluding Nvidia, Inc.', 'semiconductor stocks (not Nvidia Co., Ltd.)', 'semiconductor stocks excluding Nvidia Inc']) expect(areaWithoutOf(area, founders, { universe }), area).toBe(area);
  });
  it('known limits of the cut, as the page\'s letter leaves them: a clause the cut ends, a word in brackets beside the name', () => {
    expect(areaWithoutOf('semiconductor stocks that are not Nvidia', founders, { universe })).toBe('semiconductor stocks that are');
    expect(areaWithoutOf('semiconductor stocks (excluding Nvidia, etc.)', founders, { universe })).toBe('semiconductor stocks (etc.)');
  });
  it('"other than Nvidia" alone: nothing is left', () => {
    expect(areaWithoutOf('other than Nvidia', founders, { universe })).toBe('');
    expect(areaWithoutOf('not Nvidia', founders, { universe })).toBe('');
  });
  it('a phrase that leaves out a company the player did not leave out is not cut, with one such company among others too', () => {
    for (const area of ['chip stocks other than Intel', 'semiconductor stocks excluding Nvidia, Broadcom, AMD and Intel', 'chip stocks, not Intel', 'chip stocks without Nvidia or Intel']) {
      expect(areaWithoutOf(area, founders, { universe }), area).toBe(area);
    }
  });
  it('"not" and "without" are phrases only when the player\'s left-out companies are handed in', () => {
    expect(asideFromOf('chip stocks, not Nvidia', { universe })).toBeNull();
    expect(asideFromOf('chip stocks without Nvidia', { universe })).toBeNull();
    expect(asideFromOf('chip stocks, not Nvidia', { universe, among: founders }).rest).toBe('chip stocks');
    // a word that only holds "not" is no phrase: "notable", "cannot"
    expect(areaWithoutOf('notable Nvidia rivals', founders, { universe })).toBe('notable Nvidia rivals');
  });
  it('the other share class of a company the player left out may be cut from the area words too', () => {
    const google = asideSymbolsOf(asideFromOf('ad companies other than Google', { universe }));
    expect(areaWithoutOf('ad companies other than Alphabet', google, { universe })).toBe('ad companies');
    expect(areaWithoutOf('ad companies (excluding GOOG and GOOGL)', google, { universe })).toBe('ad companies');
  });
});
