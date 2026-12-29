// api/_utils/offeredDirections/offeredDirectionsImportGuard.test.js
//
// Pilot build S2 — WHAT THIS FOLDER MAY TOUCH, read from the source itself (comments left out, by the house parser):
//   rule 1   code chooses: no model, no request, no vendor
//   rule 6   dark: the one function answers "off" before it looks at what it was handed
//   rule 7   nothing about a player
//   rule 8   one file takes a database, and it writes one collection, create-once
//   rule 11  every line a player can read is in one constants file
//   ruling 7 (23 Dec)  no file here reads a scan collection
//   the importers: each file outside this folder that imports it is named, with what it takes (the mount, 28 Dec 2026)

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { describe, it, expect } from 'vitest';
import { PARSE_OPTIONS, callNamesOf, importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FOLDER = 'api/_utils/offeredDirections/';
// the nightly prices' folder, by a prefix (the setup scan's guard writes it the same way): its files are named after it below
const NIGHTLY = 'api/_utils/dailyBars/';
const CODE = /\.(?:js|jsx|mjs|cjs|ts|tsx)$/;

const TOPS = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.') && !['node_modules', 'docs', 'dist', 'coverage'].includes(d.name)).map((d) => d.name);
const PATHS = TOPS.flatMap((top) => readdirSync(join(ROOT, top), { recursive: true }).map((p) => `${top}/${String(p).replace(/\\/g, '/')}`)).filter((p) => CODE.test(p) && !/(?:^|\/)node_modules\//.test(p));
const read = (path) => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');
const fileOf = (path) => ({ path, name: path.slice(FOLDER.length), text: read(path) });

const OWN = PATHS.filter((p) => p.startsWith(FOLDER)).map(fileOf);
const isTest = (f) => /\.test\.js$/.test(f.name);
const isFixture = (f) => f.name.startsWith('__fixtures__/');
const PRODUCT = OWN.filter((f) => !isTest(f) && !isFixture(f));
const own = (name) => OWN.find((f) => f.name === name);
const code = (f) => stripComments(f.text, f.path);
/** A file's imports, each local one resolved to its path from the repository's root. */
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const outsideOf = (f) => importsOf(f).filter((p) => !p.startsWith(FOLDER));
const naming = (pattern, files = PRODUCT) => files.filter((f) => pattern.test(code(f))).map((f) => f.name);
/** Every piece of quoted text in a file: string literals, and the fixed parts of templates. */
function quotedIn(f) {
  const { tokens } = parse(f.text, { ...PARSE_OPTIONS, plugins: [...PARSE_OPTIONS.plugins], tokens: true });
  return tokens.filter((t) => t.type.label === 'string' || t.type.label === 'template').map((t) => String(t.value ?? '')).filter((v) => v !== '');
}

describe('the folder', () => {
  it('holds these files and no other: a new one is a decision', () => {
    expect(OWN.map((f) => f.name).sort()).toEqual([
      '__fixtures__/fakeDb.js', '__fixtures__/world.js',
      'basis.js', 'basis.test.js', 'catalogue.js', 'catalogue.test.js', 'chooser.js', 'chooser.test.js', 'lines.js', 'mode.js', 'mode.test.js',
      'model.js', 'night.js', 'offeredDirectionsImportGuard.test.js', 'reader.js', 'reader.test.js', 'rule2.js', 'source.js', 'words.js', 'words.test.js',
    ]);
  });
  it('every file is read whole: no import a static reading cannot follow', () => {
    expect(OWN.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
  });
});

describe('what the product files import from outside the folder', () => {
  it('one door for the pure files of other tasks, one reader, and the hash: nothing else', () => {
    expect(Object.fromEntries(PRODUCT.map((f) => [f.name, outsideOf(f)]).filter(([, out]) => out.length > 0))).toEqual({
      'catalogue.js': ['node:crypto'],
      'chooser.js': ['node:crypto'],
      'reader.js': [`${NIGHTLY}factsRun.js`],
      'source.js': [...['facts.js', 'run.js', 'constants.js', 'list.js'].map((name) => `${NIGHTLY}${name}`), 'api/_utils/corporateActionsNotTrusted.js'],
    });
  });
  it('the examined form is not reached: no product file imports the research form, the plans from a direction, a route or the app', () => {
    expect(PRODUCT.flatMap((f) => importsOf(f).filter((p) => /sharedResearch|directionPlans|^api\/forge\/|^src\/|prompt/i.test(p)))).toEqual([]);
    // the control: the catalogue's test does call the form's pure checks, and the same reading sees it
    expect(importsOf(own('catalogue.test.js')).filter((p) => /sharedResearch/.test(p)).length).toBeGreaterThan(3);
  });
  it('ruling 7: no file here reads a scan collection, or names the scan', () => {
    expect(naming(/setup[-_]?scan/i, OWN.filter((f) => f.name !== 'offeredDirectionsImportGuard.test.js'))).toEqual([]);
    expect(OWN.flatMap((f) => importsOf(f).filter((p) => /setupScan/i.test(p)))).toEqual([]);
  });
  it('the fixtures and tests reach the nightly prices through the one door only', () => {
    expect(OWN.filter((f) => importsOf(f).some((p) => p.startsWith(NIGHTLY) || /corporateActionsNotTrusted/.test(p))).map((f) => f.name).sort()).toEqual(['reader.js', 'source.js']);
    expect(OWN.filter(isFixture).flatMap(outsideOf)).toEqual([]);
  });
  it('the tests import the test runner, the house parser, and (the catalogue\'s test only) the form\'s pure checks to ask what the route would do', () => {
    expect(Object.fromEntries(OWN.filter(isTest).map((f) => [f.name, outsideOf(f).filter((p) => p !== 'vitest').sort()]).filter(([, out]) => out.length > 0))).toEqual({
      'catalogue.test.js': [
        'api/_utils/rankingConfig.js', 'api/_utils/sharedResearch/companies.js', 'api/_utils/sharedResearch/form.js', 'api/_utils/sharedResearch/formRoute.js',
        'api/_utils/sharedResearch/sessionUniverse.js', 'src/constants/sharedResearch.js',
      ],
      'offeredDirectionsImportGuard.test.js': ['@babel/parser', 'api/_utils/filmRoom/__fixtures__/jsSource.js', 'node:fs', 'node:path', 'node:url'],
    });
  });
});

describe('rule 1: code chooses', () => {
  it('no product file sends a request, names a vendor or a model, or holds an address', () => {
    expect(naming(/anthropic|claude|gemini|gemma|generativelanguage|openai|perplexity|exa\.ai|\bexa\b|eodhd|elevenlabs|https?:\/\/|XMLHttpRequest|undici|axios|node:https?|node:net|node:child_process/i)).toEqual([]);
    expect(PRODUCT.flatMap((f) => callNamesOf(f.text, f.path).filter((c) => /^(?:fetch|require|eval|Function|importScripts)$/.test(c.name)).map((c) => `${f.name}: ${c.name}`))).toEqual([]);
  });
  it('no clock of its own, no chance, no environment, no timer, nothing logged', () => {
    expect(naming(/Date\s*\.\s*now|new\s+Date\s*\(\s*\)|performance\s*\.|Math\s*\.\s*random|randomUUID|randomBytes|getRandomValues|process\s*\.|setTimeout|setInterval|console\s*\./)).toEqual([]);
  });
  it('the control: the same reading catches each of them', () => {
    const planted = (text) => naming(/Date\s*\.\s*now|new\s+Date\s*\(\s*\)|Math\s*\.\s*random|process\s*\.|console\s*\./, [{ path: 'planted.js', name: 'planted.js', text }]);
    for (const text of ['const t = Date.now();', 'const d = new Date( );', 'const r = Math.random();', 'const k = process.env.KEY;', 'console.log(1);']) expect(planted(text), text).toEqual(['planted.js']);
    expect(planted('// Date.now() in a comment only\nexport const a = 1;')).toEqual([]);
  });
});

describe('rule 6: dark', () => {
  it('the one function answers "off" as its first step, before it reads what it was handed', () => {
    expect(code(own('reader.js'))).toMatch(/export async function offeredDirectionsFor\(asked\) \{\s*if \(!offeredDirectionsIsOn\(\)\) return offAnswer\(\);/);
    // and it is the folder's one function that takes a database
    expect(naming(/\bdb\b/)).toEqual(['reader.js']);
  });
  it('the switch is one plain value, read in one place', () => {
    expect(code(own('mode.js'))).toMatch(/export const OFFERED_DIRECTIONS_MODE = 'off';/);
    expect(naming(/OFFERED_DIRECTIONS_MODE|offeredDirectionsIsOn/)).toEqual(['mode.js', 'reader.js']);
    expect(naming(/OFFERED_DIRECTIONS_MODE/)).toEqual(['mode.js']);
  });
});

describe('rule 8: one file takes a database', () => {
  const members = (f) => [...new Set(memberNamesOf(f.text, f.path).map((m) => m.name))];
  it('only the reader names a collection, a document read, a query or a write', () => {
    expect(PRODUCT.filter((f) => members(f).some((m) => /^(?:collection|collectionGroup|doc|getAll|where|select|create|runTransaction|batch|bulkWriter|listDocuments|onSnapshot|firestore)$/.test(m))).map((f) => f.name)).toEqual(['reader.js']);
  });
  it('the reader writes by create only (the first one in stands), once, and never changes or removes a document', () => {
    const reader = own('reader.js');
    const calls = callNamesOf(reader.text, reader.path).map((c) => c.name);
    expect(calls.filter((c) => c === 'create')).toHaveLength(1);
    expect(members(reader).filter((m) => /^(?:set|update|delete|add|runTransaction|batch|bulkWriter|recursiveDelete|collectionGroup|listDocuments|onSnapshot)$/.test(m))).toEqual([]);
    expect(calls).not.toContain('[computed]');
  });
  it('the collections it names are its own, and the nightly prices\' nights and facts by their owner\'s names', () => {
    const named = [...code(own('reader.js')).matchAll(/\.collection\(([^)]*)\)/g)].map((m) => m[1].trim());
    expect([...new Set(named)].sort()).toEqual(['COLLECTIONS.facts', 'COLLECTIONS.nights', 'OFFERED_NIGHTS_COLLECTION']);
    // a collection named by a quoted name would stand in that list as its quoted text; the folder's own name is quoted once, in the model
    expect(naming(/offeredDirectionNights/)).toEqual(['model.js']);
    expect(naming(/['"`]daily(?:BarFiles|Bars|BarNights|RiskFacts|SplitFiles)['"`]/)).toEqual([]);
  });
});

describe('rule 7: nothing about a player', () => {
  it('no product file names a player, an account or an archetype', () => {
    expect(naming(/\b(?:uid|userId|user|email|displayName|player|players|archetype|profile|session(?:Cookie|Token)|auth)\b/i)).toEqual([]);
  });
});

describe('rule 11: every line a player can read is in the one constants file', () => {
  const ALLOWED = ['offeredDirectionsFor: now must be a Date']; // thrown to the caller's code, never shown
  /** Text a person could read: two words with a space between them, or a capitalised word. */
  const readable = (v) => /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(v) || /^[A-Z][a-z]{2,}\b/.test(v);
  it('no other product file holds a quoted phrase or a capitalised word', () => {
    const found = PRODUCT.filter((f) => f.name !== 'lines.js').flatMap((f) => quotedIn(f).filter((v) => readable(v) && !ALLOWED.includes(v)).map((v) => `${f.name}: ${v}`));
    expect(found).toEqual([]);
  });
  it('the constants file is data only: no import, and nothing called but the freezing of its own rows', () => {
    const lines = own('lines.js');
    expect(importsOf(lines)).toEqual([]);
    // `entries` is the file's one helper: it turns each written row into a frozen { id, text, sectors }
    expect([...new Set(callNamesOf(lines.text, lines.path).map((c) => c.name))].sort()).toEqual(['entries', 'freeze', 'map']);
    expect(code(lines)).not.toMatch(/\bfunction\b|=>\s*\{|\bif\s*\(|\bfor\s*\(|\bwhile\s*\(|\?\s|\$\{/);
  });
  it('the control: the same reading finds the lines where they are', () => {
    expect(quotedIn(own('lines.js')).filter(readable).length).toBeGreaterThan(36 + 11 + 3);
    expect(['Technology', 'The market fund moved', 'made an unusually large move'].every(readable)).toBe(true);
    expect(['sector_move', 'facts.unusualMove.beyond', 'offered-directions/1', 'XLK', '', '|'].some(readable)).toBe(false);
  });
});

/** Every file outside the folder that imports it, with what it takes: the mount's two product files, tests, and the run stop's harness. */
const IMPORTERS = [
  // THE MOUNT (28 Dec 2026). The run takes the catalogue and the switch, never the reader: many files load the run, and the reader loads
  // the nightly prices. The tab's three have the one file that takes the reader; it also places slot two's footnote, by its reason's code
  ['api/_utils/directionPlans/run.js', ['catalogue.js', 'lines.js', 'mode.js']],
  ['api/_utils/directionPlans/offers.js', ['lines.js', 'model.js', 'reader.js']],
  // the mount's own tests: the switch turned on by a mock, a made-up stored world, the words as they are
  ['api/_utils/directionPlans/offers.test.js', ['__fixtures__/world.js', 'lines.js']],
  ['api/_utils/directionPlans/run.offers.test.js', ['catalogue.js', 'lines.js', 'model.js']],
  ['api/forge/shared-research.offeredDirections.route.test.js', ['__fixtures__/world.js', 'catalogue.js', 'chooser.js', 'lines.js', 'model.js']],
  ['api/forge/shared-research.plainIdeas.route.test.js', ['mode.js']], // it hands the route its own made-up offers, and says the switch is off
  ['test/rules/offeredDirectionsStore.rules.mjs', ['__fixtures__/world.js', 'reader.js']], // the one function on the real emulator (it turns the switch on by a mock, for itself)
  // the run stop's harness: the catalogue's texts and its version, to open each as a player's words. It calls no function of this folder
  ['scripts/experiments/offered-directions-run/offered.run.mjs', ['catalogue.js', 'lines.js']],
  ['scripts/experiments/offered-directions-run/offeredRun.dry.test.js', ['catalogue.js', 'lines.js']],
  ['scripts/experiments/offered-directions-run/offeredRun.real.test.js', ['catalogue.js', 'lines.js']],
];

describe('who imports the folder', () => {
  const outside = PATHS.filter((p) => !p.startsWith(FOLDER)).filter((p) => /offeredDirections/.test(read(p))).map((p) => ({ path: p, text: read(p) }));
  const importers = outside.filter((f) => importsOf(f).some((p) => p.startsWith(FOLDER)));
  it('two product files, by name, and no route, job, screen or other product file: the rest are tests and the run stop\'s harness', () => {
    expect(importers.map((f) => f.path).sort()).toEqual(IMPORTERS.map(([path]) => path).sort());
    expect(importers.map((f) => f.path).filter((p) => /^(?:api|src|functions)\//.test(p) && !/\.test\.jsx?$/.test(p)).sort()).toEqual(['api/_utils/directionPlans/offers.js', 'api/_utils/directionPlans/run.js']);
  });
  it('and each of those takes only what is listed for it', () => {
    expect(Object.fromEntries(importers.map((f) => [f.path, importsOf(f).filter((p) => p.startsWith(FOLDER)).map((p) => p.slice(FOLDER.length)).sort()]))).toEqual(Object.fromEntries(IMPORTERS));
  });
  it('the control: a file that only names the folder in a list is not an importer, and one that imports it is', () => {
    expect(outside.map((f) => f.path)).toContain('api/_utils/dailyBars/dailyBarsImportGuard.test.js');
    const planted = { path: 'api/forge/planted.js', text: "import { offeredDirectionsFor } from '../_utils/offeredDirections/reader.js';\n" };
    expect(importsOf(planted).some((p) => p.startsWith(FOLDER))).toBe(true);
  });
});
