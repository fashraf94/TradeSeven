// Token guard — spec V2 §7 rows A4a, A4b, A4c. Delight Layer arc, Task 1 Phase 3.
//
// Modeled on the house frozen-baseline pattern (api/_utils/archetypeRegistry.test.js
// + archetypeImportBoundaryBaseline.json): scan the tree, diff against a committed
// baseline, put the remedy in expect()'s second argument, and offer an env-gated
// regen. Chosen over the spec V1 idea of a scripts/audit-tokens.sh because the
// repo's one existing .sh ends every grep with `|| true` (it cannot fail) and no
// workflow or npm script invokes it — whereas a vitest file is picked up by the
// default include glob and runs inside the existing CI step at
// .github/workflows/tests.yml:55 with ZERO workflow change.
//
// REGEN (after a deliberate migration that changes the counts):
//     GENERATE_TOKEN_GUARD_BASELINE=1 npx vitest run src/theme/tokens.guard.test.js
// then commit the updated tokenGuardBaseline.json in the SAME commit.
//
// This file runs in the default 'node' environment — it reads files, no DOM.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as ideaPictures from '../data/ideaPictures';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const BASELINE_PATH = path.join(HERE, 'tokenGuardBaseline.json');

// Sentinel written for a NEW exemption during regen. The authority-integrity test
// (R-BL21) rejects it, so a freshly-regenerated exemption fails CI until a human
// cites the ruling that exempts it — the guard can never silently absorb a literal.
const UNTAGGED = 'UNTAGGED';

/** Count for a baseline entry, tolerant of the legacy bare-number shape. */
const baselineCount = (entry) => (typeof entry === 'number' ? entry : entry?.count ?? 0);

const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8');

/**
 * The core palette = the hex values of the locked token list. Anything else is
 * not "core" and this guard says nothing about it (ruling R-S7 deliberately left
 * the Tailwind gray ramp and the orphans untokenized).
 */
const TOKEN_BASELINE = JSON.parse(read('src/theme/tokenBaseline.json'));
const CORE_PALETTE = new Set(
  Object.values(TOKEN_BASELINE).filter((v) => /^#[0-9a-f]{6}$/i.test(v)).map((v) => v.toLowerCase())
);

/**
 * Files whose color surface Phase 2 migrated. The list EXPANDS as more files
 * migrate — that is the ratchet. Token-definition files are deliberately absent:
 * per the §6 counting rule they legitimately contain every core hex.
 */
const GUARDED_FILES = [
  'src/index.css',
  'src/components/Dashboard/CommandDashboard.jsx',
  'src/components/Dashboard/CommandDashboardDesktop.jsx',
  'src/components/DesktopBackground.jsx',
  // Battle View controller, Phase A (A4 review L5-N6): new surfaces built on cssVar()
  // from birth — a zero-literal ratchet on the whole directory (BUILD_RULES §10: the
  // guarded-file list expands as files migrate).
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
  // Battle View character pane, Phase A3 — token-only from birth (D-96).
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
  // sheet, its Overview, and the pure tab module — colours only through the hub style, from birth, registered in the commit that
  // introduces them (hazard 34).
  'src/components/CommandCenter/BookLayout.jsx',
  'src/components/CommandCenter/sections/BookOverview.jsx',
  'src/components/CommandCenter/hub/bookTabs.js',
  // The portfolio hub's slice 2 (spec 20261126 §4 slice 2; Amendment C PH-35 to PH-41): the two-agent band and its pure model —
  // colours only through the hub style, from birth, registered in the commit that introduces them (hazard 34).
  'src/components/CommandCenter/BookBand.jsx',
  'src/components/CommandCenter/hub/bandModel.js',
  // The portfolio hub's pulse slice (Amendment H PH-87, PH-88): the pulse — colours only through the hub style (translucent white from
  // the scrim token, no colour yet), from birth, registered in the commit that introduces it (hazard 34).
  'src/components/CommandCenter/BandPulse.jsx',
  // The portfolio hub's slice 4 (spec 20261126 §4 slice 4; Amendment D PH-50 to PH-52): the Ideas tab and the book layout's three
  // sheets — colours only through the hub style and the Idea book's own, from birth, registered in the commit that introduces them
  // (hazard 34).
  'src/components/CommandCenter/sections/BookIdeas.jsx',
  'src/components/CommandCenter/BookSheets.jsx',
  // The portfolio hub's slice 5 (spec 20261126 §4 slice 5, PH-16; Amendment D PH-49): the Setups panel and the header's market word
  // (its pure mapping) — colours only through the hub style, from birth, registered in the commit that introduces them
  // (hazard 34).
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
  // Agent form build S0 (the WebGL engine port, its wrapper and the lab): every colour through readToken /
  // cssVar from birth — zero core-palette literals, registered in the commit that introduces them (hazard 34).
  'src/components/AgentForm/engine/armor.js',
  'src/components/AgentForm/engine/batch.js',
  'src/components/AgentForm/engine/bloom.js',
  'src/components/AgentForm/engine/core.js',
  'src/components/AgentForm/engine/engine.js',
  'src/components/AgentForm/engine/form.js',
  'src/components/AgentForm/engine/glPlatform.js',
  'src/components/AgentForm/engine/index.js',
  'src/components/AgentForm/engine/vocab.js',
  'src/components/AgentForm/AgentForm.jsx',
  'src/components/AgentForm/AgentFormStill.jsx',
  // Build A2: the loadout cards' and lines' still (hazard 34).
  'src/components/AgentForm/LoadoutStill.jsx',
  'src/components/AgentForm/agentFormSpec.js',
  'src/components/AgentForm/agentFormTokens.js',
  'src/components/AgentForm/agentGrowth.js',
  'src/components/AgentForm/loadEngine.js',
  'src/screens/AgentFormLab.jsx',
  'src/screens/agentFormLabReadout.js',
];

/**
 * Strip comments so a hex mentioned in documentation is not counted as usage.
 * Block comments go in both CSS and JS. For `//` we strip FULL-LINE comments
 * only — stripping trailing `//` would risk eating the tail of a string literal
 * containing a protocol (`https://`). Consequence: a hex in a TRAILING `//`
 * comment inside a guarded file counts as usage. Put such notes on their own
 * line, or in a block comment.
 */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

/**
 * Normalize a matched hex to its lowercase 6-digit RGB form so no notation can
 * smuggle a core value past the guard:
 *   #abc      -> #aabbcc   (3-digit shorthand expanded)
 *   #rrggbbaa -> #rrggbb   (8-digit alpha form, alpha dropped — spec §6)
 * The 8-digit case is the one the first code review caught: without it,
 * `#ef444480` (core red with alpha) matched nothing and re-entered a guarded
 * file with the guard staying green.
 */
function normalizeHex(hex) {
  let body = hex.slice(1).toLowerCase();
  if (body.length === 3) body = body.split('').map((c) => c + c).join('');
  if (body.length === 8) body = body.slice(0, 6); // drop the alpha pair
  return `#${body}`;
}

/**
 * Per-file map of normalized core-palette hex -> occurrence count.
 *
 * Matches the locked §6 counting rule: word-boundary-anchored 3/6/8-digit hex,
 * case-insensitive. The 8-digit alternative is listed FIRST so `#ef444480`
 * matches as one 8-digit token rather than failing the 6-digit `\b`.
 *
 * KNOWN LIMITATIONS, inherent to a raw-text diff guard and deliberately NOT
 * papered over — the §7 parity acceptance tests and the founder screenshot gate
 * cover what a text scan structurally cannot:
 *   1. 4-digit `#rgba` shorthand-with-alpha is outside the locked §6 rule
 *      (3/6/8 only) and is deliberately not counted here.
 *   2. A core hex split across concatenation or interpolation (`'#ef' + '4444'`,
 *      `` `#${r}4444` ``) is not reconstructed, so it is not caught.
 *   3. The guard is COUNT-based, not site-based: swapping one exempt occurrence
 *      of a hex for a non-exempt occurrence of the SAME hex keeps the count and
 *      the recorded authority unchanged, so it stays green. Line-level tracking
 *      is a larger design; today the exempt sites are few and named in the
 *      baseline authority strings, and parity review catches a moved literal.
 */
function scanFile(rel) {
  const matches = stripComments(read(rel)).match(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || [];
  const counts = {};
  for (const raw of matches) {
    const hex = normalizeHex(raw);
    if (!CORE_PALETTE.has(hex)) continue; // not core — out of this guard's scope
    counts[hex] = (counts[hex] || 0) + 1;
  }
  return counts;
}

function scanAll() {
  return Object.fromEntries(GUARDED_FILES.map((rel) => [rel, scanFile(rel)]));
}

// Regen mode — runs before the lock test so a regen run passes (house pattern).
// MERGES rather than overwrites: it keeps the authority tag already recorded for
// each (file, hex), updates the count from the live scan, and stamps any NEW
// exemption UNTAGGED so the authority test forces a human to cite its ruling.
if (process.env.GENERATE_TOKEN_GUARD_BASELINE === '1') {
  const parsed = existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) : {};
  const prev = parsed.guarded || {};
  const merged = {};
  for (const [rel, counts] of Object.entries(scanAll())) {
    merged[rel] = {};
    for (const [hex, count] of Object.entries(counts)) {
      merged[rel][hex] = { count, authority: prev[rel]?.[hex]?.authority || UNTAGGED };
    }
  }
  writeFileSync(BASELINE_PATH, `${JSON.stringify({ _schema: parsed._schema, guarded: merged }, null, 2)}\n`);
}

const BASELINE = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).guarded;

describe('token guard — no core-palette hex reintroduced in migrated files (A4a)', () => {
  it('guards every file Phase 2 migrated', () => {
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

  it.each(GUARDED_FILES)('%s has not gained a core-palette hex literal', (rel) => {
    const actual = scanFile(rel);
    const allowed = BASELINE[rel] || {};

    const added = Object.entries(actual)
      .filter(([hex, n]) => n > baselineCount(allowed[hex]))
      .map(([hex, n]) => `${hex} (${baselineCount(allowed[hex])} allowed, ${n} found)`);

    expect(
      added,
      `${rel} introduced core-palette hex literals: ${added.join(', ')}.\n`
        + 'REMEDY: consume the token instead — cssVar(name) for inline styles, readToken(name) for canvas / '
        + 'WebGL / Framer Motion (hazard H2), rgba(var(--ft-<name>-rgb), a) at literal CSS sites. If the literal '
        + 'MUST stay — an SVG stroke=""/fill="" presentation attribute (hazard H8, ruling R-H8), an alpha() or '
        + 'hexToRgba() or readableOn() call site (ruling R-S9), or a Framer-Motion-interpolated value — then it is '
        + 'a deliberate exemption: regenerate with GENERATE_TOKEN_GUARD_BASELINE=1 and say why in the commit.'
    ).toEqual([]);
  });

  it.each(GUARDED_FILES)('%s baseline is not stale (fewer literals than recorded)', (rel) => {
    const actual = scanFile(rel);
    const allowed = BASELINE[rel] || {};

    const removed = Object.entries(allowed)
      .filter(([hex, entry]) => (actual[hex] || 0) < baselineCount(entry))
      .map(([hex, entry]) => `${hex} (${baselineCount(entry)} allowed, ${actual[hex] || 0} found)`);

    expect(
      removed,
      `${rel} now has FEWER core-palette literals than the baseline records: ${removed.join(', ')}. `
        + 'That is progress, not a defect — but the baseline is the published list and must stay accurate. '
        + 'REMEDY: GENERATE_TOKEN_GUARD_BASELINE=1 npx vitest run src/theme/tokens.guard.test.js, then commit it.'
    ).toEqual([]);
  });

  it('records the 21 exempt occurrences with their rulings so the guard is born green (R-BL21)', () => {
    // R-BL21 corrected the arithmetic: the founder ratified 4 dispositions, but the
    // guard counts OCCURRENCES in guarded files, and the exempt set is 21:
    //   3 x R-H8 (SVG stroke presentation attributes, DesktopBackground)
    // + 1 x R-#fff (color:'#fff' shorthand, CommandDashboard)
    // + 2 x R-S9  (alpha('#FFFFFF') call sites, CommandDashboard)
    // + 15 x UNSCOPED-P2 (index.css @layer utilities block, never scoped by Phase 2)
    const bg = BASELINE['src/components/DesktopBackground.jsx'];
    expect(baselineCount(bg['#00d9ff'])).toBe(2);
    expect(bg['#00d9ff'].authority, 'stroke="#00d9ff" at :98, :138').toContain('R-H8');
    expect(baselineCount(bg['#8b5cf6'])).toBe(1);
    expect(bg['#8b5cf6'].authority, 'stroke="#8b5cf6" at :146').toContain('R-H8');

    const dash = BASELINE['src/components/Dashboard/CommandDashboard.jsx'];
    expect(baselineCount(dash['#ffffff'])).toBe(3);
    // The single #ffffff entry carries MIXED authority — one shorthand + two helper
    // call sites — because #fff normalizes to #ffffff and joins them. Both cited.
    expect(dash['#ffffff'].authority).toContain('R-#fff');
    expect(dash['#ffffff'].authority).toContain('R-S9');

    const index = BASELINE['src/index.css'];
    const unscopedTotal = Object.values(index).reduce((n, e) => n + baselineCount(e), 0);
    expect(unscopedTotal, '15 core-palette hexes in the untouched @layer utilities block').toBe(15);
    for (const entry of Object.values(index)) {
      expect(entry.authority).toContain('UNSCOPED-P2');
    }

    const grandTotal = GUARDED_FILES.reduce(
      (sum, rel) => sum + Object.values(BASELINE[rel]).reduce((n, e) => n + baselineCount(e), 0),
      0
    );
    expect(grandTotal, 'the ratified R-BL21 total').toBe(21);
  });

  it('every exemption carries a REAL ruling tag — no silent, garbage, or malformed absorption (R-BL21)', () => {
    // A ruling-shaped token: an R-<id> (R-H8, R-#fff, R-A2w, R-S9, R-BL21, and any
    // future R-*) or UNSCOPED-<phase>. This rejects three failure modes the guard
    // review surfaced: a missing/UNTAGGED tag, a non-string authority (which used
    // to THROW on .startsWith rather than assert), and a plausible-looking but
    // meaningless free-text string that cites no ruling.
    const RULING_PATTERN = /R-[A-Za-z0-9#]|UNSCOPED-/;
    const bad = [];
    for (const [rel, entries] of Object.entries(BASELINE)) {
      for (const [hex, entry] of Object.entries(entries)) {
        const authority = entry && typeof entry === 'object' ? entry.authority : undefined;
        const ok = typeof authority === 'string'
          && !authority.startsWith(UNTAGGED)
          && RULING_PATTERN.test(authority);
        if (!ok) bad.push(`${rel} ${hex} → ${JSON.stringify(authority)}`);
      }
    }
    expect(
      bad,
      `these baseline exemptions carry no real ruling tag: ${bad.join(', ')}.\n`
        + 'Every exemption must cite the ruling that exempts it (R-BL21) as a string containing an R-<id> or '
        + 'UNSCOPED-<phase> token — R-H8 (SVG presentation attribute), R-#fff (3-digit shorthand), R-S9 '
        + '(alpha/hexToRgba/readableOn call site), UNSCOPED-P2 (pre-existing, outside the Phase 2 scope), or a '
        + 'new ruling id. REMEDY: edit the "authority" field in src/theme/tokenGuardBaseline.json.'
    ).toEqual([]);
  });

  it('the migrated dashboard stays free of core-palette literals', () => {
    expect(scanFile('src/components/Dashboard/CommandDashboardDesktop.jsx')).toEqual({});
  });
});

/**
 * THE ONE EXCEPTION to docs/BUILD_RULES.md section 10, approved by the founder on December 28, 2026: the 54 drawings of what a followed plan's idea is
 * about keep their own colors, and so do the eight of the places on the Connections tab, approved on December 30, 2026, with the last five. The file is
 * not on the list above, whose files move towards none: it is held at exactly these, each of them once.
 */
const OWN_COLORS = Object.freeze({
  'src/data/ideaPictures.js': [
    '#222836', '#2b3242', '#3a4358', '#7b8299', '#a9b0c6', '#e8eaf2', '#4f8ef7', '#7fb0ff', '#2f5fb8', '#16233d', '#5eead4', '#2d4a52', '#f0c75e', '#d9ad3f',
    '#ff9d5c', '#c08a55', '#e0b27e', '#3f9f7a', '#0d1117', '#e8c9a8', '#d9814a', '#f0cfa3', '#d99a4e', '#6b4630', '#f7dcae', '#d97a3c', '#57bd94', '#9a6a3c',
    '#1f5b4c', '#2b7a66', '#12201f', '#bfe6ff', '#c56f3a',
  ],
});
/** The files that take its drawings: they pick them, place them and draw them; the last one draws a place's. */
const PICTURE_READERS = Object.freeze([
  'src/components/CommandCenter/hub/monitorDrawings.js', 'src/components/CommandCenter/hub/monitorPictures.js', 'src/components/CommandCenter/sections/MonitorPicture.jsx',
  'src/components/CommandCenter/sections/PlacePicture.jsx',
]);

describe('one file has colors of its own, and no other (section 10, the founder, December 28, 2026)', () => {
  const [[file, colors], ...others] = Object.entries(OWN_COLORS);
  /** Every raw color in a file's code but one written as a name, which the row on its paints sees. */
  const rawColorsIn = (text) => stripComments(text).match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\)/g) ?? [];

  it('it is the only exception, and section 10 names it and no other file', () => {
    expect([file, others]).toEqual(['src/data/ideaPictures.js', []]);
    const rules = read('docs/BUILD_RULES.md');
    const said = rules.slice(rules.indexOf('\n## 10.'), rules.indexOf('\n## 11.')).split(/\r?\n/).filter((line) => /\bexception\b/i.test(line));
    expect(said).toHaveLength(1);
    expect(said[0].match(/`[^`]+`/g)).toEqual([`\`${file}\``, '`src/theme/tokens.guard.test.js`']);
    expect(said[0]).toContain('approved by the founder on December 28, 2026 and, for the eight, on December 30, 2026');
    expect(GUARDED_FILES).not.toContain(file);
  });

  it('it holds these colors, each written once: an added, a changed and a twice written one are seen', () => {
    const code = read(file);
    expect(
      rawColorsIn(code),
      `${file} no longer holds exactly the approved colors. REMEDY: a new drawing takes one of the colors that are there; a new color there is the founder's own yes, `
        + 'and any other file takes its colors from the --ft-* tokens (docs/BUILD_RULES.md section 10).',
    ).toEqual(colors);
    for (const more of ["const MORE = '#abc';", "['r', 0, 0, 1, 1, 0, '#222836'],", "fill: 'rgb(1, 2, 3)'", "fill: 'hsl(1 2% 3%)'", "fill: 'oklch(0.5 0.1 20)'"]) expect(rawColorsIn(`${code}\n${more}\n`), more).not.toEqual(colors);
  });

  it('its drawings are painted with these and nothing else, a name of a color included, and none of them is unused', () => {
    const paintsOf = ([kind, ...v]) => (kind === 'g' ? v[1].flatMap(paintsOf) : { r: [v[5], v[7]], c: [v[3], v[4]], e: [v[4], v[5]], p: [v[1], v[2]] }[kind]);
    const drawn = [ideaPictures.IDEA_PICTURES, ideaPictures.PLACE_PICTURES].flatMap((pictures) => Object.values(pictures));
    const paints = new Set(drawn.flatMap(({ shapes }) => shapes.flatMap(paintsOf)).filter(Boolean));
    expect([...paints].sort()).toEqual([...colors].sort());
  });

  it('it gives its drawings and no color, to four files alone, and those have no color of their own', () => {
    expect(Object.keys(ideaPictures).sort()).toEqual(['IDEA_PICTURES', 'PLACE_PICTURES']);
    const sources = readdirSync(path.join(REPO_ROOT, 'src'), { recursive: true }).map((name) => `src/${name.split(path.sep).join('/')}`).filter((name) => /\.[mc]?[jt]sx?$/.test(name) && !/\.test\.[mc]?[jt]sx?$/.test(name));
    expect(sources.length).toBeGreaterThan(500);
    expect(sources.filter((rel) => rel !== file && /\bideaPictures\b/.test(stripComments(read(rel)))).sort()).toEqual([...PICTURE_READERS]);
    for (const rel of PICTURE_READERS) expect([BASELINE[rel], rawColorsIn(read(rel))], rel).toEqual([{}, []]);
  }, 20_000);
});

describe('tokens.css stays unlayered (A4b)', () => {
  it('has no cascade-layer wrapper', () => {
    // Comment-stripped: the word appears in this file's own documentation and in
    // tokens.css's header prose, and a raw text grep would false-positive on it.
    // Load-bearing twice over: a layered token block cannot override the unlayered
    // :root in holographic.css, AND jsdom never cascades a layer, so every
    // acceptance assertion in cssTokens.test.js would silently read "".
    const css = stripComments(read('src/theme/tokens.css'));
    expect(
      css.includes('@layer'),
      'src/theme/tokens.css acquired a cascade-layer wrapper. REMEDY: move the :root block back out of it '
        + '(ruling R-S6). Inside a layer, jsdom resolves every custom property to "" and the A1/A2/A2b/A3 '
        + 'assertions all pass vacuously while the real cascade also breaks against holographic.css.'
    ).toBe(false);
  });

  it('declares the tokens on a bare :root', () => {
    expect(stripComments(read('src/theme/tokens.css'))).toMatch(/^\s*:root\s*\{/m);
  });

  it('is imported by the app entrypoint', () => {
    expect(read('src/main.jsx')).toContain("import './theme/tokens.css'");
  });
});

describe('tailwind colors key stays empty (A4c)', () => {
  it('has not armed the 45-utility landmine', () => {
    // Ruling R-S10. tailwind.config.js ships `colors: {}` while 45 shadcn-style
    // color utilities (border-border x22, bg-card x19, bg-background x4) sit in
    // live JSX emitting no CSS. Populating the scale activates all 45 at once and
    // visibly changes the BaggerBomb surfaces.
    expect(
      /colors:\s*\{\s*\}/.test(read('tailwind.config.js')),
      'tailwind.config.js colors key is no longer empty. REMEDY: revert it (ruling R-S10). Wiring --ft-* into '
        + "Tailwind's color scale activates 45 dormant utilities in one commit — that is its own task, with its "
        + 'own visual-change budget and sign-off.'
    ).toBe(true);
  });
});

describe('legacy color vars stay retired (R-S6)', () => {
  it('index.css declares no unprefixed color custom properties', () => {
    const css = stripComments(read('src/index.css'));
    const declared = [...css.matchAll(/^\s*(--[a-z][\w-]*)\s*:/gm)].map((m) => m[1]);
    expect(
      declared,
      'index.css declared a custom property again. Only --radius may live there (it is not a color, and '
        + 'tailwind.config.js:11-13 consumes it); colors belong in src/theme/tokens.css per ruling R-S6.'
    ).toEqual(['--radius']);
  });

  it('index.css consumes the --ft-* substrate for the three re-pointed sites', () => {
    const css = read('src/index.css');
    expect(css).toContain('var(--ft-bg-app)');
    expect(css).toContain('var(--ft-text-primary-holo)');
    expect(css).toContain('rgba(var(--ft-scrim-rgb), 0.1)');
  });
});
