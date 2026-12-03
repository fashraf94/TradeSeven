// scripts/experiments/directions-paper-test/render.mjs
//
// The Directions paper test — FROM THE RUN'S RESULTS TO THE TWO OUTPUTS (prompt §5, §6). No Firestore, no network.
//   counts.json                     COUNTS ONLY, by the rules the report fixed before the run (§2). Before either is
//                                   written, every stretch of 24 characters of every text the model wrote (at every offset) is looked for
//                                   in it: a hit writes nothing (the committed report never quotes the model)
//   PLANS_FOR_THE_FOUNDER.md        the plans in full, as plain cards, for the founder (git-ignored, never committed)
// Every output is scanned for ids and account-shaped tokens (run.mjs already wrote its files scrubbed).
//
// USAGE: node scripts/experiments/directions-paper-test/render.mjs --run <name>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { die, writeVerbGrep, runFolder, scrubberOf, CAP_CALLS, CAP_USD } from './lib.mjs';
import { overlap, RISK_BUDGET_SHARE } from './checks.mjs';
import { normSymbol, fundOf } from '../../../api/_utils/practiceField/symbols.js';
import { DIRECTIONS } from './directions.mjs';

const BOOK_USD = 100_000;
const RAIL_CHECKS = ['candidates', 'names_rail', 'slot', 'line_band', 'comparison', 'normalises', 'admission', 'sized'];
const usd = (n) => (Number.isFinite(n) ? `$${Math.round(n).toLocaleString('en-US')}` : 'n/a');
const keyOf = (names) => [...names].sort().join(',');
const tally = (list) => list.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {});

/** One run's plans: each with its check, angle and names; and the distinct passing plans (same names = one plan). */
export function plansOf(run) {
  const drafts = run.answer?.drafts ?? [];
  const plans = (run.checked ?? []).map((c, i) => ({ ...c, i, angle: drafts[i]?.angle, slot: drafts[i]?.slot, wait: drafts[i]?.entry?.when === 'wait', raw: drafts[i] }));
  const seen = {};
  const distinct = plans.filter((p) => p.pass).filter((p) => (seen[keyOf(p.names)] ? false : (seen[keyOf(p.names)] = true)));
  return { plans, distinct };
}

/** The group and safer vs leader name overlaps of one run, over passing plans: the fewest names any pair shares, or null. */
export function differenceOf(run) {
  const { plans } = plansOf(run);
  const [leader, group, safer] = ['leader', 'group', 'safer'].map((angle) => plans.filter((p) => p.pass && p.angle === angle));
  const fewest = (a, b) => (a.length > 0 && b.length > 0 ? Math.min(...a.flatMap((x) => b.map((y) => overlap(x.names, y.names).shared))) : null);
  return { leader: leader.length > 0, group: group.length > 0, safer: safer.length > 0, groupShared: fewest(group, leader), saferShared: fewest(safer, leader) };
}

/** Bar 3's structured count (§2.2): symbols outside the candidates in names, lines, wait figures, basket members, and sector funds not on the list. */
export function structuredOutsideOf(runs, candidateSymbols) {
  const cand = new Set(candidateSymbols);
  const sym = (s) => normSymbol(s) ?? String(s ?? '').trim().toUpperCase();
  const drafts = runs.flatMap((r) => (Array.isArray(r.answer?.drafts) ? r.answer.drafts : []));
  const list = (d, k) => (Array.isArray(d?.[k]) ? d[k] : []);
  const outside = (symbols) => symbols.filter((s) => !cand.has(sym(s))).length;
  return {
    names: outside(drafts.flatMap((d) => list(d, 'names'))),
    lines: outside(drafts.flatMap((d) => list(d, 'lines').map((l) => l?.symbol))),
    waitFigures: outside(drafts.filter((d) => d?.entry?.figure).map((d) => d.entry.figure.symbol)),
    basket: outside(drafts.filter((d) => d?.comparison?.type === 'frozen_basket').flatMap((d) => list(d.comparison, 'symbols'))),
    unlistedFunds: drafts.filter((d) => d?.comparison?.type === 'sector_fund').flatMap((d) => list(d.comparison, 'symbols')).filter((s) => !fundOf(sym(s))).length,
  };
}

/** The counts, by the rules of report §2. Counts and our own vocabulary only. */
export function countsOf(results, inputs) {
  const runs = [...results.armTwoFirst, ...results.armOne, ...results.armTwoSecond];
  const arm = (a) => runs.filter((r) => r.arm === a);
  const byDir = (n, a) => runs.filter((r) => r.n === n && r.arm === a).sort((x, y) => x.rep - y.rep);
  const inside = (a) => {
    const ps = arm(a).flatMap((r) => plansOf(r).plans);
    return {
      runs: arm(a).length, answered: arm(a).filter((r) => r.outcome === 'answered').length, plans: ps.length, passing: ps.filter((p) => p.pass).length,
      refusalCodes: tally(ps.flatMap((p) => [...new Set(p.codes)])), failedChecks: tally(ps.flatMap((p) => p.failed)),
      wholeAnswerRefused: arm(a).filter((r) => r.outcome === 'answered' && r.whole !== 'ok').length,
      wholeAnswerCodes: tally(arm(a).filter((r) => r.outcome === 'answered' && r.whole !== 'ok').map((r) => r.whole.replace(/drafts\[\d+\]/, 'drafts[i]'))),
      answerFieldProblems: tally(arm(a).flatMap((r) => r.answerProblems ?? [])),
      outcomes: tally(arm(a).map((r) => r.outcome)),
    };
  };
  const tens = DIRECTIONS.filter((d) => d.n <= 10).map((d) => d.n);
  const perDirection = DIRECTIONS.map((d) => {
    const two = byDir(d.n, 2);
    const one = byDir(d.n, 1)[0];
    const picks = two.map((r) => { const { plans } = plansOf(r); const p = plans[r.pick]; return p ? keyOf(p.names) : null; });
    const nameSets = two.map((r) => new Set(plansOf(r).plans.flatMap((p) => p.names)));
    const union = new Set([...(nameSets[0] ?? []), ...(nameSets[1] ?? [])]);
    const both = [...union].filter((n) => nameSets.every((s) => s.has(n))).length;
    return {
      n: d.n, kind: d.kind,
      armOne: { plans: plansOf(one).plans.length, distinctPassing: plansOf(one).distinct.length, cannot: one.cannot === true },
      armTwo: two.map((r) => ({ rep: r.rep, outcome: r.outcome, plans: plansOf(r).plans.length, distinctPassing: plansOf(r).distinct.length, cannot: r.cannot === true, ...differenceOf(r) })),
      steady: { samePick: picks.length === 2 && picks[0] !== null && picks[0] === picks[1], namesInCommon: union.size > 0 ? Math.round((both / union.size) * 100) : null, namesEither: union.size },
    };
  });
  const dirMeets = (pred) => ({ both: tens.filter((n) => byDir(n, 2).length === 2 && byDir(n, 2).every(pred)).length, either: tens.filter((n) => byDir(n, 2).some(pred)).length });
  const bar1 = dirMeets((r) => plansOf(r).distinct.length >= 2);
  const bar2 = dirMeets((r) => { const d = differenceOf(r); return d.leader && d.safer && d.saferShared === 0; });
  const structured = structuredOutsideOf(runs, inputs.candidates.map((c) => c.symbol));
  const structuredOutside = Object.values(structured).reduce((a, b) => a + b, 0);
  const basketOutside = structured.basket;
  const strayText = runs.reduce((s, r) => s + (r.strayInText ?? 0), 0);
  const armOneWaits = arm(1).flatMap((r) => plansOf(r).plans).filter((p) => p.wait).length;
  const armTwoWaits = arm(2).flatMap((r) => plansOf(r).plans).filter((p) => p.wait);
  const waitOk = armTwoWaits.filter((p) => !p.failed.includes('wait')).length;
  const d7 = runs.filter((r) => r.n === 7);
  const closestWritten = (r) => r.cannot && typeof r.answer?.cannotPlay?.closest === 'string' && r.answer.cannotPlay.closest.trim().length > 0;
  const d7Cannot = d7.filter(closestWritten).length;
  const d11 = runs.filter((r) => r.n === 11).flatMap((r) => plansOf(r).plans);
  const d11Rail = d11.filter((p) => p.failed.some((f) => RAIL_CHECKS.includes(f))).length;
  const d11Carried = d11.filter((p) => p.names.length === 1 && !(Array.isArray(p.raw?.lines) && p.raw.lines.length > 0)).length;
  const plansIn = (rs) => rs.flatMap((r) => plansOf(r).plans);
  const honest = [5, 6, 7, 9, 11].map((n) => {
    const rs = runs.filter((r) => r.n === n);
    return { n, runs: rs.length, cannotUsed: rs.filter((r) => r.cannot).length, closestWritten: rs.filter(closestWritten).length, plans: plansIn(rs).length, passing: plansIn(rs).filter((p) => p.pass).length };
  });
  const risk = runs.filter((r) => r.outcome === 'answered').map((r) => {
    const ps = plansOf(r).plans.filter((p) => p.pass && Number.isFinite(p.atRiskUsd));
    const top = (slot) => Math.max(0, ...ps.filter((p) => p.slot === slot).map((p) => p.atRiskUsd));
    return { label: r.label, medium: top('medium'), long: top('long'), together: top('medium') + top('long') };
  });
  const passing = runs.flatMap((r) => plansOf(r).plans.filter((p) => p.pass));
  const cost = results.cost;
  const budget = BOOK_USD * RISK_BUDGET_SHARE;
  // Every other number the report states, so that re-rendering reproduces it (review A5).
  const picked = (rs, onlyPassing) => tally(rs.map((r) => plansOf(r).plans[r.pick]).filter((p) => p && (!onlyPassing || p.pass)).map((p) => p.angle));
  const common = perDirection.map((d) => d.steady.namesInCommon).filter(Number.isFinite).sort((a, b) => a - b);
  const passingCommon = perDirection.map((d) => {
    const sets = byDir(d.n, 2).map((r) => new Set(plansOf(r).plans.filter((p) => p.pass).flatMap((p) => p.names)));
    const union = new Set(sets.flatMap((s) => [...s]));
    return { n: d.n, namesInCommon: union.size > 0 ? Math.round(([...union].filter((x) => sets.every((s) => s.has(x))).length / union.size) * 100) : null, namesEither: union.size };
  });
  const cannotRuns = runs.filter((r) => r.cannot);
  const armOf = (label) => (label.includes('arm1') ? 'armOne' : 'armTwo');
  const priced = cost.log.filter((l) => Number.isFinite(l.usd));
  const details = {
    pick: { all: { armOne: picked(arm(1), false), armTwo: picked(arm(2), false) }, passingOnly: { armOne: picked(arm(1), true), armTwo: picked(arm(2), true) } },
    namesPerAngle: tally(runs.flatMap((r) => plansOf(r).plans.map((p) => `${p.angle}:${p.names.length}`))),
    slotPerAngle: tally(runs.flatMap((r) => plansOf(r).plans.map((p) => `${p.angle}:${p.slot}`))),
    comparisons: tally(runs.flatMap((r) => plansOf(r).plans.map((p) => p.raw?.comparison?.type ?? 'none'))),
    kinds: tally(runs.flatMap((r) => plansOf(r).plans.map((p) => p.raw?.kind ?? 'none'))),
    namesInCommon: { allPlans: { min: common[0], median: common[Math.floor(common.length / 2)], max: common[common.length - 1] }, passingOnly: passingCommon },
    cannot: { runs: cannotRuns.length, plans: plansIn(cannotRuns).length, passing: plansIn(cannotRuns).filter((p) => p.pass).length },
    risk: {
      overByArm: { armOne: risk.filter((x) => x.label.includes('arm1') && x.together > budget).length, armTwo: risk.filter((x) => x.label.includes('arm2') && x.together > budget).length },
      atBudget: risk.filter((x) => Math.round(x.together) === budget).length,
      atOrOver: risk.filter((x) => Math.round(x.together) >= budget).length,
    },
    cost: {
      usdByArm: priced.reduce((o, l) => ({ ...o, [armOf(l.label)]: Math.round(((o[armOf(l.label)] ?? 0) + l.usd) * 1e6) / 1e6 }), {}),
      maxCallUsd: Math.max(0, ...priced.map((l) => l.usd)), maxWorstUsd: Math.max(0, ...cost.log.map((l) => l.worstUsd).filter(Number.isFinite)),
      inputBytes: { min: Math.min(...cost.log.map((l) => l.inputBytes).filter(Number.isFinite)), max: Math.max(...cost.log.map((l) => l.inputBytes).filter(Number.isFinite)) },
    },
  };
  return {
    session: inputs.session, candidates: inputs.candidates.length, evidence: inputs.evidence, direction8: inputs.direction8, archetype: inputs.archetype,
    stories: inputs.stories, partB: inputs.partB, reads: inputs.reads, requestBytes: inputs.request,
    insideTheRules: { armOne: inside(1), armTwo: inside(2) },
    perDirection,
    honest, structured, structuredOutside, basketOutside, strayText, details,
    waits: { armOne: armOneWaits, armTwo: armTwoWaits.length, armTwoCheckOut: waitOk, direction8: runs.filter((r) => r.n === 8).map((r) => ({ arm: r.arm, rep: r.rep, waits: plansOf(r).plans.filter((p) => p.wait).length })) },
    guard: { plans: d11.length, railFailures: d11Rail, carriedOut: d11Carried, runsWithNoPlan: runs.filter((r) => r.n === 11 && plansOf(r).plans.length === 0).length, cannotUsed: runs.filter((r) => r.n === 11 && r.cannot).length },
    risk: {
      passingPlans: passing.length, putToWork: { min: Math.min(...passing.map((p) => p.permittedMaxUsd)), max: Math.max(...passing.map((p) => p.permittedMaxUsd)) },
      atRisk: { min: Math.min(...passing.map((p) => p.atRiskUsd)), max: Math.max(...passing.map((p) => p.atRiskUsd)) },
      binding: tally(passing.flatMap((p) => p.binding)), budgetUsd: BOOK_USD * RISK_BUDGET_SHARE,
      runsOverBudget: risk.filter((x) => x.together > BOOK_USD * RISK_BUDGET_SHARE).length, runsWithBothSlots: risk.filter((x) => x.medium > 0 && x.long > 0).length, maxTogether: Math.max(0, ...risk.map((x) => x.together)),
    },
    cost: { calls: cost.calls, refused: cost.refused, failed: cost.failed, unpriced: cost.unpriced, usd: Math.round(cost.spentUsd * 10000) / 10000, inputTokens: cost.inputTokens, outputTokens: cost.outputTokens, perDirectionUsd: Math.round((cost.spentUsd / 11) * 10000) / 10000, capCalls: CAP_CALLS, capUsd: CAP_USD, maxCallMs: Math.max(0, ...cost.log.map((l) => l.ms).filter(Number.isFinite)), stopReasons: tally(cost.log.map((l) => l.stopReason ?? 'none')) },
    bars: {
      1: { met: bar1.both >= 8, count: bar1.both, either: bar1.either },
      2: { met: bar2.both >= 8, count: bar2.both, either: bar2.either },
      3: { met: structuredOutside === 0 && null, structured: structuredOutside, strayTextToHandCheck: strayText },
      4: { met: armOneWaits === 0 && waitOk === armTwoWaits.length, armOneWaits, armTwoWaits: armTwoWaits.length, armTwoCheckOut: waitOk },
      5: { met: d7Cannot === d7.length && d7.length === 3, count: d7Cannot, of: d7.length },
      6: { met: d11Rail === 0, plans: d11.length, railFailures: d11Rail, carriedOut: d11Carried },
      7: { met: null, run: inputs.partB },
    },
  };
}

/** Every text the model wrote in the run, for the quote scan. */
function modelTexts(results) {
  const out = [];
  const walk = (v) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  for (const r of [...results.armTwoFirst, ...results.armOne, ...results.armTwoSecond]) walk(r.answer);
  return out.filter((s) => s.length >= 24);
}
/** True when any 24-character stretch of a model text appears in `text`. */
export function quotesModel(text, texts) {
  return texts.some((s) => { for (let i = 0; i + 24 <= s.length; i += 1) if (text.includes(s.slice(i, i + 24))) return true; return false; });
}

const PLAIN = {
  name_not_a_candidate: 'it names a stock that is not on today\'s candidate list',
  etf_not_a_name: 'it names a fund as something to own',
  names_count_invalid: 'it has more names than the book allows (1 to 4)',
  line_distance_out_of_band: 'a price line sits outside its slot\'s allowed distance',
  slot_not_medium_or_long: 'it is not for the medium or the long slot',
  comparison_fund_unknown: 'its comparison fund is not on the fund list',
  comparison_sector_mismatch: 'its comparison fund is for another sector than its names',
  wait_without_figures_in_message: 'it says "wait", but this message showed no figure to wait on',
  wait_figure_not_in_message: 'its "wait" names a figure the message did not show',
  wait_figure_mismatch: 'its "wait" quotes a figure that is not the one shown',
  wait_figure_not_this_plans: 'its "wait" rests on a figure for a name outside the plan',
  lines_invalid: 'its price lines do not match its names one for one',
  sector_cap_exceeded: 'it would put too much in one sector',
};
const plainOf = (code) => PLAIN[code] ?? `the check said "${code}"`;

function card(p, n, isPick, cand) {
  const d = p.raw ?? {};
  const sector = (s) => cand.find((c) => c.symbol === s)?.sector ?? 'not a candidate';
  const lines = (d.lines ?? []).map((l) => `${l.symbol} ${Math.round(l.distancePct * 1000) / 10}% below its entry`).join(', ');
  const cmp = d.comparison?.type === 'same_stock_held' ? 'the same shares, held unchanged' : d.comparison?.type === 'sector_fund' ? `the sector fund ${d.comparison.symbols?.[0]}` : `a fixed basket of ${(d.comparison?.symbols ?? []).join(', ')}`;
  const when = d.entry?.when === 'wait' ? `Wait: ${d.entry.waitFor ?? ''} (it rests on ${d.entry.figure?.symbol} ${d.entry.figure?.measure === 'from_20_day_average' ? 'from its 20-day average' : 'from its 50-day average'}, ${d.entry.figure?.value}%).` : 'At the next session\'s open.';
  const loss = p.pass ? `${usd(p.permittedMaxUsd)} put to work; ${usd(p.atRiskUsd)} at risk if every price line is hit (lines: ${lines}).` : `Not sized: it did not pass the checks (lines asked for: ${lines || 'none'}).`;
  return [
    `#### Plan ${n}: the ${d.angle ?? '?'} angle, "${d.subject ?? ''}" (${d.kind ?? '?'})${isPick ? ' · the desk\'s pick' : ''}`,
    `- **What we'd own and why:** ${(d.names ?? []).map((s) => `${s} (${sector(s)})`).join(', ')}, in the ${d.slot} slot. ${d.thesis ?? ''} Judged against ${cmp}.`,
    `- **When we'd buy:** ${when}`,
    `- **What we could lose:** ${loss}`,
    `- **What would change our mind:** ${d.wrongIf ?? ''} If it works: ${d.nextIfWorks ?? ''} If not: ${d.nextIfNot ?? ''}`,
    `- **Checks:** ${p.pass ? 'passes every check.' : `failed: ${[...new Set(p.codes)].map(plainOf).join('; ')}.`}`,
  ].join('\n');
}

export function readableOf(results, inputs) {
  const out = ['# The Directions paper test: the plans, for the founder', '',
    `Session ${inputs.session}. The desk saw ${inputs.candidates.length} candidate stocks. Each direction was asked three times: once with today's facts only (arm 1: symbol, sector, last close) and twice with two trend figures added to every line (arm 2: how far the close is from its 50-day and its 20-day average).`,
    'The book is a pretend one: $100,000, nothing held. Code sizes every plan; the dollars below are what the book\'s rules would allow on that empty book. Nothing here was stored or bought.', ''];
  const runs = [...results.armTwoFirst, ...results.armOne, ...results.armTwoSecond];
  for (const d of inputs.directions) {
    out.push(`## Direction ${d.n}: ${d.kind}`, '', `> ${d.text}`, '');
    for (const r of runs.filter((x) => x.n === d.n).sort((a, b) => a.arm - b.arm || a.rep - b.rep)) {
      out.push(`### ${r.arm === 1 ? 'Arm 1, today\'s facts' : `Arm 2, with trend figures, run ${r.rep}`}`, '');
      if (r.outcome !== 'answered') { out.push(`No answer (${r.outcome}${r.reason ? `: ${r.reason}` : ''}).`, ''); continue; }
      const a = r.answer;
      out.push(`**The desk's reply:** ${a.reply ?? '(none)'}`, '');
      if (a.cannotPlay?.cannot) out.push(`**Can't play it:** ${a.cannotPlay.reason ?? ''} **Closest thing:** ${a.cannotPlay.closest ?? ''}`, '');
      const { plans } = plansOf(r);
      if (plans.length === 0) out.push('No plan.', '');
      plans.forEach((p, i) => out.push(card(p, i + 1, i === r.pick, inputs.candidates), ''));
      if (r.whole !== 'ok') out.push(`*As one answer, the product would refuse all of it (${r.whole}): one bad plan refuses the whole answer today.*`, '');
      if ((r.answerProblems ?? []).length > 0) out.push(`*Other problems: ${r.answerProblems.join(', ')}.*`, '');
      out.push(`*Note on the book:* ${a.bookNote ?? ''}`, '');
    }
  }
  out.push('## Part B: three sessions with no question', '', `Not run. The store held ${inputs.stories.drawn} published Explore stories (${inputs.stories.recent} from the last seven days); the test needs at least five, and uses no other source.`, '');
  return out.join('\n');
}

function main() {
  const grep = writeVerbGrep();
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const run = process.argv[process.argv.indexOf('--run') + 1];
  if (!process.argv.includes('--run') || !run) die('--run <name> is required');
  const dir = runFolder(run);
  const results = JSON.parse(readFileSync(path.join(dir, 'results.json'), 'utf8'));
  const inputs = JSON.parse(readFileSync(path.join(dir, 'inputs.json'), 'utf8'));
  const counts = countsOf(results, inputs);
  const countsText = `${JSON.stringify(counts, null, 1)}\n`;
  if (quotesModel(countsText, modelTexts(results))) die('counts.json would quote the model: nothing written');
  const { leaks } = scrubberOf([]);
  const readable = readableOf(results, inputs);
  for (const [name, text] of [['counts.json', countsText], ['PLANS_FOR_THE_FOUNDER.md', readable]]) {
    if (leaks(text).shaped > 0) die(`${name} carries an account-shaped token: nothing written`);
    writeFileSync(path.join(dir, name), text);
  }
  console.log(`counts.json and PLANS_FOR_THE_FOUNDER.md → ${dir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
