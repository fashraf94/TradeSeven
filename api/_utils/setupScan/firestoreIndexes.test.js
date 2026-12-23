// api/_utils/setupScan/firestoreIndexes.test.js
//
// Beta task 5.2, follow-up B of 22 Dec 2026 — THE SCAN'S TWO STORES KEEP ONLY THE INDEXES THEY ARE READ BY, held on the
// file the founder deploys (firestore.indexes.json). Firestore indexes every field of a document by itself, and a row has
// hundreds: sixteen times the row's own size, for fields nothing asks about. So every field of `setupScanRows` and
// `setupScanCases` is exempt but the five the job and the read door query. A map's exemption covers all that is in it;
// `ending` is queried itself (`ending == null`), so what is inside it is exempt part by part.
//
// WHAT THIS CANNOT SAY. No test and no emulator can prove that an index exists, or is gone, in the live database: the
// emulator answers any query without one. This reads the file and the queries the code makes, no more. The live side is
// the founder's deploy (build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md, section 12).

import { describe, it, expect, vi, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { readCases, readLatestNight, readNight, readRow, readSeries } from './reader.js';
import { run, worldTo } from './__fixtures__/scanRun.js';
import { morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

vi.setConfig({ testTimeout: 90_000, hookTimeout: 90_000 });

const FILE = JSON.parse(readFileSync(new URL('../../../firestore.indexes.json', import.meta.url), 'utf8'));
const STORES = ['setupScanRows', 'setupScanCases'];
const QUERIED = ['setupScanCases.ending', 'setupScanCases.followed', 'setupScanCases.signalSession', 'setupScanCases.symbol', 'setupScanRows.session'];

/** The override that rules a field: its own, or the nearest one above it. None: Firestore's default, indexed. */
function ruling(overrides, collection, path) {
  for (let p = path; p; p = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '') {
    const o = overrides.find((x) => x.collectionGroup === collection && x.fieldPath === p);
    if (o) return o;
  }
  return null;
}
/** Can a query on this field alone be answered? An equality or a range needs the ascending index of the collection. */
const answers = (overrides, name) => {
  const [collection, ...path] = name.split('.');
  const o = ruling(overrides, collection, path.join('.'));
  return o === null || o.indexes.some((i) => i.order === 'ASCENDING' && i.queryScope === 'COLLECTION');
};
/** Every field path of a document, the maps themselves included, an array as one field. */
const pathsOf = (doc, above = '') => Object.entries(doc).flatMap(([k, v]) => [`${above}${k}`, ...(v !== null && typeof v === 'object' && !Array.isArray(v) ? pathsOf(v, `${above}${k}.`) : [])]);

let db;
const docs = (c) => Object.values(db.all(c));
beforeAll(async () => {
  // fourteen nights of the small world: setups, cases, fill checks and endings; then every question the read door takes
  db = worldTo(NIGHTS.at(-1));
  while ((await run(db, morningAfter(NIGHTS.at(-1)))).tf1.finished.length > 0);
  for (const symbol of STOCKS) { await readRow(db, 'tf1', symbol); await readCases(db, 'tf1', symbol); }
  await readLatestNight(db, 'tf1'); await readNight(db, 'tf1', S); await readSeries(db, 'tf1');
});

describe('the indexes of the scan\'s two stores', () => {
  it('the world has every kind of document this reads: rows of each answer, a case followed, one not, and endings', () => {
    expect([...new Set(docs('setupScanRows').map((d) => d.answer))].sort()).toEqual(['not_judged', 'nothing_yet', 'setup']);
    const cases = docs('setupScanCases');
    expect([cases.some((c) => c.followed === false), cases.some((c) => c.fillCheck !== null), cases.some((c) => c.ending?.sale), cases.some((c) => c.followed && c.ending === null)]).toEqual([true, true, true, true]);
  });
  it('every field a query of the job or the read door names is indexed', () => {
    const named = [...new Set(db.log.queries.filter((q) => STORES.includes(q.collection)).flatMap((q) => q.where.map(([field]) => `${q.collection}.${field}`)))].sort();
    expect(named).toEqual(QUERIED);
    expect(named.filter((n) => !answers(FILE.fieldOverrides, n))).toEqual([]);
    // and by the text of the two files that query: a filter or an order this world never reached would be named here
    const text = ['reader.js', 'store.js'].map((f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')).join('\n');
    const written = [...text.matchAll(/\.(?:where|orderBy)\(\s*([^,)]+)/g)].map((m) => m[1].trim());
    expect([...new Set(written)].sort()).toEqual([...new Set(QUERIED.map((n) => `'${n.split('.')[1]}'`))].sort());
  });
  it('and nothing else is: every other field either store holds is exempt', () => {
    const kept = STORES.flatMap((c) => [...new Set(docs(c).flatMap((d) => pathsOf(d)))].filter((p) => ruling(FILE.fieldOverrides, c, p)?.indexes.length !== 0).map((p) => `${c}.${p}`)).sort();
    expect(kept).toEqual(QUERIED);
  });
  it('an exemption is a plain one, once, of a field that is there; and no composite index names either store', () => {
    const mine = FILE.fieldOverrides.filter((o) => STORES.includes(o.collectionGroup));
    expect(mine.filter((o) => Object.keys(o).join() !== 'collectionGroup,fieldPath,indexes' || o.indexes.length > 0)).toEqual([]);
    const names = mine.map((o) => `${o.collectionGroup}.${o.fieldPath}`);
    expect(new Set(names).size).toBe(names.length);
    const held = new Set(STORES.flatMap((c) => docs(c).flatMap((d) => pathsOf(d).map((p) => `${c}.${p}`))));
    expect(names.filter((n) => !held.has(n))).toEqual([]);
    expect(FILE.indexes.filter((i) => STORES.includes(i.collectionGroup))).toEqual([]);
  });
  it.each(QUERIED)('were %s exempted, this would say so', (name) => {
    const [collectionGroup, fieldPath] = name.split('.');
    const planted = [...FILE.fieldOverrides, { collectionGroup, fieldPath, indexes: [] }];
    expect(QUERIED.filter((n) => !answers(planted, n))).toEqual([name]);
    // descending alone, or another store's, does not answer it or spoil it
    expect(answers([{ collectionGroup, fieldPath, indexes: [{ order: 'DESCENDING', queryScope: 'COLLECTION' }] }], name)).toBe(false);
    expect(answers([{ collectionGroup: 'another', fieldPath, indexes: [] }], name)).toBe(true);
  });
});
