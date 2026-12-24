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
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketOf, STOCKS } from './__fixtures__/market.mjs';
import { LAB_VERSION, LabError, SUGGESTION_REASONS, UNTESTED } from './constants.mjs';
import { OWN_PACKS, readPacks, REPOSITORY } from './run.mjs';
import { PROMPT_KINDS, suggestionOf } from './suggestion.mjs';
import { addTried, argsOf, assertOwn, beforeLine, cardsHeld, entryOf, ideaOf, readTried, saveTried, saveVariant, TRIED_FILE, triedBefore, tryAndRecord, tryChange, VARIANTS_PACK } from './tried.mjs';
import { canonical, sheetOf, variantOf } from './variants.mjs';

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
    ['a prompt with no id', but((d) => { d.promptedBy[0].id = '  '; }), /promptedBy\[0\]\.id is " {2}": write the plan's id/],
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
    // a variant of the variant
    const third = tryChange({ input: m.input, cards: held, change: { card: 'tf1-breakout', version: 2, field: '/conditions/all/4/factor', to: 3 }, stocks: STOCKS.slice(0, 2) });
    expect([third.variant.version, third.variant.doc.parent, third.sheet.parent]).toEqual([3, { id: 'tf1-breakout', version: 2 }, { id: 'tf1-breakout', version: 2 }]);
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
    expect(targets).toEqual(['assertOwn(file)', 'full', 'path.join(a.out', 'path.join(a.out']);
    expect(text).toMatch(/const full = assertOwn\(file\);/);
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
      idea: `tf1-pullback-resume /conditions/all/- ${canonical(LONG.to)} ${canonical(LONG.readings)}`,
      parent: { id: 'tf1-pullback-resume', version: 1 },
      variant: { id: 'tf1-pullback-resume', version: 2 },
      change: variant.doc.change,
      reason: null,
      promptedBy: [],
      lab: LAB_VERSION,
      inputSha256: 'made-up-market',
      stockNights: 3888,
      counts: { parentFires: 219, variantFires: 54, onBoth: 54, gained: 0, lost: 165, nightsMoved: sheet.nights.moved, stocksMoved: sheet.stocksCounted.moved, variantCouldNotBeJudged: 3230, parentIndependentFires: 42, variantIndependentFires: 10 },
    });
    expect(entry.counts.parentFires).toBe(entry.counts.onBoth + entry.counts.lost);
    expect(entry.counts.variantFires).toBe(entry.counts.onBoth + entry.counts.gained);
  });

  it('the date is the caller\'s: the lab reads no clock, so a run without one is refused', () => {
    for (const date of [undefined, null, '', '23 Dec 2026', '2026-12-3', 20261223, '2026-12-23T10:00:00Z']) {
      expect(() => entryOf({ sheet, date }), String(date)).toThrow(/tried: the date is .*: write the day of the run as YYYY-MM-DD \(the lab reads no clock\)/);
    }
  });

  it('an idea is the card, the field, the new value and the readings it brought: whatever the version, the date or the order of keys', () => {
    const idea = ideaOf(sheet);
    // the same change written with its keys in another order
    const turned = variantOf(pullback, { field: LONG.field, to: { right: 'sma200', op: '>', left: 'close', label: 'above_long_average' }, readings: { sma200: { params: { n: 200 }, id: 'sma' } } });
    expect(ideaOf({ parent: { id: turned.id }, change: turned.doc.change })).toBe(idea);
    // the same change made of a later version of the card
    const later = variantOf(variantOf(pullback, { field: '/sessions', to: 60 }), { field: LONG.field, to: LONG.to, readings: LONG.readings });
    expect(ideaOf({ parent: later.doc.parent, change: later.doc.change })).toBe(idea);
    // another new value, another field, another card, or the same name for another reading: another idea
    const others = [
      variantOf(pullback, { field: LONG.field, to: { ...LONG.to, op: '>=' }, readings: LONG.readings }),
      variantOf(pullback, { field: LONG.field, to: LONG.to, readings: { sma200: { id: 'sma', params: { n: 150 } } } }),
      variantOf(breakout, { field: LONG.field, to: LONG.to, readings: LONG.readings }),
    ];
    const ideas = others.map((v) => ideaOf({ parent: v.doc.parent, change: v.doc.change }));
    expect(new Set([idea, ...ideas]).size).toBe(4);
  });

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
    expect(lines).toEqual([
      'This idea has not been tried before.',
      'This idea has been tried 1 time before: 2026-12-23 (as version 2: 54 fires beside the parent\'s 219).',
      'This idea has not been tried before.',
      'This idea has been tried 2 times before: 2026-12-23 (as version 2: 54 fires beside the parent\'s 219); 2027-01-05 (as version 2: 54 fires beside the parent\'s 219).',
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
    ['no date', ['--input', input, '--variant', 'c.json'], /--date is null: write the day of the run as YYYY-MM-DD \(the lab reads no clock\)/],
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
});
