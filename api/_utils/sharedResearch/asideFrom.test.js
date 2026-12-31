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
  asideFromOf, areaWithoutOf, asideSymbolsOf, ASIDE_PHRASES, ASIDE_AREA_PHRASES, ASIDE_JOINING_WORDS, ASIDE_FOLLOWING_WORDS, ASIDE_STOCK_WORDS, ASIDE_MASK_LETTER, ASIDE_NO_WORDS, ASIDE_NT_VERBS,
} from './asideFrom.js';

const LISTS = [['the game list', gameUniverse], ['the research list', RESEARCH_SESSION_UNIVERSE]];
const symbolsOf = (cut) => (cut ? cut.companies.map((c) => c.symbol) : null);
const read = (text, universe) => companiesNamedBy(text, { universe }).map((n) => n.symbol);
/** The following words that may follow on their own: every one but "and" and "or" (the plan thread's rule of 30 Dec 2026). */
const FOLLOW_ALONE = ASIDE_FOLLOWING_WORDS.filter((w) => !ASIDE_JOINING_WORDS.includes(w));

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
    // thirteen of them may follow on their own; "and" and "or" only before another phrase or one of the thirteen
    expect(FOLLOW_ALONE).toEqual(['that', 'which', 'who', 'what', 'with', 'in', 'on', 'for', 'from', 'to', 'now', 'today', 'please']);
  });
  it('the build\'s own lists: the words that say no, and the verbs n\'t joins (the page has no word on either)', () => {
    expect(ASIDE_NO_WORDS).toEqual(['no', 'not', 'never', 'none', 'nothing', 'nobody', 'nowhere', 'noone', 'no-one', 'neither', 'nor', 'without', 'cannot']);
    expect(ASIDE_NT_VERBS).toEqual(['do', 'does', 'did', 'is', 'are', 'was', 'were', 'ca', 'wo', 'would', 'could', 'should', 'have', 'has', 'had', 'ai', 'must', 'need', 'might', 'sha', 'dare', 'ought']);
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
    const cut = asideFromOf('chip stocks other than Nvidia; banks except JPMorgan, excluding Nvidia', { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'JPM']);
    expect(cut.rest).toBe('chip stocks; banks');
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
    const cut = asideFromOf('chip stocks other than Nvidia, AMD that make graphics chips', { universe });
    expect(symbolsOf(cut)).toEqual(['NVDA', 'AMD']);
    expect(cut.rest).toBe('chip stocks that make graphics chips');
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
  it.each(FOLLOW_ALONE)('"%s" after the name: the phrase counts', (word) => {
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
    // "and" goes on with a word nobody read as a company: the phrase does not count (the plan thread's rule of 30 Dec 2026)
    expect(asideFromOf('chip stocks other than Nvidia and friends', { universe })).toBeNull();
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
    // an en dash, or a hyphen of another kind, ties the next word on as a hyphen does
    'chip stocks other than Apple Inc.\u2013linked names', 'chip stocks other than Apple Inc.\u2012linked names', 'chip stocks other than Apple Inc.\u2010linked names',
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
  it('an apostrophe after a name that ends in "s" is the name\'s own: before another word the phrase does not count', () => {
    for (const [sentence, symbol] of [['chips other than Starbucks\' suppliers', 'SBUX'], ['stocks other than General Motors\' suppliers', 'GM'], ['stocks \'other than Starbucks\' suppliers', 'SBUX']]) {
      expect(read(sentence, universe), sentence).toEqual([symbol]);
      expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
    }
    expect(symbolsOf(asideFromOf('chips other than Starbucks\'', { universe }))).toEqual(['SBUX']);
  });
  it('single quotation marks around a phrase whose last word is not the name itself: the sentence stays as it is (a limit)', () => {
    for (const sentence of ['chips \'other than Nvidia stock\' and banks', 'chips \'other than Nvidia (NVDA)\' and banks', 'chips \'other than Nvidia Corp.\' and banks']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
    // in double quotation marks the same phrases count
    for (const sentence of ['chips "other than Nvidia stock" and banks', 'chips "other than Nvidia (NVDA)" and banks', 'chips "other than Nvidia Corp." and banks']) expect(asideFromOf(sentence, { universe })?.rest, sentence).toBe('chips and banks');
  });
  it('an em dash and two hyphens tie no word on: they are a mark, with a space or with none (review round 3, ASD3-5)', () => {
    for (const [sentence, rest] of [['chips besides Nvidia\u2014which ones?', 'chips \u2014which ones?'], ['chips besides Nvidia\u2014any ideas?', 'chips \u2014any ideas?'], ['chips besides Nvidia--any ideas?', 'chips --any ideas?'],
      ['chips besides Nvidia \u2014 any ideas?', 'chips \u2014 any ideas?'], ['chip stocks other than Apple Inc.\u2014linked names', 'chip stocks \u2014linked names'],
      ['chip stocks other than Nvidia (NVDA)\u2014the rest is fine', 'chip stocks \u2014the rest is fine']]) {
      expect(asideFromOf(sentence, { universe })?.rest, sentence).toBe(rest);
    }
    // an en dash or a hyphen with no space ties the word on: "Nvidia-which" is one word, and no name
    for (const sentence of ['chips besides Nvidia\u2013which ones?', 'chips besides Nvidia-which ones?']) expect(asideFromOf(sentence, { universe }), sentence).toBeNull();
    // a second company behind the dash is still read in what the names test sees
    const cut = asideFromOf('chips other than Nvidia\u2014AMD is fine', { universe });
    expect([symbolsOf(cut), read(cut.masked, universe)]).toEqual([['NVDA'], ['AMD']]);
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
    // review round 3 (ASD3-1): the other words that say no, every verb n't joins typed with no apostrophe, and the other signs typed for one
    'nowhere', 'noone', 'no-one', 'wouldnt', 'couldnt', 'shouldnt', 'havent', 'hasnt', 'hadnt', 'aint', 'mustnt', 'neednt', 'mightnt', 'shant', 'darent', 'oughtnt', 'Wouldnt', 'AINT',
    'don\u2018t', 'don\u201at', 'don\u02bct', 'don\x60t', 'don\u00b4t', 'don\u2032t', 'don\uff07t', 'wouldn\'t', 'haven\u2019t', 'ain\'t', 'nobody\'s', 'nobody\u2019s',
  ])('"%s" alone in the phrase\'s clause is a word that says no', (word) => {
    expect(asideFromOf(`chip stocks, ${word} those other than Nvidia`, { universe })).toBeNull();
    // the same clause without it: the phrase counts
    expect(asideFromOf('chip stocks, those other than Nvidia', { universe }).rest).toBe('chip stocks, those');
  });
  it.each([
    ['a "$"', 'no $5 stocks other than Nvidia'], ['a hyphen inside a word', 'never the so-called leaders other than Nvidia'], ['a digit', 'no 5G stocks other than Nvidia'],
    ['an "&"', 'no R&D heavy stocks other than Nvidia'], ['an apostrophe', 'no one\'s favourites other than Nvidia'], ['a curly apostrophe', 'no one\u2019s favourites other than Nvidia'],
    // review round 3 (ASD3-2, ASD3V-1): a period that is a word's own, the other signs inside a word, an aside that opened and closed
    ['the periods of an abbreviation', 'no U.S. chip stocks except Nvidia'], ['an abbreviation at the end of the clause', 'nothing in the U.S. besides Nvidia'], ['two capitals with periods', 'not in the S.F. area except Nvidia'],
    ['a short form with a period', 'don\'t show me anything from St. Louis besides Nvidia'], ['a period in a number', 'no 5.5 rated chips except Nvidia'], ['a version number', 'no Web 3.0 chips except Nvidia'],
    ['"e.g."', 'no e.g. memory chips except Nvidia'], ['a longer short form before a small letter', 'no approx. comparable chips besides Nvidia'], ['a period before a small letter', 'i dont own chip stocks. anything other than nvidia'],
    ['a period after capitals', 'I don\'t like GPUs. Chips other than Nvidia'], ['a slash', 'no chip stocks w/ fabs except Nvidia'], ['a slash between digits', 'no 24/7 chip hype stocks except Nvidia'],
    ['a slash between letters', 'nothing in chips at this P/E besides Nvidia'], ['an "@"', 'I don\'t want any chips @ these prices except Nvidia'], ['an underscore', 'no large_cap chips except Nvidia'],
    ['a "%"', 'no 50% growers other than Nvidia'], ['a "+"', 'no A+ rated chips other than Nvidia'], ['an aside in round brackets', 'I don\'t want any (large) chip stocks except Nvidia'],
    ['an aside in square brackets', 'I don\'t want any [large] chip stocks except Nvidia'], ['an aside in double quotation marks', 'not one "pure play" chip stock except Nvidia'],
    ['an aside in curly quotation marks', 'not one \u201cpure play\u201d chip stock except Nvidia'], ['an opening single quotation mark', '\'no chip stocks other than Nvidia\''], ['an opening double quotation mark', '"no chip stocks other than Nvidia"'],
    ['a short company form before a capital', 'no chips from Acme Inc. Banks other than JPMorgan'], ['an aside in curly brackets', 'I don\'t want any {large} chip stocks except Nvidia'],
    ['an aside in angle quotation marks', 'not one \u00abpure play\u00bb chip stock except Nvidia'], ['an opening double quotation mark inside the clause', 'no "chip stocks other than Nvidia"'],
  ])('%s does not end the clause: "%s" stays as it is', (_what, sentence) => {
    expect(asideFromOf(sentence, { universe })).toBeNull();
  });
  it('a word that only ends in "nt" is none: with no apostrophe, only the verbs n\'t joins say no', () => {
    for (const [sentence, rest] of [['the plant and paint and saint and count stocks other than Nvidia', 'the plant and paint and saint and count stocks'], ['chip stocks, want those other than Nvidia', 'chip stocks, want those'],
      ['chip stocks, hunt those other than Nvidia', 'chip stocks, hunt those'], ['chip stocks, giant mint those other than Nvidia', 'chip stocks, giant mint those'], ['all-or-nothing chip stocks other than Nvidia', 'all-or-nothing chip stocks']]) {
      expect(asideFromOf(sentence, { universe })?.rest, sentence).toBe(rest);
    }
  });
  it('a mark that ends a clause: a line break too, and what stays is on one line', () => {
    const cut = asideFromOf('no banks\nchip stocks other than Nvidia', { universe });
    expect([symbolsOf(cut), cut.rest]).toEqual([['NVDA'], 'no banks chip stocks']);
    expect(asideFromOf('no banks\r\nchip stocks other than Nvidia', { universe }).rest).toBe('no banks chip stocks');
  });
  it.each([
    'no chip stocks, except Nvidia', 'no chip stocks (other than Nvidia)', 'nothing \u2014 other than Nvidia', 'no chip stocks - besides Nvidia', 'no chip stocks -- except Nvidia', 'I don\'t want chip stocks: other than Nvidia',
    'no chip stocks; excluding Nvidia', 'chip stocks that aren\'t banks, other than Nvidia', 'no chip stocks [besides Nvidia]', 'I don\'t own chip stocks, not counting Nvidia',
    'no chip stocks {besides Nvidia}', 'no chip stocks \u2013 besides Nvidia',
  ])('a mark right before the phrase only sets the phrase off, and the clause before it is the phrase\'s own: "%s" stays as it is (review round 3)', (sentence) => {
    expect(read(sentence, universe)).toContain('NVDA');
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
    ['chip stocks that aren\'t banks, and semis other than Nvidia', ['NVDA'], 'chip stocks that aren\'t banks, and semis'],
    // review round 3: a period before a capital, a colon, a dash, a question mark, and an aside that holds the word that says no
    ['I don\'t like banks. Other than Nvidia, which chips are good?', ['NVDA'], 'I don\'t like banks. which chips are good?'],
    ['I don\'t like the big names. Show me semis other than NVDA, AVGO and AMD', ['NVDA', 'AVGO', 'AMD'], 'I don\'t like the big names. Show me semis'],
    ['no banks: chip stocks other than Nvidia', ['NVDA'], 'no banks: chip stocks'],
    ['not banks \u2014 chip stocks other than Nvidia', ['NVDA'], 'not banks \u2014 chip stocks'],
    ['not banks - chip stocks other than Nvidia', ['NVDA'], 'not banks - chip stocks'],
    ['not banks -- chip stocks other than Nvidia', ['NVDA'], 'not banks -- chip stocks'],
    ['Nothing new? Chip stocks other than Nvidia', ['NVDA'], 'Nothing new? Chip stocks'],
    ['chip stocks (not banks) other than Nvidia', ['NVDA'], 'chip stocks (not banks)'],
    ['chip stocks \u201cnot banks\u201d other than Nvidia', ['NVDA'], 'chip stocks \u201cnot banks\u201d'],
    ['No way! Chip stocks other than Nvidia', ['NVDA'], 'No way! Chip stocks'],
    ['not banks \u2013 chip stocks other than Nvidia', ['NVDA'], 'not banks \u2013 chip stocks'],
    ['chip stocks "not banks" other than Nvidia', ['NVDA'], 'chip stocks "not banks"'],
    ['chip stocks \u00abnot banks\u00bb other than Nvidia', ['NVDA'], 'chip stocks \u00abnot banks\u00bb'],
    ['chip stocks [not banks] other than Nvidia', ['NVDA'], 'chip stocks [not banks]'],
    ['chip stocks {not banks} other than Nvidia', ['NVDA'], 'chip stocks {not banks}'],
    ['nothing in banks [chip stocks other than Nvidia]', ['NVDA'], 'nothing in banks [chip stocks]'],
    ['nothing in banks {chip stocks other than Nvidia}', ['NVDA'], 'nothing in banks {chip stocks}'],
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
    // a word of the sentence's own between the two phrases stays, with what stands before it (behind a mark; with
    // nothing but "and" before it the first phrase no longer counts: the plan thread's rule of 30 Dec 2026)
    ['chip stocks other than Nvidia; banks other than JPMorgan', ['NVDA', 'JPM'], 'chip stocks; banks'],
    ['chip stocks other than Nvidia - and then other than AMD', ['NVDA', 'AMD'], 'chip stocks - and then'],
    // review round 3 (ASD3-3): "and/or", and two phrases that each stood in brackets
    ['chips besides Nvidia and/or besides AMD', ['NVDA', 'AMD'], 'chips'],
    ['chips (besides Nvidia) and (besides AMD)', ['NVDA', 'AMD'], 'chips'],
    ['chips (besides Nvidia), and (besides AMD)', ['NVDA', 'AMD'], 'chips'],
    ['chips [besides Nvidia] or [besides AMD] please', ['NVDA', 'AMD'], 'chips please'],
    // read again by the builder: the joining word is a cut of its own, so the brackets or quotation marks around each
    // phrase go with their own phrase, around one phrase alone or of two kinds
    ['chips besides Nvidia and (besides AMD)', ['NVDA', 'AMD'], 'chips'],
    ['chips (besides Nvidia) and besides AMD', ['NVDA', 'AMD'], 'chips'],
    ['chips (besides Nvidia) or [besides AMD]', ['NVDA', 'AMD'], 'chips'],
    ['chips besides Nvidia, and (besides AMD) please', ['NVDA', 'AMD'], 'chips please'],
    ['chips (besides Nvidia), or besides AMD please', ['NVDA', 'AMD'], 'chips please'],
    ['chips (besides Nvidia) and (besides AMD) too', ['NVDA', 'AMD'], 'chips too'],
    ['chips (besides Nvidia) and/or (besides AMD)', ['NVDA', 'AMD'], 'chips'],
    ['chips (besides Nvidia) AND (besides AMD)', ['NVDA', 'AMD'], 'chips'],
    ['chips {besides Nvidia} and {besides AMD}', ['NVDA', 'AMD'], 'chips'],
    ['chips "other than Nvidia" and "besides AMD"', ['NVDA', 'AMD'], 'chips'],
    ['chips "other than Nvidia" and "besides AMD" too', ['NVDA', 'AMD'], 'chips too'],
    ['chips \u201cother than Nvidia\u201d and \u201cbesides AMD\u201d', ['NVDA', 'AMD'], 'chips'],
    ['chips \'other than Nvidia\' or \'besides AMD\'', ['NVDA', 'AMD'], 'chips'],
    ['chips \u2018other than Nvidia\u2019 or \u2018besides AMD\u2019', ['NVDA', 'AMD'], 'chips'],
    ['chips \u00abother than Nvidia\u00bb and \u00abbesides AMD\u00bb', ['NVDA', 'AMD'], 'chips'],
    ['and (other than Nvidia) chips', ['NVDA'], 'chips'],
    ['(besides Nvidia) and (besides AMD) chips', ['NVDA', 'AMD'], 'chips'],
    // more than a joining word between two phrases in brackets: each is cut alone, and the words stay
    ['chips (besides Nvidia) and then (besides AMD)', ['NVDA', 'AMD'], 'chips and then'],
    // a joining word right before a lone phrase is the sentence's own, and stays (a limit)
    ['software and besides Nvidia', ['NVDA'], 'software and'],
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
    expect(asideFromOf('chip stocks not including banks, other than Nvidia', { universe })).toBeNull();
    expect(asideFromOf('chip stocks not including banks; semis other than Nvidia', { universe }).rest).toBe('chip stocks not including banks; semis');
    // "excluding" is no word that may follow a name, so the first phrase does not count, and its "not" stops the second
    expect(asideFromOf('chip stocks but not Nvidia excluding AMD', { universe })).toBeNull();
    // two phrases that count with no mark between them: the first one's "not" is cut with it, and does not stop the second
    const both = asideFromOf('chip stocks but not Nvidia and excluding AMD', { universe });
    expect([symbolsOf(both), both.rest]).toEqual([['NVDA', 'AMD'], 'chip stocks']);
    // and one word that says no between two phrases stops the second alone
    const first = asideFromOf('chip stocks other than Nvidia; nothing besides AMD', { universe });
    expect([symbolsOf(first), first.rest]).toEqual([['NVDA'], 'chip stocks; nothing besides AMD']);
  });
  it('in the area words too, where "not" is itself a phrase: "not Nvidia" is cut, "not excluding Nvidia" stays as written', () => {
    const left = new Set(['NVDA', 'AMD']);
    expect(areaWithoutOf('chip stocks, not Nvidia', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks, not Nvidia, not AMD', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks without Nvidia, excluding AMD', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks, not excluding Nvidia', left, { universe })).toBe('chip stocks, not excluding Nvidia');
    // review round 3 (ASD3-4, ASD3-8): no opener is left with nothing in it
    expect(areaWithoutOf('chip stocks (other than Nvidia', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks (not Nvidia', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks "excluding Nvidia"', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks \u201cexcluding Nvidia and AMD\u201d', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks (ex. the leaders, not Nvidia)', left, { universe })).toBe('chip stocks (ex. the leaders)');
    expect(areaWithoutOf('chip stocks excluding Nvidia and (excluding AMD)', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks (not Nvidia) and (not AMD)', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks, not Nvidia and/or not AMD', left, { universe })).toBe('chip stocks');
    expect(areaWithoutOf('chip stocks (not Nvidia) or [not AMD] with fabs', left, { universe })).toBe('chip stocks with fabs');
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
      // five words after the comma: a short run that begins with a capital there would be a name nobody read
      const sentence = `${left} aside from Nvidia, ${right} stocks are what I mean`;
      const cut = asideFromOf(sentence, { universe });
      expect(symbolsOf(cut), sentence).toEqual(['NVDA']);
      // the list's reader drops every mark, so the comma in `rest` does not keep the two words apart
      expect(cut.rest, sentence).toBe(`${left}, ${right} stocks are what I mean`);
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
    // review round 3 (ASD3-4): quotation marks that held the phrase alone go with it, and no mark stands after one that opens
    ['chip stocks "other than Nvidia"', 'chip stocks'],
    ['chip stocks \u201cother than Nvidia\u201d', 'chip stocks'],
    ['chip stocks \'other than Nvidia\'', 'chip stocks'],
    ['chip stocks \u2018other than Nvidia\u2019', 'chip stocks'],
    ['chip stocks ("other than Nvidia")', 'chip stocks'],
    ['the \u201cbesides Nvidia, chips\u201d list', 'the \u201cchips\u201d list'],
    ['the "besides Nvidia, chips" list', 'the "chips" list'],
    ['"Besides Nvidia, what chips are there?" I asked', '"what chips are there?" I asked'],
    ['Lowe\'s rivals, other than Home Depot', 'Lowe\'s rivals'],
    ['chip stocks \u00abother than Nvidia\u00bb', 'chip stocks'],
    // a quotation mark that closed before the phrase, and an apostrophe that ends a word, open nothing
    ['the "leaders" other than Nvidia', 'the "leaders"'],
    ['the leaders\' other than Nvidia', 'the leaders\''],
    // read again by the builder: a mark the phrase ended on goes with its quotation marks, as with its bracket
    ['chips, "other than Nvidia," he said', 'chips he said'],
    ['chips \u201cother than Nvidia,\u201d he said', 'chips he said'],
    ['chips (other than Nvidia;) he said', 'chips he said'],
    ['I like chips \u2014 "other than Nvidia" \u2014 a lot', 'I like chips \u2014 a lot'],
    // a single quotation mark that opened before the phrase closes after the last name: it is the sentence's mark
    ['chips \'other than Nvidia\' for banks', 'chips for banks'],
    ['chips \u2018other than Nvidia\u2019 for banks', 'chips for banks'],
    ['chips \' other than Nvidia\' for banks', 'chips for banks'],
    ['chips \'other than Nvidia\'s\' for banks', 'chips for banks'],
    ['chips (\'other than Nvidia\')', 'chips'],
    ['what about \'other than Nvidia\'?', 'what about?'],
    ['\'other than Nvidia\' for banks', 'for banks'],
    ['chips "other than Nvidia." Banks too', 'chips Banks too'],
    // with none opened before the phrase, an apostrophe after the last name is the name's own, as it was
    ['chips other than Nvidia\' for banks', 'chips for banks'],
    ['the leaders\' other than Nvidia\' for banks', 'the leaders\' for banks'],
    ['the \'90s chip stocks other than Nvidia', 'the \'90s chip stocks'],
    ['rock \'n\' roll stocks other than Nvidia', 'rock \'n\' roll stocks'],
    // an opener that never closed goes where nothing but marks follows; with words after it, it is the sentence's own
    ['chips (other than Nvidia.', 'chips.'],
    ['chips (\u201cother than Nvidia', 'chips'],
    ['chips (other than Nvidia, with more)', 'chips (with more)'],
    ['chips "other than Nvidia, with more"', 'chips "with more"'],
    // review round 3 (ASD3-8): a bracket or a quotation mark that opened for the phrase alone and never closed goes with it
    ['chips (other than Nvidia', 'chips'],
    ['chips [other than Nvidia', 'chips'],
    ['chips "other than Nvidia', 'chips'],
    ['chips (large, other than Nvidia', 'chips (large'],
    // a closing bracket the sentence never opened was the sentence's own, and stays (a limit)
    ['chips, other than Nvidia)', 'chips)'],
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

// Review round 4 (ASD4-1 to ASD4-7).
describe.each(LISTS)('review round 4: a hyphen beside a word that says no, what sets the phrase off, a hyphen after the name, the marks at the seam (%s)', (_list, universe) => {
  /** The companies left out and what stays, or null; the masked text keeps the sentence's length. */
  const cutOf = (sentence) => {
    const cut = asideFromOf(sentence, { universe });
    if (cut) expect(cut.masked.length, sentence).toBe(sentence.length);
    return cut ? [symbolsOf(cut), cut.rest] : null;
  };

  // ASD4-1: a hyphen beside a word that says no
  it.each(ASIDE_NO_WORDS)('"%s" says no with a hyphen or two beside it, before it or after it', (word) => {
    for (const sentence of [`${word}--except Nvidia`, `${word}- except Nvidia`, `${word}-except Nvidia`, `chips -${word} except Nvidia`, `chips --${word}-- except Nvidia`, `${word}---except Nvidia`, `${word}\u2010except Nvidia`]) {
      expect(cutOf(sentence), sentence).toBeNull();
    }
  });
  it.each([
    'I want nothing--except Nvidia', 'nothing--other than Nvidia', 'I want no--except Nvidia', 'Chips? None--except Nvidia', 'don\'t--except Nvidia', 'never-- besides Nvidia', 'not--apart from Nvidia',
    'not--excluding Nvidia', 'nothing- except Nvidia', 'never- except Nvidia', 'I want none- other than Nvidia', 'I want nothing-except Nvidia', 'chips -not excluding Nvidia', 'chips--not excluding Nvidia',
    'chips -nothing except Nvidia', 'chips -no chip stocks except Nvidia', 'I want -nothing- except Nvidia', 'I want nothing---except Nvidia', 'dont--except Nvidia', 'wouldnt-- besides Nvidia',
    'cannot--except Nvidia', 'nothing--, except Nvidia', 'I want nothing-- but not Nvidia', 'no- brainer stocks other than Nvidia', 'chips, nothing\u2010except Nvidia',
  ])('"%s": the word says no, and the sentence stays as it is', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  it.each([
    ['no-brainer chip stocks other than Nvidia', 'no-brainer chip stocks'], ['know-nothing stocks other than Nvidia', 'know-nothing stocks'], ['yes-no stocks other than Nvidia', 'yes-no stocks'],
    ['Nothing-special chip stocks other than Nvidia', 'Nothing-special chip stocks'], ['all-or-nothing chip stocks other than Nvidia', 'all-or-nothing chip stocks'],
    ['non-US notable piano makers other than Nvidia', 'non-US notable piano makers'], ['no\u2010brainer chip stocks other than Nvidia', 'no\u2010brainer chip stocks'],
    ['no\u2011brainer chip stocks other than Nvidia', 'no\u2011brainer chip stocks'], ['know\u2010nothing stocks other than Nvidia', 'know\u2010nothing stocks'],
    ['know\u2011nothing stocks other than Nvidia', 'know\u2011nothing stocks'],
  ])('"%s": a hyphen with a letter on its other side makes the word part of another, and the phrase counts', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  it('any word that ends in n\'t says no, a verb the list does not hold too: the list is for the forms typed with no apostrophe', () => {
    for (const sentence of ['I mayn\'t want anything other than Nvidia', 'I amn\'t after anything other than Nvidia', 'chip stocks, usedn\'t those other than Nvidia']) expect(cutOf(sentence), sentence).toBeNull();
    expect(cutOf('chip stocks, maynt those other than Nvidia')).toEqual([['NVDA'], 'chip stocks, maynt those']);
  });

  // ASD4-2: what stands right before the phrase
  it.each([
    'no chip stocks, "except Nvidia"', 'no chip stocks, \'except Nvidia\'', 'no chip stocks - "except Nvidia"', 'I don\'t want chips, \u201cexcept Nvidia\u201d', 'no chip stocks ("except Nvidia")',
    'no chip stocks, ("except Nvidia")', 'no chip stocks \u00abexcept Nvidia\u00bb', 'nothing; "other than Nvidia"', 'no chip stocks: "except Nvidia"', 'no chip stocks, *except Nvidia*', 'no chip stocks, _except Nvidia_',
    'no chip stocks, ...except Nvidia', 'no chip stocks, \u2026except Nvidia', 'no chip stocks, \u2022 except Nvidia', 'no chip stocks, ~ except Nvidia', 'no chip stocks, / except Nvidia', 'no chip stocks,\nexcept Nvidia',
    'no chip stocks) except Nvidia', 'no chip stocks,) except Nvidia', 'no chip stocks,\u201d other than Nvidia', 'no chip stocks... except Nvidia', 'no chip stocks, \u00abexcept Nvidia\u00bb',
  ])('"%s": whatever sign stands right before the phrase only sets it off, and the word that says no still stops it', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  it.each([
    'no chip stocks, but except Nvidia', 'no chip stocks, but not including Nvidia', 'no chip stocks, but aside from Nvidia', 'I don\'t want any, but other than Nvidia',
  ])('"%s": the "but" that goes with the phrase is no part of the clause before it', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  it.each([
    ['chip stocks, but not including Nvidia', 'chip stocks'], ['I like chips but not Nvidia', 'I like chips'], ['I don\'t like banks, so chips but not Nvidia', 'I don\'t like banks, so chips'],
    ['I want no banks. But not including Nvidia, which chip stocks?', 'I want no banks. which chip stocks?'], ['not banks, but chips other than Nvidia', 'not banks, but chips'],
  ])('"%s" keeps its phrase with a "but" before it: "%s" stays', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  it.each([
    ['I want no banks. Other than Nvidia, which chip stocks?', 'I want no banks. which chip stocks?'], ['I want no banks! other than Nvidia, which chip stocks?', 'I want no banks! which chip stocks?'],
    ['Why no banks? Other than Nvidia, which chip stocks?', 'Why no banks? which chip stocks?'], ['I want no banks.\nOther than Nvidia, which chip stocks?', 'I want no banks. which chip stocks?'],
    ['no banks!! (other than Nvidia) chips', 'no banks!! chips'],
  ])('"%s": a period, a question mark or an exclamation mark right before the phrase still ends the clause', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  it.each([
    ['no chip stocks, and except Nvidia', 'no chip stocks, and'], ['nothing-- at all except Nvidia', 'nothing-- at all'], ['no chip stocks, even except Nvidia', 'no chip stocks, even'],
  ])('a known limit, "%s": with a word between the mark and the phrase the mark ends the clause', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  // ASD4-7: the cost of the build's own rule, and a capital that does not follow the period at once
  it.each([
    'stocks with no debt besides Apple', 'chip stocks with no China exposure except Nvidia', 'software that doesn\'t sell to China other than Microsoft', 'I want no banks. "Other than Nvidia", which chip stocks?',
  ])('a known limit, "%s": a word that says no to something else in the clause keeps the sentence as it is', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });

  // ASD4-3: a joining word between two phrases, after a mark
  it.each([
    ['chips except Nvidia; and except AMD', 'chips'], ['chips except Nvidia. And except AMD', 'chips.'], ['chips except Nvidia - and except AMD', 'chips'], ['chips except Nvidia; or besides AMD', 'chips'],
    ['chips except Nvidia \u2014 and except AMD', 'chips'], ['chips except Nvidia? Or except AMD?', 'chips?'], ['chips except Nvidia: and except AMD', 'chips'], ['chips except Nvidia... and except AMD', 'chips...'],
    ['chips except Nvidia - or - except AMD', 'chips'], ['chips except Nvidia and - except AMD', 'chips'], ['chips (except Nvidia); and (except AMD)', 'chips'],
    ['chips except Nvidia: and/or except AMD please', 'chips please'], ['chips except Nvidia Corp. And except AMD', 'chips'], ['chips except Nvidia! and except AMD', 'chips!'],
    ['chips except Nvidia \u2013 and except AMD', 'chips'], ['chips except Nvidia and \u2013 except AMD', 'chips'], ['chips except Nvidia and \u2014 except AMD', 'chips'],
  ])('"%s": the joining word between two phrases goes with them after any mark, and "%s" stays', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA', 'AMD'], rest]);
  });
  it('a joining word alone before the first phrase goes with a dash after it; one before a lone later phrase stays (a known limit)', () => {
    expect(cutOf('And - other than Nvidia, which chips?')).toEqual([['NVDA'], 'which chips?']);
    expect(cutOf('chips except Nvidia. And banks except JPMorgan')).toEqual([['NVDA', 'JPM'], 'chips. And banks']);
  });

  // ASD4-4: single quotation marks around more than the phrase
  it.each([
    ['\'chip stocks other than Nvidia\'', '\'chip stocks\''], ['\u2018chip stocks other than Nvidia\u2019', '\u2018chip stocks\u2019'], ['"chip stocks other than Nvidia"', '"chip stocks"'],
    ['(\'chip stocks other than Nvidia\')', '(\'chip stocks\')'], ['I said \'chips other than Nvidia\' for now', 'I said \'chips\' for now'], ['\'chip stocks other than Nvidia.\'', '\'chip stocks\''],
    ['\'AI chips other than Nvidia\'s\'', '\'AI chips\''], ['chip stocks \'other than Nvidia\'', 'chip stocks'], ['the \'90s chip stocks other than Nvidia\'', 'the \'90s chip stocks\''],
    // an apostrophe inside a word closes nothing
    ['\'the market\'s chips other than Nvidia\'', '\'the market\'s chips\''],
    // one that closed: the mark after the name goes with the name
    ['the \'90s\' chips other than Nvidia\'', 'the \'90s\' chips'], ['\u2018chips\u2019 other than Nvidia\u2019', '\u2018chips\u2019'],
    // the last one that opened decides
    ['the \'90s\' and \'chips other than Nvidia\' please', 'the \'90s\' and \'chips\' please'],
    // no single quotation mark stands open here, so the one after the name goes with the name
    ['rock \'n\' roll stocks other than Nvidia\'', 'rock \'n\' roll stocks'], ['the leaders\' other than Nvidia\' for banks', 'the leaders\' for banks'], ['\'chips\' other than Nvidia\'', '\'chips\''],
  ])('"%s": a single quotation mark that stands open closes after the last name, and "%s" stays', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  it('the same with two names and with a name that ends on an s; a word after the name still decides', () => {
    expect(cutOf('\'chips other than Nvidia and AMD\' please')).toEqual([['NVDA', 'AMD'], '\'chips\' please']);
    expect(cutOf('\'chips other than Starbucks\' for banks')).toEqual([['SBUX'], '\'chips\' for banks']);
    expect(cutOf('chips other than Starbucks\' for banks')).toEqual([['SBUX'], 'chips for banks']);
    for (const sentence of ['chips other than Starbucks\' suppliers', '\'chips other than Starbucks\' suppliers', '\'chip stocks other than Nvidia stock\'']) expect(cutOf(sentence), sentence).toBeNull();
  });

  // ASD4-5: the marks at the seam
  it.each([
    ['Other than Nvidia! Which chip stocks?', 'Which chip stocks?'], ['Aside from Nvidia? Any chip stocks', 'Any chip stocks'], ['Other than Nvidia?? Really, chips', 'Really, chips'],
    ['Which U.S. chip stocks in the U.S. besides Nvidia?', 'Which U.S. chip stocks in the U.S.?'], ['chips made in the U.S. besides Nvidia!', 'chips made in the U.S.!'],
    ['chip stocks e.g. other than Nvidia!', 'chip stocks e.g.!'], ['chip stocks... other than Nvidia?', 'chip stocks...?'], ['chips (other than Nvidia? or what)', 'chips (or what)'],
    ['I like it. Other than Nvidia? What else', 'I like it. What else'], ['chips. Other than Nvidia!', 'chips.'], ['chip stocks other than Nvidia!?', 'chip stocks!?'],
    ['I like it. Chips are fine. Other than Nvidia? What else', 'I like it. Chips are fine. What else'], ['chips at 5.5. Other than Nvidia?', 'chips at 5.5.'],
    ['chips in the U.S.A. other than Nvidia?', 'chips in the U.S.A.?'], ['chips (U.S.) other than Nvidia?', 'chips (U.S.)?'],
    ['"Other than Nvidia?" chips', 'chips'], ['(Other than Nvidia!) chips', 'chips'], ['Which chip stocks besides Nvidia?', 'Which chip stocks?'], ['Other than Nvidia. Which chip stocks?', 'Which chip stocks?'],
    ['Other than Nvidia?', ''],
  ])('"%s": no mark stands first, none twice, and a sentence\'s own end stays after an abbreviation: "%s"', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  it('a known limit: a question mark after an abbreviation with one period goes with the phrase', () => {
    expect(cutOf('banks, insurers etc. besides JPMorgan?')).toEqual([['JPM'], 'banks, insurers etc.']);
  });

  // ASD4-6: a hyphen right after the name
  it.each([
    'chips except Nvidia- and AMD-linked names', 'chips except Nvidia- or AMD-linked names', 'chips except Nvidia-, AMD- and Intel-linked names', 'chips except Nvidia\u2010 and AMD-linked names',
    'chips except Nvidia\u2013 and AMD\u2013linked names', 'chips except Nvidia- please', 'chip stocks other than Apple Inc.-which ones?', 'chips except Nvidia and AMD- please', 'chips except Nvidia-\nand banks',
    'chips except NVDA- and AMD- linked',
  ])('"%s": a hyphen or an en dash right after the name ties a word on, at once or later, and the sentence stays as it is', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  // a word that a hyphen or an en dash joins to another is one word, whatever stands right after the name
  it.each(['chips other than Nvidia which\u2013ones', 'chips other than Nvidia which-ones', 'chips other than Nvidia that\u2013is all', 'chips other than Nvidia please\u2013now', 'chips other than Nvidia and\u2013or AMD'])(
    '"%s": a following word or a joining word that a dash joins to another word is neither, and the sentence stays as it is', (sentence) => {
      expect(cutOf(sentence)).toBeNull();
    });
  it.each([['banks other than JPMorgan\u2013Chase', ['JPM'], 'banks'], ['banks other than JPMorgan-Chase', ['JPM'], 'banks'], ['drug companies other than Johnson\u2013and\u2013Johnson', ['JNJ'], 'drug companies']])(
    '"%s": a name whose own words a dash joins is still the name', (sentence, symbols, rest) => {
      expect(cutOf(sentence)).toEqual([symbols, rest]);
    });
  it.each([
    ['chips except Nvidia - and more', 'chips - and more'], ['chips except Nvidia-- and more', 'chips -- and more'], ['chips except Nvidia -which ones', 'chips -which ones'], ['chips except Nvidia-', 'chips'],
    ['chips except Nvidia \u2013 and banks', 'chips \u2013 and banks'], ['chips except Nvidia -and banks', 'chips -and banks'], ['chips besides Nvidia--any ideas?', 'chips --any ideas?'],
  ])('"%s": a dash set off by a space, two hyphens, and a hyphen at the very end are a mark, and "%s" stays', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });

  // ASD4-7: the area words
  it('in the model\'s area words a word that says no stops a phrase only right before it', () => {
    const nvidia = new Set(['NVDA']);
    expect(areaWithoutOf('drugs without a prescription, not Pfizer', new Set(['PFE']), { universe })).toBe('drugs without a prescription');
    expect(areaWithoutOf('chip stocks with no fabs, excluding Nvidia', nvidia, { universe })).toBe('chip stocks with no fabs');
    expect(areaWithoutOf('non-memory chip stocks without Nvidia', nvidia, { universe })).toBe('non-memory chip stocks');
    for (const area of ['chip stocks, not excluding Nvidia', 'chip stocks without excluding Nvidia', 'nothing other than Nvidia', 'chip stocks that aren\'t excluding Nvidia', 'chip stocks (not excluding Nvidia)',
      'chip stocks not (really) excluding Nvidia', 'chip stocks not without Nvidia', 'chip stocks, not-- excluding Nvidia']) {
      expect(areaWithoutOf(area, nvidia, { universe }), area).toBe(area);
    }
    // the player's own sentence is stopped by such a word anywhere in the phrase's clause
    expect(cutOf('chip stocks with no fabs, excluding Nvidia')).toBeNull();
  });
});

// The plan thread's rule of 30 Dec 2026, in two halves (its answer to the build's first question). A phrase whose list
// goes on with words nobody read as a company does not count, and the sentence stays as it is on main: those words
// would stay in what is searched with, and ask for what the player wanted left out.
describe.each(LISTS)('a list that goes on with words nobody read: the plan thread\'s rule of 30 Dec 2026 (%s)', (_list, universe) => {
  const cutOf = (sentence) => {
    const cut = asideFromOf(sentence, { universe });
    return cut ? [symbolsOf(cut), cut.rest] : null;
  };
  const research = universe === RESEARCH_SESSION_UNIVERSE;

  // THE "AND" HALF
  it.each([
    // the seven sentences of the build's first question (the sixth is read on the research list alone)
    'chip stocks other than Nvidia and its suppliers', 'chip stocks other than Nvidia and the like', 'tech stocks except Apple and the other big names',
    'chip stocks other than Nvidia, AMD and Broadcomm', 'chips other than Nvidia and Coke', 'airlines except Delta and United', 'banks other than JPMorgan and insurers',
    // at the end of the sentence too, and before a mark
    'chip stocks other than Nvidia and', 'chip stocks other than Nvidia or', 'chip stocks other than Nvidia and.', 'chip stocks other than Nvidia or?', 'chip stocks other than Nvidia, AMD and',
    'chip stocks other than Nvidia and AMD or',
    // behind a comma or a slash, in capitals, "and/or"
    'chip stocks other than Nvidia, and banks', 'chip stocks other than Nvidia, AMD, and Broadcomm', 'chip stocks other than Nvidia / and banks', 'chip stocks other than Nvidia AND ITS SUPPLIERS',
    'chip stocks other than Nvidia Or the like', 'chip stocks other than Nvidia and/or banks', 'chip stocks other than Nvidia and/or',
    // a following word stands right after the joining word, behind white space alone
    'chip stocks other than Nvidia and, that is all', 'chip stocks other than Nvidia and (that is all)', 'chip stocks other than Nvidia and - that is all', 'chip stocks other than Nvidia and "that" is all',
    // a following word is a whole word, and "not" alone is no phrase of a sentence
    'chip stocks other than Nvidia and that\'s all', 'chip stocks other than Nvidia and within reason', 'chip stocks other than Nvidia and not the rest', 'chip stocks other than Nvidia and besideswhat',
    // "and" and "or" are no following word after one another
    'chip stocks other than Nvidia and or banks', 'chip stocks other than Nvidia or and banks',
    // a stock word, or the name's own symbol in brackets, between the name and "and"
    'chip stocks other than Nvidia stock and its suppliers', 'chip stocks other than Nvidia (NVDA) and its suppliers',
  ])('"%s": "and" or "or" after the last name, and then neither a phrase nor a following word: the phrase does not count', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  it('the sixth sentence is one for the research list: only there is Delta read, and United by nobody', () => {
    expect(symbolsOf(asideFromOf('airlines except Delta', { universe }))).toEqual(research ? ['DAL'] : null);
    expect(read('United', universe)).toEqual([]);
  });
  it.each(FOLLOW_ALONE)('"%s" after an "and" or "or" that follows the last name: the phrase counts, as it did', (word) => {
    // in capitals a few of these words are a listed symbol ("NOW", and "ON" and "FOR" on the research list): after a
    // joining word the list goes on to that company, as it did, and "more" is no word that may follow it ("and/or"
    // joins no two names, so there the phrase counts and the symbol stands in what stays)
    const upper = word.toUpperCase();
    const symbol = read(upper, universe).length > 0;
    for (const joining of ['and', 'or', 'AND', 'Or', 'and/or']) {
      expect(cutOf(`chip stocks other than Nvidia ${joining} ${word} more to say`), joining).toEqual([['NVDA'], `chip stocks ${joining} ${word} more to say`]);
      expect(cutOf(`chip stocks other than Nvidia ${joining} ${upper} more to say`), joining).toEqual(symbol && joining !== 'and/or' ? null : [['NVDA'], `chip stocks ${joining} ${upper} more to say`]);
    }
    // behind a comma, after two names, and as the sentence's last word
    expect(cutOf(`chip stocks other than Nvidia, and ${word} more to say`)).toEqual([['NVDA'], `chip stocks, and ${word} more to say`]);
    expect(cutOf(`chip stocks other than Nvidia and AMD and ${word} more to say`)).toEqual([['NVDA', 'AMD'], `chip stocks and ${word} more to say`]);
    expect(cutOf(`chip stocks other than Nvidia and ${word}`)).toEqual([['NVDA'], `chip stocks and ${word}`]);
  });
  it.each(ASIDE_PHRASES)('"and %s" after the last name, with another company after it: both phrases count, and the joining word goes with them', (phrase) => {
    for (const joining of ['and', 'or', 'AND', 'and/or', ', and', ' , or']) {
      const between = joining.trimStart().startsWith(',') ? joining : ` ${joining}`;
      expect(cutOf(`chip stocks other than Nvidia${between} ${phrase} AMD`), joining).toEqual([['NVDA', 'AMD'], 'chip stocks']);
      expect(cutOf(`chip stocks other than Nvidia${between} ${phrase.toUpperCase()} AMD`), joining).toEqual([['NVDA', 'AMD'], 'chip stocks']);
    }
  });
  it.each([
    ['banks besides JPMorgan and besides Citigroup', ['JPM', 'C'], 'banks'],
    ['chip stocks other than Nvidia and AMD and that pay a dividend', ['NVDA', 'AMD'], 'chip stocks and that pay a dividend'],
    ['chips besides Nvidia and except AMD', ['NVDA', 'AMD'], 'chips'],
    // the signs that may stand between the joining word and the next phrase, as they did
    ['chips besides Nvidia and (except AMD)', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and, except AMD', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia or - except AMD', ['NVDA', 'AMD'], 'chips'],
    ['chips besides Nvidia and "except AMD"', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and   except AMD', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and \'except AMD\'', ['NVDA', 'AMD'], 'chips'],
    ['chips besides Nvidia and [except AMD]', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and {except AMD}', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and \u201cexcept AMD\u201d', ['NVDA', 'AMD'], 'chips'],
    ['chips besides Nvidia and \u2018except AMD\u2019', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and \u00abexcept AMD\u00bb', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and \u2013 except AMD', ['NVDA', 'AMD'], 'chips'],
    ['chips besides Nvidia and \u2014 except AMD', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and - except AMD', ['NVDA', 'AMD'], 'chips'], ['chips besides Nvidia and ("except AMD")', ['NVDA', 'AMD'], 'chips'],
    // the second phrase need not count itself (a limit): the first is cut, and the words of the second stay
    ['chips other than Nvidia and besides the big ones', ['NVDA'], 'chips and besides the big ones'],
    ['chips other than Nvidia and excluding', ['NVDA'], 'chips and excluding'],
  ])('"%s" leaves out %j; what stays: "%s"', (sentence, symbols, rest) => {
    expect(cutOf(sentence)).toEqual([symbols, rest]);
  });
  it.each([
    'chip stocks other than Nvidia and AMD', 'chip stocks other than Nvidia or AMD', 'chip stocks other than Nvidia, AMD and Intel', 'chip stocks other than Nvidia, AMD, or Intel',
    'chip stocks other than Nvidia and AMD or Intel', 'chip stocks other than Nvidia/AMD and Intel',
  ])('"%s": "and" or "or" between two names of one list is inside the list, untouched', (sentence) => {
    expect(cutOf(sentence)?.[1]).toBe('chip stocks');
  });
  it.each([
    ['chips (other than Nvidia) and banks', 'chips and banks'], ['chips other than Nvidia; and banks', 'chips; and banks'], ['chips other than Nvidia. And banks do well', 'chips. And banks do well'],
    ['chips "other than Nvidia" and banks', 'chips and banks'], ['chips except Nvidia - and more', 'chips - and more'], ['chips other than Nvidia: and banks', 'chips: and banks'],
    ['chips other than Nvidia \u2014 and banks', 'chips \u2014 and banks'], ['chips other than Nvidia? or banks', 'chips? or banks'], ['chips [other than Nvidia] or banks', 'chips or banks'],
  ])('"%s": any other mark between the name and "and" is the mark that follows, and the phrase counts as it did ("%s")', (sentence, rest) => {
    expect(cutOf(sentence)).toEqual([['NVDA'], rest]);
  });
  // A PHRASE THE RULE STOPS TAKES THE SENTENCE WITH IT. The comparison against the last commit asked for it: a later
  // phrase read alone made a direction main never had, with fewer companies left out
  it('a phrase the rule stops takes the sentence with it: no other phrase of that sentence is read, before it or after it', () => {
    for (const sentence of [
      // a later phrase is not read alone
      'chip stocks other than Nvidia and banks other than JPMorgan', 'chip stocks other than Nvidia and then other than AMD', 'chip stocks other than Nvidia and also besides AMD',
      'chip stocks other than Nvidia, Broadcomm and banks besides JPMorgan', 'chip stocks other than Nvidia/Broadcomm, besides AMD',
      // and a phrase that counted before it does not stand
      'Aside from Nvidia, which chip stocks other than AMD and its peers are cheap?', 'Besides Intel, chip stocks other than Nvidia, Broadcomm',
      // a name main's own test does not count ("waste management" in small letters), where the later phrase made a
      // direction with fewer companies left out; and a later phrase that never counted before the rule, because a
      // word that says no stood in its clause until the first phrase's cut no longer ended there
      'stocks other than waste management and its peers, besides Nvidia', 'Aside from Nvidia, which stocks other than waste management and its peers are cheap?',
      'stocks "other than waste management and no peers" besides Nvidia',
    ]) expect(cutOf(sentence), sentence).toBeNull();
  });
  it('only where the rule alone stops the phrase: one that something else stops too is as it was, and the next phrase is read', () => {
    // a word that says no before it (the build's own rule), a word that may not follow, a hyphen that ties a word on
    expect(cutOf('no chips except Intel and its peers, so what besides Nvidia')).toEqual([['NVDA'], 'no chips except Intel and its peers, so what']);
    expect(cutOf('chip stocks other than Nvidia customers, besides AMD')).toEqual([['AMD'], 'chip stocks other than Nvidia customers']);
    expect(cutOf('chip stocks other than Nvidia-linked names, besides AMD')).toEqual([['AMD'], 'chip stocks other than Nvidia-linked names']);
    // in the model's area words nothing stops more than its own phrase: a phrase for another company stays, the next is cut
    expect(areaWithoutOf('chip stocks excluding Intel and peers, not Nvidia', new Set(['NVDA']), { universe })).toBe('chip stocks excluding Intel and peers');
  });
  it('"&" was never a word that may follow a name: with or without a comma before it, it is as it was', () => {
    for (const sentence of ['chips except Nvidia & Broadcomm', 'chips except Nvidia, & Broadcomm', 'chips except Nvidia & that pay', 'chips except Nvidia &']) expect(cutOf(sentence), sentence).toBeNull();
    expect(cutOf('chips except Nvidia, & besides AMD')).toEqual([['AMD'], 'chips except Nvidia, &']);
    expect(cutOf('chips except Nvidia & besides AMD')).toEqual([['AMD'], 'chips except Nvidia &']);
  });

  // THE COMMA HALF
  it.each([
    'chip stocks other than Nvidia, Broadcomm', 'chip stocks other than Nvidia, Broadcomm Limited', 'chip stocks other than Nvidia, Broadcomm of Fremont', 'chip stocks other than Nvidia,Broadcomm',
    'chip stocks other than Nvidia/Broadcomm', 'chip stocks other than Nvidia / Broadcomm', 'chip stocks other than Nvidia, AMD, Broadcomm', 'chip stocks other than Nvidia and AMD, Broadcomm',
    // up to the next mark, the next joining word, or the end
    'chip stocks other than Nvidia, Broadcomm. What else is there to see?', 'chip stocks other than Nvidia, Broadcomm, which make the most of them?', 'chip stocks other than Nvidia, Broadcomm and all the others there',
    'chip stocks other than Nvidia, Broadcomm or any of the other ones', 'chip stocks other than Nvidia, Broadcomm & all of the others there', 'chip stocks other than Nvidia, Broadcomm (and the others like it)',
    'chip stocks other than Nvidia, Broadcomm \u2014 and the others like it too', 'chip stocks other than Nvidia, Broadcomm; the others like it are fine', 'chip stocks other than Nvidia, Broadcomm / the others like it too',
    // a capital anywhere in the first word, a symbol written with "$", a word with a period or a hyphen in it
    'chip stocks other than Nvidia, xChips', 'chip stocks other than Nvidia, $XYZQ', 'chip stocks other than Nvidia, U.S. names', 'chip stocks other than Nvidia, Broadcomm-Qualcom', 'chip stocks other than Nvidia, BROADCOMM',
    // a stock word, or the name's own symbol in brackets, before the comma
    'chip stocks other than Nvidia stock, Broadcomm', 'chip stocks other than Nvidia (NVDA), Broadcomm',
    // on the research list a company is left out there, and a name nobody read follows it
    'airlines except Delta, United', 'airlines except Delta, United and Southwest', 'airlines except Delta/United',
  ])('"%s": after a comma or a slash, one to three words that begin with a capital are a name nobody read, and the phrase does not count', (sentence) => {
    expect(cutOf(sentence)).toBeNull();
  });
  it.each([
    ['chip stocks aside from Nvidia, please', ['NVDA'], 'chip stocks, please'],
    ['semis aside from NVDA, AVGO, AMD, etc.', ['NVDA', 'AVGO', 'AMD'], 'semis, etc.'],
    ['Aside from Nvidia, which chip stocks are there?', ['NVDA'], 'which chip stocks are there?'],
    ['chip stocks other than Nvidia, the usual ones', ['NVDA'], 'chip stocks, the usual ones'],
    ['chip stocks other than Nvidia/others', ['NVDA'], 'chip stocks /others'],
    ['chip stocks other than Nvidia, as far as I can tell', ['NVDA'], 'chip stocks, as far as I can tell'],
    ['chip stocks other than Nvidia, but Intel is the one I like', ['NVDA'], 'chip stocks, but Intel is the one I like'],
    // a capital that is not in the first word
    ['chip stocks other than Nvidia, mostly US names', ['NVDA'], 'chip stocks, mostly US names'],
  ])('"%s": words in small letters after the comma or the slash count as they did (%j left out, "%s" stays)', (sentence, symbols, rest) => {
    expect(cutOf(sentence)).toEqual([symbols, rest]);
  });
  it.each([
    ['chip stocks other than Nvidia, 3M', ['NVDA', 'MMM']], ['chip stocks other than Nvidia, $AVGO', ['NVDA', 'AVGO']], ['chip stocks other than Nvidia, Advanced Micro Devices', ['NVDA', 'AMD']],
    ['chip stocks other than Nvidia/AMD', ['NVDA', 'AMD']], ['chip stocks other than Nvidia, AMD, Intel', ['NVDA', 'AMD', 'INTC']],
  ])('"%s": a name the list\'s reader reads after the comma or the slash is in the list, as it was', (sentence, symbols) => {
    expect(cutOf(sentence)).toEqual([symbols, 'chip stocks']);
  });
  it('a company-form tail after a comma was no mark and no name before, and is neither now', () => {
    for (const sentence of ['chip stocks other than Nvidia, Inc.', 'chip stocks other than Nvidia, Class A', 'chip stocks other than Nvidia, class A']) expect(cutOf(sentence), sentence).toBeNull();
  });
  it('any other mark behind the last name is the mark it was: the half reads a comma and a slash alone', () => {
    expect(cutOf('chip stocks other than Nvidia; Broadcomm')).toEqual([['NVDA'], 'chip stocks; Broadcomm']);
    expect(cutOf('chip stocks other than Nvidia. Broadcomm too')).toEqual([['NVDA'], 'chip stocks. Broadcomm too']);
    expect(cutOf('chip stocks other than Nvidia (Broadcomm too)')).toEqual([['NVDA'], 'chip stocks (Broadcomm too)']);
    expect(cutOf('chip stocks other than Nvidia \u2014 Broadcomm')).toEqual([['NVDA'], 'chip stocks \u2014 Broadcomm']);
  });
  it('limits of the comma half, written and left: it counts words and reads a capital, and knows no name', () => {
    // a name nobody read gets through in small letters, and with four words or more
    expect(cutOf('chip stocks other than Nvidia, broadcomm')).toEqual([['NVDA'], 'chip stocks, broadcomm']);
    expect(cutOf('chip stocks other than Nvidia, Broadcomm of San Jose')).toEqual([['NVDA'], 'chip stocks, Broadcomm of San Jose']);
    // and a short run that is no name at all stops the phrase, where it begins with a capital: the sentence stays as it is on main
    for (const sentence of ['Aside from Nvidia, AI chip stocks', 'Other than Tesla, EV makers', 'Other than Tesla, I like EVs', 'Aside from Nvidia, Which ones?', 'SEMIS ASIDE FROM NVDA, AVGO, AMD, ETC.']) {
      expect(cutOf(sentence), sentence).toBeNull();
    }
    // four words there count again
    expect(cutOf('Aside from Nvidia, AI chip stocks I should see')).toEqual([['NVDA'], 'AI chip stocks I should see']);
    expect(cutOf('Other than Tesla, I like EV makers')).toEqual([['TSLA'], 'I like EV makers']);
  });
  it('two limits the comparison against the last commit showed, written and left: a word is what the code splits a text into', () => {
    // a hyphen or a dash joins two words into one, so a capital further in is a capital in the first word: the phrase does not count
    for (const sentence of ['chip stocks other than Nvidia/please\u2013United', 'chip stocks other than Nvidia, suppliers\u2013United', 'chip stocks other than Nvidia, suppliers-United']) expect(cutOf(sentence), sentence).toBeNull();
    expect(cutOf('chip stocks other than Nvidia, e-commerce names')).toEqual([['NVDA'], 'chip stocks, e-commerce names']);
    // a single quotation mark on the word after "and" is read as that word's own, and so is a hyphen: no following word stands there
    for (const sentence of ['chip stocks other than Nvidia and which\' pay a dividend', 'chip stocks other than Nvidia and \'which pay a dividend\'', 'chip stocks other than Nvidia and with-it names']) expect(cutOf(sentence), sentence).toBeNull();
    expect(cutOf('chip stocks other than Nvidia and which pay a dividend')).toEqual([['NVDA'], 'chip stocks and which pay a dividend']);
  });
  it('a limit the plan thread wrote down: "make" is no word that may follow a name, so this sentence stays as it is on main', () => {
    expect(cutOf('Which stocks other than Tesla make electric cars?')).toBeNull();
  });

  // THE ONE READER'S LOOK (review ASD6): what it found is pinned here. Its first row was a missing one; the others
  // are limits, written down and not mended
  it('"and or", "or and" and "and / or" with spaces round the slash are two joining words: only "and/or" is one (ASD6-4)', () => {
    for (const sentence of ['chip stocks other than Nvidia and or that pay a dividend', 'chip stocks other than Nvidia or and that pay a dividend', 'chip stocks other than Nvidia and / or that pay a dividend',
      'chip stocks other than Nvidia and or', 'chip stocks other than Nvidia or, and that pay a dividend']) {
      expect(cutOf(sentence), sentence).toBeNull();
    }
    expect(cutOf('chip stocks other than Nvidia or and besides AMD')).toBeNull();
    expect(cutOf('chip stocks other than Nvidia and/or that pay a dividend')).toEqual([['NVDA'], 'chip stocks and/or that pay a dividend']);
    expect(cutOf('chip stocks other than Nvidia and/or besides AMD')).toEqual([['NVDA', 'AMD'], 'chip stocks']);
  });
  it('a limit, written and left (ASD6-1): behind any other mark "and" does not go on with the list, and the phrase counts as it did', () => {
    expect(cutOf('chip stocks (other than Nvidia) and its suppliers')).toEqual([['NVDA'], 'chip stocks and its suppliers']);
    expect(cutOf('chip stocks "other than Nvidia" and its suppliers')).toEqual([['NVDA'], 'chip stocks and its suppliers']);
    expect(cutOf('chip stocks other than Nvidia; and its suppliers')).toEqual([['NVDA'], 'chip stocks; and its suppliers']);
    expect(cutOf('chip stocks other than Nvidia - and its suppliers')).toEqual([['NVDA'], 'chip stocks - and its suppliers']);
    // and a comma behind a closing bracket is not a comma behind the last name
    expect(cutOf('chip stocks (other than Nvidia), Broadcomm')).toEqual([['NVDA'], 'chip stocks, Broadcomm']);
    expect(cutOf('airlines (except Delta) and United')).toEqual(universe === RESEARCH_SESSION_UNIVERSE ? [['DAL'], 'airlines and United'] : null);
  });
  it('a limit, written and left (ASD6-2): a sign between the comma or the slash and the word is the next mark, and the phrase counts as it did', () => {
    expect(cutOf('chip stocks other than Nvidia, "Broadcomm"')).toEqual([['NVDA'], 'chip stocks, "Broadcomm"']);
    expect(cutOf('chip stocks other than Nvidia, (Broadcomm)')).toEqual([['NVDA'], 'chip stocks, (Broadcomm)']);
    expect(cutOf('chip stocks other than Nvidia, *Broadcomm*')).toEqual([['NVDA'], 'chip stocks, *Broadcomm*']);
    expect(cutOf('chip stocks other than Nvidia,, Broadcomm')).toEqual([['NVDA'], 'chip stocks,, Broadcomm']);
    expect(cutOf('chip stocks other than Nvidia/"Broadcomm"')).toEqual([['NVDA'], 'chip stocks /"Broadcomm"']);
    // a single quotation mark is read as the word's own: there the phrase does not count
    expect(cutOf("chip stocks other than Nvidia, 'Broadcomm'")).toBeNull();
  });
  it('a limit, written and left (ASD6-5): a second phrase or a following word typed with a capital after the comma is read as a name nobody read', () => {
    // the first phrase does not count, and takes the sentence with it
    for (const second of ['Besides AMD', 'Except AMD', 'But not AMD', 'Not including AMD']) expect(cutOf(`chip stocks other than Nvidia, ${second}`), second).toBeNull();
    expect(cutOf('chip stocks aside from Nvidia, Please')).toBeNull();
    // in small letters both count, as they did
    expect(cutOf('chip stocks other than Nvidia, besides AMD')).toEqual([['NVDA', 'AMD'], 'chip stocks']);
    expect(cutOf('chip stocks aside from Nvidia, please')).toEqual([['NVDA'], 'chip stocks, please']);
  });

  // THE MODEL'S AREA WORDS
  it('the rule is the player\'s sentence\'s own: in the model\'s area words a phrase whose list goes on is cut as it was', () => {
    const left = new Set(['NVDA', 'AMD']);
    expect(areaWithoutOf('chip stocks excluding Nvidia and peers', left, { universe })).toBe('chip stocks and peers');
    expect(areaWithoutOf('chip stocks excluding Nvidia, AMD and similar names', left, { universe })).toBe('chip stocks and similar names');
    expect(areaWithoutOf('chip stocks excluding Nvidia, Others', left, { universe })).toBe('chip stocks, Others');
    expect(areaWithoutOf('chip stocks excluding Nvidia/Others', left, { universe })).toBe('chip stocks /Others');
    expect(areaWithoutOf('chip stocks (excluding Nvidia, AMD and the like)', left, { universe })).toBe('chip stocks (and the like)');
    // the same words as a player's sentence stay as they are
    for (const sentence of ['chip stocks excluding Nvidia and peers', 'chip stocks excluding Nvidia, AMD and similar names', 'chip stocks excluding Nvidia, Others', 'chip stocks excluding Nvidia/Others']) {
      expect(cutOf(sentence), sentence).toBeNull();
    }
  });

  // ROWS OF THIS FILE THAT MOVED WITH THE RULE: each sentence stood in a row above, where another one stands now. The
  // sentence, what the reader answered before the rule, and what it answers now. MOVED-BEGIN
  it.each([
    ['chip stocks other than Nvidia and banks except JPMorgan, excluding Nvidia', [['NVDA', 'JPM'], 'chip stocks and banks'], null],
    ['chip stocks other than Nvidia, AMD and whoever else makes graphics chips', [['NVDA', 'AMD'], 'chip stocks and whoever else makes graphics chips'], null],
    ['chip stocks other than Nvidia and more to say', [['NVDA'], 'chip stocks and more to say'], null],
    ['chip stocks other than Nvidia or more to say', [['NVDA'], 'chip stocks or more to say'], null],
    ['chip stocks other than Nvidia AND more to say', [['NVDA'], 'chip stocks AND more to say'], null],
    ['chip stocks other than Nvidia OR more to say', [['NVDA'], 'chip stocks OR more to say'], null],
    ['chip stocks other than Nvidia and friends', [['NVDA'], 'chip stocks and friends'], null],
    ['chip stocks other than Nvidia and banks other than JPMorgan', [['NVDA', 'JPM'], 'chip stocks and banks'], null],
    ['chip stocks other than Nvidia and then other than AMD', [['NVDA', 'AMD'], 'chip stocks and then'], null],
    ['chip stocks other than Nvidia, and nothing besides AMD', [['NVDA'], 'chip stocks, and nothing besides AMD'], null],
    ['General aside from Nvidia, Motors stocks', [['NVDA'], 'General, Motors stocks'], null],
    ['Texas aside from Nvidia, Instruments stocks', [['NVDA'], 'Texas, Instruments stocks'], null],
    ['Union aside from Nvidia, Pacific stocks', [['NVDA'], 'Union, Pacific stocks'], null],
    ['Morgan aside from Nvidia, Stanley stocks', [['NVDA'], 'Morgan, Stanley stocks'], null],
    ['chips \'other than Nvidia\' and banks', [['NVDA'], 'chips and banks'], null],
    ['chips \u2018other than Nvidia\u2019 and banks', [['NVDA'], 'chips and banks'], null],
    ['chips \' other than Nvidia\' and banks', [['NVDA'], 'chips and banks'], null],
    ['chips \'other than Nvidia\'s\' and banks', [['NVDA'], 'chips and banks'], null],
    ['\'other than Nvidia\' and banks', [['NVDA'], 'and banks'], null],
    ['chips other than Nvidia\' and banks', [['NVDA'], 'chips and banks'], null],
    ['the leaders\' other than Nvidia\' and banks', [['NVDA'], 'the leaders\' and banks'], null],
    ['chips (other than Nvidia, and more)', [['NVDA'], 'chips (and more)'], null],
    ['chips "other than Nvidia, and more"', [['NVDA'], 'chips "and more"'], null],
    ['I said \'chips other than Nvidia\' and left', [['NVDA'], 'I said \'chips\' and left'], null],
    ['\'chips other than Starbucks\' and banks', [['SBUX'], '\'chips\' and banks'], null],
    ['chips other than Starbucks\' and banks', [['SBUX'], 'chips and banks'], null],
  ])('"%s" moved with the rule: before %j, now %j', (sentence, _before, now) => {
    expect(cutOf(sentence)).toEqual(now);
  });
  // MOVED-END
});
