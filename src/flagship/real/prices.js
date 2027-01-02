// src/flagship/real/prices.js
//
// WHERE A REAL WEEK GETS ITS PRICES: the one file of the game that asks anybody
// for anything. It asks the route the app's own charts ask
// (api/stocks/historical.js), the way they ask it, and only while somebody has
// chosen a real week.
//
// The feed behind that route is shared with the whole app, so this file holds
// back (LIMITS). Every series is asked for once for as long as the page is
// open, whichever weeks are played with it, one after the other, and slower
// than the route allows. The first refusal, failure or answer that says
// something else ends it: nothing is asked a second time, and it does not start
// again.
//
// What comes back stays in the memory of this page, and is gone with it.

import { ASKS, readBars, readDays } from './answers.js';
import { SYMBOLS } from './realWeek.js';

/**
 * How much is asked for while a page is open, and how fast, in ms. The route answers 30 requests a minute from one address.
 * The next request goes out 2.6 seconds after one that reached it was sent, so no minute ever holds more than 24, which
 * leaves 6 for the player's own charts. One that the cache in front of the route has answered never reached it, and is
 * followed half a second after its answer. Nobody waits longer than half a minute for an answer.
 */
export const LIMITS = Object.freeze({ most: 100, apart: 2600, apartCached: 500, patience: 30_000 });

/** All a week needs, in the order it is asked for: every series' days, which the draft waits for, then the bars, which the first bell waits for. */
const WANTED = Object.keys(ASKS).flatMap((what) => SYMBOLS.map((symbol) => ({ symbol, what })));
const READ = Object.freeze({ days: readDays, bars: readBars });
const addressOf = ({ symbol, what }) => `/api/stocks/historical?symbol=${symbol}&timeframe=${ASKS[what].timeframe}&days=${ASKS[what].days}`;

/** One request: its answer, null for none, and whether the cache gave it. Only the cache's own word for that counts. */
async function request(address) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), LIMITS.patience);
  try {
    const response = await fetch(address, { signal: stop.signal }), cached = response.headers.get('x-vercel-cache') === 'HIT';
    return { cached, answer: response.ok ? await response.json() : null };
  } catch {
    return { cached: false, answer: null };
  } finally {
    clearTimeout(late);
  }
}

/**
 * A small store: subscribe, snapshot, and `want`, which says that somebody needs the prices now and returns what ends that.
 * A snapshot is { done, of, days, bars, left, stoppedAt }: how many series are in and how many there are; every symbol's
 * days, and its bars, each null until the last of them is in; how long the rest of the half that is coming in takes at most,
 * in ms; and the symbol it stopped at for good, or null.
 */
export function createPrices() {
  const got = { days: new Map(), bars: new Map() }, listeners = new Set(), whole = (what) => (got[what].size === SYMBOLS.length ? got[what] : null);
  let asked = 0, busy = false, wanted = 0, notBefore = 0, timer, state;

  function tell(stoppedAt = null) {
    const days = whole('days'), bars = whole('bars');
    state = Object.freeze({ done: got.days.size + got.bars.size, of: WANTED.length, days, bars, left: (SYMBOLS.length - got[days ? 'bars' : 'days'].size) * LIMITS.apart, stoppedAt });
    listeners.forEach((listen) => listen());
  }

  function plan() {
    clearTimeout(timer);
    if (!wanted || busy || state.stoppedAt || asked >= Math.min(WANTED.length, LIMITS.most)) return;
    timer = setTimeout(next, Math.min(LIMITS.apart, Math.max(0, notBefore - Date.now())));
  }

  async function next() {
    const one = WANTED[asked], sent = Date.now();
    asked += 1;
    busy = true;
    const { answer, cached } = await request(addressOf(one)), rows = answer && READ[one.what](answer);
    busy = false;
    notBefore = cached ? Date.now() + LIMITS.apartCached : sent + LIMITS.apart;
    if (rows) got[one.what].set(one.symbol, rows);
    tell(rows ? null : one.symbol);
    plan();
  }

  tell();
  return {
    snapshot: () => state,
    subscribe(listen) { listeners.add(listen); return () => listeners.delete(listen); },
    /** What is on its way when the last one stops wanting is kept; nothing more goes out until somebody wants it again. */
    want() {
      let on = true;
      wanted += 1;
      plan();
      return () => { if (on) { on = false; wanted -= 1; plan(); } };
    },
  };
}

/** The page's own. */
export const prices = createPrices();
