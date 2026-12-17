// api/_utils/playerSpend/money.js
//
// THE SHARED MONEY HELPERS (beta task 2.3, rule 5; ruling 8, the add-only form). The Practice Field's spend.js holds
// the exact money arithmetic its $3-a-book limit runs on. This module shares it without copying it: spend.js gained one
// appended export line and nothing else, and every helper and constant here is spend.js's own, re-exported.
//
//   nanosOf              a USD figure the ledger wrote, as whole nano-dollars (a unit conversion, never a rounding)
//   usdOf                whole nano-dollars as USD
//   incurredChargeNanos  what a call cost, as whole nano-dollars, never rounded down
//   maxCallChargeMicros  the most one model call can cost, rounded UP to the micro-dollar (null when unpriced)
//   spendMonthOf         the Eastern calendar month (YYYY-MM) of an instant
//   isInstant            an ISO instant with its own offset
//   OP_ID                the shape of a safe operation id (a document id Firestore does not reserve)
//   NANOS_PER_MICRO      nano-dollars in a micro-dollar (maxCallChargeMicros answers in micro-dollars)
//   PRICED_CACHE_TTLS    the cache uses the price table prices ('none', '5m'); a 1-hour cache write is not priced
//
// Every rounding the player's ledger does goes through these. The ledger's own modules call no Math.round, Math.ceil
// or Math.floor.

export {
  nanosOf, usdOf, incurredChargeNanos, maxCallChargeMicros, spendMonthOf, isInstant, OP_ID, NANOS_PER_MICRO, PRICED_CACHE_TTLS,
} from '../practiceField/spend.js';
