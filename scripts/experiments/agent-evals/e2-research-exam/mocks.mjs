// scripts/experiments/agent-evals/e2-research-exam/mocks.mjs
//
// E2 — THE MODULE MOCKS' BODIES (prompt §3: "the module mocks the route tests use for the store, auth, the gate and the
// shadow log only"). Each test file declares its own `vi.mock(path, factory)` (vitest hoists them per file) and the
// factory returns one of these.
//
// THE FLAGS (beta task 1.3, the founder's ruling 3). Work an Idea runs on the modes committed on main, with ONE switch
// held by the exam: SHARED_RESEARCH_UNIVERSE_MODE, the wider list's switch, read through a getter on seam.universeMode
// (heldFlags below). It is held because the switch decides which stock list a new investigation opens on, and the exam
// is read against the list it ran on: every sitting before task 1.3 ran under 'founder' (the exam's player is not the
// founder, so its forms opened on the game list), and a research-list sitting must open every form on the research list
// whatever main says. So 'founder' is held for every existing sitting and test row, and 'on' for a research-list sitting
// (formDefinitions.mjs `universe`), and moving the literal on main changes no sitting and no row. modes.json records the
// value held. Every other flag is main's own; the form's sittings also turn the form's switch on (formFlags).
//
//   the gate       callRecords/mode.js (the allowlist: the exam's player only), hypothesisRecords/gate.js (idea-record
//                  admission: the exam's player only), security.js (the per-IP middleware, as the route tests stub it)
//   auth           authMiddleware.js — the exam's player, verified
//   the store      firebaseAdmin.js — the in-memory store (srFirestore.js), fresh for each investigation
//   the shadow log shadowLogger.js — kept in memory, never written anywhere else
//
// And three pass-through seams that change nothing the route sends or decides (seams.mjs): the model SDK's
// `messages.create`, exaClient.js `queryExa`, and a recorder around thesisSchema.js validateBuildTurn.

import { seam, sendThroughSeam, searchThroughSeam, recordValidation } from './seams.mjs';

export const gateAllowlist = () => ({ isCockpitOwnerAllowlisted: (uid) => typeof uid === 'string' && uid === seam.uid });
export const gateIdeaRecords = () => ({ hypothesisRecordsOnFor: (uid) => typeof uid === 'string' && uid === seam.uid });
export const gateSecurity = () => ({ applySecurityMiddleware: () => false });
export const auth = () => ({ requireAuth: async (req, res) => { if (!seam.uid) { res.status(401).json({ error: 'unauthorized' }); return null; } return { uid: seam.uid }; } });
export const store = () => ({ getFirebaseAdmin: () => seam.db });
export const shadowLog = () => ({ logConversation: async (record) => { seam.logs.push(JSON.parse(JSON.stringify(record))); return true; } });
export const vercelFunctions = () => ({ waitUntil: (p) => p });

/** The model SDK, its client's `messages.create` routed through the seam; everything else the SDK's own. */
export function anthropicSdk(real) {
  const Real = real.default;
  class Seamed extends Real {
    constructor(options) {
      // fetch looked up at each request, never kept from construction: the fetch guard sees every model request,
      // whenever the route's client was built (getDefaultFetch would keep the global of that moment)
      super({ ...options, fetch: options?.fetch ?? ((url, init) => globalThis.fetch(url, init)) });
      const inner = this.messages.create.bind(this.messages);
      this.messages.create = (body, opts) => sendThroughSeam(body, opts, inner);
    }
  }
  return { ...real, default: Seamed, Anthropic: Seamed };
}

/**
 * The flags as committed, with the wider list's switch held by the exam (the header's THE FLAGS): a getter, read at each
 * use, so a sitting that holds another value is read by every later open. Never a pin of the literal.
 */
export const heldFlags = (real) => ({
  ...real,
  get SHARED_RESEARCH_UNIVERSE_MODE() { return seam.universeMode; },
});

/**
 * The research form's sittings only (beta task 1.2): heldFlags, with the form's switch on for the exam's process
 * (SHARED_RESEARCH_FORM_MODE ships 'off'; the route's form action is dark otherwise). Pinned in modes.json. The getter is
 * written again here, not spread from heldFlags: a spread reads a getter once and keeps its value.
 */
export const formFlags = (real) => ({
  ...real,
  get SHARED_RESEARCH_UNIVERSE_MODE() { return seam.universeMode; },
  SHARED_RESEARCH_FORM_MODE: 'allowlist',
});

/** formMarket.js, its two reads answered from the sitting's market snapshot (seam.market); never the network. */
export const formMarket = () => ({
  readLastClose: async (args) => (seam.market ? seam.market.readLastClose(args) : { ok: false, reason: 'no_snapshot' }),
  readEarningsDates: async (args) => (seam.market ? seam.market.readEarningsDates(args) : { ok: false, reason: 'no_snapshot' }),
});

/** exaClient.js, its `queryExa` routed through the seam. */
export const exaClient = (real) => ({ ...real, queryExa: (body, opts) => searchThroughSeam(body, opts, real.queryExa) });

/** thesisSchema.js, validateBuildTurn recorded (what it was handed, what it answered); its answer returned as is. */
export const thesisSchema = (real) => ({
  ...real,
  validateBuildTurn: (output, ctx) => {
    let result;
    try {
      result = real.validateBuildTurn(output, ctx);
    } catch (err) {
      recordValidation(output, ctx, null, err);
      throw err;
    }
    recordValidation(output, ctx, result);
    return result;
  },
});
