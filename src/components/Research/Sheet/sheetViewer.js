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
// remount or a second caller share the one answer; a new uid asks again). A
// failed or refused ask reads false: the server's silence is not a yes. The
// levels card reads the same answer (chartLevelsMode.js, VW-1).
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

const state = { uid: null, verdict: undefined, pending: null };

/** The signed-in Firebase user's uid — whose token the auth fetch sends — or null. */
function tokenUid() {
  try {
    const uid = auth?.currentUser?.uid;
    return typeof uid === 'string' && uid.length > 0 ? uid : null;
  } catch {
    return null;
  }
}

/** The one request: true only on a 200 whose body says `allowlisted: true`. */
async function requestSheetViewer() {
  const res = await fetchWithAuth(SHEET_VIEWER_PATH, { method: 'GET', cache: 'no-store' });
  if (!res || res.ok !== true) return false;
  const body = await res.json().catch(() => null);
  return body?.allowlisted === true;
}

/**
 * Ask for this signed-in player's verdict, once per uid per page life, and only
 * while the sheet's or the levels' flag reads 'allowlist' (VW-2). Signed out (no
 * uid): the kept answer is dropped and nothing is asked. Never throws.
 *
 * @param {string|null} uid
 * @param {{ request?: () => Promise<boolean> }} [opts]  `request` is a test seam
 * @returns {Promise<boolean|undefined>} the answer (undefined when nothing was asked)
 */
export function startSheetViewerVerdict(uid, { request = requestSheetViewer } = {}) {
  const id = typeof uid === 'string' && uid.length > 0 ? uid : null;
  if (id === null) {
    state.uid = null; state.verdict = undefined; state.pending = null;
    return Promise.resolve(undefined);
  }
  if (resolveSheetMode() !== 'allowlist' && resolveChartLevelsMode() !== 'allowlist') return Promise.resolve(undefined);
  if (state.uid === id) return state.pending ?? Promise.resolve(state.verdict);
  state.uid = id; state.verdict = undefined;
  const p = Promise.resolve()
    .then(() => (tokenUid() === id ? request() : false))
    .then((v) => v === true)
    .catch(() => false)
    .then((v) => {
      if (state.uid === id) { state.verdict = v; state.pending = null; }
      return v;
    });
  state.pending = p;
  return p;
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
