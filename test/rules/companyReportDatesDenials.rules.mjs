// test/rules/companyReportDatesDenials.rules.mjs
//
// Monitoring in tabs, the server half (Part A) — Firestore security-rules acceptance for its one collection:
//
//   companyReportDates/{symbol}   one stock's earnings report dates, as the vendor's calendar gave them on one night
//
// It is server-only and holds no player's data.
//
// THE CLAIMS:
//   · a player can still read their own research record (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody — a signed-in player, a privileged-claims context or an unauthenticated client — can get, list, query, create,
//     update, merge or delete a document of it;
//   · the rules text carries exactly one deny block for it.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';

const PLAYER_UID = 'report-dates-player-1';
const PRIVILEGED_UID = 'report-dates-admin-2';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const RECORD = 'researchWork/sr_3c2b1a09-8f7e-4d6c-9b5a-0000000000a1';
const NAME = 'companyReportDates';
const DATES = {
  schema: 'fantasytrades.companyReportDates/1', symbol: 'AAPL', night: '2026-12-24', readAt: '2026-12-25T11:45:09.000Z', from: '2026-12-17', through: '2027-03-29',
  reports: [{ date: '2027-01-28', timing: 'AfterMarket', period: '2026-12-31' }],
};

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const EVERYONE = [
  ['a signed-in player', () => testEnv.authenticatedContext(PLAYER_UID).firestore(), PLAYER_UID],
  ['a privileged-claims context', () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore(), PRIVILEGED_UID],
  ['an unauthenticated client', () => testEnv.unauthenticatedContext().firestore(), null],
];

beforeAll(async () => {
  console.log(`[companyReportDatesDenials] rules text sha256: ${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [emuHost, emuPort] = host.split(':');
  testEnv = await initializeTestEnvironment({ projectId: 'demo-tradeseven-rules', firestore: { rules: RULES_TEXT, host: emuHost, port: Number(emuPort) } });
});
afterAll(async () => { await testEnv?.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  await seed(`${NAME}/AAPL`, DATES);
  await seed(RECORD, { researchWorkId: RECORD.split('/')[1], userId: PLAYER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('a player reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(PLAYER_UID).firestore(), RECORD)));
  });
});

describe(`${NAME}: unreadable and unwritable from the client`, () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query one, nor create, update, merge or delete one`, async () => {
      const ref = doc(ctx(), `${NAME}/AAPL`);
      await assertFails(getDoc(ref));
      await assertFails(getDocs(collection(ctx(), NAME)));
      await assertFails(getDocs(query(collection(ctx(), NAME), where('symbol', '==', 'AAPL'))));
      await assertFails(setDoc(doc(ctx(), `${NAME}/DE`), { ...DATES, symbol: 'DE' }));
      // marked as their own, under their own uid
      await assertFails(setDoc(doc(ctx(), `${NAME}/${uid ?? PLAYER_UID}`), { ...DATES, userId: uid ?? PLAYER_UID }));
      await assertFails(updateDoc(ref, { reports: [] }));
      await assertFails(updateDoc(ref, { userId: uid ?? 'anyone' }));
      await assertFails(setDoc(ref, { reports: [] }, { merge: true }));
      await assertFails(deleteDoc(ref));
    });
  }
  it('its posture is written down: ONE block, no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/companyReportDates\/\{symbol\}/)).toEqual([['allow read, write: if false;']]);
  });
});
