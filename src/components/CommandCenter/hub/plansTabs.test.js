// src/components/CommandCenter/hub/plansTabs.test.js
//
// The five tabs' pure rules: the order, the opening tab, the count, what the notice asks, when its sheet lapses and when the phone's
// Deploy strip steps aside. And who has the sixth, Connections, at each value of its switch. Every other row here holds the five with that switch off.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ connections: 'off' }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));
vi.mock('../../../config/connectionsFlags', () => ({ get CONNECTIONS_MODE() { return f.connections; } }));

import { BOOK_TAB_ORDER } from './bookTabs';
import { DEPLOY_DISPLAY_STATES } from './deployDisplay';
import { NOTICE_STATES, PLANS_SHEETS, STRIP_STAYS, followedRowsOf, hasConnections, hubTabOrderOf, isPlansSection, noticeStateOf, openingTabOf, plansCountOf, plansNoneYet, plansSheetLapsed, shownTabOf, stripAsideCss } from './plansTabs';
import { plansViewOf } from '../../../services/directionPlansService';
import { PLANS_ANSWERS, asOwner } from '../__fixtures__/plansFixtures';

const scope = (body, over = {}) => { const view = plansViewOf(body); return { tab: view.plansTab, pilot: view.pilot, read: { status: 'ready', view, error: null }, ...over }; };
const NOBODY = { tab: false, pilot: false, read: { status: 'off', view: null, error: null } };

describe('the tabs', () => {
  it('a player who has Plans has Monitoring in the place of Ideas, and Plans after it; everyone else has the four, with Ideas', () => {
    expect(hubTabOrderOf(scope(PLANS_ANSWERS.empty))).toEqual(['overview', 'monitoring', 'plans', 'setups', 'partnership']);
    expect(hubTabOrderOf(NOBODY)).toBe(BOOK_TAB_ORDER);
    expect(hubTabOrderOf(null)).toBe(BOOK_TAB_ORDER);
    expect(BOOK_TAB_ORDER).toEqual(['overview', 'ideas', 'setups', 'partnership']);
    expect(hubTabOrderOf(scope(PLANS_ANSWERS.empty)).filter(isPlansSection)).toEqual(['monitoring', 'plans']);
  });

  it('a pilot player opens on Plans, unless they had picked another part of today\'s hub; the founder opens as today', () => {
    const [pilot, owner] = [scope(PLANS_ANSWERS.empty), scope(asOwner(PLANS_ANSWERS.empty))];
    // today's phone tabs and wide areas, as the layout arrives over them
    expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(pilot, t))).toEqual(['plans', 'plans', 'plans', 'plans', 'partnership']);
    expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(owner, t))).toEqual(['overview', 'overview', 'overview', 'plans', 'partnership']);
    // a player with the four opens as the book layout does
    for (const four of [NOBODY, null]) expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(four, t))).toEqual(['overview', 'overview', 'overview', 'ideas', 'partnership']);
  });

  it('every tab asked for, for a player with the five and without them: a door to Ideas leads to Plans, and Plans and Monitoring that are not theirs fall back to the Overview', () => {
    const ASKED = ['overview', 'ideas', 'monitoring', 'plans', 'setups', 'partnership'];
    const shown = (plans) => ASKED.map((tab) => shownTabOf(plans, tab));
    expect(shown(scope(PLANS_ANSWERS.empty))).toEqual(['overview', 'plans', 'monitoring', 'plans', 'setups', 'partnership']);
    expect(shown(scope(asOwner(PLANS_ANSWERS.empty)))).toEqual(['overview', 'plans', 'monitoring', 'plans', 'setups', 'partnership']);
    for (const four of [NOBODY, null]) expect(shown(four)).toEqual(['overview', 'ideas', 'overview', 'overview', 'setups', 'partnership']);
    // whatever is asked for, what is drawn is one of the player's own
    for (const plans of [scope(PLANS_ANSWERS.empty), NOBODY, null]) for (const tab of shown(plans)) expect(hubTabOrderOf(plans)).toContain(tab);
  });

  it('the count is the server\'s, above zero only', () => {
    const count = (toChoose) => plansCountOf({ read: { view: { counts: { toChoose } } } });
    expect([3, 1, 0, null, -1, 2.5, '3'].map(count)).toEqual([3, 1, null, null, null, null, null]);
    expect(plansCountOf(null)).toBeNull();
    // Never counted here: rows with no count beside them give none.
    expect(plansCountOf(scope({ ...PLANS_ANSWERS.boardChoose, counts: null }))).toBeNull();
  });
});

describe('Connections, the sixth, at each value of its switch', () => {
  afterEach(() => { f.connections = 'off'; });
  const FIVE = ['overview', 'monitoring', 'plans', 'setups', 'partnership'];
  const SIX = ['overview', 'monitoring', 'plans', 'connections', 'setups', 'partnership'];
  const INVITED = scope(PLANS_ANSWERS.empty);
  const LISTED = scope(asOwner(PLANS_ANSWERS.empty));
  const PLAYERS = {
    INVITED, LISTED,
    // The scope's own `pilot` says that there is no idea book, which is so of the founder's test account too: it decides nothing here.
    'listed, without a book': { ...LISTED, pilot: true },
    'invited, with a book': { ...INVITED, pilot: false },
    'listed, before the note': scope(asOwner(PLANS_ANSWERS.noticeDue)),
    // The app's own reading makes `pilot` true or false, and false of an answer that leaves it out (services/directionPlansService.js). Here only a plain false is one.
    'a view that says neither': { ...LISTED, read: { ...LISTED.read, view: { ...LISTED.read.view, pilot: null } } },
    'not read yet': { ...LISTED, read: { status: 'loading', view: null, error: null } },
    NOBODY, null: null,
  };
  const who = (mode) => { f.connections = mode; return Object.keys(PLAYERS).filter((name) => hasConnections(PLAYERS[name])); };

  it('off: nobody. Listed: the players with Plans whose own answer says that they were not invited. Everyone: every player with Plans', () => {
    expect(who('off')).toEqual([]);
    expect(who('listed')).toEqual(['LISTED', 'listed, without a book', 'listed, before the note']);
    expect(who('everyone')).toEqual(['INVITED', 'LISTED', 'listed, without a book', 'invited, with a book', 'listed, before the note', 'a view that says neither', 'not read yet']);
  });

  it('it stands between Plans and Setups, and everyone without it has the tabs of today', () => {
    for (const mode of ['off', 'listed', 'everyone']) {
      const has = who(mode);
      for (const [name, plans] of Object.entries(PLAYERS)) expect(hubTabOrderOf(plans), `${mode}, ${name}`).toEqual(has.includes(name) ? SIX : plans?.tab ? FIVE : BOOK_TAB_ORDER);
    }
  });

  it('a door to it leads to Plans for a player with Plans and without it, and to the Overview where there is no Plans', () => {
    const doors = (mode) => { f.connections = mode; return [INVITED, LISTED, NOBODY, null].map((plans) => shownTabOf(plans, 'connections')); };
    expect(doors('listed')).toEqual(['plans', 'connections', 'overview', 'overview']);
    expect(doors('everyone')).toEqual(['connections', 'connections', 'overview', 'overview']);
    // Every other door leads where it does today, and nobody opens on it.
    for (const mode of ['off', 'listed', 'everyone']) {
      f.connections = mode;
      for (const plans of [INVITED, LISTED]) {
        expect(['overview', 'ideas', 'monitoring', 'plans', 'setups', 'partnership'].map((tab) => shownTabOf(plans, tab))).toEqual(['overview', 'plans', 'monitoring', 'plans', 'setups', 'partnership']);
        expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(plans, t))).not.toContain('connections');
      }
    }
  });

  it('it is none of the two that read the player\'s plans', () => {
    expect(isPlansSection('connections')).toBe(false);
  });
});

it('"No plans yet" is the server\'s own: its numbers say none, and there is no run', () => {
  const none = (body) => plansNoneYet(plansViewOf(body));
  expect(none(PLANS_ANSWERS.empty)).toBe(true);
  // The answer before the notice has no numbers: marked accepted while the tab is read again, it says nothing about plans.
  expect(none({ ...PLANS_ANSWERS.noticeDue, notice: { ...PLANS_ANSWERS.noticeDue.notice, accepted: true } })).toBe(false);
  for (const body of [PLANS_ANSWERS.boardBoth, PLANS_ANSWERS.runFind, PLANS_ANSWERS.runNoneFound]) expect(none(body)).toBe(false);
  for (const counts of [null, { toChoose: 1, following: 0, max: 5 }, { toChoose: 0, following: 1, max: 5 }, { toChoose: 0, following: null, max: 5 }]) expect(none({ ...PLANS_ANSWERS.empty, counts })).toBe(false);
  expect(plansNoneYet(null)).toBe(false);
});

describe('the notice', () => {
  it.each([
    ['not ready', PLANS_ANSWERS.noticeNotReady, NOTICE_STATES.NOT_READY],
    ['due', PLANS_ANSWERS.noticeDue, NOTICE_STATES.DUE],
    ['accepted', PLANS_ANSWERS.empty, NOTICE_STATES.DONE],
    ['none asked of the founder', { ...asOwner(PLANS_ANSWERS.empty), notice: null }, NOTICE_STATES.DONE],
    ['a pilot player whose answer has no notice is not let past it', { ...PLANS_ANSWERS.empty, notice: null }, NOTICE_STATES.NOT_READY],
  ])('%s', (_what, body, expected) => {
    expect(noticeStateOf(plansViewOf(body))).toBe(expected);
  });

  it('its sheet lapses once there is nothing left to ask, and only its own sheet does', () => {
    const open = { sheet: PLANS_SHEETS.NOTICE };
    expect(plansSheetLapsed(scope(PLANS_ANSWERS.noticeDue), open)).toBe(false);
    for (const gone of [scope(PLANS_ANSWERS.empty), scope(PLANS_ANSWERS.noticeNotReady), NOBODY, null]) expect(plansSheetLapsed(gone, open)).toBe(true);
    expect(plansSheetLapsed(null, { sheet: null })).toBe(false);
    expect(plansSheetLapsed(null, { sheet: 'loadout' })).toBe(false);
  });
});

describe('the phone\'s Deploy strip on the Plans tab', () => {
  it('stays only for a deployment under way or with an answer to show, each a state the strip has', () => {
    expect(DEPLOY_DISPLAY_STATES).toEqual(expect.arrayContaining([...STRIP_STAYS]));
    expect(DEPLOY_DISPLAY_STATES.filter((state) => !STRIP_STAYS.includes(state))).toEqual([
      'signed_out', 'account_transition', 'cooldown', 'loading_agent', 'agent_error', 'no_agent', 'blocked', 'eligibility_error', 'checking', 'ready_stale', 'ready',
    ]);
    const css = stripAsideCss();
    for (const state of DEPLOY_DISPLAY_STATES) expect(css.includes(`:not([data-hub-strip="${state}"])`), state).toBe(STRIP_STAYS.includes(state));
    expect(css).toMatch(/\{ display: none !important; \}$/);
  });
});

it('the plans followed are the rows of that kind, once the plans were sent: one that ended is among them at a count of 0', () => {
  const rowsOf = (body) => followedRowsOf(plansViewOf(body)).map((row) => row.planId);
  expect([PLANS_ANSWERS.boardBoth, PLANS_ANSWERS.boardChoose, PLANS_ANSWERS.boardEnded].map(rowsOf)).toEqual([['plan-tidewater', 'plan-alder'], [], ['plan-alder']]);
  expect(rowsOf({ ...PLANS_ANSWERS.boardEnded, counts: { toChoose: 0, following: 0, max: 5 } })).toEqual(['plan-alder']);
  // No count without its number: an answer before the note is accepted, one with a count missing, and no answer.
  expect(rowsOf(PLANS_ANSWERS.noticeDue)).toEqual([]);
  expect(followedRowsOf({ ...plansViewOf(PLANS_ANSWERS.boardBoth), counts: { toChoose: 3, following: null, max: 5 } })).toEqual([]);
  expect(followedRowsOf(null)).toEqual([]);
});

it('is pure: it reads only its arguments', () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'plansTabs.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(src).not.toMatch(/\b(?:Date|Math\.random|performance|localStorage|sessionStorage|fetch|window|document|navigator)\b/);
  expect([...src.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['../../../config/connectionsFlags', './bookTabs', './planBoardModel']);
});
