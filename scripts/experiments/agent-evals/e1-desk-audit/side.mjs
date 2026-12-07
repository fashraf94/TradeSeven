// scripts/experiments/agent-evals/e1-desk-audit/side.mjs
//
// E1, the desk audit — THE SIDE COLUMN (prompt §6), never a reading. Pure.
//
// "Daily open to close, lines ignored, not the book's 10:00 fill." A name bought at the daily open of session 1 (the
// first saved session after the night) and held to the close of session 11 (ten sessions later: the short slot's
// review session, windows.js ideaSchedule, is ten sessions after its start), equal weight, its price line ignored:
//   return = (raw close ÷ raw open on session 1) × (adjusted close on session 11 ÷ adjusted close on session 1) − 1
// The first factor is one day's raw prices; the second carries any split or dividend between sessions 1 and 11 through
// EODHD's adjusted closes. The same for the name's sector fund (rankingConfig.js TICKER_TO_SECTOR); the figure is the
// name's return less its fund's, in percentage points. Null when a bar or a price is missing.

import { sessionsAfter, ELIGIBLE_AFTER } from './sources.mjs';
import { rowOn, fundOfStock } from './table.mjs';

const isPos = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The hold's return for one payload between two sessions, or null. */
export function holdReturn(payload, s1, s11) {
  const a = rowOn(payload, s1);
  const b = rowOn(payload, s11);
  if (!a || !b || !isPos(a.open) || !isPos(a.close) || !isPos(a.adjusted_close) || !isPos(b.adjusted_close)) return null;
  return (a.close / a.open) * (b.adjusted_close / a.adjusted_close) - 1;
}

/** The two sessions of the hold for a night: session 1 and session 11 after it (from the market symbol's saved dates). */
export function holdSessionsOf(spyPayload, night) {
  const after = sessionsAfter(spyPayload, night);
  return after.length >= ELIGIBLE_AFTER ? { s1: after[0], s11: after[ELIGIBLE_AFTER - 1] } : null;
}

/** Every listed name's side figure for a night: { ret, fundRet, excess (points) }, null pieces where missing. */
export function sideTableOf({ night, symbols, payloadOf, spyPayload }) {
  const h = holdSessionsOf(spyPayload, night);
  const out = {};
  for (const s of symbols) {
    const fund = fundOfStock(s);
    const ret = h ? holdReturn(payloadOf(s), h.s1, h.s11) : null;
    const fundRet = h && fund ? holdReturn(payloadOf(fund), h.s1, h.s11) : null;
    out[s] = { ret, fundRet, excess: ret !== null && fundRet !== null ? (ret - fundRet) * 100 : null };
  }
  return { sessions: h, bySymbol: out };
}
