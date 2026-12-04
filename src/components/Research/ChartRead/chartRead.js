// src/components/Research/ChartRead/chartRead.js
//
// The Chart view's read — THE WORDING, THE CHECKS, WHAT CHANGED AND TODAY SO FAR, as pure functions of the route's
// body (build prompt §5, §6, CR-3, CR-6, CR-8; the 19 Nov build CP-1, CP-3; spec docs/specs/CHART_READ_SPEC_V1.md
// V1.1). The read shows a stored record: every word is chartReadCopy.js's, every number is the record's own field
// printed by format.js, and nothing is decided here — the state is the record's own verdict, reason, pattern and
// regime (RD-6). The one line that is not the record's — "Today so far" (CP-3) — compares the header's own printed
// price with the record's printed marks and is never counted as part of the check (TD-5).
//
// ONE DERIVATION, NAMED: the record's uptrend is two checks, not three. `regime_stack` chains two comparisons
// ([C, SMA_fast] > [SMA_fast, SMA_slow]) and records one result. The checks' three uptrend rows and RD-7's
// words read each pair from that check's OWN recorded sides with its OWN operator — the evaluator's comparison
// (strict IEEE, no tolerance; thresholds.js SEMANTICS_NOTES) on the evaluator's numbers. Row 1 IS the recorded
// `pullback_close` check (the same sides). The pairs must AND to the recorded result, or the record is never
// shown in part (state `unshown`).
//
// Pure and Node-clean: no React, no clock (the caller hands in today's ET date), no I/O.

import { CHART_READ_COPY as C, RULE_SET_COPY, REFUSAL_WORDS, REFUSAL_FALLBACK, joinNouns } from './chartReadCopy.js';
import { marksOf, ruleSetOf, hasMarkTable } from './marks.js';
import { formatPrice, formatRatio, formatVolume, dayLabel, weekdayShort, weekdayLong, monthDay, decimalString, etTimeLabel } from './format.js';

/** Every state the read can be in. The first five show the checks and draw marks. */
export const READ_STATES = Object.freeze(['valid_pullback', 'valid_breakout', 'regime', 'no_setup', 'extended', 'unknown', 'refused', 'absent', 'unknown_rule_set', 'unshown']);
/** The states whose checks sit on the page (CP-1); every other state is one quiet line (PG-7). */
export const CHECK_STATES = Object.freeze(['valid_pullback', 'valid_breakout', 'regime', 'no_setup', 'extended']);

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const checkOf = (read, id) => (Array.isArray(read?.checks) ? read.checks.find((c) => c && c.id === id) : undefined);

/** The evaluator's comparison: unknown when either side is not a number; never a tolerance. */
function compare(op, a, b) {
  if (!isNum(a) || !isNum(b)) return 'unknown';
  switch (op) {
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    default: return 'unknown';
  }
}

/**
 * The three uptrend rows from the record's own checks, or null when they do not agree with the recorded chain
 * (fail closed). Row 1 = `pullback_close` (C > SMA_fast); row 2 = `regime_stack`'s second pair; row 3 = `slow_rising`.
 */
export function uptrendRows(read) {
  const stack = checkOf(read, 'regime_stack');
  const close = checkOf(read, 'pullback_close');
  const rising = checkOf(read, 'slow_rising');
  if (!stack || !close || !rising || !Array.isArray(stack.lhs) || !Array.isArray(stack.rhs) || stack.lhs.length !== 2 || stack.rhs.length !== 2) return null;
  if (close.lhs !== stack.lhs[0] || close.rhs !== stack.rhs[0] || close.op !== stack.op) return null;
  const r1 = close.result;
  const r2 = compare(stack.op, stack.lhs[1], stack.rhs[1]);
  const r3 = rising.result;
  const chained = r1 === 'unknown' || r2 === 'unknown' ? 'unknown' : r1 === true && r2 === true;
  if (chained !== stack.result) return null;
  return [
    { key: 'closeAboveFast', result: r1, lhs: close.lhs, rhs: close.rhs, marks: [1] },
    { key: 'fastAboveSlow', result: r2, lhs: stack.lhs[1], rhs: stack.rhs[1], marks: [1, 2] },
    { key: 'slowRising', result: r3, lhs: rising.lhs, rhs: rising.rhs, marks: [2, 3] },
  ];
}

/**
 * The record carries some numbers twice — a fact and the check side that compared it, the swing high and its dated
 * evidence. The read prints one and the marks draw another, so each pair must be the same number, or the record is
 * not shown (review L2-10; BUILD_RULES §9). Equal by the evaluator's construction.
 */
export function copiesAgree(read) {
  const f = read?.facts || {};
  const same = (a, b) => a === b || (a === null && b === null);
  const pc = checkOf(read, 'pullback_close');
  const bc = checkOf(read, 'breakout_close');
  const pt = checkOf(read, 'pullback_touch');
  return same(f.SMA_fast, pc?.rhs ?? null) && same(f.C, pc?.lhs ?? null) && same(f.swingHigh, bc?.rhs ?? null)
    && same(f.swingHigh, read?.swingHigh?.value ?? null) && same(f.swingLow, read?.swingLow?.value ?? null) && same(f.SMA_fast, pt?.rhs ?? null);
}

/** The read's state: the record's own answer, verdict, reason and pattern, mapped one to one (states never merge). */
export function readStateOf(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.answer === 'absent') return 'absent';
  if (body.answer === 'refused') return 'refused';
  if (body.answer !== 'measured' || !body.read || typeof body.read !== 'object') return null;
  const r = body.read;
  if (!RULE_SET_COPY[ruleSetOf(r)] || !hasMarkTable(r)) return 'unknown_rule_set';
  if (r.verdict === 'valid' && r.pattern === 'pullback_resume') return 'valid_pullback';
  if (r.verdict === 'valid' && r.pattern === 'breakout') return 'valid_breakout';
  if (r.verdict === 'invalid' && r.reason === 'regime') return 'regime';
  if (r.verdict === 'invalid' && r.reason === 'no_setup') return 'no_setup';
  if (r.verdict === 'invalid' && r.reason === 'extended') return 'extended';
  if (r.verdict === 'unknown') return 'unknown';
  return 'unshown';
}

/**
 * FX-1 (founder Q-1): the previous record was stretched (`invalid · extended`) and its satisfied patterns already held
 * today's valid pattern — the pattern is not new; the close came back within the stretch limit.
 */
const backWithinLimit = (p, r) => p.verdict === 'invalid' && p.reason === 'extended' && r.verdict === 'valid'
  && Array.isArray(p.patternsSatisfied) && p.patternsSatisfied.includes(r.pattern);

/** CR-6: the change table, in order — the first row that matches wins (a pair two rows match is pinned in the tests). */
export const CHANGE_TABLE = Object.freeze([
  Object.freeze({ key: 'backWithinLimit', when: backWithinLimit }),
  // The two "New since" rows never match the stretched-then-valid pair above (FX-1), whatever their order.
  Object.freeze({ key: 'newPullback', when: (p, r) => p.verdict === 'invalid' && r.verdict === 'valid' && r.pattern === 'pullback_resume' && !backWithinLimit(p, r) }),
  Object.freeze({ key: 'newBreakout', when: (p, r) => p.verdict === 'invalid' && r.verdict === 'valid' && r.pattern === 'breakout' && !backWithinLimit(p, r) }),
  Object.freeze({ key: 'stretched', when: (p, r) => p.verdict === 'valid' && r.verdict === 'invalid' && r.reason === 'extended' }),
  Object.freeze({ key: 'patternGone', when: (p, r) => p.verdict === 'valid' && r.verdict === 'invalid' && r.reason === 'no_setup' }),
  Object.freeze({ key: 'leftUptrend', when: (p, r) => p.regime === 'uptrend' && (r.regime === 'downtrend' || r.regime === 'no_trend') }),
  Object.freeze({ key: 'backInUptrend', when: (p, r) => (p.regime === 'downtrend' || p.regime === 'no_trend') && r.regime === 'uptrend' }),
]);

/** What changed (CR-6), from `read` and `previous` only; null for any pair the table does not list. */
export function changeOf(read, previous) {
  if (!read || !previous || typeof read !== 'object' || typeof previous !== 'object') return null;
  // "Not valid" is `invalid` only: an unknown on either side shows no chip.
  if (read.verdict === 'unknown' || previous.verdict === 'unknown') return null;
  const day = weekdayShort(previous.session);
  if (!day) return null;
  const row = CHANGE_TABLE.find((x) => x.when(previous, read));
  return row ? C.change[row.key](day) : null;
}

const patternNames = (words, list) => list.map((p) => words.patterns[p]).filter(Boolean);

/** RD-7's words for the uptrend rows that failed, each true at equality too. Null when a number is missing. */
function regimeParts(rows, words) {
  const P = words.regimePart;
  const parts = [];
  const [close, fast, slow] = rows;
  if (close.result === false) {
    const sma = formatPrice(close.rhs);
    if (!sma || !isNum(close.lhs)) return null;
    parts.push(close.lhs === close.rhs ? P.closeAt(sma) : P.closeBelow(sma));
  }
  if (fast.result === false) parts.push(fast.lhs === fast.rhs ? P.fastLevel : P.fastBelow);
  if (slow.result === false) parts.push(slow.lhs === slow.rhs ? P.slowFlat : P.slowFalling);
  return parts.length ? parts : null;
}

/** FX-2: the second line's nouns — what the record would need — for the same failed rows, in the checks' order. */
function regimeChangeParts(rows, words) {
  const N = words.regimeChange;
  const [close, fast, slow] = rows;
  return [close.result === false && N.close, fast.result === false && N.fast, slow.result === false && N.slow].filter(Boolean);
}

/** An unknown verdict's reason in words (the facts the record lists missing). */
function unknownWhy(read, words) {
  if (read.reason === 'insufficient_history') return REFUSAL_WORDS.insufficient_history;
  const facts = (Array.isArray(read.missing) ? read.missing : []).map((f) => words.facts[f]).filter(Boolean);
  if (facts.length === 1) return words.missingOne(facts[0]);
  if (facts.length > 1) return words.missingMany(joinNouns(facts));
  if (Array.isArray(read.pullbackLows) && read.pullbackLows.some((p) => !isNum(p?.low))) return words.missingLow;
  return REFUSAL_WORDS.missing_fact;
}

const lineOf = (state, fields) => ({ state, glyph: 'none', lead: null, rest: '', second: null, today: null, top: null, hasChecks: false, ...fields });

// ---------------------------------------------------------------- today so far (CP-3)

const DECIMAL_RE = /^\d+(\.\d+)?$/;
/** A header printed to the cent (review L1-3: under $1 the header prints four places, and "at" must mean equal to the cent). */
const CENT_RE = /^\d+\.\d{2}$/;
/** Two printed decimals compared exactly ('361.78' vs '366.70'): -1, 0, 1; null when either is not a plain decimal. */
function comparePrinted(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !DECIMAL_RE.test(a) || !DECIMAL_RE.test(b)) return null;
  const [ai, af = ''] = a.split('.');
  const [bi, bf = ''] = b.split('.');
  const places = Math.max(af.length, bf.length);
  const x = BigInt(ai + af.padEnd(places, '0'));
  const y = BigInt(bi + bf.padEnd(places, '0'));
  return x === y ? 0 : x > y ? 1 : -1;
}

/**
 * CP-3, TD-1 – TD-5: "Today so far: {price} — above / below / at {Wed}'s 20-day (1), … Today's own numbers are read
 * after the close." — or null. The header's price as the header prints it (`headerPrice`, the header's own formatter,
 * BUILD_RULES §9) against each mark as the read prints it (format.js), compared exactly as printed: "at" is equal to the
 * cent. Shown only when the read shows its checks, today (ET) is a session later than the record's, today's regular
 * session has opened, and the header has a price (TD-1); a mark that does not exist drops its clause, and with neither
 * mark 1 nor mark 2 there is no line (TD-3). Never a result: no glyph, no count, nothing about the check (TD-5).
 * @param {{ state: string, marks: object[], session: string }} line  the read's line (its state, marks and session)
 * @param {{ todayEt?: string|null, todayIsSession?: boolean, sessionOpened?: boolean, headerPrice?: string|null }} ctx
 *   `headerPrice`: the digits the header prints, without the "$" (priceFormat.js priceText)
 */
export function todayLineOf(line, ctx = {}) {
  const t = todaySidesOf(line, ctx);
  if (!t) return null;
  const T = C.today;
  const day = weekdayShort(line.session);
  const parts = [];
  if (t.sides[1]) parts.push(T.fast(t.sides[1], day));
  if (t.sides[2]) parts.push(T.slow(t.sides[2], day));
  // FU-2: the price is the mark's own value through the marks' formatter (format.js formatPrice: half up, two places);
  // a side was found, so the value prints.
  if (t.sides[5]) parts.push(T.high(day, formatPrice(t.values[5])));
  if (t.sides[6]) parts.push(T.low(day, formatPrice(t.values[6])));
  return `${T.lead(t.price)}${parts.join(', ')}${T.tail}`;
}

/**
 * TD-1 – TD-3, once for both of today's lines: the header's printed price against marks 1 and 2 (above, below, at), mark 5
 * only when above it and mark 6 only when below it — or null when the line does not show (TD-1, or neither mark 1 nor 2).
 * Compared exactly as printed ("at" is equal to the cent). Sides are the copy's words (C.today.above / below / at).
 */
function todaySidesOf(line, { todayEt = null, todayIsSession = false, sessionOpened = false, headerPrice = null } = {}) {
  if (!line || !CHECK_STATES.includes(line.state)) return null;
  if (todayIsSession !== true || sessionOpened !== true || typeof todayEt !== 'string' || typeof line.session !== 'string' || !(line.session < todayEt)) return null;
  if (typeof headerPrice !== 'string' || !CENT_RE.test(headerPrice)) return null;
  const T = C.today;
  const mark = (n) => line.marks.find((m) => m.n === n) ?? null;
  const sideOf = (m) => {
    if (!m) return null;
    const c = comparePrinted(headerPrice, decimalString(m.value, 2));
    return c === null ? null : c > 0 ? T.above : c < 0 ? T.below : T.at;
  };
  const sides = { 1: sideOf(mark(1)), 2: sideOf(mark(2)), 5: null, 6: null };
  if (!sides[1] && !sides[2]) return null;
  if (sideOf(mark(5)) === T.above) sides[5] = T.above;
  if (sideOf(mark(6)) === T.below) sides[6] = T.below;
  return { price: `$${headerPrice}`, sides, values: { 5: mark(5)?.value ?? null, 6: mark(6)?.value ?? null } };
}

/**
 * ST-9 (build prompt of 3 Dec 2026): the plot's top line at rest — the short form of today so far — or null where today
 * so far does not show (TD-1). `{ lead, price, time, clauses: [{ side, marks }] }`: marks 1 and 2 in one clause when on
 * one side ("above ①②"), apart when not ("above ① · below ②"); marks 5 and 6 each their own clause, as TD-3 adds them.
 * `time` only where the caller holds the price's own time (R7-4): a label, or null — never made up here.
 */
export function todayTopLineOf(line, ctx = {}, { time = null } = {}) {
  const t = todaySidesOf(line, ctx);
  if (!t) return null;
  const clauses = [];
  const { 1: s1, 2: s2, 5: s5, 6: s6 } = t.sides;
  if (s1 && s2 && s1 === s2) clauses.push({ side: s1, marks: [1, 2] });
  else {
    if (s1) clauses.push({ side: s1, marks: [1] });
    if (s2) clauses.push({ side: s2, marks: [2] });
  }
  if (s5) clauses.push({ side: s5, marks: [5] });
  if (s6) clauses.push({ side: s6, marks: [6] });
  return { lead: C.topLine.lead, price: t.price, time: typeof time === 'string' && time ? time : null, clauses };
}

/**
 * ST-10: the back bar's second part — the lead's first clause (the read card's bold line, its closing stop dropped), or
 * null without one. Pure.
 */
export const backLineOf = (line) => (line && typeof line.lead === 'string' && line.lead ? line.lead.replace(/[.\s]+$/, '') : null);

/** ST-9's top line as one string (assistive tech, tests): "Today so far $361.78 · above ①②" with the squares as digits. */
export const topLineText = (top) => (top ? [`${top.lead} ${top.price}`, ...(top.time ? [top.time] : []), ...top.clauses.map((c) => `${c.side} ${c.marks.join('')}`)].join(' · ') : null);

/** The lead, its rest and the second line for a state that shows its checks; null when a number it prints is missing. */
function leadOf(state, read, words) {
  const f = read.facts || {};
  if (state === 'valid_pullback') {
    const sma = formatPrice(f.SMA_fast);
    return sma ? { glyph: 'present', lead: words.pullbackLead, rest: words.pullbackRest(sma), second: words.pullbackSecond } : null;
  }
  if (state === 'valid_breakout') {
    const high = formatPrice(f.swingHigh);
    const x = isNum(f.V) && isNum(f.V_avg) && f.V_avg > 0 ? formatRatio(f.V / f.V_avg) : null;
    return high && x ? { glyph: 'present', lead: words.breakoutLead, rest: words.breakoutRest(high, x), second: null } : null;
  }
  if (state === 'regime') {
    const rows = uptrendRows(read);
    const parts = rows && regimeParts(rows, words);
    if (!parts) return null;
    const second = `${words.regimeSecond(regimeChangeParts(rows, words))}${read.regime === 'downtrend' ? '' : words.notDowntrend}`;
    return { glyph: 'absent', lead: words.regimeLead, rest: words.regimeRest(parts), second };
  }
  if (state === 'no_setup') {
    const sma = formatPrice(f.SMA_fast);
    const high = formatPrice(f.swingHigh);
    return sma && high ? { glyph: 'absent', lead: words.noSetupLead, rest: '', second: words.noSetupSecond(sma, high) } : null;
  }
  if (state === 'extended') {
    const names = patternNames(words, Array.isArray(read.patternsSatisfied) ? read.patternsSatisfied : []);
    if (!names.length) return null;
    return { glyph: 'wait', lead: words.extendedLead(joinNouns(names), names.length > 1), rest: words.extendedRest, second: words.extendedSecond };
  }
  return null;
}

/**
 * The read's line (§5): { state, eyebrow, asOf, change, glyph, lead, rest, second, today, top, notes[], opensSheet, marks,
 * shown } — `today` the full sentence of today so far (CP-3), `top` its short form for the plot's top line (ST-9).
 * @param {object} body the route's answer
 * @param {{ todayEt?: string, todayIsSession?: boolean, battle?: boolean, sessionOpened?: boolean, headerPrice?: string,
 *   time?: string }} ctx today's ET date and whether it is a trading session (src/utils/marketCalendar.js
 *   getSessionForDate), whether the Battle chart shows, whether today's regular session has opened, the header's printed
 *   price (CP-3), and that price's own time where the caller holds it (FA-4: the held battle mount's accepted quote), else
 *   null — the top line's only (the sentence has none)
 */
export function readLineOf(body, { todayEt = null, todayIsSession = false, battle = false, sessionOpened = false, headerPrice = null, time = null } = {}) {
  let state = readStateOf(body);
  if (!state) return null;
  const read = body.read || null;
  const base = { eyebrow: C.eyebrow, asOf: null, change: null, notes: [], marks: [] };
  if (read && typeof read.session === 'string') base.asOf = read.behind === true ? C.asOfBehind(dayLabel(read.session)) : C.asOf(dayLabel(read.session));
  if (state === 'absent') return lineOf(state, { ...base, asOf: null, rest: C.absent });
  if (state === 'refused') return lineOf(state, { ...base, lead: C.refusedLead, rest: C.refusedRest(REFUSAL_WORDS[read.reason] ?? REFUSAL_FALLBACK) });
  if (state === 'unknown_rule_set') return lineOf(state, { ...base, rest: C.unknownRuleSet(String(ruleSetOf(read) ?? '')) });
  const words = RULE_SET_COPY[ruleSetOf(read)];
  const notes = [];
  // RD-8, never while the read is behind (FX-3): its date already says the latest close is not in.
  const sessionNoteDue = todayIsSession === true && typeof todayEt === 'string' && read.session < todayEt && read.behind !== true;
  if (battle) notes.push(C.battleNote);
  else if (sessionNoteDue) notes.push(C.sessionNote(weekdayLong(read.session)));
  if (read.adjustmentMetadata === 'absent') notes.push(C.adjustmentNote);
  if (state === 'unknown') return lineOf(state, { ...base, lead: C.unknownLead, rest: C.unknownRest(unknownWhy(read, words)), notes });
  if (state === 'unshown') return lineOf(state, { ...base, rest: C.unshown });
  // Fail closed for every state that shows its checks (review L1-2, L1-9): a record whose uptrend rows disagree with
  // its recorded chain, or one measured on another basis than the raw candles it would be drawn on, is never shown
  // in part.
  const lead = read.basis === 'raw' && uptrendRows(read) && copiesAgree(read) ? leadOf(state, read, words) : null;
  if (!lead) { state = 'unshown'; return lineOf(state, { ...base, rest: C.unshown }); }
  const marks = marksOf(read);
  // CP-3: today so far, on the Battle chart too (TD-6); it replaces RD-8's footnote whenever it shows (TD-4).
  const today = todayLineOf({ state, marks, session: read.session }, { todayEt, todayIsSession, sessionOpened, headerPrice });
  // ST-9: its short form for the plot's top line, from the same sides; the price's own time only where the caller holds
  // it (R7-4; FA-4: the held battle mount).
  const top = todayTopLineOf({ state, marks, session: read.session }, { todayEt, todayIsSession, sessionOpened, headerPrice }, { time });
  return {
    ...base, state, ...lead,
    second: battle ? null : lead.second,
    today, top,
    change: changeOf(read, body.previous ?? null),
    notes: today && sessionNoteDue && !battle ? notes.filter((n) => n !== C.sessionNote(weekdayLong(read.session))) : notes,
    hasChecks: true, marks,
  };
}

// ---------------------------------------------------------------- the checks (CP-1)

const RESULT = (r) => (r === true ? 'pass' : r === false ? 'fail' : 'unknown');
const price = (v) => formatPrice(v) ?? '—';
const volume = (v) => formatVolume(v) ?? '—';

/** One check row: its name, both sides with their numbers, its definition, its mark numbers (those that exist), its result. */
function row(key, spec, { lhs, rhs, lhsLabel, rhsLabel, result, marks }, exist, quiet) {
  return {
    key, name: spec.name, def: spec.def,
    sides: [[lhs, lhsLabel ?? spec.lhs], [rhs, rhsLabel ?? spec.rhs]],
    marks: marks.filter((n) => exist.has(n)),
    result: quiet ? 'quiet' : RESULT(result),
  };
}

/**
 * The checks (§6, CR-3, SH-1 – SH-5; on the page under the chart since CP-1), for a state that shows them; null otherwise.
 * @param {object} body the route's answer
 * Outside an uptrend (`regime`) the pattern groups are not read (ST-3): they are returned, and `notRead` says not to show
 * them as results.
 * @param {{ sector?: { percentile: number, updatedAtMs: number } | null }} ctx
 */
export function checksOf(body, { sector = null } = {}) {
  const line = readLineOf(body);
  if (!line || !CHECK_STATES.includes(line.state)) return null;
  const { state } = line;
  const read = body.read;
  const words = RULE_SET_COPY[ruleSetOf(read)];
  const W = words.rows;
  const exist = new Set(line.marks.map((m) => m.n));
  const day = dayLabel(read.session);
  const f = read.facts || {};
  const up = uptrendRows(read);
  if (!up) return null;
  const count = (rows) => rows.filter((x) => x.result === 'pass').length;

  const uptrend = up.map((u) => row(u.key, W[u.key], { lhs: price(u.lhs), rhs: price(u.rhs), result: u.result, marks: u.marks }, exist, false));

  const touch = checkOf(read, 'pullback_touch') || {};
  const pclose = checkOf(read, 'pullback_close') || {};
  const ext = checkOf(read, 'extension') || {};
  const bclose = checkOf(read, 'breakout_close') || {};
  const bvol = checkOf(read, 'breakout_volume') || {};
  const patterns = read.patterns || {};
  // "The other pattern" is the one the record did not name (its valid pattern, or the stretched one; review L1-5);
  // with neither, Trend Breakout, as §6 orders it. A VALID read's other pattern reads "not present" in quiet ink
  // only when the record says it FAILED — an untestable one shows its rows' own results (review L1-3: missing is
  // never absence), a satisfied one its count.
  const named = read.pattern ?? (Array.isArray(read.patternsSatisfied) ? read.patternsSatisfied[0] : null) ?? null;
  const other = named === 'breakout' ? 'pullback_resume' : 'breakout';
  const valid = read.verdict === 'valid';
  const quietPullback = valid && other === 'pullback_resume' && patterns.pullback_resume === 'failed';
  const quietBreakout = valid && other === 'breakout' && patterns.breakout === 'failed';
  const pullbackRows = [
    row('touch', W.touch, { lhs: price(touch.lhs), rhs: price(touch.rhs), result: touch.result, marks: [4, 1] }, exist, quietPullback),
    row('pullbackClose', W.pullbackClose, { lhs: price(pclose.lhs), rhs: price(pclose.rhs), result: pclose.result, marks: [1] }, exist, quietPullback),
  ];
  const stretchRows = [row('extension', W.extension, { lhs: price(ext.lhs), rhs: price(ext.rhs), result: ext.result, marks: [7] }, exist, false)];
  const breakoutRows = [
    row('breakoutClose', W.breakoutClose, { lhs: price(bclose.lhs), rhs: price(bclose.rhs), rhsLabel: W.breakoutClose.rhs(monthDay(read.swingHigh?.date)), result: bclose.result, marks: [5] }, exist, quietBreakout),
    row('volumeFloor', W.volumeFloor, { lhs: volume(bvol.lhs), rhs: volume(bvol.rhs), rhsLabel: W.volumeFloor.rhs(volume(f.V_avg)), result: bvol.result, marks: [] }, exist, quietBreakout),
  ];

  const groups = [
    { key: 'uptrend', title: words.groups.uptrend, count: C.groupCount(count(uptrend), 3), rows: uptrend },
    { key: 'pullback_resume', title: words.groups.pullback_resume, sub: other === 'pullback_resume' ? C.theOtherPattern : null, count: quietPullback ? C.notPresent : C.groupCount(count(pullbackRows), 2), quiet: quietPullback, rows: pullbackRows },
    { key: 'stretch', title: words.groups.stretch, count: null, rows: stretchRows },
    { key: 'breakout', title: words.groups.breakout, sub: other === 'breakout' ? C.theOtherPattern : null, count: quietBreakout ? C.notPresent : C.groupCount(count(breakoutRows), 2), quiet: quietBreakout, rows: breakoutRows },
  ];

  const pct = sector && isNum(sector.percentile) ? decimalString(sector.percentile, 0) : null;
  const at = sector && isNum(sector.updatedAtMs) ? etTimeLabel(sector.updatedAtMs) : null;
  const context = { title: C.contextTitle, name: C.sectorName, value: pct !== null && at ? C.sectorReading(pct, at) : C.sectorNone, def: C.sectorDef };

  // FX-6: a not-in-an-uptrend record whose regime is downtrend reads as a bottom forming; every other one keeps the dip.
  const otherReading = words.other[state === 'regime' && read.regime === 'downtrend' ? 'regime_downtrend' : state];
  return {
    state,
    hint: C.checksHint,
    groups,
    notRead: state === 'regime',
    context,
    other: [{ title: C.otherReadingTitle, text: otherReading.reading }, { title: C.separatesTitle, text: otherReading.separates(weekdayShort(read.session)) }],
    foot: [words.footRuleSet, C.footBasis(day), C.footProvenance],
    marks: line.marks,
  };
}
