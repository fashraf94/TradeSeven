// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.connections.jsdom.test.jsx
//
// Connections in the connected hub, at both sites (the plan thread's page of Dec 30, 2026): who has the tab at each value of its switch and what everyone
// else sees; the way from a place, or from a company, into the box on Plans, and when nothing goes in; the focus there, with a board and without one; and
// that the walk, and the first screen's open group, are kept over another tab and are not the next player's. The screens on their own are Connections.jsdom.test.jsx's. The sample's places
// stand in for the data file here, so these rows hold whatever that file says.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null, connections: 'listed' }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('../../config/connectionsFlags', () => ({ get CONNECTIONS_MODE() { return f.connections; } }));
vi.mock('./sections/Connections.jsx', async () => {
  const [{ default: View }, { PLACES }] = [await import('./sections/ConnectionsView'), await import('./__fixtures__/connectionsSample')];
  return { default: (props) => <View {...props} places={PLACES} /> };
});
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
import { loadConnections } from './hub/loadConnections';
import { PLACES } from './__fixtures__/connectionsSample';
import { SAME_TAP_MS, forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A, asOwner } from './__fixtures__/plansFixtures';
import { OWNER_BOOK, ownersOf } from './__fixtures__/guideKit';
import { NEVER, NOW, SITES, all, good, held, openHub, panel, pickSection, plansRoute, q, readsOf, refused, sectionOn, sections, settle, tap, type } from './__fixtures__/plansHubKit';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row.
vi.setConfig({ testTimeout: 30_000 });

const FOUR = ['Overview', 'Ideas', 'Setups', 'Partnership'];
const FIVE = ['Overview', 'Monitoring', 'Plans', 'Setups', 'Partnership'];
const SIX = ['Overview', 'Monitoring', 'Plans', 'Connections', 'Setups', 'Partnership'];

/** The idea book's hook keeps the last book it was given: a read that finds none makes it forget. */
function NoBook() { useIdeaBook({ enabled: true }); return null; }
async function forgetBook() { f.route.on.book = undefined; const x = mount(<NoBook />); await settle(); x.unmount(); }

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
let scrolled;
beforeAll(async () => { removeTokens = injectTokens(); f.route = plansRoute(); await loadConnections(); });
afterAll(() => removeTokens());
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reads: readsOf(), connections: 'listed' });
  f.route.reset();
  mounted = null;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  scrolled = [];
  Element.prototype.scrollIntoView = function scrollIntoView() { scrolled.push(Object.keys(this.dataset)[0] ?? this.tagName); };
  await forgetBook();
});
afterEach(() => {
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read|same key/.test(m));
  mounted?.unmount();
  removeNav();
  layout.restore();
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, body, { book = null } = {}) => {
  f.route.on.list = body ? good(body) : refused(404, { error: 'not_found' });
  if (book) f.route.on.book = book;
  layout.state.connectionsWidth = site === 'mobile' ? 362 : 932;
  mounted = await openHub(CommandCenterHub, site, layout);
};
/** The founder's test account on Connections: no book, and its answer says that it was not invited. */
const enter = async (site, body) => { await open(site, asOwner(body)); await pickSection('Connections'); };
const names = () => sections().map((el) => el.textContent.replace(/,.*$/, '').trim());
const part = (name) => q(`[data-hub-connections-${name}]`);
const go = async (...names_) => { for (const name of names_) await tap(`[data-hub-connections-${name}]`); };
const field = () => q('[data-hub-plans-words]');
const box = () => q('[data-hub-plans-box]')?.dataset.hubPlansBox ?? null;
const way = () => all('[data-hub-connections-to]').map((el) => el.dataset.hubConnectionsTo);
const ticks = () => all('[data-hub-connections-tick]').map((el) => el.closest('button').dataset.hubConnectionsStop);
/** What was sent, not only read. */
const sent = () => f.route.calls.filter((call) => call.body !== null).map((call) => call.name);
/** Chips' words for the box, and the offer they can go along with. */
const { direction: CHIPS, offeredId: CHIPS_OFFER } = PLACES.find((place) => place.id === 'chips');
/** On a phone a group is turned to before one of its stops can be pressed. */
const toFastLinks = (site) => ['from="chips"', ...(site === 'mobile' ? ['turn="boughtBy"', 'turn="goesWith"'] : []), 'stop="fast-links"'];

/** The player comes back to the window a minute later, and the tab is read again. */
const comeBack = async (body) => { f.route.on.list = good(body); vi.setSystemTime(Date.now() + 60_000); act(() => { window.dispatchEvent(new Event('focus')); }); await settle(); };

describe.each(SITES)('who has it, %s', (site) => {
  /** Each kind of player, and the sections they have at 'off', 'listed' and 'everyone'. */
  it.each([
    ['the founder, with a book', ownersOf(A.empty), OWNER_BOOK, [FIVE, SIX, SIX]],
    ['the founder\'s test account, with none', asOwner(A.empty), null, [FIVE, SIX, SIX]],
    ['an invited player', A.empty, null, [FIVE, FIVE, SIX]],
    ['an invited player before the note', A.noticeDue, null, [FIVE, FIVE, SIX]],
    ['a player without Plans, with a book', null, OWNER_BOOK, [FOUR, FOUR, FOUR]],
  ])('%s', async (_who, body, book, expected) => {
    for (const [i, mode] of ['off', 'listed', 'everyone'].entries()) {
      f.connections = mode;
      await open(site, body, { book });
      expect(names(), mode).toEqual(expected[i]);
      mounted.unmount();
      forgetHubPlansForTests();
      await forgetBook();
    }
    mounted = null;
  });

  it('the row of six slides, its names keep their size, and each tab\'s focus ring stands inside it; the row of five is as it was', async () => {
    await open(site, asOwner(A.empty));
    const row = q('[data-hub-book-tabs]');
    expect([row.style.display, row.style.overflowX, sections().every((el) => el.hasAttribute('data-hub-inset-focus') && el.style.flex === '0 0 auto')]).toEqual(['flex', 'auto', true]);
    expect(sections().map((el) => el.querySelector('span').style.fontSize)).toEqual(SIX.map(() => (site === 'mobile' ? '13.5px' : '14px')));
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, A.empty);
    expect([q('[data-hub-book-tabs]').style.overflowX, sections().some((el) => el.hasAttribute('data-hub-inset-focus'))]).toEqual(['', false]);
  });

  it('the open tab\'s line has the colors it has on Plans, and with reduced motion the panel is there at once', async () => {
    const line = () => sections().find((el) => el.getAttribute('aria-selected') === 'true').querySelector('span[aria-hidden="true"]').style.background;
    await open(site, asOwner(A.empty));
    await pickSection('Plans');
    const onPlans = line();
    await pickSection('Connections');
    expect([onPlans.startsWith('linear-gradient('), line(), panel().firstElementChild.style.opacity]).toEqual([true, onPlans, '1']);
  });

  it('the arrow keys go through all six', async () => {
    await open(site, asOwner(A.empty));
    await pickSection('Plans');
    act(() => sections()[2].focus());
    press(document.activeElement, 'ArrowRight');
    await settle();
    expect([sectionOn(), document.activeElement === sections()[3]]).toEqual(['Connections', true]);
    press(document.activeElement, 'ArrowRight');
    await settle();
    expect(sectionOn()).toBe('Setups');
  });
});

describe.each(SITES)('the tab, %s', (site) => {
  it('opened, it asks the server nothing and sends nothing; it is the section\'s own panel, and on a phone the Deploy strip steps aside', async () => {
    await open(site, asOwner(A.boardBoth));
    const asked = f.route.calls.length;
    await pickSection('Connections');
    await go(...toFastLinks(site), 'walk', 'all');
    expect([sectionOn(), panel().dataset.hubBookPanel, document.getElementById(panel().getAttribute('aria-labelledby')).textContent]).toEqual(['Connections', 'connections', 'Connections']);
    expect([f.route.calls.length, all('[data-hub-plans-strip]').length]).toEqual([asked, site === 'mobile' ? 1 : 0]);
  });

  it('the walk, an open stop and the ticks are as they were after another tab, and the next player\'s are their own', async () => {
    await enter(site, A.empty);
    await go(...toFastLinks(site), 'walk', 'stop="chips"');
    const before = [way(), part('box').dataset.hubConnectionsBox, ticks()];
    expect(before).toEqual([['chips', 'fast-links'], 'chips', ['chips']]);
    for (const name of ['Plans', 'Connections', 'Setups', 'Connections']) await pickSection(name);
    expect([way(), part('box').dataset.hubConnectionsBox, ticks()]).toEqual(before);
    // Another player, on the same page.
    f.reads.identity = { resolved: true, uid: null, authEpoch: 3 };
    await mounted.again();
    f.reads.identity = { resolved: true, uid: 'uid-B', authEpoch: 4 };
    await mounted.again();
    await pickSection('Connections');
    expect([part('first') !== null, way()]).toEqual([true, []]);
    await go('from="fast-links"');
    expect(ticks()).toEqual([]);
  });

  it('the hub goes away with another screen of the app: when it is back, so are the walk and the ticks', async () => {
    await enter(site, A.empty);
    await go(...toFastLinks(site), 'walk', 'all', 'from="memory"');
    const before = [way(), ticks()];
    mounted.unmount();
    mounted = await openHub(CommandCenterHub, site, layout);
    await pickSection('Connections');
    expect([way(), ticks()]).toEqual(before);
    await go('all', 'from="fast-links"');
    expect([way(), ticks()]).toEqual([['fast-links'], ['chips']]);
    // The next player has neither, whether the hub was there as they came or not.
    mounted.unmount();
    f.reads.identity = { resolved: true, uid: 'uid-B', authEpoch: 4 };
    mounted = await openHub(CommandCenterHub, site, layout);
    await pickSection('Connections');
    expect([part('first') !== null, way()]).toEqual([true, []]);
    await go('from="fast-links"');
    expect(ticks()).toEqual([]);
  });

  it('the group of the first screen that is open is kept over another section and another screen of the app; the next player has the first', async () => {
    const shown = () => part('kind-places').dataset.hubConnectionsKindPlaces;
    await enter(site, A.empty);
    expect(shown()).toBe('computers');
    await go('kind="chipmaking"', 'kind="power"');
    for (const name of ['Plans', 'Connections']) await pickSection(name);
    expect(shown()).toBe('power');
    mounted.unmount();
    mounted = await openHub(CommandCenterHub, site, layout);
    await pickSection('Connections');
    expect(shown()).toBe('power');
    f.reads.identity = { resolved: true, uid: null, authEpoch: 3 };
    await mounted.again();
    f.reads.identity = { resolved: true, uid: 'uid-B', authEpoch: 4 };
    await mounted.again();
    await pickSection('Connections');
    expect(shown()).toBe('computers');
  });

  it('a player who no longer has it is on Plans', async () => {
    await enter(site, A.empty);
    await comeBack(A.empty);
    expect([names(), sectionOn()]).toEqual([FIVE, 'Plans']);
  });
});

describe.each(SITES)('into the box on Plans, %s', (site) => {
  it.each([['plans to choose from', A.boardChoose], ['no plan yet', A.empty]])('%s: the place\'s words are in the box, it has the focus, and nothing starts', async (_what, body) => {
    await enter(site, body);
    await go('from="chips"', 'direction');
    expect([sectionOn(), box(), field().value, document.activeElement === field(), sent()]).toEqual(['Plans', 'open', CHIPS, true, []]);
    // A company's ticker takes their place.
    await pickSection('Connections');
    await go('company="SMTC"');
    expect([sectionOn(), field().value, document.activeElement === field(), sent()]).toEqual(['Plans', 'SMTC', true, []]);
  });

  it('on the way there the tab has the focus first, and on a phone that moves no pane', async () => {
    await enter(site, A.empty);
    await go('from="chips"');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await go('direction');
    const first = focus.mock.instances[0];
    expect([first.getAttribute('role'), first.textContent.trim(), focus.mock.calls[0]]).toEqual(['tab', 'Plans', [{ preventScroll: site === 'mobile' }]]);
    expect(document.activeElement).toBe(field());
  });

  it('a plan\'s page that was left open on Plans is closed', async () => {
    f.route.on.readSession = NEVER;
    await open(site, asOwner(A.boardChoose));
    await pickSection('Plans');
    await tap('[data-hub-plan-row]');
    expect([q('[data-hub-plan-page]') !== null, box()]).toEqual([true, null]);
    await pickSection('Connections');
    await go('from="chips"', 'direction');
    expect([q('[data-hub-plan-page]'), field().value, document.activeElement === field()]).toEqual([null, CHIPS, true]);
  });

  it('an offer goes along only while the server offers this very text: its chip is the picked one, and it is sent as the offer', async () => {
    f.route.on.start = NEVER;
    const offer = { id: CHIPS_OFFER, text: CHIPS, why: 'A made-up reason.' };
    await enter(site, { ...A.empty, offers: [{ ...offer, id: 'other', text: 'Something else' }, offer] });
    await go('from="chips"', 'direction');
    expect(all('[data-hub-plans-offer]').map((el) => el.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    vi.setSystemTime(Date.now() + 5000);
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5000);
    await tap('[data-hub-plans-find]');
    expect(f.route.named('start').map((call) => [call.body.offerId, call.body.text])).toEqual([[offer.id, undefined]]);
  });

  it('the same place while the server offers other words under that name: only the words go', async () => {
    f.route.on.start = NEVER;
    await enter(site, { ...A.empty, offers: [{ id: CHIPS_OFFER, text: 'Something else', why: 'A made-up reason.' }] });
    await go('from="chips"', 'direction');
    expect(all('[data-hub-plans-offer]').map((el) => el.getAttribute('aria-pressed'))).toEqual(['false']);
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5000);
    await tap('[data-hub-plans-find]');
    expect(f.route.named('start').map((call) => [call.body.offerId, call.body.text])).toEqual([[undefined, CHIPS]]);
  });

  it.each([['a run is on', A.runFind, 'run'], ['today\'s directions are used', A.bothUsed, 'closed'], ['the server says closed', A.monthUsed, 'closed']])('%s: the player\'s own words stay, and Plans opens with the focus in it', async (_what, body, state) => {
    await open(site, asOwner(A.empty));
    await pickSection('Plans');
    await type('My own words');
    await comeBack(asOwner(body));
    await pickSection('Connections');
    await go('from="chips"', 'direction');
    expect([sectionOn(), box(), field().value, document.activeElement === panel()]).toEqual(['Plans', state, 'My own words', true]);
    await pickSection('Connections');
    await go('company="SMTC"');
    expect([field().value, sent().includes('start')]).toEqual(['My own words', false]);
  });

  it('a start is out: the words it was sent with stay', async () => {
    f.route.on.start = NEVER;
    await open(site, asOwner(A.empty));
    await pickSection('Plans');
    await type('My own words');
    await tap('[data-hub-plans-find]');
    await pickSection('Connections');
    await go('from="chips"', 'direction');
    expect([sectionOn(), box(), field().value, f.route.named('start').map((call) => call.body.text)]).toEqual(['Plans', 'busy', 'My own words', ['My own words']]);
  });

  it('with no plan yet, the first ones that come later pull nothing to themselves: not the page, and not the focus', async () => {
    await enter(site, A.empty);
    await go('from="chips"', 'direction');
    act(() => q('[data-hub-plans-find]').focus());
    act(() => sections()[2].focus());
    scrolled.length = 0;
    await comeBack(asOwner(A.boardChoose));
    expect([all('[data-hub-plan-row]').length > 0, document.activeElement === sections()[2], scrolled, field().value]).toEqual([true, true, [], CHIPS]);
  });

  it('before the note is accepted: the tab is there, Plans opens with the note\'s card, and the words wait in the box behind it', async () => {
    await open(site, asOwner(A.noticeDue));
    await pickSection('Connections');
    await go('from="chips"', 'direction');
    expect([sectionOn(), q('[data-hub-plans-notice-card]') !== null, box(), sent()]).toEqual(['Plans', true, null, []]);
    await tap('[data-hub-plans-notice-read]');
    f.route.on.list = good(asOwner(A.empty));
    await tap('[data-hub-plans-notice-accept]');
    scrolled.length = 0;
    expect([box(), field().value, document.activeElement === field(), sent()]).toEqual(['open', CHIPS, false, ['notice']]);
  });

  it('asked for while the plans are still loading: the box takes the focus no more when they are there', async () => {
    const plans = held(good(asOwner(A.empty)));
    await open(site, asOwner(A.noticeDue));
    f.route.on.list = plans;
    await pickSection('Plans');
    await tap('[data-hub-plans-notice-read]');
    await tap('[data-hub-plans-notice-accept]');
    await pickSection('Connections');
    await go('from="chips"', 'direction');
    expect([sectionOn(), q('[data-hub-plans-loading]') !== null]).toEqual(['Plans', true]);
    act(() => sections()[2].focus());
    await plans.land();
    expect([field().value, document.activeElement === sections()[2]]).toEqual([CHIPS, true]);
  });
});

describe.each(SITES)('a double tap is one tap, %s', (site) => {
  /** Far from any press of the row before. */
  let start = 0;
  beforeEach(() => { start += 60_000; });
  /** A finger's press, so many milliseconds into the row and at a spot of the window. `detail` 0 is a press from the keyboard. */
  const finger = async (sel, ms, { x = 100, y = 100, detail = 1 } = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: x, clientY: y });
    Object.defineProperty(event, 'timeStamp', { value: start + ms });
    act(() => { (typeof sel === 'string' ? q(sel) : sel).dispatchEvent(event); });
    await settle();
    return event;
  };
  const OFFERS = [{ id: 'one', text: 'One offer', why: 'A made-up reason.' }, { id: 'two', text: 'Another offer', why: 'A made-up reason.' }];
  const onPlans = () => [sectionOn(), q('[data-hub-plan-page]') !== null, field()?.value];

  it('"Make it my direction", or a company: its second half takes no offer in the words\' place and opens no plan', async () => {
    f.route.on.readSession = NEVER;
    await enter(site, { ...A.boardChoose, offers: OFFERS });
    await finger('[data-hub-connections-from="chips"]', 0);
    for (const [name, words] of [['direction', CHIPS], ['company="SMTC"', 'SMTC']]) {
      for (const [target, ms, spot, after] of [
        ['[data-hub-plans-offer]', 200, {}, [words, false]], ['[data-hub-plan-row]', 200, {}, [words, false]], ['[data-hub-plans-offer]', SAME_TAP_MS - 1, { x: 125, y: 125 }, [words, false]],
        // A press that is one of its own: later, at another spot, or from the keyboard.
        ['[data-hub-plans-offer]', SAME_TAP_MS, {}, [OFFERS[0].text, false]], ['[data-hub-plans-offer]', 200, { x: 100, y: 141 }, [OFFERS[0].text, false]], ['[data-hub-plans-offer]', 200, { detail: 0 }, [OFFERS[0].text, false]],
        ['[data-hub-plan-row]', SAME_TAP_MS, {}, [undefined, true]],
      ]) {
        start += 60_000;
        await pickSection('Connections');
        await finger(`[data-hub-connections-${name}]`, 0);
        expect(onPlans()).toEqual(['Plans', false, words]);
        await finger(target, ms, spot);
        expect(onPlans(), `${name} ${target} ${ms} ${JSON.stringify(spot)}`).toEqual(['Plans', after[1], after[0]]);
      }
    }
  });

  it('"See the 6 things around it": its second half takes no company of the next place', async () => {
    await enter(site, A.empty);
    await go(...toFastLinks(site));
    await finger('[data-hub-connections-walk]', 0);
    // Nor would it open a link that stands there.
    expect((await finger('[data-hub-connections-company]', 250, { x: 110, y: 90 })).defaultPrevented).toBe(true);
    expect([sectionOn(), way()]).toEqual(['Connections', ['chips', 'fast-links']]);
    await finger('[data-hub-connections-company]', 800);
    expect([sectionOn(), field().value]).toEqual(['Plans', PLACES.find((place) => place.id === 'fast-links').smaller[0].symbol]);
  });

  it('on a page that two fingers zoomed in, one spot is one spot of the glass, wherever the page has moved under it', async () => {
    const glass = (view) => { window.visualViewport = { offsetLeft: 0, offsetTop: 0, scale: 1, ...view }; };
    await enter(site, A.empty);
    try {
      for (const [now, x, y, isHeld] of [
        // Twice as large, the first press 200 and 300 px into the glass. The page moves 90 px down and 20 across: the same spot is another one in the window.
        [{ offsetLeft: 120, offsetTop: 240, scale: 2 }, 220, 390, true], [{ offsetLeft: 120, offsetTop: 240, scale: 2 }, 220, 409, true],
        // 40 px further on the glass, 20 in the window; and the first press's own numbers, by now elsewhere on the glass.
        [{ offsetLeft: 120, offsetTop: 240, scale: 2 }, 220, 410, false], [{ offsetLeft: 120, offsetTop: 240, scale: 2 }, 200, 300, false],
      ]) {
        start += 60_000;
        if (part('all')) await go('all');
        glass({ offsetLeft: 100, offsetTop: 150, scale: 2 });
        await finger('[data-hub-connections-from="chips"]', 0, { x: 200, y: 300 });
        glass(now);
        await finger('[data-hub-connections-stop]', 200, { x, y });
        expect(part('stop').getAttribute('aria-pressed'), JSON.stringify([now, x, y])).toBe(String(!isHeld));
      }
    } finally {
      delete window.visualViewport;
    }
  });

  it('holds back nothing else: the same button again, a button after a miss beside it, and a press that began on another tab', async () => {
    await enter(site, { ...A.empty, offers: OFFERS });
    await finger('[data-hub-connections-from="chips"]', 0);
    const stop = part('stop');
    await finger(stop, 1000);
    expect(stop.getAttribute('aria-pressed')).toBe('true');
    await finger(stop, 1200);
    expect(stop.getAttribute('aria-pressed')).toBe('false');
    await finger('[data-hub-connections-map]', 3000);
    await finger(part('stop'), 3200);
    expect(part('stop').getAttribute('aria-pressed')).toBe('true');
    await pickSection('Plans');
    await finger(all('[data-hub-plans-offer]')[0], 6000);
    await finger(all('[data-hub-plans-offer]')[1], 6200);
    expect(field().value).toBe(OFFERS[1].text);
  });
});
