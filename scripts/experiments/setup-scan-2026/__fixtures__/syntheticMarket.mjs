// scripts/experiments/setup-scan-2026/__fixtures__/syntheticMarket.mjs
//
// Beta task 5.2, session 2, A MADE-UP MARKET in the shape of the kept prices: real symbols and sessions, invented prices
// (a drift, a swing and a volume for each stock, by a counter hashed with fmix32, so the same call gives the same bytes).
// With a database that answers from it, and fails on anything but the two calls a read may make.

import { evaluateTfEntry, evidenceFor, FUNDS, PARITY_PLAN, parityIdOf, readHistories, readNightAnswers, SESSIONS } from '../source.mjs';

const fmix32 = (h) => {
  let x = h >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
};
/** A number from 0 to 1 for a stock, a day and a use. */
const u = (k, day, use) => fmix32(Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(day + 1, 0x85ebca77) ^ Math.imul(use + 1, 0xc2b2ae3d)) / 4294967296;
const cents = (v) => Math.max(0.01, Math.round(v * 100) / 100);
const FETCHED_AT = '2026-12-21T06:50:00.000Z';

/** One symbol's bars by date. `k`: its number, from which its drift, swing and volume follow. */
export function barsOf(k, dates) {
  const swing = 0.008 + 0.03 * u(k, 0, 9);
  const drift = 0.0024 * u(k, 0, 8) - 0.0002;
  let close = 15 + 200 * u(k, 0, 7);
  const base = 2e5 + 4e6 * u(k, 0, 6) ** 3;
  const bars = {};
  dates.forEach((date, i) => {
    const open = close * (1 + swing * 0.5 * (u(k, i, 1) - 0.5));
    close = open * (1 + drift + swing * 1.6 * (u(k, i, 2) - 0.5));
    const high = Math.max(open, close) * (1 + swing * 0.5 * u(k, i, 3));
    const low = Math.min(open, close) * (1 - swing * 0.5 * u(k, i, 4));
    bars[date] = { open: cents(open), high: cents(high), low: cents(low), close: cents(close), volume: Math.round(base * (0.5 + 1.2 * u(k, i, 5))), adjustedClose: cents(close), fetchedAt: FETCHED_AT, source: 'eodhd/eod-bulk-last-day/US' };
  });
  return bars;
}

/**
 * The documents of a market: path → data (null: an absent document).
 * @param {{ stocks: string[], dates?: string[], change?: (docs: Map<string, object|null>) => void }} a `change` edits them in place
 */
export function marketOf({ stocks, dates = SESSIONS, change = null }) {
  const docs = new Map();
  const symbols = [...stocks, ...FUNDS];
  symbols.forEach((s, i) => docs.set(`dailyBars/${s}_2026`, { symbol: s, year: 2026, bars: barsOf(i, dates), splits: {} }));
  for (const d of SESSIONS) {
    const kept = dates.includes(d);
    docs.set(`dailyBarNights/${d}`, kept ? { session: d, status: 'complete', reason: null, splits: { held: false, by: 'ratio_check', reason: 'backfill', ...(d === SESSIONS[0] ? {} : { scan: { at: FETCHED_AT, indicated: [], unknown: [] } }) }, lacked: {}, list: { version: 'made-up' }, keptBy: 'backfill', file: { fetchedAt: FETCHED_AT }, attempts: [] } : null);
    docs.set(`dailySplitFiles/${d}`, null);
  }
  if (change) change(docs);
  return docs;
}

/** The plan that asks for every document of a market, with the live plan's fields. */
export const planOf = (docs, plan) => plan.map((p) => ({ ...p, ids: [...docs.keys()].filter((k) => k.startsWith(`${p.collection}/`)).map((k) => k.slice(p.collection.length + 1)) }));

const masked = (data, fields) => {
  const out = {};
  for (const f of fields) {
    const [top, sub] = f.split('.');
    if (data[top] === undefined) continue;
    if (sub === undefined) out[top] = structuredClone(data[top]);
    else if (data[top]?.[sub] !== undefined) out[top] = { ...out[top], [sub]: structuredClone(data[top][sub]) };
  }
  return out;
};

/** Data as the database gives it back: every map's fields in its own order (by name), never in the order they were written. */
export const asStored = (v) => (Array.isArray(v) ? v.map(asStored) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, asStored(v[k])])) : v);

/** A database that answers `collection().doc()` and `getAll` from `docs`, records what was asked, and throws on every other call. */
export function databaseOf(docs, { failAfter = Infinity } = {}) {
  const asked = [];
  const only = (name, known) => new Proxy(known, { get: (t, p) => { if (typeof p === 'symbol' || p === 'then') return undefined; if (!(p in t)) throw new Error(`the ${name} was asked for ${String(p)}`); return t[p]; } });
  const db = only('database', {
    collection: (c) => only('collection', { doc: (id) => only('reference', { path: `${c}/${id}` }) }),
    async getAll(...args) {
      const { fieldMask, ...rest } = args.pop();
      if (Object.keys(rest).length > 0) throw new Error('an option was given besides the field mask');
      return args.map((ref) => {
        if (asked.length >= failAfter) throw Object.assign(new Error('a text that names a secret'), { code: 14 });
        asked.push(ref.path);
        if (!docs.has(ref.path)) throw new Error(`${ref.path} is not in the market`);
        const data = docs.get(ref.path);
        return { exists: data !== null, data: () => (data === null ? undefined : asStored(masked(data, fieldMask))) };
      });
    },
  });
  return { db, asked };
}

const RULE_SET = Object.freeze({ setupVersion: 'tf-setup-v1', thresholdsHash: '26f3f411b566', semanticsId: 'tf-setup-v1/sem-1' });
/** A record in the 228's stored shape from one path's evidence. `edit` changes the evidence first; the entry is judged from it. */
export function recordOf({ session, symbol, history, nights, edit = null }) {
  const { evidence } = evidenceFor({ symbol, session, history, nights });
  const kept = structuredClone(evidence);
  if (edit) edit(kept);
  return asStored({ schemaVersion: 1, key: { session, symbol, ruleSet: { ...RULE_SET } }, status: kept.ok ? 'ok' : 'refused', evidence: kept, entry: evaluateTfEntry(kept), refusal: null, capturedAt: `${session}T22:31:00.000Z` });
}

/** Records for `sessions` and `stocks` of a market, by path. `edit(evidence, session, symbol)`; `absent(session, symbol)`: never stored. */
export async function recordsOf({ docs, sessions, stocks, edit = null, absent = () => false }) {
  const open = {
    collection: (c) => ({ doc: (id) => `${c}/${id}` }),
    getAll: async (...args) => args.filter((x) => typeof x === 'string').map((k) => ({ exists: docs.get(k) !== null, data: () => docs.get(k) })),
  };
  const nights = await readNightAnswers(open, SESSIONS);
  const histories = await readHistories(open, [...stocks], SESSIONS);
  return new Map(sessions.flatMap((session) => stocks.map((symbol) => [
    `${PARITY_PLAN[0].collection}/${parityIdOf(session, symbol)}`,
    absent(session, symbol) ? null : recordOf({ session, symbol, history: histories.get(symbol), nights, edit: edit ? (e) => edit(e, session, symbol) : null }),
  ])));
}
