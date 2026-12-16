/**
 * Narrate endpoint — flag-dark 404, method/auth/409(no + stale contract),
 * miss→generate→cache, cached-hit REVALIDATION (the stale-validator defence),
 * template fallback on plan/model/conformance failure (never cached), the
 * reason-carrying single retry, and the narrationActive truth table.
 *
 * The Gemma call is mocked at the module boundary; the rest of the pipeline
 * (plan builder, conformance validator, phrasebook, verdict floor) runs for real
 * — the real unmocked handler import is the BUILD_RULES §4 dependency-surface
 * guard (a browser-only dep entering narrationPlan/conformance/phrasebook would
 * explode here).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { buildNarrationPlan, PLAN_BUILDER_VERSION } from './narrationPlan.js';
import { VALIDATOR_VERSION } from './narrationConformance.js';
import { templateFor, fillSlots } from './narrationPhrasebook.js';
import { deepDiveDocId, deriveDeepDiveKey } from './correlationCacheKey.js';
import { CLASSES, DRIVER_LABEL } from './narrationCorpus.js';

// ── hoisted mock state ───────────────────────────────────────────────────────
const { auth, flags, gemma, l1 } = vi.hoisted(() => ({
  auth: { current: { uid: 'u1' } },
  flags: { narration: true, lab: true, synth: true },
  gemma: { current: async () => ({ success: false, error: 'unset' }), calls: 0 },
  l1: { store: new Map(), reads: [] },
}));
let firestore = null;

vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => firestore }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async (req, res) => {
    if (auth.current === null) { res.status(401).json({ error: 'auth' }); return null; }
    return auth.current;
  },
}));
vi.mock('../_utils/serverCache.js', () => ({
  getFromCache: (k) => { l1.reads.push(k); return l1.store.get(k); },
  setInCache: (k, v) => l1.store.set(k, v),
}));
vi.mock('../_utils/gemmaClient.js', async (importOriginal) => ({
  ...(await importOriginal()), // real parseVoiceLayerResponse
  callGemmaVoiceWithRetry: (opts) => { gemma.calls += 1; return gemma.current(opts); },
}));
vi.mock('../../src/config/featureFlags.js', async (importOriginal) => ({
  ...(await importOriginal()),
  get CORRELATION_NARRATION_ENABLED() { return flags.narration; },
  get CORRELATION_LAB_ENABLED() { return flags.lab; },
  get CORRELATION_SYNTHESIS_ENABLED() { return flags.synth; },
}));

// §4 dependency-surface guard: the REAL handler (+ helpers) — never mock it.
const { default: handler, narrationActive, contractHashOf, narrationDocIdOf, activeVersions } = await import('./correlation-narrate.js');
const narrationKeyFor = (contract) => narrationDocIdOf(contractHashOf(contract), activeVersions());

// ── fixtures / helpers ───────────────────────────────────────────────────────
const FUTURE = 9999999999999;
const REQ = { group: ['XLE', 'CVX', 'XOM'], driver: 'TNX', lookbackDays: 504 };
const DOC_ID = deepDiveDocId({ group: REQ.group, driverKey: REQ.driver, customSymbol: '', lookbackDays: 504 });

function makeFirestore(seed = new Map()) {
  const gets = [];
  return {
    _docs: seed,
    _gets: gets, // every doc id read, in order (prompt B: the binding refuses before the narration cache)
    collection: () => ({
      doc: (id) => ({
        get: async () => { gets.push(id); return { exists: seed.has(id), data: () => seed.get(id) }; },
        set: async (v) => { seed.set(id, v); },
      }),
    }),
  };
}
function makePayload(contract) {
  return { meta: { driverLabel: DRIVER_LABEL }, byWindow: { corr20: { value: 0.62 }, corr60: { value: 0.55 } }, summaryContract: contract };
}
// Prompt B — the read binding: a request names the read it wants explained by
// that read's contract hash (meta.contractHash). `call` sends the SEEDED
// contract's hash unless a row sets contractHash itself (even to undefined).
let seededHash = null;
function seed(contract) {
  firestore = makeFirestore(new Map([[DOC_ID, { payload: makePayload(contract), expiresAt: FUTURE }]]));
  seededHash = contractHashOf(contract);
}
function res() {
  return { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
}
const withHash = (b) => (b && typeof b === 'object' && !('contractHash' in b) ? { ...b, contractHash: seededHash } : b);
const call = (body = REQ, method = 'POST') => { const r = res(); return handler({ method, body: withHash(body) }, r).then(() => r); };

// A faithful model rendering of a plan (variant[0], no connective).
function goodContent(contract) {
  const plan = buildNarrationPlan(contract, { driverLabel: DRIVER_LABEL }).plan;
  return JSON.stringify({
    sentences: plan.claims.map((c) => ({ claimId: c.claimId, variantId: c.allowedVariants[0], text: fillSlots(templateFor(c.claimId, c.allowedVariants[0]), c.spans) })),
  });
}
const ok = (content) => async () => ({ success: true, content });
const queue = (arr) => { let i = 0; return async () => arr[i++] ?? { success: false, error: 'exhausted' }; };

beforeEach(() => {
  auth.current = { uid: 'u1' };
  flags.narration = true; flags.lab = true; flags.synth = true;
  gemma.current = async () => ({ success: false, error: 'unset' }); gemma.calls = 0;
  l1.store.clear(); l1.reads.length = 0;
  seed(CLASSES.solidStandard());
});

// ── guards ───────────────────────────────────────────────────────────────────
describe('narrate — guards', () => {
  it('flag dark → 404 (no reads, no model call)', async () => {
    flags.narration = false;
    const r = await call();
    expect(r.code).toBe(404);
    expect(gemma.calls).toBe(0);
  });
  it('wrong method → 405; missing auth → 401', async () => {
    expect((await call(REQ, 'GET')).code).toBe(405);
    auth.current = null;
    expect((await call()).code).toBe(401);
  });
  it('no cached contract → 409 no_contract', async () => {
    firestore = makeFirestore(); // empty
    const r = await call();
    expect(r.code).toBe(409);
    expect(r.body).toEqual({ error: 'no_contract' });
  });
  it('stale (expired) contract doc → 409', async () => {
    firestore = makeFirestore(new Map([[DOC_ID, { payload: makePayload(CLASSES.solidStandard()), expiresAt: 1 }]]));
    expect((await call()).code).toBe(409);
  });
  it('invalid request body → 400', async () => {
    expect((await call({ ...REQ, group: [] })).code).toBe(400);
    expect((await call({ ...REQ, driver: 123 })).code).toBe(400);
  });
});

// ── docId drift fix (BUILD_RULES §4 — pass the id through, don't re-derive) ────
describe('narrate — docId resolution', () => {
  it('the EXACT live failure: analysis omitted lookbackDays, narrate sends 504 — round trip succeeds', async () => {
    // the deep dive writes under the id derived from {group, driver} (lookback defaulted)
    const writtenDocId = deriveDeepDiveKey({ group: REQ.group, driver: REQ.driver }).docId;
    const payload = makePayload(CLASSES.solidStandard());
    payload.meta.docId = writtenDocId; // as the deep dive now returns it
    firestore = makeFirestore(new Map([[writtenDocId, { payload, expiresAt: FUTURE }]]));
    gemma.current = ok(goodContent(CLASSES.solidStandard()));
    // narrate sends the returned docId AND lookbackDays:504 (the live request shape)
    const r = await call({ group: REQ.group, driver: REQ.driver, lookbackDays: 504, docId: writtenDocId });
    expect(r.code).toBe(200);
    expect(r.body.source).toBe('generated');
    // and the docId-less fallback resolves too (the shared rule canonicalizes identically)
    const r2 = await call({ group: REQ.group, driver: REQ.driver, lookbackDays: 504 });
    expect(r2.code).toBe(200);
  });

  it('the supplied docId WINS over re-derivation (a differing lookback cannot drift the key)', async () => {
    seed(CLASSES.solidStandard()); // seeded at DOC_ID (lookback 504)
    gemma.current = ok(goodContent(CLASSES.solidStandard()));
    // lookbackDays:252 would re-derive a DIFFERENT id, but the passed docId is used
    const r = await call({ group: REQ.group, driver: REQ.driver, lookbackDays: 252, docId: DOC_ID });
    expect(r.code).toBe(200);
    expect(r.body.source).toBe('generated');
  });

  it('a mismatched docId (valid shape, no such doc) → 409 no_contract, not an error', async () => {
    seed(CLASSES.solidStandard());
    const r = await call({ group: REQ.group, driver: REQ.driver, docId: 'a'.repeat(40) });
    expect(r.code).toBe(409);
    expect(r.body).toEqual({ error: 'no_contract' });
  });

  it('a garbage-shaped docId is never used as a path — falls back to derivation', async () => {
    seed(CLASSES.solidStandard());
    gemma.current = ok(goodContent(CLASSES.solidStandard()));
    const r = await call({ group: REQ.group, driver: REQ.driver, docId: '../../etc/passwd' });
    expect(r.code).toBe(200); // ignored the bad id, derived from params, found the doc
  });
});

// ── Prompt B — the read binding (explain ONLY the read on screen) ────────────
describe('narrate — the read binding (contractHash)', () => {
  const contract = () => CLASSES.solidStandard();
  const narrationReads = () => [
    ...l1.reads.filter((k) => k.startsWith('narration:')),
    ...firestore._gets.filter((id) => id === narrationKeyFor(contract())),
  ];

  it.each([
    ['missing', undefined],
    ['different', 'f'.repeat(40)],
    ['non-string', 12345],
  ])('a %s contractHash → 409 result_mismatch, before the narration cache and before the model', async (_label, contractHash) => {
    gemma.current = ok(goodContent(contract())); // a request that got past the check WOULD call the model
    const r = await call({ ...REQ, docId: DOC_ID, contractHash });
    expect(r.code).toBe(409);
    expect(r.body).toEqual({ error: 'result_mismatch' });
    expect(gemma.calls).toBe(0);
    expect(narrationReads()).toEqual([]); // neither the L1 nor the stored narration cache was read
    expect(firestore._gets).toEqual([DOC_ID]); // only the deep-dive doc, to hash its contract
  });

  it('a contractHash one character off → 409 result_mismatch (the whole hash is compared)', async () => {
    gemma.current = ok(goodContent(contract()));
    const right = contractHashOf(contract());
    const off = right.slice(0, -1) + (right.endsWith('0') ? '1' : '0');
    const r = await call({ ...REQ, docId: DOC_ID, contractHash: off });
    expect(r.code).toBe(409);
    expect(r.body).toEqual({ error: 'result_mismatch' });
    expect(gemma.calls).toBe(0);
  });

  it('without a docId (the id is derived from the request) the binding still holds', async () => {
    gemma.current = ok(goodContent(contract()));
    const refused = await call({ ...REQ, contractHash: undefined }); // REQ carries no docId
    expect(refused.code).toBe(409);
    expect(refused.body).toEqual({ error: 'result_mismatch' });
    expect(gemma.calls).toBe(0);
    const served = await call({ ...REQ, contractHash: contractHashOf(contract()) });
    expect(served.code).toBe(200);
  });

  it('the right contractHash serves as today, under the SAME narration cache id (pinned from main @ ddd8b01)', async () => {
    gemma.current = ok(goodContent(contract()));
    const r = await call({ ...REQ, docId: DOC_ID, contractHash: contractHashOf(contract()) });
    expect(r.code).toBe(200);
    expect(r.body).toMatchObject({ source: 'generated', cached: false });
    expect(narrationKeyFor(contract())).toBe('2b0e16e58f1e54674a00fcf4a3b3a33d87d3386a');
    expect(firestore._docs.has('2b0e16e58f1e54674a00fcf4a3b3a33d87d3386a')).toBe(true);
  });

  it('no stored read still answers 409 no_contract first (the binding never masks it)', async () => {
    firestore = makeFirestore();
    const r = await call({ ...REQ, contractHash: undefined });
    expect(r.code).toBe(409);
    expect(r.body).toEqual({ error: 'no_contract' });
  });
});

// ── generate + cache ─────────────────────────────────────────────────────────
describe('narrate — generate, cache, revalidate', () => {
  it('miss → generate → 200 generated/cached:false, then cached:true on re-call', async () => {
    gemma.current = ok(goodContent(CLASSES.solidStandard()));
    const r1 = await call();
    expect(r1.code).toBe(200);
    expect(r1.body).toMatchObject({ source: 'generated', cached: false });
    expect(r1.body.narration).toContain('10Y Yield');
    expect(r1.body.versions).toMatchObject({ planBuilderVersion: PLAN_BUILDER_VERSION, validatorVersion: VALIDATOR_VERSION });

    gemma.calls = 0; // a served cache hit must not call the model
    const r2 = await call();
    expect(r2.body).toMatchObject({ source: 'generated', cached: true });
    expect(gemma.calls).toBe(0);
  });

  it('a stale-validator cached doc is DISCARDED and regenerated (adversarial #16)', async () => {
    // pre-seed a narration doc at the CURRENT key but stamped with an old validator
    const contract = CLASSES.solidStandard();
    const narrationDocId = narrationKeyFor(contract);
    firestore._docs.set(narrationDocId, {
      narration: 'STALE', modelOutput: { sentences: [] }, plan: { claims: [] },
      versions: { validatorVersion: '0' }, expiresAt: FUTURE,
    });
    gemma.current = ok(goodContent(contract));
    const r = await call();
    expect(r.body).toMatchObject({ source: 'generated', cached: false });
    expect(r.body.narration).not.toBe('STALE');
    expect(gemma.calls).toBe(1);
  });

  it('a cached doc that fails the ACTIVE validator is discarded (not trusted blindly)', async () => {
    const contract = CLASSES.solidStandard();
    const narrationDocId = narrationKeyFor(contract);
    firestore._docs.set(narrationDocId, {
      narration: 'stale but current-versioned', modelOutput: { sentences: [{ claimId: 'headline_link', text: 'nope' }] },
      plan: buildNarrationPlan(contract, { driverLabel: DRIVER_LABEL }).plan,
      versions: { validatorVersion: VALIDATOR_VERSION }, expiresAt: FUTURE,
    });
    gemma.current = ok(goodContent(contract));
    const r = await call();
    expect(r.body).toMatchObject({ source: 'generated', cached: false });
    expect(r.body.narration).not.toContain('stale');
  });
});

// ── fallbacks ────────────────────────────────────────────────────────────────
describe('narrate — template fallback (never cached)', () => {
  it('plan-level omission (thin solid) → template, model NOT called', async () => {
    seed(CLASSES.thinSolidStandard());
    const r = await call();
    expect(r.body).toMatchObject({ source: 'template', cached: false });
    expect(gemma.calls).toBe(0);
    // template responses are never cached
    expect([...l1.store.keys()].some((k) => k.startsWith('narration:'))).toBe(false);
  });

  it('model unavailable → template', async () => {
    gemma.current = async () => ({ success: false, error: 'openrouter down' });
    const r = await call();
    expect(r.body).toMatchObject({ source: 'template', cached: false });
  });

  it('conformance fails twice → template after exactly ONE retry (2 calls)', async () => {
    const bad = JSON.stringify({ sentences: [{ claimId: 'headline_link', text: 'garbage' }, { claimId: 'capture_asymmetry', text: 'x' }, { claimId: 'tail_comovement', text: 'y' }] });
    gemma.current = queue([{ success: true, content: bad }, { success: true, content: bad }]);
    const r = await call();
    expect(r.body).toMatchObject({ source: 'template' });
    expect(gemma.calls).toBe(2);
  });

  it('retry recovers: first attempt invalid, second valid → generated (2 calls)', async () => {
    const bad = JSON.stringify({ sentences: [{ claimId: 'headline_link', text: 'garbage' }, { claimId: 'capture_asymmetry', text: 'x' }, { claimId: 'tail_comovement', text: 'y' }] });
    gemma.current = queue([{ success: true, content: bad }, { success: true, content: goodContent(CLASSES.solidStandard()) }]);
    const r = await call();
    expect(r.body).toMatchObject({ source: 'generated', cached: false });
    expect(gemma.calls).toBe(2);
  });
});

// ── flag dependency guard ────────────────────────────────────────────────────
describe('narrate — narrationActive truth table (four combinations)', () => {
  it('true only when narration && lab && synthesis', () => {
    expect(narrationActive(true, true, true)).toBe(true);
    expect(narrationActive(false, true, true)).toBe(false);
    expect(narrationActive(true, false, true)).toBe(false); // lab off → dark (warn)
    expect(narrationActive(true, true, false)).toBe(false); // synthesis off → dark (warn)
  });
});
