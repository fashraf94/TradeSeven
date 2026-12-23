// test/rules/setupScanDenials.rules.mjs
//
// Beta task 5.2, the setup scan (session 3) — Firestore security-rules acceptance for its four collections:
//
//   setupScanRows/{night_symbol_family}    one stock's answer on one night
//   setupScanCases/{night_symbol_family}   one setup, followed to its end
//   setupScanNights/{night_family}         one night's counts
//   setupScanState/{family}                how far a family's nights go
//
// All four are server-only and hold no player's data.
//
// THE CLAIMS:
//   · a player can still read their own research record (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody — a signed-in player, a privileged-claims context or an unauthenticated client — can get, list, query, create,
//     update, merge or delete a document of any of the four;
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

const PLAYER_UID = 'scan-player-1';
const PRIVILEGED_UID = 'scan-admin-2';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const NIGHT = '2026-12-21';
const RECORD = 'researchWork/sr_3c2b1a09-8f7e-4d6c-9b5a-000000000052';

const STORES = [
  ['setupScanRows', `${NIGHT}_AAPL_tf1`, { session: NIGHT, symbol: 'AAPL', family: 'tf1', answer: 'setup' }, { answer: 'nothing_yet' }, 'symbol', 'AAPL', /\/setupScanRows\/\{rowId\}/],
  ['setupScanCases', `${NIGHT}_AAPL_tf1`, { signalSession: NIGHT, symbol: 'AAPL', family: 'tf1', followed: true, ending: null }, { ending: { kind: 'stop' } }, 'symbol', 'AAPL', /\/setupScanCases\/\{caseId\}/],
  ['setupScanNights', `${NIGHT}_tf1`, { night: NIGHT, family: 'tf1', status: 'finished' }, { status: 'waiting' }, 'family', 'tf1', /\/setupScanNights\/\{nightId\}/],
  ['setupScanState', 'tf1', { family: 'tf1', lastFinished: NIGHT }, { lastFinished: null }, 'family', 'tf1', /\/setupScanState\/\{family\}/],
];

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const EVERYONE = [
  ['a signed-in player', () => testEnv.authenticatedContext(PLAYER_UID).firestore(), PLAYER_UID],
  ['a privileged-claims context', () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore(), PRIVILEGED_UID],
  ['an unauthenticated client', () => testEnv.unauthenticatedContext().firestore(), null],
];

beforeAll(async () => {
  console.log(`[setupScanDenials] rules text sha256: ${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [emuHost, emuPort] = host.split(':');
  testEnv = await initializeTestEnvironment({ projectId: 'demo-tradeseven-rules', firestore: { rules: RULES_TEXT, host: emuHost, port: Number(emuPort) } });
});
afterAll(async () => { await testEnv?.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  for (const [name, id, data] of STORES) await seed(`${name}/${id}`, data);
  await seed(RECORD, { researchWorkId: RECORD.split('/')[1], userId: PLAYER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('a player reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(PLAYER_UID).firestore(), RECORD)));
  });
});

for (const [name, id, data, patch, field, value, block] of STORES) {
  describe(`${name}: unreadable and unwritable from the client`, () => {
    for (const [who, ctx, uid] of EVERYONE) {
      it(`${who} cannot get, list or query one, nor create, update, merge or delete one`, async () => {
        const ref = doc(ctx(), `${name}/${id}`);
        await assertFails(getDoc(ref));
        await assertFails(getDocs(collection(ctx(), name)));
        await assertFails(getDocs(query(collection(ctx(), name), where(field, '==', value))));
        await assertFails(setDoc(doc(ctx(), `${name}/a-new-one`), data));
        // marked as their own, under their own uid
        await assertFails(setDoc(doc(ctx(), `${name}/${uid ?? PLAYER_UID}`), { ...data, userId: uid ?? PLAYER_UID }));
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
