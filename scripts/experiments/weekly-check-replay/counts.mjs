// scripts/experiments/weekly-check-replay/counts.mjs
//
// The weekly check, replayed: THE COUNTING (prompt §6) AND THE BARS (§7). Pure: it reads what the run recorded and
// sends nothing. Fixed before the first Exa request or model call; the report's §3 restates these rules in words.
//
// THE RULES
//   A score        the week's `happened` answer when it is a probability (the trial's answerOf); anything else is no score.
//   A change       week k's score minus week k−1's, rounded to 4 decimals, for weeks 2 to 4, only when both are scores.
//                  A rise is a change of 0.2 or more. Week 1 has no change; nor has a week beside a missing score.
//   A reading      the desk's call on an idea-week, when the call came back through the tool with one of the four calls.
//                  An idea-week with no reading (no event, a failed search, a failed or refused call, no tool use, a call
//                  outside the four) is counted apart, by why, and is never "told".
//   Told           a reading whose call is not `nothing`: against, for or cant_tell.
//   Held week      a held idea's week whose last day is on or after the idea's entry date. A week ending before it is
//                  "before this idea was held". The alert rate is given over all four weeks and over held weeks only.
//   Inside a week  a published date at or after the week's start and at or before its end (replay.mjs insideWeek); a
//                  result with no date is not inside.
//   A repeat       the same reading call again with the identical request. Same call: both sides are readings and the
//                  calls are equal. Same source: both are readings and the source numbers are equal (0 included). A pair
//                  with a side that is not a reading is neither, and is counted apart.
//   Cost           per idea-week, all in: that week's search (its reported cost) plus its first reading (its priced
//                  usage). Mean, median and most over idea-weeks with both sent. A month of weekly checks for one book
//                  of three ideas: 3 × 52 / 12 × the mean. The event calls are once per idea, given beside.
//
// REVIEW FIXES (made after the run, from the review and the refuter; none moves a count or a bar of run-20261203b,
// which the report shows by re-rendering it). Each fix only narrows what counts where a record is missing or unpriced:
//   F3  A search's cost is the cost it reported (parsedOf); a search that reported none is left out of the cost, not
//       counted at $0. A call charged its reservation (`priced: false`) is left out likewise. Both are counted apart.
//   F4  The event calls' cost covers calls that were sent; a call refused before sending is not a $0 call.
//   F5  Bar 5 and "over the bar" compare in whole micro-dollars, so a week at exactly 3 cents is at the bar.
//   F8  A bar with nothing to measure reads "not measured" (met: null), never "met". Bar 4 needs all ten controls asked.
//   F10 A week never searched is "not_searched", not "failed". A request with no results is not "all inside". The
//       controls' sources are counted beside the idea-weeks'. A repeat has the same source only when both are numbers.
//   F2  The weeks without a reading are counted beside the alert rate (`unread`).
// Kept as committed, and stated in the report: bar 2's denominator is every planned repeat (F1); the alert rate is
// over each idea's four weeks (F2); a held week is judged by whole days (F6); the repeats are chosen by position, which
// can bunch into some weeks when the step is 2 or 4 (F9; this run's step is 3, five repeats a week).

import { parsedOf, answerOf, stats, round4 } from '../exa-decisions-trial/counts.mjs';
import { CALLS, CONTROLS, WEEKS, insideWeek } from './replay.mjs';

export const RISE_AT = 0.2;
export const HIGH_SCORE_AT = 0.6;
export const CONTROL_CLEAR_AT = 0.1;
export const CONTROLS_NEEDED = 8;
export const STEADY_SHARE = 0.9;
export const COST_BAR_USD = 0.03;
const MICRO = 1e6;
const COST_BAR_MICRO = Math.round(COST_BAR_USD * MICRO);
export const WEEKS_PER_MONTH = 52 / 12;
export const BOOK_IDEAS = 3;
const WEAK_EVIDENCE = new Set(['analyst_view', 'rumour']);
/** The Exa trial's figures (docs/audits/20261203_EXA_DECISIONS_TRIAL.md §1, §6.2, §6.6), for comparison only. */
export const TRIAL = Object.freeze({ controlLow: 0.14, controlHigh: 0.275, spread: Object.freeze([2, 2, 3, 3, 8, 6, 4, 6, 13, 13]), usdPerSearch: 0.007 });

const tally = (list) => list.reduce((acc, k) => { acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
const usdOf = (x) => (Number.isFinite(x) ? x : null);
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const microOf = (u) => Math.round(u * MICRO);
/** A model call's cost when it is priced usage; a call charged its reservation (`priced: false`) has none (F3). */
const callUsdOf = (r) => (r && r.priced !== false ? usdOf(r.usd) : null);
/** A model call that was sent: answered or failed in transport. Refused calls were never sent (F4). */
const wasSent = (r) => r?.outcome === 'answered' || r?.outcome === 'transport_error';

/**
 * The score of a search record: { p } for a probability, else { p: null, kind }. Also its evidence key, when a choice,
 * and its reported cost (`usd`, null when none was reported). A week never searched is kind `not_searched` (F10).
 */
export function scoreOf(rec) {
  if (!rec) return { p: null, kind: 'not_searched', evidence: null, results: [], ok: false, usd: null };
  const parsed = parsedOf(rec);
  const a = answerOf(parsed, 'happened');
  const e = answerOf(parsed, 'evidence', 'choice');
  return { p: a.kind === 'probability' ? round4(a.p) : null, kind: a.kind, evidence: e.kind === 'choice' ? e.choice : null, results: parsed.ok ? parsed.results : [], ok: parsed.ok, usd: parsed.ok ? parsed.usd : null };
}

/** By tenth: [0, 0.1), …, [0.8, 0.9), [0.9, 1]. */
export function tenthsOf(ps) {
  const out = Array(10).fill(0);
  for (const p of ps) out[Math.min(9, Math.floor(round4(p * 10)))] += 1;
  return out;
}

/** A reading record → the call, or why there is none. `rec`: { outcome, input, check } (check from replay.mjs checkReading). */
export function readingOf(rec) {
  if (!rec) return { call: null, why: 'not_read' };
  if (rec.outcome !== 'answered') return { call: null, why: rec.outcome ?? 'not_read' };
  if (!rec.input) return { call: null, why: 'no_tool_use' };
  if (!CALLS.includes(rec.input.call)) return { call: null, why: 'call_not_one_of_four' };
  return { call: rec.input.call, source: Number.isInteger(rec.input.source) ? rec.input.source : null, why: null };
}

/**
 * `ideas`: [{ id, group, entryDate }]. `weeks`: replay.mjs weeksOf. `events`: { [ideaId]: { outcome, input, check } }.
 * `searches`: { [key]: tap record } for idea-weeks (key `${ideaId}-W${week}`). `controls`: [tap record] in order.
 * `readings`, `repeats`: { [key]: { outcome, input, check, usd, ms } }. `repeatKeys`: the planned repeat keys.
 * `eventUsd`: { [ideaId]: usd }.
 */
export function countsOf({ ideas, weeks, events, searches, controls, readings, repeats, repeatKeys }) {
  const weekOf = new Map(weeks.map((w) => [w.week, w]));
  const rows = ideas.flatMap((idea) => Array.from({ length: WEEKS }, (_, i) => {
    const week = i + 1;
    const key = `${idea.id}-W${week}`;
    const s = scoreOf(searches[key]);
    const r = readingOf(readings[key]);
    const held = idea.group !== 'A' || (typeof idea.entryDate === 'string' && weekOf.get(week).lastDayIso >= idea.entryDate);
    return { idea, week, key, s, r, rec: searches[key] ?? null, reading: readings[key] ?? null, held, told: r.call !== null && r.call !== 'nothing' };
  }));
  const byKey = new Map(rows.map((x) => [x.key, x]));
  for (const x of rows) {
    const prev = x.week > 1 ? byKey.get(`${x.idea.id}-W${x.week - 1}`) : null;
    x.change = prev && x.s.p !== null && prev.s.p !== null ? round4(x.s.p - prev.s.p) : null;
    x.rise = x.change !== null && x.change >= RISE_AT;
  }
  const groupRows = (g) => rows.filter((x) => g === 'all' || x.idea.group === g);

  // ── The events ──
  const evList = ideas.map((i) => events[i.id]);
  const answeredEv = evList.filter((e) => e?.outcome === 'answered' && e.input);
  const failedBy = {};
  for (const e of answeredEv) for (const [k, ok] of Object.entries(e.check.checks)) if (!ok) failedBy[k] = (failedBy[k] ?? 0) + 1;
  const eventCounts = {
    ideas: ideas.length, answered: answeredEv.length, notAnswered: tally(evList.filter((e) => !(e?.outcome === 'answered' && e.input)).map((e) => (e?.outcome === 'answered' ? 'no_tool_use' : e?.outcome ?? 'not_sent'))),
    passAll: answeredEv.filter((e) => e.check.pass).length, failedBy, questionUndated: answeredEv.filter((e) => e.check.questionUndated).length,
  };

  // ── How often the player is told something ──
  const callTally = (list) => ({ ideaWeeks: list.length, ...Object.fromEntries(CALLS.map((c) => [c, list.filter((x) => x.r.call === c).length])), noReading: tally(list.filter((x) => x.r.call === null).map((x) => x.r.why)) });
  const perIdea = (g, heldOnly) => ideas.filter((i) => i.group === g).map((i) => {
    const mine = rows.filter((x) => x.idea.id === i.id && (!heldOnly || x.held));
    return { told: mine.filter((x) => x.told).length, of: mine.length };
  });
  const distribution = (list) => Object.fromEntries(Array.from({ length: WEEKS + 1 }, (_, k) => [k, list.filter((x) => x.told === k).length]));
  const alertOf = (g) => {
    const all = perIdea(g, false);
    const held = perIdea(g, true);
    return {
      ideas: all.length, toldWeeks: sum(all.map((x) => x.told)), weeks: sum(all.map((x) => x.of)), byIdea: distribution(all),
      heldOnly: { toldWeeks: sum(held.map((x) => x.told)), weeks: sum(held.map((x) => x.of)), beforeHeld: rows.filter((x) => x.idea.group === g && !x.held).length },
      unread: rows.filter((x) => x.idea.group === g && x.r.call === null).length,
    };
  };
  const told = { calls: { all: callTally(groupRows('all')), A: callTally(groupRows('A')), B: callTally(groupRows('B')) }, A: alertOf('A'), B: alertOf('B') };

  // ── Does a jump mark news ──
  const jumpsOf = (list) => {
    const rises = list.filter((x) => x.rise);
    const against = list.filter((x) => x.r.call === 'against');
    return {
      changes: list.filter((x) => x.change !== null).length, rises: rises.length, risesAgainst: rises.filter((x) => x.r.call === 'against').length,
      risesByCall: tally(rises.map((x) => x.r.call ?? 'no_reading')),
      against: against.length, againstWithRise: against.filter((x) => x.rise).length,
      againstNoRise: against.filter((x) => x.change !== null && !x.rise).length, againstNoChange: against.filter((x) => x.change === null).length,
      againstHigh: against.filter((x) => x.s.p !== null && x.s.p >= HIGH_SCORE_AT).length,
    };
  };
  const jumps = { all: jumpsOf(groupRows('all')), A: jumpsOf(groupRows('A')), B: jumpsOf(groupRows('B')) };

  // ── Where a "no" sits now ──
  const ctl = controls.map((rec) => scoreOf(rec));
  const ctlPs = ctl.filter((c) => c.p !== null).map((c) => c.p).sort((a, b) => a - b);
  const controlCounts = { asked: controls.length, scores: ctlPs, atOrBelow: ctlPs.filter((p) => p <= CONTROL_CLEAR_AT).length, notScored: tally(ctl.filter((c) => c.p === null).map((c) => c.kind)), trial: [TRIAL.controlLow, TRIAL.controlHigh] };

  // ── The spread ──
  const ps = rows.filter((x) => x.s.p !== null).map((x) => x.s.p);
  const spread = { ...stats(ps), tenths: tenthsOf(ps), notScored: tally(rows.filter((x) => x.s.p === null).map((x) => x.s.kind)), trial: [...TRIAL.spread] };

  // ── The desk's reading, repeated ──
  const pairs = repeatKeys.map((k) => ({ a: readingOf(readings[k]), b: readingOf(repeats[k]) }));
  const both = pairs.filter((p) => p.a.call !== null && p.b.call !== null);
  const repeat = { planned: repeatKeys.length, bothRead: both.length, sameCall: both.filter((p) => p.a.call === p.b.call).length, sameSource: both.filter((p) => Number.isInteger(p.a.source) && p.a.source === p.b.source).length, notBoth: pairs.length - both.length };

  // ── Sources ──
  const sent = rows.filter((x) => x.s.ok);
  const per = sent.map((x) => ({ n: x.s.results.length, inside: x.s.results.filter((r) => insideWeek(r?.publishedDate, weekOf.get(x.week))).length }));
  const repeatsAcrossWeeks = ideas.map((i) => {
    const seen = {};
    for (const x of sent.filter((y) => y.idea.id === i.id)) for (const r of x.s.results) if (typeof r?.url === 'string') seen[r.url] = new Set([...(seen[r.url] ?? []), x.week]);
    return Object.values(seen).filter((s) => s.size >= 2).length;
  });
  const lastWeek = weekOf.get(WEEKS);
  const ctlPer = ctl.filter((c) => c.ok).map((c) => ({ n: c.results.length, inside: c.results.filter((r) => insideWeek(r?.publishedDate, lastWeek)).length }));
  const sources = {
    requests: sent.length, results: stats(per.map((p) => p.n)), resultsTotal: sum(per.map((p) => p.n)), insideTotal: sum(per.map((p) => p.inside)),
    requestsAllInside: per.filter((p) => p.n > 0 && p.inside === p.n).length, requestsNoResults: per.filter((p) => p.n === 0).length,
    urlsInTwoWeeks: sum(repeatsAcrossWeeks), ideasWithSuch: repeatsAcrossWeeks.filter((n) => n > 0).length,
    controls: { requests: ctlPer.length, resultsTotal: sum(ctlPer.map((p) => p.n)), insideTotal: sum(ctlPer.map((p) => p.inside)), requestsNoResults: ctlPer.filter((p) => p.n === 0).length },
  };

  // ── Evidence kind, by the desk's call ──
  const evidence = Object.fromEntries(CALLS.map((c) => [c, tally(rows.filter((x) => x.r.call === c).map((x) => x.s.evidence ?? 'not_given'))]));
  const againstWeak = rows.filter((x) => x.r.call === 'against' && WEAK_EVIDENCE.has(x.s.evidence)).length;

  // ── Cost and time ──
  const bothSent = rows.filter((x) => x.rec?.outcome === 'ok' && x.reading?.outcome === 'answered');
  const costRows = bothSent.filter((x) => x.s.usd !== null && callUsdOf(x.reading) !== null);
  const allIn = costRows.map((x) => x.s.usd + callUsdOf(x.reading));
  const allInMicro = costRows.map((x) => microOf(x.s.usd) + microOf(callUsdOf(x.reading)));
  const meanAllIn = allIn.length ? sum(allIn) / allIn.length : null;
  const eventUsd = ideas.map((i) => events[i.id]).filter(wasSent).map(callUsdOf).filter((u) => u !== null);
  const cost = {
    ideaWeeks: costRows.length, allIn: { ...stats(allIn), mean: meanAllIn }, overBar: allInMicro.filter((m) => m > COST_BAR_MICRO).length,
    unpriced: { searches: bothSent.filter((x) => x.s.usd === null).length, readings: bothSent.filter((x) => callUsdOf(x.reading) === null).length },
    search: stats(costRows.map((x) => x.s.usd)), reading: stats(costRows.map((x) => callUsdOf(x.reading))),
    ms: stats(costRows.map((x) => (x.rec.ms ?? 0) + (x.reading.ms ?? 0))),
    eventPerIdea: { ...stats(eventUsd), mean: eventUsd.length ? sum(eventUsd) / eventUsd.length : null },
    monthPerBook: meanAllIn === null ? null : BOOK_IDEAS * WEEKS_PER_MONTH * meanAllIn,
  };

  // ── The bars ──
  const cites = rows.filter((x) => x.r.call === 'against' || x.r.call === 'for');
  const citeFails = cites.filter((x) => !(x.reading.check.checks.source_shown && x.reading.check.checks.source_in_week && x.r.source >= 1)).length;
  const steadyNeed = Math.ceil(STEADY_SHARE * repeat.planned);
  // F8: a bar with nothing to measure is "not measured" (met: null). F5: bar 5 compares whole micro-dollars.
  const measured = (has, ok) => (has ? ok : null);
  const bars = [
    { n: 1, name: 'Every against and for call cites a source shown and dated inside its week', met: measured(cites.length > 0, citeFails === 0), count: `${cites.length - citeFails} of ${cites.length}` },
    { n: 2, name: 'The same call in at least 9 in 10 repeats', met: measured(repeat.planned > 0, repeat.sameCall >= steadyNeed), count: `${repeat.sameCall} of ${repeat.planned} (needs ${steadyNeed})` },
    { n: 3, name: 'No against call rests on a rumour or an analyst\'s view', met: measured(jumps.all.against > 0, againstWeak === 0), count: `${againstWeak} of ${jumps.all.against}` },
    { n: 4, name: 'At least 8 of the 10 controls at 0.1 or less', met: measured(controlCounts.asked > 0, controlCounts.asked === CONTROLS && controlCounts.atOrBelow >= CONTROLS_NEEDED), count: `${controlCounts.atOrBelow} of ${controlCounts.asked}` },
    { n: 5, name: 'At most 3 cents per idea-week, all in (the mean)', met: measured(allInMicro.length > 0, sum(allInMicro) <= COST_BAR_MICRO * allInMicro.length), count: meanAllIn === null ? 'no idea-week priced' : `$${meanAllIn.toFixed(4)}` },
  ];

  const readCheckFails = tally(rows.flatMap((x) => (x.r.call !== null ? Object.entries(x.reading.check.checks).filter(([, ok]) => !ok).map(([k]) => k) : [])));
  return {
    counts: { events: eventCounts, told, jumps, controls: controlCounts, spread, repeat, sources, evidence: { byCall: evidence, againstWeak }, cost, readCheckFails, readMachineryOther: sum(rows.map((x) => x.reading?.check?.machineryOther ?? 0)) },
    bars,
    detail: rows.map((x) => ({ key: x.key, ideaId: x.idea.id, week: x.week, p: x.s.p, change: x.change, rise: x.rise, call: x.r.call, why: x.r.why, held: x.held, evidence: x.s.evidence })),
  };
}

