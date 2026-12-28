// src/services/tournamentGroupService.playerNames.test.js
//
// Pilot audit, item A: the League asks the SERVER for other players' names, and never reads their profiles.
//
// Those profiles hold e-mails, and firestore.rules lets a browser read its own player's only. The real
// fetchDisplayNames, with a made-up server; any read of the database from here fails the row.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const server = vi.hoisted(() => ({}));
vi.mock('../firebase/config', () => ({ auth: { currentUser: null }, db: {}, default: {} }));
vi.mock('firebase/firestore', async (importOriginal) => {
  const noRead = (what) => () => { throw new Error(`a browser read of ${what}`); };
  return { ...(await importOriginal()), doc: noRead('a document'), getDoc: noRead('a document'), collection: noRead('a list'), getDocs: noRead('a list') };
});
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => {
    const { pathname, searchParams } = new URL(url, 'https://app.test');
    const ids = searchParams.get('ids').split(',');
    server.asked.push([pathname, ids]);
    return server.answer(ids);
  },
}));

import { fetchDisplayNames, forgetPlayerNames, PLAYER_NAMES_URL } from './tournamentGroupService';
import { PLAYER_NAMES_MAX_IDS } from '../constants/leagueTournament';

const ok = (names) => ({ ok: true, status: 200, json: async () => ({ names }) });
const everyName = (ids) => ok(Object.fromEntries(ids.map((id) => [id, `Name of ${id}`])));
const players = (n) => Array.from({ length: n }, (_, i) => `p${i}`);
const askedIds = () => server.asked.map(([, ids]) => ids);
/** The names, on a made-up clock: however long the pauses are, no real waiting. */
const names = async (ids) => { const p = fetchDisplayNames(ids); await vi.runAllTimersAsync(); return Promise.race([p, 'still waiting']); };

beforeEach(() => {
  Object.assign(server, { asked: [], answer: everyName });
  forgetPlayerNames();
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('asking', () => {
  it('N1 the names come from the server route; CPU seats, blanks and doubles are not asked for', async () => {
    expect(await names(['ada', 'cpu-2', 'ben', 'ada', '', null, undefined])).toEqual({ ada: 'Name of ada', ben: 'Name of ben' });
    expect(server.asked).toEqual([[PLAYER_NAMES_URL, ['ada', 'ben']]]);
  });

  it('N2 nobody to name: nothing is asked', async () => {
    expect(await names([])).toEqual({});
    expect(await names(undefined)).toEqual({});
    expect(await names(['cpu-1'])).toEqual({});
    expect(server.asked).toEqual([]);
  });

  it('N3 a full League screen asks in batches the server accepts, and gets everyone', async () => {
    const ids = players(PLAYER_NAMES_MAX_IDS * 2 + 16);
    const got = await names(ids);
    expect(askedIds().map((b) => b.length)).toEqual([PLAYER_NAMES_MAX_IDS, PLAYER_NAMES_MAX_IDS, 16]);
    expect(Object.keys(got)).toEqual(ids);
    expect(got.p0).toBe('Name of p0');
    expect(got[ids.at(-1)]).toBe(`Name of ${ids.at(-1)}`);
  });

  it('N4 names already answered are not asked for again: a new group in the field asks for its own seats only', async () => {
    await names(['ada', 'ben']);
    server.asked = [];
    expect(await names(['ada', 'ben', 'cleo'])).toEqual({ ada: 'Name of ada', ben: 'Name of ben', cleo: 'Name of cleo' });
    expect(askedIds()).toEqual([['cleo']]);
  });

  it('N4b nor are names already on their way: a League screen that opens in three steps asks for each player once, and every step gets all its names', async () => {
    let land;
    const server1 = new Promise((r) => { land = r; });
    server.answer = async (ids) => { if (ids.includes('ada')) await server1; return everyName(ids); };
    const steps = [['ada', 'ben'], ['ada', 'ben', 'cleo'], ['ada', 'ben', 'cleo']].map((ids) => fetchDisplayNames(ids));
    await vi.advanceTimersByTimeAsync(9_000);
    expect(askedIds()).toEqual([['ada', 'ben'], ['cleo']]);
    land();
    await vi.runAllTimersAsync();
    const all = { ada: 'Name of ada', ben: 'Name of ben', cleo: 'Name of cleo' };
    expect(await Promise.all(steps)).toEqual([{ ada: 'Name of ada', ben: 'Name of ben' }, all, all]);
  });
});

describe('when the server cannot answer', () => {
  it('N5 a request that fails is sent once more, and the names are there', async () => {
    let tries = 0;
    server.answer = (ids) => { tries += 1; if (tries === 1) throw new TypeError('Failed to fetch'); return everyName(ids); };
    expect(await names(['ada'])).toEqual({ ada: 'Name of ada' });
    expect(server.asked).toHaveLength(2);
  });

  it.each([
    ['no connection', 3, () => { throw new TypeError('Failed to fetch'); }],
    ['a server error', 3, () => ({ ok: false, status: 500, json: async () => ({ error: 'x' }) })],
    ['a page instead of an answer', 3, () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('<!doctype'); } })],
    ['a request that never comes back', 3, () => new Promise(() => {})],
    ['too many requests (a second one now would be refused)', 1, () => ({ ok: false, status: 429, json: async () => ({ error: 'rate_limited' }) })],
    ['an answer without names', 1, () => ({ ok: true, status: 200, json: async () => ({}) })],
  ])('N6 %s: "Player", never the id, after %i request(s) and no more', async (_what, asks, answer) => {
    server.answer = answer;
    expect(await names(['ada', 'ben'])).toEqual({ ada: 'Player', ben: 'Player' });
    expect(server.asked).toHaveLength(asks);
    server.answer = everyName;
    expect(await names(['ada', 'ben'])).toEqual({ ada: 'Name of ada', ben: 'Name of ben' });
  });

  it('N6b a server error once: the second try has the names', async () => {
    let tries = 0;
    server.answer = (ids) => { tries += 1; return tries === 1 ? { ok: false, status: 500, json: async () => ({ names: {} }) } : everyName(ids); };
    expect(await names(['ada'])).toEqual({ ada: 'Name of ada' });
  });

  it('N6c the connection is away for the first five seconds: every screen that was waiting gets its names', async () => {
    const start = Date.now();
    server.answer = (ids) => { if (Date.now() - start < 5_000) throw new TypeError('Failed to fetch'); return everyName(ids); };
    const first = fetchDisplayNames(['ada', 'ben']);
    await vi.advanceTimersByTimeAsync(1_000);
    const second = fetchDisplayNames(['ada', 'ben', 'cleo']);
    await vi.advanceTimersByTimeAsync(10_000);
    const [ada, ben, cleo] = ['Name of ada', 'Name of ben', 'Name of cleo'];
    expect(await Promise.race([first, 'still waiting'])).toEqual({ ada, ben });
    expect(await Promise.race([second, 'still waiting'])).toEqual({ ada, ben, cleo });
  });

  it('N6d a request that hangs holds a screen up for three quarters of a minute at most', async () => {
    server.answer = () => new Promise(() => {});
    const asked = fetchDisplayNames(['ada']);
    await vi.advanceTimersByTimeAsync(45_000);
    expect(await Promise.race([asked, 'still waiting'])).toEqual({ ada: 'Player' });
  });

  it('N6e a server that needs fifteen seconds: its late answer counts', async () => {
    server.answer = (ids) => new Promise((r) => { setTimeout(() => r(everyName(ids)), 15_000); });
    expect(await names(['ada'])).toEqual({ ada: 'Name of ada' });
  });

  it('N7 one batch fails: only its players read "Player"', async () => {
    const ids = players(PLAYER_NAMES_MAX_IDS + 2);
    server.answer = (asked) => { if (asked.includes('p0')) throw new TypeError('Failed to fetch'); return everyName(asked); };
    const got = await names(ids);
    expect(got.p0).toBe('Player');
    expect(got[ids.at(-1)]).toBe(`Name of ${ids.at(-1)}`);
  });

  it('N8 a later failure takes no name off the screen, and "Player" is not remembered: the next ask gets the name', async () => {
    await names(['ada']);
    server.answer = () => { throw new TypeError('Failed to fetch'); };
    expect(await names(['ada', 'ben'])).toEqual({ ada: 'Name of ada', ben: 'Player' });
    server.answer = everyName;
    expect(await names(['ada', 'ben'])).toEqual({ ada: 'Name of ada', ben: 'Name of ben' });
  });
});

describe('what the server answers is not taken on trust', () => {
  it('N9 an id, a CPU seat’s id or something that is no text never reaches a screen as a name', async () => {
    const uid = 'A'.repeat(28);
    server.answer = () => ok({ ada: 'ada', ben: uid, cleo: 'cpu-4', dan: 7, eve: '  Eve ' });
    expect(await names(['ada', 'ben', 'cleo', 'dan', 'eve', 'constructor']))
      .toEqual({ ada: 'Player', ben: 'Player', cleo: 'Player', dan: 'Player', eve: 'Eve', constructor: 'Player' });
  });
});
