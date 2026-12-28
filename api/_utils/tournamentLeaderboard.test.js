// api/_utils/tournamentLeaderboard.test.js
//
// P6a battery for the seasonal-leaderboard writer. Blocks: month attribution
// (ruling A-3 — day-1 banking month, boundary-straddling weeks never split),
// upsert idempotency (re-run = same totals — the SET-not-increment grain),
// dev routing (ruling A-4 — smoke rows can never land on production docs),
// CPU marking + derived names, negative totals first-class (the
// cautionary-learning ruling), display-name resolution + degrade, and the
// nightly aggregator's zero-group production inertness.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's real import of
// tournamentLeaderboard.js IS the runtime guard that its transitive import
// surface (src/constants/leagueTournament.js, the fenced-but-exported
// getArchetypeLabel) stays Node-clean. Never mock that import.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// TOURNAMENT_ADVANCEMENT_FROZEN defaults TRUE (the emergency freeze's safe
// default). This battery exercises NORMAL, flag-OFF leaderboard writes — the
// freeze's own skip behavior is covered by tournamentAdvancementFreeze.test.js.
// Override only that flag; all others keep their real value (importOriginal spread).
vi.mock('../../src/config/featureFlags.js', async (importOriginal) => ({
  ...(await importOriginal()),
  TOURNAMENT_ADVANCEMENT_FROZEN: false,
}));

import {
  monthKeyForGroup,
  cpuDisplayName,
  resolveDisplayNames,
  displayNameFrom,
  buildGroupWeekRows,
  buildLeaderboardFeeds,
  upsertLeaderboardForGroups,
  aggregateTournamentLeaderboards,
} from './tournamentLeaderboard.js';
import { GROUP_STATUS } from '../../src/constants/leagueTournament.js';
import { rankLeaderboardEntries } from '../../src/utils/tournamentSurfaces.js';

const NOW = new Date('2026-06-19T21:20:00.000Z');
const NOW_ISO = NOW.toISOString();

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

// ==================== IN-MEMORY FIRESTORE (the advancement-battery idiom) ====================

function makeDb(initial = {}) {
  const store = new Map(Object.entries(initial).map(([k, v]) => [k, structuredClone(v)]));
  const writeLog = [];

  function makeDocRef(path) {
    return {
      path,
      get: async () => {
        const data = store.get(path);
        return { exists: data !== undefined, id: path.split('/').pop(), data: () => structuredClone(data) };
      },
      set: async (data) => { store.set(path, structuredClone(data)); writeLog.push(['set', path]); },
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

  const db = {
    collection: (name) => ({
      doc: (id) => makeDocRef(`${name}/${id}`),
      where: (field, _op, value) => ({
        get: async () => {
          const docs = topLevelDocs(name).filter(d => d.data()[field] === value);
          return { docs, empty: docs.length === 0, forEach: (cb) => docs.forEach(cb) };
        },
      }),
    }),
    runTransaction: async (fn) => fn({
      get: async (ref) => ref.get(),
      set: (ref, data) => { store.set(ref.path, structuredClone(data)); writeLog.push(['tx.set', ref.path]); },
    }),
  };
  return { db, store, writeLog };
}

// ==================== FIXTURES ====================

/** A battle group with one banked day carrying full P6a snapshots. */
function group({
  id = 'g1',
  day1Date = '2026-06-15',
  scores = {},
  status = GROUP_STATUS.BATTLE,
  isDev = false,
  isTraining = false,
  days = 1,
  bracketGameId = 'b-r1-g1',
} = {}) {
  const dailyScores = {};
  for (let d = 1; d <= days; d++) {
    dailyScores[`day${d}`] = {
      recordedDate: d === 1 ? day1Date : `2026-06-${15 + d - 1}`,
      closeScores: Object.fromEntries(Object.entries(scores).map(([uid, v]) => [uid, {
        totalPoints: v.user ?? 0,
        agentPoints: v.agent ?? 0,
        compositePoints: (v.agent ?? 0) + 1.5 * (v.user ?? 0),
        picks: [],
      }])),
    };
  }
  return {
    id,
    status,
    roundNumber: 1,
    bracketGameId,
    groupMembers: Object.keys(scores),
    players: Object.keys(scores).map(uid => ({
      odUserId: uid,
      picks: [],
      ...(uid.startsWith('cpu-') ? { isCpu: true } : {}),
    })),
    dailyScores,
    ...(isDev ? { isDev: true } : {}),
    ...(isTraining ? { isTraining: true } : {}),
  };
}

const SCORES = {
  founder: { user: 20, agent: 30 },   // composite 60
  'cpu-1': { user: -10, agent: -5 },  // composite -20 — negative row, first-class
  'cpu-2': { user: 0, agent: 0 },
  'cpu-3': { user: 4, agent: 4 },     // composite 10
};

// ==================== PURE PIECES ====================

describe('monthKeyForGroup — ruling A-3 (day-1 banking month)', () => {
  it('reads day1.recordedDate; a month-straddling week never splits', () => {
    expect(monthKeyForGroup(group({ day1Date: '2026-06-29', days: 5 }))).toBe('2026-06');
  });

  it('null before the first banking (nothing to publish)', () => {
    expect(monthKeyForGroup({ dailyScores: {} })).toBeNull();
    expect(monthKeyForGroup({})).toBeNull();
  });
});

describe('cpuDisplayName — derived from the id alone', () => {
  it('names the archetype; malformed ids fall back to CPU', () => {
    expect(cpuDisplayName('cpu-1')).toMatch(/^CPU — /);
    expect(cpuDisplayName('not-a-cpu')).toBe('CPU');
  });
});

describe('resolveDisplayNames — the League name chain (nested profile first, NEVER the id)', () => {
  // THE PRODUCTION SHAPE (src/firebase/authService.js, the one writer of
  // users/{uid}): names NESTED under `profile`, none at the top level. This
  // battery used to seed only a top-level shape production never writes — so a
  // reader that answered every real player's raw uid passed it.
  const uid28 = (head) => `${head}${'0'.repeat(27 - head.length)}Z`; // a 28-character Firebase uid
  const production = (uid, profile) => ({
    _v: 1,
    auth: { uid, email: `${uid.toLowerCase()}@example.com` },
    profile: { avatarUrl: null, bio: null, ...profile },
    stats: { xp: 0, level: 1 },
  });
  /** The battery's db, plus a record of every users/{id} read and a read that fails. */
  function usersDb(initial, { failing = null } = {}) {
    const { db: base } = makeDb(initial);
    const reads = [];
    const db = {
      ...base,
      collection: (name) => {
        const col = base.collection(name);
        if (name !== 'users') return col;
        return {
          ...col,
          doc: (id) => {
            reads.push(id);
            return id === failing ? { get: async () => { throw new Error('unavailable'); } } : col.doc(id);
          },
        };
      },
    };
    return { db, reads };
  }

  it('profile.displayName, then profile.username; the top level is a legacy fallback only; CPUs never hit Firestore', async () => {
    const ADA = uid28('Ada');
    const GRACE = uid28('Grace');
    const { db, reads } = usersDb({
      [`users/${ADA}`]: production(ADA, { username: 'ada', displayName: 'Ada L' }),
      [`users/${GRACE}`]: production(GRACE, { username: 'grace', displayName: '   ' }),    // blank → next rung
      'users/both': { ...production('both', { username: 'n', displayName: 'Nested' }), displayName: 'Top Level' },
      'users/founder': { username: 'Flash' },                                            // legacy top-level shapes
      'users/u2': { displayName: 'Player Two' },
    });
    const names = await resolveDisplayNames(db, [ADA, GRACE, 'both', 'founder', 'u2', 'cpu-1']);
    expect(names).toEqual({
      [ADA]: 'Ada L', [GRACE]: 'grace', both: 'Nested', founder: 'Flash', u2: 'Player Two',
      'cpu-1': cpuDisplayName('cpu-1'),
    });
    expect(reads).not.toContain('cpu-1');
  });

  it('NEVER the raw id: no document, a nameless profile, an id-valued name and a failed read each read "Player"', async () => {
    const MISSING = uid28('Missing');
    const NAMELESS = uid28('Nameless');
    const SELF = uid28('Self');
    const FAILS = uid28('Fails');
    const { db } = usersDb({
      [`users/${NAMELESS}`]: production(NAMELESS, { username: null, displayName: null }),
      // a name field that holds an id — its own, another uid's shape, a CPU seat's
      [`users/${SELF}`]: { ...production(SELF, { username: uid28('Other'), displayName: SELF }), displayName: 'cpu-3' },
    }, { failing: FAILS });
    const names = await resolveDisplayNames(db, [MISSING, NAMELESS, SELF, FAILS]);
    expect(names).toEqual({ [MISSING]: 'Player', [NAMELESS]: 'Player', [SELF]: 'Player', [FAILS]: 'Player' });
  });
});

describe('A NAME THAT GIVES AN E-MAIL AWAY — on the month board and in its contrarian list', () => {
  // The rule is one (leagueTournament.js publicPlayerName); these rows hold that THIS reader uses it. The profile is
  // the one a Google sign-in without a name used to store: half the e-mail, twice.
  const profileOf = (uid, name) => ({ _v: 1, auth: { uid, email: `${uid}.half@example.com` }, profile: { username: name, displayName: name, avatarUrl: null, bio: null } });
  const PLAYERS = ['ada', 'bo', 'cy', 'dee'];
  const ORDINARY = { ada: 'Ada L', bo: 'Bo', cy: 'Cy the 3rd', dee: 'Dee' };
  const GIVEN_AWAY = { ada: 'ada.half', bo: 'bo.half@example.com', cy: 'CY.Half', dee: 'Dee' };
  const board = async (names) => {
    const { db, store } = makeDb(Object.fromEntries(PLAYERS.map((uid) => [`users/${uid}`, profileOf(uid, names[uid])])));
    const week = group({ scores: { ada: { user: 20, agent: 30 }, bo: { user: 1, agent: 2 }, cy: { user: 0, agent: 1 }, dee: { user: 0, agent: 1 } } });
    week.players.forEach((p, i) => { p.picks = [{ symbol: `ONLY${i}` }]; }); // each holds a name nobody else holds
    await upsertLeaderboardForGroups(db, [week], { now: NOW, heldByGroup: {}, writeFeeds: true });
    return store.get('tournamentLeaderboards/2026-06');
  };

  it('a half and a whole address read "Player"; an ordinary name passes unchanged', async () => {
    const given = await board(GIVEN_AWAY);
    expect(Object.fromEntries(PLAYERS.map((uid) => [uid, given.entries[uid].displayName]))).toEqual({ ada: 'Player', bo: 'Player', cy: 'Player', dee: 'Dee' });
    expect(given.feeds.contrarian.map((c) => c.names)).toEqual([['Player']]);  // ada, the week's best
    expect(JSON.stringify(given)).not.toMatch(/half/i);

    const ordinary = await board(ORDINARY);
    expect(Object.fromEntries(PLAYERS.map((uid) => [uid, ordinary.entries[uid].displayName]))).toEqual(ORDINARY);
    expect(ordinary.feeds.contrarian.map((c) => c.names)).toEqual([['Ada L']]);
  });

  it('A NAME NEVER CHANGES A SCORE OR AN ORDER: the two boards are the same in everything but the names', async () => {
    const nameless = (doc) => JSON.stringify(doc, (key, value) => (key === 'displayName' || key === 'names' ? undefined : value));
    const [given, ordinary] = [await board(GIVEN_AWAY), await board(ORDINARY)];
    expect(nameless(given)).toBe(nameless(ordinary));   // key order too: the text, not the object
    expect(PLAYERS.map((uid) => given.entries[uid].points)).toEqual([60, 3.5, 1, 1]);
    // The standings are put in order on the screen, by one function. Cy and Dee are level: by name, Cy would come
    // before Dee as "Cy the 3rd", and after Dee as "Player".
    for (const placementEnabled of [false, true]) {
      const order = (doc) => rankLeaderboardEntries(doc.entries, { placementEnabled }).map((e) => e.odUserId);
      expect(order(given), `placement ${placementEnabled}`).toEqual(['ada', 'bo', 'cy', 'dee']);
      expect(order(given), `placement ${placementEnabled}`).toEqual(order(ordinary));
    }
  });
});

describe('displayNameFrom — one seat\'s name out of a resolved map, never the id', () => {
  it('the map\'s name; else the CPU\'s derived name; else "Player"', () => {
    const uid = 'Q8f3kZ2mN7pL4xR9tB1cV6yH0jW5';
    expect(displayNameFrom({ [uid]: 'Alice' }, uid)).toBe('Alice');
    expect(displayNameFrom({}, 'cpu-2')).toBe(cpuDisplayName('cpu-2'));
    expect(displayNameFrom({}, uid)).toBe('Player');
    expect(displayNameFrom(undefined, uid)).toBe('Player');
  });
});

describe('buildGroupWeekRows', () => {
  it('weekly composite of record + user detail per player; final only at day 5 / completion', () => {
    const rows = buildGroupWeekRows(group({ scores: SCORES }), NOW_ISO);
    const founder = rows.find(r => r.odUserId === 'founder');
    expect(founder.week).toMatchObject({ points: 60, userPoints: 20, bracketGameId: 'b-r1-g1', final: false });
    expect(rows.find(r => r.odUserId === 'cpu-1').week.points).toBe(-20); // signed, never floored
    expect(rows.find(r => r.odUserId === 'cpu-1').isCpu).toBe(true);

    const finalRows = buildGroupWeekRows(group({ scores: SCORES, days: 5 }), NOW_ISO);
    expect(finalRows[0].week.final).toBe(true);
    const completeRows = buildGroupWeekRows(group({ scores: SCORES, status: GROUP_STATUS.COMPLETE }), NOW_ISO);
    expect(completeRows[0].week.final).toBe(true);
  });

  // WEEKLY LADDER, FLAG OFF (acceptance 7 — flag-off byte-identical). This file
  // leaves WEEKLY_LADDER_PLACEMENT_ENABLED at its real dark value, so it is the
  // one that can prove the dark path adds NOTHING. The flag-on behaviour lives
  // in tournamentLeaderboard.placement.test.js.
  it('emits no placement keys while the ladder flag is dark — the row shape is unchanged', () => {
    const rows = buildGroupWeekRows(group({ scores: SCORES, days: 5 }), NOW_ISO);
    expect(rows[0].week.final).toBe(true); // a FINAL week — the flag-on award point
    for (const row of rows) {
      expect(Object.keys(row.week).sort()).toEqual(
        ['bracketGameId', 'final', 'points', 'roundNumber', 'updatedAt', 'userPoints'],
      );
      expect(row.week).not.toHaveProperty('placementPoints');
      expect(row.week).not.toHaveProperty('compositeMargin');
      expect(row.week).not.toHaveProperty('placement');
    }
  });

  it('the month entry carries no placement fields while the flag is dark', async () => {
    const { db, store } = makeDb();
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES, days: 5 })], { now: NOW });
    const entry = store.get('tournamentLeaderboards/2026-06').entries.founder;
    expect(entry.points).toBe(60);
    expect(entry).not.toHaveProperty('placementPoints');
    expect(entry).not.toHaveProperty('compositeMargin');
  });
});

// ==================== THE UPSERT ====================

describe('upsertLeaderboardForGroups', () => {
  it('creates the month doc with entries: composite points, names, CPU marks, currentGroupId', async () => {
    const { db, store } = makeDb({ 'users/founder': { username: 'Flash' } });
    const summary = await upsertLeaderboardForGroups(db, [group({ scores: SCORES })], { now: NOW });
    expect(summary).toMatchObject({ groups: 1, docsWritten: 1, errors: 0, skippedNoBanking: 0 });

    const doc = store.get('tournamentLeaderboards/2026-06');
    expect(doc.monthKey).toBe('2026-06');
    expect(doc.entries.founder).toMatchObject({
      displayName: 'Flash', isCpu: false, points: 60, currentGroupId: 'g1',
    });
    expect(doc.entries.founder.weeks.g1).toMatchObject({ points: 60, userPoints: 20, final: false });
    expect(doc.entries['cpu-1']).toMatchObject({ isCpu: true, points: -20 }); // negative row, rendered honestly downstream
  });

  it('IDEMPOTENT: re-running the same group yields the same totals (SET, never increment)', async () => {
    const { db, store } = makeDb({});
    const g = group({ scores: SCORES });
    await upsertLeaderboardForGroups(db, [g], { now: NOW });
    await upsertLeaderboardForGroups(db, [g], { now: NOW });
    await upsertLeaderboardForGroups(db, [g], { now: NOW });
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.points).toBe(60);
  });

  it('nightly progression updates the SAME week key; a second group-week ADDS to the month total', async () => {
    const { db, store } = makeDb({});
    // Mid-week snapshot, then the final one — same groupId key, value replaced.
    await upsertLeaderboardForGroups(db, [group({ scores: { founder: { user: 10, agent: 10 } } })], { now: NOW });
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.points).toBe(25);
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES, days: 5 })], { now: NOW });
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.points).toBe(60);
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.weeks.g1.final).toBe(true);

    // A second week (fresh group, same month) accumulates.
    await upsertLeaderboardForGroups(db, [group({
      id: 'g2', bracketGameId: 'b-r2-g1', day1Date: '2026-06-22',
      scores: { founder: { user: -20, agent: -10 } }, // composite −40
    })], { now: NOW });
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.points).toBe(20); // 60 − 40, signed
    expect(Object.keys(store.get('tournamentLeaderboards/2026-06').entries.founder.weeks)).toEqual(['g1', 'g2']);
  });

  it('MONTHLY RESET BOUNDARY (ruling A-3): a July-day-1 group writes a NEW doc; June is untouched', async () => {
    const { db, store } = makeDb({});
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES })], { now: NOW });
    const juneBefore = JSON.stringify(store.get('tournamentLeaderboards/2026-06'));

    await upsertLeaderboardForGroups(db, [group({
      id: 'g-july', bracketGameId: 'b2-r1-g1', day1Date: '2026-07-06',
      scores: { founder: { user: 10, agent: 0 } },
    })], { now: new Date('2026-07-10T21:20:00.000Z') });

    expect(store.get('tournamentLeaderboards/2026-07').entries.founder.points).toBe(15);
    expect(JSON.stringify(store.get('tournamentLeaderboards/2026-06'))).toBe(juneBefore); // history preserved
  });

  it('DEV ROUTING (ruling A-4): an isDev group writes dev-{month}, production doc untouched', async () => {
    const { db, store } = makeDb({});
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES, isDev: true })], { now: NOW });
    expect(store.get('tournamentLeaderboards/dev-2026-06')).toBeDefined();
    expect(store.get('tournamentLeaderboards/2026-06')).toBeUndefined();
  });

  it('DEV OVERRIDE (code review): a caller-resolved namespace wins over the group flag — both side-effect halves route from ONE decision', async () => {
    const { db, store } = makeDb({});
    // The advancement resolved dev=true (e.g. from the bracket flag) for a
    // group whose own flag is missing — the override routes it dev-side.
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES })], { now: NOW, dev: true });
    expect(store.get('tournamentLeaderboards/dev-2026-06')).toBeDefined();
    expect(store.get('tournamentLeaderboards/2026-06')).toBeUndefined();
  });

  it('a group with no banked day is skipped (nothing to publish)', async () => {
    const { db, writeLog } = makeDb({});
    const g = group({ scores: SCORES });
    g.dailyScores = {};
    const summary = await upsertLeaderboardForGroups(db, [g], { now: NOW });
    expect(summary.skippedNoBanking).toBe(1);
    expect(writeLog).toHaveLength(0);
  });

  it('a completed group keeps the prior currentGroupId pointer', async () => {
    const { db, store } = makeDb({});
    await upsertLeaderboardForGroups(db, [group({ scores: SCORES })], { now: NOW });
    await upsertLeaderboardForGroups(db, [group({
      id: 'g0', bracketGameId: 'b0-r1-g1', day1Date: '2026-06-08',
      scores: { founder: { user: 1, agent: 1 } }, status: GROUP_STATUS.COMPLETE,
    })], { now: NOW });
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.currentGroupId).toBe('g1');
  });
});

// ==================== THE NIGHTLY AGGREGATOR ====================

describe('aggregateTournamentLeaderboards — the nightly branch', () => {
  it('zero battle groups → clean no-op, zero writes (production inertness)', async () => {
    const { db, writeLog } = makeDb({});
    const summary = await aggregateTournamentLeaderboards(db, { now: NOW });
    expect(summary).toEqual({ groups: 0, skippedNoBanking: 0, docsWritten: 0, errors: 0 });
    expect(writeLog).toHaveLength(0);
  });

  it('queries dev-INCLUSIVELY and routes by isDev (the A-4 contract)', async () => {
    const prod = group({ scores: SCORES });
    const dev = group({
      id: 'gdev', bracketGameId: 'bdev-r1-g1', isDev: true,
      scores: { founder: { user: 1, agent: 1 }, 'cpu-1': {}, 'cpu-2': {}, 'cpu-3': {} },
    });
    const { db, store } = makeDb({
      'tournamentGroups/g1': prod,
      'tournamentGroups/gdev': dev,
    });
    const summary = await aggregateTournamentLeaderboards(db, { now: NOW });
    expect(summary.groups).toBe(2);
    expect(summary.docsWritten).toBe(2);
    expect(store.get('tournamentLeaderboards/2026-06').entries.founder.points).toBe(60);
    expect(store.get('tournamentLeaderboards/dev-2026-06').entries.founder.points).toBe(2.5);
  });

  it('EXCLUDES isTraining pods from the seasonal board + cumulative score (Next-Arc Slice 3.0)', async () => {
    const ranked = group({ scores: SCORES });
    const training = group({
      id: 'gtrain', bracketGameId: null, isTraining: true,
      scores: { trainee: { user: 99, agent: 99 }, 'cpu-7': {}, 'cpu-8': {}, 'cpu-9': {} },
    });
    const { db, store } = makeDb({
      'tournamentGroups/g1': ranked,
      'tournamentGroups/gtrain': training,
    });
    const summary = await aggregateTournamentLeaderboards(db, { now: NOW });
    expect(summary.groups).toBe(1); // training dropped at the eligibility query
    const board = store.get('tournamentLeaderboards/2026-06');
    expect(board.entries.founder).toBeDefined();          // the ranked pod is on the board
    expect(board.entries.trainee).toBeUndefined();         // training never reaches the board / season total
  });
});

// ==================== C-1 FEEDS (P6b) ====================

describe('buildLeaderboardFeeds — consensus + contrarian (C-1, June 12, 2026)', () => {
  // u1 composite 100, u2 10, u3 5, u4 0 — four composites, real quartile.
  const feedGroup = (id, picksByUser, composites) => ({
    id,
    players: Object.entries(picksByUser).map(([uid, syms]) => ({
      odUserId: uid, picks: syms.map(symbol => ({ symbol })),
    })),
    dailyScores: { day1: { recordedDate: '2026-06-15', closeScores: Object.fromEntries(
      Object.entries(composites).map(([uid, c]) => [uid, { compositePoints: c, totalPoints: 0, agentPoints: 0 }]),
    ) } },
  });
  const g = feedGroup('g1',
    { u1: ['NVDA', 'AMD'], u2: ['NVDA'], u3: ['COIN'], u4: ['NVDA'] },
    { u1: 100, u2: 10, u3: 5, u4: 0 });
  const heldByGroup = { g1: ['NVDA', 'TSLA'] }; // agent layer

  it('CONSENSUS: distinct user holders + agent holders, ranked by total', () => {
    const { consensus } = buildLeaderboardFeeds([g], { heldByGroup });
    expect(consensus[0]).toEqual({ symbol: 'NVDA', userHolders: 3, agentHolders: 1, totalHolders: 4 });
    const tsla = consensus.find(c => c.symbol === 'TSLA');
    expect(tsla).toEqual({ symbol: 'TSLA', userHolders: 0, agentHolders: 1, totalHolders: 1 });
  });

  it('CONTRARIAN: ≤2-holder names whose best USER holder beats the upper quartile, named', () => {
    // Q3 of [0,5,10,100] = 32.5. AMD (u1 only, composite 100) qualifies;
    // NVDA (4 holders) is too crowded; COIN (u3, composite 5) is below Q3.
    const { contrarian } = buildLeaderboardFeeds([g], { heldByGroup, displayNames: { u1: 'Alice' } });
    expect(contrarian).toEqual([{ symbol: 'AMD', holders: 1, names: ['Alice'], bestComposite: 100 }]);
  });

  it('CONTRARIAN names a holder the map misses "Player" — never the raw id (the displayNames default is {})', () => {
    const { contrarian } = buildLeaderboardFeeds([g], { heldByGroup });
    expect(contrarian).toEqual([{ symbol: 'AMD', holders: 1, names: ['Player'], bestComposite: 100 }]);
  });

  it('DEGRADE HONESTY: a group missing from heldByGroup drops to user-layer-only, never crashes', () => {
    const { consensus } = buildLeaderboardFeeds([g], { heldByGroup: {} }); // reconcile skipped g1
    const nvda = consensus.find(c => c.symbol === 'NVDA');
    expect(nvda).toEqual({ symbol: 'NVDA', userHolders: 3, agentHolders: 0, totalHolders: 3 });
    expect(consensus.find(c => c.symbol === 'TSLA')).toBeUndefined(); // agent-only name gone
  });

  it('small cohorts (< 4 composites) yield NO contrarian — never a degenerate quartile', () => {
    const tiny = feedGroup('g2', { u1: ['NVDA'], u2: ['NVDA'] }, { u1: 100, u2: 0 });
    const { contrarian, consensus } = buildLeaderboardFeeds([tiny], { heldByGroup: {} });
    expect(contrarian).toEqual([]);
    expect(consensus[0]).toMatchObject({ symbol: 'NVDA', userHolders: 2 });
  });
});
