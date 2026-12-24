// scripts/experiments/setup-scan-2026/setupScan2026.test.js
//
// Beta task 5.2, session 2, THE MEASUREMENT'S ROWS, over a made-up market (__fixtures__/syntheticMarket.mjs): real symbols and
// sessions, invented prices. The library it calls is not tested again here (api/_utils/setupScan/ has its own rows).
//
//   the read        nothing but a plan's documents, once each, with no write; the pin on 18 Dec 2026; a read broken off
//   the stages      several processes give the bytes one gives; facts are task 5.1's own; the fence, end to end
//   the counts      each figure of the summary against one counted by hand
//   the parity      each of Phase 0's causes, planted one at a time

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { asStored, barsOf, databaseOf, marketOf, planOf, recordOf, recordsOf } from './__fixtures__/syntheticMarket.mjs';
import { briefOf, compute, marksOf, openSnapshot, OUTPUT, slicesOf, withOutcomes } from './compute.mjs';
import { writeAll } from './files.mjs';
import { BATCH, cutAt, readerOf, ReadStop, saveRead } from './live.mjs';
import { reuseFormatters } from './formatters.mjs';
import { loadFile, offlineDb } from './offline.mjs';
import { compareOne, parityOf, partingOf } from './parity.mjs';
import { BLOCK_SESSIONS, drawBlocks, drawWhole, percentileOf, rangeOf, spreadOf } from './ranges.mjs';
import { classOf, EXIT, FILES, main as readMain, parseArgs as readArgs, planLines, refusalOf } from './read.mjs';
import { parityTables, renderTables } from './render.mjs';
import { checkRows, isThePlans, main as runMain, measure, parityCount, parseArgs as runArgs } from './run.mjs';
import {
  checkScope, computeNightFacts, docsOf, FUNDS, GAME_STOCKS, MEASUREMENT_LAST_NIGHT, OUTCOME_LAST_BAR, OUTCOME_LAST_SIGNAL, PARITY_PLAN, PARITY_READ_LIMIT, PARITY_SESSIONS,
  readHistories, readNightAnswers, ROW_FACTS, SESSIONS, SNAPSHOT_PLAN, STOCKS,
} from './source.mjs';
import { stepReachOf, stepsOf } from './steps.mjs';
import { assertFenced, summaryOf, thirdOf } from './summary.mjs';

// It starts real processes and reads the calendar for thousands of rows: far over the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AT = '2026-12-22T18:00:00.000Z';
const now = () => new Date(AT);
const quiet = () => {};
const root = mkdtempSync(path.join(tmpdir(), 'setup-scan-2026-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
let made = 0;
const folder = () => { made += 1; const dir = path.join(root, String(made)); return dir; };
const lines = (file) => readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));

/** A market's documents in a snapshot file, through the reader itself. */
async function snapshotOf(docs, { lastNight = MEASUREMENT_LAST_NIGHT, kind = 'snapshot', plan = SNAPSHOT_PLAN } = {}) {
  made += 1;
  const file = path.join(root, `file-${made}.ndjson`);
  const mine = planOf(docs, plan);
  const { db, asked } = databaseOf(docs);
  const sum = await saveRead({ reader: readerOf(db, mine), plan: mine, kind, file, project: 'made-up', lastNight, now, say: quiet });
  return { file, sum, asked };
}

const EIGHT = ['AAPL', 'AMD', 'CAR', 'HON', 'KO', 'MSFT', 'NVDA', 'WMT'];

describe('the scope', () => {
  it('is the list, the calendar and the rule set the measurement was planned on', () => {
    expect(checkScope()).toEqual({ sessions: 243, stocks: 2469, kept: 2485, game: 228, list: 'b30e8feb106b', ruleKey: 'tf-setup-v1.26f3f411b566.tf-setup-v1~sem-1', paritySessions: 24 });
    expect([SESSIONS[0], SESSIONS.at(-1), MEASUREMENT_LAST_NIGHT]).toEqual(['2026-01-02', '2026-12-18', '2026-12-18']);
  });
  it('asks for 2,971 documents of the kept prices and 5,472 of the 228\'s records, none dated after 18 Dec', () => {
    expect(SNAPSHOT_PLAN.map((p) => [p.collection, p.ids.length])).toEqual([['dailyBars', 2485], ['dailyBarNights', 243], ['dailySplitFiles', 243]]);
    expect(docsOf(SNAPSHOT_PLAN)).toBe(2971);
    expect(PARITY_PLAN.map((p) => [p.collection, p.ids.length])).toEqual([['setupEvidence', 5472]]);
    expect(docsOf(PARITY_PLAN)).toBe(GAME_STOCKS.length * PARITY_SESSIONS.length);
    expect(docsOf(PARITY_PLAN)).toBeLessThanOrEqual(PARITY_READ_LIMIT);
    const dated = [...SNAPSHOT_PLAN, ...PARITY_PLAN].flatMap((p) => p.ids).map((id) => id.slice(0, 10)).filter((d) => /^\d{4}-/.test(d));
    expect(dated.length).toBe(243 * 2 + 5472);
    expect(dated.filter((d) => d > '2026-12-18')).toEqual([]);
    expect(new Set(SNAPSHOT_PLAN[0].ids.map((id) => id.slice(-5)))).toEqual(new Set(['_2026']));
  });
});

describe('the reader: one read, and no write', () => {
  it('touches the database by collection().doc() and getAll alone, and asks for each document of the plan once', async () => {
    // databaseOf throws on any other name asked of the database, a collection or a reference
    const docs = marketOf({ stocks: ['AAPL', 'KO'] });
    const { sum, asked } = await snapshotOf(docs);
    expect(sum).toEqual({ documents: docs.size, held: docs.size - 243, absent: 243, refused: { bars: 0, splits: 0 }, readNow: docs.size });
    expect([...asked].sort()).toEqual([...docs.keys()].sort());
  });
  it('has no write call, and no other file of the experiment reaches the database or a settings file', () => {
    const files = readdirSync(HERE).filter((f) => f.endsWith('.mjs'));
    expect(files.length).toBe(16);
    const code = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, '');
    const writes = /\.(?:set|create|update|delete|add|batch|bulkWriter|runTransaction|recursiveDelete|commit|where|get)\s*\(|\bFieldValue\b|\[\s*['"`](?:set|create|update|delete|add|batch|commit)/;
    expect(writes.test(code('live.mjs'))).toBe(true); // `allowed.get(collection)`: a Map's, the one line of these names
    expect(code('live.mjs').split('\n').filter((l) => writes.test(l)).map((l) => l.trim())).toEqual(['const part = allowed.get(collection);', 'for (const id of ids) given.add(`${collection}/${id}`);']);
    for (const planted of ['await ref.set(row)', 'db.batch()', 'tx.update(ref, x)', "db['batch']()", 'ref.delete ()', 'db.runTransaction(f)']) expect(writes.test(planted), planted).toBe(true);
    expect(files.filter((f) => /firebase(?:Admin|-admin)/.test(code(f)))).toEqual(['read.mjs']);
    // a file is written whole, by writeAll and by nothing else: one plain write may take only part of what it is given
    expect(files.filter((f) => /\bwriteSync\b/.test(code(f)))).toEqual(['files.mjs']);
    // and that file does three things with the database: open it, name it, hand it to the reader
    expect(code('read.mjs').split('\n').filter((l) => /\bdb\b|[Ff]irebase(?!_)|getDb/.test(l)).map((l) => l.trim())).toEqual([
      'export async function main({ argv, env, getDb, now, say }) {', 'const db = await getDb();',
      'const got = await saveRead({ reader: readerOf(db, plan), plan, kind, file, project: PROJECT.id, lastNight: MEASUREMENT_LAST_NIGHT, now, say });',
      "getDb: async () => (await import('../../../api/_utils/firebaseAdmin.js')).getFirebaseAdmin(),",
    ]);
    expect(files.filter((f) => /readerOf\(/.test(code(f)))).toEqual(['live.mjs', 'read.mjs']);
    expect(files.filter((f) => /\.env\b(?!\.|\[)(?!,)|loadLocalEnv|parseEnv|env-file/.test(code(f).replace(/process\.env\b/g, '')))).toEqual([]);
    expect(files.filter((f) => /\bfetch\s*\(|https?:/.test(code(f)))).toEqual([]);
  });
  it('refuses a document outside the plan, one asked for twice, and a batch that comes back short', async () => {
    const plan = [{ collection: 'dailyBars', ids: ['KO_2026', 'AAPL_2026'], fields: ['bars'] }];
    const getAll = vi.fn(async (...a) => a.slice(0, -1).map(() => ({ exists: false })));
    const db = { collection: (c) => ({ doc: (id) => `${c}/${id}` }), getAll };
    const reader = readerOf(db, plan);
    expect(Object.keys(reader)).toEqual(['read']);
    await expect(reader.read('dailyBars', ['KO_2027'])).rejects.toThrow(ReadStop);
    await expect(reader.read('agents', ['KO_2026'])).rejects.toThrow(ReadStop);
    await expect(reader.read('dailyBars', ['KO_2026', 'KO_2026'])).rejects.toThrow(/twice/);
    expect(getAll).not.toHaveBeenCalled();
    expect(await reader.read('dailyBars', ['KO_2026'])).toEqual([{ id: 'KO_2026', data: null }]);
    expect(getAll.mock.calls[0]).toEqual(['dailyBars/KO_2026', { fieldMask: ['bars'] }]);
    await expect(reader.read('dailyBars', ['KO_2026'])).rejects.toThrow(/twice/);
    getAll.mockResolvedValueOnce([]);
    await expect(reader.read('dailyBars', ['AAPL_2026'])).rejects.toThrow(/short/);
  });
});

describe('the pin on 18 Dec 2026', () => {
  it('refuses at the door every bar and split dated after it, counts them, and keeps the ones on it', async () => {
    const late = marketOf({ stocks: ['KO'], change: (d) => {
      const ko = d.get('dailyBars/KO_2026');
      ko.bars['2026-12-21'] = { ...ko.bars['2026-12-18'] };
      ko.bars['2026-12-22'] = { ...ko.bars['2026-12-18'] };
      ko.splits = { '2026-12-18': { date: '2026-12-18', ratio: 2 }, '2026-12-21': { date: '2026-12-21', ratio: 3 } };
      d.set('dailySplitFiles/2026-12-18', { rejected: [], splits: [{ symbol: 'KO', date: '2026-12-18' }, { symbol: 'X', date: '2026-12-21' }] });
    } });
    const { file, sum } = await snapshotOf(late);
    expect(sum.refused).toEqual({ bars: 2, splits: 2 });
    const text = readFileSync(file, 'utf8');
    expect(text).not.toContain('2026-12-21"');
    expect(text).not.toContain('2026-12-22"');
    const { docs } = loadFile(file, { lastNight: MEASUREMENT_LAST_NIGHT });
    expect(Object.keys(docs.get('dailyBars/KO_2026').bars).at(-1)).toBe('2026-12-18');
    expect(docs.get('dailyBars/KO_2026').splits).toEqual({ '2026-12-18': { date: '2026-12-18', ratio: 2 } });
    expect(docs.get('dailySplitFiles/2026-12-18').splits).toEqual([{ symbol: 'KO', date: '2026-12-18' }]);
  });
  it('leaves a night\'s own split answer as it is, and never throws on a shape it does not know', () => {
    const night = { status: 'complete', splits: { held: false, by: 'ratio_check', scan: { indicated: ['KO'], unknown: [] } } };
    expect(cutAt(night, '2026-12-18')).toEqual({ data: night, refused: { bars: 0, splits: 0 } });
    for (const odd of [null, undefined, 3, 'x', [], { bars: null }, { bars: 'x', splits: 4 }, { splits: [null, { date: 5 }] }]) expect(cutAt(odd, '2026-12-18')).toEqual({ data: odd, refused: { bars: 0, splits: 0 } });
  });
  it.each([
    ['a bar', (d) => { d.data.bars['2026-12-21'] = {}; }],
    ['a split', (d) => { d.data.splits['2026-12-21'] = {}; }],
  ])('refuses a whole file that holds %s after it', async (_name, change) => {
    const { file } = await snapshotOf(marketOf({ stocks: ['KO'] }));
    const all = lines(file);
    change(all.find((l) => l.id === 'KO_2026'));
    writeFileSync(file, all.map((l) => `${JSON.stringify(l)}\n`).join(''));
    expect(() => loadFile(file, { lastNight: MEASUREMENT_LAST_NIGHT })).toThrow(/holds 2026-12-21, after 2026-12-18/);
  });
  it('refuses a night after it, and a file read through another date', async () => {
    const docs = marketOf({ stocks: ['KO'] });
    docs.set('dailyBarNights/2026-12-21', { status: 'complete' });
    await expect(snapshotOf(docs)).rejects.toThrow(/dailyBarNights\/2026-12-21 holds 2026-12-21/);
    const other = await snapshotOf(marketOf({ stocks: ['KO'] }), { lastNight: '2026-12-21' });
    expect(() => loadFile(other.file, { lastNight: MEASUREMENT_LAST_NIGHT })).toThrow(/not read through/);
  });
});

describe('a read broken off', () => {
  const setUp = (failAfter) => {
    const docs = marketOf({ stocks: ['AAPL', 'KO'] });
    const plan = planOf(docs, SNAPSHOT_PLAN);
    made += 1;
    const file = path.join(root, `broken-${made}.ndjson`);
    const read = (options) => { const { db, asked } = databaseOf(docs, options); return { asked, done: saveRead({ reader: readerOf(db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: quiet }) }; };
    return { docs, file, first: read({ failAfter }), read };
  };
  it('keeps what came, asks only for the rest, and ends with the file an unbroken read gives', async () => {
    const { docs, file, first, read } = setUp(230);
    await expect(first.done).rejects.toThrow();
    expect(existsSync(file)).toBe(false);
    appendFileSync(`${file}.partial`, '{"c":"dailyBarNights","id":"2026-0'); // the line a crash tore
    const second = read({});
    const sum = await second.done;
    expect(sum.documents).toBe(docs.size);
    expect(sum.readNow).toBeLessThan(docs.size);
    expect(sum.readNow).toBe(second.asked.length);
    // asked for again: only what was on its way when it broke, one batch at most
    const again = second.asked.filter((k) => first.asked.includes(k));
    expect(again.length).toBeLessThanOrEqual(BATCH);
    expect(first.asked.length + second.asked.length - again.length).toBe(docs.size);
    expect(existsSync(`${file}.partial`)).toBe(false);
    const whole = await snapshotOf(docs);
    expect(readFileSync(file, 'utf8')).toBe(readFileSync(whole.file, 'utf8'));
  });
  it('broken off after its last line and before it was named, it is finished with no document read again', async () => {
    const { docs, file, first, read } = setUp(Infinity);
    await first.done;
    const whole = readFileSync(file, 'utf8');
    renameSync(file, `${file}.partial`);
    const again = read({});
    expect(await again.done).toEqual({ documents: docs.size, held: docs.size - 243, absent: 243, refused: { bars: 0, splits: 0 }, readNow: 0 });
    expect(again.asked).toEqual([]);
    expect(readFileSync(file, 'utf8')).toBe(whole);
  });
  it('one write may take only part of what it is given: the rest is written after it', () => {
    const got = [];
    writeAll(7, 'an é and a line\n', (fd, buffer, at, left) => { const take = Math.min(3, left); got.push(buffer.subarray(at, at + take)); expect(fd).toBe(7); return take; });
    expect(Buffer.concat(got).toString('utf8')).toBe('an é and a line\n');
  });
  it('a file that does not read back whole is kept under its unfinished name', async () => {
    const docs = marketOf({ stocks: ['KO'] });
    docs.set('dailyBarNights/2026-12-21', { session: '2026-12-21', status: 'complete' });
    const plan = planOf(docs, SNAPSHOT_PLAN);
    const file = path.join(root, 'not-whole.ndjson');
    await expect(saveRead({ reader: readerOf(databaseOf(docs).db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: quiet })).rejects.toThrow(/does not read back whole/);
    expect([existsSync(file), existsSync(`${file}.partial`)]).toEqual([false, true]);
  });
  it.each([
    ['other fields', (plan) => plan.map((p, i) => (i === 1 ? { ...p, fields: ['session'] } : p))],
    ['other documents, as many', (plan) => plan.map((p, i) => (i === 1 ? { ...p, ids: [...p.ids].reverse() } : p))],
  ])('refuses to finish a read whose plan now has %s', async (_name, change) => {
    const { docs, file, first } = setUp(230);
    await expect(first.done).rejects.toThrow();
    const plan = change(planOf(docs, SNAPSHOT_PLAN));
    await expect(saveRead({ reader: readerOf(databaseOf(docs).db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: quiet })).rejects.toThrow(/another read \(plan\)/);
  });
  it('never makes a finished read again', async () => {
    const { file, first, read } = setUp(Infinity);
    await first.done;
    const before = readFileSync(file, 'utf8');
    const again = read({});
    await expect(again.done).rejects.toThrow(/never made again/);
    expect(again.asked).toEqual([]);
    expect(readFileSync(file, 'utf8')).toBe(before);
  });
  it('refuses to finish another read\'s file', async () => {
    const { file, first } = setUp(230);
    await expect(first.done).rejects.toThrow();
    const docs = marketOf({ stocks: ['AAPL', 'KO', 'MSFT'] });
    const plan = planOf(docs, SNAPSHOT_PLAN);
    const { db, asked } = databaseOf(docs);
    await expect(saveRead({ reader: readerOf(db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: quiet })).rejects.toThrow(/another read/);
    expect(asked).toEqual([]);
  });
});

describe('the run stop', () => {
  const ENV = { FIREBASE_PROJECT_ID: 'tradeseven', FIREBASE_CLIENT_EMAIL: 'someone@secret', FIREBASE_PRIVATE_KEY: 'a-private-key' };
  const at = async (argv, env, getDb) => { const said = []; const code = await readMain({ argv, env, getDb, now, say: (l) => said.push(l) }); return { code, said: said.join('\n') }; };
  it('without --go prints the project, its variable and the counts, and never asks for the database', async () => {
    const getDb = vi.fn();
    const { code, said } = await at([`--out=${folder()}`], ENV, getDb);
    expect(code).toBe(EXIT.OK);
    expect(getDb).not.toHaveBeenCalled();
    expect(said).toContain('project: tradeseven, from the variable FIREBASE_PROJECT_ID (set, and it names this project)');
    expect(said).toContain('2,971 documents');
    for (const l of ['  dailyBars: 2,485', '  dailyBarNights: 243', '  dailySplitFiles: 243']) expect(said).toContain(l);
    expect(said.split('\n').find((l) => l.startsWith('the parity read'))).toBe('the parity read: 5,472 documents (setupEvidence: 228 stocks x 24 sessions, 2026-11-16 to 2026-12-18)');
    expect(said).toContain('no read was made');
    expect(said).toContain('a read that breaks off is finished by the same command, under the same go');
    for (const secret of ['someone@secret', 'a-private-key']) expect(said).not.toContain(secret);
  });
  it.each([
    ['a variable is missing', { ...ENV, FIREBASE_PRIVATE_KEY: '' }, 'not set in this environment: FIREBASE_PRIVATE_KEY'],
    ['none is set', {}, 'not set in this environment: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY'],
    ['another project is named', { ...ENV, FIREBASE_PROJECT_ID: 'some-other' }, 'FIREBASE_PROJECT_ID names another project'],
    ['an emulator is set', { ...ENV, FIRESTORE_EMULATOR_HOST: 'localhost:8080' }, 'FIRESTORE_EMULATOR_HOST is set'],
  ])('with --go still refuses when %s', async (_name, env, why) => {
    const getDb = vi.fn();
    const { code, said } = await at(['--go', `--out=${folder()}`], env, getDb);
    expect(code).toBe(EXIT.NO_DB);
    expect(getDb).not.toHaveBeenCalled();
    expect(said).toContain(why);
    for (const secret of ['someone@secret', 'a-private-key', 'some-other']) expect(said).not.toContain(secret);
  });
  it('with --go reads both plans once, and asked again reads nothing', async () => {
    const asked = [];
    const db = { collection: (c) => ({ doc: (id) => `${c}/${id}` }), getAll: async (...a) => { const refs = a.slice(0, -1); asked.push(...refs); return refs.map(() => ({ exists: false })); } };
    const out = folder();
    const first = await at(['--go', `--out=${out}`], ENV, async () => db);
    expect(first.code).toBe(EXIT.OK);
    expect(asked.length).toBe(2971 + 5472);
    expect(new Set(asked).size).toBe(asked.length);
    expect(readdirSync(out).sort()).toEqual([FILES.parity, FILES.snapshot]);
    for (const [name, plan] of [[FILES.snapshot, SNAPSHOT_PLAN], [FILES.parity, PARITY_PLAN]]) {
      const { header, end, planned } = loadFile(path.join(out, name), { lastNight: '2026-12-18' });
      expect(header).toMatchObject({ project: 'tradeseven', lastNight: '2026-12-18', documents: docsOf(plan) });
      expect(end).toMatchObject({ documents: docsOf(plan), held: 0, absent: docsOf(plan) });
      expect([...planned]).toEqual(plan.flatMap((p) => p.ids.map((id) => `${p.collection}/${id}`)));
    }
    const getDb = vi.fn();
    const second = await at(['--go', `--out=${out}`], ENV, getDb);
    expect(second.code).toBe(EXIT.OK);
    expect(getDb).not.toHaveBeenCalled();
    expect(second.said.match(/already read, and not read again/g)).toHaveLength(2);
  });
  it('a failure prints its class, never the client\'s text', async () => {
    const { db } = databaseOf(new Map(), { failAfter: 0 });
    const { code, said } = await at(['--go', `--out=${folder()}`], ENV, async () => db);
    expect(code).toBe(EXIT.FAILED);
    expect(said).toContain('failed: 14');
    expect(said).toContain('the same command, under the same go, asks only for the rest');
    expect(said).not.toContain('secret');
    expect(classOf(new Error('a text'))).toBe('failed: Error');
    expect(classOf({ code: 'a long text with a key', name: 'x y' })).toBe('failed: unknown');
    expect(classOf(new ReadStop('ours'))).toContain('ours');
  });
  it('a stop of our own is not one the same command gets past, and says so', async () => {
    const db = { collection: (c) => ({ doc: (id) => `${c}/${id}` }), getAll: async () => [] };
    const { code, said } = await at(['--go', `--out=${folder()}`], ENV, async () => db);
    expect(code).toBe(EXIT.FAILED);
    expect(said).toContain('this needs a look before the command is given again');
    expect(said).not.toContain('asks only for the rest');
  });
  it('takes only its own arguments, and says which project is meant before one is set', () => {
    expect(readArgs(['--go']).go).toBe(true);
    expect(readArgs([]).go).toBe(false);
    for (const bad of ['--g', 'go', '--go=1', '--out=', '-go']) expect(readArgs([bad]).ok, bad).toBe(false);
    expect(planLines({}, 'x')[0]).toContain('project: tradeseven, from the variable FIREBASE_PROJECT_ID (not set in this environment)');
    expect(planLines({ FIREBASE_PROJECT_ID: 'other' }, 'x')[0]).toContain('ANOTHER project');
    expect(refusalOf(ENV)).toBe(null);
  });
});

describe('the local file as a database', () => {
  it('throws on a document that is not in the file, one left out of memory, and a field that was not read', async () => {
    const { file } = await snapshotOf(marketOf({ stocks: ['AAPL', 'KO'] }));
    const db = offlineDb(loadFile(file, { lastNight: MEASUREMENT_LAST_NIGHT, wants: (c, id) => id !== 'AAPL_2026' }));
    const ask = (id, fieldMask) => db.getAll(db.collection('dailyBars').doc(id), { fieldMask });
    expect((await ask('KO_2026', ['bars', 'splits']))[0].data().symbol).toBe('KO');
    await expect(ask('MSFT_2026', ['bars'])).rejects.toThrow('is not in the file');
    await expect(ask('AAPL_2026', ['bars'])).rejects.toThrow('was not loaded');
    await expect(ask('KO_2026', ['differences'])).rejects.toThrow('was not read');
    expect((await db.getAll(db.collection('dailySplitFiles').doc('2026-02-02')))[0].exists).toBe(false);
  });
  it('refuses a file that is torn, short, or says a document twice', async () => {
    const { file } = await snapshotOf(marketOf({ stocks: ['KO'] }));
    const text = readFileSync(file, 'utf8');
    const all = text.trim().split('\n');
    const tryWith = (t) => { writeFileSync(file, t); return () => loadFile(file, { lastNight: MEASUREMENT_LAST_NIGHT }); };
    expect(tryWith(text.slice(0, -1))).toThrow(/torn/);
    expect(tryWith(`${all.filter((_, i) => i !== 3).join('\n')}\n`)).toThrow(/not whole/);
    expect(tryWith(`${all.slice(0, -1).join('\n')}\n`)).toThrow(/not whole/);
    expect(tryWith(`${[...all.slice(0, 4), all[3], ...all.slice(4)].join('\n')}\n`)).toThrow(/twice/);
    expect(tryWith(text)).not.toThrow();
  });
});

// ── The two stages ──────────────────────────────────────────────────────────────────────────────────────────────

/** 3 Aug to 11 Sep: both sides of the last signal whose outcome may be read, and of the last bar one may read. */
const PLANNED = SESSIONS.filter((d) => d >= '2026-08-03' && d <= '2026-09-11');
const TWELVE = ['AAPL', 'AMD', 'AMZN', 'BA', 'CAR', 'COST', 'HON', 'KO', 'MSFT', 'NVDA', 'WMT', 'XOM'];
/** What a real year has: a day missing while a case is open (AMD), a small split (COST) and an unknown split answer (KO). HON is on the "not trusted" list. */
const marked = (docs) => {
  delete docs.get('dailyBars/AMD_2026').bars['2026-08-17'];
  docs.get('dailyBars/COST_2026').splits['2026-08-18'] = { date: '2026-08-18', ratio: 1.05, split: '21/20', source: 'made-up' };
  docs.get('dailyBarNights/2026-08-25').splits.scan.unknown.push('KO');
};

describe('several processes give the bytes one process gives', () => {
  const files = ['rows', 'briefs', 'cases'];
  const run = {};
  const restore = reuseFormatters();
  afterAll(restore);
  beforeAll(async () => {
    const { file } = await snapshotOf(marketOf({ stocks: TWELVE, change: marked }));
    run.file = file;
    const job = { snapshot: file, nightSessions: SESSIONS, sessions: PLANNED, stocks: TWELVE, computedAt: AT };
    const [one, three] = await Promise.all([1, 3].map(async (processes) => { const out = folder(); return { out, manifest: await compute({ ...job, out, processes }) }; }));
    Object.assign(run, { one, three, rows: lines(path.join(one.out, OUTPUT.rows)), briefs: lines(path.join(one.out, OUTPUT.briefs)), cases: lines(path.join(one.out, OUTPUT.cases)) });
  });
  it('rows, briefs and cases are the same files, byte for byte, with the same recorded hash', () => {
    for (const name of files) {
      const [a, b] = [run.one, run.three].map((r) => readFileSync(path.join(r.out, OUTPUT[name])));
      expect(a.equals(b), name).toBe(true);
      expect(a.length, name).toBeGreaterThan(1_000);
      expect(run.one.manifest.files[name], name).toEqual(run.three.manifest.files[name]);
      expect(run.one.manifest.files[name].bytes, name).toBe(a.length);
    }
    expect(run.three.manifest).toEqual(run.one.manifest);
    expect(readdirSync(run.three.out).sort()).toEqual(Object.values(OUTPUT).sort());
  });
  it('the market has what could part them: a rank that needs the whole list, and stocks with cases on both sides of a split', () => {
    const ranks = new Set(run.briefs.filter((b) => b.session === PLANNED[0]).map((b) => b.rank));
    expect(ranks.size).toBeGreaterThan(8); // a third of twelve stocks ranked alone could give at most four
    expect(new Set(run.cases.map((c) => slicesOf(TWELVE, 3).findIndex((s) => s.includes(c.symbol)))).size).toBe(3);
    expect(run.cases.filter((c) => c.independence.first !== null).length).toBeGreaterThan(5);
  });
  it.each([[12, 3], [12, 5], [13, 3], [2469, 8], [2, 8], [1, 1]])('%i stocks in %i slices: every one of them once, in order', (count, processes) => {
    const list = Array.from({ length: count }, (_, i) => i);
    const slices = slicesOf(list, processes);
    expect(slices.flat()).toEqual(list);
    expect(slices.length).toBeLessThanOrEqual(processes);
    expect(slices.every((x) => x.length > 0)).toBe(true);
  });
  it('every stock and night has its row, in order, as the row file is checked', async () => {
    expect(run.rows.map((r) => r.id)).toEqual(PLANNED.flatMap((d) => TWELVE.map((s) => `${d}_${s}_tf1`)));
    const file = path.join(run.one.out, OUTPUT.rows);
    expect(await checkRows({ file, briefs: run.briefs, sessions: PLANNED, stocks: TWELVE })).toBe(run.rows.length);
    await expect(checkRows({ file, briefs: run.briefs.slice(1), sessions: PLANNED, stocks: TWELVE })).rejects.toThrow(/line 1 /);
    await expect(checkRows({ file, briefs: run.briefs.map((b, i) => (i === 7 ? { ...b, answer: 'other' } : b)), sessions: PLANNED, stocks: TWELVE })).rejects.toThrow(/line 8 /);
    await expect(checkRows({ file, briefs: run.briefs, sessions: PLANNED.slice(1), stocks: TWELVE })).rejects.toThrow();
    // two stocks of a night that say the same, in each other's place: only the row's own id tells
    const text = readFileSync(file, 'utf8').trim().split('\n');
    const i = run.briefs.findIndex((b, k) => k % 12 < 11 && b.answer === run.briefs[k + 1].answer && b.why === run.briefs[k + 1].why && b.whyBy === run.briefs[k + 1].whyBy);
    [text[i], text[i + 1]] = [text[i + 1], text[i]];
    const swapped = path.join(root, 'swapped.ndjson');
    writeFileSync(swapped, `${text.join('\n')}\n`);
    await expect(checkRows({ file: swapped, briefs: run.briefs, sessions: PLANNED, stocks: TWELVE })).rejects.toThrow(`line ${i + 1} `);
  });
  it('a row is the live job\'s in all but its label: computed facts, a later reconstruction, the time handed in', () => {
    expect(new Set(run.rows.map((r) => `${r.facts.source}|${r.reconstruction}|${r.computedAt}`))).toEqual(new Set([`computed|true|${AT}`]));
  });
  it('its facts are task 5.1\'s own, whole list and all', async () => {
    const db = openSnapshot(run.file);
    const nights = await readNightAnswers(db, SESSIONS);
    const session = PLANNED[3];
    const { results } = await computeNightFacts(db, session, { nights, stocks: TWELVE });
    const theirs = Object.fromEntries(results.filter((r) => r.kind === 'stock').map((r) => [r.symbol, ROW_FACTS.map((n) => r.facts[n])]));
    for (const row of run.rows.filter((r) => r.session === session)) expect(ROW_FACTS.map((n) => row.facts[n]), row.symbol).toEqual(theirs[row.symbol]);
  });
  it('a formatter made once says what one made at every call says: the same files, over windows that cross the clock change of 1 Nov', async () => {
    const job = { snapshot: run.file, nightSessions: SESSIONS, sessions: ['2026-11-02', '2026-11-03'], stocks: TWELVE, computedAt: AT, processes: 1 };
    const [kept, plain] = [folder(), folder()];
    await compute({ ...job, out: kept });
    const reused = Intl.DateTimeFormat;
    restore();
    try {
      expect(Intl.DateTimeFormat).not.toBe(reused);
      await compute({ ...job, out: plain });
    } finally { reuseFormatters(); }
    for (const name of files) expect(readFileSync(path.join(kept, OUTPUT[name]), 'utf8'), name).toBe(readFileSync(path.join(plain, OUTPUT[name]), 'utf8'));
    expect(lines(path.join(kept, OUTPUT.rows)).filter((r) => r.answer !== 'not_judged').length).toBeGreaterThan(12);
  });
  it('a formatter is reused only for the very same request, and the real maker comes back', () => {
    const day = new Date('2026-07-01T16:00:00.000Z');
    const zone = { timeZone: 'America/New_York' };
    const weekday = new Intl.DateTimeFormat('en-US', { ...zone, weekday: 'short' });
    expect(new Intl.DateTimeFormat('en-US', { ...zone, weekday: 'short' })).toBe(weekday);
    expect([weekday.format(day), new Intl.DateTimeFormat('en-US', { ...zone, hour: 'numeric', hour12: false }).format(day), Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', hour12: false }).format(day)]).toEqual(['Wed', '12', '16']);
    const undo = reuseFormatters();
    const here = Intl.DateTimeFormat;
    undo();
    expect(Intl.DateTimeFormat).not.toBe(here);
    expect(new Intl.DateTimeFormat('en-US', { ...zone, weekday: 'short' })).toBe(weekday);
  });
  it('one run never writes over another', async () => {
    const before = readdirSync(run.one.out);
    await expect(compute({ snapshot: run.file, out: run.one.out, nightSessions: SESSIONS, sessions: PLANNED, stocks: TWELVE, computedAt: AT, processes: 1 })).rejects.toThrow();
    expect(readdirSync(run.one.out)).toEqual(before); // refused before anything was begun
  });

  describe('the fence, end to end', () => {
    it('only setups found through 20 Aug have an outcome, on prices through 8 Sep', () => {
      const [through, after] = [run.cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL), run.cases.filter((c) => c.signalSession > OUTCOME_LAST_SIGNAL)];
      expect(through.filter((c) => c.ending).length).toBeGreaterThan(5);
      expect(after.filter((c) => c.closeCheck.passed).length).toBeGreaterThan(3);
      for (const c of after) expect([c.fillCheck, c.ending, c.followed === true]).toEqual([null, null, false]);
      const dates = through.filter((c) => c.ending?.sale).map((c) => c.ending.sale.session);
      expect(dates.sort().at(-1) <= OUTCOME_LAST_BAR).toBe(true);
      expect(() => assertFenced(run.cases)).not.toThrow();
    });
    it('rewriting every price, volume, split and answer after 8 Sep changes no outcome, in any byte', async () => {
      const changed = marketOf({ stocks: TWELVE, change: (docs) => {
        marked(docs);
        for (const [key, data] of docs) {
          if (!data) continue;
          if (data.bars) for (const [d, b] of Object.entries(data.bars)) if (d > OUTCOME_LAST_BAR) Object.assign(b, { open: 1e6, high: 1e6, low: 1, close: 1e6, volume: 0 });
          if (key.startsWith('dailyBars/')) data.splits['2026-09-10'] = { date: '2026-09-10', ratio: 7 };
          if (key.startsWith('dailyBarNights/') && data.session > OUTCOME_LAST_BAR) data.splits.scan = { indicated: TWELVE, unknown: FUNDS };
        }
      } });
      const { file } = await snapshotOf(changed);
      const out = folder();
      await compute({ snapshot: file, out, nightSessions: SESSIONS, sessions: PLANNED, stocks: TWELVE, computedAt: AT, processes: 1 });
      const kept = (list) => JSON.stringify(list.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL));
      expect(kept(lines(path.join(out, OUTPUT.cases)))).toBe(kept(run.cases));
      expect(readFileSync(path.join(out, OUTPUT.rows), 'utf8')).not.toBe(readFileSync(path.join(run.one.out, OUTPUT.rows), 'utf8'));
      // nor the closes on a mark, nor what an outcome came upon; and a price of a step after it is nowhere
      const { marks } = JSON.parse(readFileSync(path.join(out, OUTPUT.manifest), 'utf8'));
      expect(marks).toEqual(run.one.manifest.marks);
      const reach = stepReachOf({ bars: new Map(TWELVE.map((x) => [x, changed.get(`dailyBars/${x}_2026`)])), briefs: lines(path.join(out, OUTPUT.briefs)), cases: lines(path.join(out, OUTPUT.cases)), sessions: SESSIONS });
      expect(reach.steps.length).toBeGreaterThan(0);
      expect(reach.steps.every((x) => x.on > OUTCOME_LAST_BAR && x.factor === null)).toBe(true);
      expect(reach.followedAcross).toEqual({ all: 0, independent: 0, stopped: 0 });
    });
    it('the summary stops on a case past the fence that carries an outcome, whichever it is', () => {
      const late = run.cases.find((c) => c.signalSession > OUTCOME_LAST_SIGNAL && c.closeCheck.passed);
      const early = run.cases.find((c) => c.ending?.sale);
      for (const bad of [{ ...late, fillCheck: { session: late.entrySession } }, { ...late, ending: { kind: 'stop' } }, { ...late, followed: true }, { ...early, ending: { ...early.ending, sale: { ...early.ending.sale, session: '2026-09-09' } } }]) {
        expect(() => assertFenced([bad])).toThrow(/past the fence/);
        expect(() => summaryOf({ briefs: run.briefs, cases: run.cases.map((c) => (c.id === bad.id ? bad : c)), sessions: PLANNED })).toThrow(/past the fence/);
      }
    });
    it('the outcomes come from the scan\'s fenced stage: a case after 20 Aug passes through it untouched', async () => {
      const db = openSnapshot(run.file);
      const histories = await readHistories(db, [...TWELVE, ...FUNDS], SESSIONS);
      const nights = await readNightAnswers(db, SESSIONS);
      const bare = run.cases.map((c) => ({ ...c, followed: c.levels && c.closeCheck.passed ? null : c.followed, notFollowedWhy: c.levels && c.closeCheck.passed ? null : c.notFollowedWhy, fillCheck: null, ending: null }));
      const done = withOutcomes({ cases: bare, histories, nights, computedAt: AT });
      expect(done).toEqual(run.cases);
      done.forEach((c, i) => { if (c.signalSession > OUTCOME_LAST_SIGNAL) expect(c).toBe(bare[i]); });
    });
  });

  it('a night that waits stops the run: nothing is counted from a night half planned', async () => {
    const three = ['KO', 'WMT', 'XOM'];
    const docs = marketOf({ stocks: three, change: (d) => { d.get('dailyBarNights/2026-07-31').status = 'partial'; } });
    const { file } = await snapshotOf(docs);
    await expect(compute({ snapshot: file, out: folder(), nightSessions: SESSIONS, sessions: PLANNED.slice(0, 2), stocks: three, computedAt: AT, processes: 1 })).rejects.toThrow(/2026-08-03 was not planned whole.*2026-07-31/);
    await expect(compute({ snapshot: file, out: folder(), nightSessions: SESSIONS, sessions: PLANNED.slice(0, 2), stocks: three, computedAt: AT, processes: 3 })).rejects.toThrow(/was not planned whole/);
  });

  it('the closes on a mark are those of its own cases, walked again here', () => {
    const seen = { target: 0, halfway: 0 };
    for (const c of run.cases.filter((x) => x.ending && x.ending.kind !== 'broken')) {
      const held = SESSIONS.slice(SESSIONS.indexOf(c.entrySession), SESSIONS.indexOf(c.ending.session) + 1);
      for (const [k, on] of [['target', c.ending.targetCloseOn], ['halfway', c.ending.halfwayCloseOn]]) seen[k] += on === null ? held.length : held.indexOf(on) + 1;
    }
    const broken = run.cases.filter((c) => c.ending?.kind === 'broken').length;
    const { target, halfway } = run.one.manifest.marks;
    expect(seen.target).toBeGreaterThan(20);
    for (const [got, mine] of [[target.compared, seen.target], [halfway.compared, seen.halfway]]) { expect(got).toBeGreaterThanOrEqual(mine); expect(got).toBeLessThanOrEqual(mine + 10 * broken); }
  });

  describe('the summary of that run', () => {
    let s;
    beforeAll(() => { s = summaryOf({ briefs: run.briefs, cases: run.cases, sessions: PLANNED }, { draws: 200 }); });
    it('its counts are the rows\' and cases\' own, counted another way', () => {
      const rows = (f) => run.rows.filter(f).length;
      expect(s.scope).toMatchObject({ nights: PLANNED.length, stockNights: run.rows.length, judgedNights: PLANNED.length, outcomeNights: PLANNED.filter((d) => d <= '2026-08-20').length });
      const list = s.howOften.list['every stock'];
      expect([list.judged, list.all.total]).toEqual([rows((r) => r.answer !== 'not_judged'), rows((r) => r.answer === 'setup')]);
      expect(list.independent.total).toBe(run.cases.filter((c) => c.independence.counts).length);
      expect(list.eligible.total).toBe(run.cases.filter((c) => c.closeCheck.passed).length);
      for (const kind of ['sector', 'tier', 'third']) {
        const groups = Object.values(s.howOften[kind]);
        for (const f of [(g) => g.judged, (g) => g.all.total, (g) => g.eligible.total, (g) => g.independent.total]) expect(groups.reduce((n, g) => n + f(g), 0), kind).toBe(f(list));
      }
      expect(s.notJudged.onEveryNight).toMatchObject({ stockNights: run.rows.length, notJudged: rows((r) => r.answer === 'not_judged') });
      expect(s.notJudged.onEveryNight.by).toMatchObject({ 'adapter: missing_bar': rows((r) => r.why === 'missing_bar'), 'splits: split_in_window': rows((r) => r.why === 'split_in_window'), 'splits: splits_unknown': rows((r) => r.why === 'splits_unknown') });
      expect(Object.values(s.notJudged.onEveryNight.by).every((v) => v > 0)).toBe(true);
    });
    it('its endings are the cases\' own, independent first, and a broken case is in no average', () => {
      for (const [view, mine] of Object.entries({ all: run.cases, independent: run.cases.filter((c) => c.independence.counts) })) {
        const list = mine.filter((c) => c.signalSession <= '2026-08-20');
        const o = s.outcomes[view];
        const of = (k) => list.filter((c) => c.ending?.kind === k);
        expect([o.cases, o.followed, o.endings], view).toEqual([list.length, list.filter((c) => c.followed).length, { stop: of('stop').length, time_limit: of('time_limit').length, broken: of('broken').length }]);
        const finished = [...of('stop'), ...of('time_limit')].map((c) => c.ending.sale.perRisk).filter((v) => v !== null);
        expect(o.values.salePerRisk.n, view).toBe(finished.length);
        expect(o.values.salePerRisk.mean, view).toBeCloseTo(finished.reduce((a, b) => a + b, 0) / finished.length, 12);
        expect(o.values.timeLimitDueClosePerRisk.n, view).toBe(of('time_limit').length);
        expect(Object.values(o.stopsBySession).reduce((a, b) => a + b, 0), view).toBe(of('stop').length);
        expect(o.brokenAfterStopClose, view).toBe(of('broken').filter((c) => c.ending.stopCloseOn !== null).length);
      }
      expect(s.outcomes.all.endings.broken).toBeGreaterThan(s.outcomes.all.brokenAfterStopClose); // some broke with no close below the stop
      expect(s.outcomes.all.endings.stop).toBeGreaterThan(0);
      expect(s.outcomes.all.endings.time_limit).toBeGreaterThan(0);
    });
    it('the card count\'s method on the same stocks and nights, and the gap row by row', () => {
      const c = s.cardCount;
      const plus = Object.values(c.onlyHere).reduce((a, b) => a + b, 0);
      const minus = Object.values(c.onlyCardCount).reduce((a, b) => a + b, 0);
      expect(c.here.valid - minus + plus).toBe(c.setups);
      expect(c.both + plus).toBe(c.setups);
      expect(c.onlyCardCount['splits: split_in_window']).toBeGreaterThan(0); // it restated the split; the scan does not judge across one
      expect(c.recorded).toEqual({ stockNights: 599967, readable: 457930, valid: 45356 });
    });
    it('the tables carry it, and round nothing into being', () => {
      const text = renderTables(s);
      for (const t of ['### How often', '### Could not be judged', '### The stop band', '### Endings', 'daily-open proxy', '### Ties', '### Against the card count', '### The named readings']) expect(text).toContain(t);
      expect(text).not.toMatch(/undefined|NaN|\[object|null/);
      expect(text).toContain(`**${s.outcomes.independent.followed}** | **${s.outcomes.all.followed}**`);
      for (const line of text.split('\n').filter((l) => l.startsWith('|'))) expect(line.endsWith('|')).toBe(true);
    });
  });
});

// ── The counts, by hand ─────────────────────────────────────────────────────────────────────────────────────────

describe('the summary\'s figures, counted by hand', () => {
  const D = SESSIONS.filter((d) => d >= '2026-08-17').slice(0, 6); // 17 to 24 Aug: four nights may have an outcome
  const brief = (session, symbol, answer = 'nothing_yet', more = {}) => ({
    session, symbol, sector: 'XLK', answer, why: null, whyBy: null, failed: answer === 'nothing_yet' ? 'regime' : null, patterns: answer === 'setup' ? ['pullback_resume'] : [], verdict: { setup: 'valid', nothing_yet: 'invalid' }[answer] ?? 'unknown', reason: null,
    tier: 'deep', rank: 50, splits: null, span: null, card: { readable: true, verdict: { setup: 'valid', nothing_yet: 'invalid' }[answer] ?? 'unknown', why: null }, withheld: {}, ...more,
  });
  const NO_TIE = { passed: true, failed: [], tie: null };
  const kase = (signalSession, symbol, more = {}) => ({
    id: `${signalSession}_${symbol}_tf1`, signalSession, symbol, sectorFund: 'XLK', levels: {}, closeCheck: NO_TIE, stopBand: { side: 'inside', tie: null }, independence: { counts: true, eligible: true, first: null, through: null },
    followed: null, notFollowedWhy: null, fillCheck: null, ending: null, ...more,
  });
  const PASSED = { followed: true, fillCheck: { session: D[1], result: 'passed', price: 10, tie: null, failed: [] } };
  const sale = (perRisk, relative = 0.01, more = {}) => ({ session: D[2], price: 11, perRisk, relative, why: null, fund: { why: relative === null ? 'split' : null }, ...more });
  const stop = (holdSessions, perRisk, relative) => ({ ...PASSED, ending: { kind: 'stop', holdSessions, sale: sale(perRisk, relative), dueClose: null, ties: [] } });
  const limit = (perRisk, due, relative, more = {}) => ({ ...PASSED, ending: { kind: 'time_limit', holdSessions: 10, sale: sale(perRisk, relative, more), dueClose: sale(due, due === 0.9 ? null : 0.01, due === 0.9 ? { fund: { why: 'gap' } } : {}), dueCloseBelowStop: false, ties: [] } });
  const make = (briefs, cases, options = { draws: 50 }) => summaryOf({ briefs, cases, sessions: D }, options);

  it('a night no stock could be judged on is in no nightly figure', () => {
    const s = make([brief(D[0], 'KO', 'not_judged', { whyBy: 'adapter', why: 'insufficient_history' }), brief(D[1], 'KO', 'setup'), brief(D[2], 'KO'), brief(D[2], 'WMT', 'not_judged', { whyBy: 'splits', why: 'split_in_window', splits: [1, 0, 0] })], [kase(D[1], 'KO')]);
    expect(s.scope).toMatchObject({ nights: 6, judgedNights: 2, firstJudged: D[1], stockNights: 4 });
    expect(s.howOften.list['every stock'].all.perNight).toMatchObject({ n: 2, median: 0, p90: 1, max: 1 });
    expect(s.judgedANight).toMatchObject({ n: 2, median: 1 });
    expect(s.notJudged.onJudgedNights).toEqual({ stockNights: 3, notJudged: 1, share: 1 / 3, by: { 'splits: split_in_window': 1 } });
    expect(renderTables(s)).toContain('| stock-nights in all | 3 |  | 4 |  |');
    expect(s.notJudged.onEveryNight).toEqual({ stockNights: 4, notJudged: 2, share: 0.5, by: { 'adapter: insufficient_history': 1, 'splits: split_in_window': 1 } });
  });
  it('all, eligible and independent are three counts, and a breakout with no levels is in the first alone', () => {
    const cases = [
      kase(D[0], 'KO'), kase(D[1], 'KO', { independence: { counts: false, eligible: true } }),
      kase(D[1], 'WMT', { closeCheck: { passed: false, failed: ['under_1_to_1'], tie: { at: ['one_to_one'], agrees: false } }, independence: { counts: false, eligible: false }, stopBand: { side: 'below', tie: { at: ['band_min'], agrees: true } }, followed: false, notFollowedWhy: 'close_check' }),
      kase(D[2], 'WMT', { levels: null, levelsWhy: 'no_levels_rule_for_breakout', stopBand: null, closeCheck: { passed: null, failed: ['no_levels'], tie: null }, independence: { counts: false, eligible: false }, followed: false, notFollowedWhy: 'no_levels' }),
    ];
    const s = make(cases.map((c) => brief(c.signalSession, c.symbol, 'setup')), cases);
    const g = s.howOften.list['every stock'];
    expect([g.all.total, g.eligible.total, g.independent.total]).toEqual([4, 2, 1]);
    expect(s.stopBand.all).toEqual({ setups: 4, withStop: 3, noStop: 1, sides: { below: 1, inside: 2, above: 0 } });
    expect(s.stopBand.independent).toEqual({ setups: 1, withStop: 1, noStop: 0, sides: { below: 0, inside: 1, above: 0 } });
    expect(renderTables(s).split('\n')).toContain('| all | 3 | 1 (33.3%) | 2 (66.7%) | 0 (0.0%) | 1 |');
    expect(s.closeCheck).toEqual({ withLevels: 3, noLevels: { no_levels_rule_for_breakout: 1 }, passed: 2, failed: { under_1_to_1: 1 } });
    expect(s.ties.closeCheck).toEqual({ compared: 3, one_to_one: 1, floatingWouldDiffer: 1 });
    expect(s.ties.stopBand).toEqual({ compared: 3, band_min: 1, floatingWouldDiffer: 0 });
    expect(renderTables(s)).toContain('The check at the close: 2 of 3 with levels pass; the rest: reward under the risk: 1. Setups with no levels to check: a breakout alone: 1.');
  });
  it('the other equalities: a close at the 20-session high, an entry price at the target, and closes on a mark', () => {
    const levels = { close: 12, high: 12, target: 12 };
    const s = summaryOf({ sessions: D, marks: { target: { compared: 9, equal: 3 }, halfway: { compared: 8, equal: 2 } }, briefs: [D[0], D[1]].map((d) => brief(d, 'KO', 'setup')), cases: [
      kase(D[0], 'KO', { levels, followed: false, notFollowedWhy: 'fill_check', fillCheck: { session: D[1], result: 'failed', price: 12, failed: ['at_or_above_target'], tie: null } }),
      kase(D[1], 'KO', { levels: { ...levels, close: 11 } }),
    ] }, { draws: 50 });
    expect([s.ties.closeAtHigh, s.ties.fillAtTarget]).toEqual([{ compared: 2, equal: 1 }, { compared: 1, equal: 1 }]);
    const text = renderTables(s).split('\n');
    for (const line of [
      '| the signal close against the 20-session high, every setup with levels | 2 | 1 | — |', '| that entry price against the target | 1 | 1 | — |',
      '| each of those closes against the target, up to the first that reached it (it ends nothing) | 9 | 3 | — |', '| each of those closes against the halfway mark, up to the first that reached it (it ends nothing) | 8 | 2 | — |',
    ]) expect(text).toContain(line);
  });
  it('groups follow the night\'s own readings, and one that is withheld is "not known"', () => {
    const cases = [kase(D[0], 'KO'), kase(D[1], 'KO')];
    const s = make([brief(D[0], 'KO', 'setup', { rank: 33, tier: 'thin' }), brief(D[1], 'KO', 'setup', { rank: null, tier: null }), brief(D[1], 'WMT', 'nothing_yet', { rank: 67, sector: 'XLP' })], cases);
    expect(Object.keys(s.howOften.third)).toEqual(['highest third', 'lowest third', 'not known']);
    expect(s.howOften.tier['not known']).toMatchObject({ judged: 1, all: { total: 1, share: 1 } });
    expect(s.howOften.sector.XLP).toMatchObject({ judged: 1, all: { total: 0, share: 0 } });
    expect([0, 33, 34, 66, 67, 100].map(thirdOf)).toEqual(['lowest third', 'lowest third', 'middle third', 'middle third', 'highest third', 'highest third']);
  });
  it('a setup with no case, or a case with no setup, stops it', () => {
    expect(() => make([brief(D[0], 'KO', 'setup')], [])).toThrow(/no case/);
    expect(() => make([brief(D[0], 'KO')], [kase(D[0], 'KO')])).toThrow(/no row/);
  });
  it('endings: shares of the followed, holds by kind, broken and missing sales apart', () => {
    const cases = [
      kase(D[0], 'KO', stop(2, -1.5, -0.02)), kase(D[0], 'WMT', stop(4, -1.1, null)), kase(D[1], 'KO', { ...limit(0.5, 0.4, 0.03), independence: { counts: false, eligible: true } }),
      kase(D[1], 'WMT', limit(null, 0.9, null, { price: null, why: 'split' })), kase(D[2], 'KO', { ...PASSED, ending: { kind: 'broken', holdSessions: 3, why: 'gap', stopCloseOn: D[3], sale: null, dueClose: null, ties: [{ at: ['stop'], agrees: true }] } }),
      kase(D[2], 'WMT', { followed: false, notFollowedWhy: 'fill_check', fillCheck: { session: D[3], result: 'failed', price: 12, failed: ['at_or_above_target'], tie: { at: [], agrees: false } } }),
      kase(D[5], 'KO'), // 24 Aug: never an outcome
    ];
    const s = make([...cases.map((c) => brief(c.signalSession, c.symbol, 'setup')), brief(D[3], 'WMT')], cases); // 20 Aug: judged, and no setup
    const o = s.outcomes.all;
    expect([o.cases, o.followed, o.endings, o.notFollowed, o.fillCheckFailed]).toEqual([6, 5, { stop: 2, time_limit: 2, broken: 1 }, { fill_check: 1 }, { at_or_above_target: 1 }]);
    expect(o.holdSessions.stop).toMatchObject({ n: 2, median: 2, p90: 4 });
    expect(o.stopsBySession).toMatchObject({ 2: 1, 4: 1 });
    expect([o.brokenWhy, o.brokenAfterStopClose, o.timeLimitSaleMissing]).toEqual([{ gap: 1 }, 1, { split: 1 }]);
    expect(s.scope.ranges).toEqual({ blockSessions: 12, draws: 50, level: 0.9, outcomeNights: 4, mostEmptyDraws: expect.any(Number) });
    expect(s.scope.ranges.mostEmptyDraws).toBe(Math.max(...Object.values(s.outcomes).flatMap((x) => [...Object.values(x.values).flatMap((v) => Object.values(v.ranges)), ...Object.values(x.shares), x.stopHold]).flatMap((r) => [r.blocks?.empty ?? 0, r.stocks?.empty ?? 0])));
    expect(s.scope.ranges.mostEmptyDraws).toBeGreaterThan(0);
    expect(o.values.salePerRisk).toMatchObject({ n: 3, median: -1.1, min: -1.5, max: 0.5, aboveZero: 1 / 3 });
    expect(o.values.salePerRisk.mean).toBeCloseTo((-1.5 - 1.1 + 0.5) / 3, 12);
    expect(o.values.timeLimitPerRisk).toMatchObject({ n: 1, median: 0.5 }); // the due close never stands in for a sale that is missing
    expect(o.values.timeLimitDueClosePerRisk).toMatchObject({ n: 2, median: 0.4, max: 0.9 });
    // resampled over the four nights that may have an outcome, the one with no case included, and over the two stocks
    for (const r of [...Object.values(o.values.salePerRisk.ranges), o.shares.stop, o.stopHold]) expect([r.blocks.units, r.stocks.units]).toEqual([4, 2]);
    expect(o.values.saleAgainstFund).toMatchObject({ n: 2, min: -0.02, max: 0.03 });
    expect(o.without).toEqual({ sale: { risk: { split: 1 }, fund: { 'the fund: split': 1, 'the stock: split': 1 } }, dueClose: { risk: {}, fund: { 'the fund: gap': 1 } } });
    expect(s.outcomes.independent).toMatchObject({ cases: 5, followed: 4, endings: { stop: 2, time_limit: 1, broken: 1 } });
    expect(s.ties.stopTrigger).toEqual({ closes: 3 + 5 + 11 + 11 + 3, at: 1, floatingWouldDiffer: 0 });
    expect(s.ties.fillCheck).toEqual({ compared: 6, floatingWouldDiffer: 1 });
    expect(renderTables(s)).toContain('Every range is the middle 90% of 50 resamplings, and is descriptive: it tests nothing.');
    expect(renderTables(s)).toContain('The 4 signal nights are 0.3 blocks\' worth');
    const stepped = renderTables({ ...s, steps: { steps: [{ symbol: 'KO', on: '2026-06-01', factor: 0.8, judged: 21, setups: 4 }], judgedStockNights: 21, setups: 4, followedAcross: { all: 3, independent: 2, stopped: 1 } } });
    expect(stepped).toContain('| KO, 2026-06-01 | × 0.8 | 21 | 4 |');
    expect(stepped).toContain('21 judged stock-nights hold one in their window, 4 of them setups; 3 followed cases met one between the signal and the sale (2 independent; 1 ended by the stop).');
    // and the tables say it, each number in its own column
    const text = renderTables(s).split('\n');
    for (const line of [
      '| setups | 5 | 6 |', '| stopped | 2 (50.0%) | 2 (40.0%) |', '| ended by the time limit | 1 (25.0%) | 2 (40.0%) |', '| broken (no result) | 1 (25.0%) | 1 (20.0%) |', '| not followed, by the reason | failed the check at the entry price: 1 | failed the check at the entry price: 1 |', '| the check at the entry price failed, on | at or above the target: 1 | at or above the target: 1 |',
      '| broken, why | a session missing from the prices: 1 | a session missing from the prices: 1 |', '| broken after a close below the stop (its sale session broke) | 1 | 1 |',
      '| Independent | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |', '| time limits with no result at the sale, by why | a split: 1 | a split: 1 |',
      'Stopped and time-limit cases with no result in this table: at the sale, a split: 1; at the due close, none.', 'Stopped and time-limit cases with no result in this table: at the sale, the fund: a split: 1, the stock: a split: 1; at the due close, the fund: a session missing from the prices: 1.',
      '| **The whole list** | 8 | 7 | 87.5% | 2 [0–2] | 7 | 6 | 1 [0–2] |',
    ]) expect(text).toContain(line);
    expect(text.filter((l) => l.startsWith('| stops and time limits, at the sale | 3 | −1.10 |'))).toHaveLength(1); // all cases, per dollar at risk
    expect(text.filter((l) => l.startsWith('| time limits, at the sale | 1 | +3.00 |'))).toHaveLength(1); // against the fund, in percentage points
  });
  it('a result that rounds to nothing has no sign, and a case with nothing to divide by has no share', () => {
    const text = renderTables(make([brief(D[0], 'KO', 'setup')], [kase(D[0], 'KO', stop(2, -0.001, -0.00001))])).split('\n');
    expect(text.filter((l) => l.startsWith('| stops, at the sale | 1 | 0.00 | 0.00 to 0.00 |'))).toHaveLength(4); // risk and fund, independent and all
    const empty = renderTables(make([brief(D[0], 'KO', 'not_judged', { whyBy: 'adapter', why: 'missing_bar' })], []));
    expect(empty).not.toMatch(/NaN|Infinity|undefined/);
    expect(empty).toContain('| the price check: a session with no price | 0 | — | 1 | 100.00% |');
    expect(empty.split('\n').filter((l) => l.startsWith('| stops and time limits, at the sale | 0 | — | — | — | — |'))).toHaveLength(4); // risk and fund, independent and all
  });
  it('a followed case with no ending stops it', () => {
    expect(() => make([brief(D[0], 'KO', 'setup')], [kase(D[0], 'KO', PASSED)])).toThrow(/no ending/);
  });
  it('the gap to the card count, by cause', () => {
    const s = make([
      brief(D[0], 'KO', 'setup'), brief(D[0], 'WMT', 'setup', { card: { readable: false, verdict: 'unknown', why: 'gap_in_window' } }),
      brief(D[1], 'KO', 'not_judged', { whyBy: 'splits', why: 'split_in_window', splits: [1, 0, 0], verdict: 'valid', card: { readable: true, verdict: 'valid', why: null } }),
      brief(D[1], 'WMT', 'nothing_yet', { card: { readable: true, verdict: 'valid', why: null } }),
    ], [kase(D[0], 'KO'), kase(D[0], 'WMT')]);
    expect(s.cardCount).toMatchObject({ here: { stockNights: 4, readable: 3, valid: 3 }, setups: 2, both: 1, onlyCardCount: { 'judged here: regime': 1, 'splits: split_in_window': 1 }, onlyHere: { gap_in_window: 1 } });
    const text = renderTables(s).split('\n');
    for (const line of [
      '| its valid verdicts as recorded on 21 Dec | 45,356 |', '| the same method on this snapshot gives more or fewer | −45,353 |', '| its valid verdicts, here | 3 |',
      '| not a setup in the scan: judged here: not an uptrend | −1 |', '| not a setup in the scan: the split answers: a small split | −1 |', '| a setup in the scan and not valid there: gap in window | +1 |', '| **setups in the scan** | **2** |',
    ]) expect(text).toContain(line);
  });
  it('Phase 0\'s causes over the list: flagged and unknown splits, on purpose, and a date after the step', () => {
    const none = (symbol, more) => brief(D[0], symbol, 'not_judged', { verdict: 'valid', ...more });
    const s = make([
      brief(D[1], 'KO'), none('A', { whyBy: 'splits', why: 'split_unverified', splits: [0, 1, 0] }), none('B', { whyBy: 'splits', why: 'splits_unknown', splits: [0, 0, 2] }), none('C', { whyBy: 'splits', why: 'split_in_window', splits: [1, 0, 1] }),
      none('HON', { whyBy: 'not_trusted', why: 'not_trusted' }), none('ENHA', { whyBy: 'not_trusted', why: 'not_trusted', span: ['2026-10-26', '2026-10-29'], verdict: 'unknown' }),
    ], []);
    expect(s.causes).toEqual({ D4: { rows: 3, onIndicated: 1, onUnknown: 2 }, D5: { rows: 2, notTrusted: { HON: 1 }, exactSplit: 1 }, D6: { rows: 1, stocks: { ENHA: 1 } } });
    expect(renderTables(s)).toContain('D4: 3 stock-nights (a split with no ratio 1, an unknown answer 2). D5: 2 (a stored split 1; not trusted: HON: 1). D6: 1 (ENHA: 1). A stock-night may be under more than one, so they do not add up.');
    expect(renderTables(s)).toContain('| the list: a date on the "not trusted" list | 0 | 0.00% | 2 | 33.33% |');
  });
  it('a reading withheld is counted with why, on the nights that could be judged', () => {
    const s = make([brief(D[0], 'KO', 'not_judged', { withheld: { 'tf1/close': 'x' } }), brief(D[1], 'KO', 'nothing_yet', { withheld: { 'facts/swing14': 'too_few_sessions' } }), brief(D[1], 'WMT')], []);
    expect(s.readings).toEqual({ 'facts/swing14': { held: 1, none: 1, by: { too_few_sessions: 1 } } });
  });
});

describe('price steps with no stored split', () => {
  const doc = (closes, splits = {}) => ({ bars: Object.fromEntries(closes.map(([d, close, adjustedClose]) => [d, { close, adjustedClose }])), splits });
  it('a step is the vendor\'s ratio moving by more than a tenth in a day, up or down, with no stored split on it', () => {
    expect(stepsOf(doc([['2026-09-30', 100, 80], ['2026-10-01', 80, 80], ['2026-10-02', 81, 81]]))).toEqual([{ on: '2026-10-01', factor: 0.8 }]);
    expect(stepsOf(doc([['2026-09-30', 10, 12], ['2026-10-01', 12, 12]]))).toEqual([{ on: '2026-10-01', factor: 1.2 }]);
    expect(stepsOf(doc([['2026-09-30', 100, 80], ['2026-10-01', 80, 80]], { '2026-10-01': { ratio: 1.25 } }))).toEqual([]);
    expect(stepsOf(doc([['2026-09-30', 100, 90], ['2026-10-01', 90, 90]]))).toEqual([]); // exactly a tenth, as the evaluator's own check
    expect(1 - 9.27 / 10.3 > 0.1).toBe(true); // where plain arithmetic would say a step
    expect(stepsOf(doc([['2026-09-30', 10.3, 9.27], ['2026-10-01', 9.27, 9.27]]))).toEqual([]);
    expect(stepsOf(doc([['2026-09-30', 100, null], ['2026-10-01', 80, 80]]))).toEqual([]);
    expect(stepsOf({})).toEqual([]);
  });
  it('after the last price an outcome may use a step is a day and no size', () => {
    const steps = (on) => { const i = SESSIONS.indexOf(on); return stepReachOf({ bars: new Map([['KO', doc([[SESSIONS[i - 1], 100, 80], [on, 80, 80]])]]), briefs: [], cases: [], sessions: SESSIONS }).steps; };
    expect(steps(OUTCOME_LAST_BAR)).toEqual([{ symbol: 'KO', on: OUTCOME_LAST_BAR, factor: 0.8, judged: 0, setups: 0 }]);
    expect(steps('2026-09-09')).toEqual([{ symbol: 'KO', on: '2026-09-09', factor: null, judged: 0, setups: 0 }]);
  });
  it('reaches the judged rows whose window holds it, not as its oldest day, and the outcomes it came upon', () => {
    const on = SESSIONS.indexOf('2026-06-01');
    const bars = new Map([['KO', doc([[SESSIONS[on - 1], 100, 80], [SESSIONS[on], 80, 80]])], ['WMT', doc([[SESSIONS[on - 1], 100, 100], [SESSIONS[on], 80, 80]])], ['XOM', doc([[SESSIONS[on + 1], 100, 50], [SESSIONS[on + 2], 50, 50]])]]);
    const brief = (i, symbol, answer) => ({ session: SESSIONS[i], symbol, answer });
    const briefs = [brief(on - 1, 'KO', 'setup'), brief(on, 'KO', 'setup'), brief(on + 53, 'KO', 'nothing_yet'), brief(on + 54, 'KO', 'setup'), brief(on + 1, 'KO', 'not_judged'), brief(on, 'WMT', 'setup'), brief(on + 1, 'XOM', 'setup'), brief(on + 2, 'XOM', 'setup')];
    const kase = (from, to, kind, counts) => ({ symbol: 'KO', signalSession: SESSIONS[from], independence: { counts }, ending: { kind, session: SESSIONS[to - 1], sale: { session: SESSIONS[to] } } });
    const cases = [kase(on - 3, on, 'stop', true), kase(on - 1, on + 5, 'time_limit', false), kase(on, on + 5, 'stop', true), kase(on - 9, on - 1, 'stop', true), { symbol: 'KO', signalSession: SESSIONS[on - 1], ending: null }];
    expect(stepReachOf({ bars, briefs, cases, sessions: SESSIONS })).toEqual({ steps: [{ symbol: 'KO', on: '2026-06-01', factor: 0.8, judged: 2, setups: 1 }, { symbol: 'XOM', on: SESSIONS[on + 2], factor: 0.5, judged: 1, setups: 1 }], judgedStockNights: 3, setups: 2, followedAcross: { all: 2, independent: 1, stopped: 1 } });
  });
});

describe('closes exactly on a mark', () => {
  const D = ['2026-07-01', '2026-07-02', '2026-07-06', '2026-07-07'];
  const histories = new Map([['KO', { byDate: new Map([['2026-06-30', { close: 12 }], ...D.map((d, i) => [d, { close: [10.4, 11, 12, 12][i] }])]) }]]);
  const kase = (ending) => ({ symbol: 'KO', entrySession: D[0], levels: { target: 12 }, fillCheck: { price: 10 }, ending });
  it('each close is compared up to the first that reached the mark, and only while the case was open', () => {
    const run = (ending) => marksOf({ cases: [kase(ending), kase(null)], histories });
    expect(run({ kind: 'time_limit', session: D[3], halfwayCloseOn: D[1], targetCloseOn: D[2] })).toEqual({ target: { compared: 3, equal: 1 }, halfway: { compared: 2, equal: 1 } });
    expect(run({ kind: 'stop', session: D[1], stopCloseOn: D[1], halfwayCloseOn: D[1], targetCloseOn: null })).toEqual({ target: { compared: 2, equal: 0 }, halfway: { compared: 2, equal: 1 } });
    expect(run({ kind: 'broken', session: D[1], stopCloseOn: null, halfwayCloseOn: null, targetCloseOn: null })).toEqual({ target: { compared: 1, equal: 0 }, halfway: { compared: 1, equal: 0 } });
    expect(run({ kind: 'broken', session: D[2], stopCloseOn: D[1], halfwayCloseOn: D[1], targetCloseOn: null })).toEqual({ target: { compared: 2, equal: 0 }, halfway: { compared: 2, equal: 1 } });
  });
});

describe('a brief is its row, smaller', () => {
  it('names the splits, the span and the readings withheld', () => {
    const readings = { 'facts/liquidity_tier': { value: 'deep' }, 'facts/swing_rank': { value: null, why: 'gap_in_window' } };
    const row = { session: 'd', symbol: 's', sectorId: 'XLK', answer: 'not_judged', why: 'not_trusted', whyBy: 'not_trusted', failed: null, patternsSatisfied: [], entry: { verdict: 'valid', reason: null }, readings, whyDetail: { from: '2026-10-26', to: '2026-10-29' } };
    expect(briefOf(row, 'card')).toMatchObject({ tier: 'deep', rank: null, withheld: { 'facts/swing_rank': 'gap_in_window' }, span: ['2026-10-26', '2026-10-29'], splits: null, card: 'card' });
    expect(briefOf({ ...row, whyDetail: { from: 'x', to: 'x' } }).span).toBe(null);
    expect(briefOf({ ...row, whyBy: 'splits', whyDetail: { exact: [1], indicated: [], unknown: [1, 2] } }).splits).toEqual([1, 0, 2]);
  });
});

describe('spreads and ranges', () => {
  it('percentiles are nearest-rank, and the middle is a value that happened', () => {
    expect(spreadOf([4, 1, 3, 2])).toEqual({ n: 4, median: 2, p10: 1, p90: 4, mean: 2.5, min: 1, max: 4 });
    expect(percentileOf(Array.from({ length: 189 }, (_, i) => i + 1), 0.1)).toBe(19);
    expect(spreadOf([])).toEqual({ n: 0, median: null, p10: null, p90: null, mean: null, min: null, max: null });
    expect(spreadOf([10, 9, 100]).median).toBe(10); // sorted as numbers
  });
  it('a block is 12 sessions in a row, laid until there are at least as many sessions as there were', () => {
    expect(BLOCK_SESSIONS).toBe(12);
    const starts = [11, 40, 4, 20]; // sessions 0 to 11; 29 and the eleven past the end; the first five; 9 to 20
    let i = 0;
    const asked = [];
    const times = drawBlocks(30, (n) => { asked.push(n); return starts[i++]; });
    expect(asked).toEqual([41, 41, 41, 41]); // a block may begin on any of the 11 days before session 0, to session 29
    expect([...times]).toEqual([...Array(5).fill(2), ...Array(4).fill(1), ...Array(3).fill(2), ...Array(9).fill(1), ...Array(8).fill(0), 1]);
    // one short of thirty is not thirty: 12, 12 and 5 are laid, and a fourth block is drawn
    const short = [11, 23, 4, 40];
    let k = 0;
    expect(drawBlocks(30, () => short[k++]).reduce((a, b) => a + b, 0)).toBe(30);
    expect(k).toBe(4);
    expect([...drawWhole(3, () => 1)]).toEqual([0, 3, 0]);
  });
  it('the same seed gives the same range; a constant has no width; sessions with no value count as sessions', () => {
    const items = Array.from({ length: 40 }, (_, k) => ({ unit: k % 20, value: Math.sin(k) }));
    const a = rangeOf({ items, units: 25, stat: 'mean', by: 'blocks' }, { draws: 500 });
    expect(rangeOf({ items, units: 25, stat: 'mean', by: 'blocks' }, { draws: 500 })).toEqual(a);
    expect(a.lo).toBeLessThan(a.hi);
    expect(a.units).toBe(25);
    expect(rangeOf({ items: items.map((x) => ({ ...x, value: 2 })), units: 25, stat: 'median', by: 'stocks' }, { draws: 100 })).toEqual({ lo: 2, hi: 2, units: 25, empty: 0 });
    expect(rangeOf({ items: [], units: 5, stat: 'mean', by: 'blocks' })).toBe(null);
    expect(rangeOf({ items: [{ unit: 0, value: 1 }], units: 40, stat: 'mean', by: 'blocks' }, { draws: 200 }).empty).toBeGreaterThan(0);
  });
  it('every session is as likely to be drawn as any other, the first and the last included', () => {
    const total = new Float64Array(105);
    let at = 0;
    const pick = (n) => { at += 1; return Math.floor(((at * 0.6180339887498949) % 1) * n); };
    for (let k = 0; k < 20_000; k += 1) drawBlocks(105, pick).forEach((t, u) => { total[u] += t; });
    const mean = total.reduce((a, b) => a + b, 0) / 105;
    for (const t of total) expect(Math.abs(t / mean - 1)).toBeLessThan(0.02);
  });
  it('blocks keep neighbours together: over a run of like nights their range is wider than one of nights drawn alone', () => {
    const items = Array.from({ length: 96 }, (_, k) => ({ unit: k, value: Math.floor(k / 12) % 2 }));
    const [blocks, alone] = ['blocks', 'stocks'].map((by) => rangeOf({ items, units: 96, stat: 'mean', by }, { draws: 2000 }));
    expect(blocks.hi - blocks.lo).toBeGreaterThan(1.3 * (alone.hi - alone.lo));
  });
  it('the weighted mean and median are those of the drawn list, written out', () => {
    // two sessions of 24, drawn as whole blocks of 12: a draw is one of 13 starts, so the ends are known
    const items = [{ unit: 0, value: 1 }, { unit: 0, value: 5 }, { unit: 23, value: 9 }];
    const r = rangeOf({ items, units: 24, stat: 'median', by: 'blocks' }, { draws: 4000 });
    expect([r.lo, r.hi]).toEqual([1, 9]); // {1, 5} has the median 1, {9} has 9
    const m = rangeOf({ items, units: 24, stat: 'mean', by: 'blocks' }, { draws: 4000 });
    expect([m.lo, m.hi]).toEqual([3, 9]);
  });
});

// ── The parity count ────────────────────────────────────────────────────────────────────────────────────────────

describe('the parity count: each cause, planted alone', () => {
  const NIGHT = '2026-12-10';
  const at = {};
  const setUp = async (change) => {
    const { file } = await snapshotOf(marketOf({ stocks: EIGHT, change }));
    const db = openSnapshot(file);
    return { nights: await readNightAnswers(db, SESSIONS), histories: await readHistories(db, EIGHT, SESSIONS) };
  };
  beforeAll(async () => { Object.assign(at, await setUp()); });
  const compared = (symbol, edit = null, world = at, session = NIGHT) => compareOne({ session, symbol, record: recordOf({ session, symbol, history: at.histories.get(symbol), nights: at.nights, edit }), history: world.histories.get(symbol), nights: world.nights });
  const none = { D1: false, D2: false, D3: false, D4: false, D5: false, D6: false };

  it('the same bars by both paths: the same to the last number, and no cause', () => {
    for (const s of ['AAPL', 'KO', 'NVDA']) expect(compared(s), s).toMatchObject({ held: true, parting: 'same', causes: none, unexplained: false, replays: true, daysApart: 0, barsDiffer: [] });
  });
  it('D1: a bar that was revised, by field; an open moves nothing the rule reads', () => {
    expect(compared('KO', (e) => { e.bars[2].volume += 1000; })).toMatchObject({ parting: 'numbers', causes: { ...none, D1: true }, barsDiffer: [['volume']], unexplained: false });
    expect(compared('KO', (e) => { e.bars[2].open += 1; })).toMatchObject({ parting: 'same', causes: none, barsDiffer: [['open']] });
    expect(compared('KO', (e) => { e.bars[0].close *= 1.4; e.bars[0].high *= 1.4; }).parting).not.toBe('same');
  });
  it('D2: a day one source lacks', async () => {
    const gap = await setUp((d) => { delete d.get('dailyBars/KO_2026').bars['2026-12-01']; });
    expect(compared('KO', null, gap)).toMatchObject({ parting: 'verdict', refusal: { ours: 'missing_bar', theirs: null }, causes: { ...none, D2: true }, unexplained: false });
  });
  it('D3: a special dividend that tripped the 228\'s check alone', () => {
    const refused = (e) => { for (const k of ['bars', 'adjustment', 'dropped', 'droppedAfterToday']) delete e[k]; Object.assign(e, { ok: false, reason: 'basis_discontinuity', detail: {}, expected: NIGHT }); };
    expect(compared('KO', refused)).toMatchObject({ parting: 'verdict', refusal: { ours: null, theirs: 'basis_discontinuity' }, causes: { ...none, D3: true }, unexplained: false });
  });
  it('D4: an unknown answer leaves the scan\'s split check silent, and its gate says so', async () => {
    const unknown = await setUp((d) => { d.get('dailyBarNights/2026-12-01').splits.scan.unknown.push('KO'); });
    const got = compared('KO', null, unknown);
    expect(got).toMatchObject({ answer: 'not_judged', why: 'splits_unknown', causes: { ...none, D4: true }, unexplained: false });
    expect(got.parting).toBe('same'); // the evaluator still judged both alike: this is why the gate is needed
  });
  it('D4: an unknown answer on the window\'s oldest session alone silences the check, and the row is judged all the same', async () => {
    const oldest = SESSIONS[SESSIONS.indexOf(NIGHT) - 54];
    const world = await setUp((d) => { d.get(`dailyBarNights/${oldest}`).splits.scan.unknown.push('KO'); });
    const one = compared('KO', null, world);
    expect(one).toMatchObject({ whyBy: null, causes: { ...none, D4: true }, unexplained: false });
    expect(one.answer).not.toBe('not_judged');
  });
  it('D5: a small stored split in the window on purpose, though the evaluator judged; a large one is refused by the check itself', async () => {
    const split = async (ratio) => setUp((d) => { d.get('dailyBars/KO_2026').splits['2026-12-01'] = { date: '2026-12-01', ratio, split: 'made up' }; });
    expect(compared('KO', null, await split(1.05))).toMatchObject({ answer: 'not_judged', why: 'split_in_window', causes: { ...none, D5: true } });
    expect(compared('KO', null, await split(2))).toMatchObject({ answer: 'not_judged', whyBy: 'adapter', refusal: { ours: 'basis_discontinuity', theirs: null }, causes: none, parting: 'verdict', unexplained: true });
  });
  it('a record is read whatever order its fields come back in', () => {
    const record = recordOf({ session: NIGHT, symbol: 'KO', history: at.histories.get('KO'), nights: at.nights });
    const other = (v) => (Array.isArray(v) ? v.map(other) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.keys(v).reverse().map((k) => [k, other(v[k])])) : v);
    expect(JSON.stringify(record)).toBe(JSON.stringify(asStored(record)));
    expect(JSON.stringify(other(record))).not.toBe(JSON.stringify(record));
    for (const r of [record, other(record)]) expect(compareOne({ session: NIGHT, symbol: 'KO', record: r, history: at.histories.get('KO'), nights: at.nights })).toMatchObject({ parting: 'same', replays: true, unexplained: false });
  });
  it('a cause explains a difference only when it can make one: a false verdict beside a revised volume or an unknown answer is named', async () => {
    const unknown = await setUp((d) => { d.get('dailyBarNights/2026-12-01').splits.scan.unknown.push('KO'); });
    const forge = (edit, world) => {
      const record = recordOf({ session: NIGHT, symbol: 'KO', history: at.histories.get('KO'), nights: at.nights, edit });
      record.entry = { ...record.entry, verdict: 'valid', reason: 'forged' };
      return compareOne({ session: NIGHT, symbol: 'KO', record, history: world.histories.get('KO'), nights: world.nights });
    };
    expect(forge((e) => { e.bars[40].volume += 1; }, at)).toMatchObject({ parting: 'verdict', causes: { ...none, D1: true }, replays: false, unexplained: true });
    expect(forge(null, unknown)).toMatchObject({ parting: 'verdict', causes: { ...none, D4: true }, replays: false, unexplained: true });
    // the record refused for a reason no cause can make, and it does give its own answer again: an unknown answer here is no excuse
    const refused = recordOf({ session: NIGHT, symbol: 'KO', history: at.histories.get('KO'), nights: at.nights, edit: (e) => { e.ok = false; e.reason = 'unordered_bars'; } });
    expect(compareOne({ session: NIGHT, symbol: 'KO', record: refused, history: unknown.histories.get('KO'), nights: unknown.nights })).toMatchObject({ parting: 'verdict', causes: { ...none, D4: true }, replays: true, unexplained: true });
  });
  it('a record without its entry is counted apart, and stops nothing', () => {
    const record = { ...recordOf({ session: NIGHT, symbol: 'KO', history: at.histories.get('KO'), nights: at.nights }), entry: null };
    const one = compareOne({ session: NIGHT, symbol: 'KO', record, history: at.histories.get('KO'), nights: at.nights });
    expect(parityOf([one, compared('AAPL')])).toMatchObject({ stockNights: 2, recordsHeld: 1, recordsMissing: 0, recordsUnreadable: 1, parting: { same: 1 } });
  });
  it('D5: the "not trusted" list on purpose, and the record is judged all the same', () => {
    expect(compared('HON', null, at, '2026-08-03')).toMatchObject({ answer: 'not_judged', whyBy: 'not_trusted', parting: 'same', causes: { ...none, D5: true }, unexplained: false });
  });
  it('D6 is looked for by the span, and no game stock has one', async () => {
    const { file } = await snapshotOf(marketOf({ stocks: ['ENHA'] }));
    const db = openSnapshot(file);
    const world = { nights: await readNightAnswers(db, SESSIONS), histories: await readHistories(db, ['ENHA'], SESSIONS) };
    const record = recordOf({ session: NIGHT, symbol: 'ENHA', history: world.histories.get('ENHA'), nights: world.nights });
    expect(compareOne({ session: NIGHT, symbol: 'ENHA', record, history: world.histories.get('ENHA'), nights: world.nights }).causes).toEqual({ ...none, D5: true, D6: true });
    expect(['ENHA', 'MSGK', 'CBSH'].filter((s) => GAME_STOCKS.includes(s))).toEqual([]);
    expect(['CMCSA', 'HON', 'SPGI'].every((s) => GAME_STOCKS.includes(s))).toBe(true);
  });
  it('a difference with none of the causes is named, never dropped; a record that is not there is counted; another\'s record stops it', () => {
    const record = recordOf({ session: NIGHT, symbol: 'KO', history: at.histories.get('KO'), nights: at.nights });
    const twisted = { ...record, entry: { ...record.entry, verdict: 'valid', reason: 'made_up' } };
    const odd = compareOne({ session: NIGHT, symbol: 'KO', record: twisted, history: at.histories.get('KO'), nights: at.nights });
    expect(odd).toMatchObject({ parting: 'verdict', unexplained: true, replays: false });
    const absent = compareOne({ session: NIGHT, symbol: 'KO', record: null, history: at.histories.get('KO'), nights: at.nights });
    expect(absent.held).toBe(false);
    const p = parityOf([odd, absent, compared('AAPL'), compared('HON', null, at, '2026-08-03')]);
    expect(p).toMatchObject({ stockNights: 4, recordsHeld: 3, recordsMissing: 1, recordsReplayed: 2, parting: { same: 2, verdict: 1 }, onPurpose: { HON: 1 } });
    expect(p.unexplained).toEqual([{ session: NIGHT, symbol: 'KO', parting: 'verdict', refusal: { ours: null, theirs: null } }]);
    expect(p.causes.D5).toEqual({ stockNights: 1, verdictApart: 0 });
    expect(p.byNight[NIGHT]).toEqual({ held: 2, same: 1, numbers: 0, checks: 0, verdict: 1, D5: 0 });
    expect(() => compareOne({ session: NIGHT, symbol: 'WMT', record, history: at.histories.get('WMT'), nights: at.nights })).toThrow(/another's/);
  });
  it('partings are ranked: a verdict before a check, a check before a number', () => {
    const e = { verdict: 'valid', reason: null, pattern: 'p', patternsSatisfied: ['p'], checks: [{ id: 'a', lhs: 1, rhs: 2, result: true }], factsUsed: { C: { value: 1, source: 'x' } } };
    expect(partingOf(e, { ...e, factsUsed: { C: { value: 1, source: 'y' } } })).toBe('same'); // where a bar came from is not what was said
    expect(partingOf(e, { ...e, factsUsed: { C: { value: 2 } } })).toBe('numbers');
    expect(partingOf(e, { ...e, checks: [{ ...e.checks[0], result: false }] })).toBe('checks');
    for (const x of [{ verdict: 'invalid' }, { reason: 'r' }, { pattern: 'q' }, { patternsSatisfied: ['p', 'q'] }]) expect(partingOf(e, { ...e, ...x })).toBe('verdict');
  });
  it('the whole count, from two files', async () => {
    const sessions = [NIGHT, '2026-12-11'];
    const docs = marketOf({ stocks: EIGHT });
    const { file: snapshot } = await snapshotOf(docs);
    const records = await recordsOf({ docs, sessions, stocks: EIGHT, absent: (d, s) => s === 'WMT' && d === NIGHT, edit: (e, _d, s) => { if (s === 'KO') e.bars[3].volume += 5; } });
    const { file } = await snapshotOf(records, { kind: 'parity', plan: PARITY_PLAN });
    const p = await parityCount({ snapshot, records: file, nightSessions: SESSIONS, sessions, stocks: EIGHT });
    expect(p).toMatchObject({ stockNights: 16, recordsHeld: 15, recordsMissing: 1, recordsReplayed: 15, parting: { same: 13, numbers: 2, checks: 0, verdict: 0 }, unexplained: [], causes: { D1: { stockNights: 2, verdictApart: 0 } } });
    const text = parityTables(p);
    expect(text).toContain('| the evaluator said the same, to the last number | 13 |');
    expect(text).toContain('Bars compared: 825; different: 2 (volume: 2).');
    expect(text).not.toMatch(/undefined|NaN|\[object|null/);
    await expect(parityCount({ snapshot, records: file, nightSessions: SESSIONS, sessions: ['2026-12-14'], stocks: EIGHT })).rejects.toThrow(/was not asked for/);
  });
});

describe('the offline run\'s command', () => {
  it('takes only its own arguments', () => {
    expect(runArgs([])).toMatchObject({ ok: true, processes: 8, computedAt: null, again: false });
    expect(runArgs(['--again'])).toMatchObject({ ok: true, again: true });
    for (const more of ['--processes=2', `--computed-at=${AT}`]) expect(runArgs(['--again', more]).ok, more).toBe(false);
    expect(runArgs(['--processes=3', `--computed-at=${AT}`, '--in=x'])).toMatchObject({ processes: 3, computedAt: AT });
    for (const bad of ['--processes=0', '--processes=17', '--processes=x', '--computed-at=today', '--computed-at=2026-12-22', '--go', 'x']) expect(runArgs([bad]).ok, bad).toBe(false);
  });
  it('the command measures every session and stock of the scope, and compares the 228 on theirs', () => {
    expect(readFileSync(path.join(HERE, 'run.mjs'), 'utf8')).toContain('scope: { nightSessions: SESSIONS, sessions: SESSIONS, stocks: STOCKS, paritySessions: PARITY_SESSIONS, parityStocks: GAME_STOCKS },');
  });
  it('the plan\'s own file only: one document missing from any collection, one too many, or the other kind is not it', () => {
    const all = () => new Set(SNAPSHOT_PLAN.flatMap((p) => p.ids.map((id) => `${p.collection}/${id}`)));
    const kind = { kind: 'snapshot' };
    expect(isThePlans(kind, all())).toBe(true);
    for (const p of SNAPSHOT_PLAN) {
      const less = all();
      less.delete(`${p.collection}/${p.ids.at(-1)}`);
      expect(isThePlans(kind, less), p.collection).toBe(false);
      expect(isThePlans(kind, less.add(`${p.collection}/another`)), p.collection).toBe(false); // as many, and not the same
    }
    expect(isThePlans(kind, all().add('dailyBars/KO_2025'))).toBe(false);
    expect(isThePlans({ kind: 'parity' }, all())).toBe(false);
  });
  it('stops with no snapshot, with one that is not the plan\'s, and beside a finished run', async () => {
    const said = [];
    const run = (dir) => runMain({ argv: [`--in=${dir}`], now, say: (l) => said.push(l) });
    expect(await run(folder())).toBe(2);
    expect(said.at(-1)).toContain('the read has not been made');
    const dir = mkdtempSync(path.join(root, 'small-'));
    const small = await snapshotOf(marketOf({ stocks: ['KO'] }));
    writeFileSync(path.join(dir, FILES.snapshot), readFileSync(small.file));
    expect(await run(dir)).toBe(2);
    expect(said.at(-1)).toContain('not the plan');
    expect(existsSync(path.join(dir, 'run'))).toBe(false);
    expect(await runMain({ argv: [`--in=${dir}`, '--again'], now, say: (l) => said.push(l) })).toBe(2);
    expect(said.at(-1)).toContain('there is no finished run');
    mkdirSync(path.join(dir, 'run'));
    expect(await run(dir)).toBe(2);
    expect(said.at(-1)).toContain('is there already, and is never written over');
  });
  it('rows, counts, tables and the parity count, end to end; a parity read that broke off is said, and --again counts it from the same rows', async () => {
    const NIGHT = '2026-12-10';
    const stocks = ['AAPL', 'COST', 'KO'];
    const sessions = SESSIONS.filter((d) => d >= '2026-08-03' && d <= '2026-08-28');
    const docs = marketOf({ stocks, change: (d) => { d.get('dailyBars/COST_2026').splits['2026-08-18'] = { date: '2026-08-18', ratio: 1.05, split: '21/20', source: 'made-up' }; } });
    const { file: snapshot } = await snapshotOf(docs);
    const { file: finished } = await snapshotOf(await recordsOf({ docs, sessions: [NIGHT], stocks }), { kind: 'parity', plan: PARITY_PLAN });
    const dir = mkdtempSync(path.join(root, 'whole-'));
    const [records, out] = [path.join(dir, FILES.parity), path.join(dir, 'run')];
    const at = (name) => readFileSync(path.join(out, name), 'utf8');
    const said = [];
    const a = { snapshot, records, out, computedAt: AT, processes: 1, timed: (l) => said.push(l), scope: { nightSessions: SESSIONS, sessions, stocks, paritySessions: [NIGHT], parityStocks: stocks } };
    writeFileSync(`${records}.partial`, '');
    const first = await measure(a);
    expect(first.rows).toBe(sessions.length * 3);
    expect(said.at(-1)).toMatch(/^NO PARITY COUNT: .*its read broke off/);
    expect(existsSync(path.join(out, 'parity.json'))).toBe(false);
    const before = [OUTPUT.rows, OUTPUT.cases, OUTPUT.manifest, 'summary.json', 'tables.md'].map(at);
    const { read, manifest, summary } = JSON.parse(at('summary.json'));
    expect(read).toMatchObject({ project: 'made-up', documents: planOf(docs, SNAPSHOT_PLAN).reduce((n, p) => n + p.ids.length, 0), refusedAfterTheLastNight: { bars: 0, splits: 0 } });
    expect(manifest).toEqual(first.manifest);
    expect(summary.ties.marks).toEqual(manifest.marks);
    expect(summary.steps).toEqual({ steps: [], judgedStockNights: 0, setups: 0, followedAcross: { all: 0, independent: 0, stopped: 0 } });

    writeFileSync(records, readFileSync(finished));
    const second = await measure({ ...a, again: true, computedAt: '2027-01-01T00:00:00.000Z' });
    expect(second).toEqual(first);
    expect([OUTPUT.rows, OUTPUT.cases, OUTPUT.manifest, 'summary.json', 'tables.md'].map(at)).toEqual(before);
    expect(JSON.parse(at('parity.json')).parity).toMatchObject({ stockNights: 3, recordsHeld: 3, parting: { same: 3 } });
    expect(at('parity.md')).toContain('| records compared | 3 |');
    await expect(measure(a)).rejects.toThrow(/EEXIST/);
    // the records gone again: no earlier count is left to read as this one's; and a file changed since the run stops it
    rmSync(records);
    await measure({ ...a, again: true });
    expect(['parity.json', 'parity.md'].map((name) => existsSync(path.join(out, name)))).toEqual([false, false]);
    for (const [name, k] of [[OUTPUT.cases, 'cases'], [OUTPUT.briefs, 'briefs'], [OUTPUT.rows, 'rows']]) {
      const whole = at(name);
      writeFileSync(path.join(out, name), whole.replace('2026-08', '2026-07'));
      await expect(measure({ ...a, again: true })).rejects.toThrow(`${k} is not the file the run wrote`);
      writeFileSync(path.join(out, name), whole);
    }
  });
});

it('the made-up market is the same each time, and prices are positive', () => {
  expect(barsOf(3, SESSIONS)).toEqual(barsOf(3, SESSIONS));
  expect(Object.values(barsOf(3, SESSIONS)).every((b) => b.low > 0 && b.low <= Math.min(b.open, b.close) && b.high >= Math.max(b.open, b.close))).toBe(true);
  expect(STOCKS).toEqual(expect.arrayContaining([...EIGHT, ...TWELVE]));
});
