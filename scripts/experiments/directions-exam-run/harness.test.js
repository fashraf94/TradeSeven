// scripts/experiments/directions-exam-run/harness.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE HARNESS'S OWN SOURCE, ITS SETTINGS AND ITS ONE FILE OF THE PLAIN WORDING:
//   · these files and no other; what each imports; nothing from the research exam's folder
//   · the entry hands no test's argument on (no other pins, no other runs' folder), and its stand-ins are the rows' own
//   · what a run is asked for: the mode, the go, the cap
//   · no address but the market vendor's, in the one file whose command reads it
//   · the plain wording: "not on this build", held, or not recognised, never one for another

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { noCallOf, plainLinesFrom } from '../../../api/_utils/plainLines/call.js';
import { REFUSALS } from '../../../api/_utils/plainLines/checks.js';
import { ROW_CASES, plainInputOf, plainLinesOf as storedLinesOf, priceClauseOf } from '../../../api/_utils/plainLines/lines.js';
import { PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION } from '../../../api/_utils/plainLines/prompt.js';
import { DEFAULT_OUT_PARENT } from '../offered-directions-run/runtime.mjs';
import { DRY_RUNS_PARENT, RUNS_PARENT, SITTING_DIR } from './market.mjs';
import { HELD_SWITCHES, plainLinesFlags, switchesNotHeld, wordingFlagsGiven } from './mocks.mjs';
import { KNOWN, wordOf } from './print.mjs';
import { askedOf, capLineOf, capOf, divertConsole, examFolderOf } from './run.mjs';
import { NAMES, WORDING_FLAGS_FILE, holdWordingOn, isWordingCall, madeUpWordingOf, plainLinesOf, wordingStateOf } from './wording.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FOLDER = 'scripts/experiments/directions-exam-run/';
const OWN = readdirSync(HERE).filter((n) => /\.(?:mjs|js)$/.test(n)).sort().map((name) => ({ name, path: `${FOLDER}${name}`, text: readFileSync(join(HERE, name), 'utf8').replace(/\r\n/g, '\n') }));
const own = (name) => OWN.find((f) => f.name === name);
const code = (f) => stripComments(f.text, f.path);
const isTest = (f) => /\.test\.js$/.test(f.name);
const PRODUCT = OWN.filter((f) => !isTest(f));
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s)) : s));
const short = (p) => (p.startsWith(FOLDER) ? `./${p.slice(FOLDER.length)}` : p);

describe('the harness is its own', () => {
  it('holds these files and no other', () => {
    expect(OWN.map((f) => f.name)).toEqual([
      'app.mjs', 'directionsExam.run.mjs', 'drive.mjs', 'drive.test.js', 'dryRun.test.js', 'facts.mjs', 'fakes.mjs', 'harness.test.js', 'market.mjs', 'market.test.js', 'marketSnapshot.run.mjs', 'mocks.mjs',
      'pack.mjs', 'pack.test.js', 'print.mjs', 'reach.mjs', 'realRun.test.js', 'run.mjs', 'seams.mjs', 'seams.test.js', 'vitest.directions-exam.config.mjs', 'wording.mjs',
    ]);
    expect(readdirSync(HERE).filter((n) => !/\.(?:mjs|js)$/.test(n))).toEqual(['__fixtures__']);
    expect(readdirSync(join(HERE, '__fixtures__'))).toEqual(['pack.made-up.json']);
  });
  it('imports nothing from the research exam\'s folder, and nothing a static reading cannot follow', () => {
    expect(OWN.flatMap((f) => importsOf(f).filter((p) => /agent-evals|e2-research-exam|directions-paper-test/.test(p)).map((p) => `${f.name}: ${p}`))).toEqual([]);
    expect(OWN.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
  });
  it('takes these unchanged pieces of the offered directions\' harness, and no other', () => {
    const taken = PRODUCT.flatMap((f) => importsOf(f).filter((p) => p.startsWith('scripts/experiments/offered-directions-run/')).map((p) => `${f.name}: ${posix.basename(p)}`));
    expect([...new Set(taken)].sort()).toEqual(['directionsExam.run.mjs: runtime.mjs', 'drive.mjs: drive.mjs', 'drive.mjs: runtime.mjs', 'market.mjs: runtime.mjs', 'pack.mjs: runtime.mjs', 'run.mjs: runtime.mjs', 'seams.mjs: runtime.mjs', 'seams.mjs: seams.mjs']);
    // its shared ticket, its ledger and its two sends are not among them
    expect(own('seams.mjs').text.match(/import \{([^}]*)\} from '\.\.\/offered-directions-run\/seams\.mjs'/)[1].split(',').map((s) => s.trim()).filter(Boolean).sort())
      .toEqual(['ALLOWED_HOSTS', 'FORMAT_ALLOWANCE_TOKENS', 'HALT_AFTER_MODEL_ERRORS', 'HALT_AFTER_SEARCH_ERRORS', 'MODEL_HOST', 'NOT_SENT_STATUS', 'SEARCH_HOST', 'SEARCH_LARGEST_USD', 'reportedSearchUsdOf', 'sha256', 'usageOf']);
  });
  it('the paid run\'s own files name no address, and the market vendor\'s is in one file, which asks nothing but on its command', () => {
    expect(PRODUCT.flatMap((f) => [...code(f).matchAll(/https?:\/\/[^\s'"`)$]+/g)].map((m) => `${f.name}: ${m[0]}`)).filter((l) => !l.includes('https://made-up-'))).toEqual(['market.mjs: https://eodhd.com/api']);
    expect(PRODUCT.filter((f) => /vercel\.app|tradeseven|marketclash|firebaseio|googleapis/i.test(code(f))).map((f) => f.name)).toEqual([]);
    expect(OWN.filter((f) => importsOf(f).some((p) => p.endsWith('marketSnapshot.run.mjs'))).map((f) => f.name)).toEqual([]);
    expect(importsOf(own('marketSnapshot.run.mjs')).map(short)).toEqual(['node:path', 'node:url', './market.mjs']);
    expect(PRODUCT.filter((f) => /\b(?:snapshotCommand|buildSnapshot)\b/.test(code(f))).map((f) => f.name)).toEqual(['market.mjs', 'marketSnapshot.run.mjs']);
  });
  it('the sealed pack\'s name, hash and size are in one product file, and no file names another exam file', () => {
    const exam = /answer_key|KEY_SOURCES|blind-key|directions-[123]\b|cases\.(?:directions|leave-out)/;
    expect(PRODUCT.filter((f) => exam.test(code(f))).map((f) => f.name)).toEqual(['pack.mjs']);
    expect(code(own('pack.mjs')).match(/cases\.leave-out-1\.json/g)).toHaveLength(1);
    // and nothing of the spent exam is left in what runs: not its pack, not its folder, not its title
    expect(PRODUCT.filter((f) => /directions-3\b/.test(code(f))).map((f) => f.name)).toEqual([]);
  });
});

describe('the entry', () => {
  const entry = code(own('directionsExam.run.mjs'));
  const standInsOf = (name) => [...code(own(name)).matchAll(/^vi\.mock\((.*)$/gm)].map((m) => m[1]);
  it('declares the stand-ins the rows declare, word for word: what the rows prove is what a real run has', () => {
    expect(standInsOf('directionsExam.run.mjs')).toHaveLength(13);
    expect(standInsOf('dryRun.test.js')).toEqual(standInsOf('directionsExam.run.mjs'));
    expect(standInsOf('realRun.test.js')).toEqual(standInsOf('directionsExam.run.mjs'));
  });
  it('hands on no argument that is a test\'s: no pins of its own, no other runs\' folder, no other clock', () => {
    expect(entry).toContain('openPack({ file: asked.packFile ?? MADE_UP_FILE, mode: asked.mode, repoRoot: REPO_ROOT })');
    expect(entry).toContain('openSnapshot({ day: today })');
    expect(entry).not.toMatch(/\bexpect:|runsParent|nowMs|fetchImpl/);
    expect(entry).toContain('const parent = real ? RUNS_PARENT : (env.D3_OUT_PARENT || DRY_RUNS_PARENT);');
  });
  it('asks in this order: the cap printed, the go, the clock, the folder, the pack, the snapshot, the keys, the app, the two hosts, the run', () => {
    const steps = ['console.log(capLineOf(', 'askedOf(env)', 'mayStartAt(Date.now())', 'examFolderOf(', 'openPack(', 'openSnapshot(', 'delete env[MARKET_KEY_NAME]', 'prepareEnv(', 'loadApp()', 'mustReach(ALLOWED_HOSTS)', 'runExam(app'];
    const body = entry.slice(entry.indexOf("it('the leave-out-1 check'"));
    const places = steps.map((s) => body.indexOf(s));
    expect(places.every((p) => p >= 0)).toBe(true);
    expect([...places].sort((a, b) => a - b)).toEqual(places);
  });
  it('is not a file the default suite runs', () => {
    expect(OWN.filter((f) => /\.run\.mjs$/.test(f.name) && /\.(?:test|spec)\./.test(f.name))).toEqual([]);
    expect(code(own('vitest.directions-exam.config.mjs'))).toContain("include: ['scripts/experiments/directions-exam-run/directionsExam.run.mjs']");
  });
  it('both commands of the headers let Node take the certificates this PC trusts', () => {
    for (const [name, mode] of [['directionsExam.run.mjs', "$env:D3_MODE = 'real'"], ['marketSnapshot.run.mjs', 'node scripts/experiments/directions-exam-run/marketSnapshot.run.mjs']]) {
      const line = own(name).text.split('\n').find((l) => l.includes('$env:') && l.includes(mode));
      expect(line, name).toContain("$env:NODE_USE_SYSTEM_CA = '1';");
      expect(line, name).toContain("$env:D3_FOUNDER_SAID_GO = 'yes'");
    }
  });
});

describe('what a run is asked for', () => {
  const REAL = { D3_MODE: 'real', D3_FOUNDER_SAID_GO: 'yes', D3_PACK: 'C:/x/y.json' };
  it('dry with no word; a real run only with the founder\'s go, the exact word, and the pack\'s path', () => {
    expect(askedOf({})).toEqual({ mode: 'dry', capUsd: 3, founderSaidGo: false, packFile: null });
    expect(askedOf(REAL)).toEqual({ mode: 'real', capUsd: 3, founderSaidGo: true, packFile: 'C:/x/y.json' });
    for (const said of [undefined, '', 'YES', 'true', '1', 'yes ', 'go']) expect(() => askedOf({ ...REAL, D3_FOUNDER_SAID_GO: said }), String(said)).toThrow('founder\'s own typed "go"');
    expect(() => askedOf({ ...REAL, D3_PACK: undefined })).toThrow('needs D3_PACK');
    expect(() => askedOf({ D3_MODE: 'REAL' })).toThrow('must be dry or real');
    // the go said for a dry run opens nothing
    expect(askedOf({ D3_FOUNDER_SAID_GO: 'yes' }).founderSaidGo).toBe(false);
  });
  it('the cap: $3, or lower, never higher; it is said first', () => {
    expect([capOf(undefined), capOf(''), capOf('1.5'), capOf(3)]).toEqual([3, 3, 1.5, 3]);
    for (const bad of ['3.01', '8', '100', 'Infinity', '1e9']) expect(() => capOf(bad), bad).toThrow(/never raised|must be a dollar figure/);
    for (const bad of ['0', '-1', 'x', 'NaN']) expect(() => capOf(bad), bad).toThrow('must be a dollar figure above 0');
    expect(capLineOf(3, 'real')).toContain('THE CAP: $3.00, over every real run of the leave-out-1 check together');
  });
  it('a dry run\'s folder is made apart from the real runs\': one stopped half made stands in no real run\'s way', () => {
    expect(code(own('directionsExam.run.mjs'))).toContain('real ? RUNS_PARENT : (env.D3_OUT_PARENT || DRY_RUNS_PARENT)');
    expect([DRY_RUNS_PARENT === RUNS_PARENT, DRY_RUNS_PARENT.startsWith(`${RUNS_PARENT}/`), RUNS_PARENT.startsWith(`${DRY_RUNS_PARENT}/`)]).toEqual([false, false, false]);
  });
  it('the runs\' folder is this exam\'s own: not the offered directions\', and neither is inside the other', () => {
    expect(RUNS_PARENT).toBe(`${SITTING_DIR}/runs`);
    expect(RUNS_PARENT.startsWith(DEFAULT_OUT_PARENT) || DEFAULT_OUT_PARENT.startsWith(SITTING_DIR)).toBe(false);
    expect(() => examFolderOf({ name: undefined, parent: RUNS_PARENT })).toThrow('directions exam: D3_OUT must name the run\'s folder');
    expect(() => examFolderOf({ name: '../x', parent: RUNS_PARENT })).toThrow('D3_OUT');
    expect(() => examFolderOf({ name: 'x', parent: join(HERE, 'runs') })).toThrow('outside the repository');
  });
  it('the two switches the sitting needs, by name', () => {
    expect(HELD_SWITCHES).toEqual({ SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' });
    expect(switchesNotHeld({ ...HELD_SWITCHES })).toEqual([]);
    expect(switchesNotHeld({ SHARED_RESEARCH_FORM_MODE: 'off', SHARED_RESEARCH_UNIVERSE_MODE: 'on' })).toEqual(['SHARED_RESEARCH_FORM_MODE']);
    expect(switchesNotHeld(undefined)).toHaveLength(2);
  });
  it('the console is turned aside, and given back', () => {
    const seen = [];
    const out = { log: (x) => seen.push(`screen ${x}`), info: 1, warn: 2, error: 3, debug: 4 };
    const undo = divertConsole((t) => seen.push(`file ${t}`), out);
    out.log('a %s', 'b');
    out.error(new Error('c').message);
    undo();
    out.log('d');
    expect(seen).toEqual(['file a b', 'file c', 'screen d']);
    expect(out.error).toBe(3);
  });
});

describe('the counts page\'s words', () => {
  it('are codes: lower-case words, no name, no sentence; anything else is "other", and none is "-"', () => {
    expect([...KNOWN].filter((w) => !/^[a-zA-Z0-9_]+$/.test(w))).toEqual([]);
    expect([wordOf('direction'), wordOf('a sentence'), wordOf('DE'), wordOf(null), wordOf(undefined), wordOf(3), wordOf({}), wordOf('toString')]).toEqual(['direction', 'other', 'other', '-', '-', 'other', 'other', 'other']);
  });
  it('hold every word the app can store of a plain line that was refused or never came: read from the app\'s own source, so a new one reddens this row and never prints as "other"', () => {
    const source = (name) => stripComments(readFileSync(join(HERE, '../../../api/_utils/plainLines', name), 'utf8'), name);
    const said = (name, ...patterns) => patterns.flatMap((re) => [...source(name).matchAll(re)].flatMap((m) => m.slice(1)));
    const words = [
      ...REFUSALS, ...Object.values(ROW_CASES),
      // checks.js: a shape's or a rule's category as its function answers it, or as the refusal is made
      ...said('checks.js', /\breturn '([a-z0-9_]+)'/g, /\? null : '([a-z0-9_]+)'/g, /\brefuse\('[a-z_]+', '([a-z0-9_]+)'\)/g, /\? '([a-z0-9_]+)' : '([a-z0-9_]+)'\)/g, /\bmissingLineOf\('([a-z0-9_]+)'\)/g),
      ...said('numbers.js', /\bcategory: '([a-z0-9_]+)'/g), ...said('lines.js', /\bwhy: '([a-z0-9_]+)'/g), ...said('stage.js', /\bnoCallOf\('([a-z0-9_]+)'/g),
      // readings.js: what a word of time that goes stale is called, as its function answers it
      ...said('readings.js', /\breturn '([a-z0-9_]+)'/g, /\? '([a-z0-9_]+)' : null/g),
      // call.js: why no call was made, and what a call that failed is called
      ...said('call.js', /\bnoCallOf\('([a-z0-9_]+)'/g, /\bmissingLineOf\('([a-z0-9_]+)'\)/g, /\?\? '([a-z0-9_]+)'/g, /=== 'aborted' \? '([a-z0-9_]+)'/g, /\? '([a-z0-9_]+)' : '([a-z0-9_]+)'\)/g),
    ];
    expect([...new Set(words)].filter((w) => !KNOWN.has(w))).toEqual([]);
    // the reading found them: one of each kind, and as many as there are
    for (const w of ['line_break', 'no_capital', 'over_120', 'over_140', 'said_none', 'only_when_due', 'one_of_two', 'not_only_the_stock', 'moving_stretch', 'today', 'part_in_words', 'deadline_without_day', 'question_alone', 'player', 'first_person', 'capital_and_figure', 'capital_word', 'honesty', 'left_out', 'weekday', 'name_ends_in_s_mark', 'spend_refused', 'request_too_large', 'timeout', 'model_error', 'bad_answer', 'no_call']) expect(words, w).toContain(w);
    expect(new Set(words).size).toBe(65);
  });
});

describe('the plain wording, in one file', () => {
  const names = { mode: 'PLAIN_MODE', on: 'on' };
  it('three states, never one for another: no file; a switch it knows, held or not; a file it does not know. A real run starts only with the switch held', () => {
    expect(wordingStateOf({ fileExists: false })).toMatchObject({ state: 'not_on_this_build', mayRunForReal: false, line: 'the plain wording: not on this build' });
    expect(wordingStateOf({ fileExists: true, flags: { PLAIN_MODE: 'on' }, names: null })).toMatchObject({ state: 'not_recognised', mayRunForReal: false });
    expect(wordingStateOf({ fileExists: true, flags: { ANOTHER: 'on' }, names })).toMatchObject({ state: 'not_recognised', mayRunForReal: false });
    expect(wordingStateOf({ fileExists: true, flags: null, names })).toMatchObject({ state: 'not_recognised', mayRunForReal: false });
    expect(wordingStateOf({ fileExists: true, flags: { PLAIN_MODE: 'off' }, names })).toMatchObject({ state: 'not_held', mayRunForReal: false });
    expect(wordingStateOf({ fileExists: true, flags: holdWordingOn({ PLAIN_MODE: 'off' }, names), names })).toMatchObject({ state: 'held_on', mayRunForReal: true, line: 'the plain wording: its switch is held on for this process' });
    expect(holdWordingOn({ ANOTHER: 'off' }, names)).toEqual({ ANOTHER: 'off' });
    // what the run's check reads is what the app was given, and nothing before the app asked
    expect(wordingFlagsGiven()).toBeNull();
    const given = plainLinesFlags({ PLAIN_MODE: 'off' });
    expect(wordingFlagsGiven()).toBe(given);
  });
  it('its switch is the app\'s own: the file holds the one name known here and no other, and held it is on whatever is committed', async () => {
    expect([NAMES, WORDING_FLAGS_FILE]).toEqual([{ mode: 'PLAIN_LINES_MODE', on: 'both' }, 'src/config/plainLinesFlags.js']);
    const real = await import('../../../src/config/plainLinesFlags.js');
    expect(Object.keys(real)).toEqual([NAMES.mode]);
    for (const committed of [{ ...real }, { [NAMES.mode]: 'both' }, { [NAMES.mode]: 'question' }, { [NAMES.mode]: 'off' }]) expect(wordingStateOf({ fileExists: true, flags: holdWordingOn(committed) })).toMatchObject({ state: 'held_on', mayRunForReal: true });
    for (const setting of ['off', 'question', true, false, 'on', 'BOTH']) expect(wordingStateOf({ fileExists: true, flags: { [NAMES.mode]: setting } }), String(setting)).toMatchObject({ state: 'not_held', mayRunForReal: false });
    // a build that still has the old switch, or another one, is not taken for this one: a real run does not start
    for (const flags of [{ PLAIN_LINES_ENABLED: true }, { PLAIN_LINES_MODES: 'both' }, {}]) expect(wordingStateOf({ fileExists: true, flags: holdWordingOn(flags) })).toMatchObject({ state: 'not_recognised', mayRunForReal: false });
  });
  it('IT HOLDS BOTH LINES, NEVER THE QUESTION ALONE: what it holds is what the app\'s own gate reads as both plain tests and plain questions on', async () => {
    // the setting this harness would hold, given to the app's gate as the app reads its switch
    vi.resetModules();
    vi.doMock('../../../src/config/plainLinesFlags.js', () => holdWordingOn({ [NAMES.mode]: 'question' }));
    try {
      const gate = await import('../../../api/_utils/plainLines/gate.js');
      expect([gate.plainTestsOn(), gate.plainQuestionsOn()]).toEqual([true, true]);
    } finally { vi.doUnmock('../../../src/config/plainLinesFlags.js'); vi.resetModules(); }
    expect(NAMES.on).not.toBe('question');
  });

  // THE STORED BLOCK, AS THE APP ITSELF WRITES IT: each block below is made by the app's own builder and checks from a made-up form, so a
  // change of its shape reddens these rows. What the made-up model answered is given to it as the call's outcome.
  const held = { state: 'held_on' };
  const formOf = (wrongIf) => ({ state: 'complete', choice: { symbol: 'DE', name: 'Deere' }, input: { read: 'ticker' }, fields: { wrongIf: { state: 'filled', ...wrongIf }, question: { state: 'filled', text: 'Will the made-up sales keep growing?' } } });
  const FIGURE = { check: 'figure', text: 'The made-up sales stay under 40 million dollars.', value: { figure: '40 million' } };
  const PRICE = { check: 'price', text: 'The shares fall more than 15% from the last close.', value: { percent: 15, direction: 'falls', close: 100, closeDate: '2027-01-04', level: 85 } };
  const answered = (output) => ({ call: { made: true, why: null, failed: null }, usage: null, output });
  const storedFrom = (wrongIf, outcome) => {
    const form = formOf(wrongIf);
    const input = plainInputOf(form);
    return { form, plainLines: storedLinesOf({ form, input, ...plainLinesFrom({ input, tests: true, outcome }), call: outcome.call, wordsVersion: 3, startedAt: 'a', at: 'b' }) };
  };
  const LINES = { plainTest: 'the made-up sales come in lower than before', plainQuestion: 'Do the made-up sales keep growing?' };

  it('a stored block is read as the app stores it: both words of a refusal, the trim\'s category, code\'s own line, a line that never came', () => {
    const line = (over) => ({ by: 'model', written: null, trimmed: null, refused: null, shown: null, ...over });
    const question = line({ written: LINES.plainQuestion, shown: LINES.plainQuestion });
    const read = (...a) => plainLinesOf(storedFrom(...a), held);
    expect(read(FIGURE, answered(LINES))).toEqual({
      known: true, stored: true, call: { made: true, why: null }, wordsVersion: 3, route: 'company', test: line({ written: LINES.plainTest, shown: LINES.plainTest }), question, card: { is: 'leaves_one_out' },
    });
    // a line refused, and one whose tail was trimmed
    expect(read(FIGURE, answered({ plainTest: 'the made-up sales are under 55 million', plainQuestion: `${LINES.plainQuestion}"}` }))).toMatchObject({
      test: { written: 'the made-up sales are under 55 million', refused: { reason: 'number', category: 'digit' }, shown: null }, question: { written: `${LINES.plainQuestion}"}`, trimmed: 'closers', refused: null, shown: LINES.plainQuestion }, card: { is: 'no_plain_line' },
    });
    // a price test: code's line, with no words of the model's
    const { clause } = priceClauseOf(plainInputOf(formOf(PRICE)));
    expect(clause).toContain('15%');
    expect(read(PRICE, answered(LINES))).toMatchObject({ test: { by: 'code', written: null, trimmed: null, refused: null, shown: clause }, question, card: { is: 'keeps_all' } });
    // no call was made, or the call failed: both lines say why
    expect(read(FIGURE, noCallOf('no_time'))).toMatchObject({ call: { made: false, why: 'no_time' }, test: line({ refused: { reason: 'missing', category: 'no_time' } }), question: line({ refused: { reason: 'missing', category: 'no_time' } }), card: { is: 'no_plain_line' } });
    expect(read(FIGURE, { call: { made: true, why: null, failed: 'timeout' }, usage: null, output: null })).toMatchObject({ call: { made: true, why: null }, test: { refused: { reason: 'missing', category: 'timeout' } }, card: { is: 'no_plain_line' } });
  });
  it('one of another shape is "not recognised", never "nothing written" and never "not refused"; no block at all is said as that', () => {
    const { form, plainLines: block } = storedFrom(FIGURE, answered(LINES));
    const read = (plainLines, state = 'held_on') => plainLinesOf({ form, plainLines }, { state });
    expect(read(undefined)).toMatchObject({ known: true, stored: false, call: { made: false, why: 'no_block' }, card: null });
    const test = (over) => ({ ...block, test: { ...block.test, ...over } });
    const { refused: _refused, ...withoutRefusal } = block.test;
    for (const [what, odd] of Object.entries({
      'words alone': 'text', 'an empty block': {}, 'another schema': { ...block, schema: 'plain-lines/9' }, 'no test': { ...block, test: undefined }, 'no call': { ...block, call: undefined }, 'a call that says "yes"': { ...block, call: { made: 'yes' } },
      'a refusal that is one word': test({ refused: 'number', shown: null }), 'a refusal in words': test({ refused: { reason: 'a line in words', category: null } }), 'a category in words': test({ refused: { reason: 'number', category: 'a line in words' } }),
      'a line that does not say whether it was refused': { ...block, test: withoutRefusal }, 'a trim in words': test({ trimmed: 'a line in words' }), 'a line by nobody': test({ by: null }), 'a line shown that does not say its case': test({ keeps: null }),
    })) expect(read(odd), what).toEqual({ known: false, why: 'not_recognised' });
    expect(read(undefined, 'not_on_this_build')).toEqual({ known: false, why: 'not_on_this_build' });
    // a block on a build this file says has none is not passed over in silence
    expect(read(block, 'not_on_this_build')).toEqual({ known: false, why: 'not_recognised' });
    for (const state of ['not_recognised', 'not_held']) expect(read(undefined, state)).toEqual({ known: false, why: 'not_recognised' });
  });
  it('the row\'s three cases are the app\'s, by what it stored: nothing is worked out here from the words', () => {
    const { form, plainLines: block } = storedFrom(FIGURE, answered(LINES));
    const caseOf = (over) => plainLinesOf({ form, plainLines: { ...block, test: { ...block.test, ...over } } }, held).card.is;
    // the words are the same each time; only what the app stored of them changes
    expect([caseOf({ keeps: true }), caseOf({ keeps: false }), caseOf({ shown: null, keeps: null })]).toEqual([ROW_CASES.KEEPS_ALL, ROW_CASES.LEAVES_ONE_OUT, ROW_CASES.NO_PLAIN_LINE]);
    expect(Object.values(ROW_CASES)).toEqual(['keeps_all', 'leaves_one_out', 'no_plain_line']);
  });
  it('its call is known by what it must answer, in the app\'s own two shapes, and by its room; the made-up model answers in the same shape, `end` last, with lines the app\'s checks pass', () => {
    const body = (schema, max_tokens = PLAIN_OUTPUT_TOKENS) => ({ max_tokens, output_config: { format: { schema } } });
    const asks = (...keys) => ({ properties: Object.fromEntries(keys.map((k) => [k, {}])) });
    expect([PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION].map((s) => isWordingCall(body(s)))).toEqual([true, true]);
    for (const [what, not] of Object.entries({
      'more room': body(PLAIN_SCHEMA_BOTH, 201), 'no room said': body(PLAIN_SCHEMA_BOTH, null), 'no `end`': body(asks('plainTest', 'plainQuestion')), 'a field of another call': body(asks('plainQuestion', 'wrongIf', 'end')), 'the names once expected': body(asks('test', 'question')), 'nothing asked': body(asks()), 'an empty request': {},
    })) expect(isWordingCall(not), what).toBe(false);
    expect([PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION].map((s) => Object.keys(madeUpWordingOf(body(s))))).toEqual([PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION].map((s) => Object.keys(s.properties)));
    const { plainLines } = storedFrom(FIGURE, answered(madeUpWordingOf(body(PLAIN_SCHEMA_BOTH))));
    expect([plainLines.test, plainLines.question].map((l) => [l.refused, l.shown === l.written])).toEqual([[null, true], [null, true]]);
  });
});
