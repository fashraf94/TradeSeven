// test/rules/ideaWakesDenials.rules.mjs
//
// Beta task 3.1, what wakes research — Firestore security-rules acceptance for its three collections:
//
//   ideaWakes/{wakeId}          one reason a player's plan is checked again, with the facts it was decided on
//   ideaWakeNights/{night}      one night's counts
//   ideaCheckRequests/{planId}  a player's own "check now" on one plan
//
// All three are server-only: a wake is internal, and no player-facing line is written in this task.
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody — the plan's owner included, another user, a privileged-claims context or an unauthenticated client — can
//     get, list, query, create, update, merge or delete a document of any of the three;
//   · the rules text carries exactly one deny block for each.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';
import { IDEA_WAKES_COLLECTION, IDEA_WAKE_NIGHTS_COLLECTION, IDEA_CHECK_REQUESTS_COLLECTION } from '../../api/_utils/planWakes/model.js';

const OWNER_UID = 'wake-owner-1';
const OTHER_UID = 'wake-intruder-2';
const PRIVILEGED_UID = 'wake-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const PLAN_ID = '3c2b1a09-8f7e-4d6c-9b5a-000000000011';
const WAKE_ID = createHash('sha256').update('a made-up wake').digest('hex');
const NIGHT = '2026-12-15';
const RECORD = `researchWork/sr_${PLAN_ID}`;

// Each document as the store writes it, trimmed to what the rules could look at: the owner's id is on the two that have one.
const wake = (userId) => ({ schema: 'fantasytrades.planWake/1', wakeId: WAKE_ID, userId, ownerId: userId, planId: PLAN_ID, planRev: 1, reason: 'check_date', key: { date: NIGHT }, state: 'open' });
const request = (userId) => ({ schema: 'fantasytrades.checkRequest/1', planId: PLAN_ID, userId, open: { requestId: 'req-1', at: '2026-12-15T15:00:00.000Z', session: NIGHT }, recent: [] });
const night = (userId) => ({ schema: 'fantasytrades.planWakeNight/1', night: NIGHT, state: 'complete', userId });
const STORES = [
  [IDEA_WAKES_COLLECTION, WAKE_ID, wake, { state: 'closed' }, /\/ideaWakes\/\{wakeId\}/],
  [IDEA_WAKE_NIGHTS_COLLECTION, NIGHT, night, { state: 'partial' }, /\/ideaWakeNights\/\{night\}/],
  [IDEA_CHECK_REQUESTS_COLLECTION, PLAN_ID, request, { open: null }, /\/ideaCheckRequests\/\{planId\}/],
];

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const EVERYONE = [
  ['the owner', () => testEnv.authenticatedContext(OWNER_UID).firestore(), OWNER_UID],
  ['another user', () => testEnv.authenticatedContext(OTHER_UID).firestore(), OTHER_UID],
  ['a privileged-claims context', () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore(), PRIVILEGED_UID],
  ['an unauthenticated client', () => testEnv.unauthenticatedContext().firestore(), null],
];

beforeAll(async () => {
  console.log(`[ideaWakesDenials] rules text sha256: ${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [emuHost, emuPort] = host.split(':');
  testEnv = await initializeTestEnvironment({ projectId: 'demo-tradeseven-rules', firestore: { rules: RULES_TEXT, host: emuHost, port: Number(emuPort) } });
});
afterAll(async () => { await testEnv?.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  for (const [name, id, make] of STORES) await seed(`${name}/${id}`, make(OWNER_UID));
  await seed(RECORD, { researchWorkId: `sr_${PLAN_ID}`, userId: OWNER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('the owner reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(OWNER_UID).firestore(), RECORD)));
  });
});

for (const [name, id, make, patch, block] of STORES) {
  describe(`${name}: unreadable and unwritable from the client`, () => {
    for (const [who, ctx, uid] of EVERYONE) {
      it(`${who} cannot get, list or query one, nor create, update, merge or delete one`, async () => {
        const ref = doc(ctx(), `${name}/${id}`);
        await assertFails(getDoc(ref));
        await assertFails(getDocs(collection(ctx(), name)));
        await assertFails(getDocs(query(collection(ctx(), name), where('userId', '==', uid ?? OWNER_UID))));
        // a document of their own, under a new id and under their own uid
        await assertFails(setDoc(doc(ctx(), `${name}/a-new-one`), make(uid ?? OWNER_UID)));
        await assertFails(setDoc(doc(ctx(), `${name}/${uid ?? OWNER_UID}`), make(uid ?? OWNER_UID)));
        await assertFails(updateDoc(ref, patch));
        await assertFails(updateDoc(ref, { userId: uid ?? 'anyone' }));
        await assertFails(setDoc(ref, patch, { merge: true }));
        await assertFails(deleteDoc(ref));
      });
    }
    it('its posture is written down: ONE block, no read, no write', () => {
      expect(ruleBlocks(RULES_TEXT, block)).toEqual([['allow read, write: if false;']]);
    });
  });
}
