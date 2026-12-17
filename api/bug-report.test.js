// api/bug-report.test.js
//
// Open paid routes fix, rows A1 / A1b / A2 (founder-approved 17 Dec 2026).
// The bug report route used to answer anyone: a plain submit started a paid classification, and the
// list, update and classify modes read and changed every player's reports with no sign-in.
// Pinned here:
//   - no sign-in → 401 in every mode, before any store or model work;
//   - a signed-in player can still file a report shaped exactly as the widget sends it (rule 4);
//   - what reaches the store and the paid classifier is bounded by the server;
//   - the server records the verified uid (A1b), whatever the body says;
//   - list, update and classify answer only a uid on the founder list (unset list: nobody).
// The real requireAuth runs: only the Firebase token check beneath it is faked, so dropping the
// sign-in line from the handler fails these rows. No row can spend: the classifier is a fake and
// any outside fetch throws.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const PLAYER_TOKEN = 'player-token-0123456789abcdef';
const FOUNDER_TOKEN = 'founder-token-0123456789abcdef';
const TOKENS = { [PLAYER_TOKEN]: { uid: 'u_player' }, [FOUNDER_TOKEN]: { uid: 'u_founder' } };

const authCalls = { n: 0 };
vi.mock('./_utils/firebaseAdmin.js', () => ({
  getFirebaseAuth: () => ({
    verifyIdToken: async (token) => {
      authCalls.n += 1;
      if (TOKENS[token]) return TOKENS[token];
      throw Object.assign(new Error('bad token'), { code: 'auth/argument-error' });
    },
  }),
}));
// The rate limiter: lets everything through unless a row tells it to refuse (then it answers 429 itself).
const limiter = { refuse: false };
vi.mock('./_utils/security.js', () => ({
  applySecurityMiddleware: (_req, res) => {
    if (!limiter.refuse) return false;
    res.status(429).json({ error: 'Too many requests' });
    return true;
  },
}));

const classifySpy = vi.fn(async () => ({ severity: 'minor', category: 'ui' }));
vi.mock('./_utils/bugReportClassifier.js', () => ({ classifyBugReport: (...a) => classifySpy(...a) }));

// A small in-memory Firestore: the counter transaction, add, get, update and the list query.
const store = { added: [], updates: [], docs: new Map(), listCalls: 0 };
function makeDb() {
  const docRef = (id) => ({
    id,
    get: async () => ({ exists: store.docs.has(id), data: () => store.docs.get(id) }),
    update: async (data) => { store.updates.push({ id, data }); },
  });
  const query = {
    orderBy() { return query; },
    where() { return query; },
    limit() { return query; },
    get: async () => {
      store.listCalls += 1;
      const rows = [...store.docs.entries()].map(([id, data]) => ({ id, data: () => data }));
      return { forEach: (fn) => rows.forEach(fn) };
    },
  };
  return {
    collection: () => ({
      doc: docRef,
      add: async (data) => { store.added.push(data); return { id: `r${store.added.length}` }; },
      orderBy: () => query,
    }),
    runTransaction: async (fn) => fn({ get: async () => ({ exists: false }), set: () => {} }),
  };
}
vi.mock('firebase-admin/app', () => ({ getApps: () => [{}], initializeApp: () => {}, cert: () => ({}) }));
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => makeDb(),
  FieldValue: { serverTimestamp: () => 'SERVER_TS' },
}));

const handler = (await import('./bug-report.js')).default;
const {
  boundedMetadata,
  MAX_USER_AGENT_CHARS,
  MAX_RECENT_ERROR_CHARS,
  MAX_RECENT_ERRORS,
  MAX_METADATA_FIELD_CHARS,
} = await import('./bug-report.js');

function invoke({ method = 'POST', token, body = {}, query = {} } = {}) {
  const req = { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body, query };
  const captured = {};
  const res = {
    status(code) { captured.code = code; return this; },
    json(payload) { captured.body = payload; return this; },
  };
  return Promise.resolve(handler(req, res)).then(() => captured);
}

// The metadata exactly as ClashBotWidget.jsx (submitReport) builds it for a signed-in player.
const WIDGET_METADATA = Object.freeze({
  userId: 'Flash',
  screen: 'battle',
  gameMode: 'casual',
  battleId: 'b_7Hq2',
  battleType: 'agent',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  screenWidth: 1440,
  screenHeight: 900,
  isMobile: false,
  isDesktop: true,
  appVersion: 'beta',
  recentErrors: ['TypeError: x is undefined', 'Network request failed...'],
});

const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  store.added = []; store.updates = []; store.docs = new Map(); store.listCalls = 0;
  store.docs.set('rep1', { ticketNumber: 'CB-0001', userDescription: 'it broke', metadata: {} });
  classifySpy.mockClear();
  authCalls.n = 0;
  limiter.refuse = false;
  vi.stubEnv('MANDATE_FOUNDER_UIDS', 'u_founder');
  // Never real service-account values, whatever the shell holds.
  for (const name of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']) vi.stubEnv(name, '');
  vi.stubGlobal('fetch', vi.fn(async (url) => { throw new Error(`no outside call in tests: ${url}`); }));
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('A1 — submit needs a signed-in player (it starts a paid classification)', () => {
  it('no Authorization header → 401; nothing stored, no classification', async () => {
    const r = await invoke({ body: { userDescription: 'it broke', metadata: WIDGET_METADATA } });
    expect(r.code).toBe(401);
    await flush();
    expect(store.added).toEqual([]);
    expect(classifySpy).not.toHaveBeenCalled();
  });

  it('a token Firebase rejects → 401; nothing stored, no classification', async () => {
    const r = await invoke({ token: 'forged-token-0123456789abcdef', body: { userDescription: 'it broke', metadata: WIDGET_METADATA } });
    expect(r.code).toBe(401);
    await flush();
    expect(store.added).toEqual([]);
    expect(classifySpy).not.toHaveBeenCalled();
  });

  it('the real caller still works: a signed-in player (not a founder) files the widget\'s report unchanged', async () => {
    const r = await invoke({ token: PLAYER_TOKEN, body: { userDescription: 'The chart froze\nafter I deployed', metadata: WIDGET_METADATA } });
    expect(r.code).toBe(201);
    expect(r.body).toEqual({ success: true, reportId: 'r1', ticketNumber: 'CB-0001' });
    expect(store.added).toHaveLength(1);
    const saved = store.added[0];
    expect(saved.userId).toBe('Flash');
    expect(saved.userDescription).toBe('The chart froze\nafter I deployed');
    const { userId: _shownName, ...widgetFields } = WIDGET_METADATA;
    expect(saved.metadata).toEqual({ ...widgetFields, timestamp: 'SERVER_TS' });
    await flush();
    expect(classifySpy).toHaveBeenCalledTimes(1);
    expect(classifySpy.mock.calls[0][1]).toBe(saved.metadata);
  });

  it('A1b — the stored reporterUid is the verified uid; a body claiming another is ignored', async () => {
    const r = await invoke({
      token: PLAYER_TOKEN,
      body: { userDescription: 'it broke', reporterUid: 'u_someone_else', metadata: { ...WIDGET_METADATA, reporterUid: 'u_spoof' } },
    });
    expect(r.code).toBe(201);
    expect(store.added[0].reporterUid).toBe('u_player');
    expect(store.added[0].metadata).not.toHaveProperty('reporterUid');
  });
});

describe('A1 — what reaches the store and the paid classifier is bounded by the server', () => {
  it('a padded report is cut to the named ceilings before it is stored or classified', async () => {
    const huge = 'A'.repeat(100_000);
    const r = await invoke({
      token: PLAYER_TOKEN,
      body: {
        userDescription: huge,
        metadata: {
          userId: huge,
          screen: huge,
          gameMode: huge,
          battleId: { nested: huge },
          battleType: [huge],
          userAgent: huge,
          appVersion: huge,
          screenWidth: huge,
          recentErrors: Array.from({ length: 50 }, () => huge),
        },
      },
    });
    expect(r.code).toBe(201);
    const saved = store.added[0];
    expect(saved.userDescription.length).toBe(5000);
    expect(saved.userId.length).toBe(MAX_METADATA_FIELD_CHARS);
    expect(saved.metadata.userAgent.length).toBe(MAX_USER_AGENT_CHARS);
    expect(saved.metadata.recentErrors).toHaveLength(MAX_RECENT_ERRORS);
    for (const e of saved.metadata.recentErrors) expect(e.length).toBe(MAX_RECENT_ERROR_CHARS);
    expect(saved.metadata.screen.length).toBe(MAX_METADATA_FIELD_CHARS);
    expect(saved.metadata.gameMode.length).toBe(MAX_METADATA_FIELD_CHARS);
    expect(saved.metadata.appVersion.length).toBe(MAX_METADATA_FIELD_CHARS);
    expect(saved.metadata.battleId).toBeNull();
    expect(saved.metadata.battleType).toBeNull();
    expect(saved.metadata.screenWidth).toBe(0);
    // Everything the classifier is handed is that same bounded object: its text stays under the sum of the ceilings.
    await flush();
    const [description, sentMetadata] = classifySpy.mock.calls[0];
    expect(description.length).toBe(5000);
    expect(JSON.stringify(sentMetadata).length).toBeLessThan(
      MAX_USER_AGENT_CHARS + MAX_RECENT_ERRORS * (MAX_RECENT_ERROR_CHARS + 3) + 6 * MAX_METADATA_FIELD_CHARS + 400,
    );
  });

  it('the ceilings are the named constants (a real browser string and the widget\'s 203-character errors fit)', () => {
    expect(MAX_USER_AGENT_CHARS).toBe(512);
    expect(MAX_RECENT_ERROR_CHARS).toBe(500);
    expect(MAX_RECENT_ERRORS).toBe(5);
    expect(MAX_METADATA_FIELD_CHARS).toBe(200);
    expect(MAX_USER_AGENT_CHARS).toBeGreaterThan(WIDGET_METADATA.userAgent.length);
    expect(MAX_RECENT_ERROR_CHARS).toBeGreaterThan(200 + '...'.length);
  });

  it('a field of the wrong type is cut to its type before the store and the classifier (the classifier reads screen size, isMobile and every error line)', async () => {
    const huge = 'B'.repeat(100_000);
    const r = await invoke({
      token: PLAYER_TOKEN,
      body: {
        userDescription: 'it broke',
        metadata: { screenWidth: 1440, screenHeight: huge, isMobile: huge, isDesktop: { nested: huge }, recentErrors: [{ nested: huge }, ['x', huge], 'a real error'] },
      },
    });
    expect(r.code).toBe(201);
    const saved = store.added[0].metadata;
    expect(saved.screenWidth).toBe(1440);
    expect(saved.screenHeight).toBe(0);
    expect(saved.isMobile).toBe(true);
    expect(saved.isDesktop).toBe(true);
    expect(saved.recentErrors).toEqual(['a real error']);
    await flush();
    expect(JSON.stringify(classifySpy.mock.calls[0][1]).length).toBeLessThan(1000);
  });

  it('a numeric id is kept as its text; a missing metadata object gives the old defaults', () => {
    expect(boundedMetadata({ battleId: 42 }).battleId).toBe('42');
    expect(boundedMetadata(undefined)).toEqual({
      screen: 'unknown', gameMode: null, battleId: null, battleType: null, userAgent: '',
      screenWidth: 0, screenHeight: 0, isMobile: false, isDesktop: false, appVersion: 'beta', recentErrors: [],
    });
  });
});

describe('A2 — list, update and classify answer only a signed-in founder', () => {
  it('list: no sign-in → 401, a player → 403, a founder → 200 with the reports', async () => {
    expect((await invoke({ method: 'GET' })).code).toBe(401);
    const player = await invoke({ method: 'GET', token: PLAYER_TOKEN });
    expect(player.code).toBe(403);
    expect(player.body).toEqual({ success: false, error: 'Forbidden' });
    expect(store.listCalls).toBe(0);
    const founder = await invoke({ method: 'GET', token: FOUNDER_TOKEN, query: { limit: '50' } });
    expect(founder.code).toBe(200);
    expect(founder.body.reports.map((x) => x.id)).toEqual(['rep1']);
    expect(store.listCalls).toBe(1);
  });

  it('list: the founder list matches whole uids only (a uid that merely contains, or starts, a listed one is refused)', async () => {
    for (const list of ['u_player_admin', 'u_playerX', 'xu_player', ' u_play ', 'U_PLAYER', '*', ',']) {
      vi.stubEnv('MANDATE_FOUNDER_UIDS', list);
      expect((await invoke({ method: 'GET', token: PLAYER_TOKEN })).code, list).toBe(403);
    }
    vi.stubEnv('MANDATE_FOUNDER_UIDS', 'u_other, u_player ,u_third');
    expect((await invoke({ method: 'GET', token: PLAYER_TOKEN })).code).toBe(200);
    expect(store.listCalls).toBe(1);
  });

  it('list: with the founder list unset or empty, nobody is a founder', async () => {
    vi.stubEnv('MANDATE_FOUNDER_UIDS', '');
    expect((await invoke({ method: 'GET', token: FOUNDER_TOKEN })).code).toBe(403);
    delete process.env.MANDATE_FOUNDER_UIDS;
    expect((await invoke({ method: 'GET', token: FOUNDER_TOKEN })).code).toBe(403);
    expect(store.listCalls).toBe(0);
  });

  it('update: no sign-in → 401, a player → 403 (nothing written), a founder → 200 (written)', async () => {
    const body = { action: 'update', reportId: 'rep1', status: 'fixed' };
    expect((await invoke({ body })).code).toBe(401);
    expect((await invoke({ token: PLAYER_TOKEN, body })).code).toBe(403);
    expect(store.updates).toEqual([]);
    const founder = await invoke({ token: FOUNDER_TOKEN, body });
    expect(founder.code).toBe(200);
    expect(store.updates).toHaveLength(1);
    expect(store.updates[0].data.status).toBe('fixed');
  });

  it('classify: no sign-in → 401, a player → 403 (no paid call), a founder → 200 (one call)', async () => {
    const body = { action: 'classify', reportId: 'rep1' };
    expect((await invoke({ body })).code).toBe(401);
    expect((await invoke({ token: PLAYER_TOKEN, body })).code).toBe(403);
    expect(classifySpy).not.toHaveBeenCalled();
    const founder = await invoke({ token: FOUNDER_TOKEN, body });
    expect(founder.code).toBe(200);
    expect(classifySpy).toHaveBeenCalledTimes(1);
  });

  it('a founder can still file a report like any player', async () => {
    const r = await invoke({ token: FOUNDER_TOKEN, body: { userDescription: 'it broke', metadata: WIDGET_METADATA } });
    expect(r.code).toBe(201);
    expect(store.added[0].reporterUid).toBe('u_founder');
  });

  it('other methods → 405 before any sign-in work (no token needed to get the 405; no token check runs)', async () => {
    for (const method of ['PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      const r = await invoke({ method, body: { userDescription: 'it broke' } });
      expect(r.code, method).toBe(405);
    }
    expect(authCalls.n).toBe(0);
    expect(store.added).toEqual([]);
  });

  it('the rate limiter runs first: when it refuses, no token check, no store, no classification', async () => {
    limiter.refuse = true;
    const r = await invoke({ token: PLAYER_TOKEN, body: { userDescription: 'it broke', metadata: WIDGET_METADATA } });
    expect(r.code).toBe(429);
    expect(authCalls.n).toBe(0);
    await flush();
    expect(store.added).toEqual([]);
    expect(classifySpy).not.toHaveBeenCalled();
  });
});
