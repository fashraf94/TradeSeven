// scripts/experiments/directions-exam-run/directionsExam.run.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// THE LEAVE-OUT-1 CHECK'S SITTING: THE ENTRY. The sealed pack's parts (first looks, reads, a whole run; filled forms are in
// the made-up pack only), each case as many times as its `runs` says, through the route's own handler in this process.
// Kept out of the default suite (no `.test.` in its name); run with its own config, from the repository's root, in PowerShell:
//
//   A DRY RUN (the made-up pack; no request leaves the machine, no money):
//     $env:D3_MODE = 'dry'; $env:D3_OUT = 'dry-1'; node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/directions-exam-run/vitest.directions-exam.config.mjs
//
//   THE SITTING, only after the founder's own typed "go", on the same day as the market snapshot
//   (marketSnapshot.run.mjs) and not after 10:00 PM Central:
//     $env:NODE_USE_SYSTEM_CA = '1'; $env:D3_MODE = 'real'; $env:D3_FOUNDER_SAID_GO = 'yes'; $env:D3_PACK = 'PASTE_THE_PATH_HERE'; $env:D3_OUT = 'sitting-1'; node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/directions-exam-run/vitest.directions-exam.config.mjs; $env:D3_FOUNDER_SAID_GO = $null
//
// SETTINGS
//   D3_MODE              dry (the default) or real
//   D3_FOUNDER_SAID_GO   yes: a real run refuses to start without it. Set only after the founder's own typed "go"
//   D3_PACK              a real run: the whole path of the sealed pack, outside every repository. No default (pack.mjs)
//   D3_OUT               the run's folder, by name. It must not exist: no run writes over another
//   D3_OUT_PARENT        a DRY run's: where its folder is made (else leave-out-1/dry-runs, beside the runs). A real run's is always under this exam's one runs'
//                        folder, C:/Users/fashr/pd-measurements/leave-out-1/runs, so the cap counts every real run
//   D3_CAP_USD           a LOWER cap than $3. A higher one is refused
//
// NODE_USE_SYSTEM_CA=1 lets Node take the certificates this PC itself trusts (reach.mjs says why it is needed).
//
// THE ORDER: the cap is printed; the go; the clock; the folder; the pack's door; the market snapshot of today; the
// environment cleared and the two keys read by name (CLAUDE_API_KEY, EXA_API_KEY: "present" or "missing", never a
// value); the app; the switches; can the two hosts be reached; then the run. A refusal at any of them sends nothing and
// uses no sitting.
//
// THE MARKET VENDOR'S KEY is never in this process: any copy it inherited is dropped before the app is loaded, and its
// host is not one of the two a real run may reach.

import { readFileSync } from 'node:fs';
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
vi.mock('../../../src/config/plainLinesFlags.js', async (importOriginal) => (await import('./mocks.mjs')).plainLinesFlags(await importOriginal()));
vi.mock('../../../api/_utils/directionPlans/advance.js', async (importOriginal) => (await import('./mocks.mjs')).directionAdvance(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { askedOf, capOf, capLineOf, examFolderOf, runExam } = await import('./run.mjs');
const { MADE_UP_FILE, openPack } = await import('./pack.mjs');
const { DRY_RUNS_PARENT, MARKET_KEY_NAME, RUNS_PARENT, mayStartAt, nyDayOf, openSnapshot } = await import('./market.mjs');
const { envFileOf, prepareEnv } = await import('../offered-directions-run/runtime.mjs');
const { madeUpModel, madeUpSearch, madeUpSnapshot } = await import('./fakes.mjs');
const { REPO_ROOT, loadApp } = await import('./app.mjs');
const { mustReach } = await import('./reach.mjs');
const { ALLOWED_HOSTS } = await import('./seams.mjs');

it('the leave-out-1 check', async () => {
  const env = process.env;
  console.log(capLineOf(capOf(env.D3_CAP_USD), env.D3_MODE === 'real' ? 'real' : 'dry'));
  const asked = askedOf(env);
  const real = asked.mode === 'real';
  if (real && !mayStartAt(Date.now())) throw new Error('directions exam: a real run does not start after 10:00 PM Central; nothing was sent');
  const parent = real ? RUNS_PARENT : (env.D3_OUT_PARENT || DRY_RUNS_PARENT);
  examFolderOf({ name: env.D3_OUT, parent });
  const pack = openPack({ file: asked.packFile ?? MADE_UP_FILE, mode: asked.mode, repoRoot: REPO_ROOT });
  console.log(`[directions exam] the pack: ${real ? 'the sealed one, by its name, size and hash' : 'the made-up one'}; ${pack.cases.length} cases; SHA-256 ${pack.sha256}`);
  const today = nyDayOf(Date.now());
  const market = real ? openSnapshot({ day: today }) : { snapshot: madeUpSnapshot(today), sha256: null };
  if (real) console.log(`[directions exam] the market snapshot of ${today}: SHA-256 ${market.sha256}`);

  // the environment, before the app is loaded: the market vendor's key dropped whatever put it there, database, SDK and
  // proxy settings cleared, and for a real run the two keys read by name
  delete env[MARKET_KEY_NAME];
  const prepared = prepareEnv(real ? readFileSync(envFileOf(), 'utf8') : null);
  console.log(`[directions exam] settings cleared for this process (names only): ${prepared.cleared.join(', ') || 'none'}`);
  console.log(`[directions exam] keys (names only): ${Object.entries(prepared.keys).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  if (real && Object.values(prepared.keys).some((v) => v !== 'present')) throw new Error('directions exam: a key is missing from the env file; nothing was sent');

  const app = await loadApp();
  console.log(`[directions exam] switches held for this process: the research form's ${app.switches.form}, the wider list's ${app.switches.list}; ${app.wording.line}`);
  if (real) await mustReach(ALLOWED_HOSTS);
  const out = await runExam(app, {
    ...asked, pack, market, parent, name: env.D3_OUT, ...(real ? {} : { dryModel: madeUpModel(), drySearch: madeUpSearch() }),
  });
  console.log(out.counts);
  console.log(`[directions exam] written to ${out.dir}`);
  if (!real) expect(out.guard.allowed).toBe(0); // a dry run reaches no network at all
  expect(out.guard.refused).toEqual([]); // a refusal means the app reached for a third host
});
