// scripts/experiments/directions-exam-run/mocks.mjs
//
// The directions-3 exam's run — THE MODULE STAND-INS' BODIES. Each run file declares its own `vi.mock(path, factory)` (the
// test runner hoists them per file) and the factory returns one of these. They replace only what would reach outside
// the process, and admit the run's one made-up player:
//
//   the gate        callRecords/mode.js, hypothesisRecords/gate.js: the run's player only; security.js: passed
//   auth            authMiddleware.js: the run's player, verified
//   the store       firebaseAdmin.js: the in-memory store OF THE CASE THIS REQUEST BELONGS TO (seams.mjs contextNow). No
//                   live database is reachable: the module that would open one is replaced
//   the shadow log  shadowLogger.js: kept on the case, written nowhere
//   the platform    @vercel/functions waitUntil: the promise itself
//   the market      formMarket.js: answered from the saved snapshot (market.mjs), each read noted on its case
//
// AND FOUR THAT PASS THROUGH, changing nothing the route sends or decides: the model SDK's `messages.create` and
// exaClient.js `queryExa` go through the cap; directionPlans/advance.js runs each form's step inside that form's context,
// so a call made while three forms move side by side is known as that form's; and the switches are the committed ones
// with the research form's, the wider list's and (once it is on main) the plain wording's held on for this process only.

import { contextNow, inForm, seam, searchThroughSeam, sendThroughSeam } from './seams.mjs';
import { holdWordingOn } from './wording.mjs';

const isPlayer = (uid) => typeof uid === 'string' && uid !== '' && uid === seam.uid;
export const gateAllowlist = () => ({ isCockpitOwnerAllowlisted: isPlayer });
export const gateIdeaRecords = () => ({ hypothesisRecordsOnFor: isPlayer });
export const gateSecurity = () => ({ applySecurityMiddleware: () => false });
export const auth = () => ({ requireAuth: async (req, res) => { if (!seam.uid) { res.status(401).json({ error: 'unauthorized' }); return null; } return { uid: seam.uid }; } });
export const store = () => ({ getFirebaseAdmin: () => contextNow()?.kase?.db ?? null });
export const shadowLog = () => ({ logConversation: async (record) => { contextNow()?.kase?.logs.push(JSON.parse(JSON.stringify(record))); return true; } });
export const vercelFunctions = () => ({ waitUntil: (p) => p });

/**
 * The model SDK, its client's `messages.create` through the cap; everything else the SDK's own. The client never retries
 * by itself (the app builds it so too): one cap check is one request.
 */
export function anthropicSdk(real) {
  const Real = real.default;
  class Seamed extends Real {
    constructor(options) {
      // fetch is looked up at each request, never kept from construction, so the guard sees every model request
      super({ ...options, maxRetries: 0, fetch: (url, init) => globalThis.fetch(url, init) });
      const inner = this.messages.create.bind(this.messages);
      this.messages.create = (body, opts) => sendThroughSeam(body, opts, inner);
    }
  }
  return { ...real, default: Seamed, Anthropic: Seamed };
}

/** exaClient.js, its `queryExa` through the cap. */
export const exaClient = (real) => ({ ...real, queryExa: (body, opts) => searchThroughSeam(body, opts, real.queryExa) });

/** The two switches the sitting needs, held on for this process: the research form's (it ships off) and the wider list's. */
export const HELD_SWITCHES = Object.freeze({ SHARED_RESEARCH_FORM_MODE: 'allowlist', SHARED_RESEARCH_UNIVERSE_MODE: 'on' });
export const formFlags = (real) => ({ ...real, ...HELD_SWITCHES });
/** Which of the two this process does not hold (by name), read from the switches' file as the app sees it. */
export const switchesNotHeld = (flags) => Object.entries(HELD_SWITCHES).filter(([name, value]) => flags?.[name] !== value).map(([name]) => name);
/**
 * The plain wording's switch (wording.mjs says whether its name is known). What this process gave the app is kept: the
 * run's check reads the switch as the app got it, and null when the app never asked for the file.
 */
let wordingFlags = null;
export const plainLinesFlags = (real) => { wordingFlags = holdWordingOn(real); return wordingFlags; };
export const wordingFlagsGiven = () => wordingFlags;

/** A run's advance, each form's step run inside that form's own context. What it hands and answers is the app's own. */
export const directionAdvance = (real) => ({
  ...real,
  advanceRun: (asked, { step }) => real.advanceRun(asked, { step: (body, ctx) => inForm(body, () => step(body, ctx)) }),
});

/** formMarket.js, from the snapshot the run holds. With none, a read is answered as not known, never fetched. */
const noted = (read) => async (asked) => {
  if (!seam.market) return { ok: false, reason: 'no_snapshot' };
  return seam.market[read](asked);
};
export const formMarket = () => ({ readLastClose: noted('readLastClose'), readEarningsDates: noted('readEarningsDates') });
/** Where the snapshot's reader notes each read: on the case and the form that asked. */
export const noteMarketRead = (what) => { const now = contextNow(); now?.kase?.market.push({ ...what, sessionId: now.form?.sessionId ?? null }); };
