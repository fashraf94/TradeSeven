// scripts/experiments/setup-lab/memory.test.js
//
// The offline setup lab, WHAT IT REMEMBERS, AS COMMITTED: tried.json (every variant run on the saved prices, with its
// sheet's counts and its date) and cards/variants.json (the variants themselves, each naming its parent). These rows read
// the two files as they stand and hold them to each other: a memory entry with no variant, a variant that is not its parent
// with the one field changed, counts that do not add up, or a field that is not a count would each fail here.
//
// Counts only (rule 1): where two cards fire. No entry holds what a price did afterwards, and no row here could tell.

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAB_VERSION, SUGGESTION_REASONS, UNTESTED } from './constants.mjs';
import { OWN_PACKS, readPacks } from './run.mjs';
import { cardsHeld, ideaOf, readTried, TRIED_FILE, VARIANTS_PACK } from './tried.mjs';
import { variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const memory = readTried(TRIED_FILE);
const variants = JSON.parse(readFileSync(VARIANTS_PACK, 'utf8')).cards;
const cards = cardsHeld(VARIANTS_PACK);
const cardAt = ({ id, version }) => cards.find((c) => c.id === id && c.version === version);
/** The saved prices every whole run is of: 2,469 stocks on 243 nights. */
const INPUT_SHA = 'b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c';
const [STOCKS, NIGHTS] = [2469, 243];
const changeOf = (c) => ({ field: c.field, to: c.to, ...(Object.keys(c.readingsAdded ?? c.readings ?? {}).length > 0 ? { readings: c.readingsAdded ?? c.readings } : {}) });
const EXAMPLES = readdirSync(path.join(HERE, 'examples')).filter((f) => f.endsWith('.json') && !f.startsWith('suggestion')).sort();

describe('the memory of what was tried, as committed', () => {
  it('holds the three worked examples, and nothing run on a part of the stocks', () => {
    expect(memory.tried.length).toBeGreaterThanOrEqual(3);
    expect(EXAMPLES).toEqual(['breakout-holds-two-closes.json', 'pullback-above-long-average.json', 'pullback-sector-fund-top-three.json']);
    for (const e of memory.tried) expect(e.stockNights, e.idea).toBe(STOCKS * NIGHTS);
  });

  it('an entry is a date the caller gave, which lab counted which input, and counts: nothing else', () => {
    for (const e of memory.tried) {
      expect(Object.keys(e), e.idea).toEqual(['date', 'idea', 'parent', 'variant', 'change', 'reason', 'promptedBy', 'lab', 'inputSha256', 'stockNights', 'counts', 'timesTried']);
      expect(Object.keys(e.counts), e.idea).toEqual(['parentFires', 'variantFires', 'onBoth', 'gained', 'lost', 'nightsMoved', 'stocksMoved', 'variantCouldNotBeJudged', 'parentIndependentFires', 'variantIndependentFires']);
      expect(e.date).toMatch(/^2026-12-\d{2}$/);
      expect([e.lab, e.inputSha256]).toEqual([LAB_VERSION, INPUT_SHA]);
      expect(e.reason === null || SUGGESTION_REASONS.includes(e.reason), e.idea).toBe(true);
      expect(Array.isArray(e.promptedBy)).toBe(true);
      for (const n of Object.values(e.counts)) expect(Number.isInteger(n) && n >= 0, e.idea).toBe(true);
    }
  });

  it('the counts of an entry add up', () => {
    for (const e of memory.tried) {
      const c = e.counts;
      expect([c.onBoth + c.gained, c.onBoth + c.lost], e.idea).toEqual([c.variantFires, c.parentFires]);
      expect(c.nightsMoved, e.idea).toBeLessThanOrEqual(NIGHTS);
      expect(c.stocksMoved, e.idea).toBeLessThanOrEqual(STOCKS);
      expect(c.nightsMoved <= c.gained + c.lost && c.stocksMoved <= c.gained + c.lost, e.idea).toBe(true);
      expect(c.parentIndependentFires <= c.parentFires && c.variantIndependentFires <= c.variantFires, e.idea).toBe(true);
      expect(c.variantCouldNotBeJudged, e.idea).toBeLessThanOrEqual(STOCKS * NIGHTS - c.variantFires);
      // a change moved something, or the entry says plainly that it moved nothing
      expect((c.gained + c.lost === 0) === (c.nightsMoved === 0 && c.stocksMoved === 0), e.idea).toBe(true);
    }
  });

  it('an entry names its idea the lab\'s own way, and counts how many times the idea has been tried', () => {
    memory.tried.forEach((e, at) => {
      expect(e.idea).toBe(ideaOf(e));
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
      // made again from the parent and the change alone, it is the same card to the letter
      expect(variantOf(parent, changeOf(e.change), { version: e.variant.version }).doc).toEqual(variant.doc);
    }
  });

  it('every variant in the pack is untested, later than its parent, has its parent held, and was tried', () => {
    expect(variants.length).toBeGreaterThanOrEqual(3);
    const own = readPacks(OWN_PACKS);
    for (const v of variants) {
      expect(v.status, v.id).toBe(UNTESTED);
      const parent = cardAt(v.parent);
      expect(parent, `${v.id}@${v.version}'s parent`).toBeDefined();
      expect([v.id, v.version > parent.version]).toEqual([parent.id, true]);
      expect(own.some((c) => c.id === v.id && c.version === v.version), 'a variant is never one of the cards as first written').toBe(false);
      expect(memory.tried.some((e) => e.variant.id === v.id && e.variant.version === v.version), `${v.id}@${v.version} is in the memory`).toBe(true);
    }
    // no card twice: the pack loads beside the lab's own cards
    expect(cards.length).toBe(own.length + variants.length);
  });

  it.each(EXAMPLES)('the worked example %s is one of them, exactly as its file writes it', (file) => {
    const doc = JSON.parse(readFileSync(path.join(HERE, 'examples', file), 'utf8'));
    const parent = cardAt({ id: doc.card, version: doc.version });
    expect(parent).toBeDefined();
    const made = variantOf(parent, changeOf(doc));
    const entry = memory.tried.find((e) => e.idea === ideaOf({ parent: { id: doc.card }, change: made.doc.change }));
    expect(entry, 'the example is in the memory').toBeDefined();
    expect(variantOf(parent, changeOf(doc), { version: entry.variant.version }).doc).toEqual(cardAt(entry.variant).doc);
  });
});
