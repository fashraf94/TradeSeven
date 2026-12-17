// api/_utils/ideaEvents/read.test.js
//
// The event record's two readers (beta task 2.2, session 1; Phase 0 Q7), over a transaction-faithful fake store: one
// form's entries, the caller's own, in order; the same entries as a player may read them. Then the census: no file
// outside this folder imports the readers, no client file imports this folder at all, and the three session-1 modules
// write nothing (rule 6: this task adds no request that returns entries to a player). Every sentence below is made up.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMandateFakeDb } from '../__testsupport__/mandateFakeFirestore.js';
import { importSpecifiersOf, opaqueImportsOf, resolveImport, memberNamesOf } from '../filmRoom/__fixtures__/jsSource.js';
import { readIdeaEvents, readIdeaEventsForPlayer, isOwnedEvent } from './read.js';
import { entryOf, playerViewOf, IDEA_EVENTS_COLLECTION, EVENT_SCHEMA_ID } from './model.js';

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
  run: { stepNumber: 1, model: 'model-sentinel-2' }, removed: [{ kind: 'sentence', field: 'plain', code: 'forbidden', text: 'REMOVED-SENTINEL-8 made up.' }],
  work: { queries: ['REMOVED-SENTINEL-9 query'], links: [] },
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

describe('readIdeaEvents: one form\'s entries, the caller\'s own, in order', () => {
  const entries = [
    stopped(A, SID, T(30)), step(A, SID, T(10), 'step-2'), stopped(A, SID, T(10), 1, 'tie-1'), stopped(A, SID, T(10), 1, 'tie-2'), step(A, SID, T(0), 'step-1'),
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
    const later = { ...stopped(A, SID, T(40)), kind: 'check_ran', detail: { outcome: 'quiet' }, extra: { note: 'a later stage' } };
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

const CODE_FILE = /\.(?:[cm]?js|jsx)$/;
const SKIP = new Set(['node_modules', 'dist', 'coverage', 'docs', 'output']);
const FOLDER = 'api/_utils/ideaEvents/';
const READER = path.join(REPO, 'api', '_utils', 'ideaEvents', 'read.js');
const rel = (abs) => path.relative(REPO, abs).split(path.sep).join('/');

/** Every code file under the folders that ship or run code (api/, src/, scripts/), dot-folders skipped. */
function codeFiles() {
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.name.startsWith('.') || SKIP.has(d.name)) continue;
      const abs = path.join(dir, d.name);
      if (d.isDirectory()) walk(abs);
      else if (CODE_FILE.test(d.name)) out.push(abs);
    }
  };
  for (const top of ['api', 'src', 'scripts']) walk(path.join(REPO, top));
  return out;
}

/**
 * The files (by repo path) whose imports break the rule: outside the folder naming the readers; in src/ naming the folder.
 * A file is parsed when its text names the folder (case-insensitive, comments included: a mention anywhere is read), so
 * a file that cannot name it is never parsed; a file that names it and does not parse fails closed.
 */
const NAMES_FOLDER = /ideaevents/i;
function breaches(files) {
  const out = [];
  for (const { file, src } of files) {
    if (!NAMES_FOLDER.test(src)) continue;
    const where = rel(file);
    const opaque = opaqueImportsOf(src, where);
    if (opaque.length) { out.push(`${where}: loads by a path no static reading follows`); continue; }
    for (const spec of importSpecifiersOf(src, where)) {
      let to = null;
      try { to = resolveImport(file, spec, REPO); } catch { out.push(`${where}: ${spec} cannot be followed`); continue; }
      if (!to) continue;
      const target = rel(to);
      if (target === rel(READER) && !where.startsWith(FOLDER)) out.push(`${where} imports the readers`);
      else if (target.startsWith(FOLDER) && where.startsWith('src/')) out.push(`${where} (client) imports ${target}`);
    }
  }
  return out;
}

describe('census: the readers stay on the server and unreached (rule 6), and session 1 writes nothing', () => {
  const files = codeFiles().map((file) => ({ file, src: readFileSync(file, 'utf8') }));
  it('the walk reads the repo: thousands of files, this folder\'s own included', () => {
    expect(files.length).toBeGreaterThan(1000);
    expect(files.some(({ file }) => rel(file) === `${FOLDER}read.js`)).toBe(true);
  });
  it('no file outside this folder imports the readers; no client file imports this folder', () => {
    expect(breaches(files)).toEqual([]);
  });
  it('the walk bites: a planted route that imports the readers, and a planted client file that imports the model, both fail', () => {
    const planted = [
      { file: path.join(REPO, 'api', 'forge', 'planted-events.js'), src: "import { readIdeaEventsForPlayer } from '../_utils/ideaEvents/read.js';\nexport default readIdeaEventsForPlayer;\n" },
      { file: path.join(REPO, 'src', 'planted', 'Events.jsx'), src: "const m = await import('../../api/_utils/ideaEvents/model.js');\nexport default m;\n" },
      { file: path.join(REPO, 'api', '_utils', 'ideaEvents', 'planted-own.js'), src: "export { readIdeaEvents } from './read.js';\n" },
    ];
    expect(breaches(planted)).toEqual(['api/forge/planted-events.js imports the readers', 'src/planted/Events.jsx (client) imports api/_utils/ideaEvents/model.js']);
  });
  it('the three session-1 modules write nothing: no store handle in the model or the words, no write name in any', () => {
    const WRITES = new Set(['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'doc']);
    const writesIn = (src, where) => memberNamesOf(src, where).filter((m) => WRITES.has(m.name)).map((m) => `${where} ${m.name}`);
    const sources = Object.fromEntries(['words.js', 'model.js', 'read.js'].map((name) => [name, readFileSync(path.join(HERE, name), 'utf8')]));
    // the one write name is the SHA-256's own (createHash(...).update): no store write
    expect(Object.entries(sources).flatMap(([name, src]) => writesIn(src, name))).toEqual(['model.js update']);
    expect(sources['model.js'].match(/\.update\(/g)).toHaveLength(1);
    expect(sources['model.js']).toMatch(/createHash\('sha256'\)\.update\(text, 'utf8'\)/);
    // the reader's calls on the store are a query and its read, nothing else
    expect(memberNamesOf(sources['read.js'], 'read.js').map((m) => m.name).filter((n) => ['collection', 'where', 'get', 'orderBy', 'limit', 'doc'].includes(n)).sort()).toEqual(['collection', 'get', 'where', 'where']);
    // the scan is alive
    expect(writesIn('await tx.create(ref, entry); ref.set({});', 'planted').sort()).toEqual(['planted create', 'planted set']);
  });
});
