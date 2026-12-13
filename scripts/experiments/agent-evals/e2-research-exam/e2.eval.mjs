// scripts/experiments/agent-evals/e2-research-exam/e2.eval.mjs
//
// E2, the Work an Idea exam — THE RUN'S ENTRY. Kept out of the default suite (its name has no `.test.`); run it with
// this folder's own config:
//
//   E2_MODE=dry  E2_SCRIPT=follow E2_OUT=dry-follow-1 node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run \
//       --config scripts/experiments/agent-evals/e2-research-exam/vitest.e2.config.mjs
//   E2_MODE=real E2_SCRIPT=<the founder's ruling> E2_OUT=run-<date> E2_RUNS=1,2 …   (only after the founder's "run")
//
// Optional: E2_RUNS (default 1,2), E2_CASES (comma-separated case ids), E2_CAP_CALLS / E2_CAP_USD / E2_CAP_SEARCHES (lower
// caps, the dry run's cap row only), E2_WAIT_MINUTES (default 150: the book's close and the lookahead, 143 minutes, fit),
// E2_HALT_AFTER_UNCOUNTED (default 3: the run halts once that many investigations in a row were not counted for an API
// reason).
// The founder's two cheap rulings, as settings: E2_BLIND_RUNS (default 1, as §5 says; or 1,2) and E2_BOTH_EMPTY (default
// agree, the stated reading; or disagree, or exclude). Each is pinned in the output folder's modes.json.
// E2_SITTING (beta task 1.1, section 5): which sitting — unset, or `first`, is the first sitting, exactly as before;
// `after-1-1` writes its own folders and its own real ledger under sittings/after-1-1/, with the same caps.
//
// The module mocks (mocks.mjs): the store, auth, the gate and the shadow log, as the route tests mock them; and the
// pass-through seams for the model SDK, the Exa client and the step validator. The flags are main's, with one held by the
// exam: the wider list's switch, at 'founder' (mocks.mjs heldFlags; the founder's ruling 3 of task 1.3).

import { it, expect, vi } from 'vitest';

vi.mock('../../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/thesisSchema.js', async (importOriginal) => (await import('./mocks.mjs')).thesisSchema(await importOriginal()));
// the flags as committed, with the wider list's switch held at 'founder' (mocks.mjs heldFlags: the founder's ruling 3)
vi.mock('../../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).heldFlags(await importOriginal()));

const { default: handler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const flags = await import('../../../../src/config/sharedResearchFlags.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { runExam, planOf } = await import('./run.mjs');
const { CAPS, HALT_AFTER_UNCOUNTED } = await import('./definitions.mjs');

const env = process.env;
const { envNumber: num } = await import('./runtime.mjs');

it('E2: the Work an Idea exam', async () => {
  const mode = env.E2_MODE;
  if (mode !== 'dry' && mode !== 'real') throw new Error('E2_MODE must be dry or real');
  if (mode === 'real' && env.E2_FOUNDER_SAID_RUN !== 'yes') throw new Error('E2: a real run needs the founder\'s "run" (set E2_FOUNDER_SAID_RUN=yes only after it)');
  const caps = { calls: num(env.E2_CAP_CALLS, CAPS.calls, 'E2_CAP_CALLS'), usd: num(env.E2_CAP_USD, CAPS.usd, 'E2_CAP_USD'), searches: num(env.E2_CAP_SEARCHES, CAPS.searches, 'E2_CAP_SEARCHES') };
  if (mode === 'real' && (caps.calls > CAPS.calls || caps.usd > CAPS.usd || caps.searches > CAPS.searches)) throw new Error('E2: the caps may only be lowered');
  console.log('[e2] plan (worst case):', JSON.stringify(planOf()));
  console.log('[e2] caps in force:', JSON.stringify(caps));
  console.log(`[e2] sitting: ${env.E2_SITTING || 'first'}`);
  const haltAfterUncounted = num(env.E2_HALT_AFTER_UNCOUNTED, HALT_AFTER_UNCOUNTED, 'E2_HALT_AFTER_UNCOUNTED');
  console.log(`[e2] halts after ${haltAfterUncounted} investigations in a row not counted for an API reason`);
  const out = await runExam(
    { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags },
    {
      mode, script: env.E2_SCRIPT, outName: env.E2_OUT, caps,
      runs: (env.E2_RUNS ?? '1,2').split(',').map(Number),
      caseIds: env.E2_CASES ? env.E2_CASES.split(',') : null,
      waitMinutes: num(env.E2_WAIT_MINUTES, 150, 'E2_WAIT_MINUTES'),
      blindRuns: env.E2_BLIND_RUNS ? env.E2_BLIND_RUNS.split(',').map(Number) : undefined,
      bothEmpty: env.E2_BOTH_EMPTY || undefined,
      haltAfterUncounted,
      sitting: env.E2_SITTING || undefined,
    },
  );
  if (mode === 'dry') expect(out.guard.allowed).toBe(0); // the dry run reaches no network at all
  console.log(`[e2] written to ${out.dir}`);
});
