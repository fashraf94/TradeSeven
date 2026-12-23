// api/_utils/directionPlans/__fixtures__/maskedFirestore.js
//
// A test double for reads that name their fields (plans from a direction, session 2). The Plans tab's read asks the
// store for a row's own fields only (a query's `select`, a get's `fieldMask`), never a whole session. The shared research
// double (sharedResearch/__fixtures__/srFirestore.js) has neither, so this wraps a double's `db` and adds both, as the
// server SDK has them:
//   - `query.select(...fields)`: the documents come back with those fields only (dot paths too);
//   - `db.getAll(...refs, { fieldMask })`: the same, by reference, in the order asked; a missing one does not exist.
// And it keeps the bill. `costs` lists every read outside a transaction, in order: `{ kind, path, fields, docs }`, where
// `fields` is null for a read that took documents whole and `docs` is how many documents the store read for it (a
// query that finds none is still charged one: `charged`).
// `needsIndex` (a Set of field paths): a query that filters on one of them is refused the way the store refuses a
// query it has no index for (code 9, FAILED_PRECONDITION).
// `fails` (a Map, collection name → error): every read of that collection outside a transaction rejects with the
// error WHEN IT IS SENT (at `.get()`), as a store that is down does; building the reference never throws.
// `before` (a Map, field path → function): a query that filters on that field calls the function just before it reads
// the store, so a test can land a write between two reads of one request. A query with no such function reads the
// store at the moment it is sent, as before.
// Test code only.

const maskOf = (data, fields) => {
  const out = {};
  for (const field of fields) {
    const parts = field.split('.');
    let from = data;
    for (const p of parts) from = from === null || from === undefined ? undefined : from[p];
    if (from === undefined) continue;
    let to = out;
    for (const p of parts.slice(0, -1)) { if (typeof to[p] !== 'object' || to[p] === null) to[p] = {}; to = to[p]; }
    to[parts.at(-1)] = structuredClone(from);
  }
  return out;
};

/** Wrap a double's `db`. Returns `{ db, costs, needsIndex, fails, before, charged }`. */
export function makeMaskedDb(inner) {
  const costs = [];
  const needsIndex = new Set();
  const fails = new Map();
  const before = new Map();
  // only a query with a function waits: every other read stays at the instant it was sent
  const arrive = async (filters) => { for (const f of filters) if (before.has(f.field)) await before.get(f.field)(); };
  const hooked = (filters) => filters.some((f) => before.has(f.field));
  const noIndex = (field) => Object.assign(new Error(`9 FAILED_PRECONDITION: The query requires an index on ${field}.`), { code: 9 });
  const collectionOf = (path) => String(path).split('/')[0];
  const sent = (path, filters = []) => {
    if (fails.has(collectionOf(path))) throw fails.get(collectionOf(path));
    const refused = filters.find((f) => needsIndex.has(f.field));
    if (refused) throw noIndex(refused.field);
  };

  const wrapQuery = (q, filters) => ({
    ...q,
    where: (field, op, value) => wrapQuery(q.where(field, op, value), [...filters, { field, op }]),
    orderBy: (...args) => wrapQuery(q.orderBy(...args), filters),
    limit: (n) => wrapQuery(q.limit(n), filters),
    get: async () => {
      sent(q.path, filters);
      if (hooked(filters)) await arrive(filters);
      const snap = await q.get();
      costs.push({ kind: 'query', path: q.path, fields: null, docs: snap.docs.length });
      return snap;
    },
    select: (...fields) => ({
      get: async () => {
        sent(q.path, filters);
        if (hooked(filters)) await arrive(filters);
        const snap = await q.get();
        const docs = snap.docs.map((d) => ({ ...d, data: () => maskOf(d.data(), fields) }));
        costs.push({ kind: 'query', path: q.path, fields: [...fields], docs: docs.length });
        return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
      },
    }),
  });
  const wrapDoc = (ref) => ({
    ...ref,
    get: async () => {
      sent(ref.path);
      const snap = await ref.get();
      costs.push({ kind: 'get', path: ref.path, fields: null, docs: 1 });
      return snap;
    },
    collection: (sub) => wrapCollection(ref.collection(sub)),
  });
  const wrapCollection = (col) => ({ ...wrapQuery(col, []), doc: (id) => wrapDoc(col.doc(id)) });

  const db = {
    collection: (name) => wrapCollection(inner.collection(name)),
    runTransaction: (...args) => inner.runTransaction(...args),
    getAll: async (...args) => {
      const options = args.length > 0 && typeof args.at(-1)?._read !== 'function' ? args.at(-1) : null;
      const refs = options ? args.slice(0, -1) : args;
      const fields = Array.isArray(options?.fieldMask) ? [...options.fieldMask] : null;
      costs.push({ kind: 'getAll', path: refs.map((r) => r.path).join(','), fields, docs: refs.length });
      return refs.map((ref) => {
        const snap = ref._read();
        return fields && snap.exists ? { ...snap, data: () => maskOf(snap.data(), fields) } : snap;
      });
    },
  };
  /** What the store charges for the reads listed: one per document read, and one for a query that found none. */
  const charged = (list = costs) => list.reduce((n, c) => n + (c.kind === 'query' ? Math.max(1, c.docs) : c.docs), 0);
  return { db, costs, needsIndex, fails, before, charged };
}
