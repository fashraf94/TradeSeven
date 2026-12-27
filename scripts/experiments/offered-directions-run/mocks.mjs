// scripts/experiments/offered-directions-run/mocks.mjs
//
// Offered directions (pilot build S2), the run stop — THE MODULE MOCKS' BODIES. Each run file declares its own
// `vi.mock(path, factory)` (the test runner hoists them per file) and the factory returns one of these. They replace
// only what would reach outside the process, and admit the run's one made-up player:
//
//   the gate        callRecords/mode.js (the allowlist), hypothesisRecords/gate.js (idea-record admission): the run's
//                   player only; security.js (the per-IP middleware): passed, as the route's own tests pass it
//   auth            authMiddleware.js: the run's player, verified
//   the store       firebaseAdmin.js: the in-memory store of the form now running. No live database is reachable: the
//                   module that would open one is replaced, and every database setting is cleared (runtime.mjs)
//   the shadow log  shadowLogger.js: kept in memory, written nowhere
//   the platform    @vercel/functions waitUntil: the promise itself
//   prices          formMarket.js: counted and answered "not in this run" (no form reaches a price before pass 1 ends:
//                   the area step, and the link step after it)
//
// And two pass-through seams that change nothing the route sends or decides (seams.mjs): the model SDK's
// `messages.create`, and exaClient.js `queryExa`. THE FLAGS are the ones committed on main, with the research form's own
// switch turned on for this process only (it ships off, and the form's action is dark otherwise).

import { seam, sendThroughSeam, searchThroughSeam } from './seams.mjs';

export const gateAllowlist = () => ({ isCockpitOwnerAllowlisted: (uid) => typeof uid === 'string' && uid === seam.uid });
export const gateIdeaRecords = () => ({ hypothesisRecordsOnFor: (uid) => typeof uid === 'string' && uid === seam.uid });
export const gateSecurity = () => ({ applySecurityMiddleware: () => false });
export const auth = () => ({ requireAuth: async (req, res) => { if (!seam.uid) { res.status(401).json({ error: 'unauthorized' }); return null; } return { uid: seam.uid }; } });
export const store = () => ({ getFirebaseAdmin: () => seam.db });
export const shadowLog = () => ({ logConversation: async (record) => { seam.logs.push(JSON.parse(JSON.stringify(record))); return true; } });
export const vercelFunctions = () => ({ waitUntil: (p) => p });

/**
 * The model SDK, its client's `messages.create` routed through the seam; everything else the SDK's own. The client never
 * retries by itself, whatever it is built with (the app builds it so too): one cap check is one request, and a second
 * attempt is the route's own, through the cap again.
 */
export function anthropicSdk(real) {
  const Real = real.default;
  class Seamed extends Real {
    constructor(options) {
      // fetch is looked up at each request, never kept from construction, so the fetch guard sees every model request
      super({ ...options, maxRetries: 0, fetch: (url, init) => globalThis.fetch(url, init) });
      const inner = this.messages.create.bind(this.messages);
      this.messages.create = (body, opts) => sendThroughSeam(body, opts, inner);
    }
  }
  return { ...real, default: Seamed, Anthropic: Seamed };
}

/** exaClient.js, its `queryExa` routed through the seam. */
export const exaClient = (real) => ({ ...real, queryExa: (body, opts) => searchThroughSeam(body, opts, real.queryExa) });

/** The flags as committed, with the research form's switch on for this process. */
export const formFlags = (real) => ({ ...real, SHARED_RESEARCH_FORM_MODE: 'allowlist' });

/** formMarket.js: no price is read in this run. A read is counted and answered as not known. */
export const formMarket = () => ({
  readLastClose: async () => { seam.marketAsks += 1; return { ok: false, reason: 'not_in_this_run' }; },
  readEarningsDates: async () => { seam.marketAsks += 1; return { ok: false, reason: 'not_in_this_run' }; },
});
