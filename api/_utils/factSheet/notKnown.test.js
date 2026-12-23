// api/_utils/factSheet/notKnown.test.js
//
// Beta task 5.3 — EVERY "NOT KNOWN" REASON, each made to happen by the stored documents that should make it (rule 2). The last
// row holds that none on the list is left out here.

import { describe, it, expect, afterAll } from 'vitest';
import { stoppedPlanOf } from '../ideaPlans/model.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { EARNINGS_UNKNOWN_SYMBOLS, earningsUnknownReasonOf } from '../planWakes/earnings.js';
import { REASONS, factsOf } from './model.js';
import { readFactSheet } from './reader.js';
import { listRecord } from './source.js';
import { LATER, NIGHT, followedPlan, priceDocs, riskFactsDoc } from './__fixtures__/stored.js';

const seen = new Set();
const DE = 'dailyBars/DE_2026';
const withoutBars = (...dates) => (docs) => { for (const d of dates) delete docs[DE].bars[d]; };
const firstBar = (day) => (docs) => { for (const d of Object.keys(docs[DE].bars)) if (d < day) delete docs[DE].bars[d]; };
const wakeNight = (state) => (docs) => { docs[`ideaWakeNights/${NIGHT}`] = { night: NIGHT, state }; };
const stored = (name, fact) => async (docs) => {
  const doc = await riskFactsDoc(docs, 'DE');
  doc.facts[name] = fact;
  docs[`dailyRiskFacts/${NIGHT}_DE`] = doc;
};
const plan = followedPlan();
const rewritten = { ...plan, rev: 2, updatedAt: `${LATER}T15:00:00.000Z` };

// reason, the fact, what is done to the documents, and what is asked for
const ROWS = [
  ['no_bar_tonight', 'stock.price.close', withoutBars(NIGHT)],
  ['no_bar_tonight', 'stock.moves.fiveSessions.sectorFund', (docs) => { delete docs['dailyBars/XLI_2026'].bars[NIGHT]; }],
  ['no_bar_tonight', 'stock.moves.lastSession.spy', (docs) => { delete docs['dailyBars/SPY_2026']; }],
  ['too_few_sessions', 'stock.moves.twentySessions.stock', firstBar('2026-12-01')],
  ['gap_in_window', 'stock.moves.fiveSessions.stock', withoutBars('2026-12-15')],
  ['split_in_window', 'stock.moves.overnight.stock', (docs) => { docs[DE].splits = { [NIGHT]: { date: NIGHT, ratio: 2, split: '2/1' } }; }],
  ['split_in_window', 'stock.moves.lastSession.stock', (docs) => { docs[`dailyBarNights/${NIGHT}`].splits.rejected = ['DE']; }],
  ['split_in_window', 'stock.range.lowestClose', (docs) => { docs['dailyBarNights/2026-05-05'].splits.rejected = ['DE']; }],
  ['splits_unknown', 'stock.moves.fiveSessions.stock', (docs) => { docs['dailyBarNights/2026-12-15'].splits = null; }],
  ['splits_unknown', 'stock.range.highestClose', (docs) => { docs['dailyBarNights/2026-05-05'].splits = null; }],
  ['unusable_volume', 'stock.price.volume', (docs) => { docs[DE].bars[NIGHT].volume = null; }],
  ['unusable_volume', 'stock.risk.dollarVolume', stored('dollarVolume', { ok: false, reason: 'unusable_volume', dates: [NIGHT] })],
  ['too_few_values', 'stock.risk.swingRank', stored('swingRank', { ok: false, reason: 'too_few_values', values: 1 })],
  ['zero_swing', 'stock.risk.moveOverSwing', stored('moveOverSwing', { ok: false, reason: 'zero_swing' })],
  ['not_ranked_yet', 'stock.risk.swingRank', stored('swingRank', { ok: false, reason: 'not_ranked_yet' })],
  ['not_a_stock', 'stock.who.sectorFund', null, { symbol: 'XLI' }],
  ['not_trusted', 'stock.moves.twentySessions.stock', null, { symbol: 'CBSH', prices: { symbols: ['CBSH', 'XLF', 'SPY'] } }],
  ['no_bars_kept', 'stock.range.historyStart', (docs) => { delete docs[DE]; }],
  ['no_bars_kept', 'stock.notTrusted.sessionsMissing', (docs) => { delete docs[DE]; }],
  ['no_earlier_bar', 'stock.price.priorClose', firstBar(NIGHT)],
  ['list_not_the_nights', 'stock.who.sector', (docs) => { docs[`dailyBarNights/${NIGHT}`].list = { ...listRecord(), version: 'another' }; }],
  ['no_name_held', 'stock.who.name', null, { symbol: 'SPY' }],
  ['dated_after_the_night', 'stock.who.name', null, { night: '2026-11-25', prices: { night: '2026-11-25' } }],
  ['risk_facts_not_stored', 'stock.risk.swing', null],
  ['risk_facts_not_stored', 'stock.risk.swing', async (docs) => { await stored('swing', undefined)(docs); delete docs[`dailyRiskFacts/${NIGHT}_DE`].facts.swing; }],
  ['not_built_yet', 'stock.later.setupRead', null],

  ['no_bar_that_session', 'plan.followed.close', withoutBars('2026-12-11'), { plan }],
  ['followed_this_night', 'plan.moves.stock', null, { plan: followedPlan({ createdAt: `${NIGHT}T18:00:00.000Z` }) }],
  ['followed_after_the_night', 'plan.followed.day', null, { plan: followedPlan({ createdAt: `${LATER}T18:00:00.000Z` }) }],
  ['plan_had_ended', 'plan.moves.spy', null, { plan: stoppedPlanOf(plan, { nowIso: `${NIGHT}T18:00:00.000Z` }) }],
  ['changed_after_the_night', 'plan.nextCheck.date', null, { plan: rewritten }],
  ['not_on_the_plan', 'plan.nextCheck.date', null, { plan: { ...plan, nextCheck: null } }],
  ['not_on_the_plan', 'plan.nextCheck.waitsOn', null, { plan: { ...plan, nextCheck: { ...plan.nextCheck, rule: 'earnings' } } }],
  ['not_on_the_plan', 'plan.health.state', null, { plan: { ...plan, health: null } }],
  ['waits_on_no_report', 'plan.nextCheck.waitsOn', null, { plan }],
  ['wake_job_not_run', 'plan.check.owed', null, { plan }],
  ['wake_night_partial', 'plan.check.owed', wakeNight('partial'), { plan }],
  ['wake_unreadable', 'plan.check.owed', (docs) => { wakeNight('complete')(docs); docs['ideaWakes/abc'] = { wakeId: 'abc', planId: 'plan-1', userId: 'player-one', state: 'open', opened: null }; }, { plan }],
  ['vendor_code_unknown', 'plan.report.nextDate', null, { symbol: 'GEF-B', prices: { symbols: ['GEF-B', 'XLB', 'SPY'] }, plan: { ...plan, choice: { ...plan.choice, symbol: 'GEF-B' } } }],
  ['no_report_ahead', 'plan.report.nextDate', null, { plan }],
  ['report_dates_read_failed', 'plan.report.nextDate', null, { plan: followedPlan({ form: { earningsRead: 'failed' } }) }],
  ['not_kept_yet', 'plan.report.nextDate', null, { plan: { ...plan, research: null } }],
];

describe('every reason a fact is not known', () => {
  it.each(ROWS)('%s: %s', async (why, path, change, { symbol = 'DE', night = NIGHT, prices = {}, plan: p = null } = {}) => {
    const docs = priceDocs(prices);
    await change?.(docs);
    const r = await readFactSheet(makeWakeDb(docs), { symbol, night, plan: p });
    expect(r.ok, r.code).toBe(true);
    expect(new Map(factsOf(r.sheet)).get(path)).toEqual({ value: null, why });
    seen.add(why);
  });
  afterAll(() => {
    // `symbol_with_dot` cannot happen on the list as it stands: it writes every share class with a dash. It is on the
    // list because the wakes' own rule can answer it
    const { symbol_with_dot: dotted, ...rest } = REASONS;
    expect([typeof dotted, earningsUnknownReasonOf('BRK.B'), EARNINGS_UNKNOWN_SYMBOLS.map(earningsUnknownReasonOf)]).toEqual(['string', 'symbol_with_dot', Array(3).fill('vendor_code_unknown')]);
    expect([...seen].sort()).toEqual(Object.keys(rest).sort());
  });
});
