// api/_utils/playerRemoval/__fixtures__/removalDoubles.js
//
// Test doubles for the by-hand removal (api/_utils/playerRemoval/): a Firestore double with exactly the surface the
// removal uses, and a cloud-storage double for the shadow log. Both RECORD every call, so a row can pin the shape of a
// query, prove a plan wrote nothing, and order the deletes. The emulator proof (test/rules/playerRemoval.rules.mjs)
// runs the same removal on the real SDK.
//
// The Firestore double:
//   db.collection(path).where(field, '==', value).select(...fields).get()   equality only (anything else throws)
//   db.collection(path).select(...fields).get()                             every direct document of the collection
//   db.getAll(...refs, { fieldMask })                                       snapshots, absent ones `exists: false`
//   ref.listCollections()                                                   the subcollections under a document
//   db.batch().delete(ref, { lastUpdateTime }).commit()                     atomic: every precondition checked first
// No other write exists on it: a set, update or create throws. Every stored document carries an update time (a
// version), bumped by `touch` (a late write in a row).
//
// Hooks a row may set: `failCommitAt` (the Nth commit throws, after the earlier ones landed: a crash between batches);
// `ignoreWhere` (a query answers as if its owner clause were missing); `afterCommit(n, db)` (runs after the Nth commit
// lands: a late write); `trace` (a shared list both doubles push to, so a row can order the shadow log's deletes
// against Firestore's commits).

import { IDEA_EVENTS_COLLECTION } from '../../ideaEvents/model.js';

const deepCopy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** What a player typed, planted in every document and in the game's shadow lines: no output may ever hold it. */
export const PLAYER_WORDS = 'zebra-quartz: what the player typed';

/**
 * One invited player's full pilot data, as paths and documents: the notice, two months of refusal counts, the ledger
 * and two ops, the day counter, two plans and their index, two records, two events, two form sessions; and, of the
 * nightly jobs, the plans' wakes and check requests (beta task 3.1) and their checks and updates (beta task 3.2). `tag` keeps
 * two players' document ids apart; `day` dates the sessions and the events.
 */
export function pilotSeed(uid, tag, { day = '2026-12-19' } = {}) {
  return {
    [`playerNotices/${uid}`]: { userId: uid, version: 'v1', acceptedAt: `${day}T09:00:00.000Z` },
    [`playerSpendRefusals/2026-11_${uid}`]: { v: 1, uid, month: '2026-11', counts: { month_limit: 1 }, updatedAt: '2026-11-30T12:00:00.000Z' },
    [`playerSpendRefusals/2026-12_${uid}`]: { v: 1, uid, month: '2026-12', counts: { paid_calls_stopped: 2 }, updatedAt: `${day}T12:00:00.000Z` },
    [`playerSpend/${uid}`]: { v: 1, uid, month: '2026-12', spentMicros: 1200, updatedAt: `${day}T12:00:00.000Z` },
    [`playerSpend/${uid}/ops/op_${tag}_1`]: { uid, kind: 'step', state: 'settled' },
    [`playerSpend/${uid}/ops/op_${tag}_2`]: { uid, kind: 'read', state: 'released' },
    [`sharedResearchQuota/${uid}`]: { etDate: day, investigationsOpened: 2, framingsRun: 1, stepCalls: 5, updatedAt: `${day}T12:00:00.000Z` },
    [`ideaWakes/wake_${tag}_1`]: { userId: uid, planId: `plan_${tag}_1`, reason: 'check_date', state: 'open' },
    [`ideaWakes/wake_${tag}_2`]: { userId: uid, planId: `plan_${tag}_2`, reason: 'earnings', state: 'withdrawn' },
    [`ideaCheckRequests/plan_${tag}_1`]: { userId: uid, planId: `plan_${tag}_1`, open: null },
    [`ideaChecks/check_${tag}_1`]: { userId: uid, planId: `plan_${tag}_1`, night: '2026-12-18', state: 'done', record: { line: { text: PLAYER_WORDS } } },
    [`ideaChecks/check_${tag}_2`]: { userId: uid, planId: `plan_${tag}_2`, night: '2026-12-18', state: 'running' },
    [`ideaUpdates/update_${tag}_1`]: { userId: uid, planId: `plan_${tag}_1`, night: '2026-12-18', line: { text: PLAYER_WORDS } },
    [`ideaPlans/plan_${tag}_1`]: { userId: uid, status: 'following', note: PLAYER_WORDS },
    [`ideaPlans/plan_${tag}_2`]: { userId: uid, status: 'closed', note: PLAYER_WORDS },
    [`ideaPlanIndex/${uid}`]: { userId: uid, following: [`plan_${tag}_1`], updatedAt: `${day}T12:00:00.000Z` },
    [`researchWork/rw_${tag}_1`]: { userId: uid, origin: 'shared_research', question: PLAYER_WORDS },
    [`researchWork/rw_${tag}_2`]: { userId: uid, origin: 'shared_research', question: PLAYER_WORDS },
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_1`]: { userId: uid, at: `${day}T10:00:00.000Z`, text: PLAYER_WORDS },
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_2`]: { userId: uid, at: `${day}T15:30:00.000Z`, text: PLAYER_WORDS },
    [`sharedResearchSessions/s_${tag}_1`]: { userId: uid, shape: 'form', createdAt: `${day}T09:30:00.000Z`, updatedAt: `${day}T11:00:00.000Z`, question: PLAYER_WORDS },
    [`sharedResearchSessions/s_${tag}_2`]: { userId: uid, shape: 'form', createdAt: `${day}T14:00:00.000Z`, updatedAt: `${day}T16:00:00.000Z`, question: PLAYER_WORDS },
  };
}

/** The app-wide day counter, which sits beside the players' in the same collection: never the player's. */
export const GLOBAL_DAY = { 'sharedResearchQuota/_global': { etDate: '2026-12-19', steps: 40, framings: 3, investigationsOpened: 9 } };

/** One shadow log line as logConversation files it (one line per file). */
export const shadowLine = (record) => `${JSON.stringify({ ...record, _stream: 'conversations', _loggedAt: '2026-12-19T10:00:00.000Z' })}\n`;

class UpdateTime {
  constructor(v) { this.v = v; }
  isEqual(o) { return o instanceof UpdateTime && o.v === this.v; }
}

export function makeRemovalDb(seed = {}, { trace = null } = {}) {
  const docs = new Map();
  let clock = 0;
  const calls = { queries: [], getAlls: [], lists: [], commits: [], deletes: [] };
  const hooks = { failCommitAt: null, ignoreWhere: false, afterCommit: null };
  for (const [p, data] of Object.entries(seed)) docs.set(p, { data: deepCopy(data), v: (clock += 1) });

  const parentOf = (p) => p.split('/').slice(0, -1).join('/');
  const project = (data, fields) => {
    if (!fields) return deepCopy(data);
    const out = {};
    for (const f of fields) if (Object.prototype.hasOwnProperty.call(data, f)) out[f] = deepCopy(data[f]);
    return out;
  };
  const snapOf = (p, fields) => {
    const d = docs.get(p);
    const ref = docRef(p);
    if (!d) return { id: ref.id, ref, exists: false, data: () => undefined, updateTime: undefined };
    const data = project(d.data, fields);
    return { id: ref.id, ref, exists: true, data: () => deepCopy(data), updateTime: new UpdateTime(d.v) };
  };

  function docRef(p) {
    return {
      id: p.split('/').at(-1),
      path: p,
      collection: (sub) => colRef(`${p}/${sub}`),
      async listCollections() {
        calls.lists.push(p);
        const names = new Set();
        for (const key of docs.keys()) {
          if (key.startsWith(`${p}/`)) names.add(key.slice(p.length + 1).split('/')[0]);
        }
        return [...names].sort().map((id) => ({ id }));
      },
      set() { throw new Error('the removal double: only deletes are writes here'); },
      update() { throw new Error('the removal double: only deletes are writes here'); },
      create() { throw new Error('the removal double: only deletes are writes here'); },
    };
  }

  function query(colPath, q) {
    return {
      where(field, op, value) {
        if (op !== '==') throw new Error(`the removal double answers equality only, not ${op}`);
        return query(colPath, { ...q, filters: [...q.filters, [field, op, value]] });
      },
      select(...fields) { return query(colPath, { ...q, fields }); },
      orderBy() { throw new Error('the removal double: the removal never orders a query'); },
      limit() { throw new Error('the removal double: the removal never limits a query'); },
      async get() {
        calls.queries.push({ collection: colPath, filters: q.filters.map((f) => [...f]), fields: q.fields ? [...q.fields] : null });
        const out = [];
        for (const [p, d] of [...docs.entries()].sort(([a], [b]) => a.localeCompare(b))) {
          if (parentOf(p) !== colPath) continue;
          const filters = hooks.ignoreWhere ? [] : q.filters;
          if (filters.every(([f, , v]) => d.data?.[f] === v)) out.push(snapOf(p, q.fields));
        }
        return { docs: out, empty: out.length === 0, size: out.length };
      },
    };
  }

  function colRef(colPath) {
    return { id: colPath.split('/').at(-1), path: colPath, doc: (id) => docRef(`${colPath}/${id}`), ...query(colPath, { filters: [], fields: null }) };
  }

  const db = {
    calls,
    hooks,
    collection: (p) => colRef(p),
    doc: (p) => docRef(p),
    async getAll(...args) {
      const opts = args.length && args.at(-1) && !('path' in args.at(-1)) ? args.pop() : {};
      calls.getAlls.push({ paths: args.map((r) => r.path), fields: opts.fieldMask ? [...opts.fieldMask] : null });
      return args.map((r) => snapOf(r.path, opts.fieldMask ?? null));
    },
    batch() {
      const pending = [];
      return {
        delete(ref, precondition = {}) { pending.push({ path: ref.path, precondition }); return this; },
        set() { throw new Error('the removal double: only deletes are writes here'); },
        update() { throw new Error('the removal double: only deletes are writes here'); },
        create() { throw new Error('the removal double: only deletes are writes here'); },
        async commit() {
          const n = calls.commits.length + 1;
          calls.commits.push(pending.map((w) => w.path));
          if (hooks.failCommitAt === n) throw new Error(`the removal double: commit ${n} failed (a crash between batches)`);
          for (const w of pending) {
            const d = docs.get(w.path);
            const want = w.precondition?.lastUpdateTime;
            if (want !== undefined && (!d || !(want instanceof UpdateTime) || !want.isEqual(new UpdateTime(d.v)))) {
              const err = new Error(`9 FAILED_PRECONDITION: ${w.path} changed since it was read`);
              err.code = 9;
              throw err;
            }
          }
          for (const w of pending) {
            docs.delete(w.path);
            calls.deletes.push(w.path);
          }
          if (trace) trace.push(`commit:${pending.length}`);
          if (typeof hooks.afterCommit === 'function') hooks.afterCommit(n, db);
        },
      };
    },
    runTransaction() { throw new Error('the removal double: the removal uses no transaction'); },
    // ── for the rows, never for the removal ──
    has: (p) => docs.has(p),
    paths: () => [...docs.keys()].sort(),
    raw: (p) => (docs.has(p) ? { data: deepCopy(docs.get(p).data), v: docs.get(p).v } : null),
    touch(p, patch = {}) { const d = docs.get(p); d.data = { ...d.data, ...deepCopy(patch) }; d.v = (clock += 1); },
    put(p, data) { docs.set(p, { data: deepCopy(data), v: (clock += 1) }); },
  };
  return db;
}

/**
 * The shadow log's double: `files` maps a file's name to its text. `bucket.getFiles({ prefix })` lists the names under
 * the prefix, each with a generation; `file.download()`, `file.delete({ ifGenerationMatch })` and `file.exists()`.
 * `failDownload`: names whose download throws; `failDelete`: names whose delete throws (after the precondition);
 * `afterDelete(name, bucket)`: runs after each delete, to log a line while a run is under way. Every listing, read and
 * delete is recorded.
 */
export function makeShadowBucket(files = {}, { failDownload = [], failDelete = [], afterDelete = null, trace = null } = {}) {
  const store = new Map();
  let gen = 1000;
  for (const [name, text] of Object.entries(files)) store.set(name, { text, generation: String((gen += 1)) });
  const calls = { lists: [], downloads: [], deletes: [] };
  const fileOf = (name) => ({
    name,
    metadata: { generation: store.get(name)?.generation ?? null },
    async download() {
      calls.downloads.push(name);
      if (failDownload.includes(name)) throw new Error('the shadow double: download failed');
      if (!store.has(name)) throw new Error('the shadow double: no such file');
      return [Buffer.from(store.get(name).text, 'utf8')];
    },
    async delete({ ifGenerationMatch } = {}) {
      const f = store.get(name);
      if (!f) throw new Error(`the shadow double: ${name} does not exist`);
      if (ifGenerationMatch !== f.generation) { const e = new Error(`412 precondition failed: ${name}`); e.code = 412; throw e; }
      if (failDelete.includes(name)) throw new Error('the shadow double: socket hang up');
      store.delete(name);
      calls.deletes.push(name);
      if (trace) trace.push(`shadow:${name}`);
      if (afterDelete) afterDelete(name, bucket);
    },
    async exists() { return [store.has(name)]; },
  });
  const bucket = {
    calls,
    async getFiles({ prefix } = {}) {
      calls.lists.push(prefix);
      return [[...store.keys()].filter((n) => n.startsWith(prefix ?? '')).sort().map(fileOf)];
    },
    // ── for the rows ──
    has: (name) => store.has(name),
    names: () => [...store.keys()].sort(),
    rewrite(name, text) { store.set(name, { text, generation: String((gen += 1)) }); },
  };
  return bucket;
}
