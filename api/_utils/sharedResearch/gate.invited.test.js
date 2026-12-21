// api/_utils/sharedResearch/gate.invited.test.js
//
// Beta task 2.4 (ruling R1 of 17 Dec 2026): THE GATE'S INVITED ADMISSION. A caller the owner's admission does not admit
// comes in as an invited player only with the form's switch at 'allowlist' AND INVITED_PLAYER_UIDS naming them (read for
// real, at call time). A uid on both lists keeps the founder's path. Anything else is the same 404 as before. And the
// go's item 6 at the error answer: a refusal the route marks as the form's step reads the form's line, the others the
// older line, the code and status unchanged.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// `hyp`: the idea records' admission, the cockpit list unless a row sets it apart (the review's IPA-2: idea records off)
const state = vi.hoisted(() => ({ mode: 'allowlist', form: 'allowlist', cockpit: new Set(['u1']), hyp: null, user: { uid: 'u2' }, calls: [], throwForm: false }));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { if (state.throwForm) throw new Error('boom'); return state.form; },
}));
vi.mock('../callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.cockpit.has(uid) }));
vi.mock('../hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => (state.hyp ?? state.cockpit).has(uid) }));
vi.mock('../security.js', () => ({ applySecurityMiddleware: () => { state.calls.push('middleware'); return false; } }));
vi.mock('../authMiddleware.js', () => ({ requireAuth: async () => { state.calls.push('auth'); return state.user; } }));

const { invitedPlayerOnFor, sharedResearchOnFor, gateSharedResearchRoute, resetUidRateLimits, sendSharedResearchError } = await import('./gate.js');
const { SR_SERVER_COPY, SR_FORM_STEP_COPY, formStepCopyFor, copyFor } = await import('./copy.js');
const { refuse } = await import('./session.js');

const ENV = 'INVITED_PLAYER_UIDS';
const res = () => { const r = { statusCode: null, body: null, headers: {} }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; return r; }; return r; };
const gate = async (method = 'POST') => { const r = res(); const out = await gateSharedResearchRoute({ method, headers: {} }, r); return { out, r }; };

beforeEach(() => {
  Object.assign(state, { mode: 'allowlist', form: 'allowlist', cockpit: new Set(['u1']), hyp: null, user: { uid: 'u2' }, calls: [], throwForm: false });
  process.env[ENV] = 'u2,u3';
  resetUidRateLimits();
});
afterEach(() => { delete process.env[ENV]; });

describe('invitedPlayerOnFor(uid): the form\'s switch AND the invited list', () => {
  it.each([
    ['allowlist', 'u2,u3', 'u2', true],
    ['allowlist', 'u2,u3', 'u4', false],
    ['off', 'u2,u3', 'u2', false],
    ['on', 'u2,u3', 'u2', false],
    ['allowlist', undefined, 'u2', false],
    ['allowlist', '', 'u2', false],
    ['allowlist', 'u2;u3', 'u2', false],
    ['allowlist', 'u2,bad id', 'u2', false],
  ])('switch %s, list %j, uid %s → %s', (form, list, uid, want) => {
    state.form = form;
    if (list === undefined) delete process.env[ENV]; else process.env[ENV] = list;
    expect(invitedPlayerOnFor(uid)).toBe(want);
  });
  it('never throws: a switch read that throws, a uid that is not a string', () => {
    state.throwForm = true;
    expect(invitedPlayerOnFor('u2')).toBe(false);
    state.throwForm = false;
    for (const uid of [undefined, null, '', 7, {}]) expect(invitedPlayerOnFor(uid)).toBe(false);
  });
  it('a uid on the cockpit list is never invited, even on the invited list (Phase 0 Q3\'s fourth condition; the review\'s IPA-2)', () => {
    process.env[ENV] = 'u1,u2';
    expect(invitedPlayerOnFor('u1')).toBe(false);
    state.hyp = new Set(); // idea records off: the owner's admission says no, and the cockpit list still keeps u1 out
    expect(invitedPlayerOnFor('u1')).toBe(false);
    expect(invitedPlayerOnFor('u2')).toBe(true);
  });
  it('it does not widen the owner\'s admission: an invited uid is not admitted by sharedResearchOnFor', () => {
    expect(sharedResearchOnFor('u2')).toBe(false);
    expect(sharedResearchOnFor('u1')).toBe(true);
  });
});

describe('the gate', () => {
  it('an invited player: { user, invited: true }', async () => {
    const { out } = await gate();
    expect(out).toEqual({ user: { uid: 'u2' }, invited: true });
  });
  it('the founder: { user }, as before', async () => {
    state.user = { uid: 'u1' };
    expect((await gate()).out).toEqual({ user: { uid: 'u1' } });
  });
  it('a uid on both lists keeps the founder\'s path', async () => {
    state.user = { uid: 'u1' };
    process.env[ENV] = 'u1,u2';
    expect((await gate()).out).toEqual({ user: { uid: 'u1' } });
  });
  it('a caller the owner\'s admission admits is never invited, even off the cockpit list (the route\'s mode \'on\', idea records admitting them)', async () => {
    state.mode = 'on';
    state.hyp = new Set(['u1', 'u2']);
    process.env[ENV] = 'u2';
    expect((await gate()).out).toEqual({ user: { uid: 'u2' } });
  });
  it('a uid on both lists keeps the founder\'s path when idea records are off too: the founder\'s 404, never the invited door (the review\'s IPA-2)', async () => {
    state.user = { uid: 'u1' };
    state.hyp = new Set();
    process.env[ENV] = 'u1,u2';
    const { out, r } = await gate();
    expect(out).toBeNull();
    expect([r.statusCode, r.body]).toEqual([404, { error: 'disabled' }]);
    // and the same with the invited list naming u2 only: the founder's answer does not depend on the invited list
    process.env[ENV] = 'u2';
    const again = await gate();
    expect([again.out, again.r.statusCode, again.r.body]).toEqual([null, 404, { error: 'disabled' }]);
  });
  it.each([
    ['the form\'s switch off', () => { state.form = 'off'; }],
    ['the list unset', () => { delete process.env[ENV]; }],
    ['the list malformed', () => { process.env[ENV] = 'u2 u3'; }],
    ['not on the list', () => { state.user = { uid: 'u9' }; }],
  ])('%s: the 404 a player on no list gets, after auth (as before)', async (_, set) => {
    set();
    const { out, r } = await gate();
    expect(out).toBeNull();
    expect([r.statusCode, r.body]).toEqual([404, { error: 'disabled' }]);
    expect(state.calls).toEqual(['middleware', 'auth']);
  });
  it('the research route off: 404 before auth, whatever the invited list says', async () => {
    state.mode = 'off';
    const { out, r } = await gate();
    expect(out).toBeNull();
    expect([r.statusCode, r.body]).toEqual([404, { error: 'disabled' }]);
    expect(state.calls).toEqual(['middleware']);
  });
  it('an invited player is held to the same method check and the same per-player limit', async () => {
    const { out, r } = await (async () => { const rr = res(); const o = await gateSharedResearchRoute({ method: 'PUT', headers: {} }, rr); return { out: o, r: rr }; })();
    expect(out).toBeNull();
    expect(r.statusCode).toBe(405);
    let last;
    for (let i = 0; i < 11; i += 1) last = await gate('POST');
    expect([last.r.statusCode, last.r.body?.error]).toEqual([429, 'rate_limited']);
  });
});

describe('the form\'s three lines at the error answer (the go\'s item 6)', () => {
  it.each(Object.keys(SR_FORM_STEP_COPY))('%s: marked as the form\'s step, the form\'s line; unmarked, the older line; the code and status the same', (code) => {
    const status = { step_limit: 429, budget_paused: 503, budget_spent: 409 }[code];
    const marked = refuse(status, code);
    marked.formStep = true;
    const a = res();
    sendSharedResearchError(a, marked, 'test');
    expect([a.statusCode, a.body]).toEqual([status, { error: code, message: SR_FORM_STEP_COPY[code] }]);
    const b = res();
    sendSharedResearchError(b, refuse(status, code), 'test');
    expect([b.statusCode, b.body]).toEqual([status, { error: code, message: SR_SERVER_COPY[code] }]);
    expect(SR_FORM_STEP_COPY[code]).not.toBe(SR_SERVER_COPY[code]);
  });
  it('any other code marked as the form\'s step reads its usual line', () => {
    for (const code of ['month_limit', 'research_paused', 'step_in_flight', 'form_step_too_large', 'nope']) expect(formStepCopyFor(code)).toBe(copyFor(code));
    const err = refuse(429, 'month_limit');
    err.formStep = true;
    const r = res();
    sendSharedResearchError(r, err, 'test');
    expect(r.body).toEqual({ error: 'month_limit', message: SR_SERVER_COPY.month_limit });
  });
});
