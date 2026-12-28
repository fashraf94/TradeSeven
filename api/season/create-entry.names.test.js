// api/season/create-entry.names.test.js
//
// The name a season entry stores. The season's leaderboard shows it to every signed-in account, so it is never an
// e-mail address, nor the part before the @ of the player's own: that reads "Player".
//
// The REAL route over an in-memory database; only the doors around it (admin, sign-in, rate limit, logging) are made up.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeInMemoryDb } from '../_utils/__fixtures__/inMemoryFirestore.js';

const h = vi.hoisted(() => ({ db: null, user: null }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => h.db }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => h.user }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/shadowLogger.js', () => ({ logStrategyConfig: async () => {} }));
vi.mock('@vercel/functions', () => ({ waitUntil: () => {} }));
vi.mock('firebase-admin/firestore', () => ({ FieldValue: { increment: (n) => n, serverTimestamp: () => 'ts' } }));

import handler from './create-entry.js';

const EMAIL = 'ada.half@example.com';
const WORLD = () => ({
  'agents/a1': { ownerId: 'u1', name: 'Shadow' },
  'agents/a1/bundles/b1': { status: 'forged', name: 'Bundle', ruleSnapshots: [{ id: 'r1', category: 'entry_criteria', paramValues: { upper: 65 } }] },
  'agents/a1/rules/r1': { sourceRef: 'se-01', priority: 1 },
});

beforeEach(() => { for (const m of ['error', 'warn', 'log']) vi.spyOn(console, m).mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

/** The entry the route stored for a token with this name. */
async function entryFor(name) {
  const { db, store } = makeInMemoryDb(WORLD());
  h.db = db;
  h.user = { uid: 'u1', email: EMAIL, ...(name === undefined ? {} : { name }) };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader() {} };
  await handler({ method: 'POST', headers: {}, body: { agentId: 'a1', bundleId: 'b1', mode: 'solo', durationDays: 5 } }, res);
  expect(res.body, JSON.stringify(res.body)).toMatchObject({ success: true });
  const entries = [...store].filter(([path]) => path.startsWith('seasonEntries/'));
  expect(entries).toHaveLength(1);
  return entries[0][1];
}

describe('the name on a season entry', () => {
  it.each([
    ['no name on the account', undefined, 'Player'], ['a name that is the half', 'ada.half', 'Player'],
    ['the half in other letters', 'Ada.Half', 'Player'], ['a name that is an address', EMAIL, 'Player'],
    ['a name that is the account id', 'u1', 'Player'], ['an ordinary name', 'Ada L', 'Ada L'],
  ])('%s', async (_what, name, stored) => {
    const entry = await entryFor(name);
    expect(entry.displayName).toBe(stored);
    expect(JSON.stringify(entry)).not.toMatch(/ada\.half/i);
  });

  it('a name changes nothing else on the entry', async () => {
    const nameless = (entry) => JSON.stringify(entry, (key, value) => (/displayName|At$|lastModified/.test(key) ? undefined : value));
    expect(nameless(await entryFor('ada.half'))).toBe(nameless(await entryFor('Ada L')));
  });
});
