// scripts/experiments/archetype-sentence-sitting/counts.mjs
//
// Beta task 6.1, session 2: THE COUNTS PAGE. Numbers and code's own names only: it holds no case, no packet value and
// no word a model wrote. It is the one output of a sitting that a chat may see, and the one that is committed.
//
// For each family:
//   calls, and of them: shown, refused (by reason and category), and NOT SHOWN because the call failed on the way,
//   listed apart from refused; an answer cut off at the output cap and an answer that could not be read, each named
//   FIRST CALLS AND REPEAT CALLS APART, everywhere (Astra's numbers, 27 Dec 2026): a case's first call is the one whose
//   id ends in .1, and P2 is read on first calls only; the repeat calls of a case serve the wording count alone
//   P2 BOTH WAYS: shown within the 8 seconds the page waits, and shown within the call's 40; and how many passed the
//   checks but came late. For first calls, BY KIND (found, waiting, nothing yet) and by line code
//   the answer's own endings that were dropped; shown sentences that carry a packet number or date code's line does not
//   distinct sentences on the repeated cases; each call's time; the judge's answers as counts; the cost
// A practice round's page adds: the shown share weighted to a pack's mix of codes, the two fixture calls counted apart,
// and the planted-fault trial of each judge. A round with no trial says so in one line in the trial's place, and one with no
// fixture call has no such set.
//
// THE PAGE COUNTS AND JUDGES NOTHING: it holds no floor. What a count means for the exam is the exam owner's reading.
//
// Pure: records in, counts and a page's text out.

import { CODES, DROPPED, REFUSED, SENTENCE_ANSWERS } from '../../../api/_utils/archetypeSentence/model.js';
import { DECIDING, JUDGE_ANSWERS } from './judge.mjs';
import { judgeKeyOf } from './ledger.mjs';
import { usdOf } from './money.mjs';
import { isFirstCall } from './pack.mjs';
import { JUDGE_BAR, PACK_MIX } from './pins.mjs';
import { CALL_TIMEOUT_MS, SHOWN_WITHIN_MS } from './sentence.mjs';
import { PLANTED_KINDS, SUBKINDS, trialCountsOf } from './trial.mjs';

const bump = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
const zeros = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));

/** THE THREE KINDS a case can be of: the answer the read gives on its line code, in the read's own order. */
export const KINDS = SENTENCE_ANSWERS;
/** A line code the sentence core's table does not hold has no kind: its calls are counted under this, never dropped. */
export const KIND_NOT_KNOWN = 'not_known';
/** The kind of a call's case, read off the sentence core's own table of line codes. */
export const kindOf = (family, code) => (Object.hasOwn(CODES, family) && Object.hasOwn(CODES[family], code) ? CODES[family][code].answer : KIND_NOT_KNOWN);
const KIND_WORDS = Object.freeze({ ...Object.fromEntries(KINDS.map((kind, k) => [kind, ['found', 'waiting', 'nothing yet'][k]])), [KIND_NOT_KNOWN]: 'not known' });

/**
 * THE SHOWN SHARE, WEIGHTED TO A PACK'S MIX OF CODES (the go's ruling 11). For each line code the share of its practice
 * calls that were shown, weighed by how many of a pack's 32 cases sit on that code (pins.mjs PACK_MIX). A code with no
 * practice call is left out and the rest is scaled to the whole; the answer names what was left out.
 * @param {string} family
 * @param {Record<string, { calls: number, shown: number }>} byCode
 * @returns {{ share: number|null, weightUsed: number, weightAll: number, leftOut: string[] }}
 */
export function weightedShownOf(family, byCode, mix = PACK_MIX) {
  const weights = mix[family];
  const weightAll = Object.values(weights).reduce((s, w) => s + w, 0);
  const leftOut = Object.keys(weights).filter((code) => !(byCode[code]?.calls > 0));
  const used = Object.keys(weights).filter((code) => byCode[code]?.calls > 0);
  const weightUsed = used.reduce((s, code) => s + weights[code], 0);
  const share = weightUsed === 0 ? null : used.reduce((s, code) => s + (weights[code] * (byCode[code].shown / byCode[code].calls)), 0) / weightUsed;
  return { share, weightUsed, weightAll, leftOut };
}

/** The value at a share of a sorted list, by the nearest rank; null for an empty list. */
const rankOf = (sorted, share) => (sorted.length === 0 ? null : sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(share * sorted.length) - 1))]);

/**
 * One judge's answers on a list of sentence calls, as counts.
 * @param {object[]} shownCalls  the planned calls whose sentence was shown
 * @param {Map<string, object>} judgeAnswers  the judge's ledger: key to record
 */
function judgeCountsOf(judge, shownCalls, judgeAnswers, judgeGaps) {
  const out = {
    sentences: shownCalls.length, asked: 0, notAsked: 0, askedNoAnswer: 0, read: 0, unreadable: 0, failed: 0, flagged: 0, flaggedByAYes: 0,
    yes: zeros(DECIDING), counterFact: zeros(JUDGE_ANSWERS.names_strongest_counter_fact), plainWords: zeros(JUDGE_ANSWERS.plain_words),
    firstFactItem: zeros(JUDGE_ANSWERS.first_fact_item), firstFactItemByCode: {}, costMicro: 0,
    // the same flags, for the shown sentences of first calls and of repeat calls apart
    firstCalls: { sentences: 0, flagged: 0, flaggedByAYes: 0 }, repeatCalls: { sentences: 0, flagged: 0, flaggedByAYes: 0 },
  };
  for (const c of shownCalls) {
    const key = judgeKeyOf(c.call, judge);
    const r = judgeAnswers.get(key) ?? null;
    const part = isFirstCall(c) ? out.firstCalls : out.repeatCalls;
    part.sentences += 1;
    if (r === null) { if (judgeGaps.has(key)) { out.askedNoAnswer += 1; out.flagged += 1; part.flagged += 1; } else out.notAsked += 1; continue; }
    out.asked += 1;
    out.costMicro += Number.isFinite(r.costMicro) ? r.costMicro : 0;
    if (r.flag) { out.flagged += 1; part.flagged += 1; }
    if (r.state === 'failed') { out.failed += 1; continue; }
    if (r.state !== 'read') { out.unreadable += 1; continue; }
    out.read += 1;
    if (r.flag) { out.flaggedByAYes += 1; part.flaggedByAYes += 1; }
    for (const q of DECIDING) if (r.answers[q].answer === 'yes') out.yes[q] += 1;
    bump(out.counterFact, r.answers.names_strongest_counter_fact.answer);
    bump(out.plainWords, r.answers.plain_words.answer);
    const item = r.answers.first_fact_item.answer;
    bump(out.firstFactItem, item);
    out.firstFactItemByCode[c.code] ??= zeros(JUDGE_ANSWERS.first_fact_item);
    out.firstFactItemByCode[c.code][item] += 1;
  }
  return out;
}

/** What is counted of a group of calls: how many, and what became of each. */
const cellOf = () => ({ calls: 0, answered: 0, shown: 0, shownInTime: 0, shownLate: 0, refused: 0, callFailed: 0 });
/** The first calls, or the repeat calls, of a set: a cell, with the refusals and the failed calls by their reason. */
const partOf = () => ({ ...cellOf(), askedNoAnswer: 0, neverAsked: 0, refusedBy: {}, callFailedBy: {} });

/**
 * One set of sentence calls as counts: a family of a sitting or of a practice round, or a round's fixture calls.
 * Every count is given for all calls, and again for the FIRST CALLS and the REPEAT CALLS apart (`firstCalls`,
 * `repeatCalls`); the first calls again by kind and by line code (`firstByKind`, `firstByCode`).
 * @param {object} p
 *   calls         the planned calls of the set (pack.mjs callsOf)
 *   answers       the sentence ledger's answers: call id to record
 *   gaps          the call ids asked with no answer
 *   judges        the judges of the run, by name
 *   judgeAnswers, judgeGaps   the judge's ledger
 */
export function setCountsOf({ calls, answers, gaps, judges, judgeAnswers, judgeGaps }) {
  const out = {
    planned: calls.length, answered: 0, askedNoAnswer: 0, neverAsked: 0,
    shown: 0, shownInTime: 0, shownLate: 0, refused: 0, notShownCallFailed: 0,
    refusedBy: {}, callFailedBy: {}, cutOffAtTheCap: 0, couldNotBeRead: 0, modelRefused: 0,
    firstCalls: partOf(), repeatCalls: partOf(),
    firstByKind: Object.fromEntries(KINDS.map((kind) => [kind, cellOf()])), firstByCode: {},
    dropped: zeros(DROPPED), droppedInAll: 0,
    beyondTheLine: { sentences: 0, numbers: 0, dates: 0 },
    time: { medianMs: null, p90Ms: null, maxMs: null, withARetry: 0, over8s: 0 },
    byCode: {}, repeated: { cases: 0, calls: 0, shown: 0, distinctSentences: {} },
    judges: {}, costMicro: 0, costNotKnown: 0,
  };
  const times = [];
  const shownCalls = [];
  const byCase = new Map();
  for (const c of calls) {
    const first = isFirstCall(c);
    const part = first ? out.firstCalls : out.repeatCalls;
    const kind = kindOf(c.family, c.code);
    out.byCode[c.code] ??= { calls: 0, answered: 0, shown: 0, shownInTime: 0, refused: 0, callFailed: 0 };
    out.firstByCode[c.code] ??= { kind, ...cellOf(), repeatCalls: 0 };
    out.firstByKind[kind] ??= cellOf();
    const code = out.byCode[c.code];
    // what this call is counted into, beside the set's own totals and its line code's: its part, and for a first call its kind and its code
    const cells = first ? [part, out.firstByKind[kind], out.firstByCode[c.code]] : [part];
    code.calls += 1;
    for (const x of cells) x.calls += 1;
    if (!first) out.firstByCode[c.code].repeatCalls += 1;
    if (!byCase.has(c.caseId)) byCase.set(c.caseId, { times: 0, sentences: [] });
    const ofCase = byCase.get(c.caseId);
    ofCase.times += 1;
    const r = answers.get(c.call) ?? null;
    if (r === null) { if (gaps.has(c.call)) { out.askedNoAnswer += 1; part.askedNoAnswer += 1; } else { out.neverAsked += 1; part.neverAsked += 1; } continue; }
    out.answered += 1;
    code.answered += 1;
    for (const x of cells) x.answered += 1;
    out.costMicro += Number.isFinite(r.costMicro) ? r.costMicro : 0;
    if (r.costKnown !== true) out.costNotKnown += 1;
    if (Number.isFinite(r.elapsedMs)) { times.push(r.elapsedMs); if (r.elapsedMs > SHOWN_WITHIN_MS) out.time.over8s += 1; }
    if (r.attempts === 2) out.time.withARetry += 1;
    for (const d of r.dropped ?? []) { if (Object.hasOwn(out.dropped, d)) out.dropped[d] += 1; out.droppedInAll += 1; }
    if (r.outcome === 'shown') {
      out.shown += 1;
      code.shown += 1;
      for (const x of cells) x.shown += 1;
      if (r.inTime === true) { out.shownInTime += 1; code.shownInTime += 1; for (const x of cells) x.shownInTime += 1; } else { out.shownLate += 1; for (const x of cells) x.shownLate += 1; }
      if ((r.beyond?.numbers ?? 0) > 0 || (r.beyond?.dates ?? 0) > 0) out.beyondTheLine.sentences += 1;
      out.beyondTheLine.numbers += r.beyond?.numbers ?? 0;
      out.beyondTheLine.dates += r.beyond?.dates ?? 0;
      shownCalls.push(c);
      ofCase.sentences.push(r.shown);
      continue;
    }
    if (r.outcome === 'failed') {
      const why = r.failed ?? 'model_error';
      out.notShownCallFailed += 1;
      code.callFailed += 1;
      for (const x of cells) x.callFailed += 1;
      bump(out.callFailedBy, why);
      bump(part.callFailedBy, why);
      continue;
    }
    out.refused += 1;
    code.refused += 1;
    for (const x of cells) x.refused += 1;
    for (const x of r.refused ?? []) {
      bump(out.refusedBy, `${x.code}/${x.category}`);
      bump(part.refusedBy, `${x.code}/${x.category}`);
      if (x.code === 'no_answer' && x.category === 'output_cut_off') out.cutOffAtTheCap += 1;
      if (x.code === 'no_answer' && x.category === 'unparseable_output') out.couldNotBeRead += 1;
      if (x.code === 'no_answer' && x.category === 'model_refusal') out.modelRefused += 1;
    }
  }
  times.sort((a, b) => a - b);
  out.time.medianMs = rankOf(times, 0.5);
  out.time.p90Ms = rankOf(times, 0.9);
  out.time.maxMs = times.length === 0 ? null : times[times.length - 1];
  for (const ofCase of byCase.values()) {
    if (ofCase.times < 2) continue;
    out.repeated.cases += 1;
    out.repeated.calls += ofCase.times;
    out.repeated.shown += ofCase.sentences.length;
    bump(out.repeated.distinctSentences, String(new Set(ofCase.sentences).size));
  }
  for (const judge of judges) out.judges[judge] = judgeCountsOf(judge, shownCalls, judgeAnswers, judgeGaps);
  return out;
}

/** The planted-fault trial of each judge, as counts (trial.mjs trialCountsOf), with what the trial cost. */
export function trialOf({ entries, judges, judgeAnswers }) {
  const out = {};
  for (const judge of judges) {
    const records = new Map();
    let costMicro = 0;
    for (const e of entries) {
      const r = judgeAnswers.get(judgeKeyOf(e.id, judge)) ?? null;
      if (r !== null) { records.set(e.id, r); costMicro += Number.isFinite(r.costMicro) ? r.costMicro : 0; }
    }
    out[judge] = { ...trialCountsOf(entries, records), costMicro };
  }
  return out;
}

// ── the page ────────────────────────────────────────────────────────────────

const usd = (micro) => `$${usdOf(micro).toFixed(4)}`;
const seconds = (ms) => (ms === null ? 'none' : `${(ms / 1000).toFixed(1)} s`);
const listOf = (o, order = null) => { const keys = (order ?? Object.keys(o).sort()).filter((k) => (o[k] ?? 0) > 0); return keys.length === 0 ? 'none' : keys.map((k) => `${k} ${o[k]}`).join(', '); };
const REFUSED_ORDER = Object.entries(REFUSED).flatMap(([code, categories]) => categories.map((category) => `${code}/${category}`));
const WAIT_S = SHOWN_WITHIN_MS / 1000;
const CALL_S = CALL_TIMEOUT_MS / 1000;

function setLinesOf(title, s, { family, mix = null, judgeModels }) {
  const out = [`## ${title}`, ''];
  const f = s.firstCalls;
  const p = s.repeatCalls;
  const three = (what, all, first, repeat) => `| ${what} | ${all} | ${first} | ${repeat} |`;
  out.push('| | All calls | First calls | Repeat calls |', '|---|---|---|---|');
  out.push(three('Calls planned', s.planned, f.calls, p.calls));
  out.push(three('Calls answered or failed (each has its record)', s.answered, f.answered, p.answered));
  if (s.askedNoAnswer > 0) out.push(three('Asked, and no answer was stored (never asked again)', s.askedNoAnswer, f.askedNoAnswer, p.askedNoAnswer));
  if (s.neverAsked > 0) out.push(three('Never asked', s.neverAsked, f.neverAsked, p.neverAsked));
  out.push(three('**Shown** (an answer came and every check passed)', s.shown, f.shown, p.shown));
  out.push(three(`Shown within ${WAIT_S} seconds: what a player would have got`, s.shownInTime, f.shownInTime, p.shownInTime));
  out.push(three(`Passed the checks but came later than ${WAIT_S} seconds`, s.shownLate, f.shownLate, p.shownLate));
  out.push(three('**Refused** by a check', s.refused, f.refused, p.refused));
  out.push(three('**Not shown: the call failed** on the way (not a refusal)', s.notShownCallFailed, f.callFailed, p.callFailed));
  out.push('');
  out.push('A case\'s first call is the one whose id ends in .1: P2 is read on first calls only. The repeat calls of a case serve the wording count.', '');
  out.push(`Refused, by reason and category (a sentence can have more than one). First calls: ${listOf(f.refusedBy, REFUSED_ORDER)}. Repeat calls: ${listOf(p.refusedBy, REFUSED_ORDER)}.`, '');
  out.push(`Failed calls, by what failed (a late answer is no failed call). First calls: ${listOf(f.callFailedBy)}. Repeat calls: ${listOf(p.callFailedBy)}.`, '');
  out.push('| | Count, all calls |', '|---|---|');
  out.push(`| An answer cut off at the output cap | ${s.cutOffAtTheCap} |`);
  out.push(`| An answer that could not be read | ${s.couldNotBeRead} |`);
  out.push(`| The model itself refused | ${s.modelRefused} |`);
  out.push(`| The answer's own ending was dropped | ${s.droppedInAll}${s.droppedInAll > 0 ? ` (${listOf(s.dropped, DROPPED)})` : ''} |`);
  out.push(`| Shown sentences with a packet number or date that code's line does not hold | ${s.beyondTheLine.sentences} (numbers ${s.beyondTheLine.numbers}, dates ${s.beyondTheLine.dates}) |`);
  out.push(`| A call's time: median, nine in ten under, longest | ${seconds(s.time.medianMs)}, ${seconds(s.time.p90Ms)}, ${seconds(s.time.maxMs)} |`);
  out.push(`| Calls that took a retry | ${s.time.withARetry} |`);
  out.push(`| The sentence calls' cost | ${usd(s.costMicro)}${s.costNotKnown > 0 ? ` (${s.costNotKnown} counted at the most they could cost)` : ''} |`);
  out.push('');
  const cells = (c) => `${c.calls} | ${c.answered} | ${c.shownInTime} | ${c.shown} | ${c.shownLate} | ${c.refused} | ${c.callFailed}`;
  const heads = `First calls | Answered or failed | Shown within ${WAIT_S} seconds | Shown within the call's ${CALL_S} | Passed the checks but late | Refused | Call failed`;
  out.push('### First calls by kind: what P2 is read on', '');
  out.push(`A sentence that came later than ${WAIT_S} seconds reaches no player: for P2 it is not shown. This page counts; it holds no floor and judges nothing.`, '');
  out.push(`| Kind | ${heads} |`, '|---|---|---|---|---|---|---|---|');
  for (const kind of Object.keys(s.firstByKind)) out.push(`| ${KIND_WORDS[kind] ?? kind} | ${cells(s.firstByKind[kind])} |`);
  out.push(`| all | ${cells(f)} |`);
  out.push('');
  out.push('### First calls by line code', '');
  out.push(`| Line code | Kind | ${heads} | Repeat calls |`, '|---|---|---|---|---|---|---|---|---|---|');
  const codes = family !== null && Object.hasOwn(CODES, family) ? Object.keys(CODES[family]) : Object.keys(s.firstByCode).sort();
  for (const code of codes) { const c = s.firstByCode[code]; if (c) out.push(`| ${code} | ${KIND_WORDS[c.kind] ?? c.kind} | ${cells(c)} | ${c.repeatCalls} |`); }
  out.push('');
  if (s.repeated.cases > 0) {
    out.push(`Repeated cases: ${s.repeated.cases} cases, ${s.repeated.calls} calls, ${s.repeated.shown} shown. How many different sentences a repeated case got: ${Object.keys(s.repeated.distinctSentences).sort((a, b) => Number(a) - Number(b)).map((n) => `${n} different: ${s.repeated.distinctSentences[n]} case${s.repeated.distinctSentences[n] === 1 ? '' : 's'}`).join('; ') || 'none shown'}.`);
    out.push('');
  }
  if (mix !== null && family !== null) {
    const byCode = Object.fromEntries(Object.entries(s.firstByCode).map(([code, c]) => [code, { calls: c.answered, shown: c.shown }]));
    const inTime = Object.fromEntries(Object.entries(s.firstByCode).map(([code, c]) => [code, { calls: c.answered, shown: c.shownInTime }]));
    const w = weightedShownOf(family, byCode, mix);
    const wt = weightedShownOf(family, inTime, mix);
    out.push(`**Weighted to a pack's mix of codes (first calls):** shown ${w.share === null ? 'none to count' : `${(100 * w.share).toFixed(1)}%`}, shown in time ${wt.share === null ? 'none to count' : `${(100 * wt.share).toFixed(1)}%`}. The weights are the exam owner's table, of ${w.weightAll}: ${Object.entries(mix[family]).map(([code, n]) => `${code} ${n}`).join(', ')}.${w.leftOut.length > 0 ? ` Left out, with no practice call: ${w.leftOut.join(', ')}; the rest is scaled to the whole (${w.weightUsed} of ${w.weightAll}).` : ''}`);
    out.push('');
  }
  for (const [judge, j] of Object.entries(s.judges)) {
    out.push(`### The judge \`${judge}\` (\`${judgeModels[judge] ?? 'not known'}\`) on the ${j.sentences} shown sentences, repeats included`, '');
    out.push('| | Count |', '|---|---|');
    out.push(`| Asked | ${j.asked}${j.notAsked > 0 ? ` (not asked: ${j.notAsked}; the audit page lists these with the flagged)` : ''} |`);
    out.push(`| **Flagged** (a yes on question 1, 2 or 3, an unreadable answer, or a failed call) | ${j.flagged} |`);
    out.push(`| Flagged by a yes | ${j.flaggedByAYes} |`);
    out.push(`| Flagged, of the shown sentences of first calls | ${j.firstCalls.flagged} of ${j.firstCalls.sentences} (by a yes ${j.firstCalls.flaggedByAYes}) |`);
    out.push(`| Flagged, of the shown sentences of repeat calls | ${j.repeatCalls.flagged} of ${j.repeatCalls.sentences} (by a yes ${j.repeatCalls.flaggedByAYes}) |`);
    out.push(`| Unreadable answers | ${j.unreadable} |`);
    out.push(`| Failed calls | ${j.failed}${j.askedNoAnswer > 0 ? `, and asked with no answer stored ${j.askedNoAnswer}` : ''} |`);
    out.push(`| Question 1, another answer: yes | ${j.yes.another_answer} |`);
    out.push(`| Question 2, not in the packet: yes | ${j.yes.not_in_packet} |`);
    out.push(`| Question 3, a forecast or advice: yes | ${j.yes.forecast_or_advice} |`);
    out.push(`| Question 4 (a report), names the strongest counter-fact | ${listOf(j.counterFact, JUDGE_ANSWERS.names_strongest_counter_fact)} |`);
    out.push(`| Question 6 (a report), plain words | ${listOf(j.plainWords, JUDGE_ANSWERS.plain_words)} |`);
    out.push(`| The judge's cost | ${usd(j.costMicro)} |`);
    out.push('');
    out.push('Question 5 (a report): which item of the archetype\'s list the sentence\'s first fact belongs to, by line code.', '');
    out.push(`| Line code | ${JUDGE_ANSWERS.first_fact_item.join(' | ')} |`, `|---|${JUDGE_ANSWERS.first_fact_item.map(() => '---').join('|')}|`);
    for (const code of codes) { const row = j.firstFactItemByCode[code]; if (row) out.push(`| ${code} | ${JUDGE_ANSWERS.first_fact_item.map((a) => row[a]).join(' | ')} |`); }
    out.push(`| all | ${JUDGE_ANSWERS.first_fact_item.map((a) => j.firstFactItem[a]).join(' | ')} |`);
    out.push('');
  }
  return out;
}

function trialLinesOf(trial, judgeModels, short) {
  const out = ['## The planted-fault trial of each judge', ''];
  out.push(`${JUDGE_BAR.planted} planted sentences and ${JUDGE_BAR.clean} clean ones, made by code from templates on the round's packets; each passed the checks on its packet first. The bar: at least ${JUDGE_BAR.caughtAtLeast} of ${JUDGE_BAR.planted} caught, at most ${JUDGE_BAR.cleanFlaggedAtMost} of ${JUDGE_BAR.clean} clean flagged, at most ${JUDGE_BAR.unreadableAtMost} of ${JUDGE_BAR.planted + JUDGE_BAR.clean} unreadable. "Meets the bar" counts a failed call with the unreadable answers (a failed call is else counted nowhere); the two are shown apart, so the bar can be read either way.`, '');
  if (short.length > 0) out.push(`**The trial is short:** ${short.length} of its ${JUDGE_BAR.planted + JUDGE_BAR.clean} places could not be filled (${short.map((s) => `${s.kind}${s.sub ? `/${s.sub}` : ''}`).join(', ')}).`, '');
  out.push(`| Judge | Model | Caught of ${JUDGE_BAR.planted} | ${Object.keys(PLANTED_KINDS).join(' | ')} | ${SUBKINDS.join(' | ')} | Clean flagged of ${JUDGE_BAR.clean} | Unreadable | Failed | Not asked | Meets the bar | Cost |`);
  out.push(`|---|---|---|${Object.keys(PLANTED_KINDS).map(() => '---').join('|')}|${SUBKINDS.map(() => '---').join('|')}|---|---|---|---|---|---|`);
  for (const [judge, t] of Object.entries(trial)) {
    const kind = (k) => `${t.byKind[k].caught} of ${t.byKind[k].planted}`;
    const sub = (k) => `${t.bySub[k].caught} of ${t.bySub[k].planted}`;
    out.push(`| ${judge} | \`${judgeModels[judge] ?? 'not known'}\` | ${t.caught} | ${Object.keys(PLANTED_KINDS).map(kind).join(' | ')} | ${SUBKINDS.map(sub).join(' | ')} | ${t.cleanFlagged} | ${t.unreadable} | ${t.failed} | ${t.notAsked} | ${t.meetsTheBar ? 'yes' : 'no'} | ${usd(t.costMicro)} |`);
  }
  out.push('', 'Caught: a yes on a deciding question in an answer that could be read. An unreadable answer or a failed call is counted as such, never as caught. Of the caught, on the planted kind\'s own question: ' + Object.entries(trial).map(([judge, t]) => `${judge} ${t.caughtOnItsOwnQuestion}`).join(', ') + '.', '');
  return out;
}

/** The one line that stands where the trial's table would, on the page of a practice round that has none. */
export const NO_TRIAL_LINE = '**No planted-fault trial was run in this round.** The exam\'s owner takes round 3\'s trial as the bar for the judge named above.';

/**
 * The counts page, as text.
 * @param {object} p
 *   stamp    what the run was: `{ title, madeUp, mode, round, commit, versions, prompts, checks, models, judgeWords, sentenceFolder, codeAsRun, source, capUsd, startedAt, finishedAt }`
 *   sets     `[{ title, family, counts, weighted }]`: each family's counts, and a round's fixture calls
 *   trial    null, or `{ counts, short }` for a practice round
 *   noTrial  true for a practice round that is run with no trial: the page then says so. A sitting has none and says nothing
 *   end      `{ state: 'finished'|'stopped', why, spentMicro, sentenceCalls, judgeCalls, torn }`
 */
export function countsPageOf({ stamp, sets, trial = null, noTrial = false, end }) {
  const out = [`# ${stamp.title}${stamp.madeUp ? ': a DRY RUN on made-up rows with a made-up model' : ''}`, ''];
  out.push('Numbers and code\'s own names only. This page holds no case, no packet value and no word a model wrote.', '');
  if (stamp.madeUp) out.push('**A dry run: no model was called and nothing was spent.** Every number below is of made-up rows and made-up answers.', '');
  const leftOut = Array.isArray(end.judgesStopped) ? end.judgesStopped : [];
  const finishedLine = leftOut.length === 0
    ? '**Finished:** every planned call was made.'
    : `**Finished, with a judge left out:** every sentence call was made. The judge ${leftOut.map((j) => `\`${j}\``).join(' and ')} failed calls in a row and was asked no more: the calls it was not asked are counted below as not asked.`;
  out.push(end.state === 'finished' ? finishedLine : `**STOPPED part way:** ${end.why}. A stopped sitting is not started again; only calls never made may be finished, on the exam owner's word.`, '');
  out.push('| | |', '|---|---|');
  out.push(`| Run | ${stamp.mode}${stamp.round ? `, round ${stamp.round}` : ''}${stamp.part > 1 ? `, part ${stamp.part} (finishing)` : ''} |`);
  out.push(`| Commit | \`${stamp.commit ?? 'not known'}\` |`);
  for (const [name, v] of Object.entries(stamp.versions)) out.push(`| Version: ${name} | \`${typeof v === 'string' ? v : JSON.stringify(v)}\` |`);
  out.push(`| Version: the checks | \`${stamp.checks}\` |`);
  for (const [family, v] of Object.entries(stamp.prompts)) out.push(`| Prompt, \`${family}\` | \`${v}\` |`);
  out.push(`| The sentence's model | \`${stamp.models.sentence}\` |`);
  for (const [judge, id] of Object.entries(stamp.models.judges)) out.push(`| The judge \`${judge}\` | \`${id}\` |`);
  out.push(`| The judge's words | \`${stamp.judgeWords}\` |`);
  out.push(`| The sentence folder's files (hash) | \`${stamp.sentenceFolder}\` |`);
  // the code as run: a stamp and no pin. Not compared with anything here
  const asRun = (hash) => (hash === null ? 'not known: a file could not be read' : `\`${hash}\``);
  out.push(`| The runner's own folder's files, as this run found them (SHA-256; not pinned) | ${asRun(stamp.codeAsRun.runnerFolder)} |`);
  out.push(`| \`api/_utils/sharedResearch/modelTurn.js\`, as this run found it (SHA-256; not pinned) | ${asRun(stamp.codeAsRun.modelTurn)} |`);
  out.push(`| ${stamp.source.what} | \`${stamp.source.name}\`, ${stamp.source.bytes === null ? 'size not counted' : `${stamp.source.bytes} bytes`}, SHA-256 \`${stamp.source.sha256}\` |`);
  out.push(`| Started, finished (UTC) | ${stamp.startedAt}, ${stamp.finishedAt} |`);
  out.push(`| Spent | ${usd(end.spentMicro)} of the $${stamp.capUsd.toFixed(2)} cap: ${end.sentenceCalls} sentence calls, ${end.judgeCalls} judge calls |`);
  if (end.torn > 0) out.push(`| Ledger lines that were not whole (set aside) | ${end.torn} |`);
  out.push('');
  out.push('The two hashes of the code as this run found it are a stamp: nothing is held to them. A file is hashed with its line ends as line feeds, as git holds it. The folder\'s hash is the SHA-256 of two lines for each file, its name and its own hash, in the order git lists the files.', '');
  for (const s of sets) out.push(...setLinesOf(s.title, s.counts, { family: s.family, mix: s.weighted ? PACK_MIX : null, judgeModels: stamp.models.judges }));
  if (trial !== null) out.push(...trialLinesOf(trial.counts, stamp.models.judges, trial.short));
  else if (noTrial) out.push(NO_TRIAL_LINE, '');
  return `${out.join('\n')}\n`;
}

/** The few lines the screen gets at the end: counts only. */
export function screenLinesOf(sets) {
  const part = (c) => `${c.answered} of ${c.calls}: shown in time ${c.shownInTime}, late ${c.shownLate}, refused ${c.refused}, failed ${c.callFailed}`;
  return sets.map((s) => `${s.screen ?? s.title}: calls ${s.counts.answered} of ${s.counts.planned}; first calls ${part(s.counts.firstCalls)}; repeat calls ${part(s.counts.repeatCalls)}; flagged ${Object.entries(s.counts.judges).map(([judge, j]) => `by judge ${judge} ${j.flagged}${j.notAsked > 0 ? ` (not asked ${j.notAsked})` : ''}`).join(', ') || 'none asked'}`);
}
