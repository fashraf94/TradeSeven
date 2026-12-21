// test/rules/bugReportsDenials.rules.mjs
//
// Finding H of the open-routes report (approved Dec 21, 2026; built in the scheduler guard's pull request) —
// Firestore security-rules acceptance for the bug reports:
//
//   bugReports/{reportId}   one player's report (ClashBot), written by api/bug-report.js with the Admin SDK
//   bugReports/_counter     the running count behind the CB-NNNN display ids, same writer
//
// Both are server-only now. Before, any signed-in user could create a report, update ANY report (another player's
// included) and read or rewrite the counter. The client never touched them directly: ClashBot and the admin screen
// go through /api/bug-report (src/components/ClashBot/ClashBotWidget.jsx, BugReportAdmin.jsx).
//
// THE CLAIMS:
//   · a signed-in user still reads their own watchlist (a positive control: a misloaded ruleset that denies everything
//     cannot pass this file by failing every request);
//   · nobody can get, list, create, update, merge or delete a report or the counter — the report's own author (a
//     user whose uid is the report's userId), another user, a privileged-claims context or an unauthenticated client;
//   · the rules text carries exactly one deny block for each path, and no other block names the collection.
//
// Not part of the default vitest run (no `.test.` in the filename). Run:
//     npm run test:rules
// which wraps this in `firebase emulators:exec --only firestore`.

import { createHash } from 'node:crypto';
import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { RULES_TEXT, ruleBlocks } from './callRecordsRulesSuite.mjs';

const RULES_SHA256 = createHash('sha256').update(RULES_TEXT).digest('hex');
const AUTHOR_UID = 'bug-author-1';
const OTHER_UID = 'bug-other-2';
const PRIVILEGED_UID = 'bug-admin-3';
const PRIVILEGED_CLAIMS = { admin: true, role: 'service' };
const REPORT_ID = 'report-1';
const LIST = 'watchlists/wl-bug-1';

// As api/bug-report.js writes them (trimmed).
const report = () => ({ userId: AUTHOR_UID, displayId: 'CB-0001', message: 'the chart froze', status: 'new', category: 'bug' });
const counter = () => ({ count: 1 });

let testEnv;
const seed = (path, data) => testEnv.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), path), data); });
const asAuthor = () => testEnv.authenticatedContext(AUTHOR_UID).firestore();
const asAuthorAdmin = () => testEnv.authenticatedContext(AUTHOR_UID, PRIVILEGED_CLAIMS).firestore();
const asOther = () => testEnv.authenticatedContext(OTHER_UID).firestore();
const asPrivileged = () => testEnv.authenticatedContext(PRIVILEGED_UID, PRIVILEGED_CLAIMS).firestore();
const asAnon = () => testEnv.unauthenticatedContext().firestore();

beforeAll(async () => {
  console.log(`[bugReportsDenials] rules text sha256: ${RULES_SHA256}`);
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
  await seed(LIST, { userId: AUTHOR_UID, status: 'committed' });
  await seed(`bugReports/${REPORT_ID}`, report());
  await seed('bugReports/_counter', counter());
});

describe('the suite can tell a grant from a denial (positive control)', () => {
  it('a user reads their own watchlist', async () => {
    await assertSucceeds(getDoc(doc(asAuthor(), LIST)));
  });
});

const EVERYONE = [
  ['the report\'s own author', asAuthor],
  ['the author with an admin claim', asAuthorAdmin],
  ['another signed-in user', asOther],
  ['a privileged-claims context', asPrivileged],
  ['an unauthenticated client', asAnon],
];

describe('bugReports/{reportId}: unreadable and unwritable from every client', () => {
  for (const [who, ctx] of EVERYONE) {
    it(`${who} cannot get, list, create, update, merge or delete a report`, async () => {
      const path = `bugReports/${REPORT_ID}`;
      await assertFails(getDoc(doc(ctx(), path)));
      await assertFails(getDocs(collection(ctx(), 'bugReports')));
      // A create in the exact shape the old rule allowed (a signed-in user, a non-empty string userId).
      await assertFails(setDoc(doc(ctx(), 'bugReports/report-new'), { ...report(), userId: AUTHOR_UID }));
      await assertFails(setDoc(doc(ctx(), 'bugReports/report-new-2'), { ...report(), userId: OTHER_UID }));
      await assertFails(setDoc(doc(ctx(), path), report()));
      await assertFails(updateDoc(doc(ctx(), path), { status: 'resolved' }));
      await assertFails(setDoc(doc(ctx(), path), { message: 'overwritten' }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), path)));
    });
  }
});

describe('bugReports/_counter: unreadable and unwritable from every client', () => {
  for (const [who, ctx] of EVERYONE) {
    it(`${who} cannot get, set, update, merge or delete the counter`, async () => {
      await assertFails(getDoc(doc(ctx(), 'bugReports/_counter')));
      await assertFails(setDoc(doc(ctx(), 'bugReports/_counter'), { count: 0 }));
      await assertFails(updateDoc(doc(ctx(), 'bugReports/_counter'), { count: 999 }));
      await assertFails(setDoc(doc(ctx(), 'bugReports/_counter'), { count: 999 }, { merge: true }));
      await assertFails(deleteDoc(doc(ctx(), 'bugReports/_counter')));
    });
    // Session 2 review (L5-1): beforeEach seeds the counter, so every setDoc above is an UPDATE. A create needs the
    // counter absent; without this row a grant that never names bugReports (`match /{c}/_counter { allow create … }`)
    // passed the whole file.
    it(`${who} cannot create the counter when it is absent`, async () => {
      await testEnv.withSecurityRulesDisabled(async (c) => { await deleteDoc(doc(c.firestore(), 'bugReports/_counter')); });
      await assertFails(setDoc(doc(ctx(), 'bugReports/_counter'), { count: 0 }));
    });
  }
});

describe('the posture is written down', () => {
  it.each([
    ['bugReports/{reportId}', /\/bugReports\/\{reportId\}/],
    ['bugReports/_counter', /\/bugReports\/_counter/],
  ])('ONE %s block: no read, no write', (_name, re) => {
    expect(ruleBlocks(RULES_TEXT, re)).toEqual([['allow read, write: if false;']]);
  });
  it('no other block names the collection', () => {
    expect(RULES_TEXT.match(/match \/bugReports\//g)).toHaveLength(2);
  });
});
