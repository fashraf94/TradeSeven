// scripts/experiments/setup-scan-2026/steps.mjs
//
// Beta task 5.2, session 2, PRICE STEPS THE SCAN CANNOT SEE, a count beside the rows; it changes none of them. A special
// dividend or a spin-off can move a price more than any trading does, and the vendor states no split for it, so the
// scan's path (stored splits only) reads the fall as a fall. The 228's path refuses such a window, by the vendor's adjusted
// close (Phase 0's D3). Here the same line, the evaluator's own SPLIT_RATIO_JUMP on the vendor's adjusted close day over day, is
// drawn over every kept stock: which steps have no stored split, and how many judged rows, setups and outcomes hold one. An outcome holds a step that
// came after its signal close and by its sale: the levels were set before it.

import { SPLIT_RATIO_JUMP, WINDOW_SESSIONS } from './source.mjs';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The steps of one stock's yearly document: the day the ratio changed, and by how much the vendor's close says the price moved. */
export function stepsOf({ bars = {}, splits = {} }) {
  const dates = Object.keys(bars).filter((d) => isPrice(bars[d].close) && isPrice(bars[d].adjustedClose)).sort();
  const out = [];
  for (let i = 1; i < dates.length; i += 1) {
    const [a, b] = [bars[dates[i - 1]], bars[dates[i]]].map((x) => x.adjustedClose / x.close);
    if (1 - Math.min(a, b) / Math.max(a, b) <= SPLIT_RATIO_JUMP) continue;
    if (Object.keys(splits).some((d) => d > dates[i - 1] && d <= dates[i])) continue;
    out.push({ on: dates[i], factor: a / b });
  }
  return out;
}

/**
 * How far those steps reach. `bars`: symbol → its yearly document; `briefs`, `cases`, `sessions` as the summary takes them.
 * A window holds a step when the step's day is in it and is not its oldest day.
 */
export function stepReachOf({ bars, briefs, cases, sessions }) {
  const at = new Map(sessions.map((d, i) => [d, i]));
  const steps = new Map([...bars].map(([s, doc]) => [s, stepsOf(doc)]).filter(([, l]) => l.length > 0));
  const inWindow = (symbol, session) => (steps.get(symbol) ?? []).some(({ on }) => on <= session && at.get(session) - at.get(on) < WINDOW_SESSIONS - 1);
  const judged = briefs.filter((b) => b.answer !== 'not_judged' && inWindow(b.symbol, b.session));
  const held = cases.filter((c) => c.ending && (steps.get(c.symbol) ?? []).some(({ on }) => on > c.signalSession && on <= (c.ending.sale?.session ?? c.ending.session)));
  return {
    steps: [...steps].flatMap(([symbol, l]) => l.map((x) => ({ symbol, on: x.on, factor: Number(x.factor.toFixed(4)) }))).sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : a.symbol < b.symbol ? -1 : 1)),
    judgedStockNights: judged.length,
    setups: judged.filter((b) => b.answer === 'setup').length,
    followedAcross: { all: held.length, independent: held.filter((c) => c.independence.counts).length, stopped: held.filter((c) => c.ending.kind === 'stop').length },
  };
}
