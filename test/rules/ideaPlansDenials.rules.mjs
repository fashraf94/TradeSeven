// test/rules/ideaPlansDenials.rules.mjs
//
// Beta task 2.1, the plan file (ruling R4) — Firestore security-rules acceptance for its two collections:
//
//   ideaPlans/{planId}       one player's plan
//   ideaPlanIndex/{uid}      the player's counter of the plans they follow
//
// Both are server-only (the build prompt's rule 6: nothing about a plan is readable from the client's database rules).
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies
//     everything cannot pass this file by failing every request). Beta task 2.4 (ruling R4) denied the client the
//     research session, which this control read before; the record stays readable by its owner;
//   · nobody — the owner included, another user, a privileged-claims context or an unauthenticated client — can get,
//     list, query, create, update, merge or delete a plan or a counter, the owner's own or anyone's;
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

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const OWNER_UID = 'plan-owner-1';
const OTHER_UID = 'plan-intruder-2';
const PRIVILEGED_UID = 'plan-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const PLAN_ID = '3c2b1a09-8f7e-4d6c-9b5a-000000000001';
const PLAN = `ideaPlans/${PLAN_ID}`;
const OTHER_PLAN = 'ideaPlans/3c2b1a09-8f7e-4d6c-9b5a-000000000002';
const INDEX = `ideaPlanIndex/${OWNER_UID}`;
const OTHER_INDEX = `ideaPlanIndex/${OTHER_UID}`;
const RECORD = `researchWork/sr_${PLAN_ID}`;

// The plan as the store writes it (api/_utils/ideaPlans/model.js planOf), trimmed to what the rules could look at.
const plan = (userId, planId = PLAN_ID) => ({
  schema: 'fantasytrades.plan/1', planId, userId, rev: 1, createdAt: '2026-12-16T19:00:00.000Z', updatedAt: '2026-12-16T19:00:00.000Z',
  source: { sessionId: planId, researchWorkId: `sr_${planId}` }, status: 'following', ended: null,
  choice: { symbol: 'DE', name: 'Deere & Company', by: 'ticker', fromContext: false, option: 'follow', at: '2026-12-16T19:00:00.000Z' },
  health: { state: 'not_checked', at: null, reason: null }, wordsVersion: 1, bookIdeaId: null,
});
const counter = (userId, ids) => ({ userId, following: ids, updatedAt: '2026-12-16T19:00:00.000Z' });

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const asOwner = () => testEnv.authenticatedContext(OWNER_UID).firestore();
const asOther = () => testEnv.authenticatedContext(OTHER_UID).firestore();
const asPrivileged = () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore();
const asAnon = () => testEnv.unauthenticatedContext().firestore();
const EVERYONE = [
  ['the owner', asOwner, OWNER_UID],
  ['another user', asOther, OTHER_UID],
  ['a privileged-claims context', asPrivileged, PRIVILEGED_UID],
  ['an unauthenticated client', asAnon, null],
];

beforeAll(async () => {
  console.log(`[ideaPlansDenials] rules text sha256: ${RULES_SHA256}`);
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
  await seed(PLAN, plan(OWNER_UID));
  await seed(OTHER_PLAN, plan(OTHER_UID, '3c2b1a09-8f7e-4d6c-9b5a-000000000002'));
  await seed(INDEX, counter(OWNER_UID, [PLAN_ID]));
  await seed(OTHER_INDEX, counter(OTHER_UID, ['3c2b1a09-8f7e-4d6c-9b5a-000000000002']));
  await seed(RECORD, { researchWorkId: `sr_${PLAN_ID}`, userId: OWNER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('the owner reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(asOwner(), RECORD)));
  });
});

describe('a plan is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query a plan, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), PLAN)));
      await assertFails(getDoc(doc(ctx(), OTHER_PLAN)));
      await assertFails(getDocs(collection(ctx(), 'ideaPlans')));
      await assertFails(getDocs(query(collection(ctx(), 'ideaPlans'), where('userId', '==', OWNER_UID))));
      if (uid) await assertFails(getDocs(query(collection(ctx(), 'ideaPlans'), where('userId', '==', uid))));
      await assertFails(setDoc(doc(ctx(), 'ideaPlans/3c2b1a09-8f7e-4d6c-9b5a-000000000003'), plan(uid ?? OWNER_UID, '3c2b1a09-8f7e-4d6c-9b5a-000000000003')));
      await assertFails(updateDoc(doc(ctx(), PLAN), { status: 'ended' }));
      await assertFails(updateDoc(doc(ctx(), PLAN), { userId: uid ?? 'anyone' }));
      await assertFails(setDoc(doc(ctx(), PLAN), { rev: 9 }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), PLAN)));
    });
  }
});

describe('the counter is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot read or write the owner's counter, another's, or their own`, async () => {
      await assertFails(getDoc(doc(ctx(), INDEX)));
      await assertFails(getDoc(doc(ctx(), OTHER_INDEX)));
      await assertFails(getDocs(collection(ctx(), 'ideaPlanIndex')));
      await assertFails(setDoc(doc(ctx(), INDEX), counter(OWNER_UID, [])));
      await assertFails(updateDoc(doc(ctx(), INDEX), { following: [] }));
      await assertFails(setDoc(doc(ctx(), INDEX), { following: [] }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), INDEX)));
      if (uid) await assertFails(setDoc(doc(ctx(), `ideaPlanIndex/${uid}`), counter(uid, [])));
    });
  }
});

describe('the posture is written down', () => {
  it('ONE plan block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/ideaPlans\/\{planId\}/)).toEqual([['allow read, write: if false;']]);
  });
  it('ONE counter block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/ideaPlanIndex\/\{uid\}/)).toEqual([['allow read, write: if false;']]);
  });
});
