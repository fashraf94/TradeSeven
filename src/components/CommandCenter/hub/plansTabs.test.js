// src/components/CommandCenter/hub/plansTabs.test.js
//
// The five tabs' pure rules: the order, the opening tab, the count, what the notice asks, when its sheet lapses and when the phone's
// Deploy strip steps aside.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import { BOOK_TAB_ORDER } from './bookTabs';
import { DEPLOY_DISPLAY_STATES } from './deployDisplay';
import { NOTICE_STATES, PLANS_SHEETS, STRIP_STAYS, hubTabOrderOf, noticeStateOf, openingTabOf, plansCountOf, plansNoneYet, plansSheetLapsed, shownTabOf, stripAsideCss } from './plansTabs';
import { plansViewOf } from '../../../services/directionPlansService';
import { PLANS_ANSWERS, asOwner } from '../__fixtures__/plansFixtures';

const scope = (body, over = {}) => { const view = plansViewOf(body); return { tab: view.plansTab, pilot: view.pilot, read: { status: 'ready', view, error: null }, ...over }; };
const NOBODY = { tab: false, pilot: false, read: { status: 'off', view: null, error: null } };

describe('the tabs', () => {
  it('Plans joins the four between Ideas and Setups, only for a player who has it', () => {
    expect(hubTabOrderOf(scope(PLANS_ANSWERS.empty))).toEqual(['overview', 'ideas', 'plans', 'setups', 'partnership']);
    expect(hubTabOrderOf(NOBODY)).toBe(BOOK_TAB_ORDER);
    expect(hubTabOrderOf(null)).toBe(BOOK_TAB_ORDER);
  });

  it('a pilot player opens on Plans, unless they had picked another part of today\'s hub; the founder opens as today', () => {
    const [pilot, owner] = [scope(PLANS_ANSWERS.empty), scope(asOwner(PLANS_ANSWERS.empty))];
    // today's phone tabs and wide areas, as the layout arrives over them
    expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(pilot, t))).toEqual(['plans', 'plans', 'plans', 'ideas', 'partnership']);
    expect(['overview', 'loadout', undefined, 'research', 'partnership'].map((t) => openingTabOf(owner, t))).toEqual(['overview', 'overview', 'overview', 'ideas', 'partnership']);
  });

  it('a Plans tab that is no longer theirs falls back to the Overview; every other tab stays', () => {
    expect(shownTabOf(scope(PLANS_ANSWERS.empty), 'plans')).toBe('plans');
    expect(shownTabOf(NOBODY, 'plans')).toBe('overview');
    expect(shownTabOf(null, 'plans')).toBe('overview');
    expect(shownTabOf(NOBODY, 'setups')).toBe('setups');
  });

  it('the count is the server\'s, above zero only', () => {
    const count = (toChoose) => plansCountOf({ read: { view: { counts: { toChoose } } } });
    expect([3, 1, 0, null, -1, 2.5, '3'].map(count)).toEqual([3, 1, null, null, null, null, null]);
    expect(plansCountOf(null)).toBeNull();
    // Never counted here: rows with no count beside them give none.
    expect(plansCountOf(scope({ ...PLANS_ANSWERS.boardChoose, counts: null }))).toBeNull();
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

it('is pure: it reads only its arguments', () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'plansTabs.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(src).not.toMatch(/\b(?:Date|Math\.random|performance|localStorage|sessionStorage|fetch|window|document|navigator)\b/);
  expect([...src.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['./bookTabs']);
});
