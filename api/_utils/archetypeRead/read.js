// api/_utils/archetypeRead/read.js
//
// Beta task 6.5 — THE ARCHETYPE'S READ OF ONE STOCK, AND OF A PLAN'S STOCKS (the build prompt of 22 Dec 2026), pure. Code
// and fixed lines only (rule 1): the same stored row gives the same answer and the same sentence, every time. Nothing here
// reads a store, a clock, the network or a model, and nothing is written (rule 2): reader.js hands in what was stored.
//
// THE ANSWER (rule 11), built from a stored row alone, so the archetype's exam and its later model sentence can rebuild it:
//   family, symbol       whose read it is, and of which stock
//   night, rowId         the finished night it rests on, and the row it was read from (null when there is none)
//   answer, word         one of model.js ANSWERS, and its word in the lines file (null for `not_computed_yet`)
//   code, reason, line   the line's code in lines.js, why, and the sentence; code and line are null where nothing is said
//   facts                each placeholder of the line: { value, text, from }, `from` naming where on the row it was read
//   checks               the row's own stored checks, each { id, holds, lhs, op, rhs }: what the row decided on, as the scan
//                        stored it. Empty where the row was not judged or not read (its checks then mean nothing)
//   sectorFund           the row's sector fund, the one the join compares (null where no row was read)
//   notKnown             what could not be said: { what, why }
//   levels               { rule, stop, target } for a found setup with levels, the row's own: the two numbers the chart draws
//   labels               "Look only", and the label about results (lines.js LABELS) where the family carries it
//   pattern, lastStep    which pattern "Play the pattern" walks and the last step it shows (rule 12), from the same
//                        mapping that picked the line; both null when nothing plays
//   versions             { read, lines, scan }: this folder's two, and the row's own (the scan's, the family's rule set, the
//                        levels rule, the list, the "not trusted" list)
//
// EVERY NUMBER IN A LINE IS A STORED NUMBER (rule 4): a reading of the row by its fixed name, or one of the row's own
// levels. A line that speaks of a night says its date, the row's own (version 3 of the lines). Three are read off two stored
// numbers, and `how` says so: the volume multiple (tonight's volume over the usual
// volume, cut to one decimal: format.js says why it is cut), the multiple a breakout needs (the rule's own number,
// which the row's stored floor over its stored average must equal), and how far a Contrarian's B1 closed above its floor.
//
// ONE LINE, A PART OF IT IN OTHER WORDS (version 5 of the lines): B1 at its floor or less than 0.1% above it, and the trend R1, R2 and R9
// open with. The words are lines.js's; the code stays the line's own.
//
// A ROW THIS FILE CANNOT READ SAYS NOTHING. One of another stock or night, one made by other rules, one whose state no
// mapping knows, one that lacks a number its line needs: each gets no code and no line, with its reason. A wrong sentence
// is never the fallback.
//
// THE PLAN'S HEALTH AND STATE CHANGE NO ANSWER (rule 10): nothing here reads them. An ended plan gets the same plain lines.

import { ANSWER_WORDS, FLOOR_GAP, LINES_VERSION, NOT_JUDGED_WHY, PLACEHOLDER_FORMATS, READ_LINES, SAME_DAY_BREAKOUT, TREND_OPENING } from './lines.js';
import { ANSWERS, NO_FAMILY_WHY, NOT_COMPUTED_WHY, READ_VERSION, ROLES, ROW_NOT_UNDERSTOOD, STATES } from './model.js';
import { FAMILIES, NIGHT, familyOfArchetype } from './families.js';
import { dayText, isWholeUnits, percentOverCutOf, priceText, tenthsCutOf, tenthsText, unitsOf } from './format.js';
import { ROW_ANSWERS, SCAN_VERSION, STOCK_UNIVERSE, multiplyDecimal, toDecimal, toNumber } from './source.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
/**
 * A symbol a row can be read for. A row's id is `{night}_{symbol}_{family}`: a slash, a space or an underscore in the
 * symbol would name another document or none (the review's C-3). The plans' own resolver stores no other shape.
 */
const isSymbol = (s) => typeof s === 'string' && /^[A-Z0-9][A-Z0-9.-]{0,11}$/.test(s);

/** The same data, whatever order a store gave its maps in. */
function sameData(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => sameData(v, b[i]));
  if (isObject(a) && isObject(b)) {
    const [ka, kb] = [Object.keys(a).sort(), Object.keys(b).sort()];
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && sameData(a[k], b[k]));
  }
  return a === b;
}

/** A frozen copy with every map's keys in order, so one answer has one spelling. */
function settled(v) {
  if (Array.isArray(v)) return Object.freeze(v.map(settled));
  if (isObject(v)) return Object.freeze(Object.fromEntries(Object.keys(v).sort().map((k) => [k, settled(v[k])])));
  return v;
}
/** Frozen as built: the answer's own fields keep the order this file writes them in. */
function frozen(v) {
  if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) { for (const k of Object.keys(v)) frozen(v[k]); Object.freeze(v); }
  return v;
}

// The line that gains "and a breakout on the same day" does so after its opening words: every such line must have them.
for (const code of ['T1', 'T2', 'T9']) {
  if (!READ_LINES[code].startsWith(`${SAME_DAY_BREAKOUT.after}.`)) throw new Error(`archetypeRead: line ${code} no longer opens with "${SAME_DAY_BREAKOUT.after}."`);
}

// A part of a line that other words stand in for is in that line, once: a line that lost it would be said without them.
for (const [code, part] of [['B1', FLOOR_GAP.inPlaceOf], ...['R1', 'R2', 'R9'].map((code) => [code, TREND_OPENING.inPlaceOf])]) {
  if (READ_LINES[code].split(part).length !== 2) throw new Error(`archetypeRead: line ${code} no longer says "${part}" once`);
}
/** The line with `words` where it says `part`. */
const inPlace = (line, part, words) => line.split(part).join(words);
/** What B1 says in place of its gap, by how the gap was cut (valueOf): a night at its floor, and one that would read 0.0. */
const GAP_IN_WORDS = Object.freeze({ at_the_floor: FLOOR_GAP.atTheFloor, under_a_tenth: FLOOR_GAP.underATenth });

// ── a placeholder's value, read on the row ──────────────────────────────────

const known = (value, text, from, how = null) => ({ value, text, from, ...(how ? { how } : {}) });
const readingOf = (row, name) => {
  const r = row.readings?.[name];
  return isObject(r) && isNumber(r.value) && !Object.hasOwn(r, 'why') ? r.value : null;
};

/** One placeholder's value from the row, or null when the row does not hold it as a number this line can say. */
export function valueOf(row, name, source) {
  if (source.kind === 'reading') {
    const v = readingOf(row, source.name);
    // a price is above zero: the scan stores no other, and one at or under zero is a damaged row (the review's B-4)
    return v === null || !(v > 0) || PLACEHOLDER_FORMATS[name] !== 'price' ? null : known(v, priceText(v), [`readings.${source.name}`]);
  }
  if (source.kind === 'level') {
    const v = row.levels?.[source.which];
    return isNumber(v) && v > 0 && PLACEHOLDER_FORMATS[name] === 'price' ? known(v, priceText(v), [`levels.${source.which}`]) : null;
  }
  if (source.kind === 'sector') {
    const sector = hasText(row.sectorId) && Object.hasOwn(STOCK_UNIVERSE, row.sectorId) ? STOCK_UNIVERSE[row.sectorId].name : null;
    return hasText(sector) ? known(sector, sector, ['sectorId', 'code:api/_utils/rankingConfig.js']) : null;
  }
  if (source.kind === 'multiple') {
    const cut = tenthsCutOf(readingOf(row, source.of), readingOf(row, source.over));
    if (cut === null || !isWholeUnits(source.floor, 1)) return null;
    const floor = unitsOf(source.floor, 1);
    // the row's own check decided, on exact numbers; what is written never says otherwise
    const tenths = source.holds ? (cut < floor ? floor : cut) : (cut >= floor ? floor - 1n : cut);
    // The check and the two stored numbers can part only by the rounding of the stored floor, which is one tenth at the
    // line. A row whose volume says more than that against its own check contradicts itself: nothing is said (B-3).
    if (tenths - cut > 1n || cut - tenths > 1n) return null;
    return known(Number(tenthsText(tenths)), tenthsText(tenths), [`readings.${source.of}`, `readings.${source.over}`], tenths === cut ? 'cut_to_one_decimal' : 'held_to_the_rows_check');
  }
  if (source.kind === 'rule_multiple') {
    const [stored, over] = [readingOf(row, source.stored), readingOf(row, source.over)];
    if (stored === null || over === null || !isWholeUnits(source.value, 1)) return null;
    // the row was made with this very multiple: its stored floor is the multiple times its stored average, exactly
    if (toNumber(multiplyDecimal(toDecimal(source.value), toDecimal(over))) !== stored) return null;
    return known(source.value, tenthsText(unitsOf(source.value, 1)), [`readings.${source.stored}`, `readings.${source.over}`], 'the_rules_multiple');
  }
  if (source.kind === 'percent_over') {
    const gap = PLACEHOLDER_FORMATS[name] === 'cut_percent' ? percentOverCutOf(readingOf(row, source.of), readingOf(row, source.over)) : null;
    // under the other, or not known: nothing is said of the row
    if (gap === null) return null;
    const how = gap.equal ? 'at_the_floor' : gap.tenths === 0n ? 'under_a_tenth' : 'cut_to_one_decimal';
    return known(Number(tenthsText(gap.tenths)), tenthsText(gap.tenths), [`readings.${source.of}`, `readings.${source.over}`], how);
  }
  if (source.kind === 'night') {
    const text = PLACEHOLDER_FORMATS[name] === 'day' ? dayText(row.session) : null;
    return text === null ? null : known(row.session, text, ['session']);
  }
  if (source.kind === 'why') {
    return Object.hasOwn(NOT_JUDGED_WHY, source.key) ? known(source.key, NOT_JUDGED_WHY[source.key], [source.from]) : null;
  }
  throw new Error(`archetypeRead: a value of an unknown kind (${String(source.kind)})`);
}

/** The line with each placeholder written. A placeholder with no value is the caller's own fault, never a row's. */
export function filled(text, facts) {
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    if (!Object.hasOwn(facts, name)) throw new Error(`archetypeRead: the line names {${name}} and the mapping hands in no value for it`);
    return facts[name].text;
  });
}

// ── the row's own checks ────────────────────────────────────────────────────

const plainSide = (v) => (isNumber(v) ? v : Array.isArray(v) && v.every(isNumber) ? [...v] : null);
/**
 * The checks the scan stored on the row (`entry.checks`), copied field by named field. They are carried, never judged
 * again: a row with none, or with one this cannot read, loses that entry and no line.
 */
function checksOf(row) {
  const list = Array.isArray(row.entry?.checks) ? row.entry.checks : [];
  return list.filter((c) => isObject(c) && hasText(c.id) && typeof c.result === 'boolean')
    .map((c) => ({ id: c.id, holds: c.result, lhs: plainSide(c.lhs), op: hasText(c.op) ? c.op : null, rhs: plainSide(c.rhs) }));
}

// ── not judged (the lines file, section 4): the same three lines for every family ──

/** The reasons a split or a listed date gives: N2. */
const SPLIT_OR_LISTED = Object.freeze(['split_in_window', 'basis_discontinuity', 'not_trusted']);
/** What N3 names as missing, by the scan's reason. A fund's reason of any kind is the fund's prices; any other, the window. */
const MISSING_READING = Object.freeze({
  missing_bar: 'a_session_price', missing_fact: 'a_price_or_volume', split_unverified: 'a_split_ratio', splits_unknown: 'a_split_check',
  unusable_volume: 'a_price_or_volume', // the Contrarian's: a volume of the window cannot be used
});

function notJudgedOf(row) {
  const why = row.why;
  if (!hasText(why)) return null;
  // the two lines that speak of the night say which; a row of no day of the calendar is not understood
  const day = valueOf(row, 'day', NIGHT);
  if (day === null) return null;
  const notKnown = [{ what: 'setup', why }, ...(Array.isArray(row.missing) ? row.missing : []).filter(hasText).map((what) => ({ what, why: 'missing_fact' }))];
  if (why === 'insufficient_history') return { code: 'N1', facts: {}, notKnown };
  if (SPLIT_OR_LISTED.includes(why)) return { code: 'N2', facts: { day }, notKnown };
  const key = Object.hasOwn(MISSING_READING, why) ? MISSING_READING[why] : why.startsWith('fund_') || why === 'no_sector_fund' ? 'the_sector_fund' : 'the_price_window';
  return { code: 'N3', facts: { day, why: known(key, NOT_JUDGED_WHY[key], ['why']) }, notKnown };
}

// ── one stock ───────────────────────────────────────────────────────────────

/**
 * The archetype's read of one stock.
 * @param {object} a
 * @param {string} a.family   a family with a mapping (families.js FAMILIES)
 * @param {string} a.symbol
 * @param {{ state: 'computed'|'not_computed_yet', night: string|null, row: object|null }} a.door  the scan's read door's
 *   answer for the stock and family (setupScan/reader.js readRow)
 * @param {{ funds: string[], unknown?: string[] }|null} [a.cover]  the join, for a family that takes it (coverOf): the
 *   sector funds of the player's other followed plans, and the plans' stocks whose sector it could not read
 * @returns {object} the answer (see the header), frozen
 */
export function readOf({ family, symbol, door, cover = null }) {
  if (typeof family !== 'string' || !Object.hasOwn(FAMILIES, family)) throw new TypeError(`archetypeRead: ${String(family)} is no family with a mapping`);
  const rules = FAMILIES[family];
  if (!hasText(symbol)) throw new TypeError('archetypeRead: a read is of one symbol');
  if (!isObject(door) || !['computed', 'not_computed_yet'].includes(door.state)) throw new TypeError('archetypeRead: the read door\'s answer is the caller\'s to hand in');
  if (rules.needsCover && !(isObject(cover) && Array.isArray(cover.funds))) throw new TypeError(`archetypeRead: ${family} takes the join with the player's other plans, and the caller hands it in`);

  const row = door.state === 'computed' && isObject(door.row) ? door.row : null;
  const answer = ({ said, code = null, reason, line = null, facts = {}, checks = [], notKnown = [], levels = null, pattern = null, lastStep = null }) => frozen({
    family, symbol,
    night: hasText(door.night) ? door.night : null,
    rowId: row && hasText(row.id) ? row.id : null,
    answer: said, word: ANSWER_WORDS[said] ?? null,
    code, reason, line, facts, checks,
    sectorFund: row && hasText(row.sectorFund) ? row.sectorFund : null,
    notKnown, levels,
    labels: [...rules.labels],
    pattern, lastStep,
    versions: { read: READ_VERSION, lines: LINES_VERSION, scan: row && isObject(row.scan) ? settled(row.scan) : null },
  });
  const notComputed = (reason) => answer({ said: ANSWERS.notComputedYet, reason, notKnown: [{ what: 'row', why: reason }] });
  const notUnderstood = (what, notKnown = [{ what, why: ROW_NOT_UNDERSTOOD }]) => answer({ said: ANSWERS.notJudged, reason: ROW_NOT_UNDERSTOOD, notKnown });

  if (door.state === 'not_computed_yet') return notComputed(hasText(door.night) ? NOT_COMPUTED_WHY.noRow : NOT_COMPUTED_WHY.noNight);
  // the row is this stock's, this family's and the night's the door names
  if (row === null || !hasText(door.night) || row.session !== door.night || row.symbol !== symbol || row.id !== `${door.night}_${symbol}_${family}`) return notUnderstood('row');
  // made by the scan and the rule set these lines were written for
  if (row.scan?.version !== SCAN_VERSION || !sameData(row.scan?.ruleSet, rules.ruleSet())) return notComputed(NOT_COMPUTED_WHY.otherRules);

  if (row.answer === ROW_ANSWERS.notJudged) {
    const n = notJudgedOf(row);
    return n === null ? notUnderstood('why') : answer({ said: ANSWERS.notJudged, code: n.code, reason: row.why, line: filled(READ_LINES[n.code], n.facts), facts: n.facts, notKnown: n.notKnown });
  }

  const m = rules.map(row, cover);
  if (m === null) return notUnderstood('state');
  const facts = {};
  const missing = [];
  for (const [name, source] of Object.entries(m.uses)) {
    const v = valueOf(row, name, source);
    if (v === null) missing.push(name); else facts[name] = v;
  }
  if (missing.length > 0) return notUnderstood('numbers', missing.map((what) => ({ what, why: ROW_NOT_UNDERSTOOD })));
  const drawn = m.showLevels ? row.levels : null;
  if (m.showLevels && !(isObject(drawn) && hasText(drawn.rule) && isNumber(drawn.stop) && (drawn.target === null || isNumber(drawn.target)))) return notUnderstood('levels');
  let text = m.sameDayBreakout ? `${SAME_DAY_BREAKOUT.after}${SAME_DAY_BREAKOUT.add}${READ_LINES[m.code].slice(SAME_DAY_BREAKOUT.after.length)}` : READ_LINES[m.code];
  if (m.trend !== null) text = inPlace(text, TREND_OPENING.inPlaceOf, TREND_OPENING.words[m.trend]);
  if (Object.hasOwn(facts, 'gap') && Object.hasOwn(GAP_IN_WORDS, facts.gap.how)) {
    text = inPlace(text, FLOOR_GAP.inPlaceOf, GAP_IN_WORDS[facts.gap.how]);
    delete facts.gap; // the line says no number for it, so the answer holds none
  }
  return answer({
    said: m.answer, code: m.code, reason: m.reason, line: filled(text, facts), facts, checks: checksOf(row),
    notKnown: m.notKnown.map((n) => ({ ...n })),
    levels: drawn ? { rule: drawn.rule, stop: drawn.stop, target: drawn.target } : null,
    pattern: m.pattern, lastStep: m.lastStep,
  });
}

// ── a plan's stocks, the join and the whole read ────────────────────────────

/**
 * The stocks the archetype reads for a plan, each once and in this order: the plan's stock, research's other candidates,
 * then the peers the form kept. Null when the plan names no stock a row can be read for. A candidate or peer with no
 * such symbol is left out.
 * @param {object} plan  the stored plan (ideaPlans/model.js)
 * @returns {Array<{ symbol: string, as: 'stock'|'candidate'|'peer' }>|null}
 */
export function stocksOfPlan(plan) {
  const stock = plan?.choice?.symbol;
  if (!isSymbol(stock)) return null;
  const out = [{ symbol: stock, as: ROLES.stock }];
  const add = (list, as) => {
    for (const item of Array.isArray(list) ? list : []) {
      if (isSymbol(item?.symbol) && !out.some((s) => s.symbol === item.symbol)) out.push({ symbol: item.symbol, as });
    }
  };
  add(plan.research?.candidates, ROLES.candidate);
  add(plan.research?.fields?.peers?.items, ROLES.peer);
  return out;
}

/** The player's OTHER followed plans that name a stock: the plan the read is for never covers its own stocks. */
function otherFollowed(plan, plans) {
  if (!hasText(plan?.planId) || !Array.isArray(plans)) throw new TypeError('archetypeRead: the join takes the plan and the player\'s plans');
  return plans.filter((p) => isObject(p) && p.status === 'following' && hasText(p.planId) && p.planId !== plan.planId && hasText(p.symbol));
}

/**
 * The stocks whose rows the join reads: the stock of each of the player's other followed plans, each once, in order. A
 * plan whose symbol no row can be read for is not in it: coverOf names that plan as not known.
 * @param {object} a
 * @param {object} a.plan  the plan the read is for
 * @param {Array<{ planId: string, symbol: string, status: string }>} a.plans  the player's plans
 * @returns {string[]}
 */
export function coverStocksOf({ plan, plans }) {
  return [...new Set(otherFollowed(plan, plans).map((p) => p.symbol))].filter(isSymbol).sort();
}

/**
 * The join (rule 9; the lines file, section 3, "Covered" in the pilot): the sector funds of the player's OTHER followed
 * plans. A sector is covered when one of those funds is the row's own. The scan's row stays free of any player's book.
 *
 * Each plan's sector fund is read from the scan's own row of its stock (`sectorFund`, which the scan writes on every row,
 * judged or not), through the same read door as the plan's stocks: the same sector fund the scan uses, with nothing of
 * the scan's list imported here. A plan whose stock has no row on the latest night, or whose symbol no row can be read
 * for, covers nothing the join knows of, and is named in `unknown`: a Diversifier's setup row in a sector no known plan
 * covers is then not judged (families.js).
 * @param {object} a
 * @param {object} a.plan  the plan the read is for: it never covers its own stocks
 * @param {Array<{ planId: string, symbol: string, status: string }>} a.plans  the player's plans
 * @param {Map<string, object>} a.doors  symbol → the read door's answer, for every stock of coverStocksOf
 * @returns {{ funds: string[], plans: number, unknown: string[] }}
 */
export function coverOf({ plan, plans, doors }) {
  const others = otherFollowed(plan, plans);
  if (!(doors instanceof Map)) throw new TypeError('archetypeRead: the join takes the read door\'s answers for the other plans\' stocks');
  const funds = new Set();
  const unknown = [...new Set(others.map((p) => p.symbol))].filter((s) => !isSymbol(s)).sort();
  for (const symbol of coverStocksOf({ plan, plans })) {
    if (!doors.has(symbol)) throw new TypeError(`archetypeRead: no read door answer was handed in for ${symbol}`);
    const row = doors.get(symbol)?.row;
    if (isObject(row) && row.symbol === symbol && hasText(row.sectorFund)) funds.add(row.sectorFund);
    else unknown.push(symbol);
  }
  return { funds: [...funds].sort(), plans: others.length, unknown: unknown.sort() };
}

/**
 * The archetype's read for a plan: one answer for each of its stocks, or `no_family` with no answer and no line when the
 * player's archetype has no family on main (rule 7).
 * @param {object} a
 * @param {string|null} a.archetype  the code id on the player's own agent
 * @param {object} a.plan            the stored plan
 * @param {Map<string, object>} [a.doors]  symbol → the read door's answer, for every stock of the plan
 * @param {{ funds: string[], plans?: number, unknown?: string[] }|null} [a.cover]  the join, for a family that takes it
 * @returns {object} `{ version, lines, planId, state, why, archetype, family, labels, cover, stocks }`, frozen. `cover` is
 *   what the join said (`{ funds, plans, unknown }`), or null for a family that takes none and for `no_family`
 */
export function planReadOf({ archetype, plan, doors = null, cover = null }) {
  const stocks = stocksOfPlan(plan);
  if (!hasText(plan?.planId) || stocks === null) throw new TypeError('archetypeRead: the plan has no id or names no stock');
  const head = { version: READ_VERSION, lines: LINES_VERSION, planId: plan.planId };
  const family = familyOfArchetype(archetype);
  if (family === null) {
    return frozen({ ...head, state: STATES.noFamily, why: hasText(archetype) ? NO_FAMILY_WHY.noFamily : NO_FAMILY_WHY.noArchetype, archetype: hasText(archetype) ? archetype : null, family: null, labels: [], cover: null, stocks: [] });
  }
  if (!(doors instanceof Map)) throw new TypeError('archetypeRead: the read door\'s answers are the caller\'s to hand in');
  return frozen({
    ...head, state: STATES.read, why: null, archetype, family, labels: [...FAMILIES[family].labels],
    cover: FAMILIES[family].needsCover && isObject(cover) && Array.isArray(cover.funds)
      ? { funds: [...cover.funds].sort(), plans: Number.isInteger(cover.plans) ? cover.plans : null, unknown: Array.isArray(cover.unknown) ? [...cover.unknown].sort() : [] }
      : null,
    stocks: stocks.map(({ symbol, as }) => {
      if (!doors.has(symbol)) throw new TypeError(`archetypeRead: no read door answer was handed in for ${symbol}`);
      return { as, ...readOf({ family, symbol, door: doors.get(symbol), cover }) };
    }),
  });
}
