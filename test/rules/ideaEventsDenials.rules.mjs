// test/rules/ideaEventsDenials.rules.mjs
//
// Beta task 2.2, the event record, session 2 (the founder's go of 17 Dec 2026, section 2.7) — Firestore security-rules
// acceptance for its one collection:
//
//   ideaEvents/{entryId}     one entry of one player's record of an idea (append only, written by the server)
//
// It is server-only (the build prompt: "Nothing in the new store is readable from the client's database rules").
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies
//     everything cannot pass this file by failing every request). Beta task 2.4 (ruling R4) denied the client the
//     research session, which this control read before; the record stays readable by its owner;
//   · nobody — the owner included, another user, a privileged-claims context or an unauthenticated client — can get,
//     list or query an entry (by player, or by player and form, as the server's reader asks, or as a collection group),
//     nor create, update, merge or delete one, the owner's own or anyone's;
//   · the rules text carries exactly one deny block for it.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, collectionGroup, getDocs, query, where } from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const OWNER_UID = 'event-owner-1';
const OTHER_UID = 'event-intruder-2';
const PRIVILEGED_UID = 'event-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const SESSION_ID = '3c2b1a09-8f7e-4d6c-9b5a-000000000061';
const OTHER_SESSION_ID = '3c2b1a09-8f7e-4d6c-9b5a-000000000062';
const STORE = 'ideaEvents';
// an entry's id is a SHA-256 in hex (api/_utils/ideaEvents/model.js eventIdOf)
const idOf = (n) => createHash('sha256').update(`entry-${n}`).digest('hex');
const ENTRY = `${STORE}/${idOf(1)}`;
const OTHER_ENTRY = `${STORE}/${idOf(2)}`;
const RECORD = `researchWork/sr_${SESSION_ID}`;

// An entry as the store writes it (api/_utils/ideaEvents/model.js entryOf), trimmed to what the rules could look at.
const entry = (userId, sessionId, n) => ({
  schema: 'fantasytrades.event/1', entryId: idOf(n), userId, at: '2026-12-17T15:00:00.000Z', seq: 17660833600000, sessionId,
  researchWorkId: `sr_${sessionId}`, stepId: null, kind: 'plan_stopped', by: 'player', detail: { planId: sessionId },
  summary: 'A line.', run: null, removed: null, work: null,
});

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
  console.log(`[ideaEventsDenials] rules text sha256: ${RULES_SHA256}`);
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
  await seed(ENTRY, entry(OWNER_UID, SESSION_ID, 1));
  await seed(OTHER_ENTRY, entry(OTHER_UID, OTHER_SESSION_ID, 2));
  await seed(RECORD, { researchWorkId: `sr_${SESSION_ID}`, userId: OWNER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('the owner reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(asOwner(), RECORD)));
  });
});

describe('an entry is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query an entry, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), ENTRY)));
      await assertFails(getDoc(doc(ctx(), OTHER_ENTRY)));
      await assertFails(getDocs(collection(ctx(), STORE)));
      await assertFails(getDocs(query(collection(ctx(), STORE), where('userId', '==', OWNER_UID))));
      // the server reader's own query: one player's entries of one form
      await assertFails(getDocs(query(collection(ctx(), STORE), where('userId', '==', OWNER_UID), where('sessionId', '==', SESSION_ID))));
      if (uid) await assertFails(getDocs(query(collection(ctx(), STORE), where('userId', '==', uid))));
      // a collection-group query, past any match on the path (review C3)
      await assertFails(getDocs(collectionGroup(ctx(), STORE)));
      await assertFails(getDocs(query(collectionGroup(ctx(), STORE), where('userId', '==', uid ?? OWNER_UID))));
      await assertFails(setDoc(doc(ctx(), `${STORE}/${idOf(3)}`), entry(uid ?? OWNER_UID, SESSION_ID, 3)));
      await assertFails(updateDoc(doc(ctx(), ENTRY), { summary: 'Another line.' }));
      await assertFails(updateDoc(doc(ctx(), ENTRY), { userId: uid ?? 'anyone' }));
      await assertFails(setDoc(doc(ctx(), ENTRY), { removed: [] }, { merge: true }));
      await assertFails(setDoc(doc(ctx(), ENTRY), entry(uid ?? OWNER_UID, SESSION_ID, 1)));
      await assertFails(deleteDoc(doc(ctx(), ENTRY)));
      await assertFails(deleteDoc(doc(ctx(), OTHER_ENTRY)));
    });
  }
});

describe('the posture is written down', () => {
  it('ONE entry block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/ideaEvents\/\{entryId\}/)).toEqual([['allow read, write: if false;']]);
  });
});
