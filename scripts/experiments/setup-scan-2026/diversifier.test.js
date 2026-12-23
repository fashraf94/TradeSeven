// scripts/experiments/setup-scan-2026/diversifier.test.js
//
// Beta task 5.2, session 4, THE DIVERSIFIER'S RUN AND ITS COMPARISON WITH CARD 5, over the made-up market
// (__fixtures__/syntheticMarket.mjs): the runner's `--family=dv1` end to end, each count against one made by hand from the run's own
// files, each cause of a difference planted alone, and one with no cause named. The pattern itself is api/_utils/setupScan/dv1.test.js's.

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { databaseOf, marketOf, planOf } from './__fixtures__/syntheticMarket.mjs';
import { openSnapshot } from './compute.mjs';
import { causeOf, diversifierOf, levelsApartOf, splitStoredIn } from './diversifier.mjs';
import { readerOf, saveRead } from './live.mjs';
import { checkRows, main as runMain, measure, parseArgs, RUN_FOLDERS } from './run.mjs';
import { cardFiveOn, FAMILY_NAMES, FUNDS, MEASUREMENT_LAST_NIGHT, OUTCOME_LAST_SIGNAL, planOfFamily, readHistories, readNightAnswers, SESSIONS, SNAPSHOT_PLAN } from './source.mjs';

// It starts real processes and reads the calendar for thousands of rows: far over the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const AT = '2026-12-22T18:00:00.000Z';
const now = () => new Date(AT);
const root = mkdtempSync(path.join(tmpdir(), 'setup-scan-dv1-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const lines = (file) => readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const read = (out, name) => readFileSync(path.join(out, name), 'utf8');

const EIGHT = ['AAPL', 'AMD', 'CAR', 'HON', 'KO', 'MSFT', 'NVDA', 'WMT'];
/** KO splits 21 for 20 on 1 Jun and AMD 2 for 1 on 1 Jul (the prices are not moved: only what is stored of them matters here). */
const SPLITS = { KO: ['2026-06-01', 1.05], AMD: ['2026-07-01', 2] };
const withSplits = (d) => { for (const [s, [date, ratio]] of Object.entries(SPLITS)) d.get(`dailyBars/${s}_2026`).splits[date] = { date, ratio, split: 'made up' }; };
let made = 0;
async function snapshotOf(change) {
  made += 1;
  const file = path.join(root, `file-${made}.ndjson`);
  const docs = marketOf({ stocks: EIGHT, change });
  const plan = planOf(docs, SNAPSHOT_PLAN);
  await saveRead({ reader: readerOf(databaseOf(docs).db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: () => {} });
  return file;
}
const scope = { nightSessions: SESSIONS, sessions: SESSIONS, stocks: EIGHT, paritySessions: [], parityStocks: EIGHT };
const dataOf = async (file) => { const db = openSnapshot(file); return { sessions: SESSIONS, history: Object.fromEntries(await readHistories(db, [...EIGHT, ...FUNDS], SESSIONS)), nights: await readNightAnswers(db, SESSIONS) }; };

const one = {};
beforeAll(async () => {
  one.snapshot = await snapshotOf(withSplits);
  one.out = path.join(root, 'one');
  const a = { snapshot: one.snapshot, records: null, scope, computedAt: AT, family: 'dv1' };
  one.two = path.join(root, 'two');
  const [first] = await Promise.all([measure({ ...a, out: one.out, processes: 1 }), measure({ ...a, out: one.two, processes: 3 })]);
  Object.assign(one, { first, rows: lines(path.join(one.out, 'rows.ndjson')), cases: lines(path.join(one.out, 'cases.ndjson')), said: JSON.parse(read(one.out, 'diversifier.json')), data: await dataOf(one.snapshot) });
});

describe('the run of the second family', () => {
  it('its arguments and its folder: a family of the register or none, and never the first one\'s folder', () => {
    expect([parseArgs([]).family, parseArgs(['--family=tf1']).family, parseArgs(['--family=dv1']).family]).toEqual(['tf1', 'tf1', 'dv1']);
    for (const bad of ['--family=', '--family=zz', '--family=toString', '--family']) expect(parseArgs([bad]).ok, bad).toBe(false);
    expect([RUN_FOLDERS, FAMILY_NAMES]).toEqual([{ tf1: 'run', dv1: 'run-diversifier' }, ['tf1', 'dv1']]);
    expect(planOfFamily('tf1')).not.toBe(planOfFamily('dv1'));
  });
  it('never writes over a run that is there, and never looks at the first family\'s', async () => {
    const dir = path.join(root, 'main');
    mkdirSync(path.join(dir, 'run-diversifier'), { recursive: true });
    writeFileSync(path.join(dir, 'snapshot.ndjson'), 'x');
    const said = [];
    expect(await runMain({ argv: [`--in=${dir}`, '--family=dv1'], now, say: (l) => said.push(l) })).toBe(2);
    expect(said.join('\n')).toContain('run-diversifier is there already, and is never written over');
    expect(existsSync(path.join(dir, 'run'))).toBe(false);
  });
  it('writes the four files of every run and its own counts, the same bytes from one process as from three', () => {
    const files = ['briefs.ndjson', 'cases.ndjson', 'diversifier.json', 'manifest.json', 'rows.ndjson'];
    expect([readdirSync(one.out).sort(), readdirSync(one.two).sort()]).toEqual([files, files]);
    for (const f of files) expect(read(one.two, f) === read(one.out, f), f).toBe(true);
    expect([one.first.manifest.family, one.first.rows, one.rows.length]).toEqual(['dv1', SESSIONS.length * EIGHT.length, SESSIONS.length * EIGHT.length]);
    expect(one.rows.every((r) => r.id === `${r.session}_${r.symbol}_dv1`)).toBe(true);
    expect(lines(path.join(one.out, 'briefs.ndjson')).every((b) => b.card === null)).toBe(true); // the count's word on the Trend Follower's setups is not of these
  });
  it('the counts once more, from the finished files', async () => {
    const before = read(one.two, 'diversifier.json');
    await measure({ snapshot: one.snapshot, records: null, out: one.two, scope, computedAt: '2027-01-01T00:00:00.000Z', processes: 1, family: 'dv1', again: true });
    expect(read(one.two, 'diversifier.json')).toBe(before);
  });
  it('a row file of the other family is not this one\'s', async () => {
    const briefs = lines(path.join(one.out, 'briefs.ndjson'));
    await expect(checkRows({ file: path.join(one.out, 'rows.ndjson'), briefs, sessions: SESSIONS, stocks: EIGHT })).rejects.toThrow(/line 1 /);
  });
});

describe('its counts, against ones made by hand from its rows and cases', () => {
  it('setups a night, the kinds, the reasons, and what the levels allow', () => {
    const { rows, cases, said } = one;
    const of = (list, key) => { const o = {}; for (const x of list) o[key(x)] = (o[key(x)] ?? 0) + 1; return o; };
    const setups = rows.filter((r) => r.answer === 'setup');
    expect(setups.length).toBeGreaterThan(10);
    const judged = new Set(rows.filter((r) => r.answer !== 'not_judged').map((r) => r.session));
    const nightly = [...judged].map((d) => setups.filter((r) => r.session === d).length).sort((a, b) => a - b);
    expect(said.game).toEqual(said.list);
    expect(said.game).toMatchObject({
      stockNights: rows.length, judged: rows.filter((r) => r.answer !== 'not_judged').length, judgedNights: judged.size, setups: setups.length,
      independent: cases.filter((c) => c.independence.counts).length, withTarget: setups.filter((r) => r.levels?.target).length,
      rewardAtLeastRisk: setups.filter((r) => r.levels?.target && r.levels.reward >= r.levels.risk).length,
      nothingYet: of(rows.filter((r) => r.answer === 'nothing_yet'), (r) => r.failed), notJudged: of(rows.filter((r) => r.answer === 'not_judged'), (r) => r.why),
    });
    expect([said.game.aNight.n, said.game.aNight.max, said.game.aNight.median]).toEqual([nightly.length, nightly.at(-1), nightly[Math.ceil(nightly.length / 2) - 1]]);
    expect(Object.keys(said.game.nothingYet)).toEqual(['already_above', 'below_average', 'below_average_lagging', 'lagging_sector']);
    const share = (r) => (r.levels.close - r.levels.stop) / r.levels.close;
    expect(said.game.stopBand).toEqual({ below: setups.filter((r) => share(r) < 0.03).length, inside: setups.filter((r) => share(r) >= 0.03 && share(r) <= 0.08).length, above: setups.filter((r) => share(r) > 0.08).length });
  });
  it('an ending is counted only for a setup found through 20 Aug; none is on a later one, and one that is stops the counting (rule 8)', () => {
    const { cases, said, data } = one;
    const [early, late] = [cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL), cases.filter((c) => c.signalSession > OUTCOME_LAST_SIGNAL)];
    expect([said.endings.throughSignalsOf, said.endings.all.setups, early.some((c) => c.ending), late.length > 0]).toEqual(['2026-08-20', early.length, true, true]);
    expect(Object.values(said.endings.all.kinds).reduce((a, b) => a + b, 0)).toBe(early.filter((c) => c.ending).length);
    expect(late.filter((c) => c.ending !== null || c.fillCheck !== null || c.followed === true)).toEqual([]);
    const planted = cases.map((c) => (c === late[0] ? { ...c, fillCheck: { session: '2026-09-28', result: 'passed' } } : c));
    expect(() => diversifierOf({ data, game: EIGHT }).done(planted)).toThrow(/past the fence/);
    // the counts hold no price of an ending: kinds, reasons and session counts are all there is
    expect(Object.keys(said.endings.all)).toEqual(['setups', 'followed', 'notFollowed', 'kinds', 'holdSessions']);
  });
});

describe('beside the count\'s card 5', () => {
  it('the count\'s own functions answer, and every difference here is one of the two stored splits, for as long as each is in the window', () => {
    const { parity } = one.said;
    expect(parity).toMatchObject({ stocks: 8, nights: 243, stockNights: 1944, levelsApart: {} });
    expect([parity.foundByBoth > 10, parity.differences > 0, parity.causes]).toEqual([true, true, { split: parity.differences }]);
    const on = (s) => parity.apart.filter((d) => d.symbol === s).map((d) => d.session);
    for (const [s, [date]] of Object.entries(SPLITS)) {
      const i = SESSIONS.indexOf(date);
      expect(on(s), s).toEqual(SESSIONS.slice(Math.max(i, 50), i + 50));
    }
    expect(new Set(parity.apart.map((d) => d.symbol))).toEqual(new Set(['KO', 'AMD']));
    expect(new Set(parity.apart.map((d) => d.why))).toEqual(new Set(['split_in_window', 'basis_discontinuity']));
    const all = Object.values(parity.beside).reduce((a, b) => a + b, 0);
    expect(all).toBe(1944);
  });
  it('a difference with none of the causes is named, stock by stock and night by night, and never dropped', () => {
    // the count is handed another close than the row was made from: a setup's own, that night, a tenth lower
    const { symbol, session } = one.rows.find((r) => r.answer === 'setup' && !Object.hasOwn(SPLITS, r.symbol));
    const h = one.data.history[symbol];
    const bar = h.byDate.get(session);
    const close = Math.round(bar.close * 90) / 100;
    const other = { ...one.data, history: { ...one.data.history, [symbol]: { ...h, byDate: new Map(h.byDate).set(session, { ...bar, close, low: Math.min(bar.low, close) }) } } };
    const taken = diversifierOf({ data: other, game: EIGHT });
    for (const r of one.rows) taken.add(r);
    const { parity } = taken.done(one.cases);
    const odd = parity.apart.filter((d) => d.cause === 'unexplained');
    expect(odd[0]).toEqual({ session, symbol, scan: 'found', why: null, failed: null, count: 'nothing', countWhy: null, cause: 'unexplained' });
    expect([parity.causes, new Set(odd.map((d) => d.symbol)), odd.every((d) => d.session >= session)]).toEqual([{ split: one.said.parity.differences, unexplained: odd.length }, new Set([symbol]), true]);
  });
  it('a cause is given only when it can make the difference', () => {
    const row = (answer, why = null, change = 0.1) => ({ answer, why, readings: { 'dv1/ratio_change20': { value: change } } });
    const [fire, none] = [{ fire: true }, { fire: false }];
    expect([causeOf(row('not_judged', 'split_in_window'), none, true), causeOf(row('not_judged', 'fund_basis_discontinuity'), fire, true)]).toEqual(['split', 'split']);
    // the row's word alone is not enough: no split is stored; nor is a stored split when the row's reason is another
    expect([causeOf(row('not_judged', 'split_in_window'), none, false), causeOf(row('not_judged', 'missing_bar'), none, true)]).toEqual([null, null]);
    expect([causeOf(row('setup', null, 0.000004), none, false), causeOf(row('setup', null, 0.00002), none, false), causeOf(row('nothing_yet', null, 0.000004), fire, false)]).toEqual(['rounding', null, null]);
    expect([causeOf(row('setup'), { missing: 'sector_adjusted_close_missing' }, false), causeOf(row('setup'), { missing: 'missing_bar' }, false)]).toEqual(['oldest_split', null]);
  });
  it('a split is in a window from its own night to the one before the window has passed it', () => {
    const history = { exact: new Map([['2026-06-01', { ratio: 2 }]]) };
    const i = SESSIONS.indexOf('2026-06-01');
    expect([i - 1, i, i + 49, i + 50].map((k) => splitStoredIn({ history, sessions: SESSIONS, session: SESSIONS[k], n: 51 }))).toEqual([false, true, true, false]);
  });
  it('each level is compared with the count\'s, one at a time', () => {
    const { cases, data } = one;
    const kase = cases.find((c) => c.levels?.target && c.closeCheck.passed);
    const bare = cases.find((c) => c.levels && c.levels.target === null);
    const card = (c) => cardFiveOn(data, c.signalSession)(c.symbol);
    expect([levelsApartOf(kase, card(kase)), levelsApartOf(bare, card(bare))]).toEqual([[], []]);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, stop: kase.levels.stop + 0.01 } }, card(kase))).toEqual(['stop']);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, target: kase.levels.target + 0.01 } }, card(kase))).toEqual(['target']);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, target: null } }, card(kase))).toEqual(['target', 'ordered']);
    expect(levelsApartOf({ ...kase, closeCheck: { passed: false } }, card(kase))).toEqual(['reward']);
    expect(levelsApartOf({ ...kase, stopBand: { side: kase.stopBand.side === 'inside' ? 'above' : 'inside' } }, card(kase))).toEqual(['band']);
  });
});
