// src/components/CommandCenter/hub/planOpenings.test.js
//
// THE SENTENCE A PLAN OPENS WITH (plain plan ideas, Part A; the plan thread's go of 27 Dec 2026). The words are the founder's, approved on a
// card on Dec 27, 2026 ("Yes, use them as written"); this file holds them word for word, by the catalogue's own ids.
//   - THE THIRTY-SIX: every id of the catalogue has its approved sentence, and no sentence stands under another id. The ids are READ FROM THE
//     CATALOGUE'S OWN FILE, as text: its folder names each file that may import it, and no file under src/ is one (offeredDirectionsImportGuard.test.js), a test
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
import { importSpecifiersOf, opaqueImportsOf, resolveImport, stripComments } from '../../../../api/_utils/filmRoom/__fixtures__/jsSource.js';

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
// The second review round's characters (PX-2, PX-3, PX-4): a picture, the sign that is drawn as one and the mark that makes it so, the mark
// that sets which way the writing runs, the two halves of a flag, a skin tone, the commas and the colon of other scripts, a true minus sign.
const [ROCKET, DOUBLE_BANG, AS_PICTURE, RUNS_LEFT, FLAG_U, FLAG_S, THUMB, SKIN_TONE, WIDE_COMMA, WIDE_COLON, ARABIC_COMMA, ARABIC_SEMICOLON, IDEOGRAPHIC_COMMA, MINUS] =
  [0x1f680, 0x203c, 0xfe0f, 0x200f, 0x1f1fa, 0x1f1f8, 0x1f44d, 0x1f3fd, 0xff0c, 0xff1a, 0x060c, 0x061b, 0x3001, 0x2212].map((n) => String.fromCodePoint(n));
// The third review round's characters (PZ-1, PZ-3, PZ-9, PZ-11): the brackets of other scripts, the angle quote marks, the two hyphens no
// keyboard has a key for (the plain one and the one that never breaks), and three characters that draw nothing.
const [WIDE_OPEN, WIDE_CLOSE, LENTICULAR_OPEN, LENTICULAR_CLOSE, ANGLE_OPEN, ANGLE_CLOSE, CORNER_OPEN, CORNER_CLOSE, GUILLEMET_OPEN, GUILLEMET_CLOSE, HYPHEN, FIXED_HYPHEN, NO_WIDTH_SPACE, RUNS_RIGHT, WORD_JOINER] =
  [0xff08, 0xff09, 0x3010, 0x3011, 0x300a, 0x300b, 0x300c, 0x300d, 0xab, 0xbb, 0x2010, 0x2011, 0x200b, 0x200e, 0x2060].map((n) => String.fromCodePoint(n));
// The curly single quote marks (the plan thread's ruling on Part A's question 5); the closing one is the curly apostrophe too.
const [SINGLE_OPEN, SINGLE_CLOSE] = [0x2018, 0x2019].map((n) => String.fromCodePoint(n));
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
      expect(openingOf(offeredRow(id, { direction: 'Soda' })).whole, id).toBe(`Your direction: "Soda." If demand goes up, ${COMPANY} does more business.`);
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
    .concat(['If you are right, ', 'If demand goes up, ', 'Your direction: "', 'You said "']);
  /** A text with its quote marks bare: a file may write one with a backslash before it (a line inside a line, a page of data). */
  const unescaped = (text) => text.replace(/\\+(?=["'`])/g, '');
  const holdsOpening = (text) => { const plain = unescaped(text); return WRITTEN.some((part) => text.includes(part) || plain.includes(part)); };
  /** Whether a file's code names either file of the openings. What a comment says is left out (the house parser's reading). */
  const FILE_NAMED = /hubCopy|planBoardModel/;
  const namesOpeningsIn = (text, rel) => FILE_NAMED.test(text) && FILE_NAMED.test(stripComments(text, rel));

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
  // Review PY-6. A file can hold the words without importing them: by reading the words' file as text, or by a call under another name. So
  // neither file is named in the CODE of any file of the server or of the app the server reaches; in a comment it may be.
  it('and none names either file in its code at all: not in a path it reads as text, nor in a call under another name', () => {
    expect([...server.reached.keys()].filter((rel) => namesOpeningsIn(read(rel), rel))).toEqual([]);
    for (const planted of [
      "const words = readFileSync(new URL('../../../src/components/CommandCenter/hub/hubCopy.js', import.meta.url), 'utf8');",
      "const load = require; const copy = load('../../src/components/CommandCenter/hub/hubCopy');",
      "const { openingOf } = createRequire(import.meta.url)('../../src/components/CommandCenter/hub/planBoardModel.js');",
      "const at = path.join(root, 'src', 'components', 'CommandCenter', 'hub', 'planBoardModel.js');",
    ]) expect(namesOpeningsIn(planted, 'api/made-up/prompt.js'), planted).toBe(true);
    // a comment may name them, and one does today
    expect(namesOpeningsIn("// its words are the screen's, hub/hubCopy.js\nexport const a = 1;", 'api/made-up/prompt.js')).toBe(false);
    expect(read('api/_utils/directionPlans/startedFrom.js')).toMatch(/hubCopy/);
    expect(server.reached.has('api/_utils/directionPlans/startedFrom.js')).toBe(true);
  }, WALK_MS);
  it('and none holds an opening written out, in a prompt, a line, a page of data or anywhere else: no file of the server, a test included, and no file of the app that the server reaches', () => {
    expect(WRITTEN.length).toBeGreaterThan(36);
    expect(pages.length).toBeGreaterThan(20);
    // review PY-2: the files of the app that the server's own files import are read too
    const inApp = [...server.reached.keys()].filter((rel) => !TOPS.some((top) => rel.startsWith(`${top}/`)));
    expect(inApp.length).toBeGreaterThan(50);
    expect([...new Set([...files, ...pages, ...inApp])].filter((rel) => holdsOpening(read(rel)))).toEqual([]);
    // the control: a sentence written out is seen, with its company or with a name in its place, and so is each typed line's opening
    for (const planted of [
      'const prompt = `If the world needs more metal, ${name} sells more.`;', '{ "line": "If more people have surgery, hospitals need more devices, and Northline sells more." }',
      'const line = `You said "${words}" If you are right, ${name} does more business.`;', "log(`You said \"${words}\"`);", 'const line = `Your direction: "${words}"`;',
      "const tail = 'If demand goes up, ' + name;",
      // review PY-7: the quote mark written with a backslash before it, as a page of data or a line inside a line writes it
      '{ "line": "You said \\"the grid is full.\\"" }', 'const line = "Your direction: \\"" + words + "\\"";', "const line = 'You said \\\"' + words;",
    ]) expect(holdsOpening(planted), planted).toBe(true);
    expect(holdsOpening("return { kind: 'offered', offerId };")).toBe(false);
  }, WALK_MS);
  it('a file of the app that the server reaches is read like a file of the server: the control, on a made-up one', () => {
    const line = APPROVED['nuclear-power'].replace('{company}', '${name}');
    const sources = { 'api/made-up/prompt.js': "import { LINES } from '../../src/constants/madeUpLines.js';", 'src/constants/madeUpLines.js': `export const LINES = { nuclear: (name) => \`${line}\` };` };
    const { reached } = walk(['api/made-up/prompt.js'], (rel) => importsOf(rel, sources[rel] ?? read(rel), sources), () => []);
    expect([...reached.keys()].sort()).toEqual(['api/made-up/prompt.js', 'src/constants/madeUpLines.js']);
    expect([...reached.keys()].filter((rel) => holdsOpening(sources[rel] ?? read(rel)))).toEqual(['src/constants/madeUpLines.js']);
  });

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
      kind: 'area', whole: `Your direction: "Power for data centers." ${THEN.area}`, said: 'Your direction: "Power for data centers."', then: THEN.area,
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
    ['a square bracket closing after the full stop', '[The grid is full.]', '[The grid is full.]'],
    // review PX-2: what stands after the player's end mark and ends nothing does not hide the mark: no second full stop
    ['a picture after an exclamation mark', `The grid is full! ${ROCKET}`, `The grid is full! ${ROCKET}`],
    ['two pictures and a space after a full stop', `The grid is full. ${ROCKET} ${ROCKET}`, `The grid is full. ${ROCKET} ${ROCKET}`],
    ['a picture with a skin tone after a full stop', `The grid is full.${THUMB}${SKIN_TONE}`, `The grid is full.${THUMB}${SKIN_TONE}`],
    ['a flag after an exclamation mark', `The grid is full! ${FLAG_U}${FLAG_S}`, `The grid is full! ${FLAG_U}${FLAG_S}`],
    ['an exclamation sign drawn as a picture', `The grid is full${DOUBLE_BANG}${AS_PICTURE}`, `The grid is full${DOUBLE_BANG}${AS_PICTURE}`],
    ['a question mark written right to left, then the mark that sets the way the writing runs', `Is the grid full${ARABIC_QUESTION}${RUNS_LEFT}`, `Is the grid full${ARABIC_QUESTION}${RUNS_LEFT}`],
    ['a picture after words that have no end mark', `The grid is full ${ROCKET}`, `The grid is full ${ROCKET}.`],
    ['a word after the end mark, which is no end', 'Is the grid full? yes', 'Is the grid full? yes.'],
    // review PX-3: a comma, a colon or a semicolon of any script ends nothing
    ['a wide comma', `The grid is full${WIDE_COMMA}`, 'The grid is full.'],
    ['a wide colon', `The grid is full${WIDE_COLON}`, 'The grid is full.'],
    ['a comma written right to left', `The grid is full${ARABIC_COMMA}`, 'The grid is full.'],
    ['a semicolon written right to left', `The grid is full${ARABIC_SEMICOLON}`, 'The grid is full.'],
    ['a comma of another script', `The grid is full${IDEOGRAPHIC_COMMA}`, 'The grid is full.'],
    ['a wide comma after a full stop', `The grid is full.${WIDE_COMMA}`, 'The grid is full.'],
    // review PX-4: one hyphen or minus sign right after a word is the word's own; standing apart, or doubled, it is a dash
    ['a hyphen that is the last word\'s own', 'Nothing rated below A-', 'Nothing rated below A-.'],
    ['a minus sign in a sign', 'Oil moves +/-', 'Oil moves +/-.'],
    ['a true minus sign right after a word', `Nothing rated below A${MINUS}`, `Nothing rated below A${MINUS}.`],
    ['a word left open with a hyphen', 'The grid is well-', 'The grid is well-.'],
    ['a true minus sign standing apart', `The grid is full ${MINUS}`, 'The grid is full.'],
    ['two hyphens typed for a dash', 'The grid is full--', 'The grid is full.'],
    ['a hyphen right after a full stop', 'The grid is full.-', 'The grid is full.'],
    ['a hyphen right after a comma', 'The grid is full,-', 'The grid is full.'],
    ['a hyphen after a long dash', `The grid is full${EM_DASH}-`, 'The grid is full.'],
    ['a hyphen apart, after a word that keeps its own', 'Nothing rated below A- -', 'Nothing rated below A-.'],
    // review PX-5: words that are nothing but hanging marks keep them all, and get the full stop like any words with no end mark
    ['nothing but dashes', '---', '---.'],
    ['nothing but a comma', ',', ',.'],
    ['nothing but one hyphen', '-', '-.'],
    ['nothing but dashes and a space', '- -', '- -.'],
    ['nothing but a wide comma', WIDE_COMMA, `${WIDE_COMMA}.`],
    ['nothing but full stops, which are end marks', '...', '...'],
    // review PZ-1: a bracket of any script that closes the words after their end mark stays, and no full stop follows it
    ['a wide bracket closing after a full stop of its script', `${WIDE_OPEN}full${IDEOGRAPHIC_STOP}${WIDE_CLOSE}`, `${WIDE_OPEN}full${IDEOGRAPHIC_STOP}${WIDE_CLOSE}`],
    ['a lenticular bracket closing after the full stop', `${LENTICULAR_OPEN}full.${LENTICULAR_CLOSE}`, `${LENTICULAR_OPEN}full.${LENTICULAR_CLOSE}`],
    ['an angle bracket closing after a question mark', `${ANGLE_OPEN}full?${ANGLE_CLOSE}`, `${ANGLE_OPEN}full?${ANGLE_CLOSE}`],
    ['a corner bracket, which is a quote mark too', `${CORNER_OPEN}full${IDEOGRAPHIC_STOP}${CORNER_CLOSE}`, `${CORNER_OPEN}full${IDEOGRAPHIC_STOP}${CORNER_CLOSE}`],
    ['a wide bracket closing words that have no end mark', `The grid ${WIDE_OPEN}all of it${WIDE_CLOSE}`, `The grid ${WIDE_OPEN}all of it${WIDE_CLOSE}.`],
    // review PZ-2, as the plan thread ruled it (Part A's question 7): the words have their own end mark when no letter and no figure
    // stands after their last one. A face typed with marks is quoted as typed, with no full stop added
    ['a face typed with marks after an exclamation mark', 'To the moon! :)', 'To the moon! :)'],
    ['a winking face after a full stop', 'The grid is full. ;)', 'The grid is full. ;)'],
    ['a sad face after a question mark', 'Is the grid full? :(', 'Is the grid full? :('],
    ['a face with a nose', 'To the moon! :-)', 'To the moon! :-)'],
    ['a face of marks and a low line', 'The grid is full. ^_^', 'The grid is full. ^_^'],
    ['signs after the end mark', 'The grid is full! ++', 'The grid is full! ++'],
    ['a bracket that opens after the end mark', 'The grid is full. (', 'The grid is full. ('],
    ['a face, then a dash that hangs', 'To the moon! :) -', 'To the moon! :)'],
    ['a face, then a comma that hangs', 'To the moon! :),', 'To the moon! :)'],
    ['a face made with a letter, which is more words', 'To the moon! :D', 'To the moon! :D.'],
    ['a figure after the end mark, which is more words', 'The grid is full! +1', 'The grid is full! +1.'],
    ['a point inside a figure, which ends nothing', 'Version 2.0', 'Version 2.0.'],
    ['a point inside a figure, then the words\' own full stop', 'Version 2.0.', 'Version 2.0.'],
    ['a face with no end mark before it', 'To the moon :)', 'To the moon :).'],
    // review PZ-8: a comma before a picture is not at the end, and stays; the full stop the words lack follows the picture
    ['a comma, then a picture', `The grid is full, ${ROCKET}`, `The grid is full, ${ROCKET}.`],
    // review PZ-11: rules that had no row
    ['a hyphen right after the mark of words that trail off', `The grid is full${ELLIPSIS}-`, `The grid is full${ELLIPSIS}`],
    ['a hyphen no keyboard has, standing apart', `The grid is full ${HYPHEN}`, 'The grid is full.'],
    ['the same hyphen as the last word\'s own', `Nothing rated below A${HYPHEN}`, `Nothing rated below A${HYPHEN}.`],
    ['a hyphen that never breaks, standing apart', `The grid is full ${FIXED_HYPHEN}`, 'The grid is full.'],
    ['the same hyphen as the last word\'s own, too', `Nothing rated below A${FIXED_HYPHEN}`, `Nothing rated below A${FIXED_HYPHEN}.`],
    ['two of them, typed for a dash', `The grid is full${FIXED_HYPHEN}${FIXED_HYPHEN}`, 'The grid is full.'],
  ])('%s: %j is quoted as %j, for a thought and for an area', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
    expect(openingOf(row('area', typed)).said).toBe(`Your direction: "${quoted}"`);
  });
  // The plan thread's ruling on Part A's question 5 (the words' owner's condition): ONE pair of quote marks typed around all of the words
  // is taken off before the sentence quotes them. A pair: the words begin and end with marks that match (straight or curly, double or
  // single), and neither mark stands anywhere between them.
  it.each([
    ['straight double marks around all of the words', '"The grid is full"', 'The grid is full.'],
    ['the same, with the words\' own full stop inside', '"The grid is full."', 'The grid is full.'],
    ['the same, around a question', '"Is the grid full?"', 'Is the grid full?'],
    ['straight single marks', "'The grid is full'", 'The grid is full.'],
    ['curly double marks', `${CURLY_OPEN}The grid is full${CURLY_CLOSE}`, 'The grid is full.'],
    ['curly single marks', `${SINGLE_OPEN}The grid is full.${SINGLE_CLOSE}`, 'The grid is full.'],
    ['spaces inside the pair', '" The grid is full "', 'The grid is full.'],
    ['spaces and a line break around the pair', '  "The grid\n is full"  ', 'The grid is full.'],
    ['marks of another kind inside the pair, which stay', '"He said \'stop\' twice"', "He said 'stop' twice."],
    ['a curly pair inside a straight pair, which stays', `"They call it ${CURLY_OPEN}full${CURLY_CLOSE} now"`, `They call it ${CURLY_OPEN}full${CURLY_CLOSE} now.`],
    ['a face after the end mark, inside the pair', '"To the moon! :)"', 'To the moon! :)'],
    ['a comma that hangs, inside the pair', '"The grid is full,"', 'The grid is full.'],
  ])('a pair around the words goes: %s: %j is quoted as %j, for a thought and for an area', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
    expect(openingOf(row('area', typed)).said).toBe(`Your direction: "${quoted}"`);
  });
  it('with the pair off, the sentence holds two quote marks and no more: its own', () => {
    for (const typed of ['"The grid is full"', "'The grid is full'", `${CURLY_OPEN}The grid is full${CURLY_CLOSE}`, `${SINGLE_OPEN}The grid is full${SINGLE_CLOSE}`]) {
      const { whole } = openingOf(row('thought', typed));
      expect(whole, typed).toBe(`You said "The grid is full." ${THEN.thought}`);
      expect(whole.match(/["'\u201C\u201D\u2018\u2019]/g), typed).toEqual(['"', '"']);
    }
  });
  it.each([
    // the words' owner's own example: the first mark and the last are no pair, and taking them would break the words
    ['two pairs, each around a word', '"Cheap" is the new "premium"', '"Cheap" is the new "premium".'],
    ['two curly pairs, each around a word', `${CURLY_OPEN}Cheap${CURLY_CLOSE} is the new ${CURLY_OPEN}premium${CURLY_CLOSE}`, `${CURLY_OPEN}Cheap${CURLY_CLOSE} is the new ${CURLY_OPEN}premium${CURLY_CLOSE}.`],
    ['two single pairs', "'Cheap' is the new 'premium'", "'Cheap' is the new 'premium'."],
    ['a mark at the start only', '"The grid is full', '"The grid is full.'],
    ['a mark at the end only', 'The grid is full"', 'The grid is full".'],
    ['a pair with the same mark inside it', '"The "grid" is full"', '"The "grid" is full".'],
    ['a curly pair with its opening mark inside it', `${CURLY_OPEN}The ${CURLY_OPEN}grid is full${CURLY_CLOSE}`, `${CURLY_OPEN}The ${CURLY_OPEN}grid is full${CURLY_CLOSE}.`],
    ['a curly pair with its closing mark inside it', `${CURLY_OPEN}The grid${CURLY_CLOSE} is full${CURLY_CLOSE}`, `${CURLY_OPEN}The grid${CURLY_CLOSE} is full${CURLY_CLOSE}.`],
    ['single marks around words with an apostrophe, which is the same mark', "'It's full'", "'It's full'."],
    ['curly single marks around words with a curly apostrophe', `${SINGLE_OPEN}It${SINGLE_CLOSE}s full${SINGLE_CLOSE}`, `${SINGLE_OPEN}It${SINGLE_CLOSE}s full${SINGLE_CLOSE}.`],
    ['a straight mark to open and a curly one to close, which are no pair', `"The grid is full${CURLY_CLOSE}`, `"The grid is full${CURLY_CLOSE}.`],
    ['a curly mark to open and a straight one to close', `${CURLY_OPEN}The grid is full"`, `${CURLY_OPEN}The grid is full".`],
    ['a double mark to open and a single one to close', '"The grid is full\'', '"The grid is full\'.'],
    ['two curly closing marks', `${CURLY_CLOSE}The grid is full${CURLY_CLOSE}`, `${CURLY_CLOSE}The grid is full${CURLY_CLOSE}.`],
    ['angle quote marks, which are no pair of the four', `${GUILLEMET_OPEN}The grid is full${GUILLEMET_CLOSE}`, `${GUILLEMET_OPEN}The grid is full${GUILLEMET_CLOSE}.`],
    ['a pair, then the end mark outside it', '"The grid is full".', '"The grid is full".'],
    ['a pair, then a word', '"The grid is full" I think', '"The grid is full" I think.'],
    ['the same pair twice around all of the words: the mark stands between', '""The grid is full""', '""The grid is full"".'],
    ['a single pair inside a double pair: only one pair is taken, the outer one', '"\'The grid is full\'"', "'The grid is full'."],
    ['a double pair inside a curly pair: the same', `${CURLY_OPEN}"The grid is full"${CURLY_CLOSE}`, '"The grid is full".'],
    ['one mark alone, which is no pair', '"', '".'],
    ['one single mark alone', "'", "'."],
  ])('everything else stays as typed: %s: %j is quoted as %j, for a thought and for an area', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
    expect(openingOf(row('area', typed)).said).toBe(`Your direction: "${quoted}"`);
  });
  it('a pair around nothing leaves no words: nothing opens the plan; a pair around one letter is words', () => {
    for (const typed of ['""', "''", '" "', `${CURLY_OPEN}${CURLY_CLOSE}`, `${SINGLE_OPEN} ${SINGLE_CLOSE}`, `"${NO_WIDTH_SPACE}"`, ` "${NO_WIDTH_SPACE} ${RUNS_LEFT}" `]) {
      for (const kind of ['thought', 'area']) expect(openingOf(row(kind, typed)), `${kind} ${[...typed].map((c) => c.codePointAt(0).toString(16)).join(' ')}`).toBeNull();
    }
    expect(openingOf(row('thought', '"x"')).said).toBe('You said "x."');
    expect(openingOf(row('area', `${CURLY_OPEN}x${CURLY_CLOSE}`)).said).toBe('Your direction: "x."');
  });
  // Listed, not fixed (the plan thread's word on the quoting rule's rare limits): words that begin and end with an apostrophe lose both,
  // and a face typed the other way round loses the colon that hangs at its end.
  it.each([
    ['an apostrophe at each end, which reads as a pair', "'tis the season for sellin'", 'tis the season for sellin.'],
    ['a face typed the other way round', 'To the moon! (:', 'To the moon! ('],
  ])('a listed limit: %s: %j is quoted as %j', (_name, typed, quoted) => {
    expect(openingOf(row('thought', typed)).said).toBe(`You said "${quoted}"`);
  });
  it('the pair goes before the words are counted for the cut: 140 characters inside a pair are said whole, and one more is cut', () => {
    const fits = 'abcd '.repeat(27) + 'abcde';
    expect([...fits]).toHaveLength(140);
    expect(openingOf(row('thought', `"${fits}"`), { most: 140 }).said).toBe(`You said "${fits}."`);
    expect(openingOf(row('thought', `"${fits} more"`), { most: 140 }).said).toBe(`You said "${fits}${ELLIPSIS}"`);
    expect(openingOf(row('area', `${CURLY_OPEN}${fits} more${CURLY_CLOSE}`), { most: 140 }).said).toBe(`Your direction: "${fits}${ELLIPSIS}"`);
  });
  it('an offered direction quotes nothing, so a pair in its text changes nothing; a pair around a company alone opens nothing', () => {
    const offered = openingOf(offeredRow(IDS[0], { direction: '"A made-up area"' }));
    expect(offered.said).toBeNull();
    expect(offered.whole).not.toContain('"');
    expect(openingOf(row('company', '"NRTL"'))).toBeNull();
  });
  it('the characters those rows are written with are the ones meant (each is built from its number, so no tool can swap it)', () => {
    expect([SINGLE_OPEN, SINGLE_CLOSE].map((c) => c.codePointAt(0).toString(16))).toEqual(['2018', '2019']);
    expect([ELLIPSIS, EM_DASH, EN_DASH, CURLY_OPEN, CURLY_CLOSE, IDEOGRAPHIC_STOP, WIDE_QUESTION, ARABIC_QUESTION, DANDA].map((c) => c.codePointAt(0).toString(16)))
      .toEqual(['2026', '2014', '2013', '201c', '201d', '3002', 'ff1f', '61f', '964']);
    expect([ROCKET, DOUBLE_BANG, AS_PICTURE, RUNS_LEFT, FLAG_U, FLAG_S, THUMB, SKIN_TONE, WIDE_COMMA, WIDE_COLON, ARABIC_COMMA, ARABIC_SEMICOLON, IDEOGRAPHIC_COMMA, MINUS].map((c) => c.codePointAt(0).toString(16)))
      .toEqual(['1f680', '203c', 'fe0f', '200f', '1f1fa', '1f1f8', '1f44d', '1f3fd', 'ff0c', 'ff1a', '60c', '61b', '3001', '2212']);
    expect([WIDE_OPEN, WIDE_CLOSE, LENTICULAR_OPEN, LENTICULAR_CLOSE, ANGLE_OPEN, ANGLE_CLOSE, CORNER_OPEN, CORNER_CLOSE, GUILLEMET_OPEN, GUILLEMET_CLOSE, HYPHEN, FIXED_HYPHEN, NO_WIDTH_SPACE, RUNS_RIGHT, WORD_JOINER].map((c) => c.codePointAt(0).toString(16)))
      .toEqual(['ff08', 'ff09', '3010', '3011', '300a', '300b', '300c', '300d', 'ab', 'bb', '2010', '2011', '200b', '200e', '2060']);
  });
  it('no words end in two end marks, and nothing of the player\'s but a hanging mark is dropped: every ending after every kind of words', () => {
    const END_MARK = new RegExp(`[.?!${ELLIPSIS}${IDEOGRAPHIC_STOP}${WIDE_QUESTION}${ARABIC_QUESTION}${DANDA}${DOUBLE_BANG}]`, 'u');
    const TAILS = ['', '.', '?', '!', ELLIPSIS, IDEOGRAPHIC_STOP, ',', ';', ':', ' -', '-', '--', ` ${EM_DASH}`, EN_DASH, WIDE_COMMA, ARABIC_COMMA, '."', '.)', '?]', `! ${ROCKET}`, ` ${ROCKET}`,
      `${DOUBLE_BANG}${AS_PICTURE}`, `${ARABIC_QUESTION}${RUNS_LEFT}`, '. -', '.,', '.-', '?,', `.${WIDE_COMMA}`, `. ${EM_DASH}`, `.${WIDE_CLOSE}`, `?${LENTICULAR_CLOSE}`, `${IDEOGRAPHIC_STOP}${ANGLE_CLOSE}`];
    for (const start of ['The grid is full', 'Nothing rated below A', 'He said "stop', '(all of it', 'x']) for (const tail of TAILS) {
      const typed = `${start}${tail}`;
      const { said } = openingOf(row('thought', typed));
      const quoted = said.slice('You said "'.length, -1);
      // what is quoted is the player's words from their start, less marks dropped at the end, plus at most the one full stop
      const kept = quoted.endsWith('.') && !typed.startsWith(quoted) ? quoted.slice(0, -1) : quoted;
      expect(typed.startsWith(kept), typed).toBe(true);
      expect(kept.startsWith(start), typed).toBe(true);
      // one end mark at most stands in the tail, unless the player typed more themselves
      const marksIn = (text) => [...text].filter((c) => END_MARK.test(c)).length;
      expect(marksIn(quoted.slice(start.length)), typed).toBe(Math.max(1, marksIn(tail)));
    }
  });
  it('words of spaces alone are no words: nothing opens the plan, and nothing is thrown for a thing that is no text', () => {
    for (const typed of ['   ', '\n', ' \t ', 7, true, {}, ['The grid is full']]) for (const kind of ['thought', 'area']) expect(openingOf(row(kind, typed)), `${kind} ${JSON.stringify(typed)}`).toBeNull();
  });
  // review PZ-9: the server keeps typed words made of characters that draw nothing (it trims spaces only); on the screen they are no words
  it('words of characters that draw nothing are no words either: nothing opens the plan; one letter among them is words', () => {
    for (const typed of [NO_WIDTH_SPACE, `${NO_WIDTH_SPACE}${NO_WIDTH_SPACE}`, RUNS_RIGHT, WORD_JOINER, AS_PICTURE, `${NO_WIDTH_SPACE} ${RUNS_LEFT}`]) {
      for (const kind of ['thought', 'area']) expect(openingOf(row(kind, typed)), `${kind} ${[...typed].map((c) => c.codePointAt(0).toString(16)).join(' ')}`).toBeNull();
    }
    expect(openingOf(row('thought', `${NO_WIDTH_SPACE}x${NO_WIDTH_SPACE}`)).said).toBe(`You said "${NO_WIDTH_SPACE}x${NO_WIDTH_SPACE}."`);
    expect(openingOf(row('area', `${RUNS_RIGHT}.`)).said).toBe(`Your direction: "${RUNS_RIGHT}."`);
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
      // (the last three: marks in layers, which come off layer by layer until a word is reached)
      for (const mark of ['.', '?', '!', ';', ':', ' -', ` ${EM_DASH}`, EN_DASH, ELLIPSIS, IDEOGRAPHIC_STOP, '. -', '?,', '.,.', ', .', '?" -']) {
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
    // review PX-1 (ruling D5): an end mark the cut leaves goes with what closes after it, so no full stop stands before the mark of a cut
    it.each([
      ['a quote mark closing after a full stop', '"no."', '"no'],
      ['a bracket closing after a full stop', '(yes.)', '(yes'],
      ['a square bracket closing after a question mark', '[yes?]', '[yes'],
      ['a curly quote mark closing after a full stop', `${CURLY_OPEN}no.${CURLY_CLOSE}`, `${CURLY_OPEN}no`],
      ['a quote mark and a bracket closing after a full stop', '("no.")', '("no'],
      ['a comma after a closing quote mark after a full stop', '"no.",', '"no'],
      ['a wide comma', `abcd${WIDE_COMMA}`, 'abcd'],
      ['a comma written right to left', `abcd${ARABIC_COMMA}`, 'abcd'],
      ['two hyphens typed for a dash', 'abcd--', 'abcd'],
      ['a quote mark closing words that have no end mark, which stays', '"no"', '"no"'],
      ['a hyphen that is the word\'s own, which stays', 'abc-', 'abc-'],
      ['a picture after an exclamation mark, which stays', `ab! ${ROCKET}`, `ab! ${ROCKET}`],
      // review PZ-1: a bracket of any script closes like a plain one
      ['a wide bracket closing after a full stop of its script', `${WIDE_OPEN}no${IDEOGRAPHIC_STOP}${WIDE_CLOSE}`, `${WIDE_OPEN}no`],
      // review PZ-3: a space or a picture after the end mark stands between it and the cut, and then all of it stays as typed
      ['an angle quote mark closing after a full stop and a space, which all stay', `${GUILLEMET_OPEN} no. ${GUILLEMET_CLOSE}`, `${GUILLEMET_OPEN} no. ${GUILLEMET_CLOSE}`],
      ['a picture after a full stop, which stays with its full stop', `ab. ${ROCKET}`, `ab. ${ROCKET}`],
      // review PZ-11: a character that draws nothing after the end mark goes with it
      ['the mark that sets the way the writing runs, after a full stop', `abcd.${RUNS_LEFT}`, 'abcd'],
    ])('at the cut, %s: %j is left as %j, and "\u2026" is the one mark that ends the words', (_name, last, left) => {
      const typed = `${'abcde '.repeat(22)}${last} abcdefghijklmnop more`;
      // the row's own shape: `last` stands whole before the cut, and the cut falls in the long word after it
      expect([...`${'abcde '.repeat(22)}${last}`].length).toBeLessThan(OPENING_WORDS_MOST);
      expect([...`${'abcde '.repeat(22)}${last} abcdefghijklmno`].length).toBeGreaterThan(OPENING_WORDS_MOST);
      const { said } = openingOf(row('thought', typed), MOST);
      expect(said).toBe(`You said "${'abcde '.repeat(22)}${left}${ELLIPSIS}"`);
      expect(said).not.toMatch(new RegExp(`[.?!]["')\\]${CURLY_CLOSE}]*${ELLIPSIS}`));
    });
    // review PX-6 (A3, "the last whole word"): a word is whole at the cut when what follows it is a space or only marks that end it
    it.each([
      ['a comma', ', more'],
      ['a full stop', '. More'],
      ['a full stop and a closing quote mark', '." More'],
      ['a question mark', '? More'],
      ['a long dash', `${EM_DASH} more`],
      ['a closing bracket', ') more'],
      ['a wide comma', `${WIDE_COMMA} more`],
      ['the end mark of words that trail off', `${ELLIPSIS} more`],
      ['a square closing bracket', '] more'], // review PZ-11
      ['a wide closing bracket', `${WIDE_CLOSE} more`], // review PZ-1
    ])('a word that ends exactly at the cut is whole when %s and a space follow it', (_name, after) => {
      const typed = `${'abcde '.repeat(23)}ab${after} words here`;
      expect([...`${'abcde '.repeat(23)}ab`]).toHaveLength(OPENING_WORDS_MOST);
      expect(openingOf(row('thought', typed), MOST).said).toBe(`You said "${'abcde '.repeat(23)}ab${ELLIPSIS}"`);
    });
    it.each([
      ['a letter', 'c more'],
      ['a hyphen and the rest of the word', '-known more'],
      ['a hyphen that is the word\'s own, then a space', '- more'],
      // review PZ-10: the sign alone, then a space (with a letter after it the row passed whatever the rule said of the sign)
      ['a true minus sign that is the word\'s own, then a space', `${MINUS} more`],
      ['a true minus sign and the rest of the word', `${MINUS}x more`],
      ['a hyphen no keyboard has, then a space', `${HYPHEN} more`], // review PZ-11
      ['a hyphen that never breaks, then a space', `${FIXED_HYPHEN} more`],
      ['a picture', `${ROCKET} more`],
      ['a comma inside a figure (a thousand is never cut to a one)', ',000 more'],
      ['a full stop inside a figure', '.5 more'],
      ['a long dash and the next word, with no space', `${EM_DASH}more`],
    ])('and is no whole word when %s follows it: it goes too', (_name, after) => {
      const typed = `${'abcde '.repeat(23)}ab${after} words here`;
      expect(openingOf(row('thought', typed), MOST).said).toBe(`You said "${'abcde '.repeat(23).trimEnd()}${ELLIPSIS}"`);
    });
    it('one word longer than the cut has no whole word to cut at: its first 140 characters', () => {
      expect(openingOf(row('thought', 'x'.repeat(300)), MOST).said).toBe(`You said "${'x'.repeat(140)}\u2026"`);
    });
    it('words past the cut that are nothing but marks are cut as typed: the mark of a cut is added, and nothing is left empty', () => {
      for (const mark of ['.', '-', ',', '!']) {
        expect(openingOf(row('thought', mark.repeat(300)), MOST).said, mark).toBe(`You said "${mark.repeat(140)}${ELLIPSIS}"`);
        expect(openingOf(row('thought', `${`${mark} `.repeat(150)}`), MOST).said, `${mark} with spaces`).toBe(`You said "${`${mark} `.repeat(70).trimEnd()}${ELLIPSIS}"`);
      }
    });
    it('a typed area is cut the same way', () => {
      const typed = `${'abcde '.repeat(23)}abcdefghij klmno`;
      expect(openingOf(row('area', typed), MOST).said).toBe(`Your direction: "${'abcde '.repeat(23).trimEnd()}\u2026"`);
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
      kind: 'area', whole: `Your direction: "A made-up area." ${THEN.area}`, said: 'Your direction: "A made-up area."', then: THEN.area,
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
