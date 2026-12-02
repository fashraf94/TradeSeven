// api/_utils/practiceField/bookView.b7.test.js
//
// Practice Field build B7 — THE VIEW'S WORDS AND TWO NEW FIELDS (rulings B7-3 to B7-6; the hub's note of 29 Nov, items 4, 6
// and 13). The view's version stays 3: an added field or a changed word never bumps it (B7-6).
//   B7-3  the slots are named "Short-term", "Medium-term" and "Long-term" in every word this module writes; the keys stay.
//   B7-4  a desk's use as finished words, `use.text`: "83% in use", or "All in use" at or over its share; the figures stay.
//   B7-5  the view carries the agent's name, `agent { name }`, by the desks' own rule (plainGivenName), or null.
//   B7-6  the version stays 3.

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildBookView, deskOwnWords, deskNamesOf, deriveSplit, epochSharesOf, amountText, plainGivenName, AGENT_GIVEN_NAME_MAX, BOOK_VIEW_VERSION } from './bookView.js';
import { readBookView } from './bookViewRead.js';
import { setPracticeFieldModeForTests } from './mode.js';
import { makeMandateFakeDb } from './__testsupport__/fixtures.js';
import { SLOT_NAMES, DESK_LANES, IDEA_IN_DESK_WORDS, SPLIT_USE } from './bookViewCopy.js';
import { weightedCents } from './money.js';
import { PRACTICE_FIELD_SLOT_NAMES } from '../../../src/data/practiceFieldSlots.js';
import { SCENE_NAMES, sceneInput, SCENE_UID } from './__testsupport__/bookViewScenes.js';
import { hubSceneInput, hubSceneDocs, sceneEpoch, HUB_AGENT_NAME } from './__testsupport__/bookViewScenesHub.js';

/** Every string a player reads: the desk ids (`desk`) and slot keys (`slot`) are the engine's keys. */
const playerStrings = (v, key = null, out = []) => {
  if (typeof v === 'string') { if (key !== 'desk' && key !== 'slot') out.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => playerStrings(x, key, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) playerStrings(x, k, out);
  return out;
};
/** Where a desk's (or the founder's) own words sit in the view: passed through as written, save B6's two replacements. */
const OWN_WORDS = new Set(['thesis', 'call', 'note', 'lastCall']);
/**
 * The words the VIEW writes: every player string but the desk's and the founder's own words (a thesis, a call's reason, a
 * desk's note, History's last call, a draft's thesis), which keep what their author wrote.
 */
const viewWords = (v, parent = null, key = null, out = []) => {
  if (typeof v === 'string') { if (key !== 'desk' && key !== 'slot' && !(key === 'text' && OWN_WORDS.has(parent)) && key !== 'thesis') out.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => viewWords(x, parent, key, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) viewWords(x, key, k, out);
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
/**
 * An old slot name used as one: a capitalised "Short", "Medium" or "Long" standing alone (at the end, or before " ·" or
 * punctuation: "Short · Day 2", "· Short", "Short."), or "the short idea" / "the Short slot" in any case. Never "Short-term",
 * "Shortly", "Long US banks" or "its thesis was too long" (review B5).
 */
const OLD_NAME = /(?:^|[^\w-])(?:Short|Medium|Long)(?=$| ·|[.,;:!?)])/;
const OLD_PHRASE = /\bthe (?:short|medium|long) (?:idea|slot)\b/i;
const OLD_SLOT_NAME = Object.freeze({ test: (s) => OLD_NAME.test(s) || OLD_PHRASE.test(s) });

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
    for (const s of ['Short · Day 2 of 10', 'Long · open', 'Medium', 'Trend Follower · Short', 'Short.', 'Held in Medium, then sold.', 'I hold the medium idea.', 'The long idea held.', 'Runs the Short slot']) expect(OLD_SLOT_NAME.test(s), s).toBe(true);
    for (const s of ['Short-term · 10 sessions', 'Medium-term · Long-term', 'the short-term idea', 'Trend Follower · Short-term', 'Long-term · open', 'short-term only', 'Shortly after the open', 'Long US banks keep earning', 'its thesis was too long', 'Longer holds']) expect(OLD_SLOT_NAME.test(s), s).toBe(false);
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
      for (const s of viewWords(v)) { expect(OLD_SLOT_NAME.test(s), `${n}: ${s}`).toBe(false); seen.strings += 1; }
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

  it('the scan of the view\'s own words leaves a desk\'s words out, and they keep what the desk wrote ("the short slot": its prompt, after launch)', SLOW, () => {
    const full = everyView().find(([n]) => n === 'full named')[1];
    const notes = full.desks.map((d) => d.note?.text ?? '');
    expect(notes.some((t) => /the short slot/.test(t)), notes.join(' | ')).toBe(true);
    // The scan reads the view's words only: the desk's note is not among them, while every view-written string is.
    const scanned = viewWords(full);
    for (const t of notes.filter(Boolean)) expect(scanned).not.toContain(t);
    expect(scanned).toContain(full.groups[0].slotLabel);
    expect(scanned).toContain(full.desks[0].lane);
    expect(playerStrings(full).length).toBeGreaterThan(scanned.length);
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

describe("B7-5: the view carries the agent's name, by the desks' own rule", () => {
  let restore;
  beforeEach(() => { restore = setPracticeFieldModeForTests('on'); });
  afterEach(() => restore());
  const read = async (docs) => (await readBookView(makeMandateFakeDb(docs), { uid: SCENE_UID, agentOn: true })).book;
  const agentDesk = (v) => v.desks.find((d) => d.desk === 'shadow');

  it("named: { name: 'Atlas' }, the same name the agent's desk is called by; the field holds the name and nothing else", () => {
    const v = buildBookView(hubSceneInput('sample'));
    expect(v.agent).toEqual({ name: HUB_AGENT_NAME });
    expect(Object.keys(v.agent)).toEqual(['name']);
    expect(agentDesk(v).deskName).toBe(`${v.agent.name}’s desk`);
  });

  it.each([
    ['no name', null], ['undefined', undefined], ['empty', ''], ['blank', '   '], ['not text', 42], ['an object', { first: 'Atlas' }],
    ['one code point too long', 'W'.repeat(AGENT_GIVEN_NAME_MAX + 1)], ['a line break inside', `At${String.fromCharCode(10)}las`],
  ])('unnamed (%s): { name: null }, and the desk is "Your agent’s desk"', (_case, agentName) => {
    const v = buildBookView({ ...hubSceneInput('sample'), agentName });
    expect(v.agent).toEqual({ name: null });
    expect(agentDesk(v).deskName).toBe('Your agent’s desk');
  });

  it('the longest name the form allows is kept whole; surrounding spaces are trimmed, as for the desk', () => {
    const longest = 'Supercalifragilistic';
    expect([...longest]).toHaveLength(AGENT_GIVEN_NAME_MAX);
    expect(buildBookView({ ...hubSceneInput('sample'), agentName: longest }).agent).toEqual({ name: longest });
    const v = buildBookView({ ...hubSceneInput('sample'), agentName: '  Atlas  ' });
    expect(v.agent).toEqual({ name: 'Atlas' });
    expect(agentDesk(v).deskName).toBe('Atlas’s desk');
  });

  it("every scene: agent.name is plainGivenName of what the reader handed in — the desk's name and the field from one rule", { timeout: 60_000 }, () => {
    for (const n of SCENE_NAMES) {
      for (const agentName of [HUB_AGENT_NAME, null, 'W'.repeat(AGENT_GIVEN_NAME_MAX + 1)]) {
        const v = buildBookView({ ...hubSceneInput(n), agentName });
        expect(v.agent, n).toEqual({ name: plainGivenName(agentName) });
        expect(agentDesk(v).deskName, n).toBe(v.agent.name ? `${v.agent.name}’s desk` : 'Your agent’s desk');
      }
    }
  });

  it("through the reader: the caller's own agent is named; an agent that is not the caller's gives null — no other player's name", async () => {
    expect((await read(hubSceneDocs('sample'))).agent).toEqual({ name: HUB_AGENT_NAME });
    const foreign = await read(hubSceneDocs('sample', { agent: { ownerId: 'someone-else', name: 'Mallory' } }));
    expect(foreign.agent).toEqual({ name: null });
    expect(JSON.stringify(foreign)).not.toContain('Mallory');
    expect(agentDesk(foreign).deskName).toBe('Your agent’s desk');
    const tooLong = await read(hubSceneDocs('sample', { agentName: 'W'.repeat(AGENT_GIVEN_NAME_MAX + 1) }));
    expect(tooLong.agent).toEqual({ name: null });
  });
});

describe("B7-6: the view's version stays 3", () => {
  // (The client reader's own version, and a client on 3 drawing this view: useIdeaBook.firstPaint.jsdom.test.jsx.)
  it("the server's version is 3, and every scene's view says 3", { timeout: 60_000 }, () => {
    expect(BOOK_VIEW_VERSION).toBe(3);
    for (const [n, v] of everyView()) expect(v.version, n).toBe(3);
  });

  it("the view only grows: B5's top-level fields all stay, with `agent` added", () => {
    const v = buildBookView(hubSceneInput('sample'));
    expect(Object.keys(v)).toEqual(['version', 'archetype', 'agent', 'day', 'asOf', 'line', 'split', 'strip', 'groups', 'cash', 'desks', 'history']);
    expect(Object.keys(v.split.parts.find((x) => x.key === 'agent').use)).toEqual(['amount', 'of', 'pct', 'bar', 'text']);
  });
});
