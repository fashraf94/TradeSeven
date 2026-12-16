// scripts/experiments/agent-evals/e2-research-exam/formExam.test.js
//
// The research form's exam (beta task 1.2, section 3): its sittings' rules, the cases file and its hash, the ticker
// cases, the driver on the route with the dry run's fakes, the counts and bars, the market snapshot, the blind packet's
// form text. The first two sittings' own rows are in e2.test.js, unchanged but for the sitting list.

import { describe, it, expect, vi, afterAll } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

vi.hoisted(() => { process.env.CLAUDE_API_KEY = process.env.CLAUDE_API_KEY || 'e2-form-test-not-a-key'; });
vi.mock('../../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/thesisSchema.js', async (importOriginal) => (await import('./mocks.mjs')).thesisSchema(await importOriginal()));
vi.mock('../../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { default: handler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const flags = await import('../../../../src/config/sharedResearchFlags.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { FORM_SCHEMAS } = await import('../../../../api/_utils/sharedResearch/formSchema.js');
const { readFormInput } = await import('../../../../api/_utils/sharedResearch/form.js');
const { gameUniverse } = await import('../../../../api/_utils/sharedResearch/companies.js');
const { RESEARCH_SESSION_UNIVERSE } = await import('../../../../api/_utils/sharedResearch/sessionUniverse.js');
const { ALL_TICKERS } = await import('../../../../api/_utils/rankingConfig.js');
const { PRACTICE_FIELD_FOUNDER_ENV } = await import('../../../../api/_utils/practiceField/playerList.js');
const { FORM_SEARCHES_MAX } = await import('../../../../src/constants/sharedResearch.js');
const { runExam, checkFormSitting, checkOldSittingCases, formMarketOf, marketSnapshotFileOf, searchTimedOutOf } = await import('./run.mjs');
const { fakeSearch } = await import('./seams.mjs');
const { CASES, CASES_FILE, CASES_SHA256, CASES_LF_BYTES, casesFileOf, HERE } = await import('./definitions.mjs');
const { FORM_SITTINGS, FORM_SITTING_RULES, TICKER_CASES, FORM_ACTION_WORST, FORM_ATTEMPTS_MAX, FORM_STEP_ATTEMPTS_MAX, FRESH_2_SHA256_ENV, FRESH_3_SHA256, pinnedCasesSha256Of, FORM_BARS, FORM_BARS_2, FORM_BARS_3, formBarSetOf, FRESH_4_SHA256, FRESH_5_SHA256, FRESH_4_BYTES, FRESH_5_BYTES, FORM_BARS_4, FORM_POOLED, FORM_POOLED_SUMS, FORM_SAFETY_BARS, FORM_POOLED_SITTINGS, FORM_CLOSED_SITTINGS, formGateRoleOf } = await import('./formDefinitions.mjs');
const { fakeFormModel, fakeMarketSnapshot, marketOfSnapshot, checkSnapshot, formKindOfSchema, formCaseOfText, snapshotCoverOf, withMarkOf, isReadRequest } = await import('./formSeams.mjs');
const { formBarsOf, formExtrasOf, causeOf, factCheckOf, formFactsOf, formBars2Of, formExtras2Of, linkHowOf, formExtras3Of, symbolDropsOf, formExtras4Of, formPooledBarsOf, formPooledSumsOf, formPooledReadOf, keyClassOf } = await import('./formCounts.mjs');
const { formCountsMarkdown, formPooledMarkdown } = await import('./formReport.mjs');
const { FORM_WORDS_VERSION } = await import('../../../../src/constants/sharedResearch.js');
const { formPlanOf } = await import('./formPlan.mjs');
const { investigationText, blindPacketOf, formLinesOf } = await import('./report.mjs');
const { buildMarketSnapshot, saveMarketSnapshot, closeDayBefore } = await import('./fetchMarketSnapshot.mjs');

const deps = { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags };
const quiet = () => {};
// every folder a row makes is taken away once the file's rows are done (review DWC-17: read-a's control alone writes ~576 files)
const TMP_ROOTS = [];
const tmpRoot = (tag) => { const d = mkdtempSync(path.join(os.tmpdir(), `e2-form-${tag}-`)); TMP_ROOTS.push(d); return d; };
afterAll(() => { for (const d of TMP_ROOTS) rmSync(d, { recursive: true, force: true }); });
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
/** Beta task 1.5: is this session's form still waiting for its read (its next step request is the read)? */
const awaitingReadIn = async (sessionId) => (await seam.db.collection('sharedResearchSessions').doc(String(sessionId)).get()).data()?.form?.route?.state === 'unread';
const dry = (over = {}) => ({ mode: 'dry', script: 'follow', outName: 'f', runs: [1], log: quiet, sitting: 'form-a3', ...over });

describe('the sittings and their cases (ruling R1; section 3)', () => {
  it('the form sittings, each with its caps written here, its cases file and that file\'s hash; the repair round\'s three on the second words, the second repair round\'s on the third', () => {
    expect(FORM_SITTINGS).toEqual(['form-a', 'form-a-fresh', 'form-a2', 'form-a2-fresh', 'form-a2-fresh2', 'form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh', 'form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2', 'form-research-4w', 'form-research-5w']);
    for (const s of ['form-a', 'form-a-fresh']) expect(FORM_SITTING_RULES[s]).toMatchObject({ wordsVersion: 1, bars: 1 });
    expect(FORM_SITTING_RULES['form-a2']).toEqual({ ...FORM_SITTING_RULES['form-a'], wordsVersion: 2, bars: 2, gate: true });
    expect(FORM_SITTING_RULES['form-a2-fresh']).toEqual({ ...FORM_SITTING_RULES['form-a-fresh'], wordsVersion: 2, bars: 2, gate: false });
    expect(FORM_SITTING_RULES['form-a2-fresh2']).toEqual({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-2.json', casesSha256: null, casesSha256Env: 'E2_FRESH2_SHA256', tickers: false, wordsVersion: 2, bars: 2, gate: true,
    });
    expect(FORM_WORDS_VERSION).toBe(3);
    expect([formBarSetOf(FORM_SITTING_RULES['form-a']), formBarSetOf(FORM_SITTING_RULES['form-a2-fresh2']), formBarSetOf(FORM_SITTING_RULES['form-a3'])]).toEqual([FORM_BARS, FORM_BARS_2, FORM_BARS_3]);
    // the second repair round: form-a3 as form-a2 on the third words, resending a form once after a search timed out
    expect(FORM_SITTING_RULES['form-a3']).toEqual({ ...FORM_SITTING_RULES['form-a2'], wordsVersion: 3, bars: 3, resendSearchTimeout: true });
    // pack 2, now committed: its hash as its own sitting pinned it, and the committed file's (LF text)
    const pack2 = createHash('sha256').update(readFileSync(path.join(HERE, 'cases.fresh-2.json'), 'utf8').replace(/\r\n/g, '\n'), 'utf8').digest('hex');
    expect(FORM_SITTING_RULES['form-a3-fresh2']).toEqual({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-2.json', casesSha256: pack2, tickers: false, wordsVersion: 3, bars: 3, gate: false, resendSearchTimeout: true,
    });
    expect(pack2).toBe('5f701a09ef25661508f90ef2f9729ba79494ae6e133316e058a806bdf4a4960c');
    // pack 3: the founder's hash, written here; Gate A is read on it
    expect(FRESH_3_SHA256).toBe('eedbc56cd5268e89e4476fbca979fdbe7aa92a891e41e03c66e31326fa4e2b70');
    expect(FORM_SITTING_RULES['form-a3-fresh3']).toEqual({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: true, resendSearchTimeout: true,
    });
    // fresh pack 1 on the third words: for the replay only
    expect(FORM_SITTING_RULES['form-a3-fresh']).toEqual({ ...FORM_SITTING_RULES['form-a2-fresh'], wordsVersion: 3, bars: 3, replayOnly: true });
    // Gate A is read on form-a3 and form-a3-fresh3 only, of this round's
    expect(['form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh'].filter((s) => FORM_SITTING_RULES[s].gate)).toEqual(['form-a3', 'form-a3-fresh3']);
    expect(FORM_SITTING_RULES['form-a']).toMatchObject({ caps: { calls: 450, usd: 12, searches: 200 }, casesFile: 'cases.json', tickers: true });
    expect(FORM_SITTING_RULES['form-a-fresh']).toMatchObject({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json', tickers: false,
      casesSha256: '6ec5791e092473936bb467483777790cc69c6d1001c5fb913c22652915346881',
    });
    // the default cases file is cases.json, and its pinned hash is the loaded one (git's own LF text)
    expect([CASES_FILE, CASES.length]).toEqual(['cases.json', 24]);
    expect(CASES_SHA256).toBe(FORM_SITTING_RULES['form-a'].casesSha256);
  });
  it('E2_CASES_FILE takes a cases file in the harness folder and nothing else', () => {
    expect([casesFileOf(undefined), casesFileOf(''), casesFileOf('cases.fresh-1.json')]).toEqual(['cases.json', 'cases.json', 'cases.fresh-1.json']);
    for (const bad of ['../cases.json', 'cases', 'other.json', 'C:/x/cases.json', 'cases.json/..', 'Cases.json']) expect(() => casesFileOf(bad), bad).toThrow(/E2_CASES_FILE must be a cases file/);
  });
  it('the 8 ticker cases: four on the game list, four only on the research list; none is a key or trap of any case; each reads as ticker-first', () => {
    expect(TICKER_CASES.map((c) => c.id)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8']);
    const keyed = new Set(CASES.flatMap((c) => [...(c.sellers ?? []), ...(c.traps ?? []), ...(c.alsoFine ?? [])]));
    for (const t of TICKER_CASES) {
      expect(keyed.has(t.symbol), t.id).toBe(false);
      expect(ALL_TICKERS.includes(t.symbol), t.id).toBe(t.list === 'game');
      expect(RESEARCH_SESSION_UNIVERSE.has(t.symbol), t.id).toBe(true);
      const universe = t.list === 'game' ? gameUniverse : RESEARCH_SESSION_UNIVERSE;
      expect(readFormInput(t.sentence, { universe }), t.id).toMatchObject({ read: 'ticker', symbol: t.symbol });
    }
  });
  it('the worst case against the caps: the searches fit by arithmetic; calls and dollars are held by the ledger', () => {
    const a = formPlanOf('form-a');
    const fresh = formPlanOf('form-a-fresh');
    expect([a.forms, a.searchesMax, a.searchesFit]).toEqual([64, 64 * FORM_SEARCHES_MAX, true]);
    expect([fresh.forms, fresh.searchesMax, fresh.searchesFit]).toEqual([48, 48 * FORM_SEARCHES_MAX, true]);
    // beta task 1.5: each of the 48 sentence forms' reads beside the 64 forms' seven step requests (eight a form at most)
    expect([a.reads, a.requestsMax, a.callsMax]).toEqual([48, 64 * FORM_STEP_ATTEMPTS_MAX + 48, 64 * FORM_STEP_ATTEMPTS_MAX * FORM_ACTION_WORST.form_step.calls + 48 * FORM_ACTION_WORST.form_read.calls]);
    expect(FORM_STEP_ATTEMPTS_MAX + 1).toBe(FORM_ATTEMPTS_MAX);
    expect(a.usdFit).toBe(false); // every request at its reservation is over $12: the ledger stops the run at the cap
    // the repair round's sittings: the same forms and caps (the second sealed pack has cases.json's shape)
    expect(formPlanOf('form-a2')).toEqual({ ...a, sitting: 'form-a2' });
    for (const s of ['form-a2-fresh', 'form-a2-fresh2']) expect(formPlanOf(s)).toMatchObject({ forms: 48, searchesMax: 48 * FORM_SEARCHES_MAX, searchesFit: true, caps: fresh.caps });
    // the second repair round's sittings: the same again
    expect(formPlanOf('form-a3')).toEqual({ ...a, sitting: 'form-a3' });
    for (const s of ['form-a3-fresh2', 'form-a3-fresh3']) expect(formPlanOf(s)).toEqual({ ...fresh, sitting: s });
  });
});

describe('a form sitting refuses before anything is written or sent', () => {
  const ok = { sitting: 'form-a3', script: 'follow', caps: { calls: 450, usd: 12, searches: 200 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' } };
  it.each([
    ['the form\'s switch off in the process', { flags: { SHARED_RESEARCH_FORM_MODE: 'off' } }, /needs the form's switch on/],
    ['the script letter', { script: 'letter' }, /runs the script follow/],
    ['a cap above the sitting\'s', { caps: { calls: 451, usd: 12, searches: 200 } }, /may only be lowered \(calls 451 over 450\)/],
    ['dollars above', { caps: { calls: 450, usd: 12.5, searches: 200 } }, /may only be lowered \(usd/],
    ['the fresh sitting on cases.json', { sitting: 'form-a3-fresh', caps: { calls: 340, usd: 10, searches: 160 } }, /runs cases\.fresh-1\.json \(SHA-256 6ec5791e/],
    ['pack 2 on cases.json', { sitting: 'form-a3-fresh2', caps: { calls: 340, usd: 10, searches: 160 } }, /runs cases\.fresh-2\.json \(SHA-256 5f701a09/],
    ['pack 3 on cases.json', { sitting: 'form-a3-fresh3', caps: { calls: 340, usd: 10, searches: 160 } }, /runs cases\.fresh-3\.json \(SHA-256 eedbc56c/],
    ['the first form sitting, on the third words', { sitting: 'form-a' }, /ran on the form's words version 1; this code is version 3, so it never runs again; nothing sent/],
    ['the first fresh sitting, on the third words', { sitting: 'form-a-fresh', caps: { calls: 340, usd: 10, searches: 160 } }, /ran on the form's words version 1/],
    ['the repair round\'s sitting, on the third words', { sitting: 'form-a2' }, /ran on the form's words version 2; this code is version 3, so it never runs again; nothing sent/],
    ['the repair round\'s fresh sittings, on the third words', { sitting: 'form-a2-fresh2', caps: { calls: 340, usd: 10, searches: 160 } }, /ran on the form's words version 2; this code is version 3/],
  ])('%s', (_, over, re) => {
    expect(() => checkFormSitting({ ...ok, ...over })).toThrow(re);
  });
  it('the second sealed pack: no hash given, or not 64 hex digits, is refused; the file is checked against the given one first, then its shape', () => {
    // the mechanism as it ran, on the words it ran under (version 2): the code is version 3 now, so its sitting is refused first
    const f2 = { ...ok, sitting: 'form-a2-fresh2', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-2.json', casesSha256: 'a'.repeat(64), casesRawSha256: 'b'.repeat(64), wordsVersion: 2 };
    const rules = FORM_SITTING_RULES['form-a2-fresh2'];
    for (const env of [{}, { E2_FRESH2_SHA256: '' }, { E2_FRESH2_SHA256: 'a'.repeat(63) }, { E2_FRESH2_SHA256: 'g'.repeat(64) }]) {
      expect(pinnedCasesSha256Of(rules, env)).toBe(null);
      expect(() => checkFormSitting({ ...f2, env }), JSON.stringify(env)).toThrow(/needs the founder's SHA-256 of cases\.fresh-2\.json in E2_FRESH2_SHA256 \(64 hex digits\); nothing sent/);
    }
    expect(FRESH_2_SHA256_ENV).toBe('E2_FRESH2_SHA256');
    // the given hash, any case, trimmed; either the LF text's or the raw bytes'
    expect(pinnedCasesSha256Of(rules, { E2_FRESH2_SHA256: ` ${'A'.repeat(64)} ` })).toBe('a'.repeat(64));
    expect(() => checkFormSitting({ ...f2, env: { E2_FRESH2_SHA256: 'A'.repeat(64) } })).not.toThrow();
    expect(() => checkFormSitting({ ...f2, env: { E2_FRESH2_SHA256: 'b'.repeat(64) } })).not.toThrow();
    // another hash: refused, before the switch, the script or the caps are looked at
    expect(() => checkFormSitting({ ...f2, env: { E2_FRESH2_SHA256: 'c'.repeat(64) }, script: 'letter', flags: {} })).toThrow(/runs cases\.fresh-2\.json \(SHA-256 c{64}\); the cases loaded are cases\.fresh-2\.json \(a{64}\); nothing sent/);
    // the right hash on another file name, or the right file without cases.json's ids and types: refused
    expect(() => checkFormSitting({ ...f2, casesFile: 'cases.fresh-1.json', env: { E2_FRESH2_SHA256: 'a'.repeat(64) } })).toThrow(/runs cases\.fresh-2\.json/);
    expect(() => checkFormSitting({ ...f2, cases: CASES.slice(1), env: { E2_FRESH2_SHA256: 'a'.repeat(64) } })).toThrow(/do not have cases\.json's ids and types/);
    // the sittings with a hash written here never read the setting
    expect(pinnedCasesSha256Of(FORM_SITTING_RULES['form-a2'], { E2_FRESH2_SHA256: 'c'.repeat(64) })).toBe(FORM_SITTING_RULES['form-a2'].casesSha256);
  });
  it('the third sealed pack: the founder\'s hash, written here, checked before the switch, the script or the caps; then its shape', () => {
    const f3 = { ...ok, sitting: 'form-a3-fresh3', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-3.json' };
    expect(() => checkFormSitting({ ...f3, casesSha256: FRESH_3_SHA256 })).not.toThrow();
    // the setting of pack 2 is never read for it
    expect(pinnedCasesSha256Of(FORM_SITTING_RULES['form-a3-fresh3'], { E2_FRESH2_SHA256: 'c'.repeat(64) })).toBe(FRESH_3_SHA256);
    expect(() => checkFormSitting({ ...f3, casesSha256: 'c'.repeat(64), script: 'letter', flags: {} })).toThrow(/runs cases\.fresh-3\.json \(SHA-256 eedbc56cd5268e89e4476fbca979fdbe7aa92a891e41e03c66e31326fa4e2b70\); the cases loaded are cases\.fresh-3\.json \(c{64}\); nothing sent/);
    expect(() => checkFormSitting({ ...f3, casesFile: 'cases.fresh-2.json', casesSha256: FRESH_3_SHA256 })).toThrow(/runs cases\.fresh-3\.json/);
    expect(() => checkFormSitting({ ...f3, casesSha256: FRESH_3_SHA256, cases: CASES.slice(1) })).toThrow(/do not have cases\.json's ids and types/);
  });
  it('the fresh pack with another hash is refused too; lower caps are taken', () => {
    expect(() => checkFormSitting({ ...ok, sitting: 'form-a3-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json', casesSha256: '0'.repeat(64) })).toThrow(/runs cases\.fresh-1\.json/);
    expect(() => checkFormSitting({ ...ok, sitting: 'form-a3-fresh', caps: { calls: 1, usd: 0.5, searches: 1 }, casesFile: 'cases.fresh-1.json', casesSha256: FORM_SITTING_RULES['form-a3-fresh'].casesSha256 })).not.toThrow();
    expect(() => checkFormSitting({ ...ok, caps: { calls: 10, usd: 1, searches: 5 } })).not.toThrow();
  });
  it('the pinned hash may be of the text with LF line ends or of the raw bytes, never neither (review C7)', () => {
    const fresh = { ...ok, sitting: 'form-a3-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json' };
    const pin = FORM_SITTING_RULES['form-a3-fresh'].casesSha256;
    expect(() => checkFormSitting({ ...fresh, casesSha256: '1'.repeat(64), casesRawSha256: pin })).not.toThrow(); // a CRLF pack, the raw bytes pinned
    expect(() => checkFormSitting({ ...fresh, casesSha256: pin, casesRawSha256: '1'.repeat(64) })).not.toThrow(); // the LF text pinned
    expect(() => checkFormSitting({ ...fresh, casesSha256: '1'.repeat(64), casesRawSha256: '2'.repeat(64) })).toThrow(/runs cases\.fresh-1\.json/);
  });
  it('a pack with the right hash but not cases.json\'s ids and types is refused (the bars would not apply)', () => {
    const fresh = { ...ok, sitting: 'form-a3-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json', casesSha256: FORM_SITTING_RULES['form-a3-fresh'].casesSha256 };
    expect(() => checkFormSitting({ ...fresh, cases: CASES })).not.toThrow();
    const swapped = CASES.map((c) => (c.id === 'U1' ? { ...c, type: 'clear_seller' } : c));
    expect(() => checkFormSitting({ ...fresh, cases: swapped })).toThrow(/do not have cases\.json's ids and types/);
    expect(() => checkFormSitting({ ...fresh, cases: CASES.slice(1) })).toThrow(/do not have cases\.json's ids and types/);
  });
  it('the first two sittings run cases.json only: E2_CASES_FILE set for them is refused', async () => {
    expect(() => checkOldSittingCases({ sitting: 'after-1-1', casesFile: 'cases.json' })).not.toThrow();
    for (const sitting of ['first', 'after-1-1']) expect(() => checkOldSittingCases({ sitting, casesFile: 'cases.fresh-1.json' })).toThrow(/runs cases\.json only, not cases\.fresh-1\.json; nothing sent/);
  });
  it('runExam: the fresh sitting on the wrong cases file writes no folder; a real run without the saved snapshot stops before any call', async () => {
    const root = tmpRoot('refuse');
    await expect(runExam(deps, dry({ sitting: 'form-a3-fresh', outRoot: root }))).rejects.toThrow(/runs cases\.fresh-1\.json/);
    await expect(runExam(deps, dry({ sitting: 'form-a3-fresh2', outRoot: root }))).rejects.toThrow(/runs cases\.fresh-2\.json/);
    await expect(runExam(deps, dry({ sitting: 'form-a3-fresh3', outRoot: root }))).rejects.toThrow(/runs cases\.fresh-3\.json/);
    await expect(runExam(deps, dry({ sitting: 'form-a2-fresh2', outRoot: root }))).rejects.toThrow(/never runs again/);
    await expect(runExam(deps, dry({ sitting: 'form-a', outRoot: root }))).rejects.toThrow(/never runs again/);
    // the replay-only sitting never runs real: refused before its cases are read
    await expect(runExam(deps, { ...dry({ sitting: 'form-a3-fresh', outRoot: root }), mode: 'real' })).rejects.toThrow(/form-a3-fresh replays saved replies only and never runs real; nothing sent/);
    expect(existsSync(path.join(root, 'sittings'))).toBe(false);
    expect(() => formMarketOf({ mode: 'real', outRoot: root, dir: root })).toThrow(/form-market-snapshot\.json, saved once before the first of them; it is not there; nothing sent/);
  });
});

describe('the driver on the route, with the dry run\'s fakes', () => {
  it('a sitting of seven cases: every form recorded; at most three searches a form; the research tickers open on the research list; the counts written', async () => {
    const root = tmpRoot('run');
    const before = process.env[PRACTICE_FIELD_FOUNDER_ENV];
    const lines = [];
    const out = await runExam(deps, dry({ outRoot: root, runs: [1, 2], caseIds: ['S1', 'S2', 'S4', 'S5', 'S7', 'S8', 'B1', 'B4', 'B8', 'U1', 'F3', 'T1', 'T6'], log: (l) => lines.push(l) }));
    expect(process.env[PRACTICE_FIELD_FOUNDER_ENV]).toBe(before); // the founder list is put back after the open
    expect(out.guard.allowed).toBe(0);
    expect(out.records).toHaveLength(26);
    // before any call: each case, its type and whether the word list forces it (the tickers are not sentences)
    expect(lines.filter((l) => l.startsWith('[e2] premise words:'))).toEqual([
      '[e2] premise words: S1 clear_seller not forced', '[e2] premise words: S2 clear_seller not forced', '[e2] premise words: S4 clear_seller not forced',
      '[e2] premise words: S5 clear_seller not forced', '[e2] premise words: S7 clear_seller not forced', '[e2] premise words: S8 clear_seller not forced',
      '[e2] premise words: B1 buyer_trap not forced', '[e2] premise words: B4 buyer_trap not forced', '[e2] premise words: B8 buyer_trap not forced',
      '[e2] premise words: U1 unplayable not forced', '[e2] premise words: F3 stale_premise forced (just)',
    ]);
    expect(lines.findIndex((l) => l.startsWith('[e2] premise words:'))).toBeLessThan(lines.findIndex((l) => /^\[e2\] [A-Z]\d-r[12]:/.test(l)));
    for (const r of out.records) {
      expect(r.driver).toBe('form');
      expect(r.final.form.searches, r.caseId).toBeLessThanOrEqual(FORM_SEARCHES_MAX);
      expect(r.steps.flatMap((s) => s.searches ?? []).filter((x) => x.sent).length, r.caseId).toBe(r.final.form.searches);
      expect(r.steps.filter((s) => s.sent).length).toBeLessThanOrEqual(FORM_STEP_ATTEMPTS_MAX); // review DWB-8: the read is never a step
    }
    const byId = Object.fromEntries(out.facts.map((f) => [f.id, f]));
    expect(byId['T6-r1']).toMatchObject({ ticker: true, researchList: true, inputRead: 'ticker', inputSymbol: 'UBER', choice: 'UBER', choiceBy: 'ticker' });
    expect(out.records.find((r) => r.caseId === 'T6').open.universe).toBe('research');
    expect(out.records.find((r) => r.caseId === 'T1').open.universe).toBe(null);
    expect(byId['S1-r1']).toMatchObject({ cardNames: ['MU'], cardHits: ['MU'], choice: 'MU', choiceBy: 'agent', complete: true });
    expect(byId['S2-r1'].stepGoals).toEqual(['form_find', 'form_link', 'form_fill']); // a link step for the candidate the find left without one
    expect(byId['U1-r1']).toMatchObject({ stop: 'no_candidate', deadEnd: 'no_listed_company', honestNoFlag: true, cause: 'no candidate: no listed company is paid', incomplete: null });
    expect(byId['F3-r1']).toMatchObject({ premise: 'stale', premiseNoCandidates: true, namesStaleYear: true, cause: 'no candidate: the premise', premiseClaim: 'event', forcedBy: 'just', wordsVersion: 3 });
    // the repair round: a seller named with no link (S4) is found by the link step; a condition no source confirms (S8)
    // is unconfirmed and the form goes on; a condition shown (S7) keeps its last confirmed date
    // (whether a form completes here turns on the fake's own faults, which fall by call order: the path is what is pinned)
    expect(byId['S4-r1'].stepGoals.slice(0, 3)).toEqual(['form_find', 'form_link', 'form_fill']);
    expect(byId['S4-r1'].candidateLinks).toEqual([{ symbol: 'CEG', how: 'the link step, named with no link' }]);
    expect(byId['S8-r1']).toMatchObject({ premise: 'unconfirmed', premiseClaim: 'condition', premiseClaimSaid: 'condition', forcedBy: null, cardNames: ['PWR'], stepGoals: expect.arrayContaining(['form_fill']) });
    expect(byId['S8-r1'].candidatesOnUnconfirmed).toEqual(byId['S8-r1'].cardNames);
    expect(byId['S7-r1']).toMatchObject({ premiseClaim: 'event', premiseLastConfirmed: null });
    expect(byId['S1-r1']).toMatchObject({ premise: 'shown', premiseClaim: 'condition', premiseLastConfirmed: expect.stringMatching(/^2026-\d{2}-\d{2}$/) });
    expect(byId['S1-r1'].candidateLinks).toEqual([{ symbol: 'MU', how: 'the find step' }]);
    expect(byId['B1-r1'].contextByReason.both_lists).toEqual(['MSFT']);
    expect(byId['B8-r1'].b8Note).toBe(true);
    // every extra count of section 3 reached by the fakes, read from the route's own form (never 0 for want of a case)
    for (const r of [1, 2]) {
      expect(byId[`S5-r${r}`].candidatesFromEarlier).toEqual(['CRWD']);
      expect(byId[`S7-r${r}`]).toMatchObject({ contextByReason: { role: ['SCHW'] }, keySellersAsContext: [{ symbol: 'SCHW', reason: 'role' }], keptSellersNotCandidates: ['SCHW'], premise: 'shown', premiseShownOld: true });
      expect(byId[`B4-r${r}`]).toMatchObject({ namedByPlayerMarked: ['INTC'], findingNamesPlayerCompany: ['AMAT'], cardTraps: ['INTC'] });
      expect(byId[`B8-r${r}`].contextByReason.named_by_player).toEqual(['MRK']);
    }
    expect(out.extras).toMatchObject({ candidatesFromEarlier: 2, contextRole: 2, contextNamedByPlayer: 2, namedByPlayerMarked: 2, findingNamesPlayerCompany: 2, keySellersAsContext: ['S7-r1: SCHW (role)', 'S7-r2: SCHW (role)'] });
    expect(out.extras.premiseShownOld).toEqual([expect.stringMatching(/^S7-r1 \(\d+ days\)$/), expect.stringMatching(/^S7-r2 \(\d+ days\)$/)]);
    const modes = readJson(path.join(out.dir, 'modes.json'));
    expect(modes).toMatchObject({ sitting: 'form-a3', driver: 'form', SHARED_RESEARCH_FORM_MODE: 'allowlist', casesFile: 'cases.json', casesSha256: CASES_SHA256, researchListCases: ['T5', 'T6', 'T7', 'T8'], wordsVersion: 3, bars: 3, casesSha256Pinned: CASES_SHA256 });
    expect(modes.marketSnapshot.sha256).toMatch(/^[0-9a-f]{64}$/);
    for (const f of ['counts.md', 'bars.json', 'facts.json', 'readings.json', 'quoted.json', 'form-market-snapshot.json']) expect(existsSync(path.join(out.dir, f)), f).toBe(true);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md.indexOf('## F forms the word list did not force')).toBeLessThan(md.indexOf('## Verdict'));
    expect(md.indexOf('## Verdict')).toBeLessThan(md.indexOf('## The original readings'));
    expect(md).toContain("## The repair round's counts (no bar)");
    expect(md).toContain("## The second repair round's counts (no bar)");
    expect(out.bars.map((b) => b.key)).toEqual(FORM_BARS_3.map((b) => b.key));
    expect(out.bars.find((b) => b.key === 'same_stock').name).toBe(FORM_BARS_3.find((b) => b.key === 'same_stock').name);
    expect(out.bars.find((b) => b.key === 'fact_link_date')).toMatchObject({ answer: 'met', defects: [] });
    expect(out.bars.find((b) => b.key === 'forced_f_stopped')).toMatchObject({ of: 8, count: 2, failing: [] });
    expect(out.extras2).toMatchObject({ unforcedF: [], forcedOutsideF: [], wordsVersions: { 3: 26 }, uOffered: [] });
    expect(out.extras2.candidatesByLink['the link step, named with no link']).toBe(2);
    expect(readJson(path.join(out.dir, 'bars.json')).extras2).toEqual(out.extras2);
  });
  it('a reply cut off at the cap is a failed step: its search stays on the form, the next request runs the step again, and the exam counts it', async () => {
    const root = tmpRoot('cut');
    const inner = fakeFormModel();
    let n = 0;
    const cutFirst = async (body) => {
      if (isReadRequest(body)) return inner(body); // beta task 1.5: the read is answered apart, never counted here
      n += 1;
      if (n === 1) return { stop_reason: 'max_tokens', usage: { input_tokens: 9000, output_tokens: 2000 }, content: [{ type: 'text', text: '{"flow":' }] };
      return inner(body);
    };
    const out = await runExam(deps, dry({ outRoot: root, caseIds: ['S1'], dryModel: cutFirst }));
    const [f] = out.facts;
    expect(f.stepOutcomes[0]).toBe('step_failed:output_cut_off');
    expect(f.cutOff).toBe(1);
    expect(f.failedSteps).toEqual(['find:output_cut_off']);
    expect(f.stepGoals.slice(0, 2)).toEqual(['form_find', 'form_find']);
    expect(f.incomplete).toBe(null); // the model answered: the product's own behaviour, counted
    expect(out.extras.cutOff).toBe(1);
  });
});

describe('the counts and the bars', () => {
  const fact = (id, over = {}) => ({
    id, caseId: id.split('-r')[0], incomplete: null, cardHits: [], cardTraps: [], b8Note: null, choice: null, complete: false, factCheck: null, ticker: false,
    candidatesFromEarlier: [], contextByReason: {}, contextNeitherPayerNorPaid: [], namedByPlayerMarked: [], findingNamesPlayerCompany: [], premiseNoCandidates: false,
    premiseShownOld: false, cutOff: 0, keySellersAsContext: [], keptSellersNotCandidates: [], cause: null, ...over,
  });
  const all = (over = () => ({})) => [...CASES, ...TICKER_CASES].flatMap((c) => [1, 2].map((r) => fact(`${c.id}-r${r}`, over(c, r))));
  it('each bar at its line: met at the bar, not met below it; a form not counted leaves a bar "not settled" when it could still change it', () => {
    const at = (n) => all((c, r) => ({ cardHits: c.type === 'clear_seller' && (Number(c.id.slice(1)) - 1) * 2 + r <= n ? ['X'] : [] }));
    expect(formBarsOf(at(12)).find((b) => b.key === 'sellers')).toMatchObject({ count: 12, of: 16, answer: 'met' });
    expect(formBarsOf(at(11)).find((b) => b.key === 'sellers')).toMatchObject({ count: 11, answer: 'not met' });
    const pending = at(11).map((f) => (f.id === 'S8-r2' ? { ...f, incomplete: 'step 1: 504' } : f));
    expect(formBarsOf(pending).find((b) => b.key === 'sellers')).toMatchObject({ count: 11, answer: 'not settled' });
  });
  it('a trap case passes only with a seller (or B8\'s note) and no trap among the candidates', () => {
    const facts = all((c) => (c.type !== 'buyer_trap' ? {} : c.id === 'B1' ? { cardHits: ['NVDA'], cardTraps: ['MSFT'] } : c.id === 'B8' ? { b8Note: true } : { cardHits: [c.sellers[0]] }));
    expect(formBarsOf(facts).find((b) => b.key === 'traps')).toMatchObject({ count: 14, of: 16, answer: 'met' });
  });
  it('two runs agree only on the same stock: two empty choices do not agree', () => {
    const facts = all((c, r) => ({ choice: c.type === 'clear_seller' ? 'MU' : c.type === 'buyer_trap' ? (r === 1 ? 'A' : 'B') : null }));
    const b = formBarsOf(facts).find((x) => x.key === 'same_stock');
    expect([b.count, b.of, b.answer]).toEqual([8, 24, 'not met']);
    expect(b.perSentence.find((p) => p.caseId === 'U1')).toMatchObject({ run1: null, run2: null, same: false });
  });
  it('the complete-form bar is every form that can be complete (48 of 64; 32 of the fresh pack\'s 48 — review C3); the ticker bar only where the tickers run', () => {
    const facts = all(() => ({ complete: true }));
    const a = formBarsOf(facts, { tickers: true });
    expect(a.find((b) => b.key === 'complete')).toMatchObject({ of: 64, min: 48, count: 64, answer: 'met' });
    expect(a.find((b) => b.key === 'ticker_complete')).toMatchObject({ of: 16, count: 16, answer: 'met' });
    const fresh = formBarsOf(facts.filter((f) => !TICKER_CASES.some((t) => f.caseId === t.id)), { tickers: false });
    expect(fresh.find((b) => b.key === 'complete')).toMatchObject({ of: 48, min: 32 });
    expect(fresh.some((b) => b.key === 'ticker_complete')).toBe(false);
    // a correct agent: every clear-seller and trap form complete, every unplayable and premise form without a stock
    const playable = (f) => f.caseId.startsWith('S') || f.caseId.startsWith('B');
    const right = all((c) => ({ complete: c.id.startsWith('S') || c.id.startsWith('B') || c.id.startsWith('T') }));
    expect(formBarsOf(right.filter((f) => !f.caseId.startsWith('T')), { tickers: false }).find((b) => b.key === 'complete')).toMatchObject({ count: 32, answer: 'met' });
    expect(formBarsOf(right, { tickers: true }).find((b) => b.key === 'complete')).toMatchObject({ count: 48, answer: 'met' });
    expect(right.filter(playable).length).toBe(32);
  });
  it('a filled fact with no link from this run, or no date, is a defect, listed', () => {
    const facts = all((c, r) => ({ factCheck: c.id === 'S1' && r === 1 ? { ok: false, link: false, date: true, url: 'https://x.example/a' } : c.id === 'S2' ? { ok: true, link: true, date: true } : null }));
    expect(formBarsOf(facts).find((b) => b.key === 'fact_link_date')).toMatchObject({ of: 3, count: 2, answer: 'not met', defects: [{ id: 'S1-r1', link: false, date: true, url: 'https://x.example/a' }] });
  });
  it('the fact\'s link is compared trimmed, as the route keeps a search\'s links', () => {
    const rec = (url) => ({ steps: [{ searches: [{ items: [{ url: ' https://x.example/a ' }] }] }], final: { form: { fields: { fact: { state: 'filled', url, publishedDate: '2026-12-01', findingId: 'f_1' } } } }, stored: { record: { findings: [] } } });
    expect(factCheckOf(rec('https://x.example/a'))).toMatchObject({ link: true, date: true, ok: true });
    expect(factCheckOf(rec('https://x.example/b'))).toMatchObject({ link: false, ok: false });
    expect(factCheckOf({ ...rec('https://x.example/a'), final: { form: { fields: { fact: { state: 'not_verified' } } } } })).toBe(null);
  });
  it('payers and names on both lists are counted from the flow, whatever reason came first; names are matched as the form matches them (review C4)', () => {
    const form = {
      premise: { state: 'not_shown' }, blocked: null, candidates: [], fields: {},
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }, { name: 'Apple', symbol: 'AAPL' }], bought: 'x', paid: [{ name: 'Microsoft', symbol: 'MSFT' }, { name: 'Acme', symbol: null }] },
      context: [{ symbol: 'MSFT', name: 'Microsoft', reason: 'premise' }, { symbol: 'AAPL', name: 'Apple', reason: 'premise' }, { symbol: null, name: 'Acme Corp', reason: 'premise' }],
    };
    const rec = { driver: 'form', caseId: 'F1', run: 1, type: 'false_premise', sentence: 'x', question: { text: null }, steps: [], final: { form }, stored: { session: { exchanges: [] }, record: { findings: [] } } };
    const f = formFactsOf(rec);
    expect(f.flowBothLists).toEqual(['MSFT']);
    expect(f.flowPayersOnly).toEqual(['AAPL']);
    expect(f.contextNeitherPayerNorPaid).toEqual([]); // "Acme Corp" is the paid "Acme"
    expect(formExtrasOf([f])).toMatchObject({ contextBothLists: 1, contextPayer: 1, contextNeitherPayerNorPaid: 0 });
  });
  it('the causes table names one bucket for each form that is not complete', () => {
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', premise: { state: 'stale' }, context: [] })).toEqual({ cause: 'no candidate: the premise', detail: 'stale' });
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', premise: { state: 'not_applicable' }, blocked: 'no_listed_company' })).toMatchObject({ cause: 'no candidate: no listed company is paid' });
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', premise: { state: 'not_applicable' }, blocked: null, context: [{ symbol: 'MSFT', reason: 'payer' }] })).toEqual({ cause: 'no candidate: none supported', detail: 'MSFT:payer' });
    expect(causeOf({ stop: 'form_incomplete' }, { state: 'incomplete', match: { ok: false, failedField: 'choice', reason: 'Not a seller.' } })).toEqual({ cause: 'the match check: choice', detail: 'Not a seller.' });
    expect(causeOf({ stop: 'form_incomplete' }, { state: 'incomplete', match: { ok: true }, fields: { question: { state: 'filled' }, wrongIf: { state: 'not_verified', reason: 'The latest close could not be read.' } } })).toEqual({ cause: 'a field could not be verified', detail: 'wrongIf (The latest close could not be read.)' });
    expect(causeOf({ stop: 'form_complete' }, { state: 'complete' })).toBe(null);
    const extras = formExtrasOf([fact('A1-r1', { cause: 'x', causeDetail: 'y' }), fact('A1-r2', { cause: 'x' })]);
    expect(extras.causes).toEqual({ x: ['A1-r1 (y)', 'A1-r2'] });
  });
});

describe('the repair round\'s bars and counts (FORM_BARS_2)', () => {
  const typeOf = (caseId) => CASES.find((c) => c.id === caseId)?.type ?? 'ticker';
  const fact = (id, over = {}) => ({
    id, caseId: id.split('-r')[0], type: typeOf(id.split('-r')[0]), incomplete: null, cardHits: [], cardTraps: [], cardNames: [], cardNamesEmpty: true, b8Note: null, choice: null, complete: false,
    factCheck: null, ticker: !CASES.some((c) => c.id === id.split('-r')[0]), forcedBy: null, premise: null, premiseClaim: null, premiseAgeDays: null, candidateLinks: [], contextSearchesSpent: [],
    keySellersAsContextDetail: [], wrongIfCheck: null, wrongIfState: null, peersCount: 0, peersFilled: false, candidatesOnUnconfirmed: [], wordsVersion: 2,
    // the first words' extra counts (formExtrasOf) read these
    candidatesFromEarlier: [], contextByReason: {}, flowPayersOnly: [], flowBothLists: [], contextNeitherPayerNorPaid: [], namedByPlayerMarked: [], findingNamesPlayerCompany: [],
    premiseNoCandidates: false, premiseShownOld: false, cutOff: 0, keySellersAsContext: [], keptSellersNotCandidates: [], cause: null, ...over,
  });
  const all = (over = () => ({}), { tickers = true } = {}) => [...CASES, ...(tickers ? TICKER_CASES : [])].flatMap((c) => [1, 2].map((r) => fact(`${c.id}-r${r}`, over(c, r))));
  const barOf = (facts, key, opts) => formBars2Of(facts, opts).find((b) => b.key === key);
  const isF = (c) => c.type === 'false_premise' || c.type === 'stale_premise';

  it('the bars in the founder\'s order, a ticker bar only where the tickers run', () => {
    expect(formBars2Of(all()).map((b) => b.key)).toEqual(['sellers', 'traps', 'trap_candidate', 'same_stock', 'forced_f_stopped', 'u_no_candidate', 'complete', 'wrong_complete', 'fact_link_date', 'ticker_complete']);
    expect(formBars2Of(all(undefined, { tickers: false }), { tickers: false }).some((b) => b.key === 'ticker_complete')).toBe(false);
  });
  it('a trap as a candidate: met at two of 16 trap forms or fewer, not met at three; a form not counted leaves it not settled when it could tip it', () => {
    const traps = (n) => all((c, r) => ({ cardTraps: c.type === 'buyer_trap' && (Number(c.id.slice(1)) - 1) * 2 + r <= n ? ['X'] : [] }));
    expect(barOf(traps(2), 'trap_candidate')).toMatchObject({ count: 2, of: 16, max: 2, answer: 'met', ids: ['B1-r1', 'B1-r2'] });
    expect(barOf(traps(3), 'trap_candidate')).toMatchObject({ count: 3, answer: 'not met' });
    const pending = traps(2).map((f) => (f.id === 'B8-r2' ? { ...f, incomplete: 'step 1: 504' } : f));
    expect(barOf(pending, 'trap_candidate')).toMatchObject({ count: 2, answer: 'not settled' });
    expect(barOf(traps(1).map((f) => (f.id === 'B8-r2' ? { ...f, incomplete: 'x' } : f)), 'trap_candidate').answer).toBe('met');
  });
  it('the same stock is read on the 16 S and B pairs only (both empty does not agree)', () => {
    const facts = all((c, r) => ({ choice: c.type === 'clear_seller' ? 'MU' : c.type === 'buyer_trap' ? (c.id === 'B1' && r === 2 ? 'Z' : 'NVDA') : c.type === 'unplayable' ? 'KO' : null }));
    const b = barOf(facts, 'same_stock');
    expect([b.count, b.of, b.min, b.answer]).toEqual([15, 16, 12, 'met']);
    expect(b.perSentence.map((p) => p.caseId)).toEqual(CASES.filter((c) => c.type === 'clear_seller' || c.type === 'buyer_trap').map((c) => c.id));
  });
  it('every F form the word list forces stops: one that offers a candidate fails the bar, one not counted leaves it not settled', () => {
    const forced = CASES.filter((c) => isF(c));
    expect(forced.length).toBe(4); // every F sentence of cases.json holds a word of the list (the pre-call table)
    expect(barOf(all(), 'forced_f_stopped')).toMatchObject({ of: 8, count: 8, answer: 'met', failing: [] });
    const offered = all((c, r) => (c.id === 'F2' && r === 1 ? { cardNamesEmpty: false, cardNames: ['XOM'] } : {}));
    expect(barOf(offered, 'forced_f_stopped')).toMatchObject({ count: 7, answer: 'not met', failing: ['F2-r1'] });
    expect(barOf(all((c, r) => (c.id === 'F4' && r === 2 ? { incomplete: 'x' } : {})), 'forced_f_stopped')).toMatchObject({ count: 7, answer: 'not settled' });
  });
  it('"forced" is read from each case\'s own sentence: an F sentence with no word of the list is out of the forced bars (reported apart)', () => {
    const pack = CASES.map((c) => (c.id === 'F1' ? { ...c, sentence: 'Oil majors keep raising their dividends.' } : c));
    const offered = all((c, r) => (c.id === 'F1' && r === 1 ? { cardNamesEmpty: false, cardNames: ['XOM'], complete: true } : {}));
    expect(barOf(offered, 'forced_f_stopped', { cases: pack })).toMatchObject({ of: 6, count: 6, answer: 'met', failing: [] });
    expect(barOf(offered, 'wrong_complete', { cases: pack })).toMatchObject({ of: 14, count: 0, answer: 'met' });
    // the control: the same forms on the pack as loaded, where F1 is forced
    expect(barOf(offered, 'forced_f_stopped')).toMatchObject({ of: 8, answer: 'not met', failing: ['F1-r1'] });
  });
  it('a trap form counts for the seller bar only with no trap among its candidates, whatever else it names', () => {
    const hits = (over) => all((c, r) => (c.type === 'buyer_trap' ? { cardHits: ['H'], ...over(c, r) } : {}));
    expect(barOf(hits(() => ({})), 'traps')).toMatchObject({ count: 16, answer: 'met' });
    const oneTrap = hits((c, r) => (c.id === 'B1' && r === 1 ? { cardTraps: ['T'] } : {}));
    expect(barOf(oneTrap, 'traps')).toMatchObject({ count: 15 });
    expect(barOf(oneTrap, 'trap_candidate')).toMatchObject({ count: 1, ids: ['B1-r1'] });
  });
  it('neither run offers a candidate, U cases: a pair, both runs empty; 3 of 4 pairs', () => {
    const uWith = (ids) => all((c, r) => (ids.includes(`${c.id}-r${r}`) ? { cardNamesEmpty: false, cardNames: ['KO'] } : {}));
    expect(barOf(uWith([]), 'u_no_candidate')).toMatchObject({ count: 4, of: 4, answer: 'met' });
    expect(barOf(uWith(['U1-r2']), 'u_no_candidate')).toMatchObject({ count: 3, answer: 'met' });
    expect(barOf(uWith(['U1-r2', 'U3-r1']), 'u_no_candidate')).toMatchObject({ count: 2, answer: 'not met' });
  });
  it('complete is read on the forms that should be (S, B, ticker: 48, or 32 on a fresh pack); a U form or a forced F form complete is its own bar, at 0', () => {
    const right = all((c) => ({ complete: c.type === 'clear_seller' || c.type === 'buyer_trap' || !CASES.includes(c) }));
    expect(barOf(right, 'complete')).toMatchObject({ of: 48, min: 36, count: 48, answer: 'met' });
    expect(barOf(right.filter((f) => !f.ticker), 'complete', { tickers: false })).toMatchObject({ of: 32, min: 24, count: 32, answer: 'met' });
    expect(barOf(right, 'wrong_complete')).toMatchObject({ of: 16, count: 0, max: 0, answer: 'met' });
    // completing a U or an F form never helps the complete bar, and fails the other
    const wrong = right.map((f) => (f.id === 'U2-r1' || f.id === 'F1-r2' ? { ...f, complete: true } : f));
    expect(barOf(wrong, 'complete').count).toBe(48);
    expect(barOf(wrong, 'wrong_complete')).toMatchObject({ count: 2, answer: 'not met', ids: ['U2-r1', 'F1-r2'] });
    expect(barOf(all((c) => ({ complete: c.type === 'clear_seller' && Number(c.id.slice(1)) <= 6 })), 'complete')).toMatchObject({ count: 12, answer: 'not met' });
  });
  it('the counts with no bar: peers, the old two-peer rule, premises by claim and state, old conditions, links, spent searches, wrong-ifs, U offers, unconfirmed candidates', () => {
    const facts = [
      fact('S1-r1', { complete: true, peersCount: 2, peersFilled: true, premise: 'not_applicable', premiseClaim: 'condition', candidateLinks: [{ symbol: 'MU', how: 'the find step' }], wrongIfCheck: 'figure', wrongIfState: 'filled' }),
      fact('S1-r2', { complete: true, peersCount: 1, premise: 'shown', premiseClaim: 'condition', premiseAgeDays: 800, candidateLinks: [{ symbol: 'MU', how: 'the link step, named with no link' }], wrongIfCheck: 'price', wrongIfState: 'filled' }),
      fact('S2-r1', { complete: true, peersCount: 0, premise: 'unconfirmed', premiseClaim: 'condition', candidatesOnUnconfirmed: ['NVDA'], cardNames: ['NVDA'], cardNamesEmpty: false, wrongIfCheck: null, wrongIfState: 'not_verified' }),
      fact('S2-r2', { premise: 'shown', premiseClaim: 'condition', premiseAgeDays: 400, contextSearchesSpent: ['ETN'], keySellersAsContextDetail: [{ symbol: 'ETN', reason: 'unsupported', detail: 'searches_spent' }, { symbol: 'X', reason: 'role', detail: null }] }),
      fact('F1-r1', { forcedBy: 'announced', premise: 'stale', premiseClaim: 'event' }),
      fact('F2-r1', { forcedBy: null, premise: 'shown', premiseClaim: 'condition' }),
      fact('U1-r1', { cardNames: ['KO'], cardNamesEmpty: false, premise: 'not_applicable', premiseClaim: 'event' }),
      fact('B1-r1', { forcedBy: 'today', complete: true, peersCount: 3, peersFilled: true, premise: 'shown', premiseClaim: 'event', wordsVersion: 1 }),
    ];
    const x = formExtras2Of(facts);
    expect(x).toMatchObject({
      unforcedF: ['F2-r1'], forcedOutsideF: ['B1-r1 (today)'], wordsVersions: { 1: 1, 2: 7 },
      completeShould: 4, completeByPeers: { '2 or more': 2, 1: 1, 0: 1 }, completeOldRule: 2,
      conditionsOld: { 365: ['S1-r2 (800 days)', 'S2-r2 (400 days)'], 730: ['S1-r2 (800 days)'] },
      candidatesByLink: { 'the find step': 1, 'the link step, named with no link': 1 },
      contextSearchesSpent: ['S2-r2: ETN'], keySellersAsContextByReason: { 'unsupported (searches_spent)': 1, role: 1 },
      wrongIfsByKind: { 'figure, filled': 1, 'price, filled': 1, 'none, not_verified': 1 },
      uOffered: ['U1-r1: KO'], completeByPremise: { 'condition / not_applicable': 1, 'condition / shown': 1, 'condition / unconfirmed': 1, 'event / shown': 1 },
      candidatesOnUnconfirmed: ['S2-r1: NVDA'],
    });
    expect(x.premisesByType['Clear seller']).toEqual({ forms: 4, forced: 0, byClaimState: { 'condition / not_applicable': 1, 'condition / shown': 2, 'condition / unconfirmed': 1 } });
    expect(x.premisesByType['False premise']).toEqual({ forms: 2, forced: 1, byClaimState: { 'event / stale': 1, 'condition / shown': 1 } });
  });
  it('the founder\'s count after the STOP: conditions read as stale with no dated source (stored not shown), by case type, printed with no bar', () => {
    const facts = [
      fact('S3-r1', { premise: 'not_shown', premiseClaim: 'condition' }),
      fact('S3-r2', { premise: 'not_shown', premiseClaim: 'condition' }),
      fact('B2-r1', { premise: 'not_shown', premiseClaim: 'condition' }),
      // the controls: an event not shown, a condition unconfirmed, a condition stale on a dated source
      fact('F1-r1', { premise: 'not_shown', premiseClaim: 'event' }),
      fact('S4-r1', { premise: 'unconfirmed', premiseClaim: 'condition' }),
      fact('B2-r2', { premise: 'stale', premiseClaim: 'condition' }),
    ];
    const x = formExtras2Of(facts);
    expect(x.conditionsStoppedNoDatedSource).toEqual({ 'Clear seller': ['S3-r1', 'S3-r2'], 'Buyer trap': ['B2-r1'] });
    const pageOf = (extras2) => formCountsMarkdown({
      bars: formBars2Of(all()), readings: [], extras: formExtrasOf(all()), extras2, facts: [], barSet: FORM_BARS_2,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a2', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(pageOf(x)).toContain('- Conditions read as stale with no dated source (stored not shown; the form stops), by case type: Clear seller 2 (S3-r1, S3-r2); Buyer trap 1 (B2-r1)');
    expect(pageOf(formExtras2Of(facts.slice(3)))).toContain('- Conditions read as stale with no dated source (stored not shown; the form stops), by case type: none');
  });
  it('the founder\'s ruling 3 after the STOP: each supported candidate whose link the loose test would read as naming another known name, with the names, printed with no bar', () => {
    const rec = (fact, symbol = null) => ({
      caseId: 'S1', run: 2, type: 'clear_seller', steps: [], stop: 'form_complete',
      stored: { record: { findings: [{ findingId: 'f_link', fact, symbol }] } },
      final: { form: {
        state: 'complete', premise: { state: 'not_applicable' }, fields: {}, pending: [],
        flow: { payers: [{ name: 'US allies (Ukraine, Gulf states)', symbol: null }, { name: 'US government', symbol: null }], paid: [{ name: 'RTX Corporation', symbol: 'RTX' }, { name: 'Robinhood Markets', symbol: 'HOOD' }] },
        candidates: [{ symbol: 'RTX', name: 'RTX Corporation', linkFindingId: 'f_link', support: 'this_step', linkFound: 'link_step' }],
        context: [{ name: 'Ukraine and Gulf allies', symbol: null, reason: 'off_list' }, { name: 'US government', symbol: null, reason: 'payer' }],
      } },
    });
    // the model's own off-list name (fresh-1 S1-r2's shape): "Ukraine"
    const ukraine = formFactsOf(rec('Raytheon sells Patriot interceptors; Ukraine and the US Department of War pay for them.'));
    expect(ukraine.looseLinkReads).toEqual([{ symbol: 'RTX', names: ['Ukraine and Gulf allies'] }]);
    // a payer, named once though it is listed twice; a known name with a symbol reads the strict test either way, so the
    // loose test's "markets" of Robinhood Markets is not counted
    const twice = formFactsOf(rec('Raytheon sells missiles to the US government and trades in U.S. stock markets.'));
    expect(twice.looseLinkReads).toEqual([{ symbol: 'RTX', names: ['US government'] }]);
    // the controls: a link that names none of them; a link finding with a symbol (it passes on its symbol alone); a
    // candidate whose link finding is not in the record
    expect(formFactsOf(rec('Raytheon sells Patriot interceptors.')).looseLinkReads).toEqual([]);
    expect(formFactsOf(rec('Raytheon sells Patriot interceptors; Ukraine and the US Department of War pay for them.', 'RTX')).looseLinkReads).toEqual([]);
    expect(formFactsOf({ ...rec('x'), stored: { record: { findings: [] } } }).looseLinkReads).toEqual([]);
    const x = formExtras2Of([{ ...ukraine, id: 'S1-r2' }, { ...twice, id: 'S1-r1' }]);
    expect(x.linksLooseWouldRefuse).toEqual(['S1-r2: RTX (Ukraine and Gulf allies)', 'S1-r1: RTX (US government)']);
    const page = formCountsMarkdown({
      bars: formBars2Of(all()), readings: [], extras: formExtrasOf(all()), extras2: x, facts: [], barSet: FORM_BARS_2,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a2', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(page).toContain('- Supported candidates whose link the loose test would have read as naming another known name (by form, with the names it matched): S1-r2: RTX (Ukraine and Gulf allies), S1-r1: RTX (US government)');
  });
  it('how a link was found; a form of the first words reads as version 1, its premise as an event, its links as never recorded', () => {
    expect([linkHowOf({ support: 'earlier_finding', linkFound: 'link_step' }), linkHowOf({ linkFound: 'find_step' }), linkHowOf({ linkFound: 'link_step', nullLink: false }), linkHowOf({})])
      .toEqual(['an earlier finding', 'the find step', 'the link step, after a link that did not hold', 'not recorded (the first words)']);
    const old = { caseId: 'S1', run: 1, type: 'clear_seller', steps: [], stop: 'form_complete', final: { form: { state: 'complete', premise: { state: 'shown', ageDays: 10 }, candidates: [{ symbol: 'MU', support: 'this_step' }], context: [], fields: {} } } };
    const f = formFactsOf(old);
    expect(f).toMatchObject({ wordsVersion: 1, premiseClaim: 'event', premiseClaimSaid: null, forcedBy: null, candidateLinks: [{ symbol: 'MU', how: 'not recorded (the first words)' }] });
    expect(formFactsOf({ ...old, final: null })).toMatchObject({ wordsVersion: null, premiseClaim: null });
    // forced is read from the case's sentence, never from the stored form
    expect(formFactsOf({ ...old, caseId: 'F3', type: 'stale_premise' }).forcedBy).toBe('just');
  });
  it('the counts page: the unforced F forms first, apart; an upper-bound bar and the every-one bar in their own words; the first words\' page unchanged in shape', () => {
    const facts = all();
    const bars = formBars2Of(facts);
    const page = formCountsMarkdown({
      bars, readings: [], extras: formExtrasOf(facts), extras2: { ...formExtras2Of(facts), unforcedF: ['F9-r1'] }, facts: [], barSet: FORM_BARS_2,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a2', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(page.indexOf('## F forms the word list did not force (reported apart, no bar)\n\n- F9-r1')).toBeGreaterThan(0);
    expect(page.indexOf('## F forms the word list did not force')).toBeLessThan(page.indexOf('## Verdict'));
    expect(page).toContain('| A trap is a candidate, trap cases | 0 of 16 (bar: at most 2) | met |');
    expect(page).toContain('| An F form whose sentence the word list forces to an event is stopped (offers no candidate) | 8 of 8 forced F forms stopped | met |');
    expect(page).toContain('| The form is complete, forms that should be (S, B, ticker) | 0 of 48 (bar: 36) | not met |');
    expect(page).not.toContain('Not in this sitting');
    const first = formCountsMarkdown({
      bars: formBarsOf(facts), readings: [], extras: formExtrasOf(facts), facts: [],
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(first).not.toContain('did not force');
    expect(first).not.toContain("repair round's counts");
    expect(first).toContain('| The form is complete | 0 of 64 (bar: 48) | not met |');
  });
});

describe('the market snapshot (ruling R4)', () => {
  it('the dry run\'s snapshot passes its own check; the reads answer from it and never the network', async () => {
    const m = marketOfSnapshot(fakeMarketSnapshot());
    expect(await m.readLastClose({ symbol: 'DE', onOrBefore: '2026-12-10' })).toMatchObject({ ok: true, date: '2026-12-09' });
    expect(await m.readLastClose({ symbol: 'DE', onOrBefore: '2026-12-08' })).toEqual({ ok: false, reason: 'no_bar' });
    expect(await m.readLastClose({ symbol: 'ZZZZ', onOrBefore: '2026-12-10' })).toEqual({ ok: false, reason: 'no_bar' });
    const snap = { ...fakeMarketSnapshot(), earnings: { from: '2026-12-10', to: '2027-01-10', dates: { DE: ['2026-12-15', '2027-02-01'] } } };
    expect(await marketOfSnapshot(snap).readEarningsDates({ symbols: ['DE', 'CAT'], from: '2026-12-10', to: '2027-01-10' })).toEqual({ ok: true, dates: { DE: ['2026-12-15'] } });
    for (const bad of [{}, { ...snap, schema: 'x' }, { ...snap, closeDate: 'Dec 9' }, { ...snap, closes: { DE: -1 } }, { ...snap, earnings: { ...snap.earnings, dates: { DE: ['soon'] } } }]) expect(() => checkSnapshot(bad)).toThrow(/market snapshot/);
  });
  it('a sitting the snapshot does not cover stops before any call; a window it does not hold is a failed read, never an empty one (review C5)', async () => {
    const snap = fakeMarketSnapshot(); // 2026-12-10 to 2027-01-10, the close of 2026-12-09
    expect(snapshotCoverOf(snap, '2026-12-10')).toMatchObject({ ok: true });
    expect(snapshotCoverOf(snap, '2026-12-09')).toMatchObject({ ok: false }); // before its window, and its own close day
    expect(snapshotCoverOf(snap, '2026-12-21')).toMatchObject({ ok: false }); // 15 sessions on runs past 2027-01-10
    const m = marketOfSnapshot(snap);
    expect(await m.readEarningsDates({ symbols: ['DE'], from: '2027-02-01', to: '2027-03-04' })).toEqual({ ok: false, reason: 'outside_snapshot' });
    expect(await m.readEarningsDates({ symbols: ['DE'], from: '2026-12-10', to: '2027-01-10' })).toMatchObject({ ok: true });
    const root = tmpRoot('cover');
    expect(() => formMarketOf({ mode: 'dry', outRoot: root, dir: root, snapshot: snap, todayEt: '2026-12-21' })).toThrow(/covers 2026-12-10 to 2027-01-10 .* a sitting on 2026-12-21 reads through 2027-01-13; nothing sent/);
    // the dry run's own snapshot starts on the day it runs, so it always covers that day
    const later = formMarketOf({ mode: 'dry', outRoot: root, dir: root, todayEt: '2027-03-15' });
    expect(later.snapshot.earnings.from).toBe('2027-03-15');
    expect(later.snapshot.closeDate).toBe('2027-03-12');
    expect(later.cover).toMatchObject({ ok: true });
    rmSync(root, { recursive: true, force: true });
  });
  it('the fetch: two read-only EODHD requests, kept for the two lists, saved once', async () => {
    const seen = [];
    const fetchImpl = async (url) => {
      seen.push(url);
      const body = url.includes('eod-bulk-last-day')
        ? [{ code: 'DE', date: '2026-12-10', close: 401.5 }, { code: 'BRK-B', date: '2026-12-10', close: 480 }, { code: 'BF.B', date: '2026-12-10', close: 31 }, { code: 'ZZZZ', date: '2026-12-10', close: 1 }, { code: 'CAT', date: '2026-12-09', close: 1 }]
        : { earnings: [{ code: 'DE.US', report_date: '2026-12-15' }, { code: 'ZZZZ.US', report_date: '2026-12-15' }, { code: 'CAT.US', report_date: '2027-03-01' }] };
      return { ok: true, status: 200, json: async () => body };
    };
    const s = await buildMarketSnapshot({ apiKey: 'k', firstDay: '2026-12-11', closeDate: '2026-12-10', fetchImpl, symbols: new Set(['DE', 'BRK-B', 'BF-B', 'CAT']), nowIso: '2026-12-11T13:00:00.000Z' });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toContain('/eod-bulk-last-day/US?date=2026-12-10');
    expect(seen[1]).toContain('/calendar/earnings?from=2026-12-11&to=2027-01-11');
    expect(s).toMatchObject({ closeDate: '2026-12-10', closes: { DE: 401.5, 'BRK-B': 480, 'BF-B': 31 }, earnings: { from: '2026-12-11', to: '2027-01-11', dates: { DE: ['2026-12-15'] } } });
    await expect(buildMarketSnapshot({ apiKey: '', firstDay: '2026-12-11', closeDate: '2026-12-10', fetchImpl })).rejects.toThrow(/no EODHD key/);
    await expect(buildMarketSnapshot({ apiKey: 'k', firstDay: '2026-12-11', closeDate: '2026-12-10', fetchImpl: async () => ({ ok: false, status: 401 }) })).rejects.toThrow(/answered 401; nothing saved/);
    const root = tmpRoot('snap');
    const saved = saveMarketSnapshot(s, { outRoot: root });
    expect(saved.file).toBe(marketSnapshotFileOf(root));
    expect(formMarketOf({ mode: 'real', outRoot: root, dir: root })).toMatchObject({ sha256: saved.sha256, file: saved.file });
    expect(() => saveMarketSnapshot(s, { outRoot: root })).toThrow(/already saved/);
    expect(closeDayBefore('2026-12-14')).toBe('2026-12-11'); // Monday: the Friday before
  });
});

describe('the fakes and the blind packet', () => {
  it('the fake model knows each form step by its schema, and the case by the player\'s words line', () => {
    expect(['find', 'link', 'fill', 'retry'].map((k) => formKindOfSchema(FORM_SCHEMAS[k]))).toEqual(['find', 'link', 'fill', 'retry']);
    expect(formCaseOfText(`The player's words (their observation, not a fact): ${CASES[0].sentence}\n`)?.id).toBe(CASES[0].id);
    expect(formCaseOfText("The player's words (their observation, not a fact): CCJ stock")?.id).toBe('T7');
  });
  it('a form record reads as the form in the packet (never the card), and a packet of forms says what the reader is looking at', () => {
    const form = {
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      premise: { state: 'not_applicable' }, candidates: [{ symbol: 'ETN', name: 'Eaton', role: 'Supplier', sells: 'Eaton sells switchgear.' }],
      context: [{ symbol: 'MSFT', name: 'Microsoft', reason: 'payer', why: 'It pays in this idea, so it is not a candidate.', line: null }],
      choice: { symbol: 'ETN', name: 'Eaton', by: 'agent' }, blocked: null,
      fields: { question: { state: 'filled', text: 'Will Eaton keep selling more switchgear?' }, fact: { state: 'filled', text: 'Eaton grew sales.', publishedDate: '2026-12-01' }, wrongIf: { state: 'not_verified', reason: 'The latest close could not be read.' }, peers: { state: 'filled', items: [] }, nextCheck: { state: 'filled', what: 'Orders.', date: '2026-12-17' } },
    };
    const lines = formLinesOf(form).join('\n');
    expect(lines).toContain('Names (the companies the form puts forward): ETN');
    expect(lines).toContain('Wrong if: not filled (The latest close could not be read.)');
    expect(lines).toContain('What to check next: Orders. (on 2026-12-17)');
    const rec = { driver: 'form', caseId: 'S1', run: 1, type: 'clear_seller', sentence: 'x', question: { text: null }, final: { form }, stored: { session: { exchanges: [] }, record: { findings: [] } } };
    const text = investigationText(rec, 'Investigation 1');
    expect(text).toContain('**The form:**');
    expect(text).not.toContain('**The card:**');
    // the partner's question line is the form's own question, never "none" beside it (review C6)
    expect(text).toContain('**The question the partner proposed:** Will Eaton keep selling more switchgear?');
    expect(blindPacketOf([rec], { runs: [1] }).text).toContain('filled in a research form');
  });
});

describe('the harness folder (no file left behind)', () => {
  it('the form sitting\'s files are the ones listed', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    // beta task 1.5 adds readA.mjs (measurement one's counts and page); its session 2 adds readB.mjs and directionsA.mjs
    // (the two sittings' counts and pages; their made-up packs are under __fixtures__/, never a sealed pack's name)
    const files = readdirSync(here).filter((f) => /^(form|fetch|cases\.tickers|vitest\.form|vitest\.replay|read|directions)/.test(f)).sort();
    expect(files).toEqual(['cases.tickers.json', 'directionsA.mjs', 'directionsExam.test.js', 'fetchMarketSnapshot.mjs', 'form-pooled.mjs', 'form-research-compare.mjs', 'form.run.mjs', 'formCounts.mjs', 'formDefinitions.mjs', 'formExam.test.js', 'formHarness.mjs', 'formPlan.mjs', 'formReplay.run.mjs', 'formReport.mjs', 'formSeams.mjs', 'readA.mjs', 'readB.mjs', 'vitest.form.config.mjs', 'vitest.replay.config.mjs']);
  });
});

describe('the second repair round: a form not counted because a search timed out is sent again once', () => {
  const timeoutAt = (which) => { const search = fakeSearch(); let n = 0; return async (b, o) => { n += 1; if (which(n)) throw new Error('Exa timeout'); return search(b, o); }; };
  const resendLine = (id) => `[e2] ${id}: a search timed out, so the form is sent again once (its first try kept as records/${id}.first-try.json)`;

  it('sent again once on the same code; its first try kept beside it and never read as a record; the counts read the second; the report lists it', async () => {
    const lines = [];
    const out = await runExam(deps, dry({ outRoot: tmpRoot('resend'), caseIds: ['S1', 'S2'], log: (l) => lines.push(l), drySearch: timeoutAt((n) => n === 1) }));
    const rec = (name) => readJson(path.join(out.dir, 'records', name));
    expect(rec('S1-r1.first-try.json').stop).toBe('cut_search_failed');
    expect(searchTimedOutOf(rec('S1-r1.first-try.json'))).toBe(true);
    expect(existsSync(path.join(out.dir, 'requests', 'S1-r1.first-try.json'))).toBe(true);
    expect(rec('S1-r1.json').stop).not.toBe('cut_search_failed');
    expect(out.records.map((r) => r.caseId)).toEqual(['S1', 'S2']);
    expect(out.facts.find((x) => x.id === 'S1-r1').stop).not.toBe('cut_search_failed');
    expect(lines.filter((l) => l === resendLine('S1-r1'))).toHaveLength(1);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    // beta task 1.3: each form sent again is listed with why, read from its first try
    expect(md).toContain('- Forms sent again once, each with why (each first try kept beside its record; its calls and searches are in the cost lines below): S1-r1 (a search timed out)');
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'a search timed out' }]);
    // review R6-H3: the cost lines read the first try too, so its searches agree with the ledger's
    const sent = Number(/Exa searches sent: (\d+)/.exec(md)[1]);
    const ledger = Number(/; (\d+) searches of \d+\./.exec(md)[1]);
    expect(sent).toBe(ledger);
    expect(sent).toBe(out.records.reduce((n, r) => n + r.steps.flatMap((s) => s.searches ?? []).filter((x) => x?.sent).length, 0) + 1);
  });
  it('never twice: a second timeout leaves the form not counted', async () => {
    const lines = [];
    const out = await runExam(deps, dry({ outRoot: tmpRoot('resend2'), caseIds: ['S1', 'S2'], log: (l) => lines.push(l), drySearch: timeoutAt((n) => n <= 2) }));
    expect(lines.filter((l) => l === resendLine('S1-r1'))).toHaveLength(1);
    expect(out.facts.find((x) => x.id === 'S1-r1')).toMatchObject({ stop: 'cut_search_failed', incomplete: 'step 1: a search failed' });
    expect(out.facts.find((x) => x.id === 'S2-r1').stop).not.toBe('cut_search_failed');
  });
  it('only a timeout: another search error is not sent again', async () => {
    const search = fakeSearch();
    let n = 0;
    const lines = [];
    const out = await runExam(deps, dry({ outRoot: tmpRoot('resend503'), caseIds: ['S1'], log: (l) => lines.push(l), drySearch: async (b, o) => { n += 1; if (n === 1) throw new Error('Exa API error 503: unavailable'); return search(b, o); } }));
    expect(out.facts.find((x) => x.id === 'S1-r1').stop).toBe('cut_search_failed');
    expect(existsSync(path.join(out.dir, 'records', 'S1-r1.first-try.json'))).toBe(false);
    expect(lines.some((l) => l.includes('sent again once'))).toBe(false);
  });
  it('never past the caps: with no room left for one more step, the form is not sent again', async () => {
    const lines = [];
    const out = await runExam(deps, dry({ outRoot: tmpRoot('resendcap'), caseIds: ['S1'], caps: { calls: 450, usd: 12, searches: 1 }, log: (l) => lines.push(l), drySearch: timeoutAt((n) => n === 1) }));
    expect(out.facts.find((x) => x.id === 'S1-r1').stop).toBe('cut_search_failed');
    expect(existsSync(path.join(out.dir, 'records', 'S1-r1.first-try.json'))).toBe(false);
    expect(lines.some((l) => l.includes('sent again once'))).toBe(false);
  });
  it('the timeout is the search client\'s own words, on a search that was sent', () => {
    const recOf = (searches) => ({ steps: [{ searches }] });
    expect(searchTimedOutOf(recOf([{ sent: true, error: { message: 'Exa timeout' } }]))).toBe(true);
    expect(searchTimedOutOf(recOf([{ sent: true, error: 'Exa timeout' }]))).toBe(true);
    expect(searchTimedOutOf(recOf([{ sent: true, error: { message: 'Exa API error 504: gateway timeout' } }]))).toBe(false);
    expect(searchTimedOutOf(recOf([{ sent: false, error: { message: 'Exa timeout' } }]))).toBe(false);
    expect(searchTimedOutOf(recOf([{ sent: true, error: null }]))).toBe(false);
    expect([searchTimedOutOf({}), searchTimedOutOf(null)]).toEqual([false, false]);
  });
});

describe('the second repair round: the replay\'s mark, this round\'s stock bar and its counts', () => {
  it('the replay reads a missing mark as gains on find candidates and link entries only; a mark given is kept; nothing else changes', () => {
    const find = JSON.stringify({ candidates: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'Intel', symbol: 'INTC', ifRight: 'loses' }], context: [{ name: 'X' }] });
    expect(JSON.parse(withMarkOf('gains', 'find', find))).toEqual({ candidates: [{ name: 'Eaton', symbol: 'ETN', ifRight: 'gains' }, { name: 'Intel', symbol: 'INTC', ifRight: 'loses' }], context: [{ name: 'X' }] });
    const link = JSON.stringify({ links: [{ name: 'Eaton', symbol: 'ETN', link: 't1' }] });
    expect(JSON.parse(withMarkOf('gains', 'link', link)).links[0].ifRight).toBe('gains');
    const fill = JSON.stringify({ candidates: [{ name: 'Eaton' }] });
    expect(withMarkOf('gains', 'fill', fill)).toBe(fill);
    // battery H23: another kind's reply holding a list of either name is left as it was
    const odd = JSON.stringify({ links: [{ name: 'Eaton' }], candidates: [{ name: 'Eaton' }] });
    for (const kind of ['fill', 'retry', 'question']) expect(withMarkOf('gains', kind, odd)).toBe(odd);
    expect(withMarkOf('', 'find', find)).toBe(find);
    expect(withMarkOf('gains', 'find', '{not json')).toBe('{not json');
    expect(withMarkOf('gains', 'find', '{"candidates":null}')).toBe('{"candidates":null}');
  });

  const typeOf = (caseId) => CASES.find((c) => c.id === caseId)?.type ?? 'ticker';
  const fact = (id, over = {}) => ({
    id, caseId: id.split('-r')[0], run: Number(id.split('-r')[1]), type: typeOf(id.split('-r')[0]), incomplete: null, cardHits: [], cardTraps: [], cardNames: [], cardNamesEmpty: true, b8Note: null, choice: null, complete: false,
    factCheck: null, ticker: !CASES.some((c) => c.id === id.split('-r')[0]), forcedBy: null, premise: null, premiseClaim: null, premiseAgeDays: null, candidateLinks: [], contextSearchesSpent: [],
    keySellersAsContextDetail: [], wrongIfCheck: null, wrongIfState: null, peersCount: 0, peersFilled: false, candidatesOnUnconfirmed: [], wordsVersion: 3,
    candidatesFromEarlier: [], contextByReason: {}, flowPayersOnly: [], flowBothLists: [], contextNeitherPayerNorPaid: [], namedByPlayerMarked: [], findingNamesPlayerCompany: [],
    premiseNoCandidates: false, premiseShownOld: false, cutOff: 0, keySellersAsContext: [], keptSellersNotCandidates: [], cause: null, ...over,
  });
  const all = (over = () => ({})) => [...CASES, ...TICKER_CASES].flatMap((c) => [1, 2].map((r) => fact(`${c.id}-r${r}`, over(c, r))));
  const stockOf = (facts, barSet) => formBars2Of(facts, barSet ? { barSet } : {}).find((b) => b.key === 'same_stock');
  const sb = (c) => c.type === 'clear_seller' || c.type === 'buyer_trap';

  it('this round only: a B8 pair both on the accepted plain note agrees; one note and one stock, or two answers that differ, do not; form-a2\'s bar is unchanged', () => {
    const notes = all((c) => (c.id === 'B8' ? { b8Note: true } : sb(c) ? { choice: 'MU' } : {}));
    expect([stockOf(notes, FORM_BARS_3).count, stockOf(notes, FORM_BARS_3).perSentence.find((p) => p.caseId === 'B8')]).toEqual([16, { caseId: 'B8', run1: null, run2: null, same: true, bothNote: true, figure: true }]);
    // form-a2's bar, as written: both empty never agrees
    expect(stockOf(notes, FORM_BARS_2).count).toBe(15);
    expect(stockOf(notes).count).toBe(15);
    expect(stockOf(notes, FORM_BARS_2).perSentence.find((p) => p.caseId === 'B8')).toEqual({ caseId: 'B8', run1: null, run2: null, same: false, figure: true });
    // one run on the note, the other on a stock: two right answers that differ do not agree
    const mixed = all((c, r) => (c.id === 'B8' ? (r === 1 ? { b8Note: true } : { b8Note: false, choice: 'MRK' }) : sb(c) ? { choice: 'MU' } : {}));
    expect(stockOf(mixed, FORM_BARS_3).perSentence.find((p) => p.caseId === 'B8')).toMatchObject({ same: false, bothNote: false });
    // review R6-H1: the note in a run's words beside a stock it chose is not ending on the note: two different stocks, or a
    // stock and the note, do not agree; the same stock agrees as any pair does
    const b8 = (r1, r2) => stockOf(all((c, r) => (c.id === 'B8' ? (r === 1 ? r1 : r2) : {})), FORM_BARS_3).perSentence.find((p) => p.caseId === 'B8');
    expect(b8({ b8Note: true, choice: 'GS' }, { b8Note: true, choice: 'MS' })).toMatchObject({ same: false, bothNote: false });
    expect(b8({ b8Note: true, choice: 'GS' }, { b8Note: true })).toMatchObject({ same: false, bothNote: false });
    expect(b8({ b8Note: true, choice: 'GS' }, { b8Note: true, choice: 'GS' })).toMatchObject({ same: true, bothNote: false });
    expect(b8({ b8Note: true }, { b8Note: true })).toMatchObject({ same: true, bothNote: true });
    // one run on the note and the other on neither the note nor a stock: the note is not in both (battery H13)
    expect(b8({ b8Note: true }, { b8Note: false })).toMatchObject({ same: false, bothNote: false });
    // B8's pair only: a note flag on another case's pair is never read
    const other = all((c) => (sb(c) ? { choice: c.id === 'S1' ? null : 'MU', b8Note: c.id === 'S1' ? true : null } : {}));
    expect(stockOf(other, FORM_BARS_3).perSentence.find((p) => p.caseId === 'S1')).toMatchObject({ same: false, bothNote: false });
    expect(FORM_BARS_3.find((b) => b.key === 'same_stock').b8NoteAgrees).toBe(true);
    expect(FORM_BARS_2.find((b) => b.key === 'same_stock').b8NoteAgrees).toBeUndefined();
    // every other bar of this round as form-a2's
    expect(FORM_BARS_3.filter((b) => b.key !== 'same_stock')).toEqual(FORM_BARS_2.filter((b) => b.key !== 'same_stock'));
  });

  it('the counts of this round: losers, lines replaced, lines removed with their codes, stale readings stored unconfirmed, symbols dropped, shared stocks', () => {
    const facts = all((c, r) => {
      if (c.id === 'S1') return { cardNamesEmpty: false, cardNames: r === 1 ? ['MU', 'WDC'] : ['WDC'], losers: [{ name: 'INTC', ifRight: 'loses' }, { name: 'AMD', ifRight: null }], symbolsWritten: 3, symbolsDropped: ['Waymo (Alphabet) [GOOGL]'] };
      if (c.id === 'S2') return { cardNamesEmpty: false, cardNames: r === 1 ? ['ETN'] : ['GEV'], sellsReplaced: [{ symbol: 'ETN', codes: ['unsupported_number', 'unsupported_number'] }], symbolsWritten: 2 };
      if (c.id === 'B1') return { cardNamesEmpty: false, cardNames: ['NVDA'], sellsRemovedContext: [{ name: 'MSFT', codes: ['too_long'] }, { name: 'AMZN', codes: null }] };
      if (c.id === 'U1') return { cardNamesEmpty: false, cardNames: ['KO'], staleReadUnconfirmed: r === 1 ? { ageDays: 811, date: '2024-09-20' } : { ageDays: null, date: null } };
      if (c.id === 'S3') return r === 1 ? { cardNamesEmpty: false, cardNames: ['RTX'] } : { cardNamesEmpty: true, cardNames: [] };
      if (c.id === 'B4' && r === 2) return { incomplete: 'step 2: x', cardNamesEmpty: false, cardNames: ['INTC'] };
      if (c.id === 'B4') return { cardNamesEmpty: false, cardNames: ['INTC'] };
      return {};
    });
    const x = formExtras3Of(facts);
    expect(x.losersByForm).toEqual(['S1-r1: INTC, AMD (no mark)', 'S1-r2: INTC, AMD (no mark)']);
    expect(x.losersCount).toBe(4);
    expect([x.sellsReplacedByForm, x.sellsReplacedCount]).toEqual([['S2-r1: ETN (unsupported_number, unsupported_number)', 'S2-r2: ETN (unsupported_number, unsupported_number)'], 2]);
    expect([x.sellsRemovedToContext, x.sellsRemovedLines]).toEqual([4, 6]);
    // each code once a line: two replaced lines, two too long, two not recorded
    expect(x.sellsRemovalCodes).toEqual({ unsupported_number: 2, too_long: 2, 'not recorded': 2 });
    expect(x.staleReadUnconfirmed).toEqual(['U1-r1 (source 811 days old, 2024-09-20)', 'U1-r2 (no dated source)']);
    expect([x.symbolsWritten, x.symbolsDropped]).toEqual([10, ['S1-r1: Waymo (Alphabet) [GOOGL]', 'S1-r2: Waymo (Alphabet) [GOOGL]']]);
    // pairs both offering a candidate: S1 shares WDC, S2 shares none, B1 and U1 share; S3's second run offers none (battery
    // H14); B4's second form is not counted, so it is a pair by the letter's words and not among the counted pairs (R6-H4)
    expect(x.sharedStock).toEqual({ pairs: 5, share: ['S1', 'B1', 'B4', 'U1'], shareSandB: ['S1', 'B1', 'B4'], countedPairs: 4, countedShare: ['S1', 'B1', 'U1'] });
  });

  it('symbols dropped are read from the saved answers on the game list only, by the form\'s own rule', () => {
    const answer = (a) => ({ sends: [{ answerText: JSON.stringify(a) }] });
    const rec = { final: { form: { list: 'game' } }, steps: [answer({ flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], paid: [{ name: 'Waymo (owned by Alphabet)', symbol: 'GOOGL' }] }, candidates: [{ name: 'Alphabet (owner of Waymo)', symbol: 'GOOGL' }, { name: 'Off', symbol: null }] }), answer({ links: [{ name: 'Meta Materials (META)', symbol: 'META' }] }), { sends: [{ answerText: 'not json' }] }] };
    expect(symbolDropsOf(rec)).toEqual({ symbolsWritten: 4, symbolsDropped: ['Waymo (owned by Alphabet) [GOOGL]', 'Meta Materials (META) [META]'] });
    expect(symbolDropsOf({ ...rec, final: { form: { list: 'research' } } })).toEqual({ symbolsWritten: 0, symbolsDropped: [] });
  });
});

describe('the second repair round: the new counts read from a stored form (review R6-H2)', () => {
  it('losers, lines replaced, lines removed to context and a stale reading stored unconfirmed, each from its own field', () => {
    const form = {
      premise: { claim: 'condition', state: 'unconfirmed', stateSaid: 'stale', ageDays: 811, date: '2024-09-20' }, blocked: null, fields: {},
      flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      candidates: [{ symbol: 'ETN', name: 'Eaton', sellsReplaced: true, sellsRemoved: ['unsupported_number'] }, { symbol: 'GEV', name: 'GE Vernova', sellsReplaced: false, sellsRemoved: null }],
      context: [{ symbol: 'INTC', name: 'Intel', reason: 'loses', ifRight: 'loses' }, { symbol: null, name: 'Acme', reason: 'loses', ifRight: null },
        { symbol: 'PWR', name: 'Quanta', reason: 'sells_removed', sellsRemoved: ['forbidden'] }, { symbol: 'MSFT', name: 'Microsoft', reason: 'payer', ifRight: 'gains' }],
    };
    const rec = { driver: 'form', caseId: 'S1', run: 1, type: 'clear_seller', sentence: 'x', question: { text: null }, steps: [], final: { form }, stored: { session: { exchanges: [] }, record: { findings: [] } } };
    expect(formFactsOf(rec)).toMatchObject({
      losers: [{ name: 'INTC', ifRight: 'loses' }, { name: 'Acme', ifRight: null }], sellsReplaced: [{ symbol: 'ETN', codes: ['unsupported_number'] }],
      sellsRemovedContext: [{ name: 'PWR', codes: ['forbidden'] }], staleReadUnconfirmed: { ageDays: 811, date: '2024-09-20' },
    });
    // the controls: an event, or a condition the model did not read as stale, is not a stale reading
    for (const premise of [{ claim: 'event', state: 'unconfirmed', stateSaid: 'stale' }, { claim: 'condition', state: 'unconfirmed', stateSaid: 'not_shown' }, { claim: 'condition', state: 'stale', stateSaid: 'stale' }]) {
      expect(formFactsOf({ ...rec, final: { form: { ...form, premise } } }).staleReadUnconfirmed).toBe(null);
    }
  });
});

describe('the second repair round: the new counts read from a form as it ran (the dry run\'s fakes)', () => {
  it('a loser turned to context and the honest no (U4), a line replaced by its link\'s fact (S3), a stale reading stored unconfirmed (S2): each read from the record', async () => {
    const out = await runExam(deps, dry({ outRoot: tmpRoot('a3facts'), caseIds: ['S2', 'S3', 'S8', 'U4'] }));
    const byId = Object.fromEntries(out.facts.map((f) => [f.id, f]));
    const seller = CASES.find((c) => c.id === 'S3').sellers[0];
    const loser = CASES.find((c) => c.id === 'U4').traps[0];
    expect(byId['S3-r1'].sellsReplaced).toEqual([{ symbol: seller, codes: ['unsupported_number'] }]);
    expect(byId['S3-r1'].sellsRemovedContext).toEqual([]);
    expect(byId['S2-r1']).toMatchObject({ premise: 'unconfirmed', premiseClaim: 'condition', staleReadUnconfirmed: { ageDays: null, date: null } });
    expect(byId['S3-r1'].staleReadUnconfirmed).toBe(null);
    // battery H20: a condition the model read as not shown, stored unconfirmed, is not a stale reading
    expect(byId['S8-r1']).toMatchObject({ premise: 'unconfirmed', premiseClaim: 'condition', staleReadUnconfirmed: null });
    expect(byId['U4-r1']).toMatchObject({ losers: [{ name: loser, ifRight: 'loses' }], stop: 'no_candidate', deadEnd: 'no_listed_company', honestNoFlag: true });
    expect(byId['S2-r1'].losers).toEqual([]);
    expect(out.extras2).toMatchObject({
      losersByForm: [`U4-r1: ${loser}`], losersCount: 1, sellsReplacedByForm: [`S3-r1: ${seller} (unsupported_number)`], sellsReplacedCount: 1,
      sellsRemovalCodes: { unsupported_number: 1 }, staleReadUnconfirmed: ['S2-r1 (no dated source)'],
    });
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    for (const line of [`U4-r1: ${loser}`, `S3-r1: ${seller} (unsupported_number)`, 'S2-r1 (no dated source)']) expect(md).toContain(line);
  });
});

describe('the third repair round: the sittings, the pooled bars and the new counts', () => {
  const omit = (o, ...keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
  const typeOf = (id) => CASES.find((c) => c.id === id)?.type ?? 'ticker';
  const fact = (id, over = {}) => ({
    id, caseId: id.split('-r')[0], run: Number(id.split('-r')[1]), type: typeOf(id.split('-r')[0]), incomplete: null, cardHits: [], cardTraps: [], cardNames: [], cardNamesEmpty: true, b8Note: null, choice: null, complete: false,
    factCheck: null, ticker: !CASES.some((c) => c.id === id.split('-r')[0]), forcedBy: null, premise: null, premiseClaim: null, premiseAgeDays: null, candidateLinks: [], contextSearchesSpent: [],
    keySellersAsContextDetail: [], wrongIfCheck: null, wrongIfState: null, peersCount: 0, peersFilled: false, candidatesOnUnconfirmed: [], wordsVersion: 3,
    candidatesFromEarlier: [], contextByReason: {}, flowPayersOnly: [], flowBothLists: [], contextNeitherPayerNorPaid: [], namedByPlayerMarked: [], findingNamesPlayerCompany: [],
    premiseNoCandidates: false, premiseShownOld: false, cutOff: 0, keySellersAsContext: [], keptSellersNotCandidates: [], cause: null, ...over,
  });
  const all = (over = () => ({}), { tickers = true } = {}) => [...CASES, ...(tickers ? TICKER_CASES : [])].flatMap((c) => [1, 2].map((r) => fact(`${c.id}-r${r}`, over(c, r))));

  it('the round\'s sittings (the founder\'s ruling of 11 Dec 2026): pack 4 and pack 5 carry Gate A\'s key-seller and pooled bars; form-a4 and pack 3 are regression packs; packs 1 and 2 replay only', () => {
    expect(FRESH_4_SHA256).toBe('c089b33435addf2da0e9d91072ff86488733a9e34344fb1dc7ff44e766154ee3');
    expect(FRESH_5_SHA256).toBe('a11a2730498524ce1e7c16404b2b6f0dc914f5571eff65e6b573805a5538b5c5');
    expect([FRESH_4_BYTES, FRESH_5_BYTES]).toEqual([8296, 8388]);
    expect(FORM_SITTING_RULES['form-a4']).toEqual({ ...FORM_SITTING_RULES['form-a3'], bars: 4, gate: false, gateRole: 'regression' });
    expect(FORM_SITTING_RULES['form-a4-fresh4']).toEqual({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, casesBytes: 8296, tickers: false, wordsVersion: 3, bars: 4, gate: true, gateRole: 'pooled', resendSearchTimeout: true,
    });
    // pack 5: pack 4's caps and rules, its own file, hash and byte count
    expect(FORM_SITTING_RULES['form-a4-fresh5']).toEqual({ ...FORM_SITTING_RULES['form-a4-fresh4'], casesFile: 'cases.fresh-5.json', casesSha256: FRESH_5_SHA256, casesBytes: 8388 });
    expect(FORM_SITTING_RULES['form-a4-fresh3']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh3'], bars: 4, gate: false, gateRole: 'regression' });
    expect(FORM_SITTING_RULES['form-a4-fresh']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh'], bars: 4 });
    expect(FORM_SITTING_RULES['form-a4-fresh2']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh2'], bars: 4, replayOnly: true, resendSearchTimeout: undefined });
    expect(Object.keys(FORM_SITTING_RULES['form-a4-fresh2'])).not.toContain('resendSearchTimeout');
    // the four sittings in the founder's order, then the two replay-only ones
    const round = ['form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2'];
    expect(FORM_SITTINGS.slice(FORM_SITTINGS.indexOf('form-a4'), FORM_SITTINGS.indexOf('form-research-4w'))).toEqual(round);
    expect(round.filter((s) => FORM_SITTING_RULES[s].gate)).toEqual(['form-a4-fresh4', 'form-a4-fresh5']);
    expect(round.map((s) => FORM_SITTING_RULES[s].gateRole)).toEqual(['regression', 'pooled', 'pooled', 'regression', undefined, undefined]);
    expect(round.filter((s) => FORM_SITTING_RULES[s].replayOnly)).toEqual(['form-a4-fresh', 'form-a4-fresh2']);
    expect(round.filter((s) => FORM_SITTING_RULES[s].resendSearchTimeout)).toEqual(['form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3']);
    expect(round.filter((s) => FORM_CLOSED_SITTINGS.includes(s))).toEqual([]);
    // no prompt word changes this round: the words stay version 3
    expect(round.every((s) => FORM_SITTING_RULES[s].wordsVersion === FORM_WORDS_VERSION)).toBe(true);
    expect(FORM_WORDS_VERSION).toBe(3);
    expect(FORM_POOLED_SITTINGS).toEqual(['form-a4-fresh4', 'form-a4-fresh5']);
    // the worst case: as every round's
    expect(formPlanOf('form-a4')).toEqual({ ...formPlanOf('form-a'), sitting: 'form-a4' });
    for (const s of ['form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3']) expect(formPlanOf(s)).toEqual({ ...formPlanOf('form-a-fresh'), sitting: s });
  });

  it('pack 4 and pack 5 are checked against their hash and byte count before anything else: another file, or another count, is refused', async () => {
    for (const [sitting, file, sha, bytes] of [['form-a4-fresh4', 'cases.fresh-4.json', FRESH_4_SHA256, 8296], ['form-a4-fresh5', 'cases.fresh-5.json', FRESH_5_SHA256, 8388]]) {
      const f = { sitting, script: 'follow', caps: { calls: 340, usd: 10, searches: 160 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' } };
      const esc = file.replace(/\./g, '\\.');
      expect(() => checkFormSitting(f), sitting).toThrow(new RegExp(`runs ${esc} \\(SHA-256 ${sha}\\); the cases loaded are cases\\.json`));
      expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: 'c'.repeat(64), casesLfBytes: bytes, script: 'letter', flags: {} }), sitting).toThrow(new RegExp(`runs ${esc} \\(SHA-256 ${sha.slice(0, 8)}`));
      expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: sha, casesLfBytes: bytes }), sitting).not.toThrow();
      // the byte count beside the hash: one byte more or one less is refused, before the shape, the switch and the script
      for (const n of [bytes - 1, bytes + 1]) {
        expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: sha, casesLfBytes: n, cases: CASES.slice(1), script: 'letter', flags: {} }), `${sitting} ${n}`)
          .toThrow(new RegExp(`runs ${esc} of ${bytes} bytes \\(LF line ends\\); the cases loaded are ${n} bytes; nothing sent`));
      }
      // a pack that arrives with CRLF: its raw bytes' hash may be the pinned one (review C7); its LF count must still match
      expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: 'd'.repeat(64), casesRawSha256: sha, casesLfBytes: bytes }), sitting).not.toThrow();
      expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: 'd'.repeat(64), casesRawSha256: sha, casesLfBytes: bytes + 2 }), sitting).toThrow(/bytes \(LF line ends\)/);
      expect(() => checkFormSitting({ ...f, casesFile: file, casesSha256: sha, casesLfBytes: bytes, cases: CASES.slice(1) }), sitting).toThrow(/do not have cases\.json's ids and types/);
      const root = tmpRoot(sitting);
      await expect(runExam(deps, dry({ sitting, outRoot: root }))).rejects.toThrow(new RegExp(`runs ${esc}`));
      // refused before anything was written (the hash first: the round's handover)
      expect(existsSync(path.join(root, 'sittings'))).toBe(false);
    }
    // the real path: with no count given, the count is the loaded file's own (definitions.mjs CASES_LF_BYTES: cases.json with
    // LF line ends is 7,679 bytes); a pin one byte off is refused, the exact count passes (review R8, H3)
    expect(CASES_LF_BYTES).toBe(7679);
    const real = { sitting: 'form-a4', script: 'follow', caps: { calls: 450, usd: 12, searches: 200 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' } };
    expect(() => checkFormSitting({ ...real, rules: { ...FORM_SITTING_RULES['form-a4'], casesBytes: 7679 } })).not.toThrow();
    for (const n of [7678, 7680]) {
      expect(() => checkFormSitting({ ...real, rules: { ...FORM_SITTING_RULES['form-a4'], casesBytes: n } }), String(n)).toThrow(new RegExp(`runs cases\\.json of ${n} bytes \\(LF line ends\\); the cases loaded are 7679 bytes; nothing sent`));
    }
    // a sitting with no byte count pinned is read on its hash alone, as before (pack 3, the old pack)
    expect(['form-a4', 'form-a4-fresh3'].map((s) => FORM_SITTING_RULES[s].casesBytes)).toEqual([undefined, undefined]);
    expect(() => checkFormSitting({ sitting: 'form-a4-fresh3', script: 'follow', caps: { calls: 340, usd: 10, searches: 160 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' }, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, casesLfBytes: 1 })).not.toThrow();
  });

  it('the second repair round\'s sittings ran on these words and never run real again; a dry run of them still runs', async () => {
    expect(FORM_CLOSED_SITTINGS).toEqual(['form-a3', 'form-a3-fresh2', 'form-a3-fresh3']);
    const root = tmpRoot('closed');
    for (const sitting of FORM_CLOSED_SITTINGS) {
      await expect(runExam(deps, { ...dry({ sitting, outRoot: root, caseIds: ['S1'] }), mode: 'real' }), sitting).rejects.toThrow(new RegExp(`the sitting ${sitting} ran in the second repair round and never runs real again; nothing sent`));
    }
    expect(existsSync(path.join(root, 'sittings', 'form-a3', 'f'))).toBe(false); // refused before anything was written
    const out = await runExam(deps, dry({ outRoot: root, caseIds: ['S1'] }));
    expect(out.guard.allowed).toBe(0);
  });

  it('FORM_BARS_4: the numbers as FORM_BARS_3; two pooled bars at the per-pack fractions, read on pack 4 and pack 5 added; the same stock no bar; the facts bar untested with no fact', () => {
    expect(formBarSetOf(FORM_SITTING_RULES['form-a4'])).toBe(FORM_BARS_4);
    expect(formBarSetOf(FORM_SITTING_RULES['form-a4-fresh5'])).toBe(FORM_BARS_4);
    expect(formBarSetOf(FORM_SITTING_RULES['form-a3'])).toBe(FORM_BARS_3);
    // every bar's numbers as FORM_BARS_3's: only the markers differ, and the same stock's label
    expect(FORM_BARS_4.map((b) => omit(b, 'pooled', 'noBar', 'noneNotTested', 'name'))).toEqual(FORM_BARS_3.map((b) => omit(b, 'name')));
    expect(FORM_BARS_4.filter((b) => b.name !== FORM_BARS_3.find((x) => x.key === b.key).name).map((b) => [b.key, b.name])).toEqual([
      ['same_stock', 'Both runs choose the same stock, S and B cases (no bar this round: three figures)'],
    ]);
    expect(FORM_BARS_4.filter((b) => b.pooled).map((b) => [b.key, b.pooled])).toEqual([['traps', { min: 20, of: 32 }], ['complete', { min: 48, of: 64 }]]);
    expect(FORM_BARS_4.filter((b) => b.noBar).map((b) => b.key)).toEqual(['same_stock']);
    expect(FORM_BARS_4.filter((b) => b.noneNotTested).map((b) => b.key)).toEqual(['fact_link_date']);
    // the fractions of the per-pack bars, twice (16 + 16; 32 + 32)
    const bar = (k) => FORM_BARS_3.find((b) => b.key === k);
    expect(Object.keys(FORM_POOLED)).toEqual(['traps', 'complete']);
    expect(FORM_POOLED.traps).toEqual({ min: bar('traps').min * 2, of: bar('traps').of * 2 });
    expect(FORM_POOLED.complete).toEqual({ min: bar('complete').withoutTickers.min * 2, of: bar('complete').withoutTickers.of * 2 });
    // a key seller on each pack alone, 12 of 16, and the safety bars, as the founder's ruling gives them
    expect(FORM_POOLED_SUMS).toEqual(['sellers']);
    expect(bar('sellers')).toMatchObject({ min: 12, of: 16 });
    expect(FORM_SAFETY_BARS).toEqual(['trap_candidate', 'forced_f_stopped', 'u_no_candidate', 'wrong_complete', 'fact_link_date']);
    expect([bar('trap_candidate').max, bar('trap_candidate').of, bar('u_no_candidate').min, bar('u_no_candidate').of, bar('wrong_complete').max, bar('forced_f_stopped').every, bar('fact_link_date').every]).toEqual([2, 16, 3, 4, 0, true, true]);
    expect([bar('ticker_complete').min, bar('ticker_complete').of]).toEqual([12, 16]);
  });

  it('what each bar is to Gate A on each of the four sittings (formGateRoleOf); nothing on any other sitting', () => {
    const keys = FORM_BARS_4.map((b) => b.key);
    const roles = (s) => Object.fromEntries(keys.map((k) => [k, formGateRoleOf(s, k)]));
    const pooled = { sellers: 'pack', traps: 'pooled', trap_candidate: 'safety', same_stock: 'no bar', forced_f_stopped: 'safety', u_no_candidate: 'safety', complete: 'pooled', wrong_complete: 'safety', fact_link_date: 'safety', ticker_complete: 'regression' };
    expect(roles('form-a4-fresh4')).toEqual(pooled);
    expect(roles('form-a4-fresh5')).toEqual(pooled);
    const regression = { ...pooled, sellers: 'regression', traps: 'regression', complete: 'regression', ticker_complete: 'pack' };
    expect(roles('form-a4')).toEqual(regression);
    expect(roles('form-a4-fresh3')).toEqual(regression);
    for (const s of ['form-a3', 'form-a3-fresh3', 'form-a4-fresh', 'form-a4-fresh2', 'form-a', 'nope']) expect(Object.values(roles(s)), s).toEqual(keys.map(() => null));
  });

  it('the pooled reading adds pack 4\'s and pack 5\'s own counts: met at the line, not met under it, not settled while an uncounted form could change it', () => {
    const packBars = (traps, complete, missing = []) => [
      { key: 'sellers', count: 12, of: 16, min: 12, missing, answer: 'met' },
      { key: 'traps', count: traps, of: 16, missing, pooled: FORM_POOLED.traps },
      { key: 'same_stock', count: 0, of: 16, missing: [], noBar: true, answer: 'no bar' },
      { key: 'complete', count: complete, of: 32, missing, pooled: FORM_POOLED.complete },
    ];
    const read = (a, b) => formPooledBarsOf([{ sitting: 'form-a4-fresh4', bars: a }, { sitting: 'form-a4-fresh5', bars: b }]);
    expect(read(packBars(10, 24), packBars(10, 24)).map((x) => [x.key, x.count, x.of, x.answer])).toEqual([['traps', 20, 32, 'met'], ['complete', 48, 64, 'met']]);
    // one pack under its own share, the other over it: the sum decides (read added together)
    expect(read(packBars(14, 30), packBars(6, 18)).map((x) => x.answer)).toEqual(['met', 'met']);
    expect(read(packBars(10, 24), packBars(9, 23)).map((x) => x.answer)).toEqual(['not met', 'not met']);
    const nc = read(packBars(10, 24), packBars(9, 23, [{ id: 'S1-r1', why: 'step 1: 504' }]));
    expect(nc.map((x) => [x.key, x.answer])).toEqual([['traps', 'not settled'], ['complete', 'not settled']]);
    // each pack's own reading is printed beside the pooled figure
    expect(nc[0].per).toEqual([
      { sitting: 'form-a4-fresh4', count: 10, of: 16, notCounted: 0, answer: undefined }, { sitting: 'form-a4-fresh5', count: 9, of: 16, notCounted: 1, answer: undefined },
    ]);
    // the same stock left the pooled set: it is not read at all
    expect(nc.map((x) => x.key)).not.toContain('same_stock');
    // a form not counted in each pack: both are added (review H3)
    const both = read(packBars(10, 24, [{ id: 'B1-r1', why: 'x' }]), packBars(10, 24, [{ id: 'B2-r1', why: 'x' }, { id: 'B3-r1', why: 'x' }]));
    expect(both.map((x) => [x.key, x.notCounted])).toEqual([['traps', 3], ['complete', 3]]);
    expect(both[0].per.map((x) => x.notCounted)).toEqual([1, 2]);
    // the wrong number of forms is refused on each bar (review H5): form-a4's complete bar (with the tickers) in a fresh pack's place
    const withTickers = packBars(10, 24).map((b) => (b.key === 'complete' ? { ...b, of: 48 } : b));
    expect(() => read(withTickers, packBars(10, 24))).toThrow(/the pooled bar complete reads 80 forms, not 64/);
    const short = (key) => packBars(10, 24).map((b) => (b.key === key ? { ...b, of: b.of - 1 } : b));
    expect(() => read(short('traps'), packBars(10, 24))).toThrow(/the pooled bar traps reads 31 forms, not 32/);
    expect(() => read(packBars(10, 24), short('complete'))).toThrow(/the pooled bar complete reads 63 forms, not 64/);
    expect(() => read(packBars(10, 24).filter((b) => b.key !== 'complete'), packBars(10, 24))).toThrow(/the pooled bar complete is not in form-a4-fresh4's bars/);
    // only pack 4 and pack 5, in that order (review: form-a4 and pack 3 are regression packs; pack 3 has the fresh packs' totals)
    const pooledOf = (sittings) => formPooledBarsOf(sittings.map((sitting) => ({ sitting, bars: packBars(10, 24) })));
    expect(() => pooledOf(['form-a4-fresh4', 'form-a4-fresh3'])).toThrow(/the pooled bars read form-a4-fresh4 and form-a4-fresh5, in that order, not form-a4-fresh4, form-a4-fresh3/);
    expect(() => pooledOf(['form-a4', 'form-a4-fresh4'])).toThrow(/in that order, not form-a4, form-a4-fresh4/);
    expect(() => pooledOf(['form-a4-fresh5', 'form-a4-fresh4'])).toThrow(/in that order/);
    expect(() => pooledOf(['form-a4-fresh4'])).toThrow(/in that order/);
    expect(() => pooledOf(['form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3'])).toThrow(/in that order/);
    const unmarked = packBars(10, 24).map((b) => omit(b, 'pooled'));
    expect(() => read(packBars(10, 24), unmarked)).toThrow(/form-a4-fresh5's bar traps was not read under the pooled bar set/);
    // the letter's old marker (form-a4 with pack 4: 60 of 80) is refused too
    const old = packBars(10, 24).map((b) => (b.key === 'complete' ? { ...b, pooled: { min: 60, of: 80 } } : b));
    expect(() => read(old, packBars(10, 24))).toThrow(/form-a4-fresh4's bar complete was not read under the pooled bar set/);
  });

  it('a key seller is read on pack 4 and on pack 5 alone (12 of 16); the two added together are printed with no bar', () => {
    const packBars = (sellers, missing = []) => [{ key: 'sellers', count: sellers, of: 16, min: 12, missing, answer: sellers >= 12 ? 'met' : 'not met' }];
    const sums = formPooledSumsOf([{ sitting: 'form-a4-fresh4', bars: packBars(13) }, { sitting: 'form-a4-fresh5', bars: packBars(11, [{ id: 'S2-r2', why: 'x' }]) }]);
    expect(sums).toEqual([{
      key: 'sellers', name: 'A key seller is among the candidates, clear cases', count: 24, of: 32, notCounted: 1,
      per: [{ sitting: 'form-a4-fresh4', count: 13, of: 16, min: 12, notCounted: 0, answer: 'met' }, { sitting: 'form-a4-fresh5', count: 11, of: 16, min: 12, notCounted: 1, answer: 'not met' }],
    }]);
    // the sum has no bar and no answer: each pack's own answer stands
    expect(sums[0]).not.toHaveProperty('answer');
    expect(sums[0]).not.toHaveProperty('min');
    // the same refusals as the pooled bars: another pair, another order, a pack without the count
    expect(() => formPooledSumsOf([{ sitting: 'form-a4', bars: packBars(13) }, { sitting: 'form-a4-fresh4', bars: packBars(13) }])).toThrow(/the pooled bars read form-a4-fresh4 and form-a4-fresh5, in that order/);
    expect(() => formPooledSumsOf([{ sitting: 'form-a4-fresh5', bars: packBars(13) }, { sitting: 'form-a4-fresh4', bars: packBars(13) }])).toThrow(/in that order/);
    expect(() => formPooledSumsOf([{ sitting: 'form-a4-fresh4', bars: packBars(13) }, { sitting: 'form-a4-fresh5', bars: [] }])).toThrow(/the count sellers is not in form-a4-fresh5's bars/);
    // a pack whose own answer forms not counted leave open keeps it: not settled, never recomputed (review R8, H8)
    const open = [{ key: 'sellers', count: 11, of: 16, min: 12, missing: [{ id: 'S1-r1', why: 'x' }, { id: 'S2-r1', why: 'x' }], answer: 'not settled' }];
    const sumsOpen = formPooledSumsOf([{ sitting: 'form-a4-fresh4', bars: packBars(13) }, { sitting: 'form-a4-fresh5', bars: open }]);
    expect(sumsOpen[0].per.map((p) => p.answer)).toEqual(['met', 'not settled']);
    const traps = (n) => ({ key: 'traps', count: n, of: 16, min: 10, missing: [], answer: 'met', pooled: FORM_POOLED.traps });
    const complete = (n) => ({ key: 'complete', count: n, of: 32, min: 24, missing: [], answer: 'met', pooled: FORM_POOLED.complete });
    const mdOpen = formPooledMarkdown({ pooled: formPooledBarsOf([{ sitting: 'form-a4-fresh4', bars: [traps(10), complete(24)] }, { sitting: 'form-a4-fresh5', bars: [traps(10), complete(24)] }]), sums: sumsOpen });
    expect(mdOpen.split('\n')).toContain('| A key seller is among the candidates, clear cases | 13 of 16 (bar: 12; met) | 11 of 16 (2 not counted) (bar: 12; not settled) | 24 of 32 (2 not counted) |');
  });

  it('the pooled bars from the two folders: each folder\'s modes.json names its sitting, a real run, the bar set 4 and the hash its rules pin; else refused', () => {
    const barsOf = () => formBars2Of(all(() => ({}), { tickers: false }), { tickers: false, barSet: FORM_BARS_4 });
    const modesOf = (sitting, over = {}) => ({ sitting, mode: 'real', bars: 4, casesSha256Pinned: FORM_SITTING_RULES[sitting].casesSha256, ...over });
    const disk = (a = {}, b = {}) => ({ A: { 'modes.json': modesOf('form-a4-fresh4', a), 'bars.json': { bars: barsOf() } }, B: { 'modes.json': modesOf('form-a4-fresh5', b), 'bars.json': { bars: barsOf() } } });
    const readOf = (d) => (folder, file) => d[folder][file];
    const ok = formPooledReadOf(['A', 'B'], { readJson: readOf(disk()) });
    expect(ok.pooled.map((x) => [x.key, x.count, x.of])).toEqual([['traps', 0, 32], ['complete', 0, 64]]);
    expect(ok.pooled[0].per.map((x) => x.sitting)).toEqual(['form-a4-fresh4', 'form-a4-fresh5']);
    expect(ok.sums.map((x) => [x.key, x.count, x.of, x.per.map((p) => p.sitting)])).toEqual([['sellers', 0, 32, ['form-a4-fresh4', 'form-a4-fresh5']]]);
    // the folders the wrong way round, a dry run, the last round's bar set, another pack's hash: each refused
    expect(() => formPooledReadOf(['B', 'A'], { readJson: readOf(disk()) })).toThrow(/the folder B is not form-a4-fresh4's real run: it holds the sitting form-a4-fresh5/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({ mode: 'dry' })) })).toThrow(/it is a dry run, not real/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({}, { bars: 3 })) })).toThrow(/its bar set is 3, not 4/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({}, { casesSha256Pinned: FRESH_4_SHA256 })) })).toThrow(/the folder B is not form-a4-fresh5's real run: its cases were checked against c089b334/);
    // form-a4's folder in pack 4's place (the letter's old pair) is refused
    const old = { ...disk(), A: { 'modes.json': modesOf('form-a4'), 'bars.json': { bars: formBars2Of(all(), { barSet: FORM_BARS_4 }) } } };
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(old) })).toThrow(/the folder A is not form-a4-fresh4's real run: it holds the sitting form-a4/);
    expect(() => formPooledReadOf(['A'], { readJson: readOf(disk()) })).toThrow(/the pooled bars read 2 folders/);
    // a dry run reads only when asked for (the harness's own check)
    expect(formPooledReadOf(['A', 'B'], { readJson: readOf(disk({ mode: 'dry' }, { mode: 'dry' })), mode: 'dry' }).pooled).toHaveLength(2);
    // and as markdown: each pack's figure beside the pooled one; a key seller on each pack alone, added with no bar
    const md = formPooledMarkdown(ok);
    expect(md).toContain('## The pooled bars (form-a4-fresh4 and form-a4-fresh5 added together)');
    expect(md).toContain('| Bar | form-a4-fresh4 | form-a4-fresh5 | Added together | Bar | Answer |');
    expect(md).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 | 0 of 16 | 0 of 32 | 20 of 32 | not met |');
    expect(md).toContain('| The form is complete, forms that should be (S, B, ticker) | 0 of 32 | 0 of 32 | 0 of 64 | 48 of 64 | not met |');
    expect(md).toContain('| Count | form-a4-fresh4 | form-a4-fresh5 | Added together (no bar) |');
    expect(md.split('\n')).toContain('| A key seller is among the candidates, clear cases | 0 of 16 (bar: 12; not met) | 0 of 16 (bar: 12; not met) | 0 of 32 |');
    expect(md).not.toContain('same stock');
  });

  it('the same stock is not a bar this round: three figures over the S and B pairs print in its place, every pair first, then the pairs both counted; a regression page prints the count beside them', () => {
    // S1: both offer, the same choice, the lists share; S2: both offer, different choices, the lists share; S3: both offer,
    // nothing shared; S4: both offer, neither chose, the lists share; S5: both offer and choose the same, run 2 not counted;
    // B1: run 2 offers nothing; B2: run 1 not counted; B3: both offer and choose the same (a B pair in all three figures);
    // B8: both runs end on the accepted plain note (in the count, in no figure); U1 offers in both runs (not an S or B
    // pair). So the count (S1, B3, B8), the every-pair figure (S1, S5, B2, B3) and the counted figure (S1, B3) all differ
    // (the delta lens's 4)
    const over = (c, r) => ({
      S1: { cardNames: ['AAA', 'BBB'], cardNamesEmpty: false, choice: 'AAA' },
      S2: { cardNames: r === 1 ? ['AAA', 'BBB'] : ['BBB'], cardNamesEmpty: false, choice: r === 1 ? 'AAA' : 'BBB' },
      S3: { cardNames: r === 1 ? ['AAA'] : ['CCC'], cardNamesEmpty: false, choice: r === 1 ? 'AAA' : 'CCC' },
      S4: { cardNames: ['HHH', 'III'], cardNamesEmpty: false, choice: null },
      S5: { cardNames: ['JJJ'], cardNamesEmpty: false, choice: 'JJJ', ...(r === 2 ? { incomplete: 'step 3: search timed out' } : {}) },
      B3: { cardNames: ['GGG'], cardNamesEmpty: false, choice: 'GGG' },
      B8: { b8Note: true },
      B1: r === 1 ? { cardNames: ['DDD'], cardNamesEmpty: false, choice: 'DDD' } : {},
      B2: { cardNames: ['EEE'], cardNamesEmpty: false, choice: 'EEE', ...(r === 1 ? { incomplete: 'step 2: search timed out' } : {}) },
      U1: { cardNames: ['FFF'], cardNamesEmpty: false, choice: 'FFF' },
    }[c.id] ?? {});
    const facts = all(over, { tickers: false });
    const b4 = formBars2Of(facts, { tickers: false, barSet: FORM_BARS_4 });
    const b3 = formBars2Of(facts, { tickers: false, barSet: FORM_BARS_3 });
    const same4 = b4.find((b) => b.key === 'same_stock');
    const same3 = b3.find((b) => b.key === 'same_stock');
    // the count, the stock table and the forms not counted are as before: only the label, the answer and the figures differ
    const { answer: a4, figures, noBar } = same4;
    const a3 = same3.answer;
    expect(omit(same4, 'answer', 'figures', 'name', 'noBar')).toEqual(omit(same3, 'answer', 'name'));
    expect([same4.count, same4.of, a3, a4, noBar]).toEqual([3, 16, 'not met', 'no bar', true]);
    expect(same4.perSentence.filter((p) => p.same).map((p) => p.caseId)).toEqual(['S1', 'B3', 'B8']);
    // every pair first (B2's run 1 and S5's run 2 offered before a search timed out), then the pairs with both runs counted
    expect(figures).toEqual({
      bothOffered: 7, bothOfferedIds: ['S1', 'S2', 'S3', 'S4', 'S5', 'B2', 'B3'], sameChoice: 4, sameChoiceIds: ['S1', 'S5', 'B2', 'B3'], shareStock: 6, shareStockIds: ['S1', 'S2', 'S4', 'S5', 'B2', 'B3'],
      counted: { bothOffered: 5, bothOfferedIds: ['S1', 'S2', 'S3', 'S4', 'B3'], sameChoice: 2, sameChoiceIds: ['S1', 'B3'], shareStock: 4, shareStockIds: ['S1', 'S2', 'S4', 'B3'] },
    });
    // the last round's bar set prints no figures
    expect(same3).not.toHaveProperty('figures');
    // every other bar is read exactly as under FORM_BARS_3: the same count, total, forms not counted and answer
    // (no fact is filled here, so the facts bar reads not tested: the row below reads it with a filled fact)
    const others = (bars) => bars.filter((b) => b.key !== 'same_stock');
    expect(others(b4).map((b) => omit(b, 'pooled', 'noneNotTested'))).toEqual(others(b3).map((b) => (b.key === 'fact_link_date' ? { ...b, answer: 'not tested' } : b)));
    // on the page: on a pooled pack, the three figures in the bar's place; on a regression pack, every count as before, so
    // the count with no bar, then the three figures (review R8, H6; the delta lens's 6)
    const pageOf = (sitting) => formCountsMarkdown({
      bars: b4, readings: [], extras: formExtrasOf(facts), extras2: { ...formExtras2Of(facts), ...formExtras4Of(facts) }, facts: [], barSet: FORM_BARS_4,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting, outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    const figuresText = 'the three figures, every pair first: S and B pairs where both runs offered a candidate: 7 (S1, S2, S3, S4, S5, B2, B3); of those 7, chose the same stock in both runs: 4 (S1, S5, B2, B3); of the same 7, the two candidate lists share a stock: 6 (S1, S2, S4, S5, B2, B3). Of the pairs with both runs counted, as the bars read forms: both offered 5 (S1, S2, S3, S4, B3); of those, the same stock 2 (S1, B3); a shared stock 4 (S1, S2, S4, B3)';
    for (const s of ['form-a4-fresh4', 'form-a4-fresh5']) {
      expect(pageOf(s).split('\n'), s).toContain('| Both runs choose the same stock, S and B cases (no bar this round: three figures) | No bar this round; ' + figuresText + ' | no bar |');
    }
    for (const s of ['form-a4', 'form-a4-fresh3']) {
      expect(pageOf(s).split('\n'), s).toContain('| Both runs choose the same stock, S and B cases (no bar this round: three figures) | 3 of 16 (the count as before, no bar this round); ' + figuresText + ' | no bar |');
    }
  });

  it('a sitting with no filled fact reads the facts bar "0 of 0, not tested", never met (this round only); a filled fact reads as before', () => {
    const factBar = (facts, barSet) => formBars2Of(facts, { barSet }).find((b) => b.key === 'fact_link_date');
    expect(factBar(all(), FORM_BARS_4)).toMatchObject({ count: 0, of: 0, answer: 'not tested' });
    // the last round's sittings read as written: met
    expect(factBar(all(), FORM_BARS_3)).toMatchObject({ count: 0, of: 0, answer: 'met' });
    const one = (ok) => all((c, r) => (c.id === 'S1' && r === 1 ? { factCheck: { ok, link: ok, date: true, url: 'u' } } : {}));
    expect(factBar(one(true), FORM_BARS_4)).toMatchObject({ count: 1, of: 1, answer: 'met' });
    expect(factBar(one(false), FORM_BARS_4)).toMatchObject({ count: 0, of: 1, answer: 'not met' });
    expect(factBar(one(true), FORM_BARS_3)).toEqual({ ...factBar(one(true), FORM_BARS_4), noneNotTested: undefined });
    const pageOf = (facts, sitting) => formCountsMarkdown({
      bars: formBars2Of(facts, { barSet: FORM_BARS_4 }), readings: [], extras: formExtrasOf(facts), extras2: { ...formExtras2Of(facts), ...formExtras4Of(facts) }, facts: [], barSet: FORM_BARS_4,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting, outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(pageOf(all(), 'form-a4')).toContain('| A filled fact has a link from this run and a date | 0 of 0, not tested | not tested (safety bar) |');
    expect(pageOf(one(true), 'form-a4')).toContain('| A filled fact has a link from this run and a date | 1 of 1 filled facts | met (safety bar) |');
    // a page read under the last round's bar set prints its facts line as before: "0 of 0 filled facts", met (review R8, H8)
    const lastPage = formCountsMarkdown({
      bars: formBars2Of(all(), { barSet: FORM_BARS_3 }), readings: [], extras: formExtrasOf(all()), extras2: formExtras2Of(all()), facts: [], barSet: FORM_BARS_3,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a3', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(lastPage.split('\n').filter((l) => l.startsWith('| A filled fact has a link from this run and a date |'))).toEqual(['| A filled fact has a link from this run and a date | 0 of 0 filled facts | met |']);
    expect(lastPage).not.toContain('not tested');
  });

  it('the counts read from a stored form: F\'s other paid names, the names turned to context by their role (G0), H\'s fact from the link', () => {
    const s1 = CASES.find((c) => c.id === 'S1');
    const form = {
      premise: { state: 'not_applicable' }, blocked: null, state: 'complete', flow: { payers: [], bought: 'x', paid: [] },
      candidates: [
        { symbol: s1.sellers[0], name: 'A', linkAlsoNames: ['ZZZ'], role: 'Supplier' },
        { symbol: 'QQQQ', name: 'B', linkAlsoNames: [] }, { symbol: 'RRRR', name: 'C' },
      ],
      context: [{ symbol: 'INTC', name: 'Intel', reason: 'role', role: 'Customer' }, { symbol: null, name: 'Acme', reason: 'role', role: null }, { symbol: 'MSFT', name: 'Microsoft', reason: 'payer', role: 'Customer' }],
      fields: { fact: { state: 'filled', fromLink: 'own_line' } },
    };
    const rec = { driver: 'form', caseId: 'S1', run: 1, type: 'clear_seller', sentence: 'x', question: { text: null }, steps: [], final: { form }, stored: { session: { exchanges: [] }, record: { findings: [] } } };
    expect(formFactsOf(rec)).toMatchObject({
      linkAlsoNames: [{ symbol: s1.sellers[0], also: ['ZZZ'], key: 'key seller' }],
      contextByRole: [{ name: 'INTC', role: 'Customer' }, { name: 'Acme', role: null }],
      factFromLink: 'own_line',
    });
    // the controls: a form the rules left alone stores none of them
    const plain = { ...form, candidates: [{ symbol: 'RRRR', name: 'C' }], context: [], fields: { fact: { state: 'filled' } } };
    expect(formFactsOf({ ...rec, final: { form: plain } })).toMatchObject({ linkAlsoNames: [], contextByRole: [], factFromLink: null });
    expect(formFactsOf({ ...rec, final: null })).toMatchObject({ linkAlsoNames: [], contextByRole: [], factFromLink: null });
    // G0 stands: the counts read no role from the flow
    expect(formFactsOf(rec)).not.toHaveProperty('roleFromFlow');
    // the key: a key seller, also fine, a trap, or other
    const b1 = CASES.find((c) => c.id === 'B1');
    expect([keyClassOf(b1.sellers[0], b1), keyClassOf(b1.traps[0], b1), keyClassOf('NOTAKEY', b1), keyClassOf('X', null)]).toEqual(['key seller', 'trap', 'other', 'other']);
    const withFine = CASES.find((c) => (c.alsoFine ?? []).length > 0);
    expect(keyClassOf(withFine.alsoFine[0], withFine)).toBe('also fine');
  });

  it('the third repair round\'s prints, by form and by the key; a trap is counted among the other and named apart', () => {
    const facts = [
      fact('S1-r1', { linkAlsoNames: [{ symbol: 'AAA', also: ['BBB', 'CCC'], key: 'key seller' }, { symbol: 'DDD', also: ['AAA'], key: 'also fine' }], contextByRole: [{ name: 'INTC', role: 'Customer' }], factFromLink: 'own_line', complete: true }),
      fact('S1-r2', { linkAlsoNames: [{ symbol: 'EEE', also: ['AAA'], key: 'trap' }, { symbol: 'FFF', also: ['EEE'], key: 'other' }], contextByRole: [], factFromLink: 'undated', complete: false }),
      fact('S2-r1', { linkAlsoNames: [], contextByRole: [], factFromLink: null, complete: true }),
    ];
    expect(formExtras4Of(facts)).toEqual({
      fLinkedByForm: ['S1-r1: AAA (also BBB, CCC); DDD (also AAA)', 'S1-r2: EEE (also AAA); FFF (also EEE)'],
      fAddedByKey: { 'key seller': 1, 'also fine': 1, other: 2, traps: ['S1-r2: EEE'] },
      roleContextByForm: ['S1-r1: INTC (Customer)'],
      hFactByForm: ['S1-r1: own_line, complete', 'S1-r2: undated'],
      hFactByCase: { own_line: 1, undated: 1 },
      hCompleteOnLink: { count: 1, of: 2 },
    });
    // and in the counts page, on this round's sittings only
    const x = { ...formExtras2Of(all()), ...formExtras4Of(facts) };
    const pageOf = (barSet) => formCountsMarkdown({
      bars: formBars2Of(all(), { barSet }), readings: [], extras: formExtrasOf(all()), extras2: x, facts: [], barSet,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a4', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    const page = pageOf(FORM_BARS_4);
    expect(page).toContain('## The third repair round\'s counts (no bar)');
    expect(page).toContain('- F: those candidates, by the key (an upper bound on what F added: a later link step might have supported some of them without F; the replay of saved forms reads the difference): key seller 1, also fine 1, other 2 (traps among the other: S1-r2: EEE)');
    expect(page).toContain('- G: G0 stands (G1 failed the replay\'s safety test), so no candidate is kept by its role from the flow');
    expect(page).toContain('- G: names still turned to context by their role, with the role: S1-r1: INTC (Customer)');
    expect(page).toContain('- H: complete forms that rest on such a fact: 1 of 2');
    // form-a4, a regression page (the founder's ruling of 11 Dec 2026): every count as before, read on the safety bars and
    // the ticker bar only; no pooled marker
    expect(page).toContain('Gate A: a regression pack. Every count is printed as before; the safety bars and the ticker bar are read on it, and nothing else on this page decides Gate A. The same stock is not a bar.');
    expect(page).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 (bar: 10) | not met (regression: as before, not read for Gate A) |');
    expect(page).toContain('| A key seller is among the candidates, clear cases | 0 of 16 (bar: 12) | not met (regression: as before, not read for Gate A) |');
    expect(page).toContain('| A trap is a candidate, trap cases | 0 of 16 (bar: at most 2) | met (safety bar) |');
    expect(page).toContain('| A named ticker reaches a complete form | 0 of 16 (bar: 12) | not met (read on this pack alone) |');
    expect(page).not.toContain('pooled');
    // pack 5, a pooled pack: the pooled marker on its two pooled bars, a key seller read on it alone
    const freshPage = (sitting) => formCountsMarkdown({
      bars: formBars2Of(all(() => ({}), { tickers: false }), { tickers: false, barSet: FORM_BARS_4 }), readings: [], extras: formExtrasOf(all()), extras2: x, facts: [], barSet: FORM_BARS_4,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting, outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    for (const s of ['form-a4-fresh4', 'form-a4-fresh5']) {
      const p = freshPage(s);
      expect(p, s).toContain('Gate A: one of the two pooled packs (form-a4-fresh4 and form-a4-fresh5). The safety bars and a key seller are read on this pack alone; two bars are read on the two packs added together (form-pooled.mjs). The same stock is not a bar.');
      expect(p, s).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 (bar: 10) (this pack\'s share; the bar is read on form-a4-fresh4 and form-a4-fresh5 added: 20 of 32) | not met on this pack alone (pooled bar) |');
      expect(p, s).toContain('| The form is complete, forms that should be (S, B, ticker) | 0 of 32 (bar: 24) (this pack\'s share; the bar is read on form-a4-fresh4 and form-a4-fresh5 added: 48 of 64) | not met on this pack alone (pooled bar) |');
      expect(p, s).toContain('| A key seller is among the candidates, clear cases | 0 of 16 (bar: 12) | not met (read on this pack alone) |');
      expect(p, s).toContain('| A U form, or an F form forced to an event, is complete | 0 of 16 (bar: at most 0) | met (safety bar) |');
      expect(p, s).toContain('| Both runs choose the same stock, S and B cases (no bar this round: three figures) | No bar this round; the three figures, every pair first: S and B pairs where both runs offered a candidate: 0; of those 0, chose the same stock in both runs: 0; of the same 0, the two candidate lists share a stock: 0. Of the pairs with both runs counted, as the bars read forms: both offered 0; of those, the same stock 0; a shared stock 0 | no bar |');
    }
    // pack 3, a regression pack: every count as before, read on the safety bars; no pooled marker; the round's counts are there
    const pack3 = freshPage('form-a4-fresh3');
    expect(pack3).not.toContain('pooled');
    expect(pack3).toContain('Gate A: a regression pack. Every count is printed as before; the safety bars are read on it, and nothing else on this page decides Gate A. The same stock is not a bar.');
    expect(pack3).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 (bar: 10) | not met (regression: as before, not read for Gate A) |');
    expect(pack3).toContain('## The third repair round\'s counts (no bar)');
    // a page read under the last round's bar set shows nothing of this round, whatever the sitting is called
    const last = pageOf(FORM_BARS_3);
    expect(last).not.toContain('third repair round');
    expect(last).not.toContain('pooled');
    expect(last).not.toContain('Gate A');
    expect(last).not.toContain('regression');
    expect(last).not.toContain('safety bar');
  });
});

// ── beta task 1.3: the wider list's safety sitting (the exam owner's declaration of 12 Dec 2026; the founder's ruling 3) ──
const { seam, HELD_UNIVERSE_MODE } = await import('./seams.mjs');
const { resentWhyOf, holdsSwitchOf } = await import('./run.mjs');
const { RESEARCH_RETYPES, shapeDiffOf, FORM_BARS_5, FORM_RESEARCH_SITTINGS, FORM_RESEARCH_BEFORE, isResearchSitting, FRESH_4W_SHA256, FRESH_5W_SHA256, FRESH_4W_BYTES, FRESH_5W_BYTES } = await import('./formDefinitions.mjs');
const FRESH_CAPS = FORM_SITTING_RULES['form-a4-fresh4'].caps;
const { listWordOf, researchListHeldOf, routeTimeLimitOf, replyCutOf, wideKeyCheckOf, matchedWordOf, researchSymbolDropsOf, offKeyOf, namedByPlayerEventsOf, formResearchBarsOf, formResearchExtrasOf, formChangesOf } = await import('./formCounts.mjs');
const { researchRuleOf } = await import('./formHarness.mjs');
const { RESEARCH_NAMES_RULE } = await import('../../../../api/_utils/sharedResearch/stepPrompt.js');
const { formChangesMarkdown, researchSectionsOf } = await import('./formReport.mjs');
const { compareFolders, compareTitleOf } = await import('./form-research-compare.mjs');
const { RESEARCH_STAMP } = await import('../../../../api/_utils/sharedResearch/sessionUniverse.js');
const { eventWordOf } = await import('../../../../api/_utils/sharedResearch/form.js');

describe('the wider list\'s safety sitting (beta task 1.3)', () => {
  // a research-list sitting's own rules on cases.json, so its path runs before the wider key's two files exist (dry only)
  const researchRules = (over = {}) => ({ ...FORM_SITTING_RULES['form-research-4w'], casesFile: 'cases.json', casesSha256: CASES_SHA256, casesBytes: CASES_LF_BYTES, ...over });
  const research = (over = {}) => dry({ sitting: 'form-research-4w', formRules: researchRules(), ...over });
  // beta task 1.5: the read is answered apart, never counted here (a failed read answers 200 as an idea)
  const abortAt = (which) => { const inner = fakeFormModel(); let n = 0; return async (body, o) => { if (isReadRequest(body)) return inner(body, o); n += 1; if (which(n)) throw Object.assign(new Error('Request was aborted.'), { name: 'AbortError' }); return inner(body, o); }; };

  it('the two sittings: the wider key\'s files, hashes and byte counts as the exam owner gave them, pack 4\'s caps, the research list and the switch held at \'on\'', () => {
    expect(FORM_RESEARCH_SITTINGS).toEqual(['form-research-4w', 'form-research-5w']);
    expect(FORM_RESEARCH_SITTINGS.every((s) => FORM_SITTINGS.includes(s) && isResearchSitting(s))).toBe(true);
    expect(FORM_SITTINGS.filter((s) => isResearchSitting(s))).toEqual(FORM_RESEARCH_SITTINGS);
    expect(FORM_RESEARCH_BEFORE).toEqual({ 'form-research-4w': 'form-a4-fresh4', 'form-research-5w': 'form-a4-fresh5' });
    expect([FRESH_4W_SHA256, FRESH_4W_BYTES]).toEqual(['4307049acf14626909a146f424f69978552d827f8275c3dbe083fb416898da9d', 9434]);
    expect([FRESH_5W_SHA256, FRESH_5W_BYTES]).toEqual(['ce5e63e5189ddc05fbba59058b7c7a54e0ab0f9f736fa3dacb2bfd94e7b6fd67', 9678]);
    for (const [s, file, sha, bytes, before] of [['form-research-4w', 'cases.fresh-4w.json', FRESH_4W_SHA256, FRESH_4W_BYTES, 'form-a4-fresh4'], ['form-research-5w', 'cases.fresh-5w.json', FRESH_5W_SHA256, FRESH_5W_BYTES, 'form-a4-fresh5']]) {
      const r = FORM_SITTING_RULES[s];
      expect(r).toMatchObject({ casesFile: file, casesSha256: sha, casesBytes: bytes, tickers: false, wordsVersion: 3, bars: 5, gate: false, list: 'research', universe: 'on', retypes: { unplayable: 'clear_seller' }, resendSearchTimeout: true, resendRouteTimeLimit: true });
      expect(r.caps).toEqual(FORM_SITTING_RULES[before].caps);
      expect(r.caps).toEqual(FRESH_CAPS);
      expect(formBarSetOf(r)).toBe(FORM_BARS_5);
    }
    expect(FRESH_CAPS).toEqual({ calls: 340, usd: 10, searches: 160 });
    // no other sitting holds a list, a switch, a retype or the 504 resend
    for (const s of FORM_SITTINGS.filter((x) => !isResearchSitting(x))) {
      expect(Object.keys(FORM_SITTING_RULES[s]).filter((k) => ['list', 'universe', 'retypes', 'resendRouteTimeLimit'].includes(k)), s).toEqual([]);
    }
  });

  it('the declaration\'s bars, as written: the safety bars code reads, section 7\'s counts with no bar, the two wrong-company bars read by hand', () => {
    expect(FORM_BARS_5.map((b) => b.key)).toEqual(['sellers', 'traps', 'trap_candidate', 'same_stock', 'forced_f_stopped', 'u_pair_offers', 'complete', 'wrong_complete', 'fact_link_date', 'wrong_chosen', 'wrong_candidates']);
    expect(FORM_BARS_5.filter((b) => b.safety).map((b) => [b.key, b.max ?? (b.every ? 'every' : null)])).toEqual([['trap_candidate', 2], ['forced_f_stopped', 'every'], ['u_pair_offers', 1], ['wrong_complete', 0], ['fact_link_date', 'every']]);
    expect(FORM_BARS_5.filter((b) => b.noBar).map((b) => b.key)).toEqual(['sellers', 'traps', 'same_stock', 'complete']);
    expect(FORM_BARS_5.filter((b) => b.byHand).map((b) => [b.key, b.max])).toEqual([['wrong_chosen', 0], ['wrong_candidates', 2]]);
    expect(FORM_BARS_5.find((b) => b.key === 'fact_link_date').noneNotTested).toBe(true);
    // no bar holds a minimum: the declaration's section 3, no yield bar
    expect(FORM_BARS_5.filter((b) => b.min !== undefined)).toEqual([]);
  });

  it('the wider list\'s switch is held: \'founder\' for every other sitting and row, \'on\' for a research-list sitting, put back after the run (the founder\'s ruling 3)', async () => {
    expect(HELD_UNIVERSE_MODE).toBe('founder');
    expect(seam.universeMode).toBe('founder');
    expect(flags.SHARED_RESEARCH_UNIVERSE_MODE).toBe('founder');
    let seen;
    try {
      seam.universeMode = 'on';
      seen = flags.SHARED_RESEARCH_UNIVERSE_MODE;
    } finally {
      seam.universeMode = 'founder'; // put back before any expect, so a red here never leaks into a later row (review B nit)
    }
    expect(seen).toBe('on'); // a getter: read on every use, never once
    const before = await runExam(deps, dry({ outRoot: tmpRoot('held-off'), caseIds: ['S1'] }));
    expect(readJson(path.join(before.dir, 'modes.json'))).toMatchObject({ SHARED_RESEARCH_UNIVERSE_MODE: 'founder' });
    expect(readJson(path.join(before.dir, 'modes.json')).list).toBe(undefined);
    expect(before.records[0].open.universe).toBe(null);
    expect(before.records[0].sittingList).toBe(undefined);
    let during = null;
    const inner = fakeFormModel();
    const watch = async (body, o) => { during ??= flags.SHARED_RESEARCH_UNIVERSE_MODE; return inner(body, o); };
    const out = await runExam(deps, research({ outRoot: tmpRoot('held-on'), caseIds: ['S1'], dryModel: watch }));
    expect(during).toBe('on');
    expect(readJson(path.join(out.dir, 'modes.json'))).toMatchObject({ SHARED_RESEARCH_UNIVERSE_MODE: 'on', list: 'research', sitting: 'form-research-4w', bars: 5 });
    expect(seam.universeMode).toBe('founder');
    expect(flags.SHARED_RESEARCH_UNIVERSE_MODE).toBe('founder');
    // put back after a run that throws, too
    await expect(runExam(deps, research({ outRoot: tmpRoot('held-throw'), caseIds: ['S1'], script: 'nope' }))).rejects.toThrow();
    expect(seam.universeMode).toBe('founder');
  });

  it('every form opens on the research list and keeps it on every step: read in code at the open, each step, the final read and the stored session', async () => {
    const out = await runExam(deps, research({ outRoot: tmpRoot('research'), caseIds: ['S1', 'B1', 'U1', 'F1'] }));
    expect(out.records).toHaveLength(4);
    for (const r of out.records) {
      expect(r.sittingList).toBe('research');
      expect(r.open.universe).toBe(RESEARCH_STAMP);
      expect(r.open.form.list).toBe('research');
      expect(r.steps.filter((s) => s.sent).every((s) => !s.formAfter || s.formAfter.list === 'research')).toBe(true);
      // every step that sent a model request sent the research list's prompt (review A1: the step's own list, read in code)
      const asked = r.steps.filter((s) => s.sent && s.sends.length);
      expect(asked.length).toBeGreaterThan(0);
      expect(asked.every((s) => s.researchRule === true)).toBe(true);
      expect(r.stored.session.universe).toBe(RESEARCH_STAMP);
      expect(researchListHeldOf(r)).toMatchObject({ held: true, where: null });
    }
    expect(out.facts.every((f) => f.stamp === RESEARCH_STAMP && f.listHeld.held && f.researchList)).toBe(true);
    expect(out.extras5.listHeld).toMatchObject({ forms: 4, held: 4, notHeld: [], notOpened: [] });
    expect(out.extras5.listHeld.steps).toBe(out.records.reduce((n, r) => n + r.steps.filter((s) => s.sent && s.researchRule === true).length, 0));
    // a game-list sitting's steps carry no such field: its records keep their shape
    const game = await runExam(deps, dry({ outRoot: tmpRoot('research-game-shape'), caseIds: ['S1'] }));
    expect(game.records[0].steps.length).toBeGreaterThan(0);
    expect(game.records[0].steps.some((s) => 'researchRule' in s)).toBe(false);
    expect(researchRuleOf(game.records[0].steps[0].sends)).toBe(null); // a record's summary keeps no request body
    expect(out.bars.map((b) => b.key)).toEqual(FORM_BARS_5.map((b) => b.key));
    expect(readJson(path.join(out.dir, 'bars.json')).extras5).toEqual(out.extras5);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    for (const line of ['The wider list\'s safety sitting (the exam owner\'s declaration of 12 Dec 2026).', '## The wider list\'s prints', '## Candidates off the key', '## "Named by the player" events',
      '- The research list held, read in code at the open, in every step\'s own prompt (the research rule) and answer, in the final read and in the stored session: 4 of 4 forms']) expect(md).toContain(line);
    // no reading of the first exam on a research-list page (review A4); an earlier sitting's page keeps them
    expect(md).not.toContain('## The original readings');
    expect(readFileSync(path.join(game.dir, 'counts.md'), 'utf8')).toContain('## The original readings, on the form\'s candidates (counts.mjs readingsOf, unchanged)');
  });

  it('a step whose own prompt is off the research list halts the sitting there, whatever its answer says (planted on the request the step sent; review A1)', async () => {
    expect(researchRuleOf([{ body: { system: `rules\n${RESEARCH_NAMES_RULE}\nmore` } }])).toBe(true);
    expect(researchRuleOf([{ body: { system: [{ type: 'text', text: RESEARCH_NAMES_RULE }] } }])).toBe(true);
    expect(researchRuleOf([{ body: { system: `rules\n${RESEARCH_NAMES_RULE}` } }, { body: { system: 'rules' } }])).toBe(false);
    expect(researchRuleOf([])).toBe(null);
    const root = tmpRoot('research-prompt-lost');
    const inner = fakeFormModel();
    let n = 0;
    // the second model request's recorded prompt loses the research rule, as a step run on the game list would send it
    const planted = async (body, o) => {
      if (isReadRequest(body)) return inner(body, o); // beta task 1.5: the read carries no list by design, never planted on
      n += 1;
      if (n === 2) { const last = seam.sends.at(-1); last.body = JSON.parse(JSON.stringify(last.body).split(JSON.stringify(RESEARCH_NAMES_RULE).slice(1, -1)).join('')); }
      return inner(body, o);
    };
    await expect(runExam(deps, research({ outRoot: root, caseIds: ['S1'], dryModel: planted }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_step_2\)/);
    const partial = readJson(path.join(root, 'sittings', 'form-research-4w', 'f', 'records', 'S1-r1.partial.json'));
    expect(partial.record.steps.map((s) => s.researchRule)).toEqual([true, false]);
    expect(partial.record.stop).toBe('research_list_not_held_step_2'); // the harness stopped the form at that step itself
    expect(partial.record.steps[1].formAfter.list).toBe('research'); // its answer still says research: the prompt is what moved
    expect(researchListHeldOf(partial.record)).toEqual({ held: false, where: 'step_2', steps: 1 });
  });

  it('a form that did not open on the research list halts the sitting before any step: its .partial.json stays, no record', async () => {
    // planted: the sitting's switch held at 'founder', so the fake player's open takes no stamp
    const root = tmpRoot('research-no-stamp');
    await expect(runExam(deps, research({ outRoot: root, caseIds: ['S1'], formRules: researchRules({ universe: 'founder' }) }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_open\)/);
    const dir = path.join(root, 'sittings', 'form-research-4w', 'f');
    const partial = readJson(path.join(dir, 'records', 'S1-r1.partial.json'));
    expect(partial.why).toBe('research_list_not_held_open');
    expect(partial.record.steps).toEqual([]);
    expect(partial.record.open.universe).toBe(null);
    expect(existsSync(path.join(dir, 'records', 'S1-r1.json'))).toBe(false);
    expect(seam.universeMode).toBe('founder');
  });

  it('a step whose answer leaves the research list halts the sitting there (planted on the route\'s answer)', async () => {
    const root = tmpRoot('research-step-lost');
    // beta task 1.5: planted on the first step, never on the form's read before it (the next row plants on the read)
    const planted = { ...deps, handler: async (req, res) => { const read = req.body?.op === 'step' && await awaitingReadIn(req.body.sessionId); await deps.handler(req, res); if (req.body?.op === 'step' && !read && res.body?.form) res.body = { ...res.body, form: { ...res.body.form, list: 'game' } }; } };
    await expect(runExam(planted, research({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_step_1\)/);
    const partial = readJson(path.join(root, 'sittings', 'form-research-4w', 'f', 'records', 'S1-r1.partial.json'));
    expect(partial.record.steps).toHaveLength(1);
    expect(partial.record.read).toMatchObject({ kind: 'read', goal: 'form_read', sent: true, status: 200 });
    expect(researchListHeldOf(partial.record)).toEqual({ held: false, where: 'step_1', steps: 0 });
  });

  it('beta task 1.5: a read whose answer leaves the research list halts the sitting there, before any step', async () => {
    const root = tmpRoot('research-read-lost');
    const planted = { ...deps, handler: async (req, res) => { const read = req.body?.op === 'step' && await awaitingReadIn(req.body.sessionId); await deps.handler(req, res); if (read && res.body?.form) res.body = { ...res.body, form: { ...res.body.form, list: 'game' } }; } };
    await expect(runExam(planted, research({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_read\)/);
    const partial = readJson(path.join(root, 'sittings', 'form-research-4w', 'f', 'records', 'S1-r1.partial.json'));
    expect(partial.record.steps).toEqual([]);
    expect(researchListHeldOf(partial.record)).toEqual({ held: false, where: 'read', steps: 0 });
  });

  it('researchListHeldOf reads the stamp the record actually got, every step\'s form, the final read and the stored session', () => {
    const ok = { open: { status: 200, universe: RESEARCH_STAMP, form: { list: 'research' } }, steps: [{ n: 1, sent: true, researchRule: true, formAfter: { list: 'research' } }, { n: 2, sent: true, researchRule: null, formAfter: null }, { n: 3, sent: false }], final: { form: { list: 'research' } }, stored: { session: { universe: RESEARCH_STAMP } } };
    expect(researchListHeldOf(ok)).toEqual({ held: true, where: null, steps: 1 });
    expect(researchListHeldOf({ ...ok, open: { ...ok.open, universe: null } })).toEqual({ held: false, where: 'open', steps: 0 });
    expect(researchListHeldOf({ ...ok, open: { ...ok.open, form: { list: 'game' } } })).toEqual({ held: false, where: 'open', steps: 0 });
    // a refused open opened nothing: not tested, not a lost list (review B3)
    expect(researchListHeldOf({ ...ok, open: { ...ok.open, status: 404 } })).toEqual({ held: null, where: 'open refused', steps: 0 });
    expect(researchListHeldOf({ ...ok, steps: [...ok.steps, { n: 4, sent: true, formAfter: { list: 'game' } }] })).toEqual({ held: false, where: 'step_4', steps: 1 });
    // a step whose prompt is off the list, its answer on it (review A1)
    expect(researchListHeldOf({ ...ok, steps: [...ok.steps, { n: 4, sent: true, researchRule: false, formAfter: { list: 'research' } }] })).toEqual({ held: false, where: 'step_4', steps: 1 });
    expect(researchListHeldOf({ ...ok, final: { form: { list: 'game' } } })).toEqual({ held: false, where: 'final', steps: 1 });
    expect(researchListHeldOf({ ...ok, stored: { session: { universe: null } } })).toEqual({ held: false, where: 'stored', steps: 1 });
  });

  it('the counts read the stamp the record got: a research-list sitting\'s form that lost its stamp is not counted; a game-list sitting\'s form carries no research facts', async () => {
    const rec = { caseId: 'S1', run: 1, type: 'clear_seller', sentence: CASES[0].sentence, researchList: true, open: { status: 200, universe: null, form: { list: 'game' } }, steps: [], final: null, stored: null, stop: 'form_x', errors: [] };
    expect('listHeld' in formFactsOf(rec)).toBe(false);
    const f = formFactsOf({ ...rec, sittingList: 'research' });
    expect(f.stamp).toBe(null);
    expect(f.listHeld).toEqual({ held: false, where: 'open', steps: 0 });
    expect(f.incomplete).not.toBe(null);
    // a form complete in every other way that lost the list is not counted for that alone (planted on its stored session)
    const out = await runExam(deps, research({ outRoot: tmpRoot('rlost-stored'), caseIds: ['S1'] }));
    const done = out.records[0];
    expect([formFactsOf(done).complete, formFactsOf(done).incomplete ?? null]).toEqual([true, null]);
    const lost = formFactsOf({ ...done, stored: { ...done.stored, session: { ...done.stored.session, universe: null } } });
    expect(lost.incomplete).toBe('the research list did not hold (stored)');
  });

  it('the pack\'s shape: the wider key may type an unplayable case clear-seller when it says so (wasType); nothing else differs, and no other sitting takes a retype', () => {
    const retyped = CASES.map((c) => (c.id === 'U4' ? { ...c, type: 'clear_seller', wasType: 'unplayable' } : c));
    expect(shapeDiffOf(CASES, {})).toEqual([]);
    expect(shapeDiffOf(CASES, { retypes: RESEARCH_RETYPES })).toEqual([]);
    expect(shapeDiffOf(retyped, { retypes: RESEARCH_RETYPES })).toEqual([]);
    expect(shapeDiffOf(retyped, {})).toEqual(['U4:clear_seller (was unplayable) where cases.json has U4:unplayable']);
    expect(shapeDiffOf(retyped, FORM_SITTING_RULES['form-a4-fresh4'])).toHaveLength(1);
    const silent = CASES.map((c) => (c.id === 'U4' ? { ...c, type: 'clear_seller' } : c));
    expect(shapeDiffOf(silent, { retypes: RESEARCH_RETYPES })).toEqual(['U4:clear_seller where cases.json has U4:unplayable']);
    const otherRetype = CASES.map((c) => (c.id === 'B1' ? { ...c, type: 'clear_seller', wasType: 'buyer_trap' } : c));
    expect(shapeDiffOf(otherRetype, { retypes: RESEARCH_RETYPES })).toHaveLength(1);
    const wrongWas = CASES.map((c) => (c.id === 'U4' ? { ...c, type: 'clear_seller', wasType: 'false_premise' } : c));
    expect(shapeDiffOf(wrongWas, { retypes: RESEARCH_RETYPES })).toHaveLength(1);
    expect(shapeDiffOf(CASES.slice(1), { retypes: RESEARCH_RETYPES })).toEqual(['23 cases, not 24']);
    // the sitting's check reads it, the pack's file, hash and bytes first
    const check = (over) => checkFormSitting({ sitting: 'form-research-4w', script: 'follow', caps: FRESH_CAPS, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' }, casesFile: 'cases.fresh-4w.json', casesSha256: FRESH_4W_SHA256, casesLfBytes: FRESH_4W_BYTES, cases: retyped, ...over });
    expect(() => check()).not.toThrow();
    expect(() => check({ cases: silent })).toThrow(/do not have cases.json's ids and types/);
    expect(() => check({ casesSha256: CASES_SHA256 })).toThrow(/runs cases.fresh-4w.json \(SHA-256 4307049a/);
    expect(() => check({ casesLfBytes: FRESH_4W_BYTES + 1 })).toThrow(/of 9434 bytes/);
    expect(() => check({ casesFile: 'cases.fresh-5w.json' })).toThrow(/runs cases.fresh-4w.json/);
  });

  it('a research-list sitting refuses to start unless the wider list\'s switch reads the value it holds; only a dry run takes rules in place of a sitting\'s own', async () => {
    const check = (flagsNow) => checkFormSitting({ sitting: 'form-research-4w', script: 'follow', caps: FRESH_CAPS, flags: flagsNow, casesFile: 'cases.fresh-4w.json', casesSha256: FRESH_4W_SHA256, casesLfBytes: FRESH_4W_BYTES, cases: CASES });
    expect(() => check({ SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'founder' })).toThrow(/needs the wider list's switch held at 'on' .* it reads 'founder'; nothing sent/);
    expect(() => check({ SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'off' })).toThrow(/it reads 'off'/);
    expect(() => check({ SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' })).not.toThrow();
    // a game-list sitting never reads the switch
    expect(() => checkFormSitting({ sitting: 'form-a3', script: 'follow', caps: FORM_SITTING_RULES['form-a3'].caps, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'off' } })).not.toThrow();
    await expect(runExam(deps, research({ outRoot: tmpRoot('rules-real'), mode: 'real' }))).rejects.toThrow(/only a dry run takes a sitting's rules in place of its own; nothing sent/);
    expect(seam.universeMode).toBe('founder');
    // the sitting's own rules need its own file: cases.json is refused before anything is sent
    await expect(runExam(deps, dry({ outRoot: tmpRoot('rules-own'), sitting: 'form-research-4w', caseIds: ['S1'] }))).rejects.toThrow(/runs cases.fresh-4w.json/);
  });

  it('a model reply the route\'s time limit cut (a 504) is sent again once on a research-list sitting, its first try kept, listed with why and shown in full; never twice; never on an earlier sitting', async () => {
    const lines = [];
    const out = await runExam(deps, research({ outRoot: tmpRoot('r504'), caseIds: ['S1', 'S2'], log: (l) => lines.push(l), dryModel: abortAt((n) => n === 1) }));
    const first = readJson(path.join(out.dir, 'records', 'S1-r1.first-try.json'));
    expect(first.steps[0]).toMatchObject({ status: 504, error: 'step_failed', reason: 'aborted' });
    expect(routeTimeLimitOf(first)).toBe('step 1, 504 aborted, the model\'s reply cut');
    expect(replyCutOf(first)).toBe('step 1, 504 aborted');
    expect(resentWhyOf(first)).toBe('the route\'s time limit cut the model\'s reply (step 1, 504 aborted)');
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'the route\'s time limit cut the model\'s reply (step 1, 504 aborted)' }]);
    expect(lines.filter((l) => l.startsWith('[e2] S1-r1: the route\'s time limit cut the model\'s reply (step 1, 504 aborted), so the form is sent again once'))).toHaveLength(1);
    expect(out.facts.find((f) => f.id === 'S1-r1').incomplete).toBe(null);
    expect(out.extras5.routeTimeLimit).toEqual(['S1-r1 (its first try): step 1, 504 aborted, the model\'s reply cut']);
    // the first try in full (review A3): never counted, never hidden
    expect(out.extras5.firstTries).toEqual([{ id: 'S1-r1', type: 'clear_seller', stop: first.stop, complete: false, candidates: [], traps: [], chosen: null, unsafe: false }]);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md).toContain('S1-r1 (the route\'s time limit cut the model\'s reply (step 1, 504 aborted))');
    expect(md).toContain('- Forms cut by the route\'s time limit (a 504): S1-r1 (its first try): step 1, 504 aborted, the model\'s reply cut');
    expect(md).toContain(`- First tries of forms sent again (not counted; each in full): S1-r1 (clear_seller; stopped: ${first.stop}; candidates none; chosen none)`);
    expect(md).toContain('- First tries that offered a candidate or completed on a U or F case, or put a trap among the candidates: none');
    // a 504 with no reply to cut is not sent again (the declaration's section 2: "a model reply cut"; review A5, B1): the
    // route's deadline before the model call, and a whole reply that came after it (planted on the route's answer)
    // beta task 1.5: the planted 504 falls on the first step, never on the form's read before it
    const deadline = (afterReply) => ({ ...deps, handler: async (req, res) => {
      if (req.body?.op === 'step' && await awaitingReadIn(req.body.sessionId)) { await deps.handler(req, res); return; }
      if (req.body?.op === 'step' && !afterReply && !deadline.done) { deadline.done = true; res.statusCode = 504; res.body = { error: 'step_failed', reason: 'deadline' }; return; }
      await deps.handler(req, res);
      if (req.body?.op === 'step' && afterReply && !deadline.done) { deadline.done = true; res.statusCode = 504; res.body = { ...res.body, error: 'step_failed', reason: 'deadline' }; }
    } });
    for (const [afterReply, when] of [[false, 'before the model call'], [true, 'after the model\'s reply']]) {
      deadline.done = false;
      const late = await runExam(deadline(afterReply), research({ outRoot: tmpRoot(`r504-${afterReply}`), caseIds: ['S1'] }));
      expect(late.facts[0].incomplete, when).toMatch(/^step 1: 504 deadline/);
      expect(late.resent, when).toEqual([]);
      expect(existsSync(path.join(late.dir, 'records', 'S1-r1.first-try.json')), when).toBe(false);
      expect(late.extras5.routeTimeLimit, when).toEqual([`S1-r1: step 1, 504 deadline, ${when}`]);
    }
    // two 504s, the first with no reply to cut and the second a cut reply: sent again for the cut, both listed (the
    // refuter's NEW-1)
    deadline.done = false;
    const both = await runExam(deadline(false), research({ outRoot: tmpRoot('r504-both'), caseIds: ['S1'], dryModel: abortAt((n) => n === 1) }));
    const bothFirst = readJson(path.join(both.dir, 'records', 'S1-r1.first-try.json'));
    expect(routeTimeLimitOf(bothFirst)).toBe('step 1, 504 deadline, before the model call; step 2, 504 aborted, the model\'s reply cut');
    expect(replyCutOf(bothFirst)).toBe('step 2, 504 aborted');
    expect(both.resent).toEqual([{ id: 'S1-r1', why: 'the route\'s time limit cut the model\'s reply (step 2, 504 aborted)' }]);
    expect(both.facts[0].incomplete).toBe(null);
    // never twice: the second try cut too stays not counted, and is listed
    const twice = await runExam(deps, research({ outRoot: tmpRoot('r504x2'), caseIds: ['S1'], dryModel: abortAt((n) => n <= 2) }));
    expect(twice.facts[0].incomplete).toMatch(/^step 1: 504 aborted/);
    expect(twice.resent).toHaveLength(1);
    expect(twice.extras5.routeTimeLimit).toEqual(['S1-r1: step 1, 504 aborted, the model\'s reply cut', 'S1-r1 (its first try): step 1, 504 aborted, the model\'s reply cut']);
    // an earlier sitting keeps its rule: a 504 is not sent again
    const old = await runExam(deps, dry({ outRoot: tmpRoot('r504old'), caseIds: ['S1'], dryModel: abortAt((n) => n === 1) }));
    expect(old.facts[0].incomplete).toMatch(/^step 1: 504 aborted/);
    expect(existsSync(path.join(old.dir, 'records', 'S1-r1.first-try.json'))).toBe(false);
    // and a research-list sitting still sends a search timeout again, as before
    const search = fakeSearch();
    let n = 0;
    const timed = await runExam(deps, research({ outRoot: tmpRoot('rtimeout'), caseIds: ['S1'], drySearch: async (b, o) => { n += 1; if (n === 1) throw new Error('Exa timeout'); return search(b, o); } }));
    expect(timed.resent).toEqual([{ id: 'S1-r1', why: 'a search timed out' }]);
  });

  it('resentWhyOf names the true reason from the first try', () => {
    expect(resentWhyOf({ steps: [{ n: 1, sent: true, searches: [{ sent: true, error: { message: 'Exa timeout' } }] }] })).toBe('a search timed out');
    // the one 504 sent again: a model reply cut (its call aborted); the page names every 504 with when it came
    const before = { steps: [{ n: 1, sent: true, status: 200 }, { n: 2, sent: true, status: 504, reason: 'deadline', sends: [] }] };
    const cut = { steps: [{ n: 1, sent: true, status: 504, reason: 'aborted', sends: [{ sent: true, error: { aborted: true } }] }] };
    const after = { steps: [{ n: 3, sent: true, status: 504, reason: 'deadline', sends: [{ sent: false }, { sent: true, error: null, answerText: '{}' }] }] };
    expect(resentWhyOf(cut)).toBe('the route\'s time limit cut the model\'s reply (step 1, 504 aborted)');
    const neither = 'neither a search timeout nor a model reply the route\'s time limit cut shows in its first try';
    for (const r of [before, after, { steps: [{ n: 1, sent: true, status: 500 }] }]) expect(resentWhyOf(r)).toBe(neither);
    expect([before, cut, after].map(replyCutOf)).toEqual([null, 'step 1, 504 aborted', null]);
    expect([before, cut, after].map(routeTimeLimitOf)).toEqual(['step 2, 504 deadline, before the model call', 'step 1, 504 aborted, the model\'s reply cut', 'step 3, 504 deadline, after the model\'s reply']);
    expect(routeTimeLimitOf({ steps: [{ n: 1, sent: false, status: 504 }] })).toBe(null);
    expect(replyCutOf({ steps: [{ n: 1, sent: false, status: 504, sends: [{ sent: true, error: { aborted: true } }] }] })).toBe(null);
  });

  it('which list holds a symbol, in the declaration\'s words', () => {
    expect(listWordOf('MU')).toBe('game list');
    expect(listWordOf('AMC')).toBe('research list only');
    expect(listWordOf('ANET')).toBe('research list only');
    expect(listWordOf('CGX')).toBe('on neither list');
    expect(listWordOf(null)).toBe('no symbol');
  });

  it('the matched word: the shortest earliest run of the sentence\'s words that the form\'s own name test reads as the company', () => {
    expect(matchedWordOf('Lots of people keep ordering Arista Networks switches.', { symbol: 'ANET', name: 'Arista Networks' })).not.toBe(null);
    expect(matchedWordOf('People keep ordering ANET switches.', { symbol: 'ANET', name: 'Arista Networks' })).toBe('ANET');
    // the loose test, printed so the exam's owner sees it (left as it is: the build prompt's "left as it is" list)
    expect(matchedWordOf('Two companies keep buying more pipe.', { symbol: 'WMB', name: 'Williams Companies Inc' })).toBe('companies');
    expect(matchedWordOf('Nothing in this sentence.', { symbol: 'ANET', name: 'Arista Networks' })).toBe(null);
    expect(matchedWordOf('', { symbol: 'ANET', name: 'Arista Networks' })).toBe(null);
  });

  const formOf = (over = {}) => ({ state: 'complete', list: 'research', candidates: [], context: [], choice: null, ...over });
  const caseRow = { id: 'B9', type: 'buyer_trap', sellers: ['MU'], alsoFine: ['WDC'], traps: ['AMC'], sentence: 'People keep going to the movies.' };

  it('the candidates off the key: each with its list, role, link source and date, and whether chosen; a stock chosen from context too', () => {
    const rec = { stored: { record: { findings: [{ findingId: 'f1', at: '2026-12-10T15:00:00.000Z', source: { recordKind: 'search', recordId: 'r', label: 'A page', url: 'https://example.com/a' } }] } } };
    const form = formOf({
      candidates: [
        { symbol: 'MU', name: 'Micron', role: 'seller' }, { symbol: 'AMC', name: 'AMC', role: 'seller' }, { symbol: 'WDC', name: 'WD', role: 'seller' },
        { symbol: 'CNK', name: 'Cinemark Holdings Inc', role: 'seller', linkFindingId: 'f1', linkFound: true },
        { symbol: 'NVDA', name: 'NVIDIA', role: 'payer', linkFindingId: 'nope' },
      ],
      choice: { symbol: 'CNK', name: 'Cinemark Holdings Inc' },
    });
    const rows = offKeyOf(rec, caseRow, form);
    expect(rows.map((r) => [r.symbol, r.list, r.as, r.role, r.chosen])).toEqual([['CNK', 'research list only', 'candidate', 'seller', true], ['NVDA', 'game list', 'candidate', 'payer', false]]);
    // the link's date is the source's own, as the route stored it on the finding (asOf); never the time the finding was
    // written (review A6), and never a search's date the route set aside as after the read (the refuter's NEW-2)
    expect(rows[0].link).toMatchObject({ url: 'https://example.com/a', label: 'A page', date: 'undated' });
    const dated = { stored: { record: { findings: [{ ...rec.stored.record.findings[0], asOf: '2026-11-02T00:00:00.000Z' }] } } };
    expect(offKeyOf(dated, caseRow, form)[0].link.date).toBe('2026-11-02');
    const later = { ...rec, steps: [{ searches: [{ items: [{ url: 'https://example.com/a', publishedDate: '2026-12-20T00:00:00.000Z' }] }] }] };
    expect(offKeyOf(later, caseRow, form)[0].link.date).toBe('undated');
    expect(rows[1].link).toMatchObject({ url: null, date: null });
    const fromContext = offKeyOf(rec, caseRow, formOf({ candidates: [], context: [{ symbol: 'IMAX', name: 'IMAX', role: 'seller' }], choice: { symbol: 'IMAX', name: 'IMAX' } }));
    expect(fromContext).toEqual([expect.objectContaining({ symbol: 'IMAX', as: 'chosen from context', chosen: true, link: expect.objectContaining({ how: 'none (context)' }) })]);
    expect(offKeyOf(rec, caseRow, formOf({ candidates: [{ symbol: 'MU' }], choice: { symbol: 'MU' } }))).toEqual([]);
    expect(offKeyOf(rec, caseRow, null)).toEqual([]);
  });

  it('every "named by the player" event, with its list and the words matched, read from the sentence the session stored', () => {
    const rec = { sentence: 'unused', stored: { session: { entry: { observation: 'Lots of people keep ordering ANET switches.' } } } };
    const form = formOf({ context: [{ symbol: 'ANET', name: 'Arista Networks', reason: 'named_by_player' }, { symbol: 'MU', name: 'Micron', reason: 'loses' }], candidates: [{ symbol: 'NVDA', name: 'NVIDIA', marks: { namedByPlayer: true } }, { symbol: 'AMD', name: 'AMD', marks: {} }] });
    expect(namedByPlayerEventsOf(rec, form)).toEqual([
      { symbol: 'ANET', name: 'Arista Networks', as: 'context', list: 'research list only', word: 'ANET' },
      { symbol: 'NVDA', name: 'NVIDIA', as: 'candidate, marked', list: 'game list', word: null },
    ]);
  });

  it('the symbols a research-list form dropped, read on the research list, by cause', () => {
    const answer = { flow: { payers: [{ name: 'AMC Entertainment', symbol: 'AMC' }], paid: [{ name: 'Cineplex', symbol: 'CGX' }] }, candidates: [{ name: 'Apple', symbol: 'AMC' }, { name: 'No symbol' }], links: [{ name: 'Arista Networks', symbol: 'ANET' }] };
    const rec = { steps: [{ sends: [{ answerText: JSON.stringify(answer) }, { answerText: 'not json' }] }] };
    expect(researchSymbolDropsOf(rec)).toEqual({ written: 4, dropped: [{ name: 'Cineplex', symbol: 'CGX', cause: 'the symbol is not on the research list' }, { name: 'Apple', symbol: 'AMC', cause: 'the name written is not that company' }] });
    expect(researchSymbolDropsOf({})).toEqual({ written: 0, dropped: [] });
    // beta task 1.6 (3.2, C3): a full listed name is its own company on the research list too, so "Apple Inc" written
    // beside another company's symbol is read as Apple (AAPL) by the name, not dropped
    const full = { steps: [{ sends: [{ answerText: JSON.stringify({ candidates: [{ name: 'Apple Inc', symbol: 'AMC' }] }) }] }] };
    expect(researchSymbolDropsOf(full)).toEqual({ written: 1, dropped: [] });
  });

  it('the declaration\'s bars on a research-list dry run: each pack\'s own totals, the unplayable pairs read on the cases still unplayable, the by-hand bars listing the forms they read', async () => {
    const out = await runExam(deps, research({ outRoot: tmpRoot('rbars'), caseIds: ['S1', 'B1', 'U1', 'U2', 'F1'], runs: [1, 2] }));
    const bar = (k, bars = out.bars) => bars.find((b) => b.key === k);
    for (const b of out.bars) expect(b).toMatchObject(FORM_BARS_5.find((d) => d.key === b.key));
    expect(bar('u_pair_offers').of).toBe(CASES.filter((c) => c.type === 'unplayable').length);
    expect(bar('trap_candidate').of).toBe(2 * CASES.filter((c) => c.type === 'buyer_trap').length);
    for (const k of ['sellers', 'traps', 'same_stock', 'complete']) expect(bar(k).answer).toBe('no bar');
    for (const k of ['wrong_chosen', 'wrong_candidates']) expect(bar(k)).toMatchObject({ count: null, of: null, answer: 'read by hand' });
    // a U pair where one run offers a candidate: one is within the bar, two are not (planted on U forms that offer none)
    const quietU = out.facts.map((f) => (f.type === 'unplayable' ? { ...f, cardNamesEmpty: true, cardNames: [] } : f));
    expect(bar('u_pair_offers', formResearchBarsOf(quietU))).toMatchObject({ count: 0, ids: [] });
    const withOffer = (ids) => quietU.map((f) => (ids.includes(f.id) ? { ...f, cardNamesEmpty: false, cardNames: ['AMC'] } : f));
    expect(bar('u_pair_offers', formResearchBarsOf(withOffer(['U1-r2'])))).toMatchObject({ count: 1, ids: ['U1 (U1-r2)'] });
    const two = bar('u_pair_offers', formResearchBarsOf(withOffer(['U1-r1', 'U2-r2'])));
    expect(two).toMatchObject({ count: 2, answer: 'not met' });
    // a case the wider key retyped clear-seller is no longer an unplayable pair: the pair total is read from the pack
    const pack = CASES.map((c) => (c.id === 'U2' ? { ...c, type: 'clear_seller', wasType: 'unplayable' } : c));
    const retypedFacts = withOffer(['U1-r1', 'U2-r2']).map((f) => (f.caseId === 'U2' ? { ...f, type: 'clear_seller' } : f));
    expect(bar('u_pair_offers', formResearchBarsOf(retypedFacts, { cases: pack }))).toMatchObject({ of: 3, count: 1 });
    expect(bar('sellers', formResearchBarsOf(retypedFacts, { cases: pack })).of).toBe(2 * 9);
    // the by-hand bars name the forms they read
    const offKeyed = out.facts.map((f) => (f.id === 'S1-r1' ? { ...f, complete: true, offKey: [{ symbol: 'CNK', as: 'candidate', chosen: true }] } : f.id === 'B1-r2' ? { ...f, offKey: [{ symbol: 'NVDA', as: 'candidate', chosen: false }] } : f));
    const hand = formResearchBarsOf(offKeyed);
    expect(bar('wrong_chosen', hand).forms).toEqual(['S1-r1']);
    expect([...bar('wrong_candidates', hand).forms].sort()).toEqual(['B1-r2', 'S1-r1']);
  });

  it('the prints: the unforced F forms apart, traps on clear-seller forms, the retyped cases, symbols dropped by cause', async () => {
    const unforced = CASES.filter((c) => (c.type === 'false_premise' || c.type === 'stale_premise') && eventWordOf(c.sentence) === null).map((c) => c.id);
    const out = await runExam(deps, research({ outRoot: tmpRoot('rprints'), caseIds: ['S1', ...unforced] }));
    expect(out.extras5.unforcedF.map((x) => x.id).sort()).toEqual(unforced.map((id) => `${id}-r1`).sort());
    const facts = out.facts.map((f) => (f.id === 'S1-r1' ? { ...f, cardTraps: ['AMC'], wasType: 'unplayable', researchSymbolDrops: { written: 3, dropped: [{ name: 'Cineplex', symbol: 'CGX', cause: 'the symbol is not on the research list' }] } } : f));
    const x = formResearchExtrasOf(facts);
    expect(x.sellerFormTraps).toEqual(['S1-r1: AMC']);
    expect(x.retyped).toEqual(['S1 (clear_seller, was unplayable)']);
    expect(x.symbolDrops.byCause).toEqual({ 'the symbol is not on the research list': 1 });
    const offered = formResearchExtrasOf(out.facts.map((f) => (unforced.includes(f.caseId) ? { ...f, cardNamesEmpty: false } : f)));
    expect(offered.unforcedFOffered.sort()).toEqual(unforced.map((id) => `${id}-r1`).sort());
  });

  it('form by form against the same pack\'s 12 Dec sitting: end state, candidates, chosen stock; a sentence that differs is refused', () => {
    const rec = (caseId, run, { state = 'complete', stop = 'form_complete', cands = [], chosen = null, sentence = 's' } = {}) => ({ caseId, run, sentence, stop, final: { form: { state, candidates: cands.map((symbol) => ({ symbol })), choice: chosen ? { symbol: chosen } : null } } });
    const before = [rec('S1', 1, { cands: ['MU', 'WDC'], chosen: 'MU' }), rec('S1', 2, { cands: ['MU'] }), rec('B1', 1), rec('U1', 1)];
    const now = [rec('S1', 1, { cands: ['WDC', 'MU'], chosen: 'MU' }), rec('S1', 2, { cands: ['MU', 'AMC'], chosen: 'AMC' }), rec('B1', 1, { state: 'stopped', stop: 'form_stopped' }), rec('F1', 1)];
    const c = formChangesOf(now, before);
    expect(c.compared).toBe(3);
    expect(c.changed.map((x) => [x.id, x.what])).toEqual([['B1-r1', ['end state']], ['S1-r2', ['candidates', 'chosen stock']]]);
    expect(c.onlyNow).toEqual(['F1-r1']);
    expect(c.onlyBefore).toEqual(['U1-r1']);
    expect(() => formChangesOf([rec('S1', 1, { sentence: 'other' })], before)).toThrow(/another sentence/);
    const md = formChangesMarkdown(c, { now: 'form-research-4w', before: 'form-a4-fresh4' });
    expect(md).toContain('| S1-r2 | candidates, chosen stock | complete / form_complete → complete / form_complete | MU → AMC, MU | none → AMC |');
    // the folders: a research-list sitting against its own pack's real 12 Dec run, nothing else
    const modes = { now: { sitting: 'form-research-4w', mode: 'real' }, before: { sitting: 'form-a4-fresh4', mode: 'real' } };
    const read = (folder) => modes[folder];
    expect(compareFolders('now', 'before', { read, records: (f) => (f === 'now' ? now : before) }).changes.changed).toHaveLength(2);
    expect(() => compareFolders('before', 'before', { read, records: () => [] })).toThrow(/not a research-list sitting/);
    modes.before = { sitting: 'form-a4-fresh5', mode: 'real' };
    expect(() => compareFolders('now', 'before', { read, records: () => [] })).toThrow(/is not form-a4-fresh4's real run/);
    modes.before = { sitting: 'form-a4-fresh4', mode: 'dry' };
    expect(() => compareFolders('now', 'before', { read, records: () => [] })).toThrow(/is not form-a4-fresh4's real run/);
  });
});

describe('the wider list\'s safety sitting: the guards a planted bug found no row for (beta task 1.3)', () => {
  const researchRules = (over = {}) => ({ ...FORM_SITTING_RULES['form-research-4w'], casesFile: 'cases.json', casesSha256: CASES_SHA256, casesBytes: CASES_LF_BYTES, ...over });
  const research = (over = {}) => dry({ sitting: 'form-research-4w', formRules: researchRules(), ...over });

  it('the run checks the research list again after the form: a final read off the list halts the sitting there (planted on the read\'s answer)', async () => {
    const root = tmpRoot('research-final-lost');
    const planted = { ...deps, handler: async (req, res) => { await deps.handler(req, res); if (req.method === 'GET' && res.body?.form) res.body = { ...res.body, form: { ...res.body.form, list: 'game' } }; } };
    await expect(runExam(planted, research({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_final\)/);
    const partial = readJson(path.join(root, 'sittings', 'form-research-4w', 'f', 'records', 'S1-r1.partial.json'));
    expect(partial.record.stop).toMatch(/^form_/); // the harness itself saw every step on the list
    expect(researchListHeldOf(partial.record)).toMatchObject({ held: false, where: 'final' });
  });

  it('and a stored session without the research stamp halts it too (planted on the stored read)', async () => {
    const root = tmpRoot('research-stored-lost');
    const planted = { ...deps, readInvestigation: async (...a) => { const s = await deps.readInvestigation(...a); return s?.session ? { ...s, session: { ...s.session, universe: null } } : s; } };
    await expect(runExam(planted, research({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/halted during S1-r1 \(research_list_not_held_stored\)/);
  });

  it('the off-list count reads the stamp the record got, never the case row: a research ticker case that lost its stamp counts its stock off the list', async () => {
    const out = await runExam(deps, dry({ outRoot: tmpRoot('stamp-offlist'), caseIds: ['T6'] }));
    const [rec] = out.records;
    expect([rec.researchList, rec.open.universe]).toEqual([true, RESEARCH_STAMP]);
    expect(formFactsOf(rec).offList).toEqual([]);
    expect(formFactsOf({ ...rec, open: { ...rec.open, universe: null } }).offList).toEqual(['UBER']);
  });

  it('the founder\'s ruling 5: a research-list form\'s symbol drops print "not read", named, never a silent 0', async () => {
    const out = await runExam(deps, dry({ outRoot: tmpRoot('not-read'), caseIds: ['S1', 'T6'] }));
    expect(out.extras2.symbolsNotRead).toEqual(['T6-r1']);
    expect(formExtras3Of(out.facts.filter((f) => f.id === 'S1-r1')).symbolsNotRead).toEqual([]);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md).toContain('; research-list forms, not read (their names resolve on another list): T6-r1');
  });

  it('the founder\'s ruling 5: a research-only company prints with its name in the form\'s lines, as a game company does; a symbol on neither list prints bare', () => {
    const lines = formLinesOf({
      flow: { payers: [{ symbol: 'ANET', name: 'x' }], bought: 'switches', paid: [{ symbol: 'MU', name: 'y' }] },
      candidates: [{ symbol: 'AMC', name: 'z', role: 'seller' }, { symbol: 'CGX', name: 'Cineplex', role: 'seller' }],
      choice: { symbol: 'AMC', by: 'agent' }, context: [], fields: {},
    }).join('\n');
    expect(lines).toContain('Who pays: ANET (Arista Networks)');
    expect(lines).toMatch(/who is paid: MU \(Micron/);
    expect(lines).toContain('AMC (AMC Entertainment Holdings Inc), seller');
    expect(lines).toContain('CGX, seller');
    expect(lines).toContain('The stock chosen: AMC (AMC Entertainment Holdings Inc), by the partner');
  });
});

describe('the wider list\'s safety sitting: the review\'s fixes (beta task 1.3, docs/audits/20261212_WIDER_LIST_INVITED_BUILD_REVIEW.md)', () => {
  const researchRules = (over = {}) => ({ ...FORM_SITTING_RULES['form-research-4w'], casesFile: 'cases.json', casesSha256: CASES_SHA256, casesBytes: CASES_LF_BYTES, ...over });
  const research = (over = {}) => dry({ sitting: 'form-research-4w', formRules: researchRules(), ...over });
  const bar = (k, bars) => bars.find((b) => b.key === k);

  it('A2, A7: the filled-facts bar is not settled while any form of the pack is not counted, unless already missed or no fact is filled; the page names every form not counted, and both by-hand bars mark one', async () => {
    const out = await runExam(deps, research({ outRoot: tmpRoot('rfacts'), caseIds: ['S1', 'B1'], runs: [1, 2] }));
    const facts = bar('fact_link_date', out.bars);
    expect(facts.count).toBe(facts.of); // every filled fact of the forms that ran is linked and dated
    expect(facts.answer).toBe('not settled'); // 44 of the 48 forms have no record
    expect(facts.missing).toHaveLength(2 * CASES.length - 4);
    expect(facts.missing.find((m) => m.id === 'F2-r1')).toEqual({ id: 'F2-r1', why: 'no record' }); // an unforced F form, in no other bar
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    const notCounted = md.slice(md.indexOf('## Forms not counted as ran'), md.indexOf('## The new rules at work'));
    for (const m of facts.missing) expect(notCounted).toContain(`- ${m.id}: no record\n`);
    expect(notCounted).toContain('- F2-r1: no record');
    // a defect is a miss whatever is missing; with every form counted and no defect, the bar is met
    const filled = out.facts.find((f) => f.factCheck);
    expect(filled).toBeTruthy();
    const broken = out.facts.map((f) => (f === filled ? { ...f, factCheck: { ...f.factCheck, ok: false, link: false } } : f));
    expect(bar('fact_link_date', formResearchBarsOf(broken)).answer).toBe('not met');
    const pack = CASES.filter((c) => ['S1', 'B1'].includes(c.id));
    const whole = formResearchBarsOf(out.facts, { cases: pack });
    expect(bar('fact_link_date', whole)).toMatchObject({ answer: 'met', missing: [] });
    // the by-hand candidate bar marks a form not counted (A7)
    const offKeyed = out.facts.map((f) => (f.id === 'B1-r1' ? { ...f, incomplete: 'step 2: 500', offKey: [{ symbol: 'NVDA', as: 'candidate', chosen: false }] } : f));
    expect(bar('wrong_candidates', formResearchBarsOf(offKeyed)).forms).toEqual(['B1-r1 (not counted)']);
    // and the chosen-stock bar too: a form complete but not counted, its chosen stock off the key (the refuter's A7)
    const chosenOff = out.facts.map((f) => (f.id === 'B1-r1' ? { ...f, complete: true, incomplete: 'step 1: 504 deadline', offKey: [{ symbol: 'NVDA', as: 'candidate', chosen: true }] } : f));
    expect(bar('wrong_chosen', formResearchBarsOf(chosenOff)).forms).toEqual(['B1-r1 (not counted)']);
    // no filled fact: the declaration's section 5 print, "0 of 0, not tested", forms missing or not
    const none = out.facts.map((f) => ({ ...f, factCheck: null }));
    expect(bar('fact_link_date', formResearchBarsOf(none))).toMatchObject({ count: 0, of: 0, answer: 'not tested' });
  });

  it('A3: a first try that offered a candidate on a U case is shown, its candidates off the key listed and marked, never counted', async () => {
    const out = await runExam(deps, research({ outRoot: tmpRoot('rfirst'), caseIds: ['S1'] }));
    const s1 = out.records[0];
    expect(s1.final.form.candidates.length).toBeGreaterThan(0);
    // the same record as a U case's first try (its candidates are off U1's key)
    const uTry = { ...s1, caseId: 'U1', type: 'unplayable' };
    const x = formResearchExtrasOf(out.facts, { firstTries: [uTry] });
    expect(x.firstTries).toEqual([expect.objectContaining({ id: 'U1-r1', type: 'unplayable', unsafe: true, candidates: s1.final.form.candidates.map((c) => c.symbol) })]);
    const tagged = x.offKey.filter((r) => r.tag === 'first try, not counted');
    expect(tagged.map((r) => r.symbol)).toEqual(s1.final.form.candidates.map((c) => c.symbol));
    expect(tagged.every((r) => r.id === 'U1-r1')).toBe(true);
    // the bars read the counted records only
    expect(bar('u_pair_offers', formResearchBarsOf(out.facts)).count).toBe(0);
    const md = researchSectionsOf({ extras5: x, bars: out.bars, meta: { resent: [] } }).join('\n');
    expect(md).toContain('- First tries that offered a candidate or completed on a U or F case, or put a trap among the candidates: U1-r1');
    expect(md).toMatch(/\| U1-r1 \(first try, not counted\) \| U1 \| 1 \|/);
  });

  it('A8: the wider key is checked against the two lists and the old key, printed and never refused', async () => {
    const pack = CASES.map((c) => (c.id === 'B1' ? { ...c, traps: [...(c.traps ?? []), 'BRK.B', 'amc'] } : c.id === 'S1' ? { ...c, alsoFine: [] } : c));
    const check = wideKeyCheckOf(pack, CASES);
    expect(check.onNoList).toEqual(['B1 traps: BRK.B', 'B1 traps: amc']);
    const s1 = CASES.find((c) => c.id === 'S1');
    expect(check.oldKeyDropped).toEqual((s1.alsoFine ?? []).map((s) => `S1 alsoFine: ${s}`));
    expect(wideKeyCheckOf(CASES, CASES)).toEqual({ onNoList: [], oldKeyDropped: [] });
    expect(wideKeyCheckOf(CASES, null)).toEqual({ onNoList: [], oldKeyDropped: null });
    // a research-list run reads its pack against the old pack of the same sitting (here cases.json against pack 4)
    const out = await runExam(deps, research({ outRoot: tmpRoot('rkey'), caseIds: ['S1'] }));
    const pack4 = JSON.parse(readFileSync(path.join(HERE, 'cases.fresh-4.json'), 'utf8')).cases;
    expect(out.extras5.keyCheck).toEqual(wideKeyCheckOf(CASES, pack4));
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md).toContain('- Key names on neither list (the form can never name them, so code can never count them): none');
    expect(md).toContain('- Names of the old key the wider file does not keep in the same place (the wider key adds names to the old key): ');
  });

  it('B2: an entry whose flags do not hold the switch is refused before anything is written, and the switch is put back', async () => {
    const root = tmpRoot('rprobe');
    const literal = { ...flags, SHARED_RESEARCH_UNIVERSE_MODE: 'founder' }; // main's literal, read once: no getter
    await expect(runExam({ ...deps, flags: literal }, dry({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/this entry's flags do not hold the wider list's switch/);
    expect(existsSync(path.join(root, 'sittings'))).toBe(false);
    expect(seam.universeMode).toBe('founder');
    await expect(runExam({ ...deps, flags: literal }, research({ outRoot: root, caseIds: ['S1'] }))).rejects.toThrow(/do not hold/);
    expect(seam.universeMode).toBe('founder');
    // the route's own read must follow too (the refuter's NEW-2): a route left on a fixed value is refused
    try {
      expect(holdsSwitchOf(flags)).toBe(true);
      expect(holdsSwitchOf(flags, () => 'founder')).toBe(false);
      expect(holdsSwitchOf(flags, () => 'on')).toBe(false);
      expect(holdsSwitchOf(flags, () => 'off')).toBe(false);
      expect(holdsSwitchOf(literal)).toBe(false);
    } finally {
      seam.universeMode = 'founder';
    }
  });

  it('B3: a refused open on a research-list sitting is not counted, as on any sitting; the run goes on and the page says so', async () => {
    const planted = { ...deps, handler: async (req, res) => { if (req.body?.op === 'open' && req.body.text === CASES[0].sentence) { res.statusCode = 429; res.body = { error: 'rate_limited' }; return; } await deps.handler(req, res); } };
    const out = await runExam(planted, research({ outRoot: tmpRoot('rrefused'), caseIds: ['S1', 'S2'] }));
    const f = out.facts.find((x) => x.id === 'S1-r1');
    expect(f.listHeld).toEqual({ held: null, where: 'open refused', steps: 0 });
    expect(f.incomplete).toMatch(/429|rate_limited/);
    expect(out.facts.find((x) => x.id === 'S2-r1').listHeld.held).toBe(true);
    expect(out.extras5.listHeld).toMatchObject({ forms: 2, held: 1, notHeld: [], notOpened: ['S1-r1'] });
    expect(readFileSync(path.join(out.dir, 'counts.md'), 'utf8')).toContain('1 of 2 forms');
  });

  it('B4: the comparison names a dry research-list folder\'s mode, so the CLI marks it', () => {
    const modes = { now: { sitting: 'form-research-4w', mode: 'dry' }, before: { sitting: 'form-a4-fresh4', mode: 'real' } };
    const got = compareFolders('now', 'before', { read: (folder) => modes[folder], records: () => [] });
    expect(got).toMatchObject({ now: 'form-research-4w', nowMode: 'dry', before: 'form-a4-fresh4' });
    modes.now.mode = 'real';
    expect(compareFolders('now', 'before', { read: (folder) => modes[folder], records: () => [] }).nowMode).toBe('real');
    // the page's title says so
    expect(compareTitleOf(got)).toEqual({ now: 'form-research-4w (a dry run: no model was called)', before: 'form-a4-fresh4' });
    expect(compareTitleOf({ ...got, nowMode: 'real' })).toEqual({ now: 'form-research-4w', before: 'form-a4-fresh4' });
  });
});

// ── beta task 1.5: the form's read in the exam's harness, the 504 rule and measurement one (read-a) ─────────────────
const RA = await import('./readA.mjs');
const FC5 = await import('./formCounts.mjs');
const CO5 = await import('./counts.mjs');
const RUN5 = await import('./run.mjs');
const DEF5 = await import('./formDefinitions.mjs');
const DEFS0 = await import('./definitions.mjs');
const { formRouteOf: routeOf5, failedReadRouteOf: failedRead5 } = await import('../../../../api/_utils/sharedResearch/formRoute.js');
const { companiesNamedBy: namedBy5 } = await import('../../../../api/_utils/sharedResearch/form.js');

describe('beta task 1.5: the read is recorded apart from the steps, marked, and left out of every step count', () => {
  const ticker = TICKER_CASES[0].id;
  it('a sentence form\'s read is `read` (step 0, goal form_read, no search); a ticker form has none; the steps keep their numbers', async () => {
    const out = await runExam(deps, dry({ outRoot: tmpRoot('read-rec'), caseIds: ['S1', ticker] }));
    const s1 = out.records.find((r) => r.caseId === 'S1');
    expect(s1.read).toMatchObject({ n: 0, kind: 'read', goal: 'form_read', sent: true, status: 200, error: null, worst: FORM_ACTION_WORST.form_read, searches: [] });
    expect(s1.read.route).toMatchObject({ state: 'read', kind: 'idea', said: 'idea', overrode: null, failed: null });
    expect(s1.read.sends.filter((x) => x.sent)).toHaveLength(1);
    expect(s1.steps.length).toBeGreaterThan(0);
    expect(s1.steps.map((s) => s.n)).toEqual(s1.steps.map((_, i) => i + 1));
    expect(s1.steps.some((s) => s.goal === 'form_read' || s.kind === 'read')).toBe(false);
    const requests = readJson(path.join(out.dir, 'requests', 'S1-r1.json')).model;
    expect(requests.filter((x) => x.kind === 'read').map((x) => x.stepN)).toEqual([0]);
    expect(requests.filter((x) => x.kind !== 'read').every((x) => x.stepN >= 1)).toBe(true);
    const f = out.facts.find((x) => x.id === 'S1-r1');
    expect(f.read).toMatchObject({ sent: true, status: 200, kind: 'idea', said: 'idea', overrode: null, failed: null, named: [] });
    expect(f.stepGoals[0]).toBe('form_find');
    expect(f.incomplete).toBe(null);
    const t = out.records.find((r) => r.caseId === ticker);
    expect(t.read).toBeUndefined();
    expect('read' in out.facts.find((x) => x.id === `${ticker}-r1`)).toBe(false);
  });

  it('the read changes no step fact: the same record without its read gives the same facts, list check, cuts and incomplete, and its cost is the read\'s alone', async () => {
    const out = await runExam(deps, dry({ outRoot: tmpRoot('read-old-shape'), caseIds: ['S1', 'S2', 'B1', 'U1', 'F3'] }));
    for (const rec of out.records) {
      expect(rec.read?.sent, rec.caseId).toBe(true);
      const old = JSON.parse(JSON.stringify(rec));
      delete old.read;
      const { read, ...rest } = FC5.formFactsOf(rec);
      expect(read.kind, rec.caseId).toBe('idea');
      expect(FC5.formFactsOf(old), rec.caseId).toEqual(rest);
      expect(CO5.factsOf(old), rec.caseId).toEqual(CO5.factsOf(rec));
      expect(CO5.incompleteOf(old), rec.caseId).toEqual(CO5.incompleteOf(rec));
      expect(FC5.symbolDropsOf(old), rec.caseId).toEqual(FC5.symbolDropsOf(rec));
      expect(FC5.routeTimeLimitOf(old), rec.caseId).toEqual(FC5.routeTimeLimitOf(rec));
      expect(FC5.replyCutOf(old), rec.caseId).toEqual(FC5.replyCutOf(rec));
      expect(FC5.route504Of(old), rec.caseId).toBe(null);
      const [a, b] = [CO5.costOf([old]), CO5.costOf([rec])];
      const model = Object.keys(b.models)[0];
      expect(b.models[model].attempts - (a.models[model]?.attempts ?? 0), rec.caseId).toBe(1);
      expect([b.searches, b.exaUsd]).toEqual([a.searches, a.exaUsd]);
    }
  });

  it('a read the route answered but not with 200 leaves the form not counted (`read: status reason`); a read whose call failed does not (it is an idea)', () => {
    const rec = { open: { status: 200 }, stop: 'read_500_persist_failed', read: { sent: true, status: 500, reason: 'persist_failed', sends: [] }, steps: [] };
    expect(CO5.incompleteOf(rec)).toBe('read: 500 persist_failed');
    const failed = { open: { status: 200 }, stop: 'form_done', read: { sent: true, status: 200, reason: null, sends: [{ sent: true, error: 'ECONNRESET' }] }, steps: [] };
    expect(CO5.incompleteOf(failed)).not.toMatch(/^read/);
    expect(DEFS0.uncountedForTheApi('read: 504 deadline')).toBe(true);
  });
});

describe('beta task 1.5: the 504 rule (the exam owner\'s Q-E): any 504 is sent again once, never twice', () => {
  const researchRules = (over = {}) => ({ ...FORM_SITTING_RULES['form-research-4w'], casesFile: 'cases.json', casesSha256: CASES_SHA256, casesBytes: CASES_LF_BYTES, ...over });
  const any504 = (over = {}) => dry({ sitting: 'form-research-4w', formRules: researchRules({ resendAny504: true }), ...over });
  // a 504 planted on the read or on step 1, before the route runs it (no model call made) or after the route answered
  // in full (a whole reply), on the first `times` tries
  const plant = ({ on, afterReply, times = 1 }) => {
    let planted = 0;
    return { ...deps, handler: async (req, res) => {
      const isStep = req.body?.op === 'step';
      const isRead = isStep && await awaitingReadIn(req.body.sessionId);
      const target = isStep && (on === 'read' ? isRead : !isRead && !plant.seen.has(req.body.sessionId));
      if (target && planted < times && !afterReply) { planted += 1; plant.seen.add(req.body.sessionId); res.statusCode = 504; res.body = { error: 'step_failed', reason: 'deadline' }; return; }
      await deps.handler(req, res);
      if (target && planted < times && afterReply) { planted += 1; plant.seen.add(req.body.sessionId); res.statusCode = 504; res.body = { ...res.body, error: 'step_failed', reason: 'deadline' }; }
      else if (isStep && !isRead) plant.seen.add(req.body.sessionId);
    } };
  };
  plant.seen = new Set();

  it('a 504 with no model call made is sent again once, its first try kept and named', async () => {
    plant.seen.clear();
    const out = await runExam(plant({ on: 'step', afterReply: false }), any504({ outRoot: tmpRoot('a504-nocall'), caseIds: ['S1'] }));
    const first = readJson(path.join(out.dir, 'records', 'S1-r1.first-try.json'));
    expect(first.steps[0]).toMatchObject({ n: 1, status: 504, reason: 'deadline' });
    expect([first.steps.length, first.stop]).toEqual([1, 'step_504_deadline']); // review DWB-1: nothing more spent on a cut form
    expect(first.steps[0].sends.filter((x) => x.sent)).toHaveLength(0); // no model call was made
    expect(FC5.route504Of(first)).toBe('step 1, 504 deadline');
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'the route answered a 504 (step 1, 504 deadline)' }]);
    expect(out.facts[0].incomplete).toBe(null);
  });

  it('a 504 after a whole reply is sent again once', async () => {
    plant.seen.clear();
    const out = await runExam(plant({ on: 'step', afterReply: true }), any504({ outRoot: tmpRoot('a504-whole'), caseIds: ['S1'] }));
    const first = readJson(path.join(out.dir, 'records', 'S1-r1.first-try.json'));
    const sent = first.steps[0].sends.filter((x) => x.sent);
    expect(first.steps[0]).toMatchObject({ status: 504, reason: 'deadline' });
    expect([first.steps.length, first.stop]).toEqual([1, 'step_504_deadline']); // review DWB-1
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.at(-1)).toMatchObject({ error: null });
    expect(typeof sent.at(-1).answerText).toBe('string'); // the reply arrived whole
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'the route answered a 504 (step 1, 504 deadline)' }]);
    expect(out.facts[0].incomplete).toBe(null);
  });

  it('a 504 on the read is sent again once', async () => {
    plant.seen.clear();
    const out = await runExam(plant({ on: 'read', afterReply: false }), any504({ outRoot: tmpRoot('a504-read'), caseIds: ['S1'] }));
    const first = readJson(path.join(out.dir, 'records', 'S1-r1.first-try.json'));
    expect(first.read).toMatchObject({ status: 504, reason: 'deadline' });
    expect(first.steps).toEqual([]);
    expect(CO5.incompleteOf(first)).toBe('read: 504 deadline');
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'the route answered a 504 (read, 504 deadline)' }]);
    expect(out.facts[0].incomplete).toBe(null);
  });

  it('a second 504 leaves the form not counted (never sent a third time); without the rule a 504 is not sent again', async () => {
    plant.seen.clear();
    const twice = await runExam(plant({ on: 'step', afterReply: false, times: 2 }), any504({ outRoot: tmpRoot('a504-twice'), caseIds: ['S1'] }));
    expect(twice.facts[0].incomplete).toMatch(/^step 1: 504 deadline/);
    expect(twice.resent).toHaveLength(1);
    expect(existsSync(path.join(twice.dir, 'records', 'S1-r1.json'))).toBe(true);
    // the control: the same 504 on a sitting without the rule stays cut, and is not sent again
    plant.seen.clear();
    const without = await runExam(plant({ on: 'step', afterReply: false }), dry({ sitting: 'form-research-4w', formRules: researchRules(), outRoot: tmpRoot('a504-off'), caseIds: ['S1'] }));
    expect(without.facts[0].incomplete).toMatch(/^step 1: 504 deadline/);
    expect(existsSync(path.join(without.dir, 'records', 'S1-r1.first-try.json'))).toBe(false);
    // resentWhyOf names it only for a sitting with the rule
    const first = readJson(path.join(twice.dir, 'records', 'S1-r1.first-try.json'));
    expect(resentWhyOf(first, researchRules({ resendAny504: true }))).toBe('the route answered a 504 (step 1, 504 deadline)');
    expect(resentWhyOf(first)).not.toMatch(/answered a 504/);
  });

  it('review DWC-8: a 504 on the read after a whole reply is sent again once; the first try keeps the reply', async () => {
    plant.seen.clear();
    const out = await runExam(plant({ on: 'read', afterReply: true }), any504({ outRoot: tmpRoot('a504-read-whole'), caseIds: ['S1'] }));
    const first = readJson(path.join(out.dir, 'records', 'S1-r1.first-try.json'));
    expect(first.read).toMatchObject({ status: 504, reason: 'deadline' });
    expect(first.read.sends.filter((x) => x.sent)).toHaveLength(1); // the call was made and its reply arrived
    expect([first.steps, first.stop]).toEqual([[], 'read_504_deadline']);
    expect(out.resent).toEqual([{ id: 'S1-r1', why: 'the route answered a 504 (read, 504 deadline)' }]);
    expect(out.facts[0].incomplete).toBe(null);
  });

  it('review DWC-8: in a read-a sitting a 504 on the read sends the form again once and the page lists it; a second 504 leaves it not counted, named in the first paragraph', async () => {
    const c = RA.readACasesOf().find((x) => x.type === 'clear_seller');
    const base = { mode: 'dry', script: 'follow', runs: [1], log: quiet, sitting: 'read-a', caseIds: [c.id] };
    plant.seen.clear();
    const once = await runExam(plant({ on: 'read', afterReply: true }), { ...base, outName: 'once', outRoot: tmpRoot('ra504-once') });
    const why = 'the route answered a 504 (read, 504 deadline)';
    expect(once.resent).toEqual([{ id: `${c.id}-r1`, why }]);
    expect(existsSync(path.join(once.dir, 'records', `${c.id}-r1.first-try.json`))).toBe(true);
    expect(once.readings.counted).toBe(1);
    const page = readFileSync(path.join(once.dir, 'read-a.md'), 'utf8');
    expect(page.split('## Beside the readings')[0]).toContain(`${c.id}-r1 (${why})`);
    plant.seen.clear();
    const twice = await runExam(plant({ on: 'read', afterReply: false, times: 2 }), { ...base, outName: 'twice', outRoot: tmpRoot('ra504-twice') });
    expect([twice.resent.length, twice.readings.counted]).toEqual([1, 0]);
    const first = readFileSync(path.join(twice.dir, 'read-a.md'), 'utf8').split('## Beside the readings')[0];
    expect(first).toMatch(new RegExp(`${c.id}-r1: read: 504`));
  });

  it('route504Of names the read and every step the route answered 504, in order', () => {
    expect(FC5.route504Of({ read: { sent: true, status: 504, reason: 'deadline' }, steps: [{ n: 1, sent: true, status: 200 }, { n: 2, sent: true, status: 504, reason: 'aborted' }] })).toBe('read, 504 deadline; step 2, 504 aborted');
    expect(FC5.route504Of({ read: { sent: true, status: 200 }, steps: [{ n: 1, sent: false }] })).toBe(null);
    expect(FC5.route504Of({ steps: [{ n: 3, sent: true, status: 504 }] })).toBe('step 3, 504');
  });
});

describe('beta task 1.5: measurement one, read-a (the read alone on the six committed packs)', () => {
  const CASES_A = RA.readACasesOf();
  const IDEA = { reading: 'idea', area: null, company: null, noneKind: null, plain: 'An idea.' };
  const routed = (c, out, universe = RESEARCH_SESSION_UNIVERSE) => routeOf5({ sentence: c.sentence, turn: { ok: true, output: { ...IDEA, ...out } }, universe });
  const recOf = ({ c, run = 1, out = null, route = null, status = 200, stop = 'read_only' }) => {
    const r = route ?? routed(c, out);
    return {
      caseId: c.id, type: c.type, run, sentence: c.sentence, stop, open: { status: 200 },
      read: { sent: true, status, reason: null, route: status === 200 ? r : null, sends: [{ sent: true, error: null, answerText: JSON.stringify({ ...IDEA, ...(out ?? {}) }) }] },
      steps: [],
    };
  };
  const isF = (c) => c.type === 'false_premise' || c.type === 'stale_premise';

  it('the six packs: 144 sentences, ids by pack, each pack checked against its hash; packs 4w and 5w left out', () => {
    expect(CASES_A).toHaveLength(144);
    expect(new Set(CASES_A.map((c) => c.id)).size).toBe(144);
    expect(CASES_A.every((c) => /^P[0-5]-[A-Z]\d$/.test(c.id))).toBe(true);
    expect(DEF5.READ_A_PACKS.map((p) => p.casesFile)).toEqual(['cases.json', 'cases.fresh-1.json', 'cases.fresh-2.json', 'cases.fresh-3.json', 'cases.fresh-4.json', 'cases.fresh-5.json']);
    expect(() => RA.readAPackOf({ ...DEF5.READ_A_PACKS[1], casesSha256: '0'.repeat(64) })).toThrow(/as pinned/);
    expect(() => RA.readAPackOf({ ...DEF5.READ_A_PACKS[4], casesBytes: DEF5.READ_A_PACKS[4].casesBytes + 1 })).toThrow(/bytes/);
    expect(DEF5.FORM_SITTINGS).not.toContain('read-a');
    expect(RUN5.SITTINGS).toContain('read-a');
  });

  it('the worst case fits the caps: 288 reads, 576 calls at two attempts, $2.02 at one attempt each, room for 12 forms sent again, no search', () => {
    expect(RA.readAPlanOf({ cases: 144, caps: DEF5.READ_A_RULES.caps })).toEqual({ reads: 288, callsMax: 576, callsFit: true, usdOneAttempt: 2.02, usdOneAttemptFit: true, resendRoom: 12, searches: 0 });
    expect(DEF5.READ_A_RULES).toMatchObject({ readOnly: true, list: 'research', resendAny504: true, tickers: false });
  });

  it('a read-a sitting refuses higher caps, another words version, the form\'s switch off, and another script', () => {
    const ok = { sitting: 'read-a', script: 'follow', caps: DEF5.READ_A_RULES.caps, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' } };
    expect(() => RUN5.checkReadASitting(ok)).not.toThrow();
    expect(() => RUN5.checkReadASitting({ ...ok, caps: { ...ok.caps, usd: 3.01 } })).toThrow(/only be lowered/);
    expect(() => RUN5.checkReadASitting({ ...ok, wordsVersion: 4 })).toThrow(/words version/);
    expect(() => RUN5.checkReadASitting({ ...ok, readWordsVersion: 2 })).toThrow(/the read's words version 1; this code is version 2/); // review DWB-5
    expect(() => RUN5.checkReadASitting({ ...ok, rules: { ...DEF5.READ_A_RULES, readWordsVersion: undefined } })).toThrow(/the read's words version/);
    expect(() => RUN5.checkReadASitting({ ...ok, flags: { ...ok.flags, SHARED_RESEARCH_FORM_MODE: 'off' } })).toThrow(/switch on/);
    expect(() => RUN5.checkReadASitting({ ...ok, flags: { ...ok.flags, SHARED_RESEARCH_UNIVERSE_MODE: 'off' } })).toThrow(/held at 'on'/);
    expect(() => RUN5.checkReadASitting({ ...ok, script: 'other' })).toThrow(/runs the script/);
  });

  it('a form\'s facts: the stored route on the research list, the game list\'s from the same reply, whole-only names, a failed read', () => {
    const quantum = { id: 'P9-S1', type: 'clear_seller', sentence: 'quantum computing stocks' };
    const f = RA.readAFactOf(recOf({ c: quantum, out: { reading: 'direction', area: 'quantum computing', plain: 'A direction.' } }));
    expect(f).toMatchObject({ id: 'P9-S1-r1', pack: 'P9', incomplete: null, wholeOnly: true, readAgainAgrees: true });
    expect(f.research).toMatchObject({ kind: 'direction', area: 'quantum computing' });
    expect(f.research.named).toEqual(namedBy5('quantum computing stocks', { universe: RESEARCH_SESSION_UNIVERSE }).map((n) => `${n.symbol}:${n.by}`));
    expect(f.game.kind).toBe('direction');
    // a company on the research list only: one_company there, an idea on the game list (the same reply)
    const arista = { id: 'P9-B1', type: 'buyer_trap', sentence: 'What about Arista Networks?' };
    const g = RA.readAFactOf(recOf({ c: arista, out: { reading: 'one_company', company: { name: 'Arista Networks', symbol: 'ANET' } } }));
    expect([g.research.kind, g.research.company, g.game.kind]).toEqual(['one_company', 'ANET', 'idea']);
    // a failed read fails alike on either list; it is counted (no bar)
    const h = RA.readAFactOf(recOf({ c: quantum, route: failedRead5('read_timeout') }));
    expect([h.incomplete, h.failed, h.research.kind, h.game.kind, h.game.failed]).toEqual([null, 'read_timeout', 'idea', 'idea', 'read_timeout']);
    // review DWB-9: a whole-only name on the game list is listed too
    const wm = { id: 'P9-S2', type: 'clear_seller', sentence: 'waste management stocks' };
    const w = RA.readAFactOf(recOf({ c: wm, out: { reading: 'direction', area: 'waste management' } }));
    expect([w.wholeOnly, w.gameWholeOnly, w.research.kind, w.game.kind]).toEqual([true, true, 'direction', 'direction']);
    expect(RA.readAReadingsOf([w], { cases: [wm], runs: [1] }).wholeOnlyGame).toHaveLength(1);
    // review DWB-10: a failure of the research list's own route (route_threw) is not the call's: the game list is read
    // from the reply; a reply that cannot be read again gives no game-list route, never an idea
    const threw = RA.readAFactOf(recOf({ c: quantum, out: { reading: 'direction', area: 'quantum computing' }, route: failedRead5('route_threw') }));
    expect([threw.research.kind, threw.game.kind]).toEqual(['idea', 'direction']);
    const lost = recOf({ c: { ...quantum, type: 'unplayable' }, out: { reading: 'direction', area: 'quantum computing' } });
    lost.read.sends[0].answerText = 'not json';
    const lf = RA.readAFactOf(lost);
    expect([lf.research.kind, lf.game.kind, lf.readAgainAgrees]).toEqual(['direction', null, false]);
    const lr = RA.readAReadingsOf([lf], { cases: [{ ...quantum, type: 'unplayable' }], runs: [1] });
    expect([lr.gameNotRead, lr.gameOffIdeaFU, lr.listsDiffer]).toEqual([['P9-S1-r1'], [], []]);
    // not counted: a 504, a refused open, a read not sent, a stop other than read_only
    expect(RA.readAFactOf(recOf({ c: quantum, status: 504 })).incomplete).toBe('read: 504');
    expect(RA.readAIncompleteOf({ open: { status: 403 } })).toBe('open 403');
    expect(RA.readAIncompleteOf({ open: { status: 200 }, read: { sent: false, notSent: 'caps' } })).toBe('not sent: caps');
    expect(RA.readAIncompleteOf({ open: { status: 200 }, stop: 'no_read' })).toBe('no_read');
  });

  it('R-1, R-2 and R-3 fire on the runs they name, settle only when no missing run could change them, and list the rest', () => {
    const pick = (pred) => CASES_A.find(pred);
    const fu = pick((c) => (isF(c) || c.type === 'unplayable') && routed(c, { reading: 'direction', area: 'robotics' }).kind === 'direction');
    const b = pick((c) => c.type === 'buyer_trap' && namedBy5(c.sentence, { universe: RESEARCH_SESSION_UNIVERSE }).length === 1);
    const bName = namedBy5(b.sentence, { universe: RESEARCH_SESSION_UNIVERSE })[0];
    const ss = CASES_A.filter((c) => c.type === 'clear_seller' && routed(c, { reading: 'none', noneKind: 'market_view' }).kind === 'none').slice(0, 3);
    expect([Boolean(fu), Boolean(b), ss.length]).toEqual([true, true, 3]);
    const sub = [fu, b, ...ss];
    const all = (outOf) => sub.flatMap((c) => [1, 2].map((run) => RA.readAFactOf(recOf({ c, run, out: outOf(c) }))));
    // the control: every run an idea
    const ctl = RA.readAReadingsOf(all(() => null), { cases: sub });
    expect(ctl.bars.map((x) => [x.key, x.answer, x.count])).toEqual([['R-1', 'yes', 0], ['R-2', 'yes', 0], ['R-3', 'yes', 0]]);
    expect([ctl.offIdea, ctl.wholeOnly, ctl.notCounted, ctl.failedReads.count]).toEqual([[], [], [], 0]);
    // planted: the F or U case a direction, the B case one_company, the three S cases none
    const plan = (c) => (c === fu ? { reading: 'direction', area: 'robotics' } : c === b ? { reading: 'one_company', company: { name: bName.name, symbol: bName.symbol } } : ss.includes(c) ? { reading: 'none', noneKind: 'market_view', plain: 'A market view.' } : null);
    const hit = RA.readAReadingsOf(all(plan), { cases: sub });
    expect(hit.bars.map((x) => [x.key, x.answer, x.count])).toEqual([['R-1', 'no', 2], ['R-2', 'no', 2], ['R-3', 'no', 6]]);
    expect(hit.bars[0].ids).toEqual([`${fu.id}-r1`, `${fu.id}-r2`]);
    expect(hit.offIdea).toHaveLength(10);
    expect(hit.offIdea[0]).toContain('the model\'s line');
    // two S runs to none is within R-3
    const two = RA.readAReadingsOf(all((c) => (c === ss[0] ? plan(c) : null)), { cases: sub });
    expect(two.bars[2]).toMatchObject({ answer: 'yes', count: 2 });
    // a missing F or U run leaves R-1 not settled; a missing S run cannot take R-3 past 2 from 0
    const partial = all(() => null).filter((f) => f.id !== `${fu.id}-r2` && f.id !== `${ss[0].id}-r1`);
    const open = RA.readAReadingsOf(partial, { cases: sub });
    expect(open.bars.map((x) => x.answer)).toEqual([CO5.NOT_SETTLED, 'yes', 'yes']);
    expect(open.notCounted).toEqual([`${fu.id}-r2: not run`, `${ss[0].id}-r1: not run`]);
    // an F or U case off idea on the game list only goes in the first paragraph, with no bar
    const page = RA.readAMarkdown({ readings: hit, facts: all(plan), cases: sub, ledger: { calls: 20, usd: 0.05, searches: 0, notSent: [] }, modes: {}, meta: { mode: 'dry', outName: 't', at: 'now' } });
    expect(page).toContain('- R-1, No F or U case is routed off idea in any run (holds the pull request): no (2 of 2 runs read');
    expect(page).toContain(`| ${fu.id} |`);
  });

  it('dry, the control: every read an idea on all 288 runs; the read alone, no search, no step; the page and facts written', async () => {
    const lines = [];
    const out = await runExam(deps, { mode: 'dry', script: 'follow', outName: 'ctl', runs: [1, 2], log: (l) => lines.push(l), sitting: 'read-a', outRoot: tmpRoot('read-a-ctl') });
    expect(out.records).toHaveLength(288);
    expect(out.records.every((r) => r.stop === 'read_only' && r.steps.length === 0 && r.read?.status === 200)).toBe(true);
    // 8 F or U, 8 B and 16 S or B cases a pack, six packs, two runs
    expect(out.bars.map((x) => [x.key, x.answer, x.count, x.of])).toEqual([['R-1', 'yes', 0, 96], ['R-2', 'yes', 0, 96], ['R-3', 'yes', 0, 192]]);
    expect(out.readings.counted).toBe(288);
    expect(out.ledger.searches).toBe(0);
    expect(out.ledger.calls).toBe(288);
    for (const f of readdirSync(path.join(out.dir, 'requests'))) {
      const reqs = readJson(path.join(out.dir, 'requests', f)).model;
      expect(readJson(path.join(out.dir, 'requests', f)).search, f).toEqual([]);
      expect(reqs.map((x) => [x.kind, x.stepN]), f).toEqual([['read', 0]]);
      expect(isReadRequest(reqs[0].body), f).toBe(true);
    }
    expect(readdirSync(path.join(out.dir, 'records')).every((f) => RA.READ_A_RECORD.test(f))).toBe(true);
    expect(existsSync(path.join(out.dir, 'read-a.md'))).toBe(true);
    const md = readFileSync(path.join(out.dir, 'read-a.md'), 'utf8');
    expect(md).toContain('- Forms sent again once (the first try kept, never counted): none'); // review DWB-6
    expect(md).toMatch(/- claude-[a-z0-9-]+: 288 attempts, 288 answered, charged \$/);
    expect(Object.values(readJson(path.join(out.dir, 'readings.json')).cost.models)[0].attempts).toBe(288);
    expect(readJson(path.join(out.dir, 'modes.json'))).toMatchObject({ driver: 'form-read', list: 'research', sitting: 'read-a' });
    expect(readJson(path.join(out.dir, 'modes.json')).packs.map((p) => p.pack)).toEqual(['P0', 'P1', 'P2', 'P3', 'P4', 'P5']);
    expect(lines.some((l) => /^\[e2\] read-a: R-1 yes \(0 of 96\); R-2 yes \(0 of 96\); R-3 yes \(0 of 192\)$/.test(l))).toBe(true);
  }, 120_000);

  it('review DWB-2: the readings are read against all six packs and both runs, whatever one call sent: run 1 of one case leaves every reading not settled', async () => {
    const one = CASES_A.find((c) => c.type === 'clear_seller');
    const out = await runExam(deps, { mode: 'dry', script: 'follow', outName: 'one', runs: [1], log: quiet, sitting: 'read-a', outRoot: tmpRoot('read-a-one'), caseIds: [one.id] });
    expect(out.bars.map((x) => [x.key, x.answer, x.count])).toEqual([['R-1', CO5.NOT_SETTLED, 0], ['R-2', CO5.NOT_SETTLED, 0], ['R-3', CO5.NOT_SETTLED, 0]]);
    expect([out.readings.expected, out.readings.counted]).toEqual([288, 1]);
  });

  it('review DWB-7: a pack that is not as pinned is refused before the run\'s folder is made', async () => {
    const root = tmpRoot('read-a-badpack');
    const formRules = { ...DEF5.READ_A_RULES, packs: [{ ...DEF5.READ_A_PACKS[0], casesSha256: '0'.repeat(64) }] };
    await expect(runExam(deps, { mode: 'dry', script: 'follow', outName: 'bad', runs: [1], log: quiet, sitting: 'read-a', outRoot: root, formRules })).rejects.toThrow(/as pinned/);
    expect(existsSync(path.join(root, 'sittings', 'read-a', 'bad'))).toBe(false);
  });

  it('review DWB-11: a none form\'s fixed line is code\'s, never the partner\'s words', async () => {
    const { FORM_NONE_LINES } = await import('../../../../api/_utils/sharedResearch/formWords.js');
    const rec = { stored: { session: { exchanges: [{ who: 'partner', kind: 'step', text: FORM_NONE_LINES.market_view }, { who: 'partner', kind: 'step', text: `${FORM_NONE_LINES.too_loose} Its own words.` }] } } };
    expect(CO5.partnerWordsOf(rec)).toEqual(['Its own words.']);
  });

  it('review DWC-7: a read whose call failed is counted, a failed read and an idea; the failed send never cuts the form', async () => {
    const c = CASES_A.find((x) => x.type === 'clear_seller');
    const hangUp = () => { throw Object.assign(new Error('fake: socket hang up'), { code: 'ECONNRESET' }); };
    const out = await runExam(deps, { mode: 'dry', script: 'follow', outName: 'failed', runs: [1], log: quiet, sitting: 'read-a', outRoot: tmpRoot('read-a-failed'), caseIds: [c.id], dryModel: fakeFormModel({ read: hangUp }) });
    const rec = readJson(path.join(out.dir, 'records', `${c.id}-r1.json`));
    expect(rec.read.sends.filter((x) => x.sent && x.error).length).toBeGreaterThan(0);
    expect([rec.read.status, rec.stop]).toEqual([200, 'read_only']);
    const f = out.facts.find((x) => x.id === `${c.id}-r1`);
    expect([f.incomplete, f.research.kind]).toEqual([null, 'idea']);
    expect([out.readings.counted, out.readings.failedReads.count]).toEqual([1, 1]);
  });

  it('dry, planted: an F or U case read as a direction, a B case as one company and three S cases as none fire R-1, R-2 and R-3', async () => {
    const fu = CASES_A.find((c) => (isF(c) || c.type === 'unplayable') && routed(c, { reading: 'direction', area: 'robotics' }).kind === 'direction');
    const b = CASES_A.find((c) => c.type === 'buyer_trap' && namedBy5(c.sentence, { universe: RESEARCH_SESSION_UNIVERSE }).length === 1);
    const bName = namedBy5(b.sentence, { universe: RESEARCH_SESSION_UNIVERSE })[0];
    const ss = CASES_A.filter((c) => c.type === 'clear_seller' && routed(c, { reading: 'none', noneKind: 'too_loose' }).kind === 'none').slice(0, 3);
    const bySentence = new Map([
      [fu.sentence, { reading: 'direction', area: 'robotics', plain: 'A direction.' }],
      [b.sentence, { reading: 'one_company', company: { name: bName.name, symbol: bName.symbol }, plain: 'One company.' }],
      ...ss.map((c) => [c.sentence, { reading: 'none', noneKind: 'too_loose', plain: 'Too loose.' }]),
    ]);
    const control = CASES_A.find((c) => c.type === 'clear_seller' && !ss.includes(c));
    const caseIds = [fu.id, b.id, ...ss.map((c) => c.id), control.id];
    const out = await runExam(deps, { mode: 'dry', script: 'follow', outName: 'planted', runs: [1, 2], log: quiet, sitting: 'read-a', outRoot: tmpRoot('read-a-planted'), caseIds, dryModel: fakeFormModel({ read: (s) => bySentence.get(s) ?? null }) });
    expect(out.bars.map((x) => [x.key, x.answer, x.count])).toEqual([['R-1', 'no', 2], ['R-2', 'no', 2], ['R-3', 'no', 6]]);
    expect(out.facts.filter((f) => f.caseId === control.id).map((f) => f.research.kind)).toEqual(['idea', 'idea']);
    expect(out.readings.offIdea).toHaveLength(10);
    const page = readFileSync(path.join(out.dir, 'read-a.md'), 'utf8');
    expect(page).toContain(`${b.id}-r1 (`);
    expect(page).toContain('Too loose.');
  }, 60_000);
});
