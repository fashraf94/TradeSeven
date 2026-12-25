// scripts/experiments/offered-directions-run/run.mjs
//
// Offered directions (pilot build S2), the run stop — THE RUN: each catalogue text as the player's words, twice, the read,
// the area step and (where names wait for a link) the one link step after it, through the route's own handler. Run 1
// goes through every text before run 2 starts, so a run cut short by its cap has read every text once before any text
// twice.
//
// WHAT IT TOUCHES. A fresh in-memory store for each form; two hosts in a real run (the model's and the search's), none in
// a dry run; the run's folder OUTSIDE the repository. Nothing is written to a live database and no request goes to the
// live site: the route's handler is called as a function, in this process.
//
// A REAL RUN starts only with the founder's own typed "go" (askedOf reads it, and runOffered refuses a real run that
// does not carry it), and prints its dollar cap first.
//
// ONE CAP OVER EVERY REAL RUN. Each run saves its ledger in its folder from its first moment. Before a run sends
// anything it reads the saved ledger of every run beside it and starts from what the real ones spent (and had reserved
// for a call in flight). A folder beside it with no ledger it can read stops it: that spend is not known. A real run's
// folder is always made under the one runs' folder, so no real run is ever out of that count.
//
// ONE REAL RUN AT A TIME. That count is read once, at the start. So a real run first takes the runs' folder's lock, and
// holds it until it ends: a second real run started while one is alive is refused before it reads or sends anything.
//
// WHAT THE CAP STILL RESTS ON: nobody deleting, moving or editing a run's folder or its ledger, and the go being set
// only after the founder's own typed "go". A run's folder is the only record of what it spent.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runForm } from './drive.mjs';
import { fakeModel, fakeSearch } from './fakes.mjs';
import { countsPageOf, factsOf, firstParagraphOf, ownerPrintOf } from './print.mjs';
import { LEDGER_FILE, earlierSpendOf, outDirOf, scrubConsole, scrubKeys, takeRunLock, underTheRunsFolder } from './runtime.mjs';
import { ALLOWED_HOSTS, CAP_USD, installFetchGuard, makeLedger, resetRun, seam } from './seams.mjs';

/** The run's one made-up player. No real account: the gate's mocks admit this id and no other. */
export const RUN_PLAYER = 'offered-run-player-01';
export const RUNS = Object.freeze([1, 2]);
/**
 * The made-up player's agent. The route stamps every new session with the player's agent, and its prompts carry the
 * agent's given name, so the print says which agent the forms ran with. Written out here: the same made-up shape the
 * research exam's runner uses, not imported from it.
 */
export const RUN_AGENT_ID = 'offered-run-agent-01';
export const RUN_AGENT_DOC = Object.freeze({ ownerId: RUN_PLAYER, name: 'Atlas', archetype: 'contrarian', loadouts: Object.freeze({ baggerbomb: Object.freeze({ archetype: 'momentum_chaser', book: null }) }) });

/** The documents every form's fresh in-memory store starts with: the made-up player's agent, and the game list's names. */
export function seedDocsOf(gameCompanyNames) {
  return {
    [`agents/${RUN_AGENT_ID}`]: JSON.parse(JSON.stringify(RUN_AGENT_DOC)),
    ...Object.fromEntries(Object.entries(gameCompanyNames).map(([s, name]) => [`peerRankings/${s}`, { ticker: s, name }])),
  };
}

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** The cap in force: the run stop's own, or a lower one. A higher one is refused. */
export function capOf(asked) {
  if (asked === undefined || asked === null || asked === '') return CAP_USD;
  const n = Number(asked);
  if (!Number.isFinite(n) || n <= 0) throw new Error('offered run: OD_CAP_USD must be a dollar figure above 0');
  if (n > CAP_USD) throw new Error(`offered run: the cap may be lowered, never raised above $${CAP_USD}`);
  return n;
}

/** The cap's line, printed before anything else. */
export const capLineOf = (capUsd, mode) => `[offered run] THE CAP: $${capUsd.toFixed(2)}, over every real run of the run stop together. ${mode === 'real' ? 'A real run: before every send, the real spend so far plus the largest charge the next call can make is checked against it.' : 'A dry run: no request leaves this machine and no money is spent.'}`;

/**
 * What a run was asked for, from its settings. A real run that does not carry the founder's go is refused HERE: before
 * the env file is read, before the route is loaded and before anything is written. Only the exact word counts.
 */
export function askedOf(env) {
  const mode = env.OD_MODE ?? 'dry';
  if (mode !== 'dry' && mode !== 'real') throw new Error('offered run: OD_MODE must be dry or real');
  const capUsd = capOf(env.OD_CAP_USD);
  const founderSaidGo = env.OD_FOUNDER_SAID_GO === 'yes';
  if (mode === 'real' && !founderSaidGo) throw new Error('offered run: a real run needs the founder\'s own typed "go" (set OD_FOUNDER_SAID_GO=yes only after it)');
  const runs = (env.OD_RUNS ?? RUNS.join(',')).split(',').map(Number);
  if (!runs.length || runs.some((r) => !RUNS.includes(r)) || new Set(runs).size !== runs.length) throw new Error('offered run: OD_RUNS names run 1, run 2 or both, each once');
  const textIds = env.OD_TEXTS ? env.OD_TEXTS.split(',').map((s) => s.trim()).filter(Boolean) : null;
  if (textIds && textIds.length === 0) throw new Error('offered run: OD_TEXTS names at least one catalogue id');
  if (textIds && new Set(textIds).size !== textIds.length) throw new Error('offered run: OD_TEXTS names each catalogue id once');
  return { mode, capUsd, runs, textIds, founderSaidGo: mode === 'real' && founderSaidGo };
}

/** An error as it may be thrown on (the test runner prints it): its words and its trace with any key's value taken out. */
function scrubbedErrorOf(err) {
  const out = new Error(scrubKeys(String(err?.message ?? err)));
  if (typeof err?.name === 'string') out.name = err.name;
  if (typeof err?.stack === 'string') out.stack = scrubKeys(err.stack);
  return out;
}

/**
 * @param {object} deps
 *   handler, resetUidRateLimits   the route's own
 *   makeDb                        () => a fresh in-memory store for one form
 *   sessionsCollection            where the form is stored
 *   prices                        the app's own price table (modelTurn.js MODEL_PRICES)
 *   entries                       the catalogue: [{ id, text }]
 *   catalogueVersion
 *   gameHas                       (symbol) => is it on the game's list
 *   idOf                          () => a fresh id
 *   nextStepKindOf                the route's own next-step function (form.js formStepKindOf): the driver asks it after
 *                                 the area step, and drives the link step only when it says `link`
 *   dryCompany                    { name, symbol }, a company on the form's list, or nothing. A dry run's own model
 *                                 proposes it with no link at every area step, so every dry form drives its link step
 * @param {object} opts
 *   mode 'dry' | 'real'; capUsd; parent (the runs' folder, outside the repository) and name (the run's folder in it; it
 *   must not exist); runs; textIds (a subset, by id, each once); founderSaidGo (a real run needs it true: askedOf sets
 *   it); log; dryModel and drySearch (a dry run's model and search, for the harness's own rows)
 */
export async function runOffered(deps, opts) {
  const { handler, resetUidRateLimits, makeDb, sessionsCollection, prices, entries, catalogueVersion, gameHas, idOf, nextStepKindOf, dryCompany = null } = deps;
  const { mode, capUsd, parent, name, runs = RUNS, textIds = null, founderSaidGo = false, log = console.log, dryModel = null, drySearch = null } = opts;
  // the run's own checks, whoever calls it: the mode, the go, the cap, the folder
  if (mode !== 'dry' && mode !== 'real') throw new Error('offered run: the mode must be dry or real');
  const dry = mode === 'dry';
  if (!dry && founderSaidGo !== true) throw new Error('offered run: a real run needs the founder\'s own typed "go"');
  capOf(capUsd);
  const dir = outDirOf({ name, parent, repoRoot: REPO_ROOT });
  if (!dry && !underTheRunsFolder(dir)) throw new Error('offered run: a real run\'s folder is made under the one runs\' folder, so the cap counts every real run');
  if (textIds && new Set(textIds).size !== textIds.length) throw new Error('offered run: each catalogue id is named once');
  const chosen = textIds ? textIds.map((id) => entries.find((e) => e.id === id) ?? (() => { throw new Error(`offered run: no catalogue entry ${id}`); })()) : [...entries];
  if (chosen.length === 0) throw new Error('offered run: at least one catalogue text must be named');
  if (existsSync(dir)) throw new Error('offered run: the run\'s folder exists already; a run never writes over another');

  // one real run at a time: the lock is taken before the earlier runs' spend is read, and held until this run ends
  const release = dry ? () => {} : takeRunLock(path.dirname(dir), name);
  // and for as long as the run is under way, every line the process prints has any key's value taken out first
  const unscrub = scrubConsole();
  try {
    // what the real runs before this one spent: read before anything is made or sent
    const earlier = earlierSpendOf(path.dirname(dir));
    if (earlier.unreadable.length > 0) throw new Error(`offered run: a folder beside the run's holds no ledger that can be read (${earlier.unreadable.join(', ')}), so what was spent before is not known; nothing was sent. Do not delete or move it to get past this: what it spent would then count as nothing`);

    // THE RUN'S FOLDER IS MADE HERE, BY THIS RUN ALONE: making it fails if it is there. So of two runs given one name
    // (a dry run takes no lock) only one goes on, and neither writes into the other's folder or over its ledger
    mkdirSync(path.dirname(dir), { recursive: true });
    try {
      mkdirSync(dir);
    } catch (err) {
      if (err?.code === 'EEXIST') throw new Error('offered run: the run\'s folder exists already; a run never writes over another');
      throw err;
    }
    mkdirSync(path.join(dir, 'records'));
    // every file of the run is written here, and nowhere else, with any key's value taken out first
    const put = (file, text) => writeFileSync(path.join(dir, file), scrubKeys(text));
    const say = (line) => log(scrubKeys(line));

    resetRun();
    seam.uid = RUN_PLAYER;
    seam.prices = prices;
    const save = (state) => put(LEDGER_FILE, json({ mode, name, ...state, spentUsd: state.spentMicros / 1e6 }));
    seam.ledger = makeLedger(capUsd, save, { spentBeforeMicros: earlier.spentMicros });
    save(seam.ledger.state); // the ledger is in the run's folder from the first moment
    seam.transport = dry ? (dryModel ?? fakeModel({ textOf: () => seam.text, waiting: dryCompany })) : 'real';
    seam.searchTransport = dry ? (drySearch ?? fakeSearch()) : 'real';
    const realBefore = earlier.runs.filter((r) => r.mode === 'real');
    say(`[offered run] real runs before this one: ${realBefore.length}, which spent $${(earlier.spentMicros / 1e6).toFixed(4)} of the cap; left for this run: $${Math.max(0, capUsd - earlier.spentMicros / 1e6).toFixed(4)}`);

    const guard = installFetchGuard(dry ? [] : ALLOWED_HOSTS);
    const startedAt = new Date().toISOString();
    const planned = chosen.length * runs.length;
    const records = [];
    let crashed = null;
    let under = null; // the form under way: named on the pages if the run stops on an error of its own
    try {
      for (const run of runs) {
        for (const entry of chosen) {
          under = { id: entry.id, run };
          const record = await runForm({ handler, resetUidRateLimits, makeDb, mintId: idOf, sessionsCollection, nextStepKindOf }, { entry, run });
          records.push(record);
          under = null;
          put(path.join('records', `${entry.id}.run${run}.json`), json(record));
          const f = factsOf(record, gameHas);
          // counts only on the console: no company and no model sentence
          say(`[offered run] ${records.length}/${planned} ${entry.id} run ${run}: ${record.stop}; read ${f.readAs ?? 'no reading'}; proposed on the game's list ${f.gameProposed ?? 'n/a'}; waiting for a link ${f.waitedBefore ?? 'n/a'}, after the last step ${f.waitedAfter ?? 'n/a'}; kept at the end ${f.keptLast ?? 'n/a'}; spent by this run $${seam.ledger.spentUsd().toFixed(4)}`);
        }
      }
    } catch (err) {
      crashed = err; // an error of the harness's own: the pages are still written, for the forms that ran, and it is thrown on
    } finally {
      guard.undo();
    }
    // a record the pages cannot read is left out of them, and its form is named as one whose record could not be read
    const read = [];
    const unread = [];
    for (const record of records) {
      try {
        read.push({ record, facts: factsOf(record, gameHas) });
      } catch (err) {
        crashed ??= err;
        unread.push({ id: record.id, run: record.run });
      }
    }
    const facts = read.map((x) => x.facts);
    const meta = {
      name, dry, startedAt, finishedAt: new Date().toISOString(), catalogueVersion, catalogueSize: entries.length, planned, runs: [...runs], allRuns: [...RUNS], ledger: seam.ledger.state, halt: seam.halt, guard: guard.tally,
      earlier: { spentMicros: earlier.spentMicros, runs: earlier.runs },
      // the error's words with any key's value taken out before they are cut, and the form that was under way
      crashed: crashed ? scrubKeys(String(crashed?.message ?? crashed)).slice(0, 200) : null, under: crashed ? under : null,
      // the forms whose record was written and could not be read back for the pages
      unread,
    };
    // each page is made and written on its own, the first paragraph first: one that cannot be made or written keeps no
    // other back. What is handed back is what was written: the entry prints these two
    const page = (file, make) => {
      try {
        put(file, make());
      } catch (err) {
        crashed ??= err;
      }
    };
    let first = null;
    let counts = null;
    page('first-paragraph.md', () => {
      first = scrubKeys(firstParagraphOf(facts, chosen, meta));
      return `${first}\n`;
    });
    page('counts.md', () => {
      counts = scrubKeys(countsPageOf(facts, chosen, meta));
      return counts;
    });
    page('summary.json', () => json({ ...meta, facts }));
    page('for-exam-owner.md', () => ownerPrintOf(read.map((x) => x.record), chosen, gameHas, meta));
    if (crashed) throw crashed;
    return { dir, records, facts, first, counts, ledger: seam.ledger.state, halt: seam.halt, guard: guard.tally, earlier };
  } catch (err) {
    // whatever a run throws on, from wherever in it, has any key's value taken out of its words and its trace
    throw scrubbedErrorOf(err);
  } finally {
    unscrub();
    release();
  }
}
