// scripts/experiments/setup-lab/input.mjs
//
// The offline setup lab, THE INPUT: the saved file of the kept prices, read once, and each symbol's sessions as the readings
// take them. The file is read by the 2026 measurement's own loader and by the nightly prices' own two readers (source.mjs), so
// the histories and the split answers are the ones the scan's measurement read. Nothing is written, anywhere.
//
// THE UNIVERSE IS THE FILE'S: its nights are the sessions, its symbols the stocks and the funds. No list is typed here.
//
// RAW PRICES (rule 5). A bar is read as it was kept: open, high, low, close, volume. The vendor's adjusted close beside them is
// never read, and nothing is restated.
//
// WHEN A WINDOW IS NOT KNOWN (rule 4). A reading for a stock and a night rests on sessions from its oldest one through the
// night. `trust(oldest, night)` says why that span cannot be used, the first that holds, or null:
//   no_bar_tonight     the symbol has no bar on the night
//   too_few_sessions   the span reaches before the first night of the file, or before the symbol's first bar
//   gap_in_window      a session of the span, after the symbol's first bar, has no bar: never bridged
//   not_trusted, split_in_window, split_unverified, splits_unknown
//                      the scan's own gate for a window (gate.js windowRefusalOf, steps 2 and 3), CALLED on the span's
//                      sessions: a listed date anywhere in it; a stored split dated after its oldest session; a split
//                      indicated with no ratio; a session with no split answer. The oldest session's own answer is not
//                      needed, as there: a split dated on it restates nothing inside the span
// The first three are the nightly prices' names (facts.js windowOf) for the same three cases.
//
// NOTHING AFTER THE NIGHT IS READ: a span ends on the night, and every answer about it is a function of the sessions in it.

import path from 'node:path';
import { LAST_NIGHT, WHY } from './constants.mjs';
import { hashOf, kindOf, loadFile, offlineDb, rankSwings, readHistories, readNightAnswers, splitAnswerAt, swingOf, windowRefusalOf } from './source.mjs';

/** One symbol's sessions: its bars by the input's session index, and what may be trusted of them. */
class Series {
  constructor(input, symbol) {
    const { sessions } = input;
    const h = input.histories.get(symbol);
    this.input = input;
    this.symbol = symbol;
    this.h = h;
    this.nights = input.nights;
    this.bar = sessions.map((d) => h.byDate.get(d) ?? null);
    this.firstIdx = this.bar.findIndex((b) => b !== null);
    if (this.firstIdx === -1) this.firstIdx = sessions.length;
    // the last session at or before i with no bar, or -1
    this.lastMissing = new Int16Array(sessions.length);
    let missing = -1;
    this.bar.forEach((b, i) => { if (b === null) missing = i; this.lastMissing[i] = missing; });
    this.dated = sessions.map((date) => ({ date }));
    this.answers = new Map();
    sessions.forEach((d, i) => { if (this.bar[i]) this.answers.set(d, splitAnswerAt(h, d, this.nights)); });
    // one question for the whole history: a symbol the gate passes whole has no span it would refuse
    const held = this.dated.filter((_, i) => this.bar[i]).reverse();
    this.clean = held.length === 0 || this.gate(held) === null;
    this.trusted = new Map();
    this.raws = new Map();
    this.results = new Map();
    this.kept = new Map();
  }

  /** The scan's gate for a window's sessions, newest first: its reason, or null. */
  gate(bars) {
    const refusal = windowRefusalOf({ symbol: this.symbol, history: this.h, evidence: { ok: true, bars }, answers: this.answers });
    return refusal ? refusal.why : null;
  }

  has(i) { return i >= 0 && i < this.bar.length && this.bar[i] !== null; }

  /** Why the sessions `oldest` to `night` cannot be used, or null (see the header). */
  trust(oldest, night) {
    if (!this.has(night)) return WHY.noBar;
    if (oldest < 0) return WHY.tooFew;
    if (this.lastMissing[night] >= oldest) return oldest < this.firstIdx && !this.h.heldBefore ? WHY.tooFew : WHY.gap;
    if (this.clean) return null;
    const key = oldest * 1024 + night;
    if (!this.trusted.has(key)) {
      const bars = [];
      for (let j = night; j >= oldest; j -= 1) bars.push(this.dated[j]);
      this.trusted.set(key, this.gate(bars));
    }
    return this.trusted.get(key);
  }

  /** `n` values of a bar's field, newest first, from session `j` back. The caller has checked the span. */
  take(field, j, n) {
    const out = new Array(n);
    for (let k = 0; k < n; k += 1) out[k] = this.bar[j - k][field];
    return out;
  }

  /** A value kept for the symbol under a name, made once. */
  keep(name, make) {
    if (!this.kept.has(name)) this.kept.set(name, make());
    return this.kept.get(name);
  }
}

/**
 * The input, from histories and split answers already read (the fixtures' way in, and loadInput's).
 * @param {{ sessions: string[], histories: Map<string, object>, nights: Map<string, object>, source?: object }} a
 */
export function inputOf({ sessions, histories, nights, source = null }) {
  const ordered = [...sessions];
  if (ordered.some((d, i) => i > 0 && !(ordered[i - 1] < d))) throw new TypeError('setup-lab input: the sessions are handed in oldest first, each once');
  const symbols = [...histories.keys()];
  const of = (kind) => Object.freeze(symbols.filter((s) => kindOf(s) === kind));
  const unknown = symbols.filter((s) => kindOf(s) === null);
  if (unknown.length > 0) throw new TypeError(`setup-lab input: ${unknown.slice(0, 5).join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not on the list of record`);
  const index = new Map(ordered.map((d, i) => [d, i]));
  const readers = new Map();
  let cross = null;
  const input = {
    source, sessions: Object.freeze(ordered), index, histories, nights,
    stocks: of('stock'), sectorFunds: of('sector_fund'), marketFunds: of('market_fund'),
    shared: new Map(),
    has: (symbol) => histories.has(symbol),
    reader(symbol) {
      if (!readers.has(symbol)) {
        if (!histories.has(symbol)) throw new TypeError(`setup-lab input: ${symbol} is not in the input`);
        readers.set(symbol, new Series(input, symbol));
      }
      return readers.get(symbol);
    },
    /** Lets go of a stock's kept values once its nights are done: the funds' stay. */
    release(symbol) { if (kindOf(symbol) === 'stock') readers.delete(symbol); },
    /**
     * The daily swing of every stock on every night and its rank on the list, by task 5.1's own two functions: the rank needs
     * the whole list. Made once, on first use. A swing 5.1 restated across a stored split is part of the list's ranking, as it
     * is in the scan's rows; whether a stock's OWN reading may use its swing is the reading's question (readings.mjs).
     */
    cross() {
      if (cross === null) {
        cross = new Map(input.stocks.map((s) => [s, { swing: new Array(ordered.length), rank: new Array(ordered.length) }]));
        ordered.forEach((session, i) => {
          const results = input.stocks.map((symbol) => ({ symbol, kind: 'stock', facts: { swing: swingOf(histories.get(symbol), session, nights) } }));
          rankSwings(results);
          for (const r of results) {
            const row = cross.get(r.symbol);
            const { swing, swingRank } = r.facts;
            row.swing[i] = swing.ok ? { v: swing.value, restated: swing.restated.length > 0 } : { why: swing.reason };
            row.rank[i] = swingRank.ok ? { v: swingRank.value } : { why: swingRank.reason };
          }
        });
      }
      return cross;
    },
  };
  return input;
}

/**
 * The input, from the saved file. The file's SHA-256 goes on every table (rule 2).
 * @param {string} file the snapshot of the kept prices
 */
export async function loadInput(file) {
  const { bytes, sha256 } = await hashOf(file);
  const loaded = loadFile(file, { lastNight: LAST_NIGHT });
  const sessions = [];
  const symbols = new Set();
  for (const key of loaded.planned) {
    const at = key.indexOf('/');
    const [collection, id] = [key.slice(0, at), key.slice(at + 1)];
    if (collection === 'dailyBarNights') sessions.push(id);
    else if (collection === 'dailyBars') symbols.add(id.slice(0, id.lastIndexOf('_')));
  }
  sessions.sort();
  const db = offlineDb(loaded);
  const nights = await readNightAnswers(db, sessions);
  const histories = await readHistories(db, [...symbols], sessions);
  // a bar dated on no night of the file would be read by the scan's window and not by the lab's: say so, never skip it quietly
  const stray = [...histories.values()].reduce((n, h) => n + [...h.byDate.keys()].filter((d) => !sessions.includes(d)).length, 0);
  if (stray > 0) throw new Error(`setup-lab input: ${stray} bars are dated on no night of the file`);
  return inputOf({ sessions, histories, nights, source: { file: path.basename(file), bytes, sha256, lastNight: LAST_NIGHT } });
}
