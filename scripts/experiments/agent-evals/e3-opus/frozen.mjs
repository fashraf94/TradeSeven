// scripts/experiments/agent-evals/e3-opus/frozen.mjs
//
// E2'S OWN CODE, FROZEN. Main changed the research step validator after E2 ran (#1176: stepSchema.js, thesisSchema.js,
// gameCompanyNames.js), so Part R grades with the code E2's run ran on: the api/ and src/ trees of E2's exam commit
// (E2_CODE_COMMIT), written blob by blob from git into the git-ignored output folder, each file's git blob hash checked,
// and imported from there. Node resolves the extracted files' packages by walking up to the main checkout's
// node_modules, and their "type": "module" from the extracted package.json.
//
// Nothing here is imported by the tests (CI has no output folder): run.mjs loads it.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { E2_CODE_COMMIT } from './definitions.mjs';

const git = (root, args, opts = {}) => {
  const r = spawnSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: root, maxBuffer: 1 << 30, ...opts });
  if (r.status !== 0) throw new Error(`e3: git ${args[0]} failed: ${String(r.stderr).slice(0, 300)}`);
  return r.stdout;
};

/** Git's blob id of a byte buffer (sha1 of "blob <size>\0" + bytes). */
export const blobIdOf = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

/** The tree's blobs under `paths` at `commit`: [{ sha, path }]. */
export function treeOf(root, commit, paths) {
  const out = git(root, ['ls-tree', '-r', '-z', commit, '--', ...paths]).toString('utf8');
  return out.split('\0').filter(Boolean).map((line) => {
    const [meta, p] = line.split('\t');
    const [mode, type, sha] = meta.split(' ');
    return { mode, type, sha, path: p };
  }).filter((e) => e.type === 'blob');
}

/**
 * Write `commit`'s api/, src/ and package.json into `dir` (once), then check every file's blob id against the tree.
 * Returns { dir, files, written, commit }. Throws on any mismatch.
 */
export function extractFrozen(root, dir, commit = E2_CODE_COMMIT) {
  const entries = treeOf(root, commit, ['api', 'src', 'package.json']);
  if (entries.length < 1000) throw new Error(`e3: the frozen tree at ${commit} has only ${entries.length} files`);
  const marker = path.join(dir, 'EXTRACTED.json');
  let written = 0;
  if (!existsSync(marker)) {
    // one cat-file process for every blob: "<sha> blob <size>\n<bytes>\n"
    const out = git(root, ['cat-file', '--batch'], { input: `${entries.map((e) => e.sha).join('\n')}\n` });
    let at = 0;
    for (const e of entries) {
      const nl = out.indexOf(0x0a, at);
      const head = out.subarray(at, nl).toString('utf8').split(' ');
      if (head[0] !== e.sha || head[1] !== 'blob') throw new Error(`e3: cat-file answered ${head.join(' ')} for ${e.path}`);
      const size = Number(head[2]);
      const bytes = out.subarray(nl + 1, nl + 1 + size);
      at = nl + 1 + size + 1;
      const file = path.join(dir, ...e.path.split('/'));
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, bytes);
      written += 1;
    }
    writeFileSync(marker, `${JSON.stringify({ commit, files: entries.length, at: new Date().toISOString() }, null, 1)}\n`);
  }
  const bad = entries.filter((e) => {
    const file = path.join(dir, ...e.path.split('/'));
    return !existsSync(file) || blobIdOf(readFileSync(file)) !== e.sha;
  });
  if (bad.length > 0) throw new Error(`e3: ${bad.length} frozen files differ from ${commit} (${bad.slice(0, 3).map((e) => e.path).join(', ')})`);
  return { dir, files: entries.length, written, commit };
}

/** The modules Part R grades with, imported from the frozen tree. */
export async function loadFrozen(dir) {
  const imp = (rel) => import(pathToFileURL(path.join(dir, ...rel.split('/'))).href);
  const [thesis, turn, companies, method, names, ranking] = await Promise.all([
    imp('api/_utils/sharedResearch/thesisSchema.js'),
    imp('api/_utils/sharedResearch/modelTurn.js'),
    imp('api/_utils/sharedResearch/companies.js'),
    imp('api/_utils/sharedResearch/method.js'),
    imp('api/_utils/sharedResearch/gameCompanyNames.js'),
    imp('api/_utils/rankingConfig.js'),
  ]);
  return {
    validateBuildTurn: thesis.validateBuildTurn,
    buildCandidateNamesOf: thesis.buildCandidateNamesOf,
    runTurn: turn.runTurn,
    turnSettings: { MODELS: turn.MODELS, MAX_OUTPUT_TOKENS: turn.MAX_OUTPUT_TOKENS, EFFORT: turn.EFFORT, THINKING: turn.THINKING },
    resolveSymbol: companies.resolveSymbol,
    nameAsTickerOf: companies.nameAsTickerOf,
    gameUniverse: companies.gameUniverse,
    BASELINE: method.BASELINE,
    GAME_COMPANY_NAMES: names.GAME_COMPANY_NAMES,
    ALL_TICKERS: ranking.ALL_TICKERS,
  };
}
