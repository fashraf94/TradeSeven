// scripts/experiments/setup-lab/run.mjs
//
// The offline setup lab, RUN FROM A TERMINAL. Reads the saved prices and the card packs, and writes where each card fires:
//
//   node scripts/experiments/setup-lab/run.mjs --input <snapshot.ndjson> --out <a folder of your own> [--pack <cards.json>]…
//
//   --input    the saved file of the kept prices. It is opened for reading and nothing else
//   --out      where the tables go: tables.json, tables.md, fires.ndjson (its first line says what the rows are) and
//              cards.json (the cards exactly as run). A folder beside or under the input, or inside the repository, is
//              refused: nothing is written where the measurement's files or the product's are
//   --pack     a card pack, `{ "cards": [ … ] }`; give it more than once for more. Without one: the lab's own two packs
//   --stocks   a comma-separated part of the stocks, for a quick look; a name the input does not hold is refused
//
// Offline: no network, no store, no model, no clock. The same input and the same packs give the same four files (rule 2).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LabError, UNTESTED } from './constants.mjs';
import { cardOf } from './cards.mjs';
import { loadInput } from './input.mjs';
import { renderTables, runCards, tablesOf } from './runner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The lab's own packs: the Trend Follower's two patterns, and Astra's card count as far as the form reaches. */
export const OWN_PACKS = Object.freeze(['cards/tf1.json', 'cards/astra-count.json'].map((p) => path.join(HERE, p)));

/** The cards of pack files, in order. A card written twice (one id and version) across the packs is refused. */
export function readPacks(files) {
  const cards = [];
  for (const file of files) {
    let pack;
    try {
      pack = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      throw new LabError(`${file}: is not JSON (${e.message})`);
    }
    if (pack === null || typeof pack !== 'object' || !Array.isArray(pack.cards)) throw new LabError(`${file}: a pack is written { "cards": [ card, … ] }`);
    for (const doc of pack.cards) {
      const card = cardOf(doc);
      if (cards.some((c) => c.ref === card.ref)) throw new LabError(`${file}: card "${card.id}" version ${card.version} is written twice: a changed card is a new version`);
      cards.push(card);
    }
  }
  return cards;
}

/** A path is in a folder or under it. A name that only begins with two dots ("..sheets") is a name inside, not the way out. */
function under(home, target) {
  const rel = path.relative(home, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

/**
 * A path written through a device or a network name (\\?\C:\..., \\localhost\c$\...) reaches a folder under another name,
 * which the two checks below could not see through. The lab writes to plain paths only: any other is refused as inside.
 */
const plain = (p) => typeof p === 'string' && !/^[\\/]{2}/.test(p) && !/^[\\/]{2}/.test(path.resolve(p));

/** A folder for the lab's output must be nowhere near the input: not its folder and not under it. */
export function outsideInput(out, input) {
  return plain(out) && !under(path.resolve(path.dirname(input)), path.resolve(out));
}

/** The repository the lab sits in: the lab's commands write nothing inside it (tried.mjs keeps the two files that are the lab's own). */
export const REPOSITORY = path.resolve(HERE, '../../..');
/**
 * Outside this repository, and outside every other checkout or worktree of one: a folder that holds a `.git`, or sits
 * under one that does, is a repository too (the lab run from a worktree sits beside the main checkout).
 */
export function outsideRepository(out) {
  if (!plain(out)) return false;
  const full = path.resolve(out);
  if (under(REPOSITORY, full)) return false;
  for (let dir = full; ; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, '.git'))) return false;
    if (path.dirname(dir) === dir) return true;
  }
}

/** The stocks a command was asked for, in the input's order. A name the input does not hold is refused, never dropped. */
export function stocksAsked(input, names) {
  if (names.length === 0) throw new LabError('--stocks names no stock: write their symbols with commas between, or leave the option out for all of them');
  const unknown = names.filter((s) => !input.stocks.includes(s));
  if (unknown.length > 0) throw new LabError(`--stocks names ${unknown.join(', ')}: the input holds no such stock`);
  return input.stocks.filter((s) => names.includes(s));
}

export function argsOf(argv) {
  const a = { packs: [], input: null, out: null, stocks: null };
  for (let i = 0; i < argv.length; i += 1) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (!['--input', '--out', '--pack', '--stocks'].includes(flag)) throw new LabError(`"${flag}" is not an option: --input, --out, --pack, --stocks`);
    if (value === undefined || value.startsWith('--')) throw new LabError(`${flag} needs a value after it`);
    if (flag === '--pack') a.packs.push(value);
    else if (flag === '--stocks') a.stocks = value.split(',').map((s) => s.trim()).filter(Boolean);
    else a[flag.slice(2)] = value;
    i += 1;
  }
  if (!a.input || !a.out) throw new LabError('give --input <the saved prices> and --out <a folder for the tables>');
  if (!outsideInput(a.out, a.input)) throw new LabError(`--out ${a.out} is in the input's own folder: choose a folder of the lab's own, nothing is written beside the saved prices`);
  if (!outsideRepository(a.out)) throw new LabError(`--out ${a.out} is inside the repository: the lab's tables are written outside it, so nothing of the product can be written over`);
  return a;
}

/**
 * The four files of a run, by name, as text: what the command writes. Made apart from the writing so a test reads them.
 *   tables.json, tables.md   the counts
 *   cards.json               the cards exactly as they were run, so a card edited without a new version can be told from
 *                            the one counted here
 *   fires.ndjson             one row per fire; its first line says what the rows are: of which input, by which lab, which
 *                            cards, how many rows follow, and that every card is untested
 */
export function filesOf(run, tables, cards) {
  const head = { about: 'One row per fire follows: the stock, the night, the card and every reading it used. Counts of where a card fires; nothing dated after the night.', lab: tables.lab, inputSha256: tables.inputSha256, listVersion: tables.listVersion, status: UNTESTED, cards: cards.map((c) => ({ id: c.id, version: c.version })), fires: run.fires.length };
  return {
    'tables.json': `${JSON.stringify(tables, null, 2)}\n`,
    'tables.md': renderTables(tables),
    'cards.json': `${JSON.stringify({ cards: cards.map((c) => c.doc) }, null, 2)}\n`,
    'fires.ndjson': [head, ...run.fires].map((f) => `${JSON.stringify(f)}\n`).join(''),
  };
}

export async function main(argv, say = console.log) {
  const a = argsOf(argv);
  const cards = readPacks(a.packs.length > 0 ? a.packs : OWN_PACKS);
  const input = await loadInput(a.input);
  const stocks = a.stocks ? stocksAsked(input, a.stocks) : input.stocks;
  const run = runCards(input, cards, { stocks });
  const tables = tablesOf(run);
  mkdirSync(a.out, { recursive: true });
  for (const [name, text] of Object.entries(filesOf(run, tables, cards))) writeFileSync(path.join(a.out, name), text);
  say(`${cards.length} cards on ${run.meta.stocks} stocks and ${run.meta.nights.count} nights: ${run.fires.length} fires. Input SHA-256 ${input.source.sha256}.`);
  return tables;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof LabError ? e.message : e);
    process.exitCode = 1;
  });
}
