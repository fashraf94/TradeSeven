// src/components/Research/Sheet/sheetViewer.test.js
//
// THE VIEWER'S OWN VERDICT (the follow-up build of 2 Dec 2026, OB-4): sheetViewer.js asks
// GET /api/research/sheet-viewer for the signed-in player —
//   · only while RESEARCH_MODAL_SHEET_MODE reads 'allowlist' (never under 'off' or 'on');
//   · never signed out (and signing out drops the kept answer);
//   · once per uid per page life: a second caller shares the ask in flight, then the kept answer; a new uid asks again,
//     and a late answer for the old uid is dropped;
//   · true only on a 200 whose body says `allowlisted: true` — anything else, a refusal or a failure, reads false.
//   · the answer is the TOKEN's owner's (the route answers for the verified caller): it asks only when the auth fetch
//     will send the token of the uid it asks about, and a kept yes holds only while that uid is still the signed-in
//     Firebase user (review L1-2, L1-3).
// The modal's side (read once, when it opens) is AssetResearchModal.sheetViewer.jsdom.test.jsx; across an account
// switch, AssetResearchModal.sheetViewerSwitch.jsdom.test.jsx and sheetViewer.authSwitch.jsdom.test.jsx.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const FLAG = vi.hoisted(() => ({ sheet: 'allowlist', levels: 'off' }));
vi.mock('../../../config/researchModalFlags.js', () => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get CHART_LEVELS_MODE() { return FLAG.levels; },
  CHART_LEVELS_MODES: Object.freeze(['off', 'allowlist', 'on']),
}));
const net = vi.hoisted(() => ({ calls: [], answer: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (u, o) => { net.calls.push([u, o]); return net.answer(); },
}));

// The app's one Firebase auth (the redirect mock: `auth.currentUser` is the test's to set) — whose token the auth fetch sends.
vi.mock('../../../firebase/config');
const { auth } = await import('../../../firebase/config');
const { startSheetViewerVerdict, sheetViewerVerdict, resetSheetViewerVerdict, SHEET_VIEWER_PATH } = await import('./sheetViewer.js');

const ok = (body) => () => ({ ok: true, status: 200, json: async () => body });
const gate = () => { let land; const p = new Promise((r) => { land = r; }); return { p, land }; };

beforeEach(() => {
  FLAG.sheet = 'allowlist';
  FLAG.levels = 'off';
  net.calls.length = 0;
  net.answer = ok({ allowlisted: true });
  resetSheetViewerVerdict();
  auth.currentUser = { uid: 'player-1' };
});

describe('when it asks', () => {
  it.each(['off', 'on'])("under '%s' it asks nothing — not even with a uid — and the verdict stays false", async (mode) => {
    FLAG.sheet = mode;
    const request = vi.fn(async () => true);
    expect(await startSheetViewerVerdict('player-1', { request })).toBeUndefined();
    expect(await startSheetViewerVerdict('player-1')).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
    expect(net.calls).toEqual([]);
    expect(sheetViewerVerdict()).toBe(false);
  });
  it.each([[null], [undefined], [''], [42]])('signed out (%s): it asks nothing', async (uid) => {
    const request = vi.fn(async () => true);
    expect(await startSheetViewerVerdict(uid, { request })).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
    expect(sheetViewerVerdict()).toBe(false);
  });
  it('signing out drops the kept answer; signing back in asks again', async () => {
    const request = vi.fn(async () => true);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(true);
    expect(sheetViewerVerdict()).toBe(true);
    await startSheetViewerVerdict(null, { request });
    expect(sheetViewerVerdict()).toBe(false);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(true);
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe('VW-2 (build prompt of 4 Dec 2026): it asks whenever the sheet flag or the levels flag reads \'allowlist\'', () => {
  const MODES = ['off', 'allowlist', 'on'];
  const PAIRS = MODES.flatMap((sheet) => MODES.map((levels) => [sheet, levels]));
  it.each(PAIRS)("sheet '%s', levels '%s': one ask when either reads 'allowlist', else none", async (sheet, levels) => {
    FLAG.sheet = sheet; FLAG.levels = levels;
    const due = sheet === 'allowlist' || levels === 'allowlist';
    const got = await startSheetViewerVerdict('player-1');
    expect(net.calls.map(([u]) => u)).toEqual(due ? [SHEET_VIEWER_PATH] : []);
    expect(got).toBe(due ? true : undefined);
    expect(sheetViewerVerdict()).toBe(due);
    // Once per uid per page life, whichever flag asked.
    await startSheetViewerVerdict('player-1');
    expect(net.calls.length).toBe(due ? 1 : 0);
  });
  it("the levels' flag read at call time: a value outside the walked states reads 'off' (no ask)", async () => {
    FLAG.sheet = 'off';
    for (const levels of ['ALLOWLIST', '', null, undefined, 1]) {
      FLAG.levels = levels;
      expect(await startSheetViewerVerdict('player-1')).toBeUndefined();
    }
    expect(net.calls).toEqual([]);
    FLAG.levels = 'allowlist';
    expect(await startSheetViewerVerdict('player-1')).toBe(true);
    expect(net.calls.length).toBe(1);
  });
});

describe('once per uid per page life', () => {
  it('a second caller while the ask is out shares it; once it lands, the kept answer — one request in all', async () => {
    const g = gate();
    const request = vi.fn(() => g.p);
    const first = startSheetViewerVerdict('player-1', { request });
    const second = startSheetViewerVerdict('player-1', { request });
    expect(sheetViewerVerdict()).toBe(false); // nothing has landed
    g.land(true);
    expect(await first).toBe(true);
    expect(await second).toBe(true);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(sheetViewerVerdict()).toBe(true);
  });
  it('a no is kept too: the same uid never asks again', async () => {
    const request = vi.fn(async () => false);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(false);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('a new uid asks again, and a late answer for the old uid is dropped', async () => {
    const g = gate();
    const oldRequest = vi.fn(() => g.p);
    const old = startSheetViewerVerdict('player-1', { request: oldRequest });
    await Promise.resolve(); await Promise.resolve(); // player-1's ask goes out, with player-1's token
    expect(oldRequest).toHaveBeenCalledTimes(1);
    auth.currentUser = { uid: 'player-2' };
    expect(await startSheetViewerVerdict('player-2', { request: async () => false })).toBe(false);
    g.land(true);
    expect(await old).toBe(true); // the old caller hears its own answer…
    expect(sheetViewerVerdict()).toBe(false); // …but the page keeps player-2's
  });
});

describe('true only on a yes', () => {
  it.each([[false], ['true'], [1], [{}], [null], [undefined]])('the ask answering %s reads false', async (v) => {
    expect(await startSheetViewerVerdict('player-1', { request: async () => v })).toBe(false);
    expect(sheetViewerVerdict()).toBe(false);
  });
  it('a failed ask (it throws, or rejects) reads false and never throws', async () => {
    expect(await startSheetViewerVerdict('player-1', { request: () => { throw new Error('down'); } })).toBe(false);
    resetSheetViewerVerdict();
    expect(await startSheetViewerVerdict('player-1', { request: () => Promise.reject(new Error('down')) })).toBe(false);
    expect(sheetViewerVerdict()).toBe(false);
  });
});

describe('the request itself (OB-3\'s route)', () => {
  it('one GET to the route through the auth fetch, never stored; a 200 saying allowlisted: true is the yes', async () => {
    expect(await startSheetViewerVerdict('player-1')).toBe(true);
    expect(net.calls).toEqual([[SHEET_VIEWER_PATH, { method: 'GET', cache: 'no-store' }]]);
    expect(SHEET_VIEWER_PATH).toBe('/api/research/sheet-viewer');
  });
  it.each([
    ['a 200 saying allowlisted: false', ok({ allowlisted: false })],
    ["a 200 saying allowlisted: 'true' (a string)", ok({ allowlisted: 'true' })],
    ['a 200 with no body', () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('no body'); } })],
    ['a 401 whose body says allowlisted: true', () => ({ ok: false, status: 401, json: async () => ({ allowlisted: true }) })],
    ['a 429 whose body says allowlisted: true', () => ({ ok: false, status: 429, json: async () => ({ allowlisted: true }) })],
    ['no response', () => null],
    ['a network failure', () => { throw new TypeError('Failed to fetch'); }],
  ])('%s reads false', async (_, answer) => {
    net.answer = answer;
    expect(await startSheetViewerVerdict('player-1')).toBe(false);
    expect(sheetViewerVerdict()).toBe(false);
  });
  // Review L2-2: a failed ask is kept — the root's call for the same uid never asks again, though the server would now say
  // yes; a sign-out or another uid asks afresh. VW-6 (build prompt of 5 Dec 2026): the next MODAL that opens asks again
  // (retrySheetViewerVerdict; sheetViewer.retry.test.js) — the root's own call does not.
  it('a 503 is kept: the root\'s call for the same uid asks nothing more (the next modal\'s retry does: VW-6)', async () => {
    net.answer = () => ({ ok: false, status: 503, json: async () => ({ error: 'unavailable' }) });
    expect(await startSheetViewerVerdict('player-1')).toBe(false);
    net.answer = ok({ allowlisted: true });
    expect(await startSheetViewerVerdict('player-1')).toBe(false);
    expect(sheetViewerVerdict()).toBe(false);
    expect(net.calls).toHaveLength(1);
  });
});

describe("the answer is the token's owner's (review L1-2, L1-3)", () => {
  it("asked for one uid while the auth fetch would send another player's token: nothing is asked, and it reads false", async () => {
    auth.currentUser = { uid: 'player-2' }; // the context still says player-1; Firebase already holds player-2
    const request = vi.fn(async () => true);
    expect(await startSheetViewerVerdict('player-1', { request })).toBe(false);
    expect(await startSheetViewerVerdict('player-1')).toBe(false);
    expect(request).not.toHaveBeenCalled();
    expect(net.calls).toEqual([]);
    expect(sheetViewerVerdict()).toBe(false);
  });
  it('signed out in Firebase while the context still holds a uid: nothing is asked', async () => {
    auth.currentUser = null;
    expect(await startSheetViewerVerdict('player-1')).toBe(false);
    expect(net.calls).toEqual([]);
  });
  it('a kept yes reads false while the signed-in Firebase user is another player, and true again once it is the same', async () => {
    expect(await startSheetViewerVerdict('player-1')).toBe(true);
    expect(sheetViewerVerdict()).toBe(true);
    auth.currentUser = { uid: 'player-2' }; // a modal mounting before the root's effect has handed over the new uid
    expect(sheetViewerVerdict()).toBe(false);
    auth.currentUser = null;
    expect(sheetViewerVerdict()).toBe(false);
    auth.currentUser = { uid: 'player-1' };
    expect(sheetViewerVerdict()).toBe(true);
    expect(net.calls).toHaveLength(1);
  });
});
