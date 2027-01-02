// src/components/CommandCenter/portfolioHub.flagOffBundle.test.js
//
// The portfolio hub's slice 1 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §4 slice 1: "with the
// switch off, the build is identical to main's for every hub module"; review finding P1G-4). The build report proves it once,
// on a whole production build; this file keeps it proved. With COMMAND_CENTER_PORTFOLIO_HUB_ENABLED false, every site that
// reads the switch must fold to its text without the slice, and the slice's new modules must leave nothing behind. Part of
// what holds that is tree-shaking (the `/* @__PURE__ */` mark on hub/hubBookRead.js's createContext; Rollup's own knowledge
// of Object.freeze in hub/hubLayout.js), which no jsdom row can see. So each module is bundled the way the switch-off graph
// reaches it — Vite's own build, in memory, the production JSX transform, every import external but the switch's module,
// read with the switch false — and the output is compared:
//   hub/hubBookRead.js, hub/hubLayout.js, HubBookScope.jsx   imported and unused → nothing;
//   sections/ActivitySection.jsx   its three exports used → the same code as the file with its card site's ternary replaced
//                                  by today's `<IdeaBookEntry />`;
//   CommandCenterHub.jsx           its default used → the same code as the file with the connected arm's ternary replaced
//                                  by today's `<ConnectedHub key={site} …/>`;
//   PracticeField/IdeaBookEntry.jsx   what the hub takes with the switch off (the default, IDEA_BOOK_SCREEN_ON) → the same
//                                  code as the file without the useIdeaBook re-export. (Slice 1's second copy of the card,
//                                  IdeaBookEntryView, is deleted since the cleanup after the flip: Amendment G PH-82.)
// The method is agentForm.flagOffBundle.test.js's (review fix SR-3), narrowed to this switch. The last row plants the leaks
// it names and checks each is seen.

import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwind from '@tailwindcss/postcss';
import { Parser } from 'acorn';
import acornJsx from 'acorn-jsx';
import postcss from 'postcss';
import { build } from 'vite';
import { PLACES as CONNECTIONS_PLACES } from './__fixtures__/connectionsSample';
import { CONNECTIONS_COPY } from './hub/connectionsCopy';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const idOf = (rel) => path.join(REPO, rel).split(path.sep).join('/');
const read = (rel) => readFileSync(path.join(REPO, rel), 'utf8').replace(/\r\n/g, '\n');

const FLAGS = 'src/config/commandCenterPortfolioFlags.js';
const CONTEXT = 'src/components/CommandCenter/hub/hubBookRead.js';
const LAYOUT = 'src/components/CommandCenter/hub/hubLayout.js';
const SCOPE = 'src/components/CommandCenter/HubBookScope.jsx';
const ACTIVITY = 'src/components/CommandCenter/sections/ActivitySection.jsx';
const HUB = 'src/components/CommandCenter/CommandCenterHub.jsx';
const ENTRY_CARD = 'src/components/PracticeField/IdeaBookEntry.jsx';

const ENTRY = '\0portfolio-hub-flag-off-entry';
/** The switch's module as the switch-off graph reads it: false, whatever the file ships (a rollback reads the same). */
const switchOff = (code) => code.replace(/^(export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = )true;$/m, '$1false;');

/** This switch, as `bundle` reads it. (The Plans tab's rows, at the end of the file, hand it their own.) */
const PORTFOLIO_SWITCH = { file: FLAGS, spec: /(^|\/)commandCenterPortfolioFlags(\.js)?$/, off: switchOff };

/** One module bundled as the switch-off graph reaches it: `used` its exports read ([] for imported and unused); `source` replaces its text. */
async function bundle(rel, used, source = read(rel), sw = PORTFOLIO_SWITCH) {
  const target = idOf(rel);
  const flags = idOf(sw.file);
  const entry = used.length ? `export { ${used.join(', ')} } from ${JSON.stringify(target)};` : `import ${JSON.stringify(target)};`;
  const result = await build({
    configFile: false, envFile: false, publicDir: false, logLevel: 'silent', root: REPO,
    css: { postcss: {} }, // no search for the repo's PostCSS config, which loads Tailwind
    define: { 'process.env.NODE_ENV': '"production"' }, // the production JSX transform, not the test environment's jsxDEV
    esbuild: { jsx: 'automatic', jsxDev: false },
    plugins: [{
      name: 'portfolio-hub-flag-off-graph',
      enforce: 'pre',
      resolveId(spec, importer) {
        if (spec === ENTRY) return ENTRY;
        if (importer === ENTRY) return target;
        if (importer !== target) return null;
        return sw.spec.test(spec) ? flags : { id: spec, external: true };
      },
      load(id) {
        if (id === ENTRY) return entry;
        if (id === flags) return sw.off(read(sw.file));
        if (id === target) return source;
        return null;
      },
    }],
    build: {
      write: false, minify: false, sourcemap: false, modulePreload: false, copyPublicDir: false, reportCompressedSize: false, emptyOutDir: false,
      // 'strict' keeps the entry's exports, which an app build would drop; externals carry no side effects of their own.
      rollupOptions: { input: ENTRY, preserveEntrySignatures: 'strict', treeshake: { moduleSideEffects: 'no-external' }, onwarn() {} },
    },
  });
  const [chunk] = (Array.isArray(result) ? result[0] : result).output;
  return chunk.code;
}

/** `code` with `from` (which must occur once) replaced by `to`. */
function replaceOnce(code, from, to, what) {
  expect(code.split(from), `${what}: the anchor moved — ${from.slice(0, 80)}`).toHaveLength(2);
  return code.replace(from, () => to);
}

const CARD_SITE = '{COMMAND_CENTER_PORTFOLIO_HUB_ENABLED ? <HubIdeaBookEntry /> : <IdeaBookEntry />}';
const SHELL_SITE = [
  '        ? COMMAND_CENTER_PORTFOLIO_HUB_ENABLED',
  '          ? <HubBookScope key={site}><ConnectedHub site={site} hub={hub} sections={resolved} /></HubBookScope>',
  '          : <ConnectedHub key={site} site={site} hub={hub} sections={resolved} />',
].join('\n');
const SHELL_TODAY = '        ? <ConnectedHub key={site} site={site} hub={hub} sections={resolved} />';

/** The sites without the slice: each ternary replaced by its switch-off arm, as the file read before the slice. */
const activityToday = (code) => replaceOnce(code, CARD_SITE, '<IdeaBookEntry />', 'ActivitySection.jsx');
const hubToday = (code) => replaceOnce(code, SHELL_SITE, SHELL_TODAY, 'CommandCenterHub.jsx');
/** IdeaBookEntry.jsx without the slice's export (the read's re-export), cut by its parsed range. */
function entryCardToday(code) {
  const body = Parser.extend(acornJsx()).parse(code, { ecmaVersion: 'latest', sourceType: 'module' }).body;
  const cuts = body.filter((node) => node.type === 'ExportNamedDeclaration'
    && !node.declaration && !node.source && node.specifiers.some((s) => s.exported.name === 'useIdeaBook'));
  expect(cuts, 'IdeaBookEntry.jsx: the slice\'s export').toHaveLength(1);
  return cuts.sort((a, b) => b.start - a.start).reduce((text, node) => text.slice(0, node.start) + text.slice(node.end), code);
}

/**
 * The cleanup after the flip (Amendment G PH-82; its review C1): the sha-256 of IdeaBookEntry.jsx's text without the read's re-export
 * (LF). It is main's (fc71c8ab) file with only the deleted copy cut, checked when written; any byte of the module outside the re-export
 * moves it.
 */
const ENTRY_CARD_MODULE_PIN = '5540a929f3ce21f29e5ca270598af3e9e4b60cce1d3625e38b0cd61244c31830';
const ACTIVITY_USED = ['default', 'ActivityRows', 'ActivityAgeNote'];
const ENTRY_CARD_USED = ['default', 'IDEA_BOOK_SCREEN_ON'];

describe('the portfolio switch off: the slice folds away (spec §4 slice 1; review P1G-4)', () => {
  it('the switch module read here is the switch-off one, whatever the file ships', () => {
    expect(switchOff(read(FLAGS))).toMatch(/^export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = false;$/m);
    expect(switchOff('export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = true;')).toBe('export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = false;');
  });

  it.each([
    ['hub/hubBookRead.js (its context is marked pure)', CONTEXT],
    ['hub/hubLayout.js (Rollup knows Object.freeze is pure)', LAYOUT],
    ['HubBookScope.jsx (a function declaration and nothing else)', SCOPE],
  ])('%s, imported and unused: nothing', async (_what, rel) => {
    expect((await bundle(rel, [])).trim()).toBe('');
  }, 30000);

  it('sections/ActivitySection.jsx: the same code as with today\'s card site', async () => {
    const source = read(ACTIVITY);
    const [now, today] = [await bundle(ACTIVITY, ACTIVITY_USED, source), await bundle(ACTIVITY, ACTIVITY_USED, activityToday(source))];
    expect(now).toBe(today);
    expect(now).not.toMatch(/HubIdeaBookEntry|IdeaBookEntryView|HubBookReadContext|COMMAND_CENTER_PORTFOLIO_HUB_ENABLED/);
  }, 30000);

  it('CommandCenterHub.jsx: the same code as with today\'s connected arm', async () => {
    const source = read(HUB);
    const [now, today] = [await bundle(HUB, ['default'], source), await bundle(HUB, ['default'], hubToday(source))];
    expect(now).toBe(today);
    expect(now).not.toMatch(/HubBookScope|COMMAND_CENTER_PORTFOLIO_HUB_ENABLED/);
  }, 30000);

  it('PracticeField/IdeaBookEntry.jsx, as the hub takes it with the switch off: the same code as without the slice\'s export', async () => {
    const source = read(ENTRY_CARD);
    const [now, today] = [await bundle(ENTRY_CARD, ENTRY_CARD_USED, source), await bundle(ENTRY_CARD, ENTRY_CARD_USED, entryCardToday(source))];
    expect(now).toBe(today);
    expect(now).not.toMatch(/IdeaBookEntryView/);
  }, 30000);

  // The cleanup after the flip (Amendment G PH-82; the Fable cumulative review's CF-11): the card has one copy. The drawing part the hub's
  // site handed the shell's read to is deleted (inside the scope nothing draws a card: a read with a book gives the book layout, and any
  // other read has no book), and what the old layout draws is main's text, byte for byte: the default export, the card, the page's layer
  // and the focus helper, each hashed from main's own parse (fc71c8ab, LF).
  it('PracticeField/IdeaBookEntry.jsx keeps one copy of the card: no drawing part, and the card the old layout draws is main\'s text, byte for byte (PH-82)', () => {
    const code = read(ENTRY_CARD);
    const body = Parser.extend(acornJsx()).parse(code, { ecmaVersion: 'latest', sourceType: 'module' }).body;
    const names = body.flatMap((n) => {
      if (n.type === 'ExportDefaultDeclaration') return ['default'];
      if (n.type !== 'ExportNamedDeclaration') return [];
      return n.declaration ? [n.declaration.id.name] : n.specifiers.map((s) => s.exported.name);
    });
    expect(names.sort()).toEqual(['IDEA_BOOK_SCREEN_ON', 'IdeaBookCard', 'default', 'useIdeaBook']);
    const sha = (n, text = code) => createHash('sha256').update(text.slice(n.start, n.end)).digest('hex');
    const fn = (name) => body.find((n) => n.type === 'FunctionDeclaration' && n.id.name === name);
    expect([
      sha(body.find((n) => n.type === 'ExportDefaultDeclaration')),
      sha(body.find((n) => n.type === 'ExportNamedDeclaration' && n.declaration?.id?.name === 'IdeaBookCard')),
      sha(fn('IdeaBookLayer')),
      sha(fn('focusBesideCard')),
    ]).toEqual([
      '2fa24d15ac231ab78b314ac68f6c14b5828caec019092a3b34b4d622b3c14bf0',
      '341b9efd7b548ef6fad7d5c79de3f9d460a76f08038a1670630c0589d9ebeaa7',
      '6b780b8510b44cbd0cbdb68e56b071e1d1b10db682cdc54843d7aaa03c31ab73',
      'b0a4ab76acc8021f526551293cd01ad871900d20fb5a6258e5de6afbe21db83e',
    ]);
    // The whole module too, outside the read's re-export (the cleanup's review C1: the four functions alone leave the imports, FOCUSABLE
    // and any module-level statement unpinned). Its text is main's file with only the deleted copy cut — the copy's doc comment through
    // its closing brace — which was checked against main's LF text when this pin was written.
    expect(sha({ start: 0, end: entryCardToday(code).length }, entryCardToday(code))).toBe(ENTRY_CARD_MODULE_PIN);
  });

  it('the check bites: each leak it names is seen, through the same path', async () => {
    expect((await bundle(CONTEXT, [], replaceOnce(read(CONTEXT), 'HubBookReadContext = /* @__PURE__ */ createContext(null)', 'HubBookReadContext = createContext(null)', 'hubBookRead.js'))).trim(),
      'the mark off the context: the call survives').not.toBe('');
    // The round before the flip: the band's open scope lives here too (the hero's figure reads it); its mark bites the same way.
    expect((await bundle(CONTEXT, [], replaceOnce(read(CONTEXT), 'BookBandOpenContext = /* @__PURE__ */ createContext(null)', 'BookBandOpenContext = createContext(null)', 'hubBookRead.js'))).trim(),
      'the mark off the band\'s open scope: the call survives').not.toBe('');
    expect((await bundle(SCOPE, [], `${read(SCOPE)}\nconsole.info('scope');\n`)).trim(),
      'a module-level statement in the scope survives').not.toBe('');
    expect((await bundle(LAYOUT, [], `${read(LAYOUT)}\nconsole.info(hubLayoutOf());\n`)).trim(),
      'a module-level call in the decision module survives').not.toBe('');
    const activity = read(ACTIVITY);
    const unfolded = replaceOnce(activity, CARD_SITE, '{COMMAND_CENTER_PORTFOLIO_HUB_ENABLED || true ? <HubIdeaBookEntry /> : <IdeaBookEntry />}', 'ActivitySection.jsx');
    expect(await bundle(ACTIVITY, ACTIVITY_USED, unfolded),
      'a card site that does not fold differs from today\'s').not.toBe(await bundle(ACTIVITY, ACTIVITY_USED, activityToday(activity)));
    const hub = read(HUB);
    const propped = replaceOnce(hub, SHELL_SITE, SHELL_SITE.replace(': <ConnectedHub key={site} ', ': <ConnectedHub key={site} book={null} '), 'CommandCenterHub.jsx');
    expect(await bundle(HUB, ['default'], propped),
      'a new prop on today\'s shell element, even unused, differs from today\'s').not.toBe(await bundle(HUB, ['default'], hubToday(hub)));
    // The cleanup after the flip (PH-82; its review C1): with the drawing part deleted, the bundle row above can only see the read's
    // re-export, which ships nothing; a module-level statement lands on both of its sides. The card module's leak is caught by the
    // whole-module pin instead, through the same text the PH-82 row hashes.
    const card = read(ENTRY_CARD);
    const moduleSha = (text) => createHash('sha256').update(entryCardToday(text)).digest('hex');
    expect(moduleSha(card), 'the pin holds as shipped').toBe(ENTRY_CARD_MODULE_PIN);
    expect(moduleSha(`${card}\nconsole.info(useIdeaBook);\n`), 'a module-level statement in the card\'s module is seen').not.toBe(ENTRY_CARD_MODULE_PIN);
    expect(moduleSha(card.replace("const FOCUSABLE = 'button:not([disabled]), ", "const FOCUSABLE = '")), 'a changed module constant is seen').not.toBe(ENTRY_CARD_MODULE_PIN);
  }, 60000);
});

// ── Slice 3 (spec 20261126 §4 slice 3; Amendment A PH-25 to PH-28): the book layout folds away too ──────────────────────────
//
// Slice 3 reads the switch at many sites, each a literal ternary (`COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && … ? book : today`) or a
// statement guarded by it (`if (COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && …) …;`). Rather than an anchor per site, the file "without
// the switch" is made from its parse: every such ternary replaced by its switch-off arm, every such statement removed (slice 1's bare
// `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED ? a : b` too). Each file is then bundled as the switch-off graph takes it, both ways; the code
// must be the same, and the site count is pinned so the transform cannot quietly find nothing.
// What these rows prove, and what they do not (review S3G-3): every switch site folds to its off arm, and the new modules and table
// leave nothing. They do not prove the off arms are main's text, nor that an edit outside a site (a prop, a default parameter) is
// absent: that is each slice's whole-build comparison with main (the build report's §4.3), where every non-map file is byte-identical.
// Nor do they see the ORDER of the hub chunk's modules (review S4G-1): every import here is external, so a new import that pulls a
// real module earlier in the chunk (slice 4 met one: HubAgentForm.jsx imported by three of today's files) passes these rows and
// changes every hashed file of the build. Only the whole-build comparison at the pushed head sees it.

const JSX_PARSER = Parser.extend(acornJsx());
const SWITCH = 'COMMAND_CENTER_PORTFOLIO_HUB_ENABLED';
/** A test that reads the switch first: the switch itself, or `switch && …` (its leftmost operand). */
function readsSwitchFirst(test) {
  let node = test;
  while (node && node.type === 'LogicalExpression' && node.operator === '&&') node = node.left;
  return node?.type === 'Identifier' && node.name === SWITCH;
}
/** `code` without the switch: each switch ternary by its off arm, each switch-guarded statement gone. Returns the text and the count. */
function withoutSwitch(code, readsFirst = readsSwitchFirst) {
  const sites = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if ((node.type === 'ConditionalExpression' || node.type === 'IfStatement') && readsFirst(node.test)) { sites.push(node); return; }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v.type === 'string') visit(v);
    }
  };
  visit(JSX_PARSER.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }));
  const text = [...sites].sort((a, b) => b.start - a.start).reduce((out, node) => {
    const off = node.type === 'IfStatement' ? (node.alternate ? code.slice(node.alternate.start, node.alternate.end) : '') : code.slice(node.alternate.start, node.alternate.end);
    return out.slice(0, node.start) + off + out.slice(node.end);
  }, code);
  return { text, count: sites.length };
}

// Slice 2 (spec 20261126 §4 slice 2; Amendment C PH-35 to PH-41): the band is drawn from inside today's two stages, so ShadowStage.jsx
// holds the band's sites (8 in the wide stage, 7 in the phone's), HubAgentForm.jsx one (the figure's name in the band), and the hub file
// one fewer (the phone hero's "selects no area" site went with the hero's own parts; the wide one stays, review S2G-1).
// Slice 4 (spec 20261126 §4 slice 4; Amendment D PH-50 to PH-52): the hub file gains five (the band's open scope at both stages, which
// takes the phone stage's pause site inside its arm; the League door's carried intent at both shells' first tab and their render), the
// brief leaves the Overview (PhoneTabs.jsx), the three "Shadow" lines name the agent (Armory.jsx's dialog centre, DeploySection.jsx's
// title, HuddleSheet.jsx's eyebrow), and the sheet registry's three PH-52 sites (hub/useHubSheets.js: the opener, the shipped sheet's
// opener, the entry) and its close.
// Slice 5 (spec §4 slice 5, PH-16; Amendment D PH-49): the hub file one more (the header's date and market word, useShared), HubHeader.jsx
// one (the eyebrow leaves the name out), hub/useHubReaders.js three (the market state read once, handed to the games, and handed out with the
// sections), and IdeaBookScreen.jsx two more (the Desks content's head and calls, which the Setups panel turns off).
// Slices 4 and 5 merged (Amendment E PH-63): every count below is recounted from the merged source, not added: the hub file 21,
// PhoneTabs.jsx 5, IdeaBookScreen.jsx 5.
// The round before the flip (spec PH-61): the hub file one more, 22 (the phone header's short date, at its own prop).
// The cleanup after the flip (Amendment G PH-75): ShadowStage.jsx one more, 16 (the phone hero's wrapper, the agent figure's cell in the
// band's grid, so the name is placed above the figure without moving it in the tree).
// Amendment I PH-96: the hub file one more, 23 (the desktop stage's pause: in the book layout the band's figures pause behind any sheet).
const SLICE3_FILES = Object.freeze([
  // [file, the exports the switch-off graph takes from it, the switch sites it holds]
  [HUB, ['default'], 23],
  ['src/components/CommandCenter/PhoneTabs.jsx', ['PhonePanel', 'PhoneTabRow'], 5],
  ['src/components/CommandCenter/ShadowStage.jsx', ['PhoneStage', 'ShadowStage'], 16],
  ['src/components/CommandCenter/HubAgentForm.jsx', ['default', 'HubAgentFormContext'], 1],
  ['src/components/CommandCenter/Armory.jsx', ['default', 'ArmorySheetContext', 'ArmoryStageContext', 'PHONE_ARMORY', 'PHONE_ARMORY_GRID', 'PHONE_HERO', 'PhoneArmoryDetails', 'PhoneArmoryRing', 'PhoneArmoryScope', 'armoryHeroRead', 'phoneArmoryGridHeight', 'phoneArmoryLayout'], 3],
  [ACTIVITY, ACTIVITY_USED, 1],
  ['src/components/PracticeField/IdeaBookScreen.jsx', ['default'], 5],
  ['src/components/CommandCenter/sections/DeploySection.jsx', ['default', 'PhoneDeployCard'], 1],
  ['src/components/CommandCenter/HuddleSheet.jsx', ['default'], 1],
  ['src/components/CommandCenter/hub/useHubSheets.js', ['HUB_SHEETS', 'useHubSheets'], 4],
  ['src/components/CommandCenter/HubHeader.jsx', ['default'], 1],
  ['src/components/CommandCenter/hub/useHubReaders.js', ['default'], 3],
  // The pulse slice (Amendment H PH-89; the review's A6): App's two sites for the band timing page — its lazy import and its block.
  ['src/App.jsx', ['default'], 2],
]);
const SLICE3_MODULES = Object.freeze([
  'src/components/CommandCenter/BookLayout.jsx',
  'src/components/CommandCenter/sections/BookOverview.jsx',
  'src/components/CommandCenter/hub/bookTabs.js',
  'src/components/PracticeField/ideaBookPartsOptions.js',
  // Slice 2: the band's parts and its pure model.
  'src/components/CommandCenter/BookBand.jsx',
  'src/components/CommandCenter/hub/bandModel.js',
  // Slice 4: the Ideas tab and the three sheets.
  'src/components/CommandCenter/sections/BookIdeas.jsx',
  'src/components/CommandCenter/BookSheets.jsx',
  // Slice 5: the Setups panel and the header's market word (its pure mapping).
  'src/components/CommandCenter/sections/BookSetups.jsx',
  'src/components/CommandCenter/hub/bookHeader.js',
  // The pulse slice (Amendment H PH-87, PH-88; the review's A6): the pulse, drawn only by the band.
  'src/components/CommandCenter/BandPulse.jsx',
]);

describe('the portfolio switch off: slice 3\'s book layout folds away (spec §4 slice 3)', () => {
  it.each(SLICE3_FILES)('%s: the same code as the file without the switch (%j used; %i sites)', async (rel, used, sites) => {
    const source = read(rel);
    const without = withoutSwitch(source);
    expect(without.count, `${rel}: the switch sites the transform found. If you added or removed a switch site on purpose, update this count (SLICE3_FILES)`).toBe(sites);
    expect(without.text).not.toMatch(new RegExp(`\\b${SWITCH}\\s*(?:&&|\\?)`));
    const [now, today] = [await bundle(rel, used, source), await bundle(rel, used, without.text)];
    expect(now).toBe(today);
    expect(now).not.toMatch(/HubBookReadContext|IdeaBookPartsOptions|PhoneArmorySheet|BookPhoneBody|BookWideBody|BOOK_SHEETS|COMMAND_CENTER_PORTFOLIO_HUB_ENABLED|BandRest|BandLive|BandAgentText|bandRegionLabel|bandAgentFigureLabel|bandSectionStyle|bandShapeOf|BookBandOpenContext|settleLoadoutEntry|bookSheetLapsed|loadoutCarry|bookSheetOverLoadout|bandAgentName|exploreDoorOpen|BookIdeas|BookSheets|PORTFOLIO_HUB_COPY|bookMarketWordOf|BookSetups|deskHeadAndCalls/);
    // Slice 4: nothing of the book layout's own modules either (the sheet registry's helper, the band's scope).
    expect(now).not.toMatch(/\/(?:bookTabs|BookLayout|BookSheets|BookIdeas)(?:\.jsx?)?["']/);
    // Review S2G-2: nothing of the band's two modules is reached with the switch off — not one import, whatever its name — so a band
    // helper used outside a switch site (a new prop on today's element) is seen even when the site-for-site comparison cannot see it.
    expect(now).not.toMatch(/\/(?:BookBand|bandModel|BandPulse)(?:\.jsx?)?["']/);
    // The pulse slice: nothing of the pulse or of the timing page.
    expect(now).not.toMatch(/hubBandHalo|hubBandLight|data-hub-band-pulse|HubBandTiming|hubBandTiming/);
    // Slice 5: nor of the Setups panel's module or the header word's.
    expect(now).not.toMatch(/\/(?:BookSetups|bookHeader)(?:\.jsx?)?["']/);
  }, 60000);

  it.each(SLICE3_MODULES)('%s, imported and unused: nothing', async (rel) => {
    expect((await bundle(rel, [])).trim()).toBe('');
  }, 30000);

  // Review S3G-3: the copy table gained a table of its own (PORTFOLIO_HUB_COPY), outside any switch site. Taken as the switch-off
  // graph takes the module (its three other tables), it must leave nothing: the same code as the module with that declaration cut.
  it('hub/hubCopy.js, as the switch-off graph takes it: the same code as without PORTFOLIO_HUB_COPY', async () => {
    const rel = 'src/components/CommandCenter/hub/hubCopy.js';
    const used = ['HUB_COPY', 'AGENT_FORM_COPY', 'ARMORY_COPY'];
    const source = read(rel);
    const decl = JSX_PARSER.parse(source, { ecmaVersion: 'latest', sourceType: 'module' }).body
      .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.declarations?.[0]?.id?.name === 'PORTFOLIO_HUB_COPY');
    expect(decl).toHaveLength(1);
    const without = source.slice(0, decl[0].start) + source.slice(decl[0].end);
    const [now, today] = [await bundle(rel, used, source), await bundle(rel, used, without)];
    expect(now).toBe(today);
    // (Not "your research partner": today's hero says it too, HUB_COPY.shadow.role.)
    expect(now).not.toMatch(/PORTFOLIO_HUB_COPY|Needs you|deskRowLabel|in its armor|short-term slot|Your archetype/);
  }, 30000);

  // Slice 4 (Amendment D PH-51): the hub's flag module gained the Explore door's switch (exploreDoorOpen) and its import, read only in
  // the book layout. Taken as the switch-off graph takes the module, it must leave nothing: the same code as the module without them.
  it('hub/hubFlags.js, as the switch-off graph takes it: the same code as without exploreDoorOpen and its import', async () => {
    const rel = 'src/components/CommandCenter/hub/hubFlags.js';
    const used = ['hubFlags', 'sharedResearchMode', 'scoutingBoardOn', 'PHONE_SHADOW', 'AGENT_FORM_PHONE'];
    const source = read(rel);
    const body = JSX_PARSER.parse(source, { ecmaVersion: 'latest', sourceType: 'module' }).body;
    const cuts = body.filter((node) => (node.type === 'ExportNamedDeclaration' && node.declaration?.id?.name === 'exploreDoorOpen')
      || (node.type === 'ImportDeclaration' && /exploreFlags/.test(node.source.value)));
    expect(cuts).toHaveLength(2);
    const without = cuts.sort((a, b) => b.start - a.start).reduce((text, node) => text.slice(0, node.start) + text.slice(node.end), source);
    const [now, today] = [await bundle(rel, used, source), await bundle(rel, used, without)];
    expect(now).toBe(today);
    expect(now).not.toMatch(/exploreMode|exploreFlags|exploreDoorOpen/);
  }, 30000);

  it('the transform and the check bite: a site that does not fold, an unmarked context and a module-level table each differ or survive', async () => {
    // The transform sees a planted site, and turns it to its off arm.
    expect(withoutSwitch(`const a = ${SWITCH} && x ? 1 : 2; if (${SWITCH} && y) z();`)).toEqual({ text: 'const a = 2; ', count: 2 });
    // A book read that does not fold (`||` keeps the context read alive) ships with the switch off.
    const phone = read('src/components/CommandCenter/PhoneTabs.jsx');
    const unfolded = phone.replace(`${SWITCH} && use(HubBookReadContext)`, `${SWITCH} || use(HubBookReadContext)`);
    expect(unfolded).not.toBe(phone);
    expect(await bundle('src/components/CommandCenter/PhoneTabs.jsx', ['PhonePanel', 'PhoneTabRow'], unfolded),
      'a site that does not fold differs from the file without the switch').not.toBe(await bundle('src/components/CommandCenter/PhoneTabs.jsx', ['PhonePanel', 'PhoneTabRow'], withoutSwitch(phone).text));
    const options = 'src/components/PracticeField/ideaBookPartsOptions.js';
    expect((await bundle(options, [], replaceOnce(read(options), '/* @__PURE__ */ createContext(null)', 'createContext(null)', 'ideaBookPartsOptions.js'))).trim(),
      'the mark off the parts\' options context: the call survives').not.toBe('');
    const layoutFile = 'src/components/CommandCenter/BookLayout.jsx';
    expect((await bundle(layoutFile, [], `${read(layoutFile)}\nconst LEAK = Object.freeze({ bar: C.ink, list: [C.teal] });\nconsole.info(LEAK);\n`)).trim(),
      'a module-level statement in the book layout survives').not.toBe('');
  }, 90000);
});

// ── Slice 5 (spec 20261126 PH-16; Amendment D PH-49): the header's market state is the hub's one read at render ─────────────────────────
//
// The header's word comes from the market state the readers already read for the games (hub/useHubReaders.js getMarketState()), never a
// read of its own: with the switch on that one call serves both, and with it off the file reads as before. Counted on the parse, as the
// code runs either way (each switch site taken by its on arm, or by its off arm), so a second read written into either arm is seen.

/** `code` with the switch on: each switch ternary by its on arm, each switch-guarded statement by its body. */
function withSwitch(code) {
  const sites = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if ((node.type === 'ConditionalExpression' || node.type === 'IfStatement') && readsSwitchFirst(node.test)) { sites.push(node); return; }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v.type === 'string') visit(v);
    }
  };
  visit(JSX_PARSER.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }));
  return [...sites].sort((a, b) => b.start - a.start).reduce((out, node) => out.slice(0, node.start) + code.slice(node.consequent.start, node.consequent.end) + out.slice(node.end), code);
}
/** The calls of `name` in `code`, from its parse. */
function callsOf(code, name) {
  let n = 0;
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === name) n += 1;
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v.type === 'string') visit(v);
    }
  };
  visit(JSX_PARSER.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }));
  return n;
}

describe('the portfolio switch: the header\'s market state is the readers\' one read (slice 5, PH-49)', () => {
  const READERS = 'src/components/CommandCenter/hub/useHubReaders.js';
  it('hub/useHubReaders.js reads the market state once with the switch on and once with it off, as it did before this slice', () => {
    const source = read(READERS);
    expect(callsOf(withSwitch(source), 'getMarketState')).toBe(1);
    expect(callsOf(withoutSwitch(source).text, 'getMarketState')).toBe(1);
    // The one read is handed out with the sections only with the switch on.
    expect(withSwitch(source)).toMatch(/brief: brief\.brief, market \}/);
    expect(withoutSwitch(source).text).not.toMatch(/\bmarket \}/);
  });

  // Review S5G-3: the off arm of the readers' `sections` is main's object, key for key, so no key (a `market: null`, a reorder) is reachable
  // with the switch off; the on arm is the same object and the market.
  /** The keys of the `sections` object the readers return, from the parse of `code` (whose switch sites are already folded one way). */
  function sectionsKeysOf(code) {
    const found = [];
    const visit = (node) => {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'Property' && !node.computed && node.key?.name === 'sections' && node.value?.type === 'ObjectExpression') {
        found.push(node.value.properties.map((p) => (p.type === 'Property' ? p.key.name : '...')));
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'start' || k === 'end') continue;
        if (Array.isArray(v)) v.forEach(visit);
        else if (v && typeof v.type === 'string') visit(v);
      }
    };
    visit(JSX_PARSER.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }));
    expect(found, 'one `sections` object').toHaveLength(1);
    return found[0];
  }
  it('the readers\' sections: with the switch off exactly main\'s five keys, in order; with it on the same five and the market (review S5G-3)', () => {
    const source = read(READERS);
    const MAIN = ['games', 'deploy', 'activityInputs', 'nextAction', 'brief'];
    expect(sectionsKeysOf(withoutSwitch(source).text)).toEqual(MAIN);
    expect(sectionsKeysOf(withSwitch(source))).toEqual([...MAIN, 'market']);
    // The row bites: a key planted in the off arm is seen.
    const planted = source.replace(': { games, deploy, activityInputs, nextAction, brief: brief.brief },', ': { market, games, deploy, activityInputs, nextAction, brief: brief.brief },');
    expect(planted).not.toBe(source);
    expect(sectionsKeysOf(withoutSwitch(planted).text)).not.toEqual(MAIN);
  });

  it('no other hub file reads the market state: the header takes the readers\' value', () => {
    const files = ['src/components/CommandCenter/CommandCenterHub.jsx', 'src/components/CommandCenter/HubHeader.jsx', 'src/components/CommandCenter/hub/bookHeader.js', 'src/components/CommandCenter/sections/BookSetups.jsx'];
    for (const rel of files) expect(callsOf(withSwitch(read(rel)), 'getMarketState'), rel).toBe(0);
  });

  it('the count bites: a second read in the switch\'s on arm is two', () => {
    const source = read(READERS);
    const planted = source.replace('marketState: COMMAND_CENTER_PORTFOLIO_HUB_ENABLED ? market.read : getMarketState()', 'marketState: COMMAND_CENTER_PORTFOLIO_HUB_ENABLED ? getMarketState() : getMarketState()');
    expect(planted).not.toBe(source);
    expect(callsOf(withSwitch(planted), 'getMarketState')).toBe(2);
  });
});

// ── The Plans tab, session 1 (the go of 22 Dec 2026, ruling 9): the form switch's sites fold away too ─────────────────────────────────
//
// SHARED_RESEARCH_FORM_MODE is a mode, read at every site as the literal `SHARED_RESEARCH_FORM_MODE === 'allowlist'`. The same two checks as
// above, for that switch: each file with its sites is the same code as the file with each site turned to its off arm, and each new module,
// imported and unused, leaves nothing. As above, they do not see the order of the hub chunk's modules: the whole-build comparison does.
const FORM_FLAGS = 'src/config/sharedResearchFlags.js';
const formAt = (mode) => (code) => replaceOnce(code, code.match(/^export const SHARED_RESEARCH_FORM_MODE = '[a-z]+';$/m)?.[0] ?? '(no form switch)', `export const SHARED_RESEARCH_FORM_MODE = '${mode}';`, 'sharedResearchFlags.js');
const FORM_SWITCH = { file: FORM_FLAGS, spec: /(^|\/)sharedResearchFlags(\.js)?$/, off: formAt('off') };
const FORM_SWITCH_ON = { ...FORM_SWITCH, off: formAt('allowlist') };
/** A test whose leftmost operand is `SHARED_RESEARCH_FORM_MODE === 'allowlist'`. */
function readsFormFirst(test) {
  let node = test;
  while (node && node.type === 'LogicalExpression' && node.operator === '&&') node = node.left;
  return node?.type === 'BinaryExpression' && node.operator === '===' && node.left.type === 'Identifier' && node.left.name === 'SHARED_RESEARCH_FORM_MODE' && node.right.value === 'allowlist';
}
/** `code` without the form switch, an off arm's own sites included (the panel's fork holds one). */
function withoutForm(code) {
  let out = { text: code, count: 0 };
  for (let next = withoutSwitch(code, readsFormFirst); next.count > 0; next = withoutSwitch(next.text, readsFormFirst)) out = { text: next.text, count: out.count + next.count };
  return out;
}
const PLANS_NAMES = /SHARED_RESEARCH_FORM_MODE|HubPlansContext|HubPlansScope|PLANS_HUB_COPY|PilotBand|PilotSections|PilotAgentSheet|PlansPanel|PlansCount|SectionName|FollowingLine|OverviewFollowed|BookFinding|UpdatesPlace|useHubPlans|plansSheetLapsed|pilotGridStyle|oneTapIntoPlans|CONNECTIONS_|hasConnections|ConnectionsPanel|bringOpenTab|\/(?:oneTap|connectionsFlags|slidingRow|ConnectionsTab|plansTabs|pilotBand|hubState|PlansTab|NoticeSheet|planRunModel|planBoardModel|useRunTicks|DirectionBox|RunPanel|PlanBoard|PlanPage|PlanParts|hubPlansRun|planChartModel|planPlayModel|usePlanPlay|PlanChart|PlanPlayer|PlanSideCards|followedIdea|monitorCopy|monitorModel|monitorCalendarModel|monitorDigModel|monitorDrawings|monitorNotesModel|monitorPictures|ideaPictures|replayModel|replayDrawings|MonitorCalendar|MonitorDig|MonitorNotes|MonitorParts|MonitorPicture|MonitorPlan|MonitorReplay|Monitoring|MonitoringSection|FollowedRows|FollowedShort)(?:\.jsx?)?["']/;
const FORM_FILES = Object.freeze([
  // [file, the exports the switch-off graph takes from it, the form switch's sites it holds]
  [SCOPE, ['default'], 1],
  // Monitoring's guard against a double tap (the plan thread's page of Jan 1, 2027): four more, the click and the press going down at both sites.
  [HUB, ['default'], 6],
  // The Connections tab (the plan thread's page of Dec 30, 2026): five more, its panel and what makes a double tap one at both sites, and the row that slides.
  ['src/components/CommandCenter/BookLayout.jsx', ['BookPhoneBody', 'BookWidePanel', 'DEPLOY_LOADOUT_OPENER', 'bookSheetLapsed', 'bookWideGrid', 'settleLoadoutEntry'], 32],
  // Monitoring as its own section (the go of Dec 28, 2026): the agent sheet's door, which says Plans for a player with the five.
  ['src/components/CommandCenter/BookSheets.jsx', ['BookAgentSheet', 'BookArchetypeSheet', 'BookResultSheet'], 3],
  ['src/components/CommandCenter/ShadowStage.jsx', ['PhoneStage', 'ShadowStage'], 8],
  // Monitoring in tabs (the goes of Dec 27 and 28, 2026): the plans followed, on the book layout's Overview, and its desk rows' words.
  ['src/components/CommandCenter/sections/BookOverview.jsx', ['default'], 2],
]);
const FORM_MODULES = Object.freeze(['HubPlansScope.jsx', 'NoticeSheet.jsx', 'PilotBand.jsx', 'hub/hubState.js', 'hub/pilotBand.js', 'hub/plansTabs.js', 'sections/PilotSections.jsx', 'sections/PlansTab.jsx',
  // Session 2 (the go of 23 Dec 2026): the box, the run, the board and a plan's page.
  'hub/planRunModel.js', 'hub/planBoardModel.js', 'hub/useRunTicks.js', 'sections/DirectionBox.jsx', 'sections/PlanBoard.jsx', 'sections/PlanPage.jsx', 'sections/PlanParts.jsx', 'sections/RunPanel.jsx',
  // The plan page, session 1 (the go of 23 Dec 2026): the chart, its play and the side cards.
  'hub/planChartModel.js', 'hub/planPlayModel.js', 'hub/usePlanPlay.js', 'sections/PlanChart.jsx', 'sections/PlanPlayer.jsx', 'sections/PlanSideCards.jsx',
  // Monitoring in tabs (the go of Dec 27, 2026): the plans followed, and what opens under one.
  'hub/followedIdea.js', 'hub/monitorCalendarModel.js', 'hub/monitorCopy.js', 'hub/monitorDigModel.js', 'hub/monitorDrawings.js', 'hub/monitorModel.js', 'hub/monitorNotesModel.js', 'hub/monitorPictures.js', 'hub/replayDrawings.js', 'hub/replayModel.js',
  'sections/FollowedRows.jsx', 'sections/MonitorCalendar.jsx', 'sections/MonitorDig.jsx', 'sections/MonitorNotes.jsx', 'sections/MonitorParts.jsx', 'sections/MonitorPicture.jsx', 'sections/MonitorPlan.jsx', 'sections/MonitorReplay.jsx', 'sections/Monitoring.jsx',
  // Monitoring as its own section (the go of Dec 28, 2026): the section, and the short rows that lead to it.
  'sections/FollowedShort.jsx', 'sections/MonitoringSection.jsx',
  // A double tap is one tap (the plan thread's page of Jan 1, 2027): the rule, for Monitoring and for Connections.
  'hub/oneTap.js']
  .map((name) => `src/components/CommandCenter/${name}`).concat(['src/data/ideaPictures.js', 'src/hooks/hubPlansRun.js', 'src/hooks/useHubPlans.js', 'src/services/directionPlansService.js']));

describe('the form switch off: the Plans tab folds away (the Plans tab, session 1)', () => {
  it.each(FORM_FILES)('%s: the same code as the file without the switch (%j used; %i sites)', async (rel, used, sites) => {
    const source = read(rel);
    const without = withoutForm(source);
    expect(without.count, `${rel}: the form switch's sites. If you added or removed one on purpose, update this count (FORM_FILES)`).toBe(sites);
    expect(without.text).not.toMatch(/\bSHARED_RESEARCH_FORM_MODE\s*===/);
    const [now, today] = [await bundle(rel, used, source, FORM_SWITCH), await bundle(rel, used, without.text, FORM_SWITCH)];
    expect(now).toBe(today);
    expect(now).not.toMatch(PLANS_NAMES);
    // The control: with the switch on, the same file does reach the tab.
    expect(await bundle(rel, used, source, FORM_SWITCH_ON)).toMatch(PLANS_NAMES);
  }, 60000);

  it.each(FORM_MODULES)('%s, imported and unused: nothing', async (rel) => {
    expect((await bundle(rel, [], read(rel), FORM_SWITCH)).trim()).toBe('');
  }, 30000);

  it('hub/hubCopy.js, as the switch-off graph takes it: the same code as without PLANS_HUB_COPY', async () => {
    const rel = 'src/components/CommandCenter/hub/hubCopy.js';
    const used = ['HUB_COPY', 'AGENT_FORM_COPY', 'ARMORY_COPY', 'PORTFOLIO_HUB_COPY'];
    const source = read(rel);
    const decl = JSX_PARSER.parse(source, { ecmaVersion: 'latest', sourceType: 'module' }).body
      .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.declarations?.[0]?.id?.name === 'PLANS_HUB_COPY');
    expect(decl).toHaveLength(1);
    expect(await bundle(rel, used, source)).toBe(await bundle(rel, used, source.slice(0, decl[0].start) + source.slice(decl[0].end)));
  }, 30000);

  it('the check bites: a site that does not fold differs, and a top-level read of the colours survives', async () => {
    const scope = read(SCOPE);
    const unfolded = replaceOnce(scope, "return SHARED_RESEARCH_FORM_MODE === 'allowlist' ? (", "return SHARED_RESEARCH_FORM_MODE === 'allowlist' || read ? (", 'HubBookScope.jsx');
    expect(await bundle(SCOPE, ['default'], unfolded, FORM_SWITCH)).toMatch(PLANS_NAMES);
    // The one leak session 1's first build had: a style constant beside the panels.
    const panels = 'src/components/CommandCenter/sections/PilotSections.jsx';
    expect((await bundle(panels, [], `${read(panels)}\nconst LINE = { color: C.ink2 };\n`, FORM_SWITCH)).trim()).not.toBe('');
  }, 60000);
});

// ── The onboarding guide (the go of Dec 24, 2026): its own switch's sites, all on the Plans tab, fold away too ────────────────────────
//
// ONBOARDING_GUIDE_ENABLED is read at every site as that one name. The same two checks again: each file with its sites is the same code as
// the file with each site turned to its off arm, and each of the guide's modules, imported and unused, leaves nothing: not a word of its copy.
const GUIDE_FLAGS = 'src/config/onboardingGuideFlags.js';
const guideAt = (on) => (code) => replaceOnce(code, code.match(/^export const ONBOARDING_GUIDE_ENABLED = (?:true|false);$/m)?.[0] ?? '(no guide switch)', `export const ONBOARDING_GUIDE_ENABLED = ${on};`, 'onboardingGuideFlags.js');
const GUIDE_SWITCH = { file: GUIDE_FLAGS, spec: /(^|\/)onboardingGuideFlags(\.js)?$/, off: guideAt(false) };
const GUIDE_SWITCH_ON = { ...GUIDE_SWITCH, off: guideAt(true) };
/** A test whose leftmost operand is the guide's switch. */
function readsGuideFirst(test) {
  let node = test;
  while (node && node.type === 'LogicalExpression' && node.operator === '&&') node = node.left;
  return node?.type === 'Identifier' && node.name === 'ONBOARDING_GUIDE_ENABLED';
}
const GUIDE_NAMES = /ONBOARDING_GUIDE_ENABLED|GuideScope|GuidedWork|GuidedNotice|GuidedPage|GuideEnd|endInView|Pointed|PatternLine|PlayerOpen|chartDay|useGuide|leagueHidden|tookThought|fromOf|\bfrom:|\/(?:guide\w*|useGuideMarks|Guide\w+)(?:\.jsx?)?["']/;
const GUIDE_SITES = Object.freeze([
  // [file, the exports the tab takes from it, the guide's sites it holds]
  ['src/components/CommandCenter/HubPlansScope.jsx', ['default'], 1],
  ['src/components/CommandCenter/PerGameLoadoutScope.jsx', ['default'], 1],
  ['src/components/CommandCenter/sections/PlansTab.jsx', ['default', 'SectionName'], 5],
  ['src/components/CommandCenter/sections/MonitoringSection.jsx', ['default'], 2],
  ['src/components/CommandCenter/sections/DirectionBox.jsx', ['default'], 2],
  ['src/components/CommandCenter/sections/PlanPage.jsx', ['default'], 3],
  ['src/components/CommandCenter/sections/PlanPlayer.jsx', ['default', 'PlanTechnical'], 3],
  ['src/components/CommandCenter/sections/PlanChart.jsx', ['default', 'AverageNames', 'BesideFund', 'LevelsChart'], 2],
  ['src/hooks/useHubPlans.js', ['default', 'PLANS_REFOCUS_QUIET_MS', 'forgetHubPlansForTests'], 2],
]);
const GUIDE_MODULES = Object.freeze(['GuideScope.jsx', 'hub/guideContext.js', 'hub/guideCopy.js', 'hub/guideExamples.js', 'hub/guideModel.js', 'hub/useGuideMarks.js', 'sections/GuidedMonitoring.jsx', 'sections/GuidedPage.jsx', 'sections/GuidedWork.jsx', 'sections/GuideExample.jsx', 'sections/GuideFollowed.jsx', 'sections/GuideMeet.jsx', 'sections/GuideParts.jsx', 'sections/GuidePlanSheet.jsx', 'sections/GuidePoints.jsx', 'sections/GuideThought.jsx']
  .map((name) => `src/components/CommandCenter/${name}`));

describe('the guide\'s switch off: the onboarding guide folds away', () => {
  it.each(GUIDE_SITES)('%s: the same code as the file without the switch (%j used; %i sites)', async (rel, used, sites) => {
    const source = read(rel);
    const without = withoutSwitch(source, readsGuideFirst);
    expect(without.count, `${rel}: the guide's sites. If you added or removed one on purpose, update this count (GUIDE_SITES)`).toBe(sites);
    expect(without.text.match(/\bONBOARDING_GUIDE_ENABLED\b/g), 'only the import still names it').toHaveLength(1);
    const [now, today] = [await bundle(rel, used, source, GUIDE_SWITCH), await bundle(rel, used, without.text, GUIDE_SWITCH)];
    expect(now).toBe(today);
    expect(now).not.toMatch(GUIDE_NAMES);
    // The control: with the switch on, the same file does reach the guide.
    expect(await bundle(rel, used, source, GUIDE_SWITCH_ON)).toMatch(GUIDE_NAMES);
  }, 60000);

  it.each(GUIDE_MODULES)('%s, imported and unused: nothing', async (rel) => {
    expect((await bundle(rel, [], read(rel), GUIDE_SWITCH)).trim()).toBe('');
  }, 30000);

  // The two lists above are held against the disk: a file that reads the switch, or takes something from the guide, is on one of them.
  it('every file of the app that reads the guide\'s switch or imports one of its modules is on one of the two lists', () => {
    const named = (list) => list.map((rel) => rel.split('/').pop().replace(/\.jsx?$/, ''));
    const reaches = new RegExp(`(?:from|import)\\s*\\(?\\s*['"][^'"]*/(?:onboardingGuideFlags|${named(GUIDE_MODULES).join('|')})(?:\\.jsx?)?['"]`);
    const files = readdirSync(path.join(REPO, 'src'), { recursive: true }).map((name) => `src/${name.split(path.sep).join('/')}`)
      .filter((rel) => /\.(?:jsx?|tsx?)$/.test(rel) && !/\.test\.|\/__(?:tests|fixtures|testsupport)__\//.test(rel));
    expect(files.length).toBeGreaterThan(500);
    const found = files.filter((rel) => reaches.test(read(rel)));
    const listed = [...GUIDE_SITES.map(([rel]) => rel), ...GUIDE_MODULES];
    expect(found.filter((rel) => !listed.includes(rel))).toEqual([]);
    // It finds them: each site is found, by the switch's module or by one of the guide's.
    expect(GUIDE_SITES.map(([rel]) => rel).filter((rel) => !found.includes(rel))).toEqual([]);
  });

  // Tailwind reads the text of every file for its own class names, whatever the switch says. The at-rule the guide's screens are laid out by is one of
  // them: written in one piece, the app's stylesheet has a rule more with the switch off too (GuideParts.jsx CONTAINER). The whole build's stylesheet is
  // compared once, in the build report.
  it('no file of the guide names that at-rule in one piece, so the stylesheet is the same too', () => {
    const word = new RegExp(`@${'container'}\\b`);
    expect(GUIDE_MODULES.filter((rel) => word.test(read(rel)))).toEqual([]);
    expect(read('src/components/CommandCenter/sections/GuideParts.jsx')).toContain("export const CONTAINER = `@${'container'}`;");
  });

  it('the check bites: a site that does not fold differs, and a top-level read of the copy table survives', async () => {
    const tab = 'src/components/CommandCenter/sections/PlansTab.jsx';
    const unfolded = replaceOnce(read(tab), '{ONBOARDING_GUIDE_ENABLED ? <GuidedWork ', '{ONBOARDING_GUIDE_ENABLED || held ? <GuidedWork ', 'PlansTab.jsx');
    expect(await bundle(tab, ['default'], unfolded, GUIDE_SWITCH)).toMatch(GUIDE_NAMES);
    const parts = 'src/components/CommandCenter/sections/GuideParts.jsx';
    expect((await bundle(parts, [], `${read(parts)}\nconst PARTS = GUIDE.strip.parts;\n`, GUIDE_SWITCH)).trim()).not.toBe('');
  }, 60000);
});

// ── Connections (the plan thread's page of Dec 30, 2026, section 5): its switch's sites fold away, and nothing of the tab is in the build ──────
//
// CONNECTIONS_MODE is one of three words, read at every site as the literal `CONNECTIONS_MODE !== 'off'`, alone or beside the form switch's. 'off' is the
// way back, so three things hold it: each file with its sites is the same code as the file with each site turned to its off arm; each new module,
// imported and unused, leaves nothing; and the hub's panels, built with everything of the app's under them, hold no word, place, picture or part of the
// tab. The form switch is read as it ships: without the Plans tab there is no Connections at all, which the rows above hold.
const CONNECTIONS_FLAGS = 'src/config/connectionsFlags.js';
const connectionsAt = (mode) => (code) => replaceOnce(code, code.match(/^export const CONNECTIONS_MODE = '[a-z]+';$/m)?.[0] ?? '(no Connections switch)', `export const CONNECTIONS_MODE = '${mode}';`, 'connectionsFlags.js');
const CONNECTIONS_SWITCH = { file: CONNECTIONS_FLAGS, spec: /(^|\/)connectionsFlags(\.js)?$/, off: connectionsAt('off') };
const CONNECTIONS_SWITCH_ON = { ...CONNECTIONS_SWITCH, off: connectionsAt('listed') };
/** A test that holds `CONNECTIONS_MODE !== 'off'` among its operands: one of them false, and the whole of it is. */
function readsConnections(test) {
  const isIt = (node) => node?.type === 'BinaryExpression' && node.operator === '!==' && node.left.type === 'Identifier' && node.left.name === 'CONNECTIONS_MODE' && node.right.value === 'off';
  let node = test;
  while (node?.type === 'LogicalExpression' && node.operator === '&&') {
    if (isIt(node.right)) return true;
    node = node.left;
  }
  return isIt(node);
}
const withForm = (code) => code.replaceAll("SHARED_RESEARCH_FORM_MODE === 'allowlist'", 'true');
const CONNECTIONS_NAMES = /CONNECTIONS_|hasConnections|ConnectionsPanel|oneTap|bringOpenTab|sliding(?:Row|Tab)Style|PLACE_PICTURES|\/(?:[cC]onnections\w*|loadConnections|slidingRow|PlacePicture)(?:\.jsx?)?["']/;
const CONNECTIONS_SITES = Object.freeze([
  // [file, the exports the switch-off graph takes from it, the sites it holds]
  ['src/components/CommandCenter/BookLayout.jsx', ['BookPhoneBody', 'BookWidePanel', 'DEPLOY_LOADOUT_OPENER', 'bookSheetLapsed', 'bookWideGrid', 'settleLoadoutEntry'], 6],
  ['src/components/CommandCenter/hub/plansTabs.js', ['MONITORING_TAB', 'NOTICE_STATES', 'PLANS_SHEETS', 'PLANS_TAB', 'PLANS_TAB_ORDER', 'STRIP_STAYS', 'followedRowsOf', 'hubTabOrderOf', 'isPlansSection', 'noticeStateOf', 'openingTabOf', 'plansAnyYet', 'plansCountOf', 'plansLoaded', 'plansNoneYet', 'plansSheetLapsed', 'shownTabOf', 'stripAsideCss'], 2],
  ['src/components/CommandCenter/sections/PlansTab.jsx', ['default', 'SectionName'], 2],
]);
const CONNECTIONS_MODULES = Object.freeze(['hub/connectionsCopy.js', 'hub/connectionsModel.js', 'hub/connectionsSlots.js', 'hub/loadConnections.js', 'hub/slidingRow.js',
  'sections/Connections.jsx', 'sections/ConnectionsBox.jsx', 'sections/ConnectionsMap.jsx', 'sections/ConnectionsTab.jsx', 'sections/ConnectionsView.jsx', 'sections/PlacePicture.jsx']
  .map((name) => `src/components/CommandCenter/${name}`));

/** A module bundled with everything of the app's under it, each part that loads later too: only the packages stay outside. `mode` is the switch's. */
async function wholeOf(rel, used, mode) {
  const result = await build({
    configFile: false, envFile: false, publicDir: false, logLevel: 'silent', root: REPO, css: { postcss: {} },
    define: { 'process.env.NODE_ENV': '"production"' }, esbuild: { jsx: 'automatic', jsxDev: false },
    plugins: [{
      name: 'connections-off-graph',
      enforce: 'pre',
      resolveId: (spec) => (spec === ENTRY ? ENTRY : /^(?:\.|\/|[A-Za-z]:)/.test(spec) ? null : { id: spec, external: true }),
      load: (id) => (id === ENTRY ? `export { ${used.join(', ')} } from ${JSON.stringify(idOf(rel))};` : id === idOf(CONNECTIONS_FLAGS) ? connectionsAt(mode)(read(CONNECTIONS_FLAGS)) : null),
    }],
    build: {
      write: false, minify: false, sourcemap: false, modulePreload: false, copyPublicDir: false, reportCompressedSize: false, emptyOutDir: false,
      rollupOptions: { input: ENTRY, preserveEntrySignatures: 'strict', treeshake: { moduleSideEffects: 'no-external' }, onwarn() {} },
    },
  });
  return (Array.isArray(result) ? result[0] : result).output.filter((part) => part.type === 'chunk');
}

describe('Connections\' switch off: the tab folds away, its words, its data and its pictures with it', () => {
  it.each(CONNECTIONS_SITES)('%s: the same code as the file without the switch (%j used; %i sites)', async (rel, used, sites) => {
    const source = withForm(read(rel));
    const without = withoutSwitch(source, readsConnections);
    expect(without.count, `${rel}: the Connections switch's sites. If you added or removed one on purpose, update this count (CONNECTIONS_SITES)`).toBe(sites);
    const [now, today] = [await bundle(rel, used, source, CONNECTIONS_SWITCH), await bundle(rel, used, without.text, CONNECTIONS_SWITCH)];
    expect(now).toBe(today);
    expect(now).not.toMatch(CONNECTIONS_NAMES);
    // The control: with the switch on, the same file does reach the tab.
    expect(await bundle(rel, used, source, CONNECTIONS_SWITCH_ON)).toMatch(CONNECTIONS_NAMES);
  }, 60000);

  it.each(CONNECTIONS_MODULES)('%s, imported and unused: nothing', async (rel) => {
    expect((await bundle(rel, [], read(rel), CONNECTIONS_SWITCH)).trim()).toBe('');
  }, 30000);

  it.each([
    ['src/components/CommandCenter/hub/hubCopy.js', ['HUB_COPY', 'AGENT_FORM_COPY', 'ARMORY_COPY', 'PORTFOLIO_HUB_COPY', 'PLANS_HUB_COPY'], 'CONNECTIONS_TAB_NAME'],
    ['src/data/ideaPictures.js', ['IDEA_PICTURES'], 'PLACE_PICTURES'],
  ])('%s, as the switch-off graph takes it (%j): the same code as without %s', async (rel, used, mine) => {
    const source = read(rel);
    const decl = JSX_PARSER.parse(source, { ecmaVersion: 'latest', sourceType: 'module' }).body
      .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.declarations?.[0]?.id?.name === mine);
    expect(decl).toHaveLength(1);
    expect(await bundle(rel, used, source, CONNECTIONS_SWITCH)).toBe(await bundle(rel, used, source.slice(0, decl[0].start) + source.slice(decl[0].end), CONNECTIONS_SWITCH));
  }, 30000);

  it('every file of the app that reads the switch or imports one of its modules is on one of the two lists', () => {
    const named = CONNECTIONS_MODULES.map((rel) => rel.split('/').pop().replace(/\.jsx?$/, ''));
    const reaches = new RegExp(`(?:from|import)\\s*\\(?\\s*['"][^'"]*/(?:connectionsFlags|${named.join('|')})(?:\\.jsx?)?['"]`);
    const files = readdirSync(path.join(REPO, 'src'), { recursive: true }).map((name) => `src/${name.split(path.sep).join('/')}`)
      .filter((rel) => /\.(?:jsx?|tsx?)$/.test(rel) && !/\.test\.|\/__(?:tests|fixtures|testsupport)__\//.test(rel));
    expect(files.length).toBeGreaterThan(500);
    const found = files.filter((rel) => reaches.test(read(rel)));
    expect(found.filter((rel) => ![...CONNECTIONS_SITES.map(([site]) => site), ...CONNECTIONS_MODULES].includes(rel))).toEqual([]);
    expect(CONNECTIONS_SITES.map(([rel]) => rel).filter((rel) => !found.includes(rel))).toEqual([]);
  });

  it('the hub\'s panels with everything under them: no word of the tab, none of its places, none of the eight pictures and no part that loads later; at \'listed\' all of it is there', async () => {
    const [rel, used] = CONNECTIONS_SITES[0];
    // Its sentences: "seen" alone is a word of the code too.
    const words = (value) => (typeof value === 'string' ? [value] : typeof value === 'function' ? [] : Object.values(value).flatMap(words));
    const signs = [
      ...words(CONNECTIONS_COPY).filter((line) => line.includes(' ')),
      ...CONNECTIONS_PLACES.map((place) => place.direction),
      // The five colors that only the eight pictures have, and what the parts are found by.
      '#1f5b4c', '#2b7a66', '#12201f', '#bfe6ff', '#c56f3a', 'data-hub-connections', 'data-hub-place-picture',
    ];
    expect(signs.length).toBeGreaterThan(40);
    const [off, on] = [await wholeOf(rel, used, 'off'), await wholeOf(rel, used, 'listed')];
    const textOf = (chunks) => chunks.map((chunk) => chunk.code).join('\n');
    expect(signs.filter((sign) => textOf(off).includes(sign))).toEqual([]);
    expect(signs.filter((sign) => !textOf(on).includes(sign))).toEqual([]);
    const modulesOf = (chunks) => chunks.flatMap((chunk) => Object.entries(chunk.modules).filter(([, module]) => module.renderedLength > 0).map(([id]) => id.replaceAll('\\', '/').slice(idOf('').length + 1)));
    const isOfTheTab = (module) => CONNECTIONS_MODULES.includes(module) || /connections/i.test(module);
    expect(modulesOf(off).filter(isOfTheTab)).toEqual([]);
    expect(CONNECTIONS_MODULES.filter((module) => !modulesOf(on).includes(module))).toEqual([]);
    expect(on.length - off.length).toBe(1);
  }, 120000);

  it('the check bites: a site that does not fold differs, and a top-level read of the words survives', async () => {
    const [rel, used] = CONNECTIONS_SITES[0];
    const unfolded = replaceOnce(withForm(read(rel)), "const slides = true && CONNECTIONS_MODE !== 'off' ? ", "const slides = plans || CONNECTIONS_MODE !== 'off' ? ", 'BookLayout.jsx');
    expect(await bundle(rel, used, unfolded, CONNECTIONS_SWITCH)).toMatch(CONNECTIONS_NAMES);
    const box = 'src/components/CommandCenter/sections/ConnectionsBox.jsx';
    expect((await bundle(box, [], `${read(box)}\nconst LINES = COPY.box;\n`, CONNECTIONS_SWITCH)).trim()).not.toBe('');
  }, 60000);
});

// ── the stylesheet ──────────────────────────────────────────────────────────
//
// Tailwind reads the text of every file for its own class names, comments too, whatever a switch says. One such word in a file that is drawn only with
// a switch on, be it a style's value or a word of a sentence, and the app's stylesheet has a rule more with each off. So the sheet is made the way the
// build makes it (postcss.config.js), once from the files of the three lists above alone and once from every other file: what the first has, the second
// has too. The tests' own words are left out of it, or one that stands in a test too would hide it. The exams' folder is left out as well: it has no
// screen. The whole build's stylesheet is compared with main's once, in the build report.

describe('the three switches off: no file of the Plans tab, of the guide or of Connections adds a rule to the stylesheet', () => {
  const FILES = [...FORM_MODULES, ...GUIDE_MODULES, ...CONNECTIONS_MODULES];
  const LEFT_OUT = ['src/**/*.test.*', 'src/**/__fixtures__/**', 'src/**/__tests__/**', 'src/**/__testsupport__/**', 'scripts/experiments/**'];
  const INDEX = read('src/index.css');
  let sheets = 0;
  /** The lines of the stylesheet that `css` and its sources make. The plugin keeps what it made by the sheet's name, so each has a name of its own. */
  async function sheetOf(css, sources) {
    sheets += 1;
    const made = await postcss([tailwind({ base: REPO, optimize: false })]).process(`${css}\n${sources.join('\n')}\n`, { from: path.join(REPO, 'src', `sheet-${sheets}.css`) });
    return made.css.split('\n');
  }
  const fromAllBut = (files) => sheetOf(INDEX, files.map((rel) => `@source not "../${rel}";`));
  const fromOnly = (files, ...more) => sheetOf(replaceOnce(INDEX, '@tailwind utilities;', '@tailwind utilities source(none);', 'index.css'), [...files.map((rel) => `@source "../${rel}";`), ...more]);

  it('every rule that their words make is there without them', async () => {
    const others = new Set(await fromAllBut([...LEFT_OUT, ...FILES]));
    const theirs = await fromOnly(FILES);
    expect(theirs.filter((line) => !others.has(line))).toEqual([]);
    // They were read: words such as a style's "flex" make rules, which other files make too.
    expect(theirs.length).toBeGreaterThan((await fromOnly([])).length);
    // The check bites: one class more, written here in two parts, or this file would make the rule itself.
    const withOne = await fromOnly(FILES, `@source inline("${['lining', 'nums'].join('-')}");`);
    expect(withOne.filter((line) => !others.has(line)).length).toBeGreaterThan(0);
  }, 120000);
});
