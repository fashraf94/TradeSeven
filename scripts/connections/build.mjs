// scripts/connections/build.mjs
//
// Connections, first build: THE FILE THE SCREENS READ (the plan thread's page of 30 Dec 2026, section 7). Made from
// `record.json` (every living row with its quote, each place's companies in their order) and the list: `places.json`
// (the 28 places' names, pictures and directions as the founder approved them) and `list.json` (the design thread's
// list: which places each place's groups name, and in which order). No clock and no network: the same record makes the
// same file, byte for byte.
//
//   node scripts/connections/build.mjs --write    make src/data/connectionsMap.js
//   node scripts/connections/build.mjs --check    compare it with what this script writes; exit 1 on any difference
//
// NOBODY EDITS THE MADE FILE BY HAND. A row changes in the record, through the record's own rules, and this script
// writes the file again. `--check` reads a hand edit as a difference. (Line ends alone are no difference: git may give
// the file Windows line ends on one machine and not on another.)
//
// The record's quote, title and buyer stay in the record. The file holds what a screen shows: for each place its name,
// picture and direction, its rows by group (the sentence, the fact, the source's name, the page's day and its link),
// and its companies.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOES_MAX, SOURCE_MAX, evenShown, factFailsOf, isDay, noWordsIn, sayFailsOf } from './checks.mjs';
import { BIG_MAX, GROUPS, GROUP_MAX, SMALLER_MAX, readList } from './list.mjs';
import { PLACES_MAX, RECORD_FILE, recordFailsOf } from './record.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const MADE_FILE_NAME = 'src/data/connectionsMap.js';
export const MADE_FILE = path.join(HERE, '..', '..', ...MADE_FILE_NAME.split('/'));
export const USAGE = 'Usage: node scripts/connections/build.mjs --check | --write';

const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };

/**
 * The file's data, from the record and the list: the record's places in the list's order, each with its rows by group
 * in the list's own order of that group, and its companies.
 * @returns {{ readOn: string|null, places: object[] }}
 */
export function mapOf(record, list) {
  const rowOf = (place, group, to) => record.connections.find((c) => ((c.first === place && c.second === to) || (c.first === to && c.second === place)) && c.on.some((o) => o.place === place && o.group === group));
  const places = list.places.filter((p) => record.places.includes(p.id)).map((p) => {
    const companies = record.companies.find((c) => c.place === p.id);
    const out = { id: p.id, name: p.name, picture: p.picture, direction: p.direction, offeredId: p.offeredId };
    for (const group of GROUPS) {
      out[group] = p[group].flatMap((to) => {
        const c = rowOf(p.id, group, to);
        return c ? [{ to, say: c.say, fact: c.fact, source: c.source, day: c.day, url: c.url }] : [];
      });
    }
    out.smaller = (companies?.smaller ?? []).map(({ symbol, name, does }) => ({ symbol, name, does }));
    out.big = (companies?.big ?? []).map(({ symbol, name }) => ({ symbol, name }));
    return out;
  });
  return { readOn: record.readOn, places };
}

/**
 * What is wrong with the file's data, or nothing: the rules the page's section 7 holds the file to. It is asked of the
 * data this script is about to write, and of the made file itself by its test.
 * @param {{ readOn: string|null, places: object[] }} map
 * @param {object} p
 * @param {object} p.names                         the list's short names by ticker (for "the sentence names no company")
 * @param {(symbol: string) => boolean} p.onLists  is this ticker on our lists?
 */
export function mapFailsOf(map, { names, onLists }) {
  const fails = [];
  if (map === null || typeof map !== 'object' || !Array.isArray(map.places)) return ['map_shape'];
  const { places } = map;
  if (places.length > PLACES_MAX) fails.push('too_many_places');
  const ids = places.map((p) => p?.id);
  if (new Set(ids).size !== ids.length) fails.push('place_twice');
  const rows = places.flatMap((p) => GROUPS.flatMap((group) => (Array.isArray(p?.[group]) ? p[group] : []).map((row) => ({ place: p.id, group, row }))));
  const companies = places.flatMap((p) => [...(Array.isArray(p?.smaller) ? p.smaller : []), ...(Array.isArray(p?.big) ? p.big : [])]);
  // the run's day goes with its rows: a file with no row and no company has none, any other has one
  if (rows.length + companies.length === 0 ? map.readOn !== null : !isDay(map.readOn)) fails.push('read_on');
  for (const p of places) {
    const at = (what) => `${what}:${p?.id}`;
    for (const key of ['id', 'name', 'picture', 'direction']) if (typeof p?.[key] !== 'string' || !p[key]) fails.push(at(`place_${key}`));
    if (p?.offeredId !== null && (typeof p?.offeredId !== 'string' || !p.offeredId)) fails.push(at('place_offeredId'));
    for (const group of GROUPS) {
      if (!Array.isArray(p?.[group])) { fails.push(at(`no_${group}`)); continue; }
      if (p[group].length > GROUP_MAX) fails.push(at(`group_over_${GROUP_MAX}:${group}`));
    }
    const tos = GROUPS.flatMap((group) => (Array.isArray(p?.[group]) ? p[group] : []).map((row) => row?.to));
    if (new Set(tos).size !== tos.length) fails.push(at('place_twice_on_one_map'));
    if (!Array.isArray(p?.smaller) || !Array.isArray(p?.big)) { fails.push(at('companies_shape')); continue; }
    if (p.smaller.length > SMALLER_MAX) fails.push(at(`smaller_over_${SMALLER_MAX}`));
    if (p.big.length > BIG_MAX) fails.push(at(`big_over_${BIG_MAX}`));
    const all = [...p.smaller, ...p.big];
    if (new Set(all.map((c) => c?.symbol)).size !== all.length) fails.push(at('company_twice'));
    for (const c of all) {
      if (typeof c?.symbol !== 'string' || !onLists(c.symbol)) fails.push(at(`ticker_not_on_our_lists:${String(c?.symbol)}`));
      if (typeof c?.name !== 'string' || !c.name.trim()) fails.push(at(`company_no_name:${String(c?.symbol)}`));
    }
    for (const c of p.smaller) {
      if (typeof c?.does !== 'string' || !c.does) { fails.push(at(`does_missing:${String(c?.symbol)}`)); continue; }
      if ([...c.does].length > DOES_MAX) fails.push(at(`does_too_long:${c.symbol}`));
      for (const w of noWordsIn(c.does)) fails.push(at(`does_word:${w}:${c.symbol}`));
    }
  }
  // a pair's sentence stands on both its maps: it is read once
  const sayFails = new Map();
  const sayFailsOnce = (say) => { if (!sayFails.has(say)) sayFails.set(say, sayFailsOf(say, names)); return sayFails.get(say); };
  for (const { place, group, row } of rows) {
    const at = (what) => `${what}:${place}.${group}>${String(row?.to)}`;
    if (!ids.includes(row?.to) || row.to === place) { fails.push(at('row_to_a_place_not_in_the_file')); continue; }
    // a source with a fact, a name, a day and an https link on every row
    const missing = ['say', 'fact', 'source'].filter((key) => typeof row[key] !== 'string' || !row[key] || evenShown(row[key]) !== row[key]);
    fails.push(...missing.map((key) => at(`no_${key}`)));
    if (!isDay(row.day)) fails.push(at('no_day'));
    if (!isHttps(row.url)) fails.push(at('no_https_link'));
    if (missing.length > 0) continue;
    fails.push(...sayFailsOnce(row.say).map(at));
    fails.push(...factFailsOf(row.fact).map(at));
    if ([...row.source].length > SOURCE_MAX) fails.push(at('source_too_long'));
    // one sentence for a pair on both its maps, and one source behind it
    const back = rows.find((r) => r.place === row.to && r.row?.to === place);
    if (back && ['say', 'fact', 'source', 'day', 'url'].some((key) => back.row[key] !== row[key])) fails.push(at('pair_differs_on_its_two_maps'));
  }
  return fails;
}

// a text as a single-quoted literal: a backslash and a quote mark escaped, and no control character or line end of any kind inside it
const q = (text) => `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, '\\\'').replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')}'`;
const rowText = (r) => `{ to: ${q(r.to)}, say: ${q(r.say)}, fact: ${q(r.fact)}, source: ${q(r.source)}, day: ${q(r.day)}, url: ${q(r.url)} }`;
const listText = (items, itemText, indent) => (items.length === 0 ? '[]' : `[\n${items.map((item) => `${indent}  ${itemText(item)},\n`).join('')}${indent}]`);

/** The made file's text. */
export function fileTextOf(map) {
  const lines = [
    `// ${MADE_FILE_NAME}`,
    '//',
    '// MADE BY scripts/connections/build.mjs FROM scripts/connections/record.json, scripts/connections/list.json AND',
    '// scripts/connections/places.json.',
    '// NOBODY EDITS THIS FILE BY HAND: change the record, then run `node scripts/connections/build.mjs --write`.',
    '// `node scripts/connections/build.mjs --check` reads a hand edit as a difference.',
    '//',
    '// Connections: a place, and what is tied to it. Each place has its rows in three groups (`needs`: what this place',
    '// buys, uses or runs on; `boughtBy`: who buys, uses or runs on it; `goesWith`: the two are used, bought, sold or built',
    '// together, or one of them uses the other) and its companies (`smaller`: the smallest first; `big`: the biggest first;',
    '// no company changes sides). A group holds at most four rows. A row is there only with a source:',
    '// `say` is the sentence, `fact` what the source says, `source` its name, `url` its link, and `day` the day of the',
    '// page, not of the fact. A pair of places has one sentence on both its maps. A gap is a good result: a group, or a',
    '// place\'s companies, can be empty.',
    '',
    `export const CONNECTIONS_READ_ON = ${map.readOn === null ? 'null' : q(map.readOn)}; // the run's day; null while no row has been read`,
    '',
    'export const PLACES = [',
    ...map.places.flatMap((p) => [
      '  {',
      `    id: ${q(p.id)},`,
      `    name: ${q(p.name)},`,
      `    picture: ${q(p.picture)},`,
      `    direction: ${q(p.direction)},`,
      `    offeredId: ${p.offeredId === null ? 'null' : q(p.offeredId)},`,
      ...GROUPS.map((group) => `    ${group}: ${listText(p[group], rowText, '    ')},`),
      `    smaller: ${listText(p.smaller, (c) => `{ symbol: ${q(c.symbol)}, name: ${q(c.name)}, does: ${q(c.does)} }`, '    ')},`,
      `    big: ${listText(p.big, (c) => `{ symbol: ${q(c.symbol)}, name: ${q(c.name)} }`, '    ')},`,
      '  },',
    ]),
    '];',
    '',
  ];
  return lines.join('\n');
}

const DISK = Object.freeze({
  read: (file) => readFileSync(file, 'utf8'),
  write: (file, text) => writeFileSync(file, text, 'utf8'),
  log: (line) => console.log(line),
  error: (line) => console.error(line),
});
const lf = (text) => String(text).replace(/\r\n/g, '\n');

/**
 * Run the command: `--check` (0 when the file on disk is what this script writes, 1 otherwise) or `--write` (0).
 * Anything else: the usage line, and 2. A record that breaks a rule: 1, and nothing written.
 * @param {string[]} argv
 * @param {object} [io]   read, write, log, error; and for the tests the record's file, the made file, the list and `onLists`
 */
export async function main(argv = process.argv.slice(2), io = {}) {
  const { read = DISK.read, write = DISK.write, log = DISK.log, error = DISK.error, recordFile = RECORD_FILE, madeFile = MADE_FILE, list = readList() } = io;
  if (argv.length !== 1 || (argv[0] !== '--check' && argv[0] !== '--write')) { error(USAGE); return 2; }
  let { onLists = null } = io;
  if (!onLists) {
    const { RESEARCH_SESSION_UNIVERSE } = await import('../../api/_utils/sharedResearch/sessionUniverse.js');
    onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
  }
  let text;
  try {
    const record = JSON.parse(read(recordFile));
    const fails = recordFailsOf(record, { list, onLists });
    const map = fails.length === 0 ? mapOf(record, list) : null;
    if (map) fails.push(...mapFailsOf(map, { names: list.names, onLists }));
    if (fails.length > 0) {
      error(`connections build: the record breaks ${fails.length} rule${fails.length === 1 ? '' : 's'}, so no file is made: ${fails.join('; ')}`);
      return 1;
    }
    text = fileTextOf(map);
  } catch (err) {
    error(String(err?.message ?? err));
    return 1;
  }
  if (argv[0] === '--write') {
    write(madeFile, text);
    log(`Wrote ${MADE_FILE_NAME}.`);
    return 0;
  }
  let onDisk = null;
  try { onDisk = read(madeFile); } catch { onDisk = null; }
  if (onDisk === null || lf(onDisk) !== text) {
    error(`${MADE_FILE_NAME} differs from what the script writes. Nobody edits it by hand: change the record and run --write`);
    return 1;
  }
  log(`${MADE_FILE_NAME} matches.`);
  return 0;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main().then((code) => { process.exitCode = code; });
