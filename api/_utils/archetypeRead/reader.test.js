// api/_utils/archetypeRead/reader.test.js
//
// Beta task 6.5 — THE READER OVER A DATABASE: the scan's own in-memory one (setupScan/__fixtures__/scanDb.js), which counts
// every read and write. The rows go through the scan's real read door. What is held: the player's own archetype decides
// the family, the join reads the player's other followed plans, nothing is written, and the two reads made here answer as
// their stores' own readers do. The join's sector funds come from the scan's rows of the other plans' stocks, through the
// same read door.

import { describe, it, expect } from 'vitest';
import { listPlans } from '../ideaPlans/store.js';
import { readRankedAgent } from '../sharedResearch/store.js';
import { ROWS, S, altered, makeScanDb } from './__fixtures__/rows.js';
import { LABELS } from './lines.js';
import { readArchetypeOf, readArchetypeRead, readFollowedPlans } from './reader.js';
import { playerViewOf } from './view.js';

const familyOf = (row) => row.id.slice(row.id.lastIndexOf('_') + 1);
const as = (row, symbol) => altered(row, { symbol, id: `${row.session}_${symbol}_${familyOf(row)}` });
const rowDoc = (row) => [`setupScanRows/${row.id}`, row];
const stateDoc = (family, night = S) => [`setupScanState/${family}`, { family, floor: S, lastFinished: night, lastFinishedAt: '2026-12-22T11:36:00.000Z' }];
const planDoc = (planId, userId, symbol, status = 'following', more = {}) => [`ideaPlans/${planId}`, {
  schema: 'fantasytrades.plan/1', planId, userId, status, health: 'on_track', createdAt: `2026-12-1${planId.at(-1)}T15:00:00.000Z`, choice: { symbol, name: symbol }, story: [], ...more,
}];
const agentDoc = (id, ownerId, archetype, more = {}) => [`agents/${id}`, { ownerId, archetype, name: 'Ace', ...more }];
/** The Diversifier's row of another plan's stock: Apple's and Oracle's are Technology's (XLK), JPMorgan's is Financials' (XLF). */
const AAPL_ROW = rowDoc(as(ROWS.D6, 'AAPL'));
const JPM_ROW = rowDoc(as(ROWS.D5, 'JPM'));

const PLAN = Object.freeze({
  schema: 'fantasytrades.plan/1', planId: 'plan-1', userId: 'player-1', status: 'following', health: 'on_track', createdAt: '2026-12-11T15:00:00.000Z',
  choice: { symbol: 'CSCO', name: 'Cisco' }, story: [],
  research: { candidates: [{ symbol: 'CSCO' }, { symbol: 'MSFT' }], fields: { peers: { items: [{ symbol: 'ORCL' }] } } },
});
/** A database with the three families' night finished, a row of each for each of the plan's stocks, and what else is handed in. */
const dbOf = (...docs) => makeScanDb(Object.fromEntries([
  stateDoc('tf1'), stateDoc('dv1'), stateDoc('ct1'),
  rowDoc(ROWS.R1), rowDoc(ROWS.B2), rowDoc(ROWS.B1),
  rowDoc(as(ROWS.T1, 'CSCO')), rowDoc(as(ROWS.T4, 'MSFT')), rowDoc(as(ROWS.gap, 'ORCL')),
  rowDoc(ROWS.D1), rowDoc(as(ROWS.D4, 'MSFT')), rowDoc(as(ROWS.D2, 'ORCL')),
  ['ideaPlans/plan-1', PLAN],
  ...docs,
]));
const codes = (read) => read.stocks.map((s) => [s.as, s.symbol, s.answer, s.code]);
/** The same database, were its plans query to hand back every plan whatever was asked for. */
const loose = (db) => ({ ...db, collection: (col) => (col === 'ideaPlans' ? { ...db.collection(col), where: () => db.collection(col) } : db.collection(col)) });

describe('the archetype\'s read for a plan, from the database', () => {
  it('a Trend Follower: their agent, then each stock\'s row through the scan\'s read door, and no other read', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'momentum_chaser'));
    const { ok, read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([ok, read.state, read.family, read.archetype, read.planId]).toEqual([true, 'read', 'tf1', 'momentum_chaser', 'plan-1']);
    expect(codes(read)).toEqual([['stock', 'CSCO', 'found', 'T1'], ['candidate', 'MSFT', 'waiting', 'T4'], ['peer', 'ORCL', 'not_judged', 'N3']]);
    expect(db.log.queries).toEqual([{ collection: 'agents', where: [['ownerId', '==', 'player-1']] }]);
    expect([...new Set(db.log.order)].sort()).toEqual(['read agents/agent-1', 'read setupScanRows/2026-12-21_CSCO_tf1', 'read setupScanRows/2026-12-21_MSFT_tf1', 'read setupScanRows/2026-12-21_ORCL_tf1', 'read setupScanState/tf1']);
    expect(db.log.writes).toBe(0);
  });
  it('a Diversifier with one plan: the join reads their plans, nothing is covered, and D3 does not show', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'));
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([read.family, read.labels, read.cover]).toEqual(['dv1', ['Look only', LABELS.results], { funds: [], plans: 0, unknown: [] }]);
    expect(codes(read)).toEqual([['stock', 'CSCO', 'found', 'D1'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'found', 'D2']]);
    expect(db.log.queries).toEqual([{ collection: 'agents', where: [['ownerId', '==', 'player-1']] }, { collection: 'ideaPlans', where: [['userId', '==', 'player-1']] }]);
    expect(db.log.order.filter((o) => o.includes('_tf1') || o.endsWith('State/tf1'))).toEqual([]);
    expect(db.log.writes).toBe(0);
  });
  it('a Contrarian: their agent, then each stock\'s row of their own family, and no plan is read: there is no join', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'contrarian'), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
    const { ok, read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([ok, read.state, read.family, read.archetype, read.labels, read.cover]).toEqual([true, 'read', 'ct1', 'contrarian', ['Look only', LABELS.results], null]);
    expect(codes(read)).toEqual([['stock', 'CSCO', 'found', 'R1'], ['candidate', 'MSFT', 'nothing_yet', 'B2'], ['peer', 'ORCL', 'nothing_yet', 'B1']]);
    expect(db.log.queries).toEqual([{ collection: 'agents', where: [['ownerId', '==', 'player-1']] }]);
    expect([...new Set(db.log.order)].sort()).toEqual(['read agents/agent-1', 'read setupScanRows/2026-12-21_CSCO_ct1', 'read setupScanRows/2026-12-21_MSFT_ct1', 'read setupScanRows/2026-12-21_ORCL_ct1', 'read setupScanState/ct1']);
    expect(db.log.writes).toBe(0);
  });
  it('an ended plan, the player\'s only one: the plain family lines, and a join that counted no other plan (the battery\'s D08)', async () => {
    const ended = { ...PLAN, status: 'ended', health: 'ended' };
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), ['ideaPlans/plan-1', ended]);
    expect(await readFollowedPlans(db, 'player-1')).toEqual([]);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: ended });
    expect(read.cover).toEqual({ funds: [], plans: 0, unknown: [] });
    expect(codes(read)).toEqual([['stock', 'CSCO', 'found', 'D1'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'found', 'D2']]);
  });
  it('another player\'s plan never covers, even were the query to hand it back: the reader checks the owner itself (the battery\'s D06)', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-2', 'AAPL'), AAPL_ROW);
    expect(await readFollowedPlans(loose(db), 'player-1')).toEqual([{ planId: 'plan-1', symbol: 'CSCO', status: 'following' }]);
    const { read } = await readArchetypeRead(loose(db), { uid: 'player-1', plan: PLAN });
    expect(read.cover).toEqual({ funds: [], plans: 0, unknown: [] });
    expect(codes(read)[0]).toEqual(['stock', 'CSCO', 'found', 'D1']);
    // the control: through the same loose query the player's own second plan does cover
    const own = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
    expect((await readArchetypeRead(loose(own), { uid: 'player-1', plan: PLAN })).read.cover).toEqual({ funds: ['XLK'], plans: 1, unknown: [] });
  });
  it('another followed plan of theirs in the sector covers it, by the fund on the scan\'s row of its stock: the found setups read D3', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([ROWS.D6.sectorFund, ROWS.D1.sectorFund, read.cover]).toEqual(['XLK', 'XLK', { funds: ['XLK'], plans: 1, unknown: [] }]);
    expect(db.log.order.filter((o) => o.includes('_AAPL_'))).toEqual(['read setupScanRows/2026-12-21_AAPL_dv1']);
    expect(codes(read)).toEqual([['stock', 'CSCO', 'nothing_yet', 'D3'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'nothing_yet', 'D3']]);
    expect(read.stocks[0].line).toBe('The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.');
  });
  it.each([
    ['a plan of theirs in another sector', planDoc('plan-2', 'player-1', 'JPM'), { funds: ['XLF'], plans: 1, unknown: [] }],
    ['an ended plan of theirs in the sector', planDoc('plan-2', 'player-1', 'AAPL', 'ended'), { funds: [], plans: 0, unknown: [] }],
    ['another player\'s plan in the sector', planDoc('plan-2', 'player-2', 'AAPL'), { funds: [], plans: 0, unknown: [] }],
    ['a document of theirs that is no plan of this schema', planDoc('plan-2', 'player-1', 'AAPL', 'following', { schema: 'fantasytrades.plan/0' }), { funds: [], plans: 0, unknown: [] }],
    ['a plan of theirs that names no stock', planDoc('plan-2', 'player-1', null), { funds: [], plans: 0, unknown: [] }],
  ])('%s covers nothing', async (_what, doc, cover) => {
    // the rows of Apple and JPMorgan are there each time: a plan that should not count would cover Technology if it did
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), doc, AAPL_ROW, JPM_ROW);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect(codes(read)[0]).toEqual(['stock', 'CSCO', 'found', 'D1']);
    expect(read.cover).toEqual(cover);
    expect(read.stocks[0].notKnown).toEqual([]);
  });
  it('a plan of theirs on a stock with no row that night: its sector is not known, so the found setups are not judged and no player is told "your plans do not cover"', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'NOROW'), AAPL_ROW, JPM_ROW);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect(read.cover).toEqual({ funds: [], plans: 1, unknown: ['NOROW'] });
    expect(codes(read)).toEqual([['stock', 'CSCO', 'not_judged', 'N3'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'not_judged', 'N3']]);
    expect(read.stocks[0].line).toBe('Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.');
    expect(read.stocks[0].notKnown).toEqual([{ what: 'cover', why: 'a_followed_plan_has_no_row' }]);
    const view = playerViewOf(read);
    expect(JSON.stringify(view)).not.toMatch(/do not cover|Setup on/);
    expect(view.stocks.map((s) => [s.answer, s.word, s.levels, s.pattern])).toEqual([['not_judged', 'Not judged', null, null], ['waiting', 'Waiting', null, 'first_close_above_average'], ['not_judged', 'Not judged', null, null]]);
    // with a plan the join did read in the sector, the answer is D3: that much is known
    const covered = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'NOROW'), planDoc('plan-3', 'player-1', 'AAPL'), AAPL_ROW);
    expect(codes((await readArchetypeRead(covered, { uid: 'player-1', plan: PLAN })).read)[0]).toEqual(['stock', 'CSCO', 'nothing_yet', 'D3']);
  });
  it('a plan of theirs whose symbol no row can be read for takes down nothing: it is not read, and its sector is not known (the review\'s C-3)', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'A/B'), planDoc('plan-3', 'player-1', 'JPM'), JPM_ROW);
    const { ok, read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([ok, read.cover]).toEqual([true, { funds: ['XLF'], plans: 2, unknown: ['A/B'] }]);
    expect(db.log.order.filter((o) => o.includes('A/B'))).toEqual([]);
    expect(codes(read)).toEqual([['stock', 'CSCO', 'not_judged', 'N3'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'not_judged', 'N3']]);
    // and a candidate of this plan with such a symbol is left out; the Trend Follower's read of the others stands
    const tf = dbOf(agentDoc('agent-1', 'player-1', 'momentum_chaser'));
    const odd = { ...PLAN, research: { candidates: [{ symbol: 'A/B' }, { symbol: 'MSFT' }], fields: { peers: { items: [{ symbol: 'X_Y' }] } } } };
    expect(codes((await readArchetypeRead(tf, { uid: 'player-1', plan: odd })).read)).toEqual([['stock', 'CSCO', 'found', 'T1'], ['candidate', 'MSFT', 'waiting', 'T4']]);
  });
  it('another plan whose stock is already one of this plan\'s stocks is not read twice, and covers its sector', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'MSFT'), planDoc('plan-3', 'player-1', 'JPM'), JPM_ROW);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect(read.cover).toEqual({ funds: ['XLF', 'XLK'], plans: 2, unknown: [] });
    expect(codes(read)).toEqual([['stock', 'CSCO', 'nothing_yet', 'D3'], ['candidate', 'MSFT', 'waiting', 'D4'], ['peer', 'ORCL', 'nothing_yet', 'D3']]);
    const rows = db.log.order.filter((o) => o.startsWith('read setupScanRows/'));
    expect([...rows].sort()).toEqual(['CSCO', 'JPM', 'MSFT', 'ORCL'].map((s) => `read setupScanRows/2026-12-21_${s}_dv1`));
  });
  it('a Trend Follower\'s other plans are never read: the Trend Follower\'s read takes no join', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'momentum_chaser'), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([read.cover, db.log.queries.length, db.log.order.filter((o) => o.includes('AAPL'))]).toEqual([null, 1, []]);
  });
  it('the archetype is the player\'s own agent\'s, never the caller\'s: one handed in is not read', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'momentum_chaser'));
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN, archetype: 'diversifier', family: 'dv1' });
    expect([read.family, read.archetype]).toEqual(['tf1', 'momentum_chaser']);
  });
  it('asked as the plan was followed: by the archetype the plan itself keeps, and no agent is read. A plan that keeps none, and every caller that does not ask, is read by today\'s', async () => {
    const agent = agentDoc('agent-1', 'player-1', 'momentum_chaser');
    const kept = { ...PLAN, archetype: 'diversifier' };
    const db = dbOf(agent);
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: kept, asFollowed: true });
    expect([read.family, read.archetype, codes(read)[0]]).toEqual(['dv1', 'diversifier', ['stock', 'CSCO', 'found', 'D1']]);
    expect(db.log.queries).toEqual([{ collection: 'ideaPlans', where: [['userId', '==', 'player-1']] }]); // the join's own, and no agent
    for (const [plan, asFollowed] of [[kept, false], [kept, undefined], [kept, 'yes'], [PLAN, true], [{ ...PLAN, archetype: null }, true], [{ ...PLAN, archetype: ' ' }, true], [{ ...PLAN, archetype: 7 }, true]]) {
      const today = (await readArchetypeRead(dbOf(agent), { uid: 'player-1', plan, asFollowed })).read;
      expect([today.family, today.archetype], JSON.stringify([plan.archetype, asFollowed])).toEqual(['tf1', 'momentum_chaser']);
    }
    const ct = await readArchetypeRead(dbOf(agent), { uid: 'player-1', plan: { ...PLAN, archetype: 'contrarian' }, asFollowed: true });
    expect([ct.read.family, codes(ct.read)[0]]).toEqual(['ct1', ['stock', 'CSCO', 'found', 'R1']]);
    const none = await readArchetypeRead(dbOf(agent), { uid: 'player-1', plan: { ...PLAN, archetype: 'degen' }, asFollowed: true });
    expect([none.read.state, none.read.why, [...none.doors]]).toEqual(['no_family', 'archetype_has_no_family', []]);
  });
  it('the rows go with the read: what the scan\'s door answered for each of the plan\'s stocks, and none of another plan\'s; the player\'s view holds none of it', async () => {
    for (const [archetype, family, other] of [['momentum_chaser', 'tf1', []], ['diversifier', 'dv1', [planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW]], ['contrarian', 'ct1', []]]) {
      const db = dbOf(agentDoc('agent-1', 'player-1', archetype), ...other);
      const { read, doors } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
      expect([...doors.keys()]).toEqual(['CSCO', 'MSFT', 'ORCL']);
      for (const s of read.stocks) expect(doors.get(s.symbol)).toEqual({ state: 'computed', night: S, row: db.peek(`setupScanRows/${S}_${s.symbol}_${family}`) });
      expect(read.stocks.map((s) => s.rowId)).toEqual([...doors.values()].map((d) => d.row.id));
      expect(JSON.stringify(playerViewOf(read))).not.toMatch(/doors|readings|_tf1|_dv1|_ct1/);
    }
  });
  it.each([
    ['analyst', 'archetype_has_no_family'], ['degen', 'archetype_has_no_family'], ['guardian', 'archetype_has_no_family'], ['', 'no_archetype'],
  ])('an archetype with no family on main (%j): `no_family`, and no row and no plan is read', async (archetype, why) => {
    const db = dbOf(agentDoc('agent-1', 'player-1', archetype));
    const { ok, read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([ok, read.state, read.why, read.family, read.stocks, read.labels]).toEqual([true, 'no_family', why, null, [], []]);
    expect(db.log.order).toEqual(['read agents/agent-1']);
    expect(playerViewOf(read)).toEqual({ version: 'archetype-read/1', state: 'no_family', labels: [], stocks: [] });
  });
  it('a player with no ranked agent has no archetype, and so no read', async () => {
    const db = dbOf(agentDoc('agent-0', 'player-1', 'diversifier', { isTrainingClone: true }), agentDoc('agent-9', 'player-2', 'momentum_chaser'));
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect([read.state, read.why, read.archetype]).toEqual(['no_family', 'no_archetype', null]);
  });
  it('before any night is finished every stock is "not computed yet"; a finished night with no row for a stock says so for that stock', async () => {
    const none = makeScanDb(Object.fromEntries([agentDoc('agent-1', 'player-1', 'momentum_chaser')]));
    const first = await readArchetypeRead(none, { uid: 'player-1', plan: PLAN });
    expect(first.read.stocks.map((s) => [s.answer, s.reason, s.night, s.line])).toEqual(Array.from({ length: 3 }, () => ['not_computed_yet', 'no_finished_night', null, null]));
    const some = makeScanDb(Object.fromEntries([agentDoc('agent-1', 'player-1', 'momentum_chaser'), stateDoc('tf1'), rowDoc(as(ROWS.T1, 'CSCO'))]));
    const second = await readArchetypeRead(some, { uid: 'player-1', plan: PLAN });
    expect(second.read.stocks.map((s) => [s.symbol, s.answer, s.reason, s.night])).toEqual([['CSCO', 'found', 'pullback_resume', S], ['MSFT', 'not_computed_yet', 'no_row_that_night', S], ['ORCL', 'not_computed_yet', 'no_row_that_night', S]]);
  });
  it('the other family\'s night being finished changes nothing for this one', async () => {
    const db = makeScanDb(Object.fromEntries([agentDoc('agent-1', 'player-1', 'diversifier'), stateDoc('tf1'), rowDoc(as(ROWS.T1, 'CSCO'))]));
    const { read } = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    expect(read.stocks.map((s) => [s.answer, s.reason])).toEqual(Array.from({ length: 3 }, () => ['not_computed_yet', 'no_finished_night']));
  });
  it('refuses a plan that is another player\'s or cannot be read, before any read is made', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'momentum_chaser'));
    expect(await readArchetypeRead(db, { uid: 'player-2', plan: PLAN })).toEqual({ ok: false, code: 'plan_not_the_players' });
    const unreadable = [
      null, undefined, {}, { ...PLAN, planId: '' }, { ...PLAN, userId: null }, { ...PLAN, choice: {} }, { ...PLAN, choice: { symbol: '' } },
      // no plan of this schema, and a stock no row can be read for (the review's C-3)
      { ...PLAN, schema: 'fantasytrades.plan/0' }, { ...PLAN, schema: undefined }, { ...PLAN, choice: { symbol: 'A/B' } }, { ...PLAN, choice: { symbol: 'CSCO_tf1' } },
    ];
    for (const plan of unreadable) expect(await readArchetypeRead(db, { uid: 'player-1', plan })).toEqual({ ok: false, code: 'plan_unreadable' });
    expect([db.log.reads, db.log.writes]).toEqual([0, 0]);
    await expect(readArchetypeRead(db, { uid: '', plan: PLAN })).rejects.toThrow(/signed-in player's id/);
    await expect(readArchetypeRead(db, { plan: PLAN })).rejects.toThrow(/signed-in player's id/);
  });
  it('writes nothing, whoever asks, and the same request reads the same answer twice', async () => {
    for (const archetype of ['momentum_chaser', 'diversifier', 'contrarian', 'degen']) {
      const db = dbOf(agentDoc('agent-1', 'player-1', archetype), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
      const before = JSON.stringify([db.all('setupScanRows'), db.all('setupScanState'), db.all('ideaPlans'), db.all('agents')]);
      const one = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
      const two = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
      expect(JSON.stringify(two)).toBe(JSON.stringify(one));
      expect(db.log.writes).toBe(0);
      expect(JSON.stringify([db.all('setupScanRows'), db.all('setupScanState'), db.all('ideaPlans'), db.all('agents')])).toBe(before);
    }
  });
  it('an ended plan is read as a followed one is (rule 10)', async () => {
    const db = dbOf(agentDoc('agent-1', 'player-1', 'diversifier'), planDoc('plan-2', 'player-1', 'AAPL'), AAPL_ROW);
    const followed = await readArchetypeRead(db, { uid: 'player-1', plan: PLAN });
    const ended = await readArchetypeRead(db, { uid: 'player-1', plan: { ...PLAN, status: 'ended', health: 'broken' } });
    expect(JSON.stringify(ended)).toBe(JSON.stringify(followed));
    expect(codes(followed.read)[0]).toEqual(['stock', 'CSCO', 'nothing_yet', 'D3']);
  });
});

// The two stores load the form's model turn, so this folder does not import them (reader.js says why). Each read made
// here is held to its store's answer on the same documents.
describe('the two reads made here answer as their stores do', () => {
  const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
  it.each([
    ['a training clone, then the ranked agent', [agentDoc('a-clone', 'player-1', 'diversifier', { isTrainingClone: true }), agentDoc('b-ranked', 'player-1', 'momentum_chaser')]],
    ['a casual clone, then the ranked agent', [agentDoc('a-clone', 'player-1', 'contrarian', { isCasualClone: true }), agentDoc('b-ranked', 'player-1', 'diversifier')]],
    ['the ranked agent first', [agentDoc('a-ranked', 'player-1', 'diversifier'), agentDoc('b-clone', 'player-1', 'momentum_chaser', { isTrainingClone: true })]],
    ['two that are no clone: the first', [agentDoc('a-one', 'player-1', 'guardian'), agentDoc('b-two', 'player-1', 'diversifier')]],
    ['clones only', [agentDoc('a-clone', 'player-1', 'diversifier', { isTrainingClone: true }), agentDoc('b-clone', 'player-1', 'momentum_chaser', { isCasualClone: true })]],
    ['no agent', []],
    ['another player\'s agent only', [agentDoc('a-theirs', 'player-2', 'diversifier')]],
    ['a ranked agent that names no archetype', [agentDoc('a-ranked', 'player-1', '')]],
    ['a ranked agent whose archetype is not text', [agentDoc('a-ranked', 'player-1', 7)]],
    ['a flag that is not exactly true is no clone', [agentDoc('a-ranked', 'player-1', 'analyst', { isTrainingClone: 'yes', isCasualClone: 1 }), agentDoc('b-two', 'player-1', 'diversifier')]],
  ])('the archetype of the ranked agent: %s', async (_what, docs) => {
    const db = makeScanDb(Object.fromEntries(docs));
    const theirs = await readRankedAgent(db, 'player-1');
    expect(await readArchetypeOf(db, 'player-1')).toBe(hasText(theirs?.archetype) ? theirs.archetype : null);
  });
  it('the ranked agent\'s archetype, in words: the first agent that is no clone', async () => {
    const db = makeScanDb(Object.fromEntries([agentDoc('a-clone', 'player-1', 'diversifier', { isTrainingClone: true }), agentDoc('b-ranked', 'player-1', 'momentum_chaser'), agentDoc('c-later', 'player-1', 'guardian')]));
    expect([await readArchetypeOf(db, 'player-1'), await readArchetypeOf(db, 'player-2')]).toEqual(['momentum_chaser', null]);
  });
  it('the followed plans: the plans\' store lists the same ones as followed', async () => {
    const db = makeScanDb(Object.fromEntries([
      planDoc('plan-1', 'player-1', 'CSCO'), planDoc('plan-2', 'player-1', 'AAPL'), planDoc('plan-3', 'player-1', 'XOM', 'ended'), planDoc('plan-4', 'player-2', 'GS'),
      planDoc('plan-5', 'player-1', 'KO', 'following', { schema: 'fantasytrades.plan/0' }), planDoc('plan-6', 'player-1', 'PEP', 'paused'), planDoc('plan-7', 'player-1', null),
      ['ideaPlans/plan-8', { userId: 'player-1' }],
    ]));
    const byId = (a, b) => (a.planId < b.planId ? -1 : 1);
    const theirs = (await listPlans(db, { uid: 'player-1' })).plans.filter((p) => p.status === 'following').map(({ planId, symbol, status }) => ({ planId, symbol, status }));
    const mine = await readFollowedPlans(db, 'player-1');
    expect([...mine].sort(byId)).toEqual([...theirs].sort(byId));
    expect([...mine].sort(byId)).toEqual([{ planId: 'plan-1', symbol: 'CSCO', status: 'following' }, { planId: 'plan-2', symbol: 'AAPL', status: 'following' }, { planId: 'plan-7', symbol: null, status: 'following' }]);
    expect(await readFollowedPlans(db, 'player-3')).toEqual([]);
  });
});
