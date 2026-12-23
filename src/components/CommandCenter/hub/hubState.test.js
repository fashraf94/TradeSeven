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
    ['the test account: no book, admitted, not a pilot player', OFF, OWNER, today()],
    ['anyone else: 404, no book', OFF, P_OFF, today()],
    ['anyone else: 404, a book', BOOK, P_OFF, book(false)],
  ])('%s', (_who, bookRead, plansRead, expected) => {
    expect(hubStateOf({ book: bookRead, plans: plansRead })).toEqual(expected);
  });

  it('"no book" is known only from an answer, and stands while the app stays loaded; a book always wins', () => {
    expect([OFF, NO_BOOK, BOOK, LOADING, FAILED, { status: 'idle', book: null }, null].map(noBookOf)).toEqual([true, true, false, null, null, null, null]);
    for (const read of [LOADING, FAILED, { status: 'idle', book: null }]) {
      expect(hubStateOf({ book: read, plans: PILOT, hadNoBook: true }), read.status).toEqual(pilot);
      expect(hubStateOf({ book: read, plans: PILOT, hadNoBook: false }), read.status).toEqual(today());
      expect(hubStateOf({ book: read, plans: OWNER, hadNoBook: true }), read.status).toEqual(today());
    }
    expect(hubStateOf({ book: BOOK, plans: PILOT, hadNoBook: true })).toEqual(book(true));
    // While the plans are still out the page may yet change, so the League door's loadout intent waits, the book's read failed or not.
    for (const read of [LOADING, FAILED]) expect(hubStateOf({ book: read, plans: { status: 'loading', view: null }, hadNoBook: true }), read.status).toEqual(today(true));
  });

  it('a pilot marker with no tab beside it, or a tab with no marker, makes nobody a pilot player', () => {
    for (const body of [{ pilot: true }, { plansTab: true }, { plansTab: 'true', pilot: true }, { plansTab: true, pilot: 'true' }]) {
      expect(hubStateOf({ book: OFF, plans: plans(body) }), JSON.stringify(body)).toEqual(today());
    }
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
