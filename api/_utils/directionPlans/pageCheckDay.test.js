// api/_utils/directionPlans/pageCheckDay.test.js
//
// A CHECK DAY THAT HAS PASSED IS NOT SENT TO A PLAN'S PAGE (pageCheckDay.js). The plan thread's go of 24 Dec 2026, Part
// 4, item 5: "The plan page's Dates tab gets no check day that has passed: the server leaves it out by the same rule as
// the row." The ways a plan leaves the server are held at the route (shared-research.guideGroundwork.route.test.js).

import { describe, it, expect } from 'vitest';
import { pageFormOf, pagePictureOf, pagePlanOf, pageReplayOf } from './pageCheckDay.js';
import { PLAN_ROW_SCHEMA, rowViewOf } from './row.js';

const TODAY = '2026-12-22';
const WHAT = 'Whether orders are still rising.';
const formWith = (date) => ({
  state: 'complete', input: { text: 'Data centers are short of power.' }, choice: { symbol: 'ETN' },
  fields: { question: { state: 'filled', text: 'Will orders last?' }, nextCheck: { state: 'filled', reason: null, date, rule: 'earnings', what: WHAT, earningsWithin15: [{ symbol: 'ETN', date: '2026-12-21' }] } },
});
const planWith = (own, research = own) => ({
  planId: 'p-1', rev: 3, choice: { symbol: 'ETN' }, nextCheck: { date: own, rule: 'earnings', what: WHAT }, research: formWith(research), story: [{ day: '2026-12-17', code: 'started', text: 'A line.' }],
});
const freeze = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

describe('the research as the page is sent it', () => {
  it('a day that has passed goes; what the check looks at stays, and so does everything else', () => {
    const stored = freeze(formWith('2026-12-21'));
    const sent = pageFormOf(stored, TODAY);
    expect(sent).toEqual({ ...formWith('2026-12-21'), fields: { ...formWith('2026-12-21').fields, nextCheck: { ...formWith('2026-12-21').fields.nextCheck, date: null } } });
    expect(sent.fields.nextCheck.what).toBe(WHAT);
    // what is stored keeps its day
    expect(stored.fields.nextCheck.date).toBe('2026-12-21');
  });
  it('the check day itself, and any day ahead, are sent: the same object, untouched', () => {
    for (const day of [TODAY, '2026-12-23', '2027-02-18']) {
      const stored = freeze(formWith(day));
      expect(pageFormOf(stored, TODAY), day).toBe(stored);
    }
  });
  it('nothing to cut is left exactly as it is: no form, no next check, no date yet', () => {
    for (const form of [null, undefined, {}, { fields: null }, { fields: {} }, { fields: { nextCheck: null } }, formWith(null)]) expect(pageFormOf(form, TODAY)).toBe(form);
  });
});

describe('a plan file as its page is sent it', () => {
  it('both of its check days go: its own, and the one in its copy of the research, which the screen says when the first is missing', () => {
    const stored = freeze(planWith('2026-12-21'));
    const sent = pagePlanOf(stored, TODAY);
    expect([sent.nextCheck, sent.research.fields.nextCheck.date, sent.research.fields.nextCheck.what]).toEqual([{ date: null, rule: 'earnings', what: WHAT }, null, WHAT]);
    expect({ ...sent, nextCheck: 0, research: 0 }).toEqual({ ...stored, nextCheck: 0, research: 0 });
    expect(JSON.stringify(sent)).not.toContain('"date":"2026-12-21","rule"');
    expect([stored.nextCheck.date, stored.research.fields.nextCheck.date]).toEqual(['2026-12-21', '2026-12-21']);
  });
  it('each by its own day: the plan was checked and its next check moved on, the research\'s first day has passed', () => {
    const moved = pagePlanOf(freeze(planWith('2026-12-29', '2026-12-21')), TODAY);
    expect([moved.nextCheck.date, moved.research.fields.nextCheck.date]).toEqual(['2026-12-29', null]);
    const other = pagePlanOf(freeze(planWith('2026-12-21', '2026-12-29')), TODAY);
    expect([other.nextCheck.date, other.research.fields.nextCheck.date]).toEqual([null, '2026-12-29']);
  });
  it('the archetype it was followed with is not sent, whether or not a day is cut; what is stored keeps it', () => {
    for (const day of ['2026-12-21', TODAY, '2026-12-29']) {
      for (const archetype of ['momentum_chaser', null]) {
        const stored = freeze({ ...planWith(day), archetype });
        const sent = pagePlanOf(stored, TODAY);
        // byte for byte what a plan without the field is sent as
        expect(JSON.stringify(sent), day).toBe(JSON.stringify(pagePlanOf(planWith(day), TODAY)));
        expect([Object.hasOwn(sent, 'archetype'), stored.archetype]).toEqual([false, archetype]);
      }
    }
  });
  it('what the plan keeps from the moment it was followed is not sent either (the plan thread\'s page of 31 Dec 2026, part 2): the plan is sent as one without the field is', () => {
    const facts = { family: 'tf1', sectorFund: { fund: 'XLI', listVersion: 'b30e8feb106b' }, until: { day: '2027-03-23', from: 'three_months' } };
    for (const day of ['2026-12-21', TODAY, '2026-12-29']) {
      for (const atFollow of [facts, { family: null, sectorFund: null, until: null }, null]) {
        const stored = freeze({ ...planWith(day), atFollow });
        const sent = pagePlanOf(stored, TODAY);
        // byte for byte what a plan without the field is sent as
        expect(JSON.stringify(sent), day).toBe(JSON.stringify(pagePlanOf(planWith(day), TODAY)));
        expect([Object.hasOwn(sent, 'atFollow'), stored.atFollow]).toEqual([false, atFollow]);
      }
    }
    // with the archetype beside it, neither is sent
    const both = pagePlanOf(freeze({ ...planWith(TODAY), archetype: 'momentum_chaser', atFollow: facts }), TODAY);
    expect(JSON.stringify(both)).toBe(JSON.stringify(planWith(TODAY)));
    expect(JSON.stringify(both)).not.toMatch(/atFollow|tf1|listVersion|momentum_chaser/);
  });
  it('nothing passed, or no plan at all: the same object', () => {
    for (const plan of [planWith(TODAY), planWith('2026-12-29'), null, undefined, {}, { planId: 'p' }, { nextCheck: null, research: null }]) expect(pagePlanOf(plan, TODAY)).toBe(plan);
  });
});

describe('the chart\'s picture as the page is sent it', () => {
  const marked = (check, report) => freeze({
    state: 'found', night: '2026-12-18', tiles: { stop: '3.6% below the close' },
    plan: {
      wrongIf: { level: 92.37, text: '$92.37', direction: 'falls', setOn: '2026-12-11', why: null }, wrongIfDate: { date: '2026-12-19', why: null },
      nextCheck: { date: check, why: check ? null : 'not_stored' }, nextReport: { date: report, symbol: report ? 'ETN' : null, why: report ? null : 'no_report_stored' },
    },
  });
  it('a check that waited on a report, and the report itself: both go once that day has passed, each as the picture says it has none; the rest is as it was', () => {
    const stored = marked('2026-12-21', '2026-12-21');
    expect(pagePictureOf(stored, TODAY)).toEqual(marked(null, null));
    expect([stored.plan.nextCheck.date, stored.plan.nextReport.date]).toEqual(['2026-12-21', '2026-12-21']);
    // two answers never share one mark
    expect(pagePictureOf(stored, TODAY).plan.nextReport).not.toBe(pagePictureOf(stored, TODAY).plan.nextReport);
  });
  it('each by its own day', () => {
    expect(pagePictureOf(marked('2026-12-29', '2026-12-21'), TODAY)).toEqual(marked('2026-12-29', null));
    expect(pagePictureOf(marked('2026-12-21', '2027-01-28'), TODAY)).toEqual(marked(null, '2027-01-28'));
  });
  it('nothing passed, no mark, or no picture: the same object', () => {
    for (const picture of [marked(TODAY, TODAY), marked('2026-12-29', '2027-01-28'), marked(null, null), { state: 'not_available', reason: 'missing_bar' }, { plan: null }, { plan: {} }, null, undefined]) expect(pagePictureOf(picture, TODAY)).toBe(picture);
  });
});

// Monitoring in tabs, the server half, Part E: the replay holds the page's picture of the night the plan came in.
describe('the pattern\'s replay as the screen is sent it', () => {
  const replayOf = (check, report) => freeze({
    version: 'pattern-replay/1', reportDay: '2026-12-21', now: { night: '2026-12-18' },
    then: { night: '2026-12-10', why: null, picture: { state: 'found', plan: { nextCheck: { date: check, why: null }, nextReport: { date: report, symbol: 'ETN', why: null } } } },
  });
  it('its picture\'s marks are cut as any picture\'s, and nothing else of it is', () => {
    const stored = replayOf('2026-12-21', '2026-12-29');
    expect(pageReplayOf(stored, TODAY)).toEqual({ ...stored, then: { ...stored.then, picture: pagePictureOf(stored.then.picture, TODAY) } });
    expect(pageReplayOf(stored, TODAY).then.picture.plan).toEqual({ nextCheck: { date: null, why: 'not_stored' }, nextReport: { date: '2026-12-29', symbol: 'ETN', why: null } });
    expect(stored.then.picture.plan.nextCheck.date).toBe('2026-12-21');
  });
  it('nothing passed, no picture of that night, or no replay: the same object', () => {
    for (const replay of [replayOf(TODAY, '2026-12-29'), freeze({ then: { night: '2026-12-10', picture: null, why: 'row_not_kept' } }), null, undefined]) expect(pageReplayOf(replay, TODAY)).toBe(replay);
  });
});

it('one rule for the board and the page: on every day around the check, and with a day that is no date, the row\'s `checkDay` is what the page is sent', () => {
  const row = (nextCheck) => ({ schema: PLAN_ROW_SCHEMA, lead: 'research', day: '2026-12-17', at: '2026-12-17T15:00:00.000Z', symbol: 'ETN', nextCheck });
  const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2027-01-04'];
  for (const check of [...days, 'soon']) {
    for (const todayEt of days) {
      const { nextCheck, nextReport } = pagePictureOf({ plan: { nextCheck: { date: check }, nextReport: { date: check, symbol: 'ETN' } } }, todayEt).plan;
      const said = [pageFormOf(formWith(check), todayEt).fields.nextCheck.date, pagePlanOf(planWith(check), todayEt).nextCheck.date, nextCheck.date, nextReport.date];
      expect(said, `${check} on ${todayEt}`).toEqual(Array(4).fill(rowViewOf(row(check), { todayEt }).checkDay));
    }
  }
});
