// scripts/experiments/setup-lab/suggestion.test.js
//
// The offline setup lab, THE SUGGESTION FORM and THE MEMORY OF WHAT WAS TRIED, over the made-up market.
//   the form            a card and version, the one field, its old and new value, a reason from the fixed list, what prompted
//                       it; each thing wrong is refused with a line a person can act on
//   run as a variant    a suggestion's sheet is the sheet of the same change made by hand
//   never a rule change checking and running a suggestion changes no card and writes no file but the lab's own two; the
//                       product's rule sets are byte for byte what they were
//   the memory          every run with its counts and its date; the same idea coming back a third time is visible

import { afterAll, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketOf, STOCKS } from './__fixtures__/market.mjs';
import { LAB_VERSION, LabError, SUGGESTION_REASONS, UNTESTED } from './constants.mjs';
import { cardOf } from './cards.mjs';
import { outsideInput, outsideRepository, OWN_PACKS, readPacks, REPOSITORY, stocksAsked } from './run.mjs';
import { PROMPT_ID, PROMPT_KINDS, suggestionOf } from './suggestion.mjs';
import {
  addTried, argsOf, assertOwn, beforeLine, cardsHeld, COUNTS, entryOf, entryProblem, isDay, main, readTried, sameRun, saveTried, saveVariant, sheetFiles, TRIED_FILE, triedBefore,
  tryAndRecord, tryChange, VARIANTS_PACK,
} from './tried.mjs';
import { canonical, ideaOf, renderSheet, sheetOf, variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const exampleOf = (name) => JSON.parse(readFileSync(path.join(HERE, 'examples', `${name}.json`), 'utf8'));
const cards = readPacks(OWN_PACKS);
const [breakout, pullback] = cards;
const m = marketOf();
const SLOW = 60_000;

const EXAMPLE = exampleOf('suggestion.example');
const LONG = exampleOf('pullback-above-long-average');
/** The example with one thing changed. */
const but = (edit) => { const doc = structuredClone(EXAMPLE); edit(doc); return doc; };

/** A folder of the test's own, outside the repository, for a memory and a variants pack. */
const made = [];
function ownFiles() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'setup-lab-test-'));
  made.push(dir);
  return { dir, tried: path.join(dir, 'tried.json'), variants: path.join(dir, 'variants.json') };
}
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

describe('the suggestion form', () => {
  it('the example: the card and version, the one field, its old and new value, a reason, and what prompted it', () => {
    const s = suggestionOf(EXAMPLE, cards);
    expect(s.card).toBe(breakout);
    expect(s.change).toEqual({ field: '/conditions/all/4/factor', to: 2 });
    expect([s.from, s.reason]).toEqual([1.5, 'fired_too_often']);
    expect(s.promptedBy).toEqual([{ kind: 'plan', id: 'example-plan-id' }, { kind: 'case', id: 'example-case-id' }]);
  });

  it('where the card has nothing written, the old value is null and the suggestion is taken', () => {
    const s = suggestionOf(but((d) => { d.field = '/conditions/all/0/factor'; d.from = null; d.to = 1.1; }), cards);
    expect([s.from, s.change]).toEqual([null, { field: '/conditions/all/0/factor', to: 1.1 }]);
  });

  it('an id as the product stores it is taken: letters, digits, and - _ . : between them, up to 80', () => {
    for (const id of ['p1', 'case-17', 'AAPL:2026-03-04:breakout', 'plan_9f8e.2', 'x'.repeat(80)]) {
      expect(PROMPT_ID.test(id), id).toBe(true);
      expect(suggestionOf(but((d) => { d.promptedBy = [{ kind: 'plan', id }]; }), cards).promptedBy).toEqual([{ kind: 'plan', id }]);
    }
    for (const id of ['', ' p1', 'p 1', 'won +12%', '-p1', 'x'.repeat(81), 'a/b', 'p1\n']) expect(PROMPT_ID.test(id), JSON.stringify(id)).toBe(false);
    // the same id as a plan and as a case is two prompts
    expect(suggestionOf(but((d) => { d.promptedBy = [{ kind: 'plan', id: 'a1' }, { kind: 'case', id: 'a1' }]; }), cards).promptedBy).toHaveLength(2);
  });

  it('a new condition: nothing was there, so its old value is null, and the readings it names come with it', () => {
    const doc = { card: LONG.card, version: 1, field: LONG.field, from: null, to: LONG.to, readings: LONG.readings, reason: 'missed_a_condition', promptedBy: [{ kind: 'case', id: 'case-17' }] };
    const s = suggestionOf(doc, cards);
    expect(s.card).toBe(pullback);
    expect(s.change).toEqual({ field: LONG.field, to: LONG.to, readings: LONG.readings });
    expect(s.from).toBeNull();
  });

  it('the old value is the card\'s, whatever order its keys were written in', () => {
    const held = breakout.doc.conditions.all[3];
    const doc = { card: 'tf1-breakout', version: 1, field: '/conditions/all/3', from: { right: held.right, op: held.op, left: held.left, label: held.label }, to: { ...held, op: '>' }, reason: 'fired_too_early', promptedBy: [{ kind: 'plan', id: 'p1' }] };
    expect(suggestionOf(doc, cards).from).toEqual(held);
  });

  it('the fixed lists', () => {
    expect(SUGGESTION_REASONS).toEqual(['fired_too_early', 'fired_too_late', 'fired_too_often', 'fired_too_rarely', 'missed_a_condition', 'one_condition_too_many', 'worth_a_look']);
    expect(PROMPT_KINDS).toEqual(['plan', 'case']);
    for (const reason of SUGGESTION_REASONS) expect(suggestionOf(but((d) => { d.reason = reason; }), cards).reason).toBe(reason);
  });

  it.each([
    ['not a document', [EXAMPLE], /suggestion: the document is not a JSON object: write \{ "card": …/],
    ['a key that is not part of it', but((d) => { d.confidence = 0.9; }), /"confidence" is not part of a suggestion: it takes card, version, field, from, to, readings, reason, promptedBy/],
    ['no card', but((d) => { delete d.card; }), /"card" is undefined: write the id of a card the lab holds/],
    ['a card the lab does not hold', but((d) => { d.card = 'tf1-gap-up'; }), /"card" is "tf1-gap-up": the lab holds no card of that id/],
    ['a version that is not a number', but((d) => { d.version = '1'; }), /"version" is "1": write the card's version, a whole number/],
    ['a version the lab does not hold', but((d) => { d.version = 4; }), /"version" is 4: the lab holds version 1 of "tf1-breakout"/],
    ['a field that is not what a card looks for', but((d) => { d.field = '/name'; }), /"field" is "\/name": a variant changes what a card looks for/],
    ['no field', but((d) => { delete d.field; }), /"field" is undefined: write the path of the one field/],
    ['no old value', but((d) => { delete d.from; }), /"from" is missing: write the field's value in that version of the card, or null where nothing is written/],
    ['an old value the card does not have', but((d) => { d.from = 2; }), /"from" is 2: version 1 of "tf1-breakout" has 1\.5 at \/conditions\/all\/4\/factor\. The suggestion was written against another card/],
    ['an old value of null where the card has one', but((d) => { d.from = null; }), /"from" is null: version 1 of "tf1-breakout" has 1\.5 at/],
    ['no new value', but((d) => { delete d.to; }), /"to" is missing: write the field's new value/],
    ['a new value that is the old one', but((d) => { d.to = 1.5; }), /"to" is 1\.5, what the card already has at \/conditions\/all\/4\/factor: a variant changes one field/],
    ['a new value that leaves a malformed card', but((d) => { d.to = 'twice'; }), /card "tf1-breakout": conditions\.all\[4\]\.factor is "twice": write a number, or leave it out for 1/],
    ['a reason that is not on the list', but((d) => { d.reason = 'it_would_have_won'; }), /"reason" is "it_would_have_won": write one of fired_too_early, fired_too_late, fired_too_often, fired_too_rarely, missed_a_condition, one_condition_too_many, worth_a_look/],
    ['no reason', but((d) => { delete d.reason; }), /"reason" is undefined: write one of fired_too_early/],
    ['nothing that prompted it', but((d) => { d.promptedBy = []; }), /"promptedBy" is \[\]: write the plans or cases that prompted it, as \[ \{ "kind": "plan", "id": "<its id>" \}, … \], at least one/],
    ['no list of what prompted it', but((d) => { delete d.promptedBy; }), /"promptedBy" is undefined: write the plans or cases that prompted it/],
    ['a prompt that is a bare id', but((d) => { d.promptedBy = ['plan-1']; }), /promptedBy\[0\] is "plan-1": write \{ "kind": "plan" or "case", "id": "<its id>" \}/],
    ['a prompt of another kind', but((d) => { d.promptedBy[1].kind = 'trade'; }), /promptedBy\[1\]\.kind is "trade": write one of plan, case/],
    ['a prompt with no id', but((d) => { d.promptedBy[0].id = '  '; }), /promptedBy\[0\]\.id is " {2}": write the plan's id as it is stored: letters and digits, with - _ \. : between them, and no spaces/],
    // an id, never a sentence: the memory keeps it, so no words about what a price did can ride in on it (rule 1)
    ['a prompt whose id is a sentence', but((d) => { d.promptedBy[0].id = 'it won 12% after'; }), /promptedBy\[0\]\.id is "it won 12% after": write the plan's id as it is stored/],
    ['a prompt whose id is a number', but((d) => { d.promptedBy[1].id = 17; }), /promptedBy\[1\]\.id is 17: write the case's id as it is stored/],
    ['a prompt written twice', but((d) => { d.promptedBy.push({ kind: 'plan', id: 'example-plan-id' }); }), /promptedBy\[2\] names plan "example-plan-id" a second time: write each once/],
    ['readings of null', but((d) => { d.readings = null; }), /variant: "readings" is null: write \{ "<a new name>"/],
    ['a new value of null for a number', but((d) => { d.to = null; }), /"to" is null at \/conditions\/all\/4\/factor: null takes a condition out of a list, or clears \/levelsRule or \/sessions/],
    // the old value is checked where the card has nothing written too: nothing there is null, and no other value
    ['an old value where the card has nothing written', but((d) => { d.field = '/conditions/all/0/factor'; d.from = 1.5; d.to = 1.1; }), /"from" is 1\.5: version 1 of "tf1-breakout" has null at \/conditions\/all\/0\/factor\. The suggestion was written against another card/],
    ['an old value for a condition not yet there', but((d) => { d.field = '/conditions/all/-'; d.from = { left: 'close', op: '>', right: 'sma20' }; d.to = { left: 'close', op: '>', right: 'sma50' }; }), /"from" is \{.*\}: version 1 of "tf1-breakout" has null at \/conditions\/all\/-/],
    ['a change that changes nothing a card looks for', but((d) => { d.field = '/conditions/all/4/label'; d.from = 'breakout_volume'; d.to = 'loud'; }), /leaves the card asking exactly what version 1 asks: a label, an order or a default written out is not a change to what a card looks for/],
    ['a prompt that carries more', but((d) => { d.promptedBy[0].pnl = 12; }), /promptedBy\[0\]\.pnl is not part of it: it takes kind and id/],
  ])('refused: %s', (_, doc, message) => {
    expect(() => suggestionOf(doc, cards)).toThrow(LabError);
    expect(() => suggestionOf(doc, cards)).toThrow(message);
  });

  it('a suggestion carries no number of its own: no result of a trade has a place in the form', () => {
    for (const key of ['return', 'outcome', 'pnl', 'won', 'result']) expect(() => suggestionOf(but((d) => { d[key] = 1; }), cards), key).toThrow(/is not part of a suggestion/);
  });
});

describe('a suggestion is run as a variant', () => {
  it('its sheet is the sheet of the same change made by hand', () => {
    const s = suggestionOf(EXAMPLE, cards);
    const { parent, variant, sheet, saved } = tryChange({ input: m.input, cards, change: { card: s.card.id, version: s.card.version, ...s.change } });
    const byHand = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    expect(parent).toBe(breakout);
    expect(saved).toBe(false);
    expect(variant.doc).toEqual(byHand.doc);
    expect(sheet).toEqual(sheetOf(m.input, breakout, byHand));
    expect([sheet.status, variant.doc.status]).toEqual([UNTESTED, UNTESTED]);
  });

  it('a change names its card and version, and a variant takes the version after the card\'s latest', () => {
    const second = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    const held = [...cards, second];
    const next = tryChange({ input: m.input, cards: held, change: { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 3 }, stocks: STOCKS.slice(0, 2) });
    expect([next.variant.version, next.variant.doc.parent, next.saved]).toEqual([3, { id: 'tf1-breakout', version: 1 }, false]);
    // the same change of the same parent, already among the cards, is that card again: its version stands
    const again = tryChange({ input: m.input, cards: held, change: { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 }, stocks: STOCKS.slice(0, 2) });
    expect([again.variant, again.saved]).toEqual([second, true]);
    // and so is the same change written another way: its condition replaced whole, under another label
    const relabelled = tryChange({ input: m.input, cards: held, change: { card: 'tf1-breakout', version: 1, field: '/conditions/all/4', to: { ...breakout.doc.conditions.all[4], factor: 2, label: 'louder' } }, stocks: STOCKS.slice(0, 2) });
    expect([relabelled.variant, relabelled.saved]).toEqual([second, true]);
    // a variant of the variant
    const third = tryChange({ input: m.input, cards: held, change: { card: 'tf1-breakout', version: 2, field: '/conditions/all/4/factor', to: 3 }, stocks: STOCKS.slice(0, 2) });
    expect([third.variant.version, third.variant.doc.parent, third.sheet.parent]).toEqual([3, { id: 'tf1-breakout', version: 2 }, { id: 'tf1-breakout', version: 2 }]);
  });

  it('a saved variant that says it is a change, but was edited by hand since, is refused: it is never run as if it were that change', () => {
    const change = { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 };
    const doc = structuredClone(variantOf(breakout, { field: change.field, to: change.to }).doc);
    // a condition the change never touched, edited in the saved file
    doc.conditions.all[0].op = '>=';
    const edited = cardOf(doc);
    expect(() => tryChange({ input: m.input, cards: [...cards, edited], change, stocks: STOCKS.slice(0, 2) })).toThrow(LabError);
    expect(() => tryChange({ input: m.input, cards: [...cards, edited], change, stocks: STOCKS.slice(0, 2) }))
      .toThrow(/change: version 2 of "tf1-breakout" is saved as this change of version 1, but it does not ask what version 1 with that one field changed asks: the saved variants were edited by hand\. A changed card is a new version/);
    // edited only in its words, it still asks the same: it is that card
    const reworded = cardOf({ ...structuredClone(variantOf(breakout, { field: change.field, to: change.to }).doc), name: 'Breakout, louder' });
    expect(tryChange({ input: m.input, cards: [...cards, reworded], change, stocks: STOCKS.slice(0, 2) }).variant).toBe(reworded);
  });

  it.each([
    ['not a change', [], /change: is written \{ "card": …, "version": …, "field": …, "to": … \}/],
    ['a key that is not part of a change', { card: 'tf1-breakout', version: 1, field: '/sessions', to: 60, reason: 'worth_a_look' }, /change: "reason" is not part of a change: it takes card, version, field, to, readings/],
    ['a card the lab does not hold', { card: 'nope', version: 1, field: '/sessions', to: 60 }, /change: "card" is "nope": the lab holds no card of that id/],
    ['a version the lab does not hold', { card: 'tf1-breakout', version: 2, field: '/sessions', to: 60 }, /change: "version" is 2: the lab holds version 1 of "tf1-breakout"/],
  ])('refused: %s', (_, change, message) => {
    expect(() => tryChange({ input: m.input, cards, change })).toThrow(LabError);
    expect(() => tryChange({ input: m.input, cards, change })).toThrow(message);
  });
});

// ---------------------------------------------------------------- never a rule change

const filesUnder = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) filesUnder(file, out);
    else out.push(file);
  }
  return out;
};
/** The product's rule sets and the code that reads them, and the lab's own folder: every file, byte for byte. */
const RULE_SETS = ['api/_utils/setupEvaluator', 'api/_utils/setupScan', 'api/_utils/dailyBars', 'scripts/experiments/setup-lab'].map((p) => path.join(REPOSITORY, p));
const bytesOf = () => new Map(RULE_SETS.flatMap((dir) => filesUnder(dir)).map((file) => [file, readFileSync(file).toString('base64')]));

describe('a suggestion is never a rule change', () => {
  it('checking a suggestion and running it change no card', () => {
    const before = cards.map((c) => canonical(c.doc));
    const s = suggestionOf(EXAMPLE, cards);
    tryChange({ input: m.input, cards, change: { card: s.card.id, version: s.card.version, ...s.change } });
    expect(cards.map((c) => canonical(c.doc))).toEqual(before);
    expect(cards).toHaveLength(before.length);
  });

  it('the form and the variant maker read and return values: neither opens a file', () => {
    const FILES = /node:fs|\bfs\b|writeFile|appendFile|createWriteStream|mkdirSync|renameSync|rmSync|unlinkSync|copyFileSync|openSync/;
    for (const name of ['suggestion.mjs', 'variants.mjs', 'cards.mjs', 'readings.mjs', 'runner.mjs', 'input.mjs', 'constants.mjs']) expect(FILES.test(readFileSync(path.join(HERE, name), 'utf8')), name).toBe(false);
    expect(FILES.test("import { writeFileSync } from 'node:fs';")).toBe(true);
  });

  it('the memory writes to its own two files, or outside the repository, and to nothing else', () => {
    expect(assertOwn(TRIED_FILE)).toBe(TRIED_FILE);
    expect(assertOwn(VARIANTS_PACK)).toBe(VARIANTS_PACK);
    expect([path.relative(REPOSITORY, TRIED_FILE), path.relative(REPOSITORY, VARIANTS_PACK)].map((p) => p.split(path.sep).join('/'))).toEqual(['scripts/experiments/setup-lab/tried.json', 'scripts/experiments/setup-lab/cards/variants.json']);
    const outside = path.join(os.tmpdir(), 'setup-lab-test-elsewhere', 'tried.json');
    expect(assertOwn(outside)).toBe(path.resolve(outside));
    for (const inside of [
      'api/_utils/setupEvaluator/thresholds.js', 'api/_utils/setupEvaluator/tfSetupV1.js', 'api/_utils/setupScan/levels.js', 'api/_utils/setupScan/tried.json',
      'src/tried.json', 'scripts/experiments/setup-lab/cards/tf1.json', 'scripts/experiments/setup-lab/cards/astra-count.json', 'scripts/experiments/setup-lab/constants.mjs',
      'scripts/experiments/setup-lab/cards/tried.json', 'scripts/experiments/setup-lab/variants.json', 'tried.json', 'package.json',
    ]) {
      expect(() => assertOwn(path.join(REPOSITORY, inside)), inside).toThrow(/the lab writes its memory to its own tried\.json and cards\/variants\.json and to nothing else in the repository/);
    }
  });

  it('asked to save over a rule set, the memory refuses and the file is what it was', () => {
    const targets = ['api/_utils/setupEvaluator/thresholds.js', 'api/_utils/setupEvaluator/tfSetupV1.js', 'scripts/experiments/setup-lab/cards/tf1.json'].map((p) => path.join(REPOSITORY, p));
    const before = targets.map((f) => readFileSync(f, 'utf8'));
    const variant = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    for (const file of targets) {
      expect(() => saveTried({ tried: [] }, file), file).toThrow(LabError);
      expect(() => saveVariant(variant, file), file).toThrow(LabError);
    }
    expect(targets.map((f) => readFileSync(f, 'utf8'))).toEqual(before);
  });

  it('every write in the memory\'s file goes to a path it has checked, or under the folder given for a sheet', () => {
    const text = readFileSync(path.join(HERE, 'tried.mjs'), 'utf8');
    const targets = [...text.matchAll(/\bwriteFileSync\(\s*([^,]+),/g)].map((x) => x[1].trim());
    expect(targets).toEqual(['assertOwn(file)', 'assertOwn(file)', 'path.join(a.out']);
    // --out is refused inside the repository before anything is written
    expect(() => argsOf(['--input', path.join(os.tmpdir(), 'in', 'snapshot.ndjson'), '--variant', 'c.json', '--date', '2026-12-23', '--out', path.join(REPOSITORY, 'api', '_utils', 'setupEvaluator')])).toThrow(/is inside the repository: a sheet is written outside it/);
    expect([...text.matchAll(/\b(?:appendFileSync|createWriteStream|renameSync|rmSync|unlinkSync|copyFileSync|openSync)\b/g)]).toHaveLength(0);
  });

  it('a suggestion run and recorded from end to end: the rule sets and the lab\'s own files are byte for byte what they were', () => {
    const files = ownFiles();
    const before = bytesOf();
    expect(before.size).toBeGreaterThan(40);
    const said = [];
    const done = tryAndRecord({ input: m.input, doc: EXAMPLE, suggestion: true, date: '2026-12-23', record: true, say: (line) => said.push(line), files });
    const after = bytesOf();
    expect([...after.keys()]).toEqual([...before.keys()]);
    expect([...after].filter(([file, bytes]) => before.get(file) !== bytes).map(([file]) => file)).toEqual([]);
    // what it did write: the two files it was given, and no other
    expect(readdirSync(files.dir).sort()).toEqual(['tried.json', 'variants.json']);
    expect(done.variant.ref).toBe('tf1-breakout@2');
    expect(said.at(-1)).toBe('Recorded: tf1-breakout version 2, on 2026-12-23.');
    const memory = readTried(files.tried);
    expect(memory.tried).toHaveLength(1);
    expect([memory.tried[0].reason, memory.tried[0].promptedBy]).toEqual(['fired_too_often', EXAMPLE.promptedBy]);
  }, SLOW);
});

// ---------------------------------------------------------------- the memory

describe('the memory of what was tried', () => {
  const variant = variantOf(pullback, { field: LONG.field, to: LONG.to, readings: LONG.readings });
  const sheet = sheetOf(m.input, pullback, variant);

  it('an entry: the idea, the two cards, the one field, the sheet\'s counts and the date', () => {
    const entry = entryOf({ sheet, date: '2026-12-23' });
    expect(entry).toEqual({
      date: '2026-12-23',
      idea: 'tf1-pullback-resume: asks stock:close() > 1 x stock:sma(n=200)',
      parent: { id: 'tf1-pullback-resume', version: 1 },
      variant: { id: 'tf1-pullback-resume', version: 2 },
      change: variant.doc.change,
      reason: null,
      promptedBy: [],
      lab: LAB_VERSION,
      inputSha256: 'made-up-market',
      stockNights: 3888,
      counts: {
        parentFires: 219, variantFires: 54, onBoth: 54,
        gained: 0, gainedWhereTheParentSaidNo: 0, gainedWhereTheParentCouldNotBeJudged: 0,
        // rule 4: of the 165 fires lost, the variant said no on 37; on 128 it could not be judged, for want of 200 sessions
        lost: 165, lostWhereTheVariantSaysNo: 37, lostWhereTheVariantCouldNotBeJudged: 128,
        nightsMoved: 102, stocksMoved: 15, parentCouldNotBeJudged: 921, variantCouldNotBeJudged: 3230, parentIndependentFires: 42, variantIndependentFires: 10,
      },
    });
    expect(Object.keys(entry.counts)).toEqual(COUNTS);
    expect([entry.counts.nightsMoved, entry.counts.stocksMoved]).toEqual([sheet.nights.moved, sheet.stocksCounted.moved]);
    expect(entry.counts.parentFires).toBe(entry.counts.onBoth + entry.counts.lost);
    expect(entry.counts.variantFires).toBe(entry.counts.onBoth + entry.counts.gained);
    expect(entryProblem({ ...entry, timesTried: 1 })).toBeNull();
    // a fire gained where the parent could not be judged is kept apart too
    const gaining = { ...sheet, fires: { ...sheet.fires, variant: 57, gained: 3 }, gained: { total: 3, whereTheParentSaidNo: 1, whereTheParentCouldNotBeJudged: 2 } };
    const gained = entryOf({ sheet: gaining, date: '2026-12-23' }).counts;
    expect([gained.gained, gained.gainedWhereTheParentSaidNo, gained.gainedWhereTheParentCouldNotBeJudged]).toEqual([3, 1, 2]);
    expect(entryProblem({ ...entryOf({ sheet: gaining, date: '2026-12-23' }), timesTried: 1 })).toBeNull();
  });

  it('the date is the caller\'s: the lab reads no clock, so a run without one is refused', () => {
    for (const date of [undefined, null, '', '23 Dec 2026', '2026-12-3', 20261223, '2026-12-23T10:00:00Z']) {
      expect(() => entryOf({ sheet, date }), String(date)).toThrow(/tried: the date is .*: write the day of the run as YYYY-MM-DD, a day that exists \(the lab reads no clock\)/);
    }
  });

  it('the date is a day that exists: a month from 01 to 12 and a day that month has, leap years counted, by arithmetic alone', () => {
    const none = ['2026-13-45', '0000-00-00', '2026-00-10', '2026-02-30', '2026-02-29', '2027-02-29', '2100-02-29', '2026-04-31', '2026-06-31', '2026-09-31', '2026-11-31', '2026-12-32', '2026-01-00', '1999-12-31'];
    for (const date of none) {
      expect(isDay(date), date).toBe(false);
      expect(() => entryOf({ sheet, date }), date).toThrow(/tried: the date is ".*": write the day of the run as YYYY-MM-DD, a day that exists/);
      expect(() => argsOf(['--input', 'in.ndjson', '--variant', 'c.json', '--date', date]), date).toThrow(/--date is ".*": write the day of the run as YYYY-MM-DD, a day that exists/);
    }
    for (const date of ['2026-12-23', '2026-12-31', '2026-01-01', '2028-02-29', '2000-02-29', '2400-02-29', '2026-02-28', '2026-04-30', '2027-01-05']) {
      expect(isDay(date), date).toBe(true);
      expect(entryOf({ sheet, date }).date).toBe(date);
    }
    // every month's last day, in a year that is not a leap year
    const last = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    last.forEach((d, at) => {
      const month = String(at + 1).padStart(2, '0');
      expect([isDay(`2026-${month}-${d}`), isDay(`2026-${month}-${d + 1}`)], month).toEqual([true, false]);
    });
  });

  it('an entry\'s idea is its sheet\'s: what the change takes out of what the card asks and what it puts in, whatever the version, the date, the labels or the order of keys', () => {
    const idea = entryOf({ sheet, date: '2026-12-23' }).idea;
    expect(idea).toBe(ideaOf(pullback, variant));
    const entryFor = (parent, change, date = '2027-01-05') => entryOf({ sheet: sheetOf(m.input, parent, variantOf(parent, change), { stocks: STOCKS.slice(0, 2) }), date });
    // the same change written with its keys in another order, with another label, and with another name for its reading
    expect(entryFor(pullback, { field: LONG.field, to: { right: 'sma200', op: '>', left: 'close', label: 'above_long_average' }, readings: { sma200: { params: { n: 200 }, id: 'sma' } } }).idea).toBe(idea);
    expect(entryFor(pullback, { field: LONG.field, to: { left: 'close', op: '>', right: 'long_avg', label: 'over_the_200' }, readings: { long_avg: { id: 'sma', params: { n: 200 } } } }).idea).toBe(idea);
    // the same change made of a later version of the card
    expect(entryFor(variantOf(pullback, { field: '/sessions', to: 60 }), { field: LONG.field, to: LONG.to, readings: LONG.readings }).idea).toBe(idea);
    // another comparison, another reading under the same name, or another card: another idea
    const others = [
      entryFor(pullback, { field: LONG.field, to: { ...LONG.to, op: '>=' }, readings: LONG.readings }),
      entryFor(pullback, { field: LONG.field, to: LONG.to, readings: { sma200: { id: 'sma', params: { n: 150 } } } }),
      entryFor(breakout, { field: LONG.field, to: LONG.to, readings: LONG.readings }),
    ];
    expect(new Set([idea, ...others.map((e) => e.idea)]).size).toBe(4);
  }, SLOW);

  it('the same idea coming back a second and a third time is visible', () => {
    const files = ownFiles();
    const change = { card: LONG.card, version: 1, field: LONG.field, to: LONG.to, readings: LONG.readings };
    const lines = [];
    const run = (date, doc = change) => {
      const said = [];
      const done = tryAndRecord({ input: m.input, doc, date, record: true, say: (line) => said.push(line), files });
      lines.push(said[1]);
      return done;
    };
    const first = run('2026-12-23');
    const second = run('2027-01-05');
    // an idea in between that is not this one
    run('2027-01-20', { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 });
    const third = run('2027-02-10');
    // each earlier run: its day, the two versions, which input, the fires, and the fires lost to "no" apart from those lost
    // because the variant could not be judged (rule 4)
    const earlier = (date) => `${date}, version 2 beside version 1, on 3888 stock-nights of input made-up-mark: 54 fires beside the parent's 219 (0 gained; 165 lost: the variant said no on 37 and could not be judged on 128)`;
    expect(lines).toEqual([
      'This idea has not been tried before.',
      `This idea has been tried 1 time before. ${earlier('2026-12-23')}.`,
      'This idea has not been tried before.',
      `This idea has been tried 2 times before. ${earlier('2026-12-23')}. ${earlier('2027-01-05')}.`,
    ]);
    expect([first.before.length, second.before.length, third.before.length]).toEqual([0, 1, 2]);
    const memory = readTried(files.tried);
    expect(memory.tried.map((e) => [e.date, e.variant.id, e.variant.version, e.timesTried])).toEqual([
      ['2026-12-23', 'tf1-pullback-resume', 2, 1], ['2027-01-05', 'tf1-pullback-resume', 2, 2], ['2027-01-20', 'tf1-breakout', 2, 1], ['2027-02-10', 'tf1-pullback-resume', 2, 3],
    ]);
    expect([memory.lab, typeof memory.about]).toEqual([LAB_VERSION, 'string']);
    // the variant was saved once, as one new version that names its parent; the lab then holds it beside its own cards
    const saved = JSON.parse(readFileSync(files.variants, 'utf8')).cards;
    expect(saved.map((d) => [d.id, d.version, d.parent, d.status])).toEqual([
      ['tf1-pullback-resume', 2, { id: 'tf1-pullback-resume', version: 1 }, UNTESTED], ['tf1-breakout', 2, { id: 'tf1-breakout', version: 1 }, UNTESTED],
    ]);
    expect(cardsHeld(files.variants).map((c) => c.ref).slice(-2)).toEqual(['tf1-pullback-resume@2', 'tf1-breakout@2']);
    // another idea for the same card is the version after
    const other = run('2027-03-01', { card: LONG.card, version: 1, field: '/readings/low3/params/n', to: 1 });
    expect([other.variant.version, other.before]).toEqual([3, []]);
    // the first idea again, written with another label and another name for its reading: seen as the same idea, a fourth
    // time, and run as the version saved the first time
    const relabelled = run('2027-04-01', { card: LONG.card, version: 1, field: LONG.field, to: { left: 'close', op: '>', right: 'long_avg', label: 'over_the_200' }, readings: { long_avg: { id: 'sma', params: { n: 200 } } } });
    expect([relabelled.variant.version, relabelled.before.length, relabelled.entry.idea]).toEqual([2, 3, first.entry.idea]);
    expect(JSON.parse(readFileSync(files.variants, 'utf8')).cards.map((d) => `${d.id}@${d.version}`)).toEqual(['tf1-pullback-resume@2', 'tf1-breakout@2', 'tf1-pullback-resume@3']);
    expect(readTried(files.tried).tried.at(-1).timesTried).toBe(4);
  }, SLOW);

  it('the same run recorded twice is kept once: one date, one input, the same counts', () => {
    const files = ownFiles();
    const change = { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 };
    const run = (date) => { const said = []; tryAndRecord({ input: m.input, doc: change, date, record: true, say: (line) => said.push(line), files }); return said.at(-1); };
    expect(run('2026-12-23')).toBe('Recorded: tf1-breakout version 2, on 2026-12-23.');
    const bytes = [readFileSync(files.tried, 'utf8'), readFileSync(files.variants, 'utf8')];
    expect(run('2026-12-23')).toBe('Already recorded: this run of tf1-breakout version 2 on 2026-12-23, with the same counts. It is kept once.');
    expect([readFileSync(files.tried, 'utf8'), readFileSync(files.variants, 'utf8')]).toEqual(bytes);
    expect(readTried(files.tried).tried).toHaveLength(1);
    // another day is another run
    expect(run('2026-12-24')).toBe('Recorded: tf1-breakout version 2, on 2026-12-24.');
    expect(readTried(files.tried).tried.map((e) => [e.date, e.timesTried])).toEqual([['2026-12-23', 1], ['2026-12-24', 2]]);
    const [a, b] = readTried(files.tried).tried;
    expect([sameRun(a, a), sameRun(a, { ...a, timesTried: 9 }), sameRun(a, b), sameRun(a, { ...a, inputSha256: 'another-input' }), sameRun(a, { ...a, counts: { ...a.counts, lost: a.counts.lost + 1 } })]).toEqual([true, true, false, false, false]);
  }, SLOW);

  it('the sheet is kept before the run is recorded: a sheet that could not be written leaves nothing recorded', () => {
    const files = ownFiles();
    const change = { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 };
    const order = [];
    expect(() => tryAndRecord({ input: m.input, doc: change, date: '2026-12-23', record: true, files, keepSheet: () => { throw new Error('the disk is full'); } })).toThrow(/the disk is full/);
    expect(readdirSync(files.dir)).toEqual([]);
    const done = tryAndRecord({ input: m.input, doc: change, date: '2026-12-23', record: true, files, keepSheet: ({ sheet, variant }) => { order.push(['sheet', variant.ref, sheet.fires.parent, existsSync(files.tried)]); } });
    expect(order).toEqual([['sheet', 'tf1-breakout@2', done.sheet.fires.parent, false]]);
    expect(existsSync(files.tried)).toBe(true);
  }, SLOW);

  it('a run on another input is said to be on another input', () => {
    const entry = { ...entryOf({ sheet, date: '2026-12-23' }), timesTried: 1 };
    const elsewhere = { ...entry, date: '2027-01-05', inputSha256: 'b28da14d1fc5ed3cedb25f0ad1d70ac9', stockNights: 599967, timesTried: 2 };
    const line = beforeLine([entry, elsewhere]);
    expect(line).toContain('on 3888 stock-nights of input made-up-mark:');
    expect(line).toContain('on 599967 stock-nights of input b28da14d1fc5:');
    // a run that lost nothing says so, and names no kinds of nothing
    expect(beforeLine([{ ...entry, counts: { ...entry.counts, lost: 0, lostWhereTheVariantSaysNo: 0, lostWhereTheVariantCouldNotBeJudged: 0, gained: 7 } }])).toContain('(7 gained; none lost)');
  });

  it('a memory edited into something else is refused when it is read: which entry, and what is wrong with it', () => {
    const files = ownFiles();
    const good = () => structuredClone({ ...entryOf({ sheet, date: '2026-12-23', reason: 'worth_a_look', promptedBy: [{ kind: 'plan', id: 'p1' }] }), timesTried: 1 });
    expect(entryProblem(good())).toBeNull();
    const edited = (edit) => { const e = good(); edit(e); return e; };
    const cases = [
      [null, /entry 2 is null, not an entry/],
      ['2026-12-23', /entry 2 is "2026-12-23", not an entry/],
      [edited((e) => { delete e.variant; }), /entry 2 has no "variant"/],
      [edited((e) => { delete e.counts; }), /entry 2 has no "counts"/],
      [edited((e) => { delete e.timesTried; }), /entry 2 has no "timesTried"/],
      [edited((e) => { e.returnAfter = 0.12; }), /entry 2 has "returnAfter", which is not part of an entry: it takes date, idea, parent, variant, change, reason, promptedBy, lab, inputSha256, stockNights, counts, timesTried/],
      [edited((e) => { e.date = '2026-02-30'; }), /entry 2 is dated "2026-02-30": write the day of the run as YYYY-MM-DD, a day that exists/],
      [edited((e) => { e.idea = ''; }), /entry 2 names no idea/],
      [edited((e) => { e.variant.version = 1; }), /entry 2 does not name a card and a later version of it/],
      [edited((e) => { e.variant.id = 'tf1-breakout'; }), /entry 2 does not name a card and a later version of it/],
      [edited((e) => { e.change = 'a factor'; }), /entry 2 does not say which field changed/],
      [edited((e) => { e.reason = 'it_would_have_won'; }), /entry 2 gives the reason "it_would_have_won": null, or one of fired_too_early/],
      [edited((e) => { e.promptedBy = [{ pnl: 12 }]; }), /entry 2 has a "promptedBy" that is not a list of \{ "kind", "id" \}/],
      [edited((e) => { e.promptedBy = [{ kind: 'plan', id: 'p1', won: true }]; }), /entry 2 has a "promptedBy" that is not a list/],
      [edited((e) => { e.promptedBy = 'p1'; }), /entry 2 has a "promptedBy" that is not a list/],
      [edited((e) => { e.inputSha256 = 12; }), /entry 2 does not say which lab counted which input/],
      [edited((e) => { e.stockNights = 3888.5; }), /entry 2 has 3888\.5 stock-nights/],
      [edited((e) => { e.timesTried = 0; }), /entry 2 says its idea was tried 0 times/],
      [edited((e) => { e.counts.returnPct = 2; }), /entry 2 has counts other than parentFires, variantFires, onBoth, gained, /],
      [edited((e) => { delete e.counts.lostWhereTheVariantCouldNotBeJudged; }), /entry 2 has counts other than/],
      [edited((e) => { e.counts.lost = 164.5; }), /entry 2 has 164\.5 for lost: a count is a whole number/],
      [edited((e) => { e.counts.onBoth = -1; }), /entry 2 has -1 for onBoth: a count is a whole number/],
      [edited((e) => { e.counts.variantFires += 1; }), /entry 2 has fires that do not add up: on both and gained make the variant's, on both and lost make the parent's/],
      [edited((e) => { e.counts.parentFires -= 1; }), /entry 2 has fires that do not add up/],
      // a fire more in the variant's fires and in the fires gained still adds up there; its two kinds do not
      [edited((e) => { e.counts.variantFires += 1; e.counts.gained += 1; }), /entry 2 has gained or lost fires that are not the sum of their two kinds/],
      [edited((e) => { e.counts.lostWhereTheVariantSaysNo += 1; }), /entry 2 has gained or lost fires that are not the sum of their two kinds/],
      // 165 fires lost cannot sit on one night of 15 stocks
      [edited((e) => { e.counts.nightsMoved = 1; }), /entry 2 has nights and stocks moved that cannot hold the fires gained and lost/],
      [edited((e) => { e.counts.stocksMoved = 0; }), /entry 2 has nights and stocks moved that cannot hold/],
      [edited((e) => { e.counts.nightsMoved = 166; }), /entry 2 has nights and stocks moved that cannot hold/],
      [edited((e) => { e.stockNights = 3000; }), /entry 2 counts more than its stock-nights/],
      [edited((e) => { e.counts.variantCouldNotBeJudged = 100; }), /entry 2 has more fires moved by "could not be judged" than nights that could not be judged/],
      [edited((e) => { e.counts.variantIndependentFires = 55; }), /entry 2 has more independent fires than fires/],
    ];
    for (const [entry, message] of cases) {
      writeFileSync(files.tried, JSON.stringify({ tried: [good(), entry] }));
      expect(() => readTried(files.tried), String(message)).toThrow(LabError);
      expect(() => readTried(files.tried), String(message)).toThrow(message);
      // and a command given that memory records nothing over it
      const before = readFileSync(files.tried, 'utf8');
      expect(() => tryAndRecord({ input: m.input, doc: { card: 'tf1-breakout', version: 1, field: '/sessions', to: 60 }, date: '2026-12-23', record: true, stocks: null, files })).toThrow(LabError);
      expect(readFileSync(files.tried, 'utf8')).toBe(before);
    }
    // a move of one kind of lost fire to the other still adds up: it is an entry
    expect(entryProblem(edited((e) => { e.counts.lostWhereTheVariantSaysNo += 1; e.counts.lostWhereTheVariantCouldNotBeJudged -= 1; }))).toBeNull();
    writeFileSync(files.tried, JSON.stringify({ tried: [good()] }));
    expect(readTried(files.tried).tried).toHaveLength(1);
  }, SLOW);

  it('a run that is not recorded leaves no file, and a run on a part of the stocks is never recorded', () => {
    const files = ownFiles();
    const change = { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 };
    const dry = tryAndRecord({ input: m.input, doc: change, date: '2026-12-23', files });
    expect(dry.sheet.fires.parent).toBe(2);
    expect(readdirSync(files.dir)).toEqual([]);
    expect(() => tryAndRecord({ input: m.input, doc: change, date: '2026-12-23', record: true, stocks: ['AAPL', 'NVDA'], files })).toThrow(/a run on a part of the stocks is not recorded: the memory keeps the counts of whole runs/);
    expect(readdirSync(files.dir)).toEqual([]);
  });

  it('adding to the memory: each entry says how many times its idea has now been tried, and the memory given is not changed', () => {
    const entry = entryOf({ sheet, date: '2026-12-23' });
    const empty = { about: 'x', lab: LAB_VERSION, tried: [] };
    const once = addTried(empty, entry);
    const twice = addTried(once, { ...entry, date: '2027-01-05' });
    expect(empty.tried).toEqual([]);
    expect(once.tried).toHaveLength(1);
    expect(twice.tried.map((e) => [e.date, e.timesTried])).toEqual([['2026-12-23', 1], ['2027-01-05', 2]]);
    expect(triedBefore(twice, entry).map((e) => e.date)).toEqual(['2026-12-23', '2027-01-05']);
    expect(beforeLine([])).toBe('This idea has not been tried before.');
  });

  it('a memory that is not there is an empty one; one that is not a memory is refused by name', () => {
    const files = ownFiles();
    expect(readTried(files.tried)).toEqual({ about: expect.stringContaining('every card here is untested'), lab: LAB_VERSION, tried: [] });
    expect(() => readTried(path.join(REPOSITORY, 'CLAUDE.md'))).toThrow(/CLAUDE\.md: is not JSON/);
    expect(() => readTried(path.join(REPOSITORY, 'package.json'))).toThrow(/package\.json: the memory is written \{ "tried": \[ entry, … \] \}/);
  });

  it('a variant is saved once: the same card and version a second time is refused', () => {
    const files = ownFiles();
    const v = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    saveVariant(v, files.variants);
    expect(() => saveVariant(v, files.variants)).toThrow(/card "tf1-breakout" version 2 is already saved: a changed card is a new version/);
    expect(JSON.parse(readFileSync(files.variants, 'utf8')).cards).toHaveLength(1);
    expect(existsSync(files.tried)).toBe(false);
  });
});

describe('the command: its options, each said when it is wrong', () => {
  const input = path.join(os.tmpdir(), 'measurements', 'scan', 'snapshot.ndjson');
  const base = ['--input', input, '--variant', 'change.json', '--date', '2026-12-23'];
  it('a change or a suggestion, the day of the run, and whether to record it', () => {
    expect(argsOf(base)).toEqual({ input, variant: 'change.json', suggestion: null, date: '2026-12-23', out: null, stocks: null, record: false });
    expect(argsOf(['--input', input, '--suggestion', 's.json', '--date', '2026-12-23', '--record'])).toEqual({ input, variant: null, suggestion: 's.json', date: '2026-12-23', out: null, stocks: null, record: true });
    expect(argsOf([...base, '--stocks', 'AAPL, MSFT']).stocks).toEqual(['AAPL', 'MSFT']);
  });
  it.each([
    ['no input', ['--variant', 'c.json', '--date', '2026-12-23'], /give --input <the saved prices>/],
    ['neither a change nor a suggestion', ['--input', input, '--date', '2026-12-23'], /give --variant <a change file> or --suggestion <a suggestion file>: one of the two/],
    ['both', [...base, '--suggestion', 's.json'], /one of the two/],
    ['no date', ['--input', input, '--variant', 'c.json'], /--date is null: write the day of the run as YYYY-MM-DD, a day that exists \(the lab reads no clock\)/],
    ['a day that does not exist', ['--input', input, '--variant', 'c.json', '--date', '2026-02-30'], /--date is "2026-02-30": write the day of the run as YYYY-MM-DD, a day that exists/],
    ['a sheet beside the saved prices, under a name that begins with two dots', [...base, '--out', path.join(path.dirname(input), '..sheets')], /is in the input's own folder: nothing is written beside the saved prices/],
    ['a sheet inside the repository, under a name that begins with two dots', [...base, '--out', path.join(REPOSITORY, '..sheets')], /is inside the repository: a sheet is written outside it/],
    ['a date in another shape', ['--input', input, '--variant', 'c.json', '--date', 'today'], /--date is "today": write the day of the run as YYYY-MM-DD/],
    ['an option that is not one', [...base, '--force', 'yes'], /"--force" is not an option: --input, --variant, --suggestion, --date, --out, --stocks, --record/],
    ['an option with no value', ['--input', '--variant', 'c.json', '--date', '2026-12-23'], /--input needs a value after it/],
    ['a sheet beside the saved prices', [...base, '--out', path.join(path.dirname(input), 'sheets')], /is in the input's own folder: nothing is written beside the saved prices/],
    ['a sheet inside the repository', [...base, '--out', path.join(REPOSITORY, 'docs')], /is inside the repository: a sheet is written outside it/],
    ['a part of the stocks, recorded', [...base, '--stocks', 'AAPL', '--record'], /--record keeps the counts of a whole run: leave --stocks out/],
  ])('refused: %s', (_, argv, message) => {
    expect(() => argsOf(argv)).toThrow(LabError);
    expect(() => argsOf(argv)).toThrow(message);
  });

  it('a part of the stocks: the ones named, in the input\'s order; a name the input does not hold is refused, never dropped', () => {
    expect(stocksAsked(m.input, ['NVDA', 'AAPL'])).toEqual(STOCKS.filter((s) => s === 'AAPL' || s === 'NVDA'));
    expect(stocksAsked(m.input, [STOCKS[3]])).toEqual([STOCKS[3]]);
    expect(() => stocksAsked(m.input, ['AAPL', 'ZZZZ', 'aapl'])).toThrow(/--stocks names ZZZZ, aapl: the input holds no such stock/);
    expect(() => stocksAsked(m.input, [])).toThrow(/--stocks names no stock: write their symbols with commas between, or leave the option out for all of them/);
    expect(() => stocksAsked(m.input, ['ZZZZ'])).toThrow(LabError);
  });
});

describe('where the lab may write: a folder is inside by any name', () => {
  const input = path.join(os.tmpdir(), 'measurements', 'scan', 'snapshot.ndjson');
  const home = path.dirname(input);

  it('a name that only begins with two dots is a name inside, not the way out', () => {
    expect(outsideInput(path.join(home, '..sheets'), input)).toBe(false);
    expect(outsideInput(path.join(home, '..sheets', 'deep'), input)).toBe(false);
    expect(outsideInput(path.join(home, '...'), input)).toBe(false);
    expect(outsideInput(path.join(home, '..', 'sheets'), input)).toBe(true);
    expect(outsideInput(home, input)).toBe(false);
    expect(outsideRepository(path.join(REPOSITORY, '..x'))).toBe(false);
    expect(outsideRepository(path.join(REPOSITORY, '..x', 'tried.json'))).toBe(false);
    expect(() => assertOwn(path.join(REPOSITORY, '..tried.json'))).toThrow(/to nothing else in the repository/);
  });

  it('a path written through a device or a network name is refused: it reaches a folder under another name', () => {
    // every one of these names this machine: the check reads the path's first two characters and opens nothing. The
    // last two are plain folders once resolved ("//x" is C:\x on Windows and /x on Linux): refused all the same, as written
    const sneaky = [`\\\\?\\${REPOSITORY}\\docs`, `\\\\?\\${home}\\sheets`, '\\\\localhost\\c$\\Users\\x', '\\\\.\\C:\\x', '//localhost/c$/x', `//?/${REPOSITORY}/docs`, '//x', '\\\\x'];
    for (const p of sneaky) {
      expect(outsideRepository(p), p).toBe(false);
      expect(outsideInput(p, input), p).toBe(false);
      expect(() => assertOwn(p), p).toThrow(LabError);
      expect(() => argsOf(['--input', input, '--variant', 'c.json', '--date', '2026-12-23', '--out', p]), p).toThrow(LabError);
    }
    for (const p of [undefined, null, 7]) {
      expect(outsideRepository(p), String(p)).toBe(false);
      expect(() => assertOwn(p), String(p)).toThrow(LabError);
    }
  });

  it('another checkout or worktree of a repository is a repository too: a folder that holds a .git, or sits under one', () => {
    const checkout = ownFiles().dir;
    const plainFolder = ownFiles().dir;
    expect(outsideRepository(path.join(checkout, 'out', 'sheets'))).toBe(true);
    // a worktree's .git is a file; a checkout's is a folder: either marks one
    writeFileSync(path.join(checkout, '.git'), 'gitdir: elsewhere\n');
    for (const inside of ['', 'out', path.join('out', 'sheets'), 'tried.json']) expect(outsideRepository(path.join(checkout, inside)), inside).toBe(false);
    expect(() => assertOwn(path.join(checkout, 'tried.json'))).toThrow(/to nothing else in the repository/);
    expect(() => argsOf(['--input', input, '--variant', 'c.json', '--date', '2026-12-23', '--out', path.join(checkout, 'sheets')])).toThrow(/is inside the repository: a sheet is written outside it/);
    expect(() => saveTried({ tried: [] }, path.join(checkout, 'tried.json'))).toThrow(LabError);
    expect(readdirSync(checkout)).toEqual(['.git']);
    // a folder beside it, with no .git above it, is outside
    expect(outsideRepository(path.join(plainFolder, 'out'))).toBe(true);
    expect(outsideRepository(plainFolder)).toBe(true);
  });
});

describe('the command, run whole on the made-up market', () => {
  const CHANGE = { card: 'tf1-breakout', version: 1, field: '/conditions/all/4/factor', to: 2 };
  /** A folder of the test's own with a change file and a suggestion file in it, and the command run on the made-up market. */
  function setUp() {
    const files = ownFiles();
    const write = (name, doc) => { const file = path.join(files.dir, name); writeFileSync(file, JSON.stringify(doc)); return file; };
    const change = write('change.json', CHANGE);
    const suggestion = write('suggestion.json', EXAMPLE);
    const input = path.join(files.dir, 'in', 'snapshot.ndjson');
    const out = path.join(files.dir, 'sheets');
    const loaded = [];
    const run = async (argv) => {
      const said = [];
      const done = await main(['--input', input, '--date', '2026-12-23', ...argv], { say: (line) => said.push(line), load: async (file) => { loaded.push(file); return m.input; }, files: { tried: files.tried, variants: files.variants } });
      return { done, said };
    };
    return { files, change, suggestion, input, out, loaded, run };
  }

  it('without --record and without --out it writes nothing: no memory, no variant, no sheet', async () => {
    const { files, change, input, loaded, run } = setUp();
    const { done, said } = await run(['--variant', change]);
    expect(readdirSync(files.dir).sort()).toEqual(['change.json', 'suggestion.json']);
    expect(loaded).toEqual([input]);
    expect([done.variant.ref, done.sheet.fires.parent, done.sheet.stocks]).toEqual(['tf1-breakout@2', 2, STOCKS.length]);
    expect(said).toEqual([renderSheet(done.sheet), 'This idea has not been tried before.']);
  }, SLOW);

  it('--out keeps the sheet\'s two files and nothing else; --record keeps the run and the variant', async () => {
    const { files, change, out, run } = setUp();
    const dry = await run(['--variant', change, '--out', out]);
    expect(readdirSync(files.dir).sort()).toEqual(['change.json', 'sheets', 'suggestion.json']);
    expect(readdirSync(out).sort()).toEqual(['tf1-breakout-v2.sheet.json', 'tf1-breakout-v2.sheet.md']);
    expect(JSON.parse(readFileSync(path.join(out, 'tf1-breakout-v2.sheet.json'), 'utf8'))).toEqual(JSON.parse(JSON.stringify(dry.done.sheet)));
    expect(readFileSync(path.join(out, 'tf1-breakout-v2.sheet.md'), 'utf8')).toBe(renderSheet(dry.done.sheet));
    expect(Object.keys(sheetFiles(dry.done))).toEqual(['tf1-breakout-v2.sheet.json', 'tf1-breakout-v2.sheet.md']);

    const { done, said } = await run(['--variant', change, '--record']);
    expect(readdirSync(files.dir).sort()).toEqual(['change.json', 'sheets', 'suggestion.json', 'tried.json', 'variants.json']);
    expect(said.at(-1)).toBe('Recorded: tf1-breakout version 2, on 2026-12-23.');
    const memory = readTried(files.tried);
    expect(memory.tried.map((e) => [e.date, e.variant, e.reason, e.promptedBy, e.counts.parentFires])).toEqual([['2026-12-23', { id: 'tf1-breakout', version: 2 }, null, [], done.sheet.fires.parent]]);
    expect(cardsHeld(files.variants).at(-1).ref).toBe('tf1-breakout@2');
  }, SLOW);

  it('a suggestion file is read as a suggestion and a change file as a change: neither is taken for the other', async () => {
    const { files, change, suggestion, run } = setUp();
    await run(['--suggestion', suggestion, '--record']);
    expect(readTried(files.tried).tried.map((e) => [e.reason, e.promptedBy])).toEqual([['fired_too_often', EXAMPLE.promptedBy]]);
    // the change file run as a change is the same idea, with no reason of its own
    const later = await main(['--input', 'in.ndjson', '--date', '2026-12-24', '--variant', change, '--record'], { say: () => {}, load: async () => m.input, files: { tried: files.tried, variants: files.variants } });
    expect([later.before.length, later.entry.reason]).toEqual([1, null]);
    // a suggestion handed in as a change, and a change handed in as a suggestion, are each refused by the form they are not
    await expect(run(['--variant', suggestion])).rejects.toThrow(/change: "from" is not part of a change: it takes card, version, field, to, readings/);
    await expect(run(['--suggestion', change])).rejects.toThrow(/suggestion: "from" is missing/);
    expect(readTried(files.tried).tried).toHaveLength(2);
  }, SLOW);

  it('--stocks runs the stocks named and no others, and a name the input does not hold is refused before anything is run', async () => {
    const { files, change, run } = setUp();
    const { done } = await run(['--variant', change, '--stocks', 'NVDA, AAPL']);
    const two = STOCKS.filter((s) => s === 'AAPL' || s === 'NVDA');
    expect([done.sheet.stocks, done.sheet.stockNights]).toEqual([2, 2 * m.sessions.length]);
    expect(done.sheet).toEqual(sheetOf(m.input, breakout, variantOf(breakout, { field: CHANGE.field, to: CHANGE.to }), { stocks: two }));
    await expect(run(['--variant', change, '--stocks', 'AAPL,ZZZZ'])).rejects.toThrow(/--stocks names ZZZZ: the input holds no such stock/);
    await expect(run(['--variant', change, '--stocks', ','])).rejects.toThrow(/--stocks names no stock/);
    await expect(run(['--variant', change, '--stocks', 'AAPL', '--record'])).rejects.toThrow(/--record keeps the counts of a whole run: leave --stocks out/);
    expect(readdirSync(files.dir).sort()).toEqual(['change.json', 'suggestion.json']);
  }, SLOW);

  it('a sheet that cannot be written leaves nothing recorded', async () => {
    const { files, change, run } = setUp();
    // a folder asked for under a file cannot be made
    await expect(run(['--variant', change, '--record', '--out', path.join(change, 'sheets')])).rejects.toThrow();
    expect(readdirSync(files.dir).sort()).toEqual(['change.json', 'suggestion.json']);
  }, SLOW);

  it('a file that is not JSON, and a file that is not there, are refused by name', async () => {
    const { files, run } = setUp();
    const broken = path.join(files.dir, 'broken.json');
    writeFileSync(broken, '{ "card": ');
    await expect(run(['--variant', broken])).rejects.toThrow(/broken\.json: is not JSON/);
    await expect(run(['--variant', path.join(files.dir, 'missing.json')])).rejects.toThrow(/missing\.json: is not JSON/);
  });
});
