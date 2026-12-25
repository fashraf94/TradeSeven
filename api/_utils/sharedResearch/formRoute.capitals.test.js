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
    // a word with a capital after its first letter is not a first capital: nothing more is loosened
    'FedEx trucks and vans',
    ['Trucks Like FedEx', 'trucks like FedEx'],
    'iPhone cases and covers',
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
  ])('%s', (_what, sentence, area, route) => {
    expect(short(routeOf(sentence, direction(area)))).toBe(route);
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
});
