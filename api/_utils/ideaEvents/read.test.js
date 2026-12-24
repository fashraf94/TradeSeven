// api/_utils/ideaEvents/read.test.js
//
// The event record's two readers (beta task 2.2, session 1; Phase 0 Q7), over a transaction-faithful fake store: one
// form's entries, the caller's own, in order; the same entries as a player may read them. Then the census: no file
// but this folder's tests reaches the readers by any chain of imports, no client file reaches this folder, no file
// outside it spells the store's name, and the three session-1 modules write nothing (rule 6: this task adds no request
// that returns entries to a player). Every sentence below is made up.
// Session 2: the research store now imports this folder's write (store.js), so a client-side TEST module that imports
// the research store reaches this folder too. A test module is never in the client's bundle, and a client module that
// imports such a test is itself a client module on the chain, so the client rule reads client modules other than tests;
// a planted row keeps both sides of that line.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { importSpecifiersOf, opaqueImportsOf, resolveImport, memberNamesOf, callNamesOf } from '../filmRoom/__fixtures__/jsSource.js';
import { readIdeaEvents, readIdeaEventsForPlayer, isOwnedEvent } from './read.js';
import { entryOf, playerViewOf, runOf, removedOf, workOf, IDEA_EVENTS_COLLECTION, EVENT_SCHEMA_ID } from './model.js';
import { RESEARCH_SESSION_UNIVERSE } from '../sharedResearch/sessionUniverse.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const A = 'player-a';
const B = 'player-b';
const SID = '3c2b1a09-8f7e-4d6c-9b5a-000000000051';
const OTHER = '3c2b1a09-8f7e-4d6c-9b5a-000000000052';
const T = (ms) => new Date(Date.parse('2026-12-16T15:00:00.000Z') + ms).toISOString();

/** A stored entry, built by the model (never by hand), for `userId` on `sessionId`. */
const stopped = (userId, sessionId, at, rank = 0, stepId = null) => entryOf({
  kind: 'plan_stopped', userId, sessionId, stepId, attempt: stepId ? at : null, at, rank, by: 'player', detail: { planId: sessionId }, summary: 'A line.',
});
const step = (userId, sessionId, at, stepId) => entryOf({
  kind: 'step_ran', userId, sessionId, stepId, attempt: at, at, rank: 0, by: 'research', detail: { kind: 'find', searched: true, failed: null, blocked: null },
  summary: 'The research looked for the companies paid in this idea.',
  // each internal part as the model's own makers write it (review EVR-D8)
  run: runOf({ kind: 'find', universe: RESEARCH_SESSION_UNIVERSE, turn: { ok: true, model: 'model-sentinel-2', costUsd: 0.01, usage: { input: 10, output: 5 }, attempts: 1, elapsedMs: 900 }, stepNumber: 1 }),
  removed: removedOf([{ kind: 'sentence', field: 'plain', code: 'forbidden', text: 'REMOVED-SENTINEL-8 made up.' }]),
  work: workOf({ query: 'REMOVED-SENTINEL-9 query', links: [] }),
});
const seedOf = (entries) => Object.fromEntries(entries.map((e) => [`${IDEA_EVENTS_COLLECTION}/${e.entryId}`, e]));

/** The fake store, with each query it is asked recorded: the collection, its clauses, any order. */
function recordedDb(seed) {
  const db = makeMandateFakeDb(seed);
  const queries = [];
  const wrap = (q, rec) => ({
    where: (...a) => { rec.where.push(a); return wrap(q.where(...a), rec); },
    orderBy: (...a) => { rec.orderBy.push(a); return wrap(q.orderBy(...a), rec); },
    get: () => q.get(),
  });
  return { db: { collection: (name) => { const rec = { name, where: [], orderBy: [] }; queries.push(rec); return wrap(db.collection(name), rec); } }, queries };
}

/** Two entries with one seq, seeded with the larger entry id first: the store hands them back so, and only the tie-break puts them right (review EVR-D4). */
const TIES = [stopped(A, SID, T(10), 1, 'tie-1'), stopped(A, SID, T(10), 1, 'tie-2')].sort((x, y) => (x.entryId < y.entryId ? 1 : -1));

describe('readIdeaEvents: one form\'s entries, the caller\'s own, in order', () => {
  const entries = [
    stopped(A, SID, T(30)), step(A, SID, T(10), 'step-2'), ...TIES, step(A, SID, T(0), 'step-1'),
    // another player's, on the same form id (a form is one player's, so its ids never meet the caller's in a real store)
    stopped(B, SID, T(5), 0, 'b-1'), step(B, SID, T(6), 'step-b'),
    stopped(A, OTHER, T(1)), // the caller's, on another form
  ];
  it('by seq, then by entry id; another player\'s and another form\'s are not read', async () => {
    const { db } = recordedDb(seedOf(entries));
    const got = await readIdeaEvents(db, { uid: A, sessionId: SID });
    expect(got.map((e) => [e.userId, e.sessionId])).toEqual(Array(5).fill([A, SID]));
    expect(got.map((e) => e.seq)).toEqual([...got.map((e) => e.seq)].sort((x, y) => x - y));
    const ties = got.filter((e) => e.seq === Date.parse(T(10)) * 10 + 1).map((e) => e.entryId);
    expect(ties).toHaveLength(2);
    expect(ties).toEqual([...ties].sort());
    expect(ties).toEqual(TIES.map((e) => e.entryId).reverse()); // seeded the other way round
    expect(got.map((e) => e.stepId)).toEqual(['step-1', 'step-2', ...[...ties].map((id) => entries.find((e) => e.entryId === id).stepId), null]);
  });
  it('every field as stored: the internal tags come back to the server', async () => {
    const { db } = recordedDb(seedOf(entries));
    const [first] = await readIdeaEvents(db, { uid: A, sessionId: SID });
    expect(first).toEqual(entries.find((e) => e.stepId === 'step-1'));
  });
  it('one query, two equality clauses and no order: no composite index (store.js readPrevious is the precedent)', async () => {
    const { db, queries } = recordedDb(seedOf(entries));
    await readIdeaEvents(db, { uid: A, sessionId: SID });
    expect(queries).toEqual([{ name: 'ideaEvents', where: [['userId', '==', A], ['sessionId', '==', SID]], orderBy: [] }]);
  });
  it('the second player reads only their own, and nothing on a form they have no entries on', async () => {
    const { db } = recordedDb(seedOf(entries));
    expect((await readIdeaEvents(db, { uid: B, sessionId: SID })).map((e) => e.userId)).toEqual([B, B]);
    expect(await readIdeaEvents(db, { uid: B, sessionId: OTHER })).toEqual([]);
  });
  it('an entry of a kind this task does not write is read as stored, never dropped and never a throw', async () => {
    const later = { ...stopped(A, SID, T(40)), kind: 'update_shown', detail: { updateId: 'u-1' }, extra: { note: 'a later stage' } };
    const { db } = recordedDb(seedOf([...entries, later]));
    const got = await readIdeaEvents(db, { uid: A, sessionId: SID });
    expect(got.at(-1)).toEqual(later);
  });
  it('a document that is not this schema\'s entry, or not the caller\'s on this form, is not read', async () => {
    const good = stopped(A, SID, T(50));
    const bad = [
      { ...good, entryId: 'x1', schema: 'fantasytrades.event/0' },
      { ...good, entryId: 'x2', seq: 'soon' },
      { ...good, entryId: '' },
    ];
    const seed = { ...seedOf([good]), ...Object.fromEntries(bad.map((e, i) => [`ideaEvents/bad-${i}`, e])) };
    const { db } = recordedDb(seed);
    expect(await readIdeaEvents(db, { uid: A, sessionId: SID })).toEqual([good]);
    expect(isOwnedEvent(good, A, SID)).toBe(true);
    expect([isOwnedEvent(good, B, SID), isOwnedEvent(good, A, OTHER), isOwnedEvent(null, A, SID), isOwnedEvent(good, '', SID)]).toEqual([false, false, false, false]);
    expect(good.schema).toBe(EVENT_SCHEMA_ID);
  });
  it.each([[{ uid: '', sessionId: SID }], [{ uid: A, sessionId: 'a/b' }], [{ uid: A, sessionId: '' }], [{ uid: null, sessionId: SID }]])('a call with no caller or no form id is refused: %j', async (args) => {
    const { db, queries } = recordedDb({});
    await expect(readIdeaEvents(db, args)).rejects.toThrow(TypeError);
    expect(queries).toEqual([]); // refused before any read
  });
});

describe('readIdeaEventsForPlayer: the same entries as a player may read them', () => {
  it('the player view of each, in the same order; no run tags, no work, no removed text', async () => {
    const entries = [step(A, SID, T(0), 'step-1'), stopped(A, SID, T(5))];
    const { db } = recordedDb(seedOf(entries));
    const got = await readIdeaEventsForPlayer(db, { uid: A, sessionId: SID });
    expect(got).toEqual(entries.map(playerViewOf));
    const shown = JSON.stringify(got);
    expect(['REMOVED-SENTINEL-8', 'REMOVED-SENTINEL-9', 'model-sentinel-2', '"run"', '"work"', '"userId"', '"entryId"'].filter((p) => shown.includes(p))).toEqual([]);
    expect(got[0].removed).toEqual([{ kind: 'sentence', field: 'plain', code: 'forbidden' }]);
  });
});

// ── the census ──────────────────────────────────────────────────────────────

const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/; // a TypeScript module is walked too (none today; review EVR-C5)
// node_modules and a build's output are skipped at any depth; nothing else is (review EVR-C5: a folder named docs or
// output inside api/ or src/ is code like any other)
const SKIP = new Set(['node_modules', 'dist']);
const FOLDER = 'api/_utils/ideaEvents/';
const READER = `${FOLDER}read.js`;
/** The store's own name (model.js IDEA_EVENTS_COLLECTION), as a string a file outside this folder would spell. */
const STORE_NAME = /(['"`])ideaEvents\1/;
/** A file that names the folder, comments included (scripts/ is read only where it does). */
const NAMES_FOLDER = /ideaevents/i;
/**
 * The one module under api/ and src/ that loads by a path no static reading follows: a glob of JSON files under dkb/,
 * which can reach no module here. filmRoom/oneDoor.census.test.js pins the same one, for its own door; a new one turns
 * both red.
 */
const OPAQUE_LOADERS = Object.freeze({ 'src/components/discover/themesDkb.js': ['import.meta.glob'] });
const rel = (abs) => path.relative(REPO, abs).split(path.sep).join('/');
const decodedOf = (spec) => { try { return decodeURIComponent(spec); } catch { return spec; } };
const isTestModule = (where) => /\.test\.[cm]?[jt]sx?$/.test(where);
const isFolderTest = (where) => where.startsWith(FOLDER) && isTestModule(where);

/** Every code file under `tops`, dot-folders skipped. */
function codeFiles(tops) {
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.name.startsWith('.') || SKIP.has(d.name)) continue;
      const abs = path.join(dir, d.name);
      if (d.isDirectory()) walk(abs);
      else if (CODE_FILE.test(d.name)) out.push(abs);
    }
  };
  for (const top of tops) walk(path.join(REPO, top));
  return out;
}

/**
 * The census's reading of the repo: every module under api/ and src/, parsed whatever it names (reviews EVR-C3, C4: a
 * module that never spells the folder can still reach it, by a re-export, an `export *` chain or a percent-encoded
 * path), and every scripts/ file that names the folder (two scripts/ files do not parse, and neither names it).
 */
function repoFiles() {
  const tree = codeFiles(['api', 'src']).map((file) => ({ file, src: readFileSync(file, 'utf8') }));
  const scripts = codeFiles(['scripts']).map((file) => ({ file, src: readFileSync(file, 'utf8') })).filter(({ src }) => NAMES_FOLDER.test(src));
  return [...tree, ...scripts];
}

/**
 * The import graph of `files` ({file, src}): each module's resolved imports, by repo path, and what could not be
 * followed. An import no static reading follows (a computed import(), a module loader) is a problem unless pinned, or in
 * a test module that never names the folder (a test is never served; filmRoom/oneDoor.census.test.js reads tests the
 * same way). An import that names no module reaches nothing, and is a problem where the import or its file names the
 * folder. Both keep what the census held before it read every module: a file that names the folder is read as strictly
 * as ever (review fix keeps old guarantees). `planted`: absolute paths a planted row adds, read as modules that exist.
 */
function graphOf(files, planted = new Set()) {
  const edges = new Map();
  const problems = [];
  for (const { file, src } of files) {
    const where = rel(file);
    const opaque = opaqueImportsOf(src, where);
    if (opaque.length && !(isTestModule(where) && !NAMES_FOLDER.test(src)) && JSON.stringify(OPAQUE_LOADERS[where] ?? null) !== JSON.stringify(opaque)) problems.push(`${where}: loads by a path no static reading follows`);
    const to = new Set();
    for (const spec of importSpecifiersOf(src, where)) {
      const local = path.resolve(path.dirname(file), spec);
      if (planted.has(local)) { to.add(rel(local)); continue; }
      let target = null;
      try { target = resolveImport(file, spec, REPO); } catch {
        if (NAMES_FOLDER.test(src) || NAMES_FOLDER.test(decodedOf(spec))) problems.push(`${where}: ${spec} cannot be followed`);
        continue;
      }
      if (target) to.add(rel(target));
    }
    edges.set(where, to);
  }
  return { edges, problems };
}

/** Every module that reaches one of `targets` by a chain of imports, with the chain from it (`a → b → target`). */
function reachersOf(edges, targets) {
  const into = new Map();
  for (const [from, tos] of edges) for (const to of tos) into.set(to, [...(into.get(to) ?? []), from]);
  const chain = new Map(targets.map((t) => [t, [t]]));
  const stack = [...targets];
  while (stack.length) {
    const at = stack.pop();
    for (const from of into.get(at) ?? []) {
      if (chain.has(from)) continue;
      chain.set(from, [from, ...chain.get(at)]);
      stack.push(from);
    }
  }
  return chain;
}

/**
 * The census's breaches in `files`: a module that reaches the readers by any chain, unless it is this folder's own test
 * (an in-folder module that re-exports them is a reader too; review EVR-C3); a src/ module that reaches this folder by
 * any chain, a test module aside (it is never served; session 2); a module outside this folder that spells the store's name (it would read the store without the readers);
 * and every import that could not be followed.
 */
function breaches(files, planted) {
  const { edges, problems } = graphOf(files, planted);
  const out = [...problems];
  for (const [from, chain] of reachersOf(edges, [READER])) {
    if (from !== READER && !isFolderTest(from)) out.push(`${from} reaches the readers: ${chain.join(' → ')}`);
  }
  const folderModules = [...new Set([...edges.keys(), ...[...edges.values()].flatMap((s) => [...s])])].filter((m) => m.startsWith(FOLDER));
  for (const [from, chain] of reachersOf(edges, folderModules)) {
    // a client-side test module is never served (session 2: two import the research store, which writes the entries)
    if (from.startsWith('src/') && !isTestModule(from)) out.push(`${from} (client) reaches ${chain.at(-1)}: ${chain.join(' → ')}`);
  }
  for (const { file, src } of files) {
    const where = rel(file);
    if (!where.startsWith(FOLDER) && STORE_NAME.test(src)) out.push(`${where} spells the store's name`);
  }
  return out;
}

describe('census: the readers stay on the server and unreached (rule 6), and session 1 writes nothing', () => {
  // The whole-tree rows parse every module under api/ and src/ (about 4,400; some 6 s on Windows, measured 16 Dec 2026):
  // room beyond vitest's 5 s default, as filmRoom/oneDoor.census.test.js gives its own (review EVR-C4).
  let files = null;
  const repo = () => (files ??= repoFiles());
  it('the walk reads the repo: thousands of modules, this folder\'s own included', { timeout: 60_000 }, () => {
    expect(repo().length).toBeGreaterThan(4000);
    expect(repo().some(({ file }) => rel(file) === READER)).toBe(true);
  });
  it('no module but this folder\'s tests reaches the readers, by any chain; no client module reaches this folder; no module outside it spells the store\'s name', { timeout: 60_000 }, () => {
    expect(breaches(repo())).toEqual([]);
  });
  it('the walk is alive: the readers\' own test reaches them, and the reader\'s own imports are read', { timeout: 60_000 }, () => {
    const { edges } = graphOf(repo());
    const readers = reachersOf(edges, [READER]);
    // moved by session 2: the route history test (this folder's) reads the entries back through the readers too
    expect([...readers.keys()].sort()).toEqual([`${FOLDER}history.route.test.js`, READER, `${FOLDER}read.test.js`]);
    expect(edges.get(READER)).toEqual(new Set([`${FOLDER}model.js`, 'api/_utils/researchRecords/model.js']));
  });
  it('the walk bites: each planted way in fails, and a planted test in this folder does not', () => {
    const at = (...p) => path.join(REPO, ...p);
    const plants = [
      // a route that imports the readers
      [at('api', 'forge', 'zz-direct.js'), "import { readIdeaEventsForPlayer } from '../_utils/ideaEvents/read.js';\nexport default readIdeaEventsForPlayer;\n"],
      // a client module that loads the model
      [at('src', 'zz', 'Events.jsx'), "const m = await import('../../api/_utils/ideaEvents/model.js');\nexport default m;\n"],
      // an in-folder module that re-exports the readers, and a route that reaches them through it by `export *`
      [at('api', '_utils', 'ideaEvents', 'zz-own.js'), "export { readIdeaEvents } from './read.js';\n"],
      [at('api', 'forge', 'zz-chain.js'), "export * from '../_utils/ideaEvents/zz-own.js';\n"],
      // a route that never spells the folder: the path percent-encoded
      [at('api', 'forge', 'zz-pct.js'), "import r from '../_utils/%69dea%45vents/read.js';\nexport default r;\n"],
      // a client module that reaches the folder through a server module that does not spell it
      [at('api', 'forge', 'zz-bridge.js'), "export { playerViewOf } from '../_utils/idea%45vents/model.js';\n"],
      [at('src', 'zz', 'Bridge.jsx'), "export { playerViewOf } from '../../api/forge/zz-bridge.js';\n"],
      // a computed import, which no reading follows
      [at('api', 'forge', 'zz-computed.js'), "const part = 'Events';\nexport const load = () => import(`../_utils/idea${part}/read.js`);\n"],
      // a route that reads the store by its name, without the readers
      [at('api', 'forge', 'zz-store.js'), "export const read = (db) => db.collection('ideaEvents').get();\n"],
      // a test module that names the folder and loads by a computed path, and a module that names it and imports
      // something no module answers: each failed before the census read every module, and fails still
      [at('api', 'forge', 'zz-names.test.js'), "// reads ideaEvents\nconst part = 'read';\nexport const load = () => import(`../_utils/ideaEvents/${part}.js`);\n"],
      [at('api', 'forge', 'zz-unfollowed.js'), "// beside ideaEvents\nimport x from './zz-no-such-module.js';\nexport default x;\n"],
      // allowed: a client-side test module that reaches this folder (session 2), and one that it imports...
      [at('src', 'zz', 'Planted.test.jsx'), "export { playerViewOf } from '../../api/_utils/ideaEvents/model.js';\n"],
      // ...but a client module that imports that test is a client module reaching the folder
      [at('src', 'zz', 'UsesTest.jsx'), "export { playerViewOf } from './Planted.test.jsx';\n"],
      // ...and a client module whose name holds "test" but is not a test module (review E7: the exemption is tests only)
      [at('src', 'zz', 'latest.jsx'), "export { playerViewOf } from '../../api/_utils/ideaEvents/model.js';\n"],
      // allowed: this folder's own test
      [at('api', '_utils', 'ideaEvents', 'zz-planted.test.js'), "import { readIdeaEvents } from './read.js';\nexport default readIdeaEvents;\n"],
    ];
    const planted = new Set(plants.map(([file]) => file));
    const real = [READER, `${FOLDER}model.js`].map((m) => ({ file: path.join(REPO, m), src: readFileSync(path.join(REPO, m), 'utf8') }));
    const got = breaches([...real, ...plants.map(([file, src]) => ({ file, src }))], planted).map((b) => b.replace(/:.*$/, ''));
    expect(got.sort()).toEqual([
      'api/_utils/ideaEvents/zz-own.js reaches the readers',
      'api/forge/zz-chain.js reaches the readers',
      'api/forge/zz-computed.js',
      'api/forge/zz-direct.js reaches the readers',
      'api/forge/zz-names.test.js',
      'api/forge/zz-unfollowed.js',
      'api/forge/zz-pct.js reaches the readers',
      'api/forge/zz-store.js spells the store\'s name',
      'src/zz/Bridge.jsx (client) reaches api/_utils/ideaEvents/model.js',
      'src/zz/Events.jsx (client) reaches api/_utils/ideaEvents/model.js',
      'src/zz/UsesTest.jsx (client) reaches api/_utils/ideaEvents/model.js',
      'src/zz/latest.jsx (client) reaches api/_utils/ideaEvents/model.js',
    ].sort());
  });
  it('the three session-1 modules write nothing: their imports pinned (no store handle comes in), no write name in any, the reader\'s store calls a query and its read', () => {
    // review EVR-C6: a store helper imported under another name is caught by the pinned imports, and a write by a
    // computed key needs a store handle, which only the reader takes (and it names no member by a computed key)
    const WRITES = new Set(['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'doc', 'recursiveDelete', 'bulkWriter']);
    const writesIn = (src, where) => memberNamesOf(src, where).filter((m) => WRITES.has(m.name)).map((m) => `${where} ${m.name}`);
    // every module in this folder, at any depth, joins a write census (review E1): store.js's is store.test's (tx.create
    // alone), the other three's is this row's; a new module (a backfill, say) turns this red until it joins one
    const moduleFilesOf = (list) => list.map((f) => String(f).split(path.sep).join('/')).filter((f) => /\.[cm]?[jt]sx?$/.test(f) && !isTestModule(f)).sort();
    expect(moduleFilesOf(readdirSync(HERE, { recursive: true }))).toEqual(['model.js', 'read.js', 'store.js', 'words.js']);
    expect(moduleFilesOf(['zz/backfill.mjs', 'zzBackfill.js', 'zz.test.js', 'notes.md', 'model.js'])).toEqual(['model.js', 'zz/backfill.mjs', 'zzBackfill.js']);
    const sources = Object.fromEntries(['words.js', 'model.js', 'read.js'].map((name) => [name, readFileSync(path.join(HERE, name), 'utf8')]));
    expect(Object.fromEntries(Object.entries(sources).map(([name, src]) => [name, importSpecifiersOf(src, name)]))).toEqual({
      'words.js': [],
      'model.js': [
        'node:crypto', '../sharedResearch/form.js', '../sharedResearch/formPrompt.js', '../sharedResearch/method.js', '../sharedResearch/modelTurn.js',
        '../sharedResearch/session.js', '../researchRecords/model.js', '../ideaPlans/words.js', '../../../src/constants/sharedResearch.js', './words.js',
      ],
      'read.js': ['./model.js', '../researchRecords/model.js'],
    });
    // the one write name is the SHA-256's own (createHash(...).update): no store write
    expect(Object.entries(sources).flatMap(([name, src]) => writesIn(src, name))).toEqual(['model.js update']);
    expect(sources['model.js'].match(/\.update\(/g)).toHaveLength(1);
    expect(sources['model.js']).toMatch(/createHash\('sha256'\)\.update\(text, 'utf8'\)/);
    // the reader's calls on the store are a query and its read, nothing else, and none by a computed key
    expect(memberNamesOf(sources['read.js'], 'read.js').map((m) => m.name).filter((n) => ['collection', 'where', 'get', 'orderBy', 'limit', 'doc'].includes(n)).sort()).toEqual(['collection', 'get', 'where', 'where']);
    expect(callNamesOf(sources['read.js'], 'read.js').filter((c) => c.name === '[computed]')).toEqual([]);
    // the scan is alive
    expect(writesIn('await tx.create(ref, entry); ref.set({}); db.recursiveDelete(ref); db.bulkWriter();', 'planted').sort()).toEqual(['planted bulkWriter', 'planted create', 'planted recursiveDelete', 'planted set']);
    expect(callNamesOf('tx[k](ref, entry);', 'planted').map((c) => c.name)).toContain('[computed]');
  });
});
