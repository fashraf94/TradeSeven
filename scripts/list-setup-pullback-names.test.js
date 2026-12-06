// scripts/list-setup-pullback-names.test.js
//
// The chart's read, PB-1 (build prompt of 5 Dec 2026): READ-ONLY BY CONSTRUCTION (its imports, its reader's one member, a
// write-verb grep over its own text), every read field-masked, and the filter on records the store's own acquisition
// wrote (api/_utils/setupRead/__fixtures__/readRecords.js, api/_utils/setupMenuLabels/__fixtures__/menuSnapshots.js),
// read back through the mask: the names are exactly the records the Levels card shows on (levelsApply over the route's
// projection), and the text carries tickers and counts only — no price, no document id. Never run against production.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as PB from './list-setup-pullback-names.mjs';
import { listMain, listPullbackNames, parseArgs, renderText, restrictedReader, RECORD_FIELDS } from './list-setup-pullback-names.mjs';
import { recordFor, pullbackRows, extendedRows, zeroVolumeRows, noAdjustmentRows, splitRows } from '../api/_utils/setupRead/__fixtures__/readRecords.js';
import { breakoutRows } from '../api/_utils/setupMenuLabels/__fixtures__/menuSnapshots.js';
import { projectSetupRecord } from '../api/_utils/setupRead/projection.js';
import { snapshotIdOf } from '../api/_utils/setupEvidence/key.js';
import { describeRuleSet } from '../api/_utils/setupEvaluator/thresholds.js';
import { levelsApply } from '../src/components/Research/ChartRead/setupLevels.js';

const SRC = readFileSync(fileURLToPath(new URL('./list-setup-pullback-names.mjs', import.meta.url)), 'utf8');
const S = '2026-11-16';
const AT = '2026-11-16T22:31:05.000Z';
const NOW = Date.parse('2026-11-17T14:00:00.000Z');
const path = (symbol) => `setupEvidence/${snapshotIdOf({ session: S, symbol, ruleSet: describeRuleSet() })}`;

/** A stored document as a field-masked read returns it: only the masked paths. */
const masked = (doc, fields) => {
  const out = {};
  for (const f of fields) {
    const parts = f.split('.');
    let v = doc;
    for (const p of parts) v = v == null ? undefined : v[p];
    if (v === undefined) continue;
    let at = out;
    for (const p of parts.slice(0, -1)) at = (at[p] ??= {});
    at[parts.at(-1)] = structuredClone(v);
  }
  return out;
};
function fakeReader(docs, { fail = false } = {}) {
  const calls = [];
  return {
    calls,
    getAll: async (ps, fields) => {
      calls.push([ps.length, fields]);
      if (fail) throw Object.assign(new Error('down'), { code: 14 });
      return ps.map((p) => (docs[p] ? { exists: true, data: masked(docs[p], fields) } : { exists: false, data: null }));
    },
  };
}

// Sentinel tickers (no real one), each with a record the store's own acquisition wrote for the session.
const FIXTURE = [
  ['ZQXA', pullbackRows, 'valid · pullback_resume'],
  ['ZQXB', noAdjustmentRows, 'valid · pullback_resume, no adjusted close'],
  ['ZQXC', extendedRows, 'invalid(extended) · pullback_resume satisfied'],
  ['ZQXD', breakoutRows, 'valid · breakout only'],
  ['ZQXE', zeroVolumeRows, 'unknown(missing_fact)'],
  ['ZQXG', splitRows, 'refused(basis_discontinuity)'],
];
const SYMBOLS = ['ZQXA', 'ZQXB', 'ZQXC', 'ZQXD', 'ZQXE', 'ZQXF', 'ZQXG', 'ZQXH', 'ZQXI', 'ZQXJ', 'ZQXK'];
async function seeded() {
  const docs = {};
  const records = {};
  for (const [symbol, rows] of FIXTURE) {
    const { id, record } = await recordFor({ session: S, symbol, fetchedAt: AT, rows: rows(S) });
    expect(`setupEvidence/${id}`).toBe(path(symbol));
    docs[path(symbol)] = record;
    records[symbol] = record;
  }
  docs[path('ZQXF')] = records.ZQXA; // ZQXA's record under ZQXF's id: a key that is not the id's
  // ZQXA's valid record, each with one thing this list does not read as the record asked for
  const as = (symbol, over) => ({ ...structuredClone(records.ZQXA), ...over, key: { ...records.ZQXA.key, symbol, ...(over.key || {}) } });
  docs[path('ZQXI')] = as('ZQXI', { schemaVersion: 2 }); // another schema
  docs[path('ZQXJ')] = as('ZQXJ', { key: { session: '2026-11-13' } }); // another session's record
  docs[path('ZQXK')] = as('ZQXK', { status: 'pending' }); // a status the store never writes
  return { docs, records }; // ZQXH: no record
}

describe('read-only by construction', () => {
  it("imports only the store's pure key and session modules, the rule set, the ranked list, the sweep's constants and the card's test", () => {
    const imports = [...SRC.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(imports).toEqual([
      'node:url',
      '../api/_utils/setupEvidence/key.js', '../api/_utils/setupEvidence/sessionAt.js', '../api/_utils/setupEvaluator/thresholds.js',
      '../api/_utils/rankingConfig.js', '../api/_utils/setupEvidenceSweep/constants.js', '../src/components/Research/ChartRead/setupLevels.js',
    ]);
    expect(SRC).not.toMatch(/setupEvidence\/(index|acquire|store|classify)\.js|setupEvidenceSweep\/(sweep|state)\.js/);
    expect([...SRC.matchAll(/await import\('([^']+)'\)/g)].map((m) => m[1])).toEqual(['./loadLocalEnv.js', '../api/_utils/firebaseAdmin.js']);
  });
  it('the write-verb grep finds nothing', () => {
    expect(SRC).not.toMatch(/\.(set|add|update|delete|create|batch|runTransaction|bulkWriter|recursiveDelete)\(|writeBatch|\.commit\(|writeFile/);
  });
  it('the reader has exactly one member, a field-masked read; the list calls nothing else on it', async () => {
    const calls = [];
    const db = { doc: (p) => ({ p }), getAll: async (...args) => { calls.push(args); return args.slice(0, -1).map(() => ({ exists: false })); } };
    const reader = restrictedReader(db);
    expect(Object.keys(reader)).toEqual(['getAll']);
    expect(Object.isFrozen(reader)).toBe(true);
    await reader.getAll(['a/b', 'a/c'], ['y', 'z']);
    expect(await reader.getAll([], ['y'])).toEqual([]);
    expect(calls.map((c) => c.at(-1))).toEqual([{ fieldMask: ['y', 'z'] }]);
    expect([...new Set([...SRC.matchAll(/\breader\.(\w+)\(/g)].map((m) => m[1]))]).toEqual(['getAll']);
  });
  it('the mask: the key and status, and the card\'s two fields — no price, no bars, no evidence', () => {
    expect(RECORD_FIELDS).toEqual(['schemaVersion', 'key.session', 'key.symbol', 'status', 'entry.verdict', 'entry.patternsSatisfied']);
  });
});

describe('the filter, on records the store wrote', () => {
  it('the premises: each fixture record reads as its label says', async () => {
    const { records } = await seeded();
    const at = (s) => [records[s].status, records[s].entry?.verdict, records[s].entry?.patternsSatisfied];
    expect(at('ZQXA')).toEqual(['ok', 'valid', expect.arrayContaining(['pullback_resume'])]);
    expect(at('ZQXB')).toEqual(['ok', 'valid', expect.arrayContaining(['pullback_resume'])]);
    expect(at('ZQXC')).toEqual(['ok', 'invalid', expect.arrayContaining(['pullback_resume'])]);
    expect(at('ZQXD')[1]).toBe('valid');
    expect(at('ZQXD')[2]).not.toContain('pullback_resume');
    expect(at('ZQXE').slice(0, 2)).toEqual(['ok', 'unknown']);
    expect(records.ZQXG.status).toBe('refused');
  });
  it('the names are the valid records with pullback_resume among their patterns; the rest counted, never listed', async () => {
    const { docs } = await seeded();
    const reader = fakeReader(docs);
    const R = await listPullbackNames(reader, { session: S, symbols: SYMBOLS, nowMs: NOW });
    expect(R).toEqual({ session: S, before: null, universe: 11, names: ['ZQXA', 'ZQXB'], behind: [], absent: 1, unreadable: 4, readFailed: 0, errors: {} });
    expect(reader.calls).toEqual([[11, RECORD_FIELDS]]);
  });
  it('the same test the Levels card uses: a measured record is listed exactly where levelsApply passes on its projection', async () => {
    const { records } = await seeded();
    const R = await listPullbackNames(fakeReader(Object.fromEntries(Object.entries(records).map(([s, r]) => [path(s), r]))), { session: S, symbols: Object.keys(records), nowMs: NOW });
    for (const [symbol, record] of Object.entries(records)) {
      if (record.status !== 'ok') continue;
      expect(R.names.includes(symbol), symbol).toBe(levelsApply(projectSetupRecord(record, { session: S, symbol, behind: false })));
    }
  });
  it('tickers and counts only: no price, no document id, no field of the record in the text', async () => {
    const { docs } = await seeded();
    const text = renderText(await listPullbackNames(fakeReader(docs), { session: S, symbols: SYMBOLS, nowMs: NOW }));
    expect(text).toBe([
      `Pullback and Resume, valid — session ${S}: 2 of 11 ranked stocks`,
      'ZQXA ZQXB',
      'Not counted: no record 1; unreadable 4; read failed 0 (errors: none)',
    ].join('\n'));
    for (const s of SYMBOLS) expect(text).not.toContain(snapshotIdOf({ session: S, symbol: s, ruleSet: describeRuleSet() }));
    expect(text).not.toMatch(/\d+\.\d|setupEvidence|tf-setup/);
  });
  it('run as the founder runs it (the ranked list, --session): one line out, through the log alone', async () => {
    const { docs } = await seeded();
    const out = [];
    const reader = fakeReader(docs);
    const R = await listMain({ argv: ['--session', S], reader, log: (l) => out.push(l), nowMs: NOW });
    expect(R.universe).toBeGreaterThan(200); // the ranked list (rankingConfig.js ALL_TICKERS)
    expect(reader.calls.every(([n, fields]) => n <= 100 && fields === RECORD_FIELDS)).toBe(true);
    expect(out).toEqual([renderText(R)]);
    expect(out[0]).not.toMatch(/ZQX|\d+\.\d|setupEvidence/); // none of the sentinels' records is a ranked stock's
  });
  it('the names in alphabetical order, whatever the order of the ranked list', async () => {
    const { docs } = await seeded();
    const R = await listPullbackNames(fakeReader(docs), { session: S, symbols: [...SYMBOLS].reverse(), nowMs: NOW });
    expect(R.names).toEqual(['ZQXA', 'ZQXB']);
  });
  it('in batches of 100, every read field-masked', async () => {
    const symbols = Array.from({ length: 230 }, (_, i) => `ZQ${String(i).padStart(3, '0')}`);
    const reader = fakeReader({});
    const R = await listPullbackNames(reader, { session: S, symbols, nowMs: NOW });
    expect(reader.calls).toEqual([[100, RECORD_FIELDS], [100, RECORD_FIELDS], [30, RECORD_FIELDS]]);
    expect(R).toMatchObject({ universe: 230, names: [], absent: 230 });
  });
  it('a failed read is counted as failed, never as a stock without the pattern', async () => {
    const { docs } = await seeded();
    const R = await listPullbackNames(fakeReader(docs, { fail: true }), { session: S, symbols: SYMBOLS, nowMs: NOW });
    expect(R).toMatchObject({ names: [], absent: 0, unreadable: 0, readFailed: 11, errors: { 'Error/14': 1 } });
    expect(renderText(R)).toContain('read failed 11 (errors: Error/14 1)');
  });
  // The honesty sweep (build prompt of 5 Dec 2026, §5) over PB-1's own lines: every shape the text takes — names, none,
  // a failed read with its error classes — never says a word the Levels card may not (LV-11) or the read's own.
  it('the honesty sweep: no line it can print says will, likely, should, buy, sell, odds, win, live, guaranteed or is going to', async () => {
    const { docs } = await seeded();
    const outs = [
      renderText({ session: S, before: '2026-11-13', universe: 3, names: ['ZQXA'], behind: ['ZQXB'], absent: 1, unreadable: 0, readFailed: 0, errors: {} }),
      renderText(await listPullbackNames(fakeReader(docs), { session: S, symbols: SYMBOLS, nowMs: NOW })),
      renderText(await listPullbackNames(fakeReader({}), { session: S, symbols: SYMBOLS, nowMs: NOW })),
      renderText(await listPullbackNames(fakeReader(docs, { fail: true }), { session: S, symbols: SYMBOLS, nowMs: NOW })),
    ];
    expect(outs[2]).toContain('\n(none)\n');
    const words = ['will', 'likely', 'should', 'buy', 'sell', 'odds', 'win', 'live', 'guaranteed', 'is going to', 'recommend'];
    const hit = (s, w) => new RegExp(`\\b${w.replace(/ /g, '\\s+')}\\b`, 'i').test(s);
    for (const s of outs) for (const w of words) expect(hit(s, w), `${w}: ${s}`).toBe(false);
    expect(hit('A likely winner.', 'likely')).toBe(true); // the sweep bites
    expect(hit('Inside the window.', 'win')).toBe(false); // a word, not a substring
  });
  it('the default session is the last completed one; a bad --session or any other argument is refused', async () => {
    const R = await listPullbackNames(fakeReader({}), { symbols: SYMBOLS, nowMs: NOW });
    expect(R.session).toBe(S);
    await expect(listPullbackNames(fakeReader({}), { session: '16/11/2026', symbols: SYMBOLS })).rejects.toThrow(/YYYY-MM-DD/);
    for (const a of [['--json', 'x.json'], ['--write'], ['AAPL']]) expect(() => parseArgs(a)).toThrow(/unknown argument/);
    expect(parseArgs([])).toEqual({ session: undefined });
  });
});

// Review RT2-1 (refuted in part, then confirmed): run with no --session between the close and the sweep, the last completed
// session has no records yet while every Chart view shows the session before's (the read route's fallback, RR-4), so the
// list came back empty while the app showed cards. With no --session each stock's record is now the one the Chart view reads.
describe('no --session: each stock as its Chart view reads it now (the read route\'s fallback)', () => {
  const S0 = '2026-11-13'; // the session before Monday 16 Nov: Friday
  const AFTER_CLOSE = Date.parse('2026-11-16T21:30:00.000Z'); // 4:30 pm ET on the 16th: closed, not yet swept
  const at = (session, symbol) => `setupEvidence/${snapshotIdOf({ session, symbol, ruleSet: describeRuleSet() })}`;
  async function twoSessions() {
    const docs = {};
    const put = async (session, symbol, rows) => {
      const { id, record } = await recordFor({ session, symbol, fetchedAt: AT, rows: rows(session) });
      docs[`setupEvidence/${id}`] = record;
    };
    await put(S, 'ZQXA', pullbackRows); // the newest session's own record: a pullback
    await put(S0, 'ZQXB', pullbackRows); // only the session before's: a pullback (its card shows, behind)
    await put(S, 'ZQXC', extendedRows); // the newest says no; the session before's pullback is not what the view reads
    await put(S0, 'ZQXC', pullbackRows);
    await put(S0, 'ZQXD', breakoutRows); // only the session before's: no pullback
    return docs; // ZQXH: neither
  }
  const FIVE = ['ZQXA', 'ZQXB', 'ZQXC', 'ZQXD', 'ZQXH'];
  it('the session before is the read route\'s own: the same rule, and the calendar\'s answers', () => {
    expect(typeof PB.sessionBeforeOf).toBe('function');
    const route = readFileSync(fileURLToPath(new URL('../api/research/setup-read.js', import.meta.url)), 'utf8');
    for (const line of ['const prior = lastCompletedSessionAt(Date.parse(`${session}T12:00:00Z`));', 'return prior.ok && prior.session < session ? prior.session : null;']) {
      expect(route).toContain(line);
      expect(SRC).toContain(line);
    }
    expect(['2026-11-16', '2026-11-27', '2026-11-30', '2026-11-17'].map(PB.sessionBeforeOf)).toEqual(['2026-11-13', '2026-11-25', '2026-11-27', '2026-11-16']);
  });
  it('after the close, before the sweep: the newest session\'s record where it has one, else the session before\'s, marked', async () => {
    const reader = fakeReader(await twoSessions());
    const R = await listPullbackNames(reader, { symbols: FIVE, nowMs: AFTER_CLOSE });
    expect(R).toEqual({ session: S, before: S0, universe: 5, names: ['ZQXA'], behind: ['ZQXB'], absent: 1, unreadable: 0, readFailed: 0, errors: {} });
    expect(reader.calls).toEqual([[5, RECORD_FIELDS], [3, RECORD_FIELDS]]); // the session before read only for the three without a record
    expect(renderText(R)).toBe([
      `Pullback and Resume, valid — session ${S}: 2 of 5 ranked stocks`,
      'ZQXA ZQXB*',
      `* the session before's record (${S0}): session ${S} has none for it yet, and the Chart view shows that one`,
      'Not counted: no record 1; unreadable 0; read failed 0 (errors: none)',
    ].join('\n'));
  });
  it('the sweep not yet run at all: every name from the session before, every one marked', async () => {
    const docs = await twoSessions();
    for (const k of Object.keys(docs)) if (k.includes(S)) delete docs[k];
    const R = await listPullbackNames(fakeReader(docs), { symbols: FIVE, nowMs: AFTER_CLOSE });
    expect([R.names, R.behind, R.absent]).toEqual([[], ['ZQXB', 'ZQXC'], 2]); // ZQXA (its only record was the newest's) and ZQXH
    expect(renderText(R).split('\n')[1]).toBe('ZQXB* ZQXC*');
  });
  it('with --session: that session\'s records only — no fallback, nothing marked', async () => {
    const reader = fakeReader(await twoSessions());
    const R = await listPullbackNames(reader, { session: S, symbols: FIVE, nowMs: AFTER_CLOSE });
    expect(R).toEqual({ session: S, before: null, universe: 5, names: ['ZQXA'], behind: [], absent: 3, unreadable: 0, readFailed: 0, errors: {} });
    expect(reader.calls).toEqual([[5, RECORD_FIELDS]]);
    expect(renderText(R)).not.toContain('*');
  });
  it('a failed read of the newest session: counted failed, the session before never read in its place', async () => {
    const reader = fakeReader(await twoSessions(), { fail: true });
    const R = await listPullbackNames(reader, { symbols: FIVE, nowMs: AFTER_CLOSE });
    expect(R).toMatchObject({ names: [], behind: [], absent: 0, readFailed: 5 });
    expect(reader.calls).toHaveLength(1);
  });
  it('a record of the session before that is not the one asked for is unreadable, never listed', async () => {
    const docs = await twoSessions();
    docs[at(S0, 'ZQXH')] = { ...structuredClone(docs[at(S0, 'ZQXB')]), key: { ...docs[at(S0, 'ZQXB')].key, symbol: 'ZQXH' }, schemaVersion: 2 };
    const R = await listPullbackNames(fakeReader(docs), { symbols: FIVE, nowMs: AFTER_CLOSE });
    expect([R.behind, R.absent, R.unreadable]).toEqual([['ZQXB'], 0, 1]);
  });
});
