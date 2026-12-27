// src/components/CommandCenter/hub/planOpenings.test.js
//
// THE SENTENCE A PLAN OPENS WITH (plain plan ideas, Part A; the plan thread's go of 27 Dec 2026). The words are the founder's, approved on a
// card on Dec 27, 2026 ("Yes, use them as written"); this file holds them word for word, by the catalogue's own ids.
//   - THE THIRTY-SIX: every id of the catalogue has its approved sentence, and no sentence stands under another id. The ids are READ FROM THE
//     CATALOGUE'S OWN FILE, as text: its folder lets no file under src/ or api/ import it (offeredDirectionsImportGuard.test.js), a test
//     included. An id added there with no sentence here turns this file red.
//   - THE TWO TYPED LINES, with straight quotes ("Straight quotes, like every quoted line on screen today"), and THE CUT ("…" is the end mark
//     with no full stop after it, inside the quotes. A typed area is cut the same way").
//   - THE TWO SPARES: "Held in a list of their own": not in the catalogue, and read by no screen file.
//   - RULE 5 of the build: "An opening never reaches a prompt, a search, a log line or the event record." No file under api/ or functions/
//     imports the openings or the function that makes the sentence, and none holds one written out.
//   - openingOf: "the row in; the whole sentence, the quoted half, and the half from "If" on out", for every kind of plan.
// Every row, company and typed word below is made up.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PLANS_HUB_COPY as PLANS, SPARE_PLAN_OPENINGS } from './hubCopy';
import { OPENING_WORDS_MOST, companyOf, openingKeyOf, openingOf, stockOf } from './planBoardModel';
import * as guideModel from './guideModel';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..', '..');
const read = (rel) => readFileSync(path.join(REPO, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

/** The approved page, section 1: the catalogue's id and the sentence, `{company}` where the company's short name goes. */
const APPROVED = Object.freeze({
  'ai-data-center-chips': 'If companies keep spending on AI, they need more computer chips, and {company} sells more.',
  'chip-making-equipment': 'If more chip factories get built, they need more machines, and {company} sells more.',
  'business-software': 'If companies move more of their work onto software, {company} sells more.',
  'cybersecurity-software': 'If companies spend more to keep hackers out, {company} sells more.',
  'surgery-devices': 'If more people have surgery, hospitals need more devices, and {company} sells more.',
  'prescription-medicines': 'If more people take prescription medicine, {company} sells more.',
  'health-insurance': 'If more people sign up for health plans, {company} does more business.',
  'banking-and-lending': 'If people and businesses borrow more, {company} does more business.',
  'card-payments': 'If people pay by card more often, {company} does more business.',
  'exchanges-and-brokerages': 'If people trade stocks more, {company} does more business.',
  'oil-and-gas-production': 'If the world uses more oil and gas, {company} sells more.',
  'oil-and-gas-pipelines': 'If more oil and gas needs moving, {company} does more business.',
  'fuel-refining': 'If people drive and fly more, they burn more fuel, and {company} sells more.',
  'fast-food-and-coffee': 'If people grab food and coffee on the go more often, {company} sells more.',
  'home-building-and-improvement': 'If more people build homes or fix up the ones they have, {company} sells more.',
  'online-shopping': 'If people do more of their shopping online, {company} sells more.',
  'cars-and-electric-vehicles': 'If more people get a new car, {company} sells more.',
  'supermarkets-and-discount-stores': 'If families eat at home more and look for lower prices, {company} sells more.',
  'packaged-food-and-snacks': 'If people reach for snacks and easy meals more often, {company} sells more.',
  'household-goods': 'If families go through more soap, toothpaste and cleaning supplies, {company} sells more.',
  'defense-systems': 'If countries spend more on defense, {company} sells more.',
  'railroads-and-delivery': 'If more goods and packages need moving, {company} does more business.',
  'electric-grid-equipment': 'If more power lines get built and repaired, {company} sells more.',
  'factory-automation': 'If factories hand more of the work to machines, {company} sells more.',
  'industrial-gases-and-chemicals': 'If factories make more goods, they use more gases and chemicals, and {company} sells more.',
  'fertilizer-and-crop-chemicals': 'If farmers plant more crops, they need more fertilizer, and {company} sells more.',
  'copper-gold-and-steel': 'If the world needs more metal, {company} sells more.',
  'electric-utilities': 'If homes and businesses use more electricity, {company} sells more.',
  'data-center-electricity': 'If AI data centers need more electricity, {company} sells more.',
  'nuclear-power': 'If more of our electricity comes from nuclear plants, {company} sells more.',
  'data-centers-and-cell-towers': 'If people use more data on their phones and computers, {company} rents out more space.',
  'warehouses-and-self-storage': 'If people and stores need more room for their things, {company} rents out more space.',
  'apartments-and-senior-housing': 'If more people rent apartments or move into senior homes, {company} does more business.',
  'streaming-video': 'If people spend more on shows and movies, {company} does more business.',
  'mobile-and-home-internet': 'If more people sign up for phone and internet plans, {company} sells more.',
  'online-ads-and-social-media': 'If people spend more time online, businesses run more ads there, and {company} sells more.',
});
/** The approved page's two spares, by the key the list holds each under. */
const APPROVED_SPARES = Object.freeze({
  softDrinks: 'If people drink more soda, {company} sells more.',
  videoGames: 'If people spend more on video games, {company} sells more.',
});

/** The catalogue's ids, in its own order, read from its file as text: each row opens with its id in quotes. */
const CATALOGUE_FILE = ['api', '_utils', 'offeredDirections', 'lines.js'].join('/');
function catalogueIds() {
  const source = read(CATALOGUE_FILE);
  const rows = source.slice(source.indexOf('export const CATALOGUE = entries(['), source.indexOf('\n]);'));
  return [...rows.matchAll(/^ {2}\['([^']+)', '/gm)].map((m) => m[1]);
}
const IDS = catalogueIds();
const COMPANY = 'Northline Grid';
const said = (line) => line.replace('{company}', COMPANY);
const offeredRow = (offerId, over = {}) => ({ symbol: 'NRTL', name: COMPANY, direction: 'A made-up area', cameFrom: { kind: 'offered', offerId }, ...over });

describe('the thirty-six openings, by the catalogue\'s own ids', () => {
  it('the catalogue\'s file is read: thirty-six ids, each one a row\'s first word, all different', () => {
    expect(IDS).toHaveLength(36);
    expect(new Set(IDS).size).toBe(36);
    // the reading is not a guess at the file's shape: it finds exactly the rows the file's own rows are
    expect(read(CATALOGUE_FILE).match(/^ {2}\['[a-z-]+', '[^']+'(?:, '[A-Z]+')+\],$/gm)).toHaveLength(36);
    for (const id of IDS) expect(id, id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
  });

  it('every id of the catalogue has its approved sentence, in the catalogue\'s order, and the page has none for another id', () => {
    expect(Object.keys(APPROVED)).toEqual(IDS);
  });

  it('the words\' table holds a sentence under each id\'s key, and under no other key', () => {
    const keys = IDS.map(openingKeyOf);
    expect(new Set(keys).size).toBe(36);
    expect(Object.keys(PLANS.opening.offered)).toEqual(keys);
    expect([openingKeyOf('ai-data-center-chips'), openingKeyOf('nuclear-power'), openingKeyOf('online-ads-and-social-media')]).toEqual(['aiDataCenterChips', 'nuclearPower', 'onlineAdsAndSocialMedia']);
  });

  it.each(Object.entries(APPROVED))('%s: "%s"', (id, line) => {
    expect(PLANS.opening.offered[openingKeyOf(id)](COMPANY)).toBe(said(line));
    // and that is what a plan from it opens with, whole: nothing is quoted, and the half from "If" on is all of it
    expect(openingOf(offeredRow(id))).toEqual({ kind: 'offered', whole: said(line), said: null, then: said(line) });
  });

  it('the openings\' own rules: the company once; no digit; neither "should" nor "will"; no two alike; each begins with "If" and ends in one of three ways', () => {
    const lines = Object.values(APPROVED);
    for (const line of lines) {
      expect(line.split('{company}'), line).toHaveLength(2);
      expect(line, line).not.toMatch(/\d/);
      expect(line, line).not.toMatch(/\b(?:should|will)\b/i);
      expect(line, line).toMatch(/^If [a-zA-Z]/);
      expect(line, line).toMatch(/\{company\} (?:sells more|does more business|rents out more space)\.$/);
    }
    expect(new Set(lines).size).toBe(36);
    const endings = (tail) => lines.filter((line) => line.endsWith(tail)).length;
    expect([endings('sells more.'), endings('does more business.'), endings('rents out more space.')]).toEqual([26, 8, 2]);
  });

  it('the control: an id with no sentence, and a sentence under a key no id has, are each seen', () => {
    expect(Object.keys(APPROVED)).not.toEqual([...IDS, 'a-new-direction']);
    expect(Object.keys({ ...PLANS.opening.offered, aNewDirection: () => '' })).not.toEqual(IDS.map(openingKeyOf));
    // the key is the id's own, and nothing else is a key: a word in capitals, a digit, a space, a doubled or loose hyphen, a thing that is no string
    for (const bad of ['Nuclear-Power', 'nuclearPower', 'nuclear power', 'nuclear--power', '-nuclear', 'nuclear-', 'nuclear-2', '', null, undefined, 7, {}, ['nuclear-power']]) expect(openingKeyOf(bad), String(bad)).toBeNull();
    for (const name of ['toString', 'constructor', 'hasOwnProperty', '__proto__']) expect(openingOf(offeredRow(name, { direction: null })), name).toBeNull();
  });
});

describe('the two spares', () => {
  it('each as approved, in a list of its own', () => {
    expect(Object.fromEntries(Object.entries(SPARE_PLAN_OPENINGS).map(([key, line]) => [key, line(COMPANY)]))).toEqual(Object.fromEntries(Object.entries(APPROVED_SPARES).map(([key, line]) => [key, said(line)])));
    expect(Object.isFrozen(SPARE_PLAN_OPENINGS)).toBe(true);
  });
  it('neither is in the catalogue, neither is among the thirty-six, and no plan opens with one', () => {
    const keys = IDS.map(openingKeyOf);
    for (const key of Object.keys(SPARE_PLAN_OPENINGS)) {
      expect(keys, key).not.toContain(key);
      expect(Object.keys(PLANS.opening.offered), key).not.toContain(key);
    }
    for (const id of ['soft-drinks', 'video-games']) {
      expect(IDS, id).not.toContain(id);
      // a plan that somehow came from one reads as an area, in the direction's own words: never the spare
      expect(openingOf(offeredRow(id, { direction: 'Soda' })).whole, id).toBe(`You asked about "Soda." If demand goes up, ${COMPANY} does more business.`);
    }
  });
  it('no file of the app reads the list: only the words\' table names it', () => {
    const files = readdirSync(path.join(REPO, 'src'), { recursive: true }).map((name) => `src/${name.split(path.sep).join('/')}`)
      .filter((rel) => /\.(?:[mc]?jsx?|tsx?)$/.test(rel) && !/\.test\.|\/__(?:tests|fixtures|testsupport)__\//.test(rel));
    expect(files.length).toBeGreaterThan(500);
    expect(files.filter((rel) => read(rel).includes('SPARE_PLAN_OPENINGS'))).toEqual(['src/components/CommandCenter/hub/hubCopy.js']);
    // and there it is named once: where it is made
    expect(read('src/components/CommandCenter/hub/hubCopy.js').match(/SPARE_PLAN_OPENINGS/g)).toHaveLength(1);
  });
});

describe('rule 5: an opening never reaches the server', () => {
  const TOPS = ['api', 'functions'].filter((top) => existsSync(path.join(REPO, top)));
  const files = TOPS.flatMap((top) => readdirSync(path.join(REPO, top), { recursive: true }).map((name) => `${top}/${name.split(path.sep).join('/')}`))
    .filter((rel) => /\.(?:[mc]?jsx?|tsx?)$/.test(rel) && !/(?:^|\/)node_modules\//.test(rel));
  /** What a file imports, by any of the three ways. */
  const importsOf = (code) => [...code.matchAll(/\b(?:from|import|require)\s*\(?\s*['"]([^'"\n]+)['"]/g)].map((m) => m[1]);
  /** The two files of the openings: the words, and the function that makes the sentence. */
  const OPENINGS = /(?:^|\/)(?:hubCopy|planBoardModel)(?:\.jsx?)?$/;
  /** Each sentence up to its company, and from it on: a file that holds one has an opening written out. */
  const WRITTEN = [...Object.values(APPROVED), ...Object.values(APPROVED_SPARES)].flatMap((line) => line.split('{company}')).filter((part) => part.length > 20)
    .concat(['If you are right, ', 'If demand goes up, ', 'You asked about "']);

  it('no file under api/ or functions/ imports the openings\' words or the function that makes the sentence', () => {
    expect(TOPS).toContain('api');
    expect(files.length).toBeGreaterThan(1000);
    expect(files.filter((rel) => importsOf(read(rel)).some((spec) => OPENINGS.test(spec)))).toEqual([]);
  });
  it('and none holds an opening written out, in a prompt, a line or anywhere else', () => {
    expect(WRITTEN.length).toBeGreaterThan(36);
    expect(files.filter((rel) => { const code = read(rel); return WRITTEN.some((part) => code.includes(part)); })).toEqual([]);
  });
  it('the control: each way of importing them is seen, and so is a sentence written out; a file that only names the row\'s two facts is not', () => {
    for (const planted of [
      "import { PLANS_HUB_COPY } from '../../src/components/CommandCenter/hub/hubCopy';",
      "import { openingOf } from '../../src/components/CommandCenter/hub/planBoardModel.js';",
      "const { openingOf } = await import('../../src/components/CommandCenter/hub/planBoardModel');",
      "const copy = require('../../src/components/CommandCenter/hub/hubCopy.js');",
    ]) expect(importsOf(planted).some((spec) => OPENINGS.test(spec)), planted).toBe(true);
    expect(importsOf("import { rowViewOf } from './row.js';\nconst cameFrom = row.cameFrom; // hubCopy holds the words").some((spec) => OPENINGS.test(spec))).toBe(false);
    expect(WRITTEN.some((part) => 'const prompt = `If the world needs more metal, ${name} sells more.`;'.includes(part))).toBe(true);
    expect(WRITTEN.some((part) => "return { kind: 'offered', offerId };".includes(part))).toBe(false);
  });
});

describe('the sentence, for every kind of plan', () => {
  const row = (kind, direction, over = {}) => ({ symbol: 'NRTL', name: COMPANY, direction, cameFrom: { kind, offerId: null }, ...over });
  const THEN = { thought: `If you are right, ${COMPANY} does more business.`, area: `If demand goes up, ${COMPANY} does more business.` };

  it('a typed thought: the player\'s words in straight quotes, then the half from "If" on', () => {
    expect(openingOf(row('thought', 'The grid is full'))).toEqual({
      kind: 'thought', whole: `You said "The grid is full." ${THEN.thought}`, said: 'You said "The grid is full."', then: THEN.thought,
    });
  });
  it('a typed area: the same shape, in its own words', () => {
    expect(openingOf(row('area', 'Power for data centers'))).toEqual({
      kind: 'area', whole: `You asked about "Power for data centers." ${THEN.area}`, said: 'You asked about "Power for data centers."', then: THEN.area,
    });
  });
  it('the quotes are the straight ones, and the sentence holds no other kind', () => {
    for (const kind of ['thought', 'area']) {
      const { whole } = openingOf(row(kind, 'The grid is full'));
      expect(whole.match(/"/g)).toHaveLength(2);
      expect(whole).not.toMatch(/[\u201C\u201D\u2018\u2019]/);
    }
  });

  // The mark that ends the player's words is theirs when they wrote one; else the full stop the approved line has, inside the quotes.
  it.each([
    ['no mark', 'The grid is full', 'The grid is full.'],
    ['a full stop', 'The grid is full.', 'The grid is full.'],
    ['a question mark', 'Is the grid full?', 'Is the grid full?'],
    ['an exclamation mark', 'The grid is full!', 'The grid is full!'],
    ['the mark of words that trail off', 'The grid is full\u2026', 'The grid is full\u2026'],
    ['three full stops', 'The grid is full...', 'The grid is full...'],
    ['a comma, which ends nothing', 'The grid is full,', 'The grid is full.'],
    ['a dash, the same', 'The grid is full -', 'The grid is full.'],
    ['spaces around', '   The grid is full  ', 'The grid is full.'],
    ['a line break and a row of spaces inside', 'The grid\n is   full', 'The grid is full.'],
    ['a quote mark of their own', 'They said "full"', 'They said "full".'],
  ])('%s: %j is quoted as %j, for a thought and for an area', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
    expect(openingOf(row('area', typed)).said).toBe(`You asked about "${quoted}"`);
  });

  describe('the cut on the board\'s row', () => {
    const MOST = { most: OPENING_WORDS_MOST };
    /** Words of exactly `n` characters: five-letter words with a space between, the last one as long as it takes. */
    const wordsOf = (n) => { const base = 'abcde '.repeat(60); const cut = base.slice(0, n).trimEnd(); return cut.length === n ? cut : `${cut}${'x'.repeat(n - cut.length)}`; };
    it('pinned: past 140 characters', () => expect(OPENING_WORDS_MOST).toBe(140));
    it('words of 140 characters or fewer are said whole, with their mark; one more and they are cut', () => {
      for (const n of [1, 5, 139, 140]) {
        const typed = wordsOf(n);
        expect(typed).toHaveLength(n);
        expect(openingOf(row('thought', typed), MOST).said, String(n)).toBe(`You said "${typed}."`);
      }
      expect(openingOf(row('thought', wordsOf(141)), MOST).said.endsWith('\u2026"')).toBe(true);
    });
    it('the cut is at the last whole word, "\u2026" is the mark that ends it, and no full stop follows inside the quotes', () => {
      const typed = `${'abcde '.repeat(23)}abcdefghij klmno`; // 138 characters, then a word that runs from 139 to 148
      expect(typed.slice(0, 141)).toBe(`${'abcde '.repeat(23)}abc`);
      const { said, whole } = openingOf(row('thought', typed), MOST);
      expect(said).toBe(`You said "${'abcde '.repeat(23).trimEnd()}\u2026"`);
      expect(whole).toBe(`You said "${'abcde '.repeat(23).trimEnd()}\u2026" ${THEN.thought}`);
      expect(said).not.toMatch(/\u2026\./);
      expect(said).not.toMatch(/\.\u2026/);
    });
    it('a word that ends exactly at the cut is kept; a comma or a full stop left at the end goes', () => {
      const exact = `${'abcde '.repeat(23)}ab more words here`; // the 140th character ends "ab", and a space follows
      expect(exact[140]).toBe(' ');
      expect(openingOf(row('thought', exact), MOST).said).toBe(`You said "${'abcde '.repeat(23)}ab\u2026"`);
      const comma = `${'abcde '.repeat(22)}abcd, abcdefghijklmnop more`; // the last whole word before the cut ends in a comma
      expect(openingOf(row('thought', comma), MOST).said).toBe(`You said "${'abcde '.repeat(22)}abcd\u2026"`);
    });
    it('one word longer than the cut has no whole word to cut at: its first 140 characters', () => {
      expect(openingOf(row('thought', 'x'.repeat(300)), MOST).said).toBe(`You said "${'x'.repeat(140)}\u2026"`);
    });
    it('a typed area is cut the same way', () => {
      const typed = `${'abcde '.repeat(23)}abcdefghij klmno`;
      expect(openingOf(row('area', typed), MOST).said).toBe(`You asked about "${'abcde '.repeat(23).trimEnd()}\u2026"`);
    });
    it('a character of two code units is never cut in half', () => {
      const typed = `${'\u{1F600}'.repeat(139)} ${'\u{1F600}'.repeat(20)}`;
      const { said } = openingOf(row('thought', typed), MOST);
      expect(said).toBe(`You said "${'\u{1F600}'.repeat(139)}\u2026"`);
    });
    it('a plan\'s own page says the words whole, however long: no cut is asked for', () => {
      const typed = wordsOf(400);
      expect(openingOf(row('thought', typed)).said).toBe(`You said "${typed}."`);
      expect(openingOf(row('thought', typed), { most: null }).said).toBe(`You said "${typed}."`);
    });
    it('an offered opening quotes nothing, so nothing of it is cut', () => {
      expect(openingOf(offeredRow('nuclear-power', { direction: wordsOf(400) }), MOST).whole).toBe(said(APPROVED['nuclear-power']));
    });
  });

  it('only a company or a ticker: nothing opens the plan', () => {
    expect(openingOf(row('company', null))).toBeNull();
    // a sentence that named one company keeps its words on the row, and still opens with nothing
    expect(openingOf(row('company', 'Northline will win the grid'))).toBeNull();
  });

  it('an offered direction whose id has no sentence reads as an area, in the direction\'s own words; with no words, nothing', () => {
    expect(openingOf(offeredRow('a-direction-added-later'))).toEqual({
      kind: 'area', whole: `You asked about "A made-up area." ${THEN.area}`, said: 'You asked about "A made-up area."', then: THEN.area,
    });
    expect(openingOf(offeredRow('a-direction-added-later', { direction: null }))).toBeNull();
    expect(openingOf(offeredRow(null))).toMatchObject({ kind: 'area' });
  });

  it('a row that does not say where it came from, or says a thing this build does not know: nothing', () => {
    for (const cameFrom of [undefined, null, { kind: 'somewhere', offerId: null }, {}]) expect(openingOf({ symbol: 'NRTL', name: COMPANY, direction: 'The grid is full', cameFrom }), JSON.stringify(cameFrom)).toBeNull();
    for (const typed of [null, undefined, '']) for (const kind of ['thought', 'area']) expect(openingOf(row(kind, typed)), `${kind} ${typed}`).toBeNull();
    expect(openingOf(null)).toBeNull();
    expect(openingOf(undefined)).toBeNull();
  });

  it('the company is said by its short name, the guide\'s own rule; with no name, by its symbol', () => {
    const named = (name) => ({ name, symbol: 'HD' });
    expect(openingOf({ ...named('The Home Depot, Inc.'), direction: 'Fixing up homes', cameFrom: { kind: 'thought', offerId: null } }).then).toBe('If you are right, Home Depot does more business.');
    expect(openingOf({ ...named('The Home Depot, Inc.'), direction: null, cameFrom: { kind: 'offered', offerId: 'home-building-and-improvement' } }).whole).toBe('If more people build homes or fix up the ones they have, Home Depot sells more.');
    expect(openingOf({ ...named(null), direction: 'Fixing up homes', cameFrom: { kind: 'area', offerId: null } }).then).toBe('If demand goes up, HD does more business.');
    // one rule, not a copy: the guide hands on the board's own
    expect([guideModel.stockOf, guideModel.companyOf]).toEqual([stockOf, companyOf]);
  });

  it('the player\'s words are only ever text in it', () => {
    const typed = '<img src=x onerror=alert(1)> & {company} $& $1';
    expect(openingOf(row('thought', typed)).whole).toBe(`You said "${typed}." ${THEN.thought}`);
  });
});
