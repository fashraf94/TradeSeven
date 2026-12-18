// api/_utils/dailyBars/constants.js
//
// Beta task 5.1, session 1 — the nightly prices: THE NUMBERS. Build prompt of 16 Dec 2026 ("nightly prices and risk
// facts for the whole list"), its Phase 0 report (docs/audits/20261216_PHASE0_NIGHTLY_BARS.md) and
// the founder's rulings Q-1 to Q-13 of the same evening. Pure: no imports. Every window, cutoff and limit the store and
// the nightly job use is named here, so a reader can find it and a test can pin it; three margins are named where they
// are used instead: run.js FACTS_RESERVE_MS, factsRun.js FACTS_CHUNK_RESERVE_MS and splits.js BASIS_SEARCH_DAYS.

/** The shape of every document this store writes. */
export const SCHEMA_VERSION = 1;

/** The source stamped on every bar: the vendor's whole-market file for one session, asked for by its date. */
export const SOURCE = 'eodhd/eod-bulk-last-day/US';

/** The vendor's base address. The key is added by fetch.js alone and never stored, logged or returned. */
export const VENDOR_BASE = 'https://eodhd.com/api';

/**
 * The five collections, all server-only (an explicit deny block each in firestore.rules). store.js writes each by
 * its literal name, so the protected-store scan can resolve the plain writes; constants.test.js pins that the two
 * spellings agree.
 *   dailyBarFiles/{session}         the night's file: our rows exactly as fetched, the whole file's size and hash
 *   dailyBars/{symbol}_{year}       one stock's run of bars for one year, keyed by session date, with its splits
 *   dailyBarNights/{session}        the night's status and its count
 *   dailyRiskFacts/{session}_{sym}  one stock's facts for one night, frozen as computed (session 2)
 *   dailySplitFiles/{id}            a splits answer exactly as fetched (session 2, ruling 2 of 17 Dec 2026): the
 *                                   night's splits file ({session}), or one stock's splits list asked for by the
 *                                   backfill (symbol_{SYMBOL}_{from}_{to}: the range asked for, from 2 Jan 2026 to the
 *                                   latest date the list must cover)
 */
export const COLLECTIONS = Object.freeze({
  files: 'dailyBarFiles',
  bars: 'dailyBars',
  nights: 'dailyBarNights',
  facts: 'dailyRiskFacts',
  splitFiles: 'dailySplitFiles',
});

/** The first session the store holds (the build prompt: nothing before 2026; 1 Jan 2026 was a holiday). */
export const FIRST_SESSION = '2026-01-02';
export const FIRST_YEAR = 2026;

/** The cron (vercel.json): Tuesday to Saturday, 10:15 and 11:15 UTC = 4:15 and 5:15 AM Central standard time. */
export const CRON_PATH = '/api/cron/daily-bars';
export const CRON_SCHEDULE = '15 10,11 * * 2-6';
/** The handler's maxDuration, in seconds (its config; pinned). */
export const MAX_DURATION_S = 300;

/** One run stops starting new work after this long, so it ends well inside MAX_DURATION_S. */
export const RUN_BUDGET_MS = 240_000;
/** One download may take this long before it is abandoned. */
export const DOWNLOAD_TIMEOUT_MS = 90_000;
/** A new download starts only with at least this much of the budget left (its timeout, and time to write). */
export const DOWNLOAD_RESERVE_MS = DOWNLOAD_TIMEOUT_MS + 30_000;
/** A new chunk of stock writes starts only with at least this much of the budget left. */
export const WRITE_RESERVE_MS = 20_000;

/** Each run looks at the latest completed session and the ones before it, this many in all, and repairs any not complete. */
export const LOOKBACK_SESSIONS = 5;
/**
 * At most this many downloads in one run. Each is one vendor request for one session's whole file, of either kind: a
 * night needs its prices file and its splits file (ruling 2 of 17 Dec 2026), so this is two nights' worth.
 */
export const MAX_DOWNLOADS_PER_RUN = 4;

/**
 * A session's file is asked for only this long after its close. The vendor's finishing time is not recorded
 * anywhere in the repo (ASSUMED); the scheduled runs come about 13 hours after the close, and a hand-triggered run
 * earlier in the evening asks for the session before. That the file is final by then is ASSUMED, so the ready check
 * below also looks at the file itself before anything is frozen.
 */
export const FILE_FINAL_AFTER_MS = 8 * 60 * 60 * 1000;

/**
 * THE READY CHECK. A downloaded file is frozen as the night's file only when all three hold; otherwise nothing is
 * frozen, the night is marked failed (`file_not_ready`, with the counts and the refused file's size and hash), and a
 * later run asks again:
 *   - every one of the 16 funds has a row dated the session (they trade every session; one still on the day before
 *     means the file is not the session's yet);
 *   - at least MIN_SHARE_DATED of the 2,469 stocks have a row dated the session;
 *   - at most MAX_SHARE_STALE of them have a row dated another day (an unfinished file shows as rows still on the day
 *     before; a stock with no row at all is the ordinary gap of a name that did not trade, and is not counted here).
 * The 9 Dec file held a dated close for 2,455 of the 2,469 (99.4%). Both shares are ASSUMED and provisional: run stop
 * 1 measures the real ones.
 */
export const MIN_SHARE_DATED = 0.9;
export const MAX_SHARE_STALE = 0.02;

/** `latestFetchableSession` walks back at most this many calendar days to find a session whose file is final. */
export const LATEST_SEARCH_DAYS = 15;

/**
 * A `partial` night (its file is stored; the budget ran out, a write failed or its splits file is not held) older than
 * the lookback is still finished by a later run, from its stored prices file, with no prices download (its splits file
 * is asked for if not held, within the run's download limits): at most this many such nights a run, oldest first,
 * after the lookback's own nights. A `failed` night older than the lookback has no stored file; the backfill script
 * (session 2) asks for it again.
 */
export const RESUME_OLDER_LIMIT = 5;
/** The run looks at up to this many `partial` nights to find the RESUME_OLDER_LIMIT it resumes. */
export const RESUME_OLDER_SCAN = 20;
/**
 * A `partial` night older than the lookback whose splits download has been made this many times without being kept
 * (its runs' reasons; a refusal by the run's own limits costs no call and is not counted) is not asked again by the
 * nightly run: a past date's answer does not change, and each ask is 100 calls. The run's line says so; the backfill
 * or the founder finishes it.
 */
export const OLDER_SPLITS_TRIES = 3;

/** Stock writes go in transactions of this many symbols. */
export const WRITE_CHUNK = 200;

/** The night's file document refuses to hold more than this many bytes of rows (one document holds at most 1 MiB). */
export const MAX_ROWS_JSON_BYTES = 900_000;

/** Why a symbol on our lists has no bar for a night. */
export const LACK_REASONS = Object.freeze(['not_in_file', 'duplicate_rows', 'stale_date', 'unusable_price']);

/** A night's status. Only `complete` is final; a run never writes over it. */
export const NIGHT_STATUSES = Object.freeze(['complete', 'partial', 'failed']);

/** A stored bar's fields. The four prices and the volume are the raw basis (FD-P3-2); adjustedClose is kept beside them. */
export const BAR_FIELDS = Object.freeze(['open', 'high', 'low', 'close', 'volume', 'adjustedClose', 'fetchedAt', 'source']);
/** A difference between two fetches of the same day is a change in one of these (founder ruling Q-11). */
export const RAW_FIELDS = Object.freeze(['open', 'high', 'low', 'close', 'volume']);

/** The prefix of the run's one log line (and of the stock-write failure line). Never followed by the key. */
export const LOG_PREFIX = '[dailyBars]';

// ── Session 2 (the founder's go of 17 Dec 2026, rulings 1 to 10) ────────────────────────────────────────────────────

/** The night's splits file: the same whole-market download, its splits form (ruling 2, Q-2 (a)). */
export const SPLITS_SOURCE = 'eodhd/eod-bulk-last-day/US?type=splits';
/** One stock's own splits list, asked for by the backfill only for a stock the ratio scan flags (§2: the split history). */
export const SYMBOL_SPLITS_SOURCE = 'eodhd/splits';

/**
 * What a vendor request costs, in the vendor's calls. Measured at run stop 1 (17 Dec 2026, the usage counter read
 * between every request): a whole-market file of either kind 100, a usage-counter read 0. A stock's own splits list is
 * ASSUMED 1 (the call census, docs/audits/20261007_EODHD_CALL_CENSUS.md:45, counts the /splits family at 1 per
 * request); the backfill measures its first one by the counter and stops if it is not 1.
 */
export const CALLS = Object.freeze({ file: 100, usage: 0, symbolSplits: 1 });

/**
 * THE FACTS' WINDOWS, in bars (provisional named constants, Q-4 of 16 Dec 2026, for the mathematics owner to rule).
 *   swing           15 bars: 14 true ranges, as the game's own calculateATR takes them
 *   move            2 bars: tonight's close against the session before
 *   unusualMove     122 bars: tonight's move against the 120 moves before it, each needing its own prior close
 *   overnightDrops  121 bars: 120 overnight moves (open against the prior close)
 *   dollarVolume    20 bars, tonight included
 */
export const FACT_WINDOWS = Object.freeze({ swing: 15, move: 2, unusualMove: 122, overnightDrops: 121, dollarVolume: 20 });
/** The true ranges in the swing (calculateATR's period). */
export const ATR_PERIOD = 14;
/** The unusual move's line: the third-largest of the 120 prior moves. Beating it means beating 118 of 120 ("about 59 of 60"). */
export const UNUSUAL_LINE_RANK = 3;
/** How many of the worst overnight moves are kept. */
export const OVERNIGHT_WORST = 3;
/**
 * The liquidity tiers, by the 20-session average dollar volume (provisional, Q-4; the code has no cutoffs of its own).
 * The first tier whose floor the dollar volume reaches is the stock's.
 */
export const LIQUIDITY_TIERS = Object.freeze([
  Object.freeze({ tier: 'deep', min: 250_000_000 }),
  Object.freeze({ tier: 'liquid', min: 50_000_000 }),
  Object.freeze({ tier: 'thin', min: 10_000_000 }),
  Object.freeze({ tier: 'very_thin', min: 0 }),
]);
/** The facts, in the order they are stored. */
export const FACT_NAMES = Object.freeze(['swing', 'swingRank', 'move', 'moveOverSwing', 'unusualMove', 'overnightDrops', 'dollarVolume', 'liquidityTier', 'sectorFund']);
/**
 * Why a fact is missing (facts.js says each in full). Never a default number: a missing fact is said with its reason
 * and what the reason names.
 */
export const FACT_REASONS = Object.freeze([
  'no_bar_tonight', 'too_few_sessions', 'gap_in_window', 'split_in_window', 'splits_unknown', 'unusable_volume', 'too_few_values',
  'zero_swing', 'not_a_stock', 'not_ranked_yet',
]);
/** Facts are stored for this many of the latest backfilled nights, then nightly (Q-6). */
export const BACKFILL_FACT_NIGHTS = 20;
/** The backfill extends each stock's yearly document once per batch of this many sessions (Phase 0, Q8). */
export const BACKFILL_BATCH_SESSIONS = 20;
/** The facts read this many stocks' yearly documents at a time, and create their documents this many at a time. */
export const FACTS_CHUNK = 200;
