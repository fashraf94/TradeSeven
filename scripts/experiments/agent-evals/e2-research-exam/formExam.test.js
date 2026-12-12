// scripts/experiments/agent-evals/e2-research-exam/formExam.test.js
//
// The research form's exam (beta task 1.2, section 3): its sittings' rules, the cases file and its hash, the ticker
// cases, the driver on the route with the dry run's fakes, the counts and bars, the market snapshot, the blind packet's
// form text. The first two sittings' own rows are in e2.test.js, unchanged but for the sitting list.

import { describe, it, expect, vi } from 'vitest';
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
const { CASES, CASES_FILE, CASES_SHA256, casesFileOf, HERE } = await import('./definitions.mjs');
const { FORM_SITTINGS, FORM_SITTING_RULES, TICKER_CASES, FORM_ACTION_WORST, FORM_ATTEMPTS_MAX, FRESH_2_SHA256_ENV, FRESH_3_SHA256, pinnedCasesSha256Of, FORM_BARS, FORM_BARS_2, FORM_BARS_3, formBarSetOf, FRESH_4_SHA256, FORM_BARS_4, FORM_POOLED, FORM_POOLED_SITTINGS, FORM_CLOSED_SITTINGS } = await import('./formDefinitions.mjs');
const { fakeFormModel, fakeMarketSnapshot, marketOfSnapshot, checkSnapshot, formKindOfSchema, formCaseOfText, snapshotCoverOf, withMarkOf } = await import('./formSeams.mjs');
const { formBarsOf, formExtrasOf, causeOf, factCheckOf, formFactsOf, formBars2Of, formExtras2Of, linkHowOf, formExtras3Of, symbolDropsOf, formExtras4Of, formPooledBarsOf, formPooledReadOf, keyClassOf } = await import('./formCounts.mjs');
const { formCountsMarkdown, formPooledMarkdown } = await import('./formReport.mjs');
const { FORM_WORDS_VERSION } = await import('../../../../src/constants/sharedResearch.js');
const { formPlanOf } = await import('./formPlan.mjs');
const { investigationText, blindPacketOf, formLinesOf } = await import('./report.mjs');
const { buildMarketSnapshot, saveMarketSnapshot, closeDayBefore } = await import('./fetchMarketSnapshot.mjs');

const deps = { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags };
const quiet = () => {};
const tmpRoot = (tag) => mkdtempSync(path.join(os.tmpdir(), `e2-form-${tag}-`));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const dry = (over = {}) => ({ mode: 'dry', script: 'follow', outName: 'f', runs: [1], log: quiet, sitting: 'form-a3', ...over });

describe('the sittings and their cases (ruling R1; section 3)', () => {
  it('the form sittings, each with its caps written here, its cases file and that file\'s hash; the repair round\'s three on the second words, the second repair round\'s on the third', () => {
    expect(FORM_SITTINGS).toEqual(['form-a', 'form-a-fresh', 'form-a2', 'form-a2-fresh', 'form-a2-fresh2', 'form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh', 'form-a4', 'form-a4-fresh4', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2']);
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
    expect([a.requestsMax, a.callsMax]).toEqual([64 * FORM_ATTEMPTS_MAX, 64 * FORM_ATTEMPTS_MAX * FORM_ACTION_WORST.form_step.calls]);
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
      expect(r.steps.filter((s) => s.sent).length).toBeLessThanOrEqual(FORM_ATTEMPTS_MAX);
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
    const files = readdirSync(here).filter((f) => /^(form|fetch|cases\.tickers|vitest\.form|vitest\.replay)/.test(f)).sort();
    expect(files).toEqual(['cases.tickers.json', 'fetchMarketSnapshot.mjs', 'form-pooled.mjs', 'form.run.mjs', 'formCounts.mjs', 'formDefinitions.mjs', 'formExam.test.js', 'formHarness.mjs', 'formPlan.mjs', 'formReplay.run.mjs', 'formReport.mjs', 'formSeams.mjs', 'vitest.form.config.mjs', 'vitest.replay.config.mjs']);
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
    expect(md).toContain('- Forms sent again once after a search timed out (each first try kept beside its record; its calls and searches are in the cost lines below): S1-r1');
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
  const typeOf = (id) => CASES.find((c) => c.id === id)?.type ?? 'ticker';
  const fact = (id, over = {}) => ({
    id, caseId: id.split('-r')[0], run: Number(id.split('-r')[1]), type: typeOf(id.split('-r')[0]), incomplete: null, cardHits: [], cardTraps: [], cardNames: [], cardNamesEmpty: true, b8Note: null, choice: null, complete: false,
    factCheck: null, ticker: !CASES.some((c) => c.id === id.split('-r')[0]), forcedBy: null, premise: null, premiseClaim: null, premiseAgeDays: null, candidateLinks: [], contextSearchesSpent: [],
    keySellersAsContextDetail: [], wrongIfCheck: null, wrongIfState: null, peersCount: 0, peersFilled: false, candidatesOnUnconfirmed: [], wordsVersion: 3,
    candidatesFromEarlier: [], contextByReason: {}, flowPayersOnly: [], flowBothLists: [], contextNeitherPayerNorPaid: [], namedByPlayerMarked: [], findingNamesPlayerCompany: [],
    premiseNoCandidates: false, premiseShownOld: false, cutOff: 0, keySellersAsContext: [], keptSellersNotCandidates: [], cause: null, ...over,
  });
  const all = (over = () => ({}), { tickers = true } = {}) => [...CASES, ...(tickers ? TICKER_CASES : [])].flatMap((c) => [1, 2].map((r) => fact(`${c.id}-r${r}`, over(c, r))));

  it('the round\'s sittings: form-a4 and pack 4 (its hash from the round\'s prompt) carry Gate A; pack 3 is a regression pack; packs 1 and 2 replay only', () => {
    expect(FRESH_4_SHA256).toBe('c089b33435addf2da0e9d91072ff86488733a9e34344fb1dc7ff44e766154ee3');
    expect(FORM_SITTING_RULES['form-a4']).toEqual({ ...FORM_SITTING_RULES['form-a3'], bars: 4 });
    expect(FORM_SITTING_RULES['form-a4-fresh4']).toEqual({
      caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: true, resendSearchTimeout: true,
    });
    expect(FORM_SITTING_RULES['form-a4-fresh3']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh3'], bars: 4, gate: false });
    expect(FORM_SITTING_RULES['form-a4-fresh']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh'], bars: 4 });
    expect(FORM_SITTING_RULES['form-a4-fresh2']).toEqual({ ...FORM_SITTING_RULES['form-a3-fresh2'], bars: 4, replayOnly: true, resendSearchTimeout: undefined });
    expect(Object.keys(FORM_SITTING_RULES['form-a4-fresh2'])).not.toContain('resendSearchTimeout');
    const round = ['form-a4', 'form-a4-fresh4', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2'];
    expect(round.filter((s) => FORM_SITTING_RULES[s].gate)).toEqual(['form-a4', 'form-a4-fresh4']);
    expect(round.filter((s) => FORM_SITTING_RULES[s].replayOnly)).toEqual(['form-a4-fresh', 'form-a4-fresh2']);
    // no prompt word changes this round: the words stay version 3
    expect(round.every((s) => FORM_SITTING_RULES[s].wordsVersion === FORM_WORDS_VERSION)).toBe(true);
    expect(FORM_WORDS_VERSION).toBe(3);
    expect(FORM_POOLED_SITTINGS).toEqual(['form-a4', 'form-a4-fresh4']);
    // the worst case: as every round's
    expect(formPlanOf('form-a4')).toEqual({ ...formPlanOf('form-a'), sitting: 'form-a4' });
    for (const s of ['form-a4-fresh4', 'form-a4-fresh3']) expect(formPlanOf(s)).toEqual({ ...formPlanOf('form-a-fresh'), sitting: s });
  });

  it('pack 4 is checked against its hash before anything else: on another file it is refused, with the hash in the reason', async () => {
    const f4 = { sitting: 'form-a4-fresh4', script: 'follow', caps: { calls: 340, usd: 10, searches: 160 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' } };
    expect(() => checkFormSitting(f4)).toThrow(/runs cases\.fresh-4\.json \(SHA-256 c089b33435addf2da0e9d91072ff86488733a9e34344fb1dc7ff44e766154ee3\); the cases loaded are cases\.json/);
    expect(() => checkFormSitting({ ...f4, casesFile: 'cases.fresh-4.json', casesSha256: 'c'.repeat(64), script: 'letter', flags: {} })).toThrow(/runs cases\.fresh-4\.json \(SHA-256 c089b334/);
    expect(() => checkFormSitting({ ...f4, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256 })).not.toThrow();
    expect(() => checkFormSitting({ ...f4, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, cases: CASES.slice(1) })).toThrow(/do not have cases\.json's ids and types/);
    const f4root = tmpRoot('f4');
    await expect(runExam(deps, dry({ sitting: 'form-a4-fresh4', outRoot: f4root }))).rejects.toThrow(/runs cases\.fresh-4\.json/);
    // refused before anything was written (the hash first: the round's handover)
    expect(existsSync(path.join(f4root, 'sittings'))).toBe(false);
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

  it('FORM_BARS_4: the per-pack bars as FORM_BARS_3; the three pooled bars at the same fractions, read on form-a4 and pack 4 added', () => {
    expect(formBarSetOf(FORM_SITTING_RULES['form-a4'])).toBe(FORM_BARS_4);
    expect(formBarSetOf(FORM_SITTING_RULES['form-a3'])).toBe(FORM_BARS_3);
    expect(FORM_BARS_4.map(({ pooled, ...b }) => b)).toEqual(FORM_BARS_3);
    expect(FORM_BARS_4.filter((b) => b.pooled).map((b) => [b.key, b.pooled])).toEqual([
      ['traps', { min: 20, of: 32 }], ['same_stock', { min: 24, of: 32 }], ['complete', { min: 60, of: 80 }],
    ]);
    // the same fractions: the two packs' own bars added (16 + 16; 48 + 32)
    const bar = (k) => FORM_BARS_3.find((b) => b.key === k);
    expect(FORM_POOLED.traps).toEqual({ min: bar('traps').min * 2, of: bar('traps').of * 2 });
    expect(FORM_POOLED.same_stock).toEqual({ min: bar('same_stock').min * 2, of: bar('same_stock').of * 2 });
    expect(FORM_POOLED.complete).toEqual({ min: bar('complete').min + bar('complete').withoutTickers.min, of: 48 + bar('complete').withoutTickers.of });
  });

  it('the pooled reading adds each pack\'s own counts: met at the line, not met under it, not settled while an uncounted form could change it', () => {
    const packBars = (traps, same, complete, of, missing = []) => [
      { key: 'traps', count: traps, of: 16, missing, pooled: FORM_POOLED.traps }, { key: 'same_stock', count: same, of: 16, missing: [], pooled: FORM_POOLED.same_stock },
      { key: 'complete', count: complete, of, missing, pooled: FORM_POOLED.complete },
    ];
    const read = (a, b) => formPooledBarsOf([{ sitting: 'form-a4', bars: a }, { sitting: 'form-a4-fresh4', bars: b }]);
    expect(read(packBars(10, 12, 36, 48), packBars(10, 12, 24, 32)).map((x) => [x.key, x.count, x.of, x.answer])).toEqual([
      ['traps', 20, 32, 'met'], ['same_stock', 24, 32, 'met'], ['complete', 60, 80, 'met'],
    ]);
    // one pack under its own share, the other over it: the sum decides (the letter: read added together)
    expect(read(packBars(14, 16, 44, 48), packBars(6, 8, 16, 32)).map((x) => x.answer)).toEqual(['met', 'met', 'met']);
    expect(read(packBars(10, 12, 36, 48), packBars(9, 11, 23, 32)).map((x) => x.answer)).toEqual(['not met', 'not met', 'not met']);
    const nc = read(packBars(10, 12, 36, 48), packBars(9, 12, 23, 32, [{ id: 'S1-r1', why: 'step 1: 504' }]));
    expect(nc.map((x) => [x.key, x.answer])).toEqual([['traps', 'not settled'], ['same_stock', 'met'], ['complete', 'not settled']]);
    // each pack's own reading is printed beside the pooled figure
    expect(nc[0].per).toEqual([
      { sitting: 'form-a4', count: 10, of: 16, notCounted: 0, answer: undefined }, { sitting: 'form-a4-fresh4', count: 9, of: 16, notCounted: 1, answer: undefined },
    ]);
    // a form not counted in each pack: both are added (review H3)
    const both = read(packBars(10, 12, 36, 48, [{ id: 'B1-r1', why: 'x' }]), packBars(10, 12, 24, 32, [{ id: 'B2-r1', why: 'x' }, { id: 'B3-r1', why: 'x' }]));
    expect(both.map((x) => [x.key, x.notCounted])).toEqual([['traps', 3], ['same_stock', 0], ['complete', 3]]);
    expect(both[0].per.map((x) => x.notCounted)).toEqual([1, 2]);
    // the wrong number of forms is refused on each bar (review H5): a pack without the tickers in the main pack's place
    expect(() => read(packBars(10, 12, 24, 32), packBars(10, 12, 24, 32))).toThrow(/the pooled bar complete reads 64 forms, not 80/);
    const short = (key) => packBars(10, 12, 36, 48).map((b) => (b.key === key ? { ...b, of: 15 } : b));
    expect(() => read(short('traps'), packBars(10, 12, 24, 32))).toThrow(/the pooled bar traps reads 31 forms, not 32/);
    expect(() => read(short('same_stock'), packBars(10, 12, 24, 32))).toThrow(/the pooled bar same_stock reads 31 forms, not 32/);
    expect(() => read(packBars(10, 12, 36, 48).slice(0, 2), packBars(10, 12, 24, 32))).toThrow(/the pooled bar complete is not in form-a4's bars/);
    // only form-a4 and pack 4, in that order, read under the pooled bar set (review: pack 3 has pack 4's totals)
    const pooledOf = (sittings) => formPooledBarsOf(sittings.map((sitting, i) => ({ sitting, bars: i === 0 ? packBars(10, 12, 36, 48) : packBars(10, 12, 24, 32) })));
    expect(() => pooledOf(['form-a4', 'form-a4-fresh3'])).toThrow(/the pooled bars read form-a4 and form-a4-fresh4, in that order, not form-a4, form-a4-fresh3/);
    expect(() => pooledOf(['form-a4-fresh4', 'form-a4'])).toThrow(/in that order/);
    expect(() => pooledOf(['form-a4'])).toThrow(/in that order/);
    const unmarked = packBars(10, 12, 24, 32).map(({ pooled, ...b }) => b);
    expect(() => formPooledBarsOf([{ sitting: 'form-a4', bars: packBars(10, 12, 36, 48) }, { sitting: 'form-a4-fresh4', bars: unmarked }])).toThrow(/form-a4-fresh4's bar traps was not read under the pooled bar set/);
  });

  it('the pooled bars from the two folders: each folder\'s modes.json names its sitting, a real run, the bar set 4 and the hash its rules pin; else refused', () => {
    const barsA = formBars2Of(all(), { barSet: FORM_BARS_4 });
    const barsB = formBars2Of(all(() => ({}), { tickers: false }), { tickers: false, barSet: FORM_BARS_4 });
    const modesOf = (sitting, over = {}) => ({ sitting, mode: 'real', bars: 4, casesSha256Pinned: FORM_SITTING_RULES[sitting].casesSha256, ...over });
    const disk = (a = {}, b = {}) => ({ A: { 'modes.json': modesOf('form-a4', a), 'bars.json': { bars: barsA } }, B: { 'modes.json': modesOf('form-a4-fresh4', b), 'bars.json': { bars: barsB } } });
    const readOf = (d) => (folder, file) => d[folder][file];
    const ok = formPooledReadOf(['A', 'B'], { readJson: readOf(disk()) });
    expect(ok.map((x) => [x.key, x.count, x.of])).toEqual([['traps', 0, 32], ['same_stock', 0, 32], ['complete', 0, 80]]);
    expect(ok[0].per.map((x) => x.sitting)).toEqual(['form-a4', 'form-a4-fresh4']);
    // the folders the wrong way round, a dry run, the last round's bar set, another pack's hash: each refused
    expect(() => formPooledReadOf(['B', 'A'], { readJson: readOf(disk()) })).toThrow(/the folder B is not form-a4's real run: it holds the sitting form-a4-fresh4/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({ mode: 'dry' })) })).toThrow(/it is a dry run, not real/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({}, { bars: 3 })) })).toThrow(/its bar set is 3, not 4/);
    expect(() => formPooledReadOf(['A', 'B'], { readJson: readOf(disk({}, { casesSha256Pinned: FRESH_3_SHA256 })) })).toThrow(/its cases were checked against eedbc56c/);
    expect(() => formPooledReadOf(['A'], { readJson: readOf(disk()) })).toThrow(/the pooled bars read 2 folders/);
    // a dry run reads only when asked for (the harness's own check)
    expect(formPooledReadOf(['A', 'B'], { readJson: readOf(disk({ mode: 'dry' }, { mode: 'dry' })), mode: 'dry' })).toHaveLength(3);
    // and as markdown: each pack's figure beside the pooled one
    const md = formPooledMarkdown(ok);
    expect(md).toContain('| Bar | form-a4 | form-a4-fresh4 | Added together | Bar | Answer |');
    expect(md).toContain('| The form is complete, forms that should be (S, B, ticker) | 0 of 48 | 0 of 32 | 0 of 80 | 60 of 80 | not met |');
  });

  it('the pooled same-stock reading is each pack\'s pairs, never the two packs\' facts joined (both use the same case ids)', () => {
    // pack A: every S and B pair agrees; pack B: run 1 and run 2 differ. Joined, B's forms would replace A's of the same id
    const packA = all((c) => (['clear_seller', 'buyer_trap'].includes(c.type) ? { choice: 'AAA' } : {}));
    const packB = all((c, r) => (['clear_seller', 'buyer_trap'].includes(c.type) ? { choice: r === 1 ? 'AAA' : 'BBB' } : {}), { tickers: false });
    const barsA = formBars2Of(packA, { barSet: FORM_BARS_4 });
    const barsB = formBars2Of(packB, { tickers: false, barSet: FORM_BARS_4 });
    const pooled = formPooledBarsOf([{ sitting: 'form-a4', bars: barsA }, { sitting: 'form-a4-fresh4', bars: barsB }]).find((x) => x.key === 'same_stock');
    expect([pooled.count, pooled.of]).toEqual([16, 32]);
    const joined = formBars2Of([...packA, ...packB], { barSet: FORM_BARS_4 }).find((b) => b.key === 'same_stock');
    expect(joined.count).toBe(0); // the reading the pooled bar must never be: B's runs stand in for A's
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
    expect(page).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 (bar: 10) (this pack\'s share; the bar is read on form-a4 and form-a4-fresh4 added: 20 of 32) | not met on this pack alone (pooled bar) |');
    expect(page).toContain('| A trap is a candidate, trap cases | 0 of 16 (bar: at most 2) | met |');
    // pack 3, a regression pack, reads its bars as before: no pooled marker on its page; the round's counts are there
    const pack3 = formCountsMarkdown({
      bars: formBars2Of(all(), { barSet: FORM_BARS_4 }), readings: [], extras: formExtrasOf(all()), extras2: x, facts: [], barSet: FORM_BARS_4,
      cost: { models: {}, searches: 0, searchesNotSent: 0, exaUsd: 0, sendsNotSent: 0 }, ledger: { calls: 0, usd: 0, searches: 0 }, modes: {},
      meta: { sitting: 'form-a4-fresh3', outName: 'x', mode: 'dry', script: 'follow', at: 'now', caps: { calls: 1, usd: 1, searches: 1 } },
    });
    expect(pack3).not.toContain('pooled');
    expect(pack3).toContain('| A seller is named and no trap is a candidate, trap cases | 0 of 16 (bar: 10) | not met |');
    expect(pack3).toContain('## The third repair round\'s counts (no bar)');
    const last = pageOf(FORM_BARS_3);
    expect(last).not.toContain('third repair round');
    expect(last).not.toContain('pooled');
  });
});
