// api/_utils/planChecks/planChecks.guards.test.js
//
// WHAT THE CHECK MAY BE (beta task 3.2: session 1's pure check, session 2's store and job). Read from the source by the
// house parser (filmRoom/__fixtures__/jsSource.js), so a comment or a string cannot hide or fake a finding:
//   1. the folder's shipped files, by name, and what each may import, by name;
//   2. pure: no clock, no environment, no network, no store, no log line, no timer, no random number. The pure check
//      (check, free, lines, model, paid, sentenceClasses, replay, spend, night, gate) names none of them. Of the job's files, three are
//      named with exactly what they may touch: reader.js and store.js name a store themselves (a collection, a
//      transaction), run.js and store.js may print a log line, run.js sets a time limit on a model turn and on a
//      check's vendor reads. readings.js and source.js read only through other folders' readers, with the handle and
//      the fetch handed in. run.js is handed the database too: it passes the handle on, and reads the plan once
//      through the plan store's own reference (row 2c holds exactly that: it calls nothing on the handle itself). No
//      file here reads the clock or the environment: the run is handed its clock, its fetch, its key and its id by the
//      handler. (What this pattern sees is a store named directly. A WRITE anywhere under api/ is the write scan's to
//      catch, compositionProtectedStores.scan.test.js, and the ledger's importers are named in playerSpend/dark.test.js.)
//   3. only code ends a plan: the one place a plan's ending is made, that no model's answer can reach it, and that the
//      store and the run only APPLY the ending the pure check made (they make none, and change none);
//   4. who loads the check from outside the folder, by name; and who names each of reader.js's and updates.js's readers,
//      function by function (a check's whole record is never a route's to read).
// Beta task 3.3 (the update panel; the plan thread's rulings of 24 Dec 2026, answers 2 and 3) adds updates.js: the
// player's own updates, in a file that loads no wakes, so the panel's route can load it. Its entries are added below by
// name, each with its reason; no row is removed or loosened.
// Each rule is planted against: a copy of the source with the fault put in must be caught.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const LIB = 'api/_utils/planChecks';
const SHIPPED = ['check.js', 'free.js', 'gate.js', 'lines.js', 'model.js', 'night.js', 'paid.js', 'reader.js', 'readings.js', 'replay.js', 'run.js', 'sentenceClasses.js', 'source.js', 'spend.js', 'store.js', 'updates.js'];
const textOf = (name) => readFileSync(path.join(HERE, name), 'utf8');
const codeOf = (name, text = textOf(name)) => stripComments(text, name);
/** Code with every string and template literal emptied, so a word inside a line a player reads is not read as code. */
const bareOf = (code) => code.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");

describe('1. the folder: its shipped files and what each imports, by name', () => {
  it('holds exactly these shipped files', () => {
    const files = readdirSync(HERE, { withFileTypes: true }).filter((e) => e.isFile() && !/\.test\.js$/.test(e.name)).map((e) => e.name).sort();
    expect(files).toEqual(SHIPPED);
    // and no folder but the fixtures': a shipped file in a subfolder would be seen by none of the rows below
    expect(readdirSync(HERE, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()).toEqual(['__fixtures__']);
  });
  it.each([
    ['model.js', ['node:crypto']],
    ['lines.js', ['../evidence/publicationNames.js', '../ideaPlans/words.js']],
    ['source.js', ['../corporateActionsNotTrusted.js', '../dailyBars/facts.js', '../dailyBars/factsReader.js', '../dailyBars/factsRun.js', '../dailyBars/splits.js', '../planWakes/moves.js', '../setupEvaluator/evidenceValues.js']],
    ['free.js', ['../planWakes/earnings.js', '../sharedResearch/formSchedule.js', '../sharedResearch/session.js', './model.js', './source.js']],
    // sessionUniverse.js and stepSchema.js: the research directory's symbols and the shared rule's own reading of a
    // ticker-shaped word, for a capital word of the handed item's own (the ruling of 27 Dec 2026, point 11)
    ['paid.js', ['../evidence/publicationNames.js', '../explore/matchRule.js', '../sharedResearch/form.js', '../sharedResearch/sessionUniverse.js', '../sharedResearch/stepSchema.js', './model.js', './sentenceClasses.js']],
    // the word round (29 Dec 2026): what the check's sentence may never say, by class. Words in, a reason out: it loads nothing
    ['sentenceClasses.js', []],
    // updates.js: the one maker of the `read` block an update carries (the round after the Gate B sitting, section 6)
    ['check.js', ['../evidence/publicationNames.js', '../planWakes/intervals.js', '../sharedResearch/session.js', './free.js', './lines.js', './model.js', './paid.js', './updates.js']],
    ['replay.js', ['../evidence/eodhdNews.js', '../sharedResearch/companies.js', './check.js', './model.js']],
    // session 2: the switch, the money, the store, the readings, the run, the readers and the night's counts
    ['gate.js', ['../../../src/config/planCheckFlags.js']],
    ['spend.js', ['../sharedResearch/formSpend.js', '../sharedResearch/modelTurn.js', './model.js', './paid.js']],
    ['night.js', ['../planWakes/model.js', './model.js']],
    ['reader.js', ['../planWakes/reader.js', './model.js']],
    // beta task 3.3: the player's own updates, for the update panel's route. The check's model and nothing else: no wake,
    // no store that writes, no run, no model turn
    ['updates.js', ['./model.js']],
    ['readings.js', ['../evidence/eodhdNews.js', '../planWakes/earnings.js', '../sharedResearch/formMarket.js', '../sharedResearch/session.js', './free.js', './model.js', './source.js']],
    ['store.js', ['../ideaEvents/model.js', '../ideaEvents/store.js', '../ideaPlans/model.js', '../ideaPlans/store.js', '../planWakes/store.js', '../playerSpend/store.js', '../sharedResearch/session.js', '../sharedResearch/store.js', './lines.js', './model.js']],
    // retrieval.js: the one search's own time limit, a number (the search itself is handed in by the handler)
    ['run.js', ['../factSheet/reader.js', '../ideaPlans/store.js', '../planWakes/model.js', '../planWakes/reader.js', '../sharedResearch/companies.js', '../sharedResearch/retrieval.js', './check.js', './model.js', './readings.js', './source.js', './spend.js', './store.js']],
  ])('%s imports only what is named here', (name, imports) => {
    expect([...new Set(importSpecifiersOf(textOf(name), name))].sort()).toEqual(imports);
    expect(opaqueImportsOf(textOf(name), name)).toEqual([]);
  });
  it('the nightly prices are reached through one door, source.js, and by no other file here (ruling 15)', () => {
    for (const name of SHIPPED.filter((n) => n !== 'source.js')) expect(importSpecifiersOf(textOf(name), name).filter((s) => /dailyBars/i.test(s)), name).toEqual([]);
  });
  it('the two stores are written by store.js alone: no other file here imports the ledger, the event log\'s store or the wake\'s store', () => {
    const writers = /playerSpend\/store|ideaEvents\/store|planWakes\/store|sharedResearch\/store/;
    for (const name of SHIPPED.filter((n) => n !== 'store.js')) expect(importSpecifiersOf(textOf(name), name).filter((s) => writers.test(s)), name).toEqual([]);
    // the night scripts' side (night.js, reader.js) imports no writer and no model turn
    for (const name of ['night.js', 'reader.js']) expect(importSpecifiersOf(textOf(name), name).filter((s) => /store\.js$|modelTurn|\.\/run\.js|\.\/spend\.js/.test(s)), name).toEqual([]);
    // the route's side (updates.js, beta task 3.3): no writer, no model turn, and no wake either, by any of the wakes' files
    expect(importSpecifiersOf(textOf('updates.js'), 'updates.js').filter((s) => /store\.js$|modelTurn|\.\/run\.js|\.\/spend\.js|planWakes|\.\/reader\.js/.test(s))).toEqual([]);
  });
  it('planted: updates.js loading the wakes, by the wakes\' reader or through reader.js, is caught by its imports row', () => {
    const importsOf = (text) => [...new Set(importSpecifiersOf(text, 'updates.js'))].sort();
    expect(importsOf(textOf('updates.js'))).toEqual(['./model.js']);
    expect(importsOf(`import { readOpenWakesOfPlan } from '../planWakes/reader.js';\n${textOf('updates.js')}`)).toEqual(['../planWakes/reader.js', './model.js']);
    expect(importsOf(`import { readCheckOwed } from './reader.js';\n${textOf('updates.js')}`)).toEqual(['./model.js', './reader.js']);
  });
});

/** What a pure module may not name. Each entry: the fault's name and how it reads in code. */
const IMPURE = [
  ['clock', /\bDate\s*\.\s*now\b|\bDate\s*\(\s*\)|\bperformance\s*\.\s*now\b/],
  ['environment', /\bprocess\b|\bimport\s*\.\s*meta\b/],
  ['network', /\bfetch\b|\bXMLHttpRequest\b|\bWebSocket\b/],
  ['store', /firebase|firestore|\brunTransaction\b|\.(?:collection|collectionGroup|doc|batch|getAll)\s*\(/i],
  ['log', /\bconsole\b/],
  ['timer', /\bsetTimeout\b|\bsetInterval\b|\bsetImmediate\b|\bAbortSignal\b/],
  ['random', /\bMath\s*\.\s*random\b|\brandomUUID\b|\brandomBytes\b/],
  ['dynamic load', /\brequire\s*\(|\bimport\s*\(/],
];
/** The code inside the `${…}` of a template literal: bareOf blanks the whole literal, and code can sit in there. */
const templateCodeOf = (code) => bareOf([...code.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]).join('\n'));
const impureIn = (code) => IMPURE.filter(([, re]) => re.test(bareOf(code)) || re.test(templateCodeOf(code))).map(([name]) => name);

/** What run.js does with the database it is handed: what it calls on the handle itself, every write-shaped call, every document read. */
function runTouchesOf(code) {
  const bare = bareOf(code);
  return {
    onHandle: bare.match(/\bdb\s*\.\s*\w+/g) ?? [],
    writes: [...bare.matchAll(/([\w.)\]]+)\s*\.\s*(?:set|update|create|delete|add)\s*\(/g)].map((m) => m[1]).sort(),
    reads: [...bare.matchAll(/([\w.]+\([^()]*\))\s*\.\s*get\s*\(\s*\)/g)].map((m) => m[1]),
  };
}

/** The job's files that are not pure, each with exactly what it may touch. Every other shipped file touches nothing. */
const SERVER = { 'reader.js': ['store'], 'run.js': ['log', 'timer'], 'store.js': ['store', 'log'], 'updates.js': ['store'] }; // updates.js (beta task 3.3): it names the updates' store to read it, and nothing else

describe('2. pure: no clock, no environment, no network, no store, no log line (the build prompt\'s section 3.1)', () => {
  it.each(SHIPPED)('%s', (name) => {
    expect(impureIn(codeOf(name))).toEqual(SERVER[name] ?? []);
  });
  it('2c. run.js is handed the database and calls nothing on it itself: it passes the handle on, reads the plan once through the plan store\'s own reference, and writes nothing', () => {
    const run = codeOf('run.js');
    expect(runTouchesOf(run)).toEqual({ onHandle: [], writes: ['byPlan', 'ctx.shared'], reads: ['planRefOf(db, planId)'] }); // the two are Maps of the run's own
    // planted: a collection named on the handle, a write through a reference, a second document read
    expect(runTouchesOf(`${run}\nawait db.collection('ideaPlans').doc(planId).get();`).onHandle).toEqual(['db.collection']);
    expect(runTouchesOf(`${run}\nawait planRefOf(db, planId).update({ rev: 2 });`).writes).toEqual(['byPlan', 'ctx.shared', 'planId)']);
    expect(runTouchesOf(`${run}\nconst w = await wakeRefOf(db, id).get();`).reads).toEqual(['planRefOf(db, planId)', 'wakeRefOf(db, id)']);
  });
  it('no file here reads the clock, the environment, the network or a random number, the job\'s files included', () => {
    for (const name of SHIPPED) expect(impureIn(codeOf(name)).filter((f) => ['clock', 'environment', 'network', 'random', 'dynamic load'].includes(f)), name).toEqual([]);
  });
  it('planted: each fault is caught, and a comment or a line\'s words are not a fault', () => {
    const base = codeOf('free.js');
    const plants = {
      clock: 'const t = Date.now();', environment: 'const k = process.env.KEY;', network: 'await fetch(url);', store: 'db.collection(name).doc(id);',
      log: 'console.log(x);', timer: 'setTimeout(f, 1);', random: 'const r = Math.random();', 'dynamic load': 'const m = await import(name);',
    };
    for (const [name, line] of Object.entries(plants)) expect(impureIn(`${base}\n${line}\n`), name).toEqual([name]);
    expect(impureIn(`${base}\nconst d = new Date();\n`)).toEqual(['clock']);
    // a bare Date() is the clock too (it returns the time as text), and so is a clock read inside a template literal
    expect(impureIn(`${base}\nconst d = Date();\n`)).toEqual(['clock']);
    expect(impureIn(`${base}\nconst s = \`at \${Date.now()}\`;\n`)).toEqual(['clock']);
    expect(impureIn(`${base}\nconst s = \`key \${process.env.KEY}\`;\n`)).toEqual(['environment']);
    // words inside a template literal, and a string inside its code, are still not code
    expect(impureIn(`${base}\nconst s = \`the console said fetch \${ok ? 'Date.now()' : ''}\`;\n`)).toEqual([]);
    // a time made from a time handed in is no clock; words in a string or a comment are not code
    expect(impureIn(`${base}\nconst d = new Date(Date.parse(nowIso) + 1);\nconst s = 'We could not fetch the news; the console said Date.now()';\n`)).toEqual([]);
    expect(impureIn(stripComments(`${textOf('free.js')}\n// fetch(url); console.log(1); Date.now()\n`, 'planted'))).toEqual([]);
  });
});

/** Every statement of check.js that makes or names a plan's ending. */
function endingsIn(code) {
  const bare = bareOf(code);
  return {
    madeBy: (bare.match(/\bENDED_BY_CODE\b/g) ?? []).length,
    assigned: [...bare.matchAll(/\bconst\s+ends\s*=\s*([^\n]+)/g)].map((m) => m[1].trim()),
    reassigned: (bare.match(/\bends\s*(?:=(?!=)|\.\w+\s*=(?!=))/g) ?? []).length,
    broken: [...code.matchAll(/([^\n]*)'broken'/g)].map((m) => m[1].trim()),
    wrongIfResult: [...code.matchAll(/([^\n]*)wrong_if: ([^\n,]+),/g)].map((m) => m[2].trim()),
  };
}

describe('3. only code ends a plan, and only on the price wrong-if code tested (rules 7 and 8)', () => {
  const check = codeOf('check.js');
  it('check.js makes a plan\'s ending in one statement, from the price test\'s hit and nothing else', () => {
    const e = endingsIn(check);
    // named twice: its import, and the one statement that uses it
    expect(e.madeBy).toBe(2);
    expect(e.assigned).toEqual(['price.applies && price.hit !== null']);
    // `const ends = …` is the one write: nothing assigns to it or into it afterwards
    expect(e.reassigned).toBe(1);
    expect(e.broken).toEqual(["if (result === 'wrong_if') after = { state:"]);
    expect(e.wrongIfResult).toEqual(['price.applies && price.hit !== null']);
  });
  it('the price test\'s hit is made in free.js priceTestOf only, from a stored close and the level', () => {
    const free = bareOf(codeOf('free.js'));
    expect([...free.matchAll(/\bhit\s*=(?!=)\s*([^\n;]+)/g)].map((m) => m[1].trim())).toEqual(['null', '{ day, close, level: levelCents / 100, side: side === 0 ? \'\' : side < 0 ? \'\' : \'\' }']);
    // check.js reads the hit and never writes one
    const hitWrite = /\bhit\s*=(?!=)/;
    expect(bareOf(check)).not.toMatch(hitWrite);
    expect(bareOf(`${check}\nprice.hit = { day: night, close: 1, level: 1, side: '' };\n`)).toMatch(hitWrite);
    for (const name of SHIPPED.filter((n) => !['free.js', 'check.js'].includes(n))) expect(bareOf(codeOf(name)), name).not.toMatch(/\bhit\s*=(?!=)|\bprice\s*\.\s*hit\b/);
    // the paid step's file names no ending, no broken health and no price test
    const paid = codeOf('paid.js');
    expect(bareOf(paid)).not.toMatch(/\bENDED_|\bends\b|\bpriceTestOf\b|\bPLAN_HEALTH_STATES\b/);
    expect(paid).not.toMatch(/'broken'|'ended'|'wrong_if'[^_]/);
  });
  it('nothing a paid step answered is read where the ending is made: the statements between the price test and the ending name the answer for the result only', () => {
    const bare = bareOf(check);
    const ending = bare.slice(bare.indexOf('const ends ='), bare.indexOf('const ends =') + 400).split('\n').slice(0, 3).join('\n');
    expect(ending).not.toMatch(/\bfinding\b|\banswer\b|\bchecked\b|\boutput\b|\bpaid\b|\bverdict\b/);
    const applies = bare.slice(bare.indexOf('const applies = {'), bare.indexOf('const result ='));
    expect(applies.split('\n').find((l) => l.includes('wrong_if:'))).not.toMatch(/\bfinding\b|\banswer\b|\bchecked\b|\bverdict\b/);
  });
  it('planted: a second way to end a plan, or a model\'s answer in the ending, is caught', () => {
    const more = endingsIn(`${check}\nconst late = finding?.verdict === 'wrong_if_claim' ? { by: ENDED_BY_CODE } : null;\n`);
    expect(more.madeBy).toBe(3);
    const swapped = endingsIn(check.replace('const ends = price.applies && price.hit !== null', 'const ends = (price.applies && price.hit !== null) || finding?.verdict === \'wrong_if_claim\''));
    expect(swapped.assigned).not.toEqual(['price.applies && price.hit !== null']);
    const result = endingsIn(check.replace('wrong_if: price.applies && price.hit !== null,', 'wrong_if: (price.applies && price.hit !== null) || finding !== null,'));
    expect(result.wrongIfResult).not.toEqual(['price.applies && price.hit !== null']);
    const again = endingsIn(`${check}\nends.reason = finding.verdict;\n`);
    expect(again.reassigned).toBe(2);
    const health = endingsIn(`${check}\nif (finding) after = { state: 'broken' };\n`);
    expect(health.broken).toHaveLength(2);
  });
});

/** How store.js handles a plan's ending: every statement that names one, and every write of the plan and of the counter. */
function storeEndingsIn(code) {
  const bare = bareOf(code);
  const block = bare.slice(Math.max(0, bare.indexOf('if (out.ends !== null) {')));
  return {
    ends: (bare.match(/\bends\b/g) ?? []).length,
    outEnds: (bare.match(/\bout\.ends\b/g) ?? []).length,
    endsArg: [...bare.matchAll(/\bends\s*:\s*([^,\n}]+)/g)].map((m) => m[1].trim()),
    outWritten: (bare.match(/\bout\s*(?:\.\s*\w+\s*)*=(?!=)/g) ?? []).length,
    makers: (bare.match(/\bcheckedPlanOf\s*\(/g) ?? []).length,
    planTouched: [...bare.matchAll(/\btx\.(\w+)\(\s*planRef\b/g)].map((m) => m[1]),
    counterWrites: [...bare.matchAll(/([^\n]*)\btx\.(?:set|update|create|delete)\(\s*planIndexRefOf\b/g)].map((m) => m[1].trim()),
    followingSet: [...bare.matchAll(/\bfollowing\s*=(?!=)\s*([^;\n]+)/g)].map((m) => m[1].trim()),
    followingInBlock: /\bfollowing\s*=(?!=)/.test(block.slice(0, block.indexOf('}'))),
    literal: /'broken'|'ended'|\bENDED_|\bstatus\s*:/.test(code),
  };
}
/** How run.js handles the pure check's answer: where it is made, whether it is ever changed, and how it is handed on. */
function runEndingsIn(code) {
  const bare = bareOf(code);
  return {
    names: bare.match(/\bends\b|\bENDED_|\bcheckedPlanOf\b|\bplanIndexRefOf\b|\btx\s*\./g) ?? [],
    literal: /'broken'|'ended'|\bstatus\s*:/.test(code),
    outMade: [...bare.matchAll(/\b(?:const|let|var)\s+out\s*=\s*([^\n]+)/g)].map((m) => m[1].trim()),
    outWritten: (bare.match(/\bout\s*(?:\.\s*\w+\s*)*=(?!=)/g) ?? []).length,
    handed: [...bare.matchAll(/\bfinishCheck\(db, \{([\s\S]*?)\}\)/g)].map((m) => (/\bout: null\b/.test(m[1]) ? 'null' : /\bout,/.test(m[1]) && !/\bout\s*:/.test(m[1]) ? 'out' : 'other')),
  };
}

describe('3b. the store and the run apply the ending the pure check made: they make none and change none', () => {
  const store = codeOf('store.js');
  const run = codeOf('run.js');
  it('store.js: every ending it names is the check\'s own `out.ends`, handed whole to the plan model\'s one maker; the plan is written once, and the counter only when code ended the plan', () => {
    const e = storeEndingsIn(store);
    expect(e.ends).toBe(e.outEnds + 1); // `ends: out.ends`, the one argument, and nothing else named so
    expect(e.outEnds).toBe(7); // five where the ending is applied, and two in the check, before anything is read, that the ending and the result agree
    expect(e.endsArg).toEqual(['out.ends']);
    expect(e.outWritten).toBe(1); // the parameter's own default, `out = null`: nothing assigns to it or into it
    expect(e.makers).toBe(1);
    expect(e.planTouched).toEqual(['get', 'update']);
    expect(e.counterWrites).toEqual(['if (following !== null)']);
    expect(e.followingSet).toEqual(['null', 'followingOf(index, userId).filter((id) => id !== planId)']);
    expect(e.followingInBlock).toBe(true);
    expect(e.literal).toBe(false);
  });
  it('run.js: the check\'s answer is made once, by runCheck, never changed, and handed to the store as it is; the run names no ending and writes no plan', () => {
    const e = runEndingsIn(run);
    expect(e.names).toEqual([]);
    expect(e.literal).toBe(false);
    expect(e.outMade).toEqual(['await runCheck({']);
    expect(e.outWritten).toBe(1);
    expect(e.handed).toEqual(['null', 'null', 'out']);
  });
  it('no other file of the job names an ending, a broken health or an ended status', () => {
    for (const name of ['gate.js', 'night.js', 'reader.js', 'readings.js', 'source.js', 'spend.js']) {
      expect(bareOf(codeOf(name)), name).not.toMatch(/\bENDED_|\bcheckedPlanOf\b|\bends\b/);
      expect(codeOf(name), name).not.toMatch(/'broken'|'ended'/);
    }
  });
  it('planted: an ending made or changed in the store or the run is caught', () => {
    expect(storeEndingsIn(store.replace('known: out.known, ends: out.ends,', 'known: out.known, ends: out.ends ?? made,')).endsArg).toEqual(['out.ends ?? made']);
    const second = storeEndingsIn(`${store}\ntx.update(planRef, { status: 'ended' });\n`);
    expect(second.planTouched).toEqual(['get', 'update', 'update']);
    expect(second.literal).toBe(true);
    const changed = storeEndingsIn(`${store}\nout.ends = { by: 'code', reason: answer.verdict };\n`);
    expect(changed.outWritten).toBe(2);
    expect(storeEndingsIn(`${store}\nconst ends = finding ? made : null;\n`).ends).not.toBe(storeEndingsIn(store).outEnds + 1);
    expect(storeEndingsIn(`${store}\ntx.set(planIndexRefOf(db, userId), { userId, following: [] });\n`).counterWrites).toHaveLength(2);
    expect(storeEndingsIn(store.replace('following = followingOf(index, userId)', 'following = everyOf(index, userId)')).followingSet).not.toEqual(storeEndingsIn(store).followingSet);
    expect(runEndingsIn(`${run}\nout.ends = { by: 'code' };\n`).outWritten).toBe(2);
    expect(runEndingsIn(`${run}\nout.ends = { by: 'code' };\n`).names).toEqual(['ends']);
    expect(runEndingsIn(run.replace('nightCloseIso, out,', 'nightCloseIso, out: { ...out, ends: made },')).handed).toEqual(['null', 'null', 'other']);
    expect(runEndingsIn(run.replace('const out = await runCheck({', 'const out = await otherCheck({')).outMade).toEqual(['await otherCheck({']);
  });
});

// The repo is read once, as the file loads (the other censuses do the same): a row's own time is then the comparison only.
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.git']);
function walk(rel, out = []) {
  for (const ent of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || SKIP.has(ent.name)) continue;
    const child = `${rel}/${ent.name}`;
    if (ent.isDirectory()) walk(child, out);
    else if (/\.(?:[cm]?js|jsx)$/.test(ent.name)) out.push(child);
  }
  return out;
}
const OUTSIDE = ['api', 'src', 'scripts', 'test'].flatMap((d) => walk(d)).filter((f) => !f.startsWith(`${LIB}/`));
/** Does this file, by its own text, import a module of the check's folder? */
const importsTheCheck = (file, text) => /planChecks/i.test(text)
  && importSpecifiersOf(text, file).some((s) => /(?:^|\/)planChecks\//i.test(path.posix.normalize(path.posix.join(path.posix.dirname(file), s))));
const IMPORTERS = OUTSIDE.filter((f) => importsTheCheck(f, readFileSync(path.join(ROOT, f), 'utf8')));

/** The shipped files outside the folder that load the check, each with the one reason it does. */
const SHIPPED_IMPORTERS = [
  'api/_utils/planUpdates/source.js', // the update panel's one door (beta task 3.3): whether checks run, and the player's own updates
  'api/_utils/playerRemoval/model.js', // the two stores' names, for a player's removal
  'api/cron/plan-check.js', // the job: the switch and the run
  'scripts/experiments/plan-check-sitting/dryPack.mjs', // the sitting's dry run: the build's own replay cases as a made-up pack
  'scripts/experiments/plan-check-sitting/sitting.mjs', // the Gate B sitting (session 3): the replay's own runCase with a real model turn handed in
  'scripts/plan-check-night.mjs', // one night's checks, printed: the night's counts and the reader
  'scripts/plan-wake-night.mjs', // its one line for the checks: the night's counts and the reader
];
const isTestFile = (f) => /\.test\.[cm]?jsx?$/.test(f) || /(?:^|\/)__fixtures__\//.test(f) || f.startsWith('test/');

describe('4. who loads the check from outside its folder, by name', () => {
  it('reads the repo', () => {
    expect(OUTSIDE.length).toBeGreaterThan(3000);
    for (const f of ['api/cron/plan-wake.js', 'api/forge/shared-research.js', 'src/App.jsx']) expect(OUTSIDE).toContain(f);
  });
  it('the shipped files that import it are exactly these', () => {
    // sorted on both sides: a folder's listing comes in the file system's order, which differs by machine
    expect(IMPORTERS.filter((f) => !isTestFile(f)).sort()).toEqual([...SHIPPED_IMPORTERS].sort());
  });
  it('no screen and no other job loads it: every importer is the job, the removal list, a night script, the sitting, or the update panel\'s door (through which the research route\'s panel reads whether checks run and the player\'s own updates)', () => {
    expect(IMPORTERS.filter((f) => !isTestFile(f) && (f.startsWith('src/') || f.startsWith('api/agent/') || f.startsWith('api/forge/') || f.startsWith('api/league/')))).toEqual([]);
    expect(IMPORTERS.filter((f) => f.startsWith('api/cron/') && !isTestFile(f))).toEqual(['api/cron/plan-check.js']);
  });
  it('what each shipped importer loads, by name: only the job loads the run; no script loads the store that writes', () => {
    const loadedBy = (file) => importSpecifiersOf(readFileSync(path.join(ROOT, file), 'utf8'), file).map((s) => path.posix.normalize(path.posix.join(path.posix.dirname(file), s))).filter((s) => s.startsWith(`${LIB}/`)).map((s) => s.slice(LIB.length + 1)).sort();
    expect(loadedBy('api/cron/plan-check.js')).toEqual(['gate.js', 'run.js']);
    expect(loadedBy('api/_utils/playerRemoval/model.js')).toEqual(['model.js']);
    // the update panel's door (beta task 3.3): the switch's gate, the updates' reader, and the check's own approved lines
    // (pure: the standing line of a price test that cannot run); never reader.js (it loads the wakes), the store, the
    // run or the check itself
    expect(loadedBy('api/_utils/planUpdates/source.js')).toEqual(['gate.js', 'lines.js', 'updates.js']);
    expect(loadedBy('scripts/plan-check-night.mjs')).toEqual(['night.js', 'reader.js']);
    expect(loadedBy('scripts/plan-wake-night.mjs')).toEqual(['night.js', 'reader.js']);
    // the sitting: the replay, the requests' ceilings and the words; never the job's run, the store, a reader or a vendor's reader
    expect(loadedBy('scripts/experiments/plan-check-sitting/sitting.mjs')).toEqual(['lines.js', 'model.js', 'paid.js', 'replay.js', 'spend.js']);
    expect(loadedBy('scripts/experiments/plan-check-sitting/dryPack.mjs')).toEqual(['__fixtures__/replayCases.js', 'model.js', 'replay.js']);
  });
  it('planted: each way of importing it is caught, and its name in a comment or a string is not an import', () => {
    expect(importsTheCheck('api/cron/plan-check.js', "import { runCheck } from '../_utils/planChecks/check.js';\n")).toBe(true);
    expect(importsTheCheck('api/_utils/other/x.js', "export { runCheck } from '../planChecks/check.js';\n")).toBe(true);
    expect(importsTheCheck('scripts/x.mjs', "const m = await import('../api/_utils/planChecks/replay.js');\n")).toBe(true);
    expect(importsTheCheck('api/_utils/other/x.js', "// see ../planChecks/check.js\nconst where = 'api/_utils/planChecks/check.js';\n")).toBe(false);
  });
});

// The go of 23 Dec 2026, section 2 point 6: 'Two readers, each named in its census.' reader.js holds three readers and
// updates.js the player's own (beta task 3.3 moved readPlayerUpdates there: the plan thread's ruling of 24 Dec 2026,
// answer 2), and who may name each is held FUNCTION BY FUNCTION: an importer of a file is not thereby free to call every
// reader in it. The two night readers return every player's checks; no route and no screen may ever name one.
const PANEL = (...names) => names.map((n) => `api/_utils/planUpdates/${n}`); // the update panel's folder: its door names what it passes on
const READERS = {
  // reader.js
  readCheckOwed: [], // is a check owed for this plan. The archetype's read (stage 6) will be its first caller
  readNightChecks: ['scripts/plan-check-night.mjs', 'scripts/plan-wake-night.mjs'], // one night's checks, every player's: the night scripts only
  readUnfinishedChecks: ['scripts/plan-check-night.mjs'], // the checks still running: the check's night script only
  // updates.js (beta task 3.3): the update panel's folder, through its one door, and nothing else
  readPlayerUpdates: PANEL('reader.js', 'source.js'), // one player's updates: the panel's read
  playerUpdateRefOf: PANEL('source.js', 'store.js'), // one update's document: the panel's answers read it, in their own transaction
  ownUpdateOf: PANEL('source.js', 'store.js'), // that document as the asking player's own, or nothing
  updateReadOf: PANEL('panel.js', 'source.js'), // the update's optional `read` block, as a player may be sent it
  updateReadBlockOf: [`${LIB}/check.js`], // the same block, made: the check writes it on each update, and nothing else makes one
};
/** Which file each reader is in: every function a file exports is a row above. */
const READER_FILES = {
  'reader.js': ['readCheckOwed', 'readNightChecks', 'readUnfinishedChecks'],
  'updates.js': ['ownUpdateOf', 'playerUpdateRefOf', 'readPlayerUpdates', 'updateReadBlockOf', 'updateReadOf'],
};
/** Does this file's code (its comments taken out) name the function? */
const namesFn = (fn, file, text) => text.includes(fn) && new RegExp(`\\b${fn}\\b`).test(stripComments(text, file));

describe('4b. who names each of reader.js\'s and updates.js\'s readers, function by function', () => {
  const shipped = [...OUTSIDE, ...SHIPPED.filter((name) => !Object.hasOwn(READER_FILES, name)).map((name) => `${LIB}/${name}`)].filter((f) => !isTestFile(f));
  const texts = new Map();
  const textAt = (f) => { if (!texts.has(f)) texts.set(f, readFileSync(path.join(ROOT, f), 'utf8')); return texts.get(f); };
  it.each(Object.entries(READER_FILES))('%s exports exactly these readers, and each has its row', (name, readers) => {
    expect([...codeOf(name).matchAll(/\bexport\s+(?:async\s+)?function\s+(\w+)/g)].map((m) => m[1]).sort()).toEqual(readers);
    for (const fn of readers) expect(Object.hasOwn(READERS, fn), fn).toBe(true);
  });
  it('every row is a reader of one of the two files, and of one only', () => {
    expect(Object.keys(READERS).sort()).toEqual(Object.values(READER_FILES).flat().sort());
    // neither file names the other's readers: reader.js loads the wakes, and updates.js must stay clear of it
    for (const [name, readers] of Object.entries(READER_FILES)) {
      const others = Object.keys(READERS).filter((fn) => !readers.includes(fn));
      expect(others.filter((fn) => namesFn(fn, name, textOf(name))), name).toEqual([]);
    }
  });
  it.each(Object.entries(READERS))('%s is named by exactly these shipped files', (fn, files) => {
    expect(shipped.filter((f) => namesFn(fn, f, textAt(f))).sort()).toEqual(files);
  });
  it('planted: a route that names a night reader is caught, however it loads it; the name in a comment is not a use', () => {
    expect(namesFn('readNightChecks', 'api/agent/x.js', "import { readPlayerUpdates, readNightChecks } from '../_utils/planChecks/reader.js';\n")).toBe(true);
    expect(namesFn('readNightChecks', 'api/agent/x.js', "const r = await import('../_utils/planChecks/reader.js');\nawait r.readNightChecks(db, { night });\n")).toBe(true);
    expect(namesFn('readNightChecks', 'api/agent/x.js', "// never readNightChecks here\nimport { readPlayerUpdates } from '../_utils/planChecks/reader.js';\n")).toBe(false);
  });
});
