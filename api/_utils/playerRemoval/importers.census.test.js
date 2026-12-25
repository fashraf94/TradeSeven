// api/_utils/playerRemoval/importers.census.test.js
//
// Who loads the by-hand removal (review R-6). Its modules delete a player's documents and shadow log files, and nothing
// in the app may reach them: the founder's command (scripts/remove-player-data.mjs) is the one module outside this
// folder that imports them, and nothing imports the command. Its test, the emulator proof and PF-2's census (which
// reads the removal's refusals) are named too, so a new importer of any kind is a change this row shows.
//
// THE COPY (24 Dec 2026). The founder's command that copies one player's work to a file (scripts/export-player-data.mjs,
// over api/_utils/playerExport/) walks the removal's own list of stores, so that a store cannot be deletable and not
// copyable. It is named here with its limits: its two shipped modules load the removal's model.js and nothing else of
// it (never firestore.js or shadow.js, which delete), its test data loads the removal's database double, and outside
// its own folder only its command and the command's test load it. Nothing loads that command but its two tests.
//
// Every module under api/, src/, scripts/ and test/ is read with the shared lexer (filmRoom/__fixtures__/jsSource.js):
// a static import, a re-export, a dynamic `import()` with a literal, and a `require()` each count, and each is resolved
// to a file. A load no static reading can follow (an `import()` or `require()` of a computed value, the module loader)
// is found by file, and each such file is shown to name no part of the removal; so is each import that names no file
// (a module since removed: it loads nothing). Neither list is pinned: a new one elsewhere is not this census's business.
//
// Out of scope, as for the other censuses (the threat is a mistake, not an evasion): a computed load that spells the
// removal's path in pieces, and any code outside this repository.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { importSpecifiersOf, opaqueImportsOf, resolveImport } from '../filmRoom/__fixtures__/jsSource.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rel = (abs) => path.relative(REPO, abs).split(path.sep).join('/');
const read = (r) => readFileSync(path.join(REPO, r), 'utf8');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage', '.vite', 'output']);
function sources(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const abs = path.join(dir, name);
    if (statSync(abs).isDirectory()) { if (!SKIP_DIRS.has(name)) out.push(...sources(abs)); continue; }
    if (/\.(?:js|jsx|mjs|cjs)$/.test(name)) out.push(rel(abs));
  }
  return out;
}
/** The composition ledger's cell fragments: object-literal text, no module (as thesisRecord.census.test.js reads them). */
const FRAGMENTS = /^scripts\/composition\/cells_C\d+\.js$/;
const TREE = ['api', 'src', 'scripts', 'test'].flatMap((d) => sources(path.join(REPO, d))).filter((r) => !FRAGMENTS.test(r));
const FOLDER = 'api/_utils/playerRemoval/';
const COMMAND = 'scripts/remove-player-data.mjs';
const COPY_FOLDER = 'api/_utils/playerExport/';
const COPY_COMMAND = 'scripts/export-player-data.mjs';

const parsed = new Map();
function importsOf(r) {
  if (!parsed.has(r)) {
    const src = read(r);
    const resolved = [];
    const unresolved = [];
    for (const spec of importSpecifiersOf(src, r)) {
      try {
        const hit = resolveImport(path.join(REPO, r), spec, REPO);
        if (hit) resolved.push(rel(hit));
      } catch (err) {
        if (err.code !== 'UNRESOLVED_IMPORT') throw err;
        unresolved.push(spec);
      }
    }
    parsed.set(r, { resolved, unresolved, opaque: opaqueImportsOf(src, r) });
  }
  return parsed.get(r);
}

describe('the removal is loaded by the founder\'s command alone (review R-6)', () => {
  it('the walk reads the tree and the removal (a census that reads nothing passes nothing)', () => {
    expect(TREE.length).toBeGreaterThan(1000);
    expect(TREE).toEqual(expect.arrayContaining([COMMAND, `${FOLDER}firestore.js`, `${FOLDER}shadow.js`, `${FOLDER}model.js`]));
  });

  it('outside its folder, only the command, its test, the emulator proof and PF-2\'s census load any of its modules; nothing loads the command but its tests', { timeout: 120_000 }, () => {
    const loads = (r, target) => importsOf(r).resolved.some(target);
    const removal = TREE.filter((r) => !r.startsWith(FOLDER) && loads(r, (i) => i.startsWith(FOLDER)));
    expect(removal.sort()).toEqual([
      `${COPY_FOLDER}__fixtures__/copySeed.js`, // the copy's test data: the removal's database double (the next row)
      `${COPY_FOLDER}firestore.js`, // the copy's reads: model.js alone (the next row)
      `${COPY_FOLDER}model.js`, // the copy's list of stores: model.js alone (the next row)
      'api/_utils/sharedResearch/thesisRecord.census.test.js', // PF-2's one exception reads model.js and firestore.js
      COMMAND,
      'scripts/remove-player-data.test.js',
      'test/rules/playerRemoval.rules.mjs',
    ]);
    expect(TREE.filter((r) => loads(r, (i) => i === COMMAND)).sort()).toEqual(['scripts/remove-player-data.test.js', 'test/rules/playerRemoval.rules.mjs']);
  });

  it('the copy reads the removal\'s list and never its deletes: of the removal, its shipped modules load model.js alone; its test data, the database double alone', () => {
    const ofRemoval = (r) => importsOf(r).resolved.filter((i) => i.startsWith(FOLDER));
    expect(TREE).toEqual(expect.arrayContaining([COPY_COMMAND, `${COPY_FOLDER}firestore.js`, `${COPY_FOLDER}model.js`]));
    expect(ofRemoval(`${COPY_FOLDER}model.js`)).toEqual([`${FOLDER}model.js`]);
    expect(ofRemoval(`${COPY_FOLDER}firestore.js`)).toEqual([`${FOLDER}model.js`]);
    expect(ofRemoval(`${COPY_FOLDER}__fixtures__/copySeed.js`)).toEqual([`${FOLDER}__fixtures__/removalDoubles.js`]);
    // nothing else under the copy's folder, and not its command, loads any part of the removal
    const others = TREE.filter((r) => (r.startsWith(COPY_FOLDER) || r === COPY_COMMAND || r === 'scripts/export-player-data.test.js') && ofRemoval(r).length > 0);
    expect(others.sort()).toEqual([`${COPY_FOLDER}__fixtures__/copySeed.js`, `${COPY_FOLDER}firestore.js`, `${COPY_FOLDER}model.js`]);
  });

  it('outside its folder, only the copy\'s command and that command\'s test load the copy; nothing loads the copy\'s command but its two tests', { timeout: 120_000 }, () => {
    const loads = (r, target) => importsOf(r).resolved.some(target);
    expect(TREE.filter((r) => !r.startsWith(COPY_FOLDER) && loads(r, (i) => i.startsWith(COPY_FOLDER))).sort()).toEqual([COPY_COMMAND, 'scripts/export-player-data.test.js']);
    expect(TREE.filter((r) => loads(r, (i) => i === COPY_COMMAND)).sort()).toEqual(['scripts/export-player-data.shortWrite.test.js', 'scripts/export-player-data.test.js']);
    const opaque = TREE.filter((r) => importsOf(r).opaque.length > 0);
    for (const r of opaque) expect(read(r), r).not.toMatch(/playerExport|export-player-data/);
    const dangling = TREE.flatMap((r) => importsOf(r).unresolved.map((spec) => `${r} -> ${spec}`));
    expect(dangling.filter((d) => /playerExport|export-player-data/.test(d))).toEqual([]);
  });

  it('an import that names no file (a module since removed) loads nothing; none names the removal', { timeout: 120_000 }, () => {
    const dangling = TREE.flatMap((r) => importsOf(r).unresolved.map((spec) => `${r} -> ${spec}`));
    expect(dangling.length).toBeGreaterThan(0); // the archived components' imports: the census meets them
    expect(dangling.filter((d) => /playerRemoval|remove-player-data/.test(d))).toEqual([]);
  });

  it('a module whose loads no static reading follows names no part of the removal', { timeout: 120_000 }, () => {
    const opaque = TREE.filter((r) => importsOf(r).opaque.length > 0);
    expect(opaque.length).toBeGreaterThan(0); // the census meets them: today the composition ledger, the experiments, some tests
    for (const r of opaque) expect(read(r), r).not.toMatch(/playerRemoval|remove-player-data/);
  });

  it('the census sees each kind of load: planted text for a static, a re-export, a dynamic and a require load is resolved', () => {
    const from = path.join(REPO, 'api/_utils/zz-planted.js');
    for (const src of [
      "import { deleteFound } from './playerRemoval/firestore.js';",
      "export { STORES } from './playerRemoval/model.js';",
      "export * from './playerRemoval/model.js';",
      "const m = await import('./playerRemoval/model.js');",
      "const s = require('./playerRemoval/shadow.js');",
    ]) {
      const resolved = importSpecifiersOf(src, 'planted').map((spec) => resolveImport(from, spec, REPO)).filter(Boolean).map(rel);
      expect(resolved, src).toEqual([expect.stringMatching(/^api\/_utils\/playerRemoval\//)]);
    }
    expect(opaqueImportsOf("const m = await import(`./playerRemoval/${x}.js`);", 'planted')).toEqual(['import() of a computed value']);
  });
});

