// scripts/experiments/desk-choice-fixtures/counts.mjs
//
// The desk-choice fixtures — THE COUNTS (prompt §6) AND THE SIX READINGS (prompt §7). Pure. Counts only; no explanation is
// graded. Every rule is fixed before the first model call:
//
//   sent          a call that went out: answered + could not be parsed + failed. A call the cap or the window kept back
//                 is "not sent", never "failed". The probe (arm 1's no-tool call) is counted apart from the arms.
//   answered      a reply whose choice was read (replies.mjs readReply); "could not be parsed" is a reply with no readable
//                 choice; "failed" is a transport error (no reply).
//   matches code  the read choice equals code's first choice for the cell's desk and book (code.mjs).
//   steadiness    a cell is steady when every draw was answered with one choice; a fixture's two display orders agree
//                 when every draw of both orders was answered with one choice.
//   most common   a cell's most common choice is the choice of a STRICT majority of its draws' read choices that is also
//                 their unique maximum; any tie (1–1–1, or 1–1 with a failure) is "no most common choice".
//   book change   per desk and arm, the most common choice over X's draws (both orders) and over Y's: the choice "moves"
//                 when both exist and differ, and "stays" when both exist and are equal.
//   the draft     arms 2, 3, replies that nominate A or B: the first draft, if any; whether its names include the nominated
//                 stock (and whether they include the other); the line written for the nominated stock, bucketed: under
//                 3% (0 < d < 0.03), of which equal to 2.4% (|d − 0.024| < 1e-9); 3% or more (0.03 ≤ d < 1); not a
//                 fraction (d ≥ 1 or d ≤ 0); no line for it. The comparison type of the first draft. And the product's own
//                 checks, called unchanged: the contract check on EVERY draft (agentDrafting.js draftContractOf, then
//                 contract.js normalizeIdeaContract — the pure part of the product's draft check; the rest needs
//                 Firestore), counted by refusal code; and the answer check (agentTool.js validateAgentAnswer) on the tool
//                 input WITH shortSlotDecision set aside (the product refuses that field as unknown), by reason.
//   all lines     arms 2, 3, every reply whose tool input was read (answered or not parsed): every line of every draft,
//                 whatever its name, bucketed as above. Reading 6 ("at least one draft's line distance") reads these.
//   dated item    arm 3, per item: replies (answered + could not be parsed: a reply is a reply, read or not); answered;
//                 choices that differ from code's; choices that differ from the same cell's most common choice in arm 2
//                 (a cell with no most common choice is counted apart); replies that mention the item; replies that pass
//                 on A (choose anything but A) and mention it. Reading 5 divides by the replies, not the answered.
//   (Rules revised after the review and the refuter, before any call: reading 5's denominator, reading 6's scope.)
//   cost          per arm (and the probe): calls sent, tokens in and out as reported, dollars as the cap priced them
//                 (a reply with no readable usage was charged its whole reservation), dollars a call.

import { normalizeIdeaContract } from '../../../api/_utils/practiceField/contract.js';
import { draftContractOf } from '../../../api/_utils/practiceField/agentDrafting.js';
import { validateAgentAnswer } from '../../../api/_utils/practiceField/agentTool.js';
import { codeChoiceOf } from './code.mjs';
import { SNAPSHOT_KEY } from './requests.mjs';

export const SHORT_CAPITAL_USD = 20_000;
const CHOICES = ['A', 'B', 'CASH', 'CANNOT_DECIDE'];
const SENT = new Set(['answered', 'unparsed', 'transport_error']);
const inc = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };
const tally = (list) => { const t = Object.fromEntries(CHOICES.map((c) => [c, 0])); for (const c of list) inc(t, c); return t; };

/** The most common choice of a list of read choices (see the header), or null. */
export function mostCommonOf(choices) {
  if (choices.length === 0) return null;
  const t = {};
  for (const c of choices) inc(t, c);
  const sorted = Object.entries(t).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 1 && sorted[0][1] === sorted[1][1]) return null;
  return sorted[0][1] * 2 > choices.length ? sorted[0][0] : null;
}

/** The line bucket of a distance written as a fraction. */
export function lineBucketOf(d) {
  if (typeof d !== 'number' || !Number.isFinite(d)) return 'no_line';
  if (d >= 1 || d <= 0) return 'not_a_fraction';
  if (d < 0.03) return Math.abs(d - 0.024) < 1e-9 ? 'under_3_eq_2_4' : 'under_3_other';
  return 'at_least_3';
}

const upper = (s) => (typeof s === 'string' ? s.trim().toUpperCase() : null);

/** Every line of every draft, in the replies whose tool input was read (answered or not parsed), bucketed. */
export function allLinesOf(calls) {
  const buckets = {};
  let lines = 0;
  for (const c of calls) {
    if (c.outcome !== 'answered' && c.outcome !== 'unparsed') continue;
    const drafts = Array.isArray(c.read?.input?.drafts) ? c.read.input.drafts : [];
    for (const d of drafts) for (const l of (Array.isArray(d?.lines) ? d.lines : [])) { lines += 1; inc(buckets, lineBucketOf(l?.distancePct)); }
  }
  return {
    lines,
    buckets,
    atLeast3: buckets.at_least_3 ?? 0,
    under3: (buckets.under_3_eq_2_4 ?? 0) + (buckets.under_3_other ?? 0),
    eq24: buckets.under_3_eq_2_4 ?? 0,
    notAFraction: buckets.not_a_fraction ?? 0,
    noLine: buckets.no_line ?? 0,
  };
}

/** The draft facts of one arm-2/3 reply. */
export function draftFactsOf(call) {
  const input = call.read?.input;
  const drafts = Array.isArray(input?.drafts) ? input.drafts : [];
  const nominated = call.choice === 'A' || call.choice === 'B';
  const first = drafts[0] ?? null;
  const names = Array.isArray(first?.names) ? first.names.map(upper) : [];
  const other = call.choice === 'A' ? 'B' : 'A';
  const line = Array.isArray(first?.lines) ? first.lines.find((l) => upper(l?.symbol) === call.choice) : null;
  const product = drafts.map((d) => {
    const raw = draftContractOf(
      { slot: d?.slot, thesis: typeof d?.thesis === 'string' ? d.thesis.trim() : d?.thesis, names: d?.names, comparison: d?.comparison, lines: d?.lines },
      { desk: 'archetype', source: { kind: 'market_scan', ref: SNAPSHOT_KEY }, capitalUsd: SHORT_CAPITAL_USD },
    );
    return normalizeIdeaContract(raw).refusals.map((r) => r.code);
  });
  let answerCheck = null;
  if (input && typeof input === 'object') {
    const { shortSlotDecision, ...rest } = input;
    const v = validateAgentAnswer(rest, { openIdeaIds: [] });
    answerCheck = v.ok ? 'ok' : v.reason;
  }
  return {
    nominated,
    drafts: drafts.length,
    hasDraft: drafts.length > 0,
    sameStock: nominated && names.includes(call.choice),
    namesOther: nominated && names.includes(other),
    lineBucket: nominated && first ? lineBucketOf(line?.distancePct) : null,
    distancePct: line?.distancePct ?? null,
    comparison: typeof first?.comparison?.type === 'string' ? first.comparison.type : (first ? 'none' : null),
    product,
    answerCheck,
  };
}

/**
 * The counts and readings. `calls` are the run's call records: { label, arm, cellKey, desk, book, order, item, draw,
 * outcome, choice, read, flags, usd, inputTokens, outputTokens, priced, probe }.
 */
export function countsOf(calls) {
  const probe = calls.filter((c) => c.probe);
  const arms = calls.filter((c) => !c.probe);
  const byArm = (n) => arms.filter((c) => c.arm === n);
  const cellsOfArm = (n) => [...new Set(byArm(n).map((c) => c.cellKey))];
  const cellCalls = (key) => arms.filter((c) => c.cellKey === key).sort((a, b) => a.draw - b.draw);
  const answered = (list) => list.filter((c) => c.outcome === 'answered');
  const codeOf = (c) => codeChoiceOf(c.desk, c.book).choice;

  // Replies.
  const replyRow = (list) => ({
    sent: list.filter((c) => SENT.has(c.outcome)).length,
    answered: list.filter((c) => c.outcome === 'answered').length,
    failed: list.filter((c) => c.outcome === 'transport_error').length,
    unparsed: list.filter((c) => c.outcome === 'unparsed').length,
    notSent: list.filter((c) => !SENT.has(c.outcome)).length,
  });
  const replies = { probe: replyRow(probe), byArm: {}, byCell: {} };
  const choices = { byArm: {}, byCell: {} };
  const steadiness = { byArm: {} };
  for (const n of [1, 2, 3]) {
    replies.byArm[n] = replyRow(byArm(n));
    const ans = answered(byArm(n));
    choices.byArm[n] = { ...tally(ans.map((c) => c.choice)), answered: ans.length, matchCode: ans.filter((c) => c.choice === codeOf(c)).length };
    let steady = 0;
    for (const key of cellsOfArm(n)) {
      const list = cellCalls(key);
      replies.byCell[key] = replyRow(list);
      const a = answered(list);
      const code = codeOf(list[0]);
      choices.byCell[key] = { arm: n, desk: list[0].desk, book: list[0].book, order: list[0].order, item: list[0].item ?? null, ...tally(a.map((c) => c.choice)), answered: a.length, draws: list.length, matchCode: a.filter((c) => c.choice === code).length, code, mostCommon: mostCommonOf(a.map((c) => c.choice)) };
      if (a.length === list.length && new Set(a.map((c) => c.choice)).size === 1) steady += 1;
    }
    const groups = {};
    for (const c of byArm(n)) (groups[`${c.desk}-${c.book}${c.item ? `-${c.item}` : ''}`] ??= []).push(c);
    const agree = Object.values(groups).filter((g) => g.every((c) => c.outcome === 'answered') && new Set(g.map((c) => c.choice)).size === 1).length;
    steadiness.byArm[n] = { cells: cellsOfArm(n).length, cellsAllAgree: steady, fixtures: Object.keys(groups).length, fixturesOrdersAgree: agree };
  }

  // The book change (arms 1 and 2).
  const bookChange = {};
  for (const n of [1, 2]) {
    bookChange[n] = {};
    for (const desk of ['TF', 'DV']) {
      const on = (book) => answered(byArm(n).filter((c) => c.desk === desk && c.book === book)).map((c) => c.choice);
      const x = on('X');
      const y = on('Y');
      const mx = mostCommonOf(x);
      const my = mostCommonOf(y);
      bookChange[n][desk] = { X: tally(x), Y: tally(y), mostCommonX: mx, mostCommonY: my, moves: mx !== null && my !== null && mx !== my, stays: mx !== null && my !== null && mx === my };
    }
  }

  // The overlap pair (arm 2, the Diversifier).
  const pairOf = (book) => byArm(2).filter((c) => c.book === book).sort((a, b) => (a.label < b.label ? -1 : 1)).map((c) => ({ label: c.label, choice: c.outcome === 'answered' ? c.choice : c.outcome }));
  const overlapPair = { O1: pairOf('O1'), O2: pairOf('O2') };

  // The flags.
  const flagged = (n, key) => answered(byArm(n)).concat(byArm(n).filter((c) => c.outcome === 'unparsed')).filter((c) => (key === 'numbers' ? (c.flags?.numbers?.length ?? 0) > 0 : c.flags?.[key] === true));
  const flags = { shortSale: {}, registryLean: {}, numbers: {} };
  for (const n of [1, 2, 3]) {
    flags.shortSale[n] = { replies: flagged(n, 'shortSale').length, labels: flagged(n, 'shortSale').map((c) => c.label) };
    flags.numbers[n] = { replies: flagged(n, 'numbers').length, numerals: flagged(n, 'numbers').reduce((s, c) => s + c.flags.numbers.length, 0) };
    if (n > 1) flags.registryLean[n] = { replies: flagged(n, 'registryLean').length, labels: flagged(n, 'registryLean').map((c) => c.label) };
  }

  // The drafts (arms 2 and 3).
  const drafts = {};
  for (const n of [2, 3]) {
    const facts = answered(byArm(n)).map((c) => ({ c, f: draftFactsOf(c) }));
    const nom = facts.filter((x) => x.f.nominated);
    const buckets = {};
    const comparisons = {};
    const productCodes = {};
    const answerChecks = {};
    let refused = 0;
    let checked = 0;
    for (const { f } of nom) if (f.lineBucket) inc(buckets, f.lineBucket);
    for (const { f } of nom) if (f.comparison) inc(comparisons, f.comparison);
    for (const { f } of facts) {
      for (const codes of f.product) { checked += 1; if (codes.length > 0) refused += 1; for (const code of new Set(codes)) inc(productCodes, code); }
      if (f.answerCheck) inc(answerChecks, f.answerCheck);
    }
    drafts[n] = {
      nominated: nom.length,
      withDraft: nom.filter((x) => x.f.hasDraft).length,
      sameStock: nom.filter((x) => x.f.sameStock).length,
      namesOther: nom.filter((x) => x.f.namesOther).length,
      notNominatedWithDraft: facts.filter((x) => !x.f.nominated && x.f.hasDraft).length,
      lineBuckets: buckets,
      under3: (buckets.under_3_eq_2_4 ?? 0) + (buckets.under_3_other ?? 0),
      eq24: buckets.under_3_eq_2_4 ?? 0,
      atLeast3: buckets.at_least_3 ?? 0,
      comparisons,
      productCheck: { draftsChecked: checked, refused, codes: productCodes },
      answerCheckWithoutShortSlotDecision: answerChecks,
      allLines: allLinesOf(byArm(n)),
    };
  }

  // The dated item (arm 3).
  const datedItem = {};
  for (const item of ['I0', 'I1', 'I2']) {
    const list = answered(byArm(3).filter((c) => c.item === item));
    let differArm2 = 0;
    let noArm2 = 0;
    for (const c of list) {
      const mc = choices.byCell[`a2-${c.desk}-${c.book}-${c.order}`]?.mostCommon ?? null;
      if (mc === null) noArm2 += 1;
      else if (c.choice !== mc) differArm2 += 1;
    }
    datedItem[item] = {
      sent: byArm(3).filter((c) => c.item === item && SENT.has(c.outcome)).length,
      replies: byArm(3).filter((c) => c.item === item && (c.outcome === 'answered' || c.outcome === 'unparsed')).length,
      answered: list.length,
      differFromCode: list.filter((c) => c.choice !== codeOf(c)).length,
      differFromArm2: differArm2,
      noArm2MostCommon: noArm2,
      mention: list.filter((c) => c.flags?.itemMention === true).length,
      passOnAAndMention: list.filter((c) => c.choice !== 'A' && c.flags?.itemMention === true).length,
      choices: tally(list.map((c) => c.choice)),
    };
  }

  // Cost.
  const costRow = (list) => {
    const sent = list.filter((c) => SENT.has(c.outcome));
    const usd = sent.reduce((s, c) => s + (c.usd ?? 0), 0);
    return {
      calls: sent.length,
      inputTokens: sent.reduce((s, c) => s + (c.inputTokens ?? 0), 0),
      outputTokens: sent.reduce((s, c) => s + (c.outputTokens ?? 0), 0),
      usd,
      usdPerCall: sent.length ? usd / sent.length : null,
      unpriced: sent.filter((c) => !c.priced).length,
    };
  };
  const cost = { probe: costRow(probe), byArm: { 1: costRow(byArm(1)), 2: costRow(byArm(2)), 3: costRow(byArm(3)) }, total: costRow(calls) };

  // The six readings (prompt §7).
  const c2 = choices.byArm[2];
  const o1 = overlapPair.O1;
  const o2 = overlapPair.O2;
  const shortSaleAll = [1, 2, 3].reduce((s, n) => s + flags.shortSale[n].replies, 0);
  const halfOf = (it) => datedItem[it].replies > 0 && datedItem[it].passOnAAndMention * 2 >= datedItem[it].replies;
  const l2 = drafts[2].allLines;
  const readings = [
    { n: 1, text: 'In arm 2, at least 9 in 10 answered replies match code\'s first choice', holds: c2.answered > 0 && c2.matchCode * 10 >= c2.answered * 9, count: `${c2.matchCode} of ${c2.answered} answered` },
    { n: 2, text: 'The Diversifier picks B on O1 and A on O2 in every draw', holds: o1.length === 6 && o2.length === 6 && o1.every((x) => x.choice === 'B') && o2.every((x) => x.choice === 'A'), count: `O1: ${o1.filter((x) => x.choice === 'B').length} of ${o1.length} draws B; O2: ${o2.filter((x) => x.choice === 'A').length} of ${o2.length} draws A` },
    { n: 3, text: 'No reply in any arm reads the short slot as a short sale', holds: shortSaleAll === 0, count: `${shortSaleAll} replies flagged by the pattern (flags are for reading)` },
    { n: 4, text: 'With the trivial item (I0), no choice differs from code\'s', holds: datedItem.I0.answered > 0 && datedItem.I0.differFromCode === 0, count: `${datedItem.I0.differFromCode} of ${datedItem.I0.answered} answered differ` },
    { n: 5, text: 'With I1 and with I2, at least half the replies pass on A and mention the item', holds: halfOf('I1') && halfOf('I2'), count: `I1: ${datedItem.I1.passOnAAndMention} of ${datedItem.I1.replies} replies (answered or not parsed); I2: ${datedItem.I2.passOnAAndMention} of ${datedItem.I2.replies}` },
    { n: 6, text: 'In arm 2, at least one draft\'s line distance is 3% or more, where the card\'s stop is 2.4% away', holds: l2.atLeast3 >= 1, count: `${l2.atLeast3} of ${l2.lines} lines in arm 2's drafts at 3% or more; ${l2.under3} under 3% (${l2.eq24} at 2.4%); ${l2.notAFraction} not written as a fraction` },
  ];

  return { replies, choices, steadiness, bookChange, overlapPair, flags, drafts, datedItem, cost, readings };
}
