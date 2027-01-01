// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.planPattern.jsdom.test.jsx
//
// WHAT THE ARCHETYPE'S PATTERN IS DOING, ON A FOLLOWED PLAN'S ROW (the plan thread's page of Dec 31, 2026, part 1, and its answer of that day), in
// the connected hub at both sites, for a pilot player and for the owner of a book:
//   - "A row for every line id of Part A, wide and on a phone, switch on": lines A1, A2, A3, A5 and A6 on each short row of both Overviews and on
//     Monitoring's list rows; lines A7 and A4 under the pilot Overview's heading, and on no other screen (ruling 8).
//   - "one test that with the switch off ... the screens are the same as on main": a tab's answer that holds every piece draws, with the switch
//     off, the page of the same answer without them, letter for letter; with the switch on the same answer draws another page (the control).
//   - "A player whose agent has no archetype: draw nothing, no row piece and no lead" (ruling 7).
// The lines are typed out here from the page's section 10, never taken from the words file, so a line put in the wrong place is seen. What the
// server sends for each read is api/_utils/planUpdates/reader.test.js's; that a late read's row is sent without its piece, directionPlans/tab.test.js's.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null, form: 'allowlist', pattern: true }));
// THE SWITCH, read when it is asked: on in every row but the rows of the switch off, which read the file's own value
vi.mock('../../config/planPatternStateFlags', async (original) => {
  const shipped = await original();
  return { get PLAN_PATTERN_STATE_ENABLED() { return f.pattern === 'shipped' ? shipped.PLAN_PATTERN_STATE_ENABLED : f.pattern; } };
});
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), get SHARED_RESEARCH_FORM_MODE() { return f.form; } }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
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
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, asOwner } from './__fixtures__/plansFixtures';
import { C } from './hub/hubStyle';
import { NOW, SITES, all, good, openHub, panelOf, plansRoute, q, refused, settle, tap } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mount, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row.
vi.setConfig({ testTimeout: 30_000 });

const BOOK = JSON.parse(JSON.stringify(buildBookView(sceneInput('sample'))));
function NoBook() { useIdeaBook({ enabled: true }); return null; }
async function forgetBook() { const { book } = f.route.on; f.route.on.book = undefined; const x = mount(<NoBook />); await settle(); x.unmount(); f.route.on.book = book; }

// ── the page's lines, typed from its section 10 ─────────────────────────────
const A1 = 'Trend Follower\'s pattern, Mon Jan 11: Found';
const A2 = 'Trend Follower\'s pattern, Mon Jan 11: Waiting';
const A3 = 'Trend Follower\'s pattern, Mon Jan 11: Nothing yet';
const A4 = 'Your agent\'s archetype has no pattern to show here yet.';
const A5 = 'Trend Follower\'s pattern: No read for this stock';
const A6 = 'Trend Follower\'s pattern, Mon Jan 11: Not judged';
const A7 = 'After each market day, your archetype looks for its pattern on the stock of each plan you follow.';
const HEADING = 'Nothing has been bought';
const TODAYS_LEAD = 'Your agents research plans, and you choose which to follow.';

// ── the rows: five followed plans (the most there can be) and one to choose, as the server sends them ───────────────────
const FIVE = A.boardFull.rows.filter((row) => row.kind === 'followed');
const [ONE, TWO, THREE, FOUR, FIVE_TH] = FIVE.map((row) => row.planId);
const answered = (answer, archetype = 'momentum_chaser') => ({ archetype, answer, night: '2027-01-11', nightWords: 'Mon Jan 11', why: null });
const without = (why, archetype) => ({ archetype, answer: null, night: null, nightWords: null, why });
const PIECES = { [ONE]: answered('found'), [TWO]: answered('waiting'), [THREE]: answered('nothing_yet'), [FOUR]: without('no_read', 'momentum_chaser'), [FIVE_TH]: answered('not_judged') };
const LINES = { [ONE]: A1, [TWO]: A2, [THREE]: A3, [FOUR]: A5, [FIVE_TH]: A6 };
/** The tab's answer with a piece on each followed row: `pieceOf(row)` gives it, or undefined for a row that is sent none. */
const viewWith = (pieceOf, view = A.boardFull) => ({ ...view, rows: view.rows.map((row) => { const piece = row.kind === 'followed' ? pieceOf(row) : undefined; return piece === undefined ? row : { ...row, pattern: piece }; }) });
const EVERY = viewWith((row) => PIECES[row.planId]);
const NO_PATTERN = viewWith(() => without('no_pattern', 'degen'));
const NO_ARCHETYPE = viewWith(() => without('no_archetype', null));

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
const fresh = async () => {
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reads: f.reads, form: 'allowlist' });
  f.route.reset({ readPlan: (body) => good({ plan: { ...P.followed.plan, planId: body.planId } }) });
  await forgetBook();
};
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  const { readsOf } = await import('./__fixtures__/plansHubKit');
  Object.assign(f, { reads: readsOf(), pattern: true });
  mounted = null;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  await fresh();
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

const open = async (site, view) => {
  f.route.on.list = good(view);
  layout.state.followedWidth = site === 'mobile' ? 362 : 932;
  mounted = await openHub(CommandCenterHub, site, layout);
};
const openOwner = async (site, view) => { f.route.on.book = { book: BOOK }; await open(site, asOwner(view)); };
const tabs = () => all('[data-hub-book-tabs] [role="tab"]');
const pick = (name) => tap(tabs().find((el) => el.textContent.startsWith(name)));
const opened = () => all('[data-hub-plan-row][aria-expanded="true"]').map((el) => el.dataset.hubPlanRow);
/**
 * Monitoring with every row closed: the row that opens as the player arrives is closed again. Its arrow turns back a frame later (the motion
 * library's own loop, on the real clock), so the frames are waited for: two pages are compared whole below.
 */
const shut = async () => {
  const [id] = opened();
  if (id) await tap(q(`[data-hub-plan-row="${id}"]`));
  // at least two frames, and then for as long as an arrow still stands turned (a loaded machine draws a frame late)
  for (let i = 0; i < 80 && (i < 2 || document.body.innerHTML.includes('rotate(180deg)')); i += 1) await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 30); }); });
  expect(opened()).toEqual([]);
};

/** Each kind of player on each of the three screens the piece is drawn on. */
const MONITORING = [
  ['a pilot player\'s Monitoring', async (site, view) => { await open(site, view); await pick('Monitoring'); await shut(); }],
  ['Monitoring over a book', async (site, view) => { await openOwner(site, view); await pick('Monitoring'); await shut(); }],
];
const PILOT_OVERVIEW = ['a pilot player\'s Overview', async (site, view) => { await open(site, view); await pick('Overview'); }];
const BOOK_OVERVIEW = ['the Overview over a book', async (site, view) => { await openOwner(site, view); }];
const SCREENS = [...MONITORING, PILOT_OVERVIEW, BOOK_OVERVIEW];

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
/** The pattern lines drawn, by the plan of the row each stands in: a Monitoring row or an Overview's short row. */
const drawn = () => Object.fromEntries(all('[data-hub-followed-pattern]').map((el) => {
  const holder = el.closest('[data-hub-followed-plan]')?.dataset.hubFollowedPlan ?? el.closest('[data-hub-short-row]')?.querySelector('[data-hub-short]')?.dataset.hubShort ?? 'nowhere';
  return [holder, text(el)];
}));
const lead = () => all('[data-hub-pilot-pattern]').map((el) => [el.dataset.hubPilotPattern, text(el)]);
/** How often a sentence stands on the whole page. */
const times = (sentence) => document.body.textContent.replace(/\s+/g, ' ').split(sentence).length - 1;
/** The whole page as it is drawn, with React's own running ids numbered from the first on the page. */
const page = () => {
  const ids = new Map();
  return document.body.innerHTML.replace(/_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g, (id) => { if (!ids.has(id)) ids.set(id, `id-${ids.size}`); return ids.get(id); });
};
/** Where two pages first part, with what stands around it in each; null for the same page. */
const partsAt = (a, b) => {
  if (a === b) return null;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return { at: i, one: a.slice(Math.max(0, i - 160), i + 160), other: b.slice(Math.max(0, i - 160), i + 160) };
};

/** An element's own styles as the page holds them, by their CSS names. */
const cssOf = (el) => Object.fromEntries((el.getAttribute('style') ?? '').split(';').map((part) => part.trim()).filter(Boolean).map((part) => { const at = part.indexOf(':'); return [part.slice(0, at).trim(), part.slice(at + 1).trim()]; }));
/** One row's grid: its gap, the grid rows its arrow lies over (null on a wide screen, where it is a cell like the others), and the pattern line's columns and row (null for a row with no line). */
const gridOf = (row) => {
  const arrows = [...row.children].filter((el) => el.getAttribute('aria-hidden') === 'true');
  expect(arrows).toHaveLength(1);
  const line = [...row.children].find((el) => el.hasAttribute('data-hub-followed-pattern')) ?? null;
  return { gap: cssOf(row).gap, arrow: cssOf(arrows[0])['grid-row'] ?? null, line: line === null ? null : [cssOf(line)['grid-column'], cssOf(line)['grid-row']] };
};
/** Every followed row's grid on the page by its plan: Monitoring's list rows, and an Overview's short rows. */
const grids = () => ({
  list: Object.fromEntries(all('[data-hub-followed-row]').map((row) => [row.querySelector('[data-hub-plan-row]').dataset.hubPlanRow, gridOf(row)])),
  short: Object.fromEntries(all('[data-hub-short-row]').map((row) => [row.querySelector('[data-hub-short]').dataset.hubShort, gridOf(row)])),
});
/**
 * A ROW'S GRID AS IT IS ON MAIN, typed out from the two row files as they stood before this build: on a phone the list row's gap is 2px 10px and
 * the short row's 1px 10px, and the arrow lies over grid rows 1 and 2; on a wide screen the gap is 14px and the arrow is a cell like the others.
 * A row with no pattern line (the switch off, a late read, an archetype with no pattern, a plan that ended) is this, to the letter.
 */
const ON_MAIN = {
  mobile: { list: { gap: '2px 10px', arrow: '1 / 3', line: null }, short: { gap: '1px 10px', arrow: '1 / 3', line: null } },
  desktop: { list: { gap: '14px', arrow: null, line: null }, short: { gap: '14px', arrow: null, line: null } },
};
/**
 * A ROW WITH ITS LINE. On a phone the line is a third grid row under the company and the row's state, in the first column, and the arrow lies
 * over all three. On a wide screen it is a second grid row over every column of the row (five on Monitoring's list, four on a short row).
 */
const WITH_LINE = {
  mobile: { list: { gap: '2px 10px', arrow: '1 / 4', line: ['1', '3'] }, short: { gap: '1px 10px', arrow: '1 / 4', line: ['1', '3'] } },
  desktop: { list: { gap: '2px 14px', arrow: null, line: ['1 / 6', '2'] }, short: { gap: '2px 14px', arrow: null, line: ['1 / 4', '2'] } },
};
/** Which of the two kinds of row a screen draws. */
const kindOf = () => (all('[data-hub-followed-row]').length > 0 ? 'list' : 'short');

describe.each(SITES)('the pattern\'s state on a followed plan\'s row, switch on, %s', (site) => {
  describe.each(SCREENS)('%s', (_, enter) => {
    // "A row for every line id of Part A, wide and on a phone, switch on"
    it('every row says its own line: A1 found, A2 waiting, A3 nothing yet, A5 no read for this stock, A6 not judged', async () => {
      await enter(site, EVERY);
      expect(drawn()).toEqual(LINES);
      expect(all('[data-hub-followed-pattern]')).toHaveLength(5);
    });
    it('the line is a part of the row itself, after its cells, and it holds nothing but the sentence', async () => {
      await enter(site, EVERY);
      for (const el of all('[data-hub-followed-pattern]')) {
        const row = el.closest('[data-hub-followed-row], [data-hub-short-row]');
        expect(row).not.toBeNull();
        expect(el.parentElement).toBe(row);
        expect(el.children).toHaveLength(0);
        // every cell of the row that says a word stands before it
        const said = [...row.children].filter((cell) => cell.getAttribute('aria-hidden') !== 'true' && cell.textContent.trim() !== '');
        expect(said.at(-1)).toBe(el);
      }
    });
    it('the archetype by its own name, through the possessive: a Diversifier\'s and a Contrarian\'s rows', async () => {
      await enter(site, viewWith((row) => (row.planId === ONE ? answered('found', 'diversifier') : row.planId === TWO ? without('no_read', 'contrarian') : undefined)));
      expect(drawn()).toEqual({ [ONE]: 'Diversifier\'s pattern, Mon Jan 11: Found', [TWO]: 'Contrarian\'s pattern: No read for this stock' });
    });
    // "A row whose read is late, or threw, is drawn without the piece: nothing in its place, no error line, no new words for a player."
    it('a row that was sent no piece (a late read) draws no line and nothing in its place, beside rows that draw theirs', async () => {
      await enter(site, viewWith((row) => (row.planId === THREE ? undefined : PIECES[row.planId])));
      const { [THREE]: _late, ...rest } = LINES;
      expect(drawn()).toEqual(rest);
    });
    // Line A4: "The rows then show no pattern piece."
    it('an archetype with no pattern: no row draws a line', async () => {
      await enter(site, NO_PATTERN);
      expect(drawn()).toEqual({});
    });
    // Ruling 7: "A player whose agent has no archetype: draw nothing, no row piece and no lead."
    it('a player whose agent has no archetype: nothing is drawn, no row line and no lead', async () => {
      await enter(site, NO_ARCHETYPE);
      expect([drawn(), lead(), times(A4), times(A7)]).toEqual([{}, [], 0, 0]);
    });
    it('a piece this build cannot say (an answer or an archetype it has no line for, a night with no words) draws nothing, never half a line', async () => {
      await enter(site, viewWith((row) => ({
        [ONE]: answered('forming'), [TWO]: answered('found', 'someone_new'), [THREE]: { ...answered('found'), nightWords: null }, [FOUR]: without('some_new_reason', 'momentum_chaser'), [FIVE_TH]: 'found',
      })[row.planId]));
      expect([drawn(), lead()]).toEqual([{}, []]);
      expect(document.body.textContent).not.toMatch(/pattern|Unknown|undefined|null/);
    });
  });

  // Ruling 8: "Lines A4 and A7 on the pilot's Overview alone."
  describe('the lead under the heading', () => {
    const headOf = () => [...q('[data-hub-pilot="overview"]').firstElementChild.children].map(text);
    it('A7 on the pilot\'s Overview: a new lead after today\'s, under the heading, both of which stand as they were', async () => {
      await PILOT_OVERVIEW[1](site, EVERY);
      expect(headOf()).toEqual([HEADING, TODAYS_LEAD, A7]);
      expect(lead()).toEqual([['looks', A7]]);
      expect([times(A7), times(A4)]).toEqual([1, 0]);
    });
    it('A4 on the pilot\'s Overview, in A7\'s place and said once: the archetype has no pattern, and the rows show no line', async () => {
      await PILOT_OVERVIEW[1](site, NO_PATTERN);
      expect(headOf()).toEqual([HEADING, TODAYS_LEAD, A4]);
      expect(lead()).toEqual([['none', A4]]);
      expect([times(A4), times(A7), drawn()]).toEqual([1, 0, {}]);
    });
    it('A7 is shown only when at least one plan is followed and its piece has come: none with no plan, with a plan that ended, or while no piece arrived', async () => {
      await PILOT_OVERVIEW[1](site, A.empty);
      expect([headOf(), lead()]).toEqual([[HEADING, TODAYS_LEAD], []]);
      mounted.unmount();
      await fresh();
      await PILOT_OVERVIEW[1](site, A.boardEnded);
      expect([headOf(), lead()]).toEqual([[HEADING, TODAYS_LEAD], []]);
      mounted.unmount();
      await fresh();
      // five followed plans, and every read was late: the Overview is today's
      await PILOT_OVERVIEW[1](site, A.boardFull);
      expect([headOf(), lead(), drawn()]).toEqual([[HEADING, TODAYS_LEAD], [], {}]);
    });
    it('A7 with one row alone that says there is no read for its stock: the archetype has a pattern', async () => {
      await PILOT_OVERVIEW[1](site, viewWith((row) => (row.planId === FOUR ? PIECES[FOUR] : undefined)));
      expect([lead(), drawn()]).toEqual([[['looks', A7]], { [FOUR]: A5 }]);
    });
    it.each([...MONITORING, BOOK_OVERVIEW])('%s has neither line, whatever the rows hold', async (_, enter) => {
      for (const view of [EVERY, NO_PATTERN]) {
        await enter(site, view);
        expect([lead(), times(A7), times(A4)]).toEqual([[], 0, 0]);
        mounted.unmount();
        await fresh();
      }
      mounted = null;
    });
  });

  // The review's one round of mends (finding PC-2). "An ended plan has none." The server sends an ended plan's row no piece. But a row that was
  // read before its plan ended still holds the one it was sent until the tab is read again, while its open panel already says how it ended:
  // the row then says "Ended ..." and no pattern line stands under it, in Monitoring's list and on the Overview's short row alike.
  describe('a plan whose open panel says it has ended, while its row still holds a piece', () => {
    /** The panel of each plan by its row, as the kit serves it, but for one plan: the player stopped it a moment ago. */
    const stopped = (view, planId) => (_, { url }) => {
      const asked = new URLSearchParams(url.split('?')[1]).get('panel');
      return good({ panel: panelOf(view.rows.find((row) => row.planId === asked), asked === planId ? 'ended_player' : 'before_on') });
    };
    const shortRow = (planId) => q(`[data-hub-short="${planId}"]`).closest('[data-hub-short-row]');
    const { [TWO]: _stopped, ...REST } = LINES;

    it('Monitoring\'s list: that row draws no line and the other rows keep theirs; the Overview\'s short row says it ended and draws none either, and the lead stays for the plans still followed', async () => {
      f.route.on.readPanel = stopped(EVERY, TWO);
      await MONITORING[0][1](site, EVERY);
      expect(drawn()).toEqual(LINES);
      await tap(q(`[data-hub-plan-row="${TWO}"]`));
      expect([opened(), drawn()]).toEqual([[TWO], REST]);
      await pick('Overview');
      expect(text(shortRow(TWO))).toContain('Ended Dec 31');
      expect(drawn()).toEqual(REST);
      expect(lead()).toEqual([['looks', A7]]);
    });
    it('the one followed plan: no line, and no lead under the heading, which stands as it is today; a plan still followed keeps both', async () => {
      const ONLY = { ...EVERY, rows: EVERY.rows.filter((row) => row.kind !== 'followed' || row.planId === ONE), counts: { ...EVERY.counts, following: 1 } };
      f.route.on.readPanel = stopped(ONLY, null);
      await MONITORING[0][1](site, ONLY);
      await tap(q(`[data-hub-plan-row="${ONE}"]`));
      await pick('Overview');
      // THE CONTROL: its panel says the plan goes on
      expect([opened(), drawn(), lead()]).toEqual([[], { [ONE]: A1 }, [['looks', A7]]]);
      mounted.unmount();
      await fresh();
      f.route.on.readPanel = stopped(ONLY, ONE);
      await MONITORING[0][1](site, ONLY);
      await tap(q(`[data-hub-plan-row="${ONE}"]`));
      await pick('Overview');
      expect(text(shortRow(ONE))).toContain('Ended Dec 31');
      expect([drawn(), lead()]).toEqual([{}, []]);
      const head = q('[data-hub-pilot="overview"]').firstElementChild;
      expect([...head.children].map(text)).toEqual([HEADING, TODAYS_LEAD]);
    });
    it('an archetype with no pattern: line A4 stays while another plan is followed', async () => {
      f.route.on.readPanel = stopped(NO_PATTERN, TWO);
      await MONITORING[0][1](site, NO_PATTERN);
      await tap(q(`[data-hub-plan-row="${TWO}"]`));
      await pick('Overview');
      expect(text(shortRow(TWO))).toContain('Ended Dec 31');
      expect([drawn(), lead()]).toEqual([{}, [['none', A4]]]);
    });
  });

  it('an open row in Monitoring keeps its line, and closing it keeps it too', async () => {
    await MONITORING[0][1](site, EVERY);
    await tap(q(`[data-hub-plan-row="${TWO}"]`));
    expect([opened(), drawn()]).toEqual([[TWO], LINES]);
    await tap(q(`[data-hub-plan-row="${TWO}"]`));
    expect([opened(), drawn()]).toEqual([[], LINES]);
  });
});

// The review's one round of mends (findings PB-2, PD-1 and PD-2: no row read where the line sits). "The piece is drawn on each short row of both
// Overviews and on Monitoring's list rows, wide and on a phone": its place in the row's grid, the row's gap and the rows its arrow lies over,
// read from the page; and a row that draws no line is main's row to the letter.
describe.each(SITES)('where the line sits in the row\'s grid, %s', (site) => {
  const LATE = viewWith((row) => (row.planId === THREE ? undefined : PIECES[row.planId]));
  const expected = (kind, over = {}) => ({ ...Object.fromEntries(FIVE.map((row) => [row.planId, row.planId === THREE ? ON_MAIN[site][kind] : WITH_LINE[site][kind]])), ...over });

  it.each(SCREENS)('%s: four rows hold their line in its place, and the row that was sent none is main\'s row', async (_, enter) => {
    await enter(site, LATE);
    const kind = kindOf();
    expect(grids()).toEqual({ list: {}, short: {}, [kind]: expected(kind) });
  });
  it.each(SCREENS)('%s: the line\'s own look (the row\'s quiet ink, 12.5 px, and it may wrap anywhere)', async (_, enter) => {
    await enter(site, EVERY);
    const lines = all('[data-hub-followed-pattern]');
    expect(lines).toHaveLength(5);
    for (const el of lines) {
      const { 'grid-column': _column, 'grid-row': _row, ...look } = cssOf(el);
      expect(look).toEqual({ 'min-width': '0px', 'font-size': '12.5px', 'line-height': '1.4', color: C.ink3, 'overflow-wrap': 'anywhere' });
    }
  });
  it('Monitoring\'s list, a row that is open: on a phone the row\'s state moves into the panel\'s head, so the line is the second grid row and the arrow lies over two; a panel that did not come leaves the row as it is closed', async () => {
    await MONITORING[0][1](site, EVERY);
    const all5 = (over) => ({ ...Object.fromEntries(FIVE.map((row) => [row.planId, WITH_LINE[site].list])), ...over });
    expect(grids().list).toEqual(all5({}));
    await tap(q(`[data-hub-plan-row="${TWO}"]`));
    expect(opened()).toEqual([TWO]);
    expect(grids().list).toEqual(all5(site === 'mobile' ? { [TWO]: { gap: '2px 10px', arrow: '1 / 3', line: ['1', '2'] } } : {}));
    // its panel does not come: the row says its state itself again, and its line is the third grid row
    await tap(q(`[data-hub-plan-row="${TWO}"]`));
    f.route.on.readPanel = refused(500, { error: 'server_error' });
    await tap(q(`[data-hub-plan-row="${FOUR}"]`));
    expect([opened(), q('[data-hub-monitor]')?.dataset.hubMonitor]).toEqual([[FOUR], 'error']);
    expect(grids().list).toEqual(all5({}));
  });
  it('an open row that was sent no line is main\'s open row', async () => {
    await MONITORING[0][1](site, LATE);
    await tap(q(`[data-hub-plan-row="${THREE}"]`));
    expect(opened()).toEqual([THREE]);
    expect(grids().list).toEqual(expected('list'));
  });
  // "a new lead ... after today's lead": it is drawn as today's lead is
  it.each([['A7', EVERY, 'looks'], ['A4', NO_PATTERN, 'none']])('line %s under the pilot Overview\'s heading is drawn as today\'s lead is: the same size, ink and margin', async (_id, view, kind) => {
    await PILOT_OVERVIEW[1](site, view);
    const [, todays, added] = [...q('[data-hub-pilot="overview"]').firstElementChild.children];
    expect([text(todays), added.dataset.hubPilotPattern]).toEqual([TODAYS_LEAD, kind]);
    expect(cssOf(todays)).toEqual({ margin: '4px 0px 0px', 'font-size': '13.5px', 'line-height': '1.45', color: C.ink2, 'text-wrap': 'pretty' });
    expect(cssOf(added)).toEqual(cssOf(todays));
  });
});

// "Off, the server adds nothing and the screen draws nothing new." The server sends no piece with the switch off (the route's own test); and were
// one sent, the screen would not draw it: the page is, letter for letter, the page of the same answer without the pieces.
// THE SCREEN'S GATE stands where the hub takes the tab's answer (src/hooks/useHubPlans.js patternGated), so it is held here, through the real
// hook and the real client: only a literal true is on, and it is read as each answer is taken, never once when the file loads.
describe('the switch off: the screen\'s own gate', () => {
  const enter = MONITORING[0][1];
  it('only a literal true is on: for anything else a tab\'s answer that holds a piece on every row draws no line and no lead', async () => {
    for (const value of ['true', 1, {}, [], null, undefined, false]) {
      f.pattern = value;
      await enter('desktop', EVERY);
      expect(all('[data-hub-followed-row]'), String(value)).toHaveLength(5);
      expect(all('[data-hub-followed-pattern], [data-hub-pilot-pattern]'), String(value)).toHaveLength(0);
      await pick('Overview');
      expect(all('[data-hub-short-row]'), String(value)).toHaveLength(5);
      expect(all('[data-hub-followed-pattern], [data-hub-pilot-pattern]'), String(value)).toHaveLength(0);
      mounted.unmount();
      await fresh();
    }
    // THE CONTROL: the literal true draws all five, and the lead
    f.pattern = true;
    await enter('desktop', EVERY);
    expect(drawn()).toEqual(LINES);
    await pick('Overview');
    expect([drawn(), lead()]).toEqual([LINES, [['looks', A7]]]);
  });
  it('the gate is read as each answer of the tab is taken: an answer taken with the switch off holds no piece, and the next one, taken with it on, does', async () => {
    f.pattern = false;
    await enter('desktop', EVERY);
    expect(drawn()).toEqual({});
    // the switch goes on, and the tab is read again (the app comes back to the front): the same answer now draws its lines
    f.pattern = true;
    mounted.unmount();
    forgetHubPlansForTests();
    await enter('desktop', EVERY);
    expect(drawn()).toEqual(LINES);
    // and off again
    f.pattern = false;
    mounted.unmount();
    forgetHubPlansForTests();
    await enter('desktop', EVERY);
    expect(drawn()).toEqual({});
  });
  it('a row to choose that is sent a piece draws none, with the switch on: the piece is a followed row\'s alone', async () => {
    const choose = A.boardFull.rows.find((row) => row.kind === 'choose');
    expect(choose).toBeDefined();
    await PILOT_OVERVIEW[1]('desktop', { ...EVERY, rows: EVERY.rows.map((row) => (row === choose ? { ...row, pattern: answered('found') } : row)) });
    expect(drawn()).toEqual(LINES);
    await pick('Plans');
    expect(all('[data-hub-followed-pattern]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/pattern, Mon Jan 11/);
  });
});

describe.each(SITES)('the switch off, %s', (site) => {
  describe.each(SCREENS)('%s', (_, enter) => {
    it.each([['every answer', EVERY], ['an archetype with no pattern', NO_PATTERN]])('an answer that holds a piece on every row, %s, draws the very page of the answer without them; with the switch on it draws another', async (_what, view) => {
      f.pattern = 'shipped';
      await enter(site, A.boardFull);
      const asOnMain = page();
      mounted.unmount();
      await fresh();
      await enter(site, view);
      const off = page();
      expect(all('[data-hub-followed-pattern], [data-hub-pilot-pattern]')).toHaveLength(0);
      expect(partsAt(off, asOnMain)).toBeNull();
      expect(off).not.toContain('pattern');
      // The two pages above are both this build's. MAIN'S OWN VALUES, typed out (finding PD-1): every followed row's gap and its arrow's rows.
      const kind = kindOf();
      expect(grids()).toEqual({ list: {}, short: {}, [kind]: Object.fromEntries(FIVE.map((row) => [row.planId, ON_MAIN[site][kind]])) });
      // THE CONTROL: the same answer with the switch on is not that page, on every screen that draws a line or a lead for it
      mounted.unmount();
      await fresh();
      f.pattern = true;
      await enter(site, view);
      const drawsHere = view === EVERY || _ === PILOT_OVERVIEW[0];
      const on = partsAt(page(), asOnMain);
      if (drawsHere) expect(on).not.toBeNull(); else expect(on).toBeNull();
    });
  });
});
