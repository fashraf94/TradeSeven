// scripts/experiments/offered-directions-run/offered.run.mjs
//
// Offered directions (pilot build S2), THE RUN STOP'S ENTRY. Each of the catalogue's 36 texts is opened as the player's
// words, twice: the read, the area step and, where names wait for a link, the one link step after it; 72 forms, through
// the route's own handler in this process. Kept out of the default suite (no `.test.` in its name); run it with its own
// config, from the repository's root:
//
//   A dry run (no request leaves the machine, no money):
//     OD_MODE=dry OD_OUT=<a new folder's name> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run \
//         --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
//
//   THE REAL RUN, only after the plan thread has read this folder and the founder's own typed "go":
//     OD_MODE=real OD_FOUNDER_SAID_GO=yes OD_OUT=<a new folder's name> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run \
//         --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
//
// SETTINGS
//   OD_MODE              dry (the default) or real
//   OD_FOUNDER_SAID_GO   yes: a real run refuses to start without it. Set it only after the founder's own typed "go"
//   OD_OUT               the run's folder, by name, made under OD_OUT_PARENT. It must not exist: no run writes over another
//   OD_OUT_PARENT        where the run's folder is made (default C:/Users/fashr/pd-measurements/offered-directions/runs).
//                        A folder inside the repository is refused. A REAL run takes the default only: every real run's
//                        folder is under that one folder, so the cap counts them all
//   OD_CAP_USD           a LOWER cap than the run stop's $10. A higher one is refused
//   OD_RUNS              1,2 (the default), or one of the two
//   OD_TEXTS             catalogue ids, comma-separated, each once, for a part of the catalogue (default: all 36)
//
// THE TWO HOSTS a real run may reach: api.anthropic.com (the model) and api.exa.ai (the search). Every other request is
// refused and halts the run (seams.mjs). A dry run may reach none.
//
// THE KEYS are read by name, CLAUDE_API_KEY and EXA_API_KEY, from C:/Users/fashr/portfolio-duel/.env.local, into this
// process only, by runtime.mjs. They are never printed, logged or written: this file prints "present" or "missing".
//
// THE CAP is printed first. Before every send, the real spend so far plus the largest charge the next call can make is
// checked against it (seams.mjs); a call that does not fit is not sent, the run halts, and the print names the texts
// that did not run. IT IS ONE CAP OVER EVERY REAL RUN: a run starts from what the real runs before it spent, read from
// their saved ledgers in the runs' folder (run.mjs), so a second run or a reworded text's two more runs draw on the same $10.
// AND ONE REAL RUN AT A TIME: a real run takes the runs' folder's lock (real-run.lock) before it reads that spend, and a
// second one started while it is alive is refused. A run that is killed leaves the lock; its spend is still counted
// from its folder, and the lock's file alone is removed by hand once that run is known to be dead. No run's folder is
// ever deleted or moved: it is the only record of what that run spent.
//
// THE PAGES go to the run's folder, outside the repository: for-exam-owner.md (each form's route and each company in
// order with its role and reason code: for the exam's owner and the chat report only, never committed), counts.md
// (counts and catalogue ids only), first-paragraph.md, summary.json, ledger.json and one record a form.

import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { it, expect, vi } from 'vitest';

vi.mock('../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const env = process.env;
const { askedOf, capOf, capLineOf, runOffered, seedDocsOf } = await import('./run.mjs');
const { envFileOf, outDirOf, prepareEnv, DEFAULT_OUT_PARENT } = await import('./runtime.mjs');

it('offered directions, the run stop', async () => {
  // the cap, before anything else
  console.log(capLineOf(capOf(env.OD_CAP_USD), env.OD_MODE === 'real' ? 'real' : 'dry'));
  // what was asked for: a real run with no go is refused here, before the env file is read and before the route is loaded
  const asked = askedOf(env);
  const { mode } = asked;
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const parent = env.OD_OUT_PARENT || DEFAULT_OUT_PARENT;
  // the folder is checked here too, before the env file is read (the run checks it again itself)
  outDirOf({ name: env.OD_OUT, parent, repoRoot });

  // the environment, before the route is loaded: database, SDK and proxy settings cleared; the two keys by name
  const prepared = prepareEnv(mode === 'real' ? readFileSync(envFileOf(), 'utf8') : null);
  console.log(`[offered run] settings cleared for this process (names only): ${prepared.cleared.join(', ') || 'none'}`);
  console.log(`[offered run] keys (names only): ${Object.entries(prepared.keys).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  if (mode === 'real' && Object.values(prepared.keys).some((v) => v !== 'present')) throw new Error('offered run: a key is missing from the env file; nothing was sent');

  const { default: handler } = await import('../../../api/forge/shared-research.js');
  const { resetUidRateLimits } = await import('../../../api/_utils/sharedResearch/gate.js');
  const { SESSIONS_COLLECTION } = await import('../../../api/_utils/sharedResearch/session.js');
  const { formStepKindOf } = await import('../../../api/_utils/sharedResearch/form.js');
  const { MODEL_PRICES } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
  const { makeSrFirestore } = await import('../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
  const { gameUniverse } = await import('../../../api/_utils/sharedResearch/companies.js');
  const { GAME_COMPANY_NAMES } = await import('../../../api/_utils/sharedResearch/gameCompanyNames.js');
  const { CATALOGUE } = await import('../../../api/_utils/offeredDirections/lines.js');
  const { CATALOGUE_VERSION } = await import('../../../api/_utils/offeredDirections/catalogue.js');
  const flags = await import('../../../src/config/sharedResearchFlags.js');
  console.log(`[offered run] flags held for this process: the research form's switch ${flags.SHARED_RESEARCH_FORM_MODE}; the list's switch as committed, ${flags.SHARED_RESEARCH_UNIVERSE_MODE}`);

  const seed = () => seedDocsOf(GAME_COMPANY_NAMES);
  // a dry run's own model proposes one company with no link at every area step, so every dry form drives its link step
  // too: the game's first company by symbol, a stand-in the dry pages call made up. A real run never reads it
  const [drySymbol, dryName] = Object.entries(GAME_COMPANY_NAMES).sort(([a], [b]) => (a < b ? -1 : 1))[0];
  const out = await runOffered(
    {
      handler, resetUidRateLimits, makeDb: () => makeSrFirestore(seed()).db, sessionsCollection: SESSIONS_COLLECTION, prices: MODEL_PRICES,
      entries: CATALOGUE.map((e) => ({ id: e.id, text: e.text })), catalogueVersion: CATALOGUE_VERSION, gameHas: (s) => gameUniverse.has(s), idOf: randomUUID,
      nextStepKindOf: formStepKindOf, dryCompany: { symbol: drySymbol, name: dryName },
    },
    { ...asked, parent, name: env.OD_OUT },
  );
  if (mode === 'dry') expect(out.guard.allowed).toBe(0); // a dry run reaches no network at all
  expect(out.guard.refused).toEqual([]); // and no run is refused a request: a refusal means the route reached for a third host
  console.log(`[offered run] ${out.first}`);
  console.log(out.counts);
  console.log(`[offered run] written to ${out.dir}`);
});
