// scripts/experiments/setup-scan-2026/parity.mjs
//
// Beta task 5.2, session 2, THE PARITY COUNT (R-13), pure: what the scan's path says of a game stock and night, beside the
// record the 228's evening sweep stored for the same stock and night.
//
// TWO COMPARISONS, never mixed. The evaluator's record against the evaluator's record (`entry`), which is where the two
// paths' data can part. Then the row's ANSWER against that record, where the scan's own gate parts from the 228 on purpose.
//
// THE CAUSES are Phase 0's, each looked for on its own, so one stock-night may show several:
//   D1   the same day's bar differs between the two sources (counted by field; only the high, low, close and volume are
//        read by the rule)
//   D2   a day is in one source's window and not in the other's, or one path refused for a missing bar
//   D3   the vendor's adjusted close tripped the 228's split check and the stored splits did not trip the scan's
//   D4   a split flagged with no ratio, or an unknown answer, in the scan's window: its split check could not speak, or its
//        gate says so
//   D5   on purpose: the evaluator judged on the scan's path and the scan's gate still says "could not be judged" (the "not
//        trusted" list, or a stored split in the window)
//   D6   a "not trusted" span of more than one day: the vendor's date came after the price step
// AN ENTRY THAT DIFFERS IS EXPLAINED ONLY WHEN ITS CAUSE CAN MAKE THE DIFFERENCE. The record's own evidence, judged again today,
// must give the record's own entry; then, where both paths judged, a bar the rule reads must differ, and where one refused,
// D2 or D3 must say why. Anything else is `unexplained`, and named, whatever other cause is there too.
//
// WHAT D1 MEASURES HERE. All 243 nights' files were fetched on 21 Dec 2026. So this is the record the sweep stored that
// evening (or the next morning) against a file fetched days or weeks later, and not against the next morning's file the
// live job will read.

import { evaluateTfEntry, evidenceFor, gateOf, parityIdOf } from './source.mjs';

const BAR_FIELDS = Object.freeze(['open', 'high', 'low', 'close', 'volume']);
/** The fields the rule reads: an open that differs moves nothing. */
export const RULE_FIELDS = Object.freeze(['high', 'low', 'close', 'volume']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byName = ([a], [b]) => (a < b ? -1 : 1);

/** What the evaluator said, without where its bars came from. The database gives a map's fields back in its own order, so facts go by name. */
const saidBy = (entry) => ({ verdict: entry.verdict, reason: entry.reason, pattern: entry.pattern, patterns: entry.patternsSatisfied });
const resultsBy = (entry) => (entry.checks ?? []).map((c) => [c.id, c.result]);
const numbersBy = (entry) => [(entry.checks ?? []).map((c) => [c.id, c.lhs, c.rhs]), Object.entries(entry.factsUsed ?? {}).map(([k, f]) => [k, f.value]).sort(byName)];
/** 'same' | 'numbers' (only the numbers differ) | 'checks' (a check answers differently, the verdict stands) | 'verdict' */
export function partingOf(ours, theirs) {
  if (!same(saidBy(ours), saidBy(theirs))) return 'verdict';
  if (!same(resultsBy(ours), resultsBy(theirs))) return 'checks';
  return same(numbersBy(ours), numbersBy(theirs)) ? 'same' : 'numbers';
}

/** The bars two windows hold: how many days both have, how many bars differ and in what, and the days only one has. */
function barsApart(ours, theirs) {
  const a = new Map((ours ?? []).map((b) => [b.date, b]));
  const b = new Map((theirs ?? []).map((x) => [x.date, x]));
  const shared = [...a.keys()].filter((d) => b.has(d));
  const differ = shared.map((d) => ({ d, fields: BAR_FIELDS.filter((f) => a.get(d)[f] !== b.get(d)[f]) })).filter((x) => x.fields.length > 0);
  // two windows that were both judged hold the same 55 sessions (the adapter refuses a gap), so this stays empty but for a fault
  const missing = a.size === 0 || b.size === 0 ? [] : [...new Set([...a.keys(), ...b.keys()])].filter((d) => !(a.has(d) && b.has(d)));
  return { shared: shared.length, differ, missing };
}

/**
 * One stock and night.
 * @param {{ session: string, symbol: string, record: object|null, history: object, nights: Map }} a
 */
export function compareOne({ session, symbol, record, history, nights }) {
  const ours = evidenceFor({ symbol, session, history, nights });
  const gate = gateOf({ symbol, history, ...ours });
  const mine = { session, symbol, answer: gate.answer, whyBy: gate.whyBy, why: gate.why };
  if (record === null) return { ...mine, held: false };
  const { key } = record;
  if (!record.entry || !record.evidence) return { ...mine, held: true, unreadable: true };
  if (parityIdOf(key?.session, key?.symbol) !== parityIdOf(session, symbol)) throw new Error(`setup-scan-2026: the record of ${session} ${symbol} is another's`);
  const parting = partingOf(ours.entry, record.entry);
  const bars = barsApart(ours.evidence.bars, record.evidence.bars);
  const refusal = { ours: ours.evidence.ok ? null : ours.evidence.reason, theirs: record.evidence.ok ? null : record.evidence.reason };
  const causes = {
    D1: bars.differ.some((x) => x.fields.some((f) => RULE_FIELDS.includes(f))),
    D2: bars.missing.length > 0 || (refusal.ours !== refusal.theirs && [refusal.ours, refusal.theirs].some((r) => r === 'missing_bar' || r === 'insufficient_history')),
    D3: refusal.theirs === 'basis_discontinuity' && refusal.ours !== 'basis_discontinuity',
    D4: ours.evidence.checks?.splitCheck === 'not_available' || (gate.whyBy === 'splits' && gate.whyDetail.indicated.length + gate.whyDetail.unknown.length > 0),
    D5: ours.entry.verdict !== 'unknown' && (gate.whyBy === 'not_trusted' || (gate.whyBy === 'splits' && gate.whyDetail.exact.length > 0)),
    D6: gate.whyBy === 'not_trusted' && gate.whyDetail.from !== gate.whyDetail.to,
  };
  // the record's own bars, judged today: the rule set has not moved since it was stored
  const replays = partingOf(evaluateTfEntry(record.evidence), record.entry) === 'same';
  const explained = replays && (refusal.ours === null && refusal.theirs === null ? causes.D1 : causes.D2 || causes.D3);
  return {
    ...mine, held: true, theirs: record.entry.verdict, ours: ours.entry.verdict, parting, refusal, causes,
    unexplained: parting !== 'same' && !explained, replays,
    barsShared: bars.shared, barsDiffer: bars.differ.map((x) => x.fields), daysApart: bars.missing.length,
  };
}

const CAUSES = Object.freeze(['D1', 'D2', 'D3', 'D4', 'D5', 'D6']);
const add = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };

/** The count over every stock and night compared. */
export function parityOf(list) {
  const held = list.filter((x) => x.held && !x.unreadable);
  const parting = { same: 0, numbers: 0, checks: 0, verdict: 0 };
  const byNight = {};
  const verdicts = {};
  const answers = {};
  const fields = {};
  for (const x of held) {
    parting[x.parting] += 1;
    byNight[x.session] ??= { held: 0, same: 0, numbers: 0, checks: 0, verdict: 0, D5: 0 };
    byNight[x.session].held += 1;
    byNight[x.session][x.parting] += 1;
    if (x.causes.D5) byNight[x.session].D5 += 1;
    if (x.parting === 'verdict') add(verdicts, `228: ${x.theirs}, scan: ${x.ours}`);
    add(answers, `228: ${x.theirs}, row: ${x.answer}${x.whyBy ? ` (${x.whyBy}: ${x.why})` : ''}`);
    for (const f of x.barsDiffer.flat()) add(fields, f);
  }
  const moved = held.filter((x) => x.parting === 'verdict');
  return {
    stockNights: list.length, recordsHeld: held.length, recordsMissing: list.filter((x) => !x.held).length, recordsUnreadable: list.filter((x) => x.unreadable).length,
    recordsReplayed: held.filter((x) => x.replays).length,
    parting, verdictsApart: verdicts, answerAgainstRecord: answers,
    causes: Object.fromEntries(CAUSES.map((c) => [c, { stockNights: held.filter((x) => x.causes[c]).length, verdictApart: moved.filter((x) => x.causes[c]).length }])),
    onPurpose: held.filter((x) => x.causes.D5).reduce((o, x) => { add(o, x.symbol); return o; }, {}),
    unexplained: held.filter((x) => x.unexplained).map((x) => ({ session: x.session, symbol: x.symbol, parting: x.parting, refusal: x.refusal })),
    bars: { shared: held.reduce((n, x) => n + x.barsShared, 0), differ: held.reduce((n, x) => n + x.barsDiffer.length, 0), byField: fields },
    byNight,
  };
}
