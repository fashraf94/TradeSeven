// Motion guard — spec V1 §7 row A5. Delight Layer arc, Task 3 Phase 3.
//
// Modeled on the shipped color-token guard (src/theme/tokens.guard.test.js): scan a
// curated list of migrated files, diff a per-file count against a committed baseline,
// put the remedy in expect()'s second argument, and offer an env-gated regen. Chosen
// (over a shell script) for the same reason the token guard was: a vitest file is picked
// up by the default include glob and runs inside the existing CI step at
// .github/workflows/tests.yml:55 with ZERO workflow change.
//
// This file runs in the default 'node' environment — it reads files, no DOM.
//
// WHAT THIS GUARD ENFORCES (locked A5 wording — COUNT-based, not site-based):
//   For each file in GUARDED_FILES, the number of raw `transition={{ ... }}` opener
//   literals must not exceed the committed baseline. New motion in a migrated file must
//   consume src/theme/motion.js (`transition={snappy}`, `transition={motionToken(...)}`)
//   rather than inline a fresh `transition={{ ... }}`.
//
// ───────────────────────────────────────────────────────────────────────────
// KNOWN BLIND SPOT — STATED PLAINLY, NOT PAPERED OVER (Phase 0 §2.8, founder ruling)
// ───────────────────────────────────────────────────────────────────────────
// This guard matches the JSX OPENER `transition={{`. That anchor is what makes it
// reliable (multi-line and nested-brace literals can't defeat an opener match) and
// false-positive-free (it excludes the 494 CSS `transition:'…'` property strings and the
// framer `transition:` variant KEYS, all of which use `:` not `={{`). The unavoidable
// cost is COVERAGE: three forms are structurally invisible to it —
//   1. identifier refs  `transition={snappy}`        — invisible, and BENIGN: this IS the
//                                                       desired tokenized end-state.
//   2. conditional exprs `transition={cond ? a : b}` — invisible; branch literals slip past.
//   3. variants-embedded `transition:` keys          — invisible, and the ONE REAL LEAK:
//        a developer can move a raw spring config into a variants object's `transition:`
//        key and stay both raw AND unguarded. Phase 0 counted 51 such keys in src today.
// So this guard proves "no NEW inline `transition={{` literal in guarded files." It does
// NOT prove "motion is tokenized." Catching form (3) needs an AST/lint rule — a separate
// task. The `docLimits` describe block below asserts each of these behaviors so the gap
// is executable documentation, not a footnote someone can forget.
//
// REGEN (after a deliberate migration that changes a count, e.g. a new guarded file):
//     GENERATE_MOTION_GUARD_BASELINE=1 npx vitest run src/theme/motion.guard.test.js
// then commit the updated motionGuardBaseline.json in the SAME commit.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const BASELINE_PATH = path.join(HERE, 'motionGuardBaseline.json');

const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8');

/**
 * Files whose motion Phase 2+ migrated onto the vocabulary. The list EXPANDS as more
 * surfaces migrate — that is the ratchet. The motion-DEFINITION module (theme/motion.js)
 * is deliberately absent: it legitimately contains transition shapes.
 */
const GUARDED_FILES = [
  'src/components/Forge/ParamControls/ParamToggle.jsx',
  // Battle View controller, Phase A (A4 review L5-N6): NEW surfaces that consume the
  // vocabulary from birth (motionToken / the named tokens) — a zero-literal ratchet on
  // the whole directory, not a D3 retrofit of an existing surface.
  'src/screens/battleView/ChatSheet.jsx',
  'src/screens/battleView/TapeCards.jsx',
  'src/screens/battleView/LandingWash.jsx',
  'src/screens/battleView/ThisTurnStrip.jsx',
  'src/screens/battleView/TurnLine.jsx',
  'src/screens/battleView/WhyPanel.jsx',
  'src/screens/battleView/battleViewCopy.js',
  'src/screens/battleView/buildTape.js',
  'src/screens/battleView/deriveReceipts.js',
  // Phase B (B1 client half): the two new pure selectors — added here in the
  // same commit that created them, so hazard 34's silence cannot open.
  'src/screens/battleView/deriveHeard.js',
  'src/screens/battleView/selectEvidence.js',
  'src/screens/battleView/deriveTurnLine.js',
  'src/screens/battleView/selectDeployPlan.js',
  'src/screens/battleView/selectSymbolRoster.js',
  'src/screens/battleView/scopeTape.js',
  'src/screens/battleView/PeekStrip.jsx',
  'src/screens/battleView/derivePeekLine.js',
  'src/screens/battleView/landing.js',
  'src/screens/battleView/selectWhyState.js',
  'src/screens/battleView/useChatSheet.js',
  'src/screens/battleView/useCoarseNow.js',
  'src/screens/battleView/useContentStable.js',
  // Battle View character pane, Phase A3 — every transition is an identifier
  // from motionToken (D-96, D-97): the arena's mount-in and its bar.
  'src/screens/battleView/ArenaHeader.jsx',
  // Agent form build S2: the League's forms, on the vocabulary from birth.
  'src/screens/battleView/leagueAgentMood.js',
  'src/components/League/battleArena/LeagueAgentForm.jsx',
  'src/components/League/battleArena/leagueAgentFormSlot.jsx',
  'src/components/League/battleArena/fuseFormLayout.js',
  'src/components/League/battleArena/finishedRivalRead.js',
  // Build A2: the League lobby's loadout lines and their folded lazy slot, on the vocabulary from birth.
  'src/components/League/LeagueLoadoutLine.jsx',
  'src/components/League/leagueLoadoutSlot.jsx',
  // Agent form build S1: the battle forms, on the vocabulary from birth.
  'src/screens/battleView/BattleAgentForm.jsx',
  'src/screens/battleView/agentMood.js',
  'src/screens/battleView/battleAgentFormSlot.jsx',
  'src/screens/battleView/computeTugOfWarWidth.js',
  'src/screens/battleView/CharacterAvatar.jsx',
  'src/screens/battleView/deriveBubble.js',
  'src/screens/battleView/CharacterPane.jsx',
  'src/screens/battleView/useCharacterPane.js',
  'src/screens/battleView/PaneBench.jsx',
  'src/screens/battleView/selectBench.js',
  'src/screens/battleView/PaneTape.jsx',
  // A3.6 (D-97) — the bagger moment.
  'src/screens/battleView/deriveBaggerMoment.js',
  'src/screens/battleView/useBaggerMoment.js',
  'src/screens/battleView/PaneOverflow.jsx',
  // Intraday Data Build 1 (§9.1): the Why? panel's one-get hook — no colour, no motion.
  'src/screens/battleView/useIntradayView.js',
  // Shadow vs CPU quote integrity (dark build, spec v1.6 file 12): the gated screen's
  // pure helper — no element, no colour, no motion. Registered in the commit that
  // introduces it (hazard 34).
  'src/screens/battleView/shadowCpuQuoteIntegrity.js',
  // Cockpit Build 2a (spec §9) — the cockpit's pure model and its three surfaces,
  // token-only and motion-token-only from birth; registered in the commit that
  // introduces them (hazard 34).
  'src/screens/battleView/cockpitModel.js',
  'src/screens/battleView/CockpitFeed.jsx',
  'src/screens/battleView/CockpitSheet.jsx',
  'src/screens/battleView/BoardCockpit.jsx',
  // Cockpit Build 2b (spec §9) — the 2b screen's files, token-only and motion-token-only from birth; registered in the commit that introduces them (hazard 34).
  'src/screens/battleView/useServerClock.js',
  'src/screens/battleView/cockpit2bModel.js',
  'src/screens/battleView/Cockpit2b.jsx',
  'src/screens/battleView/CockpitBenchSheet.jsx',
  'src/screens/battleView/useCockpit2bAnswer.js',
  'src/screens/battleView/agentName.js', // research modal QF-8 (Nov 13): agentNameOf's own module
  'src/screens/battleView/pctText.js', // Battle Research Slice 1 (Nov 14): pctText's own import-free module
  // Film Room A2 (Amendment E) — the v2 screen's model, copy, reads, kit and check detail; token-only and motion-token-only from birth, registered in the commit that introduces them (filmRoomData.js came one commit earlier).
  'src/screens/filmRoomV2/filmRoomModel.js',
  'src/screens/filmRoomV2/filmRoomCopy.js',
  'src/screens/filmRoomV2/filmRoomData.js',
  'src/screens/filmRoomV2/FilmRoomKit.jsx',
  'src/screens/filmRoomV2/FilmRoomCheckDetail.jsx',
  // Film Room A2 — Glance (F5): token-only and motion-token-only from birth, registered in the commit that introduces it.
  'src/screens/filmRoomV2/FilmRoomGlance.jsx',
  // Film Room A2 — Study (F1–F4, BA-45 … BA-47): token-only and motion-token-only from birth, registered in the commit that introduces it.
  'src/screens/filmRoomV2/FilmRoomStudy.jsx',
  // Film Room A2 — Deep dive (BA-43): token-only and motion-token-only from birth, registered in the commit that introduces it.
  'src/screens/filmRoomV2/FilmRoomDeepDive.jsx',
  // Film Room A2 — the shell and its first-open record (BA-41, BA-49): token-only and motion-token-only from birth, registered in the commit that introduces them.
  'src/screens/filmRoomV2/FilmRoomScreenV2.jsx',
  'src/screens/filmRoomV2/filmRoomSeen.js',
  // Film Room A2 — the 'filmRoom' route's v2 gate (BA-40): token-only and motion-token-only from birth, registered in the commit that introduces it.
  'src/screens/filmRoomV2/FilmRoomRoute.jsx',
  // Command Center hub, S0 (spec V1.2 §10: new files register with the relevant
  // guards) — the mount picker, the lazy gate and its copy, and the hub scaffold;
  // token-only and motion-token-only from birth, registered in the commit that
  // introduces them. The directory row below keeps every later slice's files here.
  'src/components/CommandCenter/pickDashboardShell.js',
  'src/components/CommandCenter/hubGateCopy.js',
  'src/components/CommandCenter/CommandCenterHubGate.jsx',
  'src/components/CommandCenter/CommandCenterHub.jsx',
  'src/components/CommandCenter/hub/hubCopy.js',
  // Command Center hub, S1 (the approved shell; founder ruling R-S1-2: no raw hex
  // anywhere under src/components/CommandCenter/; motion only through the motion
  // tokens). Token-only and motion-token-only from birth, registered in the commit
  // that introduces them. The layout fixtures and the tests' kit included.
  'src/components/CommandCenter/AreaControls.jsx',
  'src/components/CommandCenter/DeployStrip.jsx',
  'src/components/CommandCenter/HistorySheet.jsx',
  'src/components/CommandCenter/HubHeader.jsx',
  'src/components/CommandCenter/HubParts.jsx',
  'src/components/CommandCenter/HubSheet.jsx',
  'src/components/CommandCenter/PhoneTabs.jsx',
  'src/components/CommandCenter/ShadowStage.jsx',
  // Agent form build S1: the armored hero, on the vocabulary from birth.
  'src/components/CommandCenter/HubAgentForm.jsx',
  // Agent form build A1: the armory, on the vocabulary from birth.
  'src/components/CommandCenter/Armory.jsx',
  // Build A2: the per-game loadout surfaces, on the vocabulary from birth (hazard 34).
  'src/components/CommandCenter/LoadoutCards.jsx',
  'src/components/CommandCenter/LoadoutBookSheet.jsx',
  'src/components/CommandCenter/PerGameLoadoutScope.jsx',
  'src/components/CommandCenter/hub/perGameLoadoutContext.js',
  'src/components/CommandCenter/hub/perGameLoadoutModel.js',
  'src/components/CommandCenter/hub/useLeagueLoadoutLock.js',
  // League hide (BB-1; Nov 15, 2026): the BaggerBomb page and its model, on the vocabulary from birth (hazard 34).
  'src/components/CommandCenter/BaggerBombPage.jsx',
  'src/components/CommandCenter/baggerBombPageModel.js',
  'src/components/CommandCenter/ShadowStill.jsx',
  'src/components/CommandCenter/__fixtures__/hubLayoutFixtures.js',
  'src/components/CommandCenter/__fixtures__/hubTestKit.js',
  'src/components/CommandCenter/hub/composition.js',
  'src/components/CommandCenter/hub/deployDisplay.js',
  'src/components/CommandCenter/hub/hubDate.js',
  'src/components/CommandCenter/hub/hubModel.js',
  'src/components/CommandCenter/hub/hubStyle.js',
  'src/components/CommandCenter/hub/navClearance.js',
  'src/components/CommandCenter/hub/shadowGeometry.js',
  'src/components/CommandCenter/hub/useHubWidth.js',
  'src/components/CommandCenter/hub/useNavClearance.js',
  'src/components/CommandCenter/panels/AreaPanel.jsx',
  'src/components/CommandCenter/panels/LoadoutPanel.jsx',
  'src/components/CommandCenter/panels/PartnershipPanel.jsx',
  'src/components/CommandCenter/panels/ResearchPanel.jsx',
  'src/components/CommandCenter/sections/ActivitySection.jsx',
  'src/components/CommandCenter/sections/BriefSection.jsx',
  'src/components/CommandCenter/sections/DeploySection.jsx',
  'src/components/CommandCenter/sections/GamesSection.jsx',
  'src/components/CommandCenter/sections/HubHold.jsx',
  'src/components/CommandCenter/sections/NextActionCard.jsx',
  // Command Center hub, S2a (the pure deploy selectors and their test fixtures):
  // no colour and no motion at all, registered in the commit that introduces them
  // so the whole directory stays on this list (hazard 34).
  'src/components/CommandCenter/__fixtures__/attemptFixtures.js',
  'src/components/CommandCenter/__fixtures__/deployStateFixtures.js',
  'src/components/CommandCenter/hub/selectors/attemptReducer.js',
  'src/components/CommandCenter/hub/selectors/attemptVocabulary.js',
  'src/components/CommandCenter/hub/selectors/deployState.js',
  'src/components/CommandCenter/hub/selectors/ownership.js',
  // Command Center hub, S3 (the readers: the review coordinator, the outcome selector, the
  // readers' input shapes, the Games rows and the hooks that join them): no colour and no
  // motion at all, registered in the commit that introduces them so the whole directory stays
  // on this list (hazard 34).
  'src/components/CommandCenter/hub/gamesDisplay.js',
  'src/components/CommandCenter/hub/reviewScheduler.js',
  'src/components/CommandCenter/hub/selectors/gameOutcome.js',
  'src/components/CommandCenter/hub/selectors/readerInputs.js',
  'src/components/CommandCenter/hub/useHubCompletedBattles.js',
  'src/components/CommandCenter/hub/useHubReaders.js',
  // Command Center hub, S2b (the deploy provider's hub side): no colour and no motion, registered in the commit
  // that introduces it (hazard 34).
  'src/components/CommandCenter/hub/useHubDeploy.js',
  'src/components/CommandCenter/__fixtures__/deployAttemptKit.jsx',
  // Command Center hub, S5 (the owner's Loadout, the retained entry points, the
  // overlay stack and the App-side predicates): token-only and motion-token-only
  // from birth, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/LoadoutSheets.jsx',
  'src/components/CommandCenter/hubChrome.js',
  'src/components/CommandCenter/__fixtures__/legacySheetStubs.jsx',
  'src/components/CommandCenter/hub/HubOverlays.jsx',
  'src/components/CommandCenter/hub/archetypeLines.js',
  'src/components/CommandCenter/hub/hubFlags.js',
  'src/components/CommandCenter/hub/loadoutLine.js',
  'src/components/CommandCenter/hub/overlayStack.js',
  'src/components/CommandCenter/hub/useHubLoadout.js',
  'src/components/CommandCenter/hub/useHubRuntime.js',
  'src/components/CommandCenter/hub/useHubSheets.js',
  'src/components/CommandCenter/hub/selectors/loadout.js',
  'src/components/CommandCenter/hubFallbackSignal.jsx',
  // Command Center hub, S4 (Activity, the next action and its Later, the brief, the activity sheet):
  // token-only and motion-token-only from birth, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/ActivitySheet.jsx',
  'src/components/CommandCenter/hub/activityRows.js',
  'src/components/CommandCenter/hub/activityDates.js',
  'src/components/CommandCenter/hub/nextAction.js',
  'src/components/CommandCenter/hub/useHubBrief.js',
  'src/components/CommandCenter/hub/useHubLater.js',
  // Command Center hub, S6 (the idea reader and what it means for the screen): token-only and motion-token-only from birth,
  // registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/hub/researchView.js',
  'src/components/CommandCenter/hub/useHubResearch.js',
  // Command Center hub, S7 (Shadow moving: the canvas, its response and its status words): token-only and
  // motion-token-only from birth, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/ShadowCanvas.jsx',
  'src/components/CommandCenter/hub/shadowBloom.js',
  'src/components/CommandCenter/hub/shadowCanvas.js',
  'src/components/CommandCenter/hub/shadowStatus.js',
  'src/components/CommandCenter/__fixtures__/shadowCanvasKit.js',
  // Huddle S1 (the chip, the sheet, the hub's pure view of the Huddle, and the sheet's body outside the hub directory):
  // token-only and motion-token-only from birth. Introduced in the hub checkpoint commit without registration; the Linux
  // full suite caught it and they are registered in the final-check commit (hazard 34).
  'src/components/CommandCenter/HuddleChip.jsx',
  'src/components/CommandCenter/HuddleSheet.jsx',
  'src/components/CommandCenter/hub/huddleView.js',
  'src/components/Huddle/HuddleSheetBody.jsx',
  // Command Center Amendment E V1.1 Part 2 (the research door: the Shared Research sheet's wrapper, its loader and the
  // door's pure view): token-only and motion-token-only from birth. Introduced in the door's code commit without
  // registration; the Linux full suite caught it and they are registered in the final-check commit (hazard 34).
  'src/components/CommandCenter/SharedResearchSheet.jsx',
  'src/components/CommandCenter/hub/loadSharedResearch.js',
  'src/components/CommandCenter/hub/researchDoorView.js',
  // The portfolio hub's slice 1 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §3, §4): the connected
  // shell's book scope, its context and the pure layout decision — no colour and no motion from birth. Introduced in the slice's
  // code commit without registration; the Linux full suite caught it and they are registered here (hazard 34).
  'src/components/CommandCenter/HubBookScope.jsx',
  'src/components/CommandCenter/hub/hubBookRead.js',
  'src/components/CommandCenter/hub/hubLayout.js',
  // The portfolio hub's slice 3 (spec 20261126 §4 slice 3; Amendment A PH-25 to PH-28): the book layout's tabs, panels and loadout
  // sheet, its Overview, and the pure tab module — motion only through the vocabulary (the panel's fade is motionToken's), zero raw
  // transition literals, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/BookLayout.jsx',
  'src/components/CommandCenter/sections/BookOverview.jsx',
  'src/components/CommandCenter/hub/bookTabs.js',
  // The portfolio hub's slice 2 (spec 20261126 §4 slice 2; Amendment C PH-35 to PH-41): the two-agent band and its pure model — no
  // motion of their own (the figures' engine holds its own), zero raw transition literals, registered in the commit that introduces them
  // (hazard 34).
  'src/components/CommandCenter/BookBand.jsx',
  'src/components/CommandCenter/hub/bandModel.js',
  // The portfolio hub's pulse slice (Amendment H PH-87, PH-88): the pulse — its motion is the founder's one signed exception, CSS
  // keyframes animating only opacity and transform (the hub's mount guard holds it to exactly that), no Framer Motion transition and zero
  // raw transition literals, registered in the commit that introduces it (hazard 34).
  'src/components/CommandCenter/BandPulse.jsx',
  // The portfolio hub's slice 4 (spec 20261126 §4 slice 4; Amendment D PH-50 to PH-52): the Ideas tab and the book layout's three
  // sheets — no motion of their own (a sheet's is HubSheet's, through motionToken), zero raw transition literals, registered in the
  // commit that introduces them (hazard 34).
  'src/components/CommandCenter/sections/BookIdeas.jsx',
  'src/components/CommandCenter/BookSheets.jsx',
  // The portfolio hub's slice 5 (spec 20261126 §4 slice 5, PH-16; Amendment D PH-49): the Setups panel and the header's market word —
  // no motion of their own, zero raw transition literals, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/sections/BookSetups.jsx',
  'src/components/CommandCenter/hub/bookHeader.js',
  // The Plans tab, session 1 (the go of 22 Dec 2026, ruling 9): its new files, each at zero.
  'src/components/CommandCenter/__fixtures__/plansFixtures.js',
  'src/components/CommandCenter/hub/hubState.js',
  'src/components/CommandCenter/hub/pilotBand.js',
  'src/components/CommandCenter/hub/plansTabs.js',
  'src/components/CommandCenter/HubPlansScope.jsx',
  'src/components/CommandCenter/NoticeSheet.jsx',
  'src/components/CommandCenter/PilotBand.jsx',
  'src/components/CommandCenter/sections/PilotSections.jsx',
  'src/components/CommandCenter/sections/PlansTab.jsx',
  // The Plans tab, session 2 (the go of 23 Dec 2026): the box, the run, the board and a plan's page, each at zero.
  'src/components/CommandCenter/__fixtures__/plansHubKit.jsx',
  'src/components/CommandCenter/hub/planRunModel.js',
  'src/components/CommandCenter/hub/planBoardModel.js',
  'src/components/CommandCenter/hub/useRunTicks.js',
  'src/components/CommandCenter/sections/DirectionBox.jsx',
  'src/components/CommandCenter/sections/PlanBoard.jsx',
  'src/components/CommandCenter/sections/PlanPage.jsx',
  'src/components/CommandCenter/sections/PlanParts.jsx',
  'src/components/CommandCenter/sections/RunPanel.jsx',
  // The plan page, session 1 (the go of 23 Dec 2026): the chart, its play and the side cards, each at zero.
  'src/components/CommandCenter/hub/planChartModel.js',
  'src/components/CommandCenter/hub/planPlayModel.js',
  'src/components/CommandCenter/hub/usePlanPlay.js',
  'src/components/CommandCenter/sections/PlanChart.jsx',
  'src/components/CommandCenter/sections/PlanPlayer.jsx',
  'src/components/CommandCenter/sections/PlanSideCards.jsx',
  // The onboarding guide (the go of Dec 24, 2026): its new files, each at zero.
  'src/components/CommandCenter/__fixtures__/guideKit.js',
  'src/components/CommandCenter/GuideScope.jsx',
  'src/components/CommandCenter/hub/guideContext.js',
  'src/components/CommandCenter/hub/guideCopy.js',
  'src/components/CommandCenter/hub/guideExamples.js',
  'src/components/CommandCenter/hub/guideModel.js',
  'src/components/CommandCenter/hub/useGuideMarks.js',
  'src/components/CommandCenter/sections/GuidedPage.jsx',
  'src/components/CommandCenter/sections/GuidedWork.jsx',
  'src/components/CommandCenter/sections/GuideExample.jsx',
  'src/components/CommandCenter/sections/GuideFollowed.jsx',
  'src/components/CommandCenter/sections/GuideMeet.jsx',
  'src/components/CommandCenter/sections/GuideParts.jsx',
  'src/components/CommandCenter/sections/GuidePlanSheet.jsx',
  'src/components/CommandCenter/sections/GuidePoints.jsx',
  'src/components/CommandCenter/sections/GuideThought.jsx',
  // Monitoring as its own section (the go of Dec 28, 2026): its new files, each at zero.
  'src/components/CommandCenter/sections/FollowedShort.jsx',
  'src/components/CommandCenter/sections/GuidedMonitoring.jsx',
  'src/components/CommandCenter/sections/MonitoringSection.jsx',
  // Monitoring in tabs, the screens (the go of Dec 27, 2026): their new files, each at zero.
  'src/components/CommandCenter/__fixtures__/monitoringKit.jsx',
  'src/components/CommandCenter/__fixtures__/monitoringWorlds.js',
  'src/components/CommandCenter/hub/followedIdea.js',
  'src/components/CommandCenter/hub/monitorCalendarModel.js',
  'src/components/CommandCenter/hub/monitorCopy.js',
  'src/components/CommandCenter/hub/monitorDigModel.js',
  'src/components/CommandCenter/hub/monitorDrawings.js',
  'src/components/CommandCenter/hub/monitorModel.js',
  'src/components/CommandCenter/hub/monitorNotesModel.js',
  'src/components/CommandCenter/hub/monitorPictures.js',
  'src/components/CommandCenter/hub/replayDrawings.js',
  'src/components/CommandCenter/hub/replayModel.js',
  'src/components/CommandCenter/sections/FollowedRows.jsx',
  'src/components/CommandCenter/sections/MonitorCalendar.jsx',
  'src/components/CommandCenter/sections/MonitorDig.jsx',
  'src/components/CommandCenter/sections/MonitorNotes.jsx',
  'src/components/CommandCenter/sections/MonitorParts.jsx',
  'src/components/CommandCenter/sections/MonitorPicture.jsx',
  'src/components/CommandCenter/sections/MonitorPlan.jsx',
  'src/components/CommandCenter/sections/MonitorReplay.jsx',
  'src/components/CommandCenter/sections/Monitoring.jsx',
  // The Connections tab (the plan thread's page of Dec 30, 2026): its new files, each at zero.
  'src/components/CommandCenter/__fixtures__/connectionsSample.js',
  'src/components/CommandCenter/hub/connectionsCopy.js',
  'src/components/CommandCenter/hub/connectionsModel.js',
  'src/components/CommandCenter/hub/connectionsSlots.js',
  'src/components/CommandCenter/hub/loadConnections.js',
  'src/components/CommandCenter/hub/slidingRow.js',
  'src/components/CommandCenter/sections/Connections.jsx',
  'src/components/CommandCenter/sections/ConnectionsBox.jsx',
  'src/components/CommandCenter/sections/ConnectionsMap.jsx',
  'src/components/CommandCenter/sections/ConnectionsTab.jsx',
  'src/components/CommandCenter/sections/ConnectionsView.jsx',
  'src/components/CommandCenter/sections/PlacePicture.jsx',
];

/**
 * Strip block comments and full-line `//` comments so a `transition={{` written inside
 * documentation is not counted as usage. Trailing `//` is left intact (stripping it would
 * risk eating the tail of a string literal), matching the token guard's stated tradeoff.
 */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

/** The one detection target: the JSX transition-literal OPENER. Count, don't parse. */
const OPENER = /transition\s*=\s*\{\{/g;

/** Count raw `transition={{` openers in already-comment-stripped code. */
const countOpeners = (code) => (code.match(OPENER) || []).length;

/** Raw `transition={{` opener count for a repo-relative file. */
const scanFile = (rel) => countOpeners(stripComments(read(rel)));

const baselineCount = (entry) => (typeof entry === 'number' ? entry : entry?.count ?? 0);

// Regen mode — runs before the lock tests so a regen run passes (house pattern). MERGES:
// keeps the authority already recorded for each file, updates the count from the live scan.
if (process.env.GENERATE_MOTION_GUARD_BASELINE === '1') {
  const parsed = existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) : {};
  const prev = parsed.guarded || {};
  const merged = {};
  for (const rel of GUARDED_FILES) {
    merged[rel] = { count: scanFile(rel), authority: prev[rel]?.authority || 'UNTAGGED' };
  }
  writeFileSync(BASELINE_PATH, `${JSON.stringify({ _schema: parsed._schema, guarded: merged }, null, 2)}\n`);
}

const BASELINE = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).guarded;

describe('motion guard — no new raw transition literal in migrated files (A5)', () => {
  it('the baseline covers exactly the migrated (guarded) files', () => {
    expect(Object.keys(BASELINE).sort()).toEqual([...GUARDED_FILES].sort());
  });

  it('every file in src/screens/battleView/ is on this list (hazard 34)', () => {
    // The list is explicit, so a new surface added without a line here is
    // simply unguarded and nothing goes red — the exact silence hazard 34
    // exists to prevent. deskHonesty.test.js already scans the directory; this
    // makes the theme guards agree with it by construction.
    const dir = path.join(REPO_ROOT, 'src', 'screens', 'battleView');
    const onDisk = readdirSync(dir)
      .filter((f) => /\.(js|jsx)$/.test(f) && !/\.test\.(js|jsx)$/.test(f))
      .map((f) => `src/screens/battleView/${f}`);
    const listed = new Set(GUARDED_FILES);
    const missing = onDisk.filter((f) => !listed.has(f));
    expect(
      missing,
      `these src/screens/battleView/ files are not on the guarded list: ${missing.join(', ')}.\n`
        + 'REMEDY: add each to GUARDED_FILES and regenerate the baseline IN THE SAME COMMIT (hazard 34).',
    ).toEqual([]);
  });

  it('every file under src/components/CommandCenter/ is on this list (hazard 34)', () => {
    // The Command Center hub is built in slices (spec V1.2 §11.2), each adding
    // files here. Without this row a later slice's file would simply be
    // unguarded, the silence hazard 34 names. Walks subdirectories too (hub/).
    const onDisk = [];
    const walk = (dir) => {
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(abs);
        else if (/\.[mc]?jsx?$/.test(ent.name) && !/\.test\.[mc]?jsx?$/.test(ent.name)) {
          onDisk.push(path.relative(REPO_ROOT, abs).split(path.sep).join('/'));
        }
      }
    };
    walk(path.join(REPO_ROOT, 'src', 'components', 'CommandCenter'));
    expect(onDisk.length, 'the CommandCenter walk found nothing, so this row would be vacuous').toBeGreaterThan(0);
    const listed = new Set(GUARDED_FILES);
    const missing = onDisk.filter((f) => !listed.has(f));
    expect(
      missing,
      `these src/components/CommandCenter/ files are not on the guarded list: ${missing.join(', ')}.\n`
        + 'REMEDY: add each to GUARDED_FILES and regenerate the baseline IN THE SAME COMMIT (hazard 34).',
    ).toEqual([]);
  });

  it.each(GUARDED_FILES)('%s has not gained a raw `transition={{ ... }}` literal', (rel) => {
    const actual = scanFile(rel);
    const allowed = baselineCount(BASELINE[rel]);
    expect(
      actual,
      `${rel} added a raw transition literal (${allowed} allowed, ${actual} found).\n`
        + 'REMEDY: consume the vocabulary instead — `transition={snappy}` (or fade/smooth/bouncy/gesture), '
        + 'or `transition={motionToken(name, { reducedMotion })}` from src/theme/motion.js. '
        + 'If a raw literal MUST stay, regenerate with GENERATE_MOTION_GUARD_BASELINE=1 and say why in the commit.',
    ).toBeLessThanOrEqual(allowed);
  });

  it.each(GUARDED_FILES)('%s baseline is not stale (fewer literals than recorded)', (rel) => {
    const actual = scanFile(rel);
    const allowed = baselineCount(BASELINE[rel]);
    expect(
      actual,
      `${rel} now has FEWER raw transition literals than the baseline records (${allowed} allowed, ${actual} found). `
        + 'That is progress, not a defect — but the baseline is the published list and must stay accurate. '
        + 'REMEDY: GENERATE_MOTION_GUARD_BASELINE=1 npx vitest run src/theme/motion.guard.test.js, then commit it.',
    ).toBeGreaterThanOrEqual(allowed);
  });

  it('every baseline entry cites why its count is allowed (born green, no silent absorption)', () => {
    const bad = [];
    for (const [rel, entry] of Object.entries(BASELINE)) {
      const authority = entry && typeof entry === 'object' ? entry.authority : undefined;
      if (typeof authority !== 'string' || authority.trim() === '' || authority === 'UNTAGGED') {
        bad.push(`${rel} → ${JSON.stringify(authority)}`);
      }
    }
    expect(
      bad,
      `these baseline entries carry no authority note: ${bad.join(', ')}. `
        + 'Every entry must say why its count is what it is (e.g. "migrated to the snappy token"). '
        + 'REMEDY: edit the "authority" field in src/theme/motionGuardBaseline.json.',
    ).toEqual([]);
  });
});

// Executable documentation of the guard's reach — so the known blind spot cannot be
// silently forgotten. These assert the guard's BEHAVIOR on synthetic inputs.
describe('motion guard — what the opener anchor does and does NOT catch (documented limits)', () => {
  it('DETECTS inline `transition={{ ... }}` literals — single-line, multi-line, and nested-brace', () => {
    expect(countOpeners('transition={{ duration: 0.3 }}')).toBe(1);
    expect(countOpeners('transition = {{ duration: 0.3 }}')).toBe(1); // whitespace-tolerant
    expect(countOpeners('transition={{\n  duration: 0.3,\n  ease: "easeOut",\n}}')).toBe(1); // opener only
    expect(countOpeners('transition={{ layout: { duration: 0.3 } }}')).toBe(1); // nested inner brace
  });

  it('EXCLUDES CSS `transition:` property strings and identifier refs — no false positives', () => {
    expect(countOpeners("transition: 'background 0.2s ease'")).toBe(0); // CSS prop string (colon, not `={{`)
    expect(countOpeners('transition={snappy}')).toBe(0); // identifier ref — the DESIRED tokenized end-state
    expect(countOpeners('transition={motionToken("smooth", { reducedMotion })}')).toBe(0); // accessor call
  });

  it('is BLIND to a raw config embedded as a `transition:` KEY inside a variants object (the known leak)', () => {
    // This is form (3) in the header: a raw spring living as a `transition:` key stays both
    // raw AND invisible to an opener guard. 51 such keys exist in src today (Phase 0 §2.8).
    // Catching them is an AST/lint rule — a separate task, not this guard's job.
    const variantsWithRawSpring =
      'const v = { visible: { opacity: 1, transition: { type: "spring", stiffness: 300, damping: 25 } } };';
    expect(countOpeners(variantsWithRawSpring)).toBe(0);
  });

  it('the real pilot file scans to its baseline count (guard is born green on ParamToggle)', () => {
    expect(scanFile('src/components/Forge/ParamControls/ParamToggle.jsx')).toBe(0);
  });
});
