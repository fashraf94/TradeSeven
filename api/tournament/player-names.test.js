// api/tournament/player-names.test.js
//
// Pilot audit, item A: GET /api/tournament/player-names hands out names, to signed-in players, and nothing else.
//
// The profiles are made up, in the shape src/firebase/authService.js writes. The route, the League's name chain and the
// id check are real; the database, the token check and the shared middleware are stood in for.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const state = vi.hoisted(() => ({}));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: (_req, _res, options) => { state.middleware.push(options); return state.middlewareHandles; } }));
vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async (_req, res) => {
    if (state.uid) return { uid: state.uid };
    res.status(401).json({ error: 'Authentication required' });
    return null;
  },
}));
vi.mock('../_utils/firebaseAdmin.js', () => ({
  getFirebaseAdmin: () => ({
    collection: (name) => ({
      doc: (id) => ({
        get: async () => {
          state.reads.push(`${name}/${id}`);
          if (state.unreadable.has(id)) throw new Error('made-up outage');
          const data = state.users[id];
          return { exists: data !== undefined, data: () => data };
        },
      }),
    }),
  }),
}));

import handler, { resetPlayerNamesRateLimit, PLAYER_NAMES_USER_RATE_LIMIT, PLAYER_NAMES_IP_RATE_LIMIT } from './player-names.js';
import { PLAYER_NAMES_MAX_IDS } from '../../src/constants/leagueTournament.js';

const profile = (email, displayName, username = displayName) => ({
  _v: 1, auth: { uid: 'x', email, createdAt: '2026-12-01', lastLoginAt: '2026-12-02' },
  profile: { username, displayName, avatarUrl: null, bio: 'a made-up line' }, stats: { xp: 700 }, archived: false,
});
const ask = async (ids, { method = 'GET', query = { ids } } = {}) => {
  const res = {
    code: null, body: null, headers: {},
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; },
  };
  await handler({ method, query, headers: {} }, res);
  return res;
};
const namesOf = async (ids) => (await ask(ids)).body.names;

beforeEach(() => {
  Object.assign(state, {
    uid: 'ada', middlewareHandles: false, middleware: [], reads: [], unreadable: new Set(),
    users: { ada: profile('ada.l@example.com', 'Ada L'), ben: profile('ben@example.com', '', 'big ben'), old: { username: 'Old Timer', email: 'ot@example.com' } },
  });
  resetPlayerNamesRateLimit();
  for (const m of ['warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('the answer', () => {
  it('P1 names, by id: the display name, else the user name, else an old profile’s top-level name', async () => {
    const res = await ask('ada,ben,old');
    expect(res.code).toBe(200);
    expect(res.body).toEqual({ names: { ada: 'Ada L', ben: 'big ben', old: 'Old Timer' } });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('P2 nothing else of a profile leaves the server', async () => {
    const text = JSON.stringify((await ask('ada,ben,old')).body);
    expect(text).not.toMatch(/@|example|made-up|xp|2026/);
  });

  it('P3 no profile, or no usable name in it: "Player", never the id', async () => {
    state.users.blank = profile('blank@example.com', '  ', null);
    state.users.idLike = profile('q@example.com', 'A'.repeat(28));
    expect(await namesOf('nobody,blank,idLike')).toEqual({ nobody: 'Player', blank: 'Player', idLike: 'Player' });
  });

  it('P4 a CPU seat and an odd id are never looked up, and do not spoil the others’ answer; an id asked twice is read once', async () => {
    expect(await namesOf('cpu-3,a/b,ada,ada')).toEqual({ 'cpu-3': 'Player', 'a/b': 'Player', ada: 'Ada L' });
    expect(state.reads).toEqual(['users/ada']);
  });

  it('P5 a profile that cannot be read is left out, and the others are answered', async () => {
    state.unreadable.add('ben');
    const res = await ask('ada,ben');
    expect(res.code).toBe(200);
    expect(res.body).toEqual({ names: { ada: 'Ada L' } });
  });

  it('P6 none can be read: a failure that says nothing of the cause', async () => {
    state.unreadable = new Set(['ada', 'ben']);
    const res = await ask('ada,ben');
    expect(res.code).toBe(500);
    expect(res.body).toEqual({ error: 'Could not read the names.' });
  });
});

describe('a name that is half an e-mail stays private', () => {
  it.each([
    ['the part before the @', profile('jo.smith84@example.com', 'jo.smith84')],
    ['in other letters, or with blanks around it', profile('Jo.Smith84@example.com', ' JO.smith84 ')],
    ['kept as the user name only', profile('jo.smith84@example.com', null, 'jo.smith84')],
    ['an old profile, e-mail and name at the top level', { username: 'jo.smith84', email: 'jo.smith84@example.com' }],
    ['the whole address', profile('jo.smith84@example.com', 'jo.smith84@example.com')],
    ['another address', profile('jo.smith84@example.com', 'jo@work.example.org')],
  ])('P7 %s: "Player"', async (_what, doc) => {
    state.users.jo = doc;
    expect(await namesOf('jo')).toEqual({ jo: 'Player' });
  });

  it('P8 a chosen name is shown, also when it holds a piece of the address or an @', async () => {
    state.users.jo = profile('jo.smith84@example.com', 'Jo Smith');
    state.users.jay = profile('jay@example.com', 'jay the bull');
    state.users.kim = profile('kim@example.com', 'kim @ home');
    expect(await namesOf('jo,jay,kim')).toEqual({ jo: 'Jo Smith', jay: 'jay the bull', kim: 'kim @ home' });
  });

  it('P9 and nothing stored is touched: the route only reads', async () => {
    state.users.jo = Object.freeze({ ...profile('jo@example.com', 'jo') });
    await ask('jo');
    expect(state.users.jo.profile.displayName).toBe('jo');
    expect(state.reads).toEqual(['users/jo']);
  });
});

describe('who may ask, and how much', () => {
  it('P10 a visitor is refused before anything is read', async () => {
    state.uid = null;
    expect((await ask('ada')).code).toBe(401);
    expect(state.reads).toEqual([]);
  });

  it('P11 only a GET', async () => {
    expect((await ask('ada', { method: 'POST' })).code).toBe(405);
    expect(state.reads).toEqual([]);
  });

  it('P12 no ids, or more than the limit: refused, nothing read; exactly the limit is answered', async () => {
    const many = (n) => Array.from({ length: n }, (_, i) => `p${i}`).join(',');
    for (const ids of [undefined, '', ' , ,', many(PLAYER_NAMES_MAX_IDS + 1)]) {
      expect((await ask(ids)).code, String(ids).slice(0, 20)).toBe(400);
    }
    expect(state.reads).toEqual([]);
    expect(Object.keys(await namesOf(many(PLAYER_NAMES_MAX_IDS)))).toHaveLength(PLAYER_NAMES_MAX_IDS);
  });

  it('P13 a player who asks too often is held back, another player is not, and a minute later it is over', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-12-28T15:00:00Z') });
    for (let i = 0; i < PLAYER_NAMES_USER_RATE_LIMIT.limit; i += 1) expect((await ask('ada')).code).toBe(200);
    const before = state.reads.length;
    expect((await ask('ada')).code).toBe(429);
    expect(state.reads).toHaveLength(before);
    state.uid = 'ben';
    expect((await ask('ada')).code).toBe(200);
    state.uid = 'ada';
    vi.setSystemTime(Date.now() + PLAYER_NAMES_USER_RATE_LIMIT.windowMs - 1);
    for (let i = 0; i < PLAYER_NAMES_USER_RATE_LIMIT.limit; i += 1) expect((await ask('ada')).code).toBe(429);
    vi.setSystemTime(Date.now() + 1);                     // the refused ones do not count: the minute is over all the same
    expect((await ask('ada')).code).toBe(200);
  });

  it('P14 the shared checks come first, with the per-address limit, and their own answer ends it', async () => {
    await ask('ada');
    expect(state.middleware).toEqual([{ rateLimit: { ...PLAYER_NAMES_IP_RATE_LIMIT } }]);
    state.middlewareHandles = true;
    state.reads = [];
    expect((await ask('ada')).code).toBe(null);
    expect(state.reads).toEqual([]);
  });
});
