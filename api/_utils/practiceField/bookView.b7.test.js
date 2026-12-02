// api/_utils/practiceField/bookView.b7.test.js
//
// Practice Field build B7 — THE VIEW'S WORDS AND TWO NEW FIELDS (rulings B7-3 to B7-6; the hub's note of 29 Nov, items 4, 6
// and 13). The view's version stays 3: an added field or a changed word never bumps it (B7-6).
//   B7-3  the slots are named "Short-term", "Medium-term" and "Long-term" in every word this module writes; the keys stay.
//   B7-4  a desk's use as finished words, `use.text`: "83% in use", or "All in use" at or over its share; the figures stay.

import { describe, it, expect } from 'vitest';
import { buildBookView, deskOwnWords, deskNamesOf, deriveSplit, epochSharesOf, amountText } from './bookView.js';
import { SLOT_NAMES, DESK_LANES, IDEA_IN_DESK_WORDS, SPLIT_USE } from './bookViewCopy.js';
import { weightedCents } from './money.js';
import { PRACTICE_FIELD_SLOT_NAMES } from '../../../src/data/practiceFieldSlots.js';
import { SCENE_NAMES, sceneInput } from './__testsupport__/bookViewScenes.js';
import { hubSceneInput, sceneEpoch } from './__testsupport__/bookViewScenesHub.js';

/** Every string a player reads: the desk ids (`desk`) and slot keys (`slot`) are the engine's keys. */
const playerStrings = (v, key = null, out = []) => {
  if (typeof v === 'string') { if (key !== 'desk' && key !== 'slot') out.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => playerStrings(x, key, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) playerStrings(x, k, out);
  return out;
};
/** Every scene, with the hub's names and with the fallbacks, the agent on and off: built once, for every row that reads them. */
let views = null;
const everyView = () => {
  views ??= SCENE_NAMES.flatMap((n) => [
    [`${n} named`, buildBookView(hubSceneInput(n))],
    [`${n} fallback`, buildBookView(sceneInput(n))],
    [`${n} agent off`, buildBookView({ ...hubSceneInput(n), agentOn: false })],
  ]);
  return views;
};
/** The rows that build every scene's view. */
const SLOW = { timeout: 60_000 };
/** An old slot name used as one: "Short ·", "Medium ·", "Long ·", a bare "Short", or "the short idea". */
const OLD_SLOT_NAME = /(?:^|[^\w-])(?:Short|Medium|Long)(?: ·|$)|\bthe (?:short|medium|long) idea\b/i;

describe('B7-3: the slots\' names', () => {
  it('the names, the desks\' lanes and an idea in a desk\'s words; the keys are unchanged', () => {
    expect(SLOT_NAMES).toEqual({ short: 'Short-term', medium: 'Medium-term', long: 'Long-term' });
    expect(Object.keys(SLOT_NAMES)).toEqual([...PRACTICE_FIELD_SLOT_NAMES]);
    expect(PRACTICE_FIELD_SLOT_NAMES).toEqual(['short', 'medium', 'long']);
    expect(DESK_LANES).toEqual({ shadow: 'Medium-term · Long-term', archetype: 'Short-term' });
    expect(IDEA_IN_DESK_WORDS).toEqual({
      short: { name: 'The short-term idea', mid: 'the short-term idea' },
      medium: { name: 'The medium-term idea', mid: 'the medium-term idea' },
      long: { name: 'The long-term idea', mid: 'the long-term idea' },
    });
  });

  it('the old names as slot names are caught; the new ones are not (the scan below bites)', () => {
    for (const s of ['Short · Day 2 of 10', 'Long · open', 'Medium', 'Trend Follower · Short', 'I hold the medium idea.', 'The long idea held.']) expect(OLD_SLOT_NAME.test(s), s).toBe(true);
    for (const s of ['Short-term · 10 sessions', 'Medium-term · Long-term', 'the short-term idea', 'Trend Follower · Short-term', 'Long-term · open', 'short-term only', 'Shortly after the open']) expect(OLD_SLOT_NAME.test(s), s).toBe(false);
  });

  it('every scene (named, fallback, agent off): each group, open-slot line, lane, call and History item says the new names; no old one is left; the keys stay', SLOW, () => {
    const seen = { groups: 0, open: 0, lanes: 0, calls: 0, history: 0, strings: 0 };
    for (const [n, v] of everyView()) {
      for (const g of v.groups) {
        expect(PRACTICE_FIELD_SLOT_NAMES, n).toContain(g.slot);
        expect(g.slotName, n).toBe(SLOT_NAMES[g.slot]);
        expect(g.slotLabel, n).toMatch(new RegExp(`^${SLOT_NAMES[g.slot]} · \\d+ sessions$`));
        seen.groups += 1;
        if (g.state === 'open') { expect(g.text.startsWith(`${SLOT_NAMES[g.slot]} · open`), `${n}: ${g.text}`).toBe(true); seen.open += 1; }
      }
      for (const d of v.desks) {
        expect(d.lane.endsWith(DESK_LANES[d.desk]), `${n}: ${d.lane}`).toBe(true);
        seen.lanes += 1;
        for (const c of d.calls) { expect(c.slotName, n).toBe(SLOT_NAMES[c.slot]); seen.calls += 1; }
      }
      for (const h of v.history.items) {
        if (h.slot === null) continue;
        expect(h.slotName, n).toBe(SLOT_NAMES[h.slot]);
        expect(h.slotLabel.startsWith(`${SLOT_NAMES[h.slot]} · `), n).toBe(true);
        seen.history += 1;
      }
      for (const s of playerStrings(v)) { expect(s, `${n}: ${s}`).not.toMatch(OLD_SLOT_NAME); seen.strings += 1; }
    }
    // Not vacuous: every kind of place was reached.
    expect(Object.values(seen).every((x) => x > 0), JSON.stringify(seen)).toBe(true);
    expect(seen.open).toBeGreaterThan(10);
  });

  it('the archetype\'s lane: "{archetype} · Short-term"; without a name, "Short-term"', () => {
    const arch = (v) => v.desks.find((d) => d.desk === 'archetype');
    expect(arch(buildBookView(hubSceneInput('sample'))).lane).toBe('Trend Follower · Short-term');
    expect(arch(buildBookView(sceneInput('sample'))).lane).toBe('Short-term');
    expect(buildBookView(hubSceneInput('sample')).desks.find((d) => d.desk === 'shadow').lane).toBe('Medium-term · Long-term');
  });

  it('a desk\'s words: an id of the book becomes "the short-term idea"; "the medium idea" the agent wrote itself stays as written (its prompt changes after launch)', () => {
    const words = { names: deskNamesOf({ agentName: 'Atlas', archetypeName: 'Trend Follower' }), ideaSlots: new Map([['idea_aaa', 'short']]) };
    expect(deskOwnWords('I hold idea_aaa and the medium idea.', words)).toBe('I hold the short-term idea and the medium idea.');
    expect(deskOwnWords('idea_aaa holds.', words)).toBe('The short-term idea holds.');
  });
});

describe('B7-4: a desk at or over its share reads "All in use"; the figures stay true', () => {
  const SESSION = '2026-11-27';
  const EPOCH = sceneEpoch();
  const SHARES = epochSharesOf(EPOCH);
  const VALUE = 10_000_037; // $100,000.37: the archetype's share floors to whole cents
  const OF = weightedCents(VALUE, SHARES.archetype);
  /** The split with the archetype desk's use at `usedCents` (one idea on the short slot, its row of the last close). */
  const splitAt = (usedCents, { lineWaits = false, valueCents = VALUE } = {}) => deriveSplit({
    epoch: EPOCH,
    ideas: [{ ideaId: 'idea_short', contract: { slot: 'short' } }],
    rows: new Map([['idea_short', { last: { date: SESSION } }]]),
    session: SESSION,
    valueCents,
    lineWaits,
    names: deskNamesOf({ agentName: 'Atlas', archetypeName: 'Trend Follower' }),
    allot: () => new Map([['XOM', usedCents]]),
  }).parts.find((x) => x.key === 'archetype');

  it('the words', () => {
    expect(SPLIT_USE.inUse('83%')).toBe('83% in use');
    expect(SPLIT_USE.all).toBe('All in use');
  });

  it('one cent below its share: the percent in words ("99% in use", cut, never rounded up); the bar below 1', () => {
    const use = splitAt(OF - 1).use;
    expect(use).toEqual({ amount: amountText(OF - 1), of: amountText(OF), pct: '99%', bar: (OF - 1) / OF, text: '99% in use' });
  });

  it('exactly at its share: "All in use", the bar full; the percent and dollars as before', () => {
    expect(splitAt(OF).use).toEqual({ amount: amountText(OF), of: amountText(OF), pct: '100%', bar: 1, text: 'All in use' });
  });

  it('over its share (124%): "All in use"; the dollars still show it has grown past its share', () => {
    const used = Math.floor(OF * 1.24) + 1;
    const use = splitAt(used).use;
    expect(use).toEqual({ amount: amountText(used), of: amountText(OF), pct: '124%', bar: 1, text: 'All in use' });
    expect(use.amount.text).not.toBe(use.of.text);
    // One cent over, the same.
    expect(splitAt(OF + 1).use.text).toBe('All in use');
  });

  it('well below, and nothing held: "83% in use", "0% in use"', () => {
    expect(splitAt(Math.floor(OF * 0.83) + 1).use.text).toBe('83% in use');
    expect(splitAt(0).use).toMatchObject({ pct: '0%', bar: 0, text: '0% in use' });
  });

  it("the text is always the bar's own judgement: All in use exactly when the bar is full (BUILD_RULES §9)", () => {
    for (const used of [0, 1, OF - 2, OF - 1, OF, OF + 1, OF * 2]) {
      const use = splitAt(used).use;
      expect(use.text === SPLIT_USE.all, String(used)).toBe(use.bar === 1);
      if (use.text !== SPLIT_USE.all) expect(use.text, String(used)).toBe(SPLIT_USE.inUse(use.pct));
    }
  });

  it('a waiting book line still carries use: null; a book worth nothing has no words, as it has no percent', () => {
    expect(splitAt(OF, { lineWaits: true }).use).toBeNull();
    expect(splitAt(0, { valueCents: 0 }).use).toEqual({ amount: amountText(0), of: amountText(0), pct: null, bar: 0, text: null });
  });

  it("every scene: each desk part's text agrees with its own percent and bar; a waiting line has none", SLOW, () => {
    let parts = 0;
    for (const [n, v] of everyView()) {
      if (!v.split) continue;
      for (const part of v.split.parts.filter((x) => x.key !== 'cash')) {
        parts += 1;
        if (part.use === null) { expect(v.line.waiting, n).not.toBeNull(); continue; }
        expect(part.use.text, n).toBe(part.use.bar === 1 ? SPLIT_USE.all : SPLIT_USE.inUse(part.use.pct));
      }
      expect(v.split.parts.find((x) => x.key === 'cash'), n).not.toHaveProperty('use');
    }
    expect(parts).toBeGreaterThan(20);
  });
});
