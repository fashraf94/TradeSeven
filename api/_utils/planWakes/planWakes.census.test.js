// api/_utils/planWakes/planWakes.census.test.js
//
// WHO MAY REACH THE WAKES (beta task 3.1, session 2). A wake is internal: no player-facing line, and no route that answers
// a player may load the store's writes, the run or task 3.2's reader. An import scan of every code file in api/, src/,
// scripts/ and test/, by the house parser (filmRoom/__fixtures__/jsSource.js), plus the closure of every handler under
// api/. And what the server's modules here may import: nothing of the event record's writers (rule 5: a plan is never
// changed and no event is written), nothing of the nightly prices (the founder's boundary of 21 Dec 2026), no model or
// search client. A new importer is added here by name. Out of scope by design: a path assembled at run time.
//
// THE PRICE-MOVE WAKE (rule version plan-wake/2; the founder's go of 23 Dec 2026, decision A). The boundary row stands as it
// was: the job still imports nothing of the nightly prices. One row is added: the job reads their stored documents of ONE
// collection, dailyRiskFacts, by id, and names no other collection of theirs.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/planWakes';
const isTest = (f) => /\.test\.[cm]?jsx?$/.test(f) || f.startsWith('test/') || /\/__(?:fixtures|testsupport)__\//.test(f);

function walk(rel, out = []) {
  for (const ent of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.name === 'node_modules' || ent.name === 'dist') continue;
    const child = `${rel}/${ent.name}`;
    if (ent.isDirectory()) walk(child, out);
    else if (/\.(?:[cm]?js|jsx|ts|tsx)$/.test(ent.name)) out.push(child);
  }
  return out;
}
const FILES = ['api', 'src', 'scripts', 'test'].flatMap((d) => walk(d));
const TEXT = new Map(FILES.map((f) => [f, readFileSync(path.join(ROOT, f), 'utf8')]));
const norm = (p) => p.replace(/[?#].*$/s, '').replace(/\.js$/i, '').toLowerCase();
const targetsOf = (file, text) => importSpecifiersOf(text, file).filter((s) => s.startsWith('.')).map((s) => norm(path.posix.normalize(path.posix.join(path.posix.dirname(file), s))));
const importsCache = new Map();
const importsOf = (file) => { if (!importsCache.has(file)) importsCache.set(file, targetsOf(file, TEXT.get(file))); return importsCache.get(file); };
/** The shipped files that import one of planWakes' modules, from outside it. */
const importersOf = (module, files = FILES.filter((f) => !isTest(f) && !f.startsWith(`${LIB}/`) && /planwakes/i.test(TEXT.get(f)))) => files.filter((f) => importsOf(f).includes(norm(`${LIB}/${module}`))).sort();

describe('who imports the wakes\' modules, outside their folder and the tests: each by name', () => {
  it('reads the repo', () => {
    expect(FILES.length).toBeGreaterThan(3000);
    for (const f of ['api/cron/plan-wake.js', 'api/forge/shared-research.js', 'src/App.jsx', 'scripts/plan-wake-night.mjs']) expect(FILES).toContain(f);
  });
  it.each([
    // beta task 5.3: the fact sheet reads a plan's wakes (its reader.js: by id, and a night's record); its source.js passes on pure rules
    // beta task 3.2, session 2 (the plan thread's ruling 16 of 22 Dec 2026; the go of 23 Dec 2026): the check's job closes
    // the wakes it answers through the store's own close (planChecks/store.js), reads the woken plans and one plan's open
    // wakes through the reader (planChecks/run.js, planChecks/reader.js), and the night script reads the woken plans
    // monitoring in tabs, the server half, Part A (the plan thread's ruling 10 of 25 Dec 2026): the calendar's own read of the
    // report dates (companyReports/run.js), which the job calls after its run, takes the followed plans through this store's
    // read, its window's days from the model and its batches from earnings.js; nothing of it reaches a rule or a wake
    ['store.js', ['api/_utils/companyReports/run.js', 'api/_utils/factSheet/reader.js', 'api/_utils/planChecks/store.js', 'scripts/plan-wake-night.mjs']],
    ['run.js', ['api/cron/plan-wake.js']],
    ['reader.js', ['api/_utils/factSheet/reader.js', 'api/_utils/planChecks/reader.js', 'api/_utils/planChecks/run.js', 'scripts/plan-check-night.mjs']],
    // Beta task 3.3 (the update panel; the plan thread's ruling of 24 Dec 2026, answers 6 and 7): the panel's one door
    // (planUpdates/source.js) passes on the request's one write ("Check again"), the wakes' switch (while it is off the
    // panel offers no request) and, from the model, the latest night and a night's close (the price since following).
    ['requestStore.js', ['api/_utils/planUpdates/source.js']],
    ['gate.js', ['api/_utils/planUpdates/source.js', 'api/cron/plan-wake.js']],
    // (task 3.2, session 2: the night a run decides, `latestNightOf`, for the check's run, its night's counts and its script)
    ['model.js', ['api/_utils/companyReports/run.js', 'api/_utils/factSheet/source.js', 'api/_utils/planChecks/night.js', 'api/_utils/planChecks/run.js', 'api/_utils/planUpdates/source.js', 'api/_utils/playerRemoval/model.js', 'scripts/plan-check-night.mjs', 'scripts/plan-wake-night.mjs']],
    ['rules.js', ['api/_utils/factSheet/source.js']], ['requests.js', ['api/_utils/factSheet/source.js']], ['peers.js', []],
    // The price-move wake's pure decision (rule version plan-wake/2): the hand-run count of Phase 0 adds up its answers.
    // Beta task 3.2, session 2: the check reads a stored price fact as the wake reads it (`moveAnswerOf`, called, never
    // copied: one definition of an unusual move and of when one is not known), through its one door to the nightly prices.
    ['moves.js', ['api/_utils/planChecks/source.js', 'scripts/experiments/plan-wake-moves/count.mjs']],
    // Beta task 3.2 (the check on a followed plan, the plan thread's ruling 16 of 22 Dec 2026): the pure check asks which
    // symbols the earnings calendar does not know, and moves the next check through the wakes' own function.
    // Session 2: the job's own earnings read uses the wake job's window, batches and judgement (planChecks/readings.js).
    ['earnings.js', ['api/_utils/companyReports/run.js', 'api/_utils/factSheet/source.js', 'api/_utils/planChecks/free.js', 'api/_utils/planChecks/readings.js']], ['intervals.js', ['api/_utils/planChecks/check.js']],
  ])('%s', (module, importers) => {
    expect(importersOf(module)).toEqual(importers);
  });
  it('planted: each way of importing is caught', () => {
    for (const text of ["import { readWokenPlans } from '../_utils/planWakes/reader.js';", "const r = await import('../_utils/planWakes/reader.js');", "export * from '../_utils/PlanWakes/Reader';", "const r = require('../_utils/planWakes/reader');"]) {
      expect(targetsOf('api/forge/x.js', text)).toEqual([norm(`${LIB}/reader.js`)]);
    }
    expect(targetsOf('api/forge/x.js', "// import '../_utils/planWakes/reader.js'\nconst s = \"from '../_utils/planWakes/reader.js'\";")).toEqual([]);
  });
});

describe('of the wakes\' modules a route reaches only the request\'s one write; the rest only the nightly job reaches', () => {
  const byTarget = new Map(FILES.map((f) => [norm(f), f]));
  const closureOf = (start) => {
    const seen = new Set([start]);
    for (const f of seen) for (const t of importsOf(f)) { const hit = byTarget.get(t) ?? byTarget.get(`${t}/index`); if (hit) seen.add(hit); }
    return seen;
  };
  it('of every handler under api/, the store is reached by the two nightly jobs alone (the wake\'s, and the check\'s since beta task 3.2), the run by the wake\'s job alone and the reader by the check\'s job alone', { timeout: 120_000 }, () => {
    const handlers = FILES.filter((f) => f.startsWith('api/') && !f.startsWith('api/_utils/') && !isTest(f));
    expect(handlers.length).toBeGreaterThan(100);
    const reach = (module) => handlers.filter((h) => closureOf(h).has(`${LIB}/${module}`));
    expect(reach('store.js')).toEqual(['api/cron/plan-check.js', 'api/cron/plan-wake.js']);
    expect(reach('run.js')).toEqual(['api/cron/plan-wake.js']);
    // the check's job reads the woken plans; no route does (task 3.3's route will read updates, never wakes)
    expect(reach('reader.js')).toEqual(['api/cron/plan-check.js']);
    // Beta task 3.3 (the update panel): the form's route makes a request ("Check again", through the panel's own
    // folder). The run-forward job loads the route's module for its step, and so reaches the same file; it calls no
    // action of the panel's. The route still reaches neither the job's store nor the reader (the two rows above).
    expect(reach('requestStore.js')).toEqual(['api/cron/direction-plans-job.js', 'api/forge/shared-research.js']);
    // the control: the walk does follow a chain (the form's route reaches the plans' store through its imports)
    expect(closureOf('api/forge/shared-research.js').has('api/_utils/ideaPlans/store.js')).toBe(true);
  });
  it('the request\'s write reaches neither the job\'s writes nor the reader, so a route can make one without them', () => {
    const seen = closureOf(`${LIB}/requestStore.js`);
    for (const m of ['store.js', 'run.js', 'reader.js', 'rules.js']) expect(seen.has(`${LIB}/${m}`), m).toBe(false);
  });
  it('nothing the job reaches can change a plan or write an event: neither store is among its modules', () => {
    const seen = [...closureOf('api/cron/plan-wake.js')];
    expect(seen.length).toBeGreaterThan(40);
    expect(seen.filter((f) => /ideaEvents\/|ideaPlans\/store|sharedResearch\/store|playerSpend\/|dailyBars\//.test(f))).toEqual([]);
    expect(seen).toContain('api/_utils/ideaPlans/model.js');
  });
  it('the job reads dailyRiskFacts and nothing else of the nightly prices: one collection, named in one file, read by id in one place (the go of 23 Dec 2026, decision A)', () => {
    // the nightly prices' collections, by name, from their own constants file as text: nothing of theirs is imported here
    const block = /export const COLLECTIONS = Object\.freeze\(\{([^}]*)\}\);/.exec(TEXT.get('api/_utils/dailyBars/constants.js'))[1];
    const theirs = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
    expect(theirs).toEqual(['dailyBarFiles', 'dailyBarNights', 'dailyBars', 'dailyRiskFacts', 'dailySplitFiles']);
    const NAMES = new RegExp(`\\b(?:${theirs.join('|')})\\b`, 'g');
    const namedIn = (texts) => [...texts].filter(([, t]) => new RegExp(NAMES.source).test(t)).map(([f, t]) => [f, [...new Set(stripComments(t, f).match(NAMES) ?? [])].sort()]).filter(([, names]) => names.length > 0).sort();
    const job = [...closureOf('api/cron/plan-wake.js')].filter((f) => !isTest(f));
    expect(namedIn(job.map((f) => [f, TEXT.get(f)]))).toEqual([[`${LIB}/moves.js`, ['dailyRiskFacts']]]);
    // the name is held in one constant, and only the store uses it: once, for a document's id handed to one batched read
    const users = [...TEXT].filter(([f, t]) => !isTest(f) && /\bMOVE_FACTS_COLLECTION\b/.test(t) && /\bMOVE_FACTS_COLLECTION\b/.test(stripComments(t, f))).map(([f]) => f).sort();
    expect(users).toEqual([`${LIB}/moves.js`, `${LIB}/store.js`]);
    const store = stripComments(TEXT.get(`${LIB}/store.js`), 'store.js');
    expect(store.match(/\bMOVE_FACTS_COLLECTION\b/g)).toHaveLength(2); // its import, and the one use
    expect(store).toContain('db.collection(MOVE_FACTS_COLLECTION).doc(moveFactsIdOf(night, s))');
    expect(store).toMatch(/db\.getAll\(\.\.\.refs\.slice\(i, i \+ READ_BY_ID_MAX\), \{ fieldMask: \[\.\.\.MOVE_FACT_FIELDS_READ\] \}\)/);
    // only the run calls that read, and only the job file hands the run the switch
    const callers = [...TEXT].filter(([f, t]) => !isTest(f) && /\breadMoveFacts\b/.test(t) && /\breadMoveFacts\b/.test(stripComments(t, f))).map(([f]) => f).sort();
    expect(callers).toEqual([`${LIB}/run.js`, `${LIB}/store.js`]);
    // planted: a module of the job that names another of their collections, or reads one by a query, is caught
    expect(namedIn([['api/_utils/planWakes/x.js', "const bars = await db.collection('dailyBars').where('session', '==', night).get();"], ['api/_utils/planWakes/y.js', '// dailyBars\nconst a = 1;']])).toEqual([['api/_utils/planWakes/x.js', ['dailyBars']]]);
  });
});

describe('the three collections are named, by name or by constant, in these shipped files and no other (review C-2)', () => {
  // An import scan does not see a route that writes db.collection('ideaWakes') itself, so the names are held too.
  const NAMED = /\bideaWakes\b|\bideaWakeNights\b|\bideaCheckRequests\b|\bIDEA_WAKES_COLLECTION\b|\bIDEA_WAKE_NIGHTS_COLLECTION\b|\bIDEA_CHECK_REQUESTS_COLLECTION\b/;
  const namersOf = (texts) => [...texts].filter(([f, t]) => !isTest(f) && NAMED.test(t) && NAMED.test(stripComments(t, f))).map(([f]) => f).sort();
  it('a route that reads or writes them itself is not among them', () => {
    // factSheet/build.js reads neither: a fact it takes from a wake names that document as its source
    expect(namersOf(TEXT)).toEqual(['api/_utils/factSheet/build.js', 'api/_utils/planWakes/model.js', 'api/_utils/planWakes/reader.js', 'api/_utils/planWakes/requestStore.js', 'api/_utils/planWakes/store.js', 'api/_utils/playerRemoval/model.js']);
  });
  it('planted: a route\'s own read, and one by the constant, are caught; a comment is not', () => {
    const planted = new Map([['api/forge/a.js', "const s = await db.collection('ideaWakes').where('userId', '==', uid).get();"], ['api/forge/b.js', 'db.collection(M.IDEA_CHECK_REQUESTS_COLLECTION).doc(id);'], ['api/forge/c.js', '// ideaWakes\nconst a = 1;']]);
    expect(namersOf(planted)).toEqual(['api/forge/a.js', 'api/forge/b.js']);
  });
});

describe('the server\'s modules here', () => {
  const SERVER = ['gate.js', 'reader.js', 'requestStore.js', 'run.js', 'store.js'];
  const code = (f) => stripComments(TEXT.get(`${LIB}/${f}`), f);
  it('import only these, and nothing assembled at run time', () => {
    const allowed = {
      'gate.js': ['../../../src/config/planWakeFlags.js'],
      'reader.js': ['./model.js', './store.js'],
      'requestStore.js': ['../idValidation.js', '../ideaPlans/model.js', './gate.js', './model.js', './requests.js'],
      'run.js': ['../sharedResearch/formMarket.js', './earnings.js', './model.js', './peers.js', './rules.js', './store.js', 'node:crypto'],
      'store.js': ['../ideaPlans/model.js', './model.js', './moves.js', './rules.js'],
    };
    for (const f of SERVER) {
      expect(opaqueImportsOf(TEXT.get(`${LIB}/${f}`), f)).toEqual([]);
      expect([f, importSpecifiersOf(TEXT.get(`${LIB}/${f}`), f).sort()]).toEqual([f, allowed[f]]);
    }
  });
  it('read no clock and no environment: both are handed in; only the run asks the vendor, through the form\'s own reader', () => {
    for (const f of SERVER) {
      expect(code(f), f).not.toMatch(/Date\.now\s*\(|new Date\(\s*\)|Math\.random|process\.env|globalThis|\bfetch\s*\(|console\.(?:log|warn|info)/);
      expect(code(f).includes('fetchImpl'), f).toBe(f === 'run.js');
    }
  });
  it('a plan\'s document is never handed to a write: the plans\' collection is named only to read it', () => {
    for (const f of SERVER) expect(code(f), f).not.toMatch(/\.(?:create|set|update|delete)\(\s*plan/);
    // and every write is a transaction's, on one of the three stores' refs: nothing is written by a document's own method
    // (review C-3). What is not a write is a Map's or the hash's.
    const callsOf = (text) => [...text.matchAll(/([\w$.)\]]+)\s*\??\.\s*(create|set|update|delete|add|commit)\s*\(\s*([\w$]+|\S)/g)].map((m) => `${m[1]}.${m[2]}(${m[3]}`);
    const calls = SERVER.flatMap((f) => callsOf(code(f)).map((c) => `${f} ${c}`));
    // planted: a document's own method, whatever it is handed (the refuter, V-1)
    for (const text of ["await planRefOf(db, planId).update({ status: 'ended' });", 'await planRef.update({ checkedAt: 1 });', 'await planRefOf(db, planId).delete();', "ref.set({ a: 1 }, { merge: true });", 'batch.commit();']) expect(callsOf(text), text).toHaveLength(1);
    expect(calls).toEqual([
      'reader.js byPlan.set(w', 'requestStore.js tx.set(recordRef', 'run.js ).update(`', 'run.js Object.create(null', 'run.js byPlan.set(w', 'run.js waiting.delete(writes',
      'store.js tx.create(wakeRefs', 'store.js tx.update(wakeRefs', 'store.js tx.set(requestRef', 'store.js tx.set(ref', 'store.js tx.create(ref', 'store.js tx.update(wakeRefOf',
    ]);
    expect(code('reader.js') + code('run.js') + code('gate.js')).not.toMatch(/runTransaction|\.(?:create|set|update|delete)\s*\(\s*(?:db|ref|tx)/);
  });
});
