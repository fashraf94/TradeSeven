// api/_utils/planPicture/replay.test.js
//
// Monitoring in tabs, the server half, Part E: THE PATTERN'S REPLAY over stored worlds of two nights, a plan followed on S and read
// some sessions later. Every row, split check and bar is made by the jobs' own functions (__fixtures__/worlds.js laterWorld).
// Held here: the picture of the night the plan came in is the very one its page drew that night; each reason for having none;
// the days since are the stored bars; tonight's numbers are the stored row's; the levels' lists and distances, against rules
// and arithmetic written apart from the code; what is read, and whose plan it is. The route's rows are in answer.route.test.js.

import { describe, it, expect, vi } from 'vitest';

const state = vi.hoisted(() => ({ on: true }));
vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => state.on }));
// Some rows draw every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

import {
  EVENING_OF_S, MADE_OF, PLAYER, S, SPLITS, dateWrongIf, indicatedFor, laterWorld, makeScanDb, otherPlan, otherRow, planOn, priceWrongIf, reportDates, sessionsAfter, worldOf,
} from './__fixtures__/worlds.js';
import { REFUSALS, REPLAY_WHY } from './model.js';
import { readPatternReplay, readPlanPicture } from './reader.js';

const TODAY = '2026-12-26';
const ask = (w, a = {}) => readPatternReplay(() => w.db, { uid: PLAYER, plan: w.plan, startDay: S, todayEt: TODAY, ...a });
const replayOf = async (w, a) => { const r = await ask(w, a); expect(r.ok, JSON.stringify(r)).toBe(true); return r.patternReplay; };
const pageOf = async (w) => (await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan })).picture;
/** Three sessions after S, to 24 Dec 2026: up, then two days down. */
const DAYS = [[100, 101.2], [101, 99.1], [99, 98.3]];
const flat = (n, at = 100) => Array.from({ length: n }, () => [at, at]);
/** The worlds a replay is built for: every one but a Contrarian's (held.js; its own rows are below). */
const REPLAYED = Object.keys(MADE_OF).filter((name) => MADE_OF[name].family !== 'ct1');
const rowOf = (w, night = w.night, family = w.made.family) => w.docs[`setupScanRows/${night}_${w.made.symbol}_${family}`];
/** The same world with one stored row changed. */
const withRow = (w, id, change) => { const row = structuredClone(w.docs[`setupScanRows/${id}`]); change(row); const docs = { ...w.docs, [`setupScanRows/${id}`]: row }; return { ...w, docs, db: makeScanDb(docs) }; };
const without = (w, path) => { const { [path]: gone, ...docs } = w.docs; expect(gone, path).toBeDefined(); return { ...w, docs, db: makeScanDb(docs) }; };

describe('the night the plan came in', () => {
  it('its picture is the one the plan\'s own page drew that night, whole, in every world that has one', async () => {
    const seen = { drawn: [], none: [] };
    for (const name of REPLAYED) {
      const page = await pageOf(worldOf(name));
      const { then } = await replayOf(laterWorld(name, { later: DAYS }));
      expect(then.night, name).toBe(S);
      if (page.state === 'not_available') { expect([name, then.picture, typeof then.why]).toEqual([name, null, 'string']); seen.none.push(name); continue; }
      expect(then, name).toEqual({ night: S, picture: page, why: null });
      seen.drawn.push(name);
    }
    expect(seen.drawn).toEqual(expect.arrayContaining(['T1', 'T2', 'T3', 'T4', 'T7', 'T8', 'D1', 'D2', 'D4', 'D5', 'D6', 'D7', 'T1split', 'D1split', 'splitInside', 'fundSplit']));
    expect(seen.none.length).toBeGreaterThan(5);
  });
  it('the three cases the drawing has: a whole pattern hands its stop and target on, part of one neither, and with nothing kept the rest still answers', async () => {
    const whole = await replayOf(laterWorld('T1', { later: DAYS }));
    expect([whole.then.picture.steps.map((s) => s.holds), whole.now.stop, whole.now.target]).toEqual([
      [true, true, true, true, true, true], { value: 96.7459, text: '$96.75', why: null }, { value: 108.4, text: '$108.40', why: null },
    ]);
    const part = await replayOf(laterWorld('T4', { later: DAYS }));
    const none = { value: null, text: null, why: 'a_step_before_does_not_hold' };
    expect([part.then.picture.steps.map((s) => s.holds), part.now.stop, part.now.target]).toEqual([[true, true, false, null, null, null], none, none]);
    expect([...part.hurdles, ...part.below, ...part.passed].map((l) => l.code).sort()).toEqual(['high20', 'sma20', 'sma50']);
    // followed before the scan kept its first night
    const [before] = [MADE_OF.T1.bars.map((b) => b.date).filter((d) => d < S)[0]];
    const kept = await replayOf(laterWorld('T1', { later: DAYS }), { startDay: before });
    expect(kept.then).toEqual({ night: before, picture: null, why: 'row_not_kept' });
    expect([kept.now.close, kept.now.stop, kept.now.target]).toEqual([whole.now.close, { value: null, text: null, why: 'row_not_kept' }, { value: null, text: null, why: 'row_not_kept' }]);
    expect(kept.since.days).toEqual([expect.objectContaining({ date: before }), ...whole.since.days]);
    expect([kept.hurdles.map((l) => l.code), kept.below.map((l) => l.code), kept.labels]).toEqual([['high20'], ['sma20', 'sma50'], ['Look only']]);
  });
  it('on the night itself it is tonight\'s own picture, and the one day since is that night\'s', async () => {
    const w = laterWorld('T1', { later: [] });
    const { then, since, now } = await replayOf(w);
    expect([then.picture, since.days.map((d) => d.date), since.why, now.night]).toEqual([await pageOf(worldOf('T1')), [S], null, S]);
  });
  it('its marks are the form\'s as it was followed, not where the plan\'s next check has moved since', async () => {
    const fields = { wrongIf: dateWrongIf('2027-01-15') };
    const w = laterWorld('T1', { later: DAYS, plan: { ...planOn('AAPL', { fields }), createdAt: EVENING_OF_S, nextCheck: { date: '2027-02-02', rule: 'default', what: 'x' } } });
    const { then } = await replayOf(w);
    expect([then.picture.plan.nextCheck, then.picture.plan.wrongIfDate]).toEqual([{ date: w.plan.research.fields.nextCheck.date, why: null }, { date: '2027-01-15', why: null }]);
    expect(w.plan.research.fields.nextCheck.date).not.toBe('2027-02-02');
  });
  it('the plan\'s own price level is on it, and is withheld when the stock has split since it was set', async () => {
    const fields = { wrongIf: priceWrongIf() };
    const plan = { ...planOn('AAPL', { fields }), createdAt: EVENING_OF_S };
    expect((await replayOf(laterWorld('T1', { later: DAYS, plan }))).then.picture.plan.wrongIf).toMatchObject({ level: 92.37, text: '$92.37', why: null });
    // a split stored for a day after tonight's: that night's own prices still stand, and the level does not
    const w = laterWorld('T1', { later: DAYS, plan });
    const year = structuredClone(w.docs['dailyBars/AAPL_2026']);
    year.splits['2026-12-28'] = { ratio: 2, split: '2.000000/1.000000' };
    const { then, since } = await replayOf({ ...w, db: makeScanDb({ ...w.docs, 'dailyBars/AAPL_2026': year }) });
    expect([then.picture.state, then.picture.plan.wrongIf.why, since.restated]).toEqual(['found', 'split_since_it_was_set', false]);
  });
});

describe('no picture of that night, each by its own code', () => {
  const [D22, D23] = sessionsAfter(S, 2);
  const HALF = [[100, 101.2], [50.5, 49.55], [49.5, 49.15]];
  const cases = [
    ['a plan with no time that can be read', 'start_not_known', () => laterWorld('T1', { later: DAYS }), { startDay: null }, 'start_not_known'],
    ['a plan followed after the scan\'s latest finished night', 'night_not_finished', () => laterWorld('T1', { later: DAYS }), { startDay: '2026-12-28' }, 'night_not_finished'],
    ['no row kept of the stock that night', 'row_not_kept', () => without(laterWorld('T1', { later: DAYS }), `setupScanRows/${S}_AAPL_tf1`), {}, null],
    ['a row made by another version of the scan', 'row_of_other_rules', () => withRow(laterWorld('T1', { later: DAYS }), `${S}_AAPL_tf1`, (row) => { row.scan.version = 'setup-scan/0'; }), {}, null],
    ['a row made by other rules', 'row_of_other_rules', () => withRow(laterWorld('T1', { later: DAYS }), `${S}_AAPL_tf1`, (row) => { row.scan.ruleSet.setupVersion = 'tf-setup-v0'; }), {}, null],
    ['a stored split in between', 'split_since', () => laterWorld('T1', { later: HALF, splits: [SPLITS.twoForOne(D23)] }), {}, null],
    ['a split on the first day after', 'split_since', () => laterWorld('T1', { later: [[50, 50.6], [50.5, 49.55], [49.5, 49.15]], splits: [SPLITS.twoForOne(D22)] }), {}, null],
    ['a split with no ratio in between', 'split_since', () => laterWorld('T1', { later: HALF, answers: { [D23]: indicatedFor('AAPL') } }), {}, 'split_no_exact_ratio'],
    ['a day in between nobody can say of', 'split_not_known', () => laterWorld('T1', { later: DAYS, answers: { [D23]: null } }), {}, 'splits_unknown'],
    ['a day in between with no bar', 'split_not_known', () => laterWorld('T1', { later: [[100, 101.2], null, [99, 98.3]] }), {}, 'missing_bar'],
    ['no stored split check for tonight', 'split_not_known', () => without(laterWorld('T1', { later: DAYS }), 'dailyRiskFacts/2026-12-24_AAPL'), {}, 'split_check_not_held'],
    ['no stored split check for that night', 'split_check_not_held', () => without(laterWorld('T1', { later: DAYS }), `dailyRiskFacts/${S}_AAPL`), {}, null],
    ['stored prices that changed after the row was made', 'differs_from_the_row', () => { const w = laterWorld('T1', { later: DAYS }); const year = structuredClone(w.docs['dailyBars/AAPL_2026']); year.bars[S].close = 100.41; return { ...w, db: makeScanDb({ ...w.docs, 'dailyBars/AAPL_2026': year }) }; }, {}, null],
    ['a row that lacks a number a step needs', 'row_not_understood', () => withRow(laterWorld('T1', { later: DAYS }), `${S}_AAPL_tf1`, (row) => { delete row.readings['tf1/low3_min']; }), {}, null],
  ];
  it.each(cases)('%s: %s', async (_what, code, world, a, noDays) => {
    const w = world();
    const { then, since, now, below, hurdles, passed } = await replayOf(w, a);
    const night = Object.hasOwn(a, 'startDay') ? a.startDay : S;
    expect([then, since.from, since.why]).toEqual([{ night, picture: null, why: code }, night, noDays]);
    expect(since.days.length > 0).toBe(noDays === null);
    // with no picture there is no stop and no target, for the same reason, and none in the lists
    const gone = { value: null, text: null, why: code };
    expect([now.stop, now.target, [...below, ...hurdles, ...passed].filter((l) => ['stop', 'target'].includes(l.code))]).toEqual([gone, gone, []]);
  });
  it('too long ago: past what the stored split check asked about, no day is said and no picture drawn; on its first day both still are', async () => {
    // the check asks about 122 sessions: S is the first of them 121 sessions on
    const at = async (n) => { const { then, since } = await replayOf(laterWorld('T1', { later: flat(n) }), { todayEt: '2027-06-20' }); return [then.why, then.picture?.state ?? null, since.why, since.days.length]; };
    expect(await at(121)).toEqual([null, 'found', null, 122]);
    expect(await at(122)).toEqual(['too_long_ago', null, 'too_long_ago', 0]);
    expect(REPLAY_WHY.tooLongAgo).toBe('too_long_ago');
  });
  it('a check that asked about fewer sessions is taken at its word, and one that names none has said nothing', async () => {
    const w = laterWorld('T1', { later: DAYS });
    const path = 'dailyRiskFacts/2026-12-24_AAPL';
    const checked = (change) => { const doc = structuredClone(w.docs[path]); change(doc.facts.unusualMove); return replayOf({ ...w, db: makeScanDb({ ...w.docs, [path]: doc }) }); };
    expect((await checked((f) => { f.window.sessions = 3; f.window.from = '2026-12-22'; })).then.why).toBe('too_long_ago');
    expect((await checked((f) => { f.window.sessions = 4; f.window.from = S; })).then.why).toBeNull();
    const bare = await checked((f) => { delete f.window; });
    expect([bare.then.why, bare.since.why, bare.since.days]).toEqual(['split_not_known', 'split_check_not_held', []]);
  });
});

describe('the days since', () => {
  it('the stored bars from that night to tonight\'s, both included, the oldest first', async () => {
    const w = laterWorld('T1', { later: DAYS });
    const { since } = await replayOf(w);
    const { bars } = w.docs['dailyBars/AAPL_2026'];
    const days = [S, ...sessionsAfter(S, 3)];
    expect(since).toEqual({ from: S, through: w.night, restated: false, splits: [], days: days.map((date) => { const { open, high, low, close, volume } = bars[date]; return { date, open, high, low, close, volume }; }), why: null });
    expect(since.days.map((d) => d.close)).toEqual([100.4, 101.2, 99.1, 98.3]);
  });
  it('across a stored split the days before it are restated by its ratio, and it is named; tonight\'s numbers are then the scan\'s to withhold', async () => {
    const [, D23] = sessionsAfter(S, 2);
    const w = laterWorld('T1', { later: [[100, 101.2], [50.5, 49.55], [49.5, 49.15]], splits: [SPLITS.twoForOne(D23)] });
    const { since, now, hurdles, below, passed, reportDay } = await replayOf(w);
    expect(since).toMatchObject({ restated: true, splits: [{ date: D23, ratio: 2, text: '2' }], why: null });
    expect(since.days.map((d) => [d.close, d.volume])).toEqual([[50.2, 2_000_000], [50.6, 2_200_000], [49.55, 1_100_000], [49.15, 1_100_000]]);
    const why = rowOf(w).readings['tf1/close'].why;
    const withheld = { value: null, text: null, why };
    expect([why, rowOf(w).answer]).toEqual(['basis_discontinuity', 'not_judged']);
    expect([now.close, now.sma20, now.sma50, now.sma50_5ago, now.high20]).toEqual([withheld, withheld, withheld, withheld, withheld]);
    expect([hurdles, below, passed, reportDay]).toEqual([[], [], [], null]);
  });
  it('across two stored splits both are named, the older first, and each day is restated by those after it', async () => {
    const [D22, D23] = sessionsAfter(S, 2);
    const { since } = await replayOf(laterWorld('T1', { later: [[50, 50.6], [25.2, 24.8], [24.7, 24.6]], splits: [SPLITS.twoForOne(D22), SPLITS.twoForOne(D23)] }));
    expect(since).toMatchObject({ restated: true, splits: [{ date: D22, ratio: 2, text: '2' }, { date: D23, ratio: 2, text: '2' }], why: null });
    expect(since.days.map((d) => [d.close, d.volume])).toEqual([[25.1, 4_000_000], [25.3, 2_200_000], [24.8, 1_100_000], [24.6, 1_100_000]]);
  });
  it('they run across the new year', async () => {
    const { since } = await replayOf(laterWorld('T1', { later: flat(9) }), { todayEt: '2027-01-06' });
    expect([since.days.length, since.days.at(-1).date, since.days.filter((d) => d.date > '2026-12-31').length]).toEqual([10, '2027-01-05', 2]);
  });
});

describe('tonight\'s numbers', () => {
  it('a Trend Follower\'s are the stored row\'s five readings, each as its lines write it', async () => {
    const w = laterWorld('T1', { later: DAYS });
    const { now } = await replayOf(w);
    const stored = Object.fromEntries(['close', 'sma20', 'sma50', 'sma50_5ago', 'high20_prior'].map((n) => [n, rowOf(w).readings[`tf1/${n}`].value]));
    expect(stored).toEqual({ close: 98.3, sma20: 98.23, sma50: 93.862, sma50_5ago: 92.45, high20_prior: 108.4 });
    expect(Object.values(stored)).toEqual(['close', 'sma20', 'sma50', 'sma50_5ago', 'high20'].map((n) => now[n].value));
    expect([now.night, now.close.text, now.sma20.text, now.sma50.text, now.sma50_5ago.text, now.high20.text]).toEqual([w.night, '$98.30', '$98.23', '$93.86', '$92.45', '$108.40']);
  });
  it('a Diversifier\'s own row holds three; the 20-day average and the 50-day five sessions back are the momentum scan\'s of the same night', async () => {
    const w = laterWorld('D1', { later: DAYS });
    const { now } = await replayOf(w);
    const [own, beside] = [rowOf(w).readings, rowOf(w, w.night, 'tf1').readings];
    expect([now.close.value, now.sma50.value, now.high20.value]).toEqual([own['dv1/close'].value, own['dv1/sma50'].value, own['dv1/high20_prior'].value]);
    expect([now.sma20.value, now.sma50_5ago.value]).toEqual([beside['tf1/sma20'].value, beside['tf1/sma50_5ago'].value]);
    for (const name of ['close', 'sma20', 'sma50', 'sma50_5ago', 'high20']) expect([name, now[name].why, now[name].value > 0]).toEqual([name, null, true]);
  });
  it.each([
    ['is not kept for that night', (w) => without(w, `setupScanRows/${w.night}_CSCO_tf1`), 'row_not_kept'],
    ['is of a night the momentum scan has not finished', (w) => ({ ...w, db: makeScanDb({ ...w.docs, 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: S, lastFinishedAt: 'x' } }) }), 'row_not_kept'],
    ['was made by another version of the scan', (w) => withRow(w, `${w.night}_CSCO_tf1`, (row) => { row.scan.version = 'setup-scan/0'; }), 'row_of_other_rules'],
    ['has another close', (w) => withRow(w, `${w.night}_CSCO_tf1`, (row) => { row.readings['tf1/close'].value += 0.01; }), 'differs_from_the_row'],
    ['has another 50-day average', (w) => withRow(w, `${w.night}_CSCO_tf1`, (row) => { row.readings['tf1/sma50'].value += 0.01; }), 'differs_from_the_row'],
    ['withholds its own close', (w) => withRow(w, `${w.night}_CSCO_tf1`, (row) => { row.readings['tf1/close'] = { value: null, from: null, to: null, why: 'splits_unknown' }; }), 'splits_unknown'],
  ])('when the momentum row %s: those two are left out by name, and the three of its own row stand', async (_what, change, why) => {
    const { now, below, hurdles, passed } = await replayOf(change(laterWorld('D1', { later: DAYS })));
    const gone = { value: null, text: null, why };
    expect([now.sma20, now.sma50_5ago, now.close.why, now.sma50.why, now.high20.why]).toEqual([gone, gone, null, null, null]);
    expect([...below, ...hurdles, ...passed].map((l) => l.code).sort()).toEqual(['high20', 'sma50', 'stop', 'target']);
  });
  it('when its own row withholds the close: the two borrowed averages go with it though the momentum row is whole, and no level is placed', async () => {
    const w = withRow(laterWorld('D1', { later: DAYS }), '2026-12-24_CSCO_dv1', (row) => { row.readings['dv1/close'] = { value: null, from: null, to: null, why: 'splits_unknown' }; });
    const { now, below, hurdles, passed } = await replayOf(w);
    const gone = { value: null, text: null, why: 'splits_unknown' };
    expect([now.night, now.close, now.sma20, now.sma50_5ago, now.sma50.why, now.high20.why]).toEqual(['2026-12-24', gone, gone, gone, null, null]);
    expect([hurdles, below, passed]).toEqual([[], [], []]);
  });
  it('a later night the momentum scan has finished does not change which row is read', async () => {
    const w = laterWorld('D1', { later: DAYS });
    const ahead = { ...w, db: makeScanDb({ ...w.docs, 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: '2026-12-28', lastFinishedAt: 'x' } }) };
    expect((await replayOf(ahead)).now).toEqual((await replayOf(w)).now);
  });
});

// The rules of the three lists and the distance, written again from the prompt's words and the plan thread's ruling 9.
const digitsOf = (n) => { const [whole, part = ''] = String(n).split('.'); return BigInt(whole + part.padEnd(12, '0')); };
/** |level − close| as a percent of the close on the two numbers' own digits: one decimal, half up; two when that would say 0.0. */
function percentOf(level, close) {
  const [l, c] = [digitsOf(level), digitsOf(close)];
  const d = l > c ? l - c : c - l;
  if (d === 0n) return '0.0%';
  const tenths = (d * 2000n + c) / (2n * c);
  if (tenths > 0n) return `${tenths / 10n}.${tenths % 10n}%`;
  const hundredths = (d * 20_000n + c) / (2n * c);
  return hundredths > 0n ? `0.0${hundredths}%` : null;
}
function listsBy({ close, ...levels }) {
  const above = (code) => digitsOf(levels[code]) > digitsOf(close);
  const all = Object.keys(levels).filter((code) => levels[code] !== null);
  return {
    hurdles: all.filter((code) => code !== 'stop' && above(code)).sort((a, b) => levels[a] - levels[b]),
    below: all.filter((code) => ['stop', 'sma20', 'sma50'].includes(code) && !above(code)).sort((a, b) => levels[b] - levels[a]),
    passed: all.filter((code) => (code === 'stop' ? above(code) : ['target', 'high20'].includes(code) && !above(code))).sort((a, b) => levels[b] - levels[a]),
  };
}
describe('the levels against tonight\'s close', () => {
  const w = laterWorld('T1', { later: DAYS });
  /** The replay with tonight's stored readings set to these numbers; the stop is 96.7459 and the target 108.4. */
  const at = ({ close, sma20, sma50, high20 }) => replayOf(withRow(w, `${w.night}_AAPL_tf1`, (row) => {
    for (const [name, value] of Object.entries({ close, sma20, sma50, high20_prior: high20 })) row.readings[`tf1/${name}`] = { ...row.readings[`tf1/${name}`], value };
  }));
  it('in words: the nearest hurdle first, the averages and the stop under the close, and what has been reached apart', async () => {
    const up = await at({ close: 100, sma20: 103.5, sma50: 101, high20: 110 });
    expect(up.hurdles).toEqual([
      { code: 'sma50', value: 101, text: '$101.00', away: '1.0%' }, { code: 'sma20', value: 103.5, text: '$103.50', away: '3.5%' },
      { code: 'target', value: 108.4, text: '$108.40', away: '8.4%' }, { code: 'high20', value: 110, text: '$110.00', away: '10.0%' },
    ]);
    expect([up.below, up.passed]).toEqual([[{ code: 'stop', value: 96.7459, text: '$96.75', away: '3.3%' }], []]);
    const under = await at({ close: 95, sma20: 97, sma50: 94, high20: 94.5 });
    expect([under.hurdles.map((l) => l.code), under.below.map((l) => l.code), under.passed.map((l) => [l.code, l.away])]).toEqual([['sma20', 'target'], ['sma50'], [['stop', '1.8%'], ['high20', '0.5%']]]);
    const over = await at({ close: 109, sma20: 104, sma50: 99, high20: 108.4 });
    expect([over.hurdles, over.below.map((l) => l.code), over.passed.map((l) => l.code)]).toEqual([[], ['sma20', 'sma50', 'stop'], ['high20', 'target']]);
  });
  it('exactly at the close is at it, never above: 0.0%, and a distance too small to write in two decimals says none', async () => {
    const { below, passed, hurdles } = await at({ close: 108.4, sma20: 108.4, sma50: 108.401, high20: 108.4 });
    expect([below[0], passed, hurdles]).toEqual([
      { code: 'sma20', value: 108.4, text: '$108.40', away: '0.0%' }, [{ code: 'high20', value: 108.4, text: '$108.40', away: '0.0%' }, { code: 'target', value: 108.4, text: '$108.40', away: '0.0%' }],
      [{ code: 'sma50', value: 108.401, text: '$108.40', away: null }],
    ]);
  });
  it('over a few hundred sets of numbers, the same lists and the same distances as those rules say', async () => {
    // a small fixed generator, so every run asks the same
    let seed = 20261225;
    const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const near = (centre, spread, places) => Number((centre + (next() - 0.5) * spread).toFixed(places));
    const seen = new Set();
    for (let i = 0; i < 300; i += 1) {
      const close = near(102, 24, i % 3 === 0 ? 4 : 2);
      const set = { close, sma20: i % 11 === 0 ? close : near(close, 8, 4), sma50: near(close, 12, 4), high20: i % 7 === 0 ? 108.4 : near(close + 3, 10, 2) };
      const answer = await at(set);
      const levels = { ...set, stop: 96.7459, target: 108.4 };
      const lists = listsBy(levels);
      for (const list of ['hurdles', 'below', 'passed']) {
        // two levels at one price may stand either way round
        expect([list, answer[list].map((l) => l.value)], JSON.stringify(set)).toEqual([list, lists[list].map((code) => levels[code])]);
        expect(answer[list].map((l) => l.code).sort(), JSON.stringify(set)).toEqual([...lists[list]].sort());
        for (const l of answer[list]) { expect([l.code, l.value, l.away], JSON.stringify(set)).toEqual([l.code, levels[l.code], percentOf(levels[l.code], close)]); seen.add(`${list}:${l.code}`); }
      }
    }
    expect([...seen].sort()).toEqual(['below:sma20', 'below:sma50', 'below:stop', 'hurdles:high20', 'hurdles:sma20', 'hurdles:sma50', 'hurdles:target', 'passed:high20', 'passed:stop', 'passed:target']);
  });
});

describe('the report day', () => {
  const dayFor = async (days, todayEt = TODAY) => (await replayOf(laterWorld('T1', { later: DAYS, docs: days === null ? {} : reportDates('AAPL', days) }), { todayEt })).reportDay;
  it('the first stored one after tonight\'s night that has not passed by today', async () => {
    expect(await dayFor(['2026-10-29', '2027-01-28', '2027-04-29'])).toBe('2027-01-28');
    // on the night itself: it has been, also for a player who looks that same evening
    expect([await dayFor(['2026-12-24', '2027-01-28']), await dayFor(['2026-12-24', '2027-01-28'], '2026-12-24')]).toEqual(['2027-01-28', '2027-01-28']);
    expect(await dayFor(['2026-12-28', '2027-01-28'], '2026-12-28')).toBe('2026-12-28'); // today still counts
    expect(await dayFor(['2026-12-28', '2027-01-28'], '2026-12-29')).toBe('2027-01-28'); // passed, though no night has been read since
  });
  it('none when none is ahead, when the company has no document, or when the document is none this reader knows', async () => {
    expect([await dayFor(['2026-10-29']), await dayFor([]), await dayFor(null)]).toEqual([null, null, null]);
    const w = laterWorld('T1', { later: DAYS, docs: { 'companyReportDates/AAPL': { symbol: 'AAPL', reports: [{ date: '2027-01-28' }] } } });
    expect((await replayOf(w)).reportDay).toBeNull();
  });
});

describe('what a Diversifier\'s other plans covered when this one was followed', () => {
  const at = (iso, over = {}) => ({ createdAt: iso, ...over });
  /** Another plan of theirs on a Technology stock, with its row of each night, begun and ended as `over` says. */
  const other = (over, { symbol = 'MSFT', rows = [S] } = {}) => {
    const docs = otherPlan('plan-2', symbol);
    docs['ideaPlans/plan-2'] = { ...docs['ideaPlans/plan-2'], ...over };
    const row = otherRow(symbol);
    return { ...docs, ...Object.fromEntries(rows.map((night) => { const [r] = Object.values(row); const id = `${night}_${symbol}_dv1`; return [`setupScanRows/${id}`, { ...r, id, session: night }]; })) };
  };
  const step = async (docs, more = {}) => { const { then } = await replayOf(laterWorld('D1', { later: DAYS, docs, ...more })); return [then.picture.steps[3].holds, then.picture.steps[3].why, then.picture.levels.stop.value]; };
  const [COVERED, FREE, NOT_KNOWN] = [[false, null, null], [true, null, 91.646], [null, 'cover_not_known', null]];
  it.each([
    ['a plan begun before it, still followed', at('2026-12-15T15:00:00.000Z'), COVERED],
    ['a plan begun a moment before', at('2026-12-21T21:59:59.999Z'), COVERED],
    ['a plan begun at the same moment', at(EVENING_OF_S), FREE],
    ['a plan begun after it', at('2026-12-22T15:00:00.000Z'), FREE],
    ['one that had ended by then', at('2026-12-15T15:00:00.000Z', { status: 'ended', ended: { at: '2026-12-18T15:00:00.000Z', by: 'player', reason: 'player_stopped' } }), FREE],
    ['one that ended at that very moment', at('2026-12-15T15:00:00.000Z', { status: 'ended', ended: { at: EVENING_OF_S, by: 'player', reason: 'player_stopped' } }), FREE],
    ['one that has ended since', at('2026-12-15T15:00:00.000Z', { status: 'ended', ended: { at: '2026-12-22T15:00:00.000Z', by: 'player', reason: 'player_stopped' } }), COVERED],
    ['another player\'s', at('2026-12-15T15:00:00.000Z', { userId: 'player-2' }), FREE],
    ['a document of another schema', at('2026-12-15T15:00:00.000Z', { schema: 'fantasytrades.plan/0' }), FREE],
  ])('%s', async (_what, over, expected) => {
    expect(await step(other(over))).toEqual(expected);
  });
  it('a plan whose stock has no row of that night leaves the step not known, though it has one tonight', async () => {
    expect(await step(other(at('2026-12-15T15:00:00.000Z'), { rows: ['2026-12-24'] }))).toEqual(NOT_KNOWN);
    expect(await step(other(at('2026-12-15T15:00:00.000Z', { choice: { symbol: 'A/B' } })))).toEqual(NOT_KNOWN);
  });
  it('the plan\'s own stock, sector and family are that night\'s: a Trend Follower\'s replay asks for no other plan', async () => {
    const w = laterWorld('T1', { later: DAYS, docs: other(at('2026-12-15T15:00:00.000Z')) });
    await replayOf(w);
    expect(w.db.log.queries.map((q) => q.collection)).toEqual(['agents']);
  });
});

describe('whose pattern it is', () => {
  it('the archetype the plan was followed with, when it keeps one: today\'s is then not read', async () => {
    // the player is a Diversifier today, and followed the plan as a Trend Follower
    const w = laterWorld('T1', { later: DAYS, archetype: 'diversifier', plan: { archetype: 'momentum_chaser' } });
    const { then } = await replayOf(w);
    expect([then.picture.title, w.db.log.queries]).toEqual(['Trend Follower, Pullback and Resume', []]);
  });
  it('today\'s, for a plan that keeps none', async () => {
    const w = laterWorld('T1', { later: DAYS });
    expect([w.plan.archetype ?? null, (await replayOf(w)).then.picture.title, w.db.log.queries]).toEqual([null, 'Trend Follower, Pullback and Resume', [{ collection: 'agents', where: [['ownerId', '==', PLAYER]] }]]);
  });
});

describe('no replay at all, by the code the panel\'s flag rests on', () => {
  it.each([
    ['an archetype with no pattern of its own', 'archetype_has_no_family', () => laterWorld('T1', { later: DAYS, archetype: 'degen' })],
    ['a Contrarian\'s: no replay is built for that family', REFUSALS.noReplay, () => laterWorld('R1', { later: [[50.3, 50.6]] })],
    ['a Contrarian\'s with no row tonight: still that, and not "not computed yet"', REFUSALS.noReplay, () => { const w = laterWorld('R1', { later: [[50.3, 50.6]] }); return without(w, `setupScanRows/${w.night}_CSCO_ct1`); }],
    ['a plan followed as a Contrarian, by a player who is a Trend Follower today', REFUSALS.noReplay, () => laterWorld('T1', { later: DAYS, plan: { archetype: 'contrarian' } })],
    ['no row of the stock tonight', 'not_computed_yet', () => { const w = laterWorld('T1', { later: DAYS }); return without(w, `setupScanRows/${w.night}_AAPL_tf1`); }],
    ['a row tonight this build does not understand', 'row_not_understood', () => { const w = laterWorld('T1', { later: DAYS }); return withRow(w, `${w.night}_AAPL_tf1`, (row) => { row.answer = 'maybe'; }); }],
  ])('%s: nothing more is read', async (_what, code, world) => {
    const w = world();
    expect(await ask(w)).toEqual({ ok: false, code });
    expect(w.db.log.order.filter((o) => /dailyBars|dailyRiskFacts|companyReportDates|12-21/.test(o))).toEqual([]);
  });
});

describe('only the owner, and only while the picture is on', () => {
  const never = () => { throw new Error('the database was taken'); };
  const plan = { ...planOn('AAPL'), createdAt: EVENING_OF_S };
  it.each([
    ['another player\'s plan', { ...plan, userId: 'player-2' }, 'plan_not_the_players'],
    ['a plan that has ended', { ...plan, status: 'ended' }, 'plan_not_followed'],
    ['a document of another schema', { ...plan, schema: 'fantasytrades.plan/0' }, 'plan_unreadable'],
    ['no plan', null, 'plan_unreadable'],
  ])('%s: refused by name, before a database is taken', async (_what, asked, code) => {
    expect(await readPatternReplay(never, { uid: PLAYER, plan: asked, startDay: S, todayEt: TODAY })).toEqual({ ok: false, code });
  });
  it('a plan that names no stock is answered; no signed-in player, or a database in place of the function, is the caller\'s own fault', async () => {
    const w = laterWorld('T1', { later: DAYS });
    expect(await ask(w, { plan: { ...w.plan, choice: { ...w.plan.choice, symbol: null } } })).toEqual({ ok: false, code: 'plan_unreadable' });
    await expect(readPatternReplay(never, { uid: '', plan, startDay: S, todayEt: TODAY })).rejects.toThrow(TypeError);
    await expect(readPatternReplay(makeScanDb({}), { uid: PLAYER, plan, startDay: S, todayEt: TODAY })).rejects.toThrow(TypeError);
  });
  it('off: the code, and the database is not taken', async () => {
    state.on = false;
    try { expect(await readPatternReplay(never, { uid: PLAYER, plan, startDay: S, todayEt: TODAY })).toEqual({ ok: false, code: 'off' }); } finally { state.on = true; }
  });
});

describe('what one replay reads', () => {
  const reads = (w) => [w.db.log.reads, w.db.log.writes];
  it('a Trend Follower\'s: ten documents, each once, and nothing written (the plan itself is the route\'s to read)', async () => {
    const w = laterWorld('T1', { later: DAYS });
    await ask(w);
    expect([...w.db.log.order].sort()).toEqual([
      'read agents/agent-1', 'read companyReportDates/AAPL', 'read dailyBars/AAPL_2026', 'read dailyBars/XLK_2026',
      'read dailyRiskFacts/2026-12-21_AAPL', 'read dailyRiskFacts/2026-12-21_XLK', 'read dailyRiskFacts/2026-12-24_AAPL',
      'read setupScanRows/2026-12-21_AAPL_tf1', 'read setupScanRows/2026-12-24_AAPL_tf1', 'read setupScanState/tf1',
    ]);
    expect(reads(w)).toEqual([10, 0]);
  });
  it('one more across a new year, and one less for a plan that keeps its archetype or on the night itself', async () => {
    const [across, keeps, same] = [laterWorld('T1', { later: flat(9) }), laterWorld('T1', { later: DAYS, plan: { archetype: 'momentum_chaser' } }), laterWorld('T1', { later: [] })];
    for (const w of [across, keeps, same]) await replayOf(w);
    // on the night itself the row and the stock's split check are one document each, asked for twice and read once
    expect([reads(across), reads(keeps), reads(same)]).toEqual([[11, 0], [9, 0], [8, 0]]);
  });
  it('a Diversifier\'s: two more for the momentum scan, their plans by one query, and a row of each night for each other plan', async () => {
    const one = laterWorld('D1', { later: DAYS, docs: otherPlan('plan-1', 'CSCO') });
    await ask(one);
    expect([reads(one), one.db.log.queries.map((q) => q.collection)]).toEqual([[13, 0], ['agents', 'ideaPlans']]);
    const early = Object.fromEntries(['plan-2', 'plan-3'].flatMap((id, i) => Object.entries(otherPlan(id, ['BAC', 'GS'][i]))));
    const three = laterWorld('D1', { later: DAYS, docs: { ...otherPlan('plan-1', 'CSCO'), ...early, ...otherRow('BAC', 'D5'), ...otherRow('GS', 'D7') } });
    await ask(three);
    // two plans, and a row of each night for both: six more
    expect([reads(three), three.db.log.queries.map((q) => q.collection)]).toEqual([[19, 0], ['agents', 'ideaPlans']]);
  });
  it('with nothing kept of that night, nothing more of it is read; with no such night yet, no price either', async () => {
    const w = laterWorld('T1', { later: DAYS });
    await replayOf(w, { startDay: '2026-12-18' });
    expect(w.db.log.order).toEqual(['read agents/agent-1', 'read setupScanState/tf1', 'read setupScanRows/2026-12-24_AAPL_tf1', 'read setupScanRows/2026-12-18_AAPL_tf1', 'read dailyBars/AAPL_2026', 'read dailyRiskFacts/2026-12-24_AAPL', 'read companyReportDates/AAPL']);
    for (const startDay of [null, '2026-12-28']) {
      const none = laterWorld('T1', { later: DAYS });
      await replayOf(none, { startDay });
      expect(none.db.log.order).toEqual(['read agents/agent-1', 'read setupScanState/tf1', 'read setupScanRows/2026-12-24_AAPL_tf1', 'read companyReportDates/AAPL']);
    }
  });
  it('a plan followed as a Trend Follower is replayed as one, though the player is a Contrarian today', async () => {
    const w = laterWorld('T1', { later: DAYS, archetype: 'contrarian', plan: { archetype: 'momentum_chaser' } });
    const { then } = await replayOf(w);
    expect([then.picture.title, w.db.log.queries]).toEqual(['Trend Follower, Pullback and Resume', []]);
  });
  it('no call leaves the process and nothing asked with is changed, in every world', async () => {
    const refused = vi.fn(() => { throw new Error('a call out'); });
    vi.stubGlobal('fetch', refused);
    try {
      for (const name of Object.keys(MADE_OF)) {
        const w = laterWorld(name, { later: DAYS });
        const before = JSON.stringify(w.plan);
        const { ok, code } = await ask(w);
        expect([name, ok, code ?? null]).toEqual(REPLAYED.includes(name) ? [name, true, null] : [name, false, REFUSALS.noReplay]);
        expect([w.db.log.writes, JSON.stringify(w.plan)], name).toEqual([0, before]);
      }
    } finally { vi.unstubAllGlobals(); }
    expect(refused).not.toHaveBeenCalled();
  });
});
