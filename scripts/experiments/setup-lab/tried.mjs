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
// cards, the sheet's counts and the date. An idea is the card's id with what the change takes out of what the card asks
// and what it puts in (variants.mjs ideaOf), whatever the version, the date, the path or the labels it was written with,
// so the same idea coming back a third time is visible. The variant itself is saved in cards/variants.json, as a new
// version that names its parent; the same change of the same parent keeps the version it was given the first time. The
// same run recorded twice (one date, one input, the same counts) is kept once.
//
// THE DATE IS THE CALLER'S. The lab reads no clock (rule 2): --date is written by the person who runs the command.
//
// WHERE IT WRITES. Two files, both the lab's own: tried.json and cards/variants.json. `--out`, for the sheet, must be outside
// the repository and every other checkout of one, and is written before the run is recorded, so a sheet that could not be
// written leaves nothing recorded. No other path is written: a suggestion is never a rule change, and nothing here can
// reach the product's rule sets. (The two files are written whole, one after the other; a write cut short leaves a file
// the next run refuses by name, never one it reads wrongly.)

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cardOf } from './cards.mjs';
import { LAB_VERSION, LabError, SUGGESTION_REASONS } from './constants.mjs';
import { loadInput } from './input.mjs';
import { OWN_PACKS, outsideInput, outsideRepository, readPacks, stocksAsked } from './run.mjs';
import { suggestionOf } from './suggestion.mjs';
import { canonical, renderSheet, sheetOf, variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The lab's memory of every variant run. */
export const TRIED_FILE = path.join(HERE, 'tried.json');
/** The variants saved: a pack like any other, each card naming its parent. */
export const VARIANTS_PACK = path.join(HERE, 'cards', 'variants.json');

const said = (v) => JSON.stringify(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * A day that exists, written YYYY-MM-DD: a month from 01 to 12 and a day that month has, leap years counted. This is
 * arithmetic on the three numbers the caller wrote; no clock and no calendar of the machine is read (rule 2).
 */
export function isDay(text) {
  const m = typeof text === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) : null;
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year >= 2000 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}
const DAY_SHAPE = 'write the day of the run as YYYY-MM-DD, a day that exists (the lab reads no clock)';

/** The counts an entry keeps of its sheet, in the order they are written. */
export const COUNTS = Object.freeze([
  'parentFires', 'variantFires', 'onBoth',
  'gained', 'gainedWhereTheParentSaidNo', 'gainedWhereTheParentCouldNotBeJudged',
  'lost', 'lostWhereTheVariantSaysNo', 'lostWhereTheVariantCouldNotBeJudged',
  'nightsMoved', 'stocksMoved', 'parentCouldNotBeJudged', 'variantCouldNotBeJudged', 'parentIndependentFires', 'variantIndependentFires',
]);
const ENTRY_FIELDS = Object.freeze(['date', 'idea', 'parent', 'variant', 'change', 'reason', 'promptedBy', 'lab', 'inputSha256', 'stockNights', 'counts', 'timesTried']);
const isRef = (v) => isPlain(v) && typeof v.id === 'string' && v.id !== '' && Number.isInteger(v.version) && v.version >= 1;

/**
 * What is wrong with an entry of the memory, in words, or null. An entry is its fields and no other, its counts are whole
 * numbers that add up, and it names the two cards. A memory edited by hand into something else is refused when it is read.
 */
export function entryProblem(e) {
  if (!isPlain(e)) return `is ${said(e)}, not an entry`;
  const keys = Object.keys(e);
  const missing = ENTRY_FIELDS.find((k) => !keys.includes(k));
  if (missing) return `has no "${missing}"`;
  const stray = keys.find((k) => !ENTRY_FIELDS.includes(k));
  if (stray) return `has "${stray}", which is not part of an entry: it takes ${ENTRY_FIELDS.join(', ')}`;
  if (!isDay(e.date)) return `is dated ${said(e.date)}: ${DAY_SHAPE}`;
  if (typeof e.idea !== 'string' || e.idea === '') return 'names no idea';
  if (!isRef(e.parent) || !isRef(e.variant) || e.parent.id !== e.variant.id || e.variant.version <= e.parent.version) return 'does not name a card and a later version of it as { "id", "version" }';
  if (!isPlain(e.change) || typeof e.change.field !== 'string') return 'does not say which field changed';
  if (e.reason !== null && !SUGGESTION_REASONS.includes(e.reason)) return `gives the reason ${said(e.reason)}: null, or one of ${SUGGESTION_REASONS.join(', ')}`;
  if (!Array.isArray(e.promptedBy) || e.promptedBy.some((p) => !isPlain(p) || Object.keys(p).join() !== 'kind,id' || typeof p.kind !== 'string' || typeof p.id !== 'string')) return 'has a "promptedBy" that is not a list of { "kind", "id" }';
  if (typeof e.lab !== 'string' || !(e.inputSha256 === null || typeof e.inputSha256 === 'string')) return 'does not say which lab counted which input';
  if (!Number.isInteger(e.stockNights) || e.stockNights < 0) return `has ${said(e.stockNights)} stock-nights`;
  if (!Number.isInteger(e.timesTried) || e.timesTried < 1) return `says its idea was tried ${said(e.timesTried)} times`;
  const c = e.counts;
  if (!isPlain(c) || Object.keys(c).join() !== COUNTS.join()) return `has counts other than ${COUNTS.join(', ')}`;
  const bad = COUNTS.find((k) => !Number.isInteger(c[k]) || c[k] < 0);
  if (bad) return `has ${said(c[bad])} for ${bad}: a count is a whole number`;
  if (c.onBoth + c.gained !== c.variantFires || c.onBoth + c.lost !== c.parentFires) return 'has fires that do not add up: on both and gained make the variant\'s, on both and lost make the parent\'s';
  if (c.gainedWhereTheParentSaidNo + c.gainedWhereTheParentCouldNotBeJudged !== c.gained || c.lostWhereTheVariantSaysNo + c.lostWhereTheVariantCouldNotBeJudged !== c.lost) return 'has gained or lost fires that are not the sum of their two kinds';
  // every fire that moved is one stock on one night; no stock-night holds two of the things counted apart
  const moved = c.gained + c.lost;
  if ((moved === 0) !== (c.nightsMoved === 0) || (moved === 0) !== (c.stocksMoved === 0) || c.nightsMoved > moved || c.stocksMoved > moved || c.nightsMoved * c.stocksMoved < moved) return 'has nights and stocks moved that cannot hold the fires gained and lost';
  if (c.parentFires + c.parentCouldNotBeJudged > e.stockNights || c.variantFires + c.variantCouldNotBeJudged > e.stockNights) return 'counts more than its stock-nights';
  if (c.lostWhereTheVariantCouldNotBeJudged > c.variantCouldNotBeJudged || c.gainedWhereTheParentCouldNotBeJudged > c.parentCouldNotBeJudged) return 'has more fires moved by "could not be judged" than nights that could not be judged';
  if (c.parentIndependentFires > c.parentFires || c.variantIndependentFires > c.variantFires) return 'has more independent fires than fires';
  return null;
}

/**
 * One entry of the memory, from a sheet. Counts only.
 * @param {{ sheet: object, date: string, reason?: string|null, promptedBy?: object[] }} a `date`: the caller's, YYYY-MM-DD
 */
export function entryOf({ sheet, date, reason = null, promptedBy = [] }) {
  if (!isDay(date)) throw new LabError(`tried: the date is ${said(date)}: ${DAY_SHAPE}`);
  return {
    date,
    idea: sheet.idea,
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
      // rule 4: a fire that moved because a card could not be judged is never kept as if the card had said no
      gainedWhereTheParentSaidNo: sheet.gained.whereTheParentSaidNo,
      gainedWhereTheParentCouldNotBeJudged: sheet.gained.whereTheParentCouldNotBeJudged,
      lost: sheet.fires.lost,
      lostWhereTheVariantSaysNo: sheet.lost.whereTheVariantSaysNo,
      lostWhereTheVariantCouldNotBeJudged: sheet.lost.whereTheVariantCouldNotBeJudged,
      nightsMoved: sheet.nights.moved,
      stocksMoved: sheet.stocksCounted.moved,
      parentCouldNotBeJudged: sheet.couldNotBeJudged.parent.total,
      variantCouldNotBeJudged: sheet.couldNotBeJudged.variant.total,
      parentIndependentFires: sheet.independentFires.parent,
      variantIndependentFires: sheet.independentFires.variant,
    },
  };
}

/** The earlier runs of an entry's idea, oldest first. */
export const triedBefore = (memory, entry) => memory.tried.filter((e) => e.idea === entry.idea);

/** The same run: one date, one input, one lab, the same two cards and the same counts. Recorded once, however often the command is given. */
export const sameRun = (a, b) => canonical({ ...a, timesTried: null }) === canonical({ ...b, timesTried: null });

/** The memory with one entry more. The entry says how many times its idea has now been tried. A run already there is not added again. */
export function addTried(memory, entry) {
  if (memory.tried.some((e) => sameRun(e, entry))) return memory;
  const before = triedBefore(memory, entry);
  return { ...memory, tried: [...memory.tried, { ...entry, timesTried: before.length + 1 }] };
}

/**
 * A line for a person: has this idea been tried before, when, on which input, and with what counts. Fires lost because
 * the variant could not be judged are said apart from fires lost because it said no (rule 4).
 */
export function beforeLine(before) {
  if (before.length === 0) return 'This idea has not been tried before.';
  const one = (e) => {
    const c = e.counts;
    const lost = c.lost === 0 ? 'none lost' : `${c.lost} lost: the variant said no on ${c.lostWhereTheVariantSaysNo} and could not be judged on ${c.lostWhereTheVariantCouldNotBeJudged}`;
    return `${e.date}, version ${e.variant.version} beside version ${e.parent.version}, on ${e.stockNights} stock-nights of input ${String(e.inputSha256).slice(0, 12)}: ${c.variantFires} fires beside the parent's ${c.parentFires} (${c.gained} gained; ${lost})`;
  };
  return `This idea has been tried ${before.length} time${before.length === 1 ? '' : 's'} before. ${before.map(one).join('. ')}.`;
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
  memory.tried.forEach((e, n) => {
    const problem = entryProblem(e);
    if (problem) throw new LabError(`${file}: entry ${n + 1} ${problem}`);
  });
  return memory;
}

/**
 * The only places the lab's memory may be written: its own two files, or a file outside the repository (a test's).
 * The path is judged as it was written, before it is resolved: Linux resolves "//name/…" to a plain "/name/…" and
 * Windows resolves "//x" to a folder on the current drive, so a check of the resolved path would let through on one
 * system what it refuses on the other.
 */
export function assertOwn(file) {
  const full = typeof file === 'string' ? path.resolve(file) : null;
  if (full === null || (full !== TRIED_FILE && full !== VARIANTS_PACK && !outsideRepository(file))) throw new LabError(`${file}: the lab writes its memory to its own tried.json and cards/variants.json and to nothing else in the repository`);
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
  writeFileSync(assertOwn(file), `${JSON.stringify({ cards: docs }, null, 2)}\n`);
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
  const kin = cards.filter((c) => c.id === parent.id && canonical(c.doc.parent ?? null) === canonical(made.doc.parent));
  // a saved card that says it is this change must ask what this change asks: one edited by hand since is not run as if it were
  const edited = kin.find((c) => canonical(c.doc.change ?? null) === canonical(made.doc.change) && c.asks !== made.asks);
  if (edited) throw new LabError(`change: version ${edited.version} of "${edited.id}" is saved as this change of version ${parent.version}, but it does not ask what version ${parent.version} with that one field changed asks: the saved variants were edited by hand. A changed card is a new version`);
  // the same change of the same parent, whatever labels it was written with, is the card saved the first time
  const twin = kin.find((c) => c.asks === made.asks);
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
  if (!isDay(a.date)) throw new LabError(`--date is ${said(a.date)}: ${DAY_SHAPE}`);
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
 * @param {(done: { sheet, variant }) => void} [a.keepSheet] writes the sheet somewhere of the caller's: called before anything
 *   is recorded, so a sheet that could not be written leaves nothing recorded
 * @returns {{ sheet, entry, before, variant }} what was printed, as data
 */
export function tryAndRecord({ input, doc, suggestion: asSuggestion = false, date, record = false, stocks = null, say = () => {}, files = { tried: TRIED_FILE, variants: VARIANTS_PACK }, keepSheet = null }) {
  const cards = cardsHeld(files.variants);
  const suggestion = asSuggestion ? suggestionOf(doc, cards) : null;
  const change = suggestion ? { card: suggestion.card.id, version: suggestion.card.version, ...suggestion.change } : doc;
  const { variant, sheet, saved } = tryChange({ input, cards, change, stocks });
  const memory = readTried(files.tried);
  const entry = entryOf({ sheet, date, reason: suggestion?.reason ?? null, promptedBy: suggestion?.promptedBy ?? [] });
  const before = triedBefore(memory, entry);
  if (record && stocks) throw new LabError('tried: a run on a part of the stocks is not recorded: the memory keeps the counts of whole runs');
  say(renderSheet(sheet));
  say(beforeLine(before));
  if (keepSheet) keepSheet({ sheet, variant });
  if (record) {
    const next = addTried(memory, entry);
    if (next === memory) say(`Already recorded: this run of ${variant.id} version ${variant.version} on ${date}, with the same counts. It is kept once.`);
    else {
      if (!saved) saveVariant(variant, files.variants);
      saveTried(next, files.tried);
      say(`Recorded: ${variant.id} version ${variant.version}, on ${date}.`);
    }
  }
  return { sheet, entry, before, variant };
}

/** A sheet's two files, by name, as text: what the command writes to --out. */
export function sheetFiles({ sheet, variant }) {
  const stem = `${variant.id}-v${variant.version}`;
  return { [`${stem}.sheet.json`]: `${JSON.stringify(sheet, null, 2)}\n`, [`${stem}.sheet.md`]: renderSheet(sheet) };
}

/**
 * The command. `o.load` reads the input and `o.files` say where the memory and the variants are kept: the lab's own, unless
 * a test hands in its own.
 */
export async function main(argv, { say = console.log, load = loadInput, files } = {}) {
  const a = argsOf(argv);
  const doc = readJson(a.variant ?? a.suggestion);
  const input = await load(a.input);
  const stocks = a.stocks ? stocksAsked(input, a.stocks) : null;
  const keepSheet = a.out === null ? null : (done) => {
    mkdirSync(a.out, { recursive: true });
    for (const [name, text] of Object.entries(sheetFiles(done))) writeFileSync(path.join(a.out, name), text);
  };
  return tryAndRecord({ input, doc, suggestion: a.suggestion !== null, date: a.date, record: a.record, stocks, say, keepSheet, ...(files ? { files } : {}) });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof LabError ? e.message : e);
    process.exitCode = 1;
  });
}
