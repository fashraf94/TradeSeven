// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.plansTab.jsdom.test.jsx
//
// The Plans tab, session 1, in the connected hub at both sites (the go of 22 Dec 2026):
//   - every row of the accepted "who gets what" table, drawn (the test account's is the founder's answer of 29 Dec 2026); with the form
//     switch off, no request and today's hub;
//   - a pilot player's empty versions: each part that cannot be drawn without a book is not drawn, one row a part;
//   - the fifth tab: its place, its count, the keys, a founder's tab that joins late, a tab that goes away;
//   - the band and its two sheets for a pilot player, with and without an equipped archetype; the founder's sheets' Updates;
//   - the notice: not ready, due, accepted. Accepting never starts a run.
// The network is fetchWithAuth's stand-in, for the idea book's route and the Plans tab's; every other request answers 404. What layout and
// paint do (the tabs' widths, the strip stepping aside) is measured in a browser: docs/audits/20261223_PLANS_TAB_SESSION1_BUILD.md.

import fs from 'node:fs';
import path from 'node:path';
import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ form: 'allowlist' }));
// These rows hold THE FIVE, so the sixth's switch is off here. Who has Connections is CommandCenterHub.connections.jsdom.test.jsx's to hold.
vi.mock('../../config/connectionsFlags', () => ({ CONNECTIONS_MODE: 'off' }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), get SHARED_RESEARCH_FORM_MODE() { return f.form; } }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ identity: null, agent: null, window: null, market: null }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => r.identity }));
vi.mock('../../hooks/useAgent', () => ({ default: () => r.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => r.market }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: vi.fn(async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] })) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
const net = vi.hoisted(() => ({ calls: [], book: null, plans: null, post: null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, opts) => {
    const method = opts?.method ?? 'GET';
    net.calls.push({ url: String(url), method, body: opts?.body ? JSON.parse(opts.body) : null });
    const to = String(url).startsWith('/api/practice-field/book') ? net.book : String(url).startsWith('/api/forge/shared-research') ? (method === 'POST' ? net.post : net.plans) : { status: 404, body: { error: 'not_found' } };
    const a = typeof to === 'function' ? await to() : to;
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  },
}));

import { renderToStaticMarkup } from 'react-dom/server';
import CommandCenterHub from './CommandCenterHub';
import { PLANS_HUB_COPY as PLANS, PORTFOLIO_HUB_COPY as BOOK_COPY } from './hub/hubCopy';
import { MONITOR_COPY as M } from './hub/monitorCopy';
import { SectionName } from './sections/PlansTab';
import useIdeaBook, { REFOCUS_QUIET_MS } from '../PracticeField/useIdeaBook';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { DIRECTION_PLANS_READ } from '../../services/directionPlansService';
import { openCommandCenterOnLoadout, takeLoadoutEntry } from '../../utils/hubEntryIntent';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { NOTICE_DUE, PLANS_ANSWERS as A, asOwner } from './__fixtures__/plansFixtures';
import { ownersOf, typeIn } from './__fixtures__/guideKit';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 11, 22, 15, 0);
const UID = 'uid-A';
const BOOK = JSON.parse(JSON.stringify(buildBookView(sceneInput('sample'))));
const agentReady = (over = {}) => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'diversifier', stats: { gamesPlayed: 3 }, ...over }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const windowOf = () => ({ battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() });
const pollMeta = () => ({ epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false });
const hubOf = () => ({ activeBattles: [], activePoll: pollMeta(), refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn(), onOpenForge: vi.fn(), setScreen: vi.fn() });
const good = (body) => ({ status: 200, body });
const NONE = { status: 404, body: { error: 'not_found' } };
const BROKEN = { status: 500, body: { error: 'server_error', message: 'Something went wrong with the research. Try again.' } };
const NEVER = () => new Promise(() => {});
/** An answer held back until `land` is called. */
function held(answer) { let land; const p = new Promise((resolve) => { land = () => resolve(answer); }); const ask = () => p; ask.land = () => act(async () => { land(); for (let i = 0; i < 8; i += 1) await Promise.resolve(); }); return ask; }

let layout;
let removeTokens;
let removeNav;
let mounted;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });

const flush = () => act(async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); });
/** useIdeaBook keeps the last good answer in its module; a 404 empties it, the way the hook does (portfolioSwitch's own way). */
function ClearLastGood() { useIdeaBook({ enabled: true }); return null; }
async function forgetBook() { const { book } = net; net.book = NONE; const x = mount(<ClearLastGood />); await flush(); x.unmount(); net.book = book; }
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  takeLoadoutEntry();
  forgetHubPlansForTests();
  f.form = 'allowlist';
  Object.assign(r, { identity: { resolved: true, uid: UID, authEpoch: 2 }, agent: agentReady(), window: windowOf(), market: { state: 'OPEN', isOpen: true } });
  await forgetBook();
  Object.assign(net, { calls: [], book: NONE, plans: good(A.empty), post: good({ notice: { version: 2, accepted: true } }) });
  mounted = [];
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  // Nothing drawn here may throw into React's error log (a part that reads a missing book does).
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read/.test(m));
  for (const x of mounted) x.unmount();
  removeNav();
  layout.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const SITES = ['mobile', 'desktop'];
async function render(site) {
  layout.state.hubWidth = site === 'mobile' ? 390 : 1216;
  const x = mount(<CommandCenterHub site={site} hub={hubOf()} />);
  mounted.push(x);
  await flush();
  return x;
}
const again = async () => { vi.setSystemTime(Date.now() + REFOCUS_QUIET_MS + 60_000); act(() => { window.dispatchEvent(new Event('focus')); }); await flush(); };
const plansReads = () => net.calls.filter((c) => c.url.startsWith('/api/forge/shared-research') && c.method === 'GET').length;
const posts = () => net.calls.filter((c) => c.method === 'POST');
const q = (sel) => document.querySelector(sel);
const state = () => q('[data-hub-state]')?.getAttribute('data-hub-state') ?? null;
const tabs = () => [...document.querySelectorAll('[data-hub-book-tabs] [role="tab"]')];
const tabNames = () => tabs().map((t) => t.textContent.trim());
const chosen = () => tabs().find((t) => t.getAttribute('aria-selected') === 'true')?.textContent.trim() ?? null;
const pick = (name) => { click(tabs().find((t) => t.textContent.trim().startsWith(name))); };
const panel = () => q('[data-hub-book-panel]');
const FOUR = ['Overview', 'Ideas', 'Setups', 'Partnership'];
const FIVE = ['Overview', 'Monitoring', 'Plans', 'Setups', 'Partnership'];
/** React's useId tokens renumbered: the HTML a player is drawn. */
const normalized = (html) => { const ids = new Map(); return html.replace(/_r_[0-9a-z]+_/g, (id) => { if (!ids.has(id)) ids.set(id, `_id${ids.size}_`); return ids.get(id); }); };
const drawn = (x) => normalized((x.host.querySelector(':scope > [data-hub-layout]') ?? x.host).innerHTML);
/** A drawing once the page's own frames have landed: an arrow that turns gets its end on the next frame, so a drawing taken at the press may hold it half-way. */
async function drawnStill(x) {
  let last = drawn(x);
  for (let same = 0; same < 3;) {
    await act(async () => { await new Promise((done) => { requestAnimationFrame(done); }); });
    const now = drawn(x);
    same = now === last ? same + 1 : 0;
    last = now;
  }
  return last;
}
/** Where two drawings first part (the whole hub is long). */
function parted(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i += 1; return a === b ? 'identical' : `${i}: «${a.slice(Math.max(0, i - 80), i + 120)}» «${b.slice(Math.max(0, i - 80), i + 120)}»`; }
/** What the same player is drawn with the form switch off, from a hub of its own. */
async function drawnOff(site) {
  for (const x of mounted) x.unmount();
  mounted = [];
  f.form = 'off';
  await forgetBook(); // from cold, as the first drawing was: a stage drawn twice lists its styles in another order
  net.calls = [];
  vi.setSystemTime(NOW); // the same moment, so nothing on the page is older
  const x = await render(site);
  expect(plansReads()).toBe(0);
  return drawn(x);
}

describe.each(SITES)('who gets what, %s (the accepted table)', (site) => {
  it('the founder, a book, admitted: today\'s book layout, plus the Plans tab', async () => {
    Object.assign(net, { book: good({ book: BOOK }), plans: good(asOwner(A.empty)) });
    await render(site);
    expect([state(), tabNames(), chosen()]).toEqual(['book', FIVE, 'Overview']);
    expect(q('[data-hub-book-overview]')).not.toBeNull();
  });

  it('the founder, the plans still loading: the book layout at once; the tab joins, and the selection does not move', async () => {
    const ask = held(good(asOwner(A.empty)));
    Object.assign(net, { book: good({ book: BOOK }), plans: ask });
    await render(site);
    expect([state(), tabNames()]).toEqual(['book', FOUR]);
    pick('Setups');
    await ask.land();
    expect([tabNames(), chosen()]).toEqual([FIVE, 'Setups']);
  });

  it('the founder, the first plans read failed: the book layout and no tab, until the next read', async () => {
    Object.assign(net, { book: good({ book: BOOK }), plans: BROKEN });
    const x = await render(site);
    expect([state(), tabNames()]).toEqual(['book', FOUR]);
    expect(drawn(x)).not.toMatch(/data-hub-plans/);
    net.plans = good(asOwner(A.empty));
    await again();
    expect(tabNames()).toEqual(FIVE);
  });

  it.each([['a 404 from the book', NONE], ['no book yet', good({ book: null })]])('invited, %s: the pilot player\'s hub, on Plans', async (_what, book) => {
    net.book = book;
    await render(site);
    expect([state(), q('[data-hub-state]').getAttribute('data-hub-layout'), tabNames(), chosen()]).toEqual(['pilot', 'book', FIVE, 'Plans']);
  });

  it.each([
    ['invited (a 404)', NONE, A.empty], ['invited (no book yet)', good({ book: null }), A.empty],
    ['the test account (a 404)', NONE, ownersOf(A.empty)], ['the test account (no book yet)', good({ book: null }), ownersOf(A.empty)],
  ])('%s, the hub opened again: theirs from the first frame, whatever the book\'s read does then', async (_who, none, body) => {
    Object.assign(net, { book: none, plans: good(body) });
    await render(site);
    expect(state()).toBe('pilot');
    for (const [book, expected] of [[NEVER, 'pilot'], [{ status: 500, body: { error: 'read_failed' } }, 'pilot'], [good({ book: BOOK }), 'book']]) {
      for (const x of mounted) x.unmount();
      mounted = [];
      net.book = book;
      layout.state.hubWidth = site === 'mobile' ? 390 : 1216;
      mounted.push(mount(<CommandCenterHub site={site} hub={hubOf()} />));
      expect([state(), chosen()]).toEqual(['pilot', 'Plans']);
      await flush();
      expect(state()).toBe(expected);
    }
  });

  it('invited, the book read failed: today\'s hub, exactly', async () => {
    net.book = { status: 500, body: { error: 'read_failed' } };
    const x = await render(site);
    expect([state(), tabs().length]).toEqual(['today', 0]);
    const on = drawn(x);
    expect(on).not.toContain(PLANS.nothingBought);
    expect(on).toBe(await drawnOff(site));
  });

  it('invited, the first plans read failed: today\'s hub, and asked again when they come back', async () => {
    net.plans = BROKEN;
    const x = await render(site);
    expect(state()).toBe('today');
    expect(drawn(x)).not.toMatch(/data-hub-plans|Something went wrong/);
    net.plans = good(A.empty);
    await again();
    expect(state()).toBe('pilot');
  });

  it.each([['the book', 'book', NONE], ['the plans', 'plans', good(A.empty)]])('invited, %s still loading: today\'s hub, then one change', async (_what, slow, answer) => {
    const ask = held(answer);
    net[slow] = ask;
    await render(site);
    expect(state()).toBe('today');
    await ask.land();
    expect(state()).toBe('pilot');
  });

  it.each([['the founder', { book: BOOK }, asOwner(A.empty), 'book'], ['invited', { book: null }, A.empty, 'pilot']])('%s, good once and then a refresh fails: the tab stays, with its last answer and the line', async (_who, book, body, expected) => {
    Object.assign(net, { book: good(book), plans: good(body) });
    await render(site);
    pick('Plans');
    expect(q('[data-hub-plans-empty]').textContent).toBe(PLANS.noPlansYet);
    net.plans = BROKEN;
    await again();
    expect([state(), tabNames(), q('[data-hub-plans-empty]').textContent]).toEqual([expected, FIVE, PLANS.noPlansYet]);
    expect(q('[data-hub-plans-error]').textContent).toContain(BROKEN.body.message);
    net.plans = async () => { throw new TypeError('Failed to fetch'); };
    await again();
    expect(q('[data-hub-plans-error]').textContent).toContain(PLANS.dropped);
    // Try again reads once, and hands the focus to the panel, since a good read takes the button away.
    net.plans = good(body);
    const reads = plansReads();
    click(byRole(panel(), 'button', PLANS.retry)[0]);
    await flush();
    expect([plansReads(), q('[data-hub-plans-error]'), document.activeElement]).toEqual([reads + 1, null, panel()]);
  });

  // The book's own read asks a player with no book yet again on a return, and one it answered 404 on their next visit (useIdeaBook.js).
  it.each([['who had none yet, on their return', good({ book: null }), again], ['who had a 404, on their next visit', NONE, async () => { for (const x of mounted) x.unmount(); mounted = []; await render(site); pick('Plans'); }]])('invited, later given a book, %s: the book layout, plus the Plans tab', async (_what, none, comeBack) => {
    net.book = none;
    await render(site);
    expect(state()).toBe('pilot');
    net.book = good({ book: BOOK });
    await comeBack();
    expect([state(), tabNames(), chosen()]).toEqual(['book', FIVE, 'Plans']);
    pick('Overview');
    expect(q('[data-hub-book-overview]')).not.toBeNull();
    expect(q('[data-hub-pilot]')).toBeNull();
  });

  // The founder's answer of 29 Dec 2026: an account on the server's own list with no idea book gets the screens an invited player gets. Its
  // answers have the server's own shape for it: the marker `false`, and no note in them at all (api/forge/shared-research.js readTabOp).
  it.each([['a 404 from the book', NONE], ['no book yet', good({ book: null })]])('the test account (on the server\'s own list, no book: %s): the hub an invited player gets, on Plans, with no note', async (_what, book) => {
    Object.assign(net, { book, plans: good(ownersOf(A.empty)) });
    await render(site);
    expect([state(), q('[data-hub-state]').getAttribute('data-hub-layout'), tabNames(), chosen()]).toEqual(['pilot', 'book', FIVE, 'Plans']);
    expect([q('[data-hub-plans]').dataset.hubPlansNoticeState, q('[data-hub-plans-notice-card]'), q('[role="dialog"]')]).toEqual(['done', null, null]);
    expect(q('[data-hub-plans-empty]').textContent).toBe(PLANS.noPlansYet);
  });

  const VIEWS = [['no plan yet', A.empty], ['plans to choose from', A.boardChoose], ['a followed plan', A.boardFollowing]];
  it.each(VIEWS)('the test account, %s: each of the five tabs is what an invited player who has accepted the note is drawn', async (_what, body) => {
    const walk = async (view) => {
      net.plans = good(view);
      const x = await render(site);
      const seen = [['opens on', chosen().replace(/,.*$/, '')]];
      for (const name of FIVE) { pick(name); await flush(); seen.push([name, await drawnStill(x)]); }
      x.unmount();
      mounted = [];
      forgetHubPlansForTests();
      return seen;
    };
    const [invited, listed] = [await walk(body), await walk(ownersOf(body))];
    expect(listed[0]).toEqual(['opens on', 'Plans']);
    expect(listed.map(([name, html], i) => [name, parted(html, invited[i][1])])).toEqual(invited.map(([name]) => [name, 'identical']));
  });

  it.each(VIEWS)('the test account, %s: a direction can be started, and no note is asked of it', async (_what, body) => {
    const taken = good({ run: { ...A.runTwo[0].run, state: 'reading', forms: [] } });
    Object.assign(net, { plans: good(ownersOf(body)), post: () => (posts().length === 1 ? taken : NEVER()) });
    await render(site);
    await typeIn('[data-hub-plans-words]', 'Power for data centers');
    net.plans = good(ownersOf(A.runRead));
    click(q('[data-hub-plans-find]'));
    await flush();
    expect(posts()[0].body).toEqual({ action: 'run', op: 'start', requestId: expect.any(String), text: 'Power for data centers' });
    expect([q('[data-hub-plans-stage]').textContent, q('[data-hub-plans-start-error]')?.textContent ?? '']).toEqual([PLANS.run.stages.reading, '']);
    expect([posts().filter((c) => c.body.action === 'notice'), q('[data-hub-plans-notice-card]')]).toEqual([[], null]);
  });

  it('the test account, the book read failed: today\'s hub, exactly', async () => {
    Object.assign(net, { book: { status: 500, body: { error: 'read_failed' } }, plans: good(ownersOf(A.empty)) });
    const x = await render(site);
    const on = drawn(x);
    expect([state(), tabs().length]).toEqual(['today', 0]);
    expect(parted(on, await drawnOff(site))).toBe('identical');
  });

  it('the test account signs out, and the founder signs in on the same page: "no book" is not carried over to them', async () => {
    net.plans = good(ownersOf(A.empty));
    const x = await render(site);
    expect(state()).toBe('pilot');
    const as = async (identity) => { r.identity = identity; x.rerender(<CommandCenterHub site={site} hub={hubOf()} />); await flush(); };
    await as({ resolved: true, uid: null, authEpoch: 3 });
    expect(state()).toBe('today');
    const ask = held(good({ book: BOOK }));
    net.book = ask;
    await as({ resolved: true, uid: 'uid-B', authEpoch: 4 });
    expect([state(), tabs().length]).toEqual(['today', 0]);
    await ask.land();
    expect([state(), tabNames()]).toEqual(['book', FIVE]);
    expect(q('[data-hub-pilot]')).toBeNull();
  });

  it.each([['no book', NONE, 'today'], ['a book', good({ book: BOOK }), 'book']])('anyone else (404), %s: exactly today\'s, asked once and never again', async (_what, book, expected) => {
    Object.assign(net, { book, plans: NONE });
    const x = await render(site);
    const on = drawn(x);
    expect(state()).toBe(expected);
    await again();
    expect(plansReads()).toBe(1);
    expect(parted(on, await drawnOff(site))).toBe('identical');
  });

  it.each([['no book', NONE], ['a book', good({ book: BOOK })]])('the switch off, %s: never asked, and none of the scope\'s marks', async (_what, book) => {
    f.form = 'off';
    Object.assign(net, { book, plans: NEVER });
    const x = await render(site);
    await again();
    expect(net.calls.filter((c) => c.url.includes('shared-research'))).toEqual([]);
    expect(q('[data-hub-state]')).toBeNull();
    expect(x.host.innerHTML).not.toMatch(/data-hub-plans|data-hub-pilot/);
    // None of the new lines either, whichever file would draw it.
    const lines = (v) => (typeof v === 'string' ? [v] : typeof v === 'function' ? [v(1, 2), v(2, 2), v(null)] : Object.values(v).flatMap(lines));
    const text = x.host.textContent;
    // Words today's hub uses for itself: "Short-term", "Medium-term", "Your archetype". Only these, so no other line can hide.
    const shared = [PLANS.retry, PLANS.updates.label, PLANS.board.spans.short, PLANS.board.spans.medium, PLANS.board.fromArchetype];
    expect(lines(PLANS).filter((line) => !shared.includes(line) && text.includes(line))).toEqual([]);
  });

  it('the switch off, a book: the tab row is today\'s, four names in four equal columns (the wide one 4 px apart)', async () => {
    f.form = 'off';
    net.book = good({ book: BOOK });
    await render(site);
    const { style } = q('[data-hub-book-tabs]');
    expect([tabNames(), style.display, site === 'mobile' ? style.gridTemplateColumns : style.gap]).toEqual([FOUR, ...(site === 'mobile' ? ['grid', 'repeat(4, minmax(0, 1fr))'] : ['flex', '4px'])]);
  });

  it('the one read is one address, asked once on mount', async () => {
    await render(site);
    expect(net.calls.filter((c) => c.url.includes('shared-research'))).toEqual([{ url: DIRECTION_PLANS_READ, method: 'GET', body: null }]);
  });
});

describe.each(SITES)('a pilot player\'s panels, %s: each part that needs a book is not drawn', (site) => {
  // [the part, the tab, what marks it for a book owner, what stands in its place]
  const PARTS = [
    ['the value line', 'Overview', '[data-ib="book-line"]', PLANS.nothingBought],
    ['the desk rows', 'Overview', '[data-ib="strip"]', null],
    ['the positions table', 'Overview', '[data-ib="pos-table"], [data-ib="positions"]', PLANS.pilot.noneFollowed],
    ['what Ideas has for finding an idea', 'Plans', '[data-hub-book-ideas]', PLANS.noPlansYet],
    ['the Setups panel', 'Setups', '[data-hub-book-setups]', PLANS.pilot.noSetups],
    ['the finished ideas on Partnership', 'Partnership', '[data-hub-book-history]', PLANS.pilot.noFinishedIdeas],
  ];
  it.each(PARTS)('%s', async (_part, tab, mark, line) => {
    await render(site);
    pick(tab);
    expect([state(), chosen(), panel().getAttribute('data-hub-book-panel')]).toEqual(['pilot', tab, tab.toLowerCase()]);
    expect(panel().querySelector(mark)).toBeNull();
    // Nothing of the Idea book's own parts at all, whatever its mark.
    expect(panel().querySelector('[data-ib], [data-hub-book-overview], [data-hub-book-ideas], [data-hub-book-setups]')).toBeNull();
    if (line) expect(panel().textContent).toContain(line);
  });

  it('the parts\' marks are real: a book owner\'s panels hold them', async () => {
    Object.assign(net, { book: good({ book: BOOK }), plans: good(asOwner(A.empty)) });
    await render(site);
    for (const [part, tab, mark] of PARTS) { pick(tab); expect(panel().querySelector(mark), part).not.toBeNull(); }
  });

  it('the band\'s split bar: "Nothing has been bought" in its place', async () => {
    await render(site);
    expect([q('[data-hub-band-bar]'), q('[data-hub-band-nothing]').textContent]).toEqual([null, PLANS.nothingBought]);
  });

  it('the Overview: the lead, the plans they follow, a short row each under the server\'s count, the way to Monitoring, and today\'s games and activity', async () => {
    net.plans = good(A.boardBoth);
    await render(site);
    pick('Overview');
    const text = panel().textContent;
    expect(text).toContain(PLANS.pilot.lead);
    expect([panel().querySelector('[data-hub-followed-count]').textContent, [...panel().querySelectorAll('[data-hub-short]')].map((el) => el.dataset.hubShort)]).toEqual(['Following 2 of 5', ['plan-tidewater', 'plan-alder']]);
    expect(text).not.toContain(PLANS.pilot.noneFollowed);
    expect([M.section.open, PLANS.pilot.openPlans].map((name) => byRole(panel(), 'button', name).length)).toEqual([1, 0]);
    click(byRole(panel(), 'button', M.section.open)[0]);
    expect([chosen(), document.activeElement]).toEqual(['Monitoring', tabs()[1]]);
  });

  it('Monitoring holds nothing of a book, for a pilot player or its owner: only the plans they follow', async () => {
    for (const [book, body] of [[NONE, A.empty], [good({ book: BOOK }), asOwner(A.empty)], [good({ book: BOOK }), asOwner(A.boardFollowing)]]) {
      Object.assign(net, { book, plans: good(body) });
      await render(site);
      pick('Monitoring');
      expect([chosen(), panel().getAttribute('data-hub-book-panel')]).toEqual(['Monitoring', 'monitoring']);
      expect(panel().querySelector('[data-ib], [data-hub-book-overview], [data-hub-book-ideas], [data-hub-book-setups], [data-hub-book-history], [data-hub-plans-box], [data-hub-plans-board]')).toBeNull();
      expect(panel().textContent.includes(PLANS.pilot.noneFollowed)).toBe(body.counts.following === 0);
      for (const x of mounted) x.unmount();
      mounted = [];
      forgetHubPlansForTests();
      await forgetBook();
    }
  });

  it('the Overview keeps "Needs you", as for a book owner, above the plans they follow', async () => {
    const at = new Date(NOW - 3 * 86400_000).toISOString();
    const battle = { id: 'done_01', ownerId: UID, agentId: `casual-agent-${UID}`, status: 'completed', activatedAt: at, completedAt: at, scoreState: { currentScore: 11, opponentScore: 5, lastScoredAt: at }, statusFeed: [{ action: 'battle_complete' }] };
    r.window = { ...windowOf(), battles: [battle], reviews: { done_01: { state: 'ready', result: { ready: true, target: 'filmRoom', availability: 'ready' }, nextAt: null } } };
    await render(site);
    pick('Overview');
    const needs = panel().querySelector('[data-hub-needs-you]');
    expect(needs.getAttribute('data-hub-needs-you')).toBe('review');
    expect(needs.compareDocumentPosition(panel().querySelector('[data-hub-pilot-followed]')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('before the note is accepted no count has come, so the Overview says nothing of how many they follow', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    pick('Overview');
    expect(panel().textContent).not.toMatch(/following/i);
    expect(byRole(panel(), 'button', PLANS.pilot.openPlans)).toHaveLength(1);
  });
});

describe.each(SITES)('the two sections that read the plans, %s', (site) => {
  it('Monitoring stands where Ideas did, joined to its panel, with no number beside its word', async () => {
    net.plans = good(A.boardBoth);
    await render(site);
    pick('Monitoring');
    expect([tabs()[1].textContent, tabs()[1].getAttribute('aria-controls') === panel().id, panel().getAttribute('aria-labelledby') === tabs()[1].id, tabs()[1].getAttribute('aria-label')]).toEqual(['Monitoring', true, true, null]);
    // The line under the chosen name: the teal Ideas has. Plans keeps the colors of both agents.
    const bar = () => q('[data-hub-book-tabs] [aria-selected="true"] > span[aria-hidden="true"]').style.background;
    expect(bar()).toBe('var(--ft-teal)');
    pick('Plans');
    expect(bar()).toMatch(/^linear-gradient\(90deg, var\(--ft-teal\), var\(--ft-gold\)\)$/);
  });

  it('Plans sits after it, joined to its panel, with the server\'s count beside its word', async () => {
    net.plans = good(A.boardBoth);
    await render(site);
    expect(tabs()[2].textContent).toMatch(/^Plans, 3 to choose from\s/);
    // Heard once: the number itself is only drawn.
    expect(tabs()[2].querySelector('[data-hub-plans-count]').getAttribute('aria-hidden')).toBe('true');
    expect(q('[data-hub-plans-count]').textContent).toBe('3');
    expect(tabs()[2].getAttribute('aria-controls')).toBe(panel().id);
    expect(panel().getAttribute('aria-labelledby')).toBe(tabs()[2].id);
    expect(tabs()[2].getAttribute('aria-label')).toBeNull();
    // Five columns sized to their words on a phone (measured in a browser); the wide row is as long as its words.
    if (site === 'mobile') expect(q('[data-hub-book-tabs]').style.gridTemplateColumns).toBe('repeat(5, minmax(0, auto))');
  });

  // jsdom keeps no size that is counted from the width, so those are read from the markup.
  it('the five names\' sizes: a phone\'s, 12 px from 345 px down; in a tablet\'s panel, whose row is the container, the phone\'s until 400 px', async () => {
    const sizeOf = (props) => renderToStaticMarkup(<SectionName id="monitoring" phone={false} compact={false} count={null} {...props} />).match(/font-size:([^;"]+)/)[1];
    expect([sizeOf({ phone: true }), sizeOf({ compact: true }), sizeOf({})]).toEqual(['clamp(12px, 3.48vw, 12.5px)', 'clamp(12.5px, 3.5cqi, 14px)', '14px']);
    await render(site);
    const row = () => { const { style } = q('[data-hub-book-tabs]'); return [style.display, tabs()[0].style.padding]; };
    if (site === 'mobile') { expect(row()).toEqual(['grid', '0px']); return; }
    expect(row()).toEqual(['flex', '0px 16px']);
    act(() => layout.resize({ hubWidth: 700 }));
    expect([row(), q('[data-hub-book-tabs]').style.gridTemplateColumns]).toEqual([['grid', '0px'], 'repeat(5, minmax(0, auto))']);
  });

  it('the count gives way under 360 px, where the five words fill the row; its style is in the page with it', async () => {
    net.plans = good(A.boardBoth);
    await render(site);
    expect(tabs()[2].querySelector('style').textContent).toBe('@media (max-width: 359px) { [data-hub-plans-count] { display: none !important; } }');
  });

  it('the failed read\'s line has a live region that is there before it', async () => {
    await render(site);
    const region = panel().querySelector('[role="status"]');
    expect(region.textContent).toBe('');
    net.plans = BROKEN;
    await again();
    expect([panel().querySelector('[role="status"]'), region.textContent]).toEqual([region, `${BROKEN.body.message}${PLANS.retry}`]);
  });

  it('no count at none', async () => {
    await render(site);
    expect([q('[data-hub-plans-count]'), tabNames()]).toEqual([null, FIVE]);
  });

  it('the arrow, Home and End keys walk all five', async () => {
    await render(site);
    const walk = ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].map((key) => { press(q('[data-hub-book-tabs] [aria-selected="true"]'), key); return chosen(); });
    expect(walk).toEqual(['Setups', 'Partnership', 'Overview', 'Partnership', 'Overview', 'Partnership']);
    press(tabs()[1], 'ArrowRight');
    expect(document.activeElement.getAttribute('aria-selected')).toBe('true');
  });

  it.each(['Plans', 'Monitoring'])('a read that takes them away while %s is open leaves the player on the Overview', async (name) => {
    Object.assign(net, { book: good({ book: BOOK }), plans: good(asOwner(A.empty)) });
    await render(site);
    pick(name);
    expect(panel().getAttribute('data-hub-book-panel')).toBe(name.toLowerCase());
    net.plans = NONE;
    await again();
    expect([tabNames(), chosen(), panel().getAttribute('data-hub-book-panel')]).toEqual([FOUR, 'Overview', 'overview']);
    expect(q('[data-hub-book-overview]')).not.toBeNull();
  });

  it('with plans or a run in the answer the empty line is not said (the board is session 2\'s)', async () => {
    for (const body of [A.boardBoth, A.runFind]) {
      net.plans = good(body);
      await render(site);
      expect(q('[data-hub-plans]')).not.toBeNull();
      expect(q('[data-hub-plans-empty]')).toBeNull();
      for (const x of mounted) x.unmount();
      mounted = [];
      forgetHubPlansForTests();
    }
  });

  it(`the Deploy strip ${site === 'mobile' ? 'steps aside on Plans and Monitoring only, and stays mounted' : 'is the phone\'s: nothing here'}`, async () => {
    await render(site);
    const strip = q('[data-hub-strip]');
    if (site === 'desktop') { expect([strip, q('[data-hub-plans-strip]')]).toEqual([null, null]); return; }
    expect(strip).not.toBeNull();
    for (const [name, aside] of [['Plans', true], ['Monitoring', true], ['Overview', false], ['Setups', false], ['Partnership', false]]) {
      pick(name);
      expect([name, q('[data-hub-plans-strip]')?.textContent.includes('display: none') ?? false, q('[data-hub-strip]') === strip]).toEqual([name, aside, true]);
    }
  });

  it('one gate for both: what Plans says before the plans were read, Monitoring says, in the same words', async () => {
    const said = {};
    for (const [what, body] of [['not ready', good(A.noticeNotReady)], ['due', good(A.noticeDue)], ['read', good(A.empty)]]) {
      net.plans = body;
      await render(site);
      for (const name of ['Plans', 'Monitoring']) {
        pick(name);
        const root = q('[data-hub-plans]');
        said[`${what}, ${name}`] = [root.dataset.hubPlans, root.dataset.hubPlansNoticeState, root.textContent];
      }
      for (const x of mounted) x.unmount();
      mounted = [];
      forgetHubPlansForTests();
    }
    expect(said).toEqual({
      'not ready, Plans': ['plans', 'not_ready', PLANS.notice.notReady], 'not ready, Monitoring': ['monitoring', 'not_ready', PLANS.notice.notReady],
      'due, Plans': ['plans', 'due', `${PLANS.notice.due}${PLANS.notice.read}`], 'due, Monitoring': ['monitoring', 'due', `${PLANS.notice.due}${PLANS.notice.read}`],
      'read, Plans': ['plans', 'done', expect.stringContaining(PLANS.noPlansYet)], 'read, Monitoring': ['monitoring', 'done', `${PLANS.pilot.noneFollowed}${PLANS.pilot.openPlans}`],
    });
  });

  it('the note can be read and accepted from Monitoring; while the plans are then on their way, and when that read fails, it says what Plans says', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    pick('Monitoring');
    click(q('[data-hub-plans-notice-read]'));
    const ask = held(BROKEN);
    net.plans = ask;
    click(q('[data-hub-plans-notice-accept]'));
    await flush();
    expect([chosen(), panel().textContent]).toEqual(['Monitoring', PLANS.loading]);
    await ask.land();
    expect([q('[data-hub-monitoring-none]'), q('[data-hub-plans-error]').textContent]).toEqual([null, `${BROKEN.body.message}${PLANS.retry}`]);
    net.plans = good(A.boardFollowing);
    click(byRole(panel(), 'button', PLANS.retry)[0]);
    await flush();
    expect([q('[data-hub-followed-count]').textContent, q('[data-hub-plans-error]')]).toEqual(['Following 2 of 5', null]);
  });

  it('nothing followed: Monitoring says so, and "Open Plans" beside it leads there', async () => {
    net.plans = good(A.boardChoose);
    await render(site);
    pick('Monitoring');
    const card = q('[data-hub-monitoring-none]');
    expect([card.textContent, q('[data-hub-followed]')]).toEqual([`${PLANS.pilot.noneFollowed}${PLANS.pilot.openPlans}`, null]);
    click(byRole(card, 'button', PLANS.pilot.openPlans)[0]);
    expect([chosen(), document.activeElement]).toEqual([expect.stringMatching(/^Plans/), tabs()[2]]);
  });
});

// The founder's decision of Dec 28, 2026: a player with the five has no Ideas. Every door that led there leads to Plans, and says so.
describe.each(SITES)('every door to Ideas, %s', (site) => {
  const owner = (plans) => Object.assign(net, { book: good({ book: BOOK }), plans });
  const agentRow = () => [...panel().querySelectorAll('[data-ib="strip"] button')][1];
  it.each([['with the five', () => good(asOwner(A.boardBoth)), 'Plans'], ['without them', () => NONE, 'Ideas']])('the agent\'s desk row on the Overview, %s', async (_who, plans, name) => {
    owner(plans());
    await render(site);
    expect(agentRow().getAttribute('aria-label')).toMatch(new RegExp(`\\. Open ${name}$`));
    // The archetype's own row leads to Setups for everyone.
    expect([...panel().querySelectorAll('[data-ib="strip"] button')][0].getAttribute('aria-label')).toMatch(/\. Open Setups$/);
    click(agentRow());
    const on = tabs().find((el) => el.getAttribute('aria-selected') === 'true');
    expect([on.textContent.startsWith(name), document.activeElement === on, panel().getAttribute('data-hub-book-panel')]).toEqual([true, true, name.toLowerCase()]);
  });

  it.each([['with the five', () => good(asOwner(A.empty)), 'Plans'], ['without them', () => NONE, 'Ideas']])('the agent\'s sheet, %s', async (_who, plans, name) => {
    owner(plans());
    await render(site);
    click(q('[data-hub-band-open="agent"]'));
    const door = q('[role="dialog"] [data-hub-book-sheet-door="ideas"]');
    expect(door.textContent).toBe(`Open ${name}`);
    click(door.closest('button'));
    expect([q('[role="dialog"]'), chosen(), panel().getAttribute('data-hub-book-panel')]).toEqual([null, name, name.toLowerCase()]);
  });

  it('today\'s hub left on Research when their hub arrives: Plans, for a book\'s owner and a pilot player', async () => {
    for (const [book, body] of [[good({ book: BOOK }), asOwner(A.empty)], [NONE, A.empty]]) {
      const ask = held(book);
      Object.assign(net, { book: ask, plans: good(body) });
      await render(site);
      expect(state()).toBe('today');
      click(q(site === 'mobile' ? '[data-hub-phone-tab="research"]' : '[data-hub-area="1"]'));
      await ask.land();
      expect(chosen()).toBe('Plans');
      for (const x of mounted) x.unmount();
      mounted = [];
      forgetHubPlansForTests();
      await forgetBook();
    }
  });
});

// The design's split of the book player's Ideas (Dec 28, 2026): the three parts about finding an idea are under the board on Plans; what is in the
// portfolio is the Overview's table, and the finished list is the Partnership tab's.
describe.each(SITES)('what a book\'s owner had on Ideas, %s', (site) => {
  const finding = () => q('[data-hub-book-ideas]');
  it('the doors, what is being worked and what each desk considered stand under the board; the other two are where they were already', async () => {
    Object.assign(net, { book: good({ book: BOOK }), plans: good(asOwner(A.boardBoth)) });
    await render(site);
    pick('Plans');
    expect([finding().dataset.hubBookIdeas, Boolean(q('[data-hub-plans-board]').compareDocumentPosition(finding()) & Node.DOCUMENT_POSITION_FOLLOWING)]).toEqual(['finding', true]);
    // This player is not admitted to Research, so the doors and what is being worked draw nothing, as on Ideas (sections/BookFinding.jsdom.test.jsx has them).
    expect([...finding().querySelectorAll('[data-hub-book-ideas-section]')].map((el) => el.dataset.hubBookIdeasSection)).toEqual(['considered']);
    expect([finding().textContent.includes(BOOK_COPY.ideas.inPortfolio), q('[data-hub-book-history]')]).toEqual([false, null]);
    pick('Partnership');
    expect(panel().querySelector('[data-hub-book-history]')).not.toBeNull();
  });

  it('they ask nothing of the note, and give way with the board to a plan\'s own page', async () => {
    Object.assign(net, { book: good({ book: BOOK }), plans: good(asOwner(A.noticeDue)) });
    await render(site);
    pick('Plans');
    expect([q('[data-hub-plans]').dataset.hubPlansNoticeState, finding() !== null]).toEqual(['due', true]);
    net.plans = good(asOwner(A.boardChoose));
    await again();
    click(q('[data-hub-plan-row="form-northline"]'));
    await flush();
    expect([q('[data-hub-plan-page]') !== null, finding()]).toEqual([true, null]);
  });
});

describe.each(SITES)('the band and its sheets for a pilot player, %s', (site) => {
  const band = () => q('[data-hub-stage]');
  const openHalf = (who) => { click(q(`[data-hub-band-open="${who}"]`)); return q('[role="dialog"]'); };

  it('both halves: the agent with the server\'s count, the archetype they equipped with no role line and no status', async () => {
    net.plans = good(A.boardFollowing);
    await render(site);
    expect(band().getAttribute('aria-label')).toBe('Atlas and Diversifier');
    expect(q('[data-hub-band-status="agent"]').textContent).toBe(PLANS.pilot.following(2));
    expect(q('[data-hub-band-name="archetype"]').textContent.replace(/\u200b/g, '')).toBe('Diversifier');
    expect(q('[data-hub-band-status="archetype"]')).toBeNull();
    expect(q('[data-hub-band-open="archetype"]').getAttribute('aria-label')).toBe('Diversifier. Open');
    expect(q('[data-hub-band-open="agent"]').getAttribute('aria-label')).toBe('Atlas, your research partner. Following 2 plans. Open');
    expect(document.body.textContent).not.toMatch(/short-term slot|Shadow/);
  });

  it('the pulse draws no ticks to a split bar that is not there, and the agent\'s figure is drawn at its archetype\'s size', async () => {
    const size = () => q('[data-hub-stage] [data-hub-agent-form]').style.width;
    await render(site);
    expect(q('[data-hub-band-no-bar]').textContent).toBe('[data-hub-stage] [data-hub-band-tick^="bar-"] { display: none; }');
    const diversifier = size();
    for (const x of mounted) x.unmount();
    mounted = [];
    r.agent = agentReady({ archetype: 'degen' });
    await render(site);
    // hub/bandModel.js BAND_AGENT_FILL: 1.45 of the figure's box for this one, 1.6 for the other.
    expect(parseFloat(size()) / parseFloat(diversifier)).toBeCloseTo(1.45 / 1.6, 2);
  });

  it.each([['none', undefined], ['one the app does not know', 'made_up']])('no archetype half with %s equipped: no name, figure, button or column', async (_what, archetype) => {
    r.agent = agentReady({ archetype });
    await render(site);
    expect(band().getAttribute('aria-label')).toBe('Atlas');
    expect(document.querySelectorAll('[data-hub-band-name="archetype"], [data-hub-band-figure="archetype"], [data-hub-band-open="archetype"], [data-hub-band-pulse]')).toHaveLength(0);
    expect(q('[data-hub-band-open="agent"]')).not.toBeNull();
    expect(band().textContent).not.toMatch(/archetype|Unknown/i);
  });

  it('the agent\'s sheet: the brief, the empty Updates and the door to the Plans tab; no desk and no door to Ideas', async () => {
    await render(site);
    pick('Setups');
    const dialog = openHalf('agent');
    expect(dialog.querySelector('[data-hub-pilot-sheet="agent"]')).not.toBeNull();
    // Whose sheet it is: the agent's own name over the title.
    expect(dialog.textContent.replace(/\u200b/g, '')).toMatch(/^Atlas/);
    expect(dialog.querySelector('[data-hub-plans-updates]').textContent).toBe(`${PLANS.updates.label}${PLANS.updates.none}`);
    expect(dialog.textContent).not.toMatch(new RegExp(`${BOOK_COPY.agentSheet.desk}|${BOOK_COPY.agentSheet.openIdeas}`));
    click(dialog.querySelector('[data-hub-pilot-door="plans"]').closest('button'));
    expect([q('[role="dialog"]'), chosen()]).toEqual([null, 'Plans']);
  });

  it('the archetype\'s sheet: its own title, the name and the empty Updates; not who runs a slot, and no desk', async () => {
    await render(site);
    const dialog = openHalf('archetype');
    expect(dialog.getAttribute('aria-label')).toBe('Your archetype');
    expect(dialog.textContent).toContain('Diversifier');
    expect(dialog.querySelector('[data-hub-plans-updates]')).not.toBeNull();
    expect(dialog.textContent).not.toMatch(/short-term|desk|Open Setups/i);
  });

  it.each([['with the tab', () => good(asOwner(A.empty)), 1], ['without it', () => NONE, 0]])('a book owner\'s two sheets, %s: today\'s parts, and the Updates only for a player who has the tab', async (_what, plans, updates) => {
    Object.assign(net, { book: good({ book: BOOK }), plans: plans() });
    await render(site);
    for (const who of ['agent', 'archetype']) {
      const dialog = openHalf(who);
      expect(dialog.querySelector(`[data-hub-book-sheet="${who}"]`)).not.toBeNull();
      expect(dialog.querySelector('[data-hub-book-sheet-section="desk"]')).not.toBeNull();
      expect(dialog.querySelectorAll('[data-hub-plans-updates]'), who).toHaveLength(updates);
      click(dialog.querySelector('[data-hub-sheet-close]'));
    }
  });
});

describe.each(SITES)('the notice, %s', (site) => {
  it('not ready: one line, no card, and nothing to press', async () => {
    net.plans = good(A.noticeNotReady);
    await render(site);
    expect([chosen(), q('[data-hub-plans]').textContent]).toEqual(['Plans', PLANS.notice.notReady]);
    expect(panel().querySelectorAll('button')).toHaveLength(0);
  });

  it('due: the card, and nothing else on the tab; no sheet opens by itself', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    expect(q('[data-hub-plans]').textContent).toBe(`${PLANS.notice.due}${PLANS.notice.read}`);
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('the sheet: the server\'s words, in order; closing it accepts nothing and gives the focus back to the card', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    const read = q('[data-hub-plans-notice-read]');
    click(read);
    const dialog = q('[role="dialog"]');
    expect(dialog.getAttribute('aria-label')).toBe(NOTICE_DUE.title);
    expect([...dialog.querySelectorAll('p')].map((p) => p.textContent)).toEqual(NOTICE_DUE.paragraphs);
    expect(q('[data-hub-plans-notice-accept]').textContent).toBe(NOTICE_DUE.button);
    click(dialog.querySelector('[data-hub-sheet-close]'));
    await flush();
    expect([posts(), q('[role="dialog"]'), document.activeElement]).toEqual([[], null, read]);
    expect(q('[data-hub-plans-notice-card]')).not.toBeNull();
  });

  it('accepting sends the version once, closes the sheet, opens the tab, and never starts a run', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    click(q('[data-hub-plans-notice-read]'));
    net.plans = good(A.empty);
    const button = q('[data-hub-plans-notice-accept]');
    act(() => { button.click(); button.click(); });
    await flush();
    expect(posts().map((c) => c.body)).toEqual([{ action: 'notice', op: 'accept', version: 2 }]);
    expect([q('[role="dialog"]'), q('[data-hub-plans-notice-card]'), q('[data-hub-plans-empty]').textContent]).toEqual([null, null, PLANS.noPlansYet]);
    // The card that opened the sheet is gone: the focus is on the panel, not lost.
    expect(document.activeElement).toBe(panel());
    // Every request made: the reads and the one acceptance. Nothing gives a direction.
    expect(net.calls.filter((c) => c.url.includes('shared-research')).map((c) => c.body?.action ?? 'read')).toEqual(['read', 'notice', 'read']);
  });

  it('accepted, and the read behind it slow, then failed: nothing is said about plans until the server has said it', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    click(q('[data-hub-plans-notice-read]'));
    const ask = held(BROKEN);
    net.plans = ask;
    click(q('[data-hub-plans-notice-accept]'));
    await flush();
    expect([q('[role="dialog"]'), q('[data-hub-plans-notice-card]'), panel().textContent]).toEqual([null, null, 'Loading your plans.']);
    await ask.land();
    expect([q('[data-hub-plans-empty]'), q('[data-hub-plans-error]').textContent]).toEqual([null, `${BROKEN.body.message}${PLANS.retry}`]);
    net.plans = good(A.empty);
    click(byRole(panel(), 'button', PLANS.retry)[0]);
    await flush();
    expect(q('[data-hub-plans-empty]').textContent).toBe(PLANS.noPlansYet);
  });

  it('refused: the server\'s line in the sheet, which stays open, and the note is still due', async () => {
    Object.assign(net, { plans: good(A.noticeDue), post: { status: 409, body: { error: 'x', message: 'This note has changed. Please read it again.' } } });
    await render(site);
    click(q('[data-hub-plans-notice-read]'));
    click(q('[data-hub-plans-notice-accept]'));
    await flush();
    expect(q('[data-hub-plans-notice-error]').textContent).toBe('This note has changed. Please read it again.');
    expect(q('[data-hub-plans-notice-card]')).not.toBeNull();
    // A cut connection says so; an answer with no line of its own, the server's general one.
    for (const [post, line] of [[async () => { throw new TypeError('Failed to fetch'); }, PLANS.notice.dropped], [{ status: 500, body: {} }, PLANS.failed]]) {
      net.post = post;
      click(q('[data-hub-plans-notice-accept]'));
      await flush();
      expect(q('[data-hub-plans-notice-error]').textContent).toBe(line);
    }
    // Closed and opened again, the note is as it was at first: the last refusal is not said a second time, and a new one is.
    click(q('[data-hub-sheet-close]'));
    await flush();
    click(q('[data-hub-plans-notice-read]'));
    expect(q('[data-hub-plans-notice-error]').textContent).toBe('');
    click(q('[data-hub-plans-notice-accept]'));
    await flush();
    expect(q('[data-hub-plans-notice-error]').textContent).toBe(PLANS.failed);
  });

  it('accepted on another device while the sheet is open: a read closes it', async () => {
    net.plans = good(A.noticeDue);
    await render(site);
    click(q('[data-hub-plans-notice-read]'));
    net.plans = good(A.empty);
    await again();
    expect([q('[role="dialog"]'), posts()]).toEqual([null, []]);
  });
});

describe.each(SITES)('the League door\'s loadout intent, %s', (site) => {
  it('waits for the one change: with no book and the plans still out it stays pending, then opens over the pilot player\'s hub', async () => {
    const ask = held(good(A.empty));
    net.plans = ask;
    openCommandCenterOnLoadout(() => {});
    await render(site);
    expect([state(), q('[role="dialog"]')]).toEqual(['today', null]);
    await ask.land();
    expect(state()).toBe('pilot');
    expect(q('[role="dialog"]')).not.toBeNull();
  });
});

it('the tab\'s words and its scope are named in these files only: those reached behind the switch, and those that hold its literal', () => {
  const root = path.resolve(process.cwd(), 'src');
  const files = fs.readdirSync(root, { recursive: true }).map((name) => name.split(path.sep).join('/')).filter((name) => /\.jsx?$/.test(name) && !/\.test\.jsx?$|__fixtures__|__testsupport__/.test(name));
  const readers = (word) => files.filter((name) => fs.readFileSync(path.join(root, name), 'utf8').includes(word)).map((name) => name.replace('components/CommandCenter/', '')).sort();
  expect(readers('PLANS_HUB_COPY')).toEqual(['BookSheets.jsx', 'NoticeSheet.jsx', 'PilotBand.jsx', 'hub/hubCopy.js', 'hub/monitorCopy.js', 'hub/monitorDigModel.js', 'hub/monitorModel.js', 'hub/pilotBand.js', 'hub/planBoardModel.js', 'hub/replayModel.js', 'sections/BookOverview.jsx', 'sections/ConnectionsTab.jsx', 'sections/DirectionBox.jsx', 'sections/FollowedShort.jsx', 'sections/GuideExample.jsx', 'sections/GuideMeet.jsx', 'sections/GuideThought.jsx', 'sections/GuidedWork.jsx', 'sections/MonitorPlan.jsx', 'sections/MonitorReplay.jsx', 'sections/Monitoring.jsx', 'sections/MonitoringSection.jsx', 'sections/PilotSections.jsx', 'sections/PlanBoard.jsx', 'sections/PlanChart.jsx', 'sections/PlanPage.jsx', 'sections/PlanParts.jsx', 'sections/PlanPlayer.jsx', 'sections/PlanSideCards.jsx', 'sections/PlansTab.jsx', 'sections/RunPanel.jsx']);
  expect(readers('HubPlansContext')).toEqual(['BookLayout.jsx', 'BookSheets.jsx', 'CommandCenterHub.jsx', 'GuideScope.jsx', 'HubPlansScope.jsx', 'PilotBand.jsx', 'ShadowStage.jsx', 'hub/hubBookRead.js', 'sections/BookOverview.jsx', 'sections/FollowedRows.jsx', 'sections/FollowedShort.jsx', 'sections/PlansTab.jsx']);
});
