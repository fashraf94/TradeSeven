// scripts/experiments/offered-directions-run/run.mjs
//
// Offered directions (pilot build S2), the run stop — THE RUN: each catalogue text as the player's words, twice, the read
// and the area step, through the route's own handler. Run 1 goes through every text before run 2 starts, so a run cut
// short by its cap has read every text once before any text twice.
//
// WHAT IT TOUCHES. A fresh in-memory store for each form; two hosts in a real run (the model's and the search's), none in
// a dry run; the run's folder OUTSIDE the repository. Nothing is written to a live database and no request goes to the
// live site: the route's handler is called as a function, in this process.
//
// A REAL RUN starts only when the founder's own typed "go" is set for this process (the entry checks it), and prints its
// dollar cap first.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { runForm } from './drive.mjs';
import { fakeModel, fakeSearch } from './fakes.mjs';
import { countsPageOf, factsOf, firstParagraphOf, ownerPrintOf } from './print.mjs';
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

/** The cap in force: the run stop's own, or a lower one. A higher one is refused. */
export function capOf(asked) {
  if (asked === undefined || asked === null || asked === '') return CAP_USD;
  const n = Number(asked);
  if (!Number.isFinite(n) || n <= 0) throw new Error('offered run: OD_CAP_USD must be a dollar figure above 0');
  if (n > CAP_USD) throw new Error(`offered run: the cap may be lowered, never raised above $${CAP_USD}`);
  return n;
}

/** The cap's line, printed before anything else. */
export const capLineOf = (capUsd, mode) => `[offered run] THE CAP: $${capUsd.toFixed(2)}. ${mode === 'real' ? 'A real run: before every send, the real spend so far plus the largest charge the next call can make is checked against it.' : 'A dry run: no request leaves this machine and no money is spent.'}`;

/**
 * What a run was asked for, from its settings. A real run that does not carry the founder's go is refused HERE: before
 * the env file is read, before the route is loaded and before anything is written. Only the exact word counts.
 */
export function askedOf(env) {
  const mode = env.OD_MODE ?? 'dry';
  if (mode !== 'dry' && mode !== 'real') throw new Error('offered run: OD_MODE must be dry or real');
  const capUsd = capOf(env.OD_CAP_USD);
  if (mode === 'real' && env.OD_FOUNDER_SAID_GO !== 'yes') throw new Error('offered run: a real run needs the founder\'s own typed "go" (set OD_FOUNDER_SAID_GO=yes only after it)');
  const runs = (env.OD_RUNS ?? RUNS.join(',')).split(',').map(Number);
  if (!runs.length || runs.some((r) => !RUNS.includes(r)) || new Set(runs).size !== runs.length) throw new Error('offered run: OD_RUNS names run 1, run 2 or both, each once');
  const textIds = env.OD_TEXTS ? env.OD_TEXTS.split(',').map((s) => s.trim()).filter(Boolean) : null;
  return { mode, capUsd, runs, textIds };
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
 * @param {object} opts
 *   mode 'dry' | 'real'; capUsd; outDir (outside the repository; must not exist); name; runs; textIds (a subset, by id);
 *   log; dryModel (a dry run's model, for the harness's own rows)
 */
export async function runOffered(deps, opts) {
  const { handler, resetUidRateLimits, makeDb, sessionsCollection, prices, entries, catalogueVersion, gameHas, idOf } = deps;
  const { mode, capUsd, outDir, name, runs = RUNS, textIds = null, log = console.log, dryModel = null } = opts;
  if (mode !== 'dry' && mode !== 'real') throw new Error('offered run: the mode must be dry or real');
  const dry = mode === 'dry';
  const chosen = textIds ? textIds.map((id) => entries.find((e) => e.id === id) ?? (() => { throw new Error(`offered run: no catalogue entry ${id}`); })()) : [...entries];
  if (existsSync(outDir)) throw new Error('offered run: the run\'s folder exists already; a run never writes over another');
  mkdirSync(path.join(outDir, 'records'), { recursive: true });

  resetRun();
  seam.uid = RUN_PLAYER;
  seam.prices = prices;
  seam.ledger = makeLedger(capUsd, (state) => writeFileSync(path.join(outDir, 'ledger.json'), json({ ...state, spentUsd: state.spentMicros / 1e6 })));
  seam.transport = dry ? (dryModel ?? fakeModel({ textOf: () => seam.text })) : 'real';
  seam.searchTransport = dry ? fakeSearch() : 'real';
  const guard = installFetchGuard(dry ? [] : ALLOWED_HOSTS);
  const startedAt = new Date().toISOString();
  const planned = chosen.length * runs.length;
  const records = [];
  try {
    for (const run of runs) {
      for (const entry of chosen) {
        const record = await runForm({ handler, resetUidRateLimits, makeDb, mintId: idOf, sessionsCollection }, { entry, run });
        records.push(record);
        writeFileSync(path.join(outDir, 'records', `${entry.id}.run${run}.json`), json(record));
        const f = factsOf(record, gameHas);
        // counts only on the console: no company and no model sentence
        log(`[offered run] ${records.length}/${planned} ${entry.id} run ${run}: ${record.stop}; read ${f.readAs ?? 'not run'}; proposed on the game's list ${f.gameProposed ?? 'n/a'}; spent so far $${seam.ledger.spentUsd().toFixed(4)}`);
      }
    }
  } finally {
    guard.undo();
  }
  const facts = records.map((r) => factsOf(r, gameHas));
  const meta = { name, dry, startedAt, finishedAt: new Date().toISOString(), catalogueVersion, planned, ledger: seam.ledger.state, halt: seam.halt, guard: guard.tally };
  const first = firstParagraphOf(facts, chosen, { dry, planned });
  const counts = countsPageOf(facts, chosen, meta);
  writeFileSync(path.join(outDir, 'for-exam-owner.md'), ownerPrintOf(records, chosen, gameHas, meta));
  writeFileSync(path.join(outDir, 'counts.md'), counts);
  writeFileSync(path.join(outDir, 'first-paragraph.md'), `${first}\n`);
  writeFileSync(path.join(outDir, 'summary.json'), json({ ...meta, facts }));
  return { dir: outDir, records, facts, first, counts, ledger: seam.ledger.state, halt: seam.halt, guard: guard.tally };
}
