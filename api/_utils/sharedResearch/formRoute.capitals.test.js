// api/_utils/sharedResearch/formRoute.capitals.test.js
//
// A CAPITAL THAT CARRIES NO INFORMATION (the exam thread's rule, 24 Dec 2026; formRoute.js capitalsLoweredOf, countsIn).
// On the research list an ordinary word with a capital can be read as a company's name by the `strict` reading. The
// route then made a direction an idea, and an idea opens one plan where a direction opens up to three. A phone adds
// that capital by itself. The rule: in the route decision only, and only for a read the model calls a direction or
// none, a strict reading does not count when it rests only on a capital that carries no information (the first word's;
// every word's where every word begins with one; all of them where the whole text is in capitals). Code lowers those
// capitals and reads again.
//
// The sentences of the table tests are this file's own. Their ordinary words were found by trying a list of ordinary
// words against the research list: "Paper", "Crown", "Summit", "Granite" and "Mountain" each begin a listed name.
// The 74 short directions at the end are the plan thread's own list (its page of 24 Dec 2026, section 5), kept whole:
// the rule is not tuned to them. Nothing here calls a model, a search or a store.

import { describe, it, expect } from 'vitest';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { companiesNamedBy } from './form.js';
import { capitalsLoweredOf, formRouteOf, NAMES_A_COMPANY } from './formRoute.js';

const RESEARCH = RESEARCH_SESSION_UNIVERSE;
const LISTS = [['the research list', RESEARCH], ['the game\'s list', gameUniverse]];
const said = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'How it was read.', ...extra } });
const direction = (area) => said('direction', { area });
const none = () => said('none', { noneKind: 'too_loose' });
const routeOf = (sentence, turn, universe = RESEARCH) => formRouteOf({ sentence, turn, universe });
/** "direction", "none", "one_company", or "idea (why)". */
const short = (r) => (r.kind === 'idea' ? `idea (${r.overrode})` : r.kind);
const namedOf = (r) => r.named.map((n) => `${n.symbol}:${n.by}`);

describe('which capitals are lowered (capitalsLoweredOf)', () => {
  it.each([
    // the first word of a text in ordinary case: only its first letter
    ['Paper cups and plates', 'paper cups and plates'],
    ['Paper', 'paper'],
    ['I like paper cups', 'i like paper cups'],
    ['A new kind of cup', 'a new kind of cup'],
    // a first word wholly in capitals, two letters or more, is a symbol typed on purpose
    ['CCK makes paper cups', 'CCK makes paper cups'],
    ['U.S. paper makers', 'U.S. paper makers'],
    // every word begins with a capital: each word's first letter
    ['Paper Cups And Plates', 'paper cups and plates'],
    ['Paper Cups', 'paper cups'],
    // ... and a word wholly in capitals keeps its weight there too
    ['Cups Like CCK', 'cups like CCK'],
    ['U.S. Paper Makers', 'U.S. paper makers'],
    ['AT&T Phone Plans', 'AT&T phone plans'],
    // each run of letters is a word of its own: a capital after a hyphen or an apostrophe is lowered with the rest
    ['Paper-Cup Makers', 'paper-cup makers'],
    ['Paper-cup Makers', 'paper-cup makers'],
    ['X-Ray Film Makers', 'x-ray film makers'],
    // the first word's first letter is lowered whatever the letters after it, and no other letter of it (case 1)
    ['FedEx trucks and vans', 'fedEx trucks and vans'],
    ['DoorDash rivals', 'doorDash rivals'],
    ['McDonald\'s fries', 'mcDonald\'s fries'],
    ['"DoorDash" rivals', '"doorDash" rivals'],
    // ... where every word begins with a capital too
    ['FedEx Trucks And Vans', 'fedEx trucks and vans'],
    ['DoorDash', 'doorDash'],
    // ... and only the first run of letters of the first word: a part after its hyphen keeps a capital after its first letter
    ['Non-FedEx Trucks', 'non-FedEx trucks'],
    ['Non-FedEx trucks', 'non-FedEx trucks'],
    // in ordinary-case text a later part keeps even a plain first capital: only the first letter of the text is lowered
    ['Paper-Cup makers', 'paper-Cup makers'],
    // the whole text in capitals: everything
    ['PAPER CUPS AND PLATES', 'paper cups and plates'],
    ['PAPER', 'paper'],
    ['CUPS LIKE CCK', 'cups like cck'],
  ])('%j becomes %j', (text, lowered) => {
    expect(capitalsLoweredOf(text)).toBe(lowered);
  });

  it.each([
    // a capital inside text written in ordinary case keeps its full weight
    'cups made of Paper',
    'paper cups from Crown',
    'i like cups by CCK',
    // only the first word of ordinary-case text is touched: the rest stay as typed
    ['Paper cups from Crown', 'paper cups from Crown'],
    ['Paper Cups from Crown', 'paper Cups from Crown'],
    // the first word of a second sentence is inside the text
    ['I like cups. Paper ones.', 'i like cups. Paper ones.'],
    // a word with a capital after its first letter, anywhere but first, is not a first capital: nothing more is loosened
    'trucks like FedEx',
    ['Trucks Like FedEx', 'trucks like FedEx'],
    ['Rivals Of DoorDash', 'rivals of DoorDash'],
    ['Good rivals of DoorDash', 'good rivals of DoorDash'],
    'iPhone cases and covers',
    // a first run of letters wholly in capitals, two letters or more, is typed on purpose, whatever follows its hyphen
    'AI-powered tools',
    ['AI-Powered Tools', 'AI-powered tools'],
    // a word that begins with a digit has no case to read at its start, and is left as typed
    '3M tape and glue',
    ['3M Tape And Glue', '3M tape and glue'],
    // nothing to lower
    'paper cups and plates', '', '   ', '2026', '401(k) plans',
  ])('%j', (row) => {
    const [text, lowered] = Array.isArray(row) ? row : [row, row];
    expect(capitalsLoweredOf(text)).toBe(lowered);
  });

  it('marks before the first word are passed over, and white space is kept as typed', () => {
    expect(capitalsLoweredOf('"Paper" cups')).toBe('"paper" cups');
    expect(capitalsLoweredOf('- Paper cups')).toBe('- paper cups');
    expect(capitalsLoweredOf('  Paper   cups\n and plates ')).toBe('  paper   cups\n and plates ');
    expect(capitalsLoweredOf(null)).toBe('');
  });

  it('a text it changes differs only in the case of letters, and lowering twice changes nothing more', () => {
    for (const text of ['Paper cups and plates', 'Paper Cups And Plates', 'PAPER CUPS', 'Cups Like CCK', 'I like Paper', 'X-Ray Film']) {
      const once = capitalsLoweredOf(text);
      expect(once.toLowerCase()).toBe(text.toLowerCase());
      expect(once.length).toBe(text.length);
      expect(capitalsLoweredOf(once)).toBe(once);
    }
  });
});

describe('the words this file stands on are read as it says (the research list)', () => {
  it.each([['Paper', 'IP'], ['Crown', 'CCK'], ['Summit', 'SMMT'], ['Granite', 'GVA']])('"%s" with its capital names %s by strict, on the research list alone; in small letters it names nothing', (word, symbol) => {
    expect(companiesNamedBy(`${word} makers`, { universe: RESEARCH }).map((n) => `${n.symbol}:${n.by}`)).toEqual([`${symbol}:strict`]);
    expect(companiesNamedBy(`makers of ${word} goods`, { universe: RESEARCH }).map((n) => `${n.symbol}:${n.by}`)).toEqual([`${symbol}:strict`]);
    expect(companiesNamedBy(`${word.toLowerCase()} makers`, { universe: RESEARCH })).toEqual([]);
    expect(companiesNamedBy(`${word} makers`, { universe: gameUniverse })).toEqual([]);
  });
  it('"Mountain" does so on the game\'s list too, and a game company is read in small letters by the hand list', () => {
    expect(companiesNamedBy('Mountain bikes', { universe: gameUniverse }).map((n) => `${n.symbol}:${n.by}`)).toEqual(['IRM:strict']);
    expect(companiesNamedBy('mountain bikes', { universe: gameUniverse })).toEqual([]);
    expect(companiesNamedBy('nvidia chips', { universe: gameUniverse }).map((n) => `${n.symbol}:${n.by}`)).toEqual(['NVDA:lower case']);
    expect(NAMES_A_COMPANY).toEqual(['strict', 'everyday', 'lower case']);
  });
  it('a name read by its own capitals alone, a name read in any case, and a name of two ordinary words read "whole" in small letters', () => {
    const by = (text, universe = RESEARCH) => companiesNamedBy(text, { universe }).map((n) => `${n.symbol}:${n.by}`);
    expect([by('DoorDash rivals'), by('doorDash rivals'), by('doordash rivals')]).toEqual([['DASH:strict'], [], []]);
    for (const [, universe] of LISTS) {
      expect([by('FedEx trucks', universe), by('fedEx trucks', universe)]).toEqual([['FDX:strict'], ['FDX:lower case']]);
      expect([by('waste management stocks', universe), by('Waste management stocks', universe), by('Waste Management Stocks', universe)]).toEqual([['WM:whole'], ['WM:strict'], ['WM:strict']]);
    }
    expect([by('global payments'), by('Global payments')]).toEqual([['GPN:whole'], ['GPN:strict']]);
  });
});

describe('the route of a read the model calls a direction', () => {
  const AREA = 'paper cups and plates';
  it.each([
    // [what it shows, the player's words, the model's area, the route]
    ['small letters: a direction, as before', 'paper cups and plates', AREA, 'direction'],
    ['a first-word capital of an ordinary word that begins a listed name: a direction', 'Paper cups and plates', AREA, 'direction'],
    ['every word with a capital: a direction', 'Paper Cups And Plates', AREA, 'direction'],
    ['all capitals: a direction', 'PAPER CUPS AND PLATES', AREA, 'direction'],
    ['one word with a first capital: a direction', 'Paper', 'paper', 'direction'],
    ['the same word with its capital in the middle of ordinary-case text: still an idea', 'cups made of Paper', AREA, 'idea (names_company)'],
    ['... and at the start of a second sentence', 'I like cups. Paper ones.', AREA, 'idea (names_company)'],
    ['... and after a first word that was lowered', 'Good cups made of Paper', AREA, 'idea (names_company)'],
    ['two such words, one first and one inside: the one inside still counts', 'Paper cups from Crown', AREA, 'idea (names_company)'],
    ['every word with a capital but one: only the first word is lowered, and the next capital counts', 'Paper Cups from Crown', AREA, 'idea (names_company)'],
    ['a game company\'s name first: still an idea', 'Nvidia chips for servers', 'chips for servers', 'idea (names_company)'],
    ['a game company\'s name first, every word with a capital: still an idea', 'Nvidia Chips For Servers', 'chips for servers', 'idea (names_company)'],
    ['a game company\'s name in all capitals: still an idea', 'NVIDIA CHIPS FOR SERVERS', 'chips for servers', 'idea (names_company)'],
    ['a game company\'s name in small letters: an idea, as before', 'nvidia chips for servers', 'chips for servers', 'idea (names_company)'],
    ['a symbol in capitals in the middle of a sentence: still an idea', 'i like the cups that CCK makes', AREA, 'idea (names_company)'],
    ['a symbol in capitals as the first word of ordinary-case text: still an idea', 'CCK cups and plates', AREA, 'idea (names_company)'],
    ['a symbol in capitals where every word begins with a capital: still an idea', 'Cups Like CCK', AREA, 'idea (names_company)'],
    ['a game company\'s symbol in a text wholly in capitals: still an idea (the hand list reads it in small letters)', 'CHIPS LIKE NVDA', 'chips', 'idea (names_company)'],
    ['a symbol of the wider list alone in a text wholly in capitals: lowered with the rest, so a direction (the rule\'s own cost)', 'CUPS LIKE CCK', AREA, 'direction'],
    ['a listed name of two words whose second keeps its capital: still an idea', 'Iron Mountain storage boxes', 'storage boxes', 'idea (names_company)'],
    // the first word's first letter is lowered whatever follows it (case 1): a name read by its own capitals alone is no longer named
    ['a first word with a capital after its first letter, a name read by those capitals alone: a direction', 'DoorDash rivals', 'doordash rivals', 'direction'],
    ['... where every word begins with a capital: the same', 'DoorDash Rivals', 'doordash rivals', 'direction'],
    ['... but the same name inside the text keeps its capitals: still an idea', 'rivals of DoorDash', 'doordash rivals', 'idea (names_company)'],
    ['... and inside a text where every word begins with a capital', 'Rivals Of DoorDash', 'doordash rivals', 'idea (names_company)'],
    ['a first word like it that is read in any case: still an idea', 'FedEx trucks and vans', 'trucks and vans', 'idea (names_company)'],
    ['... where every word begins with a capital: still an idea', 'FedEx Trucks And Vans', 'trucks and vans', 'idea (names_company)'],
  ])('%s', (_what, sentence, area, route) => {
    expect(short(routeOf(sentence, direction(area)))).toBe(route);
  });

  it.each([
    ['a model area with a first capital that repeats the player\'s words: a direction', 'paper cups and plates', 'Paper cups and plates', 'direction'],
    ['a model area with every word capital that repeats the player\'s words: a direction', 'paper cups and plates', 'Paper Cups And Plates', 'direction'],
    ['a model area in all capitals: a direction', 'paper cups and plates', 'PAPER CUPS AND PLATES', 'direction'],
    ['the player and the model both with every word capital: a direction', 'Paper Cups And Plates', 'Paper Cups And Plates', 'direction'],
    ['a model area that adds a company in ordinary case: still an idea', 'paper cups and plates', 'paper cups from Crown', 'idea (area_words)'],
    ['a model area that adds a company after a first word that was lowered: still an idea', 'paper cups and plates', 'Plates from Crown too', 'idea (area_words)'],
    ['a model area that adds a game company in small letters: still an idea', 'paper cups and plates', 'cups for nvidia', 'idea (area_words)'],
    ['a model area that adds a symbol in capitals: still an idea', 'paper cups and plates', 'Cups Like CCK', 'idea (area_words)'],
    ['a model area with a figure: still an idea', 'paper cups and plates', 'Paper cups worth $10 billion', 'idea (area_words)'],
    // a first capital that reads a name the small letters do not hold excuses nothing in the model's area
    ['a first capital on a word that only begins a name, and that name inside the model\'s area: still an idea, as in small letters', 'Paper cups and plates', 'cups made of Paper', 'idea (area_words)'],
    ['... the same in small letters', 'paper cups and plates', 'cups made of Paper', 'idea (area_words)'],
    ['... and with every word capital', 'Paper Cups And Plates', 'cups made of Paper', 'idea (area_words)'],
  ])('%s', (_what, sentence, area, route) => {
    expect(short(routeOf(sentence, direction(area)))).toBe(route);
  });

  // The ruling of 14 Dec: a name the player's words hold only as a whole phrase in small letters ("waste management
  // stocks") may be written back by the model with its capitals, and the direction stands. A first capital, every word
  // capital and all capitals turn that reading of the player's words into a strict one: the same model answer must
  // still give the same route (review, 24 Dec 2026)
  describe.each(LISTS)('a name the player\'s words hold only as a whole phrase, written back by the model with its capitals, on %s', (_name, universe) => {
    const AREA = 'the Waste Management industry';
    it.each([
      ['small letters: a direction, as before', 'waste management stocks', AREA, 'direction'],
      ['a first capital: the same', 'Waste management stocks', AREA, 'direction'],
      ['every word capital: the same', 'Waste Management Stocks', AREA, 'direction'],
      ['all capitals: the same', 'WASTE MANAGEMENT STOCKS', AREA, 'direction'],
      ['the name with its capitals inside the player\'s text: still an idea', 'cheap Waste Management stocks', AREA, 'idea (names_company)'],
      ['a model area that brings another company of its own: still an idea', 'Waste management stocks', 'Waste Management and FedEx', 'idea (area_words)'],
      ['a model area that names a company the player\'s words do not hold: still an idea', 'Paper management stocks', AREA, 'idea (area_words)'],
      // the exam thread's ruling of 25 Dec 2026: "A capital on a later word of a name is a capital inside the sentence, so
      // it keeps its weight." The name typed first with both its capitals is named, as it was before the rule of 24 Dec;
      // with the first capital alone (the second row of this table) it is not
      ['the name typed first, with both its capitals: an idea, as before the rule', 'Waste Management stocks', AREA, 'idea (names_company)'],
      // the same for any name the small letters hold only as a whole phrase, a game company's too: "strict" reads the first
      // letter of a name and no other, so with the first capital alone the capital of the text's first word is all it rests on
      ['a game company\'s name of two words typed first, with both its capitals: an idea, as before the rule', 'Union Pacific rivals', 'railroads', 'idea (names_company)'],
      ['... with the first capital alone, which a phone adds: a direction, as its small letters are', 'Union pacific rivals', 'railroads', 'direction'],
      ['... in small letters, as before the rule', 'union pacific rivals', 'railroads', 'direction'],
      ['... inside the text: still an idea', 'rivals of Union Pacific', 'railroads', 'idea (names_company)'],
      ['a model area that is such a name and nothing else, which the player never typed: a direction (every word capital, as the rule left it)', 'freight trains', 'Union Pacific', 'direction'],
      ['... inside the area\'s words: still an idea', 'freight trains', 'rivals of Union Pacific', 'idea (area_words)'],
    ])('%s', (_what, sentence, area, route) => {
      expect(short(routeOf(sentence, direction(area), universe))).toBe(route);
    });
  });

  it('what is stored as named is every reading, capitals as typed, whatever the route', () => {
    for (const sentence of ['Paper cups and plates', 'Paper Cups And Plates', 'PAPER CUPS AND PLATES']) {
      const r = routeOf(sentence, direction(AREA));
      expect(r.kind).toBe('direction');
      expect(namedOf(r)).toEqual(['IP:strict']);
      expect(r.named).toEqual(companiesNamedBy(sentence, { universe: RESEARCH }).map(({ symbol, name, by }) => ({ symbol, name, by })));
      expect(r).toMatchObject({ overrode: null, area: AREA, said: 'direction' });
    }
    // and on an idea too
    expect(namedOf(routeOf('cups made of Paper', direction(AREA)))).toEqual(['IP:strict']);
  });

  it('the model\'s area is stored as the model wrote it', () => {
    expect(routeOf('paper cups and plates', direction('Paper Cups And Plates')).area).toBe('Paper Cups And Plates');
  });
});

// THE LATER WORD'S CAPITAL (the exam thread's ruling, 25 Dec 2026; formRoute.js namedFirstWithALaterCapital). "A capital
// on a later word of a name is a capital inside the sentence, so it keeps its weight." In text written in ordinary case,
// a company's name typed first whose later word carries a capital still counts as named, as it did before the rule of
// 24 Dec. A part of a name after a hyphen is a later word. A name of one word typed first, and a name whose later words
// carry no capital, stay as that rule left them; so do a text where every word begins with a capital and a text wholly
// in capitals. The names are listed companies' own, read on both lists.
describe.each(LISTS)('the later word\'s capital, on %s', (_name, universe) => {
  it.each([
    // [what it shows, the player's words, the model's area, the route]
    ['a name of two words typed first, a capital on its second word: an idea', 'Union Pacific rivals', 'railroads', 'idea (names_company)'],
    ['... the same name with the first capital alone: a direction', 'Union pacific rivals', 'railroads', 'direction'],
    ['... every word of the text with a capital: a direction, as the rule left it', 'Union Pacific Rivals', 'railroads', 'direction'],
    ['... the whole text in capitals: a direction, as the rule left it', 'UNION PACIFIC RIVALS', 'railroads', 'direction'],
    ['... the later word wholly in capitals: an idea', 'Union PACIFIC rivals', 'railroads', 'idea (names_company)'],
    ['... a mark before the name: an idea', '"Union Pacific" rivals', 'railroads', 'idea (names_company)'],
    ['... the name with a possessive ending: an idea', 'Union Pacific\'s rivals', 'railroads', 'idea (names_company)'],
    // the reader's finding of 25 Dec 2026: a mark after the possessive ending, or an apostrophe of another kind, hid the
    // name's word, so the clause missed it
    ['... a possessive ending and a comma after it: an idea', 'Union Pacific\'s, and its rivals', 'railroads', 'idea (names_company)'],
    ['... a possessive ending and a full stop after it: an idea', 'Union Pacific\'s. Who competes', 'railroads', 'idea (names_company)'],
    ['... the name and its possessive ending inside quotation marks: an idea', '"Union Pacific\'s" rivals', 'railroads', 'idea (names_company)'],
    ['... inside single quotation marks, where an apostrophe follows the ending: an idea', '\'Union Pacific\'s\' rivals', 'railroads', 'idea (names_company)'],
    ['... a possessive ending with an apostrophe of another kind (U+2018): an idea', 'Union Pacific\u2018s rivals', 'railroads', 'idea (names_company)'],
    ['... and with U+2019 and a comma: an idea', 'Union Pacific\u2019s, and others', 'railroads', 'idea (names_company)'],
    ['... a possessive ending on a later word with no capital: a direction', 'Union pacific\'s, and its rivals', 'railroads', 'direction'],
    ['... a comma after the name: an idea', 'Union Pacific, and its rivals', 'railroads', 'idea (names_company)'],
    // the reader's second finding of 25 Dec 2026: a mark with no space after it glued the name's last word to the next
    ['... a comma after the name with no space after it: an idea', 'Union Pacific,and its rivals', 'railroads', 'idea (names_company)'],
    ['... three full stops and no space: an idea', 'Union Pacific...who competes', 'railroads', 'idea (names_company)'],
    ['... a slash and no space: an idea', 'Union Pacific/railroads in the west', 'railroads', 'idea (names_company)'],
    ['... a colon and no space: an idea', 'Union Pacific:rivals and peers', 'railroads', 'idea (names_company)'],
    // how a text is cased is as the rule of 24 Dec reads it, by its words between spaces: here both begin with a capital
    ['... the same with nothing after it: every word between spaces begins with a capital, so a direction, as the rule left it', 'Union Pacific/railroads', 'railroads', 'direction'],
    ['... a glued mark, but the later word has no capital: a direction', 'Union pacific,and its rivals', 'railroads', 'direction'],
    ['... a further word after the name changes nothing: an idea', 'Union Pacific Corporation shares', 'railroads', 'idea (names_company)'],
    ['a name with a small word inside it: an idea', 'Bank of America rivals', 'banks', 'idea (names_company)'],
    ['... with the first capital alone: a direction', 'Bank of america rivals', 'banks', 'direction'],
    ['a capital after a hyphen inside a name is a later word\'s (the listed name begins "The"): an idea', 'Coca-Cola rivals', 'soft drinks', 'idea (names_company)'],
    ['... the same name with the first capital alone: a direction', 'Coca-cola rivals', 'soft drinks', 'direction'],
    ['... typed with a space for the hyphen: an idea', 'Coca Cola rivals', 'soft drinks', 'idea (names_company)'],
    ['the other game company the hyphen brings back: an idea', 'Sherwin-Williams paint', 'house paint', 'idea (names_company)'],
    ['... with the first capital alone: a direction', 'Sherwin-williams paint', 'house paint', 'direction'],
    ['... with a hyphen of another kind (U+2011): an idea', 'Sherwin\u2011Williams paint', 'house paint', 'idea (names_company)'],
    ['a name of one word typed first: a direction, as the rule left it', 'Dow rivals', 'chemicals', 'direction'],
    ['... with a word of its listed name after it, with its capital: an idea', 'Dow Inc rivals', 'chemicals', 'idea (names_company)'],
    ['... with a capital on a word that is no word of its name: a direction', 'Dow Chemical rivals', 'chemicals', 'direction'],
    ['another name of one word, and a word of its listed name after it: an idea', 'Match Group rivals', 'dating apps', 'idea (names_company)'],
    ['... and a word with a capital that is not its name\'s: a direction', 'Match Day rivals', 'dating apps', 'direction'],
    ['... and an "and" its listed name does not hold, before a word of its name: a direction', 'Match and Group chats', 'dating apps', 'direction'],
    ['... and an "&" its listed name does not hold: a direction', 'Match & Group chats', 'dating apps', 'direction'],
    ['a name of two words with an "and" typed between them that it does not hold: a direction', 'Kinder and Morgan rivals', 'pipelines', 'direction'],
    ['... the same name typed as listed: an idea', 'Kinder Morgan rivals', 'pipelines', 'idea (names_company)'],
    ['a capital after a hyphen, and a comma with no space after the name: an idea', 'Coca-Cola,and its rivals', 'soft drinks', 'idea (names_company)'],
    ['a name in quotation marks with a mark typed alone between its words: a mark with no letter is no word', '"Union / Pacific" rivals', 'railroads', 'idea (names_company)'],
    ['a name whose later word has no capital to carry: a direction', 'Phillips 66 rivals', 'fuel refining', 'direction'],
  ])('%s', (_what, sentence, area, route) => {
    expect(short(routeOf(sentence, direction(area), universe))).toBe(route);
  });

  // what stays loosened, accepted by the exam thread: the eight game companies whose own name typed first, with its
  // capitals, is still a direction (seven names of one word, and one whose second word is a number)
  it.each(['Progressive', 'Phillips 66', 'Booking', 'Dow', 'Mosaic', 'Southern', 'Match', 'News'])('what stays loosened: "%s rivals" is a direction, though the strict test reads the name', (name) => {
    const r = routeOf(`${name} rivals`, direction('the wider field'), universe);
    expect(short(r)).toBe('direction');
    expect(r.named.some((n) => n.by === 'strict')).toBe(true);
  });

  it.each([
    ['a model area that opens with such a name, a small word after it: an idea', 'freight trains', 'Union Pacific rivals', 'idea (area_words)'],
    ['... with the first capital alone: a direction', 'freight trains', 'Union pacific rivals', 'direction'],
    ['... the name alone, every word capital: a direction, as the rule left it', 'freight trains', 'Union Pacific', 'direction'],
    ['... a name with a small word inside it, alone: its text is in ordinary case, so an idea', 'the wider field', 'Bank of America', 'idea (area_words)'],
    ['... where the player\'s own small letters hold the name as a whole phrase, the model only repeats it: a direction', 'union pacific rivals', 'Union Pacific rivals', 'direction'],
    ['... and with the player\'s first capital alone: the same', 'Union pacific rivals', 'Union Pacific rivals', 'direction'],
  ])('%s', (_what, sentence, area, route) => {
    expect(short(routeOf(sentence, direction(area), universe))).toBe(route);
  });

  it('a read the model calls none: the name typed first with its capitals is an idea, and with the first capital alone it is none', () => {
    expect(short(routeOf('Union Pacific rivals', none(), universe))).toBe('idea (names_company)');
    expect(short(routeOf('Union pacific rivals', none(), universe))).toBe('none');
  });

  it('what is stored as named is as it was read, whatever the route', () => {
    for (const sentence of ['Union Pacific rivals', 'Union pacific rivals', 'Union Pacific Rivals']) expect(namedOf(routeOf(sentence, direction('railroads'), universe))).toEqual(['UNP:strict']);
    expect(routeOf('Union Pacific rivals', direction('railroads'), universe)).toMatchObject({ kind: 'idea', overrode: 'names_company', said: 'direction' });
  });
});

describe('the later word\'s capital, for a company of the wider list alone', () => {
  it('its name typed first with both its capitals is an idea on the research list, and with the first capital alone a direction', () => {
    expect(short(routeOf('Quantum Computing stocks', direction('quantum computing')))).toBe('idea (names_company)');
    expect(short(routeOf('Quantum computing stocks', direction('quantum computing')))).toBe('direction');
    expect(short(routeOf('Quantum Computing Stocks', direction('quantum computing')))).toBe('direction');
    // the game's list does not hold the company, so nothing is named there
    expect(short(routeOf('Quantum Computing stocks', direction('quantum computing'), gameUniverse))).toBe('direction');
  });
  it('a name typed from one of its middle words is read the same way', () => {
    expect(short(routeOf('York Mellon rivals', direction('banks')))).toBe('idea (names_company)');
    expect(short(routeOf('York mellon rivals', direction('banks')))).toBe('direction');
  });
  // the reader's finding of 25 Dec 2026: companiesNamedBy reads "Macys" as the name listed "Macy's", so the clause must
  it('a name typed without its apostrophe is the same name: its later word\'s capital counts', () => {
    expect(short(routeOf('Macy\'s Inc rivals', direction('department stores')))).toBe('idea (names_company)');
    expect(short(routeOf('Macys Inc rivals', direction('department stores')))).toBe('idea (names_company)');
    expect(short(routeOf('Macys inc rivals', direction('department stores')))).toBe('direction');
    // an apostrophe ends no word, also where a comma with no space follows the name
    expect(short(routeOf('Macy\'s Inc,and its rivals', direction('department stores')))).toBe('idea (names_company)');
    // one word of the name alone stays as the rule of 24 Dec left it
    expect(short(routeOf('Macys rivals', direction('department stores')))).toBe('direction');
  });
  it('"and" typed for the "&" of a listed name is the same name: its later word\'s capital counts', () => {
    expect(short(routeOf('Church & Dwight rivals', direction('household goods')))).toBe('idea (names_company)');
    expect(short(routeOf('Church and Dwight rivals', direction('household goods')))).toBe('idea (names_company)');
    expect(short(routeOf('Church and dwight rivals', direction('household goods')))).toBe('direction');
  });
  it('a name typed without its "&" is the same name, as the first clause read it: its later word\'s capital counts', () => {
    expect(short(routeOf('Church Dwight rivals', direction('household goods')))).toBe('idea (names_company)');
    expect(short(routeOf('Church dwight rivals', direction('household goods')))).toBe('direction');
  });
  // the second reading of 25 Dec 2026. A listed name's words end at white space and at a hyphen, as the ruling reads a
  // name; a typed text is read that way and also as companiesNamedBy ends its words.
  it('a listed word that holds a mark ("A/S") is one word: typed with the mark or without it, its capital counts', () => {
    expect(short(routeOf('Cadeler A/S rivals', direction('ships that build wind farms')))).toBe('idea (names_company)');
    expect(short(routeOf('Cadeler AS rivals', direction('ships that build wind farms')))).toBe('idea (names_company)');
    expect(short(routeOf('Cadeler a/s rivals', direction('ships that build wind farms')))).toBe('direction');
    expect(short(routeOf('LuxExperience BV rivals', direction('online shops')))).toBe('idea (names_company)');
    expect(short(routeOf('LuxExperience bv rivals', direction('online shops')))).toBe('direction');
  });
  it('a capital after a mark that is no hyphen, inside one word of a listed name, is not a later word\'s: the ruling names the hyphen alone', () => {
    expect(short(routeOf('Monday.Com rivals', direction('work software')))).toBe('direction');
    expect(short(routeOf('Monday.com rivals', direction('work software')))).toBe('direction');
  });
});

describe('the route of a read the model calls none', () => {
  it.each([
    ['small letters', 'paper', 'none'],
    ['a first capital', 'Paper', 'none'],
    ['every word with a capital', 'Paper And Summit', 'none'],
    ['all capitals', 'PAPER AND SUMMIT', 'none'],
    ['a capital inside ordinary-case text', 'something about Paper', 'idea (names_company)'],
    ['a game company first', 'Nvidia', 'idea (names_company)'],
  ])('%s: %j is %s', (_what, sentence, route) => {
    expect(short(routeOf(sentence, none()))).toBe(route);
  });
});

describe('what the rule leaves alone', () => {
  it.each(['Paper cups and plates', 'Paper Cups And Plates', 'PAPER CUPS AND PLATES', 'paper cups and plates', 'cups made of Paper'])('a read the model calls an idea stays an idea, with nothing overridden: %j', (sentence) => {
    expect(routeOf(sentence, said('idea'))).toMatchObject({ kind: 'idea', overrode: null, said: 'idea' });
  });

  it('an event word and a figure still force an idea, before any name is read', () => {
    expect(short(routeOf('Paper makers announced new cups', direction('paper cups')))).toBe('idea (event_word)');
    expect(short(routeOf('Paper Cups With 40% Margins', direction('paper cups')))).toBe('idea (figure)');
    expect(short(routeOf('PAPER CUPS WORTH $10 BILLION', none()))).toBe('idea (figure)');
  });

  it('the one_company branch reads names exactly as typed: a first-word capital names its company there', () => {
    const summit = said('one_company', { company: { name: 'Summit Therapeutics', symbol: 'SMMT' } });
    for (const sentence of ['Summit looks interesting to me', 'Summit', 'What about Summit?', 'SUMMIT']) {
      expect(routeOf(sentence, summit), sentence).toMatchObject({ kind: 'one_company', overrode: null, company: { symbol: 'SMMT' } });
    }
    // in small letters no company is named, so it is an idea, as before
    expect(short(routeOf('summit looks interesting to me', summit))).toBe('idea (company_count)');
    // and two names are still two
    expect(short(routeOf('Summit and Crown', summit))).toBe('idea (company_count)');
  });

  it.each(LISTS)('a read that failed, or one code does not read, is an idea on %s', (_name, universe) => {
    expect(short(routeOf('Paper cups', null, universe))).toBe('idea (read_failed)');
    expect(short(routeOf('Paper cups', { ok: false, reason: 'timeout' }, universe))).toBe('idea (read_failed)');
    expect(short(routeOf('Paper cups', said('something_else'), universe))).toBe('idea (unrecognised)');
  });

  it('on the game\'s list the same holds: a first capital is a direction, a capital inside is an idea', () => {
    expect(short(routeOf('Mountain bikes and helmets', direction('mountain bikes'), gameUniverse))).toBe('direction');
    expect(short(routeOf('Mountain Bikes And Helmets', direction('Mountain Bikes'), gameUniverse))).toBe('direction');
    expect(short(routeOf('bikes for the Mountain', direction('mountain bikes'), gameUniverse))).toBe('idea (names_company)');
    expect(short(routeOf('mountain bikes', direction('Bikes for the Mountain'), gameUniverse))).toBe('idea (area_words)');
  });
});

/** The plan thread's 74 short directions (24 Dec 2026, section 5). The last five each hold a company's real name, on purpose. */
const DIRECTIONS = ['uranium', 'natural gas', 'grocery stores', 'solar panels', 'credit cards', 'gold mining', 'nuclear power', 'nuclear power plants',
  'electricity for data centers', 'discount stores', 'weight-loss medicine', 'power for data centers', 'copper mining', 'lithium batteries', 'cloud storage',
  'home building', 'car insurance', 'pet food', 'streaming video', 'online payments', 'trucking', 'railroads', 'shipping containers', 'water utilities',
  'cyber security', 'chip making equipment', 'data center cooling', 'electric cars', 'car parts', 'airlines', 'cruise ships', 'hotels', 'fast food', 'coffee shops',
  'energy drinks', 'sportswear', 'video games', 'social media', 'online ads', 'medical devices', 'cancer drugs', 'health insurance', 'hospital staffing',
  'farm equipment', 'fertilizer', 'steel', 'aluminum cans', 'paper packaging', 'home improvement', 'furniture', 'mattresses', 'toys', 'luxury goods',
  'banks in the south', 'regional banks', 'life insurance', 'office buildings', 'cell towers', 'satellite internet', 'defense contractors', 'space launch', 'drones',
  'robots in warehouses', 'oil drilling', 'pipelines', 'wind turbines', 'hydrogen fuel', 'silver mining', 'rare earth metals', 'american water',
  'first solar power', 'global payments', 'dollar stores', 'target shoppers'];
const firstCapital = (s) => s[0].toUpperCase() + s.slice(1);
const titleCase = (s) => s.split(' ').map(firstCapital).join(' ');
const titleCaseAfterHyphens = (s) => s.replace(/(^|[\s-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());

describe('the 74 short directions: a first capital and every word capital route as small letters do', () => {
  it('there are 74, all in small letters', () => {
    expect(DIRECTIONS).toHaveLength(74);
    expect(new Set(DIRECTIONS).size).toBe(74);
    expect(DIRECTIONS.every((d) => d === d.toLowerCase())).toBe(true);
  });

  describe.each(LISTS)('on %s', (_name, universe) => {
    const routesOf = (make, turnOf) => DIRECTIONS.map((d) => { const { sentence, area } = make(d); return short(routeOf(sentence, turnOf(area), universe)); });
    const SMALL = (d) => ({ sentence: d, area: d });

    it.each([
      ['a first capital', (d) => ({ sentence: firstCapital(d), area: d })],
      ['every word capital', (d) => ({ sentence: titleCase(d), area: d })],
      ['every word capital, a capital after a hyphen too', (d) => ({ sentence: titleCaseAfterHyphens(d), area: d })],
      ['small letters, the model\'s area written back with every word capital', (d) => ({ sentence: d, area: titleCase(d) })],
      ['a first capital, the model\'s area as typed', (d) => ({ sentence: firstCapital(d), area: firstCapital(d) })],
      ['every word capital, the model\'s area as typed', (d) => ({ sentence: titleCase(d), area: titleCase(d) })],
    ])('%s: each of the 74 takes the route it takes in small letters, for a direction reading and for a none reading', (_what, make) => {
      expect(routesOf(make, direction)).toEqual(routesOf(SMALL, direction));
      expect(routesOf(make, none)).toEqual(routesOf(SMALL, none));
    });

    // the model's area may hold the player's words inside a longer phrase, with capitals of its own: the same answer
    // must give the same route in every casing of the player's words (review, 24 Dec 2026)
    it.each([
      ['a first capital', firstCapital],
      ['every word capital', titleCase],
      ['all capitals', (d) => d.toUpperCase()],
    ])('%s, the model\'s area a longer phrase with capitals inside it: each of the 74 takes the route it takes in small letters', (_what, typed) => {
      for (const wide of [(d) => `the ${titleCase(d)} business`, (d) => `makers of ${titleCase(d)}`, (d) => `${titleCase(d)} and their makers`]) {
        expect(routesOf((d) => ({ sentence: typed(d), area: wide(d) }), direction)).toEqual(routesOf((d) => ({ sentence: d, area: wide(d) }), direction));
      }
    });

    it('in small letters every one is a direction, so with a first capital or every word capital every one is', () => {
      expect(routesOf(SMALL, direction).filter((r) => r !== 'direction')).toEqual([]);
      expect(routesOf((d) => ({ sentence: titleCase(d), area: titleCase(d) }), direction).filter((r) => r !== 'direction')).toEqual([]);
    });

    it('all capitals, reported apart: none of the 74 is an idea (a symbol typed in small letters is read by the hand list alone)', () => {
      expect(routesOf((d) => ({ sentence: d.toUpperCase(), area: d }), direction).filter((r) => r !== 'direction')).toEqual([]);
      expect(routesOf((d) => ({ sentence: d.toUpperCase(), area: d.toUpperCase() }), direction).filter((r) => r !== 'direction')).toEqual([]);
    });
  });

  it('what the rule changed on the research list: the names a first capital reads are still stored, and no longer make an idea', () => {
    const stored = DIRECTIONS.map((d) => routeOf(firstCapital(d), direction(d))).filter((r) => r.named.some((n) => n.by === 'strict'));
    // 17 of the 74 carry a strict reading with a first capital: each was an idea before this rule
    expect(stored).toHaveLength(17);
    expect(stored.every((r) => r.kind === 'direction')).toBe(true);
    const titled = DIRECTIONS.map((d) => routeOf(titleCase(d), direction(d))).filter((r) => r.named.some((n) => n.by === 'strict'));
    expect(titled).toHaveLength(19);
    const capitals = DIRECTIONS.map((d) => routeOf(d.toUpperCase(), direction(d))).filter((r) => r.named.some((n) => n.by === 'strict'));
    expect(capitals).toHaveLength(25);
  });

  it('the longer area can tell the two apart: on the research list it stands for a name held as a whole phrase, and is an idea for a word that only begins a name', () => {
    const wide = (d) => `the ${titleCase(d)} business`;
    const small = Object.fromEntries(DIRECTIONS.map((d) => [d, short(routeOf(d, direction(wide(d))))]));
    // "global payments" is held as a whole phrase in small letters: the model wrote the player's own phrase back
    expect([small['global payments'], small['first solar power']]).toEqual(['direction', 'direction']);
    // "uranium" names nothing in small letters: "Uranium" inside the model's phrase is a company of the model's own
    expect([small.uranium, small['paper packaging']]).toEqual(['idea (area_words)', 'idea (area_words)']);
    expect(short(routeOf('Global payments', direction(wide('global payments'))))).toBe('direction');
    expect(short(routeOf('Uranium', direction(wide('uranium'))))).toBe('idea (area_words)');
  });
});
