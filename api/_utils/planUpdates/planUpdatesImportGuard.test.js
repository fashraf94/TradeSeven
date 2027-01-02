// api/_utils/planUpdates/planUpdatesImportGuard.test.js
//
// Beta task 3.3, the update panel: THE FOLDER'S BOUNDARY, read from the source by the house parser.
//   one door     only source.js loads another task's files (and store.js the plan store's stop, which the event record's
//                census must see called beside its import). Each file's imports, and each name it takes from the door,
//                are pinned: a file that starts to read, or to write, shows here by name
//   one writer   store.js alone writes, and only inside a transaction. The reader, the builder and the route's two
//                functions write nothing
//   no spend     nothing the folder reaches calls a model, a search or a vendor
//   one way in   outside the folder only the research route loads it, through answer.js
//   draft lines  the folder's own lines are a draft until the founder approves them, and are never stored while the
//                check's switch is off: a row here goes red if the switch is turned on before they are approved
//
// It walks api/ and src/ and no other folder.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { LINES_STATUS } from './lines.js';
import { LINES_STATUSES } from './model.js';
import * as source from './source.js';

// It reads api/ and src/ and parses what the folder reaches: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/planUpdates/';
const ROUTE = 'api/forge/shared-research.js';
const slash = (p) => p.replaceAll('\\', '/');

const FILES = ['api', 'src'].flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/') || p.includes('/__testsupport__/');
const code = (f) => stripComments(f.text, f.path);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const product = FILES.filter((f) => f.path.startsWith(LIB) && !isTest(f.path));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);
const short = (p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p);
/** The names a file takes from the door, as written in its one import of it. */
const takenFromDoor = (f) => {
  const found = [...code(f).matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/source\.js'/g)];
  return found.flatMap((m) => m[1].split(',').map((n) => n.trim()).filter(Boolean)).sort();
};

const onDisk = (p) => readFileSync(join(ROOT, p), 'utf8');
const isCode = (p) => /^(?:api|src)\/.*\.(?:js|jsx|mjs|cjs)$/.test(p) && existsSync(join(ROOT, p));
const fileOf = (p) => (existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : ['.js', '.jsx', '.mjs', '/index.js'].map((e) => `${p}${e}`).find((c) => existsSync(join(ROOT, c))) ?? p);
/** Everything reached from `starts`: repository files by path, whatever else by its specifier. */
function reachedFrom(starts, read = onDisk) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    if (!isCode(path)) return;
    const text = read(path);
    if (opaqueImportsOf(text, path).length > 0) seen.add(`(an import no static reading can follow, in ${path})`);
    for (const next of importsOf({ path, text })) walk(/^(?:api|src)\//.test(next) ? fileOf(next) : next);
  };
  for (const s of starts) walk(s);
  return [...seen].sort();
}

const DOOR = Object.freeze({
  // the check (task 3.2): its switch, the player's own updates, its approved lines
  planCheckFlagOn: 'planChecks/gate.js',
  ownUpdateOf: 'planChecks/updates.js', playerUpdateRefOf: 'planChecks/updates.js', readPlayerUpdates: 'planChecks/updates.js', updateReadOf: 'planChecks/updates.js',
  checkLineOf: 'planChecks/lines.js', percentWordsOf: 'planChecks/lines.js',
  // the wakes (task 3.1): their switch, the request's one write, the calendar of record
  planWakeFlagOn: 'planWakes/gate.js',
  CHECK_REQUEST_OFF: 'planWakes/requestStore.js', requestCheck: 'planWakes/requestStore.js',
  latestNightOf: 'planWakes/model.js', nightCloseIsoOf: 'planWakes/model.js', sessionAheadOf: 'planWakes/model.js',
  // the nightly prices (task 5.1)
  readBars: 'dailyBars/reader.js',
  historyOf: 'dailyBars/facts.js', sectorFundFactOf: 'dailyBars/facts.js', sessionsBack: 'dailyBars/facts.js', splitAnswerAt: 'dailyBars/facts.js',
  readNightAnswers: 'dailyBars/factsRun.js',
  // the version of the list a stock's sector fund is looked up in: a plan keeps it from the moment it is followed (the plan
  // thread's page of 31 Dec 2026, part 2, and its ruling 2 of that day: as the setup scan's own door passes it on)
  LIST_VERSION: 'setupScan/source.js',
  // the scan's read for the player's archetype, and whether the plan page's picture is on
  readScanOf: 'archetypeRead/reader.js', scanViewOf: 'archetypeRead/view.js',
  NO_FAMILY_WHY: 'archetypeRead/model.js', SCAN_ANSWERS: 'archetypeRead/model.js', SCAN_READ_STATES: 'archetypeRead/model.js',
  // the pattern family of an archetype: a plan keeps the family of the one it was followed with (the same page; ruling 3)
  familyOfArchetype: 'archetypeRead/families.js',
  pictureIsOn: 'planPicture/mode.js',
  // how many of the pattern's steps hold tonight, by the picture's own steps, and whether its replay has an answer: pure
  stepsHeldOf: 'planPicture/held.js',
  // the plan's calendar: the companies' report dates as the nightly job keeps them, and the big days of the economy
  readReportDates: 'companyReports/reader.js', getMacroEventsInWindow: 'macroCalendar.js',
  // the sources the plan's research counted (each finding's day comes from the searches it ran), and the stock's industry
  resultDaysOf: 'sharedResearch/form.js', STOCK_INDUSTRIES: 'rankingConfig.js', listIndustryOf: 'researchUniverse.js',
  // the plan, its two parts and the board's words for a day
  isOwnedPlan: 'ideaPlans/store.js', planRefOf: 'ideaPlans/store.js', readPlan: 'ideaPlans/store.js',
  countedSourcesOf: 'directionPlans/evidence.js', linkOf: 'directionPlans/evidence.js', premiseOf: 'directionPlans/evidence.js', ROW: 'directionPlans/lines.js',
  // a check day that has passed is never sent: the board row's rule for a day to come, and a plan answered whole as its
  // page is sent it (the onboarding guide's groundwork, merged 24 Dec 2026)
  dayAheadOf: 'directionPlans/row.js', pagePlanOf: 'directionPlans/pageCheckDay.js',
  // the event record
  eventIdOf: 'ideaEvents/model.js', planStoppedEventOf: 'ideaEvents/model.js', updateAnsweredEventOf: 'ideaEvents/model.js', updateMarkedEventOf: 'ideaEvents/model.js',
  appendEventsIn: 'ideaEvents/store.js', eventGapPatchOf: 'ideaEvents/store.js', eventRefOf: 'ideaEvents/store.js',
  // the form's session and the record's id rule
  etDateOf: 'sharedResearch/session.js', isOwnedSession: 'sharedResearch/session.js', refuse: 'sharedResearch/session.js',
  readInvestigation: 'sharedResearch/store.js', sessionRefOf: 'sharedResearch/store.js', isHostId: 'researchRecords/model.js',
});
/** The door's names that take a database, or make a reference into one. */
const TAKES_A_DATABASE = ['appendEventsIn', 'eventRefOf', 'planRefOf', 'playerUpdateRefOf', 'readBars', 'readInvestigation', 'readNightAnswers', 'readPlan', 'readPlayerUpdates', 'readReportDates', 'readScanOf', 'requestCheck', 'sessionRefOf'];

describe('the folder as the guard reads it', () => {
  it('holds these files, and reads api/ and src/ (the guard itself is running)', () => {
    expect(product.map((f) => short(f.path)).sort()).toEqual(['answer.js', 'calendar.js', 'holidays.js', 'lines.js', 'model.js', 'notes.js', 'panel.js', 'pattern.js', 'reader.js', 'since.js', 'source.js', 'sources.js', 'store.js']);
    expect(FILES.length).toBeGreaterThan(1500);
    for (const p of [ROUTE, 'src/App.jsx', 'api/_utils/ideaPlans/store.js']) expect(FILES.some((f) => f.path === p), p).toBe(true);
  });
  it('each file imports exactly these, and none by a path no static reading can follow', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(Object.fromEntries(product.map((f) => [short(f.path), [...new Set(importsOf(f).map(short))].sort()]))).toEqual({
      // what the route calls: the read, the four answers, and the row's state passed on from the reader
      'answer.js': ['model.js', 'reader.js', 'source.js', 'store.js'],
      // the plan's calendar and its table of holidays: the reader hands both what they read
      'calendar.js': ['holidays.js', 'model.js', 'source.js'],
      'holidays.js': [],
      'lines.js': [],
      'model.js': [],
      // the agent's notes, one page a week: handed the updates and the answers the reader read
      'notes.js': ['holidays.js', 'model.js', 'source.js'],
      'panel.js': ['model.js', 'since.js', 'source.js'],
      // how far the pattern holds, and whether its replay has an answer: handed the scan's read the reader made
      'pattern.js': ['source.js'],
      'reader.js': ['calendar.js', 'model.js', 'notes.js', 'panel.js', 'pattern.js', 'since.js', 'source.js', 'sources.js'],
      'since.js': ['source.js'],
      // the one door: every other task's file the folder uses
      'source.js': [...new Set(Object.values(DOOR))].map((m) => `api/_utils/${m}`).sort(),
      // the sources behind the evidence level: handed the session and the record the reader read
      'sources.js': ['model.js', 'source.js'],
      // the plan store's stop is imported beside its call (the event record's census reads it there)
      'store.js': ['api/_utils/ideaPlans/store.js', 'lines.js', 'model.js', 'panel.js', 'source.js'],
    });
    expect(code(own('store.js')).match(/import[^;]*ideaPlans\/store\.js[^;]*;/g)).toEqual(["import { stopPlan } from '../ideaPlans/store.js';"]);
  });
  it('the door passes on exactly these names, each from its own file, and adds no code of its own', () => {
    expect(Object.keys(source).sort()).toEqual(Object.keys(DOOR).sort());
    const lines = code(own('source.js')).split('\n').map((l) => l.trim()).filter(Boolean);
    expect(lines.filter((l) => !/^export \{[^}]+\} from '\.\.\/(?:[A-Za-z]+\/)?[A-Za-z]+\.js';$/.test(l))).toEqual([]);
    for (const [name, from] of Object.entries(DOOR)) {
      const line = lines.find((l) => l.endsWith(`from '../${from}';`) && new RegExp(`[{ ,]${name}[ ,}]`).test(l.replace(/\w+ as /g, '')));
      expect(line, `${name} from ${from}`).toBeDefined();
    }
  });
  it('each file takes these names from the door: the pure files none that takes a database', () => {
    const taken = Object.fromEntries(product.filter((f) => short(f.path) !== 'source.js').map((f) => [short(f.path), takenFromDoor(f)]));
    expect(taken).toEqual({
      'answer.js': ['ROW', 'etDateOf', 'pagePlanOf', 'refuse'],
      'calendar.js': ['etDateOf', 'getMacroEventsInWindow', 'nightCloseIsoOf', 'sessionAheadOf'],
      'holidays.js': [],
      'lines.js': [],
      'model.js': [],
      'notes.js': ['etDateOf'],
      'panel.js': ['NO_FAMILY_WHY', 'ROW', 'SCAN_ANSWERS', 'SCAN_READ_STATES', 'STOCK_INDUSTRIES', 'checkLineOf', 'dayAheadOf', 'etDateOf', 'linkOf', 'listIndustryOf', 'percentWordsOf', 'premiseOf', 'scanViewOf', 'updateReadOf'],
      'pattern.js': ['stepsHeldOf'],
      'reader.js': ['LIST_VERSION', 'etDateOf', 'eventIdOf', 'eventRefOf', 'familyOfArchetype', 'historyOf', 'latestNightOf', 'pictureIsOn', 'planCheckFlagOn', 'planWakeFlagOn', 'readBars', 'readInvestigation', 'readNightAnswers', 'readPlan', 'readPlayerUpdates', 'readReportDates', 'readScanOf', 'sectorFundFactOf', 'sessionsBack'],
      'since.js': ['nightCloseIsoOf', 'splitAnswerAt'],
      'sources.js': ['countedSourcesOf', 'resultDaysOf'],
      'store.js': ['CHECK_REQUEST_OFF', 'appendEventsIn', 'eventGapPatchOf', 'eventIdOf', 'eventRefOf', 'isHostId', 'isOwnedPlan', 'isOwnedSession', 'ownUpdateOf', 'planCheckFlagOn', 'planRefOf', 'planStoppedEventOf', 'planWakeFlagOn', 'playerUpdateRefOf', 'refuse', 'requestCheck', 'sessionRefOf', 'updateAnsweredEventOf', 'updateMarkedEventOf'],
    });
    // every name the door passes on is taken by some file, and none is taken that it does not pass on
    expect([...new Set(Object.values(taken).flat())].sort()).toEqual(Object.keys(DOOR).sort());
    for (const [file, names] of Object.entries(taken)) {
      if (!['reader.js', 'store.js'].includes(file)) expect(names.filter((n) => TAKES_A_DATABASE.includes(n)), file).toEqual([]);
    }
    // the reader takes no name that writes: not the request, not the record's write
    expect(taken['reader.js'].filter((n) => ['requestCheck', 'appendEventsIn', 'sessionRefOf', 'planRefOf', 'playerUpdateRefOf'].includes(n))).toEqual([]);
  });
  it('only the door names another task\'s folder: the scan\'s read (archetypeRead), the picture (planPicture), the prices, the wakes, the check', () => {
    // in code: the door alone (a comment may say whose rule a line follows)
    const names = /archetype-?_?read|plan-?_?picture|daily-?bars|plan-?_?wakes|plan-?_?checks/i;
    expect(product.filter((f) => names.test(code(f))).map((f) => short(f.path))).toEqual(['source.js']);
    // the scan's read and the picture are named nowhere else at all, comments included: their own guards list who names them
    expect(product.filter((f) => /archetype-?_?read|plan-?_?picture/i.test(f.text)).map((f) => short(f.path))).toEqual(['source.js']);
  });
});

describe('one writer: store.js, inside a transaction', () => {
  const WRITES = new Set(['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'recursiveDelete', 'bulkWriter', 'write']);
  const writesIn = (text, path) => memberNamesOf(text, path).filter((m) => WRITES.has(m.name)).map((m) => m.name).sort();
  it('no other file of the folder writes; the store runs one transaction, with one update (the gap\'s count) and the record\'s own write', () => {
    expect(Object.fromEntries(product.map((f) => [short(f.path), writesIn(f.text, f.path)]))).toEqual({
      'answer.js': [], 'calendar.js': [], 'holidays.js': [], 'lines.js': [], 'model.js': [], 'notes.js': [], 'panel.js': [], 'pattern.js': [], 'reader.js': [], 'since.js': [], 'source.js': [], 'sources.js': [],
      'store.js': ['runTransaction', 'update', 'write'],
    });
    const store = code(own('store.js'));
    expect(store.match(/\btx\.\w+\(/g).sort()).toEqual(['tx.get(', 'tx.get(', 'tx.get(', 'tx.get(', 'tx.update(']);
    expect(store).toContain('tx.update(sessionRef, eventGapPatchOf(session))');
    expect(store.match(/\bappended\.write\(\)/g)).toHaveLength(1);
  });
  it('planted: a write in the reader is found', () => {
    expect(writesIn('async function f(db) { await db.collection("ideaPlans").doc("p").set({ a: 1 }); }', 'planted.js')).toEqual(['set']);
    expect(writesIn('async function f(db) { await db.runTransaction(async (tx) => { tx.create(ref, {}); }); }', 'planted.js')).toEqual(['create', 'runTransaction']);
  });
});

describe('no spend: the folder calls no model, no search and no vendor', () => {
  const reached = reachedFrom(product.map((f) => f.path));
  // ("exact" is a split answer's kind in since.js, so the search vendor is matched by its whole names)
  const SPENDS = /modelTurn|runTurn|anthropic|openai|gemma|\bexa(?:Search|Client)?\b|exa-js|webSearch|searchOf|eodhd|elevenlabs|apiKey|\bfetch\w*\(|https?:\/\//i;
  it('in code, no file of the folder names a model, a search, a vendor, a key or an address, and none loads a package', () => {
    expect(product.filter((f) => SPENDS.test(code(f))).map((f) => short(f.path))).toEqual([]);
    expect(product.flatMap((f) => importsOf(f).filter((p) => !/^(?:api|src)\//.test(p)).map((p) => `${short(f.path)}: ${p}`))).toEqual([]);
    // every name it takes from another task is pinned above, one by one, and none of them is a turn, a search or a fetch
    expect(Object.keys(DOOR).filter((n) => /turn|search|fetch|vendor|spend|charge/i.test(n))).toEqual([]);
  });
  it('of the jobs, it reaches none: not the check\'s run, its paid steps, its store or its readers, nor the wake job\'s', () => {
    expect(reached.filter((p) => p.startsWith('(an import'))).toEqual([]);
    const ours = reached.filter(isCode);
    expect(ours.length).toBeGreaterThan(20);
    for (const never of ['planChecks/run.js', 'planChecks/check.js', 'planChecks/paid.js', 'planChecks/store.js', 'planChecks/reader.js', 'planChecks/free.js', 'planChecks/readings.js', 'planWakes/store.js', 'planWakes/run.js', 'planWakes/reader.js', 'planWakes/rules.js', 'companyReports/run.js', 'companyReports/store.js']) {
      expect(ours, never).not.toContain(`api/_utils/${never}`);
    }
    // the walk is alive: it follows the door to the request's write and to the record's
    expect(ours).toEqual(expect.arrayContaining(['api/_utils/planWakes/requestStore.js', 'api/_utils/ideaEvents/store.js', 'api/_utils/planChecks/updates.js']));
  });
  // A module being LOADED is not a call. Two of the files the door passes on load a file that can spend, each for a
  // constant or a guard of its own task: the event record's model loads the form's model turn (for one constant), and
  // the nightly prices' reader loads the market data cache. They are pinned here so a new one shows.
  it('the files it loads that could spend are these, each loaded by another task\'s own file and called by none of ours', () => {
    const couldSpend = reached.filter(isCode).filter((p) => /modelTurn|eodhd|anthropic|openai|gemma|elevenlabs/i.test(p));
    expect(couldSpend).toEqual(['api/_utils/eodhdFetchGuard.js', 'api/_utils/sharedResearch/modelTurn.js']);
    const loadedBy = (target) => reached.filter(isCode).filter((p) => importsOf({ path: p, text: onDisk(p) }).map(fileOf).includes(target));
    for (const target of couldSpend) expect(loadedBy(target).filter((p) => p.startsWith(LIB)), target).toEqual([]);
    expect(reached.filter((p) => !/^(?:api|src)\//.test(p) && !p.startsWith('(an import'))).toEqual(['@anthropic-ai/sdk', 'firebase-admin/app', 'firebase-admin/firestore', 'node:crypto']);
  });
  it('planted: a model call named in the folder, and a job reached through the door, are each found', () => {
    for (const planted of ["import { runTurn } from '../sharedResearch/modelTurn.js';", 'const r = await fetch(url);', "const key = process.env.EODHD_API_KEY;", "const u = 'https://example.com/x';"]) expect(SPENDS.test(planted), planted).toBe(true);
    const withRun = (p) => (p === `${LIB}source.js` ? `${onDisk(p)}\nexport { runPlanChecks } from '../planChecks/run.js';\n` : onDisk(p));
    expect(reachedFrom([`${LIB}source.js`], withRun)).toContain('api/_utils/planChecks/run.js');
  });
});

describe('one way in: the research route, through answer.js', () => {
  const isTheFolder = (p) => p.toLowerCase() === LIB.toLowerCase().slice(0, -1) || p.toLowerCase().startsWith(LIB.toLowerCase());
  const importersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('planupdates') && importsOf(f).some(isTheFolder)).map((f) => f.path).sort();
  it('outside the folder only the route and the tracked numbers\' one door import it: the route its six functions, that door seven names of this folder\'s door', () => {
    // the route; and two tests (no file the app runs but the route loads this folder): the player's copy's, which holds every stored field
    // the panel shows in the file (ruling 12 of 27 Dec 2026), and the route's own panel test, which holds the route's answer equal to the panel's
    // "Feel alive", part B, page 1 (the tracked numbers of a followed plan; the plan thread's page of 1 Jan 2027, which allows
    // this importer's line): its one door takes the nightly prices and the days through this folder's door, as they are
    // exported today, and whether the check runs. It reads and never writes, and the route reaches it only while its own switch is on.
    const TRACKING_DOOR = 'api/_utils/planTracking/source.js';
    expect(importersIn(FILES)).toEqual([TRACKING_DOOR, 'api/_utils/playerExport/model.test.js', ROUTE, 'api/forge/shared-research.panel.route.test.js']);
    expect(importersIn(FILES.filter((f) => !isTest(f.path)))).toEqual([TRACKING_DOOR, ROUTE]);
    expect(importsOf(FILES.find((f) => f.path === TRACKING_DOOR)).filter(isTheFolder)).toEqual([`${LIB}source.js`]);
    expect([...onDisk(TRACKING_DOOR).matchAll(/export \{([^}]*)\} from '\.\.\/planUpdates\/source\.js';/g)].flatMap(([, names]) => names.split(',').map((n) => n.trim())).sort())
      .toEqual(['etDateOf', 'historyOf', 'latestNightOf', 'planCheckFlagOn', 'readBars', 'readNightAnswers', 'splitAnswerAt']);
    const route = code({ path: ROUTE, text: onDisk(ROUTE) });
    // the fourth is a rule and no reader: the night a plan came in, which the route hands to the pattern's replay, so that
    // night and the price line's first day are one (monitoring in tabs, the server half, Part E; ruling 6 of 25 Dec 2026)
    // the fifth is a rule and no reader too: what a plan keeps from the moment it is followed, which the route hands to the
    // follow's own save (the plan thread's page of 31 Dec 2026, part 2; its ruling 1 of that day allows these lines)
    // the sixth is a reader: the pattern's state on a followed plan's short row, which the route hands to the tab's read
    // while that switch is on (the same page, part 1, and the plan thread's answer of that day: names and counts may be added)
    expect(route.match(/import[^;]*planUpdates[^;]*;/g)).toEqual(["import { panelAnswerOf, panelActionOf, rowCheckOf, startDayOf, atFollowOf, readRowPattern } from '../_utils/planUpdates/answer.js';"]);
    expect(route.match(/\bstartDayOf\b/g)).toHaveLength(2); // its import and the replay's read
    expect(route.match(/\bpanelAnswerOf\(/g)).toHaveLength(1);
    expect(route.match(/\bpanelActionOf\(/g)).toHaveLength(1);
    expect(route.match(/\browCheckOf\b/g)).toHaveLength(2); // its import and the tab's read
    expect(route.match(/\batFollowOf\b/g)).toHaveLength(2); // its import and the follow's save
    expect(route.match(/\breadRowPattern\b/g)).toHaveLength(2); // its import and the tab's read
  });
  it.each([
    ['a route', 'api/forge/zz.js', "import { readPanel } from '../_utils/planUpdates/reader.js';"],
    ['a screen', 'src/components/Plans/Zz.jsx', "import { ANSWERS } from '../../../api/_utils/planUpdates/model.js';"],
    ['a load when it runs', 'api/cron/zz.js', "const m = await import('../_utils/planUpdates/store.js');"],
    ['a path with no extension, in another case', 'api/agent/z.js', "import { keepUpdate } from '../_utils/PlanUpdates/store';"],
  ])('planted: %s is found', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([path]);
  });
  it('the player\'s id is the route\'s: no file of the folder reads one from a request', () => {
    // the body is read in answer.js alone, by these names, and none of them is a player's id
    const bodyReads = product.flatMap((f) => [...code(f).matchAll(/\bbody\??\.(\w+)/g)].map((m) => `${short(f.path)}: ${m[1]}`));
    expect([...new Set(bodyReads)].sort()).toEqual(['answer.js: mark', 'answer.js: op', 'answer.js: planId', 'answer.js: requestId', 'answer.js: rev', 'answer.js: updateId']);
    expect(product.filter((f) => /\breq\b|\bquery\b|\bheaders\b/.test(code(f))).map((f) => short(f.path))).toEqual([]);
  });
});

describe('draft lines are never stored while the check is off', () => {
  // The folder's own lines (the five an answer's entry keeps) are a draft until the founder approves them. An answer
  // needs an update, and an update is made only by a check, so while the check's switch is off none of them is ever
  // stored. This row goes red when the switch is turned on while the lines are still a draft: approve them first.
  it('the lines\' status is one of the two, and a draft never stands beside a check that runs', () => {
    expect(LINES_STATUSES).toContain(LINES_STATUS);
    const standing = [{ lines: LINES_STATUS, checksRun: source.planCheckFlagOn() }];
    expect(standing.filter((s) => s.lines !== 'approved' && s.checksRun)).toEqual([]);
    // the rule bites
    expect([{ lines: 'draft', checksRun: true }].filter((s) => s.lines !== 'approved' && s.checksRun)).toHaveLength(1);
  });
});
