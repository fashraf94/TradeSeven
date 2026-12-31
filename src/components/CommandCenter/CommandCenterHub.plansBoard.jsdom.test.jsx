// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.plansBoard.jsdom.test.jsx
//
// The Plans tab, session 2, in the connected hub at both sites: THE BOARD AND A PLAN'S OWN PAGE (the go of 23 Dec 2026, section 4). A row for
// every state of the accepted table they own (its states 25 to 34, 42 and 43), the three arrangements with every lane, the ring's two
// halves, what is never drawn (a price, a number in the ring, a level without its counts), and that a plan is followed only by a tap.
// The plans followed are a list whose rows open in place since the go of Dec 27, 2026 (sections/FollowedRows.jsx): what an open row does is
// CommandCenterHub.monitoring.jsdom.test.jsx's; here is what the board says of them, and a followed plan's own page, one press inside the row.
// What layout and paint do is measured in a browser: docs/audits/20261223_PLANS_TAB_SESSION2_BUILD.md.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => f.reads.identity }));
vi.mock('../../hooks/useAgent', () => ({ default: () => f.reads.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => f.reads.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => f.reads.market }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] }) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: (url, opts) => f.route.answer(url, opts) }));

import CommandCenterHub from './CommandCenterHub';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, PLANS_REQUESTS } from './__fixtures__/plansFixtures';
import { CUT, NEVER, NOW, SITES, all, eachLeftOut, good, held, holesIn, lanes, openFollowed, openHub, panel, pickSection, plansRoute, q, readsOf, refused, rowIds, sectionOn, sections, settle, tap, textOf, toClosedList, wordsOf } from './__fixtures__/plansHubKit';
import { byRole, injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reduced: true, reads: readsOf() });
  f.route.reset();
  mounted = null;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read|same key/.test(m));
  mounted?.unmount();
  removeNav();
  layout.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
const choice = (name) => q(`[data-hub-plans-choice="${name}"]`);
const pressed = () => all('[data-hub-plans-choice][aria-pressed="true"]').map((el) => el.dataset.hubPlansChoice);
const row = (id) => q(`[data-hub-plan-row="${id}"]`);
const ring = (root) => { const svg = root.querySelector('[data-hub-plan-ring]'); return [svg.dataset.hubPlanRing, Number(svg.dataset.hubPlanRingLit)]; };
const page = () => q('[data-hub-plan-page]');
const openRow = async (id) => { await tap(row(id)); };
const actions = () => all('[data-hub-plan-action]').map((el) => [el.dataset.hubPlanAction, el.textContent]);
const awayAndBack = async () => { await pickSection('Setups'); await pickSection('Plans'); };
/** The row that is open in Monitoring. */
const openedRow = () => all('[data-hub-plan-row][aria-expanded="true"]').map((el) => el.dataset.hubPlanRow);
/** Stop asks first: both presses. */
const stopIt = async () => { await tap('[data-hub-plan-action="stop"]'); await tap('[data-hub-plan-action="stop-yes"]'); };
/** Every part of the research on the page, whichever tab holds it: its heading, and its words. */
async function partsOf() {
  const parts = {};
  const read = () => {
    for (const el of all('[data-hub-plan-part]')) parts[el.querySelector('h3').textContent] = el.querySelector('div').textContent;
    for (const el of all('[data-hub-plan-date="nextCheck"]')) { const [when, heading, words] = [...el.children].map((x) => x.textContent); parts[heading] = `${when}${words}`; }
  };
  for (const tab of all('[data-hub-plan-tab]').map((el) => el.dataset.hubPlanTab)) { await tap(`[data-hub-plan-tab="${tab}"]`); read(); }
  await tap('[data-hub-plan-tab="why"]');
  return parts;
}
const NOT_ODDS = 'Confidence is how much research is behind a plan. It is not the odds of a profit.';
const planOf = (row_, over = {}) => ({ ...P.followed.plan, planId: row_.planId, ...over });
const [NORTHLINE, COPPERVALE] = A.boardChoose.rows;
const [TIDEWATER] = A.boardFollowing.rows;

describe.each(SITES)('the board, %s', (site) => {
  it('state 25, plans to choose from: the server\'s numbers, its order, every fact as sent, and nothing bought', async () => {
    await open(site, A.boardBoth);
    expect([textOf('[data-hub-plans-board-title]'), pressed()]).toEqual(['To choose from · 3', ['sort:confidence']]);
    // The heading names the board, and nothing on it is a plan they follow.
    expect(q('[data-hub-plans-board]').getAttribute('aria-labelledby')).toBe(q('[data-hub-plans-board-title]').id);
    expect(rowIds()).toEqual(['form-northline', 'form-coppervale', 'form-halden']);
    const card = row('form-northline').textContent;
    for (const fact of ['NRTL', 'Northline Grid', 'New', 'Well supported · 6 sources, 4 from the last 30 days, 1 peer', NORTHLINE.idea, 'Follow until its next report, expected Mar 18.', 'Average · Usually moves 1.8% in a day', 'Next check Thu Feb 18', 'Wrong if orders fall below last quarter in its next report', '"Power for data centers"']) expect(card).toContain(fact);
    // How long to follow it, then the risk, then the next check "and nothing else in that place" (the founder's lines of 30 Dec 2026): the check day
    // is said once, "Answer by" and "Next report {day}" have left the card, and the sentence the plan's own page adds is not on it.
    expect([...row('form-northline').querySelector('[data-hub-plan-facts]').children].map((el) => el.textContent)).toEqual(['Follow until its next report, expected Mar 18.', 'Average · Usually moves 1.8% in a day', 'Next check Thu Feb 18']);
    expect([card.match(/Next check/g).length, /Answer by|Next report Thu|That is when new numbers come out/.test(card)]).toEqual([1, false]);
    expect(textOf('[data-hub-plans-board] [data-hub-plans-nothing-bought]')).toBe('Nothing has been bought');
    expect(textOf('[data-hub-plans-foot]')).toBe('Plans you do not follow leave this list after seven days.');
    // One control a row: a button that opens the plan. Nothing here follows one.
    expect(byRole(panel(), 'button', /follow this/i)).toEqual([]);
  });

  it('state 26, plans followed: one line between the box and the board, which leads to them in Monitoring under the server\'s count', async () => {
    await open(site, A.boardBoth);
    const line = q('[data-hub-following-line]');
    const after = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect([line.textContent, after(q('[data-hub-plans-box]'), line), after(line, q('[data-hub-plans-board]')), q('[data-hub-followed]')]).toEqual(['Following 2 plansOpen Monitoring', true, true, null]);
    await tap(choice('sort:risk'));
    await tap(byRole(line, 'button', 'Open Monitoring')[0]);
    expect([sectionOn(), document.activeElement === sections()[1], rowIds()]).toEqual(['Monitoring', true, ['plan-tidewater', 'plan-alder']]);
    await toClosedList();
    expect([textOf('[data-hub-followed-count]'), textOf('[data-hub-followed-plan="plan-tidewater"] [data-hub-followed-state]')]).toEqual(['Following 2 of 5', 'Not checked yet · first check Jan 5']);
    // What stands over the board is not repeated there, and nothing arranges the list.
    expect([panel().textContent.includes('Nothing has been bought'), panel().textContent.includes(NOT_ODDS), all('[data-hub-plans-choice], [data-hub-plans-lane]').length]).toEqual([false, false, 0]);
    // The arrangement of the plans to choose from is still the player's when they come back to them.
    await pickSection('Plans');
    expect(pressed()).toEqual(['sort:risk']);
  });

  it('nothing to choose from: the board says so, and does not fall over to the plans followed; with none followed there is no line', async () => {
    await open(site, A.boardFollowing);
    expect([textOf('[data-hub-plans-board-title]'), textOf('[data-hub-plans-board-empty]'), rowIds(), pressed(), q('[data-hub-plans-foot]'), all('[data-hub-plans-measure] > span').length]).toEqual(['To choose from · 0', 'No plans to choose from right now.', [], [], null, 0]);
    expect([textOf('[data-hub-plans-board] [data-hub-plans-nothing-bought]'), q('[data-hub-following-line]') !== null, panel().textContent.includes('You are not following')]).toEqual(['Nothing has been bought', true, false]);
    mounted.unmount();
    await open(site, A.boardChoose);
    expect([q('[data-hub-following-line]'), q('[data-hub-plans-board-empty]'), rowIds().length]).toEqual([null, null, 3]);
  });

  it('state 28, the three arrangements: their lanes in order, what each measures, and what confidence is not on every one', async () => {
    await open(site, A.boardChoose);
    const measure = () => all('[data-hub-plans-measure] > span').map((el) => el.textContent);
    expect([lanes(), measure()]).toEqual([[['Well supported', ['form-northline']], ['Supported', ['form-coppervale']], ['Thin', ['form-halden']]], [NOT_ODDS]]);
    await tap(choice('sort:span'));
    expect([lanes(), measure()]).toEqual([[['Short', ['form-coppervale']], ['Medium', ['form-northline']], ['Longer', ['form-halden']]], ['Time span is how long to follow a plan: until its test ends, or until the company\'s next report.', NOT_ODDS]]);
    await tap(choice('sort:risk'));
    expect([lanes(), measure()]).toEqual([[['Calm', ['form-coppervale']], ['Average', ['form-northline']], ['Jumpy', ['form-halden']]], ['Risk is how much the stock usually moves in a day, next to the rest of the list.', NOT_ODDS]]);
    // Arranging asks the server for nothing.
    expect(f.route.calls.map((c) => c.name)).toEqual(['list']);
  });

  it.each([
    ['state 29, no risk', A.boardNoRisk, 'risk', [['Calm', ['form-coppervale']], ['Not known yet', ['form-northline']]]],
    ['state 30, no span', A.boardNoSpan, 'span', [['Short', ['form-coppervale']], ['Not known yet', ['form-northline']]]],
    ['no end date', A.boardNoEnd, 'span', [['Short', ['form-coppervale']], ['No end date yet', ['form-northline']]]],
    ['no evidence', A.boardNoEvidence, 'confidence', [['Supported', ['form-coppervale']], ['Not known yet', ['form-northline']]]],
    ['a row its archetype leads', A.boardArchetypeLed, 'confidence', [['Well supported', ['form-northline']], ['Your archetype', ['form-coppervale']]]],
  ])('%s: a lane of its own at the end', async (_what, view, sort, expected) => {
    await open(site, view);
    if (sort !== 'confidence') await tap(choice(`sort:${sort}`));
    expect(lanes()).toEqual(expected);
  });

  // Each kind of plan in its own section: those to choose on Plans; those followed in Monitoring, five to a list, as many as a player can follow.
  const leftOut = (whole) => [['nothing', whole], ...eachLeftOut(whole, ['kind', 'symbol', 'sessionId', 'planId', 'rev', 'path'])].filter(([path]) => !/^path/.test(path));
  const [TO_CHOOSE, FOLLOWED] = [leftOut({ ...A.boardArchetypeLed.rows[0], leaves: 'Dec 27' }), leftOut({ ...TIDEWATER, lead: 'research' })];
  const LISTS = [['Plans', TO_CHOOSE], ...FOLLOWED.flatMap((_, i) => (i % 5 === 0 ? [['Monitoring', FOLLOWED.slice(i, i + 5)]] : []))];
  it.each(LISTS)('%s, list %#: any fact the server did not send is not drawn, on the row and on its page: no "null", no empty quotes, no dot beside nothing', async (place, facts) => {
    const choosing = place === 'Plans';
    expect([TO_CHOOSE.length > 20, FOLLOWED.length > 20, facts.length > 0]).toEqual([true, true, true]);
    const cases = facts.map(([path, r], i) => [path, { ...r, ...(choosing ? { sessionId: `form-${i}` } : { planId: `plan-${i}` }) }]);
    f.route.on.readSession = good(P.free);
    f.route.on.readPlan = (body) => good({ plan: { ...P.followed.plan, planId: body.planId } });
    // The list of the plans followed: its wide form at one site, a phone's at the other.
    layout.state.followedWidth = site === 'desktop' ? 932 : 362;
    await open(site, { ...A.boardBoth, rows: cases.map(([, r]) => r) });
    await pickSection(place);
    for (const sort of choosing ? ['confidence', 'span', 'risk'] : ['none']) {
      if (choosing) await tap(choice(`sort:${sort}`));
      expect([sort, holesIn(panel())]).toEqual([sort, []]);
    }
    expect(rowIds().length).toBe(cases.length);
    // The page is the same at both sites: its sweep runs at one.
    for (const id of site === 'desktop' ? rowIds().filter((x) => cases[Number(x.split('-')[1])][0] !== 'nothing') : []) {
      await (choosing ? openRow : openFollowed)(id);
      expect([cases[Number(id.split('-')[1])][0], holesIn(page()), page().getAttribute('aria-label')]).toEqual([expect.any(String), [], expect.not.stringContaining('null')]);
      await tap('[data-hub-plan-back]');
    }
  }, 60000);

  it('state 31, the percent only on a row that has one', async () => {
    await open(site, A.boardChoose);
    expect(all('[data-hub-plan-row]').map((el) => el.querySelector('[data-hub-plan-percent]')?.textContent ?? null)).toEqual([null, '8%', null]);
  });

  it('states 32 and 34: the server\'s date on a row about to leave; an ended plan is in Monitoring, marked, also with no line on Plans', async () => {
    await open(site, A.boardLeaving);
    expect(textOf('[data-hub-plan-leaves]')).toBe('Leaves this list Dec 24');
    mounted.unmount();
    // The server does not count a plan that ended, and the line says the count.
    await open(site, { ...A.boardEnded, counts: { ...A.boardEnded.counts, following: 0 } });
    expect(q('[data-hub-following-line]')).toBeNull();
    await toClosedList();
    expect([rowIds(), textOf('[data-hub-followed-state]')]).toEqual([['plan-alder'], 'You stopped following it on Dec 20']);
  });

  it('state 33, how each followed plan stands: its last check in words, and the dot before them', async () => {
    await open(site, A.boardHealth);
    await toClosedList();
    expect(all('[data-hub-followed-state]').map((el) => [wordsOf(el), el.querySelector('[data-hub-monitor-dot]').dataset.hubMonitorDot])).toEqual([
      ['Checked Dec 21 · quiet', 'holds'], ['Strained · your call', 'strained'], ['It ended on Dec 21', 'broken'], ['Not checked yet · first check Jan 5', 'waits'],
    ]);
  });

  it('what the server\'s first answer may hold, a name and a symbol alone: each row closes up around them', async () => {
    await open(site, A.boardBare);
    expect(all('[data-hub-plan-row]').map((el) => el.textContent)).toEqual(['NRTLNorthline GridNot known yet', 'CPVLCoppervale CableNot known yet', 'HLDNHalden CoolingNot known yet']);
    expect(all('[data-hub-plan-chart]')).toHaveLength(0);
  });

  it('the ring: three parts lit by the level, nothing written in it, and no right half without an archetype', async () => {
    await open(site, A.boardChoose);
    expect(all('[data-hub-plan-row]').map(ring)).toEqual([['one', 3], ['one', 2], ['one', 1]]);
    for (const svg of all('[data-hub-plan-ring]')) {
      expect([svg.textContent, svg.querySelectorAll('path').length, svg.getAttribute('aria-hidden')]).toEqual(['', 3, 'true']);
      // Its own half of the width, so the card closes up to it.
      expect(Number(svg.getAttribute('width')) * 2).toBe(Number(svg.getAttribute('height')));
    }
    mounted.unmount();
    await open(site, A.boardArchetypeLed);
    const led = row('form-coppervale');
    expect([ring(led), led.querySelectorAll('[data-hub-plan-ring] path').length, led.querySelector('[data-hub-plan-evidence]').textContent]).toEqual([['two', 0], 4, 'Not known yetDiversifier · A setup is forming']);
    // Both known: each half has its own, and neither changes the other.
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, { ...A.boardArchetypeLed, rows: A.boardArchetypeLed.rows.map((r) => ({ ...r, evidence: NORTHLINE.evidence })) });
    const [research, right] = [[...row('form-coppervale').querySelectorAll('[data-hub-plan-ring] path')].slice(0, 3), row('form-coppervale').querySelectorAll('[data-hub-plan-ring] path')[3]];
    expect([ring(row('form-coppervale')), new Set(research.map((p) => p.style.stroke)).size, right.style.stroke === research[0].style.stroke]).toEqual([['two', 3], 1, false]);
  });

  it('a level never without its counts, and no price anywhere on the board or in the list', async () => {
    // The list's wide form: on a phone a followed row has no level, and the open one shows it.
    layout.state.followedWidth = 932;
    await open(site, A.boardBoth);
    for (const [place, card, many] of [['Plans', '[data-hub-plan-row]', 3], ['Monitoring', '[data-hub-followed-row]', 2]]) {
      await (place === 'Monitoring' ? toClosedList() : pickSection(place));
      expect(all(card)).toHaveLength(many);
      for (const el of all(card)) expect(el.querySelector('[data-hub-plan-evidence]').textContent).toMatch(/^(Thin|Supported|Well supported) · \d+ sources?, /);
      expect(panel().textContent).not.toMatch(/\$|187\.2|171\.4/);
    }
  });

  it('the small chart only on a row with a path', async () => {
    await open(site, A.boardChoose);
    expect(all('[data-hub-plan-row]').map((el) => el.querySelectorAll('[data-hub-plan-chart]').length)).toEqual([1, 0, 0]);
  });
});

describe.each(SITES)('a plan\'s own page, %s', (site) => {
  it('state 42, a plan to choose: its saved facts, Follow, and nothing bought; the box and the board give way', async () => {
    f.route.on.readSession = good(P.free);
    await open(site, A.boardBoth);
    await openRow('form-northline');
    expect([q('[data-hub-plans-box]'), q('[data-hub-plans-board]'), page().dataset.hubPlanPage]).toEqual([null, null, 'choose']);
    expect(f.route.named('readSession').map((c) => c.url)).toEqual(['/api/forge/shared-research?sessionId=form-northline']);
    expect(all('[data-hub-plan-tab]').map((el) => el.textContent)).toEqual(['Why', 'Risks', 'Evidence', 'Dates']);
    expect(await partsOf()).toEqual({
      'The question': 'Will its new orders outlast this year?',
      'A dated fact': 'It reported a third more switchgear orders than a year ago.news.example.com · Wed Dec 9',
      'What could go wrong': 'orders fall below last quarter in its next report',
      'Related companies': 'Coppervale Cable CPVLIt sells Northline the heavy cable inside each unit.Halden Cooling HLDN',
      'The next check': 'Thu Feb 18Whether orders are still rising.',
    });
    const link = q('[data-hub-plan-saved] a');
    expect([link.href, link.target, link.rel]).toEqual(['https://news.example.com/northline-orders', '_blank', 'noopener noreferrer']);
    expect([q('[data-hub-plan-action="follow"]').textContent, q('[data-hub-plan-action="stop"]'), textOf('[data-hub-plan-page] [data-hub-plans-nothing-bought]')]).toEqual(['Follow this plan', null, 'Nothing has been bought']);
    expect(textOf('[data-hub-plan-confidence]')).toBe(NOT_ODDS);
    // the top of the page: how long to follow it, with the sentence the page alone adds, then the risk, then the next check, once
    for (const fact of ['Follow until its next report, expected Mar 18. That is when new numbers come out.', 'Average · Usually moves 1.8% in a day', 'Next check Thu Feb 18', '"Power for data centers"', NORTHLINE.idea]) expect(page().querySelector('header').textContent).toContain(fact);
    expect([page().querySelector('header').textContent.match(/Next check/g).length, /Answer by|Next report Thu/.test(page().querySelector('header').textContent)]).toEqual([1, false]);
    expect(page().textContent).not.toMatch(/secret|187\.2|171\.4|0\.42|earnings|\$/);
    // It takes the whole width while it is open, and Deploy stays on the page.
    expect(page().querySelector('[data-hub-plan-wide]').textContent).toContain('"stage" "panel" "side"');
    expect(document.activeElement).toBe(page());
  });

  it('its facts on their way, then not: the row\'s own are there from the first frame, and "Try again" asks again', async () => {
    const ask = held(refused(500, {}));
    f.route.on.readSession = ask;
    await open(site, A.boardBoth);
    await openRow('form-northline');
    expect([page().textContent.includes('Loading this plan.'), page().textContent.includes(NORTHLINE.idea), q('[data-hub-plan-action="follow"]').disabled]).toEqual([true, true, true]);
    await ask.land();
    expect([textOf('[data-hub-plan-error] span'), q('[data-hub-plan-saved]')]).toEqual(['Something went wrong with the research.', null]);
    f.route.on.readSession = CUT;
    q('[data-hub-plan-error] button').focus();
    await tap(q('[data-hub-plan-error] button'));
    // The whole of it, with the link: "Try again" is said once. The link went as it was pressed, and the page has the focus.
    expect([textOf('[data-hub-plan-error]'), document.activeElement === page()]).toEqual(['The connection dropped. This is the last update we have.Try again', true]);
    f.route.on.readSession = good(P.free);
    await tap(q('[data-hub-plan-error] button'));
    expect([q('[data-hub-plan-error]'), Object.keys(await partsOf()).length]).toEqual([null, 5]);
  });

  it('Follow is one tap and one request; the plan is then followed, and Back leads to it in Monitoring, open', async () => {
    const saved = held(good({ plan: planOf({ planId: 'form-northline' }) }));
    Object.assign(f.route.on, { readSession: good(P.free), follow: saved });
    await open(site, A.boardChoose);
    await openRow('form-northline');
    expect(f.route.named('follow')).toHaveLength(0);
    q('[data-hub-plan-action="follow"]').focus();
    await tap('[data-hub-plan-action="follow"]');
    await tap('[data-hub-plan-action="follow"]');
    expect([f.route.named('follow').map((c) => c.body), q('[data-hub-plan-action="follow"]').getAttribute('aria-disabled')]).toEqual([[{ action: 'plan', op: 'save', sessionId: 'form-northline' }], 'true']);
    const followed = { ...NORTHLINE, kind: 'followed', planId: 'form-northline', rev: 1, health: { state: 'not_checked', words: 'Not checked yet' }, lastLine: null, isNew: false };
    f.route.on.list = good({ ...A.boardChoose, rows: [COPPERVALE, followed], counts: { toChoose: 1, following: 1, max: 5 } });
    await saved.land();
    expect([page().dataset.hubPlanPage, q('[data-hub-plan-action]').textContent, textOf('[data-hub-plans-nothing-bought]')]).toEqual(['followed', 'Stop following', 'Nothing has been bought']);
    expect(textOf('[data-hub-plan-story]')).toBe('Tue Dec 22 · You started following NRTL. Its next check is Feb 18.');
    // Heard too; and the focus is on the page, never on the Stop that came where Follow was.
    expect([textOf('[data-hub-plan-page] header [role="status"]'), document.activeElement === page()]).toEqual(['You started following NRTL. Its next check is Feb 18.', true]);
    await tap('[data-hub-plan-back]');
    expect([sectionOn(), rowIds(), openedRow(), document.activeElement === row('form-northline'), f.route.named('readPanel').length]).toEqual(['Monitoring', ['form-northline'], ['form-northline'], true, 1]);
    // The page is closed: Plans is the board again.
    await pickSection('Plans');
    expect([page(), rowIds()]).toEqual([null, ['form-coppervale']]);
  });

  it('Follow, and Back before the tab has been read again: Monitoring waits for its row, and says nothing false; and an answer takes no focus from a player who has moved on', async () => {
    const saved = held(good({ plan: planOf({ planId: 'form-northline' }) }));
    Object.assign(f.route.on, { readSession: good(P.free), follow: saved });
    await open(site, A.boardChoose);
    await openRow('form-northline');
    q('[data-hub-plan-action="follow"]').focus();
    await tap('[data-hub-plan-action="follow"]');
    q('[data-hub-plan-back]').focus();
    const followed = { ...NORTHLINE, kind: 'followed', planId: 'form-northline', rev: 1, isNew: false };
    const list = held(good({ ...A.boardChoose, rows: [COPPERVALE, followed], counts: { toChoose: 1, following: 1, max: 5 } }));
    f.route.on.list = list;
    await saved.land();
    expect([page().dataset.hubPlanPage, document.activeElement === q('[data-hub-plan-back]')]).toEqual(['followed', true]);
    await tap('[data-hub-plan-back]');
    expect([sectionOn(), panel().textContent, q('[data-hub-monitoring-none]')]).toEqual(['Monitoring', PLANS.loading, null]);
    await list.land();
    expect([rowIds(), openedRow(), document.activeElement === row('form-northline')]).toEqual([['form-northline'], ['form-northline'], true]);
  });

  it('state 27, at five plans: Follow is refused with the server\'s line, and the plan stays one to choose', async () => {
    Object.assign(f.route.on, { readSession: good(P.free), follow: refused(409, P.full) });
    await open(site, A.boardFull);
    await openRow('form-northline');
    q('[data-hub-plan-action="follow"]').focus();
    await tap('[data-hub-plan-action="follow"]');
    expect([textOf('[data-hub-plan-action-error]'), page().dataset.hubPlanPage, q('[data-hub-plan-action]').disabled, document.activeElement === q('[data-hub-plan-action]')]).toEqual([P.full.message, 'choose', false, true]);
  });

  it('a followed plan: read by its id; Stop reads it again just before, and stops the revision it finds', async () => {
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: good({ plan: planOf(TIDEWATER, { rev: 8, status: 'ended', ended: P.stopped.plan.ended, story: P.stopped.plan.story }) }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    expect([page().dataset.hubPlanPage, q('[data-hub-plan-action="follow"]'), Object.keys(await partsOf()).length]).toEqual(['followed', null, 5]);
    // A check raised its revision since the page was opened.
    f.route.on.readPlan = good({ plan: planOf(TIDEWATER, { rev: 7 }) });
    await tap('[data-hub-plan-action="stop"]');
    expect(f.route.calls.filter((c) => c.body?.action === 'plan')).toHaveLength(1);
    q('[data-hub-plan-action="stop-yes"]').focus();
    await tap('[data-hub-plan-action="stop-yes"]');
    expect(f.route.calls.filter((c) => c.body?.action === 'plan').map((c) => c.body)).toEqual([
      { action: 'plan', op: 'read', planId: 'plan-tidewater' }, { action: 'plan', op: 'read', planId: 'plan-tidewater' }, { action: 'plan', op: 'stop', planId: 'plan-tidewater', rev: 7 },
    ]);
    expect([q('[data-hub-plan-action]'), textOf('[data-hub-plan-story]')]).toEqual([null, expect.stringContaining('You stopped following NRTL.')]);
    expect([textOf('[data-hub-plan-page] header [role="status"]'), document.activeElement === page()]).toEqual([expect.stringContaining('You stopped following NRTL.'), true]);
  });

  // THE PAGE DRAWS THE ROW OF THE TAB'S LAST READ, which still holds "Follow until …" and "Next check …" of a plan that has since ended (the
  // review of 30 Dec 2026, C-1). The page's own answer says the plan ended, and then neither is drawn, whether or not the tab is read again.
  it('just stopped, with the tab not read again yet: the page says no time span and no next check of the plan that has ended', async () => {
    const facts = () => [...(q('[data-hub-plan-page-facts]')?.children ?? [])].map((el) => el.textContent);
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: good({ plan: planOf(TIDEWATER, { rev: 8, status: 'ended', ended: P.stopped.plan.ended, story: P.stopped.plan.story }) }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    // still followed: the time span with the page's own sentence, the risk, the next check, how it stands
    const before = facts();
    expect(before).toEqual([`${TIDEWATER.span.words} ${TIDEWATER.span.why}`, expect.stringContaining(TIDEWATER.risk.word), TIDEWATER.checkLine, TIDEWATER.health.words]);
    const rest = [before[1], before[3]];
    // the tab's next read is held back: the row in hand is the one from before the stop
    const ended = 'You stopped following it on Dec 23';
    const later = held(good({ ...A.boardFollowing, rows: A.boardFollowing.rows.map((r) => (r.planId === 'plan-tidewater' ? { ...r, span: null, checkLine: null, ended } : r)) }));
    f.route.on.list = later;
    await stopIt();
    expect([facts(), actions(), textOf('[data-hub-plan-ended]')]).toEqual([rest, [], null]);
    // and when it lands, the same two, with the plan's own line of when it ended
    await later.land();
    expect([facts(), textOf('[data-hub-plan-ended]')]).toEqual([rest, ended]);
  });
  it('a plan that ended since the tab was read, and the tab\'s read cut after a stop: the page says no time span and no next check either', async () => {
    const facts = () => [...(q('[data-hub-plan-page-facts]')?.children ?? [])].map((el) => el.textContent);
    const over = planOf(TIDEWATER, { rev: 8, status: 'ended', ended: P.stopped.plan.ended, story: P.stopped.plan.story });
    const rest = [expect.stringContaining(TIDEWATER.risk.word), TIDEWATER.health.words];
    // ended elsewhere (a check ended it): the page is only opened, nothing is pressed, and the tab is not read again
    f.route.on.readPlan = good({ plan: over });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    expect([facts(), actions()]).toEqual([rest, []]);
    mounted.unmount();
    // stopped here, and the read of the tab that follows is cut: the stale row stays in hand for as long as the page is open
    forgetHubPlansForTests();
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: good({ plan: over }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    expect(facts()).toHaveLength(4);
    f.route.on.list = CUT;
    await stopIt();
    expect([facts(), actions()]).toEqual([rest, []]);
  });
  it('Stop asks first: the first press sends nothing; the step says what a stop means, "Keep following" has the focus and keeps the plan', async () => {
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    const sent = f.route.calls.length;
    for (let i = 0; i < 2; i += 1) {
      q('[data-hub-plan-action="stop"]').focus();
      await tap('[data-hub-plan-action="stop"]');
      expect([actions(), document.activeElement === q('[data-hub-plan-action="keep"]'), textOf('[data-hub-plan-stop-asks]')]).toEqual([[['keep', PLANS.page.keep], ['stop-yes', PLANS.page.stop]], true, PLANS.page.stopAsks]);
      // Heard with either answer, and before them on the page.
      const asks = q('[data-hub-plan-stop-asks]');
      // As tall as the Stop it replaces, so a second tap in the same place finds neither answer (measured in a browser at five widths).
      expect(parseInt(asks.style.minHeight, 10)).toBeGreaterThanOrEqual(44);
      for (const el of all('[data-hub-plan-action]')) expect([el.getAttribute('aria-describedby') === asks.id, Boolean(asks.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)]).toEqual([true, true]);
      await tap('[data-hub-plan-action="keep"]');
      expect([actions(), q('[data-hub-plan-stop-asks]'), document.activeElement === page()]).toEqual([[['stop', PLANS.page.stop]], null, true]);
    }
    expect([f.route.calls.length, page().dataset.hubPlanPage]).toEqual([sent, 'followed']);
  });

  it('while a stop is out the step stays: another press on either answer sends nothing more and closes nothing', async () => {
    const out = held(good({ plan: planOf(TIDEWATER, { rev: 8, status: 'ended', ended: P.stopped.plan.ended, story: P.stopped.plan.story }) }));
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: out });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    await tap('[data-hub-plan-action="stop"]');
    await tap('[data-hub-plan-action="stop-yes"]');
    for (const key of ['stop-yes', 'keep']) {
      await tap(`[data-hub-plan-action="${key}"]`);
      expect([actions().length, q(`[data-hub-plan-action="${key}"]`).getAttribute('aria-disabled'), f.route.named('stopPlan').length]).toEqual([2, 'true', 1]);
    }
    await out.land();
    expect([actions(), f.route.named('stopPlan').length]).toEqual([[], 1]);
  });

  it('the step goes with the page: another tab and back, or the board, and it asks from the start', async () => {
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    await tap('[data-hub-plan-action="stop"]');
    await awayAndBack();
    expect(actions()).toEqual([['stop', PLANS.page.stop]]);
    await tap('[data-hub-plan-action="stop"]');
    await tap('[data-hub-plan-back]');
    await openFollowed('plan-tidewater');
    expect([actions(), document.activeElement === page()]).toEqual([[['stop', PLANS.page.stop]], true]);
    expect(f.route.named('stopPlan')).toHaveLength(0);
  });

  it('another tab and back while a stop is out: Stop opens no step until the answer, and a refusal leaves none open', async () => {
    const { message } = PLANS_REQUESTS.planStale;
    const out = held(refused(409, { error: 'stale', message, plan: planOf(TIDEWATER, { rev: 2 }) }));
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: out });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    await stopIt();
    await awayAndBack();
    await tap('[data-hub-plan-action="stop"]');
    expect([actions(), q('[data-hub-plan-action]').getAttribute('aria-disabled')]).toEqual([[['stop', PLANS.page.stop]], 'true']);
    await out.land();
    expect([actions(), textOf('[data-hub-plan-action-error]'), f.route.named('stopPlan').length]).toEqual([[['stop', PLANS.page.stop]], message, 1]);
  });

  it('state 43, changed elsewhere: the server\'s line, and the plan as it is now', async () => {
    const { message } = PLANS_REQUESTS.planStale;
    Object.assign(f.route.on, { readPlan: good({ plan: planOf(TIDEWATER) }), stopPlan: refused(409, { error: 'stale', message, plan: planOf(TIDEWATER, { rev: 2, story: P.checked.plan.story }) }) });
    await open(site, A.boardFollowing);
    await openFollowed('plan-tidewater');
    await stopIt();
    expect([textOf('[data-hub-plan-action-error]'), textOf('[data-hub-plan-story]'), q('[data-hub-plan-action="stop"]').disabled]).toEqual([message, expect.stringContaining('Nothing new on NRTL since you followed it.'), false]);
    // The step has gone with the control that was pressed; the focus is on the page, and the next stop asks again.
    expect([q('[data-hub-plan-stop-asks]'), document.activeElement === page()]).toEqual([null, true]);
    // The board's own numbers may be old too: the tab is read again.
    expect(f.route.named('list')).toHaveLength(2);
  });

  it('the connection cut on Follow: the tab\'s line, and the button is there to press again', async () => {
    Object.assign(f.route.on, { readSession: good(P.free), follow: CUT });
    await open(site, A.boardChoose);
    await openRow('form-northline');
    await tap('[data-hub-plan-action="follow"]');
    const again = q('[data-hub-plan-action="follow"]');
    expect([textOf('[data-hub-plan-action-error]'), again.disabled, again.getAttribute('aria-disabled')]).toEqual([PLANS.dropped, false, null]);
    await tap(again);
    expect(f.route.named('follow')).toHaveLength(2);
  });

  it('Back keeps the arrangement the player had, and gives the focus to the row they opened', async () => {
    f.route.on.readSession = NEVER;
    await open(site, A.boardBoth);
    await tap(choice('sort:risk'));
    await openRow('form-halden');
    await tap('[data-hub-plan-back]');
    expect([pressed(), document.activeElement === row('form-halden')]).toEqual([['sort:risk'], true]);
    // Once: another arrangement does not take the focus back.
    choice('sort:span').focus();
    await tap(choice('sort:span'));
    expect(document.activeElement).toBe(choice('sort:span'));
  });

  it('Back from a followed plan\'s page: Monitoring, that plan still open where it was, its row with the focus, and not asked for again', async () => {
    await open(site, A.boardBoth);
    await openFollowed('plan-alder');
    const asked = f.route.named('readPanel').length;
    expect([sectionOn(), page().dataset.hubPlanPage]).toEqual(['Plans', 'followed']);
    await tap('[data-hub-plan-back]');
    expect([sectionOn(), openedRow(), document.activeElement === row('plan-alder'), f.route.named('readPanel').length, page()]).toEqual(['Monitoring', ['plan-alder'], true, asked, null]);
    // By the section's name in place of Back: its page is closed as well, and Plans is the board again. What was opened since stays open.
    await openFollowed('plan-alder');
    await pickSection('Monitoring');
    await tap(row('plan-tidewater'));
    await pickSection('Plans');
    expect([page(), rowIds().length]).toEqual([null, 3]);
    await pickSection('Monitoring');
    expect(openedRow()).toEqual(['plan-tidewater']);
  });

  it('Back from the page of a followed plan that has left the list: another one is open in its place, with the focus on the section\'s name; a row that comes later takes nothing', async () => {
    await open(site, A.boardBoth);
    await openFollowed('plan-alder');
    f.route.on.list = good({ ...A.boardBoth, rows: A.boardBoth.rows.filter((r) => r.planId !== 'plan-alder'), counts: { toChoose: 3, following: 1, max: 5 } });
    act(() => { vi.setSystemTime(NOW + 3_600_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    await tap('[data-hub-plan-back]');
    expect([sectionOn(), rowIds(), openedRow(), document.activeElement === sections()[1]]).toEqual(['Monitoring', ['plan-tidewater'], ['plan-tidewater'], true]);
    f.route.on.list = good(A.boardBoth);
    act(() => { vi.setSystemTime(NOW + 5_400_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([rowIds(), openedRow(), document.activeElement === sections()[1]]).toEqual([['plan-tidewater', 'plan-alder'], ['plan-tidewater'], true]);
  });

  it('Back when its row has left the list: the board\'s own heading has the focus; with no plan left at all, the panel', async () => {
    f.route.on.readSession = good(P.free);
    Object.assign(f.route.on, { follow: refused(409, { error: 'stale', message: 'x', plan: planOf(TIDEWATER) }) });
    await open(site, A.boardChoose);
    await openRow('form-northline');
    f.route.on.list = good({ ...A.boardChoose, rows: A.boardChoose.rows.slice(1), counts: { toChoose: 2, following: 0, max: 5 } });
    act(() => { vi.setSystemTime(NOW + 3_600_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    await tap('[data-hub-plan-back]');
    expect([rowIds(), document.activeElement === q('[data-hub-plans-board-title]')]).toEqual([['form-coppervale', 'form-halden'], true]);
    // It comes back with a later read: the focus stays where it is.
    f.route.on.list = good(A.boardChoose);
    act(() => { vi.setSystemTime(NOW + 5_400_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([rowIds().length, document.activeElement === q('[data-hub-plans-board-title]')]).toEqual([3, true]);
    await openRow('form-coppervale');
    f.route.on.list = good({ ...A.boardChoose, rows: [], counts: { toChoose: 0, following: 0, max: 5 } });
    act(() => { vi.setSystemTime(NOW + 7_200_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    await tap('[data-hub-plan-back]');
    expect([textOf('[data-hub-plans-empty]'), document.activeElement === panel()]).toEqual([PLANS.noPlansYet, true]);
  });

  it('the row that had the focus back moves to another lane while the player types: the focus stays in the box', async () => {
    f.route.on.readSession = NEVER;
    await open(site, A.boardBoth);
    await openRow('form-northline');
    await tap('[data-hub-plan-back]');
    expect(document.activeElement).toBe(row('form-northline'));
    const words = q('[data-hub-plans-words]');
    words.focus();
    f.route.on.list = good({ ...A.boardBoth, rows: A.boardBoth.rows.map((r) => (r.sessionId === 'form-northline' ? { ...r, evidence: A.boardBoth.rows.find((x) => x.sessionId === 'form-halden').evidence } : r)) });
    act(() => { vi.setSystemTime(NOW + 3_600_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([lanes().at(-1)[1].includes('form-northline'), document.activeElement === words]).toEqual([true, true]);
  });

  it('another tab and back: the page is still open and takes no focus from the tab; then Back, and the arrangement is as they left it', async () => {
    f.route.on.readSession = NEVER;
    await open(site, A.boardBoth);
    await tap(choice('sort:risk'));
    await openRow('form-halden');
    await pickSection('Setups');
    sections()[2].focus();
    await tap(sections()[2]);
    expect([page() !== null, document.activeElement === sections()[2]]).toEqual([true, true]);
    await tap('[data-hub-plan-back]');
    expect(pressed()).toEqual(['sort:risk']);
  });

  it('text the server holds is only ever text, and only a web address is a link', async () => {
    const form = structuredClone(P.free.form);
    form.fields.fact = { ...form.fields.fact, text: '<b>bold</b>', url: 'javascript:alert(1)' };
    f.route.on.readSession = good({ ...P.free, form });
    await open(site, { ...A.boardChoose, rows: [{ ...NORTHLINE, idea: '<img src=x onerror=alert(1)>', direction: '<script>1</script>' }] });
    expect(row('form-northline').textContent).toContain('<img src=x onerror=alert(1)>');
    await openRow('form-northline');
    expect([textOf('[data-hub-plan-part="fact"] div'), page().querySelectorAll('img,script,b,a').length]).toEqual(['<b>bold</b>Wed Dec 9', 0]);
  });
});
