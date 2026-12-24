// api/_utils/offeredDirections/__fixtures__/fakeDb.js
//
// Pilot build S2 — an in-memory database with exactly the calls this folder and the nightly prices' two readers make,
// and a count of every document read, by collection, as the database bills them:
//
//   db.collection(name).doc(id)            → ref { path, id, get(), create(data) }
//   db.collection(name).where(f, '==', v)  → a query; .where(...) again, .select(...fields), .get() → { docs, size, empty }
//   db.getAll(...refs, { fieldMask }?)     → snapshots in order
//
// A read of a document that is not there is still one read. A query costs one read a document it returns, and one when it
// returns none. `fieldMask` and `select` cut a snapshot to the named fields (dotted paths), so a row sees a mask that
// leaves out a field the code then reads. create on a document already there throws { code: 6 }, as the Admin SDK does.
// Anything else asked of it throws: a call this fake does not know is a call the rows have not proven.
//
//   fake.reads            { [collection]: count }      fake.readTotal()
//   fake.writes           [{ kind, path, data }]
//   fake.beforeCreate     a function run just before a create is applied (a second request getting there first)
//   fake.failCreate       an error the next create throws, writing nothing

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function getPath(source, dotted) {
  let node = source;
  for (const p of dotted.split('.')) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, p)) return undefined;
    node = node[p];
  }
  return node;
}

function setPath(target, dotted, value) {
  const parts = dotted.split('.');
  let node = target;
  for (const p of parts.slice(0, -1)) {
    if (node[p] === null || typeof node[p] !== 'object') node[p] = {};
    node = node[p];
  }
  node[parts[parts.length - 1]] = clone(value);
}

function cut(data, fields) {
  if (!Array.isArray(fields)) return clone(data);
  const out = {};
  for (const f of fields) {
    const v = getPath(data, f);
    if (v !== undefined) setPath(out, f, v);
  }
  return out;
}

const strict = (target, what) => new Proxy(target, {
  get: (t, k) => {
    if (typeof k === 'symbol' || k === 'then' || Object.hasOwn(t, k)) return t[k];
    throw new Error(`fakeDb: ${what}.${String(k)} is not a call this fake knows`);
  },
});

export function makeFakeDb(initial = {}) {
  const docs = new Map(Object.entries(initial).map(([k, v]) => [k, clone(v)]));
  const fake = { reads: {}, writes: [], queries: [], beforeCreate: null, failCreate: null };
  const collectionOf = (path) => path.split('/')[0];
  const count = (name, n = 1) => { fake.reads[name] = (fake.reads[name] ?? 0) + n; };

  const snapOf = (path, fields = null) => {
    count(collectionOf(path));
    const has = docs.has(path);
    return strict({ exists: has, id: path.split('/').pop(), data: () => (has ? cut(docs.get(path), fields) : undefined) }, 'snapshot');
  };

  const refOf = (path) => strict({
    path,
    id: path.split('/').pop(),
    get: async () => snapOf(path),
    create: async (data) => {
      if (fake.failCreate) {
        const err = fake.failCreate;
        fake.failCreate = null;
        throw err;
      }
      if (fake.beforeCreate) {
        const first = fake.beforeCreate;
        fake.beforeCreate = null;
        first(path);
      }
      if (docs.has(path)) throw Object.assign(new Error(`6 ALREADY_EXISTS: ${path}`), { code: 6 });
      docs.set(path, clone(data));
      fake.writes.push({ kind: 'create', path, data: clone(data) });
    },
  }, 'ref');

  const queryOf = (name, filters, fields) => strict({
    where: (field, op, value) => {
      if (op !== '==') throw new Error(`fakeDb: only '==' filters (got ${op})`);
      return queryOf(name, [...filters, [field, value]], fields);
    },
    select: (...names) => queryOf(name, filters, names),
    get: async () => {
      const prefix = `${name}/`;
      const hits = [...docs.keys()].filter((k) => k.startsWith(prefix) && filters.every(([f, v]) => getPath(docs.get(k), f) === v)).sort();
      count(name, Math.max(hits.length, 1));
      fake.queries.push({ collection: name, filters: clone(filters), fields: fields === null ? null : [...fields] });
      const found = hits.map((k) => strict({ exists: true, id: k.slice(prefix.length), data: () => cut(docs.get(k), fields) }, 'snapshot'));
      return strict({ docs: found, size: found.length, empty: found.length === 0 }, 'query result');
    },
  }, 'query');

  const db = strict({
    collection: (name) => strict({
      doc: (id) => refOf(`${name}/${id}`),
      where: (field, op, value) => queryOf(name, [], null).where(field, op, value),
    }, 'collection'),
    getAll: async (...args) => {
      const last = args[args.length - 1];
      const options = last && typeof last === 'object' && typeof last.path !== 'string' ? last : {};
      return args.filter((a) => a && typeof a.path === 'string').map((r) => snapOf(r.path, options.fieldMask ?? null));
    },
  }, 'db');

  return Object.assign(fake, {
    db,
    readTotal: () => Object.values(fake.reads).reduce((a, b) => a + b, 0),
    get: (path) => clone(docs.get(path)),
    put: (path, data) => { docs.set(path, clone(data)); },
    has: (path) => docs.has(path),
    paths: (name) => [...docs.keys()].filter((k) => !name || k.startsWith(`${name}/`)).sort(),
  });
}
