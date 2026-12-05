// src/config/researchModalFlags.js
//
// The research modal redesign's flags (spec of record
// docs/specs/RESEARCH_MODAL_BUILD_A_BOMB_MODE_SPEC_V1.md §4.1; Phase 0 report
// docs/audits/20261102_PHASE0_RESEARCH_MODAL.md §J). A flag-source module of
// its own, and NOT a line in featureFlags.js on purpose: App.jsx dynamically
// imports featureFlags (`await import('./config/featureFlags')`, the Desk's
// sync read), so Rollup keeps that module's whole namespace object in the
// entry chunk and any new export there changes the entry's bytes (the
// agentFormFlags.js precedent). It holds no `*_ENABLED` boolean, so the flag
// pin guard has nothing in it to scan; RESEARCH_MODAL_BOMB_MODE is noted by
// name in the guard's DARK_BY_DESIGN block instead (the FILM_ROOM_CARDS_MODE
// precedent).

/** The walked states of RESEARCH_MODAL_BOMB_MODE, in runway order. */
export const RESEARCH_MODAL_BOMB_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * RESEARCH_MODAL_BOMB_MODE — Build A: Bomb mode (the Fuse, the red zone and
 * one sheet) in the research modal, for a stock opened inside a battle.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * resolveBombMode() (src/components/Research/BombMode/bombModeGate.js), which
 * maps any value outside RESEARCH_MODAL_BOMB_MODES to 'off'. Never read at
 * module scope.
 *
 *   'off'        the modal is today's modal byte for byte: the candlestick
 *                bomb chart, the spectate view and BaggerBombTab. The battle
 *                screen never calls the record selector.
 *   'allowlist'  PER AGENT BATTLE: on only when the existing
 *                GET /api/agent/cockpit-status answers `allowlisted` for the
 *                caller's own battle, through the Film Room gate's cached
 *                verdict (one request per owner per page life, shared). A
 *                mount with no agent battle resolves 'allowlist' to off.
 *   'on'         every in-battle mount (the agent Battle View's three mounts
 *                and the cockpit bench door through them, the BaggerBomb free
 *                agent bar, the BaggerBomb battle view) passes a bombContext
 *                and gets Bomb mode; every other mount loses the 💣 pill and
 *                the Bomb tab (BA-5).
 *
 * RUNWAY: 'off' shipped with Build A (PR #1031, dark). 'allowlist' (the
 * founder's flip PR #1035, 2026-11-08): the owners the cockpit's server-side
 * allowlist admits (the founder and FT_QA). CURRENT: 'on' (the founder's flip
 * PR, 2026-11-11), merged only after the both-directions refinement and the
 * founder's phone check of it on the allowlist, with measured scoring on for
 * every owner (stockThresholdControl/admission read enabled, audience all —
 * docs/audits/20261111_BUILD_BOMB_BOTH_DIRECTIONS.md, BO-1). Each step is a
 * one-line founder PR, never a build PR, and moves the first row of
 * researchModalFlags.test.js in the same commit (BUILD_RULES §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist'
 * → 'off') by moving the literal and its pin together; every mode-off arm
 * stays in the code until the cleanup PR, after 'on' has run in production.
 * The cleanup PR (after 'on' has run in production) deletes the unreachable
 * legacy ladder code, the dead setMarkers call, the mode-off arms and the
 * spec's §8 smoke list; until then the mode-off goldens guard 'off'.
 *
 * NOTHING THE AGENT SEES OR TRADES changes at any value: Bomb mode reads
 * records the client already holds and requests nothing new.
 */
// Pinned by: researchModalFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const RESEARCH_MODAL_BOMB_MODE = 'on';

/** The walked states of RESEARCH_MODAL_SHEET_MODE, in runway order. */
export const RESEARCH_MODAL_SHEET_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * RESEARCH_MODAL_SHEET_MODE — the two-view shell, which delivers Build C (spec
 * of record docs/specs/RESEARCH_MODAL_SHELL_SPEC_V1.md SB-1; design of record
 * Amendment C, R-28 — Build C's spec docs/specs/RESEARCH_MODAL_BUILD_C_SHEET_SPEC_V1.md
 * §4.1 for its record logic). Opening a stock shows one of three full-screen
 * views switched by header pills — Analysis (opens first), Chart and 💣 (in
 * battle) — with four tabs of today's content under the Analysis view. In a
 * live agent battle the Analysis view is the equipped archetype's lens on the
 * stock: the holding line, its latest sentence, the three questions, the
 * archetype-ordered evidence packs, the record pinned to the chart and the
 * Ask (one message from the per-battle chat 10). A crypto, an index or a
 * sector ETF keeps today's modal at every value (R-35). There is no third flag.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * resolveSheetMode() (src/components/Research/Sheet/sheetMode.js — the client
 * gate sheetGate.js, the viewer's verdict sheetViewer.js and the server's Ask
 * gate api/_utils/researchAsk.js read it), which maps any value outside
 * RESEARCH_MODAL_SHEET_MODES to 'off'.
 * Every v2 mount resolves through sheetModeOn() there. Never read at module scope.
 *
 *   'off'        the modal is today's modal byte for byte, on every mount: the
 *                chart above the drawer of tabs, the Analysis tab keeps the
 *                profile and the preset questions, the chart takes no pins,
 *                chat.js writes every exchange as before and refuses a sheet
 *                Ask (403 research_ask_off, before any read or charge). The
 *                battle screen builds no sheet context and the pack builder is
 *                never called.
 *   'allowlist'  PER AGENT BATTLE in the agent Battle View, PER VIEWER
 *                everywhere else. The Battle View's three mounts: the shell for
 *                an allowlisted owner only — on when the existing
 *                GET /api/agent/cockpit-status answers `allowlisted` for the
 *                caller's own battle, through the Film Room gate's cached
 *                verdict (the same cache Bomb mode reads; this verdict is
 *                unchanged). Every other mount — browse, search, the news, the
 *                Forge, the Film Room, the League (chart-read spec V1.2 §14,
 *                OB-1 – OB-6, 2 Dec 2026): the shell exactly as 'on' shows it
 *                to a signed-in player the same allowlist names (asked once per
 *                page life, GET /api/research/sheet-viewer, by
 *                Research/Sheet/sheetViewer.js — also asked while
 *                CHART_LEVELS_MODE reads 'allowlist', VW-2), and today's modal, byte for
 *                byte, to everyone else. chat.js admits a sheet Ask only from
 *                an owner the same allowlist names (isCockpitOwnerAllowlisted,
 *                read at call time).
 *   'on'         the shell on every v2 mount, browse included: the agent
 *                Battle View's three mounts (and the cockpit bench door
 *                through them) with the archetype's Analysis view, every other
 *                mount with the stock's facts.
 *
 * RUNWAY: 'off' shipped with the shell build (PR #1045, dark; Build C shipped
 * 'off' and never left it). CURRENT: 'allowlist' (the founder's flip PR,
 * 2026-11-13), the shell for the cockpit allowlist's owners in their agent
 * battles — and, since the chart-read follow-up of 2 Dec 2026 (no flag
 * change), for the same players on every mount outside a battle. 'on' is another one-line founder PR, after one clean live session
 * on the allowlist. Never a build PR; each step moves the first row of
 * researchModalSheetFlag.test.js in the same commit (BUILD_RULES §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist'
 * → 'off') by moving the literal and its pin together; every mode-off arm
 * stays in the code until the cleanup PR, after 'on' has run in production.
 *
 * WHAT THE AGENT SEES: an Ask is one ordinary chat turn through
 * api/agent/chat.js — the same budget, integrity gate and directive filing —
 * with the pack in the prompt as a delimited block. Nothing else the agent
 * sees or trades changes at any value.
 */
// Pinned by: researchModalSheetFlag.test.js (the pin and this value move together — BUILD_RULES §2).
export const RESEARCH_MODAL_SHEET_MODE = 'allowlist';

/** The walked states of BATTLE_RESEARCH_MODE, in runway order. */
export const BATTLE_RESEARCH_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * BATTLE_RESEARCH_MODE — Battle Research, Slice 1 (spec of record
 * docs/specs/BATTLE_RESEARCH_SLICE1_SPEC_V1.md BRS-1 – BRS-3). The battle's
 * Research pill opens Battle Research — the player's agent proposes a
 * question, the player works it by tapping, each result frozen and every
 * number with its time — in place of the bench sheet's browse mode. Only on an
 * active, non-League agent battle whose cockpit 2b is on and whose shell
 * (RESEARCH_MODAL_SHEET_MODE) resolves on: state 2 of the research modal lives
 * in the shell.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * resolveBattleResearchMode() (src/components/Research/BattleResearch/
 * battleResearchMode.js — the client gate battleResearchGate.js and the server
 * route api/agent/battle-research-quotes.js both read it), which maps any value
 * outside BATTLE_RESEARCH_MODES to 'off'. Never read at module scope.
 *
 *   'off'        the Research pill opens the bench sheet byte for byte as
 *                before; the route answers 404 battle_research_unavailable to
 *                every owner, before it reads the snapshot.
 *   'allowlist'  PER AGENT BATTLE: on only when the existing
 *                GET /api/agent/cockpit-status answers `allowlisted` for the
 *                caller's own battle, through the Film Room gate's cached
 *                verdict (the same cache the shell reads). The route admits an
 *                owner only when isCockpitOwnerAllowlisted names it, read at
 *                call time.
 *   'on'         every agent battle the four conditions above admit.
 *
 * RUNWAY: 'off' ships with the engine build (PR A, dark) and stays 'off' in
 * the surface build (PR B). CURRENT: 'allowlist'. 'allowlist' is PR C, one line;
 * 'on' is a later one-line founder PR after the live checklist. Never a build
 * PR beyond C; each step moves the first row of battleResearchFlag.test.js in
 * the same commit (BUILD_RULES §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist'
 * → 'off') by moving the literal and its pin together; every mode-off arm
 * stays in the code until the cleanup PR, after 'on' has run in production.
 *
 * NOTHING THE AGENT SEES OR TRADES changes at any value: Battle Research makes
 * no provider call and no model call and writes nothing. Its one door to the
 * agent is a draft typed into the chat composer, sent only by the player,
 * through the existing chat path and budget.
 */
// Pinned by: battleResearchFlag.test.js (the pin and this value move together — BUILD_RULES §2).
export const BATTLE_RESEARCH_MODE = 'allowlist';

/** The walked states of CHART_READ_MODE, in runway order. */
export const CHART_READ_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * CHART_READ_MODE — the chart's evidence (spec of record
 * docs/specs/CHART_EVIDENCE_SPEC_V1.md RR-7; the Chart view's read,
 * docs/specs/CHART_READ_SPEC_V1.md): the stored Trend Follower setup record of
 * one ranked stock, read by GET /api/research/setup-read and shown by the
 * shell's Chart view under the plot (the read, its marks, its sheet, the
 * unadjusted 1D candles). The route is READ ONLY: zero to three record reads
 * (`read`, then `previous`), never a provider call, never a write, never a
 * model call.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * resolveChartReadMode() (src/components/Research/Sheet/chartReadMode.js —
 * the route and the Chart view's read, ChartRead/useChartRead.js, both read
 * it), which maps any value outside CHART_READ_MODES to 'off'. Never read at
 * module scope.
 *
 *   'off'        the route answers 404 chart_read_unavailable to every signed-in
 *                player, after auth and before the symbol is read: no record
 *                read. The Chart view asks nothing and draws nothing: the
 *                app is the same byte for byte at this value.
 *   'allowlist'  PER PLAYER, not per battle (a record carries no owner and no
 *                battle id): the route admits a caller only when
 *                isCockpitOwnerAllowlisted names it, read at call time (the
 *                cockpit's server-side allowlist, the founder and FT_QA).
 *                The client cannot know that verdict: the Chart view asks
 *                once per stock and shows a slot only on a 200 (spec R-2).
 *   'on'         every signed-in player.
 *
 * RUNWAY: 'off' shipped with the read-route build (PR A, dark) and stayed
 * 'off' through the Chart view's read (its PRs A and B, 18 Nov 2026, dark).
 * CURRENT: 'allowlist' (that build's PR C, one line: the read on the Chart
 * view for the cockpit allowlist's players). 'on' is a later one-line founder
 * PR, never a build PR, after a clean live session on the allowlist; each step
 * moves the first row of chartReadFlag.test.js in the same commit (BUILD_RULES
 * §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist'
 * → 'off') by moving the literal and its pin together; every mode-off arm
 * stays in the code until the cleanup PR, after 'on' has run in production.
 *
 * NOTHING THE AGENT SEES OR TRADES changes at any value: the route copies a
 * stored record's fields, and no prompt, tick or decision reads it.
 */
// Pinned by: chartReadFlag.test.js (the pin and this value move together — BUILD_RULES §2).
export const CHART_READ_MODE = 'allowlist';

/** The walked states of CHART_LEVELS_MODE, in runway order. */
export const CHART_LEVELS_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * CHART_LEVELS_MODE — the setup's levels (build prompt of 3 Dec 2026, LV-1 – LV-11;
 * spec docs/specs/CHART_READ_SPEC_V1.md V1.3): on a valid read with Pullback and
 * Resume among its patterns, the rule strip's last card — the stop, the target and
 * the reward against the risk by the rule pullback-resume-levels/v0.1
 * (src/components/Research/ChartRead/setupLevels.js) — and its plan lines on 1D and
 * 1W while that card is shown (on a wide screen, under the chart while it is in
 * view). CLIENT ONLY and READ ONLY: computed from the read the route already
 * answers; no request, no write, no model call, no provider call.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * resolveChartLevelsMode() (src/components/Research/Sheet/chartLevelsMode.js),
 * which maps any value outside CHART_LEVELS_MODES to 'off'. Never read at module
 * scope. The card also needs the read to be shown (CHART_READ_MODE).
 *
 *   'off'        no card, no Levels tab, no plan line: the Chart view is the same
 *                byte for byte as before the levels build.
 *   'allowlist'  PER PLAYER: the cockpit allowlist (isCockpitOwnerAllowlisted, the
 *                founder and FT_QA), from the signed-in viewer's own verdict only
 *                (Sheet/sheetViewer.js, GET /api/research/sheet-viewer, the same
 *                list read the same way; asked once per page life while this flag
 *                or the sheet's reads 'allowlist'), on every mount — never the
 *                mode of CHART_READ_MODE or of the sheet (VW-1 – VW-3, build
 *                prompt of 4 Dec 2026). A modal opened before the answer shows no
 *                card; without a yes, no card (fail closed).
 *   'on'         every player the read is shown to.
 *
 * RUNWAY: 'off' shipped with the levels build (its PR B, dark). CURRENT: 'allowlist'
 * (that build's PR C, 3 Dec 2026).
 * 'allowlist' is that build's PR C (one line, with its pin); 'on' a later one-line
 * founder PR, never a build PR, after a clean live session on the allowlist; each
 * step moves the first row of chartLevelsFlag.test.js in the same commit
 * (BUILD_RULES §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist' →
 * 'off') by moving the literal and its pin together; every mode-off arm stays in
 * the code until the cleanup PR, after 'on' has run in production.
 *
 * NOTHING THE AGENT SEES OR TRADES changes at any value: no prompt, tick or
 * decision reads the levels, no position is placed or changed, and no game points
 * are shown.
 */
// Pinned by: chartLevelsFlag.test.js (the pin and this value move together — BUILD_RULES §2).
export const CHART_LEVELS_MODE = 'allowlist';

/** The views a stock's research modal can open on when no rule below asks for another (OV-4). */
export const RESEARCH_MODAL_OPENING_VIEWS = Object.freeze(['analysis', 'chart']);

/**
 * RESEARCH_MODAL_OPENING_VIEW — where a stock's research modal opens (the founder's
 * ruling CP-2 of 19 Nov 2026; the build "the checks on the page, the Chart view
 * first", OV-1 – OV-5; spec docs/specs/CHART_READ_SPEC_V1.md V1.1).
 *
 *   'chart'     a stock opens on the Chart view (1D) wherever the two-view shell is
 *               on AND CHART_READ_MODE resolves to anything but 'off' (OV-1, OV-3),
 *               except: 💣 by FQ-9 / BD-7 / BS-1, and a row opened from Battle
 *               Research, which open as they do today (OV-2). Crypto, an index and
 *               a sector fund are never in the shell.
 *   'analysis'  the shell opens on Analysis as it did before CP-2.
 *
 * ONE LINE puts it back to Analysis (OV-4): change the literal and its pin
 * together. Read through resolveOpeningView() (Sheet/shellView.js), which maps
 * any other value, or a missing export, to 'analysis'. With CHART_READ_MODE 'off'
 * the modal opens exactly as before at either value (OV-5).
 *
 * Phase 0 point 1 (the build report §2): a cold-cache open on Chart makes no more
 * provider requests than one on Analysis (0 more; 1 each, the 1D/400-day daily
 * series every shell open already fetches).
 */
// Pinned by: researchModalOpeningView.test.js (the pin and this value move together — BUILD_RULES §2).
export const RESEARCH_MODAL_OPENING_VIEW = 'chart';
