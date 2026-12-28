// test/rules/usersOwnerRead.rules.mjs
//
// Pilot audit, item A (Dec 2026): users/{userId} is read by its OWN account and no other. The profile holds the
// player's e-mail, and the old rule let any signed-in account read every one of them, singly or as a list. Proves
// against the REAL rules engine that:
//
//   · another player's profile is refused, whether it exists or not;
//   · a list of the profiles is refused, in every shape: all of them, by e-mail, or "only mine";
//   · a visitor is refused;
//   · a player reads their own (the control that keeps the rows above from passing on broken rules);
//   · a player whose profile is missing may ask for it and make it, in one transaction: the repair of a sign-up that
//     broke halfway (item G, src/firebase/authService.js) needs exactly that;
//   · nobody writes another's, or deletes any: unchanged.
//
// MUTATION CHECK: put `allow read: if request.auth != null;` back → the first two rows red.
//
// Rules are published by hand and do nothing until then. Point COMPOSITION_RULES_TEXT_PATH at the published text to
// prove the LIVE rules afterwards (the siblings' knob).
//
// Not part of the default vitest run (no `.test.` in the filename). Run:  npm run test:rules

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, limit, getDocs, documentId, runTransaction,
} from 'firebase/firestore';

const RULES_PATH = process.env.COMPOSITION_RULES_TEXT_PATH
  ? resolve(process.env.COMPOSITION_RULES_TEXT_PATH)
  : resolve(dirname(fileURLToPath(import.meta.url)), '../../firestore.rules');
const RULES_TEXT = readFileSync(RULES_PATH, 'utf8');

const ADA = 'users-ada-1';
const BEN = 'users-ben-2';
const NEW = 'users-new-3';                 // an account with no profile yet
const profile = (uid) => ({
  _v: 1, auth: { uid, email: `${uid}@example.com` }, profile: { username: uid, displayName: uid }, stats: { xp: 0 }, archived: false,
});

let testEnv;
const as = (uid) => testEnv.authenticatedContext(uid).firestore();
const asVisitor = () => testEnv.unauthenticatedContext().firestore();

beforeAll(async () => {
  console.log(`[usersOwnerRead] rules text: ${RULES_PATH} sha256=${createHash('sha256').update(RULES_TEXT).digest('hex')}`);
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  testEnv = await initializeTestEnvironment({ projectId: 'demo-tradeseven-rules', firestore: { rules: RULES_TEXT, host, port: Number(port) } });
});
afterAll(async () => { if (testEnv) await testEnv.cleanup(); });
beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    for (const uid of [ADA, BEN]) await setDoc(doc(ctx.firestore(), 'users', uid), profile(uid));
  });
});

describe('users/{userId} — a signed-in account reads its own profile and no other', () => {
  it('another player\'s profile is refused, and so is asking whether one exists', async () => {
    await assertFails(getDoc(doc(as(BEN), 'users', ADA)));
    await assertFails(getDoc(doc(as(ADA), 'users', BEN)));
    await assertFails(getDoc(doc(as(BEN), 'users', NEW)));
  });

  it('a list of profiles is refused, in every shape', async () => {
    const users = collection(as(BEN), 'users');
    await assertFails(getDocs(users));
    await assertFails(getDocs(query(users, limit(1))));
    await assertFails(getDocs(query(users, where('auth.email', '==', `${ADA}@example.com`))));
    await assertFails(getDocs(query(users, where(documentId(), 'in', [ADA, BEN]))));
  });

  it('a visitor who is not signed in is refused', async () => {
    await assertFails(getDoc(doc(asVisitor(), 'users', ADA)));
    await assertFails(getDocs(collection(asVisitor(), 'users')));
  });

  it('a player reads their own, e-mail and all', async () => {
    const snap = await assertSucceeds(getDoc(doc(as(ADA), 'users', ADA)));
    expect(snap.data()).toEqual(profile(ADA));
  });

  it('a player with no profile is told there is none, and makes it in one transaction', async () => {
    const db = as(NEW);
    const mine = doc(db, 'users', NEW);
    expect((await assertSucceeds(getDoc(mine))).exists()).toBe(false);
    await assertSucceeds(runTransaction(db, async (tx) => {
      const found = await tx.get(mine);
      if (!found.exists()) tx.set(mine, profile(NEW));
    }));
    expect((await getDoc(mine)).data()).toEqual(profile(NEW));
  });

  it('nobody makes or changes another\'s profile, or deletes any; a player still updates their own', async () => {
    await assertFails(setDoc(doc(as(BEN), 'users', NEW), profile(NEW)));
    await assertFails(updateDoc(doc(as(BEN), 'users', ADA), { 'profile.displayName': 'taken over' }));
    await assertFails(updateDoc(doc(asVisitor(), 'users', ADA), { 'profile.displayName': 'taken over' }));
    await assertFails(deleteDoc(doc(as(ADA), 'users', ADA)));
    await assertSucceeds(updateDoc(doc(as(ADA), 'users', ADA), { 'auth.lastLoginAt': 'now', updatedAt: 'now' }));
  });
});
