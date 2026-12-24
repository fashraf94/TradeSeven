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
import { FAMILIES } from './families.js';
import { readCases, readLatestNight, readNight, readRow, readSeries } from './reader.js';
import { CT1_STOCKS, CT1_WORLD } from './__fixtures__/ct1World.js';
import { DV1_STOCKS, DV1_WORLD } from './__fixtures__/dv1World.js';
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
/** Every filter and order written in a file's text, by collection and field: straight on a collection, or on a name given to one. */
function writtenIn(text) {
  const named = Object.fromEntries([...text.matchAll(/const (\w+) = db\.collection\('(\w+)'\);/g)].map((m) => [m[1], m[2]]));
  const chains = [...text.matchAll(/(?:collection\('(\w+)'\)|\b(\w+))((?:\s*\.(?:where|orderBy)\([^()]*\))+)/g)];
  const found = chains.flatMap(([, collection, name, chain]) => [...chain.matchAll(/\.(?:where|orderBy)\(\s*([^,)]+)/g)].map((m) => `${collection ?? named[name] ?? `?${name}`}.${m[1].trim().replace(/^'(.*)'$/, '$1')}`));
  // one this cannot read is counted, never passed over
  const unread = [...text.matchAll(/\.(?:where|orderBy)\(/g)].length - found.length;
  return unread === 0 ? found : [...found, `${unread} not read`];
}
/** Every field path of a document, the maps themselves included, an array as one field. */
const pathsOf = (doc, above = '') => Object.entries(doc).flatMap(([k, v]) => [`${above}${k}`, ...(v !== null && typeof v === 'object' && !Array.isArray(v) ? pathsOf(v, `${above}${k}.`) : [])]);

let dbs;
const docs = (c) => dbs.flatMap((db) => Object.values(db.all(c)));
beforeAll(async () => {
  // fourteen nights of the three small worlds, every family of the register on each: setups, cases, fill checks and endings;
  // then every question the read door takes. A third family (session 5) is a third world here and no line of the index file
  dbs = [];
  for (const [stocks, world] of [[STOCKS, undefined], [DV1_STOCKS, DV1_WORLD], [CT1_STOCKS, CT1_WORLD]]) {
    const db = worldTo(NIGHTS.at(-1), world);
    dbs.push(db);
    while ((await run(db, morningAfter(NIGHTS.at(-1)), { stocks, families: FAMILIES })).answer.families.some((f) => f.finished.length > 0));
    for (const { family } of FAMILIES) {
      for (const symbol of stocks) { await readRow(db, family, symbol); await readCases(db, family, symbol); }
      await readLatestNight(db, family); await readNight(db, family, S); await readSeries(db, family);
    }
  }
});

describe('the indexes of the scan\'s two stores', () => {
  it.each(FAMILIES.map((f) => f.family))('the worlds have every kind of document this reads, of %s: rows of each answer, a case followed, one not, and endings', (family) => {
    const of = (c) => docs(c).filter((d) => d.id.endsWith(`_${family}`));
    expect([...new Set(of('setupScanRows').map((d) => d.answer))].sort()).toEqual(['not_judged', 'nothing_yet', 'setup']);
    const cases = of('setupScanCases');
    expect([cases.some((c) => c.followed === false), cases.some((c) => c.fillCheck !== null), cases.some((c) => c.ending?.sale), cases.some((c) => c.ending?.kind === 'time_limit')]).toEqual([true, true, true, true]);
  });
  it('and a case that is still open', () => { expect(docs('setupScanCases').some((c) => c.followed && c.ending === null)).toBe(true); });
  it('every field a query of the job or the read door names is indexed', () => {
    const named = [...new Set(dbs.flatMap((db) => db.log.queries).filter((q) => STORES.includes(q.collection)).flatMap((q) => q.where.map(([field]) => `${q.collection}.${field}`)))].sort();
    expect(named).toEqual(QUERIED);
    expect(named.filter((n) => !answers(FILE.fieldOverrides, n))).toEqual([]);
    // and by the text of the two files that query: a filter or an order this world never reached is named here, with its store
    const written = ['reader.js', 'store.js'].flatMap((f) => writtenIn(readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')));
    expect([...new Set(written)].sort()).toEqual(QUERIED);
  });
  it('the reading of the text tells the two stores apart, and says when it cannot read one', () => {
    const cases = "const cases = db.collection('setupScanCases');\n";
    expect(writtenIn(`${cases}cases.where('session', '==', a)`)).toEqual(['setupScanCases.session']);
    expect(writtenIn("db.collection('setupScanRows').where('session', '==', a).where('symbol', '==', b).get()")).toEqual(['setupScanRows.session', 'setupScanRows.symbol']);
    expect(writtenIn(`${cases}cases.where('symbol', '==', a).orderBy('createdAt')`)).toEqual(['setupScanCases.symbol', 'setupScanCases.createdAt']);
    expect(writtenIn("rows.where(field, '==', a)")).toEqual(['?rows.field']);
    expect(writtenIn("db.collection(name).where('answer', '==', a)")).toEqual(['1 not read']);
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
