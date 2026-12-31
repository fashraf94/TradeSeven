// scripts/experiments/directions-exam-run/pack.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE PACK'S DOOR. The sealed pack is kept outside every repository by the founder, who
// gives the run its path. This file is the only one that opens it, and it is opened by a real run only.
//
// THE CHECKS, IN THIS ORDER, and before the run's folder, the keys or the app: the path (a whole path, a plain file,
// outside every repository), its exact name, its size, its SHA-256, then its shape. NO MESSAGE CARRIES ANYTHING OF WHAT
// THE FILE HOLDS: a refusal names the check, and a case by its place in the list. The JSON reader's own words are never
// passed on (they quote the text).
//
// A DRY RUN takes the made-up pack and nothing else: a file with the sealed pack's name is refused before it is opened,
// and a file whose hash is the sealed pack's is refused whatever its name. The made-up pack is known by its own schema
// word, never by its bytes (a Windows checkout may write its line ends another way).

import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outDirOf } from '../offered-directions-run/runtime.mjs';

/** The sealed pack, as the build prompt of 31 Dec 2026 gives it: its name, hash and size, and nothing else of it. */
export const SEALED = Object.freeze({
  name: 'cases.leave-out-1.json',
  sha256: '95307de9b4195c9a12a2ab784322f92ba8cc4c0f5874e87677f11f207a8389ee',
  bytes: 2297,
  schema: 'e2-directions-cases-3',
});
export const MADE_UP_SCHEMA = 'directions-exam-made-up-1';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const MADE_UP_FILE = path.join(HERE, '__fixtures__', 'pack.made-up.json');

/**
 * The four parts: the id's letter, how many cases the sealed pack holds and how many runs each has. The sealed pack holds no
 * filled form, and one that does is refused; the part stays known, for the made-up pack and its dry run.
 */
export const PARTS = Object.freeze({
  first_look: Object.freeze({ letter: 'F', cases: 6, runs: 2 }),
  read: Object.freeze({ letter: 'S', cases: 8, runs: 2 }),
  whole_run: Object.freeze({ letter: 'W', cases: 1, runs: 2 }),
  filled_form: Object.freeze({ letter: 'D', cases: 0, runs: 1 }),
});
export const PART_NAMES = Object.freeze(Object.keys(PARTS));
const CASE_FIELDS = Object.freeze(['id', 'part', 'runs', 'sentence', 'stopAfter']);

const refused = (why) => new Error(`directions exam: the pack was refused: ${why}; nothing was sent`);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The cases, checked. `sealed`: the counts and ids of the sealed pack are asked for; the made-up pack may hold any number
 * of each part. The answer keeps each case's own fields and nothing else.
 */
export function casesOf(pack, { sealed }) {
  if (!isObject(pack)) throw refused('it is not an object');
  if (pack.schema !== (sealed ? SEALED.schema : MADE_UP_SCHEMA)) throw refused('its schema is not the one expected');
  if (Object.keys(pack).some((k) => !['schema', 'note', 'cases'].includes(k))) throw refused('it holds a field beside schema, note and cases');
  if (!Array.isArray(pack.cases) || pack.cases.length === 0) throw refused('it holds no list of cases');
  const seen = new Set();
  const cases = pack.cases.map((c, i) => {
    const at = `case ${i + 1} of the list`;
    if (!isObject(c)) throw refused(`${at} is not an object`);
    if (Object.keys(c).some((k) => !CASE_FIELDS.includes(k))) throw refused(`${at} holds a field that is not known`);
    if (typeof c.part !== 'string' || !Object.hasOwn(PARTS, c.part)) throw refused(`${at} names no part`);
    const { letter, runs } = PARTS[c.part];
    if (typeof c.id !== 'string' || !new RegExp(`^${letter}[1-9][0-9]?$`).test(c.id)) throw refused(`${at} has an id that does not fit its part`);
    if (seen.has(c.id)) throw refused(`${at} repeats an id`);
    seen.add(c.id);
    if (c.runs !== runs) throw refused(`${at} has another number of runs than its part`);
    if (typeof c.sentence !== 'string' || c.sentence.trim() === '') throw refused(`${at} has no sentence`);
    if (Object.hasOwn(c, 'stopAfter') && (c.part !== 'read' || c.stopAfter !== 'read')) throw refused(`${at} has a stop that does not fit its part`);
    return Object.freeze({ id: c.id, part: c.part, runs: c.runs, sentence: c.sentence });
  });
  if (sealed) {
    for (const [part, { letter, cases: n }] of Object.entries(PARTS)) {
      if (cases.filter((c) => c.part === part).length !== n) throw refused(`it holds another number of ${part} cases`);
      for (let i = 1; i <= n; i += 1) if (!seen.has(`${letter}${i}`)) throw refused(`a ${part} id is missing`);
    }
  }
  return Object.freeze(cases);
}

/**
 * Open a pack. `mode` 'real' takes the sealed pack only; 'dry' takes the made-up one only. `expect`: the sealed pack's
 * pins; a test hands its own made-up ones here, and no setting reaches them.
 * @returns {{ cases: object[], sha256: string, bytes: number, name: string }}
 */
export function openPack({ file, mode, repoRoot, expect = SEALED }) {
  if (mode !== 'real' && mode !== 'dry') throw refused('no mode was given');
  const real = mode === 'real';
  if (typeof file !== 'string' || file.trim() === '') throw refused(real ? 'D3_PACK must hold its whole path' : 'no file was named');
  if (!path.isAbsolute(file)) throw refused('its path must be a whole path, from the drive on');
  const name = path.basename(file);
  if (real) {
    // outside every repository, checked as the run's own folder is (runtime.mjs outDirOf), links and junctions followed
    try {
      outDirOf({ name: 'the-pack', parent: path.dirname(file), repoRoot });
    } catch {
      throw refused('it must be a file outside every repository');
    }
  } else if (/cases\./i.test(name)) {
    throw refused('a dry run takes the made-up pack only, and this name is a sealed pack\'s');
  }
  if (!existsSync(file) || !lstatSync(file).isFile()) throw refused('there is no plain file at that path');
  if (real && name !== expect.name) throw refused('its name is not the sealed pack\'s');
  if (real && lstatSync(file).size !== expect.bytes) throw refused(`its size is not ${expect.bytes} bytes`);
  const raw = readFileSync(file);
  const sha256 = createHash('sha256').update(raw).digest('hex');
  if (real && raw.length !== expect.bytes) throw refused(`its size is not ${expect.bytes} bytes`);
  if (real && sha256 !== expect.sha256) throw refused('its SHA-256 is not the sealed pack\'s');
  if (!real && sha256 === expect.sha256) throw refused('this is the sealed pack, and a dry run never takes it');
  let pack;
  try {
    pack = JSON.parse(raw.toString('utf8'));
  } catch {
    throw refused('it cannot be read as JSON');
  }
  return { cases: casesOf(pack, { sealed: real && expect === SEALED }), sha256, bytes: raw.length, name };
}

/** Every sitting, in the order they are sat: run 1 of every case, in the pack's own order, before run 2 of any. */
export function sittingsOf(cases) {
  const most = Math.max(0, ...cases.map((c) => c.runs));
  const out = [];
  for (let run = 1; run <= most; run += 1) for (const c of cases) if (c.runs >= run) out.push({ kase: c, run });
  return out;
}

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * A function that takes the pack's sentences out of a text, for the screen, the log and the counts page: whole, with
 * their spaces written any way, and cut short (a line that holds the first 24 characters of one is cut there). NEVER
 * used on the exam owner's print (the owner's own answer): a model's line there stays as it was written.
 */
export function sentenceScrubberOf(cases) {
  const spaced = (s) => s.trim().split(/\s+/).map(escaped).join('\\s+');
  const whole = cases.map((c) => new RegExp(spaced(c.sentence), 'gi'));
  const starts = cases.filter((c) => c.sentence.trim().length > 24).map((c) => new RegExp(`${spaced(c.sentence.trim().slice(0, 24))}[^\\n]*`, 'gi'));
  return (text) => {
    let out = String(text);
    for (const re of whole) out = out.replace(re, () => '[a sentence of the pack]');
    for (const re of starts) out = out.replace(re, () => '[a sentence of the pack, cut]');
    return out;
  };
}
