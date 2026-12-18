// test/rules/playerNoticesDenials.rules.mjs
//
// Beta task 2.4, invited players (ruling R6 of 17 Dec 2026): Firestore security-rules acceptance for the notice's
// record, playerNotices/{uid} ({ userId, version, acceptedAt }), written only by /api/forge/shared-research through the
// Admin SDK (api/_utils/invitedPlayers/notice.js) with the uid from the signed-in request.
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies
//     everything cannot pass this file by failing every request);
//   · nobody — the owner included, another user, a privileged-claims context or an unauthenticated client — can get,
//     list or query a notice record, nor create, update, merge or delete one, the owner's own or anyone's (so no client
//     can record an acceptance the route did not);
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

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const OWNER_UID = 'notice-owner-1';
const OTHER_UID = 'notice-intruder-2';
const PRIVILEGED_UID = 'notice-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const NOTICE = `playerNotices/${OWNER_UID}`;
const OTHER_NOTICE = `playerNotices/${OTHER_UID}`;
const RECORD_ID = 'sr_3c2b1a09-8f7e-4d6c-9b5a-000000000071';
const RECORD = `researchWork/${RECORD_ID}`;

// The record as the route writes it (api/_utils/invitedPlayers/notice.js acceptNotice).
const notice = (userId, version = 1) => ({ userId, version, acceptedAt: '2026-12-18T19:00:00.000Z' });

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
  console.log(`[playerNoticesDenials] rules text sha256: ${RULES_SHA256}`);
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
  await seed(NOTICE, notice(OWNER_UID));
  await seed(OTHER_NOTICE, notice(OTHER_UID));
  await seed(RECORD, { researchWorkId: RECORD_ID, userId: OWNER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('the owner reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(asOwner(), RECORD)));
  });
});

describe('a notice record is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query one, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), NOTICE)));
      await assertFails(getDoc(doc(ctx(), OTHER_NOTICE)));
      await assertFails(getDocs(collection(ctx(), 'playerNotices')));
      await assertFails(getDocs(query(collection(ctx(), 'playerNotices'), where('userId', '==', OWNER_UID))));
      if (uid) await assertFails(getDocs(query(collection(ctx(), 'playerNotices'), where('userId', '==', uid))));
      if (uid) await assertFails(setDoc(doc(ctx(), `playerNotices/${uid}`), notice(uid, 2)));
      await assertFails(setDoc(doc(ctx(), 'playerNotices/notice-new-4'), notice('notice-new-4')));
      await assertFails(updateDoc(doc(ctx(), NOTICE), { version: 2 }));
      await assertFails(setDoc(doc(ctx(), NOTICE), { version: 2 }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), NOTICE)));
    });
  }
});

describe('the posture is written down', () => {
  it('ONE notice block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/playerNotices\/\{uid\}/)).toEqual([['allow read, write: if false;']]);
  });
});
