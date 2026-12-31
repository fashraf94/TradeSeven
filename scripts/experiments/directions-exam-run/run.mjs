// scripts/experiments/directions-exam-run/run.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE RUN: every sitting of the pack, run 1 of every case before run 2 of any, each on a
// fresh in-memory store through the route's own handler, behind one dollar cap.
//
// WHAT IT TOUCHES. Two hosts in a real run (the model's and the search's), none in a dry run; the run's folder OUTSIDE
// the repository. No live database, no request to the live site, no market vendor.
//
// A REAL RUN starts only with the founder's own typed "go", prints its cap first, takes the runs' folder's lock, and keeps
// its ledger in its folder from the first moment. The folder, the lock and the count of what earlier runs spent are the
// offered directions' (runtime.mjs, imported unchanged) on THIS EXAM'S OWN runs' folder: neither harness counts the
// other's spend.
//
// ONCE. Each case is sat as many times as its `runs` says. A real run writes each sitting on its ledger as it starts it,
// and reads the earlier real runs' ledgers: a sitting one of them started is not started again, however it ended. (One
// the cap or a halt stopped before its first call was sent is taken off again: it was not sat.) Since no sitting is made
// again, the pages are written after every sitting: a run that is killed leaves them for what it had sat.
// WHAT THAT AND THE CAP REST ON: nobody deleting, moving or editing a run's folder.
//
// WHAT THE SCREEN SHOWS. This harness's own lines only, ids and counts. What the app prints while it runs goes to the
// run's log file. Any key's value and the pack's sentences are taken out of both, and of the counts page. The exam
// owner's print keeps every line as written (any key's value apart).

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'node:util';
import { LEDGER_FILE, earlierSpendOf, outDirOf, scrubKeys, takeRunLock, underTheRunsFolder } from '../offered-directions-run/runtime.mjs';
import { sitCase } from './drive.mjs';
import { factsOf, totalsOf } from './facts.mjs';
import { RUNS_PARENT, marketReaderOf, mayStartAt, nyDayOf } from './market.mjs';
import { noteMarketRead } from './mocks.mjs';
import { sentenceScrubberOf, sittingsOf } from './pack.mjs';
import { countsPageOf, ownerPrintOf } from './print.mjs';
import { ALLOWED_HOSTS, CAP_USD, haltOn, installFetchGuard, makeLedger, resetRun, seam } from './seams.mjs';

/** The run's one made-up player. No real account: the stand-ins admit this id and no other. */
export const RUN_PLAYER = 'directions-exam-player-01';
export const RUN_AGENT_ID = 'directions-exam-agent-01';
export const RUN_AGENT_DOC = Object.freeze({ ownerId: RUN_PLAYER, name: 'Atlas', archetype: 'contrarian', loadouts: Object.freeze({ baggerbomb: Object.freeze({ archetype: 'momentum_chaser', book: null }) }) });
/** The documents every sitting's fresh store starts with: the made-up player's agent, and the game list's names. */
export const seedDocsOf = (gameCompanyNames) => ({
  [`agents/${RUN_AGENT_ID}`]: JSON.parse(JSON.stringify(RUN_AGENT_DOC)),
  ...Object.fromEntries(Object.entries(gameCompanyNames).map(([s, name]) => [`peerRankings/${s}`, { ticker: s, name }])),
});

export const COUNTS_FILE = 'counts.md';
export const OWNER_FILE = 'for-exam-owner.md';
export const LOG_FILE = 'app-log.txt';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const wrong = (why) => new Error(`directions exam: ${why}`);
/** A shared helper's refusal in this harness's own words (the helpers name the offered run's setting). */
const reworded = (work) => {
  try {
    return work();
  } catch (err) {
    throw new Error(String(err?.message ?? err).replace(/offered run/g, 'directions exam').replace(/OD_OUT/g, 'D3_OUT'));
  }
};
export const examFolderOf = ({ name, parent, repoRoot = REPO_ROOT }) => reworded(() => outDirOf({ name, parent, repoRoot }));

/** The cap in force: the exam's own, or a lower one. A higher one is refused. */
export function capOf(asked) {
  if (asked === undefined || asked === null || asked === '') return CAP_USD;
  const n = Number(asked);
  if (!Number.isFinite(n) || n <= 0) throw wrong('D3_CAP_USD must be a dollar figure above 0');
  if (n > CAP_USD) throw wrong(`the cap may be lowered, never raised above $${CAP_USD}`);
  return n;
}
export const capLineOf = (capUsd, mode) => `[directions exam] THE CAP: $${capUsd.toFixed(2)}, over every real run of the leave-out-1 check together. ${mode === 'real' ? 'A real run: before every send, what was spent, what is set aside for every open call and the most the next call can cost are checked against it.' : 'A dry run: no request leaves this machine and no money is spent.'}`;

/**
 * What a run was asked for, from its settings. A real run that does not carry the founder's go is refused here, before
 * the pack is opened, before the env file is read and before the app is loaded. Only the exact word counts.
 */
export function askedOf(env) {
  const mode = env.D3_MODE ?? 'dry';
  if (mode !== 'dry' && mode !== 'real') throw wrong('D3_MODE must be dry or real');
  const capUsd = capOf(env.D3_CAP_USD);
  const founderSaidGo = env.D3_FOUNDER_SAID_GO === 'yes';
  if (mode === 'real' && !founderSaidGo) throw wrong('a real run needs the founder\'s own typed "go" (set D3_FOUNDER_SAID_GO=yes only after it)');
  if (mode === 'real' && !env.D3_PACK) throw wrong('a real run needs D3_PACK, the whole path of the sealed pack');
  return { mode, capUsd, founderSaidGo: mode === 'real' && founderSaidGo, packFile: env.D3_PACK || null };
}

/** The sittings the earlier real runs under `parent` started, from their ledgers: "F3 1" and so on. */
export function satBefore(parent, runs) {
  const sat = new Set();
  for (const r of runs.filter((x) => x.mode === 'real')) {
    const ledger = JSON.parse(readFileSync(path.join(parent, r.name, LEDGER_FILE), 'utf8'));
    if (!Array.isArray(ledger.sat)) throw wrong(`the ledger of the real run "${r.name}" does not say what it sat, so a case could be sat twice; nothing was sent`);
    for (const s of ledger.sat) sat.add(`${s.id} ${s.run}`);
  }
  return sat;
}

const CONSOLE = Object.freeze(['log', 'info', 'warn', 'error', 'debug']);
/** While a run is under way, what the process prints goes to `write` and not to the screen. Returns the undo. */
export function divertConsole(write, out = console) {
  const originals = CONSOLE.map((method) => [method, out[method]]);
  for (const [method] of originals) out[method] = (...args) => { write(format(...args)); };
  return () => { for (const [method, original] of originals) out[method] = original; };
}

/** Write a file, trying a few times: another program (a virus scan) can hold it for a moment. */
function writeSurely(file, text) {
  for (let i = 0; ; i += 1) {
    try {
      writeFileSync(file, text);
      return;
    } catch (err) {
      if (i >= 5) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (i + 1));
    }
  }
}

/**
 * @param {object} deps
 *   drive      what drive.mjs needs of the app (its sitCase)
 *   tools      what facts.mjs needs of the app (its factsOf), `wording` left out
 *   prices     the app's own price table
 *   versions   { read, area, form }: the app's words versions
 *   wording    wording.mjs wordingStateOf's answer
 * @param {object} opts
 *   mode, capUsd, founderSaidGo (askedOf); pack (pack.mjs openPack's answer); market ({ snapshot, sha256 }, market.mjs);
 *   parent and name (the run's folder); log; nowMs (() => the moment); dryModel and drySearch (a dry run's); a test may
 *   name its own `runsParent`
 */
export async function runExam(deps, opts) {
  const { mode, capUsd, founderSaidGo = false, pack, market, name, runsParent = RUNS_PARENT, parent = runsParent, log = console.log, nowMs = Date.now, dryModel = null, drySearch = null } = opts;
  // the run's own checks, whoever calls it
  if (mode !== 'dry' && mode !== 'real') throw wrong('the mode must be dry or real');
  const dry = mode === 'dry';
  if (!dry && founderSaidGo !== true) throw wrong('a real run needs the founder\'s own typed "go"');
  capOf(capUsd);
  const dir = examFolderOf({ name, parent });
  if (!dry && !underTheRunsFolder(dir, runsParent)) throw wrong('a real run\'s folder is made under this exam\'s one runs\' folder, so the cap counts every real run');
  if (existsSync(dir)) throw wrong('the run\'s folder exists already; a run never writes over another');
  if (!pack?.cases?.length) throw wrong('no pack was opened');
  if (!market?.snapshot) throw wrong('the run refuses to start with no market snapshot');
  const day = market.snapshot.day;
  if (!dry && day !== nyDayOf(nowMs())) throw wrong('the market snapshot is of another day; nothing was sent');
  if (!dry && !mayStartAt(nowMs())) throw wrong('a real run does not start after 10:00 PM Central; nothing was sent');
  if (!dry && !deps.wording.mayRunForReal) throw wrong(`${deps.wording.line}; nothing was sent`);
  if (dry && (!dryModel || !drySearch)) throw wrong('a dry run needs its made-up model and search');

  // one real run at a time: the lock is taken before the earlier runs' spend is read, and held until this run ends
  const release = dry ? () => {} : reworded(() => takeRunLock(path.dirname(dir), name));
  const noSentences = sentenceScrubberOf(pack.cases);
  const clean = (text) => noSentences(scrubKeys(text));
  let undivert = () => {};
  try {
    const earlier = earlierSpendOf(path.dirname(dir));
    if (earlier.unreadable.length > 0) throw wrong(`a folder beside the run's holds no ledger that can be read (${earlier.unreadable.join(', ')}), so what was spent before is not known; nothing was sent. Do not delete or move it to get past this`);
    const before = dry ? new Set() : satBefore(path.dirname(dir), earlier.runs);
    const planned = sittingsOf(pack.cases);
    const todo = planned.filter(({ kase, run }) => !before.has(`${kase.id} ${run}`));
    if (todo.length === 0) throw wrong('every sitting of the pack was sat by an earlier real run; nothing was sent');

    // the run's folder is made here, by this run alone: making it fails if it is there
    mkdirSync(path.dirname(dir), { recursive: true });
    mkdirSync(dir);
    mkdirSync(path.join(dir, 'records'));
    const put = (file, text) => writeSurely(path.join(dir, file), scrubKeys(text));
    const say = (line) => log(clean(line));

    resetRun();
    seam.uid = RUN_PLAYER;
    seam.prices = deps.prices;
    seam.market = marketReaderOf(market.snapshot, noteMarketRead);
    const sat = [];
    const save = (state) => put(LEDGER_FILE, json({ mode, name, ...state, spentUsd: state.spentMicros / 1e6, sat }));
    seam.ledger = makeLedger(capUsd, save, { spentBeforeMicros: earlier.spentMicros });
    save(seam.ledger.state); // the ledger is in the run's folder from the first moment
    seam.transport = dry ? dryModel : 'real';
    seam.searchTransport = dry ? drySearch : 'real';
    say(`[directions exam] real runs before this one: ${earlier.runs.filter((r) => r.mode === 'real').length}, which spent $${(earlier.spentMicros / 1e6).toFixed(4)}; left for this run: $${Math.max(0, capUsd - earlier.spentMicros / 1e6).toFixed(4)}`);
    say(`[directions exam] sittings: ${planned.length} in the pack, ${planned.length - todo.length} sat by earlier real runs, ${todo.length} to sit; ${deps.wording.line}`);

    undivert = divertConsole((line) => { try { appendFileSync(path.join(dir, LOG_FILE), `${clean(line)}\n`); } catch { /* the app's log is no record of the run */ } });
    const guard = installFetchGuard(dry ? [] : ALLOWED_HOSTS);
    const startedAt = new Date(nowMs()).toISOString();
    const tools = { ...deps.tools, wording: deps.wording };
    const facts = [];
    let crashed = null;
    const isIn = (list, id, run) => list.some((x) => x.id === id && x.run === run);
    const metaOf = (underWay) => ({
      name, dry, underWay, startedAt, finishedAt: underWay ? null : new Date(nowMs()).toISOString(), planned: planned.length, satBefore: planned.length - todo.length, sat: sat.length,
      // not sat: never started. Started, and not among the facts: an error of the harness's own came after its calls
      notSat: todo.filter(({ kase, run }) => !isIn(sat, kase.id, run)).map(({ kase, run }) => ({ id: kase.id, run })), unread: sat.filter((s) => !isIn(facts, s.id, s.run)),
      halt: seam.halt, crashed: crashed ? clean(String(crashed?.message ?? crashed)).slice(0, 200) : null, capUsd, earlierUsd: earlier.spentMicros / 1e6,
      pack: { name: pack.name, sha256: pack.sha256, bytes: pack.bytes }, market: { day, sha256: market.sha256 ?? null, closeDate: market.snapshot.closeDate },
      versions: { ...deps.versions, plain: facts.flatMap((f) => f.forms).find((x) => x.wording.known && x.wording.wordsVersion !== null)?.wording.wordsVersion ?? null },
      wording: deps.wording.state, wordingLine: deps.wording.line, totals: totalsOf(seam.ledger.state.lines), guard: guard.tally,
      ledger: { spentMicros: seam.ledger.state.spentMicros, reservedMicros: seam.ledger.state.reservedMicros, notSent: seam.ledger.state.notSent.length },
    });
    // each page is made and written on its own: one that cannot be keeps no other back
    const writePages = (meta, failed) => {
      const page = (file, make) => { try { const text = make(); put(file, text); return text; } catch (err) { failed(err); return null; } };
      page('summary.json', () => json(meta));
      page(OWNER_FILE, () => ownerPrintOf(facts, meta)); // the pack's sentences are NOT taken out of this one
      return page(COUNTS_FILE, () => clean(countsPageOf(facts, meta)));
    };
    try {
      for (const { kase, run } of todo) {
        if (!dry && nyDayOf(nowMs()) !== day) haltOn('day_changed');
        if (seam.halt) break;
        // on the ledger as it starts, before anything is sent for it: it is never started again
        sat.push({ id: kase.id, run });
        save(seam.ledger.state);
        const record = await sitCase(deps.drive, { kase, run });
        // the run stopped before this sitting's first call was sent: it was not sat, and the ledger says so
        if (seam.halt && ![record.counted, record.firstTry].some((t) => t && [...t.sends, ...t.searches].some((s) => s.sent))) {
          sat.pop();
          save(seam.ledger.state);
          break;
        }
        put(path.join('records', `${kase.id}.run${run}.json`), json(record));
        try {
          const f = factsOf(record, tools);
          facts.push(f);
          say(`[directions exam] ${sat.length}/${todo.length} ${kase.id} run ${run}: ${f.fromWords ? 'one company, from the words' : f.route?.kind ?? 'no read'}${f.readFailed ? ' (the read failed)' : ''}; kept ${f.kept.length}; forms ${f.forms.length}; stopped: ${f.stop}; tries ${f.firstTry ? 2 : 1}; spent by this run $${seam.ledger.spentUsd().toFixed(4)}`);
        } catch (err) {
          crashed ??= err;
        }
        writePages(metaOf(true), () => {}); // a page that cannot be written now is written at the end, and counts there
      }
    } catch (err) {
      crashed = err; // an error of the harness's own: the pages are still written for what was sat, and it is thrown on
    } finally {
      guard.undo();
      undivert();
      undivert = () => {};
    }
    const meta = metaOf(false);
    const counts = writePages(meta, (err) => { crashed ??= err; });
    if (crashed) throw crashed;
    return { dir, facts, counts, meta, ledger: seam.ledger.state, halt: seam.halt, guard: guard.tally };
  } catch (err) {
    // whatever a run throws on has any key's value and the pack's sentences taken out of its words and its trace
    const out = new Error(clean(String(err?.message ?? err)));
    if (typeof err?.stack === 'string') out.stack = clean(err.stack);
    throw out;
  } finally {
    undivert();
    release();
  }
}
