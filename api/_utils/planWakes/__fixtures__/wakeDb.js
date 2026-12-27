// api/_utils/planWakes/__fixtures__/wakeDb.js
//
// THE IN-MEMORY DATABASE FOR THE WAKE STORE'S ROWS (beta task 3.1, session 2). The shared transaction double
// (api/_utils/__testsupport__/mandateFakeFirestore.js: versions, retries, one commit or none) wrapped so that it refuses
// what the real SDK refuses and the double lets through: a query operator it does not know (the double answers every
// document), a read after a write in one transaction, `undefined` or an array inside an array in a document, and any
// write outside a transaction but one (a document's plain `set`, which the report dates' one write uses:
// companyReports/store.js). It adds what the store uses and the double lacks: `not-in`,
// `select`, `getAll` with a field mask, and a query or getAll inside a transaction. A range matches text against text
// only, and `not-in` skips a document with no such field or a null one, as Firestore does.
//
// `log.queries` keeps every query's shape, so a row can hold that each needs no composite index (this double cannot
// prove it, and neither can the emulator); `log.commits` every committed transaction's writes, in order.
// LIMIT: a document that starts to match a transaction's query after it was read is not a conflict here; it is on the
// real SDK. test/rules/planWakeStore.rules.mjs runs the same store on the emulator.
//
// `{ nested: true }` (beta task 3.2, the check's rows): a document may sit in a collection under a document, as the
// player's ledger keeps its operations (playerSpend/{uid}/ops/{opId}), and a second write to one document in one
// transaction is refused: the double beneath keeps only the last, where the real SDK applies both. Without the option
// nothing changes: a path is two parts.

import { makeMandateFakeDb } from '../../__testsupport__/mandateFakeFirestore.js';

const has = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fieldOf = (data, path) => path.split('.').reduce((o, k) => (has(o, k) ? o[k] : undefined), data);

/** A document through a field mask: only the named paths, however deep. */
export function masked(data, paths) {
  const out = {};
  for (const path of paths) {
    const parts = path.split('.');
    let src = data;
    let dst = out;
    for (const [i, part] of parts.entries()) {
      if (!has(src, part)) break;
      if (i === parts.length - 1) dst[part] = structuredClone(src[part]);
      // a parent that is not a map is not on the path: Firestore answers nothing of it
      else if (src[part] === null || typeof src[part] !== 'object') break;
      else { dst[part] = dst[part] ?? {}; dst = dst[part]; src = src[part]; }
    }
  }
  return out;
}

/** It throws for a value the real SDK refuses to store. */
function assertStorable(v, at) {
  if (v === undefined) throw new Error(`fake db: undefined at ${at}`);
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`fake db: not a finite number at ${at}`);
  if (v === null || typeof v !== 'object') { if (typeof v === 'function' || typeof v === 'symbol') throw new Error(`fake db: ${typeof v} at ${at}`); return; }
  if (Array.isArray(v)) {
    v.forEach((x, i) => { if (Array.isArray(x)) throw new Error(`fake db: an array inside an array at ${at}`); assertStorable(x, `${at}[${i}]`); });
    return;
  }
  if (Object.getPrototypeOf(v) !== Object.prototype) throw new Error(`fake db: not a plain object at ${at}`);
  for (const [k, x] of Object.entries(v)) assertStorable(x, `${at}.${k}`);
}

const OPS = {
  '==': (a, b) => a === b,
  '>': (a, b) => typeof a === typeof b && a > b,
  '>=': (a, b) => typeof a === typeof b && a >= b,
  'not-in': (a, b) => a !== undefined && a !== null && !b.includes(a),
};

export function makeWakeDb(seed = {}, { nested = false } = {}) {
  const base = makeMandateFakeDb(seed);
  const log = { queries: [], commits: [], getAlls: [], attempts: 0 };
  const hooks = { failCommitOf: null };

  const snapOf = (path, data, fields) => {
    const exists = data !== undefined;
    return { id: path.split('/').pop(), exists, ref: refOf(path), data: () => (exists ? (fields ? masked(data, fields) : structuredClone(data)) : undefined) };
  };
  const refOf = (path) => {
    const parts = path.split('/');
    if ((nested ? parts.length % 2 !== 0 : parts.length !== 2) || parts.some((p) => !p)) throw new Error(`fake db: not a document path: ${path}`);
    const set = async (data) => { assertStorable(data, path); base._store.set(path, { data: structuredClone(data), version: base._versionOf(path) + 1 }); };
    return { path, id: parts.at(-1), get: async () => snapOf(path, base._get(path)), set, ...(nested ? { collection: (sub) => colOf(`${path}/${sub}`) } : {}) };
  };
  // a collection's own documents: never those of a collection beneath one of them
  const pathsIn = (col) => [...base._store.keys()].filter((p) => p.startsWith(`${col}/`) && (!nested || p.split('/').length === col.split('/').length + 1));
  const colOf = (col) => ({ doc: (id) => refOf(`${col}/${id}`), ...queryOf(col, { where: [], orderBy: null, limit: null, select: null }) });

  const queryOf = (col, q) => {
    const next = (patch) => queryOf(col, { ...q, ...patch });
    const answer = () => {
      log.queries.push({ collection: col, where: q.where, orderBy: q.orderBy, limit: q.limit, select: q.select });
      let rows = pathsIn(col).map((path) => ({ path, data: base._get(path) }));
      for (const [field, op, value] of q.where) rows = rows.filter((r) => OPS[op](fieldOf(r.data, field), value));
      if (q.orderBy) {
        const [field, dir] = q.orderBy;
        rows = rows.filter((r) => fieldOf(r.data, field) !== undefined).sort((a, b) => (fieldOf(a.data, field) < fieldOf(b.data, field) ? -1 : 1) * (dir === 'desc' ? -1 : 1));
      } else rows.sort((a, b) => (a.path < b.path ? -1 : 1));
      if (q.limit !== null) rows = rows.slice(0, q.limit);
      return { rows, docs: rows.map((r) => snapOf(r.path, r.data, q.select)) };
    };
    return {
      isQuery: true,
      where: (field, op, value) => { if (!OPS[op]) throw new Error(`fake db: unknown operator ${op}`); return next({ where: [...q.where, [field, op, value]] }); },
      orderBy: (field, dir = 'asc') => next({ orderBy: [field, dir] }),
      limit: (n) => next({ limit: n }),
      select: (...fields) => next({ select: fields }),
      get: async () => { const { docs } = answer(); return { docs, size: docs.length, empty: docs.length === 0 }; },
      answer,
    };
  };

  const getAllArgs = (args) => {
    const last = args.at(-1);
    const options = last && !last.path ? last : null;
    const refs = options ? args.slice(0, -1) : args;
    if (refs.length === 0) throw new Error('fake db: getAll needs a document');
    log.getAlls.push({ paths: refs.map((r) => r.path), fieldMask: options?.fieldMask ?? null });
    return { refs, fields: options?.fieldMask ?? null };
  };

  async function runTransaction(fn) {
    let committed = null;
    const result = await base.runTransaction(async (tx) => {
      log.attempts += 1;
      const writes = [];
      committed = writes;
      const reading = () => { if (writes.length > 0) throw new Error('fake db: Firestore transactions require all reads to be executed before all writes.'); };
      const write = (op, ref, data) => {
        assertStorable(data, ref.path);
        if (nested && writes.some((w) => w.path === ref.path)) throw new Error(`fake db: a second write to ${ref.path} in one transaction`);
        writes.push({ op, path: ref.path, data: structuredClone(data) });
        tx[op](ref, data);
      };
      const out = await fn({
        async get(target) {
          reading();
          if (!target.isQuery) { await tx.get(target); return snapOf(target.path, base._get(target.path)); }
          const { rows, docs } = target.answer();
          for (const r of rows) await tx.get({ path: r.path });
          return { docs, size: docs.length, empty: docs.length === 0 };
        },
        async getAll(...args) {
          reading();
          const { refs, fields } = getAllArgs(args);
          for (const r of refs) await tx.get(r);
          return refs.map((r) => snapOf(r.path, base._get(r.path), fields));
        },
        create: (ref, data) => write('create', ref, data),
        set: (ref, data) => write('set', ref, data),
        update: (ref, data) => write('update', ref, data),
      });
      if (hooks.failCommitOf && writes.some((w) => hooks.failCommitOf(w.path))) throw Object.assign(new Error('planted: the commit failed'), { code: 13 });
      return out;
    });
    if (committed.length > 0) log.commits.push(committed);
    return result;
  }

  return {
    log,
    hooks,
    collection: (col) => colOf(col),
    getAll: async (...args) => { const { refs, fields } = getAllArgs(args); return refs.map((r) => snapOf(r.path, base._get(r.path), fields)); },
    runTransaction,
    /** Run `fn` once after the next transaction's reads and writes, before its commit: a rival's write in between. */
    beforeNextCommit: (fn) => base.setBarrier(fn),
    /** The rows' own hands: set a document outside the store's code, read one, and read a collection as `{ id: data }`. */
    put: (path, data) => { assertStorable(data, path); base._store.set(path, { data: structuredClone(data), version: base._versionOf(path) + 1 }); },
    peek: (path) => structuredClone(base._get(path)),
    all: (col) => Object.fromEntries(pathsIn(col).sort().map((p) => [p.split('/')[1], structuredClone(base._get(p))])),
    everything: () => Object.fromEntries([...base._store.keys()].sort().map((p) => [p, structuredClone(base._get(p))])),
  };
}
