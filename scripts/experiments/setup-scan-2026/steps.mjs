// scripts/experiments/setup-scan-2026/steps.mjs
//
// Beta task 5.2, session 2, PRICE STEPS THE SCAN CANNOT SEE, a count beside the rows; it changes none of them. A special
// dividend or a spin-off can move a price more than trading does, and the vendor states no split for it, so the scan's path
// (stored splits only) reads the step as trading. The 228's path refuses such a window, by the vendor's adjusted close (Phase
// 0's D3). Here the same check, the evaluator's own SPLIT_RATIO_JUMP on adjusted over raw close day over day, in exact decimals
// as it is there, is made over every kept stock: which steps have no stored split, and how many judged rows, setups and outcomes hold one. An outcome holds a step that
// came after its signal close and by its sale: the levels were set before it.
//
// A step after the last price an outcome may use is given by its day alone. Its size would say how a price moved in a hold that
// is reserved.

import { compareDecimal, multiplyDecimal, OUTCOME_LAST_BAR, SPLIT_RATIO_JUMP, subtractDecimal, toDecimal, WINDOW_SESSIONS } from './source.mjs';

const KEEP = subtractDecimal(toDecimal(1), toDecimal(SPLIT_RATIO_JUMP));
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The steps of one stock's yearly document: the day, and what the vendor multiplied the closes before it by. */
export function stepsOf({ bars = {}, splits = {} }) {
  const dates = Object.keys(bars).filter((d) => isPrice(bars[d].close) && isPrice(bars[d].adjustedClose)).sort();
  const out = [];
  for (let i = 1; i < dates.length; i += 1) {
    const [a, b] = [bars[dates[i - 1]], bars[dates[i]]];
    // the two days' adjusted ÷ raw, both times both closes: a ÷ b is the factor
    const [x, y] = [[a, b], [b, a]].map(([p, q]) => multiplyDecimal(toDecimal(p.adjustedClose), toDecimal(q.close)));
    const [lo, hi] = compareDecimal(x, y) < 0 ? [x, y] : [y, x];
    if (compareDecimal(lo, multiplyDecimal(KEEP, hi)) >= 0) continue;
    if (Object.keys(splits).some((d) => d > dates[i - 1] && d <= dates[i])) continue;
    out.push({ on: dates[i], factor: (a.adjustedClose / a.close) / (b.adjustedClose / b.close) });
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
  const holds = (on, session) => on <= session && at.get(session) - at.get(on) < WINDOW_SESSIONS - 1;
  const inWindow = (symbol, session) => (steps.get(symbol) ?? []).some(({ on }) => holds(on, session));
  const judged = briefs.filter((b) => b.answer !== 'not_judged' && inWindow(b.symbol, b.session));
  const holding = (symbol, on) => judged.filter((b) => b.symbol === symbol && holds(on, b.session));
  const held = cases.filter((c) => c.ending && (steps.get(c.symbol) ?? []).some(({ on }) => on > c.signalSession && on <= (c.ending.sale?.session ?? c.ending.session)));
  return {
    steps: [...steps].flatMap(([symbol, l]) => l.map((x) => { const j = holding(symbol, x.on); return { symbol, on: x.on, factor: x.on > OUTCOME_LAST_BAR ? null : Number(x.factor.toFixed(4)), judged: j.length, setups: j.filter((b) => b.answer === 'setup').length }; })).sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : a.symbol < b.symbol ? -1 : 1)),
    judgedStockNights: judged.length,
    setups: judged.filter((b) => b.answer === 'setup').length,
    followedAcross: { all: held.length, independent: held.filter((c) => c.independence.counts).length, stopped: held.filter((c) => c.ending.kind === 'stop').length },
  };
}
