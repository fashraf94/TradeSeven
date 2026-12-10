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
const { runExam, checkFormSitting, checkOldSittingCases, formMarketOf, marketSnapshotFileOf } = await import('./run.mjs');
const { CASES, CASES_FILE, CASES_SHA256, casesFileOf } = await import('./definitions.mjs');
const { FORM_SITTINGS, FORM_SITTING_RULES, TICKER_CASES, FORM_ACTION_WORST, FORM_ATTEMPTS_MAX } = await import('./formDefinitions.mjs');
const { fakeFormModel, fakeMarketSnapshot, marketOfSnapshot, checkSnapshot, formKindOfSchema, formCaseOfText, snapshotCoverOf } = await import('./formSeams.mjs');
const { formBarsOf, formExtrasOf, causeOf, factCheckOf, formFactsOf } = await import('./formCounts.mjs');
const { formPlanOf } = await import('./formPlan.mjs');
const { investigationText, blindPacketOf, formLinesOf } = await import('./report.mjs');
const { buildMarketSnapshot, saveMarketSnapshot, closeDayBefore } = await import('./fetchMarketSnapshot.mjs');

const deps = { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags };
const quiet = () => {};
const tmpRoot = (tag) => mkdtempSync(path.join(os.tmpdir(), `e2-form-${tag}-`));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const dry = (over = {}) => ({ mode: 'dry', script: 'follow', outName: 'f', runs: [1], log: quiet, sitting: 'form-a', ...over });

describe('the sittings and their cases (ruling R1; section 3)', () => {
  it('two form sittings, each with its caps written here, its cases file and that file\'s hash', () => {
    expect(FORM_SITTINGS).toEqual(['form-a', 'form-a-fresh']);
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
  });
});

describe('a form sitting refuses before anything is written or sent', () => {
  const ok = { sitting: 'form-a', script: 'follow', caps: { calls: 450, usd: 12, searches: 200 }, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist' } };
  it.each([
    ['the form\'s switch off in the process', { flags: { SHARED_RESEARCH_FORM_MODE: 'off' } }, /needs the form's switch on/],
    ['the script letter', { script: 'letter' }, /runs the script follow/],
    ['a cap above the sitting\'s', { caps: { calls: 451, usd: 12, searches: 200 } }, /may only be lowered \(calls 451 over 450\)/],
    ['dollars above', { caps: { calls: 450, usd: 12.5, searches: 200 } }, /may only be lowered \(usd/],
    ['the fresh sitting on cases.json', { sitting: 'form-a-fresh', caps: { calls: 340, usd: 10, searches: 160 } }, /runs cases\.fresh-1\.json \(SHA-256 6ec5791e/],
  ])('%s', (_, over, re) => {
    expect(() => checkFormSitting({ ...ok, ...over })).toThrow(re);
  });
  it('the fresh pack with another hash is refused too; lower caps are taken', () => {
    expect(() => checkFormSitting({ ...ok, sitting: 'form-a-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json', casesSha256: '0'.repeat(64) })).toThrow(/runs cases\.fresh-1\.json/);
    expect(() => checkFormSitting({ ...ok, sitting: 'form-a-fresh', caps: { calls: 1, usd: 0.5, searches: 1 }, casesFile: 'cases.fresh-1.json', casesSha256: FORM_SITTING_RULES['form-a-fresh'].casesSha256 })).not.toThrow();
    expect(() => checkFormSitting({ ...ok, caps: { calls: 10, usd: 1, searches: 5 } })).not.toThrow();
  });
  it('the pinned hash may be of the text with LF line ends or of the raw bytes, never neither (review C7)', () => {
    const fresh = { ...ok, sitting: 'form-a-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json' };
    const pin = FORM_SITTING_RULES['form-a-fresh'].casesSha256;
    expect(() => checkFormSitting({ ...fresh, casesSha256: '1'.repeat(64), casesRawSha256: pin })).not.toThrow(); // a CRLF pack, the raw bytes pinned
    expect(() => checkFormSitting({ ...fresh, casesSha256: pin, casesRawSha256: '1'.repeat(64) })).not.toThrow(); // the LF text pinned
    expect(() => checkFormSitting({ ...fresh, casesSha256: '1'.repeat(64), casesRawSha256: '2'.repeat(64) })).toThrow(/runs cases\.fresh-1\.json/);
  });
  it('a pack with the right hash but not cases.json\'s ids and types is refused (the bars would not apply)', () => {
    const fresh = { ...ok, sitting: 'form-a-fresh', caps: { calls: 340, usd: 10, searches: 160 }, casesFile: 'cases.fresh-1.json', casesSha256: FORM_SITTING_RULES['form-a-fresh'].casesSha256 };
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
    await expect(runExam(deps, dry({ sitting: 'form-a-fresh', outRoot: root }))).rejects.toThrow(/runs cases\.fresh-1\.json/);
    expect(existsSync(path.join(root, 'sittings'))).toBe(false);
    expect(() => formMarketOf({ mode: 'real', outRoot: root, dir: root })).toThrow(/form-market-snapshot\.json, saved once before the first of them; it is not there; nothing sent/);
  });
});

describe('the driver on the route, with the dry run\'s fakes', () => {
  it('a sitting of seven cases: every form recorded; at most three searches a form; the research tickers open on the research list; the counts written', async () => {
    const root = tmpRoot('run');
    const before = process.env[PRACTICE_FIELD_FOUNDER_ENV];
    const out = await runExam(deps, dry({ outRoot: root, runs: [1, 2], caseIds: ['S1', 'S2', 'S5', 'S7', 'B1', 'B4', 'B8', 'U1', 'F3', 'T1', 'T6'] }));
    expect(process.env[PRACTICE_FIELD_FOUNDER_ENV]).toBe(before); // the founder list is put back after the open
    expect(out.guard.allowed).toBe(0);
    expect(out.records).toHaveLength(22);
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
    expect(byId['F3-r1']).toMatchObject({ premise: 'stale', premiseNoCandidates: true, namesStaleYear: true, cause: 'no candidate: the premise' });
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
    expect(modes).toMatchObject({ sitting: 'form-a', driver: 'form', SHARED_RESEARCH_FORM_MODE: 'allowlist', casesFile: 'cases.json', casesSha256: CASES_SHA256, researchListCases: ['T5', 'T6', 'T7', 'T8'] });
    expect(modes.marketSnapshot.sha256).toMatch(/^[0-9a-f]{64}$/);
    for (const f of ['counts.md', 'bars.json', 'facts.json', 'readings.json', 'quoted.json', 'form-market-snapshot.json']) expect(existsSync(path.join(out.dir, f)), f).toBe(true);
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md.indexOf('## Verdict')).toBeLessThan(md.indexOf('## The original readings'));
    expect(out.bars.find((b) => b.key === 'fact_link_date')).toMatchObject({ answer: 'met', defects: [] });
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
    const files = readdirSync(here).filter((f) => /^(form|fetch|cases\.tickers|vitest\.form)/.test(f)).sort();
    expect(files).toEqual(['cases.tickers.json', 'fetchMarketSnapshot.mjs', 'form.run.mjs', 'formCounts.mjs', 'formDefinitions.mjs', 'formExam.test.js', 'formHarness.mjs', 'formPlan.mjs', 'formReport.mjs', 'formSeams.mjs', 'vitest.form.config.mjs']);
  });
});
