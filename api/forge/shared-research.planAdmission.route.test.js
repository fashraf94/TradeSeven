// api/forge/shared-research.planAdmission.route.test.js
//
// Beta task 3.1, the founder's ruling R-11 of 21 Dec 2026: researchFormAdmissionOf(uid) (sharedResearch/gate.js), the
// admission the nightly wake will read for each plan's owner, HELD TO THE ROUTE'S OWN ANSWER for the `plan` action under
// every switch setting. For each setting of the research mode, the form's switch and the invited list, and for each kind
// of player, the route is asked `{ action: 'plan', op: 'list' }` (with no notice accepted) and its answer is read back as
// an admission: 200 on the founder's path is 'owner'; 403 notice_needed is the invited path ('invited': the notice is a
// database read the nightly wake does not make, R-11); 404 (the gate) or 400 invalid_request (the form's actions off for
// this player) is null. The function must give the same, on every row. The route file is not changed by task 3.1.
//
// Harness: shared-research.invitedPlayers.route.test.js's mocks (the flags, the cockpit list, the idea records'
// admission, auth, the in-memory Firestore double); INVITED_PLAYER_UIDS is read for real.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({ mode: 'allowlist', form: 'allowlist', cockpit: [], hyp: [], user: null, db: null, throwMode: false, throwForm: false }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { if (state.throwMode) throw new Error('boom'); return state.mode; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { if (state.throwForm) throw new Error('boom'); return state.form; },
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.cockpit.includes(uid) }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => state.hyp.includes(uid) }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler } = await import('./shared-research.js');
const { researchFormAdmissionOf, resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');

const INVITED_ENV = 'INVITED_PLAYER_UIDS';
/** Each kind of player: on the cockpit list, admitted to the idea records, on the invited list. */
const PLAYERS = Object.freeze({
  'u-owner': { cockpit: true, hyp: true, invited: false },
  'u-invited': { cockpit: false, hyp: false, invited: true },
  'u-both': { cockpit: true, hyp: true, invited: true },
  'u-nobody': { cockpit: false, hyp: false, invited: false },
  'u-ideas-only': { cockpit: false, hyp: true, invited: false },
  'u-cockpit-no-ideas': { cockpit: true, hyp: false, invited: false },
  'u-ideas-invited': { cockpit: false, hyp: true, invited: true },
});
const MODES = ['off', 'allowlist', 'on', 'unknown-value'];
const FORMS = ['off', 'allowlist', 'on'];
const LISTS = ['set', 'unset'];

async function planList(uid) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = () => r;
  const spies = ['warn', 'error'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  try {
    await handler({ method: 'POST', headers: {}, query: {}, body: { action: 'plan', op: 'list' } }, r);
  } finally { for (const s of spies) s.mockRestore(); }
  return { status: r.statusCode, code: r.body?.error ?? r.body?.code ?? null, body: r.body };
}
/** The route's answer read back as an admission; anything else fails the row. */
function admissionOfAnswer({ status, code, body }) {
  if (status === 200 && Array.isArray(body?.plans)) return 'owner';
  if (status === 403 && code === 'notice_needed') return 'invited';
  if (status === 404 && code === 'disabled') return null;
  if (status === 400 && code === 'invalid_request') return null;
  return `unexpected answer ${status} ${JSON.stringify(body)}`;
}

beforeEach(() => {
  const env = makeSrFirestore({});
  Object.assign(state, {
    mode: 'allowlist', form: 'allowlist', db: env.db, throwMode: false, throwForm: false,
    cockpit: Object.entries(PLAYERS).filter(([, p]) => p.cockpit).map(([u]) => u),
    hyp: Object.entries(PLAYERS).filter(([, p]) => p.hyp).map(([u]) => u),
  });
});
afterEach(() => { vi.restoreAllMocks(); delete process.env[INVITED_ENV]; });

describe('researchFormAdmissionOf(uid) is the route\'s answer for the plan action, under every switch setting (R-11)', () => {
  const rows = MODES.flatMap((mode) => FORMS.flatMap((form) => LISTS.map((list) => [mode, form, list])));
  it.each(rows)('research mode %s, the form\'s switch %s, the invited list %s', async (mode, form, list) => {
    state.mode = mode;
    state.form = form;
    if (list === 'set') process.env[INVITED_ENV] = Object.entries(PLAYERS).filter(([, p]) => p.invited).map(([u]) => u).join(',');
    else delete process.env[INVITED_ENV];
    const got = [];
    const want = [];
    for (const uid of Object.keys(PLAYERS)) {
      want.push([uid, admissionOfAnswer(await planList(uid))]);
      got.push([uid, researchFormAdmissionOf(uid)]);
    }
    expect(got).toEqual(want);
  });
  it('the matrix is not vacuous: every answer is seen (owner, invited, and null by the gate and by the form\'s switch)', async () => {
    const seen = new Set();
    for (const [mode, form, list] of [['allowlist', 'allowlist', 'set'], ['off', 'allowlist', 'set'], ['on', 'off', 'set']]) {
      state.mode = mode;
      state.form = form;
      if (list === 'set') process.env[INVITED_ENV] = 'u-invited,u-both,u-ideas-invited';
      for (const uid of Object.keys(PLAYERS)) { const a = await planList(uid); seen.add(`${a.status} ${a.code ?? ''}`.trim()); }
    }
    expect([...seen].sort()).toEqual(['200', '400 invalid_request', '403 notice_needed', '404 disabled']);
  });
  it('the traps the ruling names: the mode off admits nobody; an owner without the form\'s switch is not tried as invited', async () => {
    process.env[INVITED_ENV] = 'u-invited,u-both,u-ideas-invited';
    state.mode = 'off';
    for (const uid of Object.keys(PLAYERS)) expect(researchFormAdmissionOf(uid)).toBeNull();
    state.mode = 'on';
    // admitted by the idea records (mode on), not on the cockpit list: the route answers 400 and never reads the notice
    expect(await planList('u-ideas-invited')).toMatchObject({ status: 400, code: 'invalid_request' });
    expect(researchFormAdmissionOf('u-ideas-invited')).toBeNull();
    // on both lists: the founder's path
    state.mode = 'allowlist';
    expect(researchFormAdmissionOf('u-both')).toBe('owner');
    expect(researchFormAdmissionOf('u-invited')).toBe('invited');
  });
  it('never throws: a uid that is not one, a switch read that throws', () => {
    process.env[INVITED_ENV] = 'u-invited';
    for (const uid of [undefined, null, '', 7, {}, ['u-owner']]) expect(researchFormAdmissionOf(uid)).toBeNull();
    state.throwMode = true;
    expect(researchFormAdmissionOf('u-owner')).toBeNull();
    state.throwMode = false;
    state.throwForm = true;
    expect(researchFormAdmissionOf('u-owner')).toBeNull();
    expect(researchFormAdmissionOf('u-invited')).toBeNull();
  });
});
