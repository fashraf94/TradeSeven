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
  it('a comma never stands inside a name: the list\'s reader would read one company across it, the phrase reads none', () => {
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
  it('a class that is not on the session\'s list is not added: McCormick\'s two classes are on the research list alone', () => {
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
  it('no listed name holds a word made of the mask letter alone, and the list\'s reader reads no masked word as a company', () => {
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
  ])('"%s": what stays is "%s", with no stray bracket or comma', (sentence, rest) => {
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
  ])('"%s" becomes "%s"', (area, rest) => {
    expect(areaWithoutOf(area, founders, { universe })).toBe(rest);
  });
  it.each(['chip stocks beyond Nvidia', 'ex-NVDA chip stocks', 'non-Nvidia chip makers', 'Intel and other chip stocks', 'chip stocks beyond Nvidia and Intel', 'semiconductor stocks'])('"%s" holds no phrase, so it comes back as written', (area) => {
    expect(areaWithoutOf(area, founders, { universe })).toBe(area);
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
