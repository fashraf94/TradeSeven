// scripts/experiments/setup-lab/tried.mjs
//
// The offline setup lab, WHAT WAS TRIED (session 2), and the command that tries a variant or a suggestion.
//
//   node scripts/experiments/setup-lab/tried.mjs --input <snapshot.ndjson> --variant <change.json> --date 2026-12-23
//   node scripts/experiments/setup-lab/tried.mjs --input <snapshot.ndjson> --suggestion <suggestion.json> --date 2026-12-23 --record
//
// A change file names a card and its version, the one field and its new value: { "card", "version", "field", "to" } and,
// where the new value needs them, "readings". A suggestion file is the suggestion form (suggestion.mjs). The command makes
// the variant, prints its sheet (variants.mjs), and says when the same idea has been tried before.
//
// THE MEMORY. `--record` adds one entry to tried.json, the lab's one small file of every variant run: the idea, the two
// cards, the sheet's counts and the date. An idea is the card's id, the field, the new value and the readings that value
// brought, whatever the version or the date, so the same idea coming back a third time is visible. The variant itself is saved in cards/variants.json, as a new
// version that names its parent; the same change of the same parent keeps the version it was given the first time.
//
// THE DATE IS THE CALLER'S. The lab reads no clock (rule 2): --date is written by the person who runs the command.
//
// WHERE IT WRITES. Two files, both the lab's own: tried.json and cards/variants.json. `--out`, for the sheet, must be outside
// the repository. No other path is written: a suggestion is never a rule change, and nothing here can reach the product's rule sets.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cardOf } from './cards.mjs';
import { LAB_VERSION, LabError } from './constants.mjs';
import { loadInput } from './input.mjs';
import { OWN_PACKS, outsideInput, outsideRepository, readPacks } from './run.mjs';
import { suggestionOf } from './suggestion.mjs';
import { canonical, renderSheet, sheetOf, variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The lab's memory of every variant run. */
export const TRIED_FILE = path.join(HERE, 'tried.json');
/** The variants saved: a pack like any other, each card naming its parent. */
export const VARIANTS_PACK = path.join(HERE, 'cards', 'variants.json');

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const said = (v) => JSON.stringify(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** An idea, whatever the version or the date: the card, the field, the new value and the readings that value brought. */
export const ideaOf = ({ parent, change }) => `${parent.id} ${change.field} ${canonical(change.to)} ${canonical(change.readingsAdded ?? {})}`;

/**
 * One entry of the memory, from a sheet. Counts only.
 * @param {{ sheet: object, date: string, reason?: string|null, promptedBy?: object[] }} a `date`: the caller's, YYYY-MM-DD
 */
export function entryOf({ sheet, date, reason = null, promptedBy = [] }) {
  if (typeof date !== 'string' || !DATE.test(date)) throw new LabError(`tried: the date is ${said(date)}: write the day of the run as YYYY-MM-DD (the lab reads no clock)`);
  return {
    date,
    idea: ideaOf(sheet),
    parent: sheet.parent,
    variant: sheet.variant,
    change: sheet.change,
    reason,
    promptedBy,
    lab: sheet.lab,
    inputSha256: sheet.inputSha256,
    stockNights: sheet.stockNights,
    counts: {
      parentFires: sheet.fires.parent,
      variantFires: sheet.fires.variant,
      onBoth: sheet.fires.kept,
      gained: sheet.fires.gained,
      lost: sheet.fires.lost,
      nightsMoved: sheet.nights.moved,
      stocksMoved: sheet.stocksCounted.moved,
      variantCouldNotBeJudged: sheet.couldNotBeJudged.variant.total,
      parentIndependentFires: sheet.independentFires.parent,
      variantIndependentFires: sheet.independentFires.variant,
    },
  };
}

/** The earlier runs of an entry's idea, oldest first. */
export const triedBefore = (memory, entry) => memory.tried.filter((e) => e.idea === entry.idea);

/** The memory with one entry more. The entry says how many times its idea has now been tried. */
export function addTried(memory, entry) {
  const before = triedBefore(memory, entry);
  return { ...memory, tried: [...memory.tried, { ...entry, timesTried: before.length + 1 }] };
}

/** A line for a person: has this idea been tried before, and when. */
export function beforeLine(before) {
  if (before.length === 0) return 'This idea has not been tried before.';
  return `This idea has been tried ${before.length} time${before.length === 1 ? '' : 's'} before: ${before.map((e) => `${e.date} (as version ${e.variant.version}: ${e.counts.variantFires} fires beside the parent's ${e.counts.parentFires})`).join('; ')}.`;
}

const ABOUT = 'Every variant the offline setup lab has run, with its sheet\'s counts and the date of the run. Counts of where cards fire; every card here is untested.';
const emptyMemory = () => ({ about: ABOUT, lab: LAB_VERSION, tried: [] });

/** The memory in a file; an empty one where there is no file yet. */
export function readTried(file = TRIED_FILE) {
  if (!existsSync(file)) return emptyMemory();
  let memory;
  try {
    memory = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new LabError(`${file}: is not JSON (${e.message})`);
  }
  if (!isPlain(memory) || !Array.isArray(memory.tried)) throw new LabError(`${file}: the memory is written { "tried": [ entry, … ] }`);
  return memory;
}

/** The only places the lab's memory may be written: its own two files, or a file outside the repository (a test's). */
export function assertOwn(file) {
  const full = path.resolve(file);
  if (full !== TRIED_FILE && full !== VARIANTS_PACK && !outsideRepository(full)) throw new LabError(`${file}: the lab writes its memory to its own tried.json and cards/variants.json and to nothing else in the repository`);
  return full;
}

export function saveTried(memory, file = TRIED_FILE) {
  writeFileSync(assertOwn(file), `${JSON.stringify(memory, null, 2)}\n`);
}

/** The variants pack with one card more: a pack like any other, every card checked by the card form on its way in. */
export function saveVariant(variant, file = VARIANTS_PACK) {
  const full = assertOwn(file);
  const pack = existsSync(full) ? JSON.parse(readFileSync(full, 'utf8')) : { cards: [] };
  if (!isPlain(pack) || !Array.isArray(pack.cards)) throw new LabError(`${file}: a pack is written { "cards": [ card, … ] }`);
  const docs = [...pack.cards, variant.doc];
  docs.forEach(cardOf);
  if (docs.some((d, n) => docs.findIndex((o) => o.id === d.id && o.version === d.version) !== n)) throw new LabError(`${file}: card "${variant.id}" version ${variant.version} is already saved: a changed card is a new version`);
  writeFileSync(full, `${JSON.stringify({ cards: docs }, null, 2)}\n`);
}

const CHANGE_FIELDS = Object.freeze(['card', 'version', 'field', 'to', 'readings']);

/**
 * Make a change's variant and its sheet. The same change of the same parent, already among the cards, is that card again
 * (its version stands); a new one takes the version after the card's latest.
 * @param {{ input: object, cards: object[], change: { card, version, field, to, readings? }, stocks?: string[] }} a
 * @returns {{ parent, variant, sheet, saved: boolean }} `saved`: the variant was already among the cards
 */
export function tryChange({ input, cards, change, stocks }) {
  if (!isPlain(change)) throw new LabError('change: is written { "card": …, "version": …, "field": …, "to": … }');
  const stray = Object.keys(change).find((k) => !CHANGE_FIELDS.includes(k));
  if (stray) throw new LabError(`change: "${stray}" is not part of a change: it takes ${CHANGE_FIELDS.join(', ')}`);
  const versions = cards.filter((c) => c.id === change.card).map((c) => c.version).sort((a, b) => a - b);
  if (versions.length === 0) throw new LabError(`change: "card" is ${said(change.card)}: the lab holds no card of that id`);
  const parent = cards.find((c) => c.id === change.card && c.version === change.version);
  if (!parent) throw new LabError(`change: "version" is ${said(change.version)}: the lab holds version ${versions.join(', ')} of "${change.card}"`);
  const made = variantOf(parent, { field: change.field, to: change.to, ...(change.readings === undefined ? {} : { readings: change.readings }) }, { version: versions.at(-1) + 1 });
  const twin = cards.find((c) => c.id === parent.id && canonical(c.doc.parent ?? null) === canonical(made.doc.parent) && canonical(c.doc.change ?? null) === canonical(made.doc.change) && canonical(c.doc.readings) === canonical(made.doc.readings));
  const variant = twin ?? made;
  return { parent, variant, sheet: sheetOf(input, parent, variant, stocks ? { stocks } : {}), saved: Boolean(twin) };
}

// ---------------------------------------------------------------- from a terminal

const OPTIONS = Object.freeze(['--input', '--variant', '--suggestion', '--date', '--out', '--stocks']);

export function argsOf(argv) {
  const a = { input: null, variant: null, suggestion: null, date: null, out: null, stocks: null, record: false };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--record') { a.record = true; continue; }
    if (!OPTIONS.includes(flag)) throw new LabError(`"${flag}" is not an option: ${OPTIONS.join(', ')}, --record`);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) throw new LabError(`${flag} needs a value after it`);
    if (flag === '--stocks') a.stocks = value.split(',').map((s) => s.trim()).filter(Boolean);
    else a[flag.slice(2)] = value;
    i += 1;
  }
  if (!a.input) throw new LabError('give --input <the saved prices>');
  if ((a.variant === null) === (a.suggestion === null)) throw new LabError('give --variant <a change file> or --suggestion <a suggestion file>: one of the two');
  if (typeof a.date !== 'string' || !DATE.test(a.date)) throw new LabError(`--date is ${said(a.date)}: write the day of the run as YYYY-MM-DD (the lab reads no clock)`);
  if (a.out !== null && !outsideInput(a.out, a.input)) throw new LabError(`--out ${a.out} is in the input's own folder: nothing is written beside the saved prices`);
  if (a.out !== null && !outsideRepository(a.out)) throw new LabError(`--out ${a.out} is inside the repository: a sheet is written outside it`);
  if (a.record && a.stocks) throw new LabError('--record keeps the counts of a whole run: leave --stocks out');
  return a;
}

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new LabError(`${file}: is not JSON (${e.message})`);
  }
};

/** The cards the lab holds: its own packs, and the variants saved so far. */
export const cardsHeld = (variants = VARIANTS_PACK) => readPacks([...OWN_PACKS, ...(existsSync(variants) ? [variants] : [])]);

/**
 * Try a change or a suggestion on an input: make the variant, print its sheet, say whether the idea was tried before and,
 * when asked, record it. This is all a suggestion ever does: it writes the lab's two own files and nothing else.
 * @param {object} a
 * @param {object} a.input input.mjs loadInput's or inputOf's
 * @param {object} a.doc a change file's document, or a suggestion's (`a.suggestion: true`)
 * @param {string} a.date the day of the run, YYYY-MM-DD, written by the caller
 * @param {boolean} [a.record] add the run to the memory and save the variant
 * @param {{ tried: string, variants: string }} [a.files] where the memory and the variants are kept (the lab's own; a test hands in its own)
 * @returns {{ sheet, entry, before, variant }} what was printed, as data
 */
export function tryAndRecord({ input, doc, suggestion: asSuggestion = false, date, record = false, stocks = null, say = () => {}, files = { tried: TRIED_FILE, variants: VARIANTS_PACK } }) {
  const cards = cardsHeld(files.variants);
  const suggestion = asSuggestion ? suggestionOf(doc, cards) : null;
  const change = suggestion ? { card: suggestion.card.id, version: suggestion.card.version, ...suggestion.change } : doc;
  const { variant, sheet, saved } = tryChange({ input, cards, change, stocks });
  const memory = readTried(files.tried);
  const entry = entryOf({ sheet, date, reason: suggestion?.reason ?? null, promptedBy: suggestion?.promptedBy ?? [] });
  const before = triedBefore(memory, entry);
  say(renderSheet(sheet));
  say(beforeLine(before));
  if (record) {
    if (stocks) throw new LabError('tried: a run on a part of the stocks is not recorded: the memory keeps the counts of whole runs');
    if (!saved) saveVariant(variant, files.variants);
    saveTried(addTried(memory, entry), files.tried);
    say(`Recorded: ${variant.id} version ${variant.version}, on ${date}.`);
  }
  return { sheet, entry, before, variant };
}

export async function main(argv, say = console.log) {
  const a = argsOf(argv);
  const doc = readJson(a.variant ?? a.suggestion);
  const input = await loadInput(a.input);
  const stocks = a.stocks ? input.stocks.filter((s) => a.stocks.includes(s)) : null;
  const done = tryAndRecord({ input, doc, suggestion: a.suggestion !== null, date: a.date, record: a.record, stocks, say });
  if (a.out !== null) {
    mkdirSync(a.out, { recursive: true });
    const name = `${done.variant.id}-v${done.variant.version}`;
    writeFileSync(path.join(a.out, `${name}.sheet.json`), `${JSON.stringify(done.sheet, null, 2)}\n`);
    writeFileSync(path.join(a.out, `${name}.sheet.md`), renderSheet(done.sheet));
  }
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof LabError ? e.message : e);
    process.exitCode = 1;
  });
}
