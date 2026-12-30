// api/_utils/directionPlans/named.test.js
//
// THE COMPANIES A DIRECTION'S RESEARCH FOUND, WHEN NO PLAN CAME OF IT (named.js; the go of 29 Dec 2026). A company is
// named when four things hold, and each is held here with the other three in place:
//   1. the first look named it as one of the area's own, and kept it for one of five reasons and no other;
//   2. it is on the session's list;
//   3. its name stands in what the research read, not only its ticker;
//   4. what a tap writes is read back as that one company. Held for every company of the wider list, not for a sample.
// How a run ends with them, and in which endings alone, is runEnding.test.js. The write that keeps them, and the four
// answers that carry them, are held through the route: api/forge/shared-research.namedCompanies.route.test.js.
// No store and no model. Every finding and every title here is made up; the companies are real, for the lists they are on.

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
// What a player reads on a button: the server's copy of the screen's rule, held equal to it by companyShortName.test.js.
import { shortNameOf } from '../../../src/constants/companyShortName.js';
import { displayNameOf, readFormInput } from '../sharedResearch/form.js';
import { FORM_FINDING_KINDS } from '../sharedResearch/formSchema.js';
import { OBSERVATION_MAX, cleanPlayerText } from '../sharedResearch/session.js';
import { RESEARCH_SESSION_UNIVERSE, symbolsHoldingWord } from '../sharedResearch/sessionUniverse.js';
// The dependency-surface guard for the one module named.js takes from src/ (constants/companyShortName.js; BUILD_RULES section 4): it is loaded
// here as the server loads it, and is never mocked.
import { NAMED_MAX, NAMED_REASONS, areaFoundIn, nameStandsIn, namedIn, namedViewOf, tapTextOf, textsReadIn } from './named.js';

// The wider list, as it ships; one row turns it back. And each company by its listed name; one row lists a company under another one's.
const flags = vi.hoisted(() => ({ universe: 'on', listedAs: {} }));
vi.mock('../../../src/config/sharedResearchFlags.js', async (importOriginal) => ({ ...(await importOriginal()), get SHARED_RESEARCH_UNIVERSE_MODE() { return flags.universe; } }));
vi.mock('../sharedResearch/form.js', async (importOriginal) => { const form = await importOriginal(); return { ...form, displayNameOf: (symbol) => flags.listedAs[symbol] ?? form.displayNameOf(symbol) }; });
beforeEach(() => { Object.assign(flags, { universe: 'on', listedAs: {} }); });

const UID = 'u1';
const URLS = [1, 2, 3].map((n) => `https://news${n}.example.com/story`);
const item = (n, title) => ({ index: n, url: URLS[n - 1], title, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [] });
/** A sourced finding from page `n` of this session's search. */
const finding = (fact, more = {}, n = 1) => ({ findingId: `f_${fact.length}_${n}`, kind: 'coverage', fact, status: 'verified', supersedes: null, source: { recordKind: 'retrieval', url: URLS[n - 1] }, ...more });
const kept = (symbol, reason = 'area_not_proposed') => ({ symbol, name: displayNameOf(symbol), reason });
const seller = (symbol) => ({ symbol, name: displayNameOf(symbol) });
/** A direction's session at the end of its first look: the area's companies, and what it kept each of them for. */
const session = ({ sellers = ['DAL'], context = sellers.map((s) => kept(s)), items = [item(1, 'A story'), item(2, 'Another story')], universe = 'research', kind = 'direction' } = {}) => ({
  sessionId: 's-1', userId: UID, universe, exchanges: [{ who: 'player', kind: 'step', text: 'Airlines' }, { who: 'partner', kind: 'step', retrieval: { items } }],
  form: { route: { state: 'read', kind }, areaSellers: sellers.map(seller), context, candidates: [] },
});
const recordOf = (...findings) => ({ userId: UID, findings });
const symbolsNamed = (s, record) => namedIn({ session: s, record }).map((c) => c.symbol);
/**
 * Every company of the wider list, asked of the list a session keeps to: each symbol there can be of one to four letters, each company that shares
 * a word of its name with one of those, and by name the few that neither leads to. (Only its own files may name the module that holds the list, a
 * test included.) How many there are is held below.
 */
const EVERY = (() => {
  const found = new Set(['BRK-B', 'CMCSA', 'RYAAY', 'AKO-A', 'AKO-B', 'MOG-A', 'MOG-B']);
  let symbols = [''];
  for (let letters = 1; letters <= 4; letters += 1) {
    symbols = symbols.flatMap((s) => [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => s + letter));
    for (const s of symbols) if (RESEARCH_SESSION_UNIVERSE.has(s)) found.add(s);
  }
  // what joins it on the way is walked too
  for (const s of found) for (const word of displayNameOf(s).split(/[^\p{L}\p{N}]+/u)) for (const other of symbolsHoldingWord(word.toLowerCase(), { research: true })) found.add(other);
  return [...found];
})();
const DELTA = recordOf(finding('Delta Air Lines flies more people than last year.'));

describe('1 · the area\'s own, kept for one of five reasons', () => {
  // read from the form's own file: a reason it gains has to be placed here, on one side or the other
  const source = readFileSync(new URL('../sharedResearch/form.js', import.meta.url), 'utf8');
  const table = source.match(/const CONTEXT_REASONS = Object\.freeze\(\{([\s\S]*?)\r?\n\}\);/)[1];
  const REASONS = [...[...table.matchAll(/^ {2}(\w+): '/gm)].map((m) => m[1]), 'unsupported', 'link_names_many'];
  const NEVER = ['payer', 'both_lists', 'role', 'off_list', 'named_by_player', 'premise', 'not_in_flow', 'not_proposed', 'over_limit', 'loses', 'area_not_seller'];

  it('the five, and every other reason the form knows', () => {
    expect(NAMED_REASONS).toEqual(['area_not_proposed', 'unsupported', 'link_names_many', 'no_sells_line', 'sells_removed']);
    expect([...REASONS].sort()).toEqual([...NAMED_REASONS, ...NEVER].sort());
    expect(Object.isFrozen(NAMED_REASONS)).toBe(true);
  });
  it.each(NAMED_REASONS)('kept as %s: named', (reason) => {
    expect(symbolsNamed(session({ context: [kept('DAL', reason)] }), DELTA)).toEqual(['DAL']);
  });
  it.each(NEVER)('kept as %s: never, also where another entry has one of the five', (reason) => {
    expect(symbolsNamed(session({ context: [kept('DAL', reason)] }), DELTA)).toEqual([]);
    for (const context of [[kept('DAL', reason), kept('DAL')], [kept('DAL'), kept('DAL', reason)]]) expect(symbolsNamed(session({ context }), DELTA)).toEqual([]);
  });
  it('one of the area\'s companies that the first look kept for nothing it says, and one it kept that is not the area\'s: neither', () => {
    expect(symbolsNamed(session({ context: [] }), DELTA)).toEqual([]);
    expect(symbolsNamed(session({ context: [kept('UAL')] }), DELTA)).toEqual([]);
    expect(symbolsNamed(session({ sellers: [], context: [kept('DAL')] }), DELTA)).toEqual([]);
  });
  it('a company marked as losing under its other share class is one marked as losing', () => {
    const facts = recordOf(finding('Alphabet sells ads.'), finding('Meta Platforms sells ads.', {}, 2));
    const sellers = ['GOOGL', 'GOOG', 'META'];
    expect(symbolsNamed(session({ sellers }), facts)).toEqual(['GOOGL', 'META']);
    expect(symbolsNamed(session({ sellers, context: [kept('GOOGL'), kept('GOOG', 'loses'), kept('META')] }), facts)).toEqual(['META']);
    expect(symbolsNamed(session({ sellers, context: [kept('GOOGL', 'loses'), kept('GOOG'), kept('META')] }), facts)).toEqual(['META']);
  });
  it('only a direction has them: words read as an idea, a company or nothing have none', () => {
    for (const kind of ['idea', 'company', 'none', null]) expect(areaFoundIn(session({ kind }))).toEqual([]);
    for (const none of [null, undefined, {}, { form: null }, { form: { route: { kind: 'direction' } } }]) expect(areaFoundIn(none)).toEqual([]);
  });
});

describe('2 · on the session\'s list', () => {
  it('a company with no symbol, or one no list holds: never', () => {
    const none = session({ sellers: [] });
    none.form.areaSellers = [{ symbol: null, name: 'Emirates' }, { symbol: 'ZZZZ', name: 'Zed Air' }, null, seller('DAL')];
    none.form.context = [{ symbol: null, name: 'Emirates', reason: 'area_not_proposed' }, { symbol: 'ZZZZ', name: 'Zed Air', reason: 'area_not_proposed' }, kept('DAL')];
    expect(symbolsNamed(none, recordOf(finding('Emirates, Zed Air and Delta Air Lines fly more people.')))).toEqual(['DAL']);
  });
  it('a session on the game\'s own list knows none of the wider list\'s companies', () => {
    const facts = recordOf(finding('Delta Air Lines and NVIDIA both grew.'));
    const both = { sellers: ['DAL', 'NVDA'] };
    expect(symbolsNamed(session(both), facts)).toEqual(['DAL', 'NVDA']);
    expect(symbolsNamed(session({ ...both, universe: null }), facts)).toEqual(['NVDA']);
  });
});

describe('3 · its name stands in what was read, not only its ticker', () => {
  it.each([
    // the exam's own fault: the letters stood for the owner of British Airways
    ['IAG', 'British Airways owner IAG ordered fifty jets.', false],
    ['IAG', 'IAG, IAG.L and $IAG rose after the group spoke.', false],
    ['IAG', 'IAMGold raised its output again.', true],
    ['DAL', 'DAL rose 4 percent after the report.', false],
    ['DAL', 'Shares of DAL and UAL rose.', false],
    ['DAL', 'Delta Air Lines Inc (DAL) added flights.', true],
    ['DAL', 'Delta raised its forecast for the year.', true],
    ['DAL', 'The river delta flooded again.', false],
    // the ticker is a word of the name: with the name's next word it is the name, alone it is the ticker
    ['CVS', 'CVS Health opened more clinics.', true],
    ['CVS', 'CVS opened more clinics.', false],
    ['AES', 'The AES Corporation built it.', true],
    ['AES', 'Investors like the AES yield.', false],
    ['BRK-B', 'BRK.B and BRK-B closed higher.', false],
    ['BRK-B', 'Berkshire Hathaway bought more shares.', true],
    ['CAT', 'The cat food market grew, and CAT rose.', false],
    ['CAT', 'Caterpillar sold more machines.', true],
    ['ECO', 'Owners are ordering ECO tankers.', true],
    // a mark beside the ticker makes no name of it
    ['DAL', 'Load factors rose at AAL&DAL&UAL.', false],
    ['CME', 'A CME-led group bid for the exchange.', false],
    ['GOLD', 'GOLD-backed funds drew cash.', false],
    // between the ticker and the name's next word stands what a listed name has there, and no end of a sentence
    ['GE', 'GE Aerospace\u2019s orders grew.', true],
    ['YUM', 'YUM! BRANDS INC opened more stores.', true],
    ['KKR', 'KKR & Co. Inc. raised a new fund.', true],
    ['JD', 'JD.COM opened more stores.', true],
    ['ITT', 'ITT, Inc. raised its forecast.', true],
    ['BIO', 'BIO-RAD LABORATORIES RAISED ITS OUTLOOK', true],
    ['CSX', 'CSX Corp moved more freight.', true],
    ['CSX', 'CSX Corporation moved more freight.', true],
    ['CSX', 'CSX moved more freight.', false],
    // the word before it may be one cut short; and with one word of the name beside it the ticker is not the whole of it yet
    ['JOE', 'ST. JOE BUILT MORE HOMES', true],
    ['JOE', 'JOE Company sold more mugs.', false],
    ['CVS', 'Investors sold CVS. Health stocks rose.', false],
    ['CVS', 'Investors sold CVS: health stocks fell.', false],
    // the ticker is a part of a word of the name, or of a longer one in a headline all in capitals: that word stays whole
    ['T', 'AT&T raised its prices.', true],
    ['NOW', 'SERVICENOW RAISED ITS OUTLOOK', true],
    ['AERO', 'GRUPO AEROMÉXICO ADDED FLIGHTS', true],
    // the strict reader does not find this one: its whole listed name does, whatever stands beside it
    ['CCK', 'Crown Holdings Inc makes more cans.', true],
    ['CCK', 'Analysts like Crown Holdings Inc, and more.', true],
    ['CCK', 'The Crown Holdings Inc shares rose.', true],
    ['CCK', 'Crown Holdings makes more cans.', false],
    // a listed name inside the longer name of another company is that other company's
    ['VERX', 'Vertex Pharmaceuticals raised its forecast.', false],
    ['VERX', 'Vertex Pharmaceuticals and Moderna raised their forecasts.', false],
    ['VERX', 'Vertex raised its forecast.', true],
    ['VERX', 'Vertex, Inc. raised its forecast.', true],
    // and it is a name only as it is written
    ['VERX', 'The vertex of the price curve moved.', false],
    ['XYZ', 'H&R Block, Inc. raised its forecast.', false],
    ['XYZ', 'Block, Inc. raised its forecast.', true],
    // a name that is the ticker letter for letter says no more than the ticker
    ['RH', 'RH opened a store.', false],
    ['RH', 'RH', false],
  ])('%s in "%s": %s', (symbol, text, named) => {
    expect(nameStandsIn(text, symbol)).toBe(named);
    expect(symbolsNamed(session({ sellers: [symbol] }), recordOf(finding(text)))).toEqual(named ? [symbol] : []);
  });
  it('for every company of the wider list: its ticker, however it is written, names none; its listed name names each but the one that is its ticker', () => {
    const alone = (t) => [
      `Shares of ${t} rose.`, `The airline (${t}) rose.`, `NYSE: ${t}`, `$${t} and #${t} rose.`, `${t}'s orders`, `${t}\u2019s orders`, `${t}.L and ${t}:US`, `a ${t}-led group`, `the pre-${t} era`,
      `AAL&${t}&UAL`, `XX/${t}/YY`, `XX_${t}_YY`, `${t}: orders rose`, `${t} \u2013 orders`, `at ${t}. Demand was strong`, `${t} ${t}`, `"${t}"`, `${t} stock`, `${t}`,
    ].join(' | ');
    expect(EVERY.filter((symbol) => nameStandsIn(alone(symbol), symbol))).toEqual([]);
    const named = (name) => [`${name} raised its forecast.`, `Analysts like ${name}, and others.`, `${name} and Walmart grew.`, `The ${name} shares rose.`];
    expect(EVERY.filter((symbol) => !named(displayNameOf(symbol)).every((text) => nameStandsIn(text, symbol)))).toEqual(['RH']);
  }, 60_000);

  it('in the title of a page a finding came from; not in one that no finding came from', () => {
    const items = [item(1, 'Delta adds more flights'), item(2, 'United adds more flights')];
    const facts = recordOf(finding('The airline added forty flights.'));
    expect(symbolsNamed(session({ sellers: ['DAL', 'UAL'], items }), facts)).toEqual(['DAL']);
    expect(textsReadIn({ session: session({ items }), record: facts })).toEqual(['The airline added forty flights.', 'Delta adds more flights']);
  });
  it.each(FORM_FINDING_KINDS)('in a finding of each kind the form writes (%s), by the finding\'s own words', (kind) => {
    for (const fact of ['Delta Air Lines flies more people than last year.', ...(kind === 'relationship' ? ['Supplier · Delta Air Lines flies more people than last year.'] : [])]) {
      expect(symbolsNamed(session(), recordOf(finding(fact, { kind }))), fact).toEqual(['DAL']);
    }
    expect(symbolsNamed(session(), recordOf(finding('The airline flies more people than last year.', { kind })))).toEqual([]);
  });
  it.each([
    ['it was not verified', { status: 'unverified' }],
    ['it is the model\'s own conclusion', { kind: 'inference' }],
    ['it does not come from a search', { source: { recordKind: 'dialogue', url: URLS[0] } }],
    ['its page is from no search of this session', { source: { recordKind: 'retrieval', url: 'https://elsewhere.example.com/story' } }],
  ])('not in a finding that is no sourced one: %s', (_why, more) => {
    expect(symbolsNamed(session(), DELTA)).toEqual(['DAL']);
    expect(symbolsNamed(session(), recordOf(finding('Delta Air Lines flies more people than last year.', more)))).toEqual([]);
  });
  it('not in one a later finding took the place of', () => {
    const old = finding('Delta Air Lines flies more people than last year.');
    expect(symbolsNamed(session(), recordOf(old, finding('The airline flies more people.', { supersedes: old.findingId }, 2)))).toEqual([]);
  });
  it('not in the words our own code put in front of a finding: the role, and the company the model said it is about', () => {
    const said = 'Supplier · Delta Air Lines: The group ordered fifty jets.';
    for (const kind of ['relationship', 'product']) {
      expect(symbolsNamed(session(), recordOf(finding(said, { kind })))).toEqual([]);
      expect(symbolsNamed(session(), recordOf(finding('Supplier · IAG: Delta Air Lines ordered fifty jets.', { kind })))).toEqual(['DAL']);
      // a colon of the finding's own looks the same, so what stands before that is left out as well
      expect(symbolsNamed(session(), recordOf(finding('Supplier · Delta Air Lines said one thing: more people fly.', { kind, symbol: 'DAL' })))).toEqual([]);
    }
    // in a finding of another kind what stands before a colon was read
    expect(symbolsNamed(session(), recordOf(finding('Delta Air Lines: more people fly.')))).toEqual(['DAL']);
    // a role with no company behind it goes too
    expect(textsReadIn({ session: session({ items: [] }), record: recordOf(finding('Supplier · Delta flies more people.', { kind: 'relationship' })) })).toEqual([]);
    expect(textsReadIn({ session: session(), record: recordOf(finding('Supplier · Delta flies more people.', { kind: 'relationship' })) })[0]).toBe('Delta flies more people.');
  });
  it('no record, or one with nothing in it: none', () => {
    for (const record of [null, {}, recordOf()]) expect(namedIn({ session: session(), record })).toEqual([]);
  });
});

describe('4 · what a tap writes', () => {
  /** As a start reads typed words: cleaned first, then read on the list a new session opens with (shared-research.js openForm). */
  const readBack = (text) => readFormInput(cleanPlayerText(text, OBSERVATION_MAX), { universe: RESEARCH_SESSION_UNIVERSE });

  it('for every company of the wider list: its listed name or its ticker, read back as that one company', () => {
    // all of them: the nightly prices count the same 2,469
    expect([EVERY.length, EVERY.filter((symbol) => !RESEARCH_SESSION_UNIVERSE.has(symbol))]).toEqual([2469, []]);
    const wrote = EVERY.map((symbol) => [symbol, tapTextOf(symbol, UID)]);
    expect(wrote.filter(([, text]) => text === null).map(([symbol]) => symbol), 'companies no text is read back as').toEqual([]);
    const wrong = wrote.filter(([symbol, text]) => {
      const read = readBack(text);
      return read.read !== 'ticker' || read.symbol !== symbol || ![displayNameOf(symbol), symbol].includes(text);
    });
    expect(wrong).toEqual([]);
    // most are written by name; the ticker stands in only where the name is not read back
    const byTicker = wrote.filter(([symbol, text]) => text === symbol && displayNameOf(symbol) !== symbol);
    expect(byTicker.length).toBeLessThan(EVERY.length / 10);
    for (const [symbol] of byTicker) expect(readBack(displayNameOf(symbol)).symbol ?? null, symbol).not.toBe(symbol);
  }, 60_000);
  it.each([
    ['DAL', 'Delta Air Lines Inc'], ['NVDA', 'NVIDIA Corporation'], ['PKG', 'Packaging Corp of America'],
    // the listed name is not read back as this one company: another begins the same way, or shares it
    ['KO', 'KO'], ['AAPL', 'AAPL'], ['FDX', 'FDX'], ['GOOGL', 'GOOGL'], ['GOOG', 'GOOG'], ['ASML', 'ASML'],
  ])('%s: "%s"', (symbol, text) => {
    expect(tapTextOf(symbol, UID)).toBe(text);
  });
  // the go's point 2 of its section 3: "The box never gets the short name"
  it.each([['HPQ', 'HP', 'HP Inc'], ['AGBK', 'AGI', 'AGI Inc'], ['RES', 'RPC', 'RPC Inc']])('%s, whose short name "%s" is another company\'s ticker: "%s"', (symbol, short, text) => {
    expect(shortNameOf(displayNameOf(symbol))).toBe(short);
    expect(readBack(short)).toMatchObject({ read: 'ticker', symbol: short });
    expect(tapTextOf(symbol, UID)).toBe(text);
    expect(readBack(text)).toMatchObject({ read: 'ticker', symbol });
  });
  it('a listed name that is read as another company is never written: the ticker stands in its place', () => {
    // no company of the list has such a name (the row over all of them); a new list can bring one
    flags.listedAs = { AAL: 'Delta Air Lines Inc' };
    expect(readBack('Delta Air Lines Inc')).toMatchObject({ read: 'ticker', symbol: 'DAL' });
    expect([tapTextOf('AAL', UID), tapTextOf('DAL', UID)]).toEqual(['AAL', 'Delta Air Lines Inc']);
  });
  it('a company that no text is read back as is not named: a player whose starts read the game\'s own list', () => {
    const [s, facts] = [session({ sellers: ['DAL', 'NVDA'] }), recordOf(finding('Delta Air Lines and NVIDIA both grew.'))];
    expect(symbolsNamed(s, facts)).toEqual(['DAL', 'NVDA']);
    flags.universe = 'off';
    expect(tapTextOf('DAL', UID)).toBeNull();
    expect(symbolsNamed(s, facts)).toEqual(['NVDA']);
  });
});

describe('the ones that stand', () => {
  const AIRLINES = ['UAL', 'DAL', 'LUV', 'ALK', 'JBLU'];
  const FACTS = recordOf(finding('Delta Air Lines, United Airlines, Southwest Airlines, Alaska Air Group and JetBlue Airways fly more people.'));

  it('three at the most, in the order the first look named them; one that does not pass gives its place to the next', () => {
    expect(NAMED_MAX).toBe(3);
    expect(symbolsNamed(session({ sellers: AIRLINES }), FACTS)).toEqual(['UAL', 'DAL', 'LUV']);
    // the reasons are kept in an order of their own: one that was proposed first has its reason last
    expect(symbolsNamed(session({ sellers: AIRLINES, context: [...AIRLINES.slice(1).map((s) => kept(s)), kept('UAL', 'unsupported')] }), FACTS)).toEqual(['UAL', 'DAL', 'LUV']);
    expect(symbolsNamed(session({ sellers: AIRLINES, context: AIRLINES.map((s) => kept(s, s === 'DAL' ? 'loses' : 'area_not_proposed')) }), FACTS)).toEqual(['UAL', 'LUV', 'ALK']);
    expect(symbolsNamed(session({ sellers: ['LUV', 'LUV', 'DAL'] }), FACTS)).toEqual(['LUV', 'DAL']);
  });
  it('symbol and listed name, and nothing else of what the first look knew', () => {
    expect(namedIn({ session: session({ sellers: ['DAL', 'LUV'] }), record: FACTS })).toEqual([{ symbol: 'DAL', name: 'Delta Air Lines Inc' }, { symbol: 'LUV', name: 'Southwest Airlines Company' }]);
  });
  // the go's point 3 of its section 3
  it.each([
    [['GOOGL', 'GOOG', 'META'], 'Alphabet and Meta Platforms sell ads.', ['GOOGL', 'META']],
    [['GOOG', 'GOOGL', 'META'], 'Alphabet and Meta Platforms sell ads.', ['GOOG', 'META']],
    [['MOG-A', 'MOG-B', 'BA'], 'Moog sells flight controls to Boeing.', ['MOG-A', 'BA']],
    [['GOOGL', 'GOOG', 'META', 'BA'], 'Alphabet, Meta Platforms and Boeing hired.', ['GOOGL', 'META', 'BA']],
  ])('of two with the same short name the first, and it takes one place: %j', (sellers, fact, named) => {
    expect(symbolsNamed(session({ sellers }), recordOf(finding(fact)))).toEqual(named);
  });

  it('as a screen is sent them: each with what a tap writes; one the list does not read back any more is left out', () => {
    const named = [{ symbol: 'KO', name: 'The Coca-Cola Company' }, { symbol: 'DAL', name: 'Delta Air Lines Inc' }];
    expect(namedViewOf({ named }, UID)).toEqual([{ symbol: 'KO', name: 'The Coca-Cola Company', write: 'KO' }, { symbol: 'DAL', name: 'Delta Air Lines Inc', write: 'Delta Air Lines Inc' }]);
    flags.universe = 'off';
    expect(namedViewOf({ named }, UID).map((c) => c.symbol)).toEqual(['KO']);
    for (const run of [null, undefined, {}, { named: null }, { named: [] }]) expect(namedViewOf(run, UID)).toEqual([]);
  });
});
