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
  ALL_TICKERS, CORPORATE_ACTIONS_NOT_TRUSTED, EARNINGS_AHEAD_SESSIONS, EARNINGS_BACK_SESSIONS, FACT_NAMES, FIRST_SESSION,
  FROM_CODE, FUND_FACTS, GAME_COMPANY_NAMES, GAME_NAMES_ON, NOT_TRUSTED_VERSION, PLAN_WAKE_RULE_VERSION, PRICES_SCHEMA_VERSION,
  STOCK_UNIVERSE, classifyVolume, earningsUnknownReasonOf, etDateOf, isIsoDay, kindOf, listRecord, planMadeSessionOf,
  researchNameOf, sectorFundOf, sessionAheadOf, sessionOf, sessionsBack, splitAnswerAt, wakeIdOf, WAKE_STATES, windowOf,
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

/**
 * The stock's sector fund on the night: by the list when the night was kept under this very list, else by the night's own
 * stored risk facts; null when neither says (and for a fund).
 */
export function sectorFundOn({ symbol, night, nights, riskFacts }) {
  if (kindOf(symbol) !== 'stock') return null;
  if (listIsTheNights(nights, night)) return sectorFundOf(symbol);
  const fund = riskFacts?.session === night ? riskFacts.facts?.sectorFund?.fund : null;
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

/**
 * The ids of every wake of this plan that can say when its own stock reports next, as read by the night. A wake's id is
 * made from its report's date, so each day is tried: from as far back as a read can still reach the night (a wake is read
 * for until 5 sessions past its date, and each read looks 15 ahead) to the last day a read on the night covers.
 */
export function reportWakeIdsOf({ plan, night }) {
  const from = sessionsBack(night, EARNINGS_BACK_SESSIONS + EARNINGS_AHEAD_SESSIONS + 1).at(-1);
  const to = sessionAheadOf(night, EARNINGS_AHEAD_SESSIONS).date ?? night;
  return daysOf(from, to).map((date) => wakeIdOf({ planId: plan.planId, reason: 'earnings_own', key: { symbol: plan.choice.symbol, date } }));
}

/**
 * For a night gone by: the ids of every wake of this plan that could have been open on it, whatever became of it since (the
 * wake reader finds a player's wakes only while they are open). The plan's check date; a report of its stock or of any
 * peer it names on each day from the day it was followed; and the wakes its answered requests name.
 */
export function pastWakeIdsOf({ plan, night, requests = null }) {
  const { planId } = plan;
  const own = plan.choice.symbol;
  const listOf = (v) => (Array.isArray(v) ? v : []);
  const peers = [...new Set([...listOf(plan.research?.fields?.peers?.items), ...listOf(plan.known)].map((p) => p?.symbol).filter((s) => hasText(s) && s !== own))].sort();
  const reports = [own, ...peers].flatMap((symbol) => daysOf(dayOf(plan.createdAt), night)
    .map((date) => wakeIdOf({ planId, reason: symbol === own ? 'earnings_own' : 'earnings_peer', key: { symbol, date } })));
  const checkDate = isIsoDay(plan.nextCheck?.date) ? [wakeIdOf({ planId, reason: 'check_date', key: { date: plan.nextCheck.date } })] : [];
  return [...checkDate, ...reports, ...listOf(requests?.recent).map((r) => r?.wakeId).filter((id) => /^[0-9a-f]{64}$/.test(id ?? ''))];
}

/** Why the night has no plan to speak of: it was followed after it, or had ended by it; null when it was followed on it. */
export function planGoneOn(plan, night) {
  if (dayOf(plan.createdAt) > night) return 'followed_after_the_night';
  return plan.status === 'ended' && dayOf(plan.ended.at) <= night ? 'plan_had_ended' : null;
}

// ── one fact ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `known(value, asOf, from, more)` for a night: a fact with its date and source, and how old it is (rules 2, 3 and 6). */
function knownOn(night) {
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
 * One symbol's move from a session to the night, on raw prices (rule 7): the night's `end` price ÷ the first session's
 * close − 1. Null when a session inside has no price, when a split or a date on the "not trusted" list falls inside, or when
 * the nightly prices could not say whether a split does.
 */
function moveOf({ symbol, history, night, nights, size, end = 'close', known }) {
  const w = windowOf(history, night, size, nights);
  if (!w.ok) return notKnown(w.reason);
  const { from, to } = w.window;
  if (w.restated.length > 0 || exactSplitsOf(history, from, to).length > 0) return notKnown('split_in_window');
  if (notTrustedOf(symbol, from, to).length > 0) return notKnown('not_trusted');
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
    inGame: same ? known(GAME.has(symbol), night, [FROM_CODE.sectors]) : notKnown('list_not_the_nights'),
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
  const answers = sessionsBack(last, Infinity).filter((d) => d > first).map((d) => splitAnswerAt(history, d, nights).kind);
  const why = answers.includes('exact') || answers.includes('indicated') || exactSplitsOf(history, first, last).length > 0 ? 'split_in_window'
    : answers.includes('unknown') ? 'splits_unknown'
      : notTrustedOf(symbol, first, last).length > 0 ? 'not_trusted' : null;
  if (why !== null) return { highestClose: notKnown(why), lowestClose: notKnown(why), historyStart };
  const closeOn = (d) => history.byDate.get(d).close;
  const pick = (beats) => held.reduce((best, d) => (beats(closeOn(d), closeOn(best)) ? d : best));
  const high = pick((a, b) => a >= b);
  const low = pick((a, b) => a <= b);
  return { highestClose: known(closeOn(high), last, from, { on: high }), lowestClose: known(closeOn(low), last, from, { on: low }), historyStart };
}

/** Which number of a stored risk fact is its `value` here; the whole stored fact goes beside it, as it is. */
const HEADLINE = Object.freeze({
  swing: 'value', swingRank: 'value', move: 'value', moveOverSwing: 'value', unusualMove: 'smaller', overnightDrops: 'worst',
  dollarVolume: 'value', liquidityTier: 'tier', sectorFund: 'move',
});

/**
 * Task 5.1's stored facts for the night, copied (never computed). One whose own window touches a "not trusted" date is
 * withheld, the way the setup scan withholds it: task 5.1 measured it before that list was made.
 */
function riskOf({ symbol, night, riskFacts, known }) {
  const isStock = kindOf(symbol) === 'stock';
  const stored = riskFacts?.session === night && riskFacts.symbol === symbol ? riskFacts.facts : null;
  return Object.fromEntries(FACT_NAMES.map((name) => {
    if (!isStock && !FUND_FACTS.includes(name)) return [name, notKnown('not_a_stock')];
    const fact = stored?.[name];
    if (!isObject(fact)) return [name, notKnown('risk_facts_not_stored')];
    if (fact.ok !== true) return [name, notKnown(fact.reason)];
    const { ok: _ok, ...whole } = fact;
    if (notTrustedOf(name === 'sectorFund' ? fact.fund : symbol, fact.window.from, fact.window.to).length > 0) return [name, notKnown('not_trusted')];
    return [name, known(fact[HEADLINE[name]], night, [`dailyRiskFacts/${night}_${symbol}`], { stored: whole })];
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
const PLAN_FACTS = Object.keys(FACT_READERS).filter((p) => p.startsWith('plan.') && !Object.hasOwn(EMPTY_SLOTS, p));

/**
 * The day the plan's next check and health were last written. On main they are written once, when the plan is followed;
 * the one later write is the player's stop, which leaves them. A plan written again in any other way is dated by that
 * write: what it held before is not kept.
 */
function planSetOn(plan) {
  const stopOnly = plan.status === 'ended' && plan.ended.at === plan.updatedAt && plan.rev === 2;
  return dayOf(plan.updatedAt === plan.createdAt || stopOnly ? plan.createdAt : plan.updatedAt);
}

/**
 * Was this wake open on the night? By the nights it carries itself, so what was done to it later does not matter: 'open',
 * 'not_open', 'unreadable', or 'not_kept' (withdrawn after the night and made again since: the first opening is not kept).
 */
function wakeOn(wake, night) {
  const { state, opened, closed, withdrawn, reinstated } = wake;
  if (!WAKE_STATES.includes(state)) return 'unreadable';
  if (reinstated && reinstated.night > night && reinstated.after?.night > night) return 'not_kept';
  if (state === 'open' || state === 'closed') if (!isIsoDay(opened?.night)) return 'unreadable';
  if (!isIsoDay(opened?.night) || opened.night > night) return 'not_open';
  if (state === 'closed') return closed?.night > night ? 'open' : 'not_open';
  if (state === 'withdrawn') return withdrawn?.night > night ? 'open' : 'not_open';
  return state === 'open' ? 'open' : 'not_open';
}

/** Is a check owed? What the wake job held for this plan on the night (reader.js gathers `wakes`). */
function owedOf({ plan, night, wakes, known }) {
  const mine = wakes.mine.filter(({ wake }) => wake?.planId === plan.planId).map(({ id, wake }) => ({ id, wake, was: wakeOn(wake, night) }));
  const open = mine.filter((w) => w.was === 'open');
  if (open.length > 0) {
    return known(true, night, open.map((w) => `ideaWakes/${w.id}`).sort(), {
      since: open.map((w) => w.wake.opened.night).sort()[0],
      reasons: [...new Set(open.map((w) => w.wake.reason))].sort(),
    });
  }
  if (wakes.nightState === null) return notKnown('wake_job_not_run');
  if (wakes.nightState !== 'complete') return notKnown('wake_night_partial');
  if (wakes.unreadable > 0 || mine.some((w) => w.was === 'unreadable')) return notKnown('wake_unreadable');
  // the check date a rewritten plan had on the night is not kept, so a wake for it cannot be looked up
  if (planSetOn(plan) > night || mine.some((w) => w.was === 'not_kept')) return notKnown('changed_after_the_night');
  return known(false, night, [`ideaWakeNights/${night}`]);
}

/** Every read of the earnings schedule a stored document keeps for the plan's own stock, made by the night. */
function scheduleReadsOf({ plan, symbol, night, wakes }) {
  const nc = plan.research?.fields?.nextCheck;
  const formDay = dayOf(plan.research?.updatedAt);
  const reads = [];
  if (nc?.earningsRead === 'ok' && Array.isArray(nc.earningsWithin15) && formDay !== null) {
    reads.push({ day: formDay, by: 'research_form', from: `ideaPlans/${plan.planId}`, dates: nc.earningsWithin15.filter((e) => e?.symbol === symbol).map((e) => e.date) });
  }
  for (const { id, wake } of wakes.mine) {
    if (wake?.planId !== plan.planId || wake.reason !== 'earnings_own' || wake.key?.symbol !== symbol || !Array.isArray(wake.datesRead)) continue;
    const byNight = new Map(); // two reads of one night: the later one, which is the one added last
    for (const e of wake.datesRead) if (isIsoDay(e?.night) && Array.isArray(e.dates)) byNight.set(e.night, e.dates);
    for (const [day, dates] of byNight) reads.push({ day, by: 'wake_job', from: `ideaWakes/${id}`, dates });
  }
  return reads.filter((r) => r.day <= night);
}

/**
 * The next report date code holds for the plan's stock: the first date on or after the night in the newest read of the
 * schedule (the wake job's before the form's on one day). A report on the night itself counts: it may come after the close.
 */
function nextReportOf({ plan, symbol, night, wakes, known }) {
  const why = earningsUnknownReasonOf(symbol);
  if (why !== null) return notKnown(why);
  const reads = scheduleReadsOf({ plan, symbol, night, wakes });
  if (reads.length === 0) return notKnown(plan.research?.fields?.nextCheck?.earningsRead === 'failed' ? 'report_dates_read_failed' : 'not_kept_yet');
  const day = reads.map((r) => r.day).sort().at(-1);
  const newest = reads.filter((r) => r.day === day);
  const by = newest.some((r) => r.by === 'wake_job') ? 'wake_job' : 'research_form';
  const ahead = newest.filter((r) => r.by === by)
    .flatMap((r) => r.dates.filter((d) => isIsoDay(d) && d >= night).map((date) => ({ date, from: r.from })))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.from < b.from ? -1 : 1));
  if (ahead.length > 0) return known(ahead[0].date, day, [ahead[0].from], { readBy: by });
  const covered = sessionAheadOf(day, EARNINGS_AHEAD_SESSIONS).date;
  return notKnown(covered !== null && covered > night ? 'none_listed' : 'not_kept_yet');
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
  const setOn = planSetOn(plan);
  const held = (value, readable = hasText(value)) => (setOn > night ? notKnown('changed_after_the_night') : readable ? known(value, setOn, from) : notKnown('not_on_the_plan'));
  const healthOn = plan.health?.at ? dayOf(plan.health.at) : setOn;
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
  };
}

// ── the sheet ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The empty slots of one part. */
const slotsOf = (part) => allNotKnown(`${part}.later`, Object.keys(EMPTY_SLOTS).filter((p) => p.startsWith(`${part}.later.`)), 'not_built_yet');

const NO_WAKES = Object.freeze({ nightState: null, unreadable: 0, mine: Object.freeze([]) });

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
 * @param {object} [d.wakes]      what the wake job holds for that plan: `{ nightState, unreadable, mine: [{ id, wake }] }`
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
  const nightRisk = riskFacts?.session === night && riskFacts.symbol === symbol ? riskFacts : null;
  const sheet = {
    version: FACT_SHEET_VERSION,
    symbol,
    night,
    read: {
      stock: {
        prices: PRICES_SCHEMA_VERSION,
        list: { version: listRecord().version, nightVersion: nights.get(night).list?.version ?? null },
        notTrusted: NOT_TRUSTED_VERSION,
        // its `computedAt` is left out: it is a time after the night (rule 3)
        riskFacts: nightRisk === null ? null : Object.fromEntries(['schemaVersion', 'reconstruction', 'complete', 'short', 'windows', 'cutoffs'].map((k) => [k, nightRisk[k] ?? null])),
      },
      plan: plan === null ? null : { schema: plan.schema ?? null, wakeRule: PLAN_WAKE_RULE_VERSION },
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
    plan: plan === null ? null : { ...planPartOf({ ...at, plan, wakes }), later: slotsOf('plan') },
  };
  const paths = factsOf(sheet).map(([p]) => p);
  const marked = Object.keys(FACT_READERS).filter((p) => plan !== null || !p.startsWith('plan.')).sort();
  if (paths.join() !== marked.join()) throw new Error('factSheet: the sheet\'s facts are not the facts that are marked');
  return { ok: true, sheet: canonicalOf(sheet) };
}
