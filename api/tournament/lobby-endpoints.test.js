// api/tournament/lobby-endpoints.test.js
//
// P10b — the authed, flag-gated lobby-* endpoints, end to end over the REAL
// P10a service against an in-memory Firestore (the proven tournamentLobbyService
// harness). Covers: the flag gate (refuses when off), auth, the method guard,
// quick-play solo formation, the join/matchmake fill-the-4th-seat formation
// trigger, join-code resolution (and honest no-match), "Start now" ownership,
// and the universe_unavailable -> 503 mapping (S5).
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL import of the
// endpoint modules is the runtime guard for their api/ -> src/ import surface
// (lobbyEndpoint.js -> src/config/featureFlags.js; tournamentLobbyService.js ->
// src/constants/leagueTournament.js + tournamentCpu.js). Only the admin/auth
// boundary and the (zero-import) flag are mocked; the service graph is real.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const h = vi.hoisted(() => ({ flag: true, nextArc: false, perGame: false, db: null, user: { uid: 'u1', name: 'Ada' } }));

// Build A2 (FD-4): PER_GAME_LOADOUT_ENABLED through a getter, false except in the A2 describe below.
vi.mock('../../src/config/perGameLoadoutFlags.js', () => ({ get PER_GAME_LOADOUT_ENABLED() { return h.perGame; } }));

vi.mock('../../src/config/featureFlags.js', () => ({
  get LEAGUE_LOBBY_ENABLED() { return h.flag; },
  get LEAGUE_NEXT_ARC_ENABLED() { return h.nextArc; },
  // League hide (BB-1): runLobbyEndpoint asks leagueHidden.js, which reads it; off, as shipped.
  LEAGUE_HIDE_ENABLED: false,
  // tournamentLobbyService now reads this flag at round creation (Spec §1.1
  // canonical-open policy); default false = today's behavior (stamp omitted).
  LEAGUE_CANONICAL_OPEN_CAPTURE: false,
}));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => h.db }));
vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async (req, res) => {
    if (h.user) return h.user;
    res.status(401).json({ error: 'Authentication required' });
    return null;
  },
}));

import quickplayHandler from './lobby-quickplay.js';
import createHandler from './lobby-create.js';
import joinHandler from './lobby-join.js';
import matchmakeHandler from './lobby-matchmake.js';
import formHandler from './lobby-form.js';
import trainingHandler from './lobby-quickplay-training.js';
import { createLobby, joinLobby } from '../_utils/tournamentLobbyService.js';
import { LOBBY_STATUS, LOBBY_MODE, GROUP_STATUS, GROUP_SIZE } from '../../src/constants/leagueTournament.js';

// ==================== IN-MEMORY FIRESTORE (the lobby-service harness) ====================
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
  let autoSeq = 0;
  function makeDocRef(path) {
    return {
      path,
      id: path.split('/').pop(),
      get: async () => {
        const data = store.get(path);
        return { exists: data !== undefined, id: path.split('/').pop(), data: () => structuredClone(data) };
      },
      set: async (data) => { store.set(path, structuredClone(data)); },
      update: async (updates) => {
        const data = store.get(path);
        if (data === undefined) throw new Error(`update on missing doc ${path}`);
        applyDotPathUpdate(data, updates);
      },
      collection: (sub) => makeCollection(`${path}/${sub}`),
    };
  }
  function topLevelDocs(prefix) {
    const docs = [];
    for (const [path, data] of store.entries()) {
      if (!path.startsWith(`${prefix}/`)) continue;
      const rel = path.slice(prefix.length + 1);
      if (rel.includes('/')) continue;
      docs.push({ id: rel, data: () => structuredClone(data) });
    }
    return docs;
  }
  function snapshotOf(docs) {
    return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
  }
  function makeCollection(prefix) {
    // op-aware match — '==' equality and 'array-contains' (the member-scoped
    // group query: findActiveTrainingPodForUser / subscribeMyGroup share it).
    const matchOp = (cell, op, value) => (
      op === 'array-contains' ? (Array.isArray(cell) && cell.includes(value)) : cell === value
    );
    const filtered = (field, op, value) => topLevelDocs(prefix).filter(d => matchOp(d.data()[field], op, value));
    return {
      doc: (id) => makeDocRef(`${prefix}/${id ?? `auto-${++autoSeq}`}`),
      where: (field, op, value) => ({
        get: async () => snapshotOf(filtered(field, op, value)),
        limit: (n) => ({ get: async () => snapshotOf(filtered(field, op, value).slice(0, n)) }),
        select: () => ({ get: async () => snapshotOf(filtered(field, op, value)) }),
      }),
      get: async () => snapshotOf(topLevelDocs(prefix)),
    };
  }
  const db = {
    collection: (name) => makeCollection(name),
    runTransaction: async (fn) => fn({
      get: async (ref) => ref.get(),
      getAll: async (...refs) => Promise.all(refs.map(r => r.get())),
      set: (ref, data) => { store.set(ref.path, structuredClone(data)); },
      update: (ref, updates) => {
        const data = store.get(ref.path);
        if (data === undefined) throw new Error(`tx.update on missing doc ${ref.path}`);
        applyDotPathUpdate(data, updates);
      },
    }),
  };
  return { db, store };
}
const STOCKS = Array.from({ length: 40 }, (_, i) => ({ symbol: `SYM${i}` }));
const NOW = new Date('2026-06-10T15:00:00.000Z');
// A ranked agent for u1 (Slice 5b-i): the training quick-play `no_agent` guard
// now requires one — a training pod clones the player's RANKED agent — so the
// happy-path formation tests seed it. Deliberately NO `archetype` field, so the
// 'analyst' expectation below still exercises resolveHumanArchetype's DEFAULT
// (agent present → past no_agent, but no archetype → falls back to 'analyst').
const RANKED_AGENT_U1 = { 'agents/agent-u1': { ownerId: 'u1', isTrainingClone: false } };
function withRankings(initial = {}) {
  return makeDb({ 'indexIntelligence/stockRankings': { stocks: STOCKS }, ...initial });
}
function makeReqRes(body = {}, { method = 'POST', query = {} } = {}) {
  const req = { method, headers: {}, body, query };
  const res = { statusCode: null, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (p) => { res.body = p; return res; };
  return { req, res };
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  h.flag = true;
  h.nextArc = false;
  h.perGame = false;
  h.user = { uid: 'u1', name: 'Ada' };
  h.db = null;
});
afterEach(() => vi.restoreAllMocks());

// ==================== THE GATE (flag / auth / method) ====================
describe('the wrapper gate', () => {
  it('refuses EVERY lobby endpoint with 404 lobby_disabled while the flag is off', async () => {
    h.flag = false;
    h.db = withRankings().db;
    for (const handler of [quickplayHandler, createHandler, joinHandler, matchmakeHandler, formHandler, trainingHandler]) {
      const { req, res } = makeReqRes({ lobbyId: 'x' });
      await handler(req, res);
      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('lobby_disabled');
    }
  });

  it('refuses without auth (401) and on a non-POST method (405)', async () => {
    h.db = withRankings().db;
    h.user = null;
    const noAuth = makeReqRes();
    await quickplayHandler(noAuth.req, noAuth.res);
    expect(noAuth.res.statusCode).toBe(401);

    h.user = { uid: 'u1', name: 'Ada' };
    const wrongMethod = makeReqRes({}, { method: 'GET' });
    await quickplayHandler(wrongMethod.req, wrongMethod.res);
    expect(wrongMethod.res.statusCode).toBe(405);
  });
});

// ==================== QUICK PLAY (solo formation) ====================
describe('lobby-quickplay', () => {
  it('forms a solo CPU-padded base-layer group, production (no isDev)', async () => {
    const { db, store } = withRankings();
    h.db = db;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await quickplayHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.groupId).toBe(res.body.lobbyId);
    expect(res.body.cpuNs).toEqual([1, 2, 3]);

    const group = store.get(`tournamentGroups/${res.body.groupId}`);
    expect(group.status).toBe(GROUP_STATUS.FORMING);
    expect(group.players).toHaveLength(GROUP_SIZE);
    expect(group.players[0].odUserId).toBe('u1');
    expect(group).not.toHaveProperty('isDev'); // production scope
    expect(store.get(`tournamentLobby/${res.body.lobbyId}`).status).toBe(LOBBY_STATUS.FORMED);
  });

  it('maps a below-floor universe to an HONEST 503 (never a 500)', async () => {
    h.db = makeDb({ 'indexIntelligence/stockRankings': { stocks: STOCKS.slice(0, 5) } }).db;
    const { req, res } = makeReqRes();
    await quickplayHandler(req, res);
    expect(res.statusCode).toBe(503);
    expect(res.body.error).toBe('universe_unavailable');
  });
});

// ==================== QUICK PLAY — TRAINING (Slice 3.1, gated dark) ====================
describe('lobby-quickplay-training (Slice 3.1 — gated, no CTA)', () => {
  it('is DARK by default: 404 training_disabled while the Next-Arc flag is off and no dev param', async () => {
    h.db = withRankings().db; // LEAGUE_LOBBY_ENABLED on, nextArc off, no query
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('training_disabled');
  });

  it('on-demand forms a no-stakes TRAINING pod into the live DRAFTING state (Training Slice 2)', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.groupId).toBe(res.body.lobbyId);
    expect(res.body.cpuNs).toEqual([1, 2, 3]); // 1 human + 3 CPU — the reused padding
    // Training Slice 2 (sanctioned return-contract change): the tap forms the
    // pod into the INTERACTIVE draft (DRAFTING) — the client navigates into the
    // live snake draft — NOT a synchronously-resolved AWAITING_OPEN pod. The
    // five-day clock anchors at the transition-only completion handoff, not here.
    expect(res.body.status).toBe(GROUP_STATUS.DRAFTING);
    expect(res.body.humanArchetype).toBe('analyst'); // agent present but no archetype → resolveHumanArchetype default
    const group = store.get(`tournamentGroups/${res.body.groupId}`);
    expect(group.isTraining).toBe(true);
    expect(group.status).toBe(GROUP_STATUS.DRAFTING);
    expect(group).not.toHaveProperty('startAnchor'); // not stamped until completion
    expect(group.players.every(p => p.picks.length === 0)).toBe(true); // not resolved at tap
    expect(group.baseLayerWeek).toBeTruthy();
    expect(group).not.toHaveProperty('isDev'); // production scope, like ranked
    // The live-draft state rides the draft/state sibling doc (client-readable).
    const draft = store.get(`tournamentGroups/${res.body.groupId}/draft/state`);
    expect(draft.status).toBe('drafting');
    expect(draft.snakeOrder).toHaveLength(12); // generateSnakeOrder(4, 3)
    expect(draft.currentPickIndex).toBe(0); // u1 is seat 0 — human picks first, no CPU run-up
    expect(draft.pool.length).toBeGreaterThan(0);
  });

  it('the dev-invoke preview param ?nextArc=1 forms the pod while the flag stays OFF (the preview smoke handle)', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db; // nextArc flag stays false
    const { req, res } = makeReqRes({ displayName: 'Ada' }, { query: { nextArc: '1' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(store.get(`tournamentGroups/${res.body.groupId}`).isTraining).toBe(true);
  });

  it('the live ranked lobby-quickplay still never stamps isTraining (the omission idiom is preserved)', async () => {
    const { db, store } = withRankings();
    h.db = db;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await quickplayHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(store.get(`tournamentGroups/${res.body.groupId}`)).not.toHaveProperty('isTraining');
  });

  // ── Slice 5b-i — the entry fail-safes (the C2 + R1 server guards; R3). Both
  //    sit BEFORE formTrainingDraft, so a blocked call forms nothing. ──────────
  it('no_agent (409): a player with no ranked agent is BLOCKED and no pod is formed', async () => {
    const { db, store } = withRankings(); // NO agent seeded for u1
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBe('no_agent');
    // formTrainingDraft never ran → neither a lobby nor a group was created.
    expect([...store.keys()].some(k => k.startsWith('tournamentLobby/'))).toBe(false);
    expect([...store.keys()].some(k => k.startsWith('tournamentGroups/'))).toBe(false);
  });

  it('already_active (409): an in-flight training pod BLOCKS a second, points at it, and forms nothing (R1)', async () => {
    const existingPod = {
      'tournamentGroups/pod-1': {
        isTraining: true, status: GROUP_STATUS.BATTLE, groupMembers: ['u1'],
        players: [], updatedAt: '2026-06-10T12:00:00.000Z',
      },
    };
    const { db, store } = withRankings({ ...RANKED_AGENT_U1, ...existingPod }); // agent present → past no_agent
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBe('already_active');
    expect(res.body.groupId).toBe('pod-1'); // the client re-enters this pod
    // No NEW pod formed: the only group is the pre-existing one; no lobby opened.
    expect([...store.keys()].filter(k => k.startsWith('tournamentGroups/'))).toEqual(['tournamentGroups/pod-1']);
    expect([...store.keys()].some(k => k.startsWith('tournamentLobby/'))).toBe(false);
  });
});

// ==================== QUICK PLAY — TRAINING — LOADOUT CHOOSER (Slice 5b-ii) ====================
describe('lobby-quickplay-training — loadout chooser (Slice 5b-ii)', () => {
  const COMMITTED_WL_U1 = {
    'watchlists/wl-u1': { userId: 'u1', status: 'committed', name: 'Momentum Names', tickers: ['SYM1', 'SYM2'] },
  };

  it('persists a valid override (archetype + owned committed watchlist) as the group carrier, name SERVER-derived', async () => {
    const { db, store } = withRankings({ ...RANKED_AGENT_U1, ...COMMITTED_WL_U1 });
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'guardian', equippedWatchlistId: 'wl-u1' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    const group = store.get(`tournamentGroups/${res.body.groupId}`);
    expect(group.loadoutSpecByUser).toEqual({
      u1: { archetype: 'guardian', equippedWatchlistId: 'wl-u1', equippedWatchlistName: 'Momentum Names' },
    });
  });

  it('persists an archetype-only override with a NULL watchlist ("no watchlist" is valid)', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'degen' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    const group = store.get(`tournamentGroups/${res.body.groupId}`);
    expect(group.loadoutSpecByUser).toEqual({
      u1: { archetype: 'degen', equippedWatchlistId: null, equippedWatchlistName: null },
    });
  });

  it('the fast-start path (no spec) writes NO carrier — the doc stays clean, clone pure-inherits', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(store.get(`tournamentGroups/${res.body.groupId}`)).not.toHaveProperty('loadoutSpecByUser');
  });

  it('REJECTS a bad archetype (400) and forms nothing', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'wizard' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('invalid_loadout_spec');
    expect([...store.keys()].some(k => k.startsWith('tournamentGroups/'))).toBe(false);
    expect([...store.keys()].some(k => k.startsWith('tournamentLobby/'))).toBe(false);
  });

  it('REJECTS a deferred Tier-2 key (equippedTraits) — the subcollection-hazard guard (400)', async () => {
    const { db } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'analyst', equippedTraits: ['x'] } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('invalid_loadout_spec');
  });

  it('REJECTS a watchlist NOT owned by the caller (400) and forms nothing', async () => {
    const otherWl = { 'watchlists/wl-other': { userId: 'someone-else', status: 'committed', name: 'Theirs' } };
    const { db, store } = withRankings({ ...RANKED_AGENT_U1, ...otherWl });
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'analyst', equippedWatchlistId: 'wl-other' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('invalid_loadout_spec');
    expect([...store.keys()].some(k => k.startsWith('tournamentGroups/'))).toBe(false);
  });

  it('REJECTS an uncommitted (draft) watchlist the caller owns (400)', async () => {
    const draftWl = { 'watchlists/wl-draft': { userId: 'u1', status: 'draft', name: 'WIP' } };
    const { db } = withRankings({ ...RANKED_AGENT_U1, ...draftWl });
    h.db = db;
    h.nextArc = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'analyst', equippedWatchlistId: 'wl-draft' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('invalid_loadout_spec');
  });
});

// ==================== Build A2 (FD-4): the chooser's override is gone ====================
describe('lobby-quickplay-training — A2, PER_GAME_LOADOUT_ENABLED on: the pod wears the League loadout', () => {
  it('a valid loadoutSpec is ignored: the pod forms with no carrier, so the clone pure-inherits the League loadout', async () => {
    const { db, store } = withRankings({
      ...RANKED_AGENT_U1,
      'watchlists/wl-u1': { userId: 'u1', status: 'committed', name: 'Momentum Names', tickers: ['SYM1'] },
    });
    h.db = db;
    h.nextArc = true;
    h.perGame = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'guardian', equippedWatchlistId: 'wl-u1' } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(store.get(`tournamentGroups/${res.body.groupId}`)).not.toHaveProperty('loadoutSpecByUser');
  });

  it('an invalid loadoutSpec (an old client) is ignored too, not refused: the pod still forms', async () => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    h.perGame = true;
    const { req, res } = makeReqRes({ loadoutSpec: { archetype: 'wizard', equippedTraits: ['x'] } });
    await trainingHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(store.get(`tournamentGroups/${res.body.groupId}`)).not.toHaveProperty('loadoutSpecByUser');
  });
});

// ==================== CREATE ====================
describe('lobby-create', () => {
  it('opens a PRIVATE lobby with a shareable join code (default), no forming', async () => {
    const { db } = withRankings();
    h.db = db;
    const { req, res } = makeReqRes({ displayName: 'Ada' });
    await createHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.lobby.mode).toBe(LOBBY_MODE.PRIVATE);
    expect(res.body.lobby.status).toBe(LOBBY_STATUS.OPEN);
    expect(res.body.lobby.joinCode).toMatch(/^[A-Z2-9]{6}$/);
  });
});

// ==================== THE NAME A LOBBY STORES ====================
describe('NAMES — no lobby door stores half the player\'s e-mail nor an address', () => {
  const email = 'ada.half@example.com';
  /** The name each door stored for u1, wherever it stored it. */
  const storedBy = async (door, body, token) => {
    const { db, store } = withRankings(RANKED_AGENT_U1);
    h.db = db;
    h.nextArc = true;
    h.user = { uid: 'u1', email, ...token };
    if (door === joinHandler) body = { ...body, lobbyId: (await createLobby(db, { createdBy: 'host', mode: LOBBY_MODE.MATCHMAKING, now: NOW })).id };
    const { req, res } = makeReqRes(body);
    await door(req, res);
    expect(res.statusCode).toBe(200);
    const lobbies = [...store].filter(([path, doc]) => path.startsWith('tournamentLobby/') && Array.isArray(doc.members));
    expect(lobbies).toHaveLength(1);
    // The pod a lobby formed holds no copy of the name; anything of the e-mail anywhere else is part of the answer.
    const elsewhere = [...store].filter(([path, doc]) => path !== lobbies[0][0] && /ada\.half/i.test(JSON.stringify(doc))).map(([path]) => path);
    return [lobbies[0][1].members.find((m) => m.odUserId === 'u1').displayName, ...elsewhere].join(' + ');
  };
  const DOORS = { quickplay: quickplayHandler, training: trainingHandler, create: createHandler, join: joinHandler, matchmake: matchmakeHandler };

  it.each(Object.keys(DOORS))('%s: a half and a whole address are stored as "Player", an ordinary name as sent', async (door) => {
    const stored = [];
    for (const displayName of ['ada.half', email, 'Ada L', undefined]) stored.push(await storedBy(DOORS[door], { displayName }, {}));
    stored.push(await storedBy(DOORS[door], {}, { name: 'ada.half' }), await storedBy(DOORS[door], {}, { name: 'Ada L' }));
    expect(stored).toEqual(['Player', 'Player', 'Ada L', 'Player', 'Player', 'Ada L']);
  });

  it.each(Object.keys(DOORS))('%s: a long name is cut before the e-mail rule reads it, and never through an emoji', async (door) => {
    const stored = [];
    for (const displayName of [`ada.half${' '.repeat(72)}z`, 'x'.repeat(79) + String.fromCodePoint(0x1F600), 'x'.repeat(5000)]) {
      stored.push(await storedBy(DOORS[door], { displayName }, {}));
    }
    expect(stored).toEqual(['Player', 'x'.repeat(79), 'x'.repeat(80)]);
  });
});

// ==================== JOIN (by id, by code, and the fill-4th-seat form) ====================
describe('lobby-join', () => {
  it('joins an open lobby by id and stays waiting (no form before 4)', async () => {
    const { db } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'host', mode: LOBBY_MODE.MATCHMAKING, now: NOW });
    const { req, res } = makeReqRes({ lobbyId: seed.id });
    await joinHandler(req, res); // u1 joins
    expect(res.statusCode).toBe(200);
    expect(res.body.joined).toBe(true);
    expect(res.body.full).toBe(false);
    expect(res.body.formed).toBeNull();
  });

  it('FORMS synchronously when the join seats the 4th human (no cron)', async () => {
    const { db, store } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'h1', mode: LOBBY_MODE.MATCHMAKING, now: NOW });
    await joinLobby(db, seed.id, { odUserId: 'h2', now: NOW });
    await joinLobby(db, seed.id, { odUserId: 'h3', now: NOW });
    const { req, res } = makeReqRes({ lobbyId: seed.id }); // u1 is the 4th
    await joinHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.full).toBe(true);
    expect(res.body.formed.groupId).toBe(seed.id);
    const group = store.get(`tournamentGroups/${seed.id}`);
    expect(group.players.map(p => p.odUserId)).toEqual(['h1', 'h2', 'h3', 'u1']);
    expect(group.players.some(p => p.isCpu)).toBe(false);
  });

  it('resolves a typed join code, and 404s an unknown one (honest no-match)', async () => {
    const { db } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'host', mode: LOBBY_MODE.PRIVATE, now: NOW });
    const ok = makeReqRes({ joinCode: seed.doc.joinCode.toLowerCase() });
    await joinHandler(ok.req, ok.res);
    expect(ok.res.statusCode).toBe(200);
    expect(ok.res.body.joined).toBe(true);

    const bad = makeReqRes({ joinCode: 'ZZZZZZ' });
    await joinHandler(bad.req, bad.res);
    expect(bad.res.statusCode).toBe(404);
    expect(bad.res.body.error).toBe('code_not_found');
  });

  it('400s when neither a lobbyId nor a code is supplied', async () => {
    h.db = withRankings().db;
    const { req, res } = makeReqRes({});
    await joinHandler(req, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('missing_target');
  });
});

// ==================== MATCHMAKE ====================
describe('lobby-matchmake', () => {
  it('opens a fresh lobby when none are joinable (created, still waiting)', async () => {
    const { db } = withRankings();
    h.db = db;
    const { req, res } = makeReqRes();
    await matchmakeHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.created).toBe(true);
    expect(res.body.formed).toBeNull();
  });

  it('FORMS when matchmaking seats the 4th human', async () => {
    const { db, store } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'm1', mode: LOBBY_MODE.MATCHMAKING, now: NOW });
    await joinLobby(db, seed.id, { odUserId: 'm2', now: NOW });
    await joinLobby(db, seed.id, { odUserId: 'm3', now: NOW });
    const { req, res } = makeReqRes(); // u1 fills it
    await matchmakeHandler(req, res);
    expect(res.body.full).toBe(true);
    expect(res.body.formed.groupId).toBe(seed.id);
    expect(store.get(`tournamentLobby/${seed.id}`).status).toBe(LOBBY_STATUS.FORMED);
  });
});

// ==================== FORM ("Start now", owner-only) ====================
describe('lobby-form', () => {
  it('only the creator can start it (403 for a non-owner)', async () => {
    const { db } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'owner-x', mode: LOBBY_MODE.PRIVATE, now: NOW });
    h.user = { uid: 'someone-else', name: 'Mallory' };
    const { req, res } = makeReqRes({ lobbyId: seed.id });
    await formHandler(req, res);
    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe('not_lobby_owner');
  });

  it('the creator starts now → a CPU-padded group forms', async () => {
    const { db, store } = withRankings();
    h.db = db;
    const seed = await createLobby(db, { createdBy: 'u1', mode: LOBBY_MODE.PRIVATE, now: NOW });
    const { req, res } = makeReqRes({ lobbyId: seed.id });
    await formHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.groupId).toBe(seed.id);
    expect(res.body.cpuNs).toEqual([1, 2, 3]);
    expect(store.get(`tournamentLobby/${seed.id}`).status).toBe(LOBBY_STATUS.FORMED);
  });

  it('404s a missing lobby', async () => {
    h.db = withRankings().db;
    const { req, res } = makeReqRes({ lobbyId: 'does-not-exist' });
    await formHandler(req, res);
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toBe('lobby_not_found');
  });
});
