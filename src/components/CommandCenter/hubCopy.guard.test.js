// src/components/CommandCenter/hubCopy.guard.test.js
//
// Command Center hub — the copy guard (spec V1.2 §11.3 "All strings
// centralized and guarded; no learning / improvement / intelligence / earned
// tier, unsupported source counts, fake history or preference authority").
// Covers both of the hub's copy tables, as the S0 report asked (L4-6): the
// hub's (hub/hubCopy.js, lazy chunk) and the gate's (hubGateCopy.js, main
// chunk).
//
//   1. no user-visible string is written anywhere else under
//      src/components/CommandCenter/ — the layout fixtures are illustrative
//      data and exempt. The scan parses each file (acorn with acorn-jsx, the
//      parser four repo guards already use) and judges by position, not by
//      wording (S1 review L5-2): any JSX text with a letter; any string or
//      template literal with a letter that a JSX child or a JSX attribute
//      renders, through `&&`, `?:`, `+` and template parts; and any such
//      literal given to a copy-named property (`label`, `title`, `sub` …) in
//      any file. The never-copy attributes (ids, data-*, classes, styles, roles,
//      SVG geometry and the hub's token-valued props) are listed, and a
//      token-valued prop must still hold a token. Its boundary: a string held
//      in a plain variable and passed by name is not seen;
//   2. the strings the spec fixes are exactly the spec's;
//   3. no string claims growth, counts, history or authority the hub does not
//      hold, and no prototype chrome word or "Tester" survives — checked on
//      every literal the copy tables' source holds, so no branch of a copy
//      function goes unread (S1 review L5-3), and on sampled outputs;
//   4. the hold's "1.3 s" agrees with the shipped hold (display agreement,
//      BUILD_RULES §9) — a tripwire on useHoldToDeploy.js's HOLD_MS.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Parser } from 'acorn';
import acornJsx from 'acorn-jsx';
import { describe, expect, it } from 'vitest';
import { ARMORY_COPY, HUB_COPY, PLANS_HUB_COPY, PORTFOLIO_HUB_COPY } from './hub/hubCopy';
import { MONITOR_COPY } from './hub/monitorCopy';
import { HUB_GATE_COPY } from './hubGateCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { NO_FINISHED_IDEAS } from '../../../api/_utils/practiceField/bookViewCopy.js';
import { copyFor } from '../../../api/_utils/sharedResearch/copy.js';

const JsxParser = Parser.extend(acornJsx());
/** Parse a module, JSX included. A file that does not parse fails its row; none is skipped. */
const parseModule = (code) => JsxParser.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

const DIR = 'src/components/CommandCenter';
// Build A2: the per-game loadout surfaces' table, outside the directory so the League's lazy line can share it
// (src/constants/loadoutCopy.js); every row below that reads COPY_TABLES reads it too.
// The onboarding guide's table (the go of Dec 24, 2026): a file of its own, so none of it ships while the guide's switch is off. The rows that
// read COPY_TABLES read it; its lines are pinned to the letter by hub/guideCopy.test.js.
// Monitoring in tabs (the go of Dec 27, 2026): a file of its own, all of it approved by the founder; pinned to the letter by hub/monitorCopy.test.js.
// The Connections tab (the plan thread's page of Dec 30, 2026): a file of its own, so its words load with the tab and ship with no build that has its
// switch off; pinned to the letter by hub/connectionsCopy.test.js.
const COPY_TABLES = [`${DIR}/hub/hubCopy.js`, `${DIR}/hubGateCopy.js`, 'src/constants/loadoutCopy.js', `${DIR}/hub/guideCopy.js`, `${DIR}/hub/monitorCopy.js`, `${DIR}/hub/connectionsCopy.js`];

/**
 * The guide's example (the go of Dec 24, 2026): the one block of sentences in the hub's folder that is no copy table. Between its two marks
 * stands what the plan page's own pattern reader answered for sixty made-up days, held to that reader word for word by guideExamples.test.js,
 * which stands beside the reader on the server's side. That block alone is out of the first scan; the file's other lines are in it.
 */
const EXAMPLE_FILE = `${DIR}/hub/guideExamples.js`;
const EXAMPLE_ANSWERS = /\n {2}\/\/ <answers>\n([\s\S]*?)\n {2}\/\/ <\/answers>\n/;
const withoutAnswers = (rel, code) => (rel === EXAMPLE_FILE ? code.replace(EXAMPLE_ANSWERS, '\n') : code);

function hubSourceFiles() {
  const out = [];
  const walk = (abs) => {
    for (const ent of readdirSync(abs, { withFileTypes: true })) {
      const child = path.join(abs, ent.name);
      if (ent.isDirectory()) { if (ent.name !== '__fixtures__') walk(child); continue; }
      if (/\.[mc]?jsx?$/.test(ent.name) && !/\.test\.[mc]?jsx?$/.test(ent.name)) out.push(path.relative(REPO_ROOT, child).split(path.sep).join('/'));
    }
  };
  walk(path.join(REPO_ROOT, DIR));
  return out.filter((rel) => !COPY_TABLES.includes(rel));
}

// A user-visible string written in place, judged by where it sits (S1 review L5-2).
const LETTER = /[A-Za-z]/;
/** Attributes that never carry copy: identity, wiring, styling, ARIA state, and SVG geometry and paint. */
const NEVER_COPY_ATTRIBUTES = new Set([
  'id', 'key', 'ref', 'className', 'style', 'role', 'type', 'tabIndex', 'htmlFor', 'xmlns', 'as',
  'aria-hidden', 'aria-live', 'aria-modal', 'aria-orientation', 'aria-controls', 'aria-labelledby', 'aria-describedby',
  'aria-selected', 'aria-expanded', 'aria-disabled', 'aria-current', 'aria-atomic', 'aria-haspopup',
  'd', 'viewBox', 'fill', 'stroke', 'strokeWidth', 'strokeLinecap', 'strokeLinejoin', 'strokeDasharray', 'stopColor', 'stopOpacity',
  'offset', 'gradientUnits', 'transform', 'points', 'preserveAspectRatio', 'fillRule', 'clipRule', 'vectorEffect',
]);
/** The hub's own token-valued props: never copy, but each value must still be a token (`bolt`, `secondary`, `ink-2`, `chevR`). */
// Agent form build S1: the armored hero's own three (HubAgentForm.jsx), the engine's vocabulary — `mood` ('idle',
// 'researching'), `bloom` ('css') and `allegiance` ('player') — never shown to the player.
const TOKEN_ATTRIBUTES = new Set(['accent', 'icon', 'kind', 'name', 'tone', 'aria-live', 'aria-orientation', 'role', 'type', 'as', 'mood', 'bloom', 'allegiance']);
const TOKEN = /^[a-z][a-zA-Z0-9-]*$/;
/** Object properties whose string value is shown to the player, in any hub file. */
const COPY_PROPERTIES = new Set([
  'label', 'title', 'text', 'sub', 'subtitle', 'caption', 'heading', 'message', 'placeholder', 'alt', 'ariaLabel', 'aria-label',
  'description', 'summary', 'cta', 'why', 'detail', 'eyebrow', 'hint', 'help', 'empty', 'line', 'line1', 'line2',
  // S2a: the deploy selector's `reason` reaches the strip and the card verbatim (S2a review A5-9).
  'reason',
]);

/** The string pieces an expression renders: literals, template parts, and both sides of `&&`, `||`, `??`, `?:` and `+`. */
function renderedStrings(node, out = []) {
  if (!node) return out;
  switch (node.type) {
    case 'Literal': if (typeof node.value === 'string') out.push(node.value); break;
    case 'TemplateLiteral': node.quasis.forEach((q) => out.push(q.value.cooked ?? q.value.raw)); node.expressions.forEach((e) => renderedStrings(e, out)); break;
    case 'LogicalExpression': renderedStrings(node.left, out); renderedStrings(node.right, out); break;
    case 'ConditionalExpression': renderedStrings(node.consequent, out); renderedStrings(node.alternate, out); break;
    case 'BinaryExpression': if (node.operator === '+') { renderedStrings(node.left, out); renderedStrings(node.right, out); } break;
    case 'SequenceExpression': renderedStrings(node.expressions[node.expressions.length - 1], out); break;
    case 'ArrayExpression': node.elements.forEach((e) => renderedStrings(e, out)); break;
    default: break;
  }
  return out;
}

const attributeName = (n) => (n.type === 'JSXNamespacedName' ? `${n.namespace.name}:${n.name.name}` : n.name);
const clip = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 60);

function literalCopyIn(code) {
  const hits = [];
  const visit = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'JSXText' && LETTER.test(node.value)) hits.push(`JSX text: ${clip(node.value)}`);
    if (node.type === 'JSXExpressionContainer' && (parent?.type === 'JSXElement' || parent?.type === 'JSXFragment')) {
      for (const s of renderedStrings(node.expression)) if (LETTER.test(s)) hits.push(`JSX child: ${clip(s)}`);
    }
    if (node.type === 'JSXAttribute' && node.value) {
      const name = attributeName(node.name);
      const values = node.value.type === 'Literal' ? [String(node.value.value)]
        : node.value.type === 'JSXExpressionContainer' ? renderedStrings(node.value.expression) : [];
      const lettered = values.filter((s) => LETTER.test(s));
      if (TOKEN_ATTRIBUTES.has(name)) {
        for (const s of lettered) if (!TOKEN.test(s)) hits.push(`attribute ${name}: ${clip(s)}`);
      } else if (!NEVER_COPY_ATTRIBUTES.has(name) && !name.startsWith('data-')) {
        for (const s of lettered) hits.push(`attribute ${name}: ${clip(s)}`);
      }
    }
    if (node.type === 'Property' && !node.computed) {
      const key = node.key.type === 'Identifier' ? node.key.name : String(node.key.value);
      if (COPY_PROPERTIES.has(key)) for (const s of renderedStrings(node.value)) if (LETTER.test(s)) hits.push(`property ${key}: ${clip(s)}`);
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach((child) => visit(child, node));
      else if (v && typeof v.type === 'string') visit(v, node);
    }
  };
  visit(parseModule(code), null);
  return hits;
}

/** Every string literal and template part in a module's source. */
function sourceStrings(code) {
  const out = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && typeof node.value === 'string') out.push(node.value);
    if (node.type === 'TemplateElement') out.push(node.value.cooked ?? node.value.raw);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v.type === 'string') visit(v);
    }
  };
  visit(parseModule(code));
  return out;
}

/** Every string value in a copy table, functions sampled with placeholder arguments. */
function strings(table) {
  const out = [];
  const visit = (v) => {
    if (typeof v === 'string') out.push(v);
    else if (typeof v === 'function') out.push(String(v(...Array.from({ length: Math.max(1, v.length) }, (_, i) => `ARG${i}`))));
    else if (v && typeof v === 'object') Object.values(v).forEach(visit);
  };
  visit(table);
  return out;
}
/** Every literal the two tables' source holds, whichever branch of a copy function it sits in (S1 review L5-3). */
const SOURCE_COPY = COPY_TABLES.flatMap((rel) => sourceStrings(read(rel)));
const ALL_COPY = [...strings(HUB_COPY), ...strings(HUB_GATE_COPY), ...SOURCE_COPY];

/**
 * Slice S6 (founder rulings R-S6-6 and Q-S6-1): the design note's point 5, in the founder's four wordings — the ONLY strings in the hub that
 * pair the agent with an idea, and the only ones that say "learn", which they DENY. The banned-claim row forbids claiming it; these
 * exact strings are exempt from it and from the pairing fence, and nothing else is.
 */
const HONEST_LINES = Object.freeze([
  "Your agent gives this list's names priority and reads the idea as the list's thesis. It doesn't learn from your ideas or their reviews yet.",
  "Your agent gives this list's names priority and reads the thesis the list was saved with, not later versions of your idea. It doesn't learn from your ideas or their reviews yet.",
  "Your agent gives this list's names priority. It doesn't read or learn from your ideas yet.",
  "Your agent gives this list's names priority and reads only the start of the thesis the list was saved with, not later versions of your idea. It doesn't learn from your ideas or their reviews yet.",
]);
/** The exemption, as one function: the banned-claim row and the pairing row both filter through it, so a loosened match shows in one place. */
const outsideHonest = (s) => !HONEST_LINES.includes(s);
/**
 * Monitoring in tabs (the go of Dec 27, 2026, ruling 11): what to listen for when a supplier of a followed stock reports, in the founder's approved
 * words. It speaks of a company's orders and not of the agent, so the banned "growing" is not a claim here. This exact string alone is exempt.
 */
const SUPPLIER_LINE = 'whether its orders are growing or slowing.';

describe('copy centralization — every user-visible string is in a copy table', () => {
  it('no file under src/components/CommandCenter/ writes copy in place', () => {
    const files = hubSourceFiles();
    expect(files.length, 'the walk found nothing, so this row would be vacuous').toBeGreaterThan(20);
    // Comments are not stripped first: the parser skips them, and a regex strip could cut code.
    const hits = files.flatMap((rel) => literalCopyIn(withoutAnswers(rel, read(rel))).map((h) => `${rel} — ${h}`));
    expect(hits).toEqual([]);
  });

  it('the example\'s answers are one block in one file; a line of copy beside them, or the same marks in another file, is found', () => {
    const code = read(EXAMPLE_FILE);
    expect(hubSourceFiles()).toContain(EXAMPLE_FILE);
    expect(code.split('// <answers>').length + code.split('// </answers>').length, 'each mark stands once').toBe(4);
    expect(literalCopyIn(code).length, 'the block holds the reader\'s sentences').toBeGreaterThan(10);
    const beside = `${code}\nexport const NOTE = { heading: 'It broke out' };\n`;
    expect(literalCopyIn(withoutAnswers(EXAMPLE_FILE, beside))).toEqual(['property heading: It broke out']);
    expect(literalCopyIn(withoutAnswers(`${DIR}/hub/guideModel.js`, code)).length).toBeGreaterThan(10);
  });

  it('the scan is not vacuous: it flags each way copy can be written in place', () => {
    const asModule = (jsx) => `export const X = () => (\n${jsx}\n);`;
    for (const planted of [
      '<p>Checking your games</p>',
      '<span>Ready to deploy<Icon name="x" /></span>',
      "<span>{'Hold to deploy'}</span>",
      '<button aria-label="Close" />',
      '<HubButton ariaLabel={"Not now"} />',
      '<HubSheet title={`Completed games`} />',
      '<Row label="Game history" />',
      // S1 review L5-2: text after an expression (GC1), text over two lines (GC2), text led by a dash (GC6),
      // a string behind `&&` in an attribute (GC4) and in a child (GC5), a copy prop not on any list (GC8).
      '<span>{completed.length} completed</span>',
      '<span>\n  Checking the\n  ideas list\n</span>',
      '<span> — never rewrites a game in progress.</span>',
      "<section aria-label={rootRef && 'Command Center'} />",
      "<p>{COPY.loading && 'Loading the Command Center…'}</p>",
      '<EmptyNote icon="sword" sub="Your first BaggerBomb game starts from Deploy." />',
      '<Icon name="Partnership" />',
      '<span>{ready ? COPY.a : `Checking ${what}`}</span>',
      // The L5 refuter's two: a ternary child and a ternary attribute.
      "<HubLink>{open ? 'Less' : 'More'}</HubLink>",
      "<section aria-label={desktop ? 'Command Center' : COPY.regionLabel} />",
    ]) {
      expect(literalCopyIn(asModule(planted)), planted).not.toEqual([]);
    }
    // A copy-named property in a plain .js helper (GC3).
    expect(literalCopyIn("export const strip = { hold: { label: 'Deploy', secondary: false } };")).not.toEqual([]);
    // ...and leaves alone what is not copy.
    for (const fine of [
      '<span>{COPY.games.loading}</span>', "<span>{' '}</span>", '<div data-hub="shell" />', '<span>{a > b && c < d}</span>',
      '<>{ready && rows.length > limit && (\n<div><HubLink /></div>)}</>', '<stop id={`h${uid}`} />', '<circle fill={`url(#h${uid})`} />',
      '<Icon name="chevR" />', '<HubButton kind="secondary" icon="hammer" />', '<Tag tone="ink-2" />', '<div role="tablist" aria-orientation="vertical" />',
      "<div style={{ display: 'flex', border: `1px solid ${HAIR}` }} />", '<path d="M9 5l7 7-7 7" strokeLinecap="round" />',
    ]) {
      expect(literalCopyIn(asModule(fine)), fine).toEqual([]);
    }
    expect(literalCopyIn("export const ORDER = Object.freeze({ display: 'flex', status: 'loading' });")).toEqual([]);
  });

  it('the pure selectors hold no words at all: every string literal under hub/selectors/ is a vocabulary token, never a phrase (S2a review A5-9)', () => {
    const selectors = hubSourceFiles().filter((rel) => rel.startsWith(`${DIR}/hub/selectors/`));
    expect(selectors.length, 'no selector found, so this row would be vacuous').toBeGreaterThan(3);
    const phrases = selectors.flatMap((rel) => sourceStrings(read(rel)).filter((s) => /\s/.test(s) && LETTER.test(s)).map((s) => `${rel}: ${clip(s)}`));
    expect(phrases).toEqual([]);
    // ...and the scan sees a returned phrase and a phrase on a non-copy key (PL-13, PL-15).
    expect(sourceStrings("export const f = () => 'Deployment failed';").filter((s) => /\s/.test(s))).toEqual(['Deployment failed']);
    expect(literalCopyIn("export const s = { reason: 'Deploy unavailable right now' };")).not.toEqual([]);
  });

  it('every hub source file parses, so none is skipped by the scan', () => {
    for (const rel of hubSourceFiles()) expect(() => parseModule(read(rel)), rel).not.toThrow();
    for (const rel of COPY_TABLES) expect(() => parseModule(read(rel)), rel).not.toThrow();
  });
});

describe('the spec\'s own strings, exactly', () => {
  it('Partnership\'s reserved line (spec §8.3)', () => {
    expect(HUB_COPY.partnership.reserved).toBe("Partnership isn't part of this release. A preference will only ever stand once you confirm it.");
  });

  it('the hold helper lines (spec §5.5)', () => {
    expect(HUB_COPY.deploy.pointerHelp).toBe('Hold for 1.3 s. Release before the hold completes to cancel.');
    expect(HUB_COPY.deploy.keyboardHelp).toBe('Or press Enter or Space to deploy now.');
  });

  it('the initial lines (spec §3) and the activity heading (§8.2) and the career caption (§7)', () => {
    expect(HUB_COPY.games.loading).toBe('Checking your games');
    expect(HUB_COPY.deploy.states.checking).toBe('Checking eligibility…');
    expect(HUB_COPY.activity.label).toBe('Recent activity · your last 10 games and current loadout');
    expect(HUB_COPY.history.careerCaption).toBe('career · BaggerBomb vs CPU · as recorded');
  });

  it('the design\'s words where the spec keeps them: the areas, the tabs, Shadow\'s name line, the idle status', () => {
    expect(HUB_COPY.areas.names).toEqual(['Partnership', 'Shared Research', 'Equipped Archetype']);
    expect([HUB_COPY.phoneTabs.overview, HUB_COPY.phoneTabs.research, HUB_COPY.phoneTabs.partnership, HUB_COPY.phoneTabs.loadout])
      .toEqual(['Overview', 'Research', 'Partnership', 'Loadout']);
    expect(`${HUB_COPY.shadow.name} · ${HUB_COPY.shadow.role}`).toBe('Shadow · your research partner');
    expect(HUB_COPY.shadow.statusIdle).toBe('Idle · nothing running');
    expect(HUB_COPY.header.title).toBe('Command Center');
  });
});

describe('S5: the design note\'s labels, exactly, and nothing the hub cannot back about ideas (ruling R-S5-2)', () => {
  it('"Universe · N names" and "Plain watchlist · no idea yet", and the neutral "N names"', () => {
    expect(HUB_COPY.loadout.universe(10)).toBe('Universe · 10 names');
    expect(HUB_COPY.loadout.universe(1)).toBe('Universe · 1 name');
    expect(HUB_COPY.loadout.plainList).toBe('Plain watchlist · no idea yet');
    expect(HUB_COPY.loadout.names(3)).toBe('3 names');
    expect(HUB_COPY.loadout.names(1)).toBe('1 name');
  });

  it('the committed design note says the same two labels (display agreement with its source)', () => {
    const note = read('docs/design/20261016_DESIGN_NOTE_IDEA_FIRST_FORGE.md');
    expect(note).toContain('"Universe · 10 names"');
    expect(note).toContain('"Plain watchlist · no idea yet"');
  });

  it('the Forge doors are named for the areas they open', () => {
    expect([HUB_COPY.loadout.forgeLists, HUB_COPY.loadout.forgeCharacter, HUB_COPY.loadout.forgeTraits]).toEqual(['Forge Lists', 'Forge Character', 'Forge Traits']);
  });

  // The hub rows compare what is on screen with COPY.* — the same string on both sides — so these two words, which the
  // rulings quote, are pinned here (lens E5, E5-6).
  it('the words the rulings quote: "Locked in battle · …" while the loadout is locked (R-S5-1) and the header\'s "Report a bug" (R-S5-7) (E5-6)', () => {
    expect(HUB_COPY.loadout.nextDeployLocked).toMatch(/^Locked in battle · /);
    expect(HUB_COPY.loadout.nextDeployLocked).toBe('Locked in battle · changes apply to your next deploy.');
    expect(HUB_COPY.loadout.nextDeploy).toBe('Changes apply to your next deploy.');
    expect(HUB_COPY.header.reportBug).toBe('Report a bug');
  });

  // Founder ruling Q-S5-4a: the client cannot know whether the server admits this player to idea records. S5 passed "unknown"
  // and every card read the neutral "N names". Slice S6 (ruling R-S6-4) supplies the answer from its gated reader: the word
  // `admitted` is produced in exactly two places — the selector that defines and compares it, and the module that maps the
  // reader's held answer to it (hub/researchView.js researchAccessOf). No other hub source hands the card an admitted player.
  it('the admission comes from the idea reader: IDEA_ACCESS.ADMITTED and the word admitted are written only in the selector that defines them and the reader mapping (Q-S5-4a; R-S6-4)', () => {
    const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    const users = hubSourceFiles().filter((rel) => /\bIDEA_ACCESS\.ADMITTED\b|['"`]admitted['"`]/.test(code(rel)));
    expect(users).toEqual([`${DIR}/hub/researchView.js`, `${DIR}/hub/selectors/loadout.js`]);
    // what App hands the hub carries no ideaAccess key at all
    expect(code('src/App.jsx')).not.toMatch(/ideaAccess/);
  });

  it('one hub file reads an idea record, and it is the gated reader (S5 fenced every file; slice S6 admits exactly this one)', () => {
    const reach = hubSourceFiles().filter((rel) => /hypothesisVersionService|hypothesisRecords\/|getHypothesis|listHypothes|hypothesisVersions/.test(read(rel).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')));
    expect(reach).toEqual([`${DIR}/hub/useHubResearch.js`]);
    // ...and it takes the reader and no writer of the idea service.
    const reader = read(`${DIR}/hub/useHubResearch.js`).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    expect(reader).toContain("import { listHypothesisVersions } from '../../../services/hypothesisVersionService';");
    for (const writer of ['createHypothesisVersion', 'transitionHypothesis', 'reaffirmHypothesis', 'newOpId']) {
      expect(hubSourceFiles().filter((rel) => read(rel).includes(writer)), writer).toEqual([]);
    }
  });

  // The design note's point 5 asks every idea surface for one honest line about the agent ("the agent does not read or
  // act on ideas yet"). That is a claim about the agent's behaviour, which the hub can neither back nor check, so S5's two
  // labels ship without it and this fence keeps any such sentence out until the idea reader (slice S6) can carry it. The
  // report puts the question to the founder (Q-S5-4).
  const PAIRS = /\b(agent|shadow)\b.*\bidea|\bidea.*\b(agent|shadow)\b/i;
  it('no hub string names the agent and an idea together but the founder\'s four honest lines, which are exactly those four (rulings R-S6-6, Q-S6-1)', () => {
    const words = ALL_COPY.filter((s) => /\bidea/i.test(s));
    expect(words.sort()).toEqual(expect.arrayContaining(['Plain watchlist · no idea yet']));
    const pairing = [...new Set(words.filter((s) => PAIRS.test(s)))].sort();
    // The pairing fence filters through the same exact-string exemption: a string is allowed to pair only by being one of the four.
    expect(words.filter((s) => PAIRS.test(s) && outsideHonest(s))).toEqual([]);
    expect(pairing).toEqual([...HONEST_LINES].sort());
    expect(Object.values(HUB_COPY.research.honest).sort()).toEqual([...HONEST_LINES].sort());
  });

  it('the fence still bites: a claim that the agent learns from, or uses, an idea is not one of the four', () => {
    for (const claim of ['Your agent learns from your ideas.', 'Shadow reads your idea before every game.', 'Your idea improves your agent.', "Your agent reads the idea as the list's thesis. It learns from your ideas.", 'Your agent reads only the start of your idea. It learns from your ideas.']) {
      expect(HONEST_LINES, claim).not.toContain(claim);
      expect(PAIRS.test(claim) || /\blearn/i.test(claim), claim).toBe(true);
    }
  });
});

describe('S6: the research words, exactly (the spec\'s §8.1 table and the hub\'s own)', () => {
  it('the table\'s strings are the spec\'s, and the other words the panel and the stage use are pinned so a row that compares a word with itself cannot hide a change', () => {
    const R = HUB_COPY.research;
    expect([R.gateOff, R.disabled, R.noList, R.noIdea('L'), R.error]).toEqual([
      "Research records aren't part of this release", "Research records aren't available on this account",
      'Equip a watchlist in the Forge to see its idea here', 'No idea yet on L', "Couldn't load your idea",
    ]);
    expect([R.oneIdea('L'), R.retry, R.openForge, R.reviewInForge, R.ideas, R.loading, R.summaryLoading, R.thisList, R.version(3), R.savedOn('D'), R.statusSince('D')]).toEqual([
      '1 idea on L', 'Retry', 'Open in the Forge', 'Review in the Forge', 'Ideas', 'Checking your research', 'Checking your research', 'your equipped list', 'Version 3', 'Saved D', 'Status since D',
    ]);
    expect(R.pointerUnavailable('L')).toBe("The saved idea for L isn't available");
    expect(R.retryAt('T')).toBe('You can try again at T');
    expect(R.asOf('T')).toBe('As of T · couldn’t refresh');
    expect(R.summary).toEqual({
      gateOff: 'Not in this release', disabled: 'Not on this account', noList: 'No list equipped', noIdea: 'No idea yet', pointerUnavailable: 'Unavailable', error: 'Couldn’t load',
    });
    expect(HUB_COPY.deploy.deployingWith('S', '3 names')).toBe('Deploying with: S · 3 names');
    expect([HUB_COPY.activity.ideaSaved, HUB_COPY.activity.ideaState('Ready')]).toEqual(['Idea saved', 'Idea · Ready']);
  });
});

describe('Amendment E V1.1 §5, Part 2: the research door\'s words, exactly', () => {
  const R = HUB_COPY.research;
  const DOOR_STRINGS = () => [
    R.workTitle, R.workEyebrow, R.workLabel, R.door.work, R.door.inProgress('T', 3), R.door.inProgress('T', 1), R.door.inProgressCount(3),
    R.door.inProgressCount(1), R.door.continue, R.door.error, R.door.loadFailed, R.door.tryAgain,
    HUB_COPY.activity.researchOpened, HUB_COPY.activity.researchConcluded, HUB_COPY.activity.ideaFromResearch,
  ];

  it('the amendment §5 table, word for word ("finding" for one, as the sheet\'s own line says it)', () => {
    expect([R.workTitle, R.workEyebrow, R.workLabel]).toEqual(['Work an idea', 'Shared Research', 'Shared Research · work an idea']);
    expect(R.door.work).toBe('Work an idea');
    expect(R.door.inProgress('3:15 PM ET', 4)).toBe('Research in progress · last update 3:15 PM ET · 4 findings');
    expect(R.door.inProgress('3:15 PM ET', 1)).toBe('Research in progress · last update 3:15 PM ET · 1 finding');
    expect(R.door.inProgressCount(0)).toBe('Research in progress · 0 findings');
    expect(R.door.inProgressCount(1)).toBe('Research in progress · 1 finding');
    expect([R.door.continue, R.door.error, R.door.loadFailed, R.door.tryAgain]).toEqual(['Continue', "Couldn't check your research", "Couldn't open Shared Research", 'Try again']);
    expect([HUB_COPY.activity.researchOpened, HUB_COPY.activity.researchConcluded, HUB_COPY.activity.ideaFromResearch]).toEqual(['Research opened', 'Research concluded', 'Idea saved from research']);
  });

  it('research.disabled is unchanged (the body pins its own gated line equal to it)', () => {
    expect(R.disabled).toBe("Research records aren't available on this account");
  });

  it('every one passes the banned words: "{n} findings" is allowed, "sources · N" stays banned', () => {
    const BANNED_HERE = [/\blearn/i, /\bimprov/i, /\bsmart(er)?\b/i, /\bsources?\s*·\s*\d/i, /\bremembers?\b/i, /since your last visit/i];
    for (const s of DOOR_STRINGS()) for (const re of BANNED_HERE) expect(re.test(s), `${re.source}: ${s}`).toBe(false);
    expect(/\bsources?\s*·\s*\d/i.test('Research in progress · sources · 3')).toBe(true);
    expect(/\bsources?\s*·\s*\d/i.test(R.door.inProgressCount(3))).toBe(false);
  });

  it('no door string names Shadow, and none pairs the agent with an idea', () => {
    for (const s of DOOR_STRINGS()) {
      expect(/\bShadow\b/.test(s), s).toBe(false);
      expect(/\b(agent|shadow)\b.*\bidea|\bidea.*\b(agent|shadow)\b/i.test(s), s).toBe(false);
    }
  });
});

describe('no claim the hub cannot back (spec §8.2, §11.3)', () => {
  const BANNED = [
    /\blearn/i, /\bimprov/i, /\bintelligen/i, /\bsmart(er)?\b/i, /\bearned\b/i, /\btier\b/i, /getting better/i,
    /\bevolv/i, /\bgrow(s|th|ing)?\b/i, /since your last visit/i, /\blevel(s|led)? up\b/i, /\bunlock/i,
    /\bsources?\s*·\s*\d/i, /\bremembers?\b/i, /\bTester\b/, /\bsimulat/i, /\bprototype\b/i, /\billustrative\b/i,
  ];

  it('no string in either copy table matches a banned claim', () => {
    // Slice S6: the founder's four honest lines deny learning; exactly those strings are exempt (HONEST_LINES; Q-S6-6). And the one on a supplier.
    const hits = ALL_COPY.filter(outsideHonest).filter((s) => s !== SUPPLIER_LINE).flatMap((s) => BANNED.filter((re) => re.test(s)).map((re) => `${re.source}: ${s}`));
    expect(hits).toEqual([]);
  });

  it('the line on a supplier\'s orders stands once, under what to listen for, and is the only one that says "growing"', () => {
    expect(ALL_COPY.filter((s) => /\bgrow/i.test(s))).toEqual([SUPPLIER_LINE]);
    expect(MONITOR_COPY.calendar.around.supplier.hear).toBe(SUPPLIER_LINE);
    // Any other sentence with the word is a banned claim still, the same one with a word more or less among them.
    for (const claim of ['Your agent is growing.', `Shadow hears ${SUPPLIER_LINE}`, SUPPLIER_LINE.slice(0, -1), `${SUPPLIER_LINE} `]) {
      expect(claim === SUPPLIER_LINE || !BANNED.some((re) => re.test(claim)), claim).toBe(false);
    }
  });

  it('nor does the guide\'s example, whose sentences are the reader\'s own', () => {
    const said = sourceStrings(`export const T = {${EXAMPLE_ANSWERS.exec(read(EXAMPLE_FILE))[1]}\n};`).filter((s) => / /.test(s));
    expect(said.length).toBeGreaterThan(20);
    expect(said.flatMap((s) => BANNED.filter((re) => re.test(s)).map((re) => `${re.source}: ${s}`))).toEqual([]);
  });

  it('the exemption matches whole strings only: an honest line with anything added or cut is outside it, and is a banned claim', () => {
    for (const line of HONEST_LINES) {
      expect(outsideHonest(line), line).toBe(false);
      for (const planted of [`${line} Shadow learns your style.`, `Shadow learns your style. ${line}`, line.slice(0, 40), line.slice(0, -1), `${line} `, line.toUpperCase()]) {
        expect(outsideHonest(planted), planted).toBe(true);
      }
    }
    expect(BANNED.some((re) => re.test(`${HONEST_LINES[2]} Shadow learns your style.`))).toBe(true);
  });

  it('the exemption is the four exact strings: each denies learning, and a one-word change to any of them is a banned claim again', () => {
    for (const line of HONEST_LINES) {
      expect(ALL_COPY, line).toContain(line);
      expect(line, line).toMatch(/\b(doesn't|does not)\b[^.]*\blearn\b/);
      const claim = line.replace("doesn't", 'does');
      expect(HONEST_LINES).not.toContain(claim);
      expect(BANNED.some((re) => re.test(claim)), claim).toBe(true);
    }
  });

  it('the banned list catches what it names', () => {
    for (const s of ['Shadow learned your style', 'Shadow is improving', 'Since your last visit', 'Sources · 4', 'Tuesday, October 7 · Tester', 'Simulated sequence']) {
      expect(BANNED.some((re) => re.test(s)), s).toBe(true);
    }
  });

  it('a branch the sampled call never takes is still read: the scan reads every literal in the source (S1 review L5-3)', () => {
    const seen = sourceStrings("export const T = { names: (n) => (n === 1 ? ' Shadow learned' : 's'), live: (n) => (n === 1 ? '1 live game' : `${n} live games`) };");
    expect(seen).toEqual(expect.arrayContaining([' Shadow learned', '1 live game', ' live games']));
    expect(seen.some((s) => BANNED.some((re) => re.test(s)))).toBe(true);
    expect(seen.flatMap((s) => s.match(/\d+(\.\d+)?/g) || [])).toEqual(['1']);
  });

  it('no copy carries a count the hub does not hold: the only numbers written are the spec\'s 1.3 s, 10 games and "1 idea on {list}" (§8.1)', () => {
    const numbers = ALL_COPY.flatMap((s) => s.replace(/ARG\d+/g, '').match(/\d+(\.\d+)?/g) || []);
    expect([...new Set(numbers)].sort()).toEqual(['1', '1.3', '10']);
    expect(HUB_COPY.research.oneIdea('ARG0')).toBe('1 idea on ARG0');
  });
});

describe('display agreement with the shipped hold (BUILD_RULES §9)', () => {
  it('the copy\'s 1.3 s is the shipped useHoldToDeploy HOLD_MS (1,300 ms)', () => {
    const hook = read('src/hooks/useHoldToDeploy.js');
    expect(hook).toMatch(/\nconst HOLD_MS = 1300;\n/);
    expect(HUB_COPY.deploy.pointerHelp).toContain(`${(1300 / 1000).toFixed(1)} s`);
  });
});

// The founder's rulings on the S2b report's questions (S2b report §15). The hub rows compare what is on screen with
// COPY.* — the same string on both sides — so the words the rulings quote are pinned here.
describe('S2b: the words the founder\'s rulings quote, exactly (Q-S2b-2, Q-S2b-4, RL-1)', () => {
  it('every definitive refusal reads "Deployment refused" (before: "Deployment failed"), the review-due strip word included', () => {
    expect(HUB_COPY.deploy.states.failed).toBe('Deployment refused');
    expect(HUB_COPY.deploy.reviewDueStrip).toBe('Deployment refused');
    expect(ALL_COPY).not.toContain('Deployment failed');
  });

  it('the closed ceremony\'s acknowledgment is "Dismiss"', () => {
    expect(HUB_COPY.deploy.dismiss).toBe('Dismiss');
  });

  it('the ceremony says the same words: its refusal eyebrow, its generic refusal headline, its live region, and the in-progress subtext', () => {
    const src = read('src/components/Dashboard/deployCeremony/CeremonyError.jsx');
    expect(src).toContain(`const REFUSED_EYEBROW = '${HUB_COPY.deploy.states.failed}';`);
    expect(src).toContain("const IN_PROGRESS_SUBTEXT = 'Another deploy for your agent is still being set up. If it creates a battle, it will show up with your games.';");
    // RL-1: the generic confirmed headline and the live region say the eyebrow's word (before: "Deployment failed").
    expect(src).toContain(`deploy: () => '${HUB_COPY.deploy.states.failed} — no battle was created.',`);
    expect(src).toContain(`server: () => '${HUB_COPY.deploy.states.failed} — no battle was created.',`);
    const ceremony = read('src/components/Dashboard/deployCeremony/DeployCeremony.jsx');
    expect(ceremony).toContain(`machine.errorTone === 'confirmed' ? '${HUB_COPY.deploy.states.failed}.'`);
    // No string either file renders begins with the old word (the RL-1 review's blind spot: the live region).
    for (const [file, code] of [['CeremonyError.jsx', src], ['DeployCeremony.jsx', ceremony]]) {
      expect(code, file).not.toMatch(/['"`]Deployment failed/);
    }
  });
});

// ── Slice S7: the status line's words (ruling R-S7-7) ──────────────────────────────────────────────────────────────
describe('S7: the status line\'s words, exactly (ruling R-S7-7)', () => {
  it('the words the ruling quotes', () => {
    expect(HUB_COPY.shadow.statusHolding).toBe('Holding to deploy');
    expect(HUB_COPY.shadow.statusLocked).toBe('Locked in');
    expect(HUB_COPY.shadow.statusSubmitting).toBe('Submitting your deployment');
    expect(HUB_COPY.shadow.statusLiveOne).toBe('Live game in progress');
    expect(HUB_COPY.shadow.statusLiveMany(3)).toBe('3 live games in progress');
    expect(HUB_COPY.shadow.statusIdleUnknown).toBe('Idle');
    expect(HUB_COPY.shadow.statusIdle).toBe('Idle · nothing running');
  });

  it('an attempt\'s words are the Deploy card\'s own, said once: the shadow block repeats none of them', () => {
    const card = ['verifying', 'finishing', 'confirmed', 'existing', 'failed', 'uncertain'].map((k) => HUB_COPY.deploy.states[k]);
    card.push(HUB_COPY.deploy.confirmedRecovered);
    expect(card).toEqual(['Verifying deployment…', 'Finishing deployment', 'Deployed', 'Already running', 'Deployment refused', 'Couldn’t confirm the deploy', 'Battle confirmed']);
    for (const s of strings(HUB_COPY.shadow)) expect(card, s).not.toContain(s);
  });

  it('"Locked in" is one word on the line and on the control: the line takes the shipped control’s (review C-6)', () => {
    expect(HUB_COPY.shadow.statusLocked).toBe(HUB_COPY.deploy.holdLocked);
  });

  it('the line carries no percentage, and the image label names the state (ambient, still, processing) and the area', () => {
    expect(HUB_COPY.shadow.states).toEqual({ ambient: 'ambient', still: 'still', processing: 'processing' });
    expect(HUB_COPY.shadow.imageLabel('processing', 'Partnership')).toBe('Shadow — processing; Partnership selected');
    for (const w of [HUB_COPY.shadow.statusLiveOne, HUB_COPY.shadow.statusLiveMany(2), HUB_COPY.shadow.statusIdleUnknown]) expect(w).not.toMatch(/%/);
  });
});

// ── Agent form build A1: the armory's words (D4, FD-1, FD-6) ──────────────────────────────────────────────────────────
// ARMORY_COPY is in hub/hubCopy.js, so the rows above already read every literal of it (no digit but the spec's, no
// banned claim). These rows add what the rulings forbid the armory in particular: board 6 drew battle counts, stages and
// growth tiles ("Equipped · 31 battles", "3 battles · stage 1", "Never worn"); D4 defers all growth display and FD-6
// keeps the record facts for A4, so none of those words may be in its copy, and none of its functions takes a count.
describe('A1: the armory\'s copy carries no count, stage or growth (D4, FD-6), and says what Equip does (FD-1)', () => {
  const TABLE = 'export const ARMORY_COPY = Object.freeze({';
  /** ARMORY_COPY's own source, from its declaration to its close. */
  const armorySource = (code) => {
    const start = code.indexOf(TABLE);
    expect(start, 'ARMORY_COPY is no longer declared in hub/hubCopy.js').toBeGreaterThan(-1);
    return code.slice(start, code.indexOf('\n});\n', start) + 4);
  };
  // A count reads as a digit or a plural: "into battle" and "a game already running" are not counts.
  const GROWTH = [
    /\d/, /\bstages?\b/i, /\bbattles\b/i, /\bgames\b/i, /\blevels?\b/i, /\bxp\b/i, /\bthresholds?\b/i, /\bworn\b/i,
    /\bwins?\b/i, /\blosses\b/i, /\brecord\b/i, /\bmastery\b/i, /\bprogress/i, /\bcore\b/i,
  ];
  const growthIn = (strs) => strs.flatMap((s) => GROWTH.filter((re) => re.test(s)).map((re) => `${re.source}: ${s}`));
  const sampled = () => strings(ARMORY_COPY).map((s) => s.replace(/ARG\d+/g, ''));

  it('no literal in its source and no sampled output holds a digit or a growth word', () => {
    const literals = sourceStrings(armorySource(read(COPY_TABLES[0])));
    expect(literals.length).toBeGreaterThan(10);
    expect(growthIn(literals)).toEqual([]);
    expect(growthIn(sampled())).toEqual([]);
  });

  it('no function of it takes a count: each takes one argument, a set\'s name', () => {
    const fns = Object.entries(ARMORY_COPY).filter(([, v]) => typeof v === 'function');
    expect(fns.map(([k]) => k).sort()).toEqual(['dialReset', 'equip', 'previewingOver']);
    for (const [k, fn] of fns) expect(fn.length, k).toBe(1);
  });

  it('the status line is "Equipped" or "Previewing" only (FD-6)', () => {
    expect(ARMORY_COPY.equipped).toBe('Equipped');
    expect(ARMORY_COPY.previewing).toBe('Previewing');
    expect(ARMORY_COPY.previewingOver('Trend Follower')).toBe('Previewing · Equipped set is Trend Follower');
  });

  it('FD-1, as N3 rewords it (Nov 6, 2026): the footnote is the founder\'s line; nothing in the armory promises "next deploy"', () => {
    expect(ARMORY_COPY.footnote).toBe('Equipped now · a game already running keeps the armor it deployed with.');
    // N3 replaces FD-1's first clause: with N1 the hub's Shadow stays bare after an equip, so the line no longer says it wears it
    expect(ARMORY_COPY.footnote).not.toMatch(/wears it now/i);
    expect([...sourceStrings(armorySource(read(COPY_TABLES[0]))), ...sampled()].filter((s) => /next deploy/i.test(s))).toEqual([]);
  });

  it('N2(b), Nov 4, 2026: the footnote is FD-1\'s sentence alone; board 6\'s "Partnership and shared research stay with Shadow." waits for A3', () => {
    const literals = sourceStrings(armorySource(read(COPY_TABLES[0])));
    expect([...literals, ...sampled()].filter((s) => /partnership|shared research/i.test(s))).toEqual([]);
    expect(Object.keys(ARMORY_COPY)).not.toContain('stays');
  });

  it('N2(a), Nov 4, 2026: a refused equip has the armory\'s own lock line, which says nothing changed; the Loadout card keeps its own', () => {
    expect(ARMORY_COPY.locked).toBe('Locked while a game is running · nothing changed. Try again when it ends.');
    expect(ARMORY_COPY.locked).not.toBe(HUB_COPY.loadout.nextDeployLocked);
    expect(ARMORY_COPY.locked).not.toMatch(/next deploy|apply/i);
  });

  it('the rows bite: a count or a stage planted in the status copy is caught, as a literal and as an argument the function writes', () => {
    const code = read(COPY_TABLES[0]);
    const from = "  previewingOver: (name) => `Previewing · Equipped set is ${name}`,";
    expect(code.split(from), 'the plant\'s anchor moved').toHaveLength(2);
    for (const to of [
      "  previewingOver: (name) => `Previewing · Equipped set is ${name} · 3 battles`,",
      "  previewingOver: (name) => `Previewing · Equipped set is ${name} · stage 1`,",
      "  previewingOver: (name, n) => `Previewing · ${n} battles as ${name}`,",
    ]) {
      expect(growthIn(sourceStrings(armorySource(code.replace(from, to)))), to).not.toEqual([]);
    }
    // board 6's own fixture words, and the Phase 0 report's example, each caught
    for (const board of ['Equipped · 31 battles', 'Never worn', '3 battles · stage 1', 'Shadow’s core · 24 battles', '12 battles as the Contrarian']) {
      expect(growthIn([board]), board).not.toEqual([]);
    }
  });
});

// ── Build A2: the per-game loadout surfaces' words (FD-1, FD-3, D4; the boards' #6 reversed) ─────────────────────────────
// LOADOUT_COPY is a COPY_TABLES table, so the rows above read every literal of it (no digit, no banned claim). These rows
// add what the A2 rulings shape. The A1 rows' ban on "next deploy" stays on ARMORY_COPY (it is still A1's words while
// per-game loadouts are off); with A2 the phrase is TRUE for BaggerBomb (FD-1: a BaggerBomb change applies to the next
// deploy), so it moves here, allowed in exactly the BaggerBomb strings and in no League one. FD-1's exact pin moves to
// the BaggerBomb footnote.
describe('A2: the loadout copy — "next deploy" for BaggerBomb only, the lock says why and until when, no book is the open market', () => {
  const sampled = () => strings(LOADOUT_COPY).map((s) => s.replace(/ARG\d+/g, ''));
  const literals = () => sourceStrings(read('src/constants/loadoutCopy.js'));
  // No count of battles, stage, level or record fact (D4; A4 fills the record slot): the A1 list less "games", since
  // "both games" counts nothing, and with the boards' "record facts · later" slot named.
  const GROWTH = [/\d/, /\bstages?\b/i, /\bbattles\b/i, /\blevels?\b/i, /\bxp\b/i, /\bthresholds?\b/i, /\bwins?\b/i, /\blosses\b/i, /\bmastery\b/i, /\bprogress/i, /record facts/i];
  const growthIn = (strs) => strs.flatMap((s) => GROWTH.filter((re) => re.test(s)).map((re) => `${re.source}: ${s}`));
  const pick = (path) => path.split('.').reduce((o, k) => o[k], LOADOUT_COPY);
  const sample = (v) => (typeof v === 'function' ? v(...Array.from({ length: v.length }, (_, i) => `ARG${i}`)) : v);

  it('the table is a copy table of this guard, imports nothing, and holds no count, stage, level or record fact', () => {
    expect(COPY_TABLES).toContain('src/constants/loadoutCopy.js');
    expect(read('src/constants/loadoutCopy.js')).not.toMatch(/^\s*import\b/m);
    expect(literals().length).toBeGreaterThan(30);
    expect(growthIn([...literals(), ...sampled()])).toEqual([]);
  });

  it('"next deploy" is said in exactly the BaggerBomb strings (FD-1), never in a League one', () => {
    const BAGGERBOMB = ['tags.next', 'lines.next', 'lines.running', 'nextCarries', 'contextNext', 'footnoteBaggerbomb'];
    const saying = [];
    const walk = (v, at) => {
      if (typeof v === 'string' || typeof v === 'function') { if (/next deploy/i.test(String(sample(v)))) saying.push(at); return; }
      for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
    };
    walk(LOADOUT_COPY, '');
    expect(saying.sort()).toEqual([...BAGGERBOMB].sort());
    for (const key of ['leagueLocked', 'leagueOpen', 'leagueEyebrow', 'trainingTitle', 'trainingWhere', 'contextOpen', 'contextLocked', 'lines.locked', 'lines.open', 'lockedEquip', 'lockedEquipNote']) {
      expect(String(sample(pick(key))), key).not.toMatch(/next deploy/i);
    }
  });

  it('FD-1\'s pin, moved: the BaggerBomb footnote is the founder\'s line, N3 made per game', () => {
    expect(LOADOUT_COPY.footnoteBaggerbomb).toBe('Applies to the next deploy · a game already running keeps the armor it deployed with.');
    expect(LOADOUT_COPY.contextNext).toBe('applies to the next deploy');
    expect(LOADOUT_COPY.context('BaggerBomb')).toBe('Choosing armor for BaggerBomb');
    expect(LOADOUT_COPY.equipFor('Trend Follower', 'BaggerBomb')).toBe('Equip Trend Follower for BaggerBomb');
  });

  it('FD-3: a lock always says why and until when, with the real date passed in; the open line says when it locks', () => {
    // founder ruling Q3 (Nov 7 2026): "Locked until the week is scored, after the close on {day date}", the date only
    expect(LOADOUT_COPY.lines.locked('Fri Nov 6')).toBe('Locked until the week is scored, after the close on Fri Nov 6.');
    expect(LOADOUT_COPY.lines.lockedUndated).toBe('Locked until the week is scored.');
    expect(LOADOUT_COPY.lines.open).toBe('Open until you register for next week. It locks then.');
    expect(LOADOUT_COPY.leagueLocked('Fri Nov 6')).toBe('Locked until the week is scored, after the close on Fri Nov 6');
    expect(LOADOUT_COPY.contextLocked('Fri Nov 6')).toBe('locked until the week is scored, after the close on Fri Nov 6');
    expect(LOADOUT_COPY.lockedEquip).toBe('Locked until the week is scored');
    expect(LOADOUT_COPY.lockedEquipNote('Fri Nov 6')).toBe('After the close on Fri Nov 6. Try sets on; nothing changes until then.');
    // A2R-3 (a): a game on the ranked record locks League in A1's words, with no date
    expect([LOADOUT_COPY.lines.lockedBattle, LOADOUT_COPY.contextLockedBattle, LOADOUT_COPY.lockedEquipBattle])
      .toEqual(['Locked while a game is running.', 'locked while a game is running', 'Locked while a game is running']);
    for (const key of ['lines.locked', 'lines.lockedUndated', 'lines.lockedBattle', 'leagueLocked', 'contextLocked', 'contextLockedBattle', 'lockedEquip', 'lockedEquipBattle', 'lockedEquipNoteBattle']) {
      expect(String(sample(pick(key))), key).not.toMatch(/next deploy/i);
    }
  });

  it('A2R-3 (b): the refused BaggerBomb deploy says what failed and to try again, nothing more', () => {
    expect(LOADOUT_COPY.deployCloneFailed).toBe('Couldn’t start the BaggerBomb game · try again');
  });

  it('the boards\' #6 reversed: no book is "No book · open market", and nothing says Deploy waits for one', () => {
    expect(LOADOUT_COPY.noBook).toBe('No book · open market');
    expect([...literals(), ...sampled()].filter((s) => /waits for a book|needs a book/i.test(s))).toEqual([]);
  });

  it('every function takes names or a date the caller formats: the book\'s count arrives as words (HUB_COPY.loadout.names)', () => {
    const fns = [];
    const walk = (v, at) => {
      if (typeof v === 'function') { fns.push([at, v.length]); return; }
      if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
    };
    walk(LOADOUT_COPY, '');
    for (const [at, n] of fns) expect(n, at).toBeLessThanOrEqual(2);
    expect(LOADOUT_COPY.book(HUB_COPY.loadout.names(12))).toBe('Book · 12 names');
  });

  it('the rows bite: a battle count, a waiting Deploy and a League "next deploy" planted in the table are each caught', () => {
    const code = read('src/constants/loadoutCopy.js');
    const from = "  set: 'Set',";
    expect(code.split(from), 'the plant\'s anchor moved').toHaveLength(2);
    expect(growthIn(sourceStrings(code.replace(from, "  set: 'Set · 24 battles',")))).not.toEqual([]);
    expect(sourceStrings(code.replace(from, "  set: 'Deploy waits for a book',")).filter((s) => /waits for a book/i.test(s))).not.toEqual([]);
    expect(/next deploy/i.test('Open · the next deploy wears it')).toBe(true);
  });
});

// The portfolio hub's slice 3 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §2, §5, PH-5, PH-18; Amendment A
// PH-26): the book layout's own words, exactly. Its table of its own (PORTFOLIO_HUB_COPY) is read by every row above through the table's
// source literals; these pin each string, and the words the spec keeps out of this build.
describe('slice 3: the book layout\'s words, exactly (spec §5)', () => {
  const BOOK = PORTFOLIO_HUB_COPY;
  it('the four tab labels, in order, and the tablist\'s name (the phone\'s today, the design\'s)', () => {
    expect([BOOK.tabs.overview, BOOK.tabs.ideas, BOOK.tabs.setups, BOOK.tabs.partnership]).toEqual(['Overview', 'Ideas', 'Setups', 'Partnership']);
    expect(BOOK.tabs.listLabel).toBe('Command Center sections');
    expect(BOOK.tabs.listLabel).toBe(HUB_COPY.phoneTabs.listLabel);
    expect(Object.keys(BOOK.tabs).sort()).toEqual(['ideas', 'listLabel', 'overview', 'partnership', 'setups']);
  });

  it('"Needs you", the strip\'s name (the design\'s), and the loadout\'s sheet title, the word its opener already says ("… Open loadout")', () => {
    expect(BOOK.needsYou).toBe('Needs you');
    expect(BOOK.loadoutSheet).toBe('Loadout');
    expect(BOOK.loadoutSheet).toBe(HUB_COPY.phoneTabs.loadout);
    expect(HUB_COPY.strip.openLoadoutLabel('A', 'B')).toBe('A. B. Open loadout');
    // Slice 4 added the Ideas and Partnership tabs' words, the three sheets' and the named lines (pinned in the slice 4 rows below); slice 5
    // the Setups tab's and the header's (pinned in the slice 5 rows below).
    expect(Object.keys(BOOK).sort()).toEqual(['agentSheet', 'archetypeSheet', 'band', 'deskRowLabel', 'header', 'ideas', 'loadoutSheet', 'named', 'needsYou', 'partnership', 'result', 'setups', 'tabs']);
    // Review S3W-4: a desk row's screen-reader name in the hub names the tab it opens; the row's own words come first, as the screen's.
    expect(BOOK.deskRowLabel('Trend Follower’s desk', 'held 2', BOOK.tabs.setups)).toBe('Trend Follower’s desk · held 2. Open Setups');
    expect(BOOK.deskRowLabel('Atlas’s desk', 'held 6', BOOK.tabs.ideas)).toBe('Atlas’s desk · held 6. Open Ideas');
  });

  it('none of the words this build never uses, and no "Shadow": "Setups" is the one setup word, a tab\'s label (and slice 4\'s door to it)', () => {
    const words = strings(BOOK);
    const NEVER = [/\bstops?\b/i, /\btargets?\b/i, /\bplans?\b/i, /\bstrateg(y|ies)\b/i, /\btests?\b/i, /\bshadow\b/i, /\bprogress mark\b/i];
    expect(words.filter((s) => NEVER.some((re) => re.test(s)))).toEqual([]);
    // Amendment B PH-31: the tab's name, "Setups", and "Open Setups" (the archetype's sheet's door to it) are outside §5's barred words.
    expect(words.filter((s) => /\bsetups?\b/i.test(s))).toEqual(['Setups', 'Open Setups']);
    // The rows bite: a planted word is caught.
    expect(['Sold at its stop', 'Setups', 'Shadow desk'].filter((s) => NEVER.some((re) => re.test(s)))).toEqual(['Sold at its stop', 'Shadow desk']);
  });
});

// The portfolio hub's slice 2 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §5, PH-4, PH-5; Amendment C PH-37 to
// PH-41): the band's own words, exactly. Everything else the band draws is the server's (the view's names, strip text and split text).
describe('slice 2: the band\'s words, exactly (spec §5; Amendment C PH-38, PH-39)', () => {
  const BAND = PORTFOLIO_HUB_COPY.band;
  it('the fallbacks, the two roles, and the region\'s and the figures\' names; no word beside a use (Amendment J PH-106)', () => {
    expect(Object.keys(BAND).sort()).toEqual(['agentFallback', 'agentFigure', 'agentRole', 'archetypeFallback', 'archetypeFallbackMid', 'archetypeFigure', 'archetypeRole', 'label', 'openHalf']);
    expect(BAND.agentFallback).toBe('Your agent');
    expect(BAND.archetypeFallback).toBe('Your archetype');
    expect(BAND.archetypeFallbackMid).toBe('your archetype');
    expect(BAND.agentRole).toBe('your research partner');
    // Review S2G-9: the hero's role line, moved to the band (spec §6 "one pinned string moves"): its own table, the same words.
    expect(BAND.agentRole).toBe(HUB_COPY.shadow.role);
    // Amendment F PH-68: "short-term slot", never "short slot" ("short" alone reads as short selling).
    expect(BAND.archetypeRole).toBe('runs your short-term slot');
    expect(BAND.label('Atlas', 'Trend Follower')).toBe('Atlas and Trend Follower');
    expect(BAND.agentFigure('Atlas', HUB_COPY.shadow.states.ambient)).toBe('Atlas — ambient');
    expect(BAND.archetypeFigure('Trend Follower', HUB_COPY.shadow.states.still)).toBe('Trend Follower in its armor — still');
    // Amendment J PH-106: the split bar draws each desk's `use.text` as given ("83% in use", "All in use"); the hub's own "in use" is gone.
    expect(Object.hasOwn(BAND, 'inUse')).toBe(false);
  });

  // PH-4: the band may put the agent's name beside counts and states of ideas the book backs; no sentence says the agent reads, learns
  // from or uses ideas. The fences above sample the copy with placeholder arguments, which cannot see a real name, so this row calls
  // every band string with one — the hub's agent "Atlas", the book's "Trend Follower" — and with the fallbacks.
  // (The split's "in use" is the view's own `use.text` since Amendment J PH-106, not the band's copy; "uses" is caught by the idea word
  // itself: the band's copy names no idea.)
  const CLAIM = /\b(?:learn(?:s|ed|ing)?|reads?|studies|remembers?)\b/i;
  it('with a real agent name and the fallbacks: no "Shadow", no word the build never uses, no banned claim, and no sentence about ideas at all', () => {
    const sample = [];
    for (const [agent, archetype] of [['Atlas', 'Trend Follower'], [BAND.agentFallback, BAND.archetypeFallback]]) {
      for (const state of Object.values(HUB_COPY.shadow.states)) sample.push(BAND.agentFigure(agent, state), BAND.archetypeFigure(archetype, state));
      sample.push(BAND.label(agent, archetype));
    }
    sample.push(BAND.agentRole, BAND.archetypeRole, BAND.agentFallback, BAND.archetypeFallback, BAND.archetypeFallbackMid, BAND.label('Atlas', BAND.archetypeFallbackMid));
    expect(sample.filter((s) => s.includes('Atlas')).length).toBeGreaterThan(3);
    const NEVER = [/\bshadow\b/i, /\bstops?\b/i, /\btargets?\b/i, /\bplans?\b/i, /\bstrateg(y|ies)\b/i, /\btests?\b/i, /\bprogress mark\b/i, /\bsetups?\b/i];
    expect(sample.filter((s) => NEVER.some((re) => re.test(s)))).toEqual([]);
    expect(sample.filter((s) => /\bideas?\b/i.test(s) || CLAIM.test(s))).toEqual([]);
    // The fence bites: a sentence that pairs the name with ideas, or says it reads them, is caught.
    expect(['Atlas reads your ideas', 'Atlas learns from 2 ideas', 'Shadow and Trend Follower'].filter((s) => /\bideas?\b/i.test(s) || CLAIM.test(s) || NEVER.some((re) => re.test(s)))).toHaveLength(3);
  });
});

// The portfolio hub's slice 4 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §2, §4 slice 4, §5, PH-4, PH-6; Amendment
// D PH-50 to PH-52): the Ideas and Partnership tabs' words, the three sheets' and the named lines, exactly. Everything about an idea, a desk
// or a story is the view's or the story's; these are the names around it.
describe('slice 4: the Ideas and Partnership tabs\' words, the sheets\' and the named lines, exactly (spec §5; Amendment D PH-50)', () => {
  const BOOK = PORTFOLIO_HUB_COPY;
  it('the Ideas tab\'s section names and its Explore door (the Search page\'s own word), the Partnership tab\'s History', () => {
    expect(Object.keys(BOOK.ideas).sort()).toEqual(['beingWorked', 'considered', 'explore', 'finished', 'ideaHeading', 'inPortfolio', 'inPortfolioEmpty']);
    expect([BOOK.ideas.beingWorked, BOOK.ideas.inPortfolio, BOOK.ideas.finished, BOOK.ideas.considered]).toEqual(['Being worked', 'In the portfolio', 'Finished', 'What each desk considered']);
    expect(BOOK.ideas.explore).toBe('Explore');
    // Amendment G PH-79: "In the portfolio" with nothing held.
    expect(BOOK.ideas.inPortfolioEmpty).toBe('Nothing held right now.');
    // The idea's heading over its built detail: the Idea book's own side panel's ("{slot} · {names}"), with the server's slot names
    // since Practice Field B7 ("Medium-term", "Long-term").
    expect(BOOK.ideas.ideaHeading('Medium-term', 'XOM · CVX')).toBe('Medium-term · XOM · CVX');
    expect(BOOK.ideas.ideaHeading('Long-term', '')).toBe('Long-term');
    // "Work an idea" is today's research door's own word, not a second one.
    expect(HUB_COPY.research.door.work).toBe('Work an idea');
    expect(Object.keys(BOOK.partnership)).toEqual(['history']);
    expect(BOOK.partnership.history).toBe('History');
  });

  it('the result sheet: the Idea book\'s ResultSheet\'s own words — its name, its eyebrow, its ended line and "Not measurable"', () => {
    expect(Object.keys(BOOK.result).sort()).toEqual(['ended', 'eyebrow', 'label', 'notMeasurable']);
    expect(BOOK.result.label).toBe('Finished idea result');
    expect(BOOK.result.eyebrow('Short-term · 10 sessions')).toBe('Finished · Short-term · 10 sessions');
    expect(BOOK.result.ended('Ran its 10 sessions', '16 Dec')).toBe('Ran its 10 sessions · 16 Dec');
    expect(BOOK.result.ended('Settled early by the manager', null)).toBe('Settled early by the manager');
    expect(BOOK.result.notMeasurable).toBe('Not measurable');
  });

  it('the agent\'s sheet and the archetype\'s sheet: their titles, sections and doors', () => {
    // The cleanup after the flip (review CF-16): the agent's sheet's old heading, drawn nowhere since the brief's own heading replaced
    // it, is gone, and its pin with it.
    expect(Object.keys(BOOK.agentSheet).sort()).toEqual(['desk', 'openIdeas', 'title', 'worthExploring']);
    expect(Object.hasOwn(BOOK.agentSheet, 'brief')).toBe(false);
    expect(BOOK.agentSheet.title).toBe('Your research partner');
    expect([BOOK.agentSheet.worthExploring, BOOK.agentSheet.desk, BOOK.agentSheet.openIdeas]).toEqual(['Worth exploring', 'Its desk', 'Open Ideas']);
    expect(Object.keys(BOOK.archetypeSheet).sort()).toEqual(['desk', 'openSetups', 'title']);
    expect([BOOK.archetypeSheet.title, BOOK.archetypeSheet.desk, BOOK.archetypeSheet.openSetups]).toEqual(['Who runs your short-term slot', 'Its desk', 'Open Setups']);
    // The doors name the tabs they open.
    expect(BOOK.agentSheet.openIdeas).toBe(`Open ${BOOK.tabs.ideas}`);
    expect(BOOK.archetypeSheet.openSetups).toBe(`Open ${BOOK.tabs.setups}`);
    // The five's own two, for a player who has them: the door to Ideas is the one to Plans then (BookSheets.jsx).
    expect(PLANS_HUB_COPY.pilot.openPlans).toBe(`Open ${PLANS_HUB_COPY.tab}`);
    expect(MONITOR_COPY.section.open).toBe(`Open ${MONITOR_COPY.section.name}`);
  });

  it('the band\'s two halves: one name each, the design\'s, ending "Open"', () => {
    expect(BOOK.band.openHalf('Atlas', 'your research partner', 'held 6')).toBe('Atlas, your research partner. held 6. Open');
    expect(BOOK.band.openHalf('Trend Follower', BOOK.band.archetypeRole, null)).toBe('Trend Follower, runs your short-term slot. Open');
    expect(BOOK.band.openHalf('Your agent', null, null)).toBe('Your agent. Open');
  });

  it('PH-50: the three lines a book owner reaches name the agent, or "your agent"; today\'s three say "Shadow" and stay today\'s', () => {
    expect(Object.keys(BOOK.named).sort()).toEqual(['agentFallback', 'armoryCentre', 'deployTitle', 'huddleEyebrow']);
    expect(BOOK.named.agentFallback).toBe('your agent');
    expect(BOOK.named.deployTitle('Atlas')).toBe('Send Atlas into a game');
    expect(BOOK.named.deployTitle(BOOK.named.agentFallback)).toBe('Send your agent into a game');
    expect(BOOK.named.armoryCentre('Atlas')).toBe('Atlas · fitted preview');
    expect(BOOK.named.armoryCentre(BOOK.band.agentFallback)).toBe('Your agent · fitted preview');
    expect(BOOK.named.huddleEyebrow('Atlas')).toBe('Huddle with Atlas');
    expect(BOOK.named.huddleEyebrow(BOOK.named.agentFallback)).toBe('Huddle with your agent');
    // Today's, unchanged (the book layout's lines are each one of today's with the name in Shadow's place).
    expect([HUB_COPY.deploy.title, ARMORY_COPY.centre, HUB_COPY.huddle.sheetEyebrow]).toEqual(['Send Shadow into a game', 'Your Shadow · fitted preview', 'Huddle with Shadow']);
    expect(BOOK.named.deployTitle('Shadow')).toBe(HUB_COPY.deploy.title);
    expect(BOOK.named.huddleEyebrow('Shadow')).toBe(HUB_COPY.huddle.sheetEyebrow);
  });

  // PH-4: nothing says the agent reads, learns from or uses ideas. Called with a real name ("Atlas") and with the fallbacks: no "Shadow",
  // no word the build never uses, no banned claim, and no line that puts the agent's name beside ideas.
  const CLAIM = /\b(?:learn(?:s|ed|ing)?|reads?|studies|remembers?|uses?|used)\b/i;
  it('with a real agent name and the fallbacks: no "Shadow", no barred word, no claim, and the agent\'s name never beside ideas', () => {
    const sample = [];
    for (const name of ['Atlas', BOOK.named.agentFallback, BOOK.band.agentFallback]) {
      sample.push(BOOK.named.deployTitle(name), BOOK.named.armoryCentre(name), BOOK.named.huddleEyebrow(name), BOOK.band.openHalf(name, BOOK.band.agentRole, 'held 6'));
    }
    sample.push(...strings(BOOK.ideas), ...strings(BOOK.partnership), ...strings(BOOK.result), ...strings(BOOK.agentSheet), ...strings(BOOK.archetypeSheet));
    sample.push(BOOK.ideas.ideaHeading('Medium-term', 'XOM · CVX'), BOOK.result.eyebrow('Short-term · 10 sessions'), BOOK.result.ended('Ran its 10 sessions', '16 Dec'));
    expect(sample.filter((s) => s.includes('Atlas')).length).toBe(4);
    const NEVER = [/\bshadow\b/i, /\bstops?\b/i, /\btargets?\b/i, /\bplans?\b/i, /\bstrateg(y|ies)\b/i, /\btests?\b/i, /\bprogress mark\b/i];
    expect(sample.filter((s) => NEVER.some((re) => re.test(s)))).toEqual([]);
    expect(sample.filter((s) => CLAIM.test(s))).toEqual([]);
    expect(sample.filter((s) => /Atlas|your agent/i.test(s) && /\bideas?\b/i.test(s))).toEqual([]);
    // The fence bites.
    expect(['Atlas uses your ideas', 'Send Shadow into a game', 'Atlas remembers it'].filter((s) => CLAIM.test(s) || NEVER.some((re) => re.test(s)))).toHaveLength(3);
  });
});

// The portfolio hub's slice 5 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §4 slice 5, §5, PH-7, PH-11, PH-16;
// Amendment D PH-45, PH-49): the Setups tab's own words and the header's market state, exactly. Everything else the Setups panel draws is
// the view's (the desk's name, its idea's names, day, call and sentences, its note and its drafts) or the Idea book's own Desks content.
// PH-45: a fixed label beside a server figure is the hub's own copy, pinned here; every figure and every name stays the server's.
describe('slice 5: the Setups tab\'s words and the header\'s market state, exactly (spec §5; Amendment D PH-45, PH-49)', () => {
  const S = PORTFOLIO_HUB_COPY.setups;
  const H = PORTFOLIO_HUB_COPY.header;
  it('the heading line and who runs the short-term slot, with a real archetype name and with the band\'s fallback', () => {
    // The round before the flip (integration Q-1): the call's caption left this table; the panel draws IDEA_BOOK_COPY.afterClose itself.
    expect(Object.keys(S).sort()).toEqual(['heading', 'runsLabel', 'runsSep']);
    expect(S.heading('Trend Follower')).toBe('Trend Follower’s desk: what it holds, what it wrote and what it considered.');
    expect(S.heading(PORTFOLIO_HUB_COPY.band.archetypeFallback)).toBe('Your archetype’s desk: what it holds, what it wrote and what it considered.');
    expect(S.runsLabel).toBe('Runs your short-term slot');
    expect(S.runsSep).toBe(' · ');
    // The line is drawn in its two parts and the name (review S5T-7: no whole-line function nothing calls); the parts make the prompt's line.
    expect(`${S.runsLabel}${S.runsSep}Trend Follower`).toBe('Runs your short-term slot · Trend Follower');
    expect(`${S.runsLabel}${S.runsSep}${PORTFOLIO_HUB_COPY.band.archetypeFallback}`).toBe('Runs your short-term slot · Your archetype');
    // The band's role, at the head of a line (one source for the words, two places).
    const role = PORTFOLIO_HUB_COPY.band.archetypeRole;
    expect(S.runsLabel).toBe(`${role[0].toUpperCase()}${role.slice(1)}`);
  });

  it('the heading\'s desk name is the server\'s own desk name, with a name and with the fallback (display agreement, BUILD_RULES §9)', async () => {
    const { DESK_NAMES } = await import('../../../api/_utils/practiceField/bookViewCopy.js');
    expect(S.heading('Trend Follower').startsWith(`${DESK_NAMES.archetype('Trend Follower').name}:`)).toBe(true);
    expect(S.heading(PORTFOLIO_HUB_COPY.band.archetypeFallback).startsWith(`${DESK_NAMES.archetype(null).name}:`)).toBe(true);
  });

  it('no caption and no sale here: the call\'s caption is the Idea book\'s own IDEA_BOOK_COPY.afterClose, the sale the view\'s sentence', () => {
    // The round before the flip (integration Q-1): the hub's copy of the caption and its equality pin are gone; the panel takes the
    // Idea book's words themselves (CommandCenterHub.bookSetups.jsdom.test.jsx pins the drawn caption to them).
    expect(Object.hasOwn(S, 'callCap')).toBe(false);
    // Review S5G-1: the sale is drawn as the Idea book's Desks content draws it, from the view's words alone.
    expect(Object.hasOwn(S, 'selling')).toBe(false);
  });

  it('the header\'s two market words (Amendment F PH-65, replacing PH-49\'s three), and nothing else in its table', () => {
    expect(H).toEqual({ marketOpen: 'Market open', marketClosed: 'Market closed' });
    expect(HUB_COPY.header.eyebrow('Friday, November 27', H.marketOpen)).toBe('Friday, November 27 · Market open');
    // The phone's short date (PH-61) beside the word.
    expect(HUB_COPY.header.eyebrow('Fri 27 Nov', H.marketClosed)).toBe('Fri 27 Nov · Market closed');
  });

  it('with real names and the fallbacks: no "Shadow", no word the build never uses, no "Change", and no sentence about ideas', () => {
    const sample = [H.marketOpen, H.marketClosed, S.runsLabel, S.runsSep];
    for (const name of ['Trend Follower', PORTFOLIO_HUB_COPY.band.archetypeFallback]) {
      sample.push(S.heading(name), `${S.runsLabel}${S.runsSep}${name}`);
    }
    const NEVER = [/\bshadow\b/i, /\bstops?\b/i, /\btargets?\b/i, /\bplans?\b/i, /\bstrateg(y|ies)\b/i, /\btests?\b/i, /\bprogress mark\b/i, /\bsetups?\b/i, /\bChange\b/, /\bUp next\b/i];
    expect(sample.filter((s) => NEVER.some((re) => re.test(s)))).toEqual([]);
    expect(sample.filter((s) => /\bideas?\b/i.test(s) || /\b(?:learn(?:s|ed|ing)?|reads?|studies|remembers?)\b/i.test(s))).toEqual([]);
    // The fence bites: the design's words for this tab are caught.
    expect(['What Trend Follower is testing, what is up next, and the strategies in its playbook.', 'Change', 'Shadow desk'].filter((s) => NEVER.some((re) => re.test(s)))).toHaveLength(3);
  });
});

// The round before the flip (Amendment F PH-68, the founder's walk): wherever the hub writes the archetype's role it says "short-term slot",
// never "short slot" ("short" alone reads as short selling). The server's slot names ("Short-term", "Medium-term", "Long-term" since
// Practice Field B7) are the Practice Field's and are not the hub's strings.
/** Every string a module holds: its literals, its template parts and its JSX text, from the parse (so a comment never counts). */
const stringsOf = (code) => {
  const out = [];
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Literal' && typeof node.value === 'string') out.push(node.value);
    if (node.type === 'TemplateElement') out.push(node.value.cooked ?? node.value.raw);
    if (node.type === 'JSXText') out.push(node.value);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end' || k === 'loc') continue;
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(parseModule(code));
  return out;
};

describe('PH-68: the archetype\'s role is "short-term slot" wherever the hub writes it, and no hub string says "short slot"', () => {
  const SHORT_SLOT = /\bshort slot\b/i;

  it('every hub string that names the archetype\'s role, word for word: the band, the archetype\'s sheet, the Setups line, the half\'s spoken name', () => {
    expect(PORTFOLIO_HUB_COPY.band.archetypeRole).toBe('runs your short-term slot');
    expect(PORTFOLIO_HUB_COPY.archetypeSheet.title).toBe('Who runs your short-term slot');
    expect(`${PORTFOLIO_HUB_COPY.setups.runsLabel}${PORTFOLIO_HUB_COPY.setups.runsSep}Trend Follower`).toBe('Runs your short-term slot · Trend Follower');
    expect(PORTFOLIO_HUB_COPY.band.openHalf('Trend Follower', PORTFOLIO_HUB_COPY.band.archetypeRole, 'held 2')).toBe('Trend Follower, runs your short-term slot. held 2. Open');
  });

  it('no string in any hub file or copy table says "short slot"', () => {
    const files = [...hubSourceFiles(), ...COPY_TABLES];
    expect(files.length).toBeGreaterThan(50);
    const hits = files.flatMap((rel) => stringsOf(read(rel)).filter((s) => SHORT_SLOT.test(s)).map((s) => `${rel}: ${clip(s)}`));
    expect(hits).toEqual([]);
    // The scan bites: a literal, a template part and JSX text are each found; a comment is not.
    expect(stringsOf("const a = 'runs your short slot';").filter((s) => SHORT_SLOT.test(s))).toHaveLength(1);
    expect(stringsOf('const b = (n) => `${n} runs your Short slot`;').filter((s) => SHORT_SLOT.test(s))).toHaveLength(1);
    expect(stringsOf('const c = <p>Who runs your short slot</p>;').filter((s) => SHORT_SLOT.test(s))).toHaveLength(1);
    expect(stringsOf('// who runs the short slot\nconst d = 1;').filter((s) => SHORT_SLOT.test(s))).toHaveLength(0);
  });
});

// Amendment J PH-106 (Practice Field B7): the split bar draws each desk's `use.text` as the server wrote it ("83% in use", "All in use").
// The hub's own "in use" is gone, and the hub composes no words around the server's text (the build prompt's §2). The drawn rows
// (CommandCenterHub.bookBand.jsdom.test.jsx, "Amendment J PH-106") pin the words on screen whatever the code's shape; these two pin the
// source: no hub string says "in use", and every read of a desk's `use.text` is drawn alone, the only child of its element. A read held
// anywhere else (a template, a "+", a call, an attribute, a variable such as `const t = part.use.text`) is caught by its holder. Outside
// this scan: a read through an alias of the use object (`const u = p.use; u.text`, as the band's model reads it to check it) or a
// destructure; the drawn rows are the guard for those (the review's B7F-L3-5).
describe('Amendment J PH-106: no hub string says "in use", and every read of a desk\'s use.text is drawn alone', () => {
  const IN_USE = /\bin use\b/i;
  it('no string in any hub file or copy table says "in use": the words are the view\'s', () => {
    const files = [...hubSourceFiles(), ...COPY_TABLES];
    expect(files.length).toBeGreaterThan(50);
    const hits = files.flatMap((rel) => stringsOf(read(rel)).filter((s) => IN_USE.test(s)).map((s) => `${rel}: ${clip(s)}`));
    expect(hits).toEqual([]);
    // The scan bites: the old copy function's template, a literal and JSX text are each found; a comment is not.
    expect(stringsOf('const a = { inUse: (pct) => `${pct} in use` };').filter((s) => IN_USE.test(s))).toHaveLength(1);
    expect(stringsOf("const b = 'All in use';").filter((s) => IN_USE.test(s))).toHaveLength(1);
    expect(stringsOf('const c = <span>{pct} in use</span>;').filter((s) => IN_USE.test(s))).toHaveLength(1);
    expect(stringsOf('// 83% in use\nconst d = 1;').filter((s) => IN_USE.test(s))).toHaveLength(0);
  });

  /** Every read of a desk's use text (`….use.text` or `….use?.text`) in a module, each named by what holds it. */
  const useTextReads = (code) => {
    const out = [];
    const isProp = (node, name) => node?.type === 'MemberExpression' && !node.computed && node.property?.type === 'Identifier' && node.property.name === name;
    const walk = (node, parents) => {
      if (!node || typeof node.type !== 'string') return;
      if (isProp(node, 'text') && isProp(node.object, 'use')) {
        let i = parents.length - 1;
        while (i >= 0 && parents[i].type === 'ChainExpression') i -= 1;
        const holder = parents[i];
        const grand = parents[i - 1];
        const bare = holder?.type === 'JSXExpressionContainer' && (grand?.type === 'JSXElement' || grand?.type === 'JSXFragment');
        // Alone: every other child of its element is white space only (no words or values drawn beside it).
        const alone = bare && grand.children.every((c) => c === holder || (c.type === 'JSXText' && !c.value.trim()));
        out.push(bare ? (alone ? 'JSX child' : 'JSX child beside others') : holder?.type ?? 'none');
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'start' || k === 'end' || k === 'loc') continue;
        if (Array.isArray(v)) v.forEach((c) => walk(c, [...parents, node]));
        else if (v && typeof v.type === 'string') walk(v, [...parents, node]);
      }
    };
    walk(parseModule(code), []);
    return out;
  };

  it('every read of a desk\'s use.text in a hub file is a JSX child alone: no template, no "+", no copy function, no words beside it', () => {
    const reads = hubSourceFiles().flatMap((rel) => useTextReads(read(rel)).map((where) => `${rel}: ${where}`));
    // Reached: the split bar's own line reads it (a scan that finds no read proves nothing).
    expect(reads).toContain(`${DIR}/BookBand.jsx: JSX child`);
    expect(reads.filter((r) => !r.endsWith(': JSX child'))).toEqual([]);
    // The scan bites: a template, a "+", a copy function and a spoken label are each caught; the bare child, optional or not, is not.
    expect(useTextReads('const a = <span>{`${part.use.text} in use`}</span>;')).toEqual(['TemplateLiteral']);
    expect(useTextReads("const b = <span>{part.use.text + ' now'}</span>;")).toEqual(['BinaryExpression']);
    expect(useTextReads('const c = <span>{COPY.inUse(part.use?.text)}</span>;')).toEqual(['CallExpression']);
    expect(useTextReads('const d = <span aria-label={part.use.text} />;')).toEqual(['JSXExpressionContainer']);
    expect(useTextReads('const e = <span>{part.use?.text}</span>;')).toEqual(['JSX child']);
    expect(useTextReads('const f = <span>{part.use.text}</span>;')).toEqual(['JSX child']);
    expect(useTextReads('const g = <span>\n  {part.use.text}\n</span>;')).toEqual(['JSX child']);
    // Words or values beside it in its element are caught (the review's B7F-L3-5), as is a held variable.
    expect(useTextReads('const h = <span>{part.use.text}{COPY.x}</span>;')).toEqual(['JSX child beside others']);
    expect(useTextReads('const i = <span>{BOOK.prefix} {part.use.text}</span>;')).toEqual(['JSX child beside others']);
    expect(useTextReads('const j = <span>{part.use.text} in use</span>;')).toEqual(['JSX child beside others']);
    expect(useTextReads('const t = part.use.text;')).toEqual(['VariableDeclarator']);
  });
});

// The Plans tab (the go of 22 Dec 2026, ruling 10; session 2's go of 23 Dec 2026, section 3): the founder has these as drafts, or approved
// them word for word, and may reword any, so a reword is a change to these rows and to nothing else. The counts are filled in, so no new number is written.
describe('the Plans tab: its lines, exactly', () => {
  it('every line of the table, and none beside them', () => {
    const { pilot: { following, ...pilot }, countSpoken, direction: { used, ...direction }, run: { ready, ...run }, board: { toChoose, wrongIf, leaves, ...board }, chart: { average, high, low, highAndLow, from, restated, found, label, step, reports, watches, none, ...chart }, page: { startedFrom, ...page }, opening: { offered, ...typed }, ...rest } = PLANS_HUB_COPY;
    expect({ ...rest, pilot, direction, run, board, chart, page }).toEqual({
      tab: 'Plans',
      nothingBought: 'Nothing has been bought',
      noPlansYet: 'No plans yet. Give your agents a direction to start.',
      dropped: 'The connection dropped. This is the last update we have.',
      failed: 'Something went wrong with the research.',
      retry: 'Try again',
      loading: 'Loading your plans.',
      notice: { due: 'There is a short note to read before you give a direction.', read: 'Read the note', notReady: 'Plans are not open for you yet.', dropped: 'The connection dropped. Try again.' },
      pilot: {
        lead: 'Your agents research plans, and you choose which to follow.',
        noneFollowed: 'You are not following any plans yet.',
        openPlans: 'Open Plans',
        noFinishedIdeas: 'No finished ideas yet.',
        noSetups: 'No setups yet.',
      },
      updates: { label: 'Updates', none: 'No updates yet.' },
      direction: {
        title: 'Give your agents a direction', example: 'For example: power for data centers', find: 'Find plans', offers: 'Or pick one',
        bothUsed: 'You used both directions today. You can give another tomorrow.',
      },
      run: {
        label: 'Your agents at work',
        stages: { reading: 'Reading your direction', finding: 'Looking for companies', filling: 'Building the plans' },
        minutes: 'This can take a few minutes.',
        leave: 'You can leave. It will be here when you come back.',
        stay: 'Keep this page open while your agents work. If you leave, they pick up where they stopped when you come back.',
        parts: { question: 'The question', fact: 'A dated fact', wrongIf: 'What could go wrong', peers: 'Related companies', nextCheck: 'The next check' },
        marks: { done: 'done', open: 'not yet', failed: 'not finished' },
        notFinished: 'Not finished',
        // over the companies a run found and made no plan for (the founder's yes of 29 Dec 2026, letter for letter)
        pick: { several: 'Pick one to make it your next direction.', one: 'You can make it your next direction.' },
      },
      board: {
        arrange: 'Arrange by', sorts: { confidence: 'Confidence', span: 'Time span', risk: 'Risk' },
        confidence: 'Confidence is how much research is behind a plan. It is not the odds of a profit.',
        span: "Time span is how long to follow a plan: until its test ends, or until the company's next report.",
        risk: 'Risk is how much the stock usually moves in a day, next to the rest of the list.',
        spans: { short: 'Short', medium: 'Medium', longer: 'Longer', none: 'No end date yet' },
        fromArchetype: 'Your archetype', notKnown: 'Not known yet', isNew: 'New',
        foot: 'Plans you do not follow leave this list after seven days.',
        noneToChoose: 'No plans to choose from right now.',
      },
      page: { back: 'Back to plans', backToMonitoring: 'Back to Monitoring', follow: 'Follow this plan', stop: 'Stop following', stopAsks: 'Stop following this plan? You cannot follow it again.', keep: 'Keep following', nothingIsBought: 'Nothing is bought.', loading: 'Loading this plan.',
        // The tabs (session 2's go, section 4: approved word for word).
        tabs: { why: 'Why', technical: 'Technical', risks: 'Risks', evidence: 'Evidence', dates: 'Dates' }, whatIsTrue: 'What has to be true', whatItSells: 'What it sells', sources: 'Sources' },
      // The plan page, session 1 (the go of 23 Dec 2026, answer 7): the drafts of the Phase 0 report's item 8, as the go changed them.
      chart: {
        play: 'Play the pattern', playHint: 'Watch it step by step', soFar: 'Play the pattern so far', soFarHint: 'See how far it got',
        pause: 'Pause', pauseHint: 'Tap a step to jump to it', resume: 'Keep playing', again: 'Play it again', againHint: 'Or tap any step', close: 'Back to the plan',
        holds: 'Holds', doesNotHold: 'Does not hold', target: 'Target', stop: 'Stop', lastClose: 'Last close',
        below: 'Below here the idea is wrong', above: 'Above here the idea is wrong',
        risk: 'What could go wrong', riskMeans: 'If that happens, the idea is wrong.',
        loading: 'Loading the chart.', failed: 'The chart could not be loaded.',
        stopAndTarget: 'Stop and target', averages: 'Averages', keyLevels: 'Key levels', keyLevelsAre: 'The plan\'s and the pattern\'s own numbers.',
      },
    });
    // Where a plan's direction started, by the server's code for the place (the go of 24 Dec 2026, Part 4: approved word for word).
    expect(Object.fromEntries(Object.entries(startedFrom).map(([place, line]) => [place, line('The grid is full')]))).toEqual({
      x: 'Started from X: The grid is full', news: 'Started from the news: The grid is full', youtube: 'Started from YouTube: The grid is full',
      reddit: 'Started from Reddit: The grid is full', tiktok: 'Started from TikTok: The grid is full', own_words: 'Started with your own words: The grid is full',
    });
    // The sentence a plan opens with (plain plan ideas, Part A: approved on a card, Dec 27, 2026). The two typed lines, each in its two halves; the
    // offered directions' sentences are held word for word, by the catalogue's own ids, in hub/planOpenings.test.js.
    expect(Object.fromEntries(Object.entries(typed).map(([kind, line]) => [kind, [line.said('The grid is full.'), line.then('Northline Grid')]]))).toEqual({
      thought: ['You said "The grid is full."', 'If you are right, Northline Grid does more business.'],
      area: ['Your direction: "The grid is full."', 'If demand goes up, Northline Grid does more business.'],
    });
    expect(Object.values(offered).every((line) => typeof line === 'function')).toBe(true);
    expect([low(20), highAndLow(20)]).toEqual(['20-session low', '20-session high and low']);
    expect([average(20), average(50), high(20), from('Mon Dec 21'), restated('Wed Aug 12'), found('Mon Dec 14'), reports('NRTL', 'Thu Feb 18')]).toEqual([
      '20-day average', '50-day average', '20-session high', 'From the close on Mon Dec 21.', 'Prices before Wed Aug 12 are restated for a stock split.', 'Setup first found on Mon Dec 14.', 'NRTL reports next on Thu Feb 18.']);
    expect([label('Northline Grid', 60, 'Mon Dec 21'), step(3, 'It closed back above')]).toEqual(['Price chart of Northline Grid, 60 market days to Mon Dec 21.', 'Step 3. It closed back above.']);
    // The small line under a plain sentence (plain plan ideas, Part B: the approved words of Dec 27, 2026, section 3), with the agent's name or the hub's own words for it.
    expect([watches('Astra', 'orders fall for two quarters'), watches('your agent', 'orders fall for two quarters')]).toEqual([
      'What Astra watches for: orders fall for two quarters', 'What your agent watches for: orders fall for two quarters']);
    const [short, broken, latest] = ['This stock\'s price history is too short for the chart.', 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.', 'The chart could not be made from the latest prices.'];
    expect(none).toEqual({
      no_archetype: 'Your agent has no archetype yet, so there is no pattern to show.', archetype_has_no_family: 'Your agent\'s archetype has no pattern to show here yet.',
      too_little_history: short, split_check_too_short: short,
      missing_bar: broken, price_unusable: broken, not_trusted: broken, split_no_exact_ratio: broken, splits_unknown: broken,
      no_bar_tonight: latest, two_nights: latest, split_check_not_held: latest, differs_from_the_row: latest, row_not_understood: latest,
      // A read that was refused, by its code (session 2). "off" has no line: nothing is drawn.
      not_found: latest, plan_not_followed: latest, plan_unreadable: latest, form_not_finished: latest, form_unreadable: latest, form_already_followed: latest,
    });
    expect([countSpoken(3), used(1, 2), toChoose(3), toChoose(0), toChoose(null)]).toEqual([', 3 to choose from', '1 of 2 today', 'To choose from · 3', 'To choose from · 0', 'To choose from']);
    expect([ready(1, 'Water'), ready(3, 'Water')]).toEqual(['1 plan is ready from "Water".', '3 plans are ready from "Water".']);
    expect([wrongIf('orders fall'), leaves('Dec 24')]).toEqual(['Wrong if orders fall', 'Leaves this list Dec 24']);
    expect([1, 2, 5].map(following)).toEqual(['Following 1 plan', 'Following 2 plans', 'Following 5 plans']);
  });

  it('the one that repeats the server\'s is the server\'s; the screen\'s own fallback leaves "Try again" to the link beside it', () => {
    expect(PLANS_HUB_COPY.pilot.noFinishedIdeas).toBe(NO_FINISHED_IDEAS);
    expect(`${PLANS_HUB_COPY.failed} ${PLANS_HUB_COPY.retry}.`).toBe(copyFor('server_error'));
  });
});
