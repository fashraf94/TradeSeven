// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanTimeSpan.jsdom.test.jsx
//
// HOW LONG TO FOLLOW A PLAN, AS A PLAYER READS IT (the build page of 30 Dec 2026 and the go of that evening), on the phone and wide, in the seven
// states the founder is shown:
//   1 a test with a day          "Follow until Jan 12, when its test ends."
//   2 a known report day         "Follow until its next report, expected Mar 4."            + on the page: "That is when new numbers come out."
//   3 no day known               "Follow until its next report, or Mar 29 at the latest."   + on the page: "Companies usually report every three months."
//   4 a passed day, followed     "Its planned time ended Dec 28. You can keep following it or stop."
//   5 a passed day, to choose    "Its planned time ended Dec 29."   (the first sentence alone)
//   6 a plan made before this build, followed: read as the third kind, from its own day
//   7 an ended plan: no time span at all
// The page, point 7: "on the card and top of the page the time span first, then the risk, then the next check and nothing else in that place:
// "Next check Wed Jan 6", or nothing once passed. "Answer by {day}" and "Next report {day}" leave both."
//
// NOTHING HERE IS WRITTEN OUT BY HAND. Each state is one stored plan made by the server's own functions (api/_utils/directionPlans/row.js: the row a
// finishing step stores, then the row the Plans tab sends), cut to what an INVITED player is sent (invitedPlayers/playerView.js), read by the tab's
// own service, and drawn by the real card and the real page. The stop report's pictures are these same rows:
//   WRITE_PLAN_TIME_SPAN_STATES=<a file> npx vitest run src/components/CommandCenter/PlanTimeSpan.jsdom.test.jsx
// writes them out as the server sends them, for the page the pictures are taken of. Every company, sentence and day is made up.

import React from 'react';
import { writeFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));

import { mount } from './__fixtures__/hubTestKit';
import { PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { HubPlansContext } from './hub/hubBookRead';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { HubLayoutContext } from './HubParts';
import PlanBoard from './sections/PlanBoard';
import PlanPage from './sections/PlanPage';
import { plansViewOf } from '../../services/directionPlansService';
import { chooseRowOf, followedRowOf, longerReadNeededOf, planRowOf } from '../../../api/_utils/directionPlans/row.js';
import { playerAnswerOf } from '../../../api/_utils/invitedPlayers/playerView.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// ── the seven plans, as the server makes them ───────────────────────────────────────────────────────────────────────────

const NOW = '2026-12-30T15:00:00.000Z'; // the read: 10:00 AM Eastern, Wed Dec 30
const TODAY = '2026-12-30';
const at = (day) => `${day}T15:00:00.000Z`;
const urlOf = (n) => `https://site${n}.example.com/story`;
const findings = [1, 2, 3, 4, 5].map((n) => ({ findingId: `f${n}`, fact: `Fact ${n}.`, source: { recordKind: 'retrieval', url: urlOf(n) }, asOf: null }));
const urls = new Map([[urlOf(1), '2026-12-20T00:00:00.000Z'], [urlOf(2), '2026-12-01T00:00:00.000Z']]);
const NIGHT = { night: '2026-12-22', facts: { swing: { ok: true, value: 0.0184 }, swingRank: { ok: true, value: 48.2, of: 498 }, liquidityTier: { ok: true, tier: 'deep' } } };
const listed = (dates) => ({ ok: true, dates });

const dated = (date, text) => ({ state: 'filled', text, check: 'date', value: { date }, findingIds: ['f5'] });
const PRICE = { state: 'filled', text: 'The close falls 12 percent below the last close.', check: 'price', value: { percent: 12, direction: 'below', close: 400, level: 352 }, findingIds: ['f5'] };
const NEWS = { state: 'filled', text: 'A large customer says it will build its own cooling units.', check: 'news', findingIds: ['f5'] };

/** A finished form of one made-up company, with its test and the day of its next check. */
const formOf = ({ symbol, name, sells, test, check }) => ({
  state: 'complete',
  input: { read: 'sentence', text: 'Power for data centers' },
  route: { kind: 'direction' },
  premise: { state: 'shown', findingId: 'f1' },
  choice: { symbol, name, by: 'agent', fromContext: false },
  candidates: [{ symbol, name, sells, findingId: 'f2', linkFindingId: 'f3' }],
  fields: {
    question: { state: 'filled', text: `Will orders for ${name} keep rising?`, findingIds: [] },
    fact: { state: 'filled', findingId: 'f4' },
    wrongIf: test,
    peers: { state: 'filled', items: [] },
    nextCheck: { state: 'filled', date: check, earningsWithin15: [], earningsRead: 'ok' },
  },
});
/** The row the finishing step stores, as the route puts it together: the longer read only when it is asked. */
function storedOf({ madeOn, longer = listed({}), ...company }) {
  const form = formOf(company);
  const asked = longerReadNeededOf(form, madeOn, []);
  return planRowOf({ form, findings, urls, night: NIGHT, nowIso: at(madeOn), reports: { held: [], longer: asked ? longer : null } });
}
const planOf = ({ id, symbol, name, nextCheck, over = {} }) => ({
  planId: id, rev: 2, status: 'following', ended: null, choice: { symbol, name }, nextCheck: nextCheck ? { date: nextCheck } : null,
  health: { state: 'not_checked', at: null, reason: null }, story: [], ...over,
});
const READ = { nowMs: Date.parse(NOW), todayEt: TODAY };
const choose = (id, stored) => chooseRowOf({ sessionId: id, row: stored, ...READ });
const followed = (plan, stored) => followedRowOf({ plan: planOf(plan), row: stored, ...READ });

const NORTHLINE = { symbol: 'NRTL', name: 'Northline Grid', sells: 'Northline Grid sells switchgear to the firms that build data centers.' };
const COPPERVALE = { symbol: 'CPVL', name: 'Coppervale Cable', sells: 'Coppervale Cable sells the heavy cable new data centers need.' };
const HALDEN = { symbol: 'HLDN', name: 'Halden Cooling', sells: 'Halden Cooling sells cooling units to the owners of data centers.' };
const TIDEWATER = { symbol: 'TDWR', name: 'Tidewater Pumps', sells: 'Tidewater Pumps sells pumps to the cities that cool data centers with water.' };
const BRIGHTWATER = { symbol: 'BRTW', name: 'Brightwater Valves', sells: 'Brightwater Valves sells valves to the builders of data centers.' };
const ALDER = { symbol: 'ALDR', name: 'Alder Freight', sells: 'Alder Freight hauls the equipment new data centers are built from.' };
const FLINTWOOD = { symbol: 'FLNT', name: 'Flintwood Rail', sells: 'Flintwood Rail carries the steel new data centers are built from.' };

/** A row stored by a build before this one for a plan with no day in its test and no report known: no end at all. */
const olderOf = (stored) => ({ ...stored, span: { end: null, from: null, days: null, group: 'none' }, risk: { ...stored.risk, report: { inSpan: null, why: 'no_end_date' } } });

const RISK = 'Average · Usually moves 1.8 percent in a day';
const [EXPECTED, LATEST] = ['That is when new numbers come out.', 'Companies usually report every three months.'];
/**
 * The seven states. `sent`: the row as the server makes it. `span`: the line the card and the page both show; `why`: the sentence the page alone
 * adds; `check`: the next check's line; `health`: a followed plan's own word, which stands after them at the top of its page.
 */
const STATES = [
  { key: 'test_day', name: '1. a test with a day',
    sent: choose('s-test-day', storedOf({ ...NORTHLINE, madeOn: '2026-12-28', check: '2027-01-05', test: dated('2027-01-12', 'Northline Grid has not reported higher orders by January 12, 2027.') })),
    span: 'Follow until Jan 12, when its test ends.', why: null, check: 'Next check Tue Jan 5', lane: 'Medium' },
  { key: 'report_day', name: '2. a known report day',
    sent: choose('s-report-day', storedOf({ ...COPPERVALE, madeOn: '2026-12-28', check: '2027-01-05', test: PRICE, longer: listed({ CPVL: ['2027-03-04'] }) })),
    span: 'Follow until its next report, expected Mar 4.', why: EXPECTED, check: 'Next check Tue Jan 5', lane: 'Medium' },
  { key: 'no_day', name: '3. no day known',
    sent: choose('s-no-day', storedOf({ ...HALDEN, madeOn: '2026-12-29', check: '2027-01-06', test: NEWS })),
    span: 'Follow until its next report, or Mar 29 at the latest.', why: LATEST, check: 'Next check Wed Jan 6', lane: 'Medium' },
  { key: 'passed_followed', name: '4. a passed day on a followed plan',
    sent: followed({ id: 'p-passed', ...TIDEWATER, nextCheck: '2027-01-05' }, storedOf({ ...TIDEWATER, madeOn: '2026-12-14', check: '2026-12-21', test: dated('2026-12-28', 'Tidewater Pumps has not won a large city order by December 28, 2026.') })),
    span: 'Its planned time ended Dec 28. You can keep following it or stop.', why: null, check: 'Next check Tue Jan 5', health: 'Not checked yet' },
  { key: 'passed_choose', name: '5. a passed day on a plan to choose',
    sent: choose('s-passed', storedOf({ ...BRIGHTWATER, madeOn: '2026-12-24', check: '2026-12-31', test: dated('2026-12-29', 'Brightwater Valves has not raised its outlook by December 29, 2026.') })),
    span: 'Its planned time ended Dec 29.', why: null, check: 'Next check Thu Dec 31', lane: 'Medium' },
  { key: 'older_followed', name: '6. a plan made before this build, followed',
    sent: followed({ id: 'p-older', ...ALDER, nextCheck: '2027-01-04' }, olderOf(storedOf({ ...ALDER, madeOn: '2026-12-21', check: '2026-12-28', test: PRICE }))),
    span: 'Follow until its next report, or Mar 21 at the latest.', why: LATEST, check: 'Next check Mon Jan 4', health: 'Not checked yet' },
  { key: 'ended', name: '7. an ended plan',
    sent: followed({ id: 'p-ended', ...FLINTWOOD, nextCheck: '2027-01-05', over: { status: 'ended', ended: { at: at('2026-12-23'), by: 'player' } } }, storedOf({ ...FLINTWOOD, madeOn: '2026-12-15', check: '2026-12-22', test: dated('2027-01-12', 'Flintwood Rail has not reported higher loads by January 12, 2027.') })),
    span: null, why: null, check: null, health: 'Not checked yet', ended: 'You stopped following it on Dec 23' },
];
/** What an invited player is sent of them, then what the tab's own service reads. */
const SENT = JSON.parse(JSON.stringify(playerAnswerOf({ rows: STATES.map((s) => s.sent) }).rows));
const ROWS = plansViewOf({ ...PLANS_ANSWERS.empty, rows: SENT, counts: { toChoose: 4, following: 2, max: 5 } }).rows;
const rowOf = (key) => ROWS[STATES.findIndex((s) => s.key === key)];
const idOf = (row) => row.sessionId ?? row.planId;

// The pictures' rows: these, as the server sends them (see the head of this file).
if (process.env.WRITE_PLAN_TIME_SPAN_STATES) {
  writeFileSync(process.env.WRITE_PLAN_TIME_SPAN_STATES, `${JSON.stringify({ now: NOW, today: TODAY, states: STATES.map((s, i) => ({ key: s.key, name: s.name, row: SENT[i] })) }, null, 1)}\n`);
}

// ── the screens ─────────────────────────────────────────────────────────────────────────────────────────────────────────

let view;
let errors;
beforeEach(() => { view = null; errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  view?.unmount();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  vi.restoreAllMocks();
});
const all = (sel) => [...view.host.querySelectorAll(sel)];
const one = (sel) => { const found = all(sel); expect(found.length, sel).toBeLessThan(2); return found[0] ?? null; };
const showBoard = (layout, rows, sort = 'confidence') => {
  view?.unmount();
  view = mount(
    <HubLayoutContext.Provider value={layout}><HubPlansContext.Provider value={{ monitor: null, monitoring: {} }}>
      <PlanBoard rows={rows} held={[]} counts={{ toChoose: rows.length, following: 0, max: 5 }} shown={{ sort }} onShow={() => {}} onOpen={() => {}} arrive={() => {}} arriveRow={() => {}} reducedMotion />
    </HubPlansContext.Provider></HubLayoutContext.Provider>,
  );
};
const showPage = (layout, row) => {
  view?.unmount();
  const page = { kind: row.kind, status: 'loading', opened: 1, busy: null, error: null, said: null, facts: null };
  view = mount(
    <HubLayoutContext.Provider value={layout}>
      <PlanPage page={page} row={row} chart={null} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
    </HubLayoutContext.Provider>,
  );
};
const cardFacts = (row) => [...one(`[data-hub-plan-row="${idOf(row)}"]`).querySelector('[data-hub-plan-facts]').children].map((el) => el.textContent);
const pageFacts = () => [...(one('[data-hub-plan-page-facts]')?.children ?? [])].map((el) => el.textContent);
const TO_CHOOSE = STATES.filter((s) => s.sent.kind === 'choose');
const LAYOUTS = ['phone', 'desktop'];

describe('the seven plans are what the server sends and an invited player receives', () => {
  it('each row holds its line, the page\'s own sentence and the next check\'s line; four are to choose, three are followed', () => {
    expect(ROWS).toHaveLength(7);
    expect(STATES.map((s) => s.sent.kind)).toEqual(['choose', 'choose', 'choose', 'followed', 'choose', 'followed', 'followed']);
    expect(ROWS.map((row) => [row.span?.words ?? null, row.span?.why ?? null, row.checkLine])).toEqual(STATES.map((s) => [s.span, s.why, s.check]));
    // nothing was lost on the way to the player, and nothing the screen reads was cut from what was sent
    expect(SENT.map((row) => [row.span, row.checkLine])).toEqual(STATES.map((s) => [s.sent.span, s.sent.checkLine]));
    // the third kind was reached by a longer read that answered and listed none; the second by one that found the day
    expect(STATES.map((s) => s.sent.span?.group ?? null)).toEqual(['medium', 'medium', 'medium', 'medium', 'medium', 'medium', null]);
  });
});

describe.each(LAYOUTS)('the card, %s', (layout) => {
  it.each(TO_CHOOSE)('$name: how long to follow it, then the risk, then the next check, and nothing else in that place', ({ key, span, why, check }) => {
    const row = rowOf(key);
    showBoard(layout, [row]);
    expect(cardFacts(row)).toEqual([span, RISK, check]);
    const card = one(`[data-hub-plan-row="${idOf(row)}"]`).textContent;
    // the check day is said once; "Answer by" and "Next report {day}" have left the card; the sentence the page adds is not on it
    expect([card.match(/Next check/g).length, /Answer by|Next report [A-Z]|No end date/.test(card)]).toEqual([1, false]);
    if (why) expect(card).not.toContain(why);
    expect(card).not.toMatch(/keep following it or stop/);
  });
  it('a passed day on a plan to choose: the first sentence alone, and the card still opens the plan', () => {
    const row = rowOf('passed_choose');
    showBoard(layout, [row]);
    expect(cardFacts(row)[0]).toBe('Its planned time ended Dec 29.');
    expect(one(`[data-hub-plan-row="${idOf(row)}"]`).tagName).toBe('BUTTON');
  });
  it('a card whose next check has passed says none; one with no time span says its risk and its check alone', () => {
    const row = rowOf('test_day');
    showBoard(layout, [{ ...row, checkLine: null }]);
    expect(cardFacts(row)).toEqual(['Follow until Jan 12, when its test ends.', RISK]);
    showBoard(layout, [{ ...row, span: null }]);
    expect(cardFacts(row)).toEqual([RISK, 'Next check Tue Jan 5']);
    // an older answer, with the day in "Answer by" alone: it is not drawn in that place any more
    showBoard(layout, [{ ...row, span: null, checkLine: null, answerBy: 'Answer by Tue Jan 12' }]);
    expect(cardFacts(row)).toEqual([RISK]);
  });
  it('the four to choose side by side: each card has its own line', () => {
    showBoard(layout, TO_CHOOSE.map((s) => rowOf(s.key)));
    expect(all('[data-hub-plan-facts]').map((el) => el.firstElementChild.textContent).sort()).toEqual(TO_CHOOSE.map((s) => s.span).sort());
  });
  it('arranged by time span: the line under the choice is the approved one, every plan of this build is in a lane with a name, and none in "No end date yet"', () => {
    const rows = TO_CHOOSE.map((s) => rowOf(s.key));
    showBoard(layout, rows, 'span');
    expect(all('[data-hub-plans-measure] > span').map((el) => el.textContent)[0]).toBe('Time span is how long to follow a plan: until its test ends, or until the company\'s next report.');
    const lanes = all('[data-hub-plans-lane]').map((lane) => [lane.querySelector('h3').textContent, [...lane.querySelectorAll('[data-hub-plan-row]')].map((el) => el.dataset.hubPlanRow)]);
    expect(lanes).toEqual([['Medium', rows.map(idOf)]]);
    expect(view.host.textContent).not.toMatch(/No end date yet|Not known yet/);
  });
});

describe.each(LAYOUTS)('the top of the plan\'s own page, %s', (layout) => {
  it.each(STATES.filter((s) => s.span))('$name: the time span with the page\'s own sentence, then the risk, then the next check once, then a followed plan\'s own word', ({ key, span, why, check, health }) => {
    showPage(layout, rowOf(key));
    expect(pageFacts()).toEqual([[span, why].filter(Boolean).join(' '), RISK, check, health].filter(Boolean));
    const top = view.host.querySelector('header').textContent;
    expect([top.match(/Next check/g).length, /Answer by|Next report [A-Z]|No end date/.test(top)]).toEqual([1, false]);
  });
  it('a passed day: a followed plan is told it can keep following or stop; a plan to choose is told the first sentence alone', () => {
    showPage(layout, rowOf('passed_followed'));
    expect(pageFacts()[0]).toBe('Its planned time ended Dec 28. You can keep following it or stop.');
    showPage(layout, rowOf('passed_choose'));
    expect(pageFacts()[0]).toBe('Its planned time ended Dec 29.');
    expect(view.host.querySelector('header').textContent).not.toMatch(/keep following it or stop|new numbers|usually report/);
  });
  it('an ended plan shows no time span at all, and no next check: its own line says when it ended', () => {
    showPage(layout, rowOf('ended'));
    expect(pageFacts()).toEqual([RISK, 'Not checked yet']);
    expect(one('[data-hub-plan-ended]').textContent).toBe('You stopped following it on Dec 23');
    expect(view.host.querySelector('header').textContent).not.toMatch(/Follow until|planned time|Next check|keep following/);
  });
  // A PLAN FOLLOWED BEFORE ROWS WERE STORED (the go, ruling 4) has no card: the board draws only plans to choose from. Its own page is the
  // one screen where it says its next check, so that page is drawn here, from the server's own row for a plan with no stored row (the
  // review of 30 Dec 2026, E-2). It is not one of the seven states above: those are the pictures' rows.
  it('a plan followed before rows were stored: no time span, and its next check once, between its risk and its own word', () => {
    const sent = followed({ id: 'p-no-row', ...ALDER, nextCheck: '2027-01-05' }, null);
    expect([sent.kind, sent.span, sent.checkLine]).toEqual(['followed', null, 'Next check Tue Jan 5']);
    const [row] = plansViewOf({ ...PLANS_ANSWERS.empty, rows: JSON.parse(JSON.stringify(playerAnswerOf({ rows: [sent] }).rows)), counts: { toChoose: 0, following: 1, max: 5 } }).rows;
    showPage(layout, row);
    expect(pageFacts()).toEqual(['Not known yet', 'Next check Tue Jan 5', 'Not checked yet']);
    const top = view.host.querySelector('header').textContent;
    expect([top.match(/Next check/g).length, /Follow until|planned time|No end date|Answer by|Next report [A-Z]/.test(top)]).toEqual([1, false]);
  });
  it('the page\'s own sentence stands behind the line in the same place, never as a line of its own', () => {
    showPage(layout, rowOf('report_day'));
    expect(pageFacts().filter((line) => line.includes(EXPECTED))).toEqual([`Follow until its next report, expected Mar 4. ${EXPECTED}`]);
    expect(view.host.textContent.split(EXPECTED)).toHaveLength(2);
  });
});

describe('the words are the server\'s, and the lanes\' names the tab\'s', () => {
  it('no line of the time span is written in the app: the screen draws what it was sent', () => {
    expect(JSON.stringify(PLANS)).not.toMatch(/Follow until|planned time ended|new numbers come out|usually report every three months/);
    expect(PLANS.board.span).toBe('Time span is how long to follow a plan: until its test ends, or until the company\'s next report.');
    expect(PLANS.board.spans).toEqual({ short: 'Short', medium: 'Medium', longer: 'Longer', none: 'No end date yet' });
  });
});
