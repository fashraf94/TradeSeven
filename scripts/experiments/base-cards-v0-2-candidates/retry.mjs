// scripts/experiments/base-cards-v0-2-candidates/retry.mjs
//
// THE ONE RETRY. The founder's ruling on Q-1 (5 Dec 2026): "re-ask once". The run's five failed requests, the 5-minute
// series of XLK, XLV, XLF and XLE and the calendar window w01-2026-01-02, are asked once more. Nothing in §2 or §5
// changes.
//
// They are asked into a COPY of the run's folder; the first attempt's folder (run-20261205) is the record and is never
// written. The requests go through the frozen fetchers, called unchanged (fetch.mjs fetchFiveMinute, calendar.mjs
// fetchCalendar), into the copy's `retry/` folder, which keeps their own counters; each answered series or window is
// then moved into the copy's own folders.
//
// In the copy's counters each retry takes its place BEFORE it is made: a new entry naming the entry it retries
// (`retryOf`), so the counts and the caps include it. Every guard runs before the first entry is written, so a refused
// start spends nothing: the run window, no session's hours, no other experiment's lock, the key, each named request a
// failed entry never retried, and the caps. A retry entry whose request was never sent reads `not_sent`; it still
// counts as the one retry.
//
// After the retry, the counts are re-run from the copy (run.mjs --run <copy>). Every series and window is then in the
// counters, so the re-run makes no request.
//
//   node scripts/experiments/base-cards-v0-2-candidates/retry.mjs --run <copy of run-20261205>

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeVerbGrep, parseEnv, MAIN_ENV } from '../directions-paper-test/lib.mjs';
import { runWindowOpen } from '../observation-first-paper-test/runtime.mjs';
import { insideMarketHours } from '../observation-first-paper-test/bars.mjs';
import { fetchFiveMinute, INTRADAY_CAP } from '../base-cards-first-measurement/fetch.mjs';
import { windowBarStart, firstWindowPrice } from '../base-cards-first-measurement/prices.mjs';
import { fetchCalendar, CAP_CALENDAR } from './calendar.mjs';
import { stretchOf, nextOf, cutCandles, calendarWindows } from './stretch.mjs';
import { otherLocks, intradayFailedEntry } from './run.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const OUTPUT = path.join(PROJECT_ROOT, 'scripts', 'output', 'base-cards-v0-2-candidates');

/** The first attempt's folder: the record, never written. */
export const FIRST_ATTEMPT = 'run-20261205';
/** The founder's ruling: these five, once. */
export const RULED = Object.freeze({ intraday: Object.freeze(['XLK', 'XLV', 'XLF', 'XLE']), calendar: Object.freeze(['w01-2026-01-02']) });

/** A calendar entry failed when its outcome says so; an answer with no rows is an answer. */
export const calendarFailedEntry = (e) => String(e.outcome).startsWith('failed:');

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, v) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(v, null, 1)}\n`); };

/**
 * The entries a retry re-asks, one per name, from a counter's log. Throws (and nothing is spent) unless each name was
 * asked exactly once before, that request failed by `failed`, and no entry retries it yet.
 */
export function retryPlan(log, names, key, failed) {
  return names.map((name) => {
    const asked = log.filter((e) => e[key] === name);
    if (asked.length === 0) throw new Error(`${name} was never asked: nothing is retried`);
    if (asked.some((e) => e.retryOf !== undefined)) throw new Error(`${name} was already retried: once only`);
    if (asked.length !== 1) throw new Error(`${name} has ${asked.length} entries: nothing is retried`);
    if (!failed(asked[0])) throw new Error(`${name} answered the first time (${asked[0].outcome}): nothing is retried`);
    return asked[0];
  });
}

/** Write the retries' places into the counter before any request: one entry each, `made` counted. */
function takePlaces(counterFile, counter, firsts, key, extra, now) {
  const at = new Date(now()).toISOString();
  const entries = firsts.map((f) => {
    counter.made += 1;
    const e = { n: counter.made, [key]: f[key], retryOf: f.n, ...extra(f), requestedAt: at, outcome: 'in_flight' };
    counter.log.push(e);
    return e;
  });
  writeJson(counterFile, counter);
  return entries;
}

/** Copy each scratch outcome into its entry; an entry the scratch counter never sent reads `not_sent`. */
function settle(entries, scratchLog, key, why) {
  for (const e of entries) {
    const s = (scratchLog || []).find((x) => x[key] === e[key]);
    if (s && s.outcome !== 'in_flight') { e.requestedAt = s.requestedAt; e.outcome = s.outcome; } else e.outcome = `not_sent${why ? `:${why}` : ''}`;
  }
}

/** Move a scratch file into the copy's own folder; never over an existing file. */
function moveIn(from, to) {
  if (!existsSync(from)) return false;
  if (existsSync(to)) throw new Error(`${to} already exists: nothing is moved`);
  mkdirSync(path.dirname(to), { recursive: true });
  renameSync(from, to);
  return true;
}

/**
 * Re-ask the named 5-minute series once. `from`/`to` must match the copy's counter (the nights' first and last next
 * sessions, as run.mjs passes them). Returns the retry entries, settled.
 */
export async function retryIntraday({ runDir, symbols, hoursBack, from, to, request, now = () => Date.now(), cap = INTRADAY_CAP }) {
  const counterFile = path.join(runDir, 'intraday', 'requests.json');
  const counter = readJson(counterFile);
  if (counter.from !== from || counter.to !== to) throw new Error(`the counter is for ${counter.from}..${counter.to}, this retry asks ${from}..${to}`);
  const firsts = retryPlan(counter.log, symbols, 'symbol', intradayFailedEntry);
  if (counter.made + firsts.length > cap) throw new Error(`the retry needs ${counter.made + firsts.length} requests, above the cap of ${cap}`);
  if (insideMarketHours(now())) throw new Error("inside a trading session's hours: nothing is retried");
  const scratch = path.join(runDir, 'retry');
  if (existsSync(path.join(scratch, 'intraday'))) throw new Error(`${scratch} already holds a 5-minute retry: once only`);
  const entries = takePlaces(counterFile, counter, firsts, 'symbol', () => ({ hoursBack }), now);
  let why = '';
  try {
    await fetchFiveMinute({ symbols: firsts.map((f) => f.symbol), from, to, hoursBack, runDir: scratch, request, now });
  } catch (err) {
    why = String(err?.message || 'error').slice(0, 60);
  }
  const scratchCounter = path.join(scratch, 'intraday', 'requests.json');
  settle(entries, existsSync(scratchCounter) ? readJson(scratchCounter).log : [], 'symbol', why);
  for (const e of entries) moveIn(path.join(scratch, 'intraday', 'bars', `${e.symbol}.json`), path.join(runDir, 'intraday', 'bars', `${e.symbol}.json`));
  writeJson(counterFile, counter);
  return entries;
}

/** Re-ask the named calendar windows once. `plan` is the run's windows (stretch.mjs calendarWindows). */
export async function retryCalendar({ runDir, labels, plan, apiKey, request, now = () => Date.now(), open = () => true, cap = CAP_CALENDAR }) {
  const counterFile = path.join(runDir, 'calendar-requests.json');
  const counter = readJson(counterFile);
  const firsts = retryPlan(counter.log, labels, 'label', calendarFailedEntry);
  const windows = firsts.map((f) => {
    const w = plan.find((p) => p.label === f.label);
    if (!w || w.from !== f.from || w.to !== f.to) throw new Error(`${f.label} is not the run's window ${f.from}..${f.to}: nothing is retried`);
    return w;
  });
  if (counter.made + firsts.length > cap) throw new Error(`the retry needs ${counter.made + firsts.length} requests, above the cap of ${cap}`);
  if (insideMarketHours(now())) throw new Error("inside a trading session's hours: nothing is retried");
  if (!open()) throw new Error('outside the run window: nothing is retried');
  const scratch = path.join(runDir, 'retry');
  if (existsSync(path.join(scratch, 'calendar-requests.json'))) throw new Error(`${scratch} already holds a calendar retry: once only`);
  const entries = takePlaces(counterFile, counter, firsts, 'label', (f) => ({ from: f.from, to: f.to }), now);
  let why = '';
  try {
    await fetchCalendar({ plan: windows, dir: scratch, apiKey, request, now, open });
  } catch (err) {
    why = String(err?.message || 'error').slice(0, 60);
  }
  const scratchCounter = path.join(scratch, 'calendar-requests.json');
  settle(entries, existsSync(scratchCounter) ? readJson(scratchCounter).log : [], 'label', why);
  for (const e of entries) moveIn(path.join(scratch, 'calendar', `${e.label}.json`), path.join(runDir, 'calendar', `${e.label}.json`));
  writeJson(counterFile, counter);
  return entries;
}

/** Does a 5-minute series reach the 10:00 bar of `session` (the stretch's first entry session), cut at the edge? */
export function reachesFirstEntry(payload, session, edge) {
  return firstWindowPrice(cutCandles(payload, edge) || [], session) !== null;
}

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  if (!argv.includes('--run')) die('name the copy: --run <folder>');
  const runName = argv[argv.indexOf('--run') + 1];
  if (!runName || runName === FIRST_ATTEMPT || runName.includes('/') || runName.includes('\\')) die(`the retry writes only a copy of ${FIRST_ATTEMPT}, named by its folder`);
  const runDir = path.join(OUTPUT, runName);
  if (!existsSync(path.join(runDir, 'probes.json'))) die(`${runDir} is not a copy of a run`);
  // Every guard before the first entry is written.
  if (!runWindowOpen()) die('outside the run window: a trading day from 5:05 pm Central, or a day the market is closed');
  if (insideMarketHours(Date.now())) die("inside a trading session's hours");
  const locks = otherLocks(runDir);
  if (locks.length > 0) die(`another experiment's fetch holds a lock:\n  ${locks.join('\n  ')}`);
  const env = parseEnv(MAIN_ENV);
  if (!env.EODHD_API_KEY) die('the EODHD key is missing');
  process.env.EODHD_API_KEY = env.EODHD_API_KEY;
  const log = [];
  const say = (line) => { console.log(line); log.push(line); };
  say(`retry into ${runName} (the founder's ruling of 5 Dec 2026: re-ask once); env EODHD_API_KEY: present (value not printed)`);
  const stretch = stretchOf();
  const next = nextOf(stretch.nights);
  const first = next[stretch.first];
  const windows = calendarWindows(stretch.first, stretch.edge);
  // Both plans are checked before either is asked.
  const iCounter = readJson(path.join(runDir, 'intraday', 'requests.json'));
  const cCounter = readJson(path.join(runDir, 'calendar-requests.json'));
  retryPlan(iCounter.log, RULED.intraday, 'symbol', intradayFailedEntry);
  retryPlan(cCounter.log, RULED.calendar, 'label', calendarFailedEntry);
  if (iCounter.made + RULED.intraday.length > INTRADAY_CAP || cCounter.made + RULED.calendar.length > CAP_CALENDAR) die('the retry is over a cap');
  const probeStart = windowBarStart(first, 'open30');
  const hoursBack = Math.ceil((Date.now() - (probeStart - 2 * 86_400_000)) / 3_600_000); // run.mjs's own formula
  say(`5-minute: ${RULED.intraday.join(', ')} (hoursBack ${hoursBack}); calendar: ${RULED.calendar.join(', ')}; made before: 5-minute ${iCounter.made}, calendar ${cCounter.made}`);

  const i = await retryIntraday({ runDir, symbols: [...RULED.intraday], hoursBack, from: first, to: stretch.edge });
  for (const e of i) {
    const f = path.join(runDir, 'intraday', 'bars', `${e.symbol}.json`);
    const payload = existsSync(f) ? readJson(f).payload : null;
    const rows = Array.isArray(payload) ? payload.length : null;
    const reach = payload ? reachesFirstEntry(payload, first, stretch.edge) : false;
    say(`  ${e.symbol}: n ${e.n} (retries n ${e.retryOf}) ${e.outcome}; bars on disk ${rows ?? 'none'}${payload ? `, first ${payload[0]?.datetime}; the ${first} 10:00 bar: ${reach ? 'PASS' : 'MISSING'}` : ''}`);
  }
  const c = await retryCalendar({ runDir, labels: [...RULED.calendar], plan: windows, apiKey: env.EODHD_API_KEY, open: () => runWindowOpen() });
  for (const e of c) say(`  ${e.label}: n ${e.n} (retries n ${e.retryOf}) ${e.outcome}`);
  const iAfter = readJson(path.join(runDir, 'intraday', 'requests.json')).made;
  const cAfter = readJson(path.join(runDir, 'calendar-requests.json')).made;
  say(`made after: 5-minute ${iAfter} of ${INTRADAY_CAP}, calendar ${cAfter} of ${CAP_CALENDAR}. Next: node scripts/experiments/base-cards-v0-2-candidates/run.mjs --run ${runName}`);
  writeFileSync(path.join(runDir, 'retry.log'), `${log.join('\n')}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
