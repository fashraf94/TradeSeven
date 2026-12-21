// api/_utils/dailyBars/factsRun.js
//
// Beta task 5.1, session 2 — ONE NIGHT'S FACTS, read, computed and stored (ruling 5 of 17 Dec 2026). Used by the
// nightly run (run.js) and the backfill (scripts/daily-bars-backfill.mjs); the facts themselves are facts.js, pure.
//
// WHEN. A night's facts are computed only when the night and every session its longest window reaches (121 before
// it, never before 2 Jan 2026) are `complete`, and every night of the window kept with no splits file holds its
// ratio scan: a window resting on a night still partial or failed would freeze a gap that is the store's, not the
// stock's, and one resting on a night not yet scanned would freeze every split there as unknown. Until then the
// night's facts are `waiting`, with the nights not complete and the nights not scanned.
//
// HOW. The funds first (their histories serve every stock's sector fact), then the stocks in chunks of FACTS_CHUNK,
// each chunk's yearly documents read once (`bars` and `splits` only). Each symbol's facts are kept compact; the list
// rank is set once every swing is known (facts.js rankSwings). Then each symbol's document is CREATED ONCE (frozen as
// computed: one already there is left as it is) and the night's count is added to the night, once.

import { FACT_WINDOWS, FACTS_CHUNK, FIRST_SESSION } from './constants.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, sectorFundOf } from './list.js';
import { historyOf, sessionsBack, symbolFactsOf, rankSwings, factsDocOf, factsCountOf } from './facts.js';
import { readNights, readSplitAnswers, createFactsDocs, recordNightFacts } from './store.js';

/** The longest window, in sessions: the nights a night's facts rest on. */
export const LONGEST_WINDOW = Math.max(...Object.values(FACT_WINDOWS));
const FUNDS = Object.freeze([...SECTOR_FUNDS, ...MARKET_FUNDS]);
/** A chunk's read stops this long before the deadline (one chunk reads at most 2 × FACTS_CHUNK documents). */
export const FACTS_CHUNK_RESERVE_MS = 30_000;

/**
 * A night's readiness (pure) from nights already read (readNightAnswers over sessions holding its window): the
 * sessions its facts rest on, their nights, the ones not complete, and the ones kept with no splits file whose ratio
 * scan is not stored (the window's oldest session needs no split answer: a split dated there restates nothing).
 * `waiting`: both lists; the facts are computed only when it is empty.
 */
export function factsReadinessOf(session, answers) {
  const sessions = sessionsBack(session, LONGEST_WINDOW);
  const nights = new Map(sessions.map((s) => [s, answers.get(s) ?? null]));
  const notComplete = sessions.filter((s) => nights.get(s)?.status !== 'complete');
  const unscanned = sessions.slice(0, -1).filter((s) => {
    const n = nights.get(s);
    return n?.status === 'complete' && n.splits?.held !== true && n.splits?.by === 'ratio_check' && !n.splits.scan;
  });
  return { sessions, nights, notComplete, unscanned, waiting: [...notComplete, ...unscanned] };
}

/**
 * factsReadinessOf, read from the store. A session whose splits file is held answers from that file (its rejected rows
 * and its stated splits by symbol), whatever its night document says: the backfill may fetch a night's splits file
 * after the night was recorded (a change of basis next to a night it refetched).
 */
export async function factsReadiness(db, session) {
  return factsReadinessOf(session, await readNightAnswers(db, sessionsBack(session, LONGEST_WINDOW)));
}

/** The nights' documents for `sessions`, each night's `splits` answered by its held splits file where there is one. */
export async function readNightAnswers(db, sessions) {
  const docs = await readNights(db, sessions);
  const files = await readSplitAnswers(db, sessions);
  return new Map(sessions.map((s) => {
    const n = docs.get(s);
    if (n) return [s, { ...n, splits: files.get(s) ?? n.splits ?? null }];
    return [s, files.has(s) ? { splits: files.get(s) } : null];
  }));
}

/** The years `sessions` span, oldest first. */
const yearsOf = (sessions) => [...new Set(sessions.map((s) => s.slice(0, 4)))].sort();

/**
 * Each symbol's history (facts.js historyOf) from its yearly documents for the years `sessions` span; and whether it
 * holds a document for the year before them (its symbol field only), so a stock that lacks the first sessions of a year
 * has a gap there, not a first bar after it (`heldBefore`), whatever night is asked.
 */
export async function readHistories(db, symbols, sessions) {
  const years = yearsOf(sessions);
  const before = String(Number(years[0]) - 1);
  const refs = symbols.flatMap((s) => years.map((y) => db.collection('dailyBars').doc(`${s}_${y}`)));
  const snaps = refs.length ? await db.getAll(...refs, { fieldMask: ['symbol', 'bars', 'splits'] }) : [];
  const priorRefs = before >= FIRST_SESSION.slice(0, 4) ? symbols.map((s) => db.collection('dailyBars').doc(`${s}_${before}`)) : [];
  const priors = priorRefs.length ? await db.getAll(...priorRefs, { fieldMask: ['symbol'] }) : [];
  const out = new Map();
  symbols.forEach((s, i) => {
    const bars = [];
    const splits = [];
    years.forEach((y, k) => {
      const snap = snaps[i * years.length + k];
      const data = snap?.exists ? snap.data() : null;
      if (!data) return;
      for (const [date, bar] of Object.entries(data.bars ?? {})) bars.push({ date, ...bar });
      for (const [date, split] of Object.entries(data.splits ?? {})) splits.push({ ...split, date });
    });
    out.set(s, historyOf({ symbol: s, bars, splits, heldBefore: priors[i]?.exists === true }));
  });
  return out;
}

/**
 * readHistories through a cache (the backfill's, for its facts nights: each yearly document read once a sitting, not
 * once a night). Keyed by symbol and the years read; a history read before the store changed must not be used after
 * (the backfill makes its cache after its last write of bars and splits).
 */
async function historiesThrough(db, symbols, sessions, cache) {
  if (!cache) return readHistories(db, symbols, sessions);
  const years = yearsOf(sessions).join(',');
  const keyOf = (s) => `${s}|${years}`;
  const missing = symbols.filter((s) => !cache.has(keyOf(s)));
  if (missing.length > 0) for (const [s, h] of await readHistories(db, missing, sessions)) cache.set(keyOf(s), h);
  return new Map(symbols.map((s) => [s, cache.get(keyOf(s))]));
}

/**
 * Compute one night's facts for the whole list (no write). `nights`: the nights' documents (factsReadiness). Stops
 * before a chunk when the deadline is near (`done: false`). `cache`: see historiesThrough (the nightly run passes none).
 *
 * @returns {Promise<{ done: boolean, results?: object[], count?: object }>}
 */
export async function computeNightFacts(db, session, { nights, deadlineMs = Infinity, clockMs = () => Date.now(), chunk = FACTS_CHUNK, stocks = LIST_STOCKS, cache = null } = {}) {
  const sessions = sessionsBack(session, LONGEST_WINDOW);
  const funds = await historiesThrough(db, FUNDS, sessions, cache);
  const results = FUNDS.map((f) => symbolFactsOf({ symbol: f, session, history: funds.get(f), nights }));
  for (let i = 0; i < stocks.length; i += chunk) {
    if (clockMs() > deadlineMs - FACTS_CHUNK_RESERVE_MS) return { done: false };
    const part = stocks.slice(i, i + chunk);
    const histories = await historiesThrough(db, part, sessions, cache);
    for (const s of part) results.push(symbolFactsOf({ symbol: s, session, history: histories.get(s), nights, fundHistory: funds.get(sectorFundOf(s)) ?? null }));
  }
  rankSwings(results);
  return { done: true, results, count: factsCountOf(results) };
}

/**
 * Store a night's computed facts: each symbol's document created once, then the night's count added once.
 * `reconstruction`: the backfill's nights are later reconstructions (Q-6), the nightly run's are not.
 */
export async function storeNightFacts(db, session, { results, count, computedAt, reconstruction }) {
  const docs = results.map((result) => factsDocOf({ session, result, computedAt, reconstruction }));
  const written = await createFactsDocs(db, docs);
  const facts = { status: 'complete', computedAt, reconstruction: reconstruction === true, windows: FACT_WINDOWS, count, docs: written };
  const night = await recordNightFacts(db, session, facts);
  return { ...written, night };
}
