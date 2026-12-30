// api/_utils/plainLines/plainLines.guards.test.js
//
// Plain plan ideas, Part B: THE BUILD'S OWN FENCES, held by reading its source (the build prompt's rules 3 to 7):
//   - the folder's files, and what each one loads, by name: a new file or a new import shows here first;
//   - ONE READER OF THE SWITCH on the server (gate.js); no screen file reads it; each reader of the gate, with which of
//     its two questions it asks;
//   - no file of the plain lines loads the ledger, a store, the event record, a logger or the search;
//   - the only two log lines, and what they can hold;
//   - THE FILL STEP DOES NOT KNOW THE PLAIN LINES: no file of the research form but its store names them, the store
//     names them in its two new writers alone, and the event record never does;
//   - the route's two gated lines: the stage after the save, and the read-back's view;
//   - what the call is given is built from the stored test, the stored question, the company's name and one word.
// It reads files under `api` and `src` only.

import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plainInputOf } from './lines.js';
import { plainRequestOf } from './prompt.js';
import { runPlainCall } from './call.js';
import { TYPED_WORDS, formOf } from './__fixtures__/forms.js';
import { formRouteOf, threwRouteOf } from '../sharedResearch/formRoute.js';
import { FORM_NONE_KINDS } from '../../../src/constants/sharedResearch.js';

// It reads every source file of api/ and src/, about 2 seconds alone: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const isTest = (name) => /\.test\.(c|m)?jsx?$/.test(name);
/** Every specifier a source loads: static imports, re-exports and dynamic imports. */
const loadsOf = (src) => [...src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?\sfrom\s+['"]([^'"]+)['"]|import\(\s*['"`]([^'"`]+)['"`]\s*\)|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g)].map((m) => m[1] ?? m[2] ?? m[3]);
/** A dynamic import whose name is no plain text (worked out at run time) cannot be read by name: the folder may hold none. */
const unreadableLoadsOf = (src) => [...src.matchAll(/\bimport\(\s*(?!['"`][^'"`$]+['"`]\s*\))[^)]*\)/g)].map((m) => m[0]);
/** The code of a source: its lines that are not comment lines. */
const codeOf = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
function sourcesUnder(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) sourcesUnder(full, out);
    else if (/\.(c|m)?jsx?$/.test(name)) out.push(full);
  }
  return out;
}
const rel = (full) => path.relative(ROOT, full).split(path.sep).join('/');

const LOADS = {
  'call.js': ['node:crypto', '../sharedResearch/modelTurn.js', '../sharedResearch/formSpend.js', './prompt.js', './checks.js', './lines.js'],
  'checks.js': [
    '../../../src/constants/sharedResearch.js', '../../../src/constants/companyShortName.js', '../sharedResearch/form.js', '../sharedResearch/companies.js',
    '../sharedResearch/sessionUniverse.js', './tail.js', './tradeWords.js', './numbers.js', './readings.js',
  ],
  'gate.js': ['../../../src/config/plainLinesFlags.js'],
  'lines.js': ['../../../src/constants/sharedResearch.js', '../directionPlans/row.js', './checks.js', './numbers.js', './readings.js', './view.js', './view.js'],
  'moneyCodes.js': [],
  'numbers.js': ['./moneyCodes.js'],
  'prompt.js': ['./tradeWords.js'],
  'readings.js': ['./numbers.js'],
  'stage.js': ['./prompt.js', './lines.js', './call.js'],
  'tail.js': [],
  'tradeWords.js': [],
  'view.js': ['node:crypto', './numbers.js'],
};

describe('the folder: its files, and what each one loads', () => {
  it('twelve files, by name', () => {
    expect(readdirSync(HERE).filter((n) => /\.js$/.test(n) && !isTest(n)).sort()).toEqual(Object.keys(LOADS).sort());
  });
  it.each(Object.entries(LOADS))('%s loads these and no other', (name, loads) => {
    expect(loadsOf(read(`api/_utils/plainLines/${name}`))).toEqual(loads);
  });
  it('the reader of imports reads every form of one', () => {
    expect(loadsOf("import a from './a.js';\nexport { b } from './b.js';\nconst c = await import('./c.js');\nimport './d.js';\nimport {\n  e,\n} from './e.js';")).toEqual(['./a.js', './b.js', './c.js', './d.js', './e.js']);
    // a dynamic import written with backticks, or with double quote marks, is read too
    expect(loadsOf('const f = await import(`./f.js`);\nconst g = await import("./g.js");')).toEqual(['./f.js', './g.js']);
  });
  it('no file of the folder loads a module by a name worked out at run time: every import can be read by name', () => {
    expect(unreadableLoadsOf('await import(name); await import(`./${name}.js`); await import(\'./a\' + \'.js\'); await import(\'./ok.js\'); await import(`./ok.js`);')).toEqual(['import(name)', 'import(`./${name}.js`)', 'import(\'./a\' + \'.js\')']);
    for (const name of Object.keys(LOADS)) expect(unreadableLoadsOf(codeOf(read(`api/_utils/plainLines/${name}`))), name).toEqual([]);
  });
  it('no file of the plain lines loads the ledger, a store, a database, the event record, a logger, the search or the research record', () => {
    const never = /playerSpend\/|\/store\.js|firebase|ideaEvents|shadowLogger|retrieval|researchRecords|ideaPlans\/|planChecks\/|node:fs|node:child_process|node:https?/;
    for (const [name, loads] of Object.entries(LOADS)) for (const l of loads) expect(l, `${name} loads ${l}`).not.toMatch(never);
  });
  it('what shows a line is light: view.js loads the number rules and a hash, the number rules one list of money codes, and nothing of the checks, the word list or the prompt', () => {
    expect(LOADS['view.js']).toEqual(['node:crypto', './numbers.js']);
    expect(LOADS['numbers.js']).toEqual(['./moneyCodes.js']);
    expect(LOADS['moneyCodes.js']).toEqual([]);
  });
  it('the prompt loads the closed word list and nothing else: no stored form, no example file, no fixture', () => {
    expect(LOADS['prompt.js']).toEqual(['./tradeWords.js']);
    expect(read('api/_utils/plainLines/prompt.js')).not.toMatch(/__fixtures__|readFileSync|kettle|lantern|Zentrobe/);
  });
});

describe('ONE READER OF THE SWITCH', () => {
  const all = [...sourcesUnder(path.join(ROOT, 'api')), ...sourcesUnder(path.join(ROOT, 'src'))];
  it('on the server only gate.js loads the switch\'s module; no screen file loads it or names the switch', () => {
    const named = all.filter((f) => !isTest(path.basename(f)) && /plainLinesFlags|PLAIN_LINES_MODE|PLAIN_LINES_ENABLED/.test(codeOf(readFileSync(f, 'utf8')))).map(rel).sort();
    expect(named).toEqual(['api/_utils/plainLines/gate.js', 'src/config/plainLinesFlags.js']);
    expect(all.length).toBeGreaterThan(1000);
  });
  it('every reader of the gate, by name, with each question it asks and how often: the route, the tab\'s read, the plan\'s builder, the plan\'s page', () => {
    const readers = all.filter((f) => !isTest(path.basename(f)) && rel(f) !== 'api/_utils/plainLines/gate.js').flatMap((f) => {
      const asked = [...codeOf(readFileSync(f, 'utf8')).matchAll(/\b(plainQuestionsOn|plainTestsOn|plainLinesFlagOn)\(/g)].map((m) => m[1]);
      return asked.length === 0 ? [] : [[rel(f), ...asked]];
    }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    expect(readers).toEqual([
      // the page and the followed copy hold the question too; what they show of the test asks for plain TESTS
      ['api/_utils/directionPlans/pageCheckDay.js', 'plainQuestionsOn', 'plainTestsOn'],
      // a row holds a plain test and never the question
      ['api/_utils/directionPlans/tab.js', 'plainTestsOn'],
      ['api/_utils/ideaPlans/model.js', 'plainQuestionsOn', 'plainTestsOn'],
      // the read-back, and the stage
      ['api/forge/shared-research.js', 'plainQuestionsOn', 'plainTestsOn', 'plainQuestionsOn', 'plainTestsOn'],
    ]);
  });
  it('no file of the folder but gate.js asks the gate: the switch is handed to each function by its caller', () => {
    for (const name of Object.keys(LOADS).filter((n) => n !== 'gate.js')) expect(codeOf(read(`api/_utils/plainLines/${name}`)), name).not.toMatch(/plainQuestionsOn|plainTestsOn|gate\.js/);
  });
  it('every file outside the folder that loads one of its modules, by name, with the module', () => {
    const outside = all.filter((f) => !isTest(path.basename(f)) && !rel(f).startsWith('api/_utils/plainLines/'));
    const found = outside.flatMap((f) => loadsOf(readFileSync(f, 'utf8')).filter((l) => /plainLines\//.test(l)).map((l) => `${rel(f)} <- ${l.split('plainLines/')[1]}`)).sort();
    expect(found).toEqual([
      'api/_utils/directionPlans/pageCheckDay.js <- gate.js',
      'api/_utils/directionPlans/pageCheckDay.js <- view.js',
      'api/_utils/directionPlans/tab.js <- gate.js',
      'api/_utils/directionPlans/tab.js <- view.js',
      'api/_utils/ideaPlans/model.js <- gate.js',
      'api/_utils/ideaPlans/model.js <- view.js',
      'api/forge/shared-research.js <- gate.js',
      'api/forge/shared-research.js <- stage.js',
      'api/forge/shared-research.js <- view.js',
    ]);
  });
});

describe('THE LOG: four lines, each a fixed word, the session\'s id, and a failure\'s name and code or a fixed reason', () => {
  it('only the stage prints, each line whole on one line of code, and nothing it prints is a line, a stored test or a question', () => {
    const codes = Object.keys(LOADS).map((name) => [name, codeOf(read(`api/_utils/plainLines/${name}`))]);
    const prints = codes.flatMap(([name, code]) => [...code.matchAll(/console\.(\w+)\(([^\n]*)\);/g)].map((m) => [name, m[1], m[2]]));
    // every use of the console in the folder is one of the prints read here: a print split over two lines would not be
    expect(codes.map(([name, code]) => [name, (code.match(/\bconsole\b/g) ?? []).length]).filter(([, n]) => n > 0)).toEqual([['stage.js', 4]]);
    expect(prints).toEqual([
      ['stage.js', 'error', '`[plain-lines] PLAIN_LINES_WRITE_LATE ${sessionId}: ${kept === NO_ANSWER ? \'no answer by the deadline\' : \'no time left to start\'}${closing}`'],
      ['stage.js', 'error', '`[plain-lines] PLAIN_LINES_STAGE_FAILED ${sessionId}: ${nameAndCodeOf(err)}`'],
      ['stage.js', 'error', '`[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${sessionId}: ${closed === NO_ANSWER ? \'no answer by the deadline; closed by that write if it lands, else by the ledger\\\'s sweep at its maximum\' : \'no time left to start; the ledger\\\'s sweep closes it at its maximum\'}`'],
      ['stage.js', 'error', '`[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${sessionId}: ${nameAndCodeOf(closeErr)}; the ledger\'s sweep closes it at its maximum`'],
    ]);
    // `closing`, the one part a print takes from a name, is one of three fixed texts
    expect(read('api/_utils/plainLines/stage.js')).toContain('const closing = !reserved ? \'\' : kept === NO_ANSWER ? \'; money set aside is closed by that write if it lands, else by the ledger\\\'s sweep at its maximum\' : \'; money set aside is closed by the ledger\\\'s sweep at its maximum\';');
    // the name and the code are the failure's own: never its message, which a store or a model can fill with anything
    expect(read('api/_utils/plainLines/stage.js')).toMatch(/const nameAndCodeOf = \(err\) => `\$\{String\(err\?\.name \?\? 'Error'\)\.slice\(0, 40\)\} \$\{Number\.isInteger\(err\?\.code\) \? err\.code : ''\}`\.trimEnd\(\);/);
    for (const name of Object.keys(LOADS)) expect(codeOf(read(`api/_utils/plainLines/${name}`)), name).not.toMatch(/\.message\b|\.stack\b/);
  });
});

describe('THE FILL STEP DOES NOT KNOW THE PLAIN LINES', () => {
  const NAMES = /plainLines|plain-lines|plainView|plainTest|PLAIN_/;
  it('no file of the research form names them, but its store', () => {
    const dir = path.join(ROOT, 'api/_utils/sharedResearch');
    const files = readdirSync(dir).filter((n) => /\.js$/.test(n) && !isTest(n));
    expect(files.length).toBeGreaterThan(30);
    expect(files.filter((n) => NAMES.test(readFileSync(path.join(dir, n), 'utf8')))).toEqual(['store.js']);
  });
  it('the store names them in its two new writers alone, and writes one field, once', () => {
    const src = read('api/_utils/sharedResearch/store.js');
    const code = codeOf(src);
    const from = code.indexOf('export async function reservePlainLines(');
    const to = code.indexOf('\n}\n', code.indexOf('export async function recordPlainLines(')) + 3;
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(NAMES.test(code.slice(0, from) + code.slice(to))).toBe(false);
    const writers = code.slice(from, to);
    expect([...writers.matchAll(/tx\.(update|set|create|delete)\(([^\n]*)\);/g)].map((m) => [m[1], m[2]])).toEqual([['update', 'ref, { plainLines }']]);
    // each makes at most one ledger call, and neither reads after its write
    expect((writers.match(/reservePlayerSpend\(/g) ?? []).length).toBe(1);
    expect((writers.match(/settlePlayerSpend\(|releasePlayerSpend\(/g) ?? []).length).toBe(2);
    expect((writers.match(/tx\.get\(/g) ?? []).length).toBe(2);
    expect(writers.indexOf('tx.update(')).toBeGreaterThan(writers.lastIndexOf('tx.get('));
    expect(writers).not.toMatch(/updatedAt|form:|planRow|lastStep|exchanges/);
  });
  it('the event record, the research record, the nightly check and the nightly wake never name them', () => {
    for (const folder of ['api/_utils/ideaEvents', 'api/_utils/researchRecords', 'api/_utils/planChecks', 'api/_utils/planWakes', 'api/_utils/planUpdates']) {
      const dir = path.join(ROOT, folder);
      const files = readdirSync(dir).filter((n) => /\.js$/.test(n) && !isTest(n));
      expect(files.length, folder).toBeGreaterThan(0);
      expect(files.filter((n) => NAMES.test(readFileSync(path.join(dir, n), 'utf8'))), folder).toEqual([]);
    }
  });
});

describe('THE ROUTE: two gated lines', () => {
  const code = codeOf(read('api/forge/shared-research.js'));
  it('the stage is called once, after the finishing save, behind the switch and only for a complete form; its answer is not read', () => {
    expect((code.match(/runPlainStage\(/g) ?? []).length).toBe(1);
    expect(code).toContain(
      '  if (plainQuestionsOn() && saved.session?.form?.state === \'complete\') {\n'
      + '    await runPlainStage({ db, uid, sessionId, stepId, attempt, t0, session: saved.session, tests: plainTestsOn(), inTurn, store: { reservePlainLines, recordPlainLines } });\n'
      + '  }\n',
    );
    const at = code.indexOf('runPlainStage(');
    expect(code.lastIndexOf('saved = await inTurn(() => recordStep(', at)).toBeGreaterThan(0);
    expect(code.indexOf('return formAnswer(', at)).toBeGreaterThan(at);
    // between the save and the stage, and between the stage and the answer, nothing else writes
    expect(code.slice(code.lastIndexOf('saved = await inTurn(() => recordStep(', at), at)).not.toMatch(/failStep\(|recordRead\(/);
  });
  it('the read-back\'s view is worked out once, behind the switch, and sent beside the form only when there is one', () => {
    expect((code.match(/plainViewOf\(/g) ?? []).length).toBe(1);
    expect(code).toContain(
      '    const plain = plainQuestionsOn()\n'
      + '      ? plainViewOf({ plainLines: session.plainLines, wrongIf: session.form?.fields?.wrongIf, question: session.form?.fields?.question, tests: plainTestsOn() })\n'
      + '      : null;\n',
    );
    expect(code).toContain('...(plain ? { plain } : {})');
    expect((code.match(/reservePlainLines|recordPlainLines/g) ?? []).length).toBe(4); // the import's two names, and the two handed to the stage
  });
  it('EVERY LINE OF THE ROUTE THAT NAMES THE PLAIN LINES, word for word: a stored plain line read anywhere else in the route shows here first', () => {
    // the route also makes the fill step's prompt, the question's proposal and the log record: none of them may be handed a plain line
    const naming = code.split('\n').filter((line) => /plainLines|PlainLines|plainView|plainQuestions|plainTests|\bplain\b/.test(line)).map((line) => line.trim());
    expect(naming).toEqual([
      'import { plainQuestionsOn, plainTestsOn } from \'../_utils/plainLines/gate.js\';',
      'import { runPlainStage } from \'../_utils/plainLines/stage.js\';',
      'import { plainViewOf } from \'../_utils/plainLines/view.js\';',
      'import { reservePlainLines, recordPlainLines } from \'../_utils/sharedResearch/store.js\';',
      'const plain = plainQuestionsOn()',
      '? plainViewOf({ plainLines: session.plainLines, wrongIf: session.form?.fields?.wrongIf, question: session.form?.fields?.question, tests: plainTestsOn() })',
      '...(plain ? { plain } : {}),',
      'if (plainQuestionsOn() && saved.session?.form?.state === \'complete\') {',
      'await runPlainStage({ db, uid, sessionId, stepId, attempt, t0, session: saved.session, tests: plainTestsOn(), inTurn, store: { reservePlainLines, recordPlainLines } });',
    ]);
  });
  it('every server file outside the folder that names the stored field, by name: a new reader of a stored plain line shows here first', () => {
    const all = sourcesUnder(path.join(ROOT, 'api'));
    const naming = all.filter((f) => !isTest(path.basename(f)) && !rel(f).startsWith('api/_utils/plainLines/') && /plainLines/.test(codeOf(readFileSync(f, 'utf8')))).map(rel).sort();
    expect(naming).toEqual([
      'api/_utils/directionPlans/pageCheckDay.js',
      'api/_utils/directionPlans/tab.js',
      'api/_utils/ideaPlans/model.js',
      'api/_utils/playerExport/model.js',
      'api/_utils/sharedResearch/store.js',
      'api/forge/shared-research.js',
    ]);
  });
});

describe('WHAT THE CALL IS GIVEN: the stored test, the stored question, the company\'s name and one word', () => {
  it.each([['figure'], ['date'], ['news'], ['price']])('a %s test: nothing typed, no source, no finding, no candidate, no peer, no symbol, no price level', (kind) => {
    for (const route of ['idea', 'direction', 'one_company']) {
      const form = formOf({ kind, route });
      const input = plainInputOf(form, { offerId: route === 'direction' ? 'a-made-up-offer XYZZY-OFFER' : null });
      const request = plainRequestOf({ company: input.company.short, route: input.route, test: input.test, question: input.question.text, tests: true });
      const sent = `${request.system}\n${request.user}\n${JSON.stringify(request.schema)}`;
      for (const never of [TYPED_WORDS, 'XYZZY', 'ZNTB', 'QQZA', 'Quillfeather', 'example.test', '33.2', '41.5', '0.0421']) expect(sent, `${kind} ${route} ${never}`).not.toContain(never);
      expect(request.user).toContain('Zentrobe Sheds');
      expect(request.user).toContain(form.fields.question.text);
      expect(request.user).toMatch(/^Company: Zentrobe Sheds\nWhere the plan came from: (idea|area|company)\n/);
    }
  });
  it('the made-up form holds every field of a real route block, each one marked, and a marked field everywhere else a typed word is kept', () => {
    // THE FIELDS ARE READ FROM THE CODE THAT STORES THEM, not from a list kept here: what the real builder returns
    // (sharedResearch/formRoute.js) on EACH OF ITS FOUR KINDS OF RETURN, with no network, and what the route adds when
    // it stores the block (forge/shared-research.js). A field added to any of those returns, or to the route's own
    // additions, fails this row until the made-up form holds it too. The four kinds are asserted below: a turn that
    // stopped reaching its return would otherwise leave that return unread (the review of 28 Dec 2026, LK-1).
    const built = new Set();
    const kinds = new Set();
    const reasons = new Set();
    const take = (block) => {
      kinds.add(block.kind);
      reasons.add(block.overrode);
      for (const key of Object.keys(block)) built.add(key);
    };
    const said = (output) => ({ ok: true, output: { area: null, company: null, noneKind: null, plain: 'a made-up reading', ...output } });
    const turns = [
      null,
      { ok: false, reason: 'aborted' },
      said({ reading: 'idea' }),
      said({ reading: 'direction', area: 'garden sheds' }),
      // a kind the list holds reaches the `none` return; one it does not hold falls back to an idea
      said({ reading: 'none', noneKind: FORM_NONE_KINDS[1] }),
      said({ reading: 'none', noneKind: 'unclear' }),
      { ok: true, output: { reading: 'nothing the list knows' } },
    ];
    for (const turn of turns) take(formRouteOf({ sentence: 'garden sheds sell well in spring', turn }));
    // the `one_company` return: a sentence that names exactly one company of the list, and a reading that gives the
    // same one. The list here is made up and holds one made-up symbol, so no listed company is named in this file
    const madeUpList = { has: (symbol) => symbol === 'ZZQX', retired: () => false };
    take(formRouteOf({ sentence: 'what about ZZQX', turn: said({ reading: 'one_company', company: { name: 'ZZQX', symbol: 'ZZQX' } }), universe: madeUpList }));
    take(threwRouteOf({ sentence: 'garden sheds sell well in spring', turn: null }));
    expect([...kinds].sort()).toEqual(['direction', 'idea', 'none', 'one_company']);
    // and the idea's own returns that a turn above was written for
    for (const reason of [null, 'read_failed', 'unrecognised']) expect(reasons.has(reason), String(reason)).toBe(true);
    const adds = /const route = \{\s*\.\.\.decided,([^}]*)\};/.exec(codeOf(read('api/forge/shared-research.js')));
    expect(adds, 'the route\'s own additions to the block were not found').not.toBeNull();
    const added = adds[1].split(',').map((part) => part.trim().split(':')[0].trim()).filter(Boolean);
    expect(added).toEqual(['stepId', 'calls', 'costUsd', 'elapsedMs', 'at']);
    expect(Object.keys(formOf().route).sort()).toEqual([...new Set([...built, ...added])].sort());
    expect(built.size).toBeGreaterThanOrEqual(14);
    const direction = JSON.stringify(formOf({ route: 'direction' }));
    for (const marked of ['XYZZY-TYPED', 'XYZZY-ROUTE', 'XYZZY-NAMED', 'XYZZY-EVENT', 'XYZZY-FIGURE', 'XYZZY-AREA', 'XYZZY-SHOWN', 'XYZZY-REASON', 'XYZZY-PAYERS', 'XYZZY-FACT', 'XYZZY-SOURCE', 'XYZZY-PEER', 'XYZZY-NEXT']) expect(direction, marked).toContain(marked);
    expect(JSON.stringify(formOf({ route: 'one_company' }))).toContain('XYZZY-ROUTED');
  });
  it.each([['figure'], ['date'], ['news'], ['price']])('THE CALL AS IT IS REALLY MADE, a %s test: everything the model adapter is handed holds no marked word of the form', async (kind) => {
    for (const route of ['idea', 'direction', 'one_company']) {
      for (const offerId of [null, 'a-made-up-offer XYZZY-OFFER']) {
        const form = formOf({ kind, route });
        const handed = [];
        const turn = async (args) => { handed.push(args); return { ok: false, reason: 'aborted', usage: null }; };
        await runPlainCall({ input: plainInputOf(form, { offerId }), tests: true, budgetMs: 6_000, turn });
        expect(handed).toHaveLength(1);
        const { signal: _signal, ...rest } = handed[0];
        expect(Object.keys(rest).sort()).toEqual(['deadlineAt', 'kind', 'maxOutputTokens', 'schema', 'system', 'user']);
        const sent = JSON.stringify(rest);
        for (const never of [TYPED_WORDS, 'XYZZY', 'ZNTB', 'QQZA', 'Quillfeather', 'garden sheds', 'example.test', '33.2', '41.5', '0.0421']) expect(sent, `${kind} ${route} ${never}`).not.toContain(never);
        expect(rest.user).toMatch(/^Company: Zentrobe Sheds\nWhere the plan came from: (idea|area|company)\n/);
      }
    }
  });
  it('the sentence a plan opens with is stored nowhere, so it cannot be given: the input is built from the form alone', () => {
    const src = codeOf(read('api/_utils/plainLines/lines.js'));
    const from = src.indexOf('export function plainInputOf(');
    const body = src.slice(from, src.indexOf('\n}\n', from));
    expect(body).not.toMatch(/planRow|opening|sells|idea\b|input\.text|candidates|fact\b|peers|nextCheck|flow/);
    expect(read('api/_utils/plainLines/prompt.js')).not.toMatch(/planRow|openingOf|planOpening/);
  });
});
