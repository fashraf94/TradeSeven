// src/components/CommandCenter/hub/hubState.test.js
//
// Which hub a player gets with the form switch on: every row of the accepted "who gets what" table, on the pure decision. The rows are
// drawn in the connected hub by CommandCenterHub.plansTab.jsdom.test.jsx.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import { HUB_STATES, hubStateOf, noBookOf } from './hubState';
import { HUB_LAYOUTS } from './hubLayout';
import { plansViewOf } from '../../../services/directionPlansService';
import { PLANS_ANSWERS, asOwner } from '../__fixtures__/plansFixtures';

const BOOK = { status: 'ready', book: { line: {} } };
const NO_BOOK = { status: 'ready', book: null };
const OFF = { status: 'off', book: null };
const LOADING = { status: 'loading', book: null };
const FAILED = { status: 'error', book: null };
const plans = (body, over = {}) => ({ status: 'ready', view: plansViewOf(body), error: null, ...over });
const PILOT = plans(PLANS_ANSWERS.empty);
const OWNER = plans(asOwner(PLANS_ANSWERS.empty));
const P_LOADING = { status: 'loading', view: null, error: null };
const P_IDLE = { status: 'idle', view: null, error: null };
const P_FAILED = { status: 'error', view: null, error: { network: true, message: null } };
const P_OFF = { status: 'off', view: null, error: null };
const error = { network: true, message: null };

const book = (plansTab) => ({ state: 'book', layout: 'book', pilot: false, plansTab, undecided: false });
const pilot = { state: 'pilot', layout: 'book', pilot: true, plansTab: true, undecided: false };
const today = (undecided = false) => ({ state: 'today', layout: 'today', pilot: false, plansTab: false, undecided });

describe('who gets what (the accepted table, one row each)', () => {
  it.each([
    ['the founder: a book, admitted', BOOK, OWNER, book(true)],
    ['the founder: a book, the plans still loading — the book layout at once', BOOK, P_LOADING, book(false)],
    ['the founder: a book, the first plans read failed — no tab until the next read', BOOK, P_FAILED, book(false)],
    ['invited: no book (404), a pilot player', OFF, PILOT, pilot],
    ['invited: no book (none yet), a pilot player', NO_BOOK, PILOT, pilot],
    ['invited: the book read failed, a pilot player — nothing can be said without an answer', FAILED, PILOT, today()],
    ['invited: no book, the first plans read failed', OFF, P_FAILED, today()],
    ['invited: both still loading', LOADING, P_LOADING, today()],
    ['invited: the plans answered first, the book still loading', LOADING, PILOT, today()],
    ['invited: the book answered first, the plans still loading — it may still change, once', OFF, P_LOADING, today(true)],
    ['invited: the book answered first, the plans not asked yet', NO_BOOK, P_IDLE, today(true)],
    ['good once, then a refresh failed: the founder keeps the tab', BOOK, { ...OWNER, error }, book(true)],
    ['good once, then a refresh failed: a pilot player keeps the hub', OFF, { ...PILOT, error }, pilot],
    ['invited, later given a book', BOOK, PILOT, book(true)],
    // The founder's answer of 29 Dec 2026: with no book, an account on the server's own list (the marker `false`) gets an invited player's hub.
    ['the test account: on the server\'s own list, no book (404)', OFF, OWNER, pilot],
    ['on the server\'s own list: no book (none yet)', NO_BOOK, OWNER, pilot],
    ['on the server\'s own list: the book read failed — nothing can be said without an answer', FAILED, OWNER, today()],
    ['on the server\'s own list: the book still loading', LOADING, OWNER, today()],
    ['on the server\'s own list, good once, then a refresh failed: it keeps the hub', OFF, { ...OWNER, error }, pilot],
    ['anyone else: 404, no book', OFF, P_OFF, today()],
    ['anyone else: 404, a book', BOOK, P_OFF, book(false)],
  ])('%s', (_who, bookRead, plansRead, expected) => {
    expect(hubStateOf({ book: bookRead, plans: plansRead })).toEqual(expected);
  });

  it('"no book" is known only from an answer, and stands while the app stays loaded; a book always wins', () => {
    expect([OFF, NO_BOOK, BOOK, LOADING, FAILED, { status: 'idle', book: null }, null].map(noBookOf)).toEqual([true, true, false, null, null, null, null]);
    for (const read of [LOADING, FAILED, { status: 'idle', book: null }]) {
      for (const [who, answer] of [['invited', PILOT], ['on the server\'s own list', OWNER]]) {
        expect(hubStateOf({ book: read, plans: answer, hadNoBook: true }), `${who}, ${read.status}`).toEqual(pilot);
        expect(hubStateOf({ book: read, plans: answer, hadNoBook: false }), `${who}, ${read.status}`).toEqual(today());
      }
    }
    for (const answer of [PILOT, OWNER]) expect(hubStateOf({ book: BOOK, plans: answer, hadNoBook: true })).toEqual(book(true));
    // While the plans are still out the page may yet change, so the League door's loadout intent waits, the book's read failed or not.
    for (const read of [LOADING, FAILED]) expect(hubStateOf({ book: read, plans: { status: 'loading', view: null }, hadNoBook: true }), read.status).toEqual(today(true));
  });

  it('a pilot marker with no tab beside it makes nobody a pilot player', () => {
    for (const body of [{ pilot: true }, { pilot: false }, { plansTab: 'true', pilot: true }]) {
      expect(hubStateOf({ book: OFF, plans: plans(body) }), JSON.stringify(body)).toEqual(today());
    }
  });

  // Handed over as it is. The plans' service reads a missing marker as `false` (services/directionPlansService.js), so through it such an answer would
  // be a listed account's: the app rests on the server, which always sends the marker (api/forge/shared-research.invitedPlayers.route.test.js).
  it('a tab with no marker makes nobody a pilot player: only the marker itself does, in both its values', () => {
    const marked = (marker) => ({ status: 'ready', view: { plansTab: true, pilot: marker }, error: null });
    for (const none of [undefined, null, 'true', 'false', 1, 0]) {
      expect(hubStateOf({ book: OFF, plans: marked(none) }), `${typeof none} ${none}`).toEqual(today());
      expect(hubStateOf({ book: BOOK, plans: marked(none) }), `a book, ${typeof none} ${none}`).toEqual(book(true));
    }
    expect(hubStateOf({ book: OFF, plans: { status: 'ready', view: { plansTab: true }, error: null } })).toEqual(today());
    for (const marker of [true, false]) expect(hubStateOf({ book: OFF, plans: marked(marker) }), String(marker)).toEqual(pilot);
  });

  it('with nothing read, today\'s hub', () => {
    expect(hubStateOf()).toEqual(today());
    expect(hubStateOf({ book: null, plans: null })).toEqual(today());
  });

  it('a pilot player\'s layout is the layout decision\'s own value, so the 43 places that ask are answered as for a book', () => {
    expect(hubStateOf({ book: OFF, plans: PILOT }).layout).toBe(HUB_LAYOUTS.BOOK);
    expect(Object.values(HUB_STATES)).toEqual(['book', 'pilot', 'today']);
  });

  it('is pure: no clock, no storage, no read of its own', () => {
    const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'hubState.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/\b(?:Date|Math\.random|performance|localStorage|sessionStorage|fetch|window|document|navigator|use[A-Z]\w*)\b/);
    expect([...src.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['./hubLayout']);
  });
});
