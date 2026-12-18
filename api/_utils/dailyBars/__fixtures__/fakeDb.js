// api/_utils/dailyBars/__fixtures__/fakeDb.js
//
// Beta task 5.1 — an in-memory Firestore for the nightly prices' unit rows. The shared fake
// (api/_utils/__fixtures__/inMemoryFirestore.js) has no getAll, no create on a reference and no dotted update paths,
// which the store uses; this one has exactly the calls store.js makes and nothing more, and the emulator rows
// (test/rules/dailyBarsStore.rules.mjs) check the same behaviour against the real Admin SDK.
//
//   db.collection(name).doc(id) → ref { path, id, get(), create(data) }
//   db.collection(name).where(field, '==', value).limit(n).get()
//                               → { docs } in document-id order, as Firestore orders an equality query
//   db.getAll(...refs, options?) → snapshots in order
//   db.runTransaction(fn)       → tx { get, getAll(...refs, options?), create, set, update }; every read before every
//                                 write (as Firestore requires), writes applied together when fn resolves
// A `{ fieldMask }` option on getAll is honoured as Firestore honours it: the snapshot holds only the masked fields
// (dotted paths), so a row can see a mask that leaves out a field the code then reads.
// create on an existing document throws { code: 6 } (ALREADY_EXISTS); update on a missing one throws { code: 5 }.
// Every stored value is a deep copy, so a caller can never change the store by holding an object. `log` lists every
// write; `reads` counts reads. `failWrites` makes the next transaction's commit throw, with `failMessage`;
// `failCreates` makes the next plain create on a reference throw the same (code 14, UNAVAILABLE), writing nothing.

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function getPath(source, dotted) {
  let node = source;
  for (const p of dotted.split('.')) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, p)) return undefined;
    node = node[p];
  }
  return node;
}

/** The document cut to the masked fields only (Firestore's field mask). */
function masked(data, mask) {
  if (!Array.isArray(mask)) return data;
  const out = {};
  for (const path of mask) {
    const v = getPath(data, path);
    if (v !== undefined) setPath(out, path, v);
  }
  return out;
}

const optionsOf = (args) => {
  const last = args[args.length - 1];
  return last && typeof last === 'object' && typeof last.path !== 'string' ? last : {};
};

function setPath(target, dotted, value) {
  const parts = dotted.split('.');
  let node = target;
  for (const p of parts.slice(0, -1)) {
    if (node[p] === null || typeof node[p] !== 'object') node[p] = {};
    node = node[p];
  }
  node[parts[parts.length - 1]] = clone(value);
}

export function makeFakeDb(initial = {}) {
  const docs = new Map(Object.entries(initial).map(([k, v]) => [k, clone(v)]));
  const log = [];
  const state = { reads: 0, failWrites: 0, failCreates: 0, failMessage: 'UNAVAILABLE: commit failed' };

  const snapOf = (path, mask = null) => {
    state.reads += 1;
    const has = docs.has(path);
    return { exists: has, id: path.split('/').pop(), data: () => (has ? clone(masked(docs.get(path), mask)) : undefined) };
  };
  const query = (name, field, value, n) => ({
    limit: (m) => query(name, field, value, m),
    get: async () => {
      const prefix = `${name}/`;
      const hits = [...docs.keys()]
        .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/') && getPath(docs.get(k), field) === value)
        .sort()
        .slice(0, n ?? Infinity);
      return { docs: hits.map((k) => snapOf(k)), size: hits.length, empty: hits.length === 0 };
    },
  });
  const err = (code, message) => Object.assign(new Error(message), { code });
  const apply = (op) => {
    const { kind, path, data } = op;
    if (kind === 'create') {
      if (docs.has(path)) throw err(6, `ALREADY_EXISTS: ${path}`);
      docs.set(path, clone(data));
    } else if (kind === 'set') {
      docs.set(path, clone(data));
    } else if (kind === 'update') {
      if (!docs.has(path)) throw err(5, `NOT_FOUND: ${path}`);
      const next = clone(docs.get(path));
      for (const [k, v] of Object.entries(data)) setPath(next, k, v);
      docs.set(path, next);
    }
    log.push({ kind, path, data: clone(data) });
  };

  const refOf = (path) => ({
    path,
    id: path.split('/').pop(),
    get: async () => snapOf(path),
    create: async (data) => {
      if (state.failCreates > 0) {
        state.failCreates -= 1;
        throw err(14, state.failMessage);
      }
      return apply({ kind: 'create', path, data });
    },
  });

  const db = {
    collection: (name) => ({
      doc: (id) => refOf(`${name}/${id}`),
      where: (field, op, value) => {
        if (op !== '==') throw new Error(`fakeDb: only '==' queries (got ${op})`);
        return query(name, field, value, null);
      },
    }),
    doc: (path) => refOf(path),
    getAll: async (...args) => args.filter((a) => a && typeof a.path === 'string').map((r) => snapOf(r.path, optionsOf(args).fieldMask ?? null)),
    runTransaction: async (fn) => {
      const pending = [];
      let wrote = false;
      const read = (path, mask = null) => {
        if (wrote) throw new Error('fakeDb: a read after a write inside a transaction');
        return snapOf(path, mask);
      };
      const tx = {
        get: async (ref) => read(ref.path),
        getAll: async (...args) => args.filter((a) => a && typeof a.path === 'string').map((r) => read(r.path, optionsOf(args).fieldMask ?? null)),
        create: (ref, data) => { wrote = true; pending.push({ kind: 'create', path: ref.path, data: clone(data) }); },
        set: (ref, data) => { wrote = true; pending.push({ kind: 'set', path: ref.path, data: clone(data) }); },
        update: (ref, data) => { wrote = true; pending.push({ kind: 'update', path: ref.path, data: clone(data) }); },
      };
      const result = await fn(tx);
      if (state.failWrites > 0) {
        state.failWrites -= 1;
        throw err(14, state.failMessage);
      }
      // All or nothing, as a commit is: every write is checked before any is applied.
      const exists = new Set();
      for (const op of pending) {
        const has = docs.has(op.path) || exists.has(op.path);
        if (op.kind === 'create' && has) throw err(6, `ALREADY_EXISTS: ${op.path}`);
        if (op.kind === 'update' && !has) throw err(5, `NOT_FOUND: ${op.path}`);
        exists.add(op.path);
      }
      for (const op of pending) apply(op);
      return result;
    },
  };

  return {
    db,
    log,
    state,
    get: (path) => clone(docs.get(path)),
    has: (path) => docs.has(path),
    paths: () => [...docs.keys()].sort(),
    dump: () => Object.fromEntries([...docs.keys()].sort().map((k) => [k, clone(docs.get(k))])),
  };
}
