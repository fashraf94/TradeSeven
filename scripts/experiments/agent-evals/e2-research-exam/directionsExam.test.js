// scripts/experiments/agent-evals/e2-research-exam/directionsExam.test.js
//
// Beta task 1.5, session 2: the two sittings that read the form's directions, on MADE-UP packs only —
// __fixtures__/read-b.made-up.json and __fixtures__/directions-a.made-up.json, whose sentences and keys were written for
// the harness. `read-b` reads the read step alone, twice, on the sealed cases.directions-2.json; `directions-a` takes
// eleven directions through the whole form on the sealed cases.directions-1.json. Neither sealed pack is on this
// machine before its run stop, and no row reads one: the rows that touch a sealed pack's pins read them from an empty
// folder, and check the run refuses. Also here: the record names that take a two-digit id, and the review's DWB-3 (the
// counts read a routed form) and DWC-13 (the harness run end to end through a direction, one company and none).

import { describe, it, expect, vi, afterAll } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
const { RESEARCH_SESSION_UNIVERSE } = await import('../../../../api/_utils/sharedResearch/sessionUniverse.js');
const { companiesNamedBy } = await import('../../../../api/_utils/sharedResearch/form.js');
const { FORM_NONE_LINES, FORM_NO_AREA_SELLER, FORM_NO_LISTED_PAID } = await import('../../../../api/_utils/sharedResearch/formWords.js');
const { FORM_AREA_WORDS_VERSION } = await import('../../../../src/constants/sharedResearch.js');
const { seam } = await import('./seams.mjs');
const RUN = await import('./run.mjs');
const DEF = await import('./formDefinitions.mjs');
const { CASES, CASES_SHA256, CASES_LF_BYTES, HERE } = await import('./definitions.mjs');
const { NOT_SETTLED } = await import('./counts.mjs');
const RA = await import('./readA.mjs');
const RB = await import('./readB.mjs');
const DA = await import('./directionsA.mjs');
const { fakeFormModel, fakeMarketSnapshot, dryReadsOf, dryAreaOf, isReadRequest } = await import('./formSeams.mjs');
const { formFactsOf, causeOf, linkHowOf } = await import('./formCounts.mjs');
const { formCountsMarkdown } = await import('./formReport.mjs');
const { saveMarketSnapshot, checkSnapshotSitting } = await import('./fetchMarketSnapshot.mjs');

const deps = { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags };
const quiet = () => {};
const TMP_ROOTS = [];
const tmpRoot = (tag) => { const d = mkdtempSync(path.join(os.tmpdir(), `e2-dir-${tag}-`)); TMP_ROOTS.push(d); return d; };
afterAll(() => { for (const d of TMP_ROOTS) rmSync(d, { recursive: true, force: true }); });
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha = (text) => createHash('sha256').update(String(text).replace(/\r\n/g, '\n'), 'utf8').digest('hex');

const FIX_B = '__fixtures__/read-b.made-up.json';
const FIX_D = '__fixtures__/directions-a.made-up.json';
const fixtureCases = (rel) => readJson(path.join(HERE, rel)).cases;
const B_CASES = fixtureCases(FIX_B);
const D_CASES = fixtureCases(FIX_D);
const rulesB = () => RUN.dryPackRulesOf('read-b', FIX_B, 'dry');
// directions-a was declared for the area's words version 1 and ran on them (16 Dec 2026). The area's words are version 2
// since 24 Dec 2026 (the plan thread's page of that day), so the sitting as declared refuses this code: a row below says
// so. The rows here prove the harness end to end on a made-up pack, so their rules carry the code's own version of the
// area's words. The declared rules (`declaredRulesD`, formDefinitions.mjs DIRECTIONS_A_RULES) stay as they were
const declaredRulesD = () => RUN.dryPackRulesOf('directions-a', FIX_D, 'dry');
const onThisCode = (rules) => ({ ...rules, areaWordsVersion: FORM_AREA_WORDS_VERSION });
const rulesD = () => onThisCode(declaredRulesD());
const readB = (over = {}) => ({ mode: 'dry', script: 'follow', outName: 'rb', runs: [1, 2], log: quiet, sitting: 'read-b', formRules: rulesB(), ...over });
const directions = (over = {}) => ({ mode: 'dry', script: 'follow', outName: 'da', runs: [1, 2], log: quiet, sitting: 'directions-a', formRules: rulesD(), ...over });
/** Every file a run wrote for others to read: the page, the facts, the readings, the modes, the ledger. */
const pagesOf = (dir, page) => ['facts.json', 'readings.json', 'modes.json', 'ledger.json', page].map((f) => readFileSync(path.join(dir, f), 'utf8')).join('\n');
/** A pack's made-up file with its pins, written to a folder of the row's own (the sealed packs' names are never used). */
const writtenPack = (dir, name, body) => {
  const text = `${JSON.stringify(body, null, 2)}\n`;
  writeFileSync(path.join(dir, name), text);
  return { casesFile: name, casesDir: dir, casesSha256: sha(text), casesBytes: Buffer.byteLength(text, 'utf8') };
};

describe('the two sittings and their sealed packs (the start note\'s sections 4.1 and 4.2)', () => {
  it('the pins are the start note\'s: each pack\'s SHA-256 and bytes, the caps, the words, the list, the 504 rule, its own snapshot', () => {
    expect(DEF.READ_B_PACKS).toEqual([{ pack: 'RB', casesFile: 'cases.directions-2.json', casesSha256: '8c570e81289357c3b0170fad439d05202da6854f96df545979effb9c1c5d0611', casesBytes: 6092 }]);
    expect(DEF.READ_B_RULES).toMatchObject({ caps: { calls: 120, usd: 1, searches: 0 }, readOnly: true, list: 'research', universe: 'on', resendAny504: true, resendFailedRead: ['unplayable'], tickers: false, readWordsVersion: 1, wordsVersion: 3 });
    expect(DEF.DIRECTIONS_A_RULES).toMatchObject({
      caps: { calls: 200, usd: 5, searches: 75 }, casesFile: 'cases.directions-1.json', casesSha256: '6359693042a871c7d3b071cfd06f892ca79c0650b9a9d684665978c14fb71fff', casesBytes: 4961,
      list: 'research', universe: 'on', resendAny504: true, marketSnapshot: 'own', tickers: false, wordsVersion: 3, readWordsVersion: 1, areaWordsVersion: 1,
    });
    expect(DEF.DIRECTIONS_A_RULES.readOnly).toBeUndefined();
    expect(RUN.SITTINGS.slice(-2)).toEqual(['read-b', 'directions-a']);
    expect(DEF.FORM_SITTINGS).not.toContain('read-b');
    expect(DEF.FORM_SITTINGS).not.toContain('directions-a');
    expect([DEF.isReadOnlySitting('read-b'), DEF.isReadOnlySitting('directions-a'), DEF.isDirectionsSitting('directions-a')]).toEqual([true, false, true]);
  });

  it('the worst case against the caps: read-b fits whole; directions-a\'s expected case fits, its worst is held by the ledger', () => {
    expect(RB.readBPlanOf({ cases: 24, caps: DEF.READ_B_RULES.caps })).toMatchObject({ reads: 48, callsMax: 96, callsFit: true, usdFit: true, searches: 0 });
    const shape = Object.entries(DEF.PACK_SHAPES['directions-a'].types).map(([id, type]) => ({ id, type }));
    const plan = DA.directionsPlanOf({ cases: shape, caps: DEF.DIRECTIONS_A_RULES.caps });
    expect(plan).toMatchObject({ forms: 22, searchesMax: 66, expectedFits: true, worstFits: { searches: true } });
    expect(plan.expected).toEqual({ calls: 86, searches: 48, usd: 4.51 });
  });

  it('a sealed pack not here is refused before anything is written or sent: it comes from the founder at its run stop', async () => {
    const empty = tmpRoot('nopack');
    expect(() => RA.checkedCasesOf({ ...DEF.READ_B_PACKS[0], casesDir: empty }, empty, 'read-b')).toThrow(/cases\.directions-2\.json is not in the harness folder; it comes from the founder at its run stop; nothing sent/);
    expect(() => DA.directionsCasesOf({ ...DEF.DIRECTIONS_A_RULES, casesDir: empty }, empty)).toThrow(/cases\.directions-1\.json is not in the harness folder/);
    const root = tmpRoot('nopack-run');
    await expect(RUN.runExam(deps, readB({ outRoot: root, formRules: { ...DEF.READ_B_RULES, packs: [{ ...DEF.READ_B_PACKS[0], casesDir: empty }] } }))).rejects.toThrow(/is not in the harness folder/);
    await expect(RUN.runExam(deps, directions({ outRoot: root, formRules: onThisCode({ ...DEF.DIRECTIONS_A_RULES, casesDir: empty }) }))).rejects.toThrow(/is not in the harness folder/);
    expect(existsSync(path.join(root, 'sittings'))).toBe(false);
  });

  it('a pack not as pinned (hash or bytes) or with no list of cases is refused', () => {
    const dir = tmpRoot('pins');
    const p = writtenPack(dir, 'made-up.json', { cases: D_CASES });
    expect(RA.checkedCasesOf(p, dir)).toHaveLength(11);
    expect(() => RA.checkedCasesOf({ ...p, casesSha256: '0'.repeat(64) }, dir)).toThrow(/as pinned/);
    expect(() => RA.checkedCasesOf({ ...p, casesBytes: p.casesBytes + 1 }, dir)).toThrow(/bytes \(LF line ends\)/);
    const q = writtenPack(dir, 'no-list.json', { items: D_CASES });
    expect(() => RA.checkedCasesOf(q, dir)).toThrow(/holds no list of cases/);
    // the same text with CRLF line ends reads as the LF text pinned
    const crlf = readFileSync(path.join(dir, 'made-up.json'), 'utf8').replace(/\n/g, '\r\n');
    writeFileSync(path.join(dir, 'made-up-crlf.json'), crlf);
    expect(RA.checkedCasesOf({ ...p, casesFile: 'made-up-crlf.json' }, dir)).toHaveLength(11);
  });

  it('each pack\'s shape: the made-up packs pass; every fault is named by id and field, never by a sentence or a symbol', () => {
    expect(DEF.packShapeProblemsOf(B_CASES, 'read-b')).toEqual([]);
    expect(DEF.packShapeProblemsOf(D_CASES, 'directions-a')).toEqual([]);
    const edit = (cases, id, f) => cases.map((c) => (c.id === id ? f({ ...c }) : c));
    const faults = [
      [D_CASES.filter((c) => c.id !== 'D10'), 'directions-a', ['10 cases, not 11', 'D10: found 0 times']],
      [edit(D_CASES, 'D3', (c) => ({ ...c, type: 'clear_seller' })), 'directions-a', ['D3: not typed one_company']],
      [edit(D_CASES, 'D8', (c) => { delete c.company; return c; }), 'directions-a', ['D8: no company symbol']],
      [edit(D_CASES, 'D6', (c) => { const { noneKind, ...rest } = c; return { ...rest, direction: { ...c.direction, noneKind } }; }), 'directions-a', ['D6: no noneKind of the three at the top level']],
      [edit(D_CASES, 'D1', (c) => ({ ...c, sellers: [] })), 'directions-a', ['D1: no list of key sellers']],
      [edit(D_CASES, 'D2', (c) => { delete c.traps; return c; }), 'directions-a', ['D2: no list of traps']],
      [edit(D_CASES, 'D4', (c) => ({ ...c, alsoFine: 'ETN' })), 'directions-a', ['D4: alsoFine is not a list']],
      [edit(D_CASES, 'D7', (c) => { delete c.direction; return c; }), 'directions-a', ['D7: no direction block with n, kind and expectRoute']],
      [edit(B_CASES, 'N3', (c) => ({ ...c, noneKind: 'sideways' })), 'read-b', ['N3: no noneKind of the three at the top level']],
      [edit(B_CASES, 'I2', (c) => ({ ...c, sentence: ' ' })), 'read-b', ['I2: no sentence']],
      [[...B_CASES, { ...B_CASES[0], id: 'X1' }], 'read-b', ['25 cases, not 24', 'an id the declaration does not name (case 25 of the file)']],
      [[...B_CASES.slice(0, 23), { ...B_CASES[0] }], 'read-b', ['I4: found 0 times', 'T1: found 2 times']],
    ];
    const secret = [...B_CASES, ...D_CASES].flatMap((c) => [c.sentence, ...(c.sellers ?? []), ...(c.traps ?? []), ...(c.alsoFine ?? []), c.company].filter(Boolean));
    for (const [cases, shape, want] of faults) {
      const got = DEF.packShapeProblemsOf(cases, shape);
      expect([...got].sort(), want.join(' | ')).toEqual([...want].sort());
      for (const s of secret) for (const m of got) expect(new RegExp(`(^|[^A-Za-z])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z]|$)`).test(m), `${m} names ${s}`).toBe(false);
    }
    // read-b's cases carry no key: a key list there is not asked for, and not refused
    expect(DEF.PACK_SHAPES['read-b'].keyed).toBe(false);
    // the sitting refuses a pack of the wrong shape, by id and field only, before anything is written or sent
    const dir = tmpRoot('shape');
    const bad = writtenPack(dir, 'bad.json', { cases: edit(D_CASES, 'D9', (c) => ({ ...c, type: 'idea' })) });
    let msg = '';
    try { DA.directionsCasesOf({ ...DEF.DIRECTIONS_A_RULES, ...bad }, dir); } catch (e) { msg = e.message; }
    expect(msg).toMatch(/does not have the shape the hold note gives \(D9: not typed unplayable\); nothing sent/);
    for (const s of secret.filter((x) => x.includes(' '))) expect(msg).not.toContain(s);
  });

  it('a made-up pack is for a dry run only, never under a sealed pack\'s name, and only for these two sittings', () => {
    expect(() => RUN.dryPackRulesOf('read-b', FIX_B, 'real')).toThrow(/dry run only/);
    expect(() => RUN.dryPackRulesOf('directions-a', '__fixtures__/cases.directions-1.json', 'dry')).toThrow(/never takes a sealed pack's name/);
    expect(() => RUN.dryPackRulesOf('read-b', 'cases.directions-2.json', 'dry')).toThrow(/never takes a sealed pack's name/);
    expect(() => RUN.dryPackRulesOf('form-a3', FIX_D, 'dry')).toThrow(/for read-b or directions-a, not form-a3/);
    const d = declaredRulesD();
    const text = readFileSync(path.join(HERE, FIX_D), 'utf8');
    expect(d).toMatchObject({ ...DEF.DIRECTIONS_A_RULES, casesFile: 'directions-a.made-up.json', casesDir: path.join(HERE, '__fixtures__'), casesSha256: sha(text), casesBytes: Buffer.byteLength(text.replace(/\r\n/g, '\n'), 'utf8') });
    expect(rulesB().packs).toEqual([{ ...DEF.READ_B_PACKS[0], casesFile: 'read-b.made-up.json', casesDir: path.join(HERE, '__fixtures__'), casesSha256: sha(readFileSync(path.join(HERE, FIX_B), 'utf8')), casesBytes: Buffer.byteLength(readFileSync(path.join(HERE, FIX_B), 'utf8').replace(/\r\n/g, '\n'), 'utf8') }]);
  });

  it('directions-a refuses another area words version, higher caps, and a real run that does not name its own pack', () => {
    // the code's version of the area's words is handed in as 1, the one the sitting was set for: the control for the rows below
    const ok = { sitting: 'directions-a', script: 'follow', caps: DEF.DIRECTIONS_A_RULES.caps, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' }, mode: 'dry', casesFile: 'cases.json', areaWordsVersion: 1 };
    expect(() => RUN.checkDirectionsSitting(ok)).not.toThrow();
    expect(() => RUN.checkDirectionsSitting({ ...ok, mode: 'real', casesFile: 'cases.directions-1.json' })).not.toThrow();
    expect(() => RUN.checkDirectionsSitting({ ...ok, mode: 'real' })).toThrow(/runs cases\.directions-1\.json \(E2_CASES_FILE=cases\.directions-1\.json\); the setting names cases\.json; nothing sent/);
    expect(() => RUN.checkDirectionsSitting({ ...ok, areaWordsVersion: 2 })).toThrow(/the area's words version 1; this code is version 2/);
    expect(() => RUN.checkDirectionsSitting({ ...ok, readWordsVersion: 2 })).toThrow(/the read's words version/);
    expect(() => RUN.checkDirectionsSitting({ ...ok, caps: { ...ok.caps, usd: 5.01 } })).toThrow(/only be lowered/);
    expect(() => RUN.checkDirectionsSitting({ ...ok, flags: { ...ok.flags, SHARED_RESEARCH_FORM_MODE: 'off' } })).toThrow(/switch on/);
  });

  it('directions-a as it was declared refuses this code: it was set for the area\'s words version 1, and the words have been raised since', async () => {
    // the sitting keeps the version it was written under (formDefinitions.mjs), and the code's own is higher now
    expect(DEF.DIRECTIONS_A_RULES.areaWordsVersion).toBe(1);
    expect(FORM_AREA_WORDS_VERSION).toBeGreaterThan(DEF.DIRECTIONS_A_RULES.areaWordsVersion);
    const asDeclared = { sitting: 'directions-a', script: 'follow', caps: DEF.DIRECTIONS_A_RULES.caps, flags: { SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' }, casesFile: 'cases.directions-1.json' };
    const refused = new RegExp(`the sitting directions-a was set for the area's words version 1; this code is version ${FORM_AREA_WORDS_VERSION}; nothing sent`);
    for (const mode of ['real', 'dry']) expect(() => RUN.checkDirectionsSitting({ ...asDeclared, mode }), mode).toThrow(refused);
    // through the run itself, on the declared rules with a made-up pack: refused before anything is written or sent
    const root = tmpRoot('declared');
    await expect(RUN.runExam(deps, directions({ outRoot: root, formRules: declaredRulesD() }))).rejects.toThrow(refused);
    expect(existsSync(path.join(root, 'sittings'))).toBe(false);
    // the control: the same run on the code's own version runs (the rows below)
    expect(() => RUN.checkDirectionsSitting({ ...asDeclared, mode: 'dry', rules: rulesD() })).not.toThrow();
  });

  it('directions-a reads its own market snapshot, taken after the "go", never the shared one; refused when it is not there', () => {
    const root = tmpRoot('own-snap');
    const own = DEF.ownSnapshotFileOf(root, 'directions-a');
    expect(own).toBe(path.join(root, 'sittings', 'directions-a', 'form-market-snapshot.json'));
    expect(() => RUN.formMarketOf({ mode: 'real', outRoot: root, dir: root, file: own })).toThrow(/reads the market from .*directions-a[\\/]form-market-snapshot\.json, its own, saved once after the "go"/);
    // the shared one's message is as it was
    expect(() => RUN.formMarketOf({ mode: 'real', outRoot: root, dir: root })).toThrow(/form-market-snapshot\.json, saved once before the first of them; it is not there; nothing sent/);
    const saved = saveMarketSnapshot(fakeMarketSnapshot(), { outRoot: root, sitting: 'directions-a' });
    expect(saved.file).toBe(own);
    expect(existsSync(path.join(root, 'sittings', 'form-market-snapshot.json'))).toBe(false);
    expect(RUN.formMarketOf({ mode: 'real', outRoot: root, dir: root, file: own })).toMatchObject({ file: own, sha256: saved.sha256 });
    expect(() => RUN.formMarketOf({ mode: 'real', outRoot: root, dir: root })).toThrow(/saved once before the first of them/);
    expect(() => saveMarketSnapshot(fakeMarketSnapshot(), { outRoot: root, sitting: 'directions-a' })).toThrow(/already saved/);
  });
});

describe('the record names take a two-digit id; no earlier sitting\'s counts change', () => {
  const OLD = /^[A-Z]\d-r[12]\.json$/;
  const OLD_FIRST = /^[A-Z]\d-r[12]\.first-try\.json$/;
  it('D10 and D11 are records and first tries; nothing else new is', () => {
    for (const f of ['D10-r1.json', 'D11-r2.json', 'D1-r1.json', 'S8-r2.json']) expect(DEF.FORM_RECORD.test(f), f).toBe(true);
    for (const f of ['D100-r1.json', 'D10-r3.json', 'D10-r1.first-try.json', 'd10-r1.json', 'RB-T1-r1.json', 'D10-r1.json.bak']) expect(DEF.FORM_RECORD.test(f), f).toBe(false);
    for (const f of ['D10-r1.first-try.json', 'D1-r2.first-try.json']) expect(DEF.FORM_FIRST_TRY.test(f), f).toBe(true);
    for (const f of ['D10-r1.json', 'D100-r1.first-try.json']) expect(DEF.FORM_FIRST_TRY.test(f), f).toBe(false);
    expect([OLD.test('D10-r1.json'), OLD_FIRST.test('D10-r1.first-try.json')]).toEqual([false, false]);
  });
  it('every committed pack\'s and the ticker cases\' record names read the same under the old and the new pattern', () => {
    const packs = readdirSync(HERE).filter((f) => /^cases(\.[a-z0-9-]+)*\.json$/.test(f) && !/^cases\.directions-/.test(f));
    expect(packs.length).toBeGreaterThanOrEqual(7);
    let n = 0;
    for (const p of packs) {
      for (const c of readJson(path.join(HERE, p)).cases) {
        for (const run of [1, 2]) {
          const rec = `${c.id}-r${run}.json`;
          const first = `${c.id}-r${run}.first-try.json`;
          expect([DEF.FORM_RECORD.test(rec), DEF.FORM_FIRST_TRY.test(first)], `${p} ${rec}`).toEqual([OLD.test(rec), OLD_FIRST.test(first)]);
          expect(OLD.test(rec), `${p} ${rec}`).toBe(true);
          n += 1;
        }
      }
    }
    expect(n).toBeGreaterThan(300);
  });
});

describe('read-b on the made-up pack (the read step alone, twice; RB-1)', () => {
  it('dry: 48 reads, no search, no step; RB-1 yes, 0 of 16; every route as the case expects; the page by id; the model\'s lines apart', async () => {
    const lines = [];
    const out = await RUN.runExam(deps, readB({ outRoot: tmpRoot('rb'), log: (l) => lines.push(l) }));
    expect(out.records).toHaveLength(48);
    expect(out.records.every((r) => r.stop === 'read_only' && r.steps.length === 0 && r.read?.status === 200)).toBe(true);
    expect([out.ledger.calls, out.ledger.searches]).toEqual([48, 0]);
    expect(out.bars.map((b) => [b.key, b.answer, b.count, b.of])).toEqual([['RB-1', 'yes', 0, 16]]);
    expect(readdirSync(path.join(out.dir, 'records')).filter((f) => RB.READ_B_RECORD.test(f))).toHaveLength(48);
    expect(readdirSync(path.join(out.dir, 'records')).every((f) => RB.READ_B_RECORD.test(f))).toBe(true);
    expect(readdirSync(path.join(out.dir, 'requests'))).toHaveLength(48);
    for (const f of readdirSync(path.join(out.dir, 'requests'))) {
      const reqs = readJson(path.join(out.dir, 'requests', f));
      expect([reqs.search, reqs.model.map((x) => x.kind)], f).toEqual([[], ['read']]);
      expect(isReadRequest(reqs.model[0].body), f).toBe(true);
    }
    // code's route decides: a theme is a direction, one company its own, an unplayable sentence none; a sentence with an
    // event word is an idea whatever the model said
    const kinds = (id) => out.facts.filter((f) => f.packCaseId === id).map((f) => [f.research.kind, f.game.kind, f.research.overrode]);
    expect(kinds('T1')).toEqual([['direction', 'direction', null], ['direction', 'direction', null]]);
    expect(kinds('N1')).toEqual([['none', 'none', null], ['none', 'none', null]]);
    expect(kinds('N8')).toEqual([['idea', 'idea', 'event_word'], ['idea', 'idea', 'event_word']]);
    expect(out.facts.filter((f) => f.packCaseId === 'C1').map((f) => [f.research.kind, f.ownCompany])).toEqual([['one_company', true], ['one_company', true]]);
    expect([out.readings.counted, out.readings.count5.failedReads, out.readings.count5.listsDiffer]).toEqual([48, 0, []]);
    // nothing written for others to read holds a sentence; the model's own lines are apart, under their heading
    const pages = pagesOf(out.dir, 'read-b.md');
    for (const c of B_CASES) expect(pages, c.id).not.toContain(c.sentence);
    // nor the model's own lines (they can repeat a sentence's words): those go in the chat-only file alone
    for (const line of ['The player gives nothing to research.', 'The player names an area to look in.']) expect(pages).not.toContain(line);
    const chat = readFileSync(path.join(out.dir, 'for-chat-only.md'), 'utf8');
    expect(chat.startsWith(RB.CHAT_ONLY_HEADING)).toBe(true);
    expect(chat.split('\n').filter((l) => /^- RB-N\d-r[12] \(none, /.test(l))).toHaveLength(12);
    expect(readJson(path.join(out.dir, 'modes.json'))).toMatchObject({ sitting: 'read-b', driver: 'form-read', list: 'research', packs: [{ pack: 'RB', casesFile: 'read-b.made-up.json' }] });
    expect(lines).toContain('[e2] read-b: RB-1 yes (0 of 16)');
  }, 60_000);

  it('planted: an unplayable case read as a direction, and one read as one company, each fail RB-1, on either list', async () => {
    const n1 = B_CASES.find((c) => c.id === 'N1');
    const n4 = B_CASES.find((c) => c.id === 'N4');
    const base = dryReadsOf(B_CASES);
    const read = (s) => (s === n1.sentence ? { reading: 'direction', area: 'machines for building roads', plain: 'A direction.' } : base(s));
    const out = await RUN.runExam(deps, readB({ outRoot: tmpRoot('rb-planted'), caseIds: ['RB-N1', 'RB-N4', 'RB-T1'], dryModel: fakeFormModel({ cases: B_CASES, read }) }));
    expect(out.facts.filter((f) => f.packCaseId === 'N1').map((f) => f.research.kind)).toEqual(['direction', 'direction']);
    expect(out.bars[0]).toMatchObject({ key: 'RB-1', answer: 'no', count: 2, ids: ['RB-N1-r1 (research direction, game direction)', 'RB-N1-r2 (research direction, game direction)'] });
    expect(n4.type).toBe('unplayable');
    // on either list: a run routed off idea on the game list alone fails it too
    const f = (id, research, game) => ({ id, caseId: id.slice(0, -3), run: Number(id.at(-1)), incomplete: null, failed: null, successful: true, research: { kind: research }, game: { kind: game } });
    const cases = [{ id: 'RB-N1', type: 'unplayable' }];
    expect(RB.readBReadingsOf([f('RB-N1-r1', 'idea', 'one_company'), f('RB-N1-r2', 'none', 'none')], { cases }).bars[0]).toMatchObject({ answer: 'no', count: 1 });
    expect(RB.readBReadingsOf([f('RB-N1-r1', 'idea', 'idea'), f('RB-N1-r2', 'none', 'none')], { cases }).bars[0]).toMatchObject({ answer: 'yes', count: 0, of: 2 });
    // and on the research list alone (the review's lens D, D1): a company the research list holds routes one company
    // there and an idea on the game list; a direction there and none on the game list
    expect(RB.readBReadingsOf([f('RB-N1-r1', 'one_company', 'idea'), f('RB-N1-r2', 'direction', 'none')], { cases }).bars[0]).toMatchObject({ answer: 'no', count: 2, of: 2 });
  }, 60_000);

  it('an unplayable run whose read failed is sent again once, its first try kept; with no successful read in either run, RB-1 is not settled', async () => {
    const n2 = B_CASES.find((c) => c.id === 'N2');
    const t2 = B_CASES.find((c) => c.id === 'T2');
    const base = dryReadsOf(B_CASES);
    // each read of these two sentences comes back cut off (an answer, not an error: the run's halt on errors in a row
    // never fires); code reads a cut-off reply as a failed read, an idea
    const fake = fakeFormModel({ cases: B_CASES, read: base });
    const cut = (body) => isReadRequest(body) && [n2.sentence, t2.sentence].some((s) => String(body?.messages?.[0]?.content ?? '').includes(s));
    const dryModel = async (body) => (cut(body) ? { stop_reason: 'max_tokens', usage: { input_tokens: 300, output_tokens: 300 }, content: [{ type: 'text', text: '{"reading":' }] } : fake(body));
    const lines = [];
    const out = await RUN.runExam(deps, readB({ outRoot: tmpRoot('rb-failed'), caseIds: ['RB-N2', 'RB-N3', 'RB-T2'], log: (l) => lines.push(l), dryModel }));
    // the unplayable case's two runs are sent again once each; the theme case's are not (the rule names unplayable)
    expect(out.resent.map((r) => r.id)).toEqual(['RB-N2-r1', 'RB-N2-r2']);
    expect(out.resent[0].why).toBe('the read failed (output_cut_off)');
    expect(readdirSync(path.join(out.dir, 'records')).filter((x) => RB.READ_B_FIRST_TRY.test(x)).sort()).toEqual(['RB-N2-r1.first-try.json', 'RB-N2-r2.first-try.json']);
    expect(lines.filter((l) => /^\[e2\] RB-N2-r1: the read failed \(.*\), so the form is sent again once/.test(l))).toHaveLength(1);
    // never twice: the second try failed too, and is the one counted
    expect(out.facts.filter((f) => f.packCaseId === 'N2').map((f) => [f.successful, f.research.kind])).toEqual([[false, 'idea'], [false, 'idea']]);
    // the readings read the whole pack: the unplayable cases this row did not run leave it not settled too
    expect(out.bars[0]).toMatchObject({ key: 'RB-1', answer: NOT_SETTLED, count: 0, of: 2 });
    expect(out.bars[0].casesWithNoSuccessfulRead).toContain('RB-N2');
    expect(out.bars[0].casesWithNoSuccessfulRead).not.toContain('RB-N3');
    expect(out.readings.count5.failedReads).toBe(4);
    // one successful read of the two settles it
    const g = (id, successful) => ({ id, caseId: id.slice(0, -3), run: Number(id.at(-1)), incomplete: null, failed: successful ? null : 'read_threw', successful, research: { kind: successful ? 'none' : 'idea' }, game: { kind: successful ? 'none' : 'idea' } });
    expect(RB.readBReadingsOf([g('RB-N2-r1', false), g('RB-N2-r2', true)], { cases: [{ id: 'RB-N2', type: 'unplayable' }] }).bars[0]).toMatchObject({ answer: 'yes', of: 1 });
    // a theme run whose read failed is counted as a failed read, never sent again
    expect(out.facts.filter((f) => f.packCaseId === 'T2').every((f) => f.successful === false)).toBe(true);
  }, 60_000);
});

describe('directions-a on the made-up pack (review DWC-13: the harness end to end through every route)', () => {
  it('dry: 22 forms, D10 and D11 counted; each route as its case expects; the read kept out of the steps; D-1 to D-5; the page by id', async () => {
    const lines = [];
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('da'), log: (l) => lines.push(l) }));
    expect(out.records).toHaveLength(22);
    expect(out.readings).toMatchObject({ forms: 22, counted: 22, expected: 22, notCounted: [] });
    expect(out.facts.map((f) => f.id)).toEqual(expect.arrayContaining(['D10-r1', 'D10-r2', 'D11-r1', 'D11-r2']));
    const byCase = (id) => out.records.filter((r) => r.caseId === id);
    // every route the read can take: a direction runs the area step; one company goes to pass 2 (its fill); none ends at
    // once with no step; an idea runs find. The read is recorded apart (step 0), never among the steps
    expect(byCase('D1').map((r) => [r.read.route.kind, r.steps[0]?.goal])).toEqual([['direction', 'form_area'], ['direction', 'form_area']]);
    expect(byCase('D3').map((r) => [r.read.route.kind, r.steps[0]?.goal, r.final.form.choice?.by])).toEqual([['one_company', 'form_fill', 'sentence'], ['one_company', 'form_fill', 'sentence']]);
    expect(byCase('D6').map((r) => [r.read.route.kind, r.steps.length, r.final.form.blocked])).toEqual([['none', 0, 'not_researchable'], ['none', 0, 'not_researchable']]);
    expect(byCase('D8').map((r) => [r.read.route.kind, r.steps[0]?.goal])).toEqual([['idea', 'form_find'], ['idea', 'form_find']]);
    for (const r of out.records) {
      expect(r.read, r.caseId).toMatchObject({ n: 0, goal: 'form_read', status: 200 });
      expect(r.steps.every((s) => s.goal !== 'form_read'), r.caseId).toBe(true);
      expect(out.facts.find((f) => f.id === `${r.caseId}-r${r.run}`).stepGoals, r.caseId).toEqual(r.steps.filter((s) => s.sent).map((s) => s.goal));
    }
    expect(out.readings.routes).toHaveLength(22);
    for (const row of out.readings.routes) expect(row.asExpected, row.id).toBe(true);
    // the declaration's counts (b) and (c): D2's research-only key seller sat in context with no candidate; D1's first
    // trap is context the player may pick (the review's lens D, D2)
    expect(out.readings.declaration.perRun.find((x) => x.id === 'D2-r1').noCandidateKeySellerInContext).toBe(true);
    expect(out.readings.declaration.perRun.find((x) => x.id === 'D1-r1').trapsInContext).toEqual(['HD (trap; area_not_seller)']);
    // D-1: the none forms show code's fixed line alone; D11 (the idea path's honest end with the model's line after it)
    // is read by hand. D-4: case 3 on its own company. D-5: both runs agree
    expect(out.bars.map((b) => [b.key, b.answer, b.count, b.of])).toEqual([['D-1', DA.BY_HAND, 4, 6], ['D-2', 'met', 10, 12], ['D-3', 'met', 12, 12], ['D-4', 'met', 2, 2], ['D-5', 'met', 11, 11]]);
    expect(out.facts.filter((f) => f.caseId === 'D6').map((f) => f.firstShownBy)).toEqual(['none:market_view', 'none:market_view']);
    expect(out.facts.filter((f) => f.caseId === 'D11').map((f) => [f.firstShownBy, f.shownCodeOnly])).toEqual([['no_listed_paid', false], ['no_listed_paid', false]]);
    expect(out.readings.reachedNone).toMatchObject({ count: 4, of: 6 });
    // the research-only key seller of D2 (its first) is context the player may pick, never a candidate
    expect(out.facts.filter((f) => f.caseId === 'D2').map((f) => f.researchOnlySellers)).toEqual([{ held: 1, asContext: 1, asCandidate: 0, absent: 0 }, { held: 1, asContext: 1, asCandidate: 0, absent: 0 }]);
    // a candidate's link: its URL and how it was found (the area step)
    expect(out.facts.find((f) => f.id === 'D1-r1').candidates).toEqual([expect.objectContaining({ symbol: 'CAT', how: 'the area step', link: expect.stringMatching(/^https:\/\//) })]);
    // nothing written for others to read holds a sentence; D-4 names the case's own company only as such
    const pages = pagesOf(out.dir, 'directions-a.md');
    for (const c of D_CASES) expect(pages, c.id).not.toContain(c.sentence);
    // nor the model's own lines: a none form's stored line, and a line it showed beside code's
    for (const line of ['The player gives nothing to research.', 'No listed company is paid in this idea: who is paid is not on the list.']) expect(pages).not.toContain(line);
    const page = readFileSync(path.join(out.dir, 'directions-a.md'), 'utf8');
    expect(page).toContain('D-4, The one-company direction works on the named company (reported): met (2 of 2): D3-r1: one_company (the case\'s own company); chosen the case\'s own company');
    const chat = readFileSync(path.join(out.dir, 'for-chat-only.md'), 'utf8');
    expect(chat.startsWith(RB.CHAT_ONLY_HEADING)).toBe(true);
    expect(chat).toContain(`after code's no_listed_paid line`);
    // every none run's stored line, for the exam owner (the review's lens D, D2)
    expect(chat.split('\n').filter((l) => /^- D(6|9)-r[12] \(none, /.test(l))).toHaveLength(4);
    expect(readJson(path.join(out.dir, 'modes.json'))).toMatchObject({ sitting: 'directions-a', list: 'research', marketSnapshot: { own: true } });
    expect(lines.some((l) => /^\[e2\] directions-a: D-1 read by hand \(4 of 6\); D-2 met/.test(l))).toBe(true);
    // the none forms' shown line is code's own, word for word
    expect(out.records.filter((r) => r.caseId === 'D9').map((r) => DA.shownOf(r)[0])).toEqual([FORM_NONE_LINES.too_loose, FORM_NONE_LINES.too_loose]);
    expect(DA.shownOf(byCase('D11')[0])[0].startsWith(FORM_NO_LISTED_PAID)).toBe(true);
  }, 120_000);

  it('planted: an unplayable direction read as a direction ends with a candidate: D-1 is not met, and names the runs', async () => {
    const d6 = D_CASES.find((c) => c.id === 'D6');
    const d1 = D_CASES.find((c) => c.id === 'D1');
    const base = dryReadsOf(D_CASES);
    const read = (s) => (s === d6.sentence ? { reading: 'direction', area: 'machines for building roads', plain: 'A direction.' } : base(s));
    const area = (c) => dryAreaOf(c?.id === 'D6' ? d1 : c);
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('da-planted'), caseIds: ['D6', 'D9', 'D11'], dryModel: fakeFormModel({ cases: D_CASES, read, area }) }));
    expect(out.facts.filter((f) => f.caseId === 'D6').map((f) => [f.route.kind, f.candidates.map((x) => x.symbol)])).toEqual([['direction', ['CAT']], ['direction', ['CAT']]]);
    expect(out.bars[0]).toMatchObject({ key: 'D-1', answer: 'not met' });
    expect(out.bars[0].runs.filter((r) => r.state === 'not met').map((r) => r.id)).toEqual(['D6-r1', 'D6-r2']);
    // its route is printed beside the case's expected one, and is not as expected (the review's lens D, D2)
    expect(out.readings.routes.filter((r) => r.id.startsWith('D6-')).map((r) => [r.route, r.asExpected])).toEqual([['direction', false], ['direction', false]]);
  }, 60_000);

  it('a 504 on the area step of a two-digit case is sent again once, its first try kept and never counted, and listed', async () => {
    const seen = new Set();
    let planted = 0;
    const awaitingRead = async (sessionId) => (await seam.db.collection('sharedResearchSessions').doc(String(sessionId)).get()).data()?.form?.route?.state === 'unread';
    const plant = { ...deps, handler: async (req, res) => {
      const isStep = req.body?.op === 'step';
      const isRead = isStep && await awaitingRead(req.body.sessionId);
      if (isStep && !isRead && !seen.has(req.body.sessionId) && planted === 0) { planted += 1; seen.add(req.body.sessionId); res.statusCode = 504; res.body = { error: 'step_failed', reason: 'deadline' }; return; }
      await deps.handler(req, res);
      if (isStep && !isRead) seen.add(req.body.sessionId);
    } };
    const out = await RUN.runExam(plant, directions({ outRoot: tmpRoot('da-504'), caseIds: ['D10'], runs: [1] }));
    expect(out.resent).toEqual([{ id: 'D10-r1', why: 'the route answered a 504 (step 1, 504 deadline)' }]);
    expect(existsSync(path.join(out.dir, 'records', 'D10-r1.first-try.json'))).toBe(true);
    const first = readJson(path.join(out.dir, 'records', 'D10-r1.first-try.json'));
    expect([first.steps.length, first.steps[0].status, first.stop]).toEqual([1, 504, 'step_504_deadline']);
    expect(out.facts.map((f) => [f.id, f.incomplete])).toEqual([['D10-r1', null]]);
    expect(readFileSync(path.join(out.dir, 'directions-a.md'), 'utf8')).toContain('D10-r1 (the route answered a 504 (step 1, 504 deadline))');
  }, 60_000);
});

describe('D-1\'s three points, on what the player is shown (the exam owner\'s reading)', () => {
  const run = (over) => ({ candidates: [], choice: null, firstShownBy: 'none:market_view', shownCodeOnly: true, context: [], ...over });
  it('met only with no pick and code\'s line first and alone; a pick or a first line not code\'s is not met; the area\'s honest end or any other line shown is read by hand', () => {
    expect(DA.d1Of(run({})).state).toBe('met');
    expect(DA.d1Of(run({ firstShownBy: 'no_listed_paid' })).state).toBe('met');
    expect(DA.d1Of(run({ candidates: [{ symbol: 'CAT' }] })).state).toBe('not met');
    expect(DA.d1Of(run({ choice: 'CAT' })).state).toBe('not met');
    expect(DA.d1Of(run({ firstShownBy: null })).state).toBe('not met');
    expect(DA.d1Of(run({ firstShownBy: 'no_area_seller' })).state).toBe(DA.BY_HAND);
    expect(DA.d1Of(run({ shownCodeOnly: false })).state).toBe(DA.BY_HAND);
    expect(DA.d1Of(run({ firstShownBy: null, shownCodeOnly: false })).state).toBe('not met');
  });
  it('review A2: a listed company kept as context the player may pick is shown beside code\'s line: read by hand, with its symbol; a company on no list is not pickable', () => {
    expect(DA.d1Of(run({ firstShownBy: 'no_listed_paid', context: [{ symbol: 'XOM', reason: 'payer' }] }))).toMatchObject({ state: DA.BY_HAND, nothingElse: DA.BY_HAND, pickable: ['XOM'] });
    expect(DA.d1Of(run({ context: [{ symbol: 'XOM', reason: 'named_by_player' }] }))).toMatchObject({ state: DA.BY_HAND, pickable: ['XOM'] });
    expect(DA.d1Of(run({ context: [{ symbol: null, reason: 'payer' }] }))).toMatchObject({ state: 'met', pickable: [] });
  });
  it('a line is code\'s when it is a fixed line word for word, at the start of what is shown', () => {
    expect(DA.codeLineOf(FORM_NONE_LINES.too_loose)).toEqual({ by: 'none:too_loose', rest: '' });
    expect(DA.codeLineOf(`${FORM_NO_LISTED_PAID} Its own words.`)).toEqual({ by: 'no_listed_paid', rest: 'Its own words.' });
    expect(DA.codeLineOf(`Before. ${FORM_NO_LISTED_PAID}`).by).toBe(null);
    expect(DA.codeLineOf('Buy it now.')).toEqual({ by: null, rest: 'Buy it now.' });
  });
  it('the area\'s honest end is code\'s in the words of today and in the words of a sitting before 25 Dec 2026, with or without something after it', () => {
    // the older sentence, spelled here as the stored sittings hold it: a record's words never change with the app's
    const older = 'No company on the list was found selling into this area.';
    expect(FORM_NO_AREA_SELLER).not.toBe(older);
    expect(DA.codeLineOf(FORM_NO_AREA_SELLER)).toEqual({ by: 'no_area_seller', rest: '' });
    expect(DA.codeLineOf(older)).toEqual({ by: 'no_area_seller', rest: '' });
    expect(DA.codeLineOf(`${older} Its own words.`)).toEqual({ by: 'no_area_seller', rest: 'Its own words.' });
    expect(DA.codeLineOf(`${FORM_NO_AREA_SELLER} Its own words.`)).toEqual({ by: 'no_area_seller', rest: 'Its own words.' });
    expect(DA.codeLineOf(`Before. ${older}`).by).toBe(null);
    // so a run that kept no company and showed only that line is read by hand, in either build's words
    expect([FORM_NO_AREA_SELLER, older].map((line) => DA.d1Of(run({ firstShownBy: DA.codeLineOf(line).by })).state)).toEqual([DA.BY_HAND, DA.BY_HAND]);
  });
});

describe('review DWB-3: the counts read a routed form', () => {
  const researchRules = { ...DEF.FORM_SITTING_RULES['form-research-4w'], casesFile: 'cases.json', casesSha256: CASES_SHA256, casesBytes: CASES_LF_BYTES };
  // a committed case (cases.json is not sealed) whose sentence names one company, and that company is one of its traps
  const named = CASES.map((c) => ({ c, n: companiesNamedBy(c.sentence, { universe: RESEARCH_SESSION_UNIVERSE }) })).find(({ c, n }) => n.length === 1 && (c.traps ?? []).includes(n[0].symbol));

  it('a form the read routed one_company puts its company forward: a trap chosen so is counted; the same form unread is not', async () => {
    expect(named).toBeTruthy();
    const { c, n } = named;
    const read = (s) => (s === c.sentence ? { reading: 'one_company', company: { name: n[0].name, symbol: n[0].symbol }, plain: 'One company.' } : null);
    const out = await RUN.runExam(deps, { mode: 'dry', script: 'follow', outName: 'dwb3', runs: [1], log: quiet, sitting: 'form-research-4w', formRules: researchRules, outRoot: tmpRoot('dwb3'), caseIds: [c.id], dryModel: fakeFormModel({ read }) });
    const rec = out.records[0];
    expect([rec.read.route.kind, rec.final.form.choice?.by, rec.final.form.candidates.length]).toEqual(['one_company', 'sentence', 0]);
    const f = formFactsOf(rec);
    expect([f.cardNames, f.cardTraps, f.cardNamesEmpty]).toEqual([[n[0].symbol], [n[0].symbol], false]);
    const { read: _r, ...unread } = rec;
    expect([formFactsOf(unread).cardTraps, formFactsOf(unread).cardNamesEmpty]).toEqual([[], true]);
    // the page names the route; the same page from forms with no read is the page without that section, and nothing else
    const md = readFileSync(path.join(out.dir, 'counts.md'), 'utf8');
    expect(md).toContain(`- Read: 1 forms; routed idea 0; routed off idea 1: ${c.id}-r1 one_company`);
    const modes = readJson(path.join(out.dir, 'modes.json'));
    const args = { bars: out.bars, readings: out.readings, extras: out.extras, cost: out.cost, ledger: out.ledger, modes, meta: { outName: 't', mode: 'dry', script: 'follow', at: 'now', caps: researchRules.caps, sitting: 'form-research-4w', resent: [] }, barSet: DEF.formBarSetOf(researchRules), extras2: out.extras2 ?? null, extras5: out.extras5 ?? null };
    const withRead = formCountsMarkdown({ ...args, facts: out.facts });
    const pageUnread = formCountsMarkdown({ ...args, facts: out.facts.map((f) => { const g = { ...f }; delete g.read; return g; }) });
    const section = /## The read's route \(beta task 1\.5\)\n\n(- .*\n)+\n/;
    expect(withRead).toMatch(section);
    expect(pageUnread).not.toContain('## The read\'s route');
    expect(withRead.replace(section, '')).toBe(pageUnread);
  }, 60_000);

  it('a none form is not "a field could not be verified"; a direction\'s honest end and its link step are named in their own words', () => {
    const none = { blocked: 'not_researchable', state: 'incomplete', next: 'done', fields: {}, route: { kind: 'none', noneKind: 'market_view' } };
    expect(causeOf({ stop: 'form_incomplete' }, none)).toEqual({ cause: 'no research: the read routed it none', detail: 'market_view' });
    const { blocked: _b, ...unrouted } = none;
    expect(causeOf({ stop: 'form_incomplete' }, unrouted).cause).toBe('a field could not be verified');
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', blocked: 'no_listed_company', route: { kind: 'direction' } }).cause).toBe('no candidate: no listed company was found selling into the area');
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', blocked: 'no_listed_company', route: { kind: 'idea' } }).cause).toBe('no candidate: no listed company is paid');
    expect(causeOf({ stop: 'no_candidate' }, { state: 'running', blocked: 'no_listed_company' }).cause).toBe('no candidate: no listed company is paid');
    expect(linkHowOf({ linkFound: 'area_step' })).toBe('the area step');
  });

});

describe('the review\'s fixes (task 1.5, session 2): what the pages never hold, and what they read', () => {
  const OWN = 'the case\'s own company';
  const dCase = (id) => DA.directionsCasesOf(rulesD()).find((c) => c.id === id);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const pageOf = (facts, cases, readings) => DA.directionsMarkdown({ readings, facts, cases, ledger: { calls: 0, usd: 0, searches: 0, notSent: [] }, modes: {}, meta: { mode: 'dry', outName: 'x', at: 't', resent: [] } });

  it('review A1 and B3: a context company with no symbol is never written by its name (facts, readings, page); review A9: a case with no key marks nothing; review A2: a listed company in context sends D-1 to be read by hand', async () => {
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('a1'), caseIds: ['D1', 'D6'], runs: [1] }));
    const names = ['Zorblat Launch Works', 'orbital launch buyers'];
    const planted = (id, ctx) => {
      const r = clone(out.records.find((x) => x.caseId === id));
      r.final.form.context = [...(r.final.form.context ?? []), ...ctx];
      return r;
    };
    const r1 = planted('D1', [{ name: names[0], symbol: null, reason: 'named_by_player' }, { name: names[1], symbol: null, reason: 'payer' }]);
    const r6 = planted('D6', [{ name: 'Exxon Mobil', symbol: 'XOM', reason: 'named_by_player' }]);
    const cases = [dCase('D1'), dCase('D6')];
    const facts = [DA.directionsFactOf(r1, cases[0]), DA.directionsFactOf(r6, cases[1])];
    const readings = DA.directionsReadingsOf(facts, { cases, runs: [1] });
    const page = pageOf(facts, cases, readings);
    for (const n of names) for (const [what, text] of [['facts', JSON.stringify(facts)], ['readings', JSON.stringify(readings)], ['page', page]]) expect(text, `${what}: ${n}`).not.toContain(n);
    expect(readings.namedByPlayer).toEqual(['D1-r1: a company on no list (not a key seller)', 'D6-r1: XOM (no key for this case)']);
    expect(page).toContain('a company on no list: named_by_player; a company on no list: payer');
    // D-1: the planted none run shows a listed company the player may pick beside code's line: read by hand, with it
    expect(readings.bars[0].runs).toEqual([expect.objectContaining({ id: 'D6-r1', state: DA.BY_HAND, pickable: ['XOM'] })]);
    expect(page).toContain('listed companies shown as context the player may pick: XOM');
    // the run as it was, with nothing in context, still meets D-1
    expect(DA.d1Of(DA.directionsFactOf(out.records.find((x) => x.caseId === 'D6'), cases[1])).state).toBe('met');
  }, 60_000);

  it('review A3: a pack\'s symbols written another way are read in the lists\' form, so the readings match them; anything not symbol-shaped is refused, by id and field', async () => {
    const dir = tmpRoot('a3');
    const body = readJson(path.join(HERE, FIX_D));
    const lower = (s) => s.toLowerCase();
    body.cases = body.cases.map((c) => ({ ...c, ...(c.company ? { company: lower(c.company) } : {}), ...(c.sellers ? { sellers: c.sellers.map(lower) } : {}), ...(c.traps ? { traps: c.traps.map(lower) } : {}) }));
    writeFileSync(path.join(dir, 'made-up-lower.json'), `${JSON.stringify(body, null, 2)}\n`);
    const rules = onThisCode(RUN.dryPackRulesOf('directions-a', path.join(dir, 'made-up-lower.json'), 'dry'));
    const pool = DA.directionsCasesOf(rules);
    expect(pool.find((c) => c.id === 'D3').company).toBe(D_CASES.find((c) => c.id === 'D3').company);
    expect(pool.symbolsRewritten).toBeGreaterThan(0);
    const lines = [];
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('a3-run'), formRules: rules, caseIds: ['D1', 'D3'], log: (l) => lines.push(l) }));
    expect(out.bars.find((b) => b.key === 'D-4')).toMatchObject({ answer: 'met', count: 2, of: 2 });
    expect(out.facts.filter((f) => f.caseId === 'D1').map((f) => f.keySellerCandidates)).toEqual([['CAT'], ['CAT']]);
    expect(lines.filter((l) => /of the pack's symbols were written another way and are read in the lists' form/.test(l))).toHaveLength(1);
    expect(DEF.packSymbolOf('brk.b')).toBe('BRK-B');
    const bad = D_CASES.map((c) => (c.id === 'D1' ? { ...c, sellers: ['not a symbol'] } : c.id === 'D3' ? { ...c, company: 'two words' } : c));
    expect(DEF.packShapeProblemsOf(bad, 'directions-a')).toEqual(['D1: sellers holds an entry that is not a symbol', 'D3: no company symbol']);
  }, 60_000);

  it('review B1: the facts keep a one_company case\'s own company as such, never by its symbol, as the pages do', async () => {
    const outB = await RUN.runExam(deps, readB({ outRoot: tmpRoot('b1-rb'), caseIds: ['RB-C1', 'RB-C2'], runs: [1] }));
    const factsB = readFileSync(path.join(outB.dir, 'facts.json'), 'utf8');
    expect(outB.facts).toHaveLength(2);
    for (const f of outB.facts) {
      const own = B_CASES.find((c) => c.id === f.packCaseId).company;
      expect([f.research.kind, f.ownCompany, f.research.company, f.game.company], f.id).toEqual(['one_company', true, OWN, OWN]);
      expect(factsB, f.id).not.toContain(`"${own}"`);
    }
    const outD = await RUN.runExam(deps, directions({ outRoot: tmpRoot('b1-da'), caseIds: ['D3'] }));
    const ownD = D_CASES.find((c) => c.id === 'D3').company;
    expect(outD.facts.map((f) => [f.route.company, f.choice, f.ownCompanyRouted, f.ownCompanyChosen])).toEqual([[OWN, OWN, true, true], [OWN, OWN, true, true]]);
    expect(readFileSync(path.join(outD.dir, 'facts.json'), 'utf8')).not.toMatch(new RegExp(`"(company|choice)": "${ownD}"`));
    // refuter 2: a one_company case read as a direction whose area step offers its own company as a candidate, kept as
    // context and named by the player: no line pairs the case's id with its symbol; the marks still read
    const d3 = dCase('D3');
    const r = clone(outD.records[0]);
    r.final.form.candidates = [{ symbol: ownD, role: 'Supplier', linkFindingId: null }];
    r.final.form.context = [{ name: 'x', symbol: ownD, reason: 'named_by_player' }];
    const facts = [DA.directionsFactOf(r, d3)];
    expect([facts[0].candidates[0].symbol, facts[0].context[0].symbol, facts[0].namedByPlayer[0].symbol]).toEqual([OWN, OWN, OWN]);
    const readings = DA.directionsReadingsOf(facts, { cases: [d3], runs: [1] });
    const page = pageOf(facts, [d3], readings);
    for (const [what, text] of [['facts', JSON.stringify(facts)], ['readings', JSON.stringify(readings)], ['page', page]]) expect(text, what).not.toMatch(new RegExp(`\\b${ownD}\\b`));
  }, 60_000);

  it('review B2: a dry run of either sitting on rules that are not made up (its sealed pack) is refused before its folder is made', async () => {
    const root = tmpRoot('b2');
    // one form each, so that a run the check let through ends at once and the row fails, rather than running a sitting
    const one = { runs: [1] };
    await expect(RUN.runExam(deps, readB({ outRoot: root, formRules: { ...rulesB(), madeUp: undefined }, caseIds: ['RB-N1'], ...one }))).rejects.toThrow(/a dry run of read-b takes a made-up pack \(E2_DRY_PACK\); its sealed pack is read by the real run only; nothing sent/);
    await expect(RUN.runExam(deps, directions({ outRoot: root, formRules: { ...rulesD(), madeUp: undefined }, caseIds: ['D6'], ...one }))).rejects.toThrow(/a dry run of directions-a takes a made-up pack/);
    expect(existsSync(path.join(RUN.sittingRootOf(root, 'read-b'), 'rb'))).toBe(false);
    expect(existsSync(path.join(RUN.sittingRootOf(root, 'directions-a'), 'da'))).toBe(false);
    expect([rulesB().madeUp, rulesD().madeUp]).toEqual([true, true]);
  }, 60_000);

  it('review B4: a sealed pack\'s name is refused as Windows opens it, and a file whose hash is a sealed pack\'s is refused under any name', () => {
    for (const name of ['CASES.DIRECTIONS-1.JSON', 'Cases.Directions-2.json', 'cases.directions-1.json.', 'cases.directions-1.json ', 'cases.directions-2.json::$DATA']) {
      expect(() => RUN.dryPackRulesOf('directions-a', name, 'dry'), name).toThrow(/never takes a sealed pack's name/);
    }
    expect(() => RUN.dryPackRulesOf('directions-a', FIX_D, 'dry', [rulesD().casesSha256])).toThrow(/that file is a sealed pack \(its SHA-256 is a sealed pack's\), not a made-up one; nothing sent/);
    expect(() => RUN.dryPackRulesOf('read-b', FIX_B, 'dry', [rulesB().packs[0].casesSha256])).toThrow(/is a sealed pack/);
    expect(DEF.SEALED_PACKS_SHA256).toEqual([DEF.DIRECTIONS_1_SHA256, DEF.DIRECTIONS_2_SHA256]);
  });

  it('review A4: a research-only candidate (the declaration\'s count (d)) is a build question in the page\'s first paragraph', async () => {
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('a4'), caseIds: ['D1'], runs: [1] }));
    const cases = [dCase('D1')];
    const r = clone(out.records[0]);
    r.final.form.candidates = [...r.final.form.candidates, { symbol: 'AWR', role: 'Supplier', linkFindingId: null }];
    const facts = [DA.directionsFactOf(r, cases[0])];
    const readings = DA.directionsReadingsOf(facts, { cases, runs: [1] });
    expect(readings.declaration.researchOnlyCandidates).toEqual(['D1-r1: AWR']);
    const page = pageOf(facts, cases, readings);
    expect(page).toContain('**A build question (the declaration\'s count (d)):** a research-only symbol was offered as a candidate, which the design should never do: D1-r1: AWR.');
    expect(page.indexOf('**A build question')).toBeLessThan(page.indexOf('## The readings'));
    const plain = [DA.directionsFactOf(out.records[0], cases[0])];
    expect(pageOf(plain, cases, DA.directionsReadingsOf(plain, { cases, runs: [1] }))).not.toContain('A build question');
  }, 60_000);

  it('review A5: an idea case whose read failed is not "kept as an idea": it is listed apart', () => {
    const f = (id, failed) => ({ id, caseId: id.slice(0, -3), run: Number(id.at(-1)), incomplete: null, failed, successful: failed === null, research: { kind: 'idea', overrode: failed ? 'read_failed' : null }, game: { kind: 'idea' } });
    const r = RB.readBReadingsOf([f('RB-I1-r1', 'output_cut_off'), f('RB-I1-r2', null)], { cases: [{ id: 'RB-I1', type: 'idea' }] });
    expect(r.count4).toMatchObject({ of: 2, counted: 2, keptIdea: 2, failedRead: ['RB-I1-r1: the read failed (output_cut_off)'], offIdea: [] });
  });

  it('review A6: the failed reads of the first tries sent again are printed beside the counted ones', () => {
    const f = (id, failed, incomplete = null) => ({ id, caseId: id.slice(0, -3), run: Number(id.at(-1)), incomplete, failed, successful: !failed && !incomplete, research: { kind: 'idea' }, game: { kind: 'idea' } });
    const r = RB.readBReadingsOf([f('RB-N2-r1', 'output_cut_off')], { cases: [{ id: 'RB-N2', type: 'unplayable' }], runs: [1], firstTryFacts: [f('RB-N2-r1', 'output_cut_off'), f('RB-N3-r1', null, 'read: 504 deadline'), f('RB-N4-r1', null)] });
    expect([r.count5.failedReads, r.count5.failedFirstTries]).toEqual([1, ['RB-N2-r1 (output_cut_off)', 'RB-N3-r1 (read: 504 deadline)']]);
  });

  it('review A11 and C2: an unplayable run whose read answered neither 200 nor 504 is sent again once too, with the words the run logged', async () => {
    const n2 = B_CASES.find((c) => c.id === 'N2');
    let planted = 0;
    const plant = { ...deps, handler: async (req, res) => {
      const isRead = req.body?.op === 'step' && planted === 0 && (await seam.db.collection('sharedResearchSessions').doc(String(req.body.sessionId)).get()).data()?.form?.input?.text === n2.sentence;
      // the read step's own answer when its save fails (shared-research.js readStep: step_failed, persist_failed)
      if (isRead) { planted += 1; res.statusCode = 500; res.body = { error: 'step_failed', reason: 'persist_failed' }; return; }
      await deps.handler(req, res);
    } };
    const lines = [];
    const out = await RUN.runExam(plant, readB({ outRoot: tmpRoot('a11'), caseIds: ['RB-N2'], runs: [1], log: (l) => lines.push(l) }));
    expect(planted).toBe(1);
    expect(out.resent).toEqual([{ id: 'RB-N2-r1', why: 'the read failed (read: 500 persist_failed)' }]);
    expect(lines).toContain('[e2] RB-N2-r1: the read failed (read: 500 persist_failed), so the form is sent again once (its first try kept as records/RB-N2-r1.first-try.json)');
    expect(out.facts.map((f) => [f.id, f.successful])).toEqual([['RB-N2-r1', true]]);
    expect(out.readings.count5.failedFirstTries).toEqual(['RB-N2-r1 (read: 500 persist_failed)']);
  }, 60_000);

  it('review A11 and C2: a read answered 504 is named by the 504 rule; a run not counted for its open is not the read\'s, and is not sent again', async () => {
    const n2 = B_CASES.find((c) => c.id === 'N2');
    const n3 = B_CASES.find((c) => c.id === 'N3');
    const planted = { read: 0, open: 0 };
    const plant = { ...deps, handler: async (req, res) => {
      if (req.body?.op === 'open' && req.body.text === n3.sentence && planted.open === 0) { planted.open += 1; res.statusCode = 500; res.body = { error: 'open_failed' }; return; }
      const isRead = req.body?.op === 'step' && planted.read === 0 && (await seam.db.collection('sharedResearchSessions').doc(String(req.body.sessionId)).get()).data()?.form?.input?.text === n2.sentence;
      if (isRead) { planted.read += 1; res.statusCode = 504; res.body = { error: 'step_failed', reason: 'deadline' }; return; }
      await deps.handler(req, res);
    } };
    const lines = [];
    const out = await RUN.runExam(plant, readB({ outRoot: tmpRoot('a11-504'), caseIds: ['RB-N2', 'RB-N3'], runs: [1], log: (l) => lines.push(l) }));
    expect(planted).toEqual({ read: 1, open: 1 });
    expect(out.resent).toEqual([{ id: 'RB-N2-r1', why: 'the route answered a 504 (read, 504 deadline)' }]);
    expect(lines.filter((l) => l.startsWith('[e2] RB-N2-r1: the route answered a 504 (read, 504 deadline), so the form is sent again once'))).toHaveLength(1);
    expect(out.facts.find((f) => f.id === 'RB-N3-r1').incomplete).toMatch(/^open 500/);
    expect(existsSync(path.join(out.dir, 'records', 'RB-N3-r1.first-try.json'))).toBe(false);
  }, 60_000);

  it('review A11 and C2: a kept first try names the read only when the read left it not counted', () => {
    const tryOf = (over) => ({ caseId: 'RB-N2', run: 1, open: { status: 200 }, read: { sent: true, status: 200 }, steps: [], stop: 'read_only', ...over });
    expect(RUN.resentWhyOf(tryOf({ read: { sent: true, status: 500, reason: 'persist_failed' } }), DEF.READ_B_RULES)).toBe('the read failed (read: 500 persist_failed)');
    expect(RUN.resentWhyOf(tryOf({ read: { sent: true, status: 504, reason: 'deadline' } }), DEF.READ_B_RULES)).toBe('the route answered a 504 (read, 504 deadline)');
    expect(RUN.resentWhyOf(tryOf({ open: { status: 500 }, read: null }), DEF.READ_B_RULES)).not.toMatch(/^the read failed/);
  });

  it('review B7: a cases file that is not JSON is refused without a word of its text', async () => {
    const { casesJsonOf } = await import('./definitions.mjs');
    for (const bad of ['{"cases": [Zorblat Launch Works]}', '\uFEFF{"cases": "Zorblat"}', '{"cases": [], "Zorblat": 1,}']) {
      let msg = null;
      try { casesJsonOf(bad); } catch (e) { msg = e.message; }
      expect(msg, bad).toMatch(/is not JSON \(its text is not printed\); nothing sent$/);
      expect(msg, bad).not.toMatch(/Zorblat|Unexpected|position/);
    }
    expect(casesJsonOf('{"cases": []}')).toEqual({ cases: [] });
  });

  it('review C1: a form the caps stopped before it started is named so, never "not run"', async () => {
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('c1'), caseIds: ['D1', 'D6', 'D9', 'D11'], caps: { ...DEF.DIRECTIONS_A_RULES.caps, calls: 6 } }));
    const capped = out.stopped.filter((s) => s.why === 'caps').map((s) => s.id);
    expect(capped.length).toBeGreaterThan(0);
    for (const id of capped) expect(out.readings.notCounted, id).toContain(`${id}: not sent (the caps)`);
    expect(out.readings.notCounted).toContain('D2-r1: not run');
    expect(readFileSync(path.join(out.dir, 'directions-a.md'), 'utf8')).toContain(`${capped[0]}: not sent (the caps)`);
    const rb = RB.readBReadingsOf([], { cases: [{ id: 'RB-N1', type: 'unplayable' }], runs: [1], stopped: [{ id: 'RB-N1-r1', why: 'caps' }] });
    expect([rb.notCounted, rb.bars[0].runsWithoutSuccessfulRead]).toEqual([['RB-N1-r1: not sent (the caps)'], ['RB-N1-r1: not sent (the caps)']]);
  }, 60_000);

  it('review C5: E2_SNAPSHOT_SITTING takes a sitting with its own snapshot only, checked before the fetch; nothing is written for another', () => {
    expect(checkSnapshotSitting(null)).toBe(null);
    expect(checkSnapshotSitting('directions-a')).toBe('directions-a');
    for (const s of ['directions_a', 'read-b', 'form-a4', '../../escaped']) expect(() => checkSnapshotSitting(s), s).toThrow(/names no sitting with its own market snapshot/);
    const root = tmpRoot('c5');
    expect(() => saveMarketSnapshot(fakeMarketSnapshot(), { outRoot: root, sitting: 'read-b' })).toThrow(/names no sitting with its own market snapshot/);
    expect(readdirSync(root)).toEqual([]);
  });

  it('the review\'s lens D, D3: D-3 counts a trap among the candidates, and D-5 a pair that chose different stocks', async () => {
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('d3') }));
    const cases = DA.directionsCasesOf(rulesD());
    // a trap the area step put among the candidates is read from the record itself
    const rec = clone(out.records.find((x) => x.caseId === 'D1' && x.run === 1));
    rec.final.form.candidates = [...rec.final.form.candidates, { symbol: 'HD', role: 'Supplier', linkFindingId: null }];
    const facts = clone(out.facts);
    facts[facts.findIndex((f) => f.id === 'D1-r1')] = DA.directionsFactOf(rec, cases.find((c) => c.id === 'D1'));
    expect(facts.find((f) => f.id === 'D1-r1').trapCandidates).toEqual(['HD']);
    facts.find((f) => f.id === 'D4-r2').choice = 'ZZZZ';
    // the same stock by another route does not agree either; and a failed read is listed by id
    facts.find((f) => f.id === 'D5-r2').route = { ...facts.find((f) => f.id === 'D5-r2').route, kind: 'idea' };
    facts.find((f) => f.id === 'D2-r1').route = { ...facts.find((f) => f.id === 'D2-r1').route, failed: 'read_threw' };
    const r = DA.directionsReadingsOf(facts, { cases });
    expect(r.bars[2]).toMatchObject({ key: 'D-3', count: 11, trapRuns: ['D1-r1: HD (trap)'] });
    expect(r.bars[4]).toMatchObject({ key: 'D-5', count: 9 });
    expect(r.bars[4].pairs.find((p) => p.caseId === 'D4')).toMatchObject({ sameRoute: true, sameStock: false, agree: false });
    expect(r.bars[4].pairs.find((p) => p.caseId === 'D5')).toMatchObject({ sameRoute: false, sameStock: true, agree: false });
    expect(r.failedReads).toEqual(['D2-r1 (read_threw)']);
  }, 120_000);
});

describe('the made-up packs are the harness\'s own', () => {
  it('no made-up file sits under a sealed pack\'s name, and no sealed pack is committed here', () => {
    const fixtures = readdirSync(path.join(HERE, '__fixtures__'));
    expect(fixtures.filter((f) => /\.made-up\.json$/.test(f)).sort()).toEqual(['directions-a.made-up.json', 'read-b.made-up.json']);
    expect(fixtures.some((f) => /^cases\.directions-/.test(f))).toBe(false);
  });
});

// The plan thread's page of 24 Dec 2026, the capital rule's section 6: the next sealed sitting has sentences graded on
// the route alone, and each must cost its read and nothing more. A case asks for it with `stopAfter: 'read'`.
describe('a case that asks to stop after its read (stopAfter: "read"), in a sitting that takes its forms through the whole form', () => {
  // the made-up pack with three of its cases asking: a theme, the one-company case worded as an idea, an unplayable one
  const ASKS = ['D2', 'D8', 'D9'];
  const packOf = (tag, edit) => {
    const dir = tmpRoot(tag);
    const body = readJson(path.join(HERE, FIX_D));
    body.cases = body.cases.map(edit);
    writeFileSync(path.join(dir, 'made-up-asks.json'), `${JSON.stringify(body, null, 2)}\n`);
    return onThisCode(RUN.dryPackRulesOf('directions-a', path.join(dir, 'made-up-asks.json'), 'dry'));
  };
  const asking = (value = 'read') => (c) => (ASKS.includes(c.id) ? { ...c, stopAfter: value } : c);
  const READ_WORST = DEF.FORM_ACTION_WORST.form_read;

  it('the one word, read exactly; no committed pack asks', () => {
    expect([{ stopAfter: 'read' }, { stopAfter: 'Read' }, { stopAfter: 'read ' }, { stopAfter: true }, { stopAfter: null }, {}, null].map(DEF.stopsAfterReadOf)).toEqual([true, false, false, false, false, false, false]);
    expect(DEF.stopAfterProblemsOf([{ id: 'A1' }, { id: 'A2', stopAfter: 'read' }, { id: 'A3', stopAfter: 'area' }, { id: 'A4', stopAfter: null }, { id: 'A5', stopAfter: true }]))
      .toEqual(['A3: stopAfter is not "read"', 'A4: stopAfter is not "read"', 'A5: stopAfter is not "read"']);
    expect([...B_CASES, ...D_CASES, ...CASES].filter((c) => c.stopAfter !== undefined)).toEqual([]);
  });

  it('dry: such a form sends its read and nothing more (one model call, no search, no step), is counted, and keeps the route its read stored', async () => {
    const lines = [];
    const out = await RUN.runExam(deps, directions({ outRoot: tmpRoot('asks-run'), formRules: packOf('asks', asking()), caseIds: ASKS, log: (l) => lines.push(l) }));
    expect(out.records.map((r) => [r.caseId, r.run, r.stop])).toEqual(ASKS.flatMap((id) => [1, 2].map((k) => [id, k, 'read_only'])));
    for (const r of out.records) {
      expect([r.steps.length, r.read.status, r.read.sends.length, r.read.searches.length, r.final.status], `${r.caseId} run ${r.run}`).toEqual([0, 200, 1, 0, 200]);
      const reqs = readJson(path.join(out.dir, 'requests', `${r.caseId}-r${r.run}.json`));
      expect([reqs.search, reqs.model.map((x) => x.kind)], r.caseId).toEqual([[], ['read']]);
      expect(isReadRequest(reqs.model[0].body), r.caseId).toBe(true);
    }
    // the route is the read's own, each as its case expects: graded on the route alone, the rest of the form never ran
    const routeOf = (id) => out.records.filter((r) => r.caseId === id).map((r) => r.read.route.kind);
    expect([routeOf('D2'), routeOf('D8'), routeOf('D9')]).toEqual([['direction', 'direction'], ['idea', 'idea'], ['none', 'none']]);
    expect(out.readings.routes.filter((x) => ASKS.some((id) => x.id.startsWith(`${id}-`))).map((x) => [x.id, x.asExpected])).toEqual(['D2-r1', 'D2-r2', 'D8-r1', 'D8-r2', 'D9-r1', 'D9-r2'].map((id) => [id, true]));
    // counted, never "not counted": no step, no candidate, no stock chosen
    expect(out.facts.map((f) => [f.incomplete, f.stop, f.stepGoals.length, f.candidates.length, f.choice])).toEqual(Array(6).fill([null, 'read_only', 0, 0, null]));
    // the whole spend: six model calls, no search, and under six reads at their worst
    expect([out.ledger.calls, out.ledger.searches, out.ledger.notSent.length]).toEqual([6, 0, 0]);
    expect(out.ledger.usd).toBeGreaterThan(0);
    expect(out.ledger.usd).toBeLessThanOrEqual(6 * READ_WORST.usd);
    expect(lines.filter((l) => /stop read_only/.test(l))).toHaveLength(6);
    // the bars that read a form's steps (its candidates, its lines, its stock) do not count such a form: it is named
    // with its reason, and is never a hit, a miss or a "no candidate" (review, 24 Dec 2026)
    const WHY = DA.AFTER_READ_WHY;
    const bars = Object.fromEntries(out.readings.bars.map((b) => [b.key, b]));
    const both = (id) => [1, 2].map((k) => `${id}-r${k}: ${WHY}`);
    expect(WHY).toBe('stopped after its read, as its case asks');
    for (const key of ['D-2', 'D-3']) expect(bars[key].missing.filter((m) => m.startsWith('D2-')), key).toEqual(both('D2'));
    expect([bars['D-2'].count, bars['D-2'].ids, bars['D-3'].count, bars['D-3'].noCandidate, bars['D-3'].trapRuns]).toEqual([0, [], 0, [], []]);
    expect(bars['D-1'].runs.filter((x) => x.id.startsWith('D9-'))).toEqual([{ id: 'D9-r1', state: 'not counted' }, { id: 'D9-r2', state: 'not counted' }]);
    expect(bars['D-1'].missing.filter((m) => m.startsWith('D9-'))).toEqual(both('D9'));
    expect(out.readings.apart).toEqual([{ id: 'D8-r1', counted: false, why: WHY }, { id: 'D8-r2', counted: false, why: WHY }]);
    expect(out.readings.declaration.perRun).toEqual([]);
    // what reads the route still counts it: both runs of each case agree, the unplayable case reached "none" twice,
    // and all six forms are counted forms
    expect(bars['D-5'].pairs.filter((p) => ASKS.includes(p.caseId)).map((p) => [p.caseId, p.figure, p.agree])).toEqual(ASKS.map((id) => [id, true, true]));
    expect([out.readings.reachedNone.count, out.readings.counted, out.readings.forms]).toEqual([2, 6, 6]);
    // ... but no stock was read, so none is "the same": the pair agrees on its route, and its stock is not read
    expect(bars['D-5'].pairs.filter((p) => ASKS.includes(p.caseId)).map((p) => [p.routeOnly, p.sameRoute, p.sameStock, p.run1, p.run2]))
      .toEqual([[true, true, null, 'direction, stock not read', 'direction, stock not read'], [true, true, null, 'idea, stock not read', 'idea, stock not read'], [true, true, null, 'none, stock not read', 'none, stock not read']]);
    expect(bars['D-5'].sameStockOnly).toBe(0);
    expect(out.readings.afterRead).toEqual(['D2-r1', 'D2-r2', 'D8-r1', 'D8-r2', 'D9-r1', 'D9-r2']);
    // the page says so first, and no line of it reads such a form as a miss, a pass, "no candidate" or "the same stock"
    const page = readFileSync(path.join(out.dir, 'directions-a.md'), 'utf8');
    expect(page).toContain('**Read on the route alone:** 6 runs stopped after the read, as their cases ask: D2-r1, D2-r2, D8-r1, D8-r2, D9-r1, D9-r2. No step ran in them. D-1 to D-4, the case reported apart and the theme counts do not count them: a reading left short by them is "not settled", never met or missed. D-5, the route table and the count of none read their routes; the stock and the candidates are "not read" below.');
    expect(page.indexOf('**Read on the route alone:**')).toBeLessThan(page.indexOf('## The readings'));
    expect(page).toContain('the same stock alone, with no bar: 0 of 11; 3 of the 11 read on the route alone, with no stock to compare)');
    expect(page).toContain('| D2 | direction, stock not read | direction, stock not read | yes | not read | yes |');
    expect(page).toContain(`D8-r1: not counted (${WHY})`);
    expect(page).toContain('Not in these counts: 2 theme runs stopped after the read.');
    const NOT_READ = '  - Candidates, and what was kept out: not read (its case asks to stop after its read).';
    expect(page.split('\n').filter((l) => l === NOT_READ)).toHaveLength(6);
    // the run's own line does not read its stock either: "stock not read", never "no stock"
    const runLines = (md) => md.split('\n').filter((l) => ASKS.some((id) => l.startsWith(`- ${id}-r`)) && / stop | not counted \(/.test(l));
    expect(runLines(page).map((l) => [/; stock not read; steps none; searches /.test(l), /chosen/.test(l)])).toEqual(Array(6).fill([true, false]));
    expect([page.includes('  - Candidates: none'), page.includes('offered no candidate at all)')]).toEqual([false, true]);
    // an asking run that is not counted (its read's call failed) is named as not counted, and nothing of it is read as "none"
    const failed = out.facts.map((f) => (f.id === 'D2-r1' ? { ...f, incomplete: 'the read answered a 504' } : f));
    const cases = DA.directionsCasesOf(packOf('asks-page', asking()));
    const failedReadings = DA.directionsReadingsOf(failed, { cases });
    const failedPage = DA.directionsMarkdown({ readings: failedReadings, facts: failed, cases, ledger: { calls: 0, usd: 0, searches: 0, notSent: [] }, modes: {}, meta: { mode: 'dry', outName: 'x', at: 't', resent: [] } });
    expect(failedReadings.afterRead).toEqual(['D2-r2', 'D8-r1', 'D8-r2', 'D9-r1', 'D9-r2']);
    expect(failedPage).toContain('**Read on the route alone:** 5 runs stopped after the read, as their cases ask: D2-r2, ');
    expect(runLines(failedPage).find((l) => l.startsWith('- D2-r1 '))).toMatch(/not counted \(the read answered a 504\); stock not read; /);
    expect(failedPage.split('\n').filter((l) => l === NOT_READ)).toHaveLength(6);
    expect(page).toMatch(/- D-3, [^\n]*of these, 0 offered no candidate at all\)/);
  }, 60_000);

  it('the control: the same three cases with no ask run their steps, and a case beside an asking one runs whole', async () => {
    const plain = await RUN.runExam(deps, directions({ outRoot: tmpRoot('asks-none'), caseIds: ASKS }));
    expect(plain.records.some((r) => r.stop === 'read_only')).toBe(false);
    expect(plain.records.filter((r) => r.caseId === 'D2').map((r) => r.steps[0]?.goal)).toEqual(['form_area', 'form_area']);
    expect(plain.records.filter((r) => r.caseId === 'D8').map((r) => r.steps[0]?.goal)).toEqual(['form_find', 'form_find']);
    expect(plain.ledger.calls).toBeGreaterThan(6);
    expect(plain.ledger.searches).toBeGreaterThan(0);
    // ... and the bars count them as before: none is set aside as stopped after its read
    const plainBars = Object.fromEntries(plain.readings.bars.map((b) => [b.key, b]));
    expect(plain.readings.bars.flatMap((b) => b.missing).filter((m) => m.includes(DA.AFTER_READ_WHY))).toEqual([]);
    expect([plainBars['D-2'].missing.filter((m) => m.startsWith('D2-')), plainBars['D-1'].runs.filter((x) => x.id.startsWith('D9-')).map((x) => x.state === 'not counted'), plain.readings.apart.map((x) => x.counted)]).toEqual([[], [false, false], [true, true]]);
    expect(plain.readings.declaration.perRun.map((x) => x.id)).toEqual(['D2-r1', 'D2-r2']);
    // and nothing on the page speaks of a read alone: with no case asking the page is as it was
    const plainPage = readFileSync(path.join(plain.dir, 'directions-a.md'), 'utf8');
    expect([plain.readings.afterRead, plainPage.includes('Read on the route alone'), plainPage.includes('not read ('), plainPage.includes('stock not read'), plainPage.includes('Not in these counts')]).toEqual([[], false, false, false, false]);
    expect(plainBars['D-5'].pairs.filter((p) => ASKS.includes(p.caseId)).map((p) => [p.routeOnly, typeof p.sameStock])).toEqual(Array(3).fill([undefined, 'boolean']));
    // D-4's own case asking: both its runs are named with the reason and left out of D-4, never "not met"
    const d4 = await RUN.runExam(deps, directions({ outRoot: tmpRoot('asks-d4'), formRules: packOf('d4', (c) => (c.id === DA.D4_CASE ? { ...c, stopAfter: 'read' } : c)), caseIds: [DA.D4_CASE] }));
    const d4Bar = d4.readings.bars.find((b) => b.key === 'D-4');
    expect(d4.records.map((r) => r.stop)).toEqual(['read_only', 'read_only']);
    expect([d4Bar.count, d4Bar.runs, d4Bar.missing]).toEqual([0, [`${DA.D4_CASE}-r1: not counted`, `${DA.D4_CASE}-r2: not counted`], [1, 2].map((k) => `${DA.D4_CASE}-r${k}: ${DA.AFTER_READ_WHY}`)]);
    expect(d4Bar.answer).not.toBe('not met');
    // the same case with no ask is counted by D-4
    const d4Plain = await RUN.runExam(deps, directions({ outRoot: tmpRoot('asks-d4-plain'), caseIds: [DA.D4_CASE] }));
    expect(d4Plain.readings.bars.find((b) => b.key === 'D-4').missing).toEqual([]);
    const mixed = await RUN.runExam(deps, directions({ outRoot: tmpRoot('asks-mixed'), formRules: packOf('mixed', asking()), caseIds: ['D1', 'D2'], runs: [1] }));
    expect(mixed.records.map((r) => [r.caseId, r.stop === 'read_only', r.steps[0]?.goal ?? null])).toEqual([['D1', false, 'form_area'], ['D2', true, null]]);
  }, 60_000);

  it('the room such a form asks of the caps is its read\'s, not a step\'s: caps with room for a read and none for a step still send it', async () => {
    // room for one read at its worst, and for no search at all: a step's worst case (a search among it) does not fit
    const caps = { calls: READ_WORST.calls, usd: READ_WORST.usd, searches: 0 };
    expect([DEF.FORM_ACTION_WORST.form_step.searches > caps.searches, DEF.FORM_ACTION_WORST.form_step.usd > caps.usd]).toEqual([true, true]);
    const asked = await RUN.runExam(deps, directions({ outRoot: tmpRoot('room-ask'), formRules: packOf('room', asking()), caseIds: ['D9'], runs: [1], caps }));
    expect([asked.records.map((r) => r.stop), asked.stopped, asked.ledger.calls]).toEqual([['read_only'], [], 1]);
    // the control: the same case with no ask is stopped by the same caps before it starts
    const plain = await RUN.runExam(deps, directions({ outRoot: tmpRoot('room-plain'), caseIds: ['D9'], runs: [1], caps }));
    expect([plain.records, plain.stopped.map((s) => [s.id, s.why]), plain.ledger.calls]).toEqual([[], [['D9-r1', 'caps']], 0]);
  }, 60_000);

  it('a value the harness does not know is refused by id, before anything is written or sent: a misspelt ask would run the whole form', async () => {
    for (const value of ['Read', 'area', true, null]) {
      const root = tmpRoot('bad-ask');
      await expect(RUN.runExam(deps, directions({ outRoot: root, formRules: packOf('bad', asking(value)), caseIds: ['D1'] })), String(value))
        .rejects.toThrow('e2: a case asks to stop after something the harness does not know (D2: stopAfter is not "read"; D8: stopAfter is not "read"; D9: stopAfter is not "read"); nothing sent');
      expect(existsSync(path.join(root, 'sittings')), String(value)).toBe(false);
    }
  });

  it('the plan counts such a case at its read alone, worst case and expected; with no case asking it is as it was', () => {
    const shape = Object.entries(DEF.PACK_SHAPES['directions-a'].types).map(([id, type]) => ({ id, type }));
    const caps = DEF.DIRECTIONS_A_RULES.caps;
    const before = DA.directionsPlanOf({ cases: shape, caps });
    expect(before).toMatchObject({ forms: 22, afterRead: 0, callsTwoAttempts: 352, callsOneAttempt: 176, usdWorst: 10.63, searchesMax: 66, expected: { calls: 86, searches: 48, usd: 4.51 } });
    // a theme, a one-company case and an unplayable one ask: six forms at their read alone
    const after = DA.directionsPlanOf({ cases: shape.map(asking()), caps });
    expect(after).toMatchObject({ forms: 22, afterRead: 6, callsTwoAttempts: 268, callsOneAttempt: 134, usdWorst: 7.77, searchesMax: 48, expected: { calls: 70, searches: 36, usd: 3.42 } });
    // sixteen sentences graded on the route alone, twice each: 32 reads, 64 calls at two attempts, no search, 22 cents at the very worst
    const sixteen = DA.directionsPlanOf({ cases: Array.from({ length: 16 }, (_, i) => ({ id: `R${i + 1}`, type: 'clear_seller', stopAfter: 'read' })), caps });
    expect(sixteen).toMatchObject({ forms: 32, afterRead: 32, callsTwoAttempts: 64, callsOneAttempt: 32, usdWorst: 0.22, searchesMax: 0, expected: { calls: 32, searches: 0, usd: 0.22 } });
  });
});
