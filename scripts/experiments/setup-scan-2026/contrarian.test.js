// scripts/experiments/setup-scan-2026/contrarian.test.js
//
// Beta task 5.2, session 5, THE CONTRARIAN'S RUN AND ITS COMPARISON WITH CARD 17, over the made-up market
// (__fixtures__/syntheticMarket.mjs): the runner's `--family=ct1` end to end, each count against one made by hand from the run's own
// files, each cause of a difference planted alone, and one with no cause named. The pattern itself is api/_utils/setupScan/ct1.test.js's.

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { databaseOf, marketOf, planOf } from './__fixtures__/syntheticMarket.mjs';
import { openSnapshot } from './compute.mjs';
import { causeOf, contrarianOf, scanOnCountWindow, shortLevelsApartOf } from './contrarian.mjs';
import { levelsApartOf } from './diversifier.mjs';
import { readerOf, saveRead } from './live.mjs';
import { checkRows, main as runMain, measure, parseArgs, RUN_FOLDERS } from './run.mjs';
import { CARD_SEVENTEEN, CARD_SEVENTEEN_SESSIONS, cardSeventeenOn, CT1_SESSIONS, FAMILY_NAMES, FUNDS, GAME_STOCKS, MEASUREMENT_LAST_NIGHT, OUTCOME_LAST_SIGNAL, planOfFamily, readHistories, readNightAnswers, SESSIONS, SNAPSHOT_PLAN } from './source.mjs';

// It starts real processes and reads the calendar for thousands of rows: far over the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

const AT = '2026-12-23T18:00:00.000Z';
const now = () => new Date(AT);
const root = mkdtempSync(path.join(tmpdir(), 'setup-scan-ct1-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const lines = (file) => readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const read = (out, name) => readFileSync(path.join(out, name), 'utf8');

const EIGHT = ['AAPL', 'AMD', 'CAR', 'HON', 'KO', 'MSFT', 'NVDA', 'WMT'];
/** One more on the list, and not in the game: the counts of the two must part. */
const LIST = [...EIGHT, 'ZTS'];
/** KO splits 21 for 20 on 1 Jun and AMD 2 for 1 on 1 Jul (the prices are not moved: only what is stored of them matters here). */
const SPLITS = { KO: ['2026-06-01', 1.05], AMD: ['2026-07-01', 2] };
/** HON's day on the "not trusted" list (api/_utils/corporateActionsNotTrusted.js), and the count's own disputed span. */
const HON_DAY = '2026-06-29';
const withSplits = (d) => { for (const [s, [date, ratio]] of Object.entries(SPLITS)) d.get(`dailyBars/${s}_2026`).splits[date] = { date, ratio, split: 'made up' }; };
let made = 0;
async function snapshotOf(change) {
  made += 1;
  const file = path.join(root, `file-${made}.ndjson`);
  const docs = marketOf({ stocks: LIST, change });
  const plan = planOf(docs, SNAPSHOT_PLAN);
  await saveRead({ reader: readerOf(databaseOf(docs).db, plan), plan, kind: 'snapshot', file, project: 'made-up', lastNight: MEASUREMENT_LAST_NIGHT, now, say: () => {} });
  return file;
}
const scope = { nightSessions: SESSIONS, sessions: SESSIONS, stocks: LIST, paritySessions: [], parityStocks: EIGHT };
const dataOf = async (file) => { const db = openSnapshot(file); return { sessions: SESSIONS, history: Object.fromEntries(await readHistories(db, [...LIST, ...FUNDS], SESSIONS)), nights: await readNightAnswers(db, SESSIONS) }; };
const of = (list, key) => { const o = {}; for (const x of list) { const k = key(x); o[k] = (o[k] ?? 0) + 1; } return o; };
/** A night's counts as the run must say them, made here from the counts themselves: how many nights, the middle one (the lower of two), the ends and the sum. */
const aNightOf = (counts) => { const s = [...counts].sort((a, b) => a - b); return { n: s.length, median: s[Math.ceil(s.length / 2) - 1], min: s[0], max: s.at(-1), sum: s.reduce((a, b) => a + b, 0) }; };
const saidANight = ({ n, median, min, max, mean }) => ({ n, median, min, max, sum: Math.round(mean * n) });

const one = {};
beforeAll(async () => {
  one.snapshot = await snapshotOf(withSplits);
  one.out = path.join(root, 'one');
  const a = { snapshot: one.snapshot, records: null, scope, computedAt: AT, family: 'ct1' };
  one.two = path.join(root, 'two');
  const [first] = await Promise.all([measure({ ...a, out: one.out, processes: 1 }), measure({ ...a, out: one.two, processes: 3 })]);
  Object.assign(one, { first, rows: lines(path.join(one.out, 'rows.ndjson')), cases: lines(path.join(one.out, 'cases.ndjson')), said: JSON.parse(read(one.out, 'contrarian.json')), data: await dataOf(one.snapshot) });
});

describe('the run of the third family', () => {
  it('its arguments and its folder: a family of the register or none, and never another one\'s folder', () => {
    expect([parseArgs(['--family=ct1']).family, parseArgs(['--family=dv1']).family, parseArgs([]).family]).toEqual(['ct1', 'dv1', 'tf1']);
    for (const bad of ['--family=', '--family=ct', '--family=ct2', '--family=constructor']) expect(parseArgs([bad]).ok, bad).toBe(false);
    expect([RUN_FOLDERS.ct1, new Set(Object.values(RUN_FOLDERS)).size, FAMILY_NAMES]).toEqual(['run-contrarian', 3, ['tf1', 'dv1', 'ct1']]);
    expect(new Set(FAMILY_NAMES.map(planOfFamily)).size).toBe(3);
  });
  it('never writes over a run that is there, and never looks at another family\'s', async () => {
    const dir = path.join(root, 'main');
    mkdirSync(path.join(dir, 'run-contrarian'), { recursive: true });
    writeFileSync(path.join(dir, 'snapshot.ndjson'), 'x');
    const said = [];
    expect(await runMain({ argv: [`--in=${dir}`, '--family=ct1'], now, say: (l) => said.push(l) })).toBe(2);
    expect(said.join('\n')).toContain('run-contrarian is there already, and is never written over');
    expect([existsSync(path.join(dir, 'run')), existsSync(path.join(dir, 'run-diversifier'))]).toEqual([false, false]);
  });
  it('writes the four files of every run and its own counts, the same bytes from one process as from three', () => {
    const files = ['briefs.ndjson', 'cases.ndjson', 'contrarian.json', 'manifest.json', 'rows.ndjson'];
    expect([readdirSync(one.out).sort(), readdirSync(one.two).sort()]).toEqual([files, files]);
    for (const f of files) expect(read(one.two, f) === read(one.out, f), f).toBe(true);
    expect([one.first.manifest.family, one.first.rows, one.rows.length]).toEqual(['ct1', SESSIONS.length * LIST.length, SESSIONS.length * LIST.length]);
    expect(one.rows.every((r) => r.id === `${r.session}_${r.symbol}_ct1`)).toBe(true);
    expect(lines(path.join(one.out, 'briefs.ndjson')).every((b) => b.card === null)).toBe(true); // the count's word on the Trend Follower's setups is not of these
  });
  it('the counts once more, from the finished files, which must still be the ones the run wrote', async () => {
    const again = () => measure({ snapshot: one.snapshot, records: null, out: one.two, scope, computedAt: '2027-01-01T00:00:00.000Z', processes: 1, family: 'ct1', again: true });
    const before = read(one.two, 'contrarian.json');
    await again();
    expect(read(one.two, 'contrarian.json')).toBe(before);
    writeFileSync(path.join(one.two, 'cases.ndjson'), read(one.two, 'cases.ndjson').replace('"followed":true', '"followed":null'));
    await expect(again()).rejects.toThrow('cases is not the file the run wrote');
  });
  it('a row file of another family is not this one\'s', async () => {
    const briefs = lines(path.join(one.out, 'briefs.ndjson'));
    await expect(checkRows({ file: path.join(one.out, 'rows.ndjson'), briefs, sessions: SESSIONS, stocks: LIST, family: 'dv1' })).rejects.toThrow(/line 1 /);
    expect(await checkRows({ file: path.join(one.out, 'rows.ndjson'), briefs, sessions: SESSIONS, stocks: LIST, family: 'ct1' })).toBe(one.rows.length);
  });
});

describe('its counts, against ones made by hand from its rows and cases', () => {
  it.each([['the game', 'game', (x) => x.symbol !== 'ZTS'], ['the list', 'list', () => true]])('%s: setups a night, the three kinds of nothing yet, the reasons, and what the levels allow', (_, view, mine) => {
    const [rows, cases, said] = [one.rows.filter(mine), one.cases.filter(mine), one.said[view]];
    const setups = rows.filter((r) => r.answer === 'setup');
    expect(setups.length).toBeGreaterThan(10);
    const judged = new Set(rows.filter((r) => r.answer !== 'not_judged').map((r) => r.session));
    const nightly = [...judged].map((d) => setups.filter((r) => r.session === d).length).sort((a, b) => a - b);
    expect(one.said.list.setups).toBeGreaterThan(one.said.game.setups); // the ninth stock has setups of its own
    const reward = (r) => r.levels?.target != null && r.levels.reward >= r.levels.risk;
    expect(said).toMatchObject({
      stockNights: rows.length, judged: rows.filter((r) => r.answer !== 'not_judged').length, judgedNights: judged.size, setups: setups.length,
      independent: cases.filter((c) => c.independence.counts).length, withLevels: setups.filter((r) => r.levels).length, withTarget: setups.filter((r) => r.levels?.target != null).length,
      rewardAtLeastRisk: setups.filter(reward).length,
      nothingYet: of(rows.filter((r) => r.answer === 'nothing_yet'), (r) => r.failed), notJudged: of(rows.filter((r) => r.answer === 'not_judged'), (r) => r.why),
    });
    const spread = (list) => [list.length, list.at(-1), list[Math.ceil(list.length / 2) - 1]];
    const alone = [...judged].map((d) => cases.filter((c) => c.signalSession === d && c.independence.counts).length).sort((a, b) => a - b);
    expect([said.aNight, said.independentANight].map((s) => [s.n, s.max, s.median])).toEqual([spread(nightly), spread(alone)]);
    // a later reader tells the three kinds apart from the row alone: by its reason, and by every check that failed
    expect(Object.keys(said.nothingYet)).toEqual(['no_reclaim', 'no_undercut', 'quiet_volume']);
    expect(said.nothingYetByChecks).toEqual(Object.fromEntries(Object.entries(of(rows.filter((r) => r.answer === 'nothing_yet'), (r) => r.failedChecks.map((c) => c.id).join('+'))).sort(([a], [b]) => (a < b ? -1 : 1))));
    // both price checks fail together only when the low, the close and the floor are one price: none is here
    expect(Object.keys(said.nothingYetByChecks)).toEqual(['reclaim', 'reclaim+volume_floor', 'undercut', 'undercut+volume_floor', 'volume_floor']);
    const share = (r) => (r.levels.close - r.levels.stop) / r.levels.close;
    const sides = (list) => ({ below: list.filter((r) => share(r) < 0.03).length, inside: list.filter((r) => share(r) >= 0.03 && share(r) <= 0.08).length, above: list.filter((r) => share(r) > 0.08).length });
    expect([said.stopBand, said.stopBandOfThose, said.rewardAndStopInside]).toEqual([sides(setups), sides(setups.filter(reward)), sides(setups.filter(reward)).inside]);
  });
  it.each([['the game', 'game', (x) => x.symbol !== 'ZTS'], ['the list', 'list', () => true]])('%s: by the trend\'s state, a reading that gated nothing; and the volume beside the two price checks', (_, view, mine) => {
    const [rows, said] = [one.rows.filter(mine), one.said[view]];
    const trend = (r) => r.readings['ct1/trend'].value;
    const judged = rows.filter((r) => r.answer !== 'not_judged');
    const holds = (r) => r.entry.checks[0].result === true && r.entry.checks[1].result === true;
    const reward = (r) => r.levels?.target != null && r.levels.reward >= r.levels.risk;
    const inside = (r) => { const s = (r.levels.close - r.levels.stop) / r.levels.close; return s >= 0.03 && s <= 0.08; };
    const independent = new Set(one.cases.filter((c) => c.independence.counts).map((c) => c.id));
    expect(Object.keys(said.byTrend)).toEqual(['downtrend', 'no_trend', 'uptrend']);
    const judgedNights = [...new Set(judged.map((r) => r.session))];
    for (const [state, { aNight, ...counts }] of Object.entries(said.byTrend)) {
      const [all, found] = [judged.filter((r) => trend(r) === state), judged.filter((r) => trend(r) === state && r.answer === 'setup')];
      // a state's setups a night, over every night the list was judged on: a night with none of that state is a 0
      expect(saidANight(aNight), state).toEqual(aNightOf(judgedNights.map((d) => found.filter((r) => r.session === d).length)));
      expect(counts, state).toEqual({
        judged: all.length, priceChecksHold: all.filter(holds).length, setups: found.length, independent: found.filter((r) => independent.has(r.id)).length,
        withTarget: found.filter((r) => r.levels.target !== null).length, rewardAtLeastRisk: found.filter(reward).length, stopInside: found.filter(inside).length, rewardAndStopInside: found.filter((r) => reward(r) && inside(r)).length,
      });
    }
    expect(Object.values(said.byTrend).reduce((n, c) => n + c.judged, 0)).toBe(judged.length);
    expect(said.priceChecksHold).toEqual({ total: judged.filter(holds).length, volumeAtOrAbove: judged.filter((r) => r.answer === 'setup').length, volumeExactlyAt: 0, volumeBelow: judged.filter((r) => r.failed === 'quiet_volume').length, volumeUnusable: 0 });
    expect(one.said.controls.scan[view]).toEqual(said.priceChecksHold);
  });
  it('a volume exactly at 1.2 times its average, and one that cannot be used, are counted beside the price checks', () => {
    const found = one.rows.find((r) => r.answer === 'setup' && EIGHT.includes(r.symbol));
    const quiet = one.rows.find((r) => r.failed === 'quiet_volume' && EIGHT.includes(r.symbol));
    const counted = (rows) => { const t = contrarianOf({ data: one.data, game: [] }); for (const r of rows) t.add(r); return t.done([]).list.priceChecksHold; };
    const withFacts = (r, facts) => ({ ...r, entry: { ...r.entry, facts: { ...r.entry.facts, ...facts } } });
    expect(counted([found, withFacts(found, { V: 121.2, V_avg: 101 }), withFacts(found, { V: 120, V_avg: 100 }), withFacts(found, { V: 121.3, V_avg: 101 })])).toEqual({ total: 4, volumeAtOrAbove: 4, volumeExactlyAt: 2, volumeBelow: 0, volumeUnusable: 0 });
    const noVolume = { ...quiet, answer: 'not_judged', why: 'unusable_volume', whyBy: 'evaluator', failed: null, failedChecks: [] };
    const refused = { ...found, answer: 'not_judged', why: 'split_in_window', whyBy: 'splits' };
    expect(counted([quiet, noVolume, refused])).toEqual({ total: 2, volumeAtOrAbove: 0, volumeExactlyAt: 0, volumeBelow: 1, volumeUnusable: 1 });
  });
  it('an ending is counted only for a setup found through 20 Aug; none is on a later one, and one that is stops the counting (rule 8)', () => {
    const { cases, said, data } = one;
    const [early, late] = [cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL), cases.filter((c) => c.signalSession > OUTCOME_LAST_SIGNAL)];
    const kinds = (list) => ['stop', 'time_limit', 'broken'].map((k) => list.filter((c) => c.ending?.kind === k).length);
    const counting = early.filter((c) => c.independence.counts);
    expect([said.endings.throughSignalsOf, early.some((c) => c.ending), late.length > 0, counting.length < early.length]).toEqual(['2026-08-20', true, true, true]);
    for (const [name, list] of [['all', early], ['independent', counting]]) {
      // counts and reasons are all there is: no price of an ending, and no result
      expect(Object.keys(said.endings[name])).toEqual(['cases', 'notFollowed', 'fillCheckFailed', 'fillCheckNotJudged', 'followed', 'endings', 'holdSessions', 'stopsBySession', 'brokenWhy', 'brokenAfterStopClose', 'timeLimitSaleMissing', 'timeLimitDueCloseBelowStop']);
      expect([said.endings[name].cases, Object.values(said.endings[name].endings)]).toEqual([list.length, kinds(list)]);
    }
    expect(JSON.stringify(said.endings)).not.toMatch(/perRisk|price|relative/);
    expect(late.filter((c) => c.ending !== null || c.fillCheck !== null || c.followed === true)).toEqual([]);
    // a setup with no target is kept and never followed, on either side of the fence
    expect(cases.filter((c) => c.levels.target === null).every((c) => c.followed === false && c.notFollowedWhy === 'close_check' && c.closeCheck.failed.includes('no_target'))).toBe(true);
    const planted = cases.map((c) => (c === late[0] ? { ...c, fillCheck: { session: '2026-09-28', result: 'passed' } } : c));
    expect(() => contrarianOf({ data, game: EIGHT }).done(planted)).toThrow(/past the fence/);
  });
});

describe('beside the count\'s card 17', () => {
  const at = (date, k) => SESSIONS[SESSIONS.indexOf(date) + k];
  it('the count\'s own functions answer, on 21 sessions where the scan reads 55', () => {
    const { parity } = one.said;
    expect([CARD_SEVENTEEN_SESSIONS, CT1_SESSIONS]).toEqual([21, 55]);
    expect(parity).toMatchObject({ stocks: 8, nights: 243, stockNights: 1944, recorded: null, levelsApart: {}, levelsApartAt: [], levelsCompared: parity.foundByBoth, count: { sessions: 21 }, scan: { sessions: 55 } });
    // the count's own totals, and the scan's, asked again here one stock and night at a time
    const mine = one.rows.filter((r) => EIGHT.includes(r.symbol));
    const said = SESSIONS.flatMap((d) => { const card = cardSeventeenOn(one.data, d); return EIGHT.map((s) => ({ d, ...card(s).card })); });
    const readable = said.filter((c) => !c.missing);
    const nightly = [...new Set(readable.map((c) => c.d))].map((d) => readable.filter((c) => c.d === d && c.fire).length).sort((a, b) => a - b);
    expect(parity.count).toMatchObject({ readable: readable.length, found: readable.filter((c) => c.fire).length, aNight: { n: nightly.length, median: nightly[Math.ceil(nightly.length / 2) - 1], max: nightly.at(-1) } });
    expect(parity.scan).toMatchObject({ judged: mine.filter((r) => r.answer !== 'not_judged').length, found: mine.filter((r) => r.answer === 'setup').length });
    expect([parity.foundByBoth > 10, parity.count.found > parity.scan.found, Object.values(parity.beside).reduce((a, b) => a + b, 0)]).toEqual([true, true, 1944]);
    // where both judged they never part: every setup of the scan is a fire of the count, and no fire is a "nothing yet"
    expect(Object.keys(parity.beside)).toEqual(['found | found', 'not_judged | found', 'not_judged | not_judged', 'not_judged | nothing', 'nothing | nothing']);
  });
  it('every difference has its cause: the window alone, or a stored split inside the 21 sessions both read', () => {
    const { parity } = one.said;
    expect([parity.causes, parity.differences, parity.windowAlone.differences]).toEqual([{ split: 40, window: parity.differences - 40 }, parity.apart.length, parity.differences - 40]);
    const on = (s, cause) => parity.apart.filter((d) => d.symbol === s && d.cause === cause).map((d) => d.session);
    // the first 34 nights the count can read, every stock: the count has its 21 sessions and the scan not yet its 55
    const early = SESSIONS.slice(CARD_SEVENTEEN_SESSIONS - 1, CT1_SESSIONS - 1);
    for (const s of ['AAPL', 'CAR', 'MSFT', 'NVDA', 'WMT']) expect(on(s, 'window'), s).toEqual(early);
    expect(parity.apart.filter((d) => early.includes(d.session)).every((d) => d.why === 'insufficient_history' && d.cause === 'window')).toBe(true);
    // a stored split: the cause is the split while it is inside the count's 21 sessions, the window alone for the 34 nights after
    for (const [s, [date]] of Object.entries(SPLITS)) {
      expect([on(s, 'split'), on(s, 'window').filter((d) => d >= date)], s).toEqual([SESSIONS.slice(SESSIONS.indexOf(date), SESSIONS.indexOf(date) + 20), SESSIONS.slice(SESSIONS.indexOf(date) + 20, SESSIONS.indexOf(date) + 54)]);
    }
    // the "not trusted" day: both refuse while the count's 21 sessions hold it, then the scan alone for 34 nights more
    expect(on('HON', 'window').filter((d) => d >= HON_DAY)).toEqual(SESSIONS.slice(SESSIONS.indexOf(HON_DAY) + 21, SESSIONS.indexOf(HON_DAY) + 55));
    expect(one.rows.filter((r) => r.symbol === 'HON' && r.why === 'not_trusted').map((r) => r.session)).toEqual(SESSIONS.slice(SESSIONS.indexOf(HON_DAY), SESSIONS.indexOf(HON_DAY) + 55));
    expect(parity.windowAlone.byTheRowsReason).toEqual({ basis_discontinuity: 34, insufficient_history: 8 * 34, not_trusted: 34, split_in_window: 34 });
    expect(parity.causesBeside.split).toEqual(of(parity.apart.filter((d) => d.cause === 'split'), (d) => `${d.scan} | ${d.count}`));
    // each one says what the scan's own rule answers on the count's 21 sessions: the count's word for the window alone, its refusal for a split
    expect(parity.apart.every((d) => (d.cause === 'window' ? d.onCountWindow === d.count : d.onCountWindow === 'not_judged' && ['split_in_window', 'basis_discontinuity'].includes(d.onCountWindowWhy)))).toBe(true);
    expect(at(SPLITS.KO[0], 20)).toBe(on('KO', 'window').find((d) => d >= SPLITS.KO[0]));
    // the count's fires among those the window alone explains: the scan's own rule finds each on the count's 21 sessions, and
    // its stop and target there were compared with the count's, each one, and are the same
    const fires = parity.apart.filter((d) => d.cause === 'window' && d.count === 'found');
    expect([fires.length > 3, parity.windowAlone.fires, parity.windowAlone.levelsCompared, fires.every((d) => d.onCountWindow === 'found' && d.levelsOnCountWindow.length === 0)]).toEqual([true, fires.length, fires.length, true]);
    expect([parity.windowAlone.levelsApart, parity.windowAlone.levelsApartAt]).toEqual([0, []]);
    expect(parity.apart.filter((d) => !(d.onCountWindow === 'found' && d.count === 'found')).every((d) => d.levelsOnCountWindow === null)).toBe(true);
    for (const d of fires) {
      const short = scanOnCountWindow({ symbol: d.symbol, session: d.session, history: one.data.history[d.symbol], nights: one.data.nights });
      const card = cardSeventeenOn(one.data, d.session)(d.symbol).card;
      expect([short.levels.stop, short.levels.target], `${d.symbol} ${d.session}`).toEqual([card.stop, card.target]);
    }
  });
  it('through the run: a count that says another stop on one of the window\'s fires, and another target on a second, has both told as unexplained, counted, and named with both numbers', () => {
    const was = one.said.parity;
    const fires = was.apart.filter((d) => d.cause === 'window' && d.count === 'found');
    const [a, b] = [fires[0], fires.at(-1)];
    const real = (d) => cardSeventeenOn(one.data, d.session)(d.symbol).card;
    const otherTarget = real(b).target === null ? real(b).stop * 3 : null;
    // the count's own answers, but for these two: its stop a cent lower on the first, its target another on the second
    const cardOn = (data, night) => {
      const own = cardSeventeenOn(data, night);
      return (symbol) => {
        const said = own(symbol);
        if (night === a.session && symbol === a.symbol) return { ...said, card: { ...said.card, stop: said.card.stop - 0.01 } };
        if (night === b.session && symbol === b.symbol) return { ...said, card: { ...said.card, target: otherTarget } };
        return said;
      };
    };
    const taken = contrarianOf({ data: one.data, game: EIGHT, cardOn });
    for (const r of one.rows) taken.add(r);
    const { parity } = taken.done(one.cases);
    const at = (d) => parity.apart.find((x) => x.session === d.session && x.symbol === d.symbol);
    expect([fires.length > 3, a === b]).toEqual([true, false]);
    expect([at(a).cause, at(a).levelsOnCountWindow, at(b).cause, at(b).levelsOnCountWindow]).toEqual(['unexplained', ['stop'], 'unexplained', ['target']]);
    expect([parity.differences, parity.causes]).toEqual([was.differences, { ...was.causes, window: was.causes.window - 2, unexplained: 2 }]);
    // every fire was compared, as before; two differ, and they are no longer among the window's own
    expect({ ...parity.windowAlone, levelsApartAt: null, byTheRowsReason: null }).toEqual({ differences: was.windowAlone.differences - 2, fires: fires.length - 2, levelsCompared: fires.length, levelsApart: 2, levelsApartAt: null, byTheRowsReason: null });
    expect(parity.windowAlone.levelsApartAt).toEqual([
      { session: a.session, symbol: a.symbol, apart: ['stop'], scan: { stop: real(a).stop, target: real(a).target }, count: { stop: real(a).stop - 0.01, target: real(a).target }, cause: 'unexplained' },
      { session: b.session, symbol: b.symbol, apart: ['target'], scan: { stop: real(b).stop, target: real(b).target }, count: { stop: real(b).stop, target: otherTarget }, cause: 'unexplained' },
    ]);
    // the setups both found are as they were: nothing of theirs differs
    expect([parity.levelsCompared, parity.levelsApart, parity.levelsApartAt]).toEqual([was.levelsCompared, {}, []]);
  });
  it('a stop or a target that differs on the count\'s sessions is no window\'s doing: the comparison, one level at a time', () => {
    const card = { stop: 47.25, target: 50.5 };
    expect([shortLevelsApartOf({ stop: 47.25, target: 50.5 }, card), shortLevelsApartOf({ stop: 47.2501, target: 50.5 }, card), shortLevelsApartOf({ stop: 47.25, target: null }, card), shortLevelsApartOf(null, card)]).toEqual([[], ['stop'], ['target'], ['stop', 'target']]);
    expect(shortLevelsApartOf({ stop: 47.25, target: null }, { stop: 47.25, target: null })).toEqual([]);
    const a = { row: { answer: 'not_judged', why: 'insufficient_history', whyBy: 'adapter' }, count: 'found', short: { answer: 'setup', why: null }, splitStored: false };
    expect([causeOf({ ...a, levelsApart: [] }), causeOf({ ...a, levelsApart: null }), causeOf({ ...a, levelsApart: ['stop'] }), causeOf({ ...a, levelsApart: ['target'] })]).toEqual(['window', 'window', null, null]);
  });
  it('the two controls are the count\'s own answers, beside the card\'s and with nothing chosen: `17v` with no volume check, `17l` with the volume at or under the floor', () => {
    const { count } = one.said.controls;
    expect(Object.keys(count)).toEqual(['17', '17v', '17l']);
    const said = SESSIONS.flatMap((d) => { const card = cardSeventeenOn(one.data, d); return EIGHT.map((s) => ({ d, ...card(s) })); });
    for (const [name, key] of [['17', 'card'], ['17v', 'loose'], ['17l', 'literal']]) {
      const fires = said.map((c) => c[key]).filter((c) => c.fire);
      // its fires a night, over the nights it could read: asked again here one stock and night at a time
      const readable = said.filter((c) => !c[key].missing);
      const nights = [...new Set(readable.map((c) => c.d))];
      expect([count[name].nights, saidANight(count[name].aNight)], name).toEqual([nights.length, aNightOf(nights.map((d) => readable.filter((c) => c.d === d && c[key].fire).length))]);
      expect(count[name], name).toMatchObject({
        readable: said.filter((c) => !c[key].missing).length, found: fires.length, usableStop: fires.filter((c) => c.valid).length, withTarget: fires.filter((c) => c.ordered).length,
        rewardAtLeastRisk: fires.filter((c) => c.qualifies).length, rewardAndStopInside: fires.filter((c) => c.qualifies && c.test.short === 'inside').length,
        stopBand: { tight: fires.filter((c) => c.test.short === 'tight').length, inside: fires.filter((c) => c.test.short === 'inside').length, wide: fires.filter((c) => c.test.short === 'wide').length },
      });
    }
    // no volume here is exactly at the floor, so the two volume sides share nothing and make the whole
    expect([count['17'].found + count['17l'].found, count['17'].found > 10, count['17l'].found > 10]).toEqual([count['17v'].found, true, true]);
  });
  it('a difference with none of the causes is named, stock by stock and night by night, and never dropped', () => {
    // the count is handed another close than the row was made from: a setup's own, that night, under its floor
    const row = one.rows.find((r) => r.answer === 'setup' && EIGHT.includes(r.symbol) && !Object.hasOwn(SPLITS, r.symbol) && r.symbol !== 'HON');
    const { symbol, session } = row;
    const h = one.data.history[symbol];
    const bar = h.byDate.get(session);
    const close = Math.round((row.entry.facts.floor - 0.05) * 100) / 100;
    const other = { ...one.data, history: { ...one.data.history, [symbol]: { ...h, byDate: new Map(h.byDate).set(session, { ...bar, close }) } } };
    const taken = contrarianOf({ data: other, game: EIGHT });
    for (const r of one.rows) taken.add(r);
    const { parity } = taken.done(one.cases);
    const odd = parity.apart.filter((d) => d.cause === 'unexplained');
    // the scan's own rule on the count's 21 sessions agrees with the count there, and it is still no window's doing: the row was judged
    expect(odd[0]).toEqual({ session, symbol, scan: 'found', why: null, failed: null, count: 'nothing', countWhy: null, onCountWindow: 'nothing', onCountWindowWhy: 'no_reclaim', levelsOnCountWindow: null, cause: 'unexplained' });
    expect([parity.causes.unexplained, parity.causes.split, new Set(odd.map((d) => d.symbol)), odd.every((d) => d.session >= session)]).toEqual([odd.length, 40, new Set([symbol]), true]);
  });
  it('the count must give its own record again, and every setup both found must have its levels compared: else the run stops', () => {
    const { count } = one.said.controls;
    const again = (recorded, cases = one.cases) => { const t = contrarianOf({ data: one.data, game: EIGHT, recorded }); for (const r of one.rows) t.add(r); return () => t.done(cases); };
    const own = { readable: count['17'].readable, found: count['17'].found, median: count['17'].aNight.median, '17v': count['17v'].found, '17l': count['17l'].found };
    expect(again(own)().parity.recorded).toEqual(own);
    for (const k of Object.keys(own)) expect(again({ ...own, [k]: own[k] + 1 }), k).toThrow('does not give its own record again');
    expect(again(null, one.cases.filter((c) => c.symbol !== one.cases.find((x) => EIGHT.includes(x.symbol)).symbol))).toThrow('have a case');
    // over the game's own stocks the record is asked for without being told
    expect(CARD_SEVENTEEN).toEqual({ readable: 50_800, found: 900, median: 2, '17v': 2_696, '17l': 1_796 });
    expect(() => contrarianOf({ data: one.data }).done([])).toThrow(/for \{"readable":50800,"found":900,"median":2,"17v":2696,"17l":1796\}/);
    // by what the list holds, not by which list it is in memory: a copy of the game's stocks, in another order, is held to the record too
    expect(() => contrarianOf({ data: one.data, game: [...GAME_STOCKS].reverse() }).done([])).toThrow('does not give its own record again');
    // and a list that is not the game's is not: one stock fewer, or one of them twice in place of another
    for (const other of [GAME_STOCKS.slice(1), [GAME_STOCKS[1], ...GAME_STOCKS.slice(1)]]) expect(contrarianOf({ data: one.data, game: other }).done([]).parity.recorded).toBe(null);
  });
  it('a cause is given only when it can make the difference', () => {
    const refused = (why, whyBy = 'adapter') => ({ answer: 'not_judged', why, whyBy });
    const short = (answer, why = null) => ({ answer, why });
    // the window alone: the scan refused for its window, and on the count's sessions it says what the count says
    expect([causeOf({ row: refused('insufficient_history'), count: 'found', short: short('setup'), splitStored: false }), causeOf({ row: refused('not_trusted', 'not_trusted'), count: 'nothing', short: short('nothing_yet'), splitStored: true })]).toEqual(['window', 'window']);
    expect(causeOf({ row: refused('split_in_window', 'splits'), count: 'not_judged', short: short('not_judged', 'unusable_volume'), splitStored: false })).toBe('window');
    // not when the scan's own rule on those sessions says another thing than the count
    expect([causeOf({ row: refused('insufficient_history'), count: 'found', short: short('nothing_yet'), splitStored: false }), causeOf({ row: refused('missing_bar'), count: 'nothing', short: short('not_judged', 'missing_bar'), splitStored: true })]).toEqual([null, null]);
    // the split: the scan still refuses for it on the count's sessions, and one is stored there. The row's word alone is not enough
    expect([causeOf({ row: refused('split_in_window', 'splits'), count: 'nothing', short: short('not_judged', 'split_in_window'), splitStored: true }), causeOf({ row: refused('basis_discontinuity'), count: 'found', short: short('not_judged', 'basis_discontinuity'), splitStored: true })]).toEqual(['split', 'split']);
    expect([causeOf({ row: refused('split_in_window', 'splits'), count: 'nothing', short: short('not_judged', 'split_in_window'), splitStored: false }), causeOf({ row: refused('split_unverified', 'splits'), count: 'nothing', short: short('not_judged', 'split_unverified'), splitStored: true })]).toEqual([null, null]);
    // a row the scan judged, or refused for a reading of its own, never parts for the window's sake
    for (const row of [{ answer: 'setup', why: null, whyBy: null }, { answer: 'nothing_yet', why: null, whyBy: null }, refused('unusable_volume', 'evaluator')]) {
      expect(['found', 'nothing', 'not_judged'].map((count) => causeOf({ row, count, short: short({ found: 'setup', nothing: 'nothing_yet', not_judged: 'not_judged' }[count]), splitStored: true }))).toEqual([null, null, null]);
    }
  });
  it('the scan\'s own rule on the count\'s 21 sessions: the same three checks on the same numbers, and the scan\'s own refusals', () => {
    const { data, rows } = one;
    const ask = (symbol, session) => scanOnCountWindow({ symbol, session, history: data.history[symbol], nights: data.nights });
    // every row the scan judged on 55 sessions has the same answer and reason on 21: nothing the family reads is older
    const judged = rows.filter((r) => r.answer !== 'not_judged');
    expect(judged.filter((r) => { const a = ask(r.symbol, r.session); return a.answer !== r.answer || a.failed !== r.failed; })).toEqual([]);
    // 21 sessions are enough for it from the 21st night, and not before
    expect([ask('AAPL', SESSIONS[19]), ask('AAPL', SESSIONS[20])].map((a) => [a.answer, a.why])).toEqual([['not_judged', 'insufficient_history'], [ask('AAPL', SESSIONS[20]).answer, null]]);
    expect(ask('AAPL', SESSIONS[20]).answer).not.toBe('not_judged');
    // a stored split is refused there from its night to the 20th after; the listed day for 21 nights
    const refusedOn = (symbol, from, n) => SESSIONS.slice(SESSIONS.indexOf(from) - 1, SESSIONS.indexOf(from) + n + 1).map((d) => ask(symbol, d).answer === 'not_judged');
    expect(refusedOn('KO', SPLITS.KO[0], 20)).toEqual([false, ...Array(20).fill(true), false]);
    expect(refusedOn('HON', HON_DAY, 21)).toEqual([false, ...Array(21).fill(true), false]);
  });
  it('each level is compared with the count\'s, one at a time', () => {
    const { cases, data } = one;
    const card = (c) => cardSeventeenOn(data, c.signalSession)(c.symbol).card;
    const both = cases.filter((c) => EIGHT.includes(c.symbol) && card(c).fire);
    const kase = both.find((c) => c.closeCheck.passed);
    expect(both.map((c) => levelsApartOf(c, card(c))).filter((l) => l.length > 0)).toEqual([]);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, stop: kase.levels.stop + 0.01 } }, card(kase))).toEqual(['stop']);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, target: kase.levels.target + 0.01 } }, card(kase))).toEqual(['target']);
    expect(levelsApartOf({ ...kase, levels: { ...kase.levels, target: null } }, card(kase))).toEqual(['target', 'ordered']);
    expect(levelsApartOf({ ...kase, closeCheck: { passed: false } }, card(kase))).toEqual(['reward']);
    expect(levelsApartOf({ ...kase, stopBand: { side: kase.stopBand.side === 'inside' ? 'above' : 'inside' } }, card(kase))).toEqual(['band']);
    // and the run compares every setup both found, the last of them too: a stop moved on the last and a target taken from one in
    // the middle are counted, each by its name, and each is named with its stock, its night and both numbers
    const withTarget = both.filter((c) => c.levels.target !== null);
    const middle = withTarget[Math.floor(withTarget.length / 2)];
    const last = both.at(-1) === middle ? both.at(-2) : both.at(-1);
    const moved = cases.map((c) => (c === last ? { ...c, levels: { ...c.levels, stop: c.levels.stop - 0.01 } } : c === middle ? { ...c, levels: { ...c.levels, target: null } } : c));
    const parityWith = (theCases) => { const taken = contrarianOf({ data, game: EIGHT }); for (const r of one.rows) taken.add(r); return taken.done(theCases).parity; };
    const parity = parityWith(moved);
    const SIDE = { below: 'tight', inside: 'inside', above: 'wide' };
    const scanSays = (c) => ({ reward: c.closeCheck.passed === true, band: SIDE[c.stopBand.side] });
    const countSays = (c) => ({ reward: card(c).qualifies, band: card(c).test.short });
    expect([both.length > 10, cases.indexOf(last) > cases.indexOf(middle)]).toEqual([true, true]);
    expect(parity).toMatchObject({ levelsCompared: both.length, levelsApart: { ordered: 1, stop: 1, target: 1 } });
    expect(parity.levelsApartAt).toEqual([
      { session: middle.signalSession, symbol: middle.symbol, apart: ['target', 'ordered'], scan: { stop: middle.levels.stop, target: null, ...scanSays(middle) }, count: { stop: card(middle).stop, target: card(middle).target, ...countSays(middle) }, cause: 'unexplained' },
      { session: last.signalSession, symbol: last.symbol, apart: ['stop'], scan: { stop: last.levels.stop - 0.01, target: last.levels.target, ...scanSays(last) }, count: { stop: card(last).stop, target: card(last).target, ...countSays(last) }, cause: 'unexplained' },
    ]);
    // the differences of the answers are as they were: a level that differs is told beside them, never among them
    expect([parity.differences, parity.causes]).toEqual([one.said.parity.differences, one.said.parity.causes]);
    // every one of them, none skipped: with each setup's stop moved a cent, each is named, in the cases' order
    const every = parityWith(cases.map((c) => (both.includes(c) ? { ...c, levels: { ...c.levels, stop: c.levels.stop - 0.01 } } : c)));
    expect(every.levelsApartAt.map((x) => [x.session, x.symbol, x.apart])).toEqual(both.map((c) => [c.signalSession, c.symbol, ['stop']]));
    expect(every.levelsApart).toEqual({ stop: both.length });
    // a side of the band that differs, with the same two numbers: the record says each side's word, so it can be read
    const other = kase.stopBand.side === 'inside' ? 'above' : 'inside';
    const [flipped] = parityWith(cases.map((c) => (c === kase ? { ...c, stopBand: { ...c.stopBand, side: other } } : c))).levelsApartAt;
    expect(flipped).toEqual({ session: kase.signalSession, symbol: kase.symbol, apart: ['band'], scan: { stop: kase.levels.stop, target: kase.levels.target, reward: true, band: SIDE[other] }, count: { stop: card(kase).stop, target: card(kase).target, ...countSays(kase) }, cause: 'unexplained' });
    expect(flipped.scan.band).not.toBe(flipped.count.band);
    // and a reward that differs alone: the scan's word is the case's own, the count's is the count's
    const [paid] = parityWith(cases.map((c) => (c === kase ? { ...c, closeCheck: { ...c.closeCheck, passed: false } } : c))).levelsApartAt;
    expect([card(kase).qualifies, paid.apart, paid.scan.reward, paid.count.reward, paid.scan.band, paid.count.band]).toEqual([true, ['reward'], false, true, SIDE[kase.stopBand.side], card(kase).test.short]);
  });
});
