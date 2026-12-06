// src/components/Research/Sheet/sheetViewer.js
//
// THE VIEWER'S OWN VERDICT — the research modal outside a battle (the follow-up
// build of 2 Dec 2026, OB-1 – OB-5; spec docs/specs/CHART_READ_SPEC_V1.md V1.2).
// Under RESEARCH_MODAL_SHEET_MODE 'allowlist' the per-battle verdict
// (sheetGate.js useSheetModeForBattle → cockpit-status) needs a battle the
// player owns; a stock opened from Search, Explore, the news, the Forge, the
// Film Room or the League has none. This asks the server ONE question for the
// signed-in player — GET /api/research/sheet-viewer → { allowlisted } — and
// keeps the answer for the page's life.
//
// WHEN IT ASKS (OB-4; VW-2, build prompt of 4 Dec 2026): SheetViewerAsk (mounted
// once at the app root, inside UserProvider) calls startSheetViewerVerdict with
// the signed-in uid. It asks only when RESEARCH_MODAL_SHEET_MODE or
// CHART_LEVELS_MODE reads 'allowlist' at that moment — never while both read
// 'off' or 'on', never signed out — once per uid per page life (a re-render, a
// remount or a second caller share the one answer; a new uid asks again). The
// levels card reads the same answer (chartLevelsMode.js, VW-1).
//
// THREE ANSWERS (VW-6, build prompt of 5 Dec 2026, founder Q-4; it replaces
// R-82): a yes (a 200 saying `allowlisted: true`), a no (any other 200 answer)
// and a failed ask (no 200 — a refusal, a server or network failure, or an
// unreadable body — or nothing asked, the token not the uid's). A yes and a no
// are kept for the uid's page life. After a failed ask the next modal that
// opens asks again (retrySheetViewerVerdict, from the modal's mount): at most
// one ask in flight, never a loop, never a timer. That modal read its verdict
// before the retry, so it shows no Levels card (VW-3); the next one reads the
// answer. Every reader reads a failure as a no until a yes lands: the
// server's silence is not a yes.
//
// HOW IT IS READ: the modal reads sheetViewerVerdict() ONCE, when it opens, and
// keeps that for its life — a modal opened before the answer lands shows
// today's modal and never changes while open.
//
// WHOSE ANSWER (review L1-2, L1-3): the route answers for the token's owner, and
// the auth fetch sends the token of whoever Firebase holds NOW — which can be
// ahead of UserContext's uid (another tab signs in while the context's user
// document is read). So it asks only when Firebase's user is the uid it asks
// about, and a kept yes reads true only while that uid is still Firebase's user
// (a modal mounting in the same render as a change of account, before the
// root's effect hands over the new uid, reads no).
//
// Client only (it imports the auth fetch); the server reads the flag through
// sheetMode.js and the list through callRecords/mode.js, never this file.

import { resolveSheetMode } from './sheetMode.js';
import { resolveChartLevelsMode } from './chartLevelsMode.js';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import { auth } from '../../../firebase/config';

export const SHEET_VIEWER_PATH = '/api/research/sheet-viewer';

// VW-6: the kept answer of a failed ask — read as a no everywhere until a yes lands.
const FAILED = 'failed';
const state = { uid: null, verdict: undefined, pending: null }; // verdict: undefined | true | false | FAILED

/** The signed-in Firebase user's uid — whose token the auth fetch sends — or null. */
function tokenUid() {
  try {
    const uid = auth?.currentUser?.uid;
    return typeof uid === 'string' && uid.length > 0 ? uid : null;
  } catch {
    return null;
  }
}

/**
 * The one request: true on a 200 whose body says `allowlisted: true`, false on any other 200 answer (a no). Anything
 * else — no response, not a 200, a body that is not JSON — throws: a failed ask (VW-6).
 */
async function requestSheetViewer() {
  const res = await fetchWithAuth(SHEET_VIEWER_PATH, { method: 'GET', cache: 'no-store' });
  if (!res || res.ok !== true) throw new Error('sheet-viewer: no answer');
  const body = await res.json();
  return body?.allowlisted === true;
}

/**
 * Ask once for `id` (only where Firebase's user is `id`: else nothing is asked, a failed ask) and keep what lands —
 * a yes, a no, or FAILED (a throw or a rejection) — while `id` is still the asked uid and this is still the ask out.
 * Resolves to true only on a yes. Never throws.
 */
function ask(id, request) {
  const p = Promise.resolve()
    .then(() => { if (tokenUid() !== id) throw new Error('sheet-viewer: not the token\'s uid'); return request(); })
    .then((v) => v === true, () => FAILED)
    .then((v) => {
      if (state.uid === id && state.pending === p) { state.verdict = v; state.pending = null; }
      return v === true;
    });
  state.pending = p;
  return p;
}

/**
 * Ask for this signed-in player's verdict, once per uid per page life, and only
 * while the sheet's or the levels' flag reads 'allowlist' (VW-2). Signed out (no
 * uid): the kept answer is dropped and nothing is asked. Never throws.
 *
 * @param {string|null} uid
 * @param {{ request?: () => Promise<boolean> }} [opts]  `request` is a test seam (a throw or a rejection: a failed ask)
 * @returns {Promise<boolean|undefined>} the answer, true only on a yes (undefined when nothing was asked)
 */
export function startSheetViewerVerdict(uid, { request = requestSheetViewer } = {}) {
  const id = typeof uid === 'string' && uid.length > 0 ? uid : null;
  if (id === null) {
    state.uid = null; state.verdict = undefined; state.pending = null;
    return Promise.resolve(undefined);
  }
  if (resolveSheetMode() !== 'allowlist' && resolveChartLevelsMode() !== 'allowlist') return Promise.resolve(undefined);
  if (state.uid === id) return state.pending ?? Promise.resolve(state.verdict === true);
  state.uid = id; state.verdict = undefined;
  return ask(id, request);
}

/**
 * VW-6 (build prompt of 5 Dec 2026, founder Q-4): a modal's open — after a failed ask, ask again for the same uid. Never
 * while an ask is out (at most one in flight), never after a yes or a no (kept for the page life), never signed out, and
 * only while the sheet's or the levels' flag reads 'allowlist' (VW-2). Nothing repeats it — no loop, no timer: the next
 * modal that opens is the next chance. Never throws.
 *
 * @param {{ request?: () => Promise<boolean> }} [opts]  `request` is a test seam
 * @returns {Promise<boolean|undefined>} the answer, true only on a yes (undefined when nothing was asked)
 */
export function retrySheetViewerVerdict({ request = requestSheetViewer } = {}) {
  if (state.uid === null || state.verdict !== FAILED || state.pending) return Promise.resolve(undefined);
  if (resolveSheetMode() !== 'allowlist' && resolveChartLevelsMode() !== 'allowlist') return Promise.resolve(undefined);
  return ask(state.uid, request);
}

/**
 * The signed-in player's verdict as it stands now: true only once a yes has landed,
 * and only while the uid it was asked for is still the signed-in Firebase user.
 */
export function sheetViewerVerdict() {
  return state.verdict === true && tokenUid() === state.uid;
}

/** Tests only: forget the page's answer. */
export function resetSheetViewerVerdict() {
  state.uid = null; state.verdict = undefined; state.pending = null;
}
