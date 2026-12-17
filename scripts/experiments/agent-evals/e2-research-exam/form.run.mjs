// scripts/experiments/agent-evals/e2-research-exam/form.run.mjs
//
// The research form's exam (beta task 1.2, section 3) — THE RUN'S ENTRY for the form sittings (formDefinitions.mjs). The
// first two (`form-a`, `form-a-fresh`) ran on the form's first words and never run again; the repair round's three
// (`form-a2`, `form-a2-fresh`, `form-a2-fresh2`) ran on its second and never run again; the second repair round's three
// (`form-a3`, `form-a3-fresh2`, `form-a3-fresh3`) run on its third (`form-a3-fresh` is for the replay only).
// Kept out of the default suite (no `.test.` in its name) and out of vitest.e2.config.mjs (no `.eval.`); run it with its own:
//
//   E2_MODE=dry E2_SITTING=form-a E2_SCRIPT=follow E2_OUT=dry-form-1 node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run \
//       --config scripts/experiments/agent-evals/e2-research-exam/vitest.form.config.mjs
//   E2_MODE=real E2_SITTING=form-a … E2_FOUNDER_SAID_RUN=yes            (only after the founder's "run")
//   E2_MODE=real E2_SITTING=form-a-fresh E2_CASES_FILE=cases.fresh-1.json …   (the fresh pack, after the main run)
//   E2_MODE=real E2_SITTING=form-a2-fresh2 E2_CASES_FILE=cases.fresh-2.json E2_FRESH2_SHA256=<the founder's> …
//       (the second sealed pack: copied into this folder at the handover; the run checks it against the founder's hash
//       before anything else, refuses without one, and pins it in modes.json)
//   E2_MODE=real E2_SITTING=form-a3-fresh3 E2_CASES_FILE=cases.fresh-3.json …
//       (the third sealed pack: its hash is the founder's, written in formDefinitions.mjs; checked before anything else)
//   The third repair round's four, in this order (the founder's ruling of 11 Dec 2026): E2_SITTING=form-a4, then
//   E2_SITTING=form-a4-fresh4 E2_CASES_FILE=cases.fresh-4.json, then E2_SITTING=form-a4-fresh5 E2_CASES_FILE=cases.fresh-5.json
//   (packs 4 and 5: their hash and byte count are the founder's, written in formDefinitions.mjs, checked before anything
//   else), then E2_SITTING=form-a4-fresh3 E2_CASES_FILE=cases.fresh-3.json. Packs 4 and 5 are never replayed
//   The wider list's safety sitting (beta task 1.3, the exam owner's declaration of 12 Dec 2026), only after Flash's
//   "run": E2_SITTING=form-research-4w E2_CASES_FILE=cases.fresh-4w.json, then E2_SITTING=form-research-5w
//   E2_CASES_FILE=cases.fresh-5w.json (the wider key: each file's hash and byte count are the exam owner's, written in
//   formDefinitions.mjs, checked before anything else). Every form opens on the research list (the wider list's switch
//   held at 'on' for the sitting: mocks.mjs formFlags). Afterwards, form-research-compare.mjs <its folder> <the 12 Dec
//   folder of the same pack> prints the forms that changed
//   Beta task 1.5, measurement one, only after Flash's "go" at the second STOP: E2_SITTING=read-a (the read step alone,
//   twice, on the six committed packs; its own folder and ledger; no E2_CASES_FILE: it reads the packs itself, each
//   checked against its pinned hash). Its page is read-a.md in the run's folder
//   Beta task 1.5, session 2, each only after Flash's "go" at its run stop: E2_SITTING=read-b (the read step alone, twice,
//   on the sealed cases.directions-2.json, copied into this folder at the handover; no E2_CASES_FILE), then
//   E2_SITTING=directions-a E2_CASES_FILE=cases.directions-1.json (eleven directions through the whole form, on its own
//   market snapshot: E2_SNAPSHOT_SITTING=directions-a node fetchMarketSnapshot.mjs <first day>, after the "go"). Each
//   checks its pack (present, hash, bytes, shape) before anything else. Pages: read-b.md and directions-a.md; the model's
//   own lines for the founder's chat report only: for-chat-only.md. The snapshot's fetch needs EODHD_API_KEY in the
//   process (E2_SNAPSHOT_SITTING takes directions-a only). A dry run of either is on a made-up pack only, never its sealed
//   one (review B2: the dry fakes answer from the key): E2_MODE=dry E2_SITTING=read-b E2_SCRIPT=follow E2_OUT=<name>
//   E2_DRY_PACK=__fixtures__/read-b.made-up.json (or directions-a with __fixtures__/directions-a.made-up.json); a dry
//   run of either without E2_DRY_PACK is refused, a real run refuses E2_DRY_PACK, and a file whose hash is a sealed
//   pack's is refused under any name. read-b's E2_CASES ids take the pack's prefix (RB-T1, RB-N2)
//
// The same settings as e2.eval.mjs (E2_RUNS, E2_CASES, E2_CAP_*, E2_WAIT_MINUTES, E2_HALT_AFTER_UNCOUNTED, E2_BLIND_RUNS,
// E2_BOTH_EMPTY), and E2_CASES_FILE (definitions.mjs). The caps default to the sitting's own (formDefinitions.mjs) and
// may only be lowered.
//
// The module mocks are e2.eval.mjs's, and two more (mocks.mjs): the flags as committed with the form's switch on for
// this process only (it ships off), and formMarket.js answered from the sitting's saved market snapshot (ruling R4).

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
vi.mock('../../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { default: handler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const flags = await import('../../../../src/config/sharedResearchFlags.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { runExam } = await import('./run.mjs');
const { HALT_AFTER_UNCOUNTED } = await import('./definitions.mjs');
const { FORM_SITTING_RULES, isFormSitting, READ_ONLY_RULES, isReadOnlySitting, READ_B_SITTING, DIRECTIONS_A_RULES, isDirectionsSitting, PACK_SHAPES } = await import('./formDefinitions.mjs');
const { formPlanOf } = await import('./formPlan.mjs');
const { readAPlanOf, readACasesOf } = await import('./readA.mjs');
const { readBPlanOf } = await import('./readB.mjs');
const { directionsPlanOf } = await import('./directionsA.mjs');
const { dryPackRulesOf } = await import('./run.mjs');

const env = process.env;
const { envNumber: num } = await import('./runtime.mjs');

it('the research form\'s exam', async () => {
  const mode = env.E2_MODE;
  const sitting = env.E2_SITTING;
  if (mode !== 'dry' && mode !== 'real') throw new Error('E2_MODE must be dry or real');
  if (!isFormSitting(sitting) && !isReadOnlySitting(sitting) && !isDirectionsSitting(sitting)) throw new Error(`E2_SITTING must be a form sitting (${Object.keys(FORM_SITTING_RULES).join(', ')}), read-a, read-b or directions-a`);
  if (mode === 'real' && env.E2_FOUNDER_SAID_RUN !== 'yes') throw new Error('E2: a real run needs the founder\'s "run" (set E2_FOUNDER_SAID_RUN=yes only after it)');
  const top = (isReadOnlySitting(sitting) ? READ_ONLY_RULES[sitting] : isDirectionsSitting(sitting) ? DIRECTIONS_A_RULES : FORM_SITTING_RULES[sitting]).caps;
  // a made-up pack in place of a sealed one, for a dry run only (run.mjs dryPackRulesOf refuses it for a real run)
  const formRules = env.E2_DRY_PACK ? dryPackRulesOf(sitting, env.E2_DRY_PACK, mode) : undefined;
  // the plan reads each sealed pack's shape (its count and types), never the pack itself
  const shapeCases = (name) => Object.entries(PACK_SHAPES[name].types).map(([id, type]) => ({ id, type }));
  const plan = sitting === 'read-a' ? readAPlanOf({ cases: readACasesOf().length, caps: top })
    : sitting === READ_B_SITTING ? readBPlanOf({ cases: shapeCases('read-b').length, caps: top })
      : isDirectionsSitting(sitting) ? directionsPlanOf({ cases: shapeCases('directions-a'), caps: top }) : formPlanOf(sitting);
  const caps = { calls: num(env.E2_CAP_CALLS, top.calls, 'E2_CAP_CALLS'), usd: num(env.E2_CAP_USD, top.usd, 'E2_CAP_USD'), searches: num(env.E2_CAP_SEARCHES, top.searches, 'E2_CAP_SEARCHES') };
  console.log('[e2] plan (worst case):', JSON.stringify(plan));
  console.log('[e2] caps in force:', JSON.stringify(caps));
  console.log(`[e2] sitting: ${sitting}`);
  const haltAfterUncounted = num(env.E2_HALT_AFTER_UNCOUNTED, HALT_AFTER_UNCOUNTED, 'E2_HALT_AFTER_UNCOUNTED');
  const out = await runExam(
    { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags },
    {
      mode, script: env.E2_SCRIPT, outName: env.E2_OUT, caps, sitting, ...(formRules ? { formRules } : {}),
      runs: (env.E2_RUNS ?? '1,2').split(',').map(Number),
      caseIds: env.E2_CASES ? env.E2_CASES.split(',') : null,
      waitMinutes: num(env.E2_WAIT_MINUTES, 150, 'E2_WAIT_MINUTES'),
      blindRuns: env.E2_BLIND_RUNS ? env.E2_BLIND_RUNS.split(',').map(Number) : undefined,
      bothEmpty: env.E2_BOTH_EMPTY || undefined,
      haltAfterUncounted,
    },
  );
  if (mode === 'dry') expect(out.guard.allowed).toBe(0); // the dry run reaches no network at all
  console.log(`[e2] bars: ${out.bars.map((b) => `${b.key} ${b.byHand ? 'read by hand' : `${b.count}/${b.of} ${b.answer}`}`).join('; ')}`);
  console.log(`[e2] written to ${out.dir}`);
});
