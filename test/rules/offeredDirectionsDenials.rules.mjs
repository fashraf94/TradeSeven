// test/rules/offeredDirectionsDenials.rules.mjs
//
// Pilot build S2, offered directions — Firestore security-rules acceptance for its one collection:
//
//   offeredDirectionNights/{night}   one market night's three offered directions, with the facts they were chosen on
//
// It is server-only and holds no player's data.
//
// THE CLAIMS:
//   · a player can still read their own research record (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody — a signed-in player, a privileged-claims context or an unauthenticated client — can get, list, query, create,
//     update, merge or delete a night;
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

const PLAYER_UID = 'offered-player-1';
const PRIVILEGED_UID = 'offered-admin-2';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const NIGHT = '2026-12-22';
const RECORD = 'researchWork/sr_3c2b1a09-8f7e-4d6c-9b5a-0000000000d2';
const STORE = 'offeredDirectionNights';
const DATA = {
  schemaVersion: 1,
  version: 'offered-directions/1',
  night: NIGHT,
  createdAt: '2026-12-23T15:00:00.000Z',
  offered: [
    { slot: 1, id: 'oil-and-gas-production', whyCode: 'sector_move', blanks: { sectorId: 'XLE', sectorTenths: 64, marketTenths: 11 } },
    { slot: 2, id: 'card-payments', whyCode: 'unusual_moves', blanks: { sectorId: 'XLF', count: 9, listed: 398 } },
    { slot: 3, id: 'nuclear-power', whyCode: null, blanks: null },
  ],
  missing: [],
};
const PATCH = { offered: [] };

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const EVERYONE = [
  ['a signed-in player', () => testEnv.authenticatedContext(PLAYER_UID).firestore(), PLAYER_UID],
  ['a privileged-claims context', () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore(), PRIVILEGED_UID],
  ['an unauthenticated client', () => testEnv.unauthenticatedContext().firestore(), null],
];

beforeAll(async () => {
  console.log(`[offeredDirectionsDenials] rules text sha256: ${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [emuHost, emuPort] = host.split(':');
  testEnv = await initializeTestEnvironment({ projectId: 'demo-tradeseven-rules', firestore: { rules: RULES_TEXT, host: emuHost, port: Number(emuPort) } });
});
afterAll(async () => { await testEnv?.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  await seed(`${STORE}/${NIGHT}`, DATA);
  await seed(RECORD, { researchWorkId: RECORD.split('/')[1], userId: PLAYER_UID, origin: 'shared_research', state: 'open' });
});

describe('the positive control: the ruleset is loaded and admits what it should', () => {
  it('a player reads their own research record', async () => {
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(PLAYER_UID).firestore(), RECORD)));
  });
  it('the night is there to be refused: with the rules off it reads back', async () => {
    let read = null;
    await testEnv.withSecurityRulesDisabled(async (ctx) => { read = (await getDoc(doc(ctx.firestore(), `${STORE}/${NIGHT}`))).data(); });
    expect(read).toEqual(DATA);
  });
});

describe(`${STORE}: unreadable and unwritable from the client`, () => {
  for (const [who, ctx, uid] of EVERYONE) {
    it(`${who} cannot get, list or query one, nor create, update, merge or delete one`, async () => {
      const ref = doc(ctx(), `${STORE}/${NIGHT}`);
      await assertFails(getDoc(ref));
      await assertFails(getDocs(collection(ctx(), STORE)));
      await assertFails(getDocs(query(collection(ctx(), STORE), where('night', '==', NIGHT))));
      await assertFails(setDoc(doc(ctx(), `${STORE}/2026-12-23`), { ...DATA, night: '2026-12-23' }));
      // marked as their own, under their own uid
      await assertFails(setDoc(doc(ctx(), `${STORE}/${uid ?? PLAYER_UID}`), { ...DATA, userId: uid ?? PLAYER_UID }));
      await assertFails(updateDoc(ref, PATCH));
      await assertFails(updateDoc(ref, { userId: uid ?? 'anyone' }));
      await assertFails(setDoc(ref, PATCH, { merge: true }));
      await assertFails(deleteDoc(ref));
    });
  }
  it('its posture is written down: ONE block, no read, no write', () => {
    expect(ruleBlocks(RULES_TEXT, /\/offeredDirectionNights\/\{night\}/)).toEqual([['allow read, write: if false;']]);
  });
});
