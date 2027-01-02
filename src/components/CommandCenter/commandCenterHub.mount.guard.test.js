// src/components/CommandCenter/commandCenterHub.mount.guard.test.js
//
// Command Center hub, slices S0 and S1 — the mount sites and the flag-off
// guarantee (spec V1.2 §4, §11.3 "source guard on both mount sites"; "no chunk
// import/read/listener/timer with hub false"), and S1's hub-side scan.
//
// S1 changed the sites in one way, deliberately (prompt §4.1): each gate is
// handed its site, site="mobile" / site="desktop", because the hub composes by
// its own width AND the site (founder ruling R-S1-3). The pinned text below
// moved with it in the same commit; nothing else at either site changed.
//
// Only one suite renders App.jsx (src/App.xpModal.jsdom.test.jsx, desktop
// only, for the XP modal), so the two dashboard sites are pinned as source
// text, comments stripped — the starfield.inert.test.jsx technique. starfield.inert already
// pins the starfield / background ternaries at both sites; this file pins what
// S0 added around them:
//   1. ONE pick, made at render inside the dashboard block, from the four
//      named inputs, read by BOTH sites;
//   2. each site's legacy element is chosen from the pick and is the element
//      the hub-off branch renders — the gate gets that same element;
//   3. the gate renders only on the hub pick, framed on desktop by the same
//      sidebar offset CommandDashboardDesktop sits in;
//   4. nothing reaches the hub chunk except the gate's dynamic import, and the
//      hub-side modules hold no read, timer, listener or effect beyond the
//      listed allowances (S1: the ResizeObservers that measure the hub, the
//      sheet's focus effect, useUser for the header; S5: the three effects
//      below and the gate's fallback signal).
// Together with the gate suites (rendering the gate is the only thing that
// calls the import) this is the flag-off guarantee: with the hub flag false
// the pick is the legacy shell, the gate is never rendered, and the chunk is
// never requested.
//
// S5 moved this guard in the ways its rulings force, and in no other:
//   - R-S5-9: each gate is handed `hub={hubProps}` beside its site (the pinned
//     site text, the whole-block row and the gate's own props row moved with it);
//   - R-S5-7 again, review E1-1: each gate is also handed `onFallback={setHubFallback}`
//     so App can give the bug button and the season banner back while the legacy
//     fallback is on screen (the same rows, the gate's import list, and one more
//     allowance: hubFallbackSignal.jsx's single layout effect, rendered only inside
//     the gate's fallback, with its own negatives);
//   - R-S5-7: App's two chrome conditions read hubOwnsDashboard (hubChrome.js),
//     a third static edge from App into this directory (the edge row), pinned
//     as text in the S5 rows below;
//   - R-S5-1, R-S5-4: the hub now reaches the shipped sheets and services
//     (PERMITTED_TERMINALS) and has three effects (ALLOWED_ACTIVITY), each with
//     the negatives that keep it to itself; the selector list gained loadout.js.
// What it protects, after S5: the legacy elements' props, the single pick, the
// lazy chunk, the fixtures fence and the URL fence all pin what they pinned. Two
// things are narrower, and said so: (1) the "single flag read" now covers the
// pick; hubOwnsDashboard reads the same pure accessor as a default parameter, so
// App reads it twice per render and the two cannot diverge (review E1-2); (2) the
// import walk stops at every PERMITTED_TERMINALS module without entering it, so
// the "no firebase" and "no activity" rows no longer see inside the shipped
// sheets and services the hub reaches. The S5 rows below name what the hub takes
// from them (which exports; the one importer of the archetype tables; the only
// writes), and each terminal's own effects remain its own owner's.
//
// The S8 fix build moved the S0 rows one way, by ruling R-S8F-1 (the S8 review's
// S8-1): each site's LEGACY element is decided from its dashboard constant again,
// `COMMAND_DASHBOARD_ENABLED ? CommandDashboard : DashboardLoop` and
// `COMMAND_DASHBOARD_DESKTOP_ENABLED ? … : <DashboardDesktop …/>`, because Rollup
// folds a ternary on an imported literal and cannot fold one on a function's
// return value: through the pick, the two retired dashboards and the modules only
// they reach shipped in the entry chunk to every player (+75.8 kB raw). The pick
// still makes the hub decision, and only that (`dashboardPick.shell`); its
// `legacyShell` names the same shell from the same constants for the gate's own
// suites. The rows that pinned "only through the pick" pin the constants now.
//
// S3 merged after S5 (the founder's merge round). App's one `hub={hubProps}`
// object carries both slices' keys: the live games as one key (activeBattles,
// the retained poll list), the poll's metadata and refresh, the open handlers
// and S5's keys. S5's agent keys are gone, because the hub reads the agent
// through S3's owner-tagged reader. The S5 row that pins the object's text now
// pins the merged object (HUB_PROPS). S3's own gate-text rows were folded into
// S5's, which pin `hub={hubProps}` at both sites.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
// The portfolio hub's slice 3 (review S3G-2): a parse of the Idea book screen's module, to scan the parts the hub draws inside it.
import { Parser } from 'acorn';
import acornJsx from 'acorn-jsx';
// Amendment H PH-88: the pulse's sheet as it renders, for the exception's rows (a test file may import from the hub).
import { bandPulseCss } from './BandPulse';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

/** Block comments and full-line `//` comments out, so prose never satisfies a row. */
const stripComments = (source) => source
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

const APP = stripComments(read('src/App.jsx'));
const count = (re) => (APP.match(new RegExp(re.source, 'g')) || []).length;

/** The dashboard screen's block: from its `if` to the next screen's. */
function dashboardBlock() {
  const start = APP.indexOf("if (screen === 'dashboard') {");
  const end = APP.indexOf("if (screen === 'builder') {", start);
  expect(start, 'the dashboard screen block moved — re-anchor this guard').toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return APP.slice(start, end);
}
const BLOCK = dashboardBlock();

/**
 * Slices S3 and S5 (rulings R-S3-10, R-S5-9): App's data and actions for the
 * hub, ONE object handed to both gates as `hub={hubProps}`, written here as
 * the whitespace-collapsed App source reads it. The live games are one key
 * (`activeBattles`, the retained poll list the gate reads) and the agent is
 * not on it: the hub reads it through its own owner-tagged reader (the S3
 * merge with S5). A key S2b or S6 adds moves this text with it.
 */
const HUB_PROPS = "const hubProps = { activeBattles: activeAgentBattles, activePoll: activeAgentBattlesPoll, refreshActiveBattles, "
  + "openGame: handleOpenAgentBattle, openFilmRoom: (battle) => { setCurrentBattle(battle); setScreen('filmRoom'); }, "
  + 'setScreen, onOpenForge, setSidebarOpen, unreadCount, };';

describe('S0 mount sites — one pick, read by both sites', () => {
  it('the pick is made once, inside the dashboard block, from the four named inputs', () => {
    expect(count(/\bpickDashboardShell\(/)).toBe(1);
    expect(BLOCK).toMatch(
      /const dashboardPick = pickDashboardShell\(\{\s*hubOn: isCommandCenterHubOn\(\),\s*isMobile,\s*mobileDashboardOn: COMMAND_DASHBOARD_ENABLED,\s*desktopDashboardOn: COMMAND_DASHBOARD_DESKTOP_ENABLED,\s*\}\);/,
    );
  });

  it('the pick precedes both sites: mobile first, then desktop', () => {
    const pickAt = BLOCK.indexOf('const dashboardPick = pickDashboardShell(');
    const mobileAt = BLOCK.indexOf('if (isMobile) {');
    const desktopAt = BLOCK.indexOf('const legacyDesktopDashboard');
    expect(pickAt).toBeGreaterThan(-1);
    expect(mobileAt).toBeGreaterThan(pickAt);
    expect(desktopAt).toBeGreaterThan(mobileAt);
  });

  it('the hub flag is read only through its accessor, once, at render (never COMMAND_CENTER_HUB_ENABLED)', () => {
    expect(count(/\bCOMMAND_CENTER_HUB_ENABLED\b/)).toBe(0);
    expect(count(/\bisCommandCenterHubOn\(\)/)).toBe(1);
    expect(BLOCK).toContain('hubOn: isCommandCenterHubOn(),');
  });

  it('the accessor App calls is featureFlags\' own, un-aliased and never shadowed', () => {
    // The name appears twice: the featureFlags import and the one call. An
    // alias, a local wrapper or a second binding (say, one adding a URL
    // override) changes the count or the import line.
    expect(APP).toMatch(/import \{[^}]*\bisCommandCenterHubOn \} from '\.\/config\/featureFlags';/);
    expect(APP).not.toMatch(/\bisCommandCenterHubOn as\b/);
    expect(count(/\bisCommandCenterHubOn\b/)).toBe(2);
  });

  it('S8-1: each dashboard flag reaches its site twice — the pick, and the one ternary that decides the legacy element', () => {
    // The featureFlags import, the pick and the site's ternary, nowhere else: a ternary on the imported literal is
    // what Rollup folds, so the dead shell leaves the bundle (ruling R-S8F-1).
    expect(count(/\bCOMMAND_DASHBOARD_ENABLED\b/)).toBe(3);
    expect(count(/\bCOMMAND_DASHBOARD_DESKTOP_ENABLED\b/)).toBe(3);
    expect(count(/\bCOMMAND_DASHBOARD_ENABLED\s*\?/)).toBe(1);
    expect(count(/\bCOMMAND_DASHBOARD_DESKTOP_ENABLED\s*\?/)).toBe(1);
  });

  it('S8-1: the pick decides the hub and nothing else — App never reads its legacyShell', () => {
    // A legacy element chosen from the pick's return value is a branch Rollup cannot fold (+75.8 kB raw on the entry
    // chunk at 05b73287). The pick's `shell` is read once per site.
    expect(count(/\bdashboardPick\.legacyShell\b/)).toBe(0);
    expect(count(/\bdashboardPick\.shell === DASHBOARD_SHELLS\.HUB\b/)).toBe(2);
    expect(count(/\bdashboardPick\b/)).toBe(3);
  });
});

describe('S0 mount sites — the mobile site', () => {
  it('chooses CommandDashboard or DashboardLoop from COMMAND_DASHBOARD_ENABLED itself (S8-1)', () => {
    expect(BLOCK).toContain(
      'const DashboardComponent = COMMAND_DASHBOARD_ENABLED ? CommandDashboard : DashboardLoop;',
    );
    expect(BLOCK).toMatch(/const legacyDashboard = \(\s*<DashboardComponent\b/);
  });

  it('renders the gate only on the hub pick, handing it its site, App\'s one hub object (S3, S5) and that same legacy element, unframed', () => {
    expect(BLOCK).toMatch(
      /\{dashboardPick\.shell === DASHBOARD_SHELLS\.HUB\s*\?\s*<CommandCenterHubGate site="mobile" hub=\{hubProps\} legacy=\{legacyDashboard\} onFallback=\{setHubFallback\} \/>\s*:\s*legacyDashboard\}/,
    );
  });
});

describe('S0 mount sites — the desktop site', () => {
  it('keeps the sidebar offset as App\'s, on CommandDashboardDesktop only; DashboardDesktop offsets itself', () => {
    expect(BLOCK).toContain(
      "const sidebarOffsetStyle = { marginLeft: sidebarCollapsed ? '64px' : '220px', transition: 'margin-left 0.2s ease' };",
    );
    expect(BLOCK).toMatch(
      /const legacyDesktopDashboard = COMMAND_DASHBOARD_DESKTOP_ENABLED \? \(\s*<div style=\{sidebarOffsetStyle\}>\s*<CommandDashboardDesktop\b[\s\S]*?\/>\s*<\/div>\s*\) : \(\s*<DashboardDesktop\b/,
    );
    const desktopShell = BLOCK.slice(BLOCK.indexOf('<DashboardDesktop'));
    expect(desktopShell.slice(0, desktopShell.indexOf('/>'))).toContain('sidebarCollapsed={sidebarCollapsed}');
  });

  it('renders the gate only on the hub pick, with its site, App\'s one hub object (S3, S5), that legacy element and the sidebar offset as its frame', () => {
    expect(BLOCK).toMatch(
      /\{dashboardPick\.shell === DASHBOARD_SHELLS\.HUB \? \(\s*<CommandCenterHubGate\s+site="desktop"\s+hub=\{hubProps\}\s+legacy=\{legacyDesktopDashboard\}\s+frame=\{\(hubOutput\) => <div style=\{sidebarOffsetStyle\}>\{hubOutput\}<\/div>\}\s+onFallback=\{setHubFallback\}\s*\/>\s*\) : legacyDesktopDashboard\}/,
    );
  });
});

/**
 * A site's returned tree, from `return (` through `</ErrorBoundary>`, with
 * emptied JSX comments (`{}` once the comment text is stripped) dropped and
 * whitespace collapsed — so a row compares structure, not formatting.
 */
function siteTree(fromAnchor) {
  const at = BLOCK.indexOf(fromAnchor);
  expect(at, `anchor ${fromAnchor} moved — re-anchor this guard`).toBeGreaterThan(-1);
  const start = BLOCK.indexOf('return (', at);
  const end = BLOCK.indexOf('</ErrorBoundary>', start) + '</ErrorBoundary>'.length;
  expect(start).toBeGreaterThan(at);
  expect(BLOCK.slice(end).trimStart().startsWith(');')).toBe(true);
  return BLOCK.slice(start, end).replace(/\{\s*\}/g, '').replace(/\s+/g, ' ').trim();
}

describe('S0 mount sites — each site\'s whole tree: the Dashboard boundary, the container, the background, then the pick', () => {
  // The pre-S0 trees with ONLY the shell child replaced by the pick's ternary:
  // same boundary (its name and its back action), same container, the starfield
  // / background first. A shell or gate moved out of the boundary, ahead of the
  // background or into a fragment changes the flag-off render and fails here.
  it('mobile', () => {
    expect(siteTree('if (isMobile) {')).toBe(
      'return ( <ErrorBoundary name="Dashboard" onNavigateDashboard={() => { setScreen(\'home\'); }}> <div style={containerStyle}> '
      + '{isStarfieldMobileOn() ? <StarfieldBackground mode="mobile" liveGames={starfieldLiveGames} /> : <DesktopBackground isDesktop={isDesktop} />} '
      + '{dashboardPick.shell === DASHBOARD_SHELLS.HUB ? <CommandCenterHubGate site="mobile" hub={hubProps} legacy={legacyDashboard} onFallback={setHubFallback} /> : legacyDashboard} '
      + '</div> </ErrorBoundary>',
    );
  });

  it('desktop', () => {
    expect(siteTree('const legacyDesktopDashboard')).toBe(
      'return ( <ErrorBoundary name="Dashboard" onNavigateDashboard={() => { setScreen(\'home\'); }}> <div style={containerStyle}> '
      + '{isStarfieldOn() ? <StarfieldBackground mode="desktop" liveGames={starfieldLiveGames} /> : <DesktopBackground isDesktop={isDesktop} />} '
      + '{dashboardPick.shell === DASHBOARD_SHELLS.HUB ? ( <CommandCenterHubGate site="desktop" hub={hubProps} legacy={legacyDesktopDashboard} '
      + 'frame={(hubOutput) => <div style={sidebarOffsetStyle}>{hubOutput}</div>} onFallback={setHubFallback} /> ) : legacyDesktopDashboard} '
      + '</div> </ErrorBoundary>',
    );
  });
});

/** A legacy element's props, one per line, in source order. */
function propsOf(tag) {
  const open = BLOCK.indexOf(`<${tag}\n`);
  expect(open, `<${tag} moved — re-anchor this guard`).toBeGreaterThan(-1);
  const close = BLOCK.indexOf('/>', open);
  return BLOCK.slice(open + tag.length + 2, close).split('\n').map((line) => line.trim()).filter(Boolean);
}

// Frozen from 495ee07b (spec §11.3 "unchanged legacy render checks"): S0 moved
// these three elements into consts and must not have touched a prop. No suite
// renders these shells through App with their props asserted, so these lists
// are where a dropped or renamed prop shows.
const LEGACY_PROPS_AT_495EE07B = {
  DashboardComponent: [
    'user={user}', 'setShowForge={setShowForge}', 'onCreateAgentBattle={handleCreateAgentTrainingBattle}',
    'onEnterBattle={handleEnterCeremonyBattle}', 'onOpenAgentBattle={handleOpenAgentBattle}', 'activeBattles={activeBattles}',
    'activeDraftBattles={activeDraftBattles}', 'activeTrainingBattles={activeTrainingBattles}',
    'activeAgentBattles={activeAgentBattles}', 'voiceLayerCaches={voiceLayerCaches}', 'lobbyBattles={lobbyBattles}',
    'completedBattles={completedBattles}', 'setCurrentBattle={setCurrentBattle}', 'setCurrentDraft={setCurrentDraft}',
    'setScreen={setScreen}', 'setActiveBattleId={setActiveBattleId}', 'setBattleToJoin={setBattleToJoin}',
    'copyToClipboard={copyToClipboard}', 'setShowBaggerBombModal={setShowBaggerBombModal}',
    'setShowSnakeDraftModal={setShowSnakeDraftModal}', 'setShowBaggerBombTrainingConfirm={setShowBaggerBombTrainingConfirm}',
    'setShowTrainingConfirmModal={setShowTrainingConfirmModal}', 'setTrainingConfirmType={setTrainingConfirmType}',
    'setSidebarOpen={setSidebarOpen}', 'unreadCount={unreadCount}', 'activeDraftBanner={activeDraftBanner}',
    'setActiveDraftBanner={setActiveDraftBanner}', 'onStoryPress={(story) => handleStorySelect(story)}',
  ],
  CommandDashboardDesktop: [
    'user={user}', 'setScreen={setScreen}', 'setSidebarOpen={setSidebarOpen}', 'unreadCount={unreadCount}',
    'setShowForge={setShowForge}', 'setCurrentBattle={setCurrentBattle}', 'activeAgentBattles={activeAgentBattles}',
    'voiceLayerCaches={voiceLayerCaches}', 'onCreateAgentBattle={handleCreateAgentTrainingBattle}',
    'onEnterBattle={handleEnterCeremonyBattle}', 'onOpenAgentBattle={handleOpenAgentBattle}',
  ],
  DashboardDesktop: [
    'user={user}', 'activeBattles={activeBattles}', 'activeDraftBattles={activeDraftBattles}',
    'activeTrainingBattles={activeTrainingBattles}', 'activeAgentBattles={activeAgentBattles}', 'lobbyBattles={lobbyBattles}',
    'completedBattles={completedBattles}', 'setCurrentBattle={setCurrentBattle}', 'setCurrentDraft={setCurrentDraft}',
    'setScreen={setScreen}', 'setActiveBattleId={setActiveBattleId}', 'setBattleToJoin={setBattleToJoin}',
    'copyToClipboard={copyToClipboard}', 'setShowBaggerBombModal={setShowBaggerBombModal}',
    'setShowSnakeDraftModal={setShowSnakeDraftModal}', 'setShowBaggerBombTrainingConfirm={setShowBaggerBombTrainingConfirm}',
    'setShowTrainingConfirmModal={setShowTrainingConfirmModal}', 'setTrainingConfirmType={setTrainingConfirmType}',
    'activeDraftBanner={activeDraftBanner}', 'setActiveDraftBanner={setActiveDraftBanner}',
    'sidebarCollapsed={sidebarCollapsed}', 'onStoryPress={(story) => handleStorySelect(story)}',
  ],
};

describe('S0 mount sites — the three legacy elements keep their pre-S0 props', () => {
  it.each(Object.keys(LEGACY_PROPS_AT_495EE07B))('<%s> has exactly its 495ee07b props, in order', (tag) => {
    expect(propsOf(tag)).toEqual(LEGACY_PROPS_AT_495EE07B[tag]);
  });
});

describe('S0 mount sites — the dashboard block from the pick to its end, as a whole', () => {
  it('is exactly the pick, the mobile site and the desktop site: nothing added, removed or reordered', () => {
    // The rows above pin the parts; this one pins that nothing sits between
    // them — no early `return` that skips a site's boundary, no shadowing
    // `dashboardPick`, no sibling inside a wrapper, no second element. Built
    // from the same frozen prop lists, normalized like siteTree().
    const props = (tag) => LEGACY_PROPS_AT_495EE07B[tag].join(' ');
    const boundaryOpen = 'return ( <ErrorBoundary name="Dashboard" onNavigateDashboard={() => { setScreen(\'home\'); }}> <div style={containerStyle}>';
    const expected = [
      'const dashboardPick = pickDashboardShell({ hubOn: isCommandCenterHubOn(), isMobile, mobileDashboardOn: COMMAND_DASHBOARD_ENABLED, desktopDashboardOn: COMMAND_DASHBOARD_DESKTOP_ENABLED, });',
      'if (isMobile) {',
      'const DashboardComponent = COMMAND_DASHBOARD_ENABLED ? CommandDashboard : DashboardLoop;',
      `const legacyDashboard = ( <DashboardComponent ${props('DashboardComponent')} /> );`,
      boundaryOpen,
      '{isStarfieldMobileOn() ? <StarfieldBackground mode="mobile" liveGames={starfieldLiveGames} /> : <DesktopBackground isDesktop={isDesktop} />}',
      '{dashboardPick.shell === DASHBOARD_SHELLS.HUB ? <CommandCenterHubGate site="mobile" hub={hubProps} legacy={legacyDashboard} onFallback={setHubFallback} /> : legacyDashboard}',
      '</div> </ErrorBoundary> ); }',
      "const sidebarOffsetStyle = { marginLeft: sidebarCollapsed ? '64px' : '220px', transition: 'margin-left 0.2s ease' };",
      'const legacyDesktopDashboard = COMMAND_DASHBOARD_DESKTOP_ENABLED ? (',
      `<div style={sidebarOffsetStyle}> <CommandDashboardDesktop ${props('CommandDashboardDesktop')} /> </div>`,
      `) : ( <DashboardDesktop ${props('DashboardDesktop')} /> );`,
      boundaryOpen,
      '{isStarfieldOn() ? <StarfieldBackground mode="desktop" liveGames={starfieldLiveGames} /> : <DesktopBackground isDesktop={isDesktop} />}',
      '{dashboardPick.shell === DASHBOARD_SHELLS.HUB ? ( <CommandCenterHubGate site="desktop" hub={hubProps} legacy={legacyDesktopDashboard} frame={(hubOutput) => <div style={sidebarOffsetStyle}>{hubOutput}</div>} onFallback={setHubFallback} /> ) : legacyDesktopDashboard}',
      '</div> </ErrorBoundary> ); }',
    ].join(' ');
    const fromPick = BLOCK.slice(BLOCK.indexOf('const dashboardPick = pickDashboardShell('));
    expect(fromPick.replace(/\{\s*\}/g, '').replace(/\s+/g, ' ').trim()).toBe(expected);
  });
});

describe('S0 mount sites — each shell is mounted once, and only through the pick', () => {
  it('one mount per legacy shell, two gates, and no other way in', () => {
    expect(count(/<DashboardComponent\b/)).toBe(1);
    expect(count(/<CommandDashboardDesktop\b/)).toBe(1);
    expect(count(/<DashboardDesktop\b/)).toBe(1);
    // CommandDashboard and DashboardLoop render only as DashboardComponent.
    expect(count(/<CommandDashboard\b(?!Desktop)/)).toBe(0);
    expect(count(/<DashboardLoop\b/)).toBe(0);
    expect(count(/<CommandCenterHubGate\b/)).toBe(2);
    // ...and no other reference at all (createElement, a prop, an alias): the
    // import's binding and path, plus the two tags.
    expect(count(/\bCommandCenterHubGate\b/)).toBe(4);
    expect(count(/<CommandCenterHub\b(?!Gate)/)).toBe(0);
  });

  it('App imports the gate and the picker statically, and never the hub module', () => {
    expect(APP).toContain("import CommandCenterHubGate from './components/CommandCenter/CommandCenterHubGate';");
    expect(APP).toContain("import { pickDashboardShell, DASHBOARD_SHELLS } from './components/CommandCenter/pickDashboardShell';");
    // No literal naming the hub module, in any form (hubPathLiterals, below).
    expect(hubPathLiterals(APP)).toEqual([]);
  });
});

// ── S5: the hub's props, the Forge bridge and the two chrome conditions ─────
//
// App.jsx is imported by one suite, at desktop width, so what S5 added to it is
// pinned as source text (comments stripped, whitespace collapsed) and the
// decisions it calls are tested where they live (hubChrome.test.js).

describe('S5 mount sites — the hub\'s props, the Forge bridge and the chrome conditions (rulings R-S5-5, R-S5-7, R-S5-9)', () => {
  const flat = APP.replace(/\s+/g, ' ');
  const GET_SCREEN_CONTENT = flat.indexOf('const getScreenContent = () => {');

  it('hubProps is built OUTSIDE the dashboard block, from values App already holds, and handed to both gates', () => {
    expect(flat).toContain(HUB_PROPS);
    expect(BLOCK).not.toContain('hubProps =');
    // League hide (BB-1, Nov 15, 2026; a deliberate change): the definition, the two gates, and the BaggerBomb page's route
    // (`<BaggerBombPage … hub={hubProps} />`, rendered only while LEAGUE_HIDE_ENABLED is on). That fourth use sits OUTSIDE the
    // dashboard block, so the block still holds exactly the two gates.
    expect(count(/\bhubProps\b/)).toBe(4);
    expect(BLOCK.match(/hub=\{hubProps\}/g)).toHaveLength(2);
    expect(flat.indexOf('const hubProps')).toBeGreaterThan(-1);
    expect(flat.indexOf('const hubProps')).toBeLessThan(GET_SCREEN_CONTENT);
  });

  it('the two keys the phone menu needs, the drawer and the unread count, are state App already holds, declared before hubProps and handed to the legacy dashboards too (founder ruling Q-S5-1)', () => {
    expect(flat).toContain('const [sidebarOpen, setSidebarOpen] = useState(false);');
    expect(flat).toContain('const [unreadCount, setUnreadCount] = useState(0);');
    expect(flat.indexOf('const [sidebarOpen, setSidebarOpen]')).toBeLessThan(flat.indexOf('const hubProps'));
    expect(flat.indexOf('const [unreadCount, setUnreadCount]')).toBeLessThan(flat.indexOf('const hubProps'));
    expect(flat).toContain('setSidebarOpen={setSidebarOpen} unreadCount={unreadCount}');
  });

  it('the menu button is wired by the phone composition only: PhoneHub hands the header the action, WideHub does not, and the header draws it for the phone alone', () => {
    const hubSource = stripComments(read(HUB_FILE('CommandCenterHub.jsx')));
    expect(hubSource.match(/onOpenMenu=/g)).toHaveLength(1);
    expect(hubSource.indexOf('onOpenMenu=')).toBeGreaterThan(hubSource.indexOf('function PhoneHub'));
    expect(hubSource.indexOf('onOpenMenu=')).toBeLessThan(hubSource.indexOf('function WideHub'));
    expect(stripComments(read(HUB_FILE('HubHeader.jsx')))).toContain("const canMenu = phone && typeof onOpenMenu === 'function';");
  });

  it('onOpenForge sets the Forge\'s first area (when the request names one) in the SAME handler as showForge, and otherwise is the bare setShowForge(true)', () => {
    expect(flat).toContain('const onOpenForge = (request) => { const area = forgeAreaOf(request); if (area) setForgeInitialView(area); setShowForge(true); };');
    expect(flat.indexOf('const onOpenForge')).toBeLessThan(GET_SCREEN_CONTENT);
    // setForgeInitialView has exactly three callers: the reset effect, the watchlist editor's return, and this bridge.
    expect(count(/\bsetForgeInitialView\(/)).toBe(3);
  });

  it('the effect that resets the Forge\'s view for the NEXT open is unchanged, so every existing Forge open still lands on the overview', () => {
    expect(flat).toContain("useEffect(() => { if (showForge) setForgeInitialView('overview'); }, [showForge]);");
    expect(flat).toContain("const [forgeInitialView, setForgeInitialView] = useState('discover');");
    expect(flat).toContain('initialArea={forgeInitialView}');
  });

  it('the hub\'s chrome predicate is computed once, from the screen and the Forge flag, before the screens are chosen', () => {
    expect(flat).toContain('const hubOwnsScreen = hubOwnsDashboard({ screen, showForge, hubFailed: hubFallback });');
    // the ONE inert state the fallback signal needs: declared once, set only through the two gates' onFallback
    expect(flat).toContain('const [hubFallback, setHubFallback] = useState(false);');
    expect(count(/\bsetHubFallback\b/)).toBe(3);
    expect(count(/\bhubFallback\b/)).toBe(2);
    expect(count(/\bhubOwnsDashboard\b/)).toBe(2);
    expect(flat.indexOf('const hubOwnsScreen')).toBeLessThan(GET_SCREEN_CONTENT);
    expect(flat).toContain("import { forgeAreaOf, hubOwnsDashboard } from './components/CommandCenter/hubChrome';");
  });

  it('the active-season banner is withheld while the hub is the dashboard, and keeps every condition it had', () => {
    expect(flat).toContain("{user && isMobile && screen !== 'home' && !GAMEPLAY_SCREENS.includes(screen) && activeSeason && activeSeasonEntry && !hubOwnsScreen && (");
    expect(count(/<ActiveSeasonBanner\b/)).toBe(1);
  });

  it('the ClashBot widget stays mounted for every signed-in user; only its `hidden` gained the hub condition, beside the Battle View\'s', () => {
    expect(count(/<ClashBotWidget\b/)).toBe(1);
    expect(flat).toMatch(/\{user && \( <ClashBotWidget user=\{user\} screen=\{screen\} gameMode=\{gameMode\} currentBattle=\{currentBattle\} colors=\{colors\} isDesktop=\{isDesktop\} hidden=\{\(isCharacterPaneOn\(\) && screen === 'battle' && currentBattle\?\.agentDeployed === true\) \|\| hubOwnsScreen\} \/> \)\}/);
  });

  it('hubChrome.js stays tiny for the main chunk: it imports the hub flag accessor and nothing else', () => {
    expect(importsOf('src/components/CommandCenter/hubChrome.js')).toEqual(['../../config/featureFlags']);
    expect(stripComments(read('src/components/CommandCenter/hubChrome.js'))).not.toMatch(/\b(?:window|document|localStorage|sessionStorage|setTimeout|useEffect|fetch)\b/);
  });

  it('the legacy shells are still handed no hub prop: S5 added nothing to a legacy element', () => {
    for (const tag of Object.keys(LEGACY_PROPS_AT_495EE07B)) expect(propsOf(tag).some((line) => /hub/i.test(line)), tag).toBe(false);
  });
});

// ── The hub chunk: one way in, and nothing running inside it ────────────────

const SOURCE_FILE = /\.[mc]?jsx?$/;
const TEST_FILE = /\.test\.[mc]?jsx?$/;

/** Every non-test source file under src/ (.js, .jsx, .mjs, .cjs). */
function sourceFiles() {
  const out = [];
  const walk = (abs) => {
    for (const ent of readdirSync(abs, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name.startsWith('.') || ent.name === '__golden__') continue;
      const child = path.join(abs, ent.name);
      if (ent.isDirectory()) walk(child);
      else if (SOURCE_FILE.test(ent.name) && !TEST_FILE.test(ent.name)) {
        out.push(path.relative(REPO_ROOT, child).split(path.sep).join('/'));
      }
    }
  };
  walk(path.join(REPO_ROOT, 'src'));
  return out;
}

const GATE = 'src/components/CommandCenter/CommandCenterHubGate.jsx';

/**
 * Every string literal — quotes or backticks, with or without an extension —
 * that names the hub module, wherever it sits: import(), from, require,
 * import.meta.glob or anything else. A literal naming CommandCenterHubGate does
 * not count. Each is reported with whether it is the argument of an import().
 */
const HUB_PATH_LITERAL = /(['"`])([^'"`\n]*\bCommandCenterHub(?:\.[mc]?jsx?)?)\1/g;

function hubPathLiterals(code) {
  const out = [];
  for (let m = HUB_PATH_LITERAL.exec(code); m !== null; m = HUB_PATH_LITERAL.exec(code)) {
    const viaImportCall = /\bimport\s*\(\s*$/.test(code.slice(Math.max(0, m.index - 24), m.index));
    out.push(`${viaImportCall ? 'import(' : ''}${m[2]}`);
  }
  HUB_PATH_LITERAL.lastIndex = 0;
  return out;
}

describe('S0 hub chunk — reached only through the gate\'s dynamic import', () => {
  it('the one reference to the hub module in src/ is the gate\'s import()', () => {
    const files = sourceFiles();
    expect(files.length, 'the src walk found nothing, so this row would be vacuous').toBeGreaterThan(100);
    const refs = files.flatMap((rel) => hubPathLiterals(stripComments(read(rel))).map((ref) => `${rel} ${ref}`));
    expect(refs).toEqual([`${GATE} import(./CommandCenterHub`]);
    // Reads every file under src/: 2.4 s alone, over the 5 s default when the suite runs wide.
  }, 30000);

  it('the reference scan is not vacuous: it sees every form a reference can take', () => {
    for (const planted of [
      "import('./components/CommandCenter/CommandCenterHub.jsx');",
      'import(`./components/CommandCenter/CommandCenterHub`);',
      "import.meta.glob('./components/CommandCenter/CommandCenterHub.jsx', { eager: true });",
      "const Hub = require('../CommandCenter/CommandCenterHub');",
      "import Hub from '@/components/CommandCenter/CommandCenterHub';",
    ]) {
      expect(hubPathLiterals(planted), planted).toHaveLength(1);
    }
    expect(hubPathLiterals("import CommandCenterHubGate from './components/CommandCenter/CommandCenterHubGate';")).toEqual([]);
  });

  it('the gate\'s default export binds that import and the real page reload', () => {
    const code = stripComments(read(GATE));
    expect(code).toContain("export default createCommandCenterHubGate(() => import('./CommandCenterHub'));");
    expect(code).toMatch(/export function reloadPage\(location = window\.location\) \{\n {2}location\.reload\(\);\n\}/);
    expect(code).toMatch(/export function createCommandCenterHubGate\(importHub, \{ reload = reloadPage \} = \{\}\)/);
  });
});

/**
 * Static module edges: `import … from`, side-effect `import '…'`, and `export … from` re-exports,
 * spaced or not (`from"x"`, `import"x"`), at a line start or after a `;` (S1 review L5-19).
 */
const MODULE_EDGE = /(?:^|[\n;])\s*(?:import|export)\b\s*(?:[^'"]*?\bfrom\s*)?['"]([^'"]+)['"]/g;

/** Load-time edges: `import(…)`, `require(…)` and `import.meta.glob(…)` with a literal specifier (S1 review L5-8). */
const LAZY_EDGE = /\b(?:import|require|import\.meta\.glob(?:Eager)?)\s*\(\s*(['"`])([^'"`]+)\1/g;

function lazyImportsOfCode(code) {
  const specs = [];
  for (let m = LAZY_EDGE.exec(code); m !== null; m = LAZY_EDGE.exec(code)) specs.push(m[2]);
  LAZY_EDGE.lastIndex = 0;
  return specs;
}

function importsOfCode(code) {
  const specs = [];
  for (let m = MODULE_EDGE.exec(code); m !== null; m = MODULE_EDGE.exec(code)) specs.push(m[1]);
  MODULE_EDGE.lastIndex = 0;
  return specs;
}
const importsOf = (rel) => importsOfCode(stripComments(read(rel)));

function resolveRelative(fromRel, spec) {
  const base = path.join(path.dirname(path.join(REPO_ROOT, fromRel)), spec);
  const hit = [base, `${base}.js`, `${base}.jsx`, `${base}.mjs`, path.join(base, 'index.js')]
    .find((c) => existsSync(c) && !c.endsWith(path.sep));
  return hit ? path.relative(REPO_ROOT, hit).split(path.sep).join('/') : null;
}

/** Every string literal (quotes or backticks) that is a path into, or onto, a directory named CommandCenter. */
const HUB_DIR_LITERAL = /(['"`])((?:[^'"`\n]*\/)?CommandCenter(?:\/[^'"`\n]*)?)\1/g;

function hubDirLiterals(code) {
  const out = [];
  for (let m = HUB_DIR_LITERAL.exec(code); m !== null; m = HUB_DIR_LITERAL.exec(code)) out.push(m[2]);
  HUB_DIR_LITERAL.lastIndex = 0;
  return out;
}

/**
 * Import / re-export edges from `rel` that land in the hub directory (relative specifiers and the @/ alias):
 * static ones as `a -> b`, load-time ones (`import()`, `require()`, `import.meta.glob()`) as `a -> lazy b`.
 */
function edgesIntoHub(rel, code) {
  const resolve = (spec) => {
    if (spec.startsWith('.')) return resolveRelative(rel, spec);
    if (spec.startsWith('@/')) return resolveRelative('src/index.js', `./${spec.slice(2)}`);
    return null;
  };
  const into = (spec) => {
    const resolved = resolve(spec);
    return resolved && resolved.startsWith(`${HUB_DIR}/`) ? resolved : null;
  };
  return [
    ...importsOfCode(code).map(into).filter(Boolean).map((to) => `${rel} -> ${to}`),
    ...lazyImportsOfCode(code).map(into).filter(Boolean).map((to) => `${rel} -> lazy ${to}`),
  ];
}

// S1 (prompt §5): the hub side may reach these shipped first-party modules.
// The walk records them and does not enter them: each is owned, reviewed and
// guarded elsewhere, and its own effects are its own. Anything else outside
// src/components/CommandCenter/ that the hub reaches fails the walk.
const PERMITTED_TERMINALS = Object.freeze({
  'src/contexts/UserContext.jsx': 'useUser() — the signed-in user for the header line (prompt §4.1)',
  'src/components/Dashboard/deployCeremony/HoldToDeployButton.jsx': 'the shipped hold control, rendered disabled with no onComplete (prompt §4.4)',
  'src/theme/cssTokens.js': 'the colour token bridge (BUILD_RULES §10)',
  'src/theme/motion.js': 'the motion vocabulary (BUILD_RULES §11)',
  // S2a (prompt §4): the pure deploy selectors' three shipped, Node-clean inputs, each
  // already in the main graph — App imports commandCenterLiveBattles and leagueTournament;
  // hypothesisRecords arrives through App → the Command dashboards → services/agentDeploy —
  // so the hub chunk duplicates none (the S2a review's build comparison, A4-3).
  'src/utils/commandCenterLiveBattles.js': 'deriveDeployGate and DEPLOY_BLOCK_REASON — the retained gate the deploy selector computes (spec §3.1)',
  'src/constants/leagueTournament.js': 'TRAINING_CLONE_ID_PREFIX — the active poll\'s training-clone exclusion (spec §3)',
  'src/constants/hypothesisRecords.js': 'DEPLOY_REFUSAL_CODE and DUE_DEPLOY_LINE — the review-due refusal the translator keeps (ruling R-S2A-2)',
  // S3 (the readers): the shipped readers and their shipped inputs. Each is already in the
  // main graph but reviewAvailability.js, which only the hub chunk reaches (the Film Room
  // coordinator's one helper, spec §6).
  'src/services/authIdentity.js': 'useAuthIdentity — the one identity source App\'s poll uses too (ruling R-S3-2)',
  'src/hooks/useAgent.js': 'the owner-tagged ranked agent read (ruling R-S3-4)',
  'src/services/completedAgentBattles.js': 'the completed read the legacy hook shares — the ten-game window (ruling R-S3-5)',
  'src/utils/reviewAvailability.js': 'getReviewAvailability, unmodified — the coordinator\'s only Film Room helper (ruling R-S3-6)',
  'src/utils/stockThresholdModel.js': 'displayedStockScores and STOCK_RESULT_UNAVAILABLE — the scores a reader may show (v2 Ruling 16; R-S3-7)',
  'src/adapters/baggerbombAdapter.js': 'derivePhase and toMillis — the Desk\'s pre-open rule and the one timestamp normalizer (R-S3-8, spec §8.2)',
  'src/utils/marketSchedule.js': 'getMarketState — the market clock the pre-open rule reads (R-S3-8)',
  'src/constants/filmTape.js': 'FILM_ROOM_ROUTE — the helper\'s target, the only route a tape opens (spec §6)',
  // S3 and S5 both read the flags, so the one terminal carries both reasons.
  'src/config/featureFlags.js': 'CASUAL_CLONE_CONCURRENCY_ENABLED, read at render as the shells read it (ruling R-S3-9); '
    + 'the flags the Loadout reads, through hub/hubFlags.js, and the hub flag accessor hubChrome.js reads (rulings R-S5-2, R-S5-7)',
  // S5 (prompt §3): the owner's loadout and the retained entry points reach the shipped sheets, services and flags,
  // all of them already in the main graph (the shells import them), so the hub chunk duplicates none.
  'src/utils/equipSlots.js': 'getEquipSlots — which slots the shells render; the adjustments card follows it (ruling R-S5-1)',
  'src/utils/traitSlotSummary.js': 'getTraitSlotSummary — the adjustments summary (ruling R-S5-1)',
  'src/data/archetypeDisplay.js': "getArchetypeDisplayName, read only through hub/archetypeLines.js — the hub's one §2.3 importer (ruling R-S5-1)",
  'src/data/archetypeIdentity.js': 'the archetype dispositions, read only through hub/archetypeLines.js (ruling R-S5-1)',
  'src/services/forgeWatchlistService.js': 'listWatchlists — the equipped list resolves against the existing list route, read per mount (ruling R-S5-1)',
  'src/components/Forge/Watchlist/filterWatchlistsByStatus.js': "the shells' committed-lists filter",
  'src/services/agentService.js': "equipWatchlist / unequipWatchlist — today's approved writes, from the watchlist sheet (ruling R-S5-4)",
  'src/hooks/useMasteryProfile.js': "the owner's mastery profile for the agent record sheet — zero reads while the surface is dark",
  'src/constants/agentProgression.js': "getLevelConfig / getNextLevelInfo — the record sheet's level inputs, the pure functions useAgent uses",
  'src/components/ClashBot/ClashBotWidget.jsx': "CLASHBOT_OPEN_EVENT — the bug report's open event; the widget stays mounted at App (ruling R-S5-7)",
  'src/components/Dashboard/AgentRecordSheet.jsx': 'the shipped agent record sheet, reused unchanged (ruling R-S5-4)',
  'src/components/Dashboard/ArchetypePicker.jsx': 'the shipped archetype picker, reused unchanged (ruling R-S5-4)',
  'src/components/Dashboard/EquipSheet.jsx': 'the shipped watchlist sheet, reused unchanged (ruling R-S5-4)',
  'src/components/Dashboard/TraitsSheet.jsx': 'the shipped traits sheet, reused unchanged (ruling R-S5-4)',
  // S4 (rulings R-S4-1, R-S4-4): the brief's existing hook, which owns its read and its one retry (the hub adds no read of
  // its own), and the shared lean kernel Activity asks which standing leans a game would carry (Display-Agreement §9).
  'src/hooks/useDailyRegimeBrief.js': 'the Daily Regime Brief hook, reused unchanged but for the additive generatedAt (ruling R-S4-4) and its retry\'s unmount check (ruling R-S8F-4)',
  'api/_utils/leanRevalidation.js': 'revalidateStandingLeans at its default cap — the call the battle snapshot and the Forge Character tab make; Activity lists only the leans a game would carry (ruling R-S4-1)',
  // S2b (rulings R-S2b-1 … R-S2b-7): the deploy provider at App's root — already in the main graph (App imports it) —
  // whose context and owner-tagged progress store the hub reads; the shipped Scouting Board, mounted in the hub
  // unchanged (already in the main graph through the Command dashboards); the in-progress refusal's one line, which
  // the ceremony shows too (already in the main graph through services/agentDeploy).
  'src/contexts/DeployAttemptContext.jsx': 'useDeployAttempt and useHoldProgress — the root deploy provider the hub admits through (ruling R-S2b-1)',
  'src/components/Dashboard/ScoutingBoardSheet.jsx': 'the shipped Scouting Board, reused unchanged; its deploy goes through the provider (ruling R-S2b-7)',
  'src/constants/deployOutcomes.js': 'DEPLOY_IN_PROGRESS_LINE and isInProgressRefusal — the 429 in-progress refusal, one line for ceremony and hub (ruling R-S2b-9b)',
  // S6 (rulings R-S6-2, R-S6-3): the equipped list's idea, through the existing list reader (GET only; the service's writers are never imported),
  // and the Forge's own words for it — status and time-frame labels, the blessed review-due line, the research lines. Both are
  // Node-clean, already in the main graph (the deploy station reads the same service), and recorded here, not entered.
  'src/services/hypothesisVersionService.js': 'listHypothesisVersions — the existing idea list reader; no writer is imported (ruling R-S6-2)',
  // R-S6-2's "no writer is imported" covers the hub's OWN imports. The Shared Research sheet's service
  // (src/services/sharedResearchService.js, the body's alone, behind the second load-time edge) imports a writer outside this
  // directory, transitionHypothesis, for "Use it in my next game" (B2 K-9; Amendment E V1.1 §3.2's terminal note).
  'src/components/Forge/Watchlist/ideaCopy.js': "the Forge's idea words: STATUS_LABELS, HORIZON_LABELS, windowTextOf, formatIdeaDate, lifecycleLineFor, researchLinesOf (ruling R-S6-3)",
  // S6 (review H-3): the deploy's OWN ticker filter, called not copied — how many of a list's names the agent is handed. The honest line
  // and "Deploying with" are said only for a list the agent is handed. Pure and import-free; not fenced (BUILD_RULES §1).
  'api/_utils/watchlistEquip.js': 'extractTickerSymbols — the server\'s filter of a list\'s names (review H-3)',
  // Agent form build S1: the agent identity program's flag module (its own, not featureFlags.js, for the entry chunk's
  // sake), read as the literal AGENT_FORM_HUB_ENABLED at the two stage sites and the read scope. It imports nothing:
  // graph() stops here without reading it, so the "flag module imports nothing" row pins that (S1 review SR-2).
  'src/config/agentFormFlags.js': 'AGENT_FORM_HUB_ENABLED — the armored hero, read as a literal ternary so flag-off folds away (build S1)',
  // Huddle S1 (Huddle spec Amendment C V1.2 §C7, §C8; Command Center spec V1.2 Amendment D §D3, §D4): the Huddle's flag module
  // (its own, for the entry chunk's sake; read as the literal DRB_HUDDLE_ENABLED, so flag-off folds away; it imports nothing:
  // the row below reads inside it), the two readers — one per record, keyed by uid and auth epoch, each with a single import of
  // src/services/huddleService.js, called once in ConnectedHub — and the sheet's body, which holds the <audio> element, its
  // listeners and the playback-token call the hub may not (a static import: the hub graph keeps its one lazy edge; build report
  // RF-4). Each reader's and the body's activity is pinned call by call in commandCenterHub.activity.guard.test.js.
  'src/config/huddleFlags.js': 'DRB_HUDDLE_ENABLED — the Huddle, read as a literal so flag-off folds away (Huddle S1)',
  'src/hooks/useHuddleToday.js': "the Huddle record's one reader: the status route on mount, Retry, sheet open, confirm/skip and visibilitychange — no poll (Huddle C §C7)",
  'src/hooks/useHuddleHistory.js': "the plan history's one reader, once per owner and epoch (Huddle C §C7)",
  'src/components/Huddle/HuddleSheetBody.jsx': 'the Huddle sheet body: audio (no autoplay; stops on unmount, hidden tab, ceremony), transcript, plan card (Huddle C §C8)',
  // Build A2 (per-game loadouts; Phase 0 armory report §9 A2): reached only from the arms both PER_GAME_LOADOUT_ENABLED and
  // AGENT_FORM_ARMORY_ENABLED hold. The flag module imports nothing; the model and the copy table are Node-clean and pure
  // (the server shares the model; the League's lazy line shares the table); the two services are the writers' thin clients
  // and the League lock's client read.
  'src/config/perGameLoadoutFlags.js': 'PER_GAME_LOADOUT_ENABLED — per-game loadouts, read as a literal ternary so flag-off folds away (build A2)',
  'src/constants/perGameLoadout.js': 'the per-game loadout model the server shares: the two loadouts, the League lock and its end (build A2)',
  'src/constants/loadoutCopy.js': 'LOADOUT_COPY — the loadout surfaces\' words, one table for the hub and the League, a hub copy guard table (build A2)',
  'src/services/loadoutService.js': 'changeLoadoutArchetype, equipLoadoutBook, unequipLoadoutBook — today\'s three writers with the `loadout` they set (build A2)',
  'src/services/leagueLockService.js': 'subscribeLeagueLock — the League lock\'s client read: the writers\' own query, judged by the shared rule (build A2)',
  // The armory flip's LD-1 (founder ruling, Nov 8, 2026): the League door's one-shot intent. Outside this directory because
  // App marks it (App reaches here only through the gate, the picker and the chrome predicates); it imports nothing and
  // reads no flag, so the walk stopping here hides nothing.
  'src/utils/hubEntryIntent.js': 'takeLoadoutEntry — the League door\'s one-shot intent, taken by each shell\'s first render on the flag-on arm (LD-1), or, with the portfolio switch on, by the book scope for the shell (Amendment B PH-30)',
  // Command Center Amendment E V1.1 Part 2 (§1, §2.2, §3; rulings R-D1 to R-D4): the research door. The flag module (its own, for
  // the entry chunk's sake; read at call time through hub/hubFlags.js sharedResearchMode(); it imports nothing: the row below reads
  // inside it); the admission hook and the two readers, one per record, keyed by uid and auth epoch, each with a SINGLE import
  // (the verdict reader, fetchFeed, the researchWork query) and each called once in ConnectedHub; and the story selector, pure.
  // Their activity is pinned call by call in commandCenterHub.activity.guard.test.js. The sheet's BODY is not a terminal: it is
  // behind the second load-time edge (RESEARCH_EDGE below), which the static walk does not follow.
  'src/config/sharedResearchFlags.js': 'SHARED_RESEARCH_MODE and SHARED_RESEARCH_MODES — the research door\'s mode, read at call time through hub/hubFlags.js (Amendment E §1; R-D4)',
  'src/hooks/useHubResearchAdmission.js': 'who the research door admits: the mode handed in; at allowlist the cached cockpit-status verdict for an owned agentBattles id the hub already holds (Amendment E §1)',
  'src/hooks/useHubStories.js': 'the stories reader: fetchFeed() once per owner and epoch, for an admitted player only, Retry, no poll (Amendment E §1; R-D2)',
  'src/hooks/useHubSharedResearch.js': 'the research reader: the owner\'s newest 20 researchWork records, kept to shared_research, once per owner and epoch, Retry, no poll (Amendment E §1)',
  'src/selectors/storySelection.js': 'selectStories — the story selector, pure: five eligible types, the required fields, newest first, five at most, the beat\'s question (Amendment E §2.2)',
  // The Plans tab (the go of 22 Dec 2026, ruling 9): the tab's one read, called once in the shell's plans scope (HubPlansScope.jsx),
  // which is reached only behind the form switch's literal. It imports its service's requests and, since session 2 (the go of 23 Dec 2026,
  // section 4), the loop that moves a run (src/hooks/hubPlansRun.js). The activity of both, the run's one
  // timer included, is pinned call by call in commandCenterHub.activity.guard.test.js.
  'src/hooks/useHubPlans.js': 'the Plans tab\'s one read, keyed by owner and epoch: on mount and on a return to the app, Try again, no poll; the notice\'s acceptance; and, for session 2, a run\'s start and its steps (one at a time, one timer) and one plan\'s read, Follow and Stop',
  // Monitoring in tabs, the screens (the go of Dec 28, 2026, ruling 9): the pictures of what a followed plan's idea is about, reached only from behind
  // the form switch's literal. Data alone, with colors of its own: src/theme/tokens.guard.test.js holds them, and who may take the drawings.
  // The Connections tab's eight (the plan thread's page of Dec 30, 2026) stand in the same file and load with it.
  'src/data/ideaPictures.js': 'IDEA_PICTURES — the 54 approved drawings, their names, and the words, industries and stocks that call them (Monitoring, session 2); PLACE_PICTURES — the eight of the places on Connections',
  // Practice Field build B3 (B3 §4): the idea book's entry card — the hub's ONE import of it, rendered at ONE site
  // (sections/ActivitySection.jsx) behind its switch's literal (PRACTICE_FIELD_SCREEN_ENABLED, off on merge, so the site folds
  // away). The card owns its one read (GET /api/practice-field/book, keyed by uid and auth epoch; on mount, on open and on
  // window focus — no poll) and the page it opens as a layer over the app; its own suites pin that.
  'src/components/PracticeField/IdeaBookEntry.jsx': 'the idea book entry card and its read-only page: one read per owner and epoch, on mount, open and focus, no poll (Practice Field B3 §4)',
  // The portfolio hub's slice 1 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §3, §4; ruling PH-20):
  // the portfolio switch's flag module (its own, for the fold's sake; read as the literal COMMAND_CENTER_PORTFOLIO_HUB_ENABLED at
  // the connected arm (CommandCenterHub.jsx), the card's hub site (sections/ActivitySection.jsx) and the decision's default
  // (hub/hubLayout.js), so with it false every read folds away; it imports nothing: its pin row reads inside it). With it on, the
  // book's ONE read moves from the card to the connected shell's scope (HubBookScope.jsx), through the card's module above (its
  // re-export of useIdeaBook, the same hook, keyed by owner and epoch, no poll): still one read, now at the shell. Inside the scope the
  // card's site draws nothing (the cleanup after the flip, Amendment G PH-82). The exports the hub takes from both are named in the S5
  // row below.
  'src/config/commandCenterPortfolioFlags.js': 'COMMAND_CENTER_PORTFOLIO_HUB_ENABLED — the portfolio hub, read as a literal so flag-off folds away (spec 20261126 PH-20)',
  // The portfolio hub's slice 3 (spec 20261126 §4 slice 3, PH-10; Amendment A PH-25, PH-28): the book layout draws the Idea book's
  // own parts — the book line, the desk rows (the strip), the positions table (its in-place detail panels inside it) and, on the
  // Setups tab, the Desks content — from the scope's one read (HubBookScope.jsx), handed in as the view: no read of their own. The
  // walk stops at the screen's module, whose default export (the full-window page) keeps its own window listener and effects; the
  // hub takes only the six parts (four since slice 3, two more since slice 4), named in the S5 row below, and none of them holds an effect, a timer, a listener or a read
  // (IdeaBookScreen.jsx). The parts' options are a scope of their own (ideaBookPartsOptions.js: one pure-marked createContext and
  // nothing else), set by the Overview to turn the Cash row off; the screen never sets it.
  'src/components/PracticeField/IdeaBookScreen.jsx': "the Idea book's parts — BookLine, Strip, PosTable, DesksTab, IdeaPanel and HistoryTab — drawn from the scope's one read, handed in (spec 20261126 PH-10; slice 4)",
  'src/components/PracticeField/ideaBookPartsOptions.js': "the Idea book parts' options scope: the Cash row off in the hub's Overview, the Desks content's head and calls off in its Setups tab (spec PH-10, PH-7; Amendment A PH-28)",
  // The portfolio hub's slice 4 (spec 20261126 §4 slice 4; Amendment D PH-51): the Ideas tab draws two more of the screen's parts (the
  // idea detail, IdeaPanel, and History, HistoryTab, whose row is FinishedRow), and the hub's own result sheet draws a finished idea in
  // the Idea book's own parts and words (its ResultSheet holds an effect and its own fixed overlay, so the hub cannot draw it). The
  // three modules the drawn parts take — the parts, the style and the chrome words — are terminals: the slice 3 row below scans each
  // for activity with the drawn parts, and the S5 row names what the hub takes. Explore's switch is read through its accessor, at call
  // time, only for the Ideas tab's Explore door (hub/hubFlags.js exploreDoorOpen; it imports nothing).
  'src/components/PracticeField/IdeaBookParts.jsx': "the Idea book's small parts (the eyebrow, the desk mark, the quote, the call word): no read, effect, timer or listener (spec PH-10)",
  'src/components/PracticeField/ideaBookStyle.js': "the Idea book's style values and helpers, drawn by its parts in the hub: data and pure functions (spec PH-10)",
  'src/components/PracticeField/ideaBookCopy.js': "the Idea book's chrome words and its finished idea's key: data and pure functions (spec PH-10)",
  'src/config/exploreFlags.js': "EXPLORE_MODE through its call-time accessor — the Ideas tab's Explore door is drawn only at 'on' (Amendment D PH-51)",
  // The onboarding guide (the go of Dec 24, 2026): its switch, a file of its own so the entry chunk stays as it is. Read as the literal
  // ONBOARDING_GUIDE_ENABLED at each of its sites on the Plans tab, so with it off the guide folds away. It imports nothing: the row below reads inside it.
  'src/config/onboardingGuideFlags.js': 'ONBOARDING_GUIDE_ENABLED — the onboarding guide, read as a literal so flag-off folds away (the go of Dec 24, 2026)',
  // The Connections tab (the plan thread's page of Dec 30, 2026, section 5): its switch, a file of its own, read as the literal CONNECTIONS_MODE at each of
  // its sites, so at 'off' the tab, its words, its data and its pictures are in no build. It imports nothing: src/config/connectionsFlags.test.js reads inside it.
  'src/config/connectionsFlags.js': 'CONNECTIONS_MODE — who has the Connections tab, read as a literal so \'off\' folds away (the page of Dec 30, 2026)',
});
/** framer-motion: motion.div and useReducedMotion (the house precedent for OS reduced motion); react-dom: createPortal for the sheet. */
const PERMITTED_PACKAGES = Object.freeze(['framer-motion', 'react', 'react-dom']);

/** The modules the hub reaches inside its own directory, the permitted terminals it stops at, and every bare package. */
function graph(entryRel) {
  const seen = new Set();
  const terminals = new Set();
  const bare = new Set();
  const queue = [entryRel];
  while (queue.length) {
    const rel = queue.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    for (const spec of importsOf(rel)) {
      if (!spec.startsWith('.')) { bare.add(spec); continue; }
      const resolved = resolveRelative(rel, spec);
      expect(resolved, `unresolvable import ${spec} from ${rel}`).not.toBeNull();
      if (Object.hasOwn(PERMITTED_TERMINALS, resolved)) { terminals.add(resolved); continue; }
      queue.push(resolved);
    }
  }
  return { seen: [...seen], terminals: [...terminals], bare: [...bare] };
}

// A read, a timer, a listener, a subscription or an effect. S0's hub side held
// none (spec §4). S1's may hold only the allowances below. Each pattern names
// ONE thing, so allowing it in a file allows nothing else.
const ACTIVITY = [
  /\bonSnapshot\b/, /\bgetDoc\w*\s*\(/, /\bfetch\s*(?:\?\.)?\s*\(/, /\bquery\s*\(/, /\bonAuthStateChanged\b/, /\bonIdTokenChanged\b/,
  /\bsetTimeout\b/, /\bsetInterval\b/, /\brequestAnimationFrame\b/, /\brequestIdleCallback\b/, /\bqueueMicrotask\b/,
  // A handler assigned on any receiver (`document.body.onkeydown = f`), not only the globals (S1 review L5-19).
  /\baddEventListener\b/, /\.addListener\s*\(/, /\.on[a-z]+\s*=(?!=)/,
  /\bsubscribe\b/, /\bsubscribe\w*\s*\(/,
  /\bResizeObserver\b/, /\bIntersectionObserver\b/, /\bMutationObserver\b/, /\bPerformanceObserver\b/,
  /\b(?:BroadcastChannel|WebSocket|EventSource|XMLHttpRequest|Worker|sendBeacon|matchMedia)\b/,
  /\buseEffect\b/, /\buseLayoutEffect\b/, /\buseInsertionEffect\b/, /\buseSyncExternalStore\b/,
  /\b(?:local|session)Storage\b/,
];

// The hub side's only switches are its props: no URL, history or cookie can
// reach it (ruling R-S1-4: the build branch carries no URL override of any
// kind). The never-merge smoke branch's `?hubFixtures=` reds this, by design.
// The build-time environment and the document's own URL are switches too (S1 review L5-7).
const URL_SWITCHES = [
  /\blocation\b/, /\bURLSearchParams\b/, /\bsearchParams\b/, /\bhistory\.\w+State\b/, /\bdocument\.cookie\b/,
  /\bimport\.meta\.env\b/, /\bdocument\.(?:URL|documentURI|referrer|baseURI)\b/,
];

/** The gate's one sanctioned use of `location`: the real page reload, pinned whole by the S0 row above. */
const GATE_RELOAD = 'export function reloadPage(location = window.location) {\n  location.reload();\n}';

const HUB_DIR = 'src/components/CommandCenter';
const HUB_FILE = (name) => `${HUB_DIR}/${name}`;

// Agent form build S1 (founder ruling R6a): the hub graph enters the agent form's wrapper — the one component the
// armored hero renders, outside this directory — and reaches the engine (and three.js) only through the wrapper's one
// import(). These modules are walked, not stopped at: a PERMITTED_TERMINALS entry would hide loadEngine.js's import()
// from the one-lazy-edge row. Their activity is scanned with the directory's (R6c).
const AGENT_FORM_DIR = 'src/components/AgentForm';
const AGENT_FORM_WRAPPER = Object.freeze([
  `${AGENT_FORM_DIR}/AgentForm.jsx`,
  `${AGENT_FORM_DIR}/AgentFormStill.jsx`,
  `${AGENT_FORM_DIR}/agentFormSpec.js`,
  `${AGENT_FORM_DIR}/agentFormTokens.js`,
  `${AGENT_FORM_DIR}/agentGrowth.js`,
  `${AGENT_FORM_DIR}/loadEngine.js`,
  // Build A2: the loadout cards' and lines' still (the wrapper at the still rate), shared with the League's lazy line.
  `${AGENT_FORM_DIR}/LoadoutStill.jsx`,
]);
/** R6a: the one load-time edge the hub graph may hold — the wrapper's loader into the engine's lazy entry. */
const ENGINE_EDGE = `${AGENT_FORM_DIR}/loadEngine.js -> lazy ${AGENT_FORM_DIR}/engine/index.js`;
/**
 * Command Center Amendment E V1.1 §3.2 (E-2; ruling R-D3): the SECOND load-time edge — the research loader's one import() of the
 * Shared Research sheet's body. The body, its screens and its service load as their own chunk, when the sheet first opens.
 */
const RESEARCH_EDGE = `${HUB_DIR}/hub/loadSharedResearch.js -> lazy src/components/SharedResearch/SharedResearchSheetBody.jsx`;
/**
 * The Connections tab (the plan thread's page of Dec 30, 2026, section 5, which rules it in): the THIRD load-time edge — the tab's screens, with their
 * words and their data, when a player first opens it.
 */
const CONNECTIONS_EDGE = `${HUB_DIR}/hub/loadConnections.js -> lazy ${HUB_DIR}/sections/Connections.jsx`;
/** The three load-time edges the hub graph holds, by path, sorted as lazyEdgesOf sorts them. */
const LOAD_TIME_EDGES = Object.freeze([ENGINE_EDGE, RESEARCH_EDGE, CONNECTIONS_EDGE].sort());
/**
 * R6d (S1 review SR-1): what a device reports, which the hub view and the wrapper never name, so no rate is chosen
 * from it — ShadowCanvas.contract.jsdom.test.jsx's ban for the canvas, less the frame tokens FRAME_READ holds.
 */
const DEVICE_READ = /\b(?:navigator|hardwareConcurrency|deviceMemory|matchMedia|Date)\b/;

/** Every load-time edge (`import()`, `require()`, `import.meta.glob()`) out of the modules `seen`, resolved, as `a -> lazy b`. */
function lazyEdgesOf(seen, codeOf = (rel) => stripComments(read(rel))) {
  return seen.flatMap((rel) => lazyImportsOfCode(codeOf(rel)).map((spec) => `${rel} -> lazy ${(spec.startsWith('.') && resolveRelative(rel, spec)) || spec}`)).sort();
}

/**
 * The S1 allowances, by file: the ResizeObservers that measure the hub (its
 * width, the stage connector, the strip and BottomNav) with the layout effects
 * that attach them, and the sheet's focus / inert effect. The test kit defines
 * a stand-in ResizeObserver. Nothing else anywhere in the directory.
 */
const ALLOWED_ACTIVITY = Object.freeze({
  [HUB_FILE('hub/useHubWidth.js')]: ['\\bResizeObserver\\b', '\\buseLayoutEffect\\b'],
  [HUB_FILE('hub/useNavClearance.js')]: ['\\bResizeObserver\\b', '\\buseLayoutEffect\\b'],
  [HUB_FILE('ShadowStage.jsx')]: ['\\bResizeObserver\\b', '\\buseLayoutEffect\\b'],
  [HUB_FILE('HubSheet.jsx')]: ['\\buseEffect\\b'],
  [HUB_FILE('__fixtures__/hubTestKit.js')]: ['\\bResizeObserver\\b'],
  // S3 (rulings R-S3-5, R-S3-6): the review coordinator's thin hook — the real clock's
  // timers handed to the pure scheduler (hub/reviewScheduler.js holds none), the page's
  // visibility and focus listeners, and the effect that owns the scheduler for one owner.
  [HUB_FILE('hub/useHubCompletedBattles.js')]: ['\\bsetTimeout\\b', '\\baddEventListener\\b', '\\buseEffect\\b'],
  // S3: the effect that refreshes the window when a live id leaves a successful poll.
  [HUB_FILE('hub/useHubReaders.js')]: ['\\buseEffect\\b'],
  // S5: the Loadout's lists read (once per mount; never a timer), the overlay stack's provider (it releases the
  // background if the hub unmounts), and the sheet hook's unmount release.
  [HUB_FILE('hub/useHubLoadout.js')]: ['\\buseEffect\\b'],
  [HUB_FILE('hub/HubOverlays.jsx')]: ['\\buseEffect\\b'],
  [HUB_FILE('hub/useHubSheets.js')]: ['\\buseEffect\\b'],
  // S5 (review E1-1): the gate's fallback signal, one layout effect in its own file, rendered only inside the fallback.
  [HUB_FILE('hubFallbackSignal.jsx')]: ['\\buseLayoutEffect\\b'],
  // S4 (ruling R-S4-3): Later's store. The one pattern covers both storages, so a row below pins that the file names
  // sessionStorage and never localStorage; it has no effect, timer or listener.
  [HUB_FILE('hub/useHubLater.js')]: ['\\b(?:local|session)Storage\\b'],
  // S2b (ruling R-S2b-2): the hub's side of the deploy provider — the effect that registers the hub's reader inputs
  // with it, and the one that reports the ranked agent's lastDeployedAt as cooldown evidence. No timer, listener or read.
  [HUB_FILE('hub/useHubDeploy.js')]: ['\\buseEffect\\b'],
  // S6 (ruling R-S6-2): the idea reader — the effects that read for a key and keep the answer's owner and list current. The read
  // is a service call on a trigger (mount, a list change, a return, a Retry); no timer, listener, poll or per-tab read.
  [HUB_FILE('hub/useHubResearch.js')]: ['\\buseEffect\\b'],
  // Slice S7 (rulings R-S7-1, R-S7-5): Shadow's canvas — its frame loop, the offscreen observer, the one visibility listener, the
  // still flash's one timeout and its effects. Call by call, in commandCenterHub.activity.guard.test.js; the pure modules
  // (hub/shadowCanvas.js, shadowBloom.js, shadowStatus.js) hold none.
  [HUB_FILE('ShadowCanvas.jsx')]: ['\\brequestAnimationFrame\\b', '\\bIntersectionObserver\\b', '\\baddEventListener\\b', '\\bsetTimeout\\b', '\\buseEffect\\b'],
  // ...and the tests' stand-ins for those three (frames, the observer, the visibility listener count); tests only.
  [HUB_FILE('__fixtures__/shadowCanvasKit.js')]: ['\\brequestAnimationFrame\\b', '\\bIntersectionObserver\\b', '\\baddEventListener\\b'],
  // Agent form build S1 (ruling R6c): the armored hero's wrapper — its effects (the engine view's mount, its updates,
  // options and equip) and the one window resize listener that re-reads the pixel ratio. Call by call in
  // commandCenterHub.activity.guard.test.js. The engine's own loop, observer and listener are behind the lazy edge,
  // in its own lifecycle suite; the hub view (HubAgentForm.jsx) holds no activity at all.
  [`${AGENT_FORM_DIR}/AgentForm.jsx`]: ['\\baddEventListener\\b', '\\buseEffect\\b'],
  // Build A2 (FD-3): the League lock — one effect that starts the owner's one subscription (the client read's) and stops it.
  // Call by call in commandCenterHub.activity.guard.test.js.
  [HUB_FILE('hub/useLeagueLoadoutLock.js')]: ['\\bsubscribe\\w*\\s*\\(', '\\buseEffect\\b'],
  // The plan page, session 1 (the go of 23 Dec 2026, answer 6): the play's one clock — its frame, asked for by a press or by the frame
  // before it, and the effect that stops it on leaving. Call by call in commandCenterHub.activity.guard.test.js.
  [HUB_FILE('hub/usePlanPlay.js')]: ['\\brequestAnimationFrame\\b', '\\buseEffect\\b'],
  // The onboarding guide (the go of Dec 24, 2026; Phase 0 ruling 9): its two marks in the browser. The one pattern covers both storages, so a
  // row below pins that the file names localStorage and never sessionStorage; it has no effect, timer or listener.
  [HUB_FILE('hub/useGuideMarks.js')]: ['\\b(?:local|session)Storage\\b'],
});

function activityInCode(rel, code) {
  const allowed = ALLOWED_ACTIVITY[rel] || [];
  return ACTIVITY.filter((re) => !allowed.includes(re.source) && re.test(code)).map((re) => `${rel}: ${re.source}`);
}
const activityIn = (rel) => activityInCode(rel, stripComments(read(rel)));
const urlSwitchesIn = (rel) => URL_SWITCHES.filter((re) => re.test(stripComments(read(rel)))).map((re) => `${rel}: ${re.source}`);

/** Every non-test source file under src/components/CommandCenter/. */
function hubDirFiles() {
  return sourceFiles().filter((rel) => rel.startsWith(`${HUB_DIR}/`));
}

describe('S1 hub side — nothing reads, waits, listens or subscribes beyond the listed allowances (S1: the ResizeObservers and useUser; S5: its three effects, the shipped sheets and services it names)', () => {
  it('the hub module\'s whole import graph stays in its directory, but for the permitted shipped modules', () => {
    const { seen, terminals, bare } = graph(HUB_FILE('CommandCenterHub.jsx'));
    expect(seen).toContain(HUB_FILE('hub/hubCopy.js'));
    // Agent form build S1 (ruling R6a): outside the directory, the walk enters the agent form's wrapper and nothing else.
    expect(seen.filter((rel) => !rel.startsWith(`${HUB_DIR}/`)).sort()).toEqual([...AGENT_FORM_WRAPPER].sort());
    expect(terminals.sort()).toEqual(Object.keys(PERMITTED_TERMINALS).sort());
    expect(bare.sort()).toEqual([...PERMITTED_PACKAGES].sort());
    expect(bare.filter((s) => /^firebase(\/|$)/.test(s))).toEqual([]);
  });

  it('no hub module reaches the layout fixtures or the tests\' kit', () => {
    const { seen } = graph(HUB_FILE('CommandCenterHub.jsx'));
    expect(seen.filter((rel) => rel.includes('/__fixtures__/'))).toEqual([]);
  });

  it('every file in the directory, and the agent form wrapper the hub graph enters (ruling R6c): no activity but the listed allowances', () => {
    const files = hubDirFiles();
    expect(files.length, 'the CommandCenter walk found nothing, so this row would be vacuous').toBeGreaterThan(20);
    expect([...files, ...AGENT_FORM_WRAPPER].flatMap(activityIn)).toEqual([]);
  });

  it('S2a: the scan reaches the selectors directory, and none of its modules holds an allowance', () => {
    const selectors = hubDirFiles().filter((rel) => rel.startsWith(`${HUB_DIR}/hub/selectors/`));
    expect(selectors.sort()).toEqual([
      HUB_FILE('hub/selectors/attemptReducer.js'),
      HUB_FILE('hub/selectors/attemptVocabulary.js'),
      HUB_FILE('hub/selectors/deployState.js'),
      // S3: the outcome selector (R-S3-7) and the readers' input shapes (R-S3-9).
      HUB_FILE('hub/selectors/gameOutcome.js'),
      HUB_FILE('hub/selectors/loadout.js'),
      HUB_FILE('hub/selectors/ownership.js'),
      HUB_FILE('hub/selectors/readerInputs.js'),
    ]);
    expect(Object.keys(ALLOWED_ACTIVITY).filter((rel) => rel.includes('/selectors/'))).toEqual([]);
    expect(selectors.flatMap(activityIn)).toEqual([]);
    expect(selectors.flatMap(urlSwitchesIn)).toEqual([]);
    // ...and the hub module reaches the selector and the vocabulary, so the walk's terminal
    // list is exact. S2b: the reducer's cooldownFor shapes the selector's cooldown input
    // (readerInputs.js attemptInputsOf), so the hub chunk reaches the reducer too; the
    // provider that runs it is at App's root (the main-graph row below).
    const { seen } = graph(HUB_FILE('CommandCenterHub.jsx'));
    expect(seen).toEqual(expect.arrayContaining([
      HUB_FILE('hub/selectors/attemptVocabulary.js'), HUB_FILE('hub/selectors/deployState.js'), HUB_FILE('hub/selectors/ownership.js'),
      HUB_FILE('hub/selectors/loadout.js'), HUB_FILE('hub/selectors/attemptReducer.js'),
    ]));
  });

  it('the allowances are exactly where they are used, so none goes stale', () => {
    for (const [rel, patterns] of Object.entries(ALLOWED_ACTIVITY)) {
      const code = stripComments(read(rel));
      for (const source of patterns) expect(new RegExp(source).test(code), `${rel} no longer uses ${source}`).toBe(true);
    }
  });

  it('useUser is read in one place, the hub root, for the header line', () => {
    const users = hubDirFiles().filter((rel) => /\buseUser\b/.test(stripComments(read(rel))));
    expect(users).toEqual([HUB_FILE('CommandCenterHub.jsx')]);
  });

  it('the hub side loads exactly three modules later: the agent form wrapper\'s one import() of the engine (ruling R6a), the research loader\'s one import() of the Shared Research body (Amendment E §3.2, R-D3) and the Connections loader\'s one import() of that tab\'s screens (the page of Dec 30, 2026)', () => {
    // A dynamic import is an edge the static walk cannot follow (firebase/auth loaded at render, say), so the hub side
    // had none. Agent form build S1 (ruling R6a): one, loadEngine.js's import() of the engine's lazy entry, which is where
    // three.js lives. Amendment E V1.1 (E-2): a second, hub/loadSharedResearch.js's import() of the sheet's body. The Connections
    // tab (the plan thread's page of Dec 30, 2026, section 5): a third, hub/loadConnections.js's import() of its screens. Exactly
    // these three files and these three edges, by path; any other import() or require() anywhere in the graph fails.
    const { seen } = graph(HUB_FILE('CommandCenterHub.jsx'));
    const lazy = seen.filter((rel) => /\b(?:import|require)\s*\(/.test(stripComments(read(rel))));
    expect(lazy.sort()).toEqual([`${AGENT_FORM_DIR}/loadEngine.js`, HUB_FILE('hub/loadSharedResearch.js'), HUB_FILE('hub/loadConnections.js')].sort());
    expect(lazyEdgesOf(seen)).toEqual(LOAD_TIME_EDGES);
    expect(LOAD_TIME_EDGES).toHaveLength(3);
  });

  it('Connections (the page of Dec 30, 2026, section 5): its loader makes exactly one import(); the tab\'s words, its model, its drawing and its one data file are in no static import of the hub\'s; and its screens reach nothing else of the app', () => {
    const loader = stripComments(read(HUB_FILE('hub/loadConnections.js')));
    expect(lazyImportsOfCode(loader)).toEqual(['../sections/Connections.jsx']);
    expect(importsOf(HUB_FILE('hub/loadConnections.js'))).toEqual([]);
    // the promise is kept and reset on failure, as the two other loaders do
    expect(loader).toMatch(/if \(!pending\) pending = import\('\.\.\/sections\/Connections\.jsx'\)\.catch\(\(error\) => \{ pending = null; throw error; \}\);/);
    // the panel reaches the screens only through the loader
    expect(importsOf(HUB_FILE('sections/ConnectionsTab.jsx'))).toContain('../hub/loadConnections');
    // Past the edge: what only the later part takes. The data is one file, whichever it is: hub/connectionsData.test.js says which it has to be.
    const hub = graph(HUB_FILE('CommandCenterHub.jsx'));
    const later = graph(HUB_FILE('sections/Connections.jsx'));
    const isData = (rel) => !rel.startsWith(`${HUB_DIR}/`) || rel.includes('/__fixtures__/');
    const own = later.seen.filter((rel) => !hub.seen.includes(rel));
    expect(own.filter((rel) => !isData(rel)).sort()).toEqual([
      'hub/connectionsCopy.js', 'hub/connectionsModel.js', 'hub/connectionsSlots.js',
      'sections/Connections.jsx', 'sections/ConnectionsBox.jsx', 'sections/ConnectionsMap.jsx', 'sections/ConnectionsView.jsx', 'sections/PlacePicture.jsx',
    ].map(HUB_FILE));
    expect(own.filter(isData)).toHaveLength(1);
    expect(importsOf(own.find(isData))).toEqual([]);
    expect(own.flatMap(activityIn)).toEqual([]);
    expect(lazyEdgesOf(later.seen)).toEqual([]);
    expect(later.terminals.filter((rel) => !hub.terminals.includes(rel))).toEqual([]);
    // Of the app's files outside the hub its own files take the colors, the motion and the pictures: no hook that reads, no service.
    const outside = own.flatMap((rel) => importsOf(rel).filter((spec) => spec.startsWith('.')).map((spec) => resolveRelative(rel, spec))).filter((rel) => Object.hasOwn(PERMITTED_TERMINALS, rel));
    expect([...new Set(outside)].sort()).toEqual(['src/data/ideaPictures.js', 'src/theme/cssTokens.js', 'src/theme/motion.js']);
    expect(later.bare.filter((name) => !PERMITTED_PACKAGES.includes(name))).toEqual([]);
  });

  it('Amendment E §3.2: each loader makes exactly one import() — the wrapper and the loader hold no read, effect, timer or listener, and the body is reached only through its loader', () => {
    const loader = stripComments(read(HUB_FILE('hub/loadSharedResearch.js')));
    expect(lazyImportsOfCode(loader)).toEqual(['../../SharedResearch/SharedResearchSheetBody.jsx']);
    expect(importsOf(HUB_FILE('hub/loadSharedResearch.js'))).toEqual([]);
    // the promise is kept and reset on failure, as the engine's loader does
    expect(loader).toMatch(/if \(!pending\) pending = import\('\.\.\/\.\.\/SharedResearch\/SharedResearchSheetBody\.jsx'\)\.catch\(\(error\) => \{ pending = null; throw error; \}\);/);
    expect(activityIn(HUB_FILE('hub/loadSharedResearch.js'))).toEqual([]);
    expect(activityIn(HUB_FILE('SharedResearchSheet.jsx'))).toEqual([]);
    expect(Object.keys(ALLOWED_ACTIVITY)).not.toContain(HUB_FILE('SharedResearchSheet.jsx'));
    expect(Object.keys(ALLOWED_ACTIVITY)).not.toContain(HUB_FILE('hub/loadSharedResearch.js'));
    // the wrapper reaches the body only through the loader: no static import, no import() of its own
    const wrapper = stripComments(read(HUB_FILE('SharedResearchSheet.jsx')));
    expect(importsOf(HUB_FILE('SharedResearchSheet.jsx')).filter((spec) => /SharedResearch\//.test(spec))).toEqual([]);
    expect(lazyImportsOfCode(wrapper)).toEqual([]);
    expect(importsOf(HUB_FILE('SharedResearchSheet.jsx'))).toContain('./hub/loadSharedResearch');
    // the body is not a terminal of the static walk: it sits behind the edge
    expect(Object.keys(PERMITTED_TERMINALS).filter((rel) => rel.startsWith('src/components/SharedResearch/'))).toEqual([]);
    expect(graph(HUB_FILE('CommandCenterHub.jsx')).seen.filter((rel) => rel.startsWith('src/components/SharedResearch/'))).toEqual([]);
  });

  it('three.js is reached only through that edge: the engine imports it, the static hub graph does not, and PERMITTED_PACKAGES is unchanged (ruling R6b)', () => {
    const { seen, bare } = graph(HUB_FILE('CommandCenterHub.jsx'));
    expect(bare).not.toContain('three');
    expect([...PERMITTED_PACKAGES]).toEqual(['framer-motion', 'react', 'react-dom']);
    expect(seen.filter((rel) => importsOf(rel).includes('three'))).toEqual([]);
    // Past the edge, the engine's own graph is where three is.
    const engine = graph(`${AGENT_FORM_DIR}/engine/index.js`);
    expect(engine.bare).toContain('three');
    expect(engine.seen.every((rel) => rel.startsWith(`${AGENT_FORM_DIR}/engine/`)), engine.seen.join(', ')).toBe(true);
  });

  it('no frame-cost self-downgrade (R-S7-2; ruling R6d): the hero\'s rate is the phone constant or live, and nothing on the hub side reads a frame', () => {
    const view = stripComments(read(HUB_FILE('HubAgentForm.jsx')));
    const body = /export function hubFormRate\(phone\) \{\n([\s\S]*?)\n\}/.exec(view);
    expect(body && body[1].trim()).toBe("return phone ? AGENT_FORM_PHONE : 'live';");
    expect(view.match(/\brate=\{rate\}/g)).toHaveLength(1);
    // The wrapper may lower the rate only by size (R12) — never by what a frame cost.
    const wrapper = stripComments(read(`${AGENT_FORM_DIR}/AgentForm.jsx`));
    expect(wrapper).toMatch(/const drawRate = rateForSize\(rate, spec\.size\);/);
    const FRAME_READ = /\b(?:onFrame|performance|requestAnimationFrame|fps|cost|calls)\b/;
    // Agent form build A1: the armory chooses its sets' rates (a still, live while hovered or touched), so it is held to the same rule.
    for (const rel of [HUB_FILE('HubAgentForm.jsx'), HUB_FILE('Armory.jsx'), ...AGENT_FORM_WRAPPER]) {
      const code = stripComments(read(rel));
      expect(FRAME_READ.test(code), rel).toBe(false);
      // ...nor what the device is (S1 review SR-1): the pins above hold the helper and its one prop, and a rate taken
      // from the device a line above the helper's call would pass them both.
      expect(DEVICE_READ.exec(code)?.[0] ?? null, rel).toBeNull();
    }
    expect(FRAME_READ.test("const r = cost > 8 ? 'half' : 'live';")).toBe(true);
  });

  it('the R6 rows bite: a second import(), a static three import or an extra outside module each changes what they see', () => {
    const { seen } = graph(HUB_FILE('CommandCenterHub.jsx'));
    const code = (extra) => (rel) => stripComments(read(rel)) + (extra[rel] ? `\n${extra[rel]}\n` : '');
    const wrapper = `${AGENT_FORM_DIR}/AgentForm.jsx`;
    expect(lazyEdgesOf(seen, code({ [wrapper]: "const x = () => import('three');" }))).not.toEqual(LOAD_TIME_EDGES);
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('HubAgentForm.jsx')]: "const m = () => import('../AgentForm/engine/index.js');" }))).not.toEqual(LOAD_TIME_EDGES);
    expect(lazyEdgesOf(seen, code({ [`${AGENT_FORM_DIR}/loadEngine.js`]: "require('./engine/form.js');" }))).not.toEqual(LOAD_TIME_EDGES);
    // Amendment E §3.2: a second import() in the research wrapper, an import() of the body from another hub file, a require in
    // the research loader each change what the row sees.
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('SharedResearchSheet.jsx')]: "const B = () => import('../SharedResearch/SharedResearchSheetBody.jsx');" }))).not.toEqual(LOAD_TIME_EDGES);
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('CommandCenterHub.jsx')]: "const B = () => import('../SharedResearch/screens/Start.jsx');" }))).not.toEqual(LOAD_TIME_EDGES);
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('hub/loadSharedResearch.js')]: "require('../../SharedResearch/useSharedResearch.js');" }))).not.toEqual(LOAD_TIME_EDGES);
    // Connections: the screens asked for from the panel itself, and a second module asked for by the loader.
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('sections/ConnectionsTab.jsx')]: "const B = () => import('./Connections.jsx');" }))).not.toEqual(LOAD_TIME_EDGES);
    expect(lazyEdgesOf(seen, code({ [HUB_FILE('hub/loadConnections.js')]: "export const data = () => import('../../../data/ideaPictures.js');" }))).not.toEqual(LOAD_TIME_EDGES);
    // ...and a STATIC import of the body anywhere in the hub graph puts it in the walk, which the walk then fails on (it is no
    // permitted terminal, and a module outside the directory the walk enters is the agent form wrapper's alone).
    expect(importsOfCode("import SharedResearchSheetBody from '../SharedResearch/SharedResearchSheetBody';")).toEqual(['../SharedResearch/SharedResearchSheetBody']);
    expect(Object.hasOwn(PERMITTED_TERMINALS, 'src/components/SharedResearch/SharedResearchSheetBody.jsx')).toBe(false);
    expect(AGENT_FORM_WRAPPER).not.toContain('src/components/SharedResearch/SharedResearchSheetBody.jsx');
    expect(importsOfCode("import * as THREE from 'three';")).toEqual(['three']);
    expect(activityInCode(wrapper, 'requestAnimationFrame(f);')).not.toEqual([]);
    expect(activityInCode(wrapper, 'new IntersectionObserver(cb);')).not.toEqual([]);
    expect(activityInCode(HUB_FILE('HubAgentForm.jsx'), 'useEffect(() => {}, []);')).not.toEqual([]);
    // R6d (S1 review SR-1): the review's RV-B, a device read on the rate's own line; and its variant, which leaves
    // `const rate = hubFormRate(phone);` as it is and takes `phone` from the device a line above. A pin of the call
    // line passes the variant; the device ban sees both.
    const view = stripComments(read(HUB_FILE('HubAgentForm.jsx')));
    const CALL = 'const rate = hubFormRate(phone);';
    expect(view.split(CALL)).toHaveLength(2);
    const rvB = view.replace(CALL, "const rate = typeof navigator !== 'undefined' && navigator.hardwareConcurrency < 4 ? 'half' : hubFormRate(phone);");
    const viaPhone = view.replace(CALL, `phone = phone || navigator.hardwareConcurrency < 4;\n  ${CALL}`);
    expect(viaPhone).toContain(CALL);
    for (const planted of [view, rvB, viaPhone]) expect(DEVICE_READ.test(planted)).toBe(planted !== view);
    for (const plant of ['navigator.deviceMemory < 4', 'window.matchMedia(q).matches', 'Date.now()']) expect(DEVICE_READ.test(plant), plant).toBe(true);
  });

  it('no URL, history or cookie reaches the hub side (ruling R-S1-4)', () => {
    const { seen } = graph(HUB_FILE('CommandCenterHub.jsx'));
    expect(seen.flatMap(urlSwitchesIn)).toEqual([]);
  });

  it('the gate, its copy and the picker: no read, timer, listener or effect of their own', () => {
    const files = [
      GATE,
      'src/components/CommandCenter/hubGateCopy.js',
      'src/components/CommandCenter/pickDashboardShell.js',
    ];
    expect(files.flatMap(activityIn)).toEqual([]);
  });

  it('the gate, its copy and the picker: no URL, environment or cookie switch either — the gate\'s `location` is its pinned reload alone (ruling R-S1-4; S1 review L5-7)', () => {
    const gate = stripComments(read(GATE));
    expect(gate.split(GATE_RELOAD)).toHaveLength(2);
    const codes = {
      [GATE]: gate.replace(GATE_RELOAD, ''),
      'src/components/CommandCenter/hubGateCopy.js': stripComments(read('src/components/CommandCenter/hubGateCopy.js')),
      'src/components/CommandCenter/pickDashboardShell.js': stripComments(read('src/components/CommandCenter/pickDashboardShell.js')),
    };
    const hits = Object.entries(codes).flatMap(([rel, code]) => URL_SWITCHES.filter((re) => re.test(code)).map((re) => `${rel}: ${re.source}`));
    expect(hits).toEqual([]);
  });

  it('the gate\'s only firebase contact is the house error log, used on a failed load', () => {
    expect(importsOf(GATE).sort()).toEqual(['../../theme/cssTokens', '../ErrorBoundary', './hubFallbackSignal', './hubGateCopy', 'react']);
    expect(importsOf(HUB_FILE('hubFallbackSignal.jsx'))).toEqual(['react']);
    expect(stripComments(read(GATE))).toMatch(/import \{ logErrorToFirebase \} from '\.\.\/ErrorBoundary';/);
  });

  it('the gate\'s copy table imports nothing: the hub\'s copy table stays in the lazy chunk (S1 review L2-1)', () => {
    expect(importsOf('src/components/CommandCenter/hubGateCopy.js')).toEqual([]);
  });

  it('Huddle S1: the Huddle flag module imports nothing; each reader and the sheet body make ONE import of the Huddle service, and no hub file imports it (Huddle C §C7)', () => {
    expect(importsOf('src/config/huddleFlags.js')).toEqual([]);
    expect(lazyImportsOfCode(stripComments(read('src/config/huddleFlags.js')))).toEqual([]);
    for (const rel of ['src/hooks/useHuddleToday.js', 'src/hooks/useHuddleHistory.js', 'src/components/Huddle/HuddleSheetBody.jsx']) {
      expect(importsOf(rel).filter((spec) => /huddleService/.test(spec)), rel).toHaveLength(1);
      expect(importsOf(rel).filter((spec) => /\/services\//.test(spec)), rel).toHaveLength(1);
      expect(lazyImportsOfCode(stripComments(read(rel))), rel).toEqual([]);
    }
    expect(hubDirFiles().filter((rel) => /huddleService/.test(stripComments(read(rel))))).toEqual([]);
    // the readers are called once each, in ConnectedHub, and nowhere else in the directory
    const callers = (name) => hubDirFiles().filter((rel) => new RegExp(`\\b${name}\\(`).test(stripComments(read(rel))));
    expect(callers('useHuddleToday')).toEqual([HUB_FILE('CommandCenterHub.jsx')]);
    expect(callers('useHuddleHistory')).toEqual([HUB_FILE('CommandCenterHub.jsx')]);
    const hubCode = stripComments(read(HUB_FILE('CommandCenterHub.jsx')));
    expect(hubCode.match(/\buseHuddleToday\(/g)).toHaveLength(1);
    expect(hubCode.match(/\buseHuddleHistory\(/g)).toHaveLength(1);
  });

  it('Huddle S1: nothing the root deploy provider imports reaches the Huddle service (Huddle C §C7: the client post-deploy hook is not built)', () => {
    const seen = new Set();
    const queue = ['src/contexts/DeployAttemptContext.jsx', 'src/services/agentDeploy.js'];
    while (queue.length) {
      const rel = queue.pop();
      if (seen.has(rel) || !existsSync(path.join(REPO_ROOT, rel))) continue;
      seen.add(rel);
      // static AND lazy edges: a lazy import() of the Huddle service from the provider is exactly the post-deploy hook C7
      // says is not built (mutation lens O4: the walk followed static edges only)
      for (const spec of [...importsOf(rel), ...lazyImportsOfCode(stripComments(read(rel)))]) {
        if (!spec.startsWith('.')) continue;
        const resolved = resolveRelative(rel, spec);
        if (resolved && resolved.startsWith('src/')) queue.push(resolved);
      }
    }
    expect(seen.size, 'the provider walk found nothing').toBeGreaterThan(3);
    expect([...seen].filter((rel) => /huddle/i.test(rel))).toEqual([]);
  });

  it('Amendment E §1: the Shared Research flag module imports nothing; the admission hook and each reader make ONE import (the verdict reader, fetchFeed, the researchWork query) and no load-time import; none imports into the hub directory', () => {
    expect(importsOf('src/config/sharedResearchFlags.js')).toEqual([]);
    expect(lazyImportsOfCode(stripComments(read('src/config/sharedResearchFlags.js')))).toEqual([]);
    const ONE = {
      'src/hooks/useHubResearchAdmission.js': '../utils/filmRoomGate',
      'src/hooks/useHubStories.js': '../services/fantasyTimesClient',
      'src/hooks/useHubSharedResearch.js': '../services/sharedResearchRecords',
    };
    for (const [rel, only] of Object.entries(ONE)) {
      expect(importsOf(rel).filter((spec) => spec !== 'react'), rel).toEqual([only]);
      expect(lazyImportsOfCode(stripComments(read(rel))), rel).toEqual([]);
    }
    // the selector is pure: the beat questions, and nothing else
    expect(importsOf('src/selectors/storySelection.js')).toEqual(['../constants/sharedResearch']);
    expect(activityIn('src/selectors/storySelection.js')).toEqual([]);
    // the research reader's one service makes one query, through firebase/firestore and the app's db
    expect(importsOf('src/services/sharedResearchRecords.js').sort()).toEqual(['../firebase/config', 'firebase/firestore']);
    // none of the five imports into the hub directory (the main-graph row below holds every src/ file to that)
    for (const rel of [...Object.keys(ONE), 'src/selectors/storySelection.js', 'src/services/sharedResearchRecords.js']) {
      expect(importsOf(rel).filter((spec) => /CommandCenter/.test(spec)), rel).toEqual([]);
    }
  });

  it('Amendment E §1: each reader and the admission hook is called once, in ConnectedHub only; the body\'s directory makes ONE import of src/services/sharedResearchService.js and no hub file imports it', () => {
    const callers = (name) => hubDirFiles().filter((rel) => new RegExp(`\\b${name}\\(`).test(stripComments(read(rel))));
    const hubCode = stripComments(read(HUB_FILE('CommandCenterHub.jsx')));
    for (const name of ['useHubResearchAdmission', 'useHubStories', 'useHubSharedResearch']) {
      expect(callers(name), name).toEqual([HUB_FILE('CommandCenterHub.jsx')]);
      expect(hubCode.match(new RegExp(`\\b${name}\\(`, 'g')), name).toHaveLength(1);
    }
    const connected = hubCode.slice(hubCode.indexOf('function ConnectedHub('), hubCode.indexOf('export default function CommandCenterHub('));
    for (const name of ['useHubResearchAdmission', 'useHubStories', 'useHubSharedResearch']) expect(connected, name).toMatch(new RegExp(`\\b${name}\\(`));
    // the mode reaches the admission hook from hub/hubFlags.js, read in ConnectedHub (R-D4)
    expect(connected).toMatch(/mode: sharedResearchMode\(\),/);
    // the body's own service: one import, in the body's hook, and none from this directory
    const bodyDir = sourceFiles().filter((rel) => rel.startsWith('src/components/SharedResearch/'));
    const importers = bodyDir.filter((rel) => importsOf(rel).some((spec) => /\/services\/sharedResearchService$/.test(spec)));
    expect(importers).toEqual(['src/components/SharedResearch/useSharedResearch.js']);
    expect(importsOf('src/components/SharedResearch/useSharedResearch.js').filter((spec) => /\/services\/sharedResearchService$/.test(spec))).toHaveLength(1);
    expect(hubDirFiles().filter((rel) => /sharedResearchService/.test(stripComments(read(rel))))).toEqual([]);
  });

  it('the agent form flag module imports nothing: the walk stops at it as a terminal, so this row reads inside it (agent form S1 review SR-2)', () => {
    // An import here (featureFlags.js, say, with its storage, environment and window reads) would reach the hub's
    // static graph past the terminal, and no row of the walk would see it.
    expect(importsOf('src/config/agentFormFlags.js')).toEqual([]);
    expect(lazyImportsOfCode(stripComments(read('src/config/agentFormFlags.js')))).toEqual([]);
  });

  it('the main graph reaches the hub directory only through App → the gate, the picker and the chrome predicates (S1 review L2-1, L5-8; S5 R-S5-7)', () => {
    // Every other hub module stays out of the main chunk and out of every page
    // load: no src/ file outside the directory may import one, statically or at
    // load time (`import()`, `require()`, `import.meta.glob()`), relative or
    // through the @/ alias, nor name a path into it in a string literal — App
    // included, whose only such literals are its static imports (the gate, the picker, the chrome predicates) and, since league
    // hide (BB-1), the BaggerBomb page's one lazy one.
    const outside = sourceFiles().filter((rel) => !rel.startsWith(`${HUB_DIR}/`));
    expect(outside.length, 'the src walk found nothing, so this row would be vacuous').toBeGreaterThan(100);
    // Each file is read and stripped once and both scans share it: 2.7 s alone with the
    // two passes reading separately, over the 5 s default when the suite runs wide.
    const codeOf = new Map(outside.map((rel) => [rel, stripComments(read(rel))]));
    const edges = outside.flatMap((rel) => edgesIntoHub(rel, codeOf.get(rel)));
    // S2b (ruling R-S2b-1): the deploy provider sits at App's root, in the main graph, and runs the hub's own
    // pure modules — the attempt reducer, the §3.1 selector, the vocabulary, the identity's input shape, the
    // stack's inert primitive and the recorded-time conversion — so the attempt the hub shows is the attempt the
    // root admits. Each is pure (selectors.purity.guard.test.js; overlayStack.js is plain DOM, no React). Hub
    // flag off, the provider is a pass-through and none of them runs (DeployAttemptContext.flagOff test).
    const PROVIDER = 'src/contexts/DeployAttemptContext.jsx';
    // Agent form build S1 (founder ruling R8: "celebrating … from the existing outcome derivation"): the battle form
    // reads the hub's own deriveGameOutcome rather than a copy — one load-time edge, from the battle form's own lazy
    // chunk (which loads only while AGENT_FORM_BATTLE_ENABLED is on), into the pure selector. Flag-off, neither end
    // ships with the battle view (the build report's dist diff: every chunk byte-identical).
    const BATTLE_FORM = 'src/screens/battleView/BattleAgentForm.jsx';
    // League hide (BB-1, Nov 15, 2026; a deliberate change): App loads the BaggerBomb page, which lives in this directory
    // because it reads the hub's readers, sections and History sheet, through ONE lazy import — so it is its own chunk and
    // never in the main one. The page stays dark behind LEAGUE_HIDE_ENABLED (src/App.jsx, the 'league' route).
    // Flagship game, build 3 (Jan 1, 2027; a deliberate change): "Play the pattern" in the game is the Ideas player
    // itself, its five files imported as they are and never copied. One file of the game takes them, inside the
    // game's own lazy chunk (src/screens/LeagueScreen.jsx, only with ?flagship=1), so none reaches the main one;
    // flagship.guard.test.js names the same five.
    const PATTERN_PLAY = 'src/components/Flagship/parts/PatternPlay.jsx';
    const PLAYER = ['hub/planChartModel', 'hub/planPlayModel', 'hub/usePlanPlay', 'sections/PlanChart', 'sections/PlanPlayer'];
    expect(edges.sort()).toEqual([
      `src/App.jsx -> lazy ${HUB_FILE('BaggerBombPage.jsx')}`,
      `${BATTLE_FORM} -> lazy ${HUB_FILE('hub/selectors/gameOutcome.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/hubDate.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/overlayStack.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/selectors/attemptReducer.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/selectors/attemptVocabulary.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/selectors/deployState.js')}`,
      `${PROVIDER} -> ${HUB_FILE('hub/selectors/readerInputs.js')}`,
      `src/App.jsx -> ${HUB_FILE('CommandCenterHubGate.jsx')}`,
      `src/App.jsx -> ${HUB_FILE('hubChrome.js')}`,
      `src/App.jsx -> ${HUB_FILE('pickDashboardShell.js')}`,
      ...PLAYER.map((file) => `${PATTERN_PLAY} -> ${HUB_FILE(`${file}.${file.startsWith('hub/') ? 'js' : 'jsx'}`)}`),
    ].sort());
    const literals = outside.flatMap((rel) => hubDirLiterals(codeOf.get(rel)).map((lit) => `${rel}: ${lit}`));
    expect(literals.sort()).toEqual([
      `${BATTLE_FORM}: ../../components/CommandCenter/hub/selectors/gameOutcome`,
      `${PROVIDER}: ../components/CommandCenter/hub/hubDate`,
      `${PROVIDER}: ../components/CommandCenter/hub/overlayStack`,
      `${PROVIDER}: ../components/CommandCenter/hub/selectors/attemptReducer`,
      `${PROVIDER}: ../components/CommandCenter/hub/selectors/attemptVocabulary`,
      `${PROVIDER}: ../components/CommandCenter/hub/selectors/deployState`,
      `${PROVIDER}: ../components/CommandCenter/hub/selectors/readerInputs`,
      'src/App.jsx: ./components/CommandCenter/CommandCenterHubGate',
      'src/App.jsx: ./components/CommandCenter/hubChrome',
      'src/App.jsx: ./components/CommandCenter/BaggerBombPage',
      'src/App.jsx: ./components/CommandCenter/pickDashboardShell',
      ...PLAYER.map((file) => `${PATTERN_PLAY}: ../../CommandCenter/${file}`),
    ].sort());
  }, 30000);

  it('the edge scan is not vacuous: it resolves relative and @/ imports, re-exports and load-time imports into the directory', () => {
    expect(edgesIntoHub('src/components/Navigation/BottomNav.jsx', "import { BOTTOM_NAV_ATTRIBUTE } from '../CommandCenter/hub/navClearance';"))
      .toEqual([`src/components/Navigation/BottomNav.jsx -> ${HUB_FILE('hub/navClearance.js')}`]);
    expect(edgesIntoHub('src/App.jsx', "export { HUB_COPY } from '@/components/CommandCenter/hub/hubCopy';"))
      .toEqual([`src/App.jsx -> ${HUB_FILE('hub/hubCopy.js')}`]);
    expect(edgesIntoHub('src/App.jsx', "import x from './components/Dashboard/CommandDashboard';")).toEqual([]);
    // Load-time edges (L5-8: GF1, GF2, GX4) and the unspaced static form (L5-19: GA6, GX1).
    expect(edgesIntoHub('src/App.jsx', "import('./components/CommandCenter/hub/hubCopy');"))
      .toEqual([`src/App.jsx -> lazy ${HUB_FILE('hub/hubCopy.js')}`]);
    expect(edgesIntoHub('src/components/Navigation/BottomNav.jsx', "const m = () => import('../CommandCenter/hub/navClearance');"))
      .toEqual([`src/components/Navigation/BottomNav.jsx -> lazy ${HUB_FILE('hub/navClearance.js')}`]);
    expect(edgesIntoHub('src/App.jsx', "const f = () => import('./components/CommandCenter/__fixtures__/hubLayoutFixtures');"))
      .toEqual([`src/App.jsx -> lazy ${HUB_FILE('__fixtures__/hubLayoutFixtures.js')}`]);
    expect(edgesIntoHub('src/App.jsx', "require('./components/CommandCenter/hub/hubStyle');"))
      .toEqual([`src/App.jsx -> lazy ${HUB_FILE('hub/hubStyle.js')}`]);
    expect(edgesIntoHub('src/App.jsx', "import { x } from\"./components/CommandCenter/hub/hubStyle\";"))
      .toEqual([`src/App.jsx -> ${HUB_FILE('hub/hubStyle.js')}`]);
    expect(importsOfCode("import * as t from\"../../../constants/leagueTournament\";\nimport\"./side.css\";")).toEqual(['../../../constants/leagueTournament', './side.css']);
    // ...and the literal scan sees a relative path into the directory, a template literal included.
    expect(hubDirLiterals("const p = '../CommandCenter/hub/navClearance';")).toEqual(['../CommandCenter/hub/navClearance']);
    expect(hubDirLiterals('import(`./components/CommandCenter/${name}`);')).toEqual(['./components/CommandCenter/${name}']);
    expect(hubDirLiterals("import x from './components/Dashboard/CommandDashboard';")).toEqual([]);
  });

  it('the gate hands the hub its site and App\'s one hub object, and nothing else — reading nothing in it (rulings R-S3-10, R-S5-9)', () => {
    const code = stripComments(read(GATE));
    expect(code).toMatch(/function CommandCenterHubGate\(\{ site, hub, legacy, frame = unframed, onFallback \}\)/);
    expect(code.match(/<Hub\b[^>]*\/>/g)).toEqual(['<Hub site={site} hub={hub} />']);
    // The gate only forwards it: no member of `hub` is read here.
    expect(code).not.toMatch(/\bhub\s*(?:\?\.|\.|\[)/);
    expect(/\bhub\s*(?:\?\.|\.|\[)/.test('const p = hub.activePoll;')).toBe(true);
  });

  it('the picker imports nothing and touches no global — it reads only its argument', () => {
    const PICKER = 'src/components/CommandCenter/pickDashboardShell.js';
    expect(importsOf(PICKER)).toEqual([]);
    expect(stripComments(read(PICKER))).not.toMatch(
      /\b(?:window|document|globalThis|self|navigator|location|history|localStorage|sessionStorage|process|Date|performance)\b/,
    );
  });

  it('the scans are not vacuous: each flags what it plants, and an allowance allows only itself', () => {
    const planted = [
      'setTimeout(() => {}, 0);', "window.addEventListener('focus', f);", 'window.onfocus = () => {};',
      "window.matchMedia('(max-width: 768px)').addListener(f);", 'queueMicrotask(f);', 'new BroadcastChannel("x");',
      'onSnapshot(q, cb);', 'getDocFromServer(ref);', 'subscribeToAgentDoc(id, cb);', 'onAuthStateChanged(auth, f);',
      'useEffect(() => {}, []);', 'navigator.sendBeacon(url);', 'new IntersectionObserver(cb);', 'new MutationObserver(cb);',
      'useLayoutEffect(() => {});', 'new ResizeObserver(cb);',
      // S1 review L5-19: an optional call and a handler on any receiver.
      "fetch?.('/api/hub');", 'document.body.onkeydown = f;',
    ];
    for (const line of planted) {
      expect(ACTIVITY.some((re) => re.test(line)), line).toBe(true);
    }
    // Each allowance's negatives still red in its own file.
    const negatives = {
      [HUB_FILE('HubSheet.jsx')]: ['setTimeout(close, 300);', "document.addEventListener('keydown', onKey);", 'useLayoutEffect(() => {});', 'new ResizeObserver(cb);'],
      [HUB_FILE('hub/useHubWidth.js')]: ['new IntersectionObserver(cb);', 'useEffect(() => {}, []);', 'requestAnimationFrame(f);'],
      [HUB_FILE('hub/useNavClearance.js')]: ['new MutationObserver(cb);', "window.addEventListener('resize', f);", 'setInterval(f, 100);'],
      [HUB_FILE('ShadowStage.jsx')]: ['useEffect(() => {}, []);', 'requestAnimationFrame(f);'],
      [HUB_FILE('CommandCenterHub.jsx')]: ['new ResizeObserver(cb);', 'useEffect(() => {}, []);'],
      // S3's two allowances allow only themselves.
      [HUB_FILE('hub/useHubCompletedBattles.js')]: ['setInterval(f, 1000);', 'requestAnimationFrame(f);', 'new ResizeObserver(cb);', 'useLayoutEffect(() => {});', 'onSnapshot(q, cb);'],
      [HUB_FILE('hub/useHubReaders.js')]: ['setTimeout(f, 0);', "window.addEventListener('focus', f);", 'useLayoutEffect(() => {});', 'getDocFromServer(ref);'],
      [HUB_FILE('hub/reviewScheduler.js')]: ['setTimeout(f, 0);', 'useEffect(() => {}, []);', "document.addEventListener('visibilitychange', f);"],
      // S5: each new effect allows its own effect and nothing else — above all, no timer, poll or focus listener on the lists read.
      [HUB_FILE('hub/useHubLoadout.js')]: ['setInterval(refresh, 60000);', "window.addEventListener('focus', refresh);", 'setTimeout(refresh, 0);', 'useLayoutEffect(() => {});', "document.addEventListener('visibilitychange', refresh);"],
      [HUB_FILE('hub/HubOverlays.jsx')]: ['setTimeout(f, 0);', 'new MutationObserver(cb);', "document.addEventListener('keydown', f);", 'useLayoutEffect(() => {});'],
      [HUB_FILE('hub/useHubSheets.js')]: ['setTimeout(f, 0);', "window.addEventListener('resize', f);", 'useLayoutEffect(() => {});'],
      // S5 (review E1-1): the signal allows its one layout effect and nothing else: no passive effect, timer, listener or frame callback.
      [HUB_FILE('hubFallbackSignal.jsx')]: ['useEffect(() => {}, []);', 'setTimeout(f, 0);', "window.addEventListener('focus', f);", 'requestAnimationFrame(f);', 'new ResizeObserver(cb);'],
      // S4: Later's store allows its storage and nothing else — no effect, timer, listener, frame or read.
      // S6: the idea reader allows its effects and nothing else — no timer (the 30 s wait is judged at the press), listener or poll.
      [HUB_FILE('hub/useHubResearch.js')]: ['setTimeout(f, 30000);', 'setInterval(f, 1000);', "window.addEventListener('focus', f);", "document.addEventListener('visibilitychange', f);", 'useLayoutEffect(() => {});', 'requestAnimationFrame(f);', 'getDocs(q);'],
      [HUB_FILE('hub/useHubLater.js')]: ['useEffect(() => {}, []);', 'useLayoutEffect(() => {});', 'setTimeout(f, 0);', 'setInterval(f, 1000);', "window.addEventListener('storage', f);", 'requestAnimationFrame(f);', 'getDocs(q);', 'new BroadcastChannel("x");'],
      // S7: the canvas allows its loop, its observer, its listener, its timer and its passive effects and nothing else; the pure modules allow nothing.
      [HUB_FILE('ShadowCanvas.jsx')]: ['setInterval(f, 100);', 'new ResizeObserver(cb);', 'new MutationObserver(cb);', 'useLayoutEffect(() => {});', "window.matchMedia('(prefers-reduced-motion: reduce)');", 'window.onfocus = () => {};', 'getDocs(q);', 'queueMicrotask(f);', "sessionStorage.setItem('k', 'v');"],
      [HUB_FILE('__fixtures__/shadowCanvasKit.js')]: ['setTimeout(f, 0);', 'new ResizeObserver(cb);', 'useEffect(() => {}, []);', 'new MutationObserver(cb);'],
      [HUB_FILE('hub/shadowCanvas.js')]: ['requestAnimationFrame(f);', 'setTimeout(f, 0);', 'useEffect(() => {}, []);', 'new IntersectionObserver(cb);', "document.addEventListener('visibilitychange', f);"],
      [HUB_FILE('hub/shadowBloom.js')]: ['setTimeout(f, 0);', 'useEffect(() => {}, []);', 'requestAnimationFrame(f);'],
      // The plan page: the clock allows its frame and its effect and nothing else; the drawing file and the play's model allow nothing.
      [HUB_FILE('hub/usePlanPlay.js')]: ['setTimeout(f, 0);', 'setInterval(f, 16);', "document.addEventListener('visibilitychange', f);", 'new ResizeObserver(cb);', 'useLayoutEffect(() => {});', 'getDocs(q);'],
      [HUB_FILE('hub/planChartModel.js')]: ['requestAnimationFrame(f);', 'useEffect(() => {}, []);', 'new ResizeObserver(cb);'],
      [HUB_FILE('hub/planPlayModel.js')]: ['requestAnimationFrame(f);', 'setTimeout(f, 0);', 'useEffect(() => {}, []);'],
      [HUB_FILE('hub/shadowStatus.js')]: ['setTimeout(f, 0);', 'useEffect(() => {}, []);', "window.addEventListener('focus', f);"],
    };
    for (const [rel, lines] of Object.entries(negatives)) {
      for (const line of lines) expect(activityInCode(rel, line), `${rel}: ${line}`).not.toEqual([]);
    }
    for (const line of [
      "new URLSearchParams(location.search).get('hubFixtures')", 'window.location.search', "history.replaceState(null, '', url)",
      // S1 review L5-7: the build-time environment and the document's own URL.
      'import.meta.env.VITE_HUB_FIXTURES', "document.URL.includes('hubFixtures')", "new URLSearchParams(window.location.search).get('hubFixtures')",
    ]) {
      expect(URL_SWITCHES.some((re) => re.test(line)), line).toBe(true);
    }
    // The gate's reload names `location` (so it must be lifted out), and lifting it out leaves any other use in view.
    expect(URL_SWITCHES.some((re) => re.test(GATE_RELOAD))).toBe(true);
    expect(URL_SWITCHES.some((re) => re.test(`${GATE_RELOAD}\nconst q = window.location.search;`.replace(GATE_RELOAD, '')))).toBe(true);
    // ...and the edge scan follows re-exports, so a barrel cannot hide a module.
    expect(importsOfCode("export { default as useX } from '../../hooks/useX';\nexport * from './more';"))
      .toEqual(['../../hooks/useX', './more']);
  });
});

// BUILD_RULES §11, A STATED EXCEPTION (agent form build S1; the S0 review's SR-15). With AGENT_FORM_HUB_ENABLED on, the
// armored hero suits up when the archetype changes: 900 ms on board 2's five keys, 700 ms coming off
// (src/components/AgentForm/engine/vocab.js EQUIP_KEYS / UNEQUIP_KEYS), its size tweened across it (ruling R5). It also
// answers a deploy or an area with S7's response (ruling R19): the 1.2 s curve and the 420 ms flash (vocab.js RESPONSE_MS,
// RESPONSE_FLASH_MS). The tween and the response are the engine's own requestAnimationFrame timelines, posed frame by
// frame in WebGL — the same class as the face's rAF easing engine (faceEngineCore.js), which §11 names out of its scope
// — not Framer Motion transitions, so they take no motion token and are not unmigrated literals. No hub file writes any
// of it: HubAgentForm.jsx passes only `equipOnChange` and the response's key and part; under reduced motion the engine
// snaps to the new form's still. The rows below hold every hub file, HubAgentForm.jsx included, to the token-only rule.
// The A1 fix pass (founder ruling D-C, Nov 6, 2026) adds the THIRD part of the same stated exception: the core's breath,
// a 4.5 s swell and settle down to 85 % of the core's toned level (vocab.js BREATH_S, BREATH_DEPTH, breath(), behind
// AGENT_FORM_ARMORY_ENABLED). It is posed frame by frame on the view's own clock, like the tween and the response, so it
// stops with the view and holds its midpoint under reduced motion; no CSS keyframe, timer or effect carries it, and no hub
// file names it.
describe('S1 hub side — colour and motion only through the tokens (ruling R-S1-2; BUILD_RULES §10, §11)', () => {
  // No id-stripping before the hex scan: it once deleted every quoted lowercase
  // hex starting a–f along with the ids it meant (S1 review L5-1). Ids such as
  // '#root' or `url(#h${uid})` never had the hex shape to begin with.
  const HEX = /#[0-9a-fA-F]{3,8}\b/;
  // Raw colours that are not hex (S1 review L5-4): a numeric rgb()/hsl(), or a
  // CSS colour name as the value of a colour property. `tint()` composes
  // rgba(var(--ft-…-rgb), a), which this never matches; transparent and
  // currentColor are not colour names here.
  const RAW_FUNCTION_COLOUR = /\b(?:rgba?|hsla?)\(\s*\d/;
  const NAMED_COLOUR = /\b(?:color|background(?:Color)?|border(?:Top|Right|Bottom|Left)?(?:Color)?|outline(?:Color)?|fill|stroke|stopColor|boxShadow|textShadow|caretColor|accentColor)\s*[:=]\s*\{?\s*(['"`])[^'"`\n]*\b(?:white|black|red|green|blue|yellow|orange|purple|pink|gr[ae]y|silver|gold|teal|navy|cyan|magenta|lime|maroon|olive|aqua|fuchsia|brown|indigo|violet|crimson|coral|salmon|tomato|turquoise)\b[^'"`\n]*\1/;
  // SVG paint never takes a var() or a composed rgba(var()) string — cssVar, the
  // C map, tint() or the hairlines (hazard H8; S1 review L5-5).
  const SVG_PAINT_VAR = /\b(?:stroke|fill|stopColor|stop-color)=\{?\s*(?:cssVar\(|C\.\w|['"`]var\(|tint\(|HAIR\b|HAIR_2\b)/;
  const CSS_TRANSITION = /\b(?:transition|animation)\s*:\s*['"`]/;
  // Motion written as a key — a style property (transitionDuration,
  // WebkitTransition), an animate/initial/variants `transition: {…}` override,
  // or CSS inside a string (S1 review L5-6). The house writes motion only as
  // the `transition={motionToken(…)}` prop, which this never matches.
  const MOTION_KEY = /\b(?:Webkit|Moz|ms)?[Tt]ransition\w*\s*:|\b(?:Webkit|Moz|ms)?[Aa]nimation\w*\s*:/;
  // Amendment H PH-88: motion in every other spelling (the review's A2–A5). Beyond the two above, kept as they were: a CSS property in any
  // case, vendor prefix or longhand (`animation-name:`, `-webkit-transition-duration:`, `ANIMATION:`), a quoted motion key, a keyframes
  // rule in any case or prefix, SVG's own animation (SMIL), a Web Animations call, framer's frame and imperative hooks, and a utility class
  // that animates (Tailwind's animate utilities, an arbitrary value's included). The refuter's round adds the plausible rest: a quoted or
  // computed key (`['animation']:`), Tailwind's transition, duration, easing and delay utilities in a class, a style sheet imported into a
  // hub file (no guard reads
  // .css), and a style written through a ref (`el.style.animation =`, `setProperty('animation', …)`). No hub file but the pulse's matches
  // any of them. Deliberate obfuscation (a CSS escape such as `anim\61tion`) is ruled out of scope, not patterned: the report's reading.
  const MOTION_ANY = Object.freeze([
    /(?:^|[^\w$])-?(?:webkit-|moz-|ms-|o-)?(?:animation|transition)(?:-[a-z]+)*\s*:/i,
    /['"`]-?(?:webkit-?|moz-?|ms-?)?(?:animation|transition)[\w-]*['"`]\s*\]?\s*:/i,
    /@(?:-[a-z]+-)?keyframes\b/i,
    /<(?:animate|animateMotion|animateTransform|set)\b/,
    /\.animate\s*\(/,
    /\buse(?:AnimationFrame|Animate|AnimationControls|Spring)\b/,
    /\banimate-[\w[]/,
    /\bclassName\s*=\s*\{?\s*['"`][^'"`]*\b(?:transition\b|transition-|duration-\d|ease-(?:in|out|linear)|delay-\d)/,
    /(?:^|[\s;])import\s+(?:[^'";]+\s+from\s+)?['"][^'"]+\.(?:css|s[ac]ss|less|styl)['"]/,
    /\.style\.(?:webkit|moz|ms)?(?:animation|transition)\w*\s*=|setProperty\(\s*['"`]-?(?:[a-z]+-)?(?:animation|transition)/i,
  ]);
  const motionIn = (code) => CSS_TRANSITION.test(code) || MOTION_KEY.test(code) || MOTION_ANY.some((re) => re.test(code));
  /** PH-88's one file and its keyframes, the only properties those keyframes may animate, and the only modules the file may import. */
  const PULSE_FILE = HUB_FILE('BandPulse.jsx');
  const PULSE_KEYFRAMES = Object.freeze(['hubBandHalo', 'hubBandLight']);
  const PULSE_PROPERTIES = Object.freeze(['opacity', 'transform']);
  const PULSE_IMPORTS = Object.freeze(['./hub/bandModel', './hub/hubStyle', 'react']);
  /** The body of the brace block that starts at or after `at` (its braces matched). */
  const blockAt = (css, at) => {
    const open = css.indexOf('{', at);
    let depth = 0;
    for (let i = open; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') { depth -= 1; if (depth === 0) return css.slice(open + 1, i); }
    }
    return css.slice(open + 1);
  };
  /**
   * The motion a style sheet names, read case-insensitively: its keyframes rules (`prefix` and `name` as written), each with the properties
   * its stops set and whether a stop is written through a `${…}`; and every animation declaration (`prop` lower-cased, `value` as written).
   */
  const sheetMotion = (css) => ({
    keyframes: [...css.matchAll(/@(-[a-z]+-)?keyframes\s+([^\s{]+)/gi)].map((m) => {
      const body = blockAt(css, m.index);
      return { prefix: m[1] ?? '', name: m[2], props: [...body.matchAll(/([A-Za-z-]+)\s*:/g)].map((p) => p.at(1).toLowerCase()), interpolated: body.includes('${') };
    }),
    // A value runs to its `;` or its block's `}` — across line breaks, which CSS ignores (the refuter's NEW-2: a second animation after a
    // line break) — stepping over a `${…}` whole.
    animations: [...css.matchAll(/(?:^|[^\w$-])(-?(?:[a-z]+-)?animation(?:-[a-z-]+)?)\s*:\s*((?:\$\{[^}]*\}|[^;}])*)/gi)].map((m) => ({ prop: m[1].toLowerCase(), value: m[2].trim() })),
    transitions: /(?:^|[^\w$-])-?(?:[a-z]+-)?transition(?:-[a-z-]+)?\s*:/i.test(css),
  });
  /** What is wrong with a sheet's motion under PH-88 (`[]` when it is exactly the pulse's): the keyframes, their stops and the animations. */
  const sheetMotionProblems = (css) => {
    const problems = [];
    const { keyframes, animations, transitions } = sheetMotion(css);
    const names = keyframes.map((k) => k.name).sort().join(',');
    if (names !== [...PULSE_KEYFRAMES].sort().join(',')) problems.push(`keyframes: ${names}`);
    for (const k of keyframes) {
      if (k.prefix) problems.push(`a prefixed keyframes rule: ${k.prefix}keyframes ${k.name}`);
      if (k.interpolated) problems.push(`${k.name}: a stop written through \${…}`);
      for (const p of k.props) if (!PULSE_PROPERTIES.includes(p)) problems.push(`${k.name} animates ${p}`);
    }
    for (const { prop, value } of animations) {
      if (prop === 'animation-play-state') { if (!/^(?:paused|running|\$\{state\})$/.test(value)) problems.push(`animation-play-state: ${value}`); continue; }
      if (prop !== 'animation') { problems.push(prop); continue; }
      // Its times may come from the timing table (`${period}ms`); anything else written through `${…}` could name more keyframes.
      const plain = value.replace(/\$\{[a-z +]+\}ms\b/g, '0ms');
      if (plain.includes('${')) { problems.push(`animation: ${value} (a value written through \${…})`); continue; }
      for (const item of plain.split(',')) {
        const first = item.trim().split(/\s+/)[0];
        if (first !== 'none' && !PULSE_KEYFRAMES.includes(first)) problems.push(`animation: ${first}`);
      }
    }
    if (transitions) problems.push('a transition');
    return problems;
  };
  /**
   * PH-88, read from the pulse file: its imports are exactly PULSE_IMPORTS (no framer, no style sheet, no other module); no element it
   * draws takes a class, an inline style or a ref (so nothing can be moved by a utility class, a style or a Web Animations call); no SMIL,
   * no Web Animations call, no frame or imperative animation hook, no camel-case or quoted motion key; and its sheet's motion is exactly
   * the pulse's (sheetMotionProblems), read from the file's RAW text — comments included, so a `//` line inside the template, which the
   * comment-stripped code would lose and the browser would read, is seen. `[]` when the file is exactly the exception.
   */
  const pulseMotionProblems = (raw) => {
    const code = stripComments(raw);
    const problems = [];
    const imports = importsOfCode(code).sort();
    if (imports.join(',') !== [...PULSE_IMPORTS].sort().join(',')) problems.push(`imports: ${imports.join(', ')}`);
    if (lazyImportsOfCode(code).length) problems.push('a load-time import');
    if (/\bclassName\b|\bstyle\s*=\s*\{|\bref\s*=\s*\{/.test(code)) problems.push('a class, an inline style or a ref');
    for (const re of MOTION_ANY.slice(3)) if (re.test(code)) problems.push(`motion: ${re.source}`);
    if (MOTION_ANY[1].test(raw)) problems.push('a quoted motion key');
    if (/\b(?:Webkit|Moz|ms)?[Aa]nimation[A-Z]\w*\s*:|\b(?:Webkit|Moz|ms)?[Tt]ransition\w*\s*:/.test(code)) problems.push('a camel-case motion key');
    problems.push(...sheetMotionProblems(raw));
    return problems;
  };
  const colourHitsIn = (code) => [
    HEX.test(code) && 'hex', RAW_FUNCTION_COLOUR.test(code) && 'rgb()/hsl()', NAMED_COLOUR.test(code) && 'colour name',
  ].filter(Boolean);

  it('no raw colour anywhere under src/components/CommandCenter/ — no hex, no numeric rgb()/hsl(), no colour name (fixtures and the tests\' kit included)', () => {
    const hits = hubDirFiles().flatMap((rel) => colourHitsIn(stripComments(read(rel))).map((kind) => `${rel}: ${kind}`));
    expect(hits).toEqual([]);
  });

  it('SVG paint attributes take a computed hex (readToken) or currentColor, never a var() reference (hazard H8)', () => {
    const hits = hubDirFiles().filter((rel) => SVG_PAINT_VAR.test(stripComments(read(rel))));
    expect(hits).toEqual([]);
  });

  it('§11\'s stated exception stays where it is stated: the equip timeline lives in the engine\'s vocabulary, and the hub view names none of it', () => {
    const view = stripComments(read(HUB_FILE('HubAgentForm.jsx')));
    expect(view).toMatch(/\bequipOnChange\b/);
    expect(view).not.toMatch(/\b(?:EQUIP_KEYS|UNEQUIP_KEYS|EQUIP_MS|UNEQUIP_MS|transition|motionToken)\b/);
    expect(stripComments(read(`${AGENT_FORM_DIR}/engine/vocab.js`))).toMatch(/export const EQUIP_KEYS = /);
  });

  it('§11\'s stated exception holds the core\'s breath too (fix pass, D-C): it lives in the engine\'s vocabulary, posed on the view\'s clock, and no hub file, the wrapper or CSS carries it', () => {
    const vocab = stripComments(read(`${AGENT_FORM_DIR}/engine/vocab.js`));
    expect(vocab).toMatch(/export const BREATH_S = /);
    expect(vocab).toMatch(/export const BREATH_DEPTH = /);
    expect(vocab).toMatch(/export function breath\(t\) \{/);
    // posed from the frame's own t (form.js), never from a clock read in the engine's vocabulary
    expect(stripComments(read(`${AGENT_FORM_DIR}/engine/form.js`))).toContain('level: coreLevel(t, spec.held === true)');
    expect(vocab).not.toMatch(/performance\.now|Date\.now|requestAnimationFrame/);
    const NAMES = /\b(?:BREATH_S|BREATH_DEPTH|CORE_LEVEL|breath|coreLevel)\b/;
    expect(hubDirFiles().filter((rel) => NAMES.test(stripComments(read(rel))))).toEqual([]);
    const wrapper = stripComments(read(`${AGENT_FORM_DIR}/AgentForm.jsx`));
    expect(NAMES.test(wrapper)).toBe(false);
    expect(wrapper).not.toMatch(/@keyframes|\bsetInterval\(|\bsetTimeout\(|\banimation\s*:/);
    // the scan bites
    expect(NAMES.test('const s = BREATH_S * 2;')).toBe(true);
  });

  // Amendment H PH-88 — THE ONE EXCEPTION, signed by the founder (2 Dec 2026): the pulse may use CSS keyframe animations, animating only
  // opacity and transform, defined in one named hub file. That file is PULSE_FILE and those keyframes are PULSE_KEYFRAMES. Every other
  // hub file is held to the rule as before (and may not define keyframes either), and inside PULSE_FILE pulseMotionProblems fails any
  // other keyframes, any keyframe that animates anything but opacity and transform, any animation that names another keyframes, any
  // animation property but the shorthand and its play state, and any transition. The pulse adds no timer, listener or observer: the
  // activity scan above holds PULSE_FILE to no allowance at all.
  it('no CSS transition or animation, as a string or as a key: motion goes through motionToken (the motion guard counts only transition={{) — but for PH-88\'s one file', () => {
    const hits = hubDirFiles().filter((rel) => rel !== PULSE_FILE).filter((rel) => motionIn(stripComments(read(rel))));
    expect(hits).toEqual([]);
  });

  it('PH-88: the exception is exactly one file — the pulse\'s — and inside it exactly its two keyframes, animating only opacity and transform', () => {
    expect(existsSync(path.join(REPO_ROOT, PULSE_FILE))).toBe(true);
    // The one file whose code names motion at all.
    expect(hubDirFiles().filter((rel) => motionIn(stripComments(read(rel))))).toEqual([PULSE_FILE]);
    expect(pulseMotionProblems(read(PULSE_FILE))).toEqual([]);
    // The names its module exports are the guard's own list.
    expect(read(PULSE_FILE)).toContain(`export const BAND_PULSE_KEYFRAMES = /* @__PURE__ */ Object.freeze([${PULSE_KEYFRAMES.map((n) => `'${n}'`).join(', ')}]);`);
    // ...and it holds no activity (no allowance names it).
    expect(Object.keys(ALLOWED_ACTIVITY)).not.toContain(PULSE_FILE);
    expect(activityIn(PULSE_FILE)).toEqual([]);
  });

  it('PH-88: the sheet the pulse renders, for every argument the band passes, is exactly the exception', () => {
    for (const wide of [false, true]) for (const beat of ['open', 'quiet']) for (const paused of [false, true]) {
      const css = bandPulseCss({ wide, beat, paused });
      expect(sheetMotionProblems(css), JSON.stringify({ wide, beat, paused })).toEqual([]);
      expect(sheetMotion(css).keyframes.map((k) => k.props.every((p) => PULSE_PROPERTIES.includes(p)))).toEqual([true, true]);
    }
  });

  /**
   * A utility class built at run time from its parts: Tailwind scans every file under src/ — tests and comments included — and mints CSS for
   * any utility it reads, so a class written out here would change every build's style sheet (the way back caught it).
   */
  const tw = (...parts) => parts.join('-');

  it('PH-88: the rows bite — every other motion in the pulse\'s file, and any motion in another hub file, fails (the review\'s A2–A5)', () => {
    const raw = read(PULSE_FILE);
    const at = (from, to) => { expect(raw.split(from).length - 1, `the plant's anchor: ${from.slice(0, 60)}`).toBe(1); return raw.replace(from, () => to); };
    const ELEMENT = '<span aria-hidden="true" data-hub-band-tick="agent" />';
    const plants = {
      'a third keyframes': at('@keyframes hubBandHalo {', '@keyframes hubBandOther { 0% { opacity: 0; } }\n@keyframes hubBandHalo {'),
      'an animation naming another keyframes': at('animation: hubBandHalo ', 'animation: hubBandOther '),
      'a second animation after a comma (A2)': at('ms infinite; animation-play-state: ${state};\n}', 'ms infinite, card-select-pulse 2s linear infinite; animation-play-state: ${state};\n}'),
      'a second animation through ${…} (A2)': at('ms infinite; animation-play-state: ${state};\n}', 'ms infinite${ALSO}; animation-play-state: ${state};\n}'),
      'a keyframe animating filter': at('{ opacity: 0.57; }', '{ opacity: 0.57; filter: brightness(1.8); }'),
      'a keyframe animating box-shadow': at('0% { opacity: 0; transform: translateY(-45px); }', '0% { opacity: 0; box-shadow: 0 0 4px 0 red; }'),
      'a keyframe stop through ${…}': at('{ opacity: 0.57; }', '{ opacity: 0.57; ${GLOW}: brightness(1.8); }'),
      'an animation longhand': at('ms infinite; animation-play-state: ${state};\n}', 'ms infinite; animation-duration: 1s; animation-play-state: ${state};\n}'),
      'a transition': at('pointer-events: none; z-index: -1;', 'pointer-events: none; z-index: -1; transition: opacity 1s;'),
      'upper-case @KEYFRAMES (A5)': at('@keyframes hubBandHalo {', '@KEYFRAMES hubBandOther { 0% { width: 0; } }\n@keyframes hubBandHalo {'),
      'upper-case ANIMATION (A5)': at('ms infinite; animation-play-state: ${state};\n}', 'ms infinite; ANIMATION: card-select-pulse 2s; animation-play-state: ${state};\n}'),
      'a quoted keyframes name (A5)': at('@keyframes hubBandHalo {', '@keyframes "hubBandHalo2" { 0% { opacity: 0; } }\n@keyframes hubBandHalo {'),
      'a prefixed keyframes rule (A5)': at('@keyframes hubBandHalo {', '@-moz-keyframes hubBandHalo { 0% { opacity: 0; } }\n@keyframes hubBandHalo {'),
      'a // line inside the template (A5)': at('[data-hub-band-rail], [data-hub-band-tick] { display: none; }', '[data-hub-band-rail], [data-hub-band-tick] { display: none; }\n// {} [data-hub-stage] { animation: card-select-pulse 2s infinite; }'),
      'a camel-case key': at(ELEMENT, '<span aria-hidden="true" data-hub-band-tick="agent" style={{ animationName: \'x\' }} />'),
      'a quoted key (A3)': at(ELEMENT, '<span aria-hidden="true" data-hub-band-tick="agent" style={{ \'animation\': \'card-select-pulse 2s infinite\' }} />'),
      'a framer element (A3)': at("import React from 'react';", "import React from 'react';\nimport { motion } from 'framer-motion';"),
      'a frame loop (A3)': at('  if (reducedMotion) return null;', '  useAnimationFrame(() => {});\n  if (reducedMotion) return null;'),
      'a Web Animations call through a ref (A3)': at(ELEMENT, '<span aria-hidden="true" data-hub-band-tick="agent" ref={(el) => el?.animate([{ opacity: 0 }], { iterations: Infinity })} />'),
      'SMIL (A3)': at(ELEMENT, `${ELEMENT}<svg><rect><animate attributeName="height" values="0;9" dur="1s" repeatCount="indefinite" /></rect></svg>`),
      'a utility class that animates (A3)': at(ELEMENT, `<span aria-hidden="true" data-hub-band-tick="agent" className="${tw('animate', 'pulse', 'glow')}" />`),
      'a style sheet imported (A3)': at("import React from 'react';", "import React from 'react';\nimport './hubBandGlow.css';"),
      'a second animation after a line break (the refuter\'s NEW-2)': at('ms infinite; animation-play-state: ${state};\n}', 'ms infinite\n, pulse-glow 2s infinite; animation-play-state: ${state};\n}'),
      'a computed motion key': at(ELEMENT, '<span aria-hidden="true" data-hub-band-tick="agent" {...{ [\'animation\']: 1 }} />'),
    };
    for (const [name, planted] of Object.entries(plants)) expect(pulseMotionProblems(planted), name).not.toEqual([]);
    // Any other hub file: the pulse's own keyframes, its animation, or motion of any spelling fail (the review's A4).
    const band = stripComments(read(HUB_FILE('BookBand.jsx')));
    expect(motionIn(band)).toBe(false);
    for (const planted of [
      "const X = '@keyframes hubBandHalo { 0% { opacity: 0; } }';",
      "const X = '[data-hub-stage] { animation: hubBandHalo 10s infinite; }';",
      "const s = { animation: 'hubBandHalo 10s' };",
      "const X = '[data-hub-band-open]:active { animation-name: hubBandHalo; animation-duration: 10s; animation-iteration-count: infinite; }';",
      "const X = 'a { transition-property: opacity; transition-duration: 1s; }';",
      "const s = { 'transition': 'opacity 1s' };",
      "const X = 'a { TRANSITION: opacity 1s; }';",
      "const X = '@-webkit-keyframes x { 0% { opacity: 0; } }';",
      `const el = <span className="${tw('animate', 'pulse', 'glow')}" />;`,
      'const el = <svg><animate attributeName="x" /></svg>;',
      'node.animate([{ opacity: 0 }], 300);',
      'useAnimationFrame(() => {});',
      // The refuter's NEW-3: Tailwind's motion utilities, an arbitrary animation class, a style sheet imported, a style written through
      // a ref, a computed key.
      `const el = <span className="${tw('transition', 'opacity')} ${tw('duration', '500')}" />;`,
      `const el = <span className={'${tw('ease', 'in', 'out')} ${tw('delay', '100')}'} />;`,
      `const el = <span className="${tw('animate', '[pulse')}${tw('', 'glow_2s_infinite]')}" />;`,
      "import './hubBandGlow.css';",
      "import glow from './hubBandGlow.module.scss';",
      'const r = (el) => { if (el) el.style.animation = \'pulse-glow 2s infinite\'; };',
      "const r = (el) => el?.style.setProperty('animation-name', 'pulse-glow');",
      "const s = { ['transition']: 'opacity 1s' };",
    ]) expect(motionIn(`${band}\n${planted}`), planted).toBe(true);
  });

  it('the scans flag what they name, through the same pipeline the rows use', () => {
    // Raw colours (L5-1, L5-4): lowercase, uppercase, core and non-core hex; numeric rgba; a colour name.
    for (const planted of [
      "export const LEAK = '#ecfffb';", '<path stroke="#ecfffb" />', "pos: '#bada55',", "color: '#9a9dab'", '<stop stopColor="#5EEAD4" />',
      'const glow = `#ecfffb`;', "border: '1px solid #ecfffb'", "color: '#fff'",
      "export const HAIR = 'rgba(255, 255, 255, 0.07)';", "color: 'white',", "border: '1px solid black'",
    ]) {
      expect(colourHitsIn(planted), planted).not.toEqual([]);
    }
    for (const fine of [
      "document.querySelector('#root')", "id: '#hub-panel'", '<circle fill={`url(#h${uid})`} />', "background: tint('teal', 0.12)",
      "color: C.ink", "background: 'transparent'", '<path fill="currentColor" />', "tone=\"gold\"", "AREA_TOKEN = ['teal', 'teal', 'gold']",
    ]) {
      expect(colourHitsIn(fine), fine).toEqual([]);
    }
    expect(SVG_PAINT_VAR.test('<path stroke={cssVar(\'teal\')} />')).toBe(true);
    expect(SVG_PAINT_VAR.test('<circle fill="var(--ft-teal)" />')).toBe(true);
    expect(SVG_PAINT_VAR.test('<path stroke={C.teal} />')).toBe(true);
    expect(SVG_PAINT_VAR.test('<path fill={HAIR} />')).toBe(true);
    expect(SVG_PAINT_VAR.test('<path stroke={stroke} />')).toBe(false);
    expect(SVG_PAINT_VAR.test('<path stroke="currentColor" />')).toBe(false);
    expect(CSS_TRANSITION.test("style={{ transition: 'border-color .2s' }}")).toBe(true);
    expect(CSS_TRANSITION.test("animation: 'ffPulse 1.2s ease-in-out infinite'")).toBe(true);
    // Motion as a key (L5-6: GT1, GT2, GT3, GT5).
    for (const planted of [
      ".concat(' [data-hub=\"shell\"] button { transition: background-color 200ms ease; }')", "transitionDuration: '200ms',",
      'animate={{ opacity: 1, transition: { duration: 0.4 } }}', "WebkitTransition: 'opacity 200ms',", "animationName: 'pulse',",
    ]) {
      expect(MOTION_KEY.test(planted), planted).toBe(true);
    }
    expect(MOTION_KEY.test('transition={motionToken(\'smooth\', { reducedMotion })}')).toBe(false);
    expect(CSS_TRANSITION.test('transition={motionToken(\'smooth\', { reducedMotion })}')).toBe(false);
  });
});

// ── S5: what the hub takes from the shipped modules it may now reach is NAMED ─
//
// PERMITTED_TERMINALS lets the import walk stop at a whole module, so the walk
// alone can no longer see which of its exports the hub uses (review E1-2: the
// closure grew from 48 to 117 modules, and a hub file could have imported
// `createAgent` from agentService without any row noticing). These rows name
// the exports. Add to a list only when a ruling says the hub may use more.

/**
 * The names `code` imports from a module whose specifier ends with `tail`: `{ a as b }` → 'a', a default import → 'default'. A specifier
 * written with its extension ('…/marketSchedule.js') is the same module (review S5R-2: it slipped past a taker row).
 */
function importedNames(code, tail) {
  const names = [];
  const statement = /import\s+([^'";]+?)\s+from\s+['"]([^'"]+)['"]/g;
  for (let m = statement.exec(code); m !== null; m = statement.exec(code)) {
    if (!m[2].endsWith(tail) && !m[2].replace(/[.]jsx?$/, '').endsWith(tail)) continue;
    const clause = m[1].trim();
    const braces = clause.match(/\{([^}]*)\}/);
    if (braces) names.push(...braces[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0]).filter(Boolean));
    if (clause.replace(/\{[^}]*\}/, '').replace(/,/g, '').trim()) names.push('default');
  }
  return names;
}

describe('S5 — the exports the hub takes from the shipped services, hooks and flags (review E1-2)', () => {
  const NAMED = Object.freeze({
    // Agent form build A1 (Phase 0 armory report §9 A1): the armory's Equip is the picker's own write, changeArchetype,
    // called from Armory.jsx (the picker it replaces already made it from inside the hub, through the shipped sheet).
    '/services/agentService': ['changeArchetype', 'equipWatchlist', 'unequipWatchlist'],
    '/services/forgeWatchlistService': ['listWatchlists'],
    // S3's readers, merged in: the identity source, the completed read and the owner-tagged agent read (reads only).
    '/services/authIdentity': ['useAuthIdentity'],
    '/services/completedAgentBattles': ['fetchRecentCompletedAgentBattles'],
    '/hooks/useAgent': ['default'],
    '/hooks/useMasteryProfile': ['default'],
    // S4: the brief's own hook (one default import, in hub/useHubBrief.js) and the lean kernel (one name, in hub/activityRows.js).
    '/hooks/useDailyRegimeBrief': ['default'],
    '/api/_utils/leanRevalidation.js': ['revalidateStandingLeans'],
    '/ClashBot/ClashBotWidget': ['CLASHBOT_OPEN_EVENT'],
    '/utils/equipSlots': ['getEquipSlots'],
    '/utils/traitSlotSummary': ['getTraitSlotSummary'],
    '/constants/agentProgression': ['getLevelConfig', 'getNextLevelInfo'],
    // League hide (BB-1, Nov 15, 2026; a deliberate change): LEAGUE_HIDE_ENABLED, read by LoadoutCards.jsx (the League card) and
    // PerGameLoadoutScope.jsx (its lock read), each as a literal ternary on the imported constant.
    '/config/featureFlags': ['CASUAL_CLONE_CONCURRENCY_ENABLED', 'LEAGUE_HIDE_ENABLED', 'RELEASE3_CHARACTER_TAB_ENABLED', 'SCOUTING_BOARD_ENABLED', 'isCommandCenterHubOn', 'isHypothesisRecordsOn'],
    '/data/archetypeDisplay': ['getArchetypeDisplayName'],
    '/data/archetypeIdentity': ['default', 'getArchetypeIdentity'],
    // S2b (rulings R-S2b-1 … R-S2b-7): the deploy provider's context and its progress store, the shipped Scouting
    // Board, the in-progress refusal's one line, and the board's flag (featureFlags above).
    '/contexts/DeployAttemptContext': ['useDeployAttempt', 'useHoldProgress'],
    '/Dashboard/ScoutingBoardSheet': ['default'],
    '/constants/deployOutcomes': ['DEPLOY_IN_PROGRESS_LINE', 'isInProgressRefusal'],
    // S6 (rulings R-S6-2, R-S6-3): ONE name from the idea service — the reader — and the Forge's idea words, read-only.
    '/services/hypothesisVersionService': ['listHypothesisVersions'],
    '/Forge/Watchlist/ideaCopy': ['HORIZON_LABELS', 'STATUS_LABELS', 'formatIdeaDate', 'lifecycleLineFor', 'researchLinesOf', 'windowTextOf'],
    '/api/_utils/watchlistEquip.js': ['extractTickerSymbols'],
    // Huddle S1 (Huddle C §C7, §C8): the flag, the two readers (default exports, called once each in ConnectedHub) and the sheet body.
    '/config/huddleFlags': ['DRB_HUDDLE_ENABLED'],
    '/hooks/useHuddleToday': ['default'],
    '/hooks/useHuddleHistory': ['default'],
    '/Huddle/HuddleSheetBody': ['default'],
    // Build A2: the three writers with the `loadout` they set (the armory's Equip, the book sheet's equip and clear) and the
    // refusal's test; the League lock's one client read.
    '/services/loadoutService': ['changeLoadoutArchetype', 'equipLoadoutBook', 'isLeagueLock', 'unequipLoadoutBook'],
    '/services/leagueLockService': ['subscribeLeagueLock'],
    // The armory flip's LD-1: ONE name, the take (App alone marks the intent).
    '/utils/hubEntryIntent': ['takeLoadoutEntry'],
    // Amendment E V1.1 Part 2: the research door's flag, its admission hook and two readers (default exports, called once each in
    // ConnectedHub), and the story selector.
    // The Plans tab, session 1: the form switch, read as a literal at each of its sites, and the tab's one read (its default export).
    '/config/sharedResearchFlags': ['SHARED_RESEARCH_FORM_MODE', 'SHARED_RESEARCH_MODE', 'SHARED_RESEARCH_MODES'],
    '/hooks/useHubPlans': ['default'],
    '/hooks/useHubResearchAdmission': ['default'],
    '/hooks/useHubStories': ['default'],
    '/hooks/useHubSharedResearch': ['default'],
    '/selectors/storySelection': ['selectStories'],
    // Practice Field B3, and the portfolio hub's slice 1 (spec 20261126 §3): the card, its screen switch, and — with the portfolio
    // switch on only — the one read hook, re-exported for the shell's scope. (The card's second copy is deleted: Amendment G PH-82.)
    '/PracticeField/IdeaBookEntry': ['IDEA_BOOK_SCREEN_ON', 'default', 'useIdeaBook'],
    '/config/commandCenterPortfolioFlags': ['COMMAND_CENTER_PORTFOLIO_HUB_ENABLED'],
    // The portfolio hub's slice 3 (spec 20261126 PH-10; Amendment A PH-25): the four parts the book layout draws, never the
    // screen's default export (the full-window page, which the card alone opens), and the parts' options scope.
    '/PracticeField/IdeaBookScreen': ['BookLine', 'DesksTab', 'HistoryTab', 'IdeaPanel', 'PosTable', 'Strip'],
    '/PracticeField/ideaBookPartsOptions': ['IdeaBookPartsOptions'],
    // Slice 4 (Amendment D PH-51): the Idea book's parts, style and words its drawn parts take, for the Ideas tab and the result sheet;
    // and Explore's call-time accessor, for the Explore door.
    '/PracticeField/IdeaBookParts': ['CallWord', 'DeskMark', 'Eyebrow', 'Quote'],
    '/PracticeField/ideaBookStyle': ['BOOK_TEXT', 'HAIR', 'IB', 'mono', 'signColor'],
    '/PracticeField/ideaBookCopy': ['IDEA_BOOK_COPY', 'finishedKeyOf', 'thesisCapOf'],
    '/config/exploreFlags': ['exploreMode'],
    // The onboarding guide (the go of Dec 24, 2026): its switch, read as a literal at each of its sites.
    '/config/onboardingGuideFlags': ['ONBOARDING_GUIDE_ENABLED'],
    // The Connections tab (the plan thread's page of Dec 30, 2026): its switch, read as a literal at each of its sites.
    '/config/connectionsFlags': ['CONNECTIONS_MODE'],
  });

  it('across every file of the directory, exactly these names and no others', () => {
    // Each file is read once. Read anew for every name, the row took the five seconds it may take.
    const code = hubDirFiles().map((rel) => stripComments(read(rel)));
    for (const [tail, expected] of Object.entries(NAMED)) {
      const found = [...new Set(code.flatMap((one) => importedNames(one, tail)))].sort();
      expect(found, tail).toEqual([...expected].sort());
    }
  });

  // The S3 merge with S5 (review MR-1): the deploy state and the Loadout take ONE agent read, so the hub reads the agent
  // in one file, once.
  it('one agent read in the whole hub: only hub/useHubReaders.js imports useAgent, under that name, and calls it once', () => {
    const importers = hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), '/hooks/useAgent').length > 0);
    expect(importers).toEqual([HUB_FILE('hub/useHubReaders.js')]);
    const readers = stripComments(read(HUB_FILE('hub/useHubReaders.js')));
    expect(readers).toContain("import useAgent from '../../../hooks/useAgent';");
    expect(readers.match(/\buseAgent\(/g)).toHaveLength(1);
    // The count bites: a second read is two.
    expect(`${readers}\nconst again = useAgent(signedInUid);`.match(/\buseAgent\(/g)).toHaveLength(2);
  });

  // The portfolio hub's slice 1 (spec 20261126 §3; review P1W-1): ONE read of the idea book in the whole hub. With the switch on it
  // is the connected shell's (HubBookScope.jsx, the one taker of useIdeaBook, called once); the card is taken by its one site
  // (sections/ActivitySection.jsx), which draws nothing inside the scope (Amendment G PH-82). The S5 names row above pins only the
  // names, so a second file taking the same names would pass it.
  it('one idea book read in the whole hub: only HubBookScope.jsx takes useIdeaBook, and calls it once; only sections/ActivitySection.jsx takes the card', () => {
    const takers = (name) => hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), '/PracticeField/IdeaBookEntry').includes(name));
    expect(takers('useIdeaBook')).toEqual([HUB_FILE('HubBookScope.jsx')]);
    expect(takers('default')).toEqual([HUB_FILE('sections/ActivitySection.jsx')]);
    expect(hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), '/PracticeField/useIdeaBook').length > 0)).toEqual([]);
    const scope = stripComments(read(HUB_FILE('HubBookScope.jsx')));
    expect(scope.match(/\buseIdeaBook\(/g)).toHaveLength(1);
    // The count bites: a second read is two.
    expect(`${scope}\nconst again = useIdeaBook({ enabled: true });`.match(/\buseIdeaBook\(/g)).toHaveLength(2);
  });

  // The portfolio hub's slice 3 (spec 20261126 PH-10; Amendment A PH-25): the Idea book's parts are drawn in two places only — the
  // Overview (the book line, the desk rows and the table) and the Setups tab (the Desks content) — and the options scope is set by the
  // Overview alone. The S5 names row above pins the names; this pins the takers, so a part drawn elsewhere is a decision, not a drift.
  // Slice 5 (spec §4 slice 5, PH-7): the Setups tab is its own panel (sections/BookSetups.jsx), which draws the Desks content's note and
  // drafts and sets the options scope too, to turn that content's head and calls off (it draws those itself, in its own order).
  it('slices 3 to 5: the Idea book screen\'s parts are taken by the Overview, the Ideas tab and the Setups tab alone, and never the screen\'s default export', () => {
    const takers = (tail, name) => hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), tail).includes(name));
    for (const name of ['BookLine', 'PosTable', 'Strip']) expect(takers('/PracticeField/IdeaBookScreen', name), name).toEqual([HUB_FILE('sections/BookOverview.jsx')]);
    expect(takers('/PracticeField/IdeaBookScreen', 'DesksTab')).toEqual([HUB_FILE('sections/BookSetups.jsx')]);
    // Slice 4: the idea detail and History are the Ideas tab's (the Partnership tab takes History from there).
    for (const name of ['HistoryTab', 'IdeaPanel']) expect(takers('/PracticeField/IdeaBookScreen', name), name).toEqual([HUB_FILE('sections/BookIdeas.jsx')]);
    expect(takers('/PracticeField/IdeaBookScreen', 'default')).toEqual([]);
    expect(takers('/PracticeField/ideaBookPartsOptions', 'IdeaBookPartsOptions').sort()).toEqual([HUB_FILE('sections/BookOverview.jsx'), HUB_FILE('sections/BookSetups.jsx')].sort());
    // The taker scan bites: a planted default import of the screen is seen.
    expect(importedNames("import IdeaBookScreen from '../PracticeField/IdeaBookScreen';", '/PracticeField/IdeaBookScreen')).toEqual(['default']);
  });

  // The round before the flip (the integration report's Q-1; the Fable cumulative review §G): slice 4 opened the Idea book's small parts,
  // style and words to the whole hub, and slice 5's premise ("the hub cannot reach these parts") rested on no row. This pins, per name,
  // which hub files take each one, as the row above does for the screen's parts: a part taken anywhere else is a decision, not a drift.
  // A namespace import reads as 'default', which no file may take.
  const IDEA_BOOK_TAKERS = Object.freeze({
    '/PracticeField/IdeaBookParts': {
      CallWord: ['BookSheets.jsx', 'sections/BookSetups.jsx'],
      DeskMark: ['BookSheets.jsx', 'sections/BookIdeas.jsx', 'sections/BookSetups.jsx'],
      Eyebrow: ['BookSheets.jsx', 'sections/BookIdeas.jsx'],
      Quote: ['BookSheets.jsx', 'sections/BookIdeas.jsx'],
    },
    '/PracticeField/ideaBookStyle': {
      BOOK_TEXT: ['BookSheets.jsx'],
      HAIR: ['BookSheets.jsx', 'sections/BookIdeas.jsx'],
      IB: ['BookSheets.jsx', 'sections/BookIdeas.jsx'],
      mono: ['BookSheets.jsx', 'sections/BookIdeas.jsx'],
      signColor: ['BookSheets.jsx'],
    },
    '/PracticeField/ideaBookCopy': {
      IDEA_BOOK_COPY: ['BookSheets.jsx', 'sections/BookIdeas.jsx', 'sections/BookSetups.jsx'],
      finishedKeyOf: ['BookLayout.jsx'],
      thesisCapOf: ['BookSheets.jsx'],
    },
  });
  /** name -> the sorted hub files that take it from `tail`, over `sources` ([rel, code without comments]). */
  const ideaBookTakersOf = (tail, sources) => {
    const out = {};
    for (const [rel, code] of sources) {
      for (const name of importedNames(code, tail)) (out[name] ??= []).push(rel);
    }
    for (const name of Object.keys(out)) out[name] = [...new Set(out[name])].sort();
    return out;
  };
  const expectedTakers = (tail) => Object.fromEntries(Object.entries(IDEA_BOOK_TAKERS[tail]).map(([name, files]) => [name, files.map(HUB_FILE).sort()]));

  it('the round before the flip: each Idea book part, style value and word is taken by the hub files listed for it, and no other', () => {
    const sources = hubDirFiles().map((rel) => [rel, stripComments(read(rel))]);
    for (const tail of Object.keys(IDEA_BOOK_TAKERS)) expect(ideaBookTakersOf(tail, sources), tail).toEqual(expectedTakers(tail));
    // The row bites: a part planted in a hub file not on its list fails it, and so does a namespace import of a parts module.
    const planted = [...sources, [HUB_FILE('sections/BookOverview.jsx'), "import { CallWord } from '../../PracticeField/IdeaBookParts';"]];
    expect(ideaBookTakersOf('/PracticeField/IdeaBookParts', planted)).not.toEqual(expectedTakers('/PracticeField/IdeaBookParts'));
    const spaced = [...sources, [HUB_FILE('BookBand.jsx'), "import * as copy from '../PracticeField/ideaBookCopy.js';"]];
    expect(ideaBookTakersOf('/PracticeField/ideaBookCopy', spaced)).not.toEqual(expectedTakers('/PracticeField/ideaBookCopy'));
  });

  // Slice 5 (spec PH-16; Amendment D PH-49; review S5G-2): the market state has ONE reader in the hub, the readers (hub/useHubReaders.js),
  // whose one render-time read the games and the book layout's header share. Any other hub file taking the module, under any name or as a
  // namespace, fails here: a second read at render would let the header's word and the games' phase disagree.
  it('slice 5: only hub/useHubReaders.js takes the market schedule, and it takes getMarketState alone', () => {
    const takers = hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), '/utils/marketSchedule').length > 0);
    expect(takers).toEqual([HUB_FILE('hub/useHubReaders.js')]);
    expect(importedNames(stripComments(read(HUB_FILE('hub/useHubReaders.js'))), '/utils/marketSchedule')).toEqual(['getMarketState']);
    // The scan bites: a namespace import and a renamed import are takers.
    expect(importedNames("import * as schedule from '../../utils/marketSchedule';", '/utils/marketSchedule')).not.toEqual([]);
    expect(importedNames("import { getMarketState as gm } from '../hub/../../../utils/marketSchedule';", '/utils/marketSchedule')).not.toEqual([]);
    // Review S5R-2: and a specifier written with its extension.
    expect(importedNames("import { getMarketState } from '../../../utils/marketSchedule.js';", '/utils/marketSchedule')).toEqual(['getMarketState']);
  });

  // Review S3G-2: the screen's module is a terminal, so the walk and the directory scan never enter it, while the hub draws six of its
  // parts (since slice 4) and what they call. This reads inside it: every function in the module is either one the hub draws (scanned here,
  // with the parts' own modules) or the full-window page's own (whose effects and listener are the page's, outside the hub); a new
  // function must be put in one list or the other.
  it('slice 3: the Idea book parts the hub draws, inside their terminal, hold no read, timer, listener, observer or effect', () => {
    const SCREEN = 'src/components/PracticeField/IdeaBookScreen.jsx';
    // Slice 4: History (HistoryTab and its FinishedRow) is drawn in the hub's Ideas and Partnership tabs, so it moved to DRAWN. The
    // screen's ResultSheet holds an effect and stays the page's: the hub's result sheet draws the finished idea in the parts' own words.
    const DRAWN = ['BookLine', 'Strip', 'PosTable', 'DesksTab', 'NamePanel', 'IdeaPanel', 'Ledger', 'Words', 'DeskSection', 'HistoryTab', 'FinishedRow'];
    const PAGE_ONLY = ['Tabs', 'ResultSheet', 'useWidth', 'Quiet', 'IdeaBookScreen'];
    const code = read(SCREEN);
    const fns = new Map();
    const ranges = new Map();
    for (const node of Parser.extend(acornJsx()).parse(code, { ecmaVersion: 'latest', sourceType: 'module' }).body) {
      const decl = node.type === 'ExportNamedDeclaration' || node.type === 'ExportDefaultDeclaration' ? node.declaration : node;
      if (decl?.type === 'FunctionDeclaration') { fns.set(decl.id.name, code.slice(decl.start, decl.end)); ranges.set(decl.id.name, [node.start, node.end]); }
      // The import lines name what the page's own functions use (useEffect); a part's call of it is in its body, scanned below.
      if (node.type === 'ImportDeclaration') ranges.set(`import@${node.start}`, [node.start, node.end]);
    }
    // The round before the flip (the Fable cumulative review's CF-9; the integration report's R-2): the message names the parts the hub
    // draws now and the modules scanned whole, from this row's own lists, so it cannot go stale again: HUB_DRAWS is pinned below to the
    // names the hub's files really take from the screen, and PARTS_MODULES is the list the module scan reads.
    const HUB_DRAWS = ['BookLine', 'Strip', 'PosTable', 'DesksTab', 'IdeaPanel', 'HistoryTab'];
    const PARTS_MODULES = ['src/components/PracticeField/IdeaBookParts.jsx', 'src/components/PracticeField/ideaBookStyle.js', 'src/components/PracticeField/ideaBookCopy.js', 'src/components/PracticeField/ideaBookPartsOptions.js'];
    const either = (names) => `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`;
    const both = (names) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    const fileOf = (rel) => rel.split('/').at(-1);
    // Review S3F-2: this row reddens in a Practice Field build that never touched the hub, so each failure says what to do.
    const GUIDE = [
      `The Command Center draws parts of src/components/PracticeField/IdeaBookScreen.jsx in its hub: ${both(HUB_DRAWS)},`,
      'and every function they call. Every top-level function DECLARATION (`function name() {}`) in that file is listed in',
      'this row, in DRAWN or in PAGE_ONLY (src/components/CommandCenter/commandCenterHub.mount.guard.test.js, "slice 3: the Idea book',
      'parts the hub draws"). Arrow-function constants at the top level (amountOf, panelStyle) are not listed: they are scanned with the',
      'drawn parts as module code.',
      `The hub also scans these modules whole, as its drawn parts take them: ${both(PARTS_MODULES.map(fileOf))}. An effect, timer,`,
      'listener, observer or read anywhere in them fails this row too.',
      `- A new function declaration: add its name to DRAWN if ${either(HUB_DRAWS)}, or anything they call, uses it;`,
      '  otherwise add it to PAGE_ONLY. A removed one: take its name out of its list.',
      '- A page-only helper that holds an effect, timer or listener must be a function declaration listed in PAGE_ONLY: written as',
      '  `const name = () => {...}` it is module code, the scan below finds its effect, and listing it does not help.',
      '- A DRAWN function may hold no effect, timer, listener, observer or read (no useEffect, setTimeout, addEventListener, fetch...).',
      '- A drawn part that starts calling a page-only function fails as "Part -> function" (e.g. "PosTable -> Quiet"). If the function',
      '  holds none of those, move its name from PAGE_ONLY to DRAWN. If it does (useWidth, the page\'s effects), the drawn part must',
      '  not call it: take what it needs as a prop from the page, or ask the Command Center\'s owner before changing this row.',
    ].join('\n');
    // The message's names are the hub's: HUB_DRAWS is exactly what the hub's files take from the screen, and each is in DRAWN.
    const taken = [...new Set(hubDirFiles().flatMap((rel) => importedNames(stripComments(read(rel)), '/PracticeField/IdeaBookScreen')))].sort();
    expect([...HUB_DRAWS].sort(), 'the guide names the parts the hub draws').toEqual(taken);
    expect(HUB_DRAWS.filter((name) => !DRAWN.includes(name))).toEqual([]);
    expect(GUIDE).toContain('BookLine, Strip, PosTable, DesksTab, IdeaPanel and HistoryTab');
    expect(GUIDE).toContain('IdeaBookParts.jsx, ideaBookStyle.js, ideaBookCopy.js and ideaBookPartsOptions.js');
    expect([...fns.keys()].sort(), `IdeaBookScreen.jsx gained or lost a top-level function.\n${GUIDE}`).toEqual([...DRAWN, ...PAGE_ONLY].sort());
    // Review S3R-2: the whole module but the page's own functions is scanned — module-level statements and helpers too — and no part
    // the hub draws may call into the page's own functions (whose effects and listener are the page's).
    const cut = [...PAGE_ONLY.map((name) => ranges.get(name)), ...[...ranges.entries()].filter(([k]) => k.startsWith('import@')).map(([, r]) => r)];
    const withoutPage = cut.sort((a, b) => b[0] - a[0]).reduce((text, [s, e]) => text.slice(0, s) + text.slice(e), code);
    expect(activityInCode(`${SCREEN} (less the page's own)`, stripComments(withoutPage)),
      `IdeaBookScreen.jsx, outside its PAGE_ONLY functions, now holds an effect, timer, listener, observer or read.\n${GUIDE}`).toEqual([]);
    const callsPage = (body) => PAGE_ONLY.filter((name) => new RegExp(`\\b${name}\\b`).test(stripComments(body)));
    expect(DRAWN.flatMap((name) => callsPage(fns.get(name)).map((p) => `${name} -> ${p}`)),
      `A part the Command Center draws now calls a page-only function of IdeaBookScreen.jsx.\n${GUIDE}`).toEqual([]);
    expect(callsPage(`${fns.get('PosTable')}\nconst w = useWidth(null);`), 'the call check bites').toEqual(['useWidth']);
    expect(activityInCode('planted', stripComments(`${withoutPage}\nconst settle = () => setTimeout(f, 0);`)), 'the module scan bites').not.toEqual([]);
    const inParts = DRAWN.flatMap((name) => activityInCode(`${SCREEN}#${name}`, stripComments(fns.get(name))));
    expect([...inParts, ...PARTS_MODULES.flatMap((rel) => activityInCode(rel, stripComments(read(rel))))],
      `A DRAWN function, or a module the drawn parts take (${both(PARTS_MODULES.map(fileOf))}), now holds an effect, timer, listener, observer or read.\n${GUIDE}`).toEqual([]);
    // The scan bites: the page's own effects and listener are seen, where they are.
    expect(activityInCode(`${SCREEN}#useWidth`, stripComments(fns.get('useWidth')))).toEqual(expect.arrayContaining([`${SCREEN}#useWidth: \\baddEventListener\\b`, `${SCREEN}#useWidth: \\buseEffect\\b`]));
    expect(activityInCode(`${SCREEN}#PosTable`, stripComments(`${fns.get('PosTable')}\nuseEffect(() => { window.addEventListener('scroll', f); }, []);`))).not.toEqual([]);
  });

  it('the only writes the hub can make are the equips: nothing else of agentService, and no other service of the shipped set', () => {
    const files = hubDirFiles();
    const writers = files.filter((rel) => importedNames(stripComments(read(rel)), '/services/agentService').length > 0);
    // Agent form build A1: the armory's Equip (changeArchetype, the picker's write) is the second writer file.
    expect(writers).toEqual([HUB_FILE('Armory.jsx'), HUB_FILE('LoadoutSheets.jsx')]);
    expect(importedNames(stripComments(read(HUB_FILE('Armory.jsx'))), '/services/agentService')).toEqual(['changeArchetype']);
    // Each writer file's own names, not only their union across the directory (A1 review AR-4): the Loadout sheets make
    // the two watchlist equips and nothing else, so a second caller of changeArchetype there fails here.
    expect(importedNames(stripComments(read(HUB_FILE('LoadoutSheets.jsx'))), '/services/agentService')).toEqual(['equipWatchlist', 'unequipWatchlist']);
    const services = files.flatMap((rel) => importsOf(rel).filter((spec) => /\/services\//.test(spec)).map((spec) => `${rel}: ${spec}`));
    expect(services.sort()).toEqual([
      `${HUB_FILE('Armory.jsx')}: ../../services/agentService`,
      `${HUB_FILE('LoadoutSheets.jsx')}: ../../services/agentService`,
      `${HUB_FILE('hub/useHubLoadout.js')}: ../../../services/forgeWatchlistService`,
      // S3's readers (merged in): two reads, no write — their names are pinned in NAMED above.
      `${HUB_FILE('hub/useHubCompletedBattles.js')}: ../../../services/authIdentity`,
      `${HUB_FILE('hub/useHubCompletedBattles.js')}: ../../../services/completedAgentBattles`,
      `${HUB_FILE('hub/useHubReaders.js')}: ../../../services/authIdentity`,
      // S6: the idea list reader — a GET; its writers (createHypothesisVersion, transitionHypothesis, reaffirmHypothesis) are never imported.
      `${HUB_FILE('hub/useHubResearch.js')}: ../../../services/hypothesisVersionService`,
      // S2b: the deploy provider suites' kit reads the same identity source (tests only; no hub module reaches it).
      `${HUB_FILE('__fixtures__/deployAttemptKit.jsx')}: ../../../services/authIdentity`,
      // Build A2: the loadout writers (the armory's Equip, the book sheet) and the League lock's read.
      `${HUB_FILE('Armory.jsx')}: ../../services/loadoutService`,
      `${HUB_FILE('LoadoutBookSheet.jsx')}: ../../services/loadoutService`,
      `${HUB_FILE('hub/useLeagueLoadoutLock.js')}: ../../../services/leagueLockService`,
      // The onboarding guide (the go of Dec 24, 2026): whose guide it is, and the archetype picked on Meet, saved by the armory's own writer.
      `${HUB_FILE('GuideScope.jsx')}: ../../services/authIdentity`,
      `${HUB_FILE('sections/GuideMeet.jsx')}: ../../../services/loadoutService`,
    ].sort());
    // Build A2: each loadout writer file's own names.
    expect(importedNames(stripComments(read(HUB_FILE('Armory.jsx'))), '/services/loadoutService')).toEqual(['changeLoadoutArchetype', 'isLeagueLock']);
    expect(importedNames(stripComments(read(HUB_FILE('LoadoutBookSheet.jsx'))), '/services/loadoutService')).toEqual(['equipLoadoutBook', 'unequipLoadoutBook']);
    // The onboarding guide: one of them, and for the League loadout by its name (the ranked agent, the one the plan page reads).
    const meet = stripComments(read(HUB_FILE('sections/GuideMeet.jsx')));
    expect(importedNames(meet, '/services/loadoutService')).toEqual(['changeLoadoutArchetype']);
    expect(meet.match(/\bchangeLoadoutArchetype\([^)]*\)/g)).toEqual(['changeLoadoutArchetype(scope.agent.id, pick, LOADOUT_KINDS.LEAGUE)']);
  });

  // S6 (review H-3): the server's own ticker filter is called, not copied, and from one place — the module that decides what the
  // agent is handed — so no second hub file grows its own idea of which names the deploy keeps.
  it('the deploy\'s ticker filter (api/_utils/watchlistEquip.js) is imported by exactly one hub file', () => {
    const importers = hubDirFiles().filter((rel) => importedNames(stripComments(read(rel)), '/api/_utils/watchlistEquip.js').length > 0);
    expect(importers).toEqual([HUB_FILE('hub/researchView.js')]);
  });

  it('the legacy archetype tables are imported by exactly one hub file (the §2.3 ratchet records one line)', () => {
    const importers = hubDirFiles().filter((rel) => (
      importedNames(stripComments(read(rel)), '/data/archetypeDisplay').length > 0
      || importedNames(stripComments(read(rel)), '/data/archetypeIdentity').length > 0
    ));
    expect(importers).toEqual([HUB_FILE('hub/archetypeLines.js')]);
  });

  it('the matcher sees what it should (the rows above are not vacuous)', () => {
    const code = "import ARCH, { a, b as c } from '../../x/archetypeIdentity';\nimport {\n  one,\n  two,\n} from '../y/agentService';\nimport z from './z';";
    expect(importedNames(code, '/archetypeIdentity').sort()).toEqual(['a', 'b', 'default']);
    expect(importedNames(code, '/agentService').sort()).toEqual(['one', 'two']);
    expect(importedNames(code, '/nothing')).toEqual([]);
  });
});

// ── S4: what the hub reads and stores for Activity, the next action, Later and the brief ────────────────────────────

describe('S4 — the brief is read only through the connected readers; Later stores in sessionStorage alone', () => {
  it('the brief hook is imported by one hub file (hub/useHubBrief.js) and that file is used by one (hub/useHubReaders.js), so a hub without App\'s object reads no brief', () => {
    const files = hubDirFiles();
    const importers = files.filter((rel) => importedNames(stripComments(read(rel)), '/hooks/useDailyRegimeBrief').length > 0);
    expect(importers).toEqual([HUB_FILE('hub/useHubBrief.js')]);
    const users = files.filter((rel) => importedNames(stripComments(read(rel)), '/hub/useHubBrief').length > 0 || importedNames(stripComments(read(rel)), './useHubBrief').length > 0);
    expect(users).toEqual([HUB_FILE('hub/useHubReaders.js')]);
    // ...and neither the shells nor ConnectedHub call it: they only receive its section.
    expect(stripComments(read(HUB_FILE('CommandCenterHub.jsx')))).not.toMatch(/\buseHubBrief\b|\buseDailyRegimeBrief\b/);
  });

  it('the hub reads the brief hook once, and calls no other brief or Firestore reader', () => {
    const brief = stripComments(read(HUB_FILE('hub/useHubBrief.js')));
    expect(brief.match(/\buseDailyRegimeBrief\(/g)).toHaveLength(1);
    const readers = stripComments(read(HUB_FILE('hub/useHubReaders.js')));
    expect(readers.match(/\buseHubBrief\(/g)).toHaveLength(1);
    expect(`${readers}\nconst again = useHubBrief();`.match(/\buseHubBrief\(/g)).toHaveLength(2);
  });

  it('Later\'s store is sessionStorage alone: no localStorage, no cookie, no URL; the key is cc.later.{uid}', () => {
    const later = stripComments(read(HUB_FILE('hub/useHubLater.js')));
    expect(later).toMatch(/\bsessionStorage\b/);
    expect(later).not.toMatch(/\blocalStorage\b/);
    expect(later).not.toMatch(/\bdocument\.cookie\b|\bindexedDB\b/);
    expect(later).toContain("const PREFIX = 'cc.later.';");
    // The scan bites: a localStorage use is not sessionStorage.
    expect(/\blocalStorage\b/.test(`${later}\nlocalStorage.setItem('k', 'v');`)).toBe(true);
  });

  it('no hub file but Later\'s and the guide\'s marks names a storage at all', () => {
    const users = hubDirFiles().filter((rel) => /\b(?:local|session)Storage\b/.test(stripComments(read(rel))));
    expect(users.sort()).toEqual([HUB_FILE('hub/useGuideMarks.js'), HUB_FILE('hub/useHubLater.js')]);
  });

  // The onboarding guide (the go of Dec 24, 2026; Phase 0 ruling 9): two marks in the browser, for each account, and nothing else.
  it('the guide\'s marks are localStorage alone: no sessionStorage, no cookie, no URL; the key is cc.guide.{uid}, and only the two marks are written', () => {
    const marks = stripComments(read(HUB_FILE('hub/useGuideMarks.js')));
    expect(marks).toMatch(/\blocalStorage\b/);
    expect(marks).not.toMatch(/\bsessionStorage\b|\bdocument\.cookie\b|\bindexedDB\b/);
    expect(marks).toContain('export const guideStorageKey = (uid) => `cc.guide.${uid}`;');
    expect(marks.match(/\blocalStorage\.\w+\([^\n]*\)/g)).toEqual(['localStorage.getItem(guideStorageKey(uid)) ?? \'null\')', 'localStorage.setItem(guideStorageKey(uid), JSON.stringify(marks))']);
    // Those two calls are the only places that name the store: no other name for it, and no third call.
    expect(marks.match(/\blocalStorage\b/g)).toHaveLength(2);
    expect(marks).toMatch(/const NO_MARKS =\s+Object\.freeze\(\{ over: false, pointers: false \}\);/);
    // What is written is two answers of yes or no, whatever a caller hands over: no word a player types has a way in.
    expect(marks.match(/\bsave\([^\n]*/g)).toEqual(['save(uid, marks) {', 'save(uid, marks);']);
    expect(marks).toContain("const marks = { over: here.over || kept.over || name === 'over', pointers: here.pointers || kept.pointers || name === 'pointers' };");
    const callers = hubDirFiles().flatMap((rel) => stripComments(read(rel)).match(/\bmark(?:\?\.)?\([^)]*\)/g) ?? []);
    expect([...new Set(callers)].sort()).toEqual(["mark('over')", "mark('pointers')"]);
    expect(importsOf('src/config/onboardingGuideFlags.js')).toEqual([]);
    expect(lazyImportsOfCode(stripComments(read('src/config/onboardingGuideFlags.js')))).toEqual([]);
  });
});
