// test/rules/playerSpendDenials.rules.mjs
//
// Beta task 2.3, the player's monthly limit (sessions 1 and 2) — Firestore security-rules acceptance for its four stores:
//
//   playerSpend/{uid}                one player's monthly ledger
//   playerSpend/{uid}/ops/{opId}     that player's reservations
//   playerSpendConfig/{doc}          the master switch for paid calls
//   playerSpendRefusals/{docId}      the count of refused steps, by player and month (session 2)
//
// All four are server-only (the build prompt's rule 9: nothing in the new store is readable or writable from the
// client's database rules). A rule on a document does not reach its subcollection, so the reservations are tested on
// their own.
//
// THE CLAIMS:
//   · the owner can still read their own research record (a positive control: a misloaded ruleset that denies
//     everything cannot pass this file by failing every request). The invited players' task (ruling R4) denied
//     the client the research session, which this control read before; the record stays readable by its owner;
//   · nobody — the owner included, another user, a privileged-claims context or an unauthenticated client — can get,
//     list, query, create, update, merge or delete a ledger, a reservation, the switch or a refusal count, the owner's
//     own or anyone's;
//   · the rules text carries exactly one deny block for each.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, collectionGroup, getDocs, query, where,
} from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const OWNER_UID = 'spend-owner-1';
const OTHER_UID = 'spend-intruder-2';
const PRIVILEGED_UID = 'spend-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const LEDGER = `playerSpend/${OWNER_UID}`;
const OTHER_LEDGER = `playerSpend/${OTHER_UID}`;
const OP = `${LEDGER}/ops/step-1`;
const OTHER_OP = `${OTHER_LEDGER}/ops/step-9`;
const SWITCH = 'playerSpendConfig/switch';
const COUNT = `playerSpendRefusals/2026-12_${OWNER_UID}`;
const OTHER_COUNT = `playerSpendRefusals/2026-12_${OTHER_UID}`;
const RECORD = 'researchWork/sr_3c2b1a09-8f7e-4d6c-9b5a-000000000001';

// The documents as the ledger writes them (api/_utils/playerSpend/ledger.js), trimmed to what the rules could look at.
const ledger = (uid) => ({ v: 1, uid, current: { month: '2026-12', reservedUsd: 0, settledUsd: 0, lines: {} }, lastMonth: null, open: {}, updatedAt: '2026-12-17T15:00:00.000Z' });
const op = (uid, opId) => ({ v: 1, uid, opId, sessionId: 's1', line: 'research_forms', purpose: 'form_step', month: '2026-12', state: 'reserved', reservedAt: '2026-12-17T15:00:00.000Z' });
// The refusal count as refusals.js writes it (session 2).
const count = (uid) => ({ v: 1, uid, month: '2026-12', counts: { month_limit: 1 }, updatedAt: '2026-12-17T15:00:00.000Z' });

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const unseed = (path) => testEnv.withSecurityRulesDisabled(async (ctx) => { await deleteDoc(doc(ctx.firestore(), path)); });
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
  console.log(`[playerSpendDenials] rules text sha256: ${RULES_SHA256}`);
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
  await seed(LEDGER, ledger(OWNER_UID));
  await seed(OTHER_LEDGER, ledger(OTHER_UID));
  await seed(OP, op(OWNER_UID, 'step-1'));
  await seed(OTHER_OP, op(OTHER_UID, 'step-9'));
  await seed(SWITCH, { paidCalls: 'running' });
  await seed(COUNT, count(OWNER_UID));
  await seed(OTHER_COUNT, count(OTHER_UID));
  await seed(RECORD, { researchWorkId: 'sr_3c2b1a09-8f7e-4d6c-9b5a-000000000001', userId: OWNER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('the owner reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(asOwner(), RECORD)));
  });
});

describe('a ledger is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query a ledger, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), LEDGER)));
      await assertFails(getDoc(doc(ctx(), OTHER_LEDGER)));
      await assertFails(getDocs(collection(ctx(), 'playerSpend')));
      await assertFails(getDocs(query(collection(ctx(), 'playerSpend'), where('uid', '==', OWNER_UID))));
      if (uid) {
        await assertFails(getDoc(doc(ctx(), `playerSpend/${uid}`)));
        await assertFails(setDoc(doc(ctx(), `playerSpend/${uid}`), ledger(uid)));
        // Their own ledger where none exists yet: a create, not an update of a seeded one.
        await unseed(`playerSpend/${uid}`);
        await assertFails(setDoc(doc(ctx(), `playerSpend/${uid}`), ledger(uid)));
        await seed(`playerSpend/${uid}`, ledger(uid));
      }
      await assertFails(setDoc(doc(ctx(), 'playerSpend/spend-new-4'), ledger('spend-new-4')));
      await assertFails(updateDoc(doc(ctx(), LEDGER), { 'current.settledUsd': 0 }));
      await assertFails(setDoc(doc(ctx(), LEDGER), { open: {} }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), LEDGER)));
    });
  }
});

describe('a reservation is unreadable and unwritable from the client, the owner\'s own included', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query a reservation, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), OP)));
      await assertFails(getDoc(doc(ctx(), OTHER_OP)));
      await assertFails(getDocs(collection(ctx(), `${LEDGER}/ops`)));
      await assertFails(getDocs(query(collectionGroup(ctx(), 'ops'), where('uid', '==', OWNER_UID))));
      if (uid) await assertFails(getDocs(collection(ctx(), `playerSpend/${uid}/ops`)));
      await assertFails(setDoc(doc(ctx(), `${LEDGER}/ops/step-2`), op(OWNER_UID, 'step-2')));
      await assertFails(updateDoc(doc(ctx(), OP), { state: 'released' }));
      await assertFails(setDoc(doc(ctx(), OP), { chargeUsd: 0 }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), OP)));
    });
  }
});

describe('the master switch is unreadable and unwritable from the client', () => {
  for (const [who, ctx] of EVERYONE) {
    it(`${who} cannot read the switch, list its collection, or set, stop, merge or delete it`, async () => {
      await assertFails(getDoc(doc(ctx(), SWITCH)));
      await assertFails(getDocs(collection(ctx(), 'playerSpendConfig')));
      await assertFails(setDoc(doc(ctx(), SWITCH), { paidCalls: 'stopped' }));
      await assertFails(updateDoc(doc(ctx(), SWITCH), { paidCalls: 'running' }));
      await assertFails(setDoc(doc(ctx(), SWITCH), { paidCalls: 'running' }, { merge: true }));
      await assertFails(setDoc(doc(ctx(), 'playerSpendConfig/other'), { paidCalls: 'running' }));
      await assertFails(deleteDoc(doc(ctx(), SWITCH)));
    });
  }
});

describe('a refusal count is unreadable and unwritable from the client, the owner\'s own included (session 2)', () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query a refusal count, nor create, update, merge or delete one`, async () => {
      await assertFails(getDoc(doc(ctx(), COUNT)));
      await assertFails(getDoc(doc(ctx(), OTHER_COUNT)));
      await assertFails(getDocs(collection(ctx(), 'playerSpendRefusals')));
      await assertFails(getDocs(query(collection(ctx(), 'playerSpendRefusals'), where('uid', '==', OWNER_UID))));
      if (uid) {
        const own = `playerSpendRefusals/2026-12_${uid}`;
        await assertFails(getDoc(doc(ctx(), own)));
        await unseed(own);
        await assertFails(setDoc(doc(ctx(), own), count(uid)));
        await seed(own, count(uid));
      }
      await assertFails(setDoc(doc(ctx(), 'playerSpendRefusals/2026-12_spend-new-4'), count('spend-new-4')));
      await assertFails(updateDoc(doc(ctx(), COUNT), { 'counts.month_limit': 0 }));
      await assertFails(setDoc(doc(ctx(), COUNT), { counts: {} }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), COUNT)));
    });
  }
});

describe('the posture is written down', () => {
  it('ONE ledger block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/playerSpend\/\{uid\}/)).toEqual([['allow read, write: if false;']]);
  });
  it('ONE reservation block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/playerSpend\/\{uid\}\/ops\/\{opId\}/)).toEqual([['allow read, write: if false;']]);
  });
  it('ONE switch block: no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/playerSpendConfig\/\{doc\}/)).toEqual([['allow read, write: if false;']]);
  });
  it('ONE refusal-count block: no read, no write (session 2)', () => {
    expect(ruleBlocks(RULES_TEXT, /\/playerSpendRefusals\/\{docId\}/)).toEqual([['allow read, write: if false;']]);
  });
});
