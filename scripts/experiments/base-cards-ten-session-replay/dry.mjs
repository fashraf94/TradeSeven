// scripts/experiments/base-cards-ten-session-replay/dry.mjs
//
// The two base cards followed for ten sessions — THE DRY RUN'S INVENTED DATA (rule 8: a dry run on invented bars may
// come first). The first measurement's invented world (base-cards-first-measurement/dryRun.mjs invented, called
// unchanged: its daily series, its stored records, lists and books), with 5-minute bars at 9:50, 9:55 and 10:00 on
// EVERY session from the second night through L for every symbol, the funds and SPY included (a trade's exits and the
// benchmarks need them; the first measurement's fakes had only the next sessions' bars of the list's stocks). One in
// seven 9:55 bars is left out, so the missing-price paths run. Nothing here is a market fact.

import { invented, sessionsBetween } from '../base-cards-first-measurement/dryRun.mjs';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';

const hash = (text) => { let x = 2166136261; for (const ch of text) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; };
const r2 = (v) => Math.round(v * 100) / 100;

export function inventedWorld({ nights, L, from, list, funds }) {
  const world = invented({ nights, L, from, list, funds });
  const sessions = sessionsBetween(nights[1], L);
  const candles = {};
  for (const s of Object.keys(world.payloads)) {
    const byDate = Object.fromEntries(world.payloads[s].map((r) => [r.date, r]));
    const bars = [];
    for (const day of sessions) {
      const start = windowBarStart(day, 'open30');
      const row = byDate[day];
      if (!row || start === null) continue;
      for (const k of [-5, 0, 5]) {
        if (k === 0 && hash(`${s}${day}`) % 7 === 0) continue;
        const close = r2(row.open * (1 + (((hash(`c${s}${day}${k}`) % 80) - 40) / 10000)));
        bars.push({ datetime: new Date(start + k * 60_000).toISOString().replace('T', ' ').slice(0, 19), open: close, high: close, low: close, close, volume: 1000 });
      }
    }
    candles[s] = bars;
  }
  return { ...world, candles };
}
