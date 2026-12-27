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
//     imports the openings or the function that makes the sentence, by any chain of imports (read by the house parser, so an import in
//     backticks is seen and one in a comment is not), and no file there holds one written out.
//   - openingOf: "the row in; the whole sentence, the quoted half, and the half from "If" on out", for every kind of plan.
// Every row, company and typed word below is made up.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLANS_HUB_COPY as PLANS, SPARE_PLAN_OPENINGS } from './hubCopy';
import { OPENING_WORDS_MOST, companyOf, openingKeyOf, openingOf, stockOf } from './planBoardModel';
import * as guideModel from './guideModel';
import { importSpecifiersOf, opaqueImportsOf, resolveImport } from '../../../../api/_utils/filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..', '..');
/** A file of the repository as text, read once: the rows that walk the folders ask for the same files more than once. */
const TEXTS = new Map();
function read(rel) {
  if (!TEXTS.has(rel)) TEXTS.set(rel, readFileSync(path.join(REPO, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n'));
  return TEXTS.get(rel);
}
/** The rows that read whole folders get this long: they are slow on a busy machine, and a row that times out says nothing. */
const WALK_MS = 180_000;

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

/**
 * The catalogue's ids, in its own order, read from its file as text. EVERY line between the list's opening and its close is taken for a
 * row (a blank line and a line comment aside), and each must be a row in the one form the file writes them in: its id in single quotes,
 * its words, its symbols. A row written any other way (double quotes, two lines, a spread of another list) is not passed over: it has no
 * id here, and the first row below turns red (review PT-5).
 */
const CATALOGUE_FILE = ['api', '_utils', 'offeredDirections', 'lines.js'].join('/');
const CATALOGUE_OPENS = 'export const CATALOGUE = entries([';
const CATALOGUE_ROW = /^ {2}\['([a-z]+(?:-[a-z]+)*)', '[^']+'(?:, '[A-Z]+')+\],$/;
function catalogueLinesOf(source) {
  const from = source.indexOf(CATALOGUE_OPENS);
  const to = source.indexOf('\n]);', from);
  if (from < 0 || to < 0) return [];
  return source.slice(from + CATALOGUE_OPENS.length, to).split('\n').filter((line) => line.trim() !== '' && !line.trim().startsWith('//'));
}
const catalogueIdsOf = (source) => catalogueLinesOf(source).map((line) => CATALOGUE_ROW.exec(line)?.[1] ?? null);
const IDS = catalogueIdsOf(read(CATALOGUE_FILE));
const COMPANY = 'Northline Grid';
/** Marks a player may type that no plain keyboard letter is, each built from its number. */
const [ELLIPSIS, EM_DASH, EN_DASH, CURLY_OPEN, CURLY_CLOSE, IDEOGRAPHIC_STOP, WIDE_QUESTION, ARABIC_QUESTION, DANDA] = [0x2026, 0x2014, 0x2013, 0x201c, 0x201d, 0x3002, 0xff1f, 0x061f, 0x0964].map((n) => String.fromCodePoint(n));
const said = (line) => line.replace('{company}', COMPANY);
const offeredRow = (offerId, over = {}) => ({ symbol: 'NRTL', name: COMPANY, direction: 'A made-up area', cameFrom: { kind: 'offered', offerId }, ...over });

describe('the thirty-six openings, by the catalogue\'s own ids', () => {
  it('the catalogue\'s file is read: thirty-six rows, every one in the file\'s one form, thirty-six ids, all different', () => {
    const source = read(CATALOGUE_FILE);
    // the list is in the file once, and so is its close: the reading cannot stop at another list's
    expect([source.split(CATALOGUE_OPENS).length - 1, source.split('\n]);').length - 1]).toEqual([1, 1]);
    expect(catalogueLinesOf(source).filter((line) => !CATALOGUE_ROW.test(line))).toEqual([]);
    expect(IDS).toHaveLength(36);
    expect(IDS).not.toContain(null);
    expect(new Set(IDS).size).toBe(36);
    for (const id of IDS) expect(id, id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
  });
  it('the control: a row the reading cannot take for a row is seen, however it is written; a comment and a blank line are no row', () => {
    const list = (...rows) => `${CATALOGUE_OPENS}\n${rows.join('\n')}\n]);\n`;
    const row = "  ['made-up-area', 'A made-up area', 'AAAA', 'BBBB'],";
    expect(catalogueIdsOf(list(row, '', '  // a note between two rows', row.replace('made-up', 'another')))).toEqual(['made-up-area', 'another-area']);
    for (const odd of [
      '  ["made-up-area", "A made-up area", "AAAA"],', "  ['made-up-area', 'A made-up area'],", "['made-up-area', 'A made-up area', 'AAAA'],",
      "  ['made-up-area',", '  ...MORE_ROWS,', "  ['Made-Up', 'A made-up area', 'AAAA'],", "  ['made-up-area', 'A made-up area', 'AAAA'], ['another-area', 'Another', 'BBBB'],",
    ]) expect(catalogueIdsOf(list(row, odd)), odd).toEqual(['made-up-area', null]);
    expect(catalogueIdsOf('export const OTHER = entries([\n]);\n')).toEqual([]);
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
  }, WALK_MS);
});

describe('rule 5: an opening never reaches the server', () => {
  const TOPS = ['api', 'functions'].filter((top) => existsSync(path.join(REPO, top)));
  const listed = TOPS.flatMap((top) => readdirSync(path.join(REPO, top), { recursive: true }).map((name) => `${top}/${String(name).split(path.sep).join('/')}`))
    .filter((rel) => !/(?:^|\/)node_modules\//.test(rel));
  /** The code files of the server, tests and fixtures included. */
  const files = listed.filter((rel) => /\.(?:[mc]?jsx?|tsx?)$/.test(rel));
  /** The other files there that hold text a prompt or a line could be read from. */
  const pages = listed.filter((rel) => /\.(?:json|txt|md|html|ya?ml|csv)$/i.test(rel));
  /** A test, or a file that only a test's setup is made of: no prompt, search, log line or event is made there. */
  const isTestOnly = (rel) => /\.test\.[mc]?jsx?$/.test(rel) || /(?:^|\/)__(?:tests|fixtures|testsupport|mocks)__\//.test(rel);
  /** The two files of the openings: the words, and the function that makes the sentence. */
  const HUB = 'src/components/CommandCenter/hub';
  const OPENINGS = [`${HUB}/hubCopy.js`, `${HUB}/planBoardModel.js`];
  const NAMES_OPENINGS = /(?:^|\/)(?:hubCopy|planBoardModel)(?:\.[mc]?jsx?)?(?:[?#].*)?$/;
  /** Each sentence up to its company, and from it on, and the fixed words of the two typed lines: a file that holds one has an opening written out. */
  const WRITTEN = [...Object.values(APPROVED), ...Object.values(APPROVED_SPARES)].flatMap((line) => line.split('{company}')).filter((part) => part.length > 20)
    .concat(['If you are right, ', 'If demand goes up, ', 'You asked about "', 'You said "']);

  /**
   * The files a file imports, as the house parser reads them (static, dynamic, required; in any quotes; never one in a comment), each
   * resolved to a file of the repository; null for a package or a page of data. `madeUp`: files that exist only in a row below, by path.
   */
  function importsOf(rel, text = read(rel), madeUp = {}) {
    const from = path.join(REPO, ...rel.split('/'));
    return importSpecifiersOf(text, rel).map((spec) => {
      const beside = spec.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)) : null;
      if (beside !== null && Object.hasOwn(madeUp, beside)) return beside;
      const file = resolveImport(from, spec, REPO);
      return file === null ? null : path.relative(REPO, file).split(path.sep).join('/');
    });
  }
  /**
   * Everything the `roots` reach by any chain of imports. `edgesOf(rel)` hands the files a file imports; `opaqueOf(rel)` what it loads that
   * no static reading can follow.
   * @returns {{ reached: Map<string, string|null>, opaque: string[] }}  each file reached with the file that led to it, and every file
   *          reached that loads something no reading can follow
   */
  function walk(roots, edgesOf, opaqueOf) {
    const reached = new Map(roots.map((rel) => [rel, null]));
    const opaque = [];
    const queue = [...roots];
    while (queue.length > 0) {
      const at = queue.pop();
      if (opaqueOf(at).length > 0) opaque.push(at);
      for (const to of edgesOf(at)) {
        if (to !== null && !reached.has(to)) { reached.set(to, at); queue.push(to); }
      }
    }
    return { reached, opaque };
  }
  /** How a file was reached, back to its root: what a red row prints. */
  const chainTo = (reached, rel) => { const chain = [rel]; while (reached.get(chain[0]) != null) chain.unshift(reached.get(chain[0])); return chain.join(' -> '); };

  let server = null;
  beforeAll(() => {
    const roots = files.filter((rel) => !isTestOnly(rel));
    server = { roots, ...walk(roots, (rel) => importsOf(rel), (rel) => opaqueImportsOf(read(rel), rel)) };
  }, WALK_MS);

  it('no file of the server reaches the openings\' words or the function that makes the sentence, by any chain of imports', () => {
    expect(TOPS).toContain('api');
    expect(server.roots.length).toBeGreaterThan(900);
    // the walk is no empty walk: it follows the server's files into the app's own, where the openings live
    const inApp = [...server.reached.keys()].filter((rel) => rel.startsWith('src/'));
    expect(inApp.length).toBeGreaterThan(50);
    expect(inApp).toContain('src/constants/sharedResearch.js');
    for (const rel of OPENINGS) expect(existsSync(path.join(REPO, ...rel.split('/'))), rel).toBe(true);
    expect(OPENINGS.filter((rel) => server.reached.has(rel)).map((rel) => chainTo(server.reached, rel))).toEqual([]);
  }, WALK_MS);
  it('and no file it reaches loads a module by a path no reading can follow: nothing is passed that cannot be read', () => {
    expect(server.opaque).toEqual([]);
  }, WALK_MS);
  it('no file under api/ or functions/, a test included, names either file in an import of its own', () => {
    expect(files.length).toBeGreaterThan(2000);
    /** The plain reading, kept beside the parser's for the tests' files: an import in any quotes, wherever it stands. */
    const namedIn = (code) => [...code.matchAll(/\b(?:from|import|require)\s*\(?\s*(['"`])([^'"`\n]+)\1/g)].map((m) => m[2]);
    expect(files.filter((rel) => namedIn(read(rel)).some((spec) => NAMES_OPENINGS.test(spec)))).toEqual([]);
    for (const planted of [
      "import { PLANS_HUB_COPY } from '../../src/components/CommandCenter/hub/hubCopy';",
      "import { openingOf } from '../../src/components/CommandCenter/hub/planBoardModel.js';",
      "const { openingOf } = await import('../../src/components/CommandCenter/hub/planBoardModel');",
      'const { openingOf } = await import(`../../src/components/CommandCenter/hub/planBoardModel.js`);',
      "const copy = require('../../src/components/CommandCenter/hub/hubCopy.js');",
    ]) expect(namedIn(planted).some((spec) => NAMES_OPENINGS.test(spec)), planted).toBe(true);
  }, WALK_MS);
  it('and none holds an opening written out, in a prompt, a line, a page of data or anywhere else', () => {
    expect(WRITTEN.length).toBeGreaterThan(36);
    expect(pages.length).toBeGreaterThan(20);
    expect([...files, ...pages].filter((rel) => { const text = read(rel); return WRITTEN.some((part) => text.includes(part)); })).toEqual([]);
    // the control: a sentence written out is seen, with its company or with a name in its place, and so is each typed line's opening
    for (const planted of [
      'const prompt = `If the world needs more metal, ${name} sells more.`;', '{ "line": "If more people have surgery, hospitals need more devices, and Northline sells more." }',
      'const line = `You said "${words}" If you are right, ${name} does more business.`;', "log(`You said \"${words}\"`);", 'const line = `You asked about "${words}"`;',
      "const tail = 'If demand goes up, ' + name;",
    ]) expect(WRITTEN.some((part) => planted.includes(part)), planted).toBe(true);
    expect(WRITTEN.some((part) => "return { kind: 'offered', offerId };".includes(part))).toBe(false);
  }, WALK_MS);

  // The walk and the reading, proven on a made-up graph: each way a server file could come to hold the openings is seen.
  describe('the control: a made-up server', () => {
    const at = (name) => `api/made-up/${name}`;
    /** The walk over made-up files: `sources` is { path: text }; an import of a file that is not among them is followed into the repository. */
    const walkOf = (sources, roots) => walk(roots, (rel) => importsOf(rel, sources[rel] ?? read(rel), sources), (rel) => opaqueImportsOf(sources[rel] ?? read(rel), rel));
    const reachesOpenings = (sources, roots = Object.keys(sources)) => OPENINGS.some((rel) => walkOf(sources, roots).reached.has(rel));
    const TO_HUB = '../../src/components/CommandCenter/hub';

    it.each([
      ['a plain import of the words', `import { PLANS_HUB_COPY } from '${TO_HUB}/hubCopy.js';`],
      ['a plain import of the function, with no extension', `import { openingOf } from '${TO_HUB}/planBoardModel';`],
      ['an import in backticks, awaited', `export async function line(row) { const { openingOf } = await import(\`${TO_HUB}/planBoardModel.js\`); return openingOf(row); }`],
      ['a require', `const { openingOf } = require('${TO_HUB}/planBoardModel.js');`],
      ['the names handed on from the hub\'s own file', `export { openingOf } from '${TO_HUB}/planBoardModel.js';`],
      ['a file of the hub that hands the function on (the guide\'s model)', `import { opens } from '${TO_HUB}/guideModel.js';`],
      ['an import for its effect alone', `import '${TO_HUB}/hubCopy.js';`],
    ])('%s is seen', (_name, text) => {
      expect(reachesOpenings({ [at('prompt.js')]: text })).toBe(true);
    });
    it('a chain through a file of the server and a file of the app is followed to its end', () => {
      const sources = { [at('prompt.js')]: "import { helper } from './helper.js';", [at('helper.js')]: `export { openingOf as helper } from '${TO_HUB}/planBoardModel.js';` };
      const { reached } = walkOf(sources, [at('prompt.js')]);
      expect(chainTo(reached, OPENINGS[1])).toBe(`${at('prompt.js')} -> ${at('helper.js')} -> ${OPENINGS[1]}`);
    });
    it('what is no import is not taken for one: the files\' names in a comment or in a line of text, and the row\'s own facts', () => {
      for (const text of [
        `// import { openingOf } from '${TO_HUB}/planBoardModel.js';\nexport const a = 1;`,
        `/* const copy = require('${TO_HUB}/hubCopy.js'); */\nexport const a = 1;`,
        `export const note = "import { openingOf } from '${TO_HUB}/planBoardModel.js'";`,
        "import { startedFromOf } from '../_utils/directionPlans/startedFrom.js';\nexport const cameFrom = (row) => row.cameFrom; // hubCopy holds the words",
      ]) expect(reachesOpenings({ [at('prompt.js')]: text }), text).toBe(false);
    });
    it('a path put together as the program runs cannot be followed, and is reported for that', () => {
      const text = `export const load = (name) => import('${TO_HUB}/' + name + '.js');`;
      expect(walkOf({ [at('prompt.js')]: text }, [at('prompt.js')]).opaque).toEqual([at('prompt.js')]);
      expect(walkOf({ [at('prompt.js')]: "import { startedFromOf } from '../_utils/directionPlans/startedFrom.js';" }, [at('prompt.js')]).opaque).toEqual([]);
    });
    it('a test may read the hub\'s model, and the tests that do are no part of the server: only a test or its fixture is left out of the walk', () => {
      expect(['api/_utils/x.test.js', 'api/_utils/__fixtures__/world.js', 'api/x/__testsupport__/y.js', 'api/x.test.mjs'].every(isTestOnly)).toBe(true);
      expect(['api/_utils/x.js', 'api/forge/shared-research.js', 'api/_utils/testing.js', 'api/_utils/fixtures/world.js', 'api/_utils/contest.js'].some(isTestOnly)).toBe(false);
    });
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
    ['a colon and a semicolon, the same', 'The grid is full:;', 'The grid is full.'],
    ['spaces around', '   The grid is full  ', 'The grid is full.'],
    ['a line break and a row of spaces inside', 'The grid\n is   full', 'The grid is full.'],
    ['a quote mark of their own', 'They said "full"', 'They said "full".'],
    // review PW-1: a mark left hanging AFTER the player's own end mark goes, and no second mark is put in its place
    ['a dash after a full stop', 'The grid is full. -', 'The grid is full.'],
    ['a comma after a full stop', 'The grid is full.,', 'The grid is full.'],
    ['a dash after a question mark', 'Is the grid full? -', 'Is the grid full?'],
    ['a dash and spaces after the mark of words that trail off', `The grid is full${ELLIPSIS} - `, `The grid is full${ELLIPSIS}`],
    // review PW-3: a dash of any length is a dash
    ['a long dash, which ends nothing', `The grid is full ${EM_DASH}`, 'The grid is full.'],
    ['a middle dash, the same', `The grid is full${EN_DASH}`, 'The grid is full.'],
    ['a long dash after a full stop', `The grid is full. ${EM_DASH}`, 'The grid is full.'],
    // review PW-2: what closes the words after their end mark stays, and no full stop follows it
    ['a quote mark closing after the full stop', 'He said "stop."', 'He said "stop."'],
    ['a single quote mark closing after a question mark', "They asked 'is it full?'", "They asked 'is it full?'"],
    ['a bracket closing after the full stop', '(The grid is full.)', '(The grid is full.)'],
    ['a curly quote mark closing after the full stop', `He said ${CURLY_OPEN}stop.${CURLY_CLOSE}`, `He said ${CURLY_OPEN}stop.${CURLY_CLOSE}`],
    ['a bracket closing words that have no end mark', 'The grid (all of it)', 'The grid (all of it).'],
    // review PW-4: the mark that ends a sentence in another script is the player's own end mark
    ['a full stop of another script', `The grid is full${IDEOGRAPHIC_STOP}`, `The grid is full${IDEOGRAPHIC_STOP}`],
    ['a wide question mark', `Is the grid full${WIDE_QUESTION}`, `Is the grid full${WIDE_QUESTION}`],
    ['a question mark written right to left', `Is the grid full${ARABIC_QUESTION}`, `Is the grid full${ARABIC_QUESTION}`],
    ['a danda', `The grid is full${DANDA}`, `The grid is full${DANDA}`],
    // words that are nothing but marks are left as typed
    ['nothing but dashes', '---', '---.'],
    ['nothing but a comma', ',', ',.'],
  ])('%s: %j is quoted as %j, for a thought and for an area', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
    expect(openingOf(row('area', typed)).said).toBe(`You asked about "${quoted}"`);
  });
  it('the characters those rows are written with are the ones meant (each is built from its number, so no tool can swap it)', () => {
    expect([ELLIPSIS, EM_DASH, EN_DASH, CURLY_OPEN, CURLY_CLOSE, IDEOGRAPHIC_STOP, WIDE_QUESTION, ARABIC_QUESTION, DANDA].map((c) => c.codePointAt(0).toString(16)))
      .toEqual(['2026', '2014', '2013', '201c', '201d', '3002', 'ff1f', '61f', '964']);
  });
  it('words of spaces alone are no words: nothing opens the plan, and nothing is thrown for a thing that is no text', () => {
    for (const typed of ['   ', '\n', ' \t ', 7, true, {}, ['The grid is full']]) for (const kind of ['thought', 'area']) expect(openingOf(row(kind, typed)), `${kind} ${JSON.stringify(typed)}`).toBeNull();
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
      // and so does any mark left there: the mark of a cut is the one mark the words end in (reviews PW-1, PW-3, PW-4)
      for (const mark of ['.', '?', '!', ';', ':', ' -', ` ${EM_DASH}`, EN_DASH, ELLIPSIS, IDEOGRAPHIC_STOP, '. -', '?,']) {
        const typed = `${'abcde '.repeat(22)}abcd${mark} abcdefghijklmnop more`;
        expect([...typed].length, mark).toBeGreaterThan(OPENING_WORDS_MOST);
        expect(openingOf(row('thought', typed), MOST).said, mark).toBe(`You said "${'abcde '.repeat(22)}abcd${ELLIPSIS}"`);
      }
    });
    it('words of exactly 140 characters that end in a hanging mark are said whole, without it, and with a full stop', () => {
      const typed = `${wordsOf(138)} -`;
      expect(typed).toHaveLength(140);
      expect(openingOf(row('thought', typed), MOST).said).toBe(`You said "${wordsOf(138)}."`);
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
