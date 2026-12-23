// api/_utils/planPicture/reader.test.js
//
// Pilot build S3 — THE READER OVER A DATABASE: the scan's own in-memory one, which counts every read and refuses what the
// real one refuses. What is held: whose plan it is, what is read and how often, that nothing is written, and that a night
// finishing in the middle of an answer never puts two nights in one picture.

import { describe, it, expect, vi } from 'vitest';

vi.mock('./mode.js', () => ({ PLAN_PICTURE_MODE: 'on', planPictureIsOn: () => true }));
// Some rows draw every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

import {
  MADE_OF, OLD_DAY, PLAYER, S, caseFoundOn, docsOf, fundBars, keptBars, makeScanDb, otherPlan, otherRow, planOn, priceWrongIf, rowPathOf, sessionOn, worldOf,
} from './__fixtures__/worlds.js';
import { readArchetypeRead } from '../archetypeRead/reader.js';
import { readPlanPicture } from './reader.js';

const ask = (w, a = {}) => readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan, ...a });
/** A database that must not be asked for: calling it is the failure. */
const never = () => { throw new Error('the database was taken'); };

describe('only the owner', () => {
  const plan = planOn('AAPL');
  it.each([
    ['another player\'s plan', { plan: { ...plan, userId: 'player-2' } }, 'plan_not_the_players'],
    ['a plan the player no longer follows', { plan: { ...plan, status: 'ended' } }, 'plan_not_followed'],
    ['a plan with no status', { plan: { ...plan, status: undefined } }, 'plan_not_followed'],
    ['a plan with no owner', { plan: { ...plan, userId: '' } }, 'plan_unreadable'],
    ['a plan with no id', { plan: { ...plan, planId: null } }, 'plan_unreadable'],
    ['a document of another schema', { plan: { ...plan, schema: 'fantasytrades.plan/0' } }, 'plan_unreadable'],
    ['no plan at all but a word', { plan: 'plan-1' }, 'plan_unreadable'],
    ['another player\'s form', { session: sessionOn('AAPL', { userId: 'player-2' }) }, 'form_not_the_players'],
    ['a form that ended incomplete', { session: sessionOn('DE', { kind: 'incomplete' }) }, 'form_not_finished'],
    ['a form with no chosen stock', { session: sessionOn('DE', { kind: 'no_choice' }) }, 'form_not_finished'],
    ['a session that is no form', { session: { ...sessionOn('AAPL'), shape: undefined } }, 'form_unreadable'],
    ['a session with no form in it', { session: { ...sessionOn('AAPL'), form: null } }, 'form_unreadable'],
    ['a session whose id is no document\'s', { session: { ...sessionOn('AAPL'), sessionId: 'a/b' } }, 'form_unreadable'],
    ['a session with no owner', { session: { ...sessionOn('AAPL'), userId: null } }, 'form_unreadable'],
  ])('%s: refused by name, before a database is taken', async (_what, a, code) => {
    expect(await readPlanPicture(never, { uid: PLAYER, ...a })).toEqual({ ok: false, code });
  });
  it('asked with no signed-in player, both a plan and a form, neither, or the database in place of the function: the caller\'s own fault, thrown', async () => {
    await expect(readPlanPicture(never, { uid: '', plan })).rejects.toThrow(TypeError);
    await expect(readPlanPicture(never, { uid: PLAYER, plan, session: sessionOn('AAPL') })).rejects.toThrow(TypeError);
    await expect(readPlanPicture(never, { uid: PLAYER })).rejects.toThrow(TypeError);
    await expect(readPlanPicture(makeScanDb({}), { uid: PLAYER, plan })).rejects.toThrow(TypeError);
  });
  it('a plan of the player\'s that names no stock is answered, not thrown', async () => {
    const w = worldOf('T1');
    expect(await ask(w, { plan: { ...w.plan, choice: { ...w.plan.choice, symbol: null } } })).toEqual({ ok: false, code: 'plan_unreadable' });
  });
  it('a form a plan was already made from, followed or ended, is refused by name: the plan is what may be asked about', async () => {
    for (const status of ['following', 'ended']) {
      const w = worldOf('T1', { docs: otherPlan('plan-1', 'AAPL', { status }) });
      expect([await ask(w, { plan: null, session: w.session }), w.db.log.order]).toEqual([{ ok: false, code: 'form_already_followed' }, ['read ideaPlans/plan-1']]);
    }
  });
  it('the stock is the plan\'s: a symbol handed in beside it is not read', async () => {
    const w = worldOf('T1');
    const { ok } = await ask(w, { symbol: 'MSFT' });
    expect([ok, w.db.log.order.filter((o) => o.includes('MSFT'))]).toEqual([true, []]);
  });
});

describe('what one answer reads', () => {
  const PRICES = (symbol, fund) => [`read dailyBars/${symbol}_2026`, `read dailyBars/${fund}_2026`, `read dailyRiskFacts/${S}_${symbol}`, `read dailyRiskFacts/${S}_${fund}`];
  it('a Trend Follower\'s: eight documents, each read once, by three doors, and nothing written', async () => {
    const w = worldOf('T1');
    await ask(w);
    expect([...w.db.log.order].sort()).toEqual(['query setupScanCases: nothing', 'read agents/agent-1', ...PRICES('AAPL', 'XLK'), 'read setupScanRows/2026-12-21_AAPL_tf1', 'read setupScanState/tf1']);
    // the eighth is the cases query, which found none and is billed as one
    expect([w.db.log.reads, w.db.log.writes]).toEqual([8, 0]);
    expect(w.db.log.queries).toEqual([{ collection: 'agents', where: [['ownerId', '==', PLAYER]] }, { collection: 'setupScanCases', where: [['symbol', '==', 'AAPL']] }]);
  });
  it('and one more for each case the stock has had after the first', async () => {
    const w = worldOf('T1', { docs: { ...caseFoundOn('2026-12-14', 'filled'), ...caseFoundOn(S, 'waiting') } });
    const { picture } = await ask(w);
    expect([w.db.log.reads, picture.case]).toEqual([9, { foundOn: '2026-12-14', filled: true, daysRun: 5 }]);
  });
  it('a form\'s: one more, the plan it would have become, which is not there', async () => {
    const [tf, dv] = [worldOf('T1'), worldOf('D1')];
    for (const w of [tf, dv]) expect((await ask(w, { plan: null, session: w.session })).ok).toBe(true);
    // the Diversifier's own plans are asked for by a query, which finds none and is billed as one
    expect([tf.db.log.reads, tf.db.log.order[0], dv.db.log.reads]).toEqual([9, 'read ideaPlans/plan-1', 10]);
  });
  it('a Diversifier\'s: nine with one plan, and two more for each other plan they follow', async () => {
    const one = worldOf('D1', { docs: otherPlan('plan-1', 'CSCO') });
    await ask(one);
    expect([one.db.log.reads, one.db.log.writes]).toEqual([9, 0]);
    const three = worldOf('D1', { docs: { ...otherPlan('plan-1', 'CSCO'), ...otherPlan('plan-2', 'BAC'), ...otherPlan('plan-3', 'GS'), ...otherRow('BAC', 'D5'), ...otherRow('GS', 'D7') } });
    const { picture } = await ask(three);
    expect([three.db.log.reads, picture.steps[3].line]).toEqual([13, 'Your plans do not cover Technology.']);
  });
  it('not computed yet: the player\'s agent, the scan\'s state and the row that is not there, and no price', async () => {
    const w = worldOf('T1', { docs: { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: '2026-12-22', lastFinishedAt: 'x' } } });
    const { picture } = await ask(w);
    expect([picture.state, picture.night, w.db.log.order]).toEqual(['not_computed_yet', '2026-12-22', ['read agents/agent-1', 'read setupScanState/tf1', 'read setupScanRows/2026-12-22_AAPL_tf1']]);
  });
  it('an archetype with no pattern of its own: the player\'s agent alone', async () => {
    const w = worldOf('T1', { archetype: 'contrarian' });
    expect([(await ask(w)).picture.reason, w.db.log.order]).toEqual(['archetype_has_no_family', ['read agents/agent-1']]);
  });
  it('the plan\'s candidates and peers are not read, and the archetype\'s answer for its stock is the same without them', async () => {
    const w = worldOf('T1');
    const research = { ...w.plan.research, candidates: [{ symbol: 'MSFT' }, { symbol: 'ORCL' }] };
    const plan = { ...w.plan, research };
    const { picture } = await ask(w, { plan });
    expect(w.db.log.order.filter((o) => /MSFT|ORCL/.test(o))).toEqual([]);
    const { read } = await readArchetypeRead(worldOf('T1').db, { uid: PLAYER, plan });
    expect([read.stocks.length, read.stocks[0].answer, read.stocks[0].pattern, read.stocks[0].lastStep]).toEqual([3, picture.state, picture.pattern, picture.through]);
  });
  it('in January a stock\'s bars are in two yearly documents: both are read, and the window runs across the year', async () => {
    const night = '2027-01-06';
    // the same slope, ending in January: the row and the split checks are of that night
    const w = januaryWorld(night);
    const { picture } = await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan });
    expect([picture.state, picture.night, picture.candles.days.length, picture.candles.days[0].date < '2026-12-31']).toEqual(['waiting', night, 60, true]);
    expect(w.db.log.order.filter((o) => o.includes('dailyBars/')).sort()).toEqual(['read dailyBars/AAPL_2026', 'read dailyBars/AAPL_2027', 'read dailyBars/XLK_2026', 'read dailyBars/XLK_2027']);
    expect(w.db.log.reads).toBe(10);
  });
  it('in March the stock\'s window still reaches into last year and the fund\'s 21 sessions do not: one document less', async () => {
    const w = januaryWorld('2027-03-03');
    const { picture } = await readPlanPicture(() => w.db, { uid: PLAYER, plan: w.plan });
    expect([picture.night, picture.fund.closes.length, picture.fund.why, picture.fund.moves.why]).toEqual(['2027-03-03', 20, null, null]);
    expect(w.db.log.order.filter((o) => o.includes('dailyBars/')).sort()).toEqual(['read dailyBars/AAPL_2026', 'read dailyBars/AAPL_2027', 'read dailyBars/XLK_2027']);
  });
  it('on the last night of a year the next year\'s document is asked for too: a split stored there is after the level\'s day', async () => {
    const at = async (night, split) => {
      const w = januaryWorld(night, { wrongIf: priceWrongIf() });
      if (split) w.docs['dailyBars/AAPL_2027'] = { ...structuredClone(w.docs['dailyBars/AAPL_2026']), year: 2027, bars: {}, splits: { [split]: { ratio: 2, split: '2.000000/1.000000' } } };
      const db = makeScanDb(w.docs);
      const { picture } = await readPlanPicture(() => db, { uid: PLAYER, plan: w.plan });
      return [picture.night, picture.plan.wrongIf.why, picture.candles.restated, db.log.order.includes('read dailyBars/AAPL_2027')];
    };
    expect(await at('2026-12-31', '2027-01-04')).toEqual(['2026-12-31', 'split_since_it_was_set', false, true]);
    expect(await at('2026-12-31', null)).toEqual(['2026-12-31', null, false, true]);
    expect(await at('2026-12-30', null)).toEqual(['2026-12-30', null, false, false]);
  });
  it('a wrong-if set before the window, or after the night, has its splits read back to it', async () => {
    const split = { date: '2026-03-09', ratio: 2, split: '2.000000/1.000000' };
    const docs = docsOf(MADE_OF.T1);
    const withSplit = (date) => { const d = structuredClone(docs['dailyBars/AAPL_2026']); d.splits[date] = { ratio: split.ratio, split: split.split }; return { 'dailyBars/AAPL_2026': d }; };
    const at = async (closeDate, date) => (await ask(worldOf('T1', { docs: withSplit(date), plan: { fields: { wrongIf: priceWrongIf({ closeDate }) } } }))).picture.plan.wrongIf.why;
    expect([await at('2026-03-06', '2026-03-09'), await at('2026-03-10', '2026-03-09'), await at('2026-12-23', '2026-12-22'), await at('2026-12-11', '2026-12-28')]).toEqual(['split_since_it_was_set', null, 'split_since_it_was_set', 'split_since_it_was_set']);
    // and in the year after the night's: that year's document is read for it
    const inYear = (date) => ({ [`dailyBars/AAPL_${date.slice(0, 4)}`]: { ...structuredClone(docs['dailyBars/AAPL_2026']), year: Number(date.slice(0, 4)), bars: {}, splits: { [date]: { ratio: split.ratio, split: split.split } } } });
    const across = async (closeDate, date) => {
      const w = worldOf('T1', { docs: date ? inYear(date) : {}, plan: { fields: { wrongIf: priceWrongIf({ closeDate }) } } });
      const { picture } = await ask(w);
      return [picture.plan.wrongIf.why, picture.candles.restated, w.db.log.order.filter((o) => o.includes('dailyBars/AAPL')).length];
    };
    expect([await across('2027-01-05', '2027-01-04'), await across('2027-01-05', null)]).toEqual([['split_since_it_was_set', false, 2], [null, false, 2]]);
    // and in the year before: by July the window no longer reaches into it, and the level's day still does
    const july = async (date) => {
      const w = januaryWorld('2027-07-01', { wrongIf: priceWrongIf() });
      const db = makeScanDb({ ...w.docs, ...inYear(date) });
      const { picture } = await readPlanPicture(() => db, { uid: PLAYER, plan: w.plan });
      return [picture.night, picture.candles.days[0].date > '2027-01-01', picture.plan.wrongIf.why, picture.candles.restated, db.log.order.filter((o) => o.includes('dailyBars/AAPL')).length];
    };
    expect([await july('2026-12-22'), await july('2026-12-10')]).toEqual([['2027-07-01', true, 'split_since_it_was_set', false, 2], ['2027-07-01', true, null, false, 2]]);
  });
});

/** AAPL's plain slope ending on a January night, stored as the jobs would store it. */
function januaryWorld(night, fields = {}) {
  const docs = { ...docsOf({ family: 'tf1', symbol: 'AAPL', bars: keptBars(night, { n: 130 }), fund: fundBars(night, { n: 130 }), night }) };
  return { docs, db: makeScanDb(docs), plan: planOn('AAPL', { fields }) };
}

describe('one night in one picture', () => {
  it('a night that finishes while the answer is made: the whole picture stays on the night it began with', async () => {
    const before = docsOf(MADE_OF.T1);
    const next = '2026-12-22';
    const w = worldOf('T1');
    const real = w.db.collection.bind(w.db);
    let asked = 0;
    // from the second time the state is asked for, the database says the next night is finished, and holds a row for it
    const moving = { ...w.db, getAll: w.db.getAll.bind(w.db), collection: (name) => (name !== 'setupScanState' ? real(name) : { doc: (id) => ({ get: async () => {
      const snap = await real(name).doc(id).get();
      asked += 1;
      return asked === 1 ? snap : { ...snap, exists: true, data: () => ({ ...snap.data(), lastFinished: next }) };
    } }) }) };
    const { picture } = await readPlanPicture(() => moving, { uid: PLAYER, plan: w.plan });
    const { picture: still } = await ask(worldOf('T1'));
    expect(picture).toEqual(still);
    expect([asked, picture.night, before[rowPathOf(before)].session]).toEqual([1, S, S]);
  });
});

describe('nothing is written and nothing is called, whatever is asked', () => {
  it('no call leaves the process: every world is drawn with fetch refused', async () => {
    const refused = vi.fn(() => { throw new Error('a call out'); });
    vi.stubGlobal('fetch', refused);
    try {
      for (const name of Object.keys(MADE_OF)) expect((await ask(worldOf(name))).ok, name).toBe(true);
    } finally { vi.unstubAllGlobals(); }
    expect(refused).not.toHaveBeenCalled();
  });
  it.each(['T1', 'T3', 'D1', 'splitInside', 'gap'])('%s, as a plan and as a form', async (name) => {
    const w = worldOf(name);
    const before = JSON.stringify([w.plan, w.session]);
    await ask(w);
    await ask(w, { plan: null, session: w.session });
    expect([w.db.log.writes, JSON.stringify([w.plan, w.session])]).toEqual([0, before]);
  });
  it('the player\'s form draws the same picture as the plan it would make, the marks and the join aside', async () => {
    const w = worldOf('T1');
    const [asPlan, asForm] = [(await ask(w)).picture, (await ask(w, { plan: null, session: w.session })).picture];
    expect({ ...asForm, plan: null }).toEqual({ ...asPlan, plan: null });
    expect(asForm.plan).toEqual(asPlan.plan);
    expect(OLD_DAY < S).toBe(true);
  });
});
