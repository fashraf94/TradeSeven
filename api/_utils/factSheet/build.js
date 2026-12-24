// api/_utils/factSheet/build.js
//
// THE FACT SHEET, BUILT (beta task 5.3; the build prompt of 22 Dec 2026). Pure: stored documents in, one sheet out
// (model.js says its shape). It reads no store, no clock and no network, and changes nothing it is handed. The same
// documents give the same sheet, byte for byte, in whatever order they come (rule 4).
//
// THE FENCE (rule 3). The documents may hold more than the night knew: a year's prices go past it, and a plan or a wake
// may have been written since. Each fact below takes only what is dated on or before the night, and `known` throws on
// a fact dated after it, so a slip is an error and never a sheet.
//
// WHAT IS NOT HERE: no word of judgement (rule 1), no difference between two moves, no adjusted price (rule 7), no risk
// fact computed (task 5.1's stored ones are copied), and none of research's own words.

import {
  ALL_TICKERS, CHECK_REQUEST_RECENT_MAX, CORPORATE_ACTIONS_NOT_TRUSTED, EARNINGS_AHEAD_SESSIONS, FACT_NAMES, FIRST_SESSION, FROM_CODE,
  FUND_FACTS, GAME_COMPANY_NAMES, GAME_LIST_ON, GAME_NAMES_ON, HEADS_UP_SESSIONS, NOT_TRUSTED_VERSION, STOCK_UNIVERSE, WAKE_STATES,
  classifyVolume, earningsUnknownReasonOf, etDateOf, isIsoDay, kindOf, listRecord, planMadeSessionOf, researchNameOf, sectorFundOf,
  sessionAheadOf, sessionOf, sessionsBack, splitAnswerAt, wakeIdOf, windowOf,
} from './source.js';
import { EMPTY_SLOTS, FACT_READERS, FACT_SHEET_VERSION, canonicalOf, factsOf, notKnown } from './model.js';

/** The market fund every move is shown beside. */
export const MARKET_FUND = 'SPY';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const GAME = new Set(ALL_TICKERS);

/** The US Eastern day of a stored time, or the day itself when a day was stored; null when it is neither. */
const dayOf = (v) => (isIsoDay(v) ? v : typeof v === 'string' ? etDateOf(v) : null);

// ── what can have a sheet ───────────────────────────────────────────────────────────────────────────────────────────

const planCanBeRead = (plan) => isObject(plan) && hasText(plan.planId) && hasText(plan.userId) && hasText(plan.choice?.symbol)
  && planMadeSessionOf(plan) !== null && dayOf(plan.updatedAt) !== null
  && (plan.status === 'following' || (plan.status === 'ended' && dayOf(plan.ended?.at) !== null));

/** Why no sheet can be made for this symbol, night and plan (a REFUSALS code), before anything is read; null when one can. */
export function askRefusalOf({ symbol, night, plan = null }) {
  if (!isIsoDay(night) || sessionOf(night)?.isTradingDay !== true) return 'night_not_a_session';
  if (kindOf(symbol) === null) return 'symbol_not_on_the_list';
  if (plan !== null && !planCanBeRead(plan)) return 'plan_unreadable';
  if (plan !== null && plan.choice.symbol !== symbol) return 'plan_for_another_symbol';
  return null;
}

/** Is the night kept, and complete? `nights`: session → the night's document (dailyBars/factsRun.js readNightAnswers). */
export const nightIsComplete = (nights, night) => nights.get(night)?.status === 'complete';

const listIsTheNights = (nights, night) => nights.get(night)?.list?.version === listRecord().version;

/** Task 5.1's stored facts, when they are this symbol's and this night's; else null. */
const risksOf = ({ symbol, night, riskFacts }) => (riskFacts?.session === night && riskFacts.symbol === symbol ? riskFacts : null);

/**
 * The stock's sector fund on the night: by the list when the night was kept under this very list, else by the night's own
 * stored risk facts; null when neither says (and for a fund).
 */
export function sectorFundOn({ symbol, night, nights, riskFacts }) {
  if (kindOf(symbol) !== 'stock') return null;
  if (listIsTheNights(nights, night)) return sectorFundOf(symbol);
  const fund = risksOf({ symbol, night, riskFacts })?.facts?.sectorFund?.fund;
  return hasText(fund) && kindOf(fund) === 'sector_fund' ? fund : null;
}

/** Every calendar day from one to another, both included. */
function daysOf(from, to) {
  const out = [];
  for (let ms = Date.parse(`${from}T00:00:00Z`); ; ms += 86_400_000) {
    const d = new Date(ms).toISOString().slice(0, 10);
    if (d > to) return out;
    out.push(d);
  }
}

const listOf = (v) => (Array.isArray(v) ? v : []);

/**
 * The ids of every wake of this plan that a run through the night can have made, whatever became of it since (the wake reader
 * finds a player's wakes only while they are open): a check date's, and a report's of its stock or of any peer it names, on
 * each day from the closed days before the plan's first session (such a report is woken for on that session) to as far
 * ahead as a wake is made; and those its answered requests name. Every day, because a plan written again keeps only its
 * newest check date, and the wakes of the older ones are its wakes too. A check date can be older than all those days: a form
 * finished long before it was followed. So the form's own, which never changes, and the plan's are asked for by name.
 */
export function wakeIdsOf({ plan, night, requests = null }) {
  const { planId } = plan;
  const own = plan.choice.symbol;
  const peers = [...new Set([...listOf(plan.research?.fields?.peers?.items), ...listOf(plan.known)].map((p) => p?.symbol).filter((s) => hasText(s) && s !== own))].sort();
  const days = daysOf(sessionsBack(planMadeSessionOf(plan), 2).at(-1), sessionAheadOf(night, HEADS_UP_SESSIONS).date ?? night);
  const reports = [own, ...peers].flatMap((symbol) => days.map((date) => wakeIdOf({ planId, reason: symbol === own ? 'earnings_own' : 'earnings_peer', key: { symbol, date } })));
  const checkDates = [...new Set([...days, plan.research?.fields?.nextCheck?.date, plan.nextCheck?.date].filter(isIsoDay))];
  const checks = checkDates.map((date) => wakeIdOf({ planId, reason: 'check_date', key: { date } }));
  return [...checks, ...reports, ...listOf(requests?.recent).map((r) => r?.wakeId).filter((id) => /^[0-9a-f]{64}$/.test(id ?? ''))];
}

/** A request record keeps its last ten answers: were some of the night's, or older, pushed out by ten that came after it? */
export const requestsAreCut = (requests, night) => listOf(requests?.recent).length >= CHECK_REQUEST_RECENT_MAX && !(requests.recent.at(-1)?.night <= night);

/** Why the night has no plan to speak of: it was followed after it, or had ended by it; null when it was followed on it. */
export function planGoneOn(plan, night) {
  if (dayOf(plan.createdAt) > night) return 'followed_after_the_night';
  return plan.status === 'ended' && dayOf(plan.ended.at) <= night ? 'plan_had_ended' : null;
}

// ── one fact ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `known(value, asOf, from, more)` for a night: a fact with its date and source, and how old it is (rules 2, 3 and 6). */
export function knownOn(night) {
  const sessions = sessionsBack(night, Infinity);
  return (value, asOf, from, more = {}) => {
    if (value === null || value === undefined) throw new TypeError('factSheet: a known fact with no value');
    if (!isIsoDay(asOf) || asOf > night) throw new RangeError(`factSheet: a fact dated ${String(asOf)} on the sheet for ${night}`);
    if (!Array.isArray(from) || from.length === 0 || !from.every(hasText)) throw new TypeError('factSheet: a fact with no source');
    const sessionsOld = sessions.filter((d) => d > asOf).length;
    return { value, asOf, from, ...more, ...(sessionsOld > 0 ? { sessionsOld } : {}) };
  };
}

/** The yearly documents that hold a symbol's prices from one day to another. */
const priceDocsOf = (symbol, from, to) => {
  const out = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y += 1) out.push(`dailyBars/${symbol}_${y}`);
  return out;
};

/** The "not trusted" entries of a symbol that touch these days, both ends included. */
const notTrustedOf = (symbol, from, to) => CORPORATE_ACTIONS_NOT_TRUSTED.filter((e) => e.symbol === symbol && e.from <= to && e.to >= from);

/**
 * The stored exact splits after `from` and through `to`. The window's own answers name a split only on a session; one
 * stored on another day would step the price at the next session all the same, so it is looked for here.
 */
const exactSplitsOf = (history, from, to) => [...history.exact.values()].filter((s) => s.date > from && s.date <= to);

/**
 * Why raw prices after one day and through another cannot be set beside it (rule 7), by the nightly prices' own split
 * answers and the "not trusted" list; null when they can.
 */
function crossedBy({ symbol, history, from, to, nights }) {
  const answers = sessionsBack(to, Infinity).filter((d) => d > from).map((d) => splitAnswerAt(history, d, nights).kind);
  if (answers.includes('exact') || answers.includes('indicated') || exactSplitsOf(history, from, to).length > 0) return 'split_in_window';
  if (notTrustedOf(symbol, from, to).length > 0) return 'not_trusted';
  return answers.includes('unknown') ? 'splits_unknown' : null;
}

/**
 * One symbol's move from a session to the night, on raw prices (rule 7): the night's `end` price ÷ the first session's
 * close − 1. Null when a split or a date on the "not trusted" list falls inside, whatever else is missing; then when a session
 * inside has no price, or the nightly prices could not say whether a split does.
 */
function moveOf({ symbol, history, night, nights, size, end = 'close', known }) {
  const crossed = crossedBy({ symbol, history, from: sessionsBack(night, size).at(-1), to: night, nights });
  if (crossed === 'split_in_window' || crossed === 'not_trusted') return notKnown(crossed);
  const w = windowOf(history, night, size, nights);
  if (!w.ok) return notKnown(w.reason);
  const { from, to } = w.window;
  return known(history.byDate.get(to)[end] / history.byDate.get(from).close - 1, night, priceDocsOf(symbol, from, to), { window: { from, to } });
}

// ── the stock part: the same for every player ───────────────────────────────────────────────────────────────────────

function whoOf({ symbol, night, nights, riskFacts, fund, known }) {
  const isStock = kindOf(symbol) === 'stock';
  const same = listIsTheNights(nights, night);
  const named = (name, on, from) => (!hasText(name) ? notKnown('no_name_held') : on > night ? notKnown('dated_after_the_night') : known(name, on, [from]));
  const sectorId = fund === null ? null : Object.keys(STOCK_UNIVERSE).find((id) => STOCK_UNIVERSE[id].etf === fund) ?? null;
  const fundFrom = same ? FROM_CODE.list : `dailyRiskFacts/${riskFacts?.session}_${symbol}`;
  return {
    symbol: known(symbol, night, [FROM_CODE.list]),
    name: GAME.has(symbol)
      ? named(GAME_COMPANY_NAMES[symbol], GAME_NAMES_ON, FROM_CODE.gameNames)
      : named(researchNameOf(symbol), listRecord().directoryGeneratedOn, FROM_CODE.listNames),
    sector: !isStock ? notKnown('not_a_stock') : sectorId === null ? notKnown('list_not_the_nights') : known(STOCK_UNIVERSE[sectorId].name, night, [fundFrom, FROM_CODE.sectors]),
    sectorFund: !isStock ? notKnown('not_a_stock') : fund === null ? notKnown('list_not_the_nights') : known(fund, night, [fundFrom]),
    inGame: night < GAME_LIST_ON ? notKnown('dated_after_the_night') : known(GAME.has(symbol), night, [FROM_CODE.sectors]),
  };
}

/** The night's own bar, raw, and the last close kept before it (rule 6 says how old that is). */
function priceOf({ symbol, history, night, held, known }) {
  const bar = history.byDate.get(night) ?? null;
  const docs = priceDocsOf(symbol, night, night);
  const tonight = (field) => (bar === null ? notKnown('no_bar_tonight') : known(bar[field], night, docs));
  const before = held.filter((d) => d < night).at(-1) ?? null;
  return {
    close: tonight('close'),
    open: tonight('open'),
    high: tonight('high'),
    low: tonight('low'),
    volume: bar !== null && !classifyVolume(bar.volume).usable ? notKnown('unusable_volume') : tonight('volume'),
    priorClose: before === null ? notKnown('no_earlier_bar') : known(history.byDate.get(before).close, before, priceDocsOf(symbol, before, before)),
  };
}

/** The highest and lowest close kept through the night, raw. Two sessions with the same close: the later one's date. */
function rangeOf({ symbol, history, nights, held, known }) {
  if (held.length === 0) return { highestClose: notKnown('no_bars_kept'), lowestClose: notKnown('no_bars_kept'), historyStart: notKnown('no_bars_kept') };
  const first = held[0];
  const last = held[held.length - 1];
  const from = priceDocsOf(symbol, first, last);
  const historyStart = known(first, last, from);
  const why = crossedBy({ symbol, history, from: first, to: last, nights });
  if (why !== null) return { highestClose: notKnown(why), lowestClose: notKnown(why), historyStart };
  const closeOn = (d) => history.byDate.get(d).close;
  const pick = (beats) => held.reduce((best, d) => (beats(closeOn(d), closeOn(best)) ? d : best));
  const high = pick((a, b) => a >= b);
  const low = pick((a, b) => a <= b);
  return { highestClose: known(closeOn(high), last, from, { on: high }), lowestClose: known(closeOn(low), last, from, { on: low }), historyStart };
}

/** Which number of a stored risk fact is its `value` here; the stored fact goes beside it, as it is but for LISTS_LEFT_OUT. */
const HEADLINE = Object.freeze({
  swing: 'value', swingRank: 'value', move: 'value', moveOverSwing: 'value', unusualMove: 'smaller', overnightDrops: 'worst',
  dollarVolume: 'value', liquidityTier: 'tier', sectorFund: 'move',
});

/**
 * The two lists of 120 past moves task 5.1 keeps, which the sheet leaves out (ruled 22 Dec 2026). Every number made from
 * them stays, and the fact's `from` names the document that holds the list.
 */
const LISTS_LEFT_OUT = Object.freeze({ unusualMove: 'priorMoves', overnightDrops: 'moves' });

/**
 * Task 5.1's stored facts for the night, copied (never computed). One whose own window touches a "not trusted" date is
 * withheld, the way the setup scan withholds it: task 5.1 measured it before that list was made.
 */
function riskOf({ symbol, night, riskFacts, known }) {
  const isStock = kindOf(symbol) === 'stock';
  const stored = risksOf({ symbol, night, riskFacts })?.facts;
  return Object.fromEntries(FACT_NAMES.map((name) => {
    if (!isStock && !FUND_FACTS.includes(name)) return [name, notKnown('not_a_stock')];
    const fact = stored?.[name];
    if (!isObject(fact)) return [name, notKnown('risk_facts_not_stored')];
    if (fact.ok !== true) return [name, notKnown(fact.reason)];
    const { ok: _ok, [LISTS_LEFT_OUT[name]]: _list, ...copied } = fact;
    if (notTrustedOf(name === 'sectorFund' ? fact.fund : symbol, fact.window.from, fact.window.to).length > 0) return [name, notKnown('not_trusted')];
    return [name, known(fact[HEADLINE[name]], night, [`dailyRiskFacts/${night}_${symbol}`], { stored: copied })];
  }));
}

/** What could not be trusted in the kept history through the night. An empty list is an answer: there is none. */
function notTrustedPartOf({ symbol, history, night, nights, held, known }) {
  if (held.length === 0) return Object.fromEntries(['splits', 'splitAnswersUnknown', 'datesNotTrusted', 'sessionsMissing'].map((n) => [n, notKnown('no_bars_kept')]));
  const first = held[0];
  const sessions = sessionsBack(night, Infinity).filter((d) => d > first).reverse();
  const answers = sessions.map((d) => splitAnswerAt(history, d, nights));
  const splits = [
    ...exactSplitsOf(history, first, night).map((s) => ({ date: s.date, ratio: s.ratio })),
    ...answers.filter((a) => a.kind === 'indicated').map((a) => ({ date: a.date, ratio: null })),
  ].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const from = [...priceDocsOf(symbol, first, night), 'dailyBarNights', 'dailySplitFiles'];
  return {
    splits: known(splits, night, from),
    splitAnswersUnknown: known(answers.filter((a) => a.kind === 'unknown').map((a) => a.date), night, from),
    datesNotTrusted: known(notTrustedOf(symbol, first, night).map((e) => ({ from: e.from, to: e.to < night ? e.to : night, kind: e.kind })), night, [FROM_CODE.notTrusted]),
    sessionsMissing: known(sessions.filter((d) => !history.byDate.has(d)), night, priceDocsOf(symbol, first, night)),
  };
}

/** The three moves over one window, side by side. No difference between them is computed. */
function sideBySideOf({ symbol, fund, histories, night, nights, size, end, known }) {
  const of = (s) => moveOf({ symbol: s, history: histories.get(s), night, nights, size, end, known });
  const noFund = kindOf(symbol) === 'stock' ? 'list_not_the_nights' : 'not_a_stock';
  return { stock: of(symbol), sectorFund: fund === null ? notKnown(noFund) : of(fund), spy: of(MARKET_FUND) };
}

// ── the plan part: only for the plan handed in ──────────────────────────────────────────────────────────────────────

/** The group of facts whose paths start with `prefix`, every one not known for the same reason. */
function allNotKnown(prefix, paths, why) {
  const out = {};
  for (const path of paths) {
    const names = path.slice(prefix.length + 1).split('.');
    const last = names.pop();
    let at = out;
    for (const n of names) at = at[n] ??= {};
    at[last] = notKnown(why);
  }
  return out;
}
const PLAN_FACTS = Object.keys(FACT_READERS).filter((p) => p.startsWith('plan.'));

/**
 * The day the plan's next check and health were last written. On main they are written once, when the plan is followed;
 * the one later write is the player's stop, which leaves them. A plan written again in any other way is dated by that
 * write: what it held before is not kept.
 */
function planSetOn(plan) {
  const stopOnly = plan.status === 'ended' && plan.ended.at === plan.updatedAt && plan.rev === 2;
  return dayOf(plan.updatedAt === plan.createdAt || stopOnly ? plan.createdAt : plan.updatedAt);
}

/** The wakes handed in that are this plan's; one whose plan cannot be read may be, and is kept to be said. */
const wakesOf = (plan, wakes) => wakes.mine.filter(({ wake }) => !hasText(wake.planId) || wake.planId === plan.planId);

/**
 * Was this wake open on the night? By the nights it carries itself, so what was done to it later does not matter: 'open',
 * 'not_open', 'unreadable', or 'not_kept' (withdrawn when its plan ended and made again since: the first opening is not kept).
 * Only a plan's end withdraws an open wake, and the plan was followed on the night: a withdrawal the night's own run
 * wrote for it (the job runs the next morning) came after the night. A wake withdrawn for its date was a heads-up, never open.
 */
function wakeOn({ id, wake }, night) {
  const { state, opened, closed, withdrawn, reinstated } = wake;
  if (isIsoDay(wake.createdNight) && wake.createdNight > night) return 'not_open';
  if (wake.wakeId !== id || !hasText(wake.planId) || !hasText(wake.reason) || !WAKE_STATES.includes(state)
    || (['open', 'closed'].includes(state) && !isIsoDay(opened?.night)) || (state === 'closed' && !isIsoDay(closed?.night)) || (state === 'withdrawn' && !isIsoDay(withdrawn?.night))) return 'unreadable';
  if (reinstated?.night > night && reinstated.after?.why === 'plan_ended' && reinstated.after.night >= night) return 'not_kept';
  if (!isIsoDay(opened?.night) || opened.night > night) return 'not_open';
  if (state === 'closed') return closed.night > night ? 'open' : 'not_open';
  if (state === 'withdrawn') return withdrawn.night > night || (withdrawn.night === night && withdrawn.why === 'plan_ended') ? 'open' : 'not_open';
  return state === 'open' ? 'open' : 'not_open';
}

/**
 * May a wake the job had for this plan on the night be missing here, or have been written over? A request record full with
 * newer answers has lost the night's; and a wake made again since its plan ended does not keep its first opening.
 */
const wakesMayBeLost = ({ plan, night, wakes }) => wakes.requestsCut || wakesOf(plan, wakes).some((w) => wakeOn(w, night) === 'not_kept');

/** Is a check owed? What the wake job held for this plan on the night (reader.js gathers `wakes`). */
function owedOf({ plan, night, wakes, known }) {
  const mine = wakesOf(plan, wakes).map((w) => ({ ...w, was: wakeOn(w, night) }));
  if (mine.some((w) => w.was === 'unreadable')) return notKnown('wake_unreadable');
  // before any that is found: one that is not may have been open longer
  if (wakesMayBeLost({ plan, night, wakes })) return notKnown('changed_after_the_night');
  const open = mine.filter((w) => w.was === 'open').map((w) => w.wake);
  if (open.length > 0) return known(true, night, ['ideaWakes'], { since: open.map((w) => w.opened.night).sort()[0], reasons: [...new Set(open.map((w) => w.reason))].sort() });
  if (wakes.night === null) return notKnown('wake_job_not_run');
  return wakes.night.state === 'complete' ? known(false, night, [`ideaWakeNights/${night}`]) : notKnown('wake_night_partial');
}

/**
 * Every read of the earnings schedule a stored document keeps for the plan's own stock, made by the night: `{ day, rank,
 * from, dates }`, `dates` null for a read that failed. The form's own; and the wake job's, which each wake keeps twice over:
 * `datesRead`, one entry a night (a wake for a report of this stock only; of two reads of a night the later is added last),
 * and in the facts any wake was made and opened on. Of one night's, `datesRead` is the later (`rank`). The facts a wake was made
 * AGAIN on are left: the next time it is made again writes over them, and a past night's sheet would change (rule 3).
 */
function scheduleReadsOf({ plan, symbol, night, wakes }) {
  const nc = plan.research?.fields?.nextCheck;
  const reads = [{
    day: dayOf(plan.research?.updatedAt), rank: 0, from: `ideaPlans/${plan.planId}`,
    dates: nc?.earningsRead === 'ok' ? listOf(nc.earningsWithin15).filter((e) => e?.symbol === symbol).map((e) => e.date) : nc?.earningsRead === 'failed' ? null : undefined,
  }];
  for (const { wake } of wakesOf(plan, wakes)) {
    if (wake.reason === 'earnings_own' && wake.key?.symbol === symbol) {
      for (const [day, dates] of new Map(listOf(wake.datesRead).map((e) => [e?.night, e?.dates]))) reads.push({ day, rank: 2, from: 'ideaWakes', dates });
    }
    for (const facts of [wake.facts, wake.opened?.facts]) {
      const a = facts?.earnings?.bySymbol?.[symbol];
      reads.push({ day: facts?.night, rank: 1, from: 'ideaWakes', dates: a?.state === 'read' && Array.isArray(a.reports) ? a.reports.map((r) => r?.date) : a?.state === 'failed' ? null : undefined });
    }
  }
  return reads.filter((r) => isIsoDay(r.day) && r.day <= night && (r.dates === null || Array.isArray(r.dates)));
}

/**
 * The next report date code holds for the plan's stock: the first date on or after the night in the newest read of the
 * schedule that was answered. A report on the night itself counts: it may come after the close, and the places that hold the
 * dates do not all say. (The form's read begins the
 * day after it was made, so a report on that very day is not in it; the wake job's read of the night has it.) Not known when a
 * wake may be lost: it may have held a newer read than any that is left.
 */
function nextReportOf({ plan, symbol, night, wakes, known }) {
  const why = earningsUnknownReasonOf(symbol);
  if (why !== null) return notKnown(why);
  if (wakesMayBeLost({ plan, night, wakes })) return notKnown('changed_after_the_night');
  const all = scheduleReadsOf({ plan, symbol, night, wakes });
  const answered = all.filter((r) => r.dates !== null).sort((a, b) => (a.day !== b.day ? (a.day < b.day ? 1 : -1) : b.rank - a.rank));
  if (answered.length === 0) return notKnown(all.length > 0 ? 'report_dates_read_failed' : 'not_kept_yet');
  const { day, rank, from } = answered[0];
  const next = answered.filter((r) => r.day === day && r.rank === rank).flatMap((r) => r.dates).filter((d) => isIsoDay(d) && d >= night).sort()[0];
  if (next !== undefined) return known(next, day, [from], { readBy: rank === 0 ? 'research_form' : 'wake_job' });
  const covered = sessionAheadOf(day, EARNINGS_AHEAD_SESSIONS).date;
  return notKnown(covered !== null && covered > night ? 'no_report_ahead' : 'not_kept_yet');
}

function planPartOf({ plan, symbol, fund, histories, night, nights, wakes, known }) {
  const day = dayOf(plan.createdAt);
  const gone = planGoneOn(plan, night);
  if (gone !== null) return allNotKnown('plan', PLAN_FACTS, gone);
  const from = [`ideaPlans/${plan.planId}`];
  const session = planMadeSessionOf(plan); // on or before the night: the day is, and the night is a session
  const bar = histories.get(symbol).byDate.get(session) ?? null;
  const size = sessionsBack(night, Infinity).filter((d) => d >= session).length;
  const nc = isObject(plan.nextCheck) ? plan.nextCheck : {};
  // The nightly check stores the night its next check was set for (beta task 3.2, `nextCheck.setOn`): that night dates
  // the date and the rule, whatever was written to the plan since. A plan no check has answered is dated as before.
  const setOn = isIsoDay(nc.setOn) ? nc.setOn : planSetOn(plan);
  const held = (value, readable = hasText(value)) => (setOn > night ? notKnown('changed_after_the_night') : readable ? known(value, setOn, from) : notKnown('not_on_the_plan'));
  const healthOn = plan.health?.at ? dayOf(plan.health.at) : planSetOn(plan);
  return {
    followed: {
      day: known(day, day, from),
      session: known(session, day, from),
      close: bar === null ? notKnown('no_bar_that_session') : known(bar.close, session, priceDocsOf(symbol, session, session)),
    },
    moves: session === night ? allNotKnown('plan.moves', PLAN_FACTS.filter((p) => p.startsWith('plan.moves.')), 'followed_this_night')
      : sideBySideOf({ symbol, fund, histories, night, nights, size, known }),
    health: {
      state: !hasText(plan.health?.state) || healthOn === null ? notKnown('not_on_the_plan')
        : healthOn > night ? notKnown('changed_after_the_night') : known(plan.health.state, healthOn, from),
    },
    nextCheck: {
      date: held(nc.date, isIsoDay(nc.date)),
      rule: held(nc.rule),
      waitsOn: setOn <= night && !hasText(nc.earningsSymbol) && hasText(nc.rule) && nc.rule !== 'earnings' ? notKnown('waits_on_no_report') : held(nc.earningsSymbol),
    },
    check: { owed: owedOf({ plan, night, wakes, known }) },
    report: { nextDate: nextReportOf({ plan, symbol, night, wakes, known }) },
    later: { researchSinceCheck: researchSinceCheckOf({ plan, night, known, from }) },
  };
}

/**
 * What research found at the plan's last nightly check (beta task 3.2, session 2; the slot `plan.later.researchSinceCheck`):
 * the check's result, by its code (one of the check's five: quiet, read_through, strained, wrong_if, data_gap), dated by
 * the night that check answered. A code, never a sentence of research's. The plan keeps only its newest check, so a sheet
 * for a night before that check cannot say what an earlier one found (`changed_after_the_night`), and a plan no check has
 * answered holds none.
 */
function researchSinceCheckOf({ plan, night, known, from }) {
  const last = plan.lastCheck;
  if (!isObject(last) || !isIsoDay(last.night) || !hasText(last.result)) return notKnown('not_on_the_plan');
  if (last.night > night) return notKnown('changed_after_the_night');
  return known(last.result, last.night, from);
}

// ── the sheet ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The empty slots of one part. */
const slotsOf = (part) => allNotKnown(`${part}.later`, Object.keys(EMPTY_SLOTS).filter((p) => p.startsWith(`${part}.later.`)), 'not_built_yet');

/** The plan part with its empty slots beside the facts its group `later` already holds (a slot once filled is a fact). */
const planWithSlotsOf = (part) => ({ ...part, later: { ...slotsOf('plan'), ...part.later } });

const NO_WAKES = Object.freeze({ night: null, requestsCut: false, mine: Object.freeze([]) });

/**
 * One stock's sheet for one completed night.
 * @param {object} d
 * @param {string} d.symbol
 * @param {string} d.night        YYYY-MM-DD
 * @param {Map} d.nights          session → its night document with its split answers (dailyBars/factsRun.js readNightAnswers), from
 *                                the first session kept
 * @param {Map} d.histories       symbol → its history (readHistories): the symbol, its sector fund on the night, and SPY
 * @param {object|null} d.riskFacts  task 5.1's stored facts for the symbol and the night, or null
 * @param {object|null} [d.plan]  the one followed plan, as stored; no plan part without it
 * @param {object} [d.wakes]      what the wake job holds for that plan: `{ night, requestsCut, mine: [{ id, wake }] }`, `night` its
 *                                document for the night or null, `mine` every wake that is the plan's or may be
 * @returns {{ ok: true, sheet: object } | { ok: false, code: string }}  `code`: one of model.js REFUSALS
 */
export function buildSheet({ symbol, night, nights, histories, riskFacts = null, plan = null, wakes = NO_WAKES }) {
  const code = askRefusalOf({ symbol, night, plan }) ?? (nightIsComplete(nights, night) ? null : 'night_not_complete');
  if (code !== null) return { ok: false, code };
  const fund = sectorFundOn({ symbol, night, nights, riskFacts });
  for (const s of [symbol, fund, MARKET_FUND]) if (s !== null && !histories.has(s)) throw new TypeError(`factSheet: no history was handed in for ${s}`);
  const known = knownOn(night);
  const history = histories.get(symbol);
  /** the days with a price through the night, oldest first: nothing below reads a bar outside them */
  const held = [...history.byDate.keys()].filter((d) => d >= FIRST_SESSION && d <= night).sort();
  const at = { symbol, fund, history, histories, night, nights, riskFacts, held, known };
  const moves = (size, end) => sideBySideOf({ ...at, size, end });
  const nightRisk = risksOf(at);
  const sheet = {
    version: FACT_SHEET_VERSION,
    symbol,
    night,
    read: {
      stock: {
        prices: nights.get(night).schemaVersion ?? null,
        list: { version: listRecord().version, nightVersion: nights.get(night).list?.version ?? null },
        notTrusted: NOT_TRUSTED_VERSION,
        // its `computedAt` is left out: it is a time after the night (rule 3)
        riskFacts: nightRisk === null ? null : Object.fromEntries(['schemaVersion', 'reconstruction', 'complete', 'short', 'windows', 'cutoffs'].map((k) => [k, nightRisk[k] ?? null])),
      },
      plan: plan === null ? null : { schema: plan.schema ?? null, wakeNight: wakes.night === null ? null : { schema: wakes.night.schema ?? null, ruleVersion: wakes.night.ruleVersion ?? null } },
    },
    stock: {
      who: whoOf(at),
      price: priceOf(at),
      moves: { lastSession: moves(2), overnight: moves(2, 'open'), fiveSessions: moves(6), twentySessions: moves(21) },
      range: rangeOf(at),
      risk: riskOf(at),
      notTrusted: notTrustedPartOf(at),
      later: slotsOf('stock'),
    },
    plan: plan === null ? null : planWithSlotsOf(planPartOf({ ...at, plan, wakes })),
  };
  const paths = factsOf(sheet).map(([p]) => p);
  const named = [...Object.keys(FACT_READERS), ...Object.keys(EMPTY_SLOTS)].filter((p) => plan !== null || !p.startsWith('plan.')).sort();
  if (paths.join() !== named.join()) throw new Error('factSheet: the sheet\'s facts are not the facts with a ruling and the empty slots');
  return { ok: true, sheet: canonicalOf(sheet) };
}
