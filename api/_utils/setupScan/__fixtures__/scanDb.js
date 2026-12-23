// api/_utils/setupScan/__fixtures__/scanDb.js
//
// Beta task 5.2, session 3 — THE IN-MEMORY DATABASE FOR THE STORE'S ROWS. It holds what the store and the nightly prices'
// readers use of the admin SDK, and refuses what the real one refuses: a second create (code 6), `undefined`, a number that
// is not finite, an array inside an array, an update of a document that is not there, a read after a write in one
// transaction. A range matches text against text only, and an equality on null only a field that is there and null, as
// Firestore does. A transaction is one commit or none, tried again when a document it read has moved.
//
// WHAT IT COUNTS (`log`): documents read (one asked for and not there is a read too, as it is billed; a query with no answer
// is one), documents written and their bytes as JSON, each query's shape, and every read and write in order.
// `hooks.beforeWrite(path, n)` runs before the n-th document write is tried (0-based). It may throw, and a hook that throws
// from the n-th on is a run killed there; or put a document there first, which is another run getting in between. This double cannot prove that a query needs no composite index, and neither can the emulator:
// the rows hold the shapes. test/rules/setupScanStore.rules.mjs runs the same store on the emulator.

const has = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fieldOf = (data, path) => path.split('.').reduce((o, k) => (has(o, k) ? o[k] : undefined), data);

function masked(data, paths) {
  const out = {};
  for (const path of paths) {
    const parts = path.split('.');
    let [src, dst] = [data, out];
    for (const [i, part] of parts.entries()) {
      if (!has(src, part)) break;
      if (i === parts.length - 1) dst[part] = structuredClone(src[part]);
      else if (src[part] === null || typeof src[part] !== 'object') break;
      else { dst[part] = dst[part] ?? {}; dst = dst[part]; src = src[part]; }
    }
  }
  return out;
}

function assertStorable(v, at) {
  if (v === undefined || typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') throw new Error(`fake db: ${typeof v} at ${at}`);
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`fake db: not a finite number at ${at}`);
  if (v === null || typeof v !== 'object') return;
  if (Array.isArray(v)) {
    v.forEach((x, i) => { if (Array.isArray(x)) throw new Error(`fake db: an array inside an array at ${at}`); assertStorable(x, `${at}[${i}]`); });
    return;
  }
  if (Object.getPrototypeOf(v) !== Object.prototype) throw new Error(`fake db: not a plain object at ${at}`);
  for (const [k, x] of Object.entries(v)) assertStorable(x, `${at}.${k}`);
}

const OPS = {
  '==': (a, b) => a === b,
  '>=': (a, b) => typeof a === typeof b && a >= b,
};
const coded = (code, message) => Object.assign(new Error(`fake db: ${message}`), { code });

/** @param {Record<string, object>} seed path → document */
export function makeScanDb(seed = {}) {
  const docs = new Map(Object.entries(seed).map(([path, data]) => [path, { data: structuredClone(data), version: 1 }]));
  const byCollection = new Map();
  const index = (path) => { const c = path.split('/')[0]; if (!byCollection.has(c)) byCollection.set(c, new Set()); byCollection.get(c).add(path); };
  for (const path of docs.keys()) index(path);
  const log = { reads: 0, writes: 0, bytes: 0, queries: [], order: [] };
  const hooks = { beforeWrite: null, beforeCommit: null };

  const readOf = (path) => { log.reads += 1; log.order.push(`read ${path}`); return docs.get(path)?.data; };
  const snapOf = (path, data, fields = null) => ({ id: path.split('/')[1], exists: data !== undefined, ref: refOf(path), data: () => (data === undefined ? undefined : fields ? masked(data, fields) : structuredClone(data)) });
  /** One document write: counted, refused or killed before anything changes. */
  function apply(op, path, data) {
    assertStorable(data, path);
    hooks.beforeWrite?.(path, log.writes);
    const held = docs.get(path);
    if (op === 'create' && held) throw coded(6, `${path} is already there`);
    if (op === 'update' && !held) throw coded(5, `${path} is not there`);
    const next = op === 'update' ? { ...held.data, ...structuredClone(data) } : structuredClone(data);
    docs.set(path, { data: next, version: (held?.version ?? 0) + 1 });
    index(path);
    log.writes += 1;
    log.bytes += Buffer.byteLength(JSON.stringify(data));
    log.order.push(`${op} ${path}`);
  }
  const refOf = (path) => {
    if (path.split('/').length !== 2 || path.split('/').some((p) => !p)) throw new Error(`fake db: not a document path: ${path}`);
    return { path, id: path.split('/')[1], get: async () => snapOf(path, readOf(path)), create: async (data) => apply('create', path, data) };
  };
  const queryOf = (col, where) => ({
    where: (field, op, value) => { if (!OPS[op]) throw new Error(`fake db: unknown operator ${op}`); return queryOf(col, [...where, [field, op, value]]); },
    get: async () => {
      log.queries.push({ collection: col, where });
      const found = [...(byCollection.get(col) ?? [])].sort().filter((path) => where.every(([field, op, value]) => OPS[op](fieldOf(docs.get(path).data, field), value)));
      if (found.length === 0) { log.reads += 1; log.order.push(`query ${col}: nothing`); }
      const answer = found.map((path) => snapOf(path, readOf(path)));
      return { docs: answer, size: answer.length, empty: answer.length === 0 };
    },
  });

  async function runTransaction(fn) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const seen = new Map();
      const writes = [];
      const write = (op) => (ref, data) => { assertStorable(data, ref.path); writes.push([op, ref.path, structuredClone(data)]); };
      const result = await fn({
        async get(ref) {
          if (writes.length > 0) throw new Error('fake db: Firestore transactions require all reads to be executed before all writes.');
          seen.set(ref.path, docs.get(ref.path)?.version ?? 0);
          return snapOf(ref.path, readOf(ref.path));
        },
        create: write('create'), set: write('set'), update: write('update'),
      });
      await hooks.beforeCommit?.(writes.map(([, path]) => path));
      if ([...seen].some(([path, version]) => (docs.get(path)?.version ?? 0) !== version)) continue;
      // one commit or none: what one write would refuse is found before any is applied
      const undo = writes.map(([, path]) => [path, docs.get(path)]);
      const counted = { writes: log.writes, bytes: log.bytes, order: log.order.length };
      try {
        for (const [op, path, data] of writes) apply(op, path, data);
      } catch (err) {
        for (const [path, was] of undo) if (was) docs.set(path, was); else { docs.delete(path); byCollection.get(path.split('/')[0])?.delete(path); }
        Object.assign(log, { writes: counted.writes, bytes: counted.bytes });
        log.order.length = counted.order;
        throw err;
      }
      return result;
    }
    throw coded(10, 'too much contention on these documents');
  }

  return {
    log,
    hooks,
    collection: (col) => ({ doc: (id) => refOf(`${col}/${id}`), ...queryOf(col, []) }),
    getAll: async (...args) => {
      const options = args.at(-1)?.path ? null : args.at(-1);
      const refs = options ? args.slice(0, -1) : args;
      if (refs.length === 0) throw new Error('fake db: getAll needs a document');
      return refs.map((r) => snapOf(r.path, readOf(r.path), options?.fieldMask ?? null));
    },
    runTransaction,
    /** The rows' own hands: set a document outside the store's code, read one, and read a collection as `{ id: data }`. */
    put: (path, data) => { assertStorable(data, path); docs.set(path, { data: structuredClone(data), version: (docs.get(path)?.version ?? 0) + 1 }); index(path); },
    peek: (path) => structuredClone(docs.get(path)?.data),
    all: (col) => Object.fromEntries([...(byCollection.get(col) ?? [])].sort().map((p) => [p.split('/')[1], structuredClone(docs.get(p).data)])),
  };
}
