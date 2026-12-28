// api/_utils/archetypeSentence/examinedFamilies.test.js
//
// Beta task 6.1, session 1 — THE EXAMINED FAMILIES ARE A CLOSED LIST OF THEIR OWN (the plan thread, 27 Dec 2026): two
// families, not "every family the read registers". A family the read registers and this list does not hold has had no
// exam: it gets no packet, no words, no shape and no version, so it can reach no call.
//
// The read's door is doubled here with ONE MORE FAMILY REGISTERED IN IT (the Trend Follower's own rules under a made-up
// id), which is what the read will look like the day another family is registered. Everything else is the real door.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./source.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    READ_FAMILIES: Object.freeze({ ...real.READ_FAMILIES, zz9: Object.freeze({ ...real.READ_FAMILIES.tf1, family: 'zz9' }) }),
    readOf: vi.fn(real.readOf),
  };
});

const { CODES, DV1_FAMILY, EXAMINED_FAMILIES, TF1_FAMILY } = await import('./model.js');
const { packetOf } = await import('./packet.js');
const { WHAT_IT_WEIGHS_DRAFTS, promptVersionOf, schemaOf, systemOf } = await import('./prompt.js');
const { READ_FAMILIES, READ_LINES, readOf } = await import('./source.js');
const real = await vi.importActual('./source.js');
const { MADE_UP_ROWS, PLAN, inputFor } = await import('./__fixtures__/rows.js');

beforeEach(() => { readOf.mockClear(); });

describe('the examined families: a closed list of its own', () => {
  it('the list, written by hand: the Trend Follower\'s family and the Diversifier\'s, and no other', () => {
    expect(EXAMINED_FAMILIES).toEqual(['tf1', 'dv1']);
    expect([TF1_FAMILY, DV1_FAMILY]).toEqual(['tf1', 'dv1']);
    expect(Object.isFrozen(EXAMINED_FAMILIES)).toBe(true);
    expect(Object.keys(CODES)).toEqual(['tf1', 'dv1']);
    expect(Object.keys(WHAT_IT_WEIGHS_DRAFTS.texts)).toEqual(['tf1', 'dv1']);
  });

  it('each one is registered in the read, with exactly the lines this folder lists for it', () => {
    for (const family of EXAMINED_FAMILIES) {
      expect(Object.hasOwn(real.READ_FAMILIES, family), family).toBe(true);
      expect(real.READ_FAMILIES[family].family).toBe(family);
      expect(real.READ_FAMILIES[family].codes).toEqual(Object.keys(CODES[family]));
      for (const code of Object.keys(CODES[family])) expect(typeof READ_LINES[code], code).toBe('string');
    }
    expect([real.READ_FAMILIES.tf1.needsCover, real.READ_FAMILIES.dv1.needsCover]).toEqual([false, true]);
  });

  it('the planting is real: the doubled door registers a third family, and the read itself would read its row', () => {
    expect(Object.keys(READ_FAMILIES)).toEqual([...Object.keys(real.READ_FAMILIES), 'zz9']);
    expect(EXAMINED_FAMILIES).not.toContain('zz9');
    expect(READ_FAMILIES.zz9.codes).toEqual(READ_FAMILIES.tf1.codes);
  });

  it('A FAMILY REGISTERED IN THE READ AND ABSENT FROM THE LIST GETS NO PACKET, and the read is never asked', () => {
    const input = { family: 'zz9', row: MADE_UP_ROWS.T1, cover: null, plan: PLAN };
    expect(packetOf(input)).toEqual({ ok: false, refused: 'family_not_examined' });
    expect(readOf).not.toHaveBeenCalled();
    // the control: the same row under its examined family builds a packet, and the read is asked once
    expect(packetOf(inputFor('T1')).ok).toBe(true);
    expect(readOf).toHaveBeenCalledTimes(1);
  });

  it('and it gets no words, no shape and no version: nothing a call could be made with', () => {
    expect([systemOf('zz9'), schemaOf('zz9'), promptVersionOf('zz9')]).toEqual([null, null, null]);
    // the control: an examined family has all three
    expect([typeof systemOf('tf1'), typeof schemaOf('tf1'), typeof promptVersionOf('tf1')]).toEqual(['string', 'object', 'string']);
  });

  it('every family the read really registers today is either on the list, or gets nothing', () => {
    const others = Object.keys(real.READ_FAMILIES).filter((family) => !EXAMINED_FAMILIES.includes(family));
    for (const family of [...others, 'zz9']) {
      expect(packetOf({ family, row: MADE_UP_ROWS.T1, cover: null, plan: PLAN }), family).toEqual({ ok: false, refused: 'family_not_examined' });
      expect(packetOf({ family, row: MADE_UP_ROWS.D1, cover: { funds: [], unknown: [] }, plan: PLAN }), family).toEqual({ ok: false, refused: 'family_not_examined' });
      expect([systemOf(family), schemaOf(family), promptVersionOf(family)], family).toEqual([null, null, null]);
    }
    expect(readOf).not.toHaveBeenCalled();
  });

  it.each(['ct1', 'tf2', 'TF1', 'tf1 ', '', 'constructor', 'toString', '__proto__', 'hasOwnProperty', undefined, null, 7, ['tf1']])('a family that is not on the list is refused before anything else is looked at: %j', (family) => {
    // nothing else about the input is valid, and the answer is still that the family is not examined
    expect(packetOf({ family, row: 'no row', cover: 'no cover', plan: 'no plan', sheet: {} })).toEqual({ ok: false, refused: 'family_not_examined' });
    expect(packetOf({ family, row: MADE_UP_ROWS.T1, cover: null, plan: PLAN })).toEqual({ ok: false, refused: 'family_not_examined' });
    expect(readOf).not.toHaveBeenCalled();
  });
});

// The read of today never answers these ways (so the fixtures cannot reach these branches). The doubled read hands back
// the real read's answer with one thing changed: what the builder would meet the day the read's own rules change.
describe('CODE DECIDES: a read that answers outside this folder\'s lists builds no packet, so nothing is said about it', () => {
  it.each([
    ['a reason this folder does not list for the line', 'T1', () => ({ reason: 'breakout' })],
    ['an answer this folder does not list for the line', 'T1', () => ({ answer: 'waiting' })],
    ['a line\'s code this folder does not list', 'T1', () => ({ code: 'T99' })],
    ['no line', 'T1', () => ({ line: '' })],
    ['levels that are not known for a reason this folder does not list', 'T3', () => ({ notKnown: [{ what: 'levels', why: 'a_new_reason' }] })],
    ['a target that is not known for a reason this folder does not list', 'T2', () => ({ notKnown: [{ what: 'target', why: 'a_new_reason' }] })],
    ['a target that is not known for no reason at all', 'T2', () => ({ notKnown: [] })],
    ['a line that is not its own words filled with its own facts', 'D1', (said) => ({ line: `${said.line} And more.` })],
    ['one check more than the family\'s list', 'T1', (said) => ({ checks: [...said.checks, { id: 'one_more', holds: true }] })],
    ['a check that neither holds nor fails', 'T1', (said) => ({ checks: said.checks.map((c, i) => (i === 0 ? { ...c, holds: null } : c)) })],
  ])('%s', (_what, name, patch) => {
    readOf.mockImplementationOnce((a) => { const said = real.readOf(a); return { ...said, ...patch(said) }; });
    expect(packetOf(inputFor(name))).toEqual({ ok: false, refused: 'read_not_listed' });
    expect(readOf).toHaveBeenCalledTimes(1);
    // the control: the read's own answer, unchanged, builds the packet
    expect(packetOf(inputFor(name)).ok).toBe(true);
    expect(readOf).toHaveBeenCalledTimes(2);
  });
  it('and an answer that takes no sentence is refused as that', () => {
    readOf.mockImplementationOnce((a) => ({ ...real.readOf(a), answer: 'not_judged' }));
    expect(packetOf(inputFor('T1'))).toEqual({ ok: false, refused: 'answer_takes_no_sentence' });
  });
});
