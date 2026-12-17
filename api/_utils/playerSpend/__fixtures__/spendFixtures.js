// api/_utils/playerSpend/__fixtures__/spendFixtures.js
//
// Shared test values for the player's ledger (beta task 2.3). Every amount is derived from limits.js and the price
// table, never typed: the limit's figures are pinned only in limits.pin.test.js.

import { emptyMonthOf, PLAYER_SPEND_VERSION } from '../ledger.js';
import { PLAYER_SPEND_LIMITS, RESERVE_LINE, SEARCH_SET_ASIDE_USD } from '../limits.js';
import { nanosOf, usdOf, maxCallChargeMicros, incurredChargeNanos, NANOS_PER_MICRO } from '../money.js';
import { priceUsage } from '../../modelPriceTable.js';

export const SET = PLAYER_SPEND_LIMITS;
export const UID = 'u1';
/** The form's step as session 2 will reserve it: two attempts at ruling 1's ceilings, no cache, no server tool. */
export const MODEL = Object.freeze({ id: 'claude-sonnet-5-5', maxInputTokens: 47_684, maxOutputTokens: 2_000, attempts: 2, cacheTtl: 'none', serverTools: Object.freeze([]) });
export const RUNNING = Object.freeze({ running: true, state: 'missing' });
export const DEC = '2026-12-17T15:00:00.000Z';            // 17 Dec, 10:00 AM Eastern
export const NOV_LAST = '2026-12-01T04:59:59.999Z';       // 30 Nov, 11:59:59.999 PM Eastern
export const DEC_FIRST = '2026-12-01T05:00:00.000Z';      // 1 Dec, midnight Eastern
/** One attempt's maximum, in nano-dollars. */
export const ATTEMPT = maxCallChargeMicros({ modelId: MODEL.id, maxInputTokens: MODEL.maxInputTokens, maxOutputTokens: MODEL.maxOutputTokens }) * NANOS_PER_MICRO;
/** One search's set-aside, in nano-dollars. */
export const SET_ASIDE = nanosOf(SEARCH_SET_ASIDE_USD);
/** One step's maximum: two attempts and one search. */
export const STEP = MODEL.attempts * ATTEMPT + SET_ASIDE;
export const at = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
export const usd = (n) => usdOf(n);
export const N = (v) => nanosOf(v);

export const argsOf = (over = {}) => ({ uid: UID, opId: 'op-1', line: 'research_forms', purpose: 'form_step', sessionId: 's1', model: MODEL, searches: 1, nowIso: DEC, ...over });
/** A set derived from the set in force (never typed): its name, version, total and lines replaced as asked. */
export const setOf = ({ name = 'derived', version = 2, totalUsd = SET.totalUsd, lines = {} } = {}) => ({ name, version, totalUsd, lines: { ...SET.lines, ...lines } });
export const usageOf = (inputTokens = 12_000, outputTokens = 900) => ({ inputTokens, outputTokens });
/** What the table charges for a usage, in nano-dollars. */
export const priced = (u) => incurredChargeNanos(priceUsage(MODEL.id, { input_tokens: u.inputTokens, output_tokens: u.outputTokens }).estUsd);
export const lineLimit = (line) => nanosOf(SET.lines[line]);
export const reserveLimit = nanosOf(SET.lines[RESERVE_LINE]);

/** A ledger with settled money already on its lines: { line: [nanos, nanosFromReserve] }. */
export function ledgerWith(settled, { uid = UID, month = '2026-12', set = SET } = {}) {
  const cur = emptyMonthOf(month, set);
  let total = 0;
  for (const [line, [n, fromReserve = 0]] of Object.entries(settled)) {
    cur.lines[line] = { ...cur.lines[line], reservations: 1, settledUsd: usdOf(n), settledFromReserveUsd: usdOf(fromReserve) };
    total += n;
  }
  cur.settledUsd = usdOf(total);
  return { v: PLAYER_SPEND_VERSION, uid, current: cur, lastMonth: null, open: {}, updatedAt: '2026-12-10T15:00:00.000Z' };
}
