// scripts/experiments/setup-lab/memory.test.js
//
// The offline setup lab, WHAT IT REMEMBERS, AS COMMITTED: tried.json (every variant run, with its sheet's counts and its
// date) and cards/variants.json (the variants themselves, each naming its parent). These rows read the two files as they
// stand and hold them to each other: a memory entry with no variant, a variant that is not its parent with the one field
// changed, counts that do not add up, or a field that is not a count would each fail here.
//
// WHAT IS PINNED AND WHAT IS NOT. The three worked examples are pinned to the day they were run and the saved prices they
// were run on. Every other entry is held to its shape and to its own arithmetic only, so a run recorded on another day, on
// newer prices or by a later version of the lab is an entry like any other: recording one does not turn this file red.
//
// WHAT THESE ROWS CANNOT TELL. The saved prices are not in the repository, so no row here counts a fire again: a count
// edited in step with every other count it must add up to would pass. The sheets are counted again from prices by
// variants.test.js, on the made-up market.
//
// Counts only (rule 1): where two cards fire. No entry holds what a price did afterwards, and no row here could tell.

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UNTESTED } from './constants.mjs';
import { OWN_PACKS, readPacks } from './run.mjs';
import { PROMPT_ID, PROMPT_KINDS } from './suggestion.mjs';
import { cardsHeld, COUNTS, entryProblem, isDay, readTried, TRIED_FILE, VARIANTS_PACK } from './tried.mjs';
import { ideaOf, variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const memory = readTried(TRIED_FILE);
const variants = JSON.parse(readFileSync(VARIANTS_PACK, 'utf8')).cards;
const cards = cardsHeld(VARIANTS_PACK);
const cardAt = ({ id, version }) => cards.find((c) => c.id === id && c.version === version);
/** The saved prices the three worked examples were run on: 2,469 stocks on 243 nights. */
const INPUT_SHA = 'b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c';
const [STOCKS, NIGHTS] = [2469, 243];
const changeOf = (c) => ({ field: c.field, to: c.to, ...(Object.keys(c.readingsAdded ?? c.readings ?? {}).length > 0 ? { readings: c.readingsAdded ?? c.readings } : {}) });
const EXAMPLES = readdirSync(path.join(HERE, 'examples')).filter((f) => f.endsWith('.json') && !f.startsWith('suggestion')).sort();
const exampleOf = (file) => JSON.parse(readFileSync(path.join(HERE, 'examples', file), 'utf8'));
/** The entry of a worked example: the idea its file makes of its card, on the day and the prices it was run on. */
const entryOfExample = (file) => {
  const doc = exampleOf(file);
  const parent = cardAt({ id: doc.card, version: doc.version });
  const idea = ideaOf(parent, variantOf(parent, changeOf(doc)));
  return memory.tried.find((e) => e.idea === idea && e.parent.version === doc.version && e.date === '2026-12-23');
};

describe('the memory of what was tried, as committed', () => {
  it('holds the three worked examples: run on 23 December 2026, on the whole of the saved prices, by this lab', () => {
    expect(EXAMPLES).toEqual(['breakout-holds-two-closes.json', 'pullback-above-long-average.json', 'pullback-sector-fund-top-three.json']);
    for (const file of EXAMPLES) {
      const e = entryOfExample(file);
      expect(e, file).toBeDefined();
      expect([e.lab, e.inputSha256, e.stockNights, e.reason, e.promptedBy], file).toEqual(['setup-lab/1', INPUT_SHA, STOCKS * NIGHTS, null, []]);
      expect(e.counts.nightsMoved, file).toBeLessThanOrEqual(NIGHTS);
      expect(e.counts.stocksMoved, file).toBeLessThanOrEqual(STOCKS);
    }
    // nothing run on a part of those prices is in the memory
    for (const e of memory.tried.filter((x) => x.inputSha256 === INPUT_SHA)) expect(e.stockNights, e.idea).toBe(STOCKS * NIGHTS);
  });

  it('an entry is a date the caller gave, which lab counted which input, and counts: nothing else, whenever and on whatever prices it was run', () => {
    expect(memory.tried.length).toBeGreaterThanOrEqual(3);
    for (const e of memory.tried) {
      // its fields and no other, its counts whole numbers that add up, its day a day that exists
      expect(entryProblem(e), e.idea).toBeNull();
      expect(Object.keys(e), e.idea).toEqual(['date', 'idea', 'parent', 'variant', 'change', 'reason', 'promptedBy', 'lab', 'inputSha256', 'stockNights', 'counts', 'timesTried']);
      expect(Object.keys(e.counts), e.idea).toEqual(COUNTS);
      expect(isDay(e.date), e.date).toBe(true);
      expect(e.inputSha256, e.idea).toMatch(/^[0-9a-f]{64}$/);
      expect(e.lab, e.idea).toMatch(/^setup-lab\/\d+$/);
      // what prompted it is a kind and an id, never a sentence
      for (const p of e.promptedBy) {
        expect(Object.keys(p), e.idea).toEqual(['kind', 'id']);
        expect([PROMPT_KINDS.includes(p.kind), PROMPT_ID.test(p.id)], JSON.stringify(p)).toEqual([true, true]);
      }
      // a suggestion has a reason and what prompted it; a change made by hand has neither
      expect((e.reason === null) === (e.promptedBy.length === 0), e.idea).toBe(true);
    }
  });

  it('the counts of an entry add up, and the fires that moved fit in the nights and stocks that moved', () => {
    for (const e of memory.tried) {
      const c = e.counts;
      expect([c.onBoth + c.gained, c.onBoth + c.lost], e.idea).toEqual([c.variantFires, c.parentFires]);
      // rule 4: fires moved by "could not be judged" are kept apart from fires moved by a "no"
      expect([c.gainedWhereTheParentSaidNo + c.gainedWhereTheParentCouldNotBeJudged, c.lostWhereTheVariantSaysNo + c.lostWhereTheVariantCouldNotBeJudged], e.idea).toEqual([c.gained, c.lost]);
      expect(c.nightsMoved <= c.gained + c.lost && c.stocksMoved <= c.gained + c.lost, e.idea).toBe(true);
      // every fire that moved is one stock on one night
      expect(c.nightsMoved * c.stocksMoved, e.idea).toBeGreaterThanOrEqual(c.gained + c.lost);
      expect(c.parentIndependentFires <= c.parentFires && c.variantIndependentFires <= c.variantFires, e.idea).toBe(true);
      expect(c.parentFires + c.parentCouldNotBeJudged, e.idea).toBeLessThanOrEqual(e.stockNights);
      expect(c.variantFires + c.variantCouldNotBeJudged, e.idea).toBeLessThanOrEqual(e.stockNights);
      // a change moved something, or the entry says plainly that it moved nothing
      expect((c.gained + c.lost === 0) === (c.nightsMoved === 0 && c.stocksMoved === 0), e.idea).toBe(true);
    }
  });

  it('an entry names its idea the lab\'s own way, off the two cards themselves, and counts how many times the idea has been tried', () => {
    memory.tried.forEach((e, at) => {
      expect(e.idea).toBe(ideaOf(cardAt(e.parent), cardAt(e.variant)));
      expect(e.timesTried, e.idea).toBe(memory.tried.slice(0, at).filter((x) => x.idea === e.idea).length + 1);
    });
  });
});

describe('the variants, as committed', () => {
  it('every entry\'s variant is in the pack, and is its parent with that one field changed', () => {
    for (const e of memory.tried) {
      const [parent, variant] = [cardAt(e.parent), cardAt(e.variant)];
      expect(parent, `${e.parent.id}@${e.parent.version}`).toBeDefined();
      expect(variant, `${e.variant.id}@${e.variant.version}`).toBeDefined();
      expect(variant.doc.parent).toEqual(e.parent);
      expect(variant.doc.change).toEqual(e.change);
    }
  });

  it('every variant in the pack is untested, later than its parent, has its parent held, was tried, and is its parent with its one field changed, to the letter', () => {
    expect(variants.length).toBeGreaterThanOrEqual(3);
    const own = readPacks(OWN_PACKS);
    for (const v of variants) {
      expect(v.status, v.id).toBe(UNTESTED);
      const parent = cardAt(v.parent);
      expect(parent, `${v.id}@${v.version}'s parent`).toBeDefined();
      expect([v.id, v.version > parent.version]).toEqual([parent.id, true]);
      expect(own.some((c) => c.id === v.id && c.version === v.version), 'a variant is never one of the cards as first written').toBe(false);
      expect(memory.tried.some((e) => e.variant.id === v.id && e.variant.version === v.version), `${v.id}@${v.version} is in the memory`).toBe(true);
      // made again from the parent and the change alone, it is the same card to the letter: its conditions, its readings,
      // and its words, which say which version it was made from and whose sentence follows
      expect(variantOf(parent, changeOf(v.change), { version: v.version }).doc, `${v.id}@${v.version}`).toEqual(v);
      expect(v.description.startsWith(`Version ${parent.version} of "${parent.id}" with one field changed: ${v.change.field}. What version ${parent.version} says of itself: `), `${v.id}@${v.version}`).toBe(true);
      expect(Object.keys(v.change), `${v.id}@${v.version}`).toEqual(['field', 'from', 'to', 'readingsAdded', 'readingsDropped', 'readBy']);
    }
    // no card twice: the pack loads beside the lab's own cards
    expect(cards.length).toBe(own.length + variants.length);
    // and no two variants of one parent ask the same thing: the same change is saved once
    const asked = variants.map((v) => `${v.parent.id}@${v.parent.version} ${cardAt(v).asks}`);
    expect(new Set(asked).size).toBe(asked.length);
  });

  it.each(EXAMPLES)('the worked example %s is one of them, exactly as its file writes it, and its file is a change and nothing more', (file) => {
    const doc = exampleOf(file);
    // what the command takes of a change file; a key more and the command would refuse the file
    expect(Object.keys(doc).filter((k) => !['card', 'version', 'field', 'to', 'readings'].includes(k))).toEqual([]);
    const parent = cardAt({ id: doc.card, version: doc.version });
    expect(parent).toBeDefined();
    const entry = entryOfExample(file);
    expect(entry, 'the example is in the memory').toBeDefined();
    expect(variantOf(parent, changeOf(doc), { version: entry.variant.version }).doc).toEqual(cardAt(entry.variant).doc);
  });
});
