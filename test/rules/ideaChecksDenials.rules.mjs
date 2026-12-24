// test/rules/ideaChecksDenials.rules.mjs
//
// Beta task 3.2, the check on a followed plan — Firestore security-rules acceptance for its two collections:
//
//   ideaChecks/{checkId}     one check's whole record, written only by the nightly job; never read by a player's route
//   ideaUpdates/{updateId}   what a player may read of one check, through the server (task 3.3's route), never a client
//
// Both are server-only.
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody — the plan's owner included, another user, a privileged-claims context or an unauthenticated client — can
//     get, list, query, create, update, merge or delete a document of either;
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
import { IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION, CHECK_RUN_SCHEMA_ID, UPDATE_SCHEMA_ID, checkIdOf, updateIdOf } from '../../api/_utils/planChecks/model.js';

const OWNER_UID = 'check-owner-1';
const OTHER_UID = 'check-intruder-2';
const PRIVILEGED_UID = 'check-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const PLAN_ID = '3c2b1a09-8f7e-4d6c-9b5a-000000000032';
const NIGHT = '2026-12-15';
const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const UPDATE_ID = updateIdOf(CHECK_ID);
const RECORD = `researchWork/sr_${PLAN_ID}`;

// Each document as the store writes it, trimmed to what the rules could look at: the owner's id is on both.
const check = (userId) => ({ schema: CHECK_RUN_SCHEMA_ID, checkId: CHECK_ID, planId: PLAN_ID, userId, ownerId: userId, night: NIGHT, state: 'done', applied: true, result: 'quiet' });
const update = (userId) => ({ schema: UPDATE_SCHEMA_ID, updateId: UPDATE_ID, checkId: CHECK_ID, planId: PLAN_ID, userId, ownerId: userId, night: NIGHT, result: 'quiet', line: { text: 'A made-up line.', by: 'code', code: 'quiet' } });
const STORES = [
  [IDEA_CHECKS_COLLECTION, CHECK_ID, check, { state: 'running' }, /\/ideaChecks\/\{checkId\}/],
  [IDEA_UPDATES_COLLECTION, UPDATE_ID, update, { result: 'strained' }, /\/ideaUpdates\/\{updateId\}/],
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
  console.log(`[ideaChecksDenials] rules text sha256: ${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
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
