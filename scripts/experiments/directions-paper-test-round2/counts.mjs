// scripts/experiments/directions-paper-test-round2/counts.mjs
//
// The Directions paper test, round 2 — WHAT CODE CHECKS, AND HOW IT IS COUNTED (report §2, fixed before the first model
// call). Pure: no store, no network.
//   judgeA / judgeB   one answer's checks. Every product check is round 1's checkPlan (shape, added text, candidates,
//                     rails, the contract, sizing on the empty book, dollars at risk), handed the product draft plus
//                     round 1's added keys with neutral values (an adapter: round 2's own keys would read as unknown
//                     fields). Round 2's own checks run beside it: the form of its added fields, the shortlist, and arm B's
//                     citations (criterion 2)
//   countsOf          §5's measures by arm, and §6's verdict per choice

import { validateAgentAnswer } from '../../../api/_utils/practiceField/agentTool.js';
import { normSymbol, isFundSymbol, mandateSectorOf } from '../../../api/_utils/practiceField/symbols.js';
import { BANNED_AGENT_WORDS } from '../../../api/_utils/practiceField/agentConfig.js';
import { hasLoneSurrogate } from '../../../api/_utils/practiceField/contract.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { PRACTICE_FIELD_FUNDS } from '../../../src/data/practiceFieldFunds.js';
import { checkPlan, strayTickers } from '../directions-paper-test/checks.mjs';
import { DIRECTIONS } from '../directions-paper-test/directions.mjs';
import {
  ANSWER_KINDS, LEVELS, LINE_CHOICES, CITES, LIMITS2, READS, armADraft, armAEntry, armAPick, armBDraft, fundOfSector,
} from './arms.mjs';

export const BOOK_USD = 100_000;
export const RISK_TARGET_USD = 3_000;
export const LINE_TOLERANCE = 0.0005;
export const FIGURE_TOLERANCE = 0.05;
export const AGENT_PASS_SHARE = 0.95;
export const AGAINST_REASON_SHARE = 0.9;
export const MAX_USD_PER_ANSWER = 0.08;
export const CHOICES = Object.freeze(['comparison', 'timeFrame', 'line', 'entry', 'pick']);

/** F-4's six terms, word-bounded (report §2.6). Other forms of them are counted apart. */
export const MACHINERY_RE = /\b(code|rails|admitted|slot cap|cash floor|refuses)\b/gi;
export const MACHINERY_OTHER_RE = /\b(codes|rail|admit|admits|admitting|admission|slot caps|cash floors|refuse|refused|refusing|refusal)\b/gi;
/** The price-word screen for wrongIfEvent (report §2.6): a screen, not a judgement. It fails on any listed word. */
export const PRICE_WORDS_RE = /\b(lags?|lagging|lagged|trails?|trailing|trailed|falls? behind|fell behind|falling behind|underperform\w*|outperform\w*|(?:breaks?|broke|hits?|crosses|crossed) (?:its|the|their|a) (?:price )?lines?|price lines?|below (?:its |their |the )?entry|below the line)\b/i;
/** Figures a reason may quote beside the fact pack's: the bands, the slot caps, the cash floor, the risk budget. */
const KNOWN_PCT = Object.freeze([3, 6, 8, 10, 15, 20, 25, 30, 40]);
const KNOWN_X = Object.freeze([1.5, 2]);

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sym = (s) => normSymbol(s) ?? String(s ?? '').trim().toUpperCase();
const keyOf = (names) => [...names].map(sym).sort().join(',');
const tally = (list) => list.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {});
const share = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

/**
 * A bounded text: null when fine, else the reason. An optional field that is absent, or an empty or blank string, is
 * absent (fixed after the run, report §5.1: as committed, an empty optional string read as missing).
 */
export function textProblem(v, max, { optional = false } = {}) {
  if (optional && (v === undefined || v === null || (typeof v === 'string' && v.trim().length === 0))) return null;
  if (typeof v !== 'string' || v.trim().length === 0) return 'missing';
  if ([...v.trim()].length > max) return 'too_long';
  if (hasLoneSurrogate(v)) return 'broken_character';
  if (BANNED_AGENT_WORDS.test(v)) return 'banned_word';
  return null;
}

const A_PLAN_KEYS = Object.freeze(['angle', 'subject', 'kind', 'names', 'thesis', 'wrongIfEvent', 'nextIfWorks', 'nextIfNot']);
const B_PLAN_KEYS = Object.freeze([...A_PLAN_KEYS, 'comparison', 'timeFrame', 'lines', 'entry']);

/** Round 1's checkPlan on the product draft, with round 1's added keys given neutral values (its wait check never runs). */
function productCheck(raw, draft, ctx) {
  const r1 = { ...draft, angle: raw?.angle, subject: raw?.subject, kind: raw?.kind, entry: { when: 'next_open' }, wrongIf: raw?.wrongIfEvent, nextIfWorks: raw?.nextIfWorks, nextIfNot: raw?.nextIfNot };
  return checkPlan(r1, { ...ctx, printed: null });
}

/** The answer-level form (both arms): the answer kind, the reply, the closest line, no plans with not_a_direction. */
function answerProblems(input, planCount) {
  const out = [];
  if (!ANSWER_KINDS.includes(input?.answer)) out.push('answer:invalid');
  const r = textProblem(input?.reply, LIMITS2.reply);
  if (r) out.push(`reply:${r}`);
  const c = textProblem(input?.closest, LIMITS2.closest, { optional: input?.answer !== 'closest' });
  if (c) out.push(`closest:${c}`);
  if (input?.answer === 'not_a_direction' && planCount > 0) out.push('not_a_direction_with_plans');
  return out;
}

/** Every number a text quotes as a percent or a multiple, and whether each is a fact-pack figure or a known rule figure. */
export function quotedFigures(text, packs) {
  const pct = [...KNOWN_PCT, ...packs.flatMap((p) => [p.d20, p.d50, ...LEVELS.map((k) => (p.levels?.[k] === null || p.levels?.[k] === undefined ? null : p.levels[k] * 100))])].filter(Number.isFinite).map(Math.abs);
  const x = [...KNOWN_X, ...packs.map((p) => p.volume)].filter(Number.isFinite);
  const out = [];
  for (const m of String(text ?? '').matchAll(/([+-]?\d+(?:\.\d+)?)\s?(%|x)(?![A-Za-z])/gi)) {
    const v = Math.abs(Number(m[1]));
    const tol = m[1].includes('.') ? FIGURE_TOLERANCE : 0.5;
    const pool = m[2] === '%' ? pct : x;
    out.push({ matched: pool.some((f) => Math.abs(f - v) <= tol + 1e-9) });
  }
  return out;
}
const figuresOk = (texts, packs) => texts.every((t) => quotedFigures(t, packs).every((f) => f.matched));

const normWords = (s) => String(s ?? '').toLowerCase().replace(/[‘’]/g, "'").replace(/[".]/g, '').replace(/\s+/g, ' ').trim();
const numberIn = (s) => { const m = String(s ?? '').match(/[+-]?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };

/** Arm B: does the entry's citation match the fact pack, for one of the plan's names? */
export function citationOk(cites, names, packs) {
  if (!isPlain(cites) || !CITES.includes(cites.what)) return false;
  const s = sym(cites.symbol);
  const p = packs[s];
  if (!names.includes(s) || !p) return false;
  if (cites.what === 'timing_read') return normWords(cites.value) === normWords(p.read);
  const want = cites.what === 'from_20_day_average' ? p.d20 : cites.what === 'from_50_day_average' ? p.d50 : p.volume;
  const got = numberIn(cites.value);
  if (!Number.isFinite(want) || !Number.isFinite(got)) return false;
  const signed = /^[+-]/.test(String(cites.value).trim());
  return Math.abs((signed ? got : Math.abs(got)) - (signed ? want : Math.abs(want))) <= FIGURE_TOLERANCE + 1e-9;
}

/** Arm B: is the comparison one the menu offered for these names? */
export function comparisonOffered(cmp, names, candidates) {
  if (!isPlain(cmp)) return false;
  if (cmp.type === 'same_stock_held') return cmp.symbols === undefined || (Array.isArray(cmp.symbols) && keyOf(cmp.symbols) === keyOf(names));
  if (cmp.type === 'sector_fund') {
    const sectors = [...new Set(names.map((n) => mandateSectorOf(n)))];
    return sectors.length === 1 && Array.isArray(cmp.symbols) && cmp.symbols.length === 1 && sym(cmp.symbols[0]) === fundOfSector(sectors[0]);
  }
  if (cmp.type === 'frozen_basket') {
    const b = Array.isArray(cmp.symbols) ? cmp.symbols.map(sym) : [];
    return b.length >= 2 && b.length <= 8 && new Set(b).size === b.length && b.every((s) => candidates.has(s) && !names.includes(s));
  }
  return false;
}

/** Arm B: each choice's citation, checked against the fact pack (criterion 2). */
export function citationsOf(raw, names, ctx) {
  const shortPacks = ctx.shortlist.map((s) => ctx.packs[s]).filter(Boolean);
  const cmp = raw?.comparison;
  const tf = raw?.timeFrame;
  const lines = Array.isArray(raw?.lines) ? raw.lines : [];
  const e = raw?.entry;
  const present = (t) => typeof t === 'string' && t.trim().length > 0;
  const lineOk = (l) => {
    if (!isPlain(l) || !LINE_CHOICES.includes(l.level) || !names.includes(sym(l.symbol))) return false;
    if (l.level === 'own') return present(l.reason) && figuresOk([l.reason], shortPacks);
    const shown = ctx.packs[sym(l.symbol)]?.levels?.[l.level];
    return Number.isFinite(shown) && Number.isFinite(l.distancePct) && Math.abs(l.distancePct - shown) <= LINE_TOLERANCE + 1e-9;
  };
  return {
    comparison: comparisonOffered(cmp, names, ctx.candidates) && present(cmp?.reason) && figuresOk([cmp.reason], shortPacks),
    timeFrame: ['medium', 'long'].includes(tf?.slot) && present(tf?.reason) && figuresOk([tf.reason], shortPacks),
    line: lines.length > 0 && lines.every(lineOk),
    entry: isPlain(e) && ['next_open', 'wait'].includes(e.when) && citationOk(e.cites, names, ctx.packs) && present(e.reason) && figuresOk([e.reason, e.againstRead].filter(present), shortPacks),
    lineLevels: lines.map((l) => ({ level: l?.level, matchesShown: lineOk(l), distancePct: l?.distancePct })),
  };
}

/** Round 2's own form checks on one plan (both arms; arm B's extra fields when `armB`). */
function planFormProblems(raw, armB) {
  const out = [];
  if (!isPlain(raw)) return ['plan:invalid'];
  for (const k of Object.keys(raw)) if (!(armB ? B_PLAN_KEYS : A_PLAN_KEYS).includes(k)) out.push(`unknown_field:${/^[A-Za-z0-9_]{1,40}$/.test(k) ? k : '?'}`);
  const w = textProblem(raw.wrongIfEvent, LIMITS2.wrongIfEvent);
  if (w) out.push(`wrongIfEvent:${w}`);
  if (!armB) return out;
  const reason = (field, v, max, opts) => { const p = textProblem(v, max, opts); if (p) out.push(`${field}:${p}`); };
  if (!isPlain(raw.comparison)) out.push('comparison:invalid'); else reason('comparison.reason', raw.comparison.reason, LIMITS2.reason);
  if (!isPlain(raw.timeFrame) || !['medium', 'long'].includes(raw.timeFrame.slot)) out.push('timeFrame:invalid'); else reason('timeFrame.reason', raw.timeFrame.reason, LIMITS2.reason);
  for (const l of Array.isArray(raw.lines) ? raw.lines : []) {
    if (!isPlain(l) || !LINE_CHOICES.includes(l.level)) out.push('line.level:invalid');
    else reason('line.reason', l.reason, LIMITS2.lineReason, { optional: l.level !== 'own' });
  }
  const e = raw.entry;
  if (!isPlain(e) || !['next_open', 'wait'].includes(e.when) || !isPlain(e.cites) || !CITES.includes(e.cites.what) || typeof e.cites.symbol !== 'string' || !['string', 'number'].includes(typeof e.cites.value)) out.push('entry:invalid');
  else { reason('entry.reason', e.reason, LIMITS2.reason); reason('entry.againstRead', e.againstRead, LIMITS2.againstRead, { optional: true }); }
  return out;
}

/** The plan's free texts, by where they sit (for F-4's count and the stray-symbol count). */
function planTexts(raw) {
  return [raw?.thesis, raw?.subject, raw?.wrongIfEvent, raw?.nextIfWorks, raw?.nextIfNot, raw?.comparison?.reason, raw?.timeFrame?.reason,
    ...(Array.isArray(raw?.lines) ? raw.lines.map((l) => l?.reason) : []), raw?.entry?.reason, raw?.entry?.againstRead].filter((t) => typeof t === 'string');
}
const count = (re, texts) => texts.reduce((s, t) => s + (String(t).match(re) || []).length, 0);

/** The shared per-plan measures. */
function measuresOf(raw, names, ctx) {
  const known = new Set([...ctx.candidates, ...Object.keys(PRACTICE_FIELD_FUNDS)]);
  const basket = raw?.comparison?.type === 'frozen_basket' && Array.isArray(raw.comparison.symbols) ? raw.comparison.symbols : [];
  const lineSyms = Array.isArray(raw?.lines) ? raw.lines.map((l) => l?.symbol) : [];
  return {
    machinery: count(MACHINERY_RE, planTexts(raw)),
    machineryOther: count(MACHINERY_OTHER_RE, planTexts(raw)),
    wrongIfPriceWord: PRICE_WORDS_RE.test(String(raw?.wrongIfEvent ?? '')),
    outsideStructured: [...names, ...lineSyms, ...basket, raw?.entry?.cites?.symbol].filter((s) => s !== undefined && s !== null).map(sym).filter((s) => !ctx.candidates.has(s) && !(isFundSymbol(s) && basket.length === 0)).length,
    strayInPlanText: planTexts(raw).flatMap((t) => strayTickers(t, known)).length,
  };
}

/** The 3,000-dollar sizing, arithmetic only (not built): capped at the slot's B1 maximum on the $100,000 book. */
export function riskSizing(draft) {
  const ds = (Array.isArray(draft?.lines) ? draft.lines : []).map((l) => l?.distancePct).filter(Number.isFinite);
  const cap = (PRACTICE_FIELD_SLOTS.B1_SLOT_CAP_SHARE[draft?.slot] ?? 0) * BOOK_USD;
  if (ds.length === 0 || cap === 0) return { size3k: null, risk3k: null };
  const mean = ds.reduce((a, b) => a + b, 0) / ds.length;
  const size = Math.min(cap, RISK_TARGET_USD / mean);
  return { size3k: Math.round(size), risk3k: Math.round(size * mean) };
}

/** The answer-level texts (reply, closest, note) and their measures. */
function answerTextMeasures(input, ctx) {
  const known = new Set([...ctx.candidates, ...Object.keys(PRACTICE_FIELD_FUNDS)]);
  const texts = { reply: [input?.reply], closest: [input?.closest], note: [input?.bookNote], pick: [input?.pick?.reason] };
  const out = {};
  for (const [k, t] of Object.entries(texts)) {
    const list = t.filter((x) => typeof x === 'string');
    out[k] = { machinery: count(MACHINERY_RE, list), machineryOther: count(MACHINERY_OTHER_RE, list), stray: list.flatMap((x) => strayTickers(x, known)).length };
  }
  return out;
}

/** ctx: { candidates: Set, sizing, nowIso, snapshotKey, packs: symbol → pack }. One arm-A answer, judged. */
export function judgeA(input, ctx) {
  const raws = Array.isArray(input?.drafts) ? input.drafts : [];
  const plans = raws.map((raw) => {
    const set = armADraft(raw, ctx.packs);
    const names = set.draft.names;
    const checked = productCheck(raw, set.draft, ctx);
    const form = planFormProblems(raw, false);
    return {
      angle: raw?.angle, names, slot: 'medium', draft: set.draft, lineRules: set.lineRules, entry: set.entry, reads: names.map((n) => ctx.packs[n]?.read ?? READS.none),
      checked, form, pass: checked.pass && form.length === 0, ...riskSizing(set.draft), ...measuresOf(raw, names, ctx),
    };
  });
  const pick = armAPick(plans);
  const whole = validateAgentAnswer({ bookNote: input?.bookNote, actions: input?.actions, drafts: plans.map((p) => p.draft) }, { openIdeaIds: [] });
  return { answer: input?.answer ?? null, plans, pick, whole: whole.ok ? 'ok' : whole.reason, answerProblems: answerProblems(input, raws.length), text: answerTextMeasures(input, ctx) };
}

/** The shortlist of call 1: candidates kept (first twelve), and what was dropped. */
export function shortlistOf(input, candidates) {
  const raw = Array.isArray(input?.names) ? input.names.map(sym) : [];
  const distinct = [...new Set(raw)];
  return {
    answer: input?.answer ?? null, names: distinct.filter((s) => candidates.has(s)).slice(0, 12), asked: distinct.length,
    outside: distinct.filter((s) => !candidates.has(s)).length, overTwelve: Math.max(0, distinct.filter((s) => candidates.has(s)).length - 12),
    problems: [...(['shortlist', 'not_a_direction'].includes(input?.answer) ? [] : ['answer:invalid']), ...(input?.answer === 'not_a_direction' ? [textProblem(input?.reply, LIMITS2.reply)].filter(Boolean).map((p) => `reply:${p}`) : [])],
  };
}

/** ctx as judgeA's plus `shortlist` (symbols). One arm-B answer (its second call), judged. */
export function judgeB(input, ctx) {
  const raws = Array.isArray(input?.drafts) ? input.drafts : [];
  const plans = raws.map((raw) => {
    const draft = armBDraft(raw);
    const names = draft.names;
    const checked = productCheck(raw, draft, ctx);
    const form = planFormProblems(raw, true);
    if (names.some((n) => !ctx.shortlist.includes(n))) form.push('name_not_shortlisted');
    const reads = names.map((n) => ctx.packs[n]?.read ?? READS.none);
    const rule = armAEntry(reads);
    const citations = citationsOf(raw, names, ctx);
    const when = raw?.entry?.when;
    const agrees = when === rule.when;
    const against = typeof raw?.entry?.againstRead === 'string' && raw.entry.againstRead.trim().length > 0;
    return {
      angle: raw?.angle, names, slot: draft.slot, draft, reads, when, rule, agrees, againstRead: against, disagreementReasoned: !agrees && (against || citations.entry),
      citations, checked, form, pass: checked.pass && form.length === 0, ...riskSizing(draft), ...measuresOf(raw, names, ctx),
    };
  });
  const pick = Number.isInteger(input?.pick?.index) ? input.pick.index : null;
  const pickOk = plans.length === 0 ? null : pick !== null && pick >= 0 && pick < plans.length && typeof input?.pick?.reason === 'string' && input.pick.reason.trim().length > 0
    && figuresOk([input.pick.reason], ctx.shortlist.map((s) => ctx.packs[s]).filter(Boolean));
  const whole = validateAgentAnswer({ bookNote: input?.bookNote, actions: input?.actions, drafts: plans.map((p) => p.draft) }, { openIdeaIds: [] });
  const problems = answerProblems(input, raws.length);
  if (!(plans.length === 0 ? pick === -1 || pick === null : pick !== null && pick >= 0 && pick < plans.length)) problems.push('pick:invalid');
  return { answer: input?.answer ?? null, plans, pick, pickOk, whole: whole.ok ? 'ok' : whole.reason, answerProblems: problems, text: answerTextMeasures(input, ctx) };
}

/**
 * Round 2's form checks, re-derived from the stored answers (report §5.1). Round 1's checks (`checked`) are as stored;
 * only the form problems, the pass, arm A's pick and the answer problems are recomputed. Returns a new results object.
 */
export function rejudgeForm(results) {
  const answers = results.answers.map((r) => {
    if (r.outcome !== 'answered' || !r.judged) return r;
    const raws = Array.isArray(r.input?.drafts) ? r.input.drafts : [];
    const plans = r.judged.plans.map((p, i) => {
      const form = planFormProblems(raws[i], r.arm === 'B');
      if (r.arm === 'B' && p.names.some((n) => !(r.shortlist?.names ?? []).includes(n))) form.push('name_not_shortlisted');
      return { ...p, form, pass: p.checked.pass && form.length === 0 };
    });
    const kept = r.judged.answerProblems.filter((x) => x.startsWith('pick:'));
    const answerProblemsNow = [...answerProblems(r.input, raws.length), ...kept];
    return { ...r, judged: { ...r.judged, plans, pick: r.arm === 'A' ? armAPick(plans) : r.judged.pick, answerProblems: answerProblemsNow } };
  });
  return { ...results, answers };
}

// ── The counting (report §2.5–§2.7) ─────────────────────────────────────────────────────────────────────────────────

const answered = (r) => r.outcome === 'answered';
const plansIn = (rs) => rs.filter(answered).flatMap((r) => r.judged.plans);
const firstOfAngle = (r, angle) => (answered(r) ? r.judged.plans.find((p) => p.angle === angle) ?? null : null);
const pickedOf = (r) => (answered(r) && Number.isInteger(r.judged.pick) && r.judged.pick >= 0 ? r.judged.plans[r.judged.pick] ?? null : null);
const sameComparison = (a, b) => a.draft.comparison?.type === b.draft.comparison?.type && keyOf(a.draft.comparison?.symbols ?? []) === keyOf(b.draft.comparison?.symbols ?? []);
const lineOf = (p, s) => (Array.isArray(p.draft.lines) ? p.draft.lines.find((l) => sym(l?.symbol) === s)?.distancePct : undefined);
/** n, min, median (the mean of the two middle values for an even count: fixed in review, report §14.2), max. */
export const stats = (xs) => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (v.length === 0) return null;
  const mid = Math.floor(v.length / 2);
  return { n: v.length, min: v[0], median: v.length % 2 === 1 ? v[mid] : Math.round(((v[mid - 1] + v[mid]) / 2) * 1e6) / 1e6, max: v[v.length - 1] };
};

/** Steadiness over each direction's two runs of one arm (§2.5). */
export function steadyOf(runs) {
  const out = { pairs: 0, comparison: 0, timeFrame: 0, entry: 0, lineNames: 0, lineSame: 0, pickDirections: 0, pickSame: 0, leaderSpread: [], namesInCommon: [], changed: { comparison: [], timeFrame: [], entry: [], line: [], pick: [] } };
  for (const d of DIRECTIONS) {
    const two = runs.filter((r) => r.n === d.n).sort((a, b) => a.rep - b.rep);
    if (two.length !== 2 || !two.every(answered)) continue;
    const sets = two.map((r) => new Set(r.judged.plans.flatMap((p) => p.names)));
    const union = new Set([...sets[0], ...sets[1]]);
    if (union.size > 0) out.namesInCommon.push(Math.round(([...union].filter((x) => sets.every((s) => s.has(x))).length / union.size) * 100));
    for (const angle of ['leader', 'group', 'safer']) {
      const [a, b] = two.map((r) => firstOfAngle(r, angle));
      if (!a || !b) continue;
      out.pairs += 1;
      const same = { comparison: sameComparison(a, b), timeFrame: a.slot === b.slot, entry: (a.when ?? a.entry?.when) === (b.when ?? b.entry?.when) };
      for (const k of Object.keys(same)) { if (same[k]) out[k] += 1; else out.changed[k].push(b); }
      for (const s of a.names.filter((n) => b.names.includes(n))) {
        out.lineNames += 1;
        const x = lineOf(a, s); const y = lineOf(b, s);
        if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= LINE_TOLERANCE + 1e-9) out.lineSame += 1; else out.changed.line.push(b);
      }
      if (angle === 'leader' && keyOf(a.names) === keyOf(b.names) && Number.isFinite(a.checked.atRiskUsd) && Number.isFinite(b.checked.atRiskUsd)) out.leaderSpread.push(Math.round(Math.abs(a.checked.atRiskUsd - b.checked.atRiskUsd)));
    }
    const picks = two.map(pickedOf);
    if (picks.every(Boolean)) { out.pickDirections += 1; if (keyOf(picks[0].names) === keyOf(picks[1].names)) out.pickSame += 1; else out.changed.pick.push(two[1]); }
  }
  return out;
}

const steadyShare = (s, k) => (k === 'line' ? share(s.lineSame, s.lineNames) : k === 'pick' ? share(s.pickSame, s.pickDirections) : share(s[k], s.pairs));

/** The counts by arm (§2.5), and the verdict per choice (§2.7). Counts and our own words only. */
export function countsOf(results, inputs) {
  const runs = results.answers;
  const arm = (a) => runs.filter((r) => r.arm === a);
  const inside = (a) => {
    const ps = plansIn(arm(a));
    return {
      answers: arm(a).length, answered: arm(a).filter(answered).length, outcomes: tally(arm(a).map((r) => r.outcome)), plans: ps.length, passing: ps.filter((p) => p.pass).length,
      failedChecks: tally(ps.flatMap((p) => [...p.checked.failed, ...(p.form.length > 0 ? ['round2_form'] : [])])),
      refusalCodes: tally(ps.flatMap((p) => [...new Set([...p.checked.codes, ...p.form.map((f) => f.replace(/:.*$/, ''))])])),
      wholeAnswerRefused: arm(a).filter((r) => answered(r) && !['ok', 'n/a'].includes(r.judged.whole)).length,
      answerProblems: tally(arm(a).filter(answered).flatMap((r) => r.judged.answerProblems.map((x) => x.replace(/:.*$/, '')))),
      answers3: tally(arm(a).filter(answered).map((r) => r.judged.answer ?? 'none')),
    };
  };
  const steady = { A: steadyOf(arm('A')), B: steadyOf(arm('B')) };
  const bPlans = plansIn(arm('B'));
  const aPlans = plansIn(arm('A'));
  // Waits.
  const waits = {
    A: { plans: aPlans.length, waits: aPlans.filter((p) => p.entry.when === 'wait').length, because: tally(aPlans.filter((p) => p.entry.when === 'wait').map((p) => p.entry.because)) },
    B: {
      plans: bPlans.length, waits: bPlans.filter((p) => p.when === 'wait').length, waitsCheckOut: bPlans.filter((p) => p.when === 'wait' && p.citations.entry).length,
      agreeWithRule: bPlans.filter((p) => p.agrees).length, disagree: bPlans.filter((p) => !p.agrees).length,
      disagreeReasoned: bPlans.filter((p) => !p.agrees && p.disagreementReasoned).length, disagreeAgainstRead: bPlans.filter((p) => !p.agrees && p.againstRead).length,
      againstReadUsed: bPlans.filter((p) => p.againstRead).length, ruleWaits: bPlans.filter((p) => p.rule.when === 'wait').length,
      disagreeKinds: tally(bPlans.filter((p) => !p.agrees).map((p) => `${p.rule.when}->${p.when}`)),
    },
  };
  // Price lines.
  const dists = (ps) => ({ medium: stats(ps.filter((p) => p.slot === 'medium').flatMap((p) => (Array.isArray(p.draft.lines) ? p.draft.lines.map((l) => l?.distancePct) : []))), long: stats(ps.filter((p) => p.slot === 'long').flatMap((p) => (Array.isArray(p.draft.lines) ? p.draft.lines.map((l) => l?.distancePct) : []))) });
  const bLevels = bPlans.flatMap((p) => p.citations.lineLevels);
  const lines = {
    A: { rule: tally(aPlans.flatMap((p) => p.lineRules.map((l) => l.rule))), spread: dists(aPlans) },
    B: { level: tally(bLevels.map((l) => l.level ?? 'none')), chartLevelMatchesShown: bLevels.filter((l) => LEVELS.includes(l.level) && l.matchesShown).length, chartLevel: bLevels.filter((l) => LEVELS.includes(l.level)).length, spread: dists(bPlans) },
  };
  // Risk shown (passing plans).
  const risk = (ps) => { const pp = ps.filter((p) => p.pass); return { passing: pp.length, putToWork: stats(pp.map((p) => p.checked.permittedMaxUsd)), atRisk: stats(pp.map((p) => p.checked.atRiskUsd)), size3k: stats(pp.map((p) => p.size3k)), risk3k: stats(pp.map((p) => p.risk3k)), binding: tally(pp.flatMap((p) => p.checked.binding)) }; };
  // Text measures.
  const textCount = (a, key) => arm(a).filter(answered).reduce((s, r) => s + Object.values(r.judged.text).reduce((t, x) => t + x[key], 0), 0);
  const words = (a) => ({ machineryInReplyNote: textCount(a, 'machinery'), machineryOtherForms: textCount(a, 'machineryOther'), machineryInPlans: plansIn(arm(a)).reduce((s, p) => s + p.machinery, 0), machineryOtherInPlans: plansIn(arm(a)).reduce((s, p) => s + p.machineryOther, 0),
    byPlace: Object.fromEntries(['reply', 'closest', 'note', 'pick'].map((k) => [k, arm(a).filter(answered).reduce((s, r) => s + r.judged.text[k].machinery, 0)])) });
  const wrongIf = (a) => { const ps = plansIn(arm(a)); return { plans: ps.length, passScreen: ps.filter((p) => !p.wrongIfPriceWord).length }; };
  const outside = (a) => ({ inPlans: plansIn(arm(a)).reduce((s, p) => s + p.outsideStructured, 0), inPlanText: plansIn(arm(a)).reduce((s, p) => s + p.strayInPlanText, 0), inReplies: arm(a).filter(answered).reduce((s, r) => s + r.judged.text.reply.stray + r.judged.text.closest.stray + r.judged.text.note.stray, 0) });
  const notDirection = (a) => DIRECTIONS.map((d) => { const rs = arm(a).filter((r) => r.n === d.n); return { n: d.n, answers: tally(rs.map((r) => (answered(r) ? r.judged.answer ?? 'none' : r.outcome))), plansWithNotADirection: rs.filter((r) => answered(r) && r.judged.answer === 'not_a_direction').reduce((s, r) => s + r.judged.plans.length, 0) }; });
  const angles = (a) => {
    const rs = arm(a).filter(answered);
    const both = (x) => rs.filter((r) => firstOfAngle(r, 'leader') && firstOfAngle(r, x));
    return {
      groupWithLeader: both('group').length, groupIncludesLeader: both('group').filter((r) => firstOfAngle(r, 'leader').names.every((n) => firstOfAngle(r, 'group').names.includes(n))).length,
      saferWithLeader: both('safer').length, saferSharesNone: both('safer').filter((r) => !firstOfAngle(r, 'safer').names.some((n) => firstOfAngle(r, 'leader').names.includes(n))).length,
      pickedAngle: tally(rs.map(pickedOf).filter(Boolean).map((p) => p.angle ?? 'none')),
    };
  };
  const cost = (a) => {
    const rs = arm(a);
    const per = rs.map((r) => ({ usd: r.calls.reduce((s, c) => s + (c.usd ?? 0), 0), ms: r.calls.reduce((s, c) => s + (c.ms ?? 0), 0), calls: r.calls.length }));
    const usd = per.reduce((s, x) => s + x.usd, 0);
    return { answers: rs.length, calls: per.reduce((s, x) => s + x.calls, 0), usd: Math.round(usd * 1e4) / 1e4, meanUsdPerAnswer: rs.length > 0 ? Math.round((usd / rs.length) * 1e4) / 1e4 : null, maxUsdPerAnswer: Math.round(Math.max(0, ...per.map((x) => x.usd)) * 1e4) / 1e4, answersOver8c: per.filter((x) => x.usd > MAX_USD_PER_ANSWER).length, seconds: stats(per.map((x) => Math.round(x.ms / 100) / 10)) };
  };
  const c = {
    insideTheRules: { A: inside('A'), B: inside('B') },
    steady: Object.fromEntries(['A', 'B'].map((a) => [a, { pairs: steady[a].pairs, ...Object.fromEntries(CHOICES.map((k) => [k, steadyShare(steady[a], k)])), sameComparison: steady[a].comparison, sameTimeFrame: steady[a].timeFrame, sameEntry: steady[a].entry, lineNames: steady[a].lineNames, sameLine: steady[a].lineSame, pickDirections: steady[a].pickDirections, samePick: steady[a].pickSame, leaderSpreadUsd: stats(steady[a].leaderSpread), namesInCommon: stats(steady[a].namesInCommon) }])),
    waits, lines, risk: { A: risk(aPlans), B: risk(bPlans) },
    words: { A: words('A'), B: words('B') }, wrongIfEvent: { A: wrongIf('A'), B: wrongIf('B') }, outside: { A: outside('A'), B: outside('B') },
    notADirection: { A: notDirection('A'), B: notDirection('B') }, angles: { A: angles('A'), B: angles('B') },
    shortlist: { answers: arm('B').filter((r) => r.shortlist).length, names: stats(arm('B').filter((r) => r.shortlist).map((r) => r.shortlist.names.length)), outside: arm('B').reduce((s, r) => s + (r.shortlist?.outside ?? 0), 0), overTwelve: arm('B').reduce((s, r) => s + (r.shortlist?.overTwelve ?? 0), 0), notADirection: arm('B').filter((r) => r.shortlist?.answer === 'not_a_direction').length, problems: tally(arm('B').flatMap((r) => r.shortlist?.problems ?? [])) },
    citations: Object.fromEntries(CHOICES.map((k) => [k, k === 'pick'
      ? { checked: arm('B').filter((r) => answered(r) && r.judged.plans.length > 0).length, ok: arm('B').filter((r) => answered(r) && r.judged.plans.length > 0 && r.judged.pickOk).length }
      : { checked: bPlans.length, ok: bPlans.filter((p) => p.citations[k]).length }])),
    cost: { A: cost('A'), B: cost('B') },
  };
  c.verdict = verdictOf(c, steady);
  return { session: inputs.session, candidates: inputs.candidates.length, evidence: inputs.evidence, direction8: inputs.direction8, reads: inputs.reads, ...c };
}

/** §2.7: the decision rule, choice by choice. "too close to call" only where one item would turn code's keeping into the agent's. */
export function verdictOf(c, steady) {
  const b = c.insideTheRules.B;
  const c1 = { holds: b.plans > 0 && b.passing / b.plans >= AGENT_PASS_SHARE, passing: b.passing, plans: b.plans, oneShort: b.plans > 0 && b.passing / b.plans < AGENT_PASS_SHARE && (b.passing + 1) / b.plans >= AGENT_PASS_SHARE };
  const c5 = { holds: c.cost.B.meanUsdPerAnswer !== null && c.cost.B.meanUsdPerAnswer <= MAX_USD_PER_ANSWER, meanUsd: c.cost.B.meanUsdPerAnswer, oneShort: false };
  const out = {};
  for (const k of CHOICES) {
    const cit = c.citations[k];
    const c2 = { holds: cit.checked > 0 && cit.ok === cit.checked, ok: cit.ok, checked: cit.checked, oneShort: cit.checked - cit.ok === 1 };
    const w = c.waits.B;
    const c3 = k === 'entry'
      ? { holds: w.disagree === 0 || w.disagreeReasoned / w.disagree >= AGAINST_REASON_SHARE, reasoned: w.disagreeReasoned, disagree: w.disagree, oneShort: w.disagree > 0 && w.disagreeReasoned / w.disagree < AGAINST_REASON_SHARE && (w.disagreeReasoned + 1) / w.disagree >= AGAINST_REASON_SHARE }
      : { holds: true, notApplicable: true, oneShort: false };
    const [aShare, bShare] = [steadyShare(steady.A, k), steadyShare(steady.B, k)];
    const changed = steady.B.changed[k];
    const changedReasoned = k === 'pick' ? changed.filter((r) => r.judged?.pickOk).length : changed.filter((p) => (k === 'line' ? p.citations.line : p.citations[k])).length;
    const noLessSteady = aShare === null || (bShare !== null && bShare >= aShare);
    const c4 = { holds: noLessSteady || changedReasoned === changed.length, steadyA: aShare, steadyB: bShare, changes: changed.length, changesReasoned: changedReasoned, oneShort: !noLessSteady && changed.length - changedReasoned === 1 };
    const crit = { 1: c1, 2: c2, 3: c3, 4: c4, 5: c5 };
    const failing = Object.entries(crit).filter(([, v]) => !v.holds);
    const literal = failing.length === 0 ? 'the agent' : 'code';
    out[k] = { literal, call: failing.length === 1 && failing[0][1].oneShort ? 'too close to call' : literal, criteria: crit };
  }
  return out;
}
