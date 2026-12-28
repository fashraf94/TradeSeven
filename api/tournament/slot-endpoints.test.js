// api/tournament/slot-endpoints.test.js
//
// Competitive Live Draft — the authed, flag-gated slot-* endpoints, end to end
// over the REAL liveDraftFormation service against an in-memory Firestore.
// Covers: THE FLAG GATE (404 when LEAGUE_LIVE_DRAFT is off — the byte-identical
// defense-in-depth bar), the method guard, auth, and the happy-path
// claim → schedule → release flow (incl. delete-on-last-release).
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL import of the
// endpoint modules is the runtime guard for their api/ -> src/ import surface
// (liveDraftEndpoint.js -> src/config/featureFlags.js; liveDraftFormation.js ->
// src/constants/leagueTournament.js). Only the admin/auth boundary and the
// (zero-import) flags are mocked; the service graph is real.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const h = vi.hoisted(() => ({ flag: true, db: null, user: { uid: 'u1', name: 'Ada' } }));

vi.mock('../../src/config/featureFlags.js', () => ({
  get LEAGUE_LIVE_DRAFT() { return h.flag; },
  LEAGUE_CANONICAL_OPEN_CAPTURE: false,
  LEAGUE_LOBBY_ENABLED: true, // lobbyEndpoint.js (parseBody/resolveDisplayName reuse) imports it
  LEAGUE_HIDE_ENABLED: false, // leagueHidden.js: runSlotEndpoint asks it for slot-claim (league hide, BB-1); off, as shipped
  // Backing Amendment D R3 (safety fix 1): claimSlotSeat reads it at call time
  // to decide whether to run the back-then-join check — off, as in production.
  BACKING_BETA_ENABLED: false,
}));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => h.db }));
vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async (req, res) => {
    if (h.user) return h.user;
    res.status(401).json({ error: 'Authentication required' });
    return null;
  },
}));

import claimHandler from './slot-claim.js';
import releaseHandler from './slot-release.js';
import scheduleHandler from './slot-schedule.js';
import pickHandler from './live-draft-pick.js';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  h.flag = true;
  h.user = { uid: 'u1', name: 'Ada' };
  h.db = makeDb();
});
afterEach(() => vi.restoreAllMocks());

// ---- in-memory Firestore (get/set/update/delete in a single-pass txn) ----
function applyDotPathUpdate(target, updates) {
  for (const [key, value] of Object.entries(updates)) {
    const parts = key.split('.');
    let node = target;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof node[parts[i]] !== 'object' || node[parts[i]] == null) node[parts[i]] = {};
      node = node[parts[i]];
    }
    node[parts[parts.length - 1]] = value;
  }
}
function makeDb(initial = {}) {
  const store = new Map(Object.entries(initial).map(([k, v]) => [k, structuredClone(v)]));
  const snap = (p) => ({ exists: store.has(p), id: p.split('/').pop(), data: () => structuredClone(store.get(p)) });
  const ref = (p) => ({ path: p, get: async () => snap(p) });
  return {
    _store: store,
    collection: (name) => ({
      doc: (id) => ref(`${name}/${id}`),
      // array-contains / equality query for the one-competitive-game guard.
      where: (field, op, value) => ({
        get: async () => {
          const docs = [];
          for (const [path, data] of store.entries()) {
            if (!path.startsWith(`${name}/`) || path.slice(name.length + 1).includes('/')) continue;
            const fv = data[field];
            const match = op === 'array-contains' ? (Array.isArray(fv) && fv.includes(value)) : fv === value;
            if (match) docs.push({ id: path.split('/').pop(), data: () => structuredClone(data) });
          }
          return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
        },
      }),
    }),
    runTransaction: async (fn) => fn({
      get: async (r) => snap(r.path),
      set: (r, data) => store.set(r.path, structuredClone(data)),
      update: (r, patch) => { const d = store.get(r.path); if (d === undefined) throw new Error('missing'); applyDotPathUpdate(d, patch); },
      delete: (r) => store.delete(r.path),
    }),
  };
}
function mockRes() {
  return {
    statusCode: null, body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
    end() { return this; },
    setHeader() {},
  };
}
const req = (method, body = {}) => ({ method, body, headers: {} });

// ==================== FLAG GATE (byte-identical off) ====================

describe('slot-* endpoints — flag gate + method guard', () => {
  it('404s every endpoint when LEAGUE_LIVE_DRAFT is off (defense-in-depth)', async () => {
    h.flag = false;
    const cases = [
      [claimHandler, req('POST', { slotId: 'wed-1900' })],
      [releaseHandler, req('POST', { groupId: 'lds_wed-1900_2026-07-08' })],
      [scheduleHandler, req('GET')],
      [pickHandler, req('POST', { groupId: 'lds_wed-1900_2026-07-08', symbol: 'NVDA' })],
    ];
    for (const [handler, r] of cases) {
      const res = mockRes();
      await handler(r, res);
      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('live_draft_disabled');
    }
  });

  it('405s the wrong method even while the flag is on', async () => {
    const res1 = mockRes();
    await claimHandler(req('GET'), res1); // claim is POST-only
    expect(res1.statusCode).toBe(405);

    const res2 = mockRes();
    await scheduleHandler(req('POST'), res2); // schedule is GET-only
    expect(res2.statusCode).toBe(405);
  });

  it('401s when unauthenticated (flag on, method ok)', async () => {
    h.user = null;
    const res = mockRes();
    await claimHandler(req('POST', { slotId: 'wed-1900' }), res);
    expect(res.statusCode).toBe(401);
  });
});

// ==================== HAPPY PATH (flag on, real service) ====================

describe('slot-* endpoints — claim → schedule → release', () => {
  it('claims a seat (creating the group), then a second claim joins it', async () => {
    const res1 = mockRes();
    await claimHandler(req('POST', { slotId: 'wed-1900', displayName: 'Ada' }), res1);
    expect(res1.statusCode).toBe(200);
    expect(res1.body).toMatchObject({ created: true, humanCount: 1 });
    expect(typeof res1.body.groupId).toBe('string');
    expect(typeof res1.body.scheduledDraftAt).toBe('string');

    h.user = { uid: 'u2', name: 'Bo' };
    const res2 = mockRes();
    await claimHandler(req('POST', { slotId: 'wed-1900', displayName: 'Bo' }), res2);
    expect(res2.statusCode).toBe(200);
    expect(res2.body).toMatchObject({ created: false, joined: true, humanCount: 2 });
    expect(res2.body.groupId).toBe(res1.body.groupId); // same occurrence
  });

  it('NAMES: a seat never stores half the player\'s e-mail nor an address; an ordinary name is stored as sent', async () => {
    // The app sends the profile's name (LiveDraftPicker.jsx); the token adds the e-mail. In the first hour after an
    // e-mail sign-up the token holds no name, so "sent" is all there is.
    const email = 'ada.half@example.com';
    const cases = [
      ['a half', { name: 'ada.half', email }, 'ada.half', 'Player'],
      ['a half, first hour', { email }, 'Ada.Half', 'Player'],
      ['a whole address', { email }, email, 'Player'],
      ['someone else\'s address', { email }, 'bo@else.org', 'Player'],
      ['nothing sent, the token\'s name is a half', { name: 'ada.half', email }, undefined, 'Player'],
      ['no name anywhere', { email }, undefined, 'Player'],
      ['the player\'s own account id', { email }, 'u1', 'Player'],
      ['an ordinary name', { name: 'Ada L', email }, 'Ada L', 'Ada L'],
      ['the sent name counts, not the token\'s', { name: 'Ada at sign-up', email }, 'Ada L', 'Ada L'],
      ['an ordinary name, first hour', { email }, ' Ada L ', 'Ada L'],
      ['nothing sent, the token\'s ordinary name', { name: 'Ada L', email }, undefined, 'Ada L'],
    ];
    const stored = [];
    for (const [what, token, displayName] of cases) {
      h.db = makeDb();
      h.user = { uid: 'u1', ...token };
      const res = mockRes();
      await claimHandler(req('POST', { slotId: 'wed-1900', displayName }), res);
      expect(res.statusCode, what).toBe(200);
      const seats = h.db._store.get(`tournamentGroups/${res.body.groupId}`).seatNames;
      // What a rival is answered: the week's list, asked by another account.
      h.user = { uid: 'u2', name: 'Bo', email: 'bo@example.com' };
      const list = mockRes();
      await scheduleHandler(req('GET'), list);
      const shown = list.body.slots.find((s) => s.slotId === 'wed-1900').seats;
      expect(shown, what).toEqual([{ odUserId: 'u1', name: seats.u1 }]);
      stored.push([what, seats.u1]);
    }
    expect(stored).toEqual(cases.map(([what, , , expected]) => [what, expected]));
  });

  it('LENGTH: a seat stores at most 80 characters of a name, and the e-mail rule reads the name as it is stored', async () => {
    const email = 'ada.half@example.com';
    const letters = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 26))).join('');
    const cases = [
      ['5,000 characters', letters(5000), undefined, letters(80)],
      ['81 characters', letters(81), undefined, letters(80)],
      ['80 characters', letters(80), undefined, letters(80)],
      ['once cut, half the player\'s e-mail', `ada.half${' '.repeat(72)}z`, undefined, 'Player'],
      ['an address after the 80th character', `${letters(80)} ${email}`, undefined, letters(80)],
      ['an emoji at the 80th place', letters(79) + String.fromCodePoint(0x1F600), undefined, letters(79)],
      ['nothing sent, the token\'s name has 5,000', undefined, letters(5000), letters(80)],
      ['nothing sent, the token\'s name once cut is the half', undefined, `ada.half${' '.repeat(72)}z`, 'Player'],
    ];
    const stored = [];
    for (const [what, displayName, name] of cases) {
      h.db = makeDb();
      h.user = { uid: 'u1', email, name };
      const res = mockRes();
      await claimHandler(req('POST', { slotId: 'wed-1900', displayName }), res);
      expect(res.statusCode, what).toBe(200);
      stored.push([what, h.db._store.get(`tournamentGroups/${res.body.groupId}`).seatNames]);
    }
    expect(stored).toEqual(cases.map(([what, , , u1]) => [what, { u1 }]));
  });

  it('rejects an unknown slot id with 400', async () => {
    const res = mockRes();
    await claimHandler(req('POST', { slotId: 'nope' }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('unknown_slot');
  });

  // ── N1 mitigation: the disabled slot, end to end through the endpoints ──
  it('rejects a DISABLED slot with 409 slot_disabled, and an UNKNOWN slot with 400 — two distinct refusals', async () => {
    const disabled = mockRes();
    await claimHandler(req('POST', { slotId: 'mon-0845' }), disabled);
    expect(disabled.statusCode).toBe(409);
    expect(disabled.body.error).toBe('slot_disabled');

    // The contrast is asserted across TWO calls, not as a `.not.toBe` on the
    // first: after `toBe('slot_disabled')` passes, "not unknown_slot" is implied
    // and could never fail on its own. Comparing the two responses can.
    const unknown = mockRes();
    await claimHandler(req('POST', { slotId: 'totally-not-a-slot' }), unknown);
    expect(unknown.statusCode).toBe(400);
    expect(unknown.body.error).toBe('unknown_slot');
    expect(disabled.statusCode).not.toBe(unknown.statusCode);

    // and nothing was created for the disabled slot
    expect(h.db._store.has('tournamentGroups/lds_mon-0845_2026-07-13')).toBe(false);
  });

  it('schedule still LISTS the disabled slot, marked enabled:false', async () => {
    const res = mockRes();
    await scheduleHandler(req('GET'), res);
    expect(res.statusCode).toBe(200);
    const mon = res.body.slots.find((s) => s.slotId === 'mon-0845');
    expect(mon).toBeDefined();          // reported, not omitted
    expect(mon.enabled).toBe(false);
    const wed = res.body.slots.find((s) => s.slotId === 'wed-1900');
    expect(wed.enabled).toBe(true);
  });

  it('schedule returns the week’s slots with counts', async () => {
    await claimHandler(req('POST', { slotId: 'wed-1900', displayName: 'Ada' }), mockRes());
    const res = mockRes();
    await scheduleHandler(req('GET'), res);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.slots)).toBe(true);
    const wed = res.body.slots.find((s) => s.slotId === 'wed-1900');
    expect(wed.humanCount).toBe(1);
    expect(wed.seats).toEqual([{ odUserId: 'u1', name: 'Ada' }]);
  });

  it('release frees the seat and (last human) deletes the group', async () => {
    const claimRes = mockRes();
    await claimHandler(req('POST', { slotId: 'wed-1900' }), claimRes);
    const { groupId } = claimRes.body;

    const relRes = mockRes();
    await releaseHandler(req('POST', { groupId }), relRes);
    expect(relRes.statusCode).toBe(200);
    expect(relRes.body).toMatchObject({ released: true, deleted: true, humanCount: 0 });
    expect(h.db._store.has(`tournamentGroups/${groupId}`)).toBe(false);
  });

  it('rejects a malformed groupId on release with 400', async () => {
    const res = mockRes();
    await releaseHandler(req('POST', { groupId: 'bad/slashes' }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('bad_group');
  });
});
