// src/config/flagPinGuard.test.js
// FLAG-PIN GUARD — the standing enforcement for the BUILD_RULES §2 flag-flip rule.
//
// The recurring incident (3× and counting): a one-line flag flip in a *_ENABLED
// module reds `main` because a test still pins the flag's OLD literal
// (`expect(FLAG).toBe(<stale>)`). This guard walks the flag-source modules and
// every test file and fails with ONE actionable, INTENT-AWARE message that names
// the exact file:line to fix — so a flip is a one-line change, never a mystery red.
//
// House pattern (src/theme/tokens.guard.test.js / motion.guard.test.js): a
// node-env vitest file, read-only over the tree, remedy in expect()'s 2nd arg.
// It is picked up by the default include glob and runs inside the existing CI
// step (.github/workflows/tests.yml — `npm run test:run`) with ZERO workflow change.
//
// It does NOT delete pins. Founder ruling (2026-08-10): the deliberately-dark
// flags KEEP their loud tripwire pins (see DARK_BY_DESIGN); the guard's job is to
// make any contradiction self-explaining and tell you WHETHER you meant to flip.
//
// COVERAGE — two pin forms (the tokens.guard "documented limits" precedent):
//   (1) direct    `expect(<flag>).toBe(<bool>)`  — bare or `ns.`-namespaced;
//   (2) aggregate `expect(getWireFlags()).toEqual({ <key>: <bool>, … })`,
//       checked key-by-key against the LIVE getWireFlags() resolution.
// Form (2) was added after the WIRE_METRICS_ENABLED flip: its direct
// `flags.WIRE_METRICS_ENABLED` pin WAS caught, but its `toEqual` twin in
// wireFlags.test.js was invisible and reddened only that suite. REMAINING LIMIT:
// only getWireFlags() is understood as a wrapper — a different flag-resolving
// wrapper needs its own opener added below (don't let the blind spot re-form).

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getWireFlags } from '../../api/_utils/wireFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8');
const base = (rel) => rel.split('/').pop();

// ── The flag-source modules the guard knows about ───────────────────────────
// EXPLICIT and auditable (the tokens.guard GUARDED_FILES precedent). ADD A MODULE
// HERE when a new *_ENABLED flag source appears, or the guard is blind to its
// pins. Every boolean `export const <NAME>_ENABLED = true|false` in these files
// becomes a checked flag.
const FLAG_SOURCE_MODULES = [
  'src/config/featureFlags.js',
  'api/_utils/compositionConfig.js',
  'api/_utils/tournamentOrchestrator.js',
  // Agent form build S0: the agent identity program's flags, a module of their own (its header says why).
  'src/config/agentFormFlags.js',
  // ID-1 Build 2: the activation observer's flag, a module of its own (its header says why).
  'src/config/activationEvidenceFlags.js',
  // Huddle S1: the Huddle's flag, a module of its own (its header says why).
  'src/config/huddleFlags.js',
  // Measured Trend Evidence Slice 2: the setup-label flag, a module of its own (its header says why).
  'src/config/setupMenuLabelsFlags.js',
  // Build A2: the per-game loadout flag, a module of its own (its header says why; both sides read it).
  'src/config/perGameLoadoutFlags.js',
  // The chart's evidence, PR B: the daily sweep's flag, a module of its own (its header says why).
  'src/config/setupEvidenceSweepFlags.js',
  // Practice Field build B2: the agent's two boolean sub-switches live beside PRACTICE_FIELD_MODE (a string, which
  // buildFlagMap still does not see — it scans `*_ENABLED` booleans only).
  'src/config/practiceFieldFlags.js',
  // Practice Field build B3: the idea book screen's switch, a module of its own (its header says why; both sides read it).
  'src/config/practiceFieldScreenFlags.js',
  // The portfolio hub's slice 1 (spec 20261126 PH-20): the portfolio hub's switch, a module of its own (its header says why).
  'src/config/commandCenterPortfolioFlags.js',
  // Beta task 5.1: the nightly prices' switch, a module of its own (its header says why).
  'src/config/dailyBarsFlags.js',
  // Beta task 3.1: the switch of "what wakes research", a module of its own (its header says why).
  'src/config/planWakeFlags.js',
  // Beta task 5.2: the setup scan's nightly job, a module of its own (its header says why).
  'src/config/setupScanFlags.js',
  // Beta task 3.2: the switch of the check on a followed plan, a module of its own (its header says why).
  'src/config/planCheckFlags.js',
  // Plans from a direction, session 3: the switch of the job that finishes a run, a module of its own (its header says why).
  'src/config/directionPlansFlags.js',
  // The onboarding guide (Dec 24, 2026): its switch, a module of its own (its header says why).
  'src/config/onboardingGuideFlags.js',
  // The pattern's state on a followed plan's short row (Dec 31, 2026): its switch, a module of its own (its header says why; both sides read it).
  'src/config/planPatternStateFlags.js',
  // The tracked numbers of a followed plan (Jan 1, 2027): its switch, a module of its own (its header says why; only the server reads it).
  'src/config/planTrackedNumbersFlags.js',
];

// ── Deliberately-dark flags (founder ruling 2026-08-10: keep the loud tripwire) ─
// These ship FALSE on purpose along a founder-sequenced runway. Their pins are a
// FEATURE — an accidental flip must fail loudly. The note is folded into the
// guard message so a contradiction tells you whether you meant to flip, not just
// which line moved. Notes are sourced from each flag's own docstring.
// When a dark flag is DELIBERATELY flipped: update its pin AND remove its entry
// here, in the same commit (the integrity test below enforces the coupling).
const DARK_BY_DESIGN = {
  ONBOARDING_GUIDE_ENABLED:
    'the onboarding guide over the Plans tab (the go of Dec 24, 2026) — the LAST switch of its runway: it flips in its own PR, on the founder\'s word, only after the notice\'s contact address, the Plans tab, the night checks with the update panel, and the chart are on (the module\'s header)',
  // STOCK_MEASURED_THRESHOLDS_ADMISSION_ENABLED intentionally ABSENT: it flipped
  // true for the v2 allowlist pilot (founder Ruling 6, 2026-10-15) — the server
  // control document is now the only on-switch. The deliberate flip drops it
  // here in the same change; its stockThresholdModel.test.js pin asserts true.
  // League hide (BB-1, Nov 15, 2026): the runway note a deliberate flip reads. Its PR drops this entry in the same commit.
  LEAGUE_HIDE_ENABLED:
    'League hide — hides the league layer and hands its nav slot, route and launcher to the BaggerBomb page (founder rulings Q1–Q6); flips in its own PR, merged only after the preview smoke AND only while no league group is in flight (the pre-merge read-only count must be 0), never a build PR',
  COMPILER_ENABLED:
    'double-gated behind the activationGate; flips ONLY via a deliberate founder PR with a green gate, never a build PR — REGISTERED CARRIAGE (Ask 2 rescoped, founder decision 3, 2026-09-02): its flip PR also lights the compiler\'s declaredConflicts declaration (profit target × mb-08, R8/F10), which is doubly dark behind EQUIPPED_RULE_PRECEDENCE_ENABLED until then',
  EQUIPPED_RULE_PRECEDENCE_ENABLED:
    'Exit-Behavior Ask 2 (rescoped) — the qualified DECISION FRAMEWORK MUSTs, the R8 yield clause and the compiler declaration; flips after Asks 1+3 (live) per R10, in its own one-line PR after founder smoke, never a build PR',
  // WIRE_METRICS_ENABLED intentionally ABSENT: it flipped true (runway step 1,
  // src/config/featureFlags.js) — the deliberate flip drops it here in the same
  // change, per the guard's own "if DELIBERATE" instruction. Re-adding it while
  // it ships true fails the DARK_BY_DESIGN integrity test below.
  // WIRE_WRITES_ENABLED intentionally ABSENT: it flipped true (runway step:
  // writes, after the metrics baseline; src/config/featureFlags.js) — the
  // deliberate flip drops it here in the same change, per the guard's own "if
  // DELIBERATE" instruction. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below. Its wireFlags.test.js pins now assert
  // the live true value (direct + getWireFlags() object form).
  CONTINUITY_MEMORY_ENABLED:
    'Wire runway — requires WIRE_WRITES_ENABLED live first',
  // Intraday Data Build 1 (contract §3): the two deferred stage gates. The two
  // build-1 live flags (INTRADAY_COLLECT_ENABLED, INTRADAY_DIAGNOSTIC_ENABLED)
  // are deliberately NOT listed: they flip after the founder's day-1 smoke as
  // ordinary pinned flags (intradayFlags.test.js moves with them).
  INTRADAY_AGENT_USE_ENABLED:
    'Intraday Data stage 2 — the agent may use eligible intraday evidence; gate: the paired-eval scorecard (contract §2: correct use of eligible evidence, no use of ineligible, stale/missing/conflicting-timeframe/archetype cases, overclaim as one row, ≥ 200 prompts); its flip PR carries the fenced splice and the PROMPT_CONTRIBUTING_MODULES registration',
  INTRADAY_RISK_ACTIVATION_ENABLED:
    'Intraday Data stage 4 — the risk layer may act on eligible, closeQualified intraday evidence; gate: the §10.6 qualification calendar (10 characterisation sessions, frozen policy, 10 fixed test sessions, every denominator ≥ its minimum)',
  // Tick capture (docs/specs/CAPTURE_BUILD_SPEC_V1_3.md §6): built dark, three
  // stages, one branch. TICK_CAPTURE_ENABLED intentionally ABSENT: it flipped
  // true (src/config/featureFlags.js) once its four prerequisites were met —
  // the deliberate flip drops it here in the same commit, per the guard's own
  // "if DELIBERATE" instruction. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below. Its pin in tickCaptureFlags.test.js
  // now asserts the live true value AND, turned around, that this entry is
  // gone — a rollback moves both lines back together. The flag-off
  // byte-identity suite and the legacy fixture suites keep their own explicit
  // false mocks and did not move with the flip.
  WIRE_NEWSLINE_ENABLED:
    'Wire runway step 7 (LAST) — requires WIRE_WRITES_ENABLED; flips last at founder discretion',
  // PRACTICE_FIELD_AGENT_ENABLED intentionally ABSENT: the agent (Practice Field B2, ruling PF-4) flipped true in the
  // agent-on PR (Nov 24, 2026, after Astra's B2 confirmation READY) — the deliberate flip drops it here in the same
  // commit, per the guard's own "if DELIBERATE" instruction. PRACTICE_FIELD_MODE ('allowlist') still decides whose book
  // it runs for. Its pin in practiceFieldFlags.test.js asserts the live true value AND, turned around, that this entry is
  // gone; a rollback moves the flag and its pin, and the entry stays out (a kill switch now). Re-adding it while it
  // ships true fails the DARK_BY_DESIGN integrity test below.
  PRACTICE_FIELD_AGENT_THESES_ENABLED:
    'Practice Field B2 (ruling PF-5) — the owner\'s saved theses as a drafting source for the Shadow desk; its own sub-switch, off on merge, flipped by its own founder PR (pin in practiceFieldFlags.test.js, this entry removed in the same commit). Does nothing while PRACTICE_FIELD_AGENT_ENABLED is false',
  // PRACTICE_FIELD_SCREEN_ENABLED intentionally ABSENT: the idea book screen (Practice Field B3) flipped true in the
  // screen-on PR (founder ruling B3-13, Nov 24, 2026) — the deliberate flip drops it here in the same commit, per the
  // guard's own "if DELIBERATE" instruction. PRACTICE_FIELD_MODE ('allowlist') still decides who sees it. Its pin in
  // practiceFieldScreenFlags.test.js asserts the live true value AND, turned around, that this entry is gone; a rollback
  // moves the flag and its pin, and the entry stays out (a kill switch now). Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below.
  // COMMAND_CENTER_PORTFOLIO_HUB_ENABLED intentionally ABSENT: the portfolio hub (spec
  // docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md, ruling PH-20) flipped true in its own flip PR (build
  // prompt of 30 Nov 2026, after the cumulative review, the round before the flip and Amendment F) — the deliberate flip
  // drops it here in the same commit, per the guard's own "if DELIBERATE" instruction. Only a player with an idea book
  // gets the book layout; everyone else keeps today's hub. Its pin in commandCenterPortfolioFlags.test.js asserts the live
  // true value AND, turned around, that this entry is gone; a rollback of the literal moves the flag and its pin, and the
  // entry stays out (a kill switch now). Re-adding it while it ships true fails the DARK_BY_DESIGN integrity test below.
  EDITORIAL_REVIEW_ENABLED:
    'Wire runway step 5 — flips after WIRE_WRITES_ENABLED (first Sunday after writes)',
  // COMPOSITION_EPOCH_FENCE_ENABLED intentionally ABSENT: it flipped true at
  // ACTIVATION_RUNBOOK step 1.1 (api/_utils/compositionConfig.js) — the
  // deliberate flip drops it here in the same change, per the guard's own "if
  // DELIBERATE" instruction. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below. It is now LOAD-BEARING and never
  // lowers (A48 / §2 review F5); deactivation is rollbackActivationRecord.
  COMPOSITION_MIGRATION_FEED_ENABLED:
    'identityMigration feed gate — dark until composition activation',
  COMPOSITION_DISPLAY_ENABLED:
    'the one client-consumed composition flag — dark until activation (legacy copy is byte-identical when off)',
  // Spec 1 mandate substrate LIT at activation step 3 (Flip PR #1): the master
  // gate + eval + close + founder-create flipped true and were dropped from
  // DARK_BY_DESIGN here in the same commit (the guard's "if DELIBERATE"
  // instruction; the integrity test below reds if a lit flag is left listed).
  // Rollover and dormancy stay dark below.
  MANDATE_ROLLOVER_ENABLED:
    'Spec 1 rollover sweep (§5.3) — built P4; flips only after a founder preview smoke',
  // TICK_STAMPS_ENABLED intentionally ABSENT: it flipped true on 2026-09-10
  // (src/config/featureFlags.js) in the founder's own PR after B1 merged — the
  // deliberate flip drops it here in the same change, per the guard's own "if
  // DELIBERATE" instruction. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below. Its pin in tickStampsFlags.test.js now
  // asserts the live true value. The smoke is the first stamped PRODUCTION
  // check: crons do not run on preview, so this flip shows nothing until the
  // founder merges and deploys. The flag-off golden keeps its own explicit
  // false mock and did not move with the flip.
  SHOW_IT_ENABLED:
    'Phase C — Show it, the research path (D-116 → D-122): the route, the research chip and the three doors. Built dark; flips in the founder\'s own one-line PR after the build merges, with Vercel preview as the smoke surface. Flag-off the route 404s, no chip label resolves and the grounded prompt is byte-identical (research.dark.test.js)',
  // PROFIT_TARGET_EXECUTOR_ENABLED intentionally ABSENT: it flipped true in the
  // Asks 1+3 joint-flip PR (R10: the executor + R11 suppression pass light WITH
  // Ask 1's enforcement-true prompt copy — never alone). The deliberate flip
  // drops it here in the same change, per the guard's own "if DELIBERATE"
  // instruction; agentGuardrails.pairing.test.js now pins the live true value.
  // Re-adding it while it ships true fails the DARK_BY_DESIGN integrity test
  // below.
  MANDATE_DORMANCY_DOWNSHIFT_ENABLED:
    'Spec 1 dormancy downshift (§6.5) — trading/close never downshift; flips only after a founder preview smoke',
  AGENT_FORM_LAB_ENABLED:
    'Agent form build S0 — the lab page where the armored forms\' frame budget is decided on the founder\'s iPhone. Stays false on main: it is flipped only on a never-merge smoke branch ("SMOKE ONLY, NEVER MERGE") for the Vercel preview; flag-off App folds the lab away (agentFormLabFlags.test.js)',
  // AGENT_FORM_HUB_ENABLED, AGENT_FORM_BATTLE_ENABLED and AGENT_FORM_LEAGUE_ENABLED intentionally ABSENT: the three flipped
  // true together in the flags-on PR (founder ruling F1, Oct 30, 2026) — the deliberate flip drops them here in the same
  // commit, per the guard's own "if DELIBERATE" instruction. Their pins in agentFormFlags.test.js assert the live true
  // values AND, turned around, that these entries are gone. They stay as kill switches (F2): a rollback moves the flag
  // and its pin, and the entry here stays out, because the flag is now a live kill switch, not dark by design.
  // AGENT_FORM_LAB_ENABLED stays listed above. Re-adding one while it ships true fails the DARK_BY_DESIGN integrity test
  // below.
  // PER_GAME_LOADOUT_ENABLED and AGENT_FORM_ARMORY_ENABLED intentionally ABSENT: LIVE — TRUE since the armory flip, in
  // the same commit (founder rulings FL1 and FL2, Nov 7, 2026), and both stay as kill switches. The rollback is two
  // steps: PER_GAME_LOADOUT_ENABLED alone back to false returns A1's armory with one loadout; both back to false returns
  // the app as it was before the flip. The armory never goes off while per-game loadouts are on (the pin row). A
  // rollback moves a flag and its pin; the DARK_BY_DESIGN entry stays out. Their pins in perGameLoadoutFlags.test.js and
  // agentFormFlags.test.js assert the live values AND, turned around, that these entries are gone. Re-adding one while
  // it ships true fails the DARK_BY_DESIGN integrity test below.
  COMMAND_CENTER_SYNC_ENABLED:
    'Command Center Sync Pass 1 — the Desk, the phase slots and the Huddle tab label; read-only, flips in its own PR after a founder preview smoke, never a build PR',
  // COMMAND_CENTER_HUB_ENABLED intentionally ABSENT: the Command Center hub
  // (spec V1.2, slices S0–S8) flipped true on 2026-10-28 in the founder's own
  // flip PR — the deliberate flip drops it here in the same commit, per the
  // guard's own "if DELIBERATE" instruction. Its pin in
  // commandCenterHubFlags.test.js asserts the live true value AND, turned
  // around, that this entry is gone — a rollback (the revert of that commit)
  // moves both back together. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below.
  // COCKPIT_2B_ENABLED intentionally ABSENT: Cockpit Build 2b (spotlight,
  // commands and "Who comes in?" — docs/COCKPIT_BUILD2B_SPEC_V1_0.md, contract
  // Amendment D) flipped true in the founder's flip PR (spec §10.2) — the
  // deliberate flip drops it here in the same commit, per the guard's own "if
  // DELIBERATE" instruction. Its pin in cockpit2bFlags.test.js asserts the
  // live true value AND, turned around, that this entry is gone — a rollback
  // (spec §10.3) moves both lines back together. Re-adding it while it ships
  // true fails the DARK_BY_DESIGN integrity test below.
  WEEKLY_LADDER_PLACEMENT_ENABLED:
    'Weekly ladder placement points on the monthly board — built dark; flips only after a founder preview smoke (flag flip is its own one-line PR)',
  // LEAGUE_FUSE_HERO_ENABLED intentionally ABSENT: it flipped true in its own
  // one-line flip PR, over a weekend between tournaments — the deliberate flip
  // drops it here in the same change, per the guard's own "if DELIBERATE"
  // instruction, and leagueBattleviewFlags.test.js now pins the live true value.
  // Re-adding it while it ships true fails the DARK_BY_DESIGN integrity test
  // below. ClimbArena stays mounted behind the flag as the rollback path; its
  // removal is a separate, later PR.
  PREOPEN_PHASE_ROUTING_ENABLED:
    'pre-open display routing (spec V2.1) — display-only; flips only after a founder preview smoke of the 9:30 transition',
  ARCHETYPE_VECTORS_V2_ENABLED:
    'Archetype Rank Interface V2 (spec V1.3) — the V2 scorer ships dark for the observation window; flips in its own §7 PR after spec §6 passes, with the P-3 version bumps, never a build PR',
  ARCHETYPE_REFRESH_MENU_ENABLED:
    'BaggerBomb archetype hot-bench membership — dark until the founder reviews the real-data menu dry run in BAGGERBOMB_ARCHETYPE_REFRESH_REVIEW_20261018.md §7; flip in a separate PR, moving the pin and removing this entry together; crons do not run on preview',
  // BATTLE_VIEW_CHARACTER_PANE_ENABLED intentionally ABSENT: it flipped true on
  // 2026-09-07 (src/config/featureFlags.js) in its own deliberate one-line PR
  // after the founder's A3.5 preview smoke on `smoke/character-pane` — the
  // deliberate flip drops it here in the same change, per the guard's own "if
  // DELIBERATE" instruction. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below. Its pin in characterPaneFlags.test.js
  // now asserts the live true value, and so does that file's accessor row,
  // which this guard does not scan (it reads the constant, not the accessor).
  // The nesting SURVIVES the flip: the pane is isBattleViewControllerOn() &&
  // this flag, so a controller rollback darkens the pane with it.
  // BATTLE_VIEW_CONTROLLER_ENABLED intentionally ABSENT: it flipped true on
  // 2026-09-04 (src/config/featureFlags.js) in its own deliberate one-line PR
  // after the founder's preview smoke — the deliberate flip drops it here in
  // the same change, per the guard's own "if DELIBERATE" instruction. That
  // commit also deleted the ?battleViewController=1 smoke override, so the
  // accessor is the flag and nothing else (flip, pin and override travel
  // together — the ?fuseHero=1 precedent). Re-adding it while it ships true
  // fails the DARK_BY_DESIGN integrity test below. Its pin in
  // battleViewControllerFlags.test.js now asserts the live true value.
  // COMMAND_CENTER_SYNC_ENABLED (the dashboard Desk) is a SEPARATE runway and
  // stays listed below — this flip said nothing about it.
  ELIGIBILITY_ATTESTATION_ENABLED:
    'Backing Beta PR 0 — the eligibility attestation route (spec V1.3 §12, D-z), a platform primitive built dark; flips with BACKING_BETA_ENABLED in the founder\'s own flip PR after every §11 gate (counsel\'s copy in place, the eligibility rules deployed), never a build PR. Flag-off the route 404s after auth (attest.dark.test.js)',
  DIRECTIVE_FIT_CHECK_ENABLED:
    'The directive fit check (Phase 0: docs/audits/20260915_PHASE0_DIRECTIVE_GATE.md) — ONE flag over ONE mechanism in two halves that must switch together: the prompt asks the model to QUOTE the canonical text of the id it selects (the annotated menu + the confirmation-rule acknowledgement) and the gate REQUIRES that quote before it commits (the fit_mismatch deliberate null). Built dark; flips in the founder\'s own one-line PR after a Vercel preview smoke, never a build PR. Flag-off every prompt byte and every gate outcome is byte-identical to the pre-build commit (voiceLayerPrompt.fitCheck.test.js / directiveGate.fitCheck.test.js, against goldens captured from it). The three forensics fields on the gate record are NOT behind this flag — they are additive and always on',
  BACKING_BETA_ENABLED:
    'Backing Beta PR 1–5 — the whole backing layer (spec V1.3 §12), built dark across five PRs; flips with ELIGIBILITY_ATTESTATION_ENABLED in the founder\'s own flip PR after every §11 gate (as amended by Amendment A §A7), never a build PR. PR 1 added NO door (foundation only); PR 2 lands the first two — POST /api/tournament/backing-stake and GET /api/tournament/backing-pools — both reading the flag at CALL time, AFTER auth, and both covered by backing-stake.dark.test.js; PR 3–5 add theirs',
  SHADOW_ASSEMBLY_ENABLED:
    'DR-10 stage-1 shadow corpus — dark since 2026-09-12: its only consumer (the offline scripts/paired-eval-harness.js) ran once for the DR-13 flip, the manifest-read migration it was built to gate has no build, and the capture cost three unbounded awaits before the battle write. The historical corpus stays queryable. A re-flip needs a fresh-corpus brief that also bounds the capture, in its own founder flip PR',
  EVAL_DEFERRED_BEAT_ENABLED:
    'Eval-cron instrumentation D3 (docs/audits/20260923_BUILD_EVAL_DEFERRED_BEAT.md) — the `check_deferred` status-feed beat for each battle the evaluation loop did not reach (cap 25 per run, ≥ 5 s of the hard ceiling left) and its tape line. Built dark; flips in the founder\'s own flip PR, never a build PR, and only after the flip prerequisites its docstring and the build report §13 list (a copy ruling, a ruling on repeated beats, the other status-feed readers). The flip moves the pin in evalDeferredBeatFlags.test.js to true AND turns that file\'s registration row around to assert this entry is gone. Crons do not run on preview: the first beat is seen only in production. The run document agentEvalRuns/{runId} is NOT behind this flag — it is always on',
  EODHD_FETCH_GUARD_ENABLED:
    'Capacity Build 1 Part 2 (docs/audits/20261115_BUILD_EVAL_CAPACITY_1.md) — the EODHD fetch guard in marketDataCache.js: a 10 s timeout per request and a process-wide limit of 32 in flight. Built dark; flip 1 of the capacity lane, in its own PR, after at least one session\'s baseline from the run record\'s new `eodhd` block. The flip moves the pin in evalCapacityFlags.test.js to true and drops this entry in the same commit. The request COUNTS are not behind this flag — they are live from merge',
  // EVAL_MARKET_DATA_CUTS_ENABLED intentionally ABSENT: the capacity lane's
  // market-data cuts flipped true 2026-11-20 (founder ruling S-5, flip order
  // cuts → guard → K = 2) — the deliberate flip drops it here in the same
  // commit. Its pin in evalCapacityFlags.test.js now asserts true AND, turned
  // around, that this entry is gone; a rollback moves both back together.
  // FILM_TAPE_WRITE_ENABLED intentionally ABSENT: the Film Room A1 tape writer
  // flipped true 2026-10-01 (founder-cited, Flash) — the deliberate flip drops
  // it here in the same commit, per the guard's own "if DELIBERATE"
  // instruction. Its pin in filmTapeFlags.test.js now asserts the live true
  // value AND, turned around, that this entry is gone — a rollback moves both
  // lines back together. The Film Room screen gate is FILM_ROOM_V2_MODE
  // (below).
  SETUP_MENU_LABELS_ENABLED:
    'Measured Trend Evidence Slice 2 — dated setup labels on the candidate menu of each in-scope tick\'s permanent record, and the seventh reflections tenant that acquires them (spec docs/design/20261107_P3_SLICE2_BUILD_SPEC_DRAFT_V2.md as amended by the kickoff\'s Corrections A–D; build report docs/audits/20261107_BUILD_SETUP_MENU_LABELS.md). Built dark: with it false no read starts, the record has no setupMenu key and the cron response is byte-identical. Flips only in the founder\'s own PR, never a build PR, after ID-1\'s first census week is recorded complete, D-6 (the provider budget authority) is resolved, and the setupMenuLabelState rules and its index exemption are published. The flip moves the pin in setupMenuLabelsFlags.test.js to true and drops this entry in the same commit',
  // SETUP_EVIDENCE_SWEEP_ENABLED intentionally ABSENT: the chart evidence sweep flipped true in PR C,
  // the switch (spec docs/specs/CHART_EVIDENCE_SPEC_V1.md §5) — the deliberate flip drops it here in the
  // same commit, per the guard's own "if DELIBERATE" instruction. Its pin in setupEvidenceSweepFlags.test.js
  // asserts the live true value AND, turned around, that this entry is gone — a rollback moves both back.
  RESPONSE_FORK_ATTRIBUTION_ENABLED:
    'Cockpit Build 1a (spec §11, Astra B1R2-9) — the response-fork hook\'s CAUSAL attribution ("In response to …"). Build 1a records prompt inclusion only; the causal field needs the round-3 declarations schema + nudge and its replay gate, then flips in the founder\'s own one-line PR, never a build PR. The flip moves the pin in cockpitFlags.test.js to true AND removes this entry in the same commit',
  // COCKPIT_UI_ENABLED intentionally ABSENT: the cockpit screen flipped true in
  // the founder's flip PR (Build 2a spec §10.3, with CALL_RECORDS_MODE 'on') —
  // the deliberate flip drops it here in the same commit, per the guard's own
  // "if DELIBERATE" instruction. Its pin in cockpitUiFlags.test.js asserts the
  // live true value AND, turned around, that this entry is gone — a rollback
  // moves both lines back together.
  // FILM_ROOM_V2_MODE intentionally ABSENT, and it must stay absent: Amendment
  // E (BA-40) replaced the boolean FILM_ROOM_V2_ENABLED, which was registered
  // here, with a STRING TRI-STATE ('off' | 'allowlist' | 'on'), so buildFlagMap
  // above never sees it (the scan is `*_ENABLED = true|false`) and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway — the
  // ANTICIPATION_THRESHOLD_LINT_MODE precedent; filmTapeFlags.test.js asserts
  // both halves.
  //   Runway: the Film Room v2 screen (A2) and the hub helper's Stage 3, per
  //   battle owner. 'off' is the legacy screen byte-identical and Stage 1.
  //   'allowlist' admitted only owners the cockpit's server-side allowlist
  //   admits (GET /api/agent/cockpit-status) — PR #950. 'on' is CURRENT
  //   (2026-10-11, its own founder PR): v2 and Stage 3 for every battle.
  //   Never a build PR; each step moves the pin row in filmTapeFlags.test.js
  //   in the same commit (BUILD_RULES §2), and the step to 'on' turned around
  //   film-tape-flip.live.test.js's hub-helper tripwire row. Rollback: one
  //   line back to 'allowlist', with the pin row and the tripwire row.
  // FILM_ROOM_CARDS_MODE intentionally ABSENT, and it must stay absent: the
  // Film Room's take-home card (Build B spec §7; Amendment G RG-2) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') after the FILM_ROOM_V2_MODE pattern,
  // so buildFlagMap never sees it and the integrity test below would fail the
  // key outright. Noted HERE so a flip is loud in the place a reader looks for
  // the dark runway; filmRoomCardsFlags.test.js asserts both halves.
  //   Runway: 'allowlist' is CURRENT (2026-10-29, the founder's flip PR #1013;
  //   'off' from B2, 2026-10-21, until then): cards only for owners the
  //   cockpit's server-side allowlist admits (the same cockpit-status
  //   verdict); everyone else is the v2 screen byte-identical to the build's
  //   base, and both card endpoints 404 disabled for them. 'on' is every
  //   owner. Each step is its own founder PR after the `plays` rules and the
  //   `tape (ownerId, etDate)` index are deployed (RG-7), never a build PR;
  //   each step moves the pin row in filmRoomCardsFlags.test.js in the same
  //   commit (BUILD_RULES §2). Rollback: one line back a step — 'allowlist'
  //   → 'off' — with its pin row.
  // RESEARCH_MODAL_BOMB_MODE intentionally ABSENT, and it must stay absent:
  // Research Modal Build A's Bomb mode (spec
  // docs/specs/RESEARCH_MODAL_BUILD_A_BOMB_MODE_SPEC_V1.md §4.1) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') in its own module,
  // src/config/researchModalFlags.js, after the FILM_ROOM_CARDS_MODE pattern,
  // so buildFlagMap never sees it and the integrity test below would fail the
  // key outright. Noted HERE so a flip is loud in the place a reader looks for
  // the dark runway; researchModalFlags.test.js asserts both halves.
  //   Runway: 'on' is CURRENT (the founder's flip PR, 2026-11-11): every
  //   in-battle mount gets Bomb mode; every other mount loses the 💣 pill and
  //   the Bomb tab. Before it, 'allowlist' (PR #1035, 2026-11-08: per agent
  //   battle, the cockpit-status verdict, the founder and FT_QA) and 'off'
  //   (Build A, PR #1031). Never a build PR; each step moves the pin row in
  //   researchModalFlags.test.js in the same commit (BUILD_RULES §2).
  //   Rollback: a kill switch: roll back one step at a time ('on' →
  //   'allowlist' → 'off') by moving the literal and its pin together; every
  //   mode-off arm stays in the code until the cleanup PR, after 'on' has run
  //   in production.
  // RESEARCH_MODAL_SHEET_MODE intentionally ABSENT, and it must stay absent:
  // Research Modal Build C's sheet in battle (spec
  // docs/specs/RESEARCH_MODAL_BUILD_C_SHEET_SPEC_V1.md §4.1) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') beside RESEARCH_MODAL_BOMB_MODE in
  // src/config/researchModalFlags.js, so buildFlagMap never sees it and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway;
  // researchModalSheetFlag.test.js asserts both halves.
  //   Runway: 'off' ships with Build C (dark). 'allowlist' (the founder and
  //   FT_QA, per agent battle by the cockpit-status verdict) and then 'on' are
  //   each their own one-line founder PR after merge, never a build PR; each
  //   step moves the pin row in researchModalSheetFlag.test.js in the same
  //   commit (BUILD_RULES §2). Rollback: one step back with its pin row.
  // BATTLE_RESEARCH_MODE intentionally ABSENT, and it must stay absent: Battle
  // Research Slice 1 (spec docs/specs/BATTLE_RESEARCH_SLICE1_SPEC_V1.md BRS-3)
  // is a STRING TRI-STATE ('off' | 'allowlist' | 'on') beside the shell's flag
  // in src/config/researchModalFlags.js, so buildFlagMap never sees it and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway;
  // battleResearchFlag.test.js asserts both halves.
  //   Runway: 'off' ships with the engine and surface builds (PRs A and B,
  //   dark); 'allowlist' is PR C; 'on' is its own one-line founder PR after
  //   the live checklist. Each step moves the pin row in
  //   battleResearchFlag.test.js in the same commit (BUILD_RULES §2).
  //   Rollback: one step back with its pin row.
  // CHART_READ_MODE intentionally ABSENT, and it must stay absent: the chart's
  // evidence read (spec docs/specs/CHART_EVIDENCE_SPEC_V1.md RR-7) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') beside the shell's flag in
  // src/config/researchModalFlags.js, so buildFlagMap never sees it and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway;
  // chartReadFlag.test.js asserts both halves.
  //   Runway: 'off' shipped with the read-route build (PR A, dark): the route
  //   answers 404 chart_read_unavailable to every caller before any record
  //   read. CURRENT: 'allowlist' (the Chart view's read build, PR C, 18 Nov
  //   2026). 'allowlist' (per player, the cockpit allowlist) and then 'on' are
  //   each a one-line founder PR, never a build PR, after the daily sweep has
  //   filled records and the Chart view's read is built. Each step moves the
  //   pin row in chartReadFlag.test.js in the same commit (BUILD_RULES §2).
  //   Rollback: one step back with its pin row.
  // CHART_LEVELS_MODE intentionally ABSENT, and it must stay absent: the setup's
  // levels (build prompt of 3 Dec 2026, LV-1; spec docs/specs/
  // CHART_READ_SPEC_V1.md V1.3) is a STRING TRI-STATE ('off' | 'allowlist' |
  // 'on') beside CHART_READ_MODE in src/config/researchModalFlags.js, so
  // buildFlagMap never sees it and the integrity test below would fail the key
  // outright. Noted HERE so a flip is loud in the place a reader looks for the
  // dark runway; chartLevelsFlag.test.js asserts both halves.
  //   Runway: 'off' shipped with the levels build (PR B, dark): no card, no Levels
  //   tab, no plan line. CURRENT: 'allowlist' (the cockpit allowlist), that
  //   build's PR C, 3 Dec 2026;
  //   'on' a later one-line founder PR, never a build PR. Each step moves the pin
  //   row in chartLevelsFlag.test.js in the same commit (BUILD_RULES §2).
  //   Rollback: one step back with its pin row.
  // SHARED_RESEARCH_MODE intentionally ABSENT, and it must stay absent: Shared
  // Research "Work an idea" (spec docs/specs/
  // 20261109_SHARED_RESEARCH_B1_B2_BUILD_SPEC_V1_2.md §6.1, §6.2) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') in its own module,
  // src/config/sharedResearchFlags.js, so buildFlagMap never sees it and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway;
  // sharedResearchFlags.test.js asserts both halves.
  //   Runway: 'off' ships with B1 (the server, dark): every action and read
  //   answers 404 disabled before auth. 'allowlist' (the founder and FT_QA, the
  //   cockpit allowlist AND idea-record admission) after B1, B2 and the rules
  //   deployment; then 'on' after one clean allowlist week and the framework's
  //   idea-record admission. Each step is its own one-line founder PR, never a
  //   build PR, and moves the pin row in sharedResearchFlags.test.js in the same
  //   commit (BUILD_RULES §2). Rollback: one step back with its pin row.
  // SHARED_RESEARCH_BUILDER_MODE intentionally ABSENT, and it must stay absent:
  // the thesis builder's switch (Amendment B, docs/specs/
  // 20261116_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_B_THESIS_BUILDER.md §B2) is a
  // STRING ('off' | 'on') in the same module, src/config/sharedResearchFlags.js,
  // so buildFlagMap never sees it. It decides only the shape a NEW investigation
  // is stamped with at `open`. Runway: 'off' with B3 (the server, dark) and B4
  // (the client, dark); then one founder PR to 'on' after B4 merges, moving the
  // pin row in sharedResearchFlags.test.js in the same commit (BUILD_RULES §2).
  // Rollback: back to 'off' with its pin row; open builder sessions keep working.
  // SHARED_RESEARCH_UNIVERSE_MODE intentionally ABSENT, and it must stay absent:
  // the research universe's switch for Work an idea (research universe Build 3b,
  // rulings RU-17 to RU-22) is a STRING ('off' | 'founder' | 'on') in the same
  // module, src/config/sharedResearchFlags.js, so buildFlagMap never sees it. It
  // decides only which list a NEW investigation is stamped with at `open`.
  // Runway: 'off' with Build 3b (PR B, dark); 'founder' from its own one-line PR
  // (PR C); 'on' LIVE from its own one-line PR (beta task 1.3). Each step moves
  // the pin row in sharedResearchFlags.test.js
  // in the same commit (BUILD_RULES §2). Rollback: one step back with its pin row;
  // open research investigations keep their stamp.
  // SHARED_RESEARCH_QUESTIONS_MODE intentionally ABSENT, and it must stay absent:
  // the five questions' switch for the thesis builder (Amendment C, docs/specs/
  // 20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md N-1) is a
  // STRING ('off' | 'on') in the same module, src/config/sharedResearchFlags.js,
  // so buildFlagMap never sees it. Off, nothing changes; on, it frames every
  // builder session around five questions (no stamp). Runway: 'off' with B7a (the
  // server, dark) and B7b (the screen, dark); then the founder's own one-line PR to
  // 'on' after B7b and the phone walk, moving the pin row in
  // sharedResearchFlags.test.js in the same commit (BUILD_RULES §2). Rollback: back
  // to 'off' with its pin row.
  // SHARED_RESEARCH_FORM_MODE intentionally ABSENT, and it must stay absent: the
  // research form's switch (beta task 1.2, slice A) is a STRING ('off' | 'allowlist')
  // in the same module, src/config/sharedResearchFlags.js, so buildFlagMap never
  // sees it. Off, the form action answers as an unknown action and nothing else
  // changes. Runway: 'off' with slice A (the server and its exam, dark) and slice B
  // (the screen, dark); then the founder's own one-line PR to 'allowlist', moving
  // the pin row in sharedResearchFlags.test.js in the same commit (BUILD_RULES §2).
  // Rollback: back to 'off' with its pin row.
  // EXPLORE_MODE intentionally ABSENT, and it must stay absent: Explore, the
  // front page of Search (spec docs/specs/
  // 20261121_EXPLORE_BUILD_1_SPEC_V1_1.md §6), is a STRING TRI-STATE
  // ('off' | 'allowlist' | 'on') in its own module, src/config/exploreFlags.js,
  // so buildFlagMap never sees it and the integrity test below would fail the
  // key outright. Noted HERE so a flip is loud in the place a reader looks for
  // the dark runway; exploreFlags.test.js asserts both halves.
  //   Runway: 'off' ships with Build 1 (dark): the Search page, its tabs and
  //   the nav are today's, the research read is never made and no Explore
  //   chunk is requested. 'allowlist' (the players the Work an idea read
  //   admits) after the two rules blocks and the stories index are deployed
  //   and the AI-buildout stories are published; then 'on'. Each step is its
  //   own one-line founder PR, never a build PR, and moves the pin row in
  //   exploreFlags.test.js in the same commit (BUILD_RULES §2); the 'on' step
  //   also reconciles the nav label rows of leagueHide.nav.jsdom.test.jsx,
  //   which list the entry as "Search". Rollback: one step back with its pin row.
  // EXPLORE_COMPARE_ROUTE intentionally ABSENT, and it must stay absent: Explore
  // Build 2's compare switch (spec docs/specs/
  // 20261125_EXPLORE_BUILD_2_SPEC_AMENDMENT_B.md §6, B-9) is a boolean that is
  // not an *_ENABLED name, in src/config/exploreFlags.js, which is not one of
  // FLAG_SOURCE_MODULES, so buildFlagMap never sees it. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway; exploreFlags.test.js
  // asserts both halves (the false pin, and this note).
  //   Runway: false ships with Build 2 (dark): it changes words only, and the
  //   panel says what the investigation that exists does. The compare build
  //   (the one that makes the compare investigation real) sets it true in its
  //   own commit, moving the pin row in exploreFlags.test.js (BUILD_RULES §2).
  //   Rollback: back to false with its pin row.
  // PRACTICE_FIELD_MODE intentionally ABSENT, and it must stay absent: the
  // Practice Field's idea book (build T1a-1 + T1c, report
  // docs/audits/20261113_BUILD_T1A1_T1C_IDEA_BOOK_ACCOUNTING.md) is a STRING
  // TRI-STATE ('off' | 'allowlist' | 'on') in its own module,
  // src/config/practiceFieldFlags.js, so buildFlagMap never sees it and the
  // integrity test below would fail the key outright. Noted HERE so a flip is
  // loud in the place a reader looks for the dark runway;
  // practiceFieldFlags.test.js asserts both halves.
  //   Runway: 'off' ships with T1a-1 (dark): no Practice Field code path runs
  //   in any cron, no book can be created, no idea admitted, and the Film
  //   Room's seam answers "no book" without a read. 'allowlist' (the cockpit's
  //   server-side allowlist) and then 'on' are each their own one-line founder
  //   PR, never a build PR, after T1a-2's owner rules and index exemption are
  //   deployed; each step moves the pin row in practiceFieldFlags.test.js in
  //   the same commit (BUILD_RULES §2). Rollback: one step back with its pin
  //   row. Whatever the value, a book of kind 'idea_book' is never touched by
  //   a quarterly Mandate path (api/_utils/mandateBookKind.js).
  // ACTIVATION_EVIDENCE_ENABLED intentionally ABSENT: the ID-1 activation observer
  // flipped true on 2026-11-06 in the founder's own flip PR (flip checklist:
  // docs/audits/20261106_BUILD_ACTIVATION_OBSERVER_REVIEW_FIXES.md §11) — the
  // deliberate flip drops it here in the same commit, per the guard's own "if
  // DELIBERATE" instruction. Its pin in activationEvidenceFlags.test.js asserts the
  // live true value AND, turned around, that this entry is gone — a rollback moves
  // the flag line and both rows back together. Re-adding it while it ships true
  // fails the DARK_BY_DESIGN integrity test below.
  // DRB_HUDDLE_ENABLED intentionally ABSENT: the Huddle turned on in code on
  // 2026-11-10 in the S1.1 PR (Amendment E §E7, docs/specs/
  // 20261110_HUDDLE_S1_BUILD_SPEC_V1_1_AMENDMENT_E.md) — for a named cohort only:
  // HUDDLE_PLAYER_UIDS fails closed (unset or empty is no one), so with no cohort
  // every server path and the hub behave as the flag off but for the morning
  // huddleRuns marker. The deliberate flip drops it here in the same commit, per
  // the guard's own "if DELIBERATE" instruction. Its pin in huddleFlags.test.js
  // asserts the live true value AND, turned around, that this entry is gone — a
  // rollback moves the flag line and both rows back together. The public flip
  // (every player) still waits for S2–S4 (concept R-10).
  SHADOW_CPU_QUOTE_INTEGRITY_ENABLED:
    'Shadow vs CPU quote integrity (SHADOW_CPU_PLACEHOLDER_PRICE_SPEC_V1_6.md; build record docs/audits/20261002_SHADOW_CPU_QUOTE_INTEGRITY_BUILD_REVIEW.md) — built dark; the producer metadata (quoteOrigin, the stock isFallback marker) ships live while this stays false. Flips only in the founder\'s own PR, never a build PR, and no earlier than the first regular US market open after the founder confirms the complete additive metadata path is live in production (R-11). The flip moves the pin in shadowCpuQuoteIntegrityFlags.test.js to true and drops this entry in the same commit; no URL, localStorage or environment override exists',
  // HYPOTHESIS_RECORDS_ENABLED intentionally ABSENT: the record slice (Pilot
  // P1a, P2, P1b) flipped true on 2026-10-09 in the founder's flip PR (#948,
  // the four edits of the P1b report §13 step 4) — the deliberate flip dropped
  // it here in the same commit, per the guard's own "if DELIBERATE"
  // instruction. Its pin in hypothesisRecordsFlags.test.js asserts the live
  // true value AND, turned around, that this entry is gone — a rollback moves
  // the four lines back together. Re-adding it while it ships true fails the
  // DARK_BY_DESIGN integrity test below.
  // DIALOGUE_SERVER_PARSE_ENABLED intentionally ABSENT: the Pilot P1c parse
  // binding flipped true on 2026-10-28 in the founder's own flip PR (P1c Part D,
  // the four edits of the P1c report §13) — the deliberate flip drops it here
  // in the same commit, per the guard's own "if DELIBERATE" instruction. Its
  // pin in dialogueServerParseFlags.test.js asserts the live true value AND,
  // turned around, that this entry is gone — a rollback moves the four lines
  // back together. Re-adding it while it ships true fails the DARK_BY_DESIGN
  // integrity test below.
  // ANTICIPATION_THRESHOLD_LINT_MODE intentionally ABSENT, and it must stay
  // absent: it is a STRING TRI-STATE ('off' | 'shadow' | 'on'), so buildFlagMap
  // above never sees it (the scan is `*_ENABLED = true|false`) and the
  // integrity test below would fail the key outright. Noted HERE anyway so a
  // flip is loud in the place a reader looks for the dark runway — the
  // VOICE_GROUNDING_MODE precedent, which is asserted absent by its own suite.
  //   Runway: the threshold lint (docs/audits/20260915_PHASE0_SIGNAL_LANGUAGE.md
  //   §7.2 shape 2) — a lint that rejects an agent's "I'll act if X" promise
  //   when X is a signal that check did not hold. Ships 'off' (dark, today's
  //   path byte-identical); 'shadow' measures without dropping; 'on' drops the
  //   failing candidate from both persistence sites. Each flip is its own
  //   one-line founder PR after a live battle's shadow read, never a build PR,
  //   and each moves the pin row in anticipationThresholdLintFlags.test.js in
  //   the same commit (BUILD_RULES §2).
  // CRYPTO_SLOT_PROMPT_ENABLED intentionally ABSENT: the Crypto Slot paragraph,
  // the v2 per-check line and the RISK STATUS annotation flipped true on
  // 2026-10-14 in their own commit (docs/audits/20261014_BUILD_CRYPTO_SLOT_CHECK_LINE.md
  // §8, after Fable's rulings in §10) — the deliberate flip drops it here in
  // the same commit, per the guard's own "if DELIBERATE" instruction. Its pin
  // in cryptoSlotPromptFlags.test.js now asserts the live true value.
  // Re-adding it while it ships true fails the DARK_BY_DESIGN integrity test
  // below.
  PLAN_WAKE_ENABLED:
    'What wakes research (beta task 3.1, build record docs/audits/20261221_PLAN_WAKE_SESSION2_BUILD.md): with it off the nightly job answers skipped before it takes a Firestore handle, and a "check now" request is refused before any read. A wake asks for a paid check, which is task 3.2\'s: it turns on in its own pull request once 3.2 is ready, which drops this entry in the same commit.',
  PLAN_WAKE_MOVES_ENABLED:
    'The price-move wake (rule version plan-wake/2, build record docs/audits/20261223_PLAN_WAKE_MOVES_BUILD.md): with it off the nightly job makes no read of the stored price facts and decides every night exactly as rule version 1 did. The stored fact fires on about one night in forty for a stock; the line to wake on goes to Astra first. It turns on in its own pull request, after PLAN_WAKE_ENABLED and task 3.2 are on, which drops this entry in the same commit.',
  PLAN_CHECK_ENABLED:
    'The check on a followed plan (beta task 3.2, build record docs/audits/20261223_PLAN_CHECK_SESSION2_BUILD.md): with it off the nightly job answers skipped before it takes a Firestore handle or makes a request. A check sets a player\'s money aside, may make up to two paid model steps, and changes a plan; Gate B (the paid sitting, session 3) has not been read. It turns on in its own pull request, after the wake job is on, the rules are deployed and the founder says so. The flip sets the literal to true with its paragraph in planCheckFlags.js, moves planCheckFlags.test.js and plan-check.dark.test.js, and drops this entry, in ONE commit (BUILD_RULES §2).',
  DIRECTION_PLANS_JOB_ENABLED:
    'The job that finishes a run after the app closes (plans from a direction, session 3, build record docs/audits/20261223_DIRECTION_PLANS_SESSION3_BUILD.md): with it off the job answers skipped before it takes a Firestore handle, and every run answers finishesAlone false, so the Plans tab asks the player to stay. Its steps are paid research taken with nobody watching: the founder turns it on, in a pull request of its own, which drops this entry in the same commit.',
  PLAN_PATTERN_STATE_ENABLED:
    'The pattern\'s state on a followed plan\'s short row (the plan thread\'s page of 31 Dec 2026, part 1; build record docs/audits/20261231_PLAN_PATTERN_STATE_ON_THE_ROW.md): with it off the route hands the tab\'s read no pattern rule, so no pattern read begins, no timer is set, the tab\'s answer is byte for byte what it was, and the screens draw nothing new. The founder reads the lines on the screen before it turns on and may change a line then. It flips in its own pull request, never a build PR; the flip moves the pin in planPatternStateFlags.test.js and the dark rows that name the switch in the same commit (BUILD_RULES §2). Rollback: back to false with those rows.',
  PLAN_TRACKED_NUMBERS_ENABLED:
    'The tracked numbers of a followed plan ("Feel alive", part B, page 1; the plan thread\'s page of 1 Jan 2027; build record docs/audits/20270102_PLAN_TRACKED_NUMBERS.md): with it off the route hands the tab\'s read no rule for them, so no read of theirs begins, no timer is set, and the tab\'s answer is byte for byte what it was. No screen draws the piece yet (page 2), and the plan thread reads the numbers of real plans before it turns on. It flips in its own pull request, never a build PR; the flip moves the pin in planTrackedNumbersFlags.test.js and the dark rows that name the switch in the same commit (BUILD_RULES §2). Rollback: back to false with those rows.',
  // PLAIN_LINES_MODE intentionally ABSENT, and it must stay absent: the switch of
  // the plain warning sign and the plain question (plain plan ideas, Part B, build
  // record docs/audits/20261227_PLAIN_PLAN_LINES_BUILD.md) is a STRING TRI-STATE
  // ('off' | 'question' | 'both') in its own module, src/config/plainLinesFlags.js,
  // so buildFlagMap never sees it and the integrity test below would fail the key
  // outright. Noted HERE so a flip is loud in the place a reader looks for the dark
  // runway; plainLinesFlags.test.js asserts both halves.
  //   Runway: 'off' ships dark: no second model call after a research form
  //   finishes, nothing set aside or stored, no answer carries a plain line, every
  //   screen shows today's words. 'question' (the question alone, no plain test
  //   anywhere) or 'both' is the founder's own PR, after the exam of the words'
  //   version 2, never a build PR; it moves the pin rows in plainLinesFlags.test.js
  //   and plainLines.dark.test.js in the same commit (BUILD_RULES §2). Rollback:
  //   back to 'off' with its pin rows.
  // CONNECTIONS_MODE intentionally ABSENT, and it must stay absent: who has the
  // Connections tab in the Command Center's hub (the plan thread's pages of Dec 30,
  // 2026 and Jan 1, 2027) is a STRING TRI-STATE ('off' | 'listed' | 'everyone') in
  // its own module, src/config/connectionsFlags.js, so buildFlagMap never sees it
  // and the integrity test below would fail the key outright. Noted HERE so a flip
  // is loud in the place a reader looks for the dark runway;
  // connectionsFlags.test.js asserts both halves.
  //   Runway: it merges at 'listed', the founder's own two accounts. 'everyone' is
  //   the founder's own PR, after the founder's yes to the data file's sentences
  //   and a try of the 14 new direction texts with the model; it moves the pin row
  //   in connectionsFlags.test.js in the same commit (BUILD_RULES §2). Rollback:
  //   back to 'listed', or to 'off' (then the tab is not in the build), with its
  //   pin row.
  // SETUP_SCAN_ENABLED intentionally ABSENT: the setup scan's nightly job flipped
  // true in task 5.2's own pull request (the plan thread's prompt of 22 Dec 2026,
  // after #1212, #1214 and #1215 merged, the indexes were deployed and the nightly
  // prices held 21 Dec 2026 with its facts). The deliberate flip drops it here in
  // the same commit; its pin in setupScanFlags.test.js now asserts the live true
  // value.
  // DAILY_BARS_ENABLED intentionally ABSENT: the nightly prices flipped true in
  // task 5.1's own flip pull request (after #1197 merged and run stop 2's
  // backfill; the founder's rulings of 21 Dec 2026). The deliberate flip drops
  // it here in the same commit; its pin in dailyBarsFlags.test.js now asserts
  // the live true value.
};

// ── Build the live flag → value map from the source modules ──────────────────
// { FLAG: { value, module, line } }. Duplicate names across modules are an
// ambiguity the guard refuses to resolve silently.
function buildFlagMap() {
  const map = {};
  const dupes = [];
  for (const rel of FLAG_SOURCE_MODULES) {
    read(rel).split('\n').forEach((text, i) => {
      const m = /^export const ([A-Z][A-Z0-9_]*_ENABLED)\s*=\s*(true|false)\s*;/.exec(text);
      if (!m) return;
      const [, name, lit] = m;
      if (map[name]) dupes.push(`${name} (${map[name].module}:${map[name].line} and ${rel}:${i + 1})`);
      map[name] = { value: lit === 'true', module: rel, line: i + 1 };
    });
  }
  return { map, dupes };
}

// ── Walk every test file under src/ and api/ ─────────────────────────────────
function listTestFiles(dirRel) {
  const out = [];
  const walk = (abs) => {
    for (const ent of readdirSync(abs, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name.startsWith('.')) continue;
      const childAbs = path.join(abs, ent.name);
      if (ent.isDirectory()) walk(childAbs);
      else if (/\.test\.(js|jsx)$/.test(ent.name)) out.push(path.relative(REPO_ROOT, childAbs).split(path.sep).join('/'));
    }
  };
  walk(path.join(REPO_ROOT, dirRel));
  return out;
}
const TEST_FILES = [...listTestFiles('src'), ...listTestFiles('api')];

// A literal pin: expect( [ns.]FLAG ).toBe( true|false ). Captures the flag name
// (a `flags.`/`cfg.`/`ff.` namespace is stripped) and the literal. Restricted to
// *_ENABLED subjects — the convention every flag follows — so a local
// `const READY = true` in a test is never a false match.
const PIN_RE = /expect\(\s*(?:[A-Za-z_$][\w$]*\.)?([A-Z][A-Z0-9_]*_ENABLED)\s*\)\s*\.toBe\(\s*(true|false)\s*\)/;

function findPins(knownFlags) {
  const pins = [];
  for (const rel of TEST_FILES) {
    if (base(rel) === 'flagPinGuard.test.js') continue; // never scan the guard's own examples/comments
    read(rel).split('\n').forEach((text, i) => {
      const m = PIN_RE.exec(text);
      if (!m) return;
      const [, flag, lit] = m;
      if (!knownFlags.has(flag)) return; // not a flag from a registered module
      pins.push({ flag, file: rel, line: i + 1, literal: lit === 'true' });
    });
  }
  return pins;
}

// The comment block immediately preceding a flag's export (bounded below by the
// previous `export const`, so it never bleeds into a neighbor's docstring).
function docstringWindow(rel, exportLine) {
  const lines = read(rel).split('\n');
  let start = 0;
  for (let i = exportLine - 2; i >= 0; i--) {
    if (/^export const /.test(lines[i])) { start = i + 1; break; }
  }
  return lines.slice(start, exportLine - 1).join('\n');
}

const { map: FLAG_MAP, dupes: FLAG_DUPES } = buildFlagMap();
const KNOWN = new Set(Object.keys(FLAG_MAP));
const PINS = findPins(KNOWN);

// flag -> sorted unique basenames of the test files that pin it
const PIN_FILES_BY_FLAG = {};
for (const p of PINS) {
  (PIN_FILES_BY_FLAG[p.flag] ||= new Set()).add(base(p.file));
}

// ── Object-form (wrapper-output) pins: expect(getWireFlags()).toEqual({…}) ───
// getWireFlags() resolves several flags into a derived object (continuity and
// newsline are AND-ed with writes), so an object pin is checked KEY-BY-KEY
// against the LIVE getWireFlags() result rather than a single flag. Its sole
// live-reflecting object pin is in wireFlags.test.js; the withFlags(...) tests
// there assert sub-keys under a mock and never match the opener below.
const LIVE_WIRE_FLAGS = getWireFlags();
const WIRE_WRAPPER_OPENER = /expect\(\s*getWireFlags\(\)\s*\)\s*\.toEqual\(\s*\{/;
const WIRE_KV_LINE = /^\s*([A-Za-z_$][\w$]*)\s*:\s*(true|false)\s*,?\s*$/;

function findWireFlagObjectPins() {
  const pins = [];
  for (const rel of TEST_FILES) {
    if (base(rel) === 'flagPinGuard.test.js') continue; // never scan the guard's own examples
    const lines = read(rel).split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!WIRE_WRAPPER_OPENER.test(lines[i])) continue;
      for (let j = i + 1; j < lines.length && !/^\s*\}\s*\)/.test(lines[j]); j++) {
        const kv = WIRE_KV_LINE.exec(lines[j]);
        if (kv && kv[1] in LIVE_WIRE_FLAGS) {
          pins.push({ key: kv[1], file: rel, line: j + 1, literal: kv[2] === 'true' });
        }
      }
    }
  }
  return pins;
}
const WIRE_OBJECT_PINS = findWireFlagObjectPins();

describe('flag-pin guard — no test pins a flag against its live value (BUILD_RULES §2)', () => {
  it('resolves flag values cleanly (modules read, no duplicate names)', () => {
    expect(FLAG_DUPES, `duplicate *_ENABLED names across flag modules: ${FLAG_DUPES.join(', ')}`).toEqual([]);
    expect(Object.keys(FLAG_MAP).length, 'flag modules were not read').toBeGreaterThan(20);
  });

  it('is not vacuous — it detects real pins in bare, namespaced, and object forms', () => {
    // Anti-vacuous mutation check (BUILD_RULES §2: a row that cannot fail is not a
    // guard). A regex/walk regression that stops matching pins would make every
    // check below pass green; anchor on two PERMANENT dark-by-design tripwires
    // (kept by founder ruling, so these survive the later behavior-refactor):
    //   COMPILER_ENABLED — bare form; WIRE_WRITES_ENABLED — `flags.` namespaced.
    const found = (flag, fileFragment) => PINS.some((p) => p.flag === flag && p.file.includes(fileFragment));
    expect(found('COMPILER_ENABLED', 'compileOnSettingsChange.test.js'), 'bare-form pin not detected').toBe(true);
    expect(found('WIRE_WRITES_ENABLED', 'wireFlags.test.js'), 'namespaced (flags.) pin not detected').toBe(true);
    expect(PINS.length, 'no flag pins found at all — the walker or regex is broken').toBeGreaterThan(0);
    // Object-form (aggregate) detection must stay live too — the metricsEnabled
    // key of wireFlags.test.js's getWireFlags() toEqual is the permanent anchor.
    expect(WIRE_OBJECT_PINS.some((p) => p.key === 'metricsEnabled' && p.file.includes('wireFlags.test.js')),
      'getWireFlags() object-form pin not detected — the wrapper walker regressed').toBe(true);
  });

  it('every pinned flag matches its live value; a contradiction names the fix and the intent', () => {
    const bad = PINS
      .filter((p) => p.literal !== FLAG_MAP[p.flag].value)
      .map((p) => {
        const def = FLAG_MAP[p.flag];
        const dark = DARK_BY_DESIGN[p.flag];
        if (dark) {
          return `${p.file}:${p.line} — ${p.flag} ships dark by design (${dark}). `
            + `It is now ${def.value} at ${def.module}:${def.line} but this assertion pins ${p.literal}. `
            + `If this flip is DELIBERATE: update the assertion here and drop ${p.flag} from DARK_BY_DESIGN `
            + `(src/config/flagPinGuard.test.js) in the same commit. If NOT: revert the flag at ${def.module}:${def.line}.`;
        }
        return `${p.file}:${p.line} — ${p.flag} is live ${def.value} (${def.module}:${def.line}) but this assertion pins ${p.literal}. `
          + `Update THIS assertion in the same commit as the flip (BUILD_RULES §2), or refactor it to a behavior branch.`;
      });
    expect(bad, `flag pins contradict live values:\n  ${bad.join('\n  ')}`).toEqual([]);
  });

  it('every getWireFlags() object pin matches the live resolution (aggregate-form coverage)', () => {
    const bad = WIRE_OBJECT_PINS
      .filter((p) => p.literal !== LIVE_WIRE_FLAGS[p.key])
      .map((p) =>
        `${p.file}:${p.line} — getWireFlags().${p.key} resolves to ${LIVE_WIRE_FLAGS[p.key]} live `
        + `but this assertion pins ${p.literal}. Update THIS assertion in the same commit as the flip `
        + `(BUILD_RULES §2); the underlying flag is in src/config/featureFlags.js.`);
    expect(bad, `getWireFlags() object pins contradict the live resolution:\n  ${bad.join('\n  ')}`).toEqual([]);
  });

  it('DARK_BY_DESIGN lists only real, currently-dark flags, each with a note', () => {
    // Registry integrity: an entry that is missing, actually true, or noteless
    // would emit a wrong or empty message on the day it matters. This also
    // enforces the "remove on deliberate flip" coupling — a flag flipped true
    // but left in DARK_BY_DESIGN fails here.
    const bad = [];
    for (const [flag, note] of Object.entries(DARK_BY_DESIGN)) {
      if (!FLAG_MAP[flag]) bad.push(`${flag}: not found in any registered flag module`);
      else if (FLAG_MAP[flag].value !== false) bad.push(`${flag}: listed dark but ships ${FLAG_MAP[flag].value} — remove it here in the flip commit`);
      if (!note || !note.trim()) bad.push(`${flag}: empty runway note`);
    }
    expect(bad, `DARK_BY_DESIGN integrity: ${bad.join('; ')}`).toEqual([]);
  });

  it("each pinned flag's docstring names its pinning suite(s) (item 4 — kept honest)", () => {
    // Every flag that a suite pins must say so at its definition, naming each
    // pinning file. Keeps the flag→test link discoverable AND drift-proof: a new
    // suite that pins a flag without updating its docstring fails here.
    const bad = [];
    for (const [flag, filesSet] of Object.entries(PIN_FILES_BY_FLAG)) {
      const def = FLAG_MAP[flag];
      const window = docstringWindow(def.module, def.line);
      const missing = [...filesSet].filter((f) => !window.includes(f));
      if (!window.includes('Pinned by:') || missing.length) {
        bad.push(`${def.module}:${def.line} ${flag} — docstring must contain "Pinned by:" naming ${[...filesSet].join(', ')}`
          + (missing.length ? ` (missing: ${missing.join(', ')})` : ''));
      }
    }
    expect(bad, `flag docstrings missing/stale "Pinned by:" pointers:\n  ${bad.join('\n  ')}`).toEqual([]);
  });
});

// ── Numeric settings (capacity Build 1, docs/audits/20261115_BUILD_EVAL_CAPACITY_1.md) ──
// The boolean walk above sees only `*_ENABLED = true|false`. A NAMED list of
// numeric settings gets the same two guarantees — a flip that leaves a pin
// behind fails here with the file:line, and each setting's docstring names its
// pinning suite(s). Deliberately a named list, not a pattern: a numeric
// constant is a setting only when someone says so here.
const NUMERIC_SETTINGS = ['EVAL_POOL_K', 'EVAL_POOL_START_CUTOFF_MS'];
const numericLiteral = (s) => Number(String(s).replace(/_/g, ''));

function buildNumericMap() {
  const map = {};
  for (const rel of FLAG_SOURCE_MODULES) {
    read(rel).split('\n').forEach((text, i) => {
      const m = /^export const ([A-Z][A-Z0-9_]*)\s*=\s*([0-9][0-9_]*)\s*;/.exec(text);
      if (m && NUMERIC_SETTINGS.includes(m[1])) map[m[1]] = { value: numericLiteral(m[2]), module: rel, line: i + 1 };
    });
  }
  return map;
}
const NUMERIC_MAP = buildNumericMap();
const NUMERIC_PIN_RE = /expect\(\s*(?:[A-Za-z_$][\w$]*\.)?([A-Z][A-Z0-9_]*)\s*\)\s*\.toBe\(\s*([0-9][0-9_]*)\s*\)/;

function findNumericPins() {
  const pins = [];
  for (const rel of TEST_FILES) {
    if (base(rel) === 'flagPinGuard.test.js') continue;
    read(rel).split('\n').forEach((text, i) => {
      const m = NUMERIC_PIN_RE.exec(text);
      if (m && NUMERIC_SETTINGS.includes(m[1])) pins.push({ flag: m[1], file: rel, line: i + 1, literal: numericLiteral(m[2]) });
    });
  }
  return pins;
}
const NUMERIC_PINS = findNumericPins();

function numericContradictions(pins) {
  return pins
    .filter((p) => p.literal !== NUMERIC_MAP[p.flag].value)
    .map((p) => `${p.file}:${p.line} — ${p.flag} is live ${NUMERIC_MAP[p.flag].value} (${NUMERIC_MAP[p.flag].module}:${NUMERIC_MAP[p.flag].line}) but this assertion pins ${p.literal}. `
      + 'Update THIS assertion in the same commit as the change (BUILD_RULES §2).');
}

describe('flag-pin guard — named numeric settings (capacity Build 1)', () => {
  it('every named setting resolves to a numeric literal in a registered module, and each is pinned somewhere', () => {
    for (const name of NUMERIC_SETTINGS) {
      expect(NUMERIC_MAP[name], `${name}: no \`export const ${name} = <number>;\` in a registered flag module`).toBeTruthy();
      expect(NUMERIC_PINS.some((p) => p.flag === name), `${name}: no expect(${name}).toBe(<number>) pin found`).toBe(true);
    }
  });

  it('every numeric pin matches its live value; a contradiction names the fix', () => {
    const bad = numericContradictions(NUMERIC_PINS);
    expect(bad, `numeric setting pins contradict live values:\n  ${bad.join('\n  ')}`).toEqual([]);
  });

  it('each pinned numeric setting\'s docstring names its pinning suite(s) after "Pinned by:"', () => {
    const files = {};
    for (const p of NUMERIC_PINS) (files[p.flag] ||= new Set()).add(base(p.file));
    const bad = [];
    for (const [name, set] of Object.entries(files)) {
      const def = NUMERIC_MAP[name];
      const window = docstringWindow(def.module, def.line);
      const missing = [...set].filter((f) => !window.includes(f));
      if (!window.includes('Pinned by:') || missing.length) bad.push(`${def.module}:${def.line} ${name} — missing: ${missing.join(', ') || '"Pinned by:"'}`);
    }
    expect(bad, `numeric setting docstrings missing/stale "Pinned by:" pointers:\n  ${bad.join('\n  ')}`).toEqual([]);
  });

  it('is not vacuous: the pin regex matches a planted pin, and a planted contradiction is reported', () => {
    const planted = NUMERIC_PIN_RE.exec('    expect(EVAL_POOL_K).toBe(3);');
    expect(planted?.[1]).toBe('EVAL_POOL_K');
    expect(numericLiteral(planted?.[2])).toBe(3);
    expect(numericLiteral('200_000')).toBe(200000);
    const wrong = { flag: 'EVAL_POOL_K', file: 'planted.test.js', line: 7, literal: NUMERIC_MAP.EVAL_POOL_K.value + 2 };
    const right = { flag: 'EVAL_POOL_K', file: 'planted.test.js', line: 8, literal: NUMERIC_MAP.EVAL_POOL_K.value };
    expect(numericContradictions([wrong, right])).toHaveLength(1);
    expect(numericContradictions([wrong])[0]).toContain('planted.test.js:7 — EVAL_POOL_K');
  });
});
