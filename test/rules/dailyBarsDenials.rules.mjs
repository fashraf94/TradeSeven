// test/rules/dailyBarsDenials.rules.mjs
//
// Beta task 5.1, the nightly prices (build prompt of Dec 16, 2026, rule 4) — Firestore security-rules acceptance for
// its five collections:
//
//   dailyBarFiles/{session}     a night's file as fetched
//   dailyBars/{symbol}_{year}   one symbol's run of bars for a year
//   dailyBarNights/{session}    a night's count
//   dailyRiskFacts/{id}         one stock's facts for one night (written from session 2)
//   dailySplitFiles/{id}        a night's splits file or one stock's splits list, as fetched (session 2)
//
// All five are server-only. Nothing in them belongs to a player, so "an owner" is a signed-in user whose uid IS the
// document's key (the shape an owner rule would match), beside another user, a privileged-claims context (admin) and
// an unauthenticated client.
//
// THE CLAIMS:
//   · a signed-in user still reads their own watchlist (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody can get, list, create, update, merge or delete a document of any of the five, whatever their claims;
//   · the rules text carries exactly one deny block for each.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const USER_UID = 'bars-user-1';
const PRIVILEGED_UID = 'bars-admin-2';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const SESSION = '2026-12-15';
const LIST = 'watchlists/wl-bars-1';

const bar = { open: 10, high: 11, low: 9, close: 10.5, volume: 1000, adjustedClose: 10.5, fetchedAt: '2026-12-16T10:15:03.000Z', source: 'eodhd/eod-bulk-last-day/US' };
// [collection, the document's key, the key an "owner" would carry, a document as the store writes it, trimmed]
const STORES = [
  ['dailyBarFiles', SESSION, SESSION, () => ({ schemaVersion: 1, session: SESSION, rowsKept: 1, rowsJson: '[]', file: { rowCount: 1, bytes: 2, sha256: 'x' } })],
  ['dailyBars', 'AAPL_2026', 'AAPL_2026', () => ({ schemaVersion: 1, symbol: 'AAPL', year: 2026, bars: { [SESSION]: bar }, differences: {}, adjustedChanges: {} })],
  ['dailyBarNights', SESSION, SESSION, () => ({ schemaVersion: 1, session: SESSION, status: 'complete', runs: 1 })],
  ['dailyRiskFacts', `${SESSION}_AAPL`, `${SESSION}_AAPL`, () => ({ schemaVersion: 1, session: SESSION, symbol: 'AAPL' })],
  ['dailySplitFiles', SESSION, SESSION, () => ({ schemaVersion: 1, kind: 'night', session: SESSION, rowsKept: 0, rowsJson: '[]', splits: [], rejected: [] })],
];

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const asUser = () => testEnv.authenticatedContext(USER_UID).firestore();
const asPrivileged = () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore();
const asAnon = () => testEnv.unauthenticatedContext().firestore();

beforeAll(async () => {
  console.log(`[dailyBarsDenials] rules text sha256: ${RULES_SHA256}`);
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [emuHost, emuPort] = host.split(':');
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-tradeseven-rules',
    firestore: { rules: RULES_TEXT, host: emuHost, port: Number(emuPort) },
  });
});
afterAll(async () => { await testEnv?.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  await seed(LIST, { userId: USER_UID, status: 'committed' });
  for (const [coll, id, , make] of STORES) await seed(`${coll}/${id}`, make());
});

describe('the suite can tell a grant from a denial (positive control)', () => {
  it('a user reads their own watchlist', async () => {
    await assertSucceeds(getDoc(doc(asUser(), LIST)));
  });
});

for (const [coll, id, ownerKey, make] of STORES) {
  const path = `${coll}/${id}`;
  const asOwnerShaped = () => testEnv.authenticatedContext(ownerKey).firestore();
  const asOwnerShapedAdmin = () => testEnv.authenticatedContext(ownerKey, PRIVILEGED_CLAIMS).firestore();
  const EVERYONE = [
    ['a user whose uid is the document key (an owner\'s shape)', asOwnerShaped],
    ['the same uid with an admin claim', asOwnerShapedAdmin],
    ['another authenticated user', asUser],
    ['a privileged-claims context', asPrivileged],
    ['an unauthenticated client', asAnon],
  ];
  describe(`${coll}: unreadable and unwritable from every client`, () => {
    for (const [who, ctx] of EVERYONE) {
      it(`${who} cannot get, list, create, update, merge or delete`, async () => {
        await assertFails(getDoc(doc(ctx(), path)));
        await assertFails(getDocs(collection(ctx(), coll)));
        await assertFails(setDoc(doc(ctx(), `${coll}/new-${id}`), make()));
        await assertFails(setDoc(doc(ctx(), path), make()));
        await assertFails(updateDoc(doc(ctx(), path), { schemaVersion: 2 }));
        await assertFails(setDoc(doc(ctx(), path), { schemaVersion: 2 }, { merge: true }));
        await assertFails(deleteDoc(doc(ctx(), path)));
      });
    }
  });
}

describe('the posture is written down', () => {
  it.each([
    ['dailyBarFiles', /\/dailyBarFiles\/\{session\}/],
    ['dailyBars', /\/dailyBars\/\{id\}/],
    ['dailyBarNights', /\/dailyBarNights\/\{session\}/],
    ['dailyRiskFacts', /\/dailyRiskFacts\/\{id\}/],
    ['dailySplitFiles', /\/dailySplitFiles\/\{id\}/],
  ])('ONE %s block: no read, no write', (_name, re) => {
    expect(ruleBlocks(RULES_TEXT, re)).toEqual([['allow read, write: if false;']]);
  });
  it('no other block names any of the five', () => {
    expect(RULES_TEXT.match(/match \/(dailyBarFiles|dailyBars|dailyBarNights|dailyRiskFacts|dailySplitFiles)\//g)).toHaveLength(5);
  });
});
