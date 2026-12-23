// api/_utils/setupScan/run.js
//
// Beta task 5.2, session 3 — ONE RUN OF THE NIGHTLY JOB: which nights, in what order, and what is written when. It takes
// the store's bound functions (store.js storeOf), never a database, and its clock and its log are handed in. NO RULE ABOUT
// SETUPS IS HERE: every decision about a night is its family's plan (night.js planNight), handed what is held; this file
// writes what was planned.
//
// EACH FAMILY IS ITS OWN SERIES (families.js). A run starts at the oldest unfinished night at or after the family's floor
// and goes forward night by night while its time lasts. A night is only tried once the one before it is finished.
//
// THE ORDER OF THE READS MATTERS. The nights' documents are read first and the bars, splits and facts after them. The
// nightly prices write a night's bars before they call it complete, so a night read as complete has its bars in whatever is
// read next; the other way round, a bar that was only late could be frozen as a gap.
//   once a run    the nights from the oldest one's first bar to the latest session; each family's held cases; the bars of
//                 every listed stock, of every other stock with something unfinished, and of every fund a case needs. The
//                 bars are read only when a night does not wait
//   each night    its stored facts, and its rows already held
//
// A NIGHT IS PLANNED AND WRITTEN IN PARTS, 200 stocks at a time, and the clock is looked at between them. The plan is one
// block that nothing can stop, and a whole night's can take minutes on a slow machine (nearly all of it the market calendar
// making date formatters, session 1's F-1): planned whole, a night too long for one run would be begun again every
// morning and never kept. The plan decides each stock by itself, so the parts together are the whole night's plan, the
// same rows and cases (run.test.js); each part is handed what is held for its own stocks.
//
// A NIGHT IS FINISHED LAST (ruling 3): of each part the rows, then the cases, the fill checks and the endings, in batches;
// after the last part, in one transaction, the night's summary and the series' last finished night. A run that stops
// anywhere before that leaves a night the next run plans again from what is held, so only what is missing is written.
//
// A SECOND WRITE IS REFUSED, NEVER AN OVERWRITE (ruling 2). It means another run wrote since this one read. The refusals are
// counted, what is held is read again and the night planned once more from that, so a case rests on the row that is
// stored. Refused again, the night is left for the next run.
//
// A NIGHT THAT WAITS writes no row and no case, and nothing later is tried (ruling 6). The job never skips a night.
//
// THE FAMILIES FAIL APART (session 5, rule 9). What is read of one family alone, its series at the start of the run and its
// held rows and cases, is read for that family alone: when that read fails, the family is answered `failed` with the step
// (`read state`, `read held`), its error line is written, nothing of it is written, and the other families' nights are
// still written in the same run. A failure inside a family's own nights was already its own (below). What every family
// reads together is not a family's. The nights' documents are read once for all, after each family's series and before
// any family's night: a failure there still stops the run, and nothing is written. The bars are read once, by the first
// night that comes to read them: a failure there fails that family at the step `read`, and so each family after it whose
// night comes to read them too, none of them reading again. A family that comes to no such read, because its
// night waits or the run's time leaves it no night, is answered as ever (`waiting`, `out_of_time`).

import { sessionAfter } from '../practiceField/windows.js';
import { stateOf } from './case.js';
import { ANSWERS } from './constants.js';
import { FAMILIES } from './families.js';
import { SERIES_SCHEMA_VERSION, STUCK_MORNINGS, reconstructionOf, waitingAfter } from './series.js';
import { sectorFundOf, sessionsBack } from './source.js';
import { summaryOf, waitingSummaryOf, waitsOf } from './summary.js';

/** The run's own time, from the handler's start: it stops cleanly well before the platform's 300 seconds. */
export const RUN_BUDGET_MS = 250_000;
/** A night after the run's first starts only with this much of it left, or longer when a night of this run took longer. */
export const NIGHT_RESERVE_MS = 90_000;
/** Documents written at once. The deadline is looked at between batches. */
export const WRITE_BATCH = 200;
/** Stocks planned at once. The deadline is looked at between parts. */
export const STOCKS_AT_ONCE = 200;
/** How much longer than the run's longest night so far the next one is given. */
const NIGHT_MARGIN = 1.25;

const DAY_MS = 86_400_000;
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** An error as it may be told: its name, and a numeric code. Never its message. */
export function failureOf(err) {
  return { name: String(err?.name ?? 'Error').slice(0, 40), code: Number.isInteger(err?.code) ? err.code : null };
}

/** The kinds of planned writes in the order they are made, the store's function for each, and how what is held changes. */
const PHASES = Object.freeze([
  ['rows', 'createRows', (held, r) => held.rows.set(r.id, r)],
  ['cases', 'createCases', (held, c) => held.cases.set(c.id, c)],
  ['fillChecks', 'addFillChecks', (held, { id, ...fields }) => held.cases.set(id, { ...held.cases.get(id), ...fields })],
  ['endings', 'addEndings', (held, { id, ...fields }) => held.cases.set(id, { ...held.cases.get(id), ...fields })],
]);

/** The held cases still to be followed, now or later. */
const unfinishedOf = (held) => [...held.cases.values()].filter((c) => ['awaiting_fill_check', 'open'].includes(stateOf(c)));
/** The stocks with something of the night, or a case, still unfinished: they are handed in whether or not they are listed. */
const symbolsToFinish = (held) => new Set([
  ...unfinishedOf(held).map((c) => c.symbol),
  ...[...held.rows.values()].filter((r) => r.answer === ANSWERS.setup && !held.cases.has(r.id)).map((r) => r.symbol),
]);

/** The nights a series still has to do, oldest first, through `target`; null when the calendar does not name the next one. */
function nightsToDo(family, state, target) {
  const nights = [];
  let night = state?.lastFinished ? sessionAfter(state.lastFinished, 1) : family.firstNight;
  while (night !== null && night <= target) {
    nights.push(night);
    night = sessionAfter(night, 1);
  }
  return night === null && nights.length === 0 ? null : nights;
}

/** The part of what is held that is of the stocks `has` admits. */
const heldOf = (held, has) => ({ rows: new Map([...held.rows].filter(([, r]) => has(r.symbol))), cases: new Map([...held.cases].filter(([, c]) => has(c.symbol))) });

/** Write a part's plan, batch by batch, keeping `held` as it now is. */
async function writePlan({ store, clockMs, deadlineMs }, plan, held, alreadyHeld) {
  for (const [kind, method, keep] of PHASES) {
    let refusals = 0;
    for (let i = 0; i < plan[kind].length; i += WRITE_BATCH) {
      if (clockMs() >= deadlineMs) return 'out_of_time';
      const part = plan[kind].slice(i, i + WRITE_BATCH);
      const refused = new Set((await store[method](part)).refused);
      for (const x of part) if (!refused.has(x.id)) keep(held, x);
      refusals += refused.size;
    }
    alreadyHeld[kind] += refusals;
    if (refusals > 0) return 'refused';
  }
  return 'written';
}

/**
 * One night of one series: planned, written and finished, or why not.
 * @returns {Promise<{ status: string, at?: string, waits?: object, summary?: object, state?: object, tookMs?: number }>}
 */
async function oneNight(run, { family: f, night, lastFinished, held, inputs }) {
  const { store, now, clockMs, deadlineMs, listed, stocksAtOnce } = run;
  if (!f.calendarReaches(night)) return { status: 'calendar_missing' };
  const planOf = (at, stocks, theirs, funds) => f.plan({ session: night, lastFinished, stocks, factsSource: 'stored', nights: inputs.nights, held: theirs, outcomes: f.outcomes, computedAt: at, reconstruction: reconstructionOf(night, at), funds });
  // with no stock handed in, the plan says only whether the night waits: nothing more is read for one that does
  run.step = 'wait';
  const waits = waitsOf(planOf(now().toISOString(), [], held, null), inputs.nights);
  if (waits) return { status: 'waiting', waits, at: now().toISOString() };

  run.step = 'read';
  const took = { readMs: 0, planMs: 0, writeMs: 0 };
  const timed = async (kind, work) => {
    const from = clockMs();
    const out = await work();
    took[kind] += clockMs() - from;
    return out;
  };
  const histories = await timed('readMs', inputs.histories);
  const began = clockMs(); // the bars are read once a run: a later night of it is no longer for them
  const facts = await timed('readMs', () => store.readFacts(night, store.stocks, f.facts));
  const plannedAt = now().toISOString(); // the one time all of the night's rows and cases of this run carry
  const alreadyHeld = { rows: 0, cases: 0, fillChecks: 0, endings: 0 };
  const added = { fillChecks: [], endings: [] }; // over both passes: what the first one added, the second no longer plans
  for (const last of [false, true]) {
    const offList = [...symbolsToFinish(held)].filter((s) => !listed.has(s) && histories.has(s)).sort();
    const handed = [...store.stocks, ...offList];
    const plan = { refused: [], notHanded: [], ...added };
    let wrote = 'written';
    for (let i = 0; i < handed.length && wrote === 'written'; i += stocksAtOnce) {
      if (clockMs() >= deadlineMs) return { status: 'out_of_time' };
      run.step = 'plan';
      const part = handed.slice(i, i + stocksAtOnce);
      const own = new Set(part);
      const stocks = part.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: facts.get(symbol) ?? null }));
      const planned = await timed('planMs', () => planOf(plannedAt, stocks, heldOf(held, (s) => own.has(s)), histories));
      for (const kind of Object.keys(plan)) plan[kind].push(...planned[kind]);
      run.step = 'write';
      wrote = await timed('writeMs', () => writePlan(run, planned, held, alreadyHeld));
    }
    if (wrote === 'out_of_time') return { status: 'out_of_time' };
    if (wrote === 'refused') {
      if (last) break;
      run.step = 'read';
      held.rows = await timed('readMs', () => store.readHeldRows(f.family, night));
      held.cases = await timed('readMs', () => store.readHeldCases(f.family, f.casesFrom(night)));
      continue;
    }
    // what is held for a stock that was not handed in: the plan names what is unfinished of it, and there is none to write
    const all = new Set(handed);
    plan.notHanded.push(...planOf(plannedAt, [], heldOf(held, (s) => !all.has(s)), histories).notHanded);
    run.step = 'finish';
    const at = now().toISOString();
    const versions = f.versions();
    const summary = summaryOf({ family: f.family, night, versions, at, held, plan, listed, alreadyHeld, took });
    const state = { schemaVersion: SERIES_SCHEMA_VERSION, family: f.family, floor: f.firstNight, lastFinished: night, lastFinishedAt: at, waiting: null, versions, updatedAt: at };
    if (!(await store.finishNight({ family: f.family, night, previous: lastFinished, state, summary }))) return { status: 'finished_by_another' };
    return { status: 'finished', summary, state, tookMs: clockMs() - began };
  }
  return { status: 'refused_twice' };
}

/** What a finished night holds that a person should look at: a case refused, or one whose stock was not handed in. */
function reportNight(report, { family, night, refusedByReason, notHanded }) {
  if (Object.keys(refusedByReason).length > 0) report('refused', { family, night, byReason: refusedByReason });
  if (notHanded > 0) report('not handed', { family, night, count: notHanded });
}

/** One series, night by night, until there is none left, one waits, or the time is up. */
async function runSeries(run, { family: f, state: stored, nights, held }, inputs) {
  const { store, clockMs, deadlineMs, report } = run;
  let state = stored;
  const finished = [];
  /** The night is left for the next run. A person should know when no time was left for even one night of this series: it may be so every morning. */
  const left = (night, status) => {
    if (status === 'refused_twice' || (status === 'out_of_time' && finished.length === 0)) report('night left unfinished', { family: f.family, night, why: status });
    return { status, finished, next: night };
  };
  for (const night of nights) {
    run.night = night;
    if (run.nightsTried > 0 && deadlineMs - clockMs() < Math.max(NIGHT_RESERVE_MS, NIGHT_MARGIN * run.longestMs)) return left(night, 'out_of_time');
    const first = night === nights[0];
    run.step = 'read';
    if (!first) held.rows = await store.readHeldRows(f.family, night);
    run.nightsTried += 1;
    const lastFinished = state?.lastFinished ?? null;
    const r = await oneNight(run, { family: f, night, lastFinished, held, inputs });
    if (r.status === 'waiting') {
      const waiting = waitingAfter(state?.waiting ?? null, { night, at: r.at });
      const versions = f.versions();
      const next = { schemaVersion: SERIES_SCHEMA_VERSION, family: f.family, floor: f.firstNight, lastFinished, lastFinishedAt: state?.lastFinishedAt ?? null, waiting, versions: state?.versions ?? versions, updatedAt: r.at };
      run.step = 'note waiting';
      const noted = await store.noteWaiting({ family: f.family, night, previous: lastFinished, state: next, summary: waitingSummaryOf({ family: f.family, night, versions, at: r.at, waits: r.waits, waiting }) });
      if (!noted) return { status: 'finished_by_another', finished, next: night };
      const what = { nightsNotComplete: r.waits.nightsNotComplete.length, splitAnswersMissing: r.waits.splitAnswersMissing.length, facts: r.waits.facts };
      if (waiting.mornings >= STUCK_MORNINGS) report('stuck', { family: f.family, night, since: waiting.since, mornings: waiting.mornings, ...what });
      return { status: 'waiting', finished, next: night, mornings: waiting.mornings, waitingFor: what };
    }
    if (r.status !== 'finished') return left(night, r.status);
    state = r.state;
    run.longestMs = Math.max(run.longestMs, r.tookMs);
    finished.push(night);
    reportNight(report, r.summary);
  }
  return { status: 'up_to_date', finished, next: null };
}

/**
 * What the run's nights are planned from, read once (see the header for the order). A family whose own held rows or cases
 * cannot be read is marked failed here (`failure`) and is no longer read for: the others go on.
 */
async function inputsOf({ store, target }, due) {
  const from = due.map((d) => d.family.barsFrom(d.nights[0])).sort()[0];
  const sessions = sessionsBack(target, daysBetween(from, target) + 1).filter((d) => d >= from);
  const nights = await store.readNights(sessions);
  for (const d of due) {
    try {
      d.held = { rows: await store.readHeldRows(d.family.family, d.nights[0]), cases: await store.readHeldCases(d.family.family, d.family.casesFrom(d.nights[0])) };
    } catch (err) {
      d.failure = { night: d.nights[0], step: 'read held', ...failureOf(err) };
    }
  }
  let read = null;
  const histories = () => {
    const symbols = new Set([...store.stocks, ...store.sectorFunds]);
    for (const { held, failure } of due) {
      if (failure) continue;
      for (const s of symbolsToFinish(held)) symbols.add(s);
      for (const c of unfinishedOf(held)) if (c.sectorFund) symbols.add(c.sectorFund);
    }
    read ??= store.readHistories([...symbols], sessions, from);
    return read;
  };
  return { nights, histories };
}

/** A family's answer that a person must look at: the run is then not ok, and the job answers 500. */
const NOT_OK = Object.freeze(['failed', 'calendar_missing']);

/**
 * One run over every family.
 * @param {object} a
 * @param {object} a.store store.js storeOf(db)
 * @param {() => Date} a.now
 * @param {() => number} a.clockMs
 * @param {number} a.handlerStartMs when the handler began, on clockMs's clock
 * @param {(line: string, detail: object) => void} a.report an error line as it happens: counts, names and dates only
 * @param {readonly object[]} [a.families]
 * @param {number} [a.budgetMs]
 * @param {number} [a.stocksAtOnce]
 * @returns {Promise<{ ok: boolean, target: string|null, families: object[], tookMs: number }>} counts and dates only
 */
export async function runSetupScan({ store, now, clockMs, handlerStartMs, report, families = FAMILIES, budgetMs = RUN_BUDGET_MS, stocksAtOnce = STOCKS_AT_ONCE }) {
  const answer = (target, list) => ({ ok: list.every((x) => !NOT_OK.includes(x.status)), target, families: list, tookMs: clockMs() - handlerStartMs });
  const latest = store.latestNight(now());
  if (!latest.ok) return answer(null, families.map((f) => ({ family: f.family, status: 'calendar_missing', finished: [], next: null })));
  const run = { store, now, clockMs, report, deadlineMs: handlerStartMs + budgetMs, target: latest.session, listed: new Set(store.stocks), stocksAtOnce, nightsTried: 0, longestMs: 0, step: 'read', night: null };
  const series = [];
  for (const family of families) {
    try {
      const state = await store.readState(family.family);
      series.push({ family, state, nights: nightsToDo(family, state, run.target), held: null, failure: null });
    } catch (err) {
      series.push({ family, state: null, nights: [], held: null, failure: { night: null, step: 'read state', ...failureOf(err) } });
    }
  }
  const due = series.filter((s) => s.nights?.length > 0);
  const inputs = due.length > 0 ? await inputsOf(run, due) : null;
  const out = [];
  for (const s of series) {
    const name = s.family.family;
    if (s.failure) {
      report('night failed', { family: name, ...s.failure });
      out.push({ family: name, status: 'failed', ...s.failure });
      continue;
    }
    if (s.nights === null) { out.push({ family: name, status: 'calendar_missing', finished: [], next: null }); continue; }
    try {
      out.push({ family: name, ...(await runSeries(run, s, inputs)) });
    } catch (err) {
      const failure = { night: run.night, step: run.step, ...failureOf(err) };
      report('night failed', { family: name, ...failure });
      out.push({ family: name, status: 'failed', ...failure });
    }
  }
  return answer(run.target, out);
}
