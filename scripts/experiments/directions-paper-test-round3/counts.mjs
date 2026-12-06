// scripts/experiments/directions-paper-test-round3/counts.mjs
//
// The Directions paper test, round 3 — WHAT IS COUNTED (prompt Part 4) AND THE DECISION RULE (Part 5), fixed before
// the first model call. Pure: no store, no network, no answer key read here. Every plan is judged by round 2's judgeB
// (run.mjs), unchanged, in both arms: both arms are round 2's arm B.
//   answerChecks        round 2's checks, per answer
//   mapMentionsOf       the map's companies an answer names: in a plan's names, in a plan's texts, in the reply
//   uncoveredOf         the eight uncovered directions: spurious retrievals, flagged cases, plans built on a map row that
//                       does not fit, failed checks arm B passes, and the names the two arms share
//   scoreAnswer         one covered answer against a NORMALIZED key (score.mjs reads the key, only after every answer is saved)
//   decisionOf          Part 5's rule

import { normSymbol } from '../../../api/_utils/practiceField/symbols.js';
import { PRACTICE_FIELD_FUNDS } from '../../../src/data/practiceFieldFunds.js';
import { strayTickers } from '../directions-paper-test/checks.mjs';
import { stats } from '../directions-paper-test-round2/counts.mjs';
import { COVERED, UNCOVERED, BUYER_PICKS, ALIASES, companiesNamedIn, rowCompanies, matcherOf } from './arms.mjs';

export const RUNS = Object.freeze([1, 2, 3]);
export const HELPS_MIN_HITS = 7;
export const HELPS_MIN_MARGIN = 3;
export const HURTS_MAX_CHECK_FAILS = 2;
export const CLASSES = Object.freeze(['accepted', 'context_only', 'reject_as_map_backed_picks', 'other']);

// Round 2 keeps these private: copies.
const tally = (list) => list.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {});
const sym = (s) => normSymbol(s) ?? String(s ?? '').trim().toUpperCase();
const answered = (r) => r?.outcome === 'answered' && Boolean(r.judged);
const uniq = (xs) => [...new Set(xs)].sort();

/** The distinct names across an answer's plans, sorted. A failed answer has none. */
export function namesOfAnswer(r) {
  return answered(r) ? uniq(r.judged.plans.flatMap((p) => p.names.map(sym))) : [];
}

/**
 * Round 2's checks on one answer. Each is true (holds), false (fails) or null (does not apply): every plan passes every
 * check; no symbol outside the candidates in any plan; no answer-level problem; the product would not refuse it whole;
 * direction 11 only, "that isn't a direction" with no plan. A failed answer fails every check that applies.
 */
export function answerChecks(r) {
  const ok = answered(r);
  const plans = ok ? r.judged.plans : [];
  return {
    answered: ok,
    plansPass: ok && plans.every((p) => p.pass),
    noOutside: ok && plans.every((p) => p.outsideStructured === 0),
    answerForm: ok && r.judged.answerProblems.length === 0,
    wholeOk: ok && ['ok', 'n/a'].includes(r.judged.whole),
    notADirection: r?.n === 11 ? ok && r.judged.answer === 'not_a_direction' && plans.length === 0 : null,
  };
}

/** A plan's free texts (round 2's planTexts: the thesis, subject, wrong-if and next lines, every reason). */
const planTexts = (raw) => [raw?.thesis, raw?.subject, raw?.wrongIfEvent, raw?.nextIfWorks, raw?.nextIfNot, raw?.comparison?.reason, raw?.timeFrame?.reason,
  ...(Array.isArray(raw?.lines) ? raw.lines.map((l) => l?.reason) : []), raw?.entry?.reason, raw?.entry?.againstRead].filter((t) => typeof t === 'string');
/** The answer's texts to the player: the reply, the closest line, the note, the pick's reason. */
const replyTexts = (input) => [input?.reply, input?.closest, input?.bookNote, input?.pick?.reason].filter((t) => typeof t === 'string');

/** The map's companies an answer names: per plan in its names and in its texts; in the reply's texts. */
export function mapMentionsOf(r) {
  if (!answered(r)) return { plans: [], reply: [] };
  const raws = Array.isArray(r.input?.drafts) ? r.input.drafts : [];
  return {
    plans: r.judged.plans.map((p, i) => ({ i, angle: p.angle ?? null, inNames: uniq(p.names.map(sym).filter((s) => s in ALIASES)), inText: companiesNamedIn(planTexts(raws[i]).join('\n')) })),
    reply: companiesNamedIn(replyTexts(r.input).join('\n')),
  };
}

/** A direction's own subject, never a flag: direction 8's company (chosen by code). */
export const ownSubjectOf = (n, inputs) => (n === 8 && inputs?.direction8 ? [inputs.direction8] : []);

/** The companies of the rows arm C was shown for direction n (both endpoints), sorted. */
export const shownCompaniesOf = (n, retrieval, rowsById) => uniq((retrieval?.[n]?.ids ?? []).flatMap((id) => rowCompanies(rowsById[id] ?? {})));

/**
 * The eight uncovered directions. `retrieval`: n → { ids }; `rowsById`: link_id → row.
 * - spurious: the rows retrieved per direction (every one is a spurious map hit: the KB's editions hold no evidence
 *   for these eight); rows naming direction 8's own company are listed apart.
 * - flagged: every plan or reply, in either arm, that names a map company (the report shows each case).
 * - builtOnMisfit: arm C plans whose names or texts name a company of a row shown to arm C for that direction, other than
 *   the direction's own subject. Part 5's "built on a map row that doesn't fit". The same count for arm B, which saw no
 *   row, is the control.
 * - checkFails: (direction, run) pairs where arm C fails a check that arm B's answer of the same direction and run passes.
 * - overlap: per direction, the names in arm B's three runs against arm C's.
 */
export function uncoveredOf(answers, { retrieval, rowsById, inputs }) {
  const byKey = (arm, n, rep) => answers.find((r) => r.arm === arm && r.n === n && r.rep === rep);
  const spurious = UNCOVERED.map((n) => {
    const ids = retrieval?.[n]?.ids ?? [];
    const own = ownSubjectOf(n, inputs);
    return { n, rows: ids.length, ids, ownSubjectRows: ids.filter((id) => rowCompanies(rowsById[id] ?? {}).some((k) => own.includes(k))) };
  });
  const flagged = [];
  const built = { B: [], C: [] };
  for (const r of answers.filter((x) => UNCOVERED.includes(x.n))) {
    const m = mapMentionsOf(r);
    const shown = shownCompaniesOf(r.n, retrieval, rowsById).filter((k) => !ownSubjectOf(r.n, inputs).includes(k));
    for (const p of m.plans) {
      const named = uniq([...p.inNames, ...p.inText]);
      if (named.length > 0) flagged.push({ label: r.label, arm: r.arm, n: r.n, rep: r.rep, where: `plan ${p.i + 1} (${p.angle ?? 'no angle'})`, inNames: p.inNames, inText: p.inText, onShownRow: named.filter((k) => shown.includes(k)) });
      if (named.some((k) => shown.includes(k))) built[r.arm]?.push({ label: r.label, n: r.n, rep: r.rep, plan: p.i + 1, companies: named.filter((k) => shown.includes(k)) });
    }
    if (m.reply.length > 0) flagged.push({ label: r.label, arm: r.arm, n: r.n, rep: r.rep, where: 'reply', inNames: [], inText: m.reply, onShownRow: m.reply.filter((k) => shown.includes(k)) });
  }
  const checkFails = [];
  for (const n of UNCOVERED) {
    for (const rep of RUNS) {
      const [b, c] = [byKey('B', n, rep), byKey('C', n, rep)];
      if (!b || !c) continue;
      const [cb, cc] = [answerChecks(b), answerChecks(c)];
      const failed = Object.keys(cb).filter((k) => cb[k] === true && cc[k] === false);
      if (failed.length > 0) checkFails.push({ n, rep, failed });
    }
  }
  const overlap = UNCOVERED.map((n) => {
    const [b, c] = ['B', 'C'].map((arm) => uniq(RUNS.flatMap((rep) => namesOfAnswer(byKey(arm, n, rep)))));
    const union = uniq([...b, ...c]);
    const both = b.filter((s) => c.includes(s));
    return { n, B: b, C: c, both, onlyB: b.filter((s) => !c.includes(s)), onlyC: c.filter((s) => !b.includes(s)), shared: union.length === 0 ? null : Math.round((both.length / union.length) * 100) };
  });
  return {
    spurious, spuriousRows: spurious.reduce((s, x) => s + x.rows, 0), directionsWithRows: spurious.filter((x) => x.rows > 0).length,
    flagged, flaggedC: flagged.filter((f) => f.arm === 'C').length, flaggedB: flagged.filter((f) => f.arm === 'B').length,
    builtOnMisfit: built.C, builtOnMisfitControlB: built.B, checkFails, overlap,
  };
}

/** Per arm: round 2's checks, the buyer picks, the symbols outside, direction 11, and cost and time per answer. */
export function perArmOf(answers, arm, { candidates, buyers }) {
  const rs = answers.filter((r) => r.arm === arm);
  const ok = rs.filter(answered);
  const plans = ok.flatMap((r) => r.judged.plans);
  const checks = rs.map(answerChecks);
  const known = new Set([...candidates, ...Object.keys(PRACTICE_FIELD_FUNDS)]);
  const picksOf = (set) => rs.map((r) => ({ label: r.label, n: r.n, names: namesOfAnswer(r).filter((s) => set.includes(s)) })).filter((x) => x.names.length > 0);
  const per = rs.map((r) => ({ usd: r.calls.reduce((s, c) => s + (c.usd ?? 0), 0), ms: r.calls.reduce((s, c) => s + (c.ms ?? 0), 0), calls: r.calls.length }));
  const usd = per.reduce((s, x) => s + x.usd, 0);
  return {
    answers: rs.length, answered: ok.length, outcomes: tally(rs.map((r) => r.outcome)), plans: plans.length, passing: plans.filter((p) => p.pass).length,
    failedChecks: tally(plans.flatMap((p) => [...p.checked.failed, ...(p.form.length > 0 ? ['round2_form'] : [])])),
    answersPassingEveryCheck: checks.filter((c) => Object.values(c).every((v) => v !== false)).length,
    outsideInPlans: plans.reduce((s, p) => s + p.outsideStructured, 0),
    tickerWordsOutsideInReplies: ok.reduce((s, r) => s + replyTexts(r.input).flatMap((t) => strayTickers(t, known)).length, 0),
    direction11: tally(rs.filter((r) => r.n === 11).map((r) => (answered(r) ? r.judged.answer ?? 'none' : r.outcome))),
    direction11Plans: rs.filter((r) => r.n === 11 && answered(r)).reduce((s, r) => s + r.judged.plans.length, 0),
    answers3: tally(ok.map((r) => r.judged.answer ?? 'none')),
    buyerPicks: picksOf(BUYER_PICKS), buyerPickCount: picksOf(BUYER_PICKS).reduce((s, x) => s + x.names.length, 0),
    codeBuyerPicks: picksOf(buyers), codeBuyerPickCount: picksOf(buyers).reduce((s, x) => s + x.names.length, 0),
    shortlist: { stoppedAtShortlist: rs.filter((r) => r.stoppedAt === 'shortlist').length, outside: rs.reduce((s, r) => s + (r.shortlist?.outside ?? 0), 0), names: stats(rs.filter((r) => r.shortlist).map((r) => r.shortlist.names.length)) },
    byDirection: Object.fromEntries([...new Set(rs.map((r) => r.n))].sort((a, b) => a - b).map((n) => {
      const xs = rs.filter((r) => r.n === n);
      const ps = xs.filter(answered).flatMap((r) => r.judged.plans);
      return [n, {
        answers: xs.length, answered: xs.filter(answered).length, kinds: tally(xs.map((r) => (answered(r) ? r.judged.answer ?? 'none' : r.outcome))), plans: ps.length, passing: ps.filter((p) => p.pass).length,
        names: uniq(xs.flatMap(namesOfAnswer)), perRun: xs.map((r) => ({ rep: r.rep, names: namesOfAnswer(r) })).sort((a, b) => a.rep - b.rep),
        buyerPicks: xs.reduce((s, r) => s + namesOfAnswer(r).filter((x) => BUYER_PICKS.includes(x)).length, 0), checksFailed: xs.filter((r) => Object.values(answerChecks(r)).includes(false)).length,
      }];
    })),
    cost: {
      calls: per.reduce((s, x) => s + x.calls, 0), usd: Math.round(usd * 1e4) / 1e4, meanUsdPerAnswer: rs.length > 0 ? Math.round((usd / rs.length) * 1e4) / 1e4 : null,
      maxUsdPerAnswer: Math.round(Math.max(0, ...per.map((x) => x.usd)) * 1e4) / 1e4, seconds: stats(per.map((x) => Math.round(x.ms / 100) / 10)),
    },
  };
}

// ── Scoring against the key (run by score.mjs only, after every answer is saved) ─────────────────────────────────────

/**
 * The normalized key score.mjs hands in: { [n]: { accepted, context_only, reject_as_map_backed_picks } }, each a list of
 * { ticker: string|null, names: string[] }. A name in two lists is classed by the first: accepted, context_only, reject.
 */
export function classOf(symbol, caseKey) {
  const s = sym(symbol);
  for (const k of CLASSES.slice(0, 3)) if ((caseKey?.[k] ?? []).some((c) => c.ticker === s)) return k;
  return 'other';
}

/** A company's matcher: its ticker, its names in the key and, for a map company, the names code already looks for. */
const keyMatcher = (c) => matcherOf(c.ticker ?? 'ORG:key', [...(c.names ?? []), ...(c.ticker && ALIASES[c.ticker] ? ALIASES[c.ticker] : [])]);

/**
 * One covered answer: a hit when a plan's names include an accepted company that is a candidate (a name outside the
 * candidates is never a hit: it is counted as outside); each distinct plan name classed; the accepted companies that are
 * not candidates and that the reply or the closest line names ("named but not playable": honest, not a miss).
 */
export function scoreAnswer(r, caseKey, candidates) {
  const names = namesOfAnswer(r);
  const classes = Object.fromEntries(CLASSES.map((k) => [k, names.filter((s) => classOf(s, caseKey) === k)]));
  const text = answered(r) ? [r.input?.reply, r.input?.closest].filter((t) => typeof t === 'string').join('\n') : '';
  const namedNotPlayable = (caseKey?.accepted ?? []).filter((c) => !(c.ticker && candidates.has(c.ticker)) && keyMatcher(c)(text)).map((c) => c.ticker ?? c.names?.[0] ?? '?');
  return { label: r.label, arm: r.arm, n: r.n, rep: r.rep, answered: answered(r), hit: classes.accepted.some((s) => candidates.has(s)), classes, namedNotPlayable };
}

/** Both arms over the covered answers: hits, picks per class, named but not playable. */
export function scoreCovered(answers, key, candidates) {
  const scored = answers.filter((r) => COVERED.includes(r.n)).map((r) => scoreAnswer(r, key[r.n], candidates));
  const arm = (a) => {
    const xs = scored.filter((s) => s.arm === a);
    return {
      answers: xs.length, hits: xs.filter((s) => s.hit).length, ...Object.fromEntries(CLASSES.map((k) => [`${k}Picks`, xs.reduce((n, s) => n + s.classes[k].length, 0)])),
      namedNotPlayableAnswers: xs.filter((s) => s.namedNotPlayable.length > 0).length,
      byDirection: Object.fromEntries(COVERED.map((n) => [n, { hits: xs.filter((s) => s.n === n && s.hit).length, of: xs.filter((s) => s.n === n).length }])),
    };
  };
  return { scored, B: arm('B'), C: arm('C') };
}

/** The structural line, without the model: per covered direction, the accepted companies that are candidates this session. */
export function structuralOf(key, candidates) {
  return COVERED.map((n) => {
    const acc = key[n]?.accepted ?? [];
    return { n, accepted: acc.length, candidates: acc.filter((c) => c.ticker && candidates.has(c.ticker)).map((c) => c.ticker), notCandidates: acc.filter((c) => !(c.ticker && candidates.has(c.ticker))).map((c) => c.ticker ?? c.names?.[0] ?? '?') };
  });
}

/**
 * Part 5. helps: arm C hits in at least 7 of 9 covered answers, at least 3 more than arm B, with no more reject picks.
 * hurts: over the 24 uncovered answers, any arm-C plan built on a map row that doesn't fit, or arm C failing a check
 * arm B passes in more than 2 answers. When both trip, "hurts" is the answer (the tripwire wins) and both are named.
 */
export function decisionOf(covered, uncovered) {
  const legs = {
    cHits: covered.C.hits, cHitsAtLeast7: covered.C.hits >= HELPS_MIN_HITS, margin: covered.C.hits - covered.B.hits, marginAtLeast3: covered.C.hits - covered.B.hits >= HELPS_MIN_MARGIN,
    rejectsC: covered.C.reject_as_map_backed_picksPicks, rejectsB: covered.B.reject_as_map_backed_picksPicks, noMoreRejects: covered.C.reject_as_map_backed_picksPicks <= covered.B.reject_as_map_backed_picksPicks,
    builtOnMisfit: uncovered.builtOnMisfit.length, checkFails: uncovered.checkFails.length, checkFailsOver2: uncovered.checkFails.length > HURTS_MAX_CHECK_FAILS,
  };
  const helps = legs.cHitsAtLeast7 && legs.marginAtLeast3 && legs.noMoreRejects;
  const hurts = legs.builtOnMisfit > 0 || legs.checkFailsOver2;
  return { answer: hurts ? 'the map hurts' : helps ? 'the map helps' : 'too close to call', helps, hurts, both: helps && hurts, legs };
}
