// api/_utils/archetypeSentence/packet.test.js
//
// Beta task 6.1, session 1 — the fact packet, on made-up rows (every price invented; no stored row is read):
//   1  THE REPLAY: the same plain values give the same packet, whole and letter for letter
//   2  A CLOSED LIST: every path of every packet is on a list written here by hand, and every leaf is of its kind
//   3  PLANTED VALUES: a row whose kept-out fields hold marked values gives the very same packet, with no mark in it
//   4  NO SHEET VALUE CAN REACH THE BUILDER: it takes no sheet, and refuses a key it does not know
//   5  why no packet is built
//   6  the gaps, the levels and the count of sessions, by hand

import { describe, it, expect } from 'vitest';
import {
  CHECK_IDS, CLOSE_AGAINST, CODES, COVER_KEYS, DV1_FAMILY, INPUT_KEYS, ITS_SECTOR, NOT_KNOWN_PATHS, PACKET_VERSION, PLAN_KEYS, READINGS, REFUSALS, SENTENCE_ANSWERS,
  SIDES, TF1_FAMILY, WHY,
} from './model.js';
import { notKnownOf, packetOf } from './packet.js';
import { PLACEHOLDER_FORMATS, READ_LINES, readOf } from './source.js';
import {
  COVER_NOT_READ, MADE_UP_ROWS, NAMES, NIGHT, NOTHING_COVERED, NOT_JUDGED_ROWS, PLAN, PLAN_NO_CHECK, SYMBOL, familyOf, inputFor,
} from './__fixtures__/rows.js';

/** Every made-up row, and each of the Diversifier's read with its own sector covered too. */
const CASES = NAMES.flatMap((name) => (familyOf(name) === DV1_FAMILY ? [[name, false], [name, true]] : [[name, false]])).map(([name, covered]) => ({ name, covered, label: `${name}${covered ? ' (its sector covered)' : ''}` }));
const built = ({ name, covered }, more = {}) => packetOf(inputFor(name, { covered, ...more }));
const packetFor = (name, more = {}) => { const b = packetOf(inputFor(name, more)); if (!b.ok) throw new Error(`${name}: ${b.refused}`); return b.packet; };
const isDeepFrozen = (v) => v === null || typeof v !== 'object' || (Object.isFrozen(v) && Object.values(v).every(isDeepFrozen));

describe('1. the replay: the same plain values give the same packet', () => {
  it.each(CASES)('$label builds, twice alike, frozen all the way down, and is plain data', (c) => {
    const [a, b] = [built(c), built(c)];
    expect(a.ok).toBe(true);
    expect(JSON.stringify(a.packet)).toBe(JSON.stringify(b.packet));
    expect(a.packet).toEqual(b.packet);
    expect(isDeepFrozen(a.packet)).toBe(true);
    // nothing a JSON text cannot hold: no undefined, no function, no number that is not finite
    expect(JSON.parse(JSON.stringify(a.packet))).toEqual(a.packet);
    expect(a.packet.packet).toBe(PACKET_VERSION);
    expect(a.versions.packet).toBe(PACKET_VERSION);
  });

  it('the pullback\'s packet, whole, written by hand: the Trend Follower\'s', () => {
    expect(packetFor('T1')).toEqual({
      packet: 'archetype-sentence-packet/2',
      family: 'tf1',
      night: { date: '2026-12-21', text: 'Mon Dec 21' },
      read: {
        answer: 'found', code: 'T1', reason: 'pullback_resume',
        line: 'Setup on Mon Dec 21. It is in an uptrend, dipped to its 20-day average ($97.55) in the last three sessions and closed back above at $100.40. The stop would sit at $96.75 and the target at $108.40.',
        checks: [
          { id: 'regime_stack', holds: true }, { id: 'slow_rising', holds: true }, { id: 'regime_stack_down', holds: false }, { id: 'slow_falling', holds: false },
          { id: 'breakout_close', holds: false }, { id: 'breakout_volume', holds: false }, { id: 'pullback_touch', holds: true }, { id: 'pullback_close', holds: true },
          { id: 'extension', holds: true },
        ],
      },
      readings: {
        close: { name: 'close', text: '$100.40' },
        sma20: { name: '20-day average', text: '$97.55' },
        sma50: { name: '50-day average', text: '$93.05' },
        sma50_5ago: { name: '50-day average five sessions ago', text: '$91.55' },
        high20: { name: '20-session high', text: '$108.40' },
        low3: { name: 'lowest low of the last three sessions', text: '$97.51' },
        extension_limit: { name: 'my limit', text: '$103.66' },
        volume_multiple: { name: 'volume, times its usual', text: '1.0' },
        volume_floor: { name: 'a breakout needs at least, times its usual', text: '1.5' },
      },
      closeAgainst: {
        sma20: { side: 'above', percent: '2.9' },
        sma50: { side: 'above', percent: '7.9' },
        high20: { side: 'under', percent: '7.4' },
        extension_limit: { side: 'under', percent: '3.1' },
      },
      levels: { stop: '$96.75', target: '$108.40', stopSize: '3.6', targetSize: '8.0', targetOverStop: '2.1', targetCloser: false },
      plan: { followed: { date: '2026-12-02', text: 'Wed Dec 2' }, nextCheck: { date: '2027-01-05', text: 'Tue Jan 5', sessions: 9 } },
    });
  });

  it('the first close back above, whole, written by hand: the Diversifier\'s, with the sector\'s name written "its sector"', () => {
    expect(packetFor('D1')).toEqual({
      packet: 'archetype-sentence-packet/2',
      family: 'dv1',
      night: { date: '2026-12-21', text: 'Mon Dec 21' },
      read: {
        answer: 'found', code: 'D1', reason: 'first_close_above_average',
        line: 'Setup on Mon Dec 21. It closed at $97.30, back above its 50-day average ($95.05) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add its sector, which your plans do not cover. The stop would sit at $91.65 and the target at $104.00.',
        checks: [{ id: 'close_above_average', holds: true }, { id: 'prior_close_at_or_under_average', holds: true }, { id: 'ahead_of_sector_fund', holds: true }],
      },
      readings: {
        close: { name: 'close', text: '$97.30' },
        close_prev: { name: 'close one session before', text: '$90.20' },
        sma50: { name: '50-day average', text: '$95.05' },
        sma50_prev: { name: '50-day average one session before', text: '$95.10' },
        high20: { name: '20-session high', text: '$104.00' },
        stock_move_20: { name: 'it moved, over 20 sessions', text: '+3.51%' },
        sector_move_20: { name: 'its sector fund moved, over 20 sessions', text: '+0.20%' },
      },
      closeAgainst: { sma50: { side: 'above', percent: '2.4' }, high20: { side: 'under', percent: '6.4' } },
      levels: { stop: '$91.65', target: '$104.00', stopSize: '5.8', targetSize: '6.9', targetOverStop: '1.1', targetCloser: false },
      cover: { sectorCovered: false },
      plan: { followed: { date: '2026-12-02', text: 'Wed Dec 2' }, nextCheck: { date: '2027-01-05', text: 'Tue Jan 5', sessions: 9 } },
    });
  });

  it('every row\'s code, answer, reason and not-known list, written by hand', () => {
    const table = CASES.map((c) => { const p = built(c).packet; return [c.label, p.read.code, p.read.answer, p.read.reason, notKnownOf(p).join(' ')]; });
    expect(table).toEqual([
      ['T1', 'T1', 'found', 'pullback_resume', ''],
      ['T2', 'T2', 'found', 'pullback_resume_no_target', 'levels.target'],
      ['T2b', 'T2', 'found', 'pullback_resume_no_target', 'levels.target'],
      ['T3', 'T3', 'found', 'breakout', 'levels'],
      ['T3at', 'T3', 'found', 'breakout', 'levels'],
      ['T4', 'T4', 'waiting', 'no_dip_to_the_average', ''],
      ['T5', 'T5', 'waiting', 'breakout_volume_short', ''],
      ['T5a', 'T5', 'waiting', 'breakout_volume_short', ''],
      ['T5b', 'T5', 'waiting', 'breakout_volume_short', ''],
      ['T6', 'T6', 'waiting', 'extended', ''],
      ['T6p', 'T6', 'waiting', 'extended', ''],
      ['T7', 'T7', 'nothing_yet', 'no_trend', ''],
      ['T8', 'T8', 'nothing_yet', 'downtrend', ''],
      ['T9', 'T9', 'found', 'pullback_resume_no_levels', 'levels'],
      ['D1', 'D1', 'found', 'first_close_above_average', ''],
      ['D1 (its sector covered)', 'D3', 'nothing_yet', 'sector_covered', ''],
      ['D2', 'D2', 'found', 'first_close_above_average_no_target', 'levels.target'],
      ['D2 (its sector covered)', 'D3', 'nothing_yet', 'sector_covered', ''],
      ['D4', 'D4', 'waiting', 'below_average', ''],
      ['D4 (its sector covered)', 'D4', 'waiting', 'below_average', ''],
      ['D5', 'D5', 'nothing_yet', 'below_average_lagging', ''],
      ['D5 (its sector covered)', 'D5', 'nothing_yet', 'below_average_lagging', ''],
      ['D6', 'D6', 'nothing_yet', 'already_above', ''],
      ['D6 (its sector covered)', 'D6', 'nothing_yet', 'already_above', ''],
      ['D6l', 'D6', 'nothing_yet', 'already_above', ''],
      ['D6l (its sector covered)', 'D6', 'nothing_yet', 'already_above', ''],
      ['D7', 'D7', 'nothing_yet', 'lagging_sector', ''],
      ['D7 (its sector covered)', 'D7', 'nothing_yet', 'lagging_sector', ''],
      ['D8', 'D8', 'found', 'first_close_above_average_no_levels', 'levels'],
      ['D8 (its sector covered)', 'D3', 'nothing_yet', 'sector_covered', ''],
    ]);
  });

  it('every line of the examined families is reached by a row here, so each has a packet that was built', () => {
    const reached = new Set(CASES.map((c) => built(c).packet.read.code));
    expect([...reached].sort()).toEqual([...Object.keys(CODES[TF1_FAMILY]), ...Object.keys(CODES[DV1_FAMILY])].sort());
  });

  it('a plan with no next check: the date is marked not known, once, and the model is expected to say so', () => {
    const p = packetFor('T1', { plan: PLAN_NO_CHECK });
    expect(p.plan).toEqual({ followed: { date: '2026-12-02', text: 'Wed Dec 2' }, nextCheck: { notKnown: 'plan_has_no_next_check' } });
    expect(notKnownOf(p)).toEqual(['plan.nextCheck']);
    expect(notKnownOf(packetFor('T2', { plan: PLAN_NO_CHECK }))).toEqual(['levels.target', 'plan.nextCheck']);
    expect(notKnownOf(packetFor('T9', { plan: PLAN_NO_CHECK }))).toEqual(['levels', 'plan.nextCheck']);
  });
});

describe('the packet says what the read says, and never another number', () => {
  it.each(CASES)('$label: answer, code, reason and line are the read\'s own; a number the line holds is the packet\'s number', ({ name, covered }) => {
    const input = inputFor(name, { covered });
    const said = readOf({ family: input.family, symbol: SYMBOL, door: { state: 'computed', night: NIGHT, row: input.row }, cover: input.cover });
    const p = packetOf(input).packet;
    expect([p.read.answer, p.read.code, p.read.reason]).toEqual([said.answer, said.code, said.reason]);
    // code's line, with the sector's name alone replaced: the read's own line names it once
    const sector = said.facts.sector?.text ?? null;
    if (sector !== null) expect(said.line.split(sector)).toHaveLength(2);
    expect(p.read.line).toBe(sector === null ? said.line : said.line.split(sector).join(ITS_SECTOR));
    // where the line writes a reading this packet holds too, both write the same text
    for (const [key, fact] of Object.entries(said.facts)) if (Object.hasOwn(p.readings, key)) expect(p.readings[key].text, key).toBe(fact.text);
    if (said.facts.stop) expect(p.levels.stop).toBe(said.facts.stop.text);
    if (said.facts.target) expect(p.levels.target).toBe(said.facts.target.text);
    // the checks are the row's own stored results, by id
    expect(p.read.checks).toEqual(said.checks.map(({ id, holds }) => ({ id, holds })));
  });

  it('the table of lines is the read\'s own: every code it registers for an examined family, with that line\'s answer', () => {
    for (const family of [TF1_FAMILY, DV1_FAMILY]) for (const code of Object.keys(CODES[family])) expect(typeof READ_LINES[code], code).toBe('string');
    for (const c of CASES) { const p = built(c).packet; expect(CODES[p.family][p.read.code]).toMatchObject({ answer: p.read.answer, reason: p.read.reason }); }
  });

  it('a reading\'s name under `readings` is the lines file\'s own placeholder name, and its format is the lines file\'s', () => {
    for (const family of [TF1_FAMILY, DV1_FAMILY]) for (const [key, spec] of Object.entries(READINGS[family])) expect(PLACEHOLDER_FORMATS[key], key).toBe(spec.format);
  });
});

// ── 2. a closed list ────────────────────────────────────────────────────────

const DAY_TEXT = /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const FORMATS = { price: /^\$\d{1,3}(?:,\d{3})*\.\d{2}$/, times: /^\d+\.\d$/, percent: /^(?:[+-]\d+\.\d{2}%|0\.00%)$/, size: /^\d+\.\d{1,2}$/ };
const oneOf = (...list) => (v) => list.includes(v);
const matching = (pattern) => (v) => typeof v === 'string' && pattern.test(v);
const isBoolean = (v) => typeof v === 'boolean';
/** Every path a packet of a family may hold, written by hand, each with what its leaf must be. `*` stands for one place in a list. */
function pathsOf(family) {
  const paths = {
    packet: oneOf('archetype-sentence-packet/2'),
    family: oneOf(family),
    'night.date': matching(ISO),
    'night.text': matching(DAY_TEXT),
    'read.answer': oneOf('found', 'waiting', 'nothing_yet'),
    'read.code': oneOf(...Object.keys(CODES[family])),
    'read.reason': oneOf(...Object.values(CODES[family]).map((c) => c.reason)),
    'read.line': (v) => typeof v === 'string' && v.length > 0,
    'read.checks.*.id': oneOf(...CHECK_IDS[family]),
    'read.checks.*.holds': isBoolean,
    levels: (v) => v === null,
    'levels.notKnown': oneOf('no_levels_rule_for_breakout', 'no_levels'),
    'levels.stop': matching(FORMATS.price),
    'levels.target': matching(FORMATS.price),
    'levels.target.notKnown': oneOf('prior_high_not_above_close'),
    'levels.stopSize': matching(FORMATS.size),
    'levels.targetSize': matching(FORMATS.size),
    'levels.targetOverStop': matching(FORMATS.times),
    'levels.targetCloser': isBoolean,
    'plan.followed.date': matching(ISO),
    'plan.followed.text': matching(DAY_TEXT),
    'plan.nextCheck.date': matching(ISO),
    'plan.nextCheck.text': matching(DAY_TEXT),
    'plan.nextCheck.sessions': (v) => Number.isSafeInteger(v) && v >= 1,
    'plan.nextCheck.notKnown': oneOf('plan_has_no_next_check'),
  };
  for (const [key, spec] of Object.entries(READINGS[family])) {
    paths[`readings.${key}.name`] = oneOf(spec.name);
    paths[`readings.${key}.text`] = matching(FORMATS[spec.format]);
  }
  for (const key of CLOSE_AGAINST[family]) {
    paths[`closeAgainst.${key}.side`] = oneOf('above', 'under', 'at');
    paths[`closeAgainst.${key}.percent`] = matching(FORMATS.size);
  }
  if (family === DV1_FAMILY) paths['cover.sectorCovered'] = isBoolean;
  return paths;
}
/** Every leaf of a packet with its path: a list's places are written `*`. */
function leavesOf(v, path = '') {
  if (Array.isArray(v)) return v.flatMap((x) => leavesOf(x, `${path}.*`));
  if (v !== null && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => leavesOf(x, path === '' ? k : `${path}.${k}`));
  return [[path, v]];
}

describe('2. a closed list: every path of a packet is written here, and every leaf is of its kind', () => {
  const everyPacket = [...CASES.map((c) => [c.label, built(c).packet]), ...CASES.map((c) => [`${c.label}, no next check`, built(c, { plan: PLAN_NO_CHECK }).packet])];

  it.each(everyPacket)('%s', (_label, p) => {
    const paths = pathsOf(p.family);
    for (const [path, value] of leavesOf(p)) {
      expect(Object.hasOwn(paths, path), `${path} is on no list`).toBe(true);
      expect(paths[path](value), `${path} holds ${JSON.stringify(value)}`).toBe(true);
    }
    expect(Object.keys(p)).toEqual(['packet', 'family', 'night', 'read', 'readings', 'closeAgainst', 'levels', ...(Object.hasOwn(p, 'cover') ? ['cover'] : []), 'plan']);
    expect(Object.keys(p.read)).toEqual(['answer', 'code', 'reason', 'line', 'checks']);
    expect(Object.keys(p.readings)).toEqual(Object.keys(READINGS[p.family]));
    expect(Object.keys(p.plan)).toEqual(['followed', 'nextCheck']);
    expect(Object.keys(p.plan.followed)).toEqual(['date', 'text']);
  });

  it('the walk over a packet finds a path that is not on the list (planted)', () => {
    const paths = pathsOf(TF1_FAMILY);
    const planted = { ...packetFor('T1'), plan: { ...packetFor('T1').plan, health: 'holding' } };
    expect(leavesOf(planted).filter(([path]) => !Object.hasOwn(paths, path)).map(([path]) => path)).toEqual(['plan.health']);
    const wrongKind = { ...packetFor('T1'), levels: { ...packetFor('T1').levels, stopSize: '3.64%' } };
    expect(leavesOf(wrongKind).filter(([path, v]) => !paths[path](v)).map(([path]) => path)).toEqual(['levels.stopSize']);
  });

  it('what the lists hold, written by hand: the paths that may be marked not known, their whys, the sides, the answers', () => {
    expect(NOT_KNOWN_PATHS).toEqual({ levels: 'levels', target: 'levels.target', nextCheck: 'plan.nextCheck' });
    expect(WHY).toEqual({ noLevelsRule: 'no_levels_rule_for_breakout', noLevels: 'no_levels', noTarget: 'prior_high_not_above_close', noNextCheck: 'plan_has_no_next_check' });
    expect(SIDES).toEqual({ above: 'above', under: 'under', at: 'at' });
    expect(SENTENCE_ANSWERS).toEqual(['found', 'waiting', 'nothing_yet']);
    expect([INPUT_KEYS, PLAN_KEYS, COVER_KEYS]).toEqual([['family', 'row', 'cover', 'plan'], ['followedDay', 'nextCheckDate'], ['funds', 'unknown']]);
  });

  it('a mark of "not known" stands at one level only, and only where the list allows it', () => {
    for (const [, p] of everyPacket) {
      const marked = leavesOf(p).filter(([path]) => path.endsWith('.notKnown')).map(([path]) => path.slice(0, -'.notKnown'.length));
      expect(marked).toEqual(notKnownOf(p));
      for (const path of marked) expect(Object.values(NOT_KNOWN_PATHS)).toContain(path);
    }
  });

  it('the Diversifier\'s cover stands only where the read itself made the join: on a setup night', () => {
    const withCover = CASES.filter((c) => Object.hasOwn(built(c).packet, 'cover')).map((c) => `${c.label}: ${built(c).packet.cover.sectorCovered}`);
    expect(withCover).toEqual(['D1: false', 'D1 (its sector covered): true', 'D2: false', 'D2 (its sector covered): true', 'D8: false', 'D8 (its sector covered): true']);
  });
});

// ── 3. planted values ───────────────────────────────────────────────────────

describe('3. planted values: what is kept out of the packet stays out', () => {
  const MARK = 'ZQMARK';
  /** A row whose every kept-out field holds a marked value. What the read takes to make its answer is left as it is. */
  function plantedOf(row) {
    const p = structuredClone(row);
    Object.assign(p, {
      why: `${MARK}_why`, whyBy: { [`${MARK}_by`]: `${MARK}_by_value` }, whyDetail: `${MARK}_detail`, missing: [`${MARK}_missing`], reserved: { note: `${MARK}_reserved` },
      facts: { swingRank: 0.987654321, liquidityTier: `${MARK}_tier`, unusualMove: `${MARK}_unusual` }, computedAt: `${MARK}_computed_at`, companyName: `${MARK} Holdings Inc.`,
    });
    p.readings['facts/swing_rank'] = { value: 0.987654321 };
    p.readings['facts/liquidity_tier'] = { value: 987654321 };
    p.readings['facts/dollar_volume20'] = { value: 987654321.12 };
    p.readings[`${MARK}/research_text`] = { value: 987654.321 };
    p.entry.source = `${MARK}_source`;
    p.entry.evidence.note = `${MARK}_evidence`;
    for (const c of p.entry.checks) { c.lhs = 987654.321; c.rhs = 123456.789; c.note = `${MARK}_check`; }
    return p;
  }
  // a price is written with a comma at its thousands ("$987,654.32"), so the commas are taken out before a mark is looked for
  const kept = (text) => [MARK, '987654', '123456'].filter((m) => text.replaceAll(',', '').includes(m));

  it.each(CASES)('$label: the packet from the planted row is the packet from the clean row, letter for letter', ({ name, covered }) => {
    const clean = inputFor(name, { covered });
    const cover = clean.cover === null ? null : { funds: [...clean.cover.funds, `${MARK}_fund`], unknown: [] };
    const planted = packetOf({ ...clean, row: plantedOf(clean.row), cover });
    expect(planted.ok).toBe(true);
    expect(JSON.stringify(planted.packet)).toBe(JSON.stringify(packetOf(clean).packet));
    expect(kept(JSON.stringify(planted.packet))).toEqual([]);
  });

  it('the planting is real: every mark is on the planted row, and a mark put where the packet reads is found', () => {
    const row = plantedOf(MADE_UP_ROWS.T1);
    expect(kept(JSON.stringify(row))).toEqual([MARK, '987654', '123456']);
    // positive control: a reading the packet does take, changed, changes the packet, and the mark is found in it
    row.readings['tf1/sma50'] = { value: 987654.32 };
    const marked = packetOf({ ...inputFor('T1'), row }).packet;
    expect(marked.readings.sma50.text).toBe('$987,654.32');
    expect(kept(JSON.stringify(marked))).toEqual(['987654']);
  });

  it.each(CASES)('$label: no stock, no sector, no fund and no label of the read is named', ({ name, covered }) => {
    const input = inputFor(name, { covered });
    const said = readOf({ family: input.family, symbol: SYMBOL, door: { state: 'computed', night: NIGHT, row: input.row }, cover: input.cover });
    const text = JSON.stringify(packetOf(input).packet);
    // the row's own names for its stock, its sector and its sector's fund, read off the row and never written here
    const names = [SYMBOL, input.row.id, input.row.sectorId, input.row.sectorFund, said.facts.sector?.text, ...said.labels, said.word].filter((n) => typeof n === 'string' && n.length > 0);
    expect(names.length).toBeGreaterThanOrEqual(5);
    // code's line opens with the answer's own word on some lines ("Waiting."): that word is the line's, and is no label
    const held = names.filter((n) => text.includes(n) && !(n === said.word && said.line.startsWith(n)));
    expect(held).toEqual([]);
  });

  it('the sector\'s own name is on the read\'s line and not in the packet (the control for the row above)', () => {
    const input = inputFor('D1');
    const said = readOf({ family: input.family, symbol: SYMBOL, door: { state: 'computed', night: NIGHT, row: input.row }, cover: input.cover });
    expect(said.line).toContain(said.facts.sector.text);
    expect(JSON.stringify(packetOf(input).packet)).not.toContain(said.facts.sector.text);
  });
});

// ── 4. no sheet ─────────────────────────────────────────────────────────────

describe('4. no sheet value can reach the builder', () => {
  const sheet = { night: NIGHT, plan: { health: { state: 'holding' }, followed: { close: 40.5 }, report: { nextDate: '2027-01-28' }, check: { owed: true } }, stock: { moves: {} } };

  it.each(['sheet', 'factSheet', 'facts', 'health', 'moves', 'checkOwed', 'nextReport', 'symbol', 'research', 'archetype'])('a key the builder does not know is refused: %s', (key) => {
    expect(packetOf({ ...inputFor('T1'), [key]: sheet })).toEqual({ ok: false, refused: 'input_not_understood' });
  });
  it.each(['health', 'followedClose', 'nextReportDate', 'checkOwed', 'moves', 'what', 'story', 'sheet'])('a key of the plan that is not one of its two dates is refused: %s', (key) => {
    expect(packetOf({ ...inputFor('T1'), plan: { ...PLAN, [key]: 'holding' } })).toEqual({ ok: false, refused: 'input_not_understood' });
  });
  it('a key of the cover that is not one of its two lists is refused', () => {
    expect(packetOf({ ...inputFor('D1'), cover: { ...NOTHING_COVERED, sheet } })).toEqual({ ok: false, refused: 'input_not_understood' });
  });
  it('the control: without the foreign key, the same values build', () => {
    expect(packetOf({ ...inputFor('T1') }).ok).toBe(true);
    expect(packetOf({ ...inputFor('T1'), plan: { ...PLAN } }).ok).toBe(true);
    expect(packetOf({ ...inputFor('D1'), cover: { ...NOTHING_COVERED } }).ok).toBe(true);
  });
  it('no packet holds the plan\'s health, a move from the sheet, the next report date, the followed day\'s close or an owed check', () => {
    const banned = /health|moves|report|\bowed\b|checkOwed|followed\.close|marketFund|sinceFollowed/i;
    for (const c of CASES) for (const [path] of leavesOf(built(c).packet)) expect(banned.test(path), path).toBe(false);
    expect(['plan.health', 'stock.moves.sinceFollowed', 'plan.report.nextDate', 'plan.check.owed', 'plan.followed.close', 'moves.marketFund'].map((p) => banned.test(p))).toEqual([true, true, true, true, true, true]);
    // and the two moves a Diversifier's packet does hold are the scan row's own, of 20 sessions
    expect(leavesOf(packetFor('D1')).map(([path]) => path).filter((p) => /move/.test(p))).toEqual(['readings.stock_move_20.name', 'readings.stock_move_20.text', 'readings.sector_move_20.name', 'readings.sector_move_20.text']);
  });
});

// ── 5. why no packet is built ───────────────────────────────────────────────

describe('5. why no packet is built: a closed list, and no packet means no call', () => {
  it('the list, written by hand', () => {
    expect(REFUSALS).toEqual({
      notExamined: 'family_not_examined', input: 'input_not_understood', noSentence: 'answer_takes_no_sentence', read: 'read_not_listed',
      reading: 'reading_not_on_the_row', nextCheck: 'next_check_not_after_the_night',
    });
  });
  it.each(Object.keys(NOT_JUDGED_ROWS))('a row the read does not judge takes no sentence: %s', (name) => {
    const row = NOT_JUDGED_ROWS[name];
    const family = name.startsWith('dv') ? DV1_FAMILY : TF1_FAMILY;
    expect(packetOf({ family, row, cover: family === DV1_FAMILY ? NOTHING_COVERED : null, plan: PLAN })).toEqual({ ok: false, refused: 'answer_takes_no_sentence' });
  });
  it('a Diversifier\'s setup whose cover could not be read is not judged by the read, so it takes no sentence', () => {
    expect(packetOf({ ...inputFor('D1'), cover: COVER_NOT_READ })).toEqual({ ok: false, refused: 'answer_takes_no_sentence' });
    // on a night with no setup the read makes no join, and the packet holds no cover either way
    const waiting = packetOf({ ...inputFor('D4'), cover: COVER_NOT_READ });
    expect(waiting.ok).toBe(true);
    expect(Object.hasOwn(waiting.packet, 'cover')).toBe(false);
  });
  it('a row that is not the night\'s, the stock\'s or the family\'s own is not read, so it takes no sentence', () => {
    expect(packetOf({ ...inputFor('T1'), row: { ...MADE_UP_ROWS.T1, id: `${NIGHT}_OTHER_tf1` } })).toEqual({ ok: false, refused: 'answer_takes_no_sentence' });
    expect(packetOf({ ...inputFor('T1'), family: DV1_FAMILY, cover: NOTHING_COVERED })).toEqual({ ok: false, refused: 'answer_takes_no_sentence' });
  });
  it.each([
    ['nothing at all', undefined],
    ['a list', []],
    ['no row', { family: TF1_FAMILY, plan: PLAN }],
    ['a row with no symbol', { ...inputFor('T1'), row: { ...MADE_UP_ROWS.T1, symbol: '' } }],
    ['a row with no night', { ...inputFor('T1'), row: { ...MADE_UP_ROWS.T1, session: null } }],
    ['a night that is no day', { ...inputFor('T1'), row: { ...MADE_UP_ROWS.T1, session: '2026-02-30' } }],
    ['no plan', { ...inputFor('T1'), plan: undefined }],
    ['a followed day that is no day', { ...inputFor('T1'), plan: { followedDay: 'Dec 2', nextCheckDate: null } }],
    ['a next check that is no day', { ...inputFor('T1'), plan: { followedDay: '2026-12-02', nextCheckDate: '2027-13-05' } }],
    ['a Trend Follower\'s row with a cover', { ...inputFor('T1'), cover: NOTHING_COVERED }],
    ['a Diversifier\'s row with no cover', { ...inputFor('D1'), cover: null }],
    ['a cover whose funds are no list', { ...inputFor('D1'), cover: { funds: 'all' } }],
    ['a cover whose funds hold no text', { ...inputFor('D1'), cover: { funds: [7] } }],
  ])('%s is not understood', (_what, input) => {
    expect(packetOf(input)).toEqual({ ok: false, refused: 'input_not_understood' });
  });
  it.each([NIGHT, '2026-12-18', '2026-01-05'])('a next check on the night or before it is refused, never handed on: %s', (nextCheckDate) => {
    expect(packetOf(inputFor('T1', { plan: { followedDay: '2026-12-02', nextCheckDate } }))).toEqual({ ok: false, refused: 'next_check_not_after_the_night' });
  });
  it('the day after the night is handed on', () => {
    expect(packetFor('T1', { plan: { followedDay: '2026-12-02', nextCheckDate: '2026-12-22' } }).plan.nextCheck).toEqual({ date: '2026-12-22', text: 'Tue Dec 22', sessions: 1 });
  });
  it.each([
    ['a reading that is not on the row', (row) => { delete row.readings['tf1/low3_min']; }],
    ['a reading the row marks with a why', (row) => { row.readings['tf1/sma50_5ago'] = { value: 91.55, why: 'not_enough_history' }; }],
    ['a price at zero', (row) => { row.readings['tf1/extension_guard'] = { value: 0 }; }],
    ['a volume that says more than its own check allows', (row) => { row.readings['tf1/volume'] = { value: 9_000_000 }; }],
  ])('%s: no packet', (_what, damage) => {
    const row = structuredClone(MADE_UP_ROWS.T4);
    damage(row);
    expect(packetOf({ ...inputFor('T4'), row })).toEqual({ ok: false, refused: 'reading_not_on_the_row' });
  });
  it.each([
    ['its symbol and its night alone', TF1_FAMILY, () => ({ symbol: SYMBOL, session: NIGHT }), 'answer_takes_no_sentence'],
    ['no id', TF1_FAMILY, (row) => { delete row.id; return row; }, 'answer_takes_no_sentence'],
    ['no readings', TF1_FAMILY, (row) => { delete row.readings; return row; }, 'answer_takes_no_sentence'],
    ['readings that are nothing', TF1_FAMILY, (row) => { row.readings = null; return row; }, 'answer_takes_no_sentence'],
    ['no levels on a setup', TF1_FAMILY, (row) => { delete row.levels; return row; }, 'answer_takes_no_sentence'],
    ['levels that are a text', TF1_FAMILY, (row) => { row.levels = 'x'; return row; }, 'answer_takes_no_sentence'],
    ['no stored entry', TF1_FAMILY, (row) => { delete row.entry; return row; }, 'read_not_listed'],
    ['checks that are no list', TF1_FAMILY, (row) => { row.entry.checks = 'x'; return row; }, 'read_not_listed'],
    ['a Diversifier\'s row with no sector fund', DV1_FAMILY, (row) => { delete row.sectorFund; return row; }, 'answer_takes_no_sentence'],
    ['a Diversifier\'s row with no stored entry', DV1_FAMILY, (row) => { delete row.entry; return row; }, 'read_not_listed'],
  ])('a damaged row never throws, and gets no packet: %s', (_what, family, damage, refused) => {
    const name = family === TF1_FAMILY ? 'T1' : 'D1';
    expect(packetOf({ ...inputFor(name), row: damage(structuredClone(MADE_UP_ROWS[name])) })).toEqual({ ok: false, refused });
  });
  it('a Diversifier\'s move that is not a number: no packet', () => {
    const row = structuredClone(MADE_UP_ROWS.D4);
    row.readings['dv1/fund_move20'] = { value: null };
    expect(packetOf({ ...inputFor('D4'), row })).toEqual({ ok: false, refused: 'reading_not_on_the_row' });
  });
  it.each([
    ['one check more', (row) => { row.entry.checks.push({ id: 'a_new_check', result: true }); }],
    ['one check fewer', (row) => { row.entry.checks = row.entry.checks.filter((c) => c.id !== 'slow_falling'); }],
    ['a check under another name', (row) => { row.entry.checks.find((c) => c.id === 'slow_falling').id = 'slow_falling_v2'; }],
  ])('a row whose stored checks are not the listed ones (%s): no packet', (_what, damage) => {
    const row = structuredClone(MADE_UP_ROWS.T8);
    damage(row);
    expect(packetOf({ ...inputFor('T8'), row })).toEqual({ ok: false, refused: 'read_not_listed' });
  });
});

// ── 6. the gaps, the levels, the count of sessions ──────────────────────────

describe('6. the gaps, the levels and the count of sessions', () => {
  it('where the close stands against each reading, by hand: how far is a percent OF THE READING', () => {
    // the pullback: 100.40 against 97.55, 93.05, 108.40 and 103.6628
    expect(packetFor('T1').closeAgainst).toEqual({ sma20: { side: 'above', percent: '2.9' }, sma50: { side: 'above', percent: '7.9' }, high20: { side: 'under', percent: '7.4' }, extension_limit: { side: 'under', percent: '3.1' } });
    // its target is its 20-session high: one gap, 7.4 percent of the high here and 8.0 percent of the close among the levels
    expect([packetFor('T1').readings.high20.text, packetFor('T1').levels.target, packetFor('T1').levels.targetSize]).toEqual(['$108.40', '$108.40', '8.0']);
    // above the limit: 106.00 against 104.30
    expect(packetFor('T6').closeAgainst.extension_limit).toEqual({ side: 'above', percent: '1.6' });
    // flat: exactly at both averages
    expect(packetFor('T7').closeAgainst).toMatchObject({ sma20: { side: 'at', percent: '0.0' }, sma50: { side: 'at', percent: '0.0' } });
    // under the average by a tenth of a percent: 94.90 against 95.00
    expect(packetFor('D4').closeAgainst.sma50).toEqual({ side: 'under', percent: '0.1' });
    expect(Object.keys(packetFor('D1').closeAgainst)).toEqual(['sma50', 'high20']);
  });
  it('a gap that reads 0.0 at one decimal is written with two; one that two decimals cannot say is left out, and nothing else changes', () => {
    const near = (value) => { const row = structuredClone(MADE_UP_ROWS.T4); row.readings['tf1/sma20'] = { value }; return packetOf({ ...inputFor('T4'), row }).packet; };
    // the plan thread's own example (28 Dec 2026): 100.40 against 97.60 is 2.9 percent of the average, and 2.8 of the close
    expect(near(97.6).closeAgainst.sma20).toEqual({ side: 'above', percent: '2.9' });
    // 100.40 against 100.37: 0.0299 percent
    expect(near(100.37).closeAgainst.sma20).toEqual({ side: 'above', percent: '0.03' });
    // 100.40 against 100.4004: both read $100.40, and the gap is too small to say
    const tiny = near(100.4004);
    expect(tiny.readings.sma20.text).toBe('$100.40');
    expect(Object.keys(tiny.closeAgainst)).toEqual(['sma50', 'high20', 'extension_limit']);
    // decimals that a subtraction in floating point leaves untidy: 4.77 against 2.2 is 116.8 percent of the average
    const row = structuredClone(MADE_UP_ROWS.T4);
    Object.assign(row.readings, { 'tf1/close': { value: 4.77 }, 'tf1/sma20': { value: 2.2 } });
    expect(packetOf({ ...inputFor('T4'), row }).packet.closeAgainst.sma20).toEqual({ side: 'above', percent: '116.8' });
  });
  it('NO GAP UNDER A READING REACHES 100 PERCENT, on any packet the made-up rows can build: a price above zero is never the whole of a reading under it', () => {
    const under = CASES.flatMap((c) => Object.entries(built(c).packet.closeAgainst).filter(([, gap]) => gap.side === 'under').map(([key, gap]) => ({ of: `${c.label} ${key}`, percent: Number(gap.percent) })));
    // 20 on the Trend Follower's rows and 18 on the Diversifier's, counted by hand
    expect(under).toHaveLength(38);
    expect(under.filter(({ percent }) => !(percent > 0 && percent < 100))).toEqual([]);
    // the two rows whose close is far under a reading: a percent of the close wrote these three 333.0, 696.8 and 107.7
    const [t9, d8] = [packetFor('T9').closeAgainst, packetFor('D8').closeAgainst];
    expect([t9.high20, t9.extension_limit, d8.high20]).toEqual([{ side: 'under', percent: '76.9' }, { side: 'under', percent: '87.5' }, { side: 'under', percent: '51.9' }]);
  });
  it('the levels: each size is the row\'s own stored distance over its own close, and a target that is not known takes its sizes with it', () => {
    expect(packetFor('T1').levels).toEqual({ stop: '$96.75', target: '$108.40', stopSize: '3.6', targetSize: '8.0', targetOverStop: '2.1', targetCloser: false });
    expect(packetFor('T2').levels).toEqual({ stop: '$96.76', target: { notKnown: 'prior_high_not_above_close' }, stopSize: '5.1' });
    expect(packetFor('T3').levels).toEqual({ notKnown: 'no_levels_rule_for_breakout' });
    expect(packetFor('T9').levels).toEqual({ notKnown: 'no_levels' });
    expect(packetFor('D8').levels).toEqual({ notKnown: 'no_levels' });
    expect(packetFor('T4').levels).toBeNull();
    // covered: the read shows no levels, though the row holds them
    expect(packetFor('D1', { covered: true }).levels).toBeNull();
    expect(MADE_UP_ROWS.D1.levels).not.toBeNull();
  });
  it('a target closer than the stop is said so, by the row\'s own stored ratio', () => {
    const row = structuredClone(MADE_UP_ROWS.T1);
    Object.assign(row.levels, { reward: 2, ratio: 2 / row.levels.risk });
    expect(packetOf({ ...inputFor('T1'), row }).packet.levels).toMatchObject({ targetSize: '2.0', targetOverStop: '0.5', targetCloser: true });
  });
  it.each([
    ['2026-12-22', 1], ['2026-12-23', 2], ['2026-12-24', 3], ['2026-12-28', 4], ['2026-12-31', 7], ['2027-01-04', 8], ['2027-01-05', 9],
  ])('the sessions from the night to a check on %s: %i', (nextCheckDate, sessions) => {
    expect(packetFor('T1', { plan: { followedDay: '2026-12-02', nextCheckDate } }).plan.nextCheck.sessions).toBe(sessions);
  });
  it.each([
    ['a holiday', '2026-12-25'], ['a Saturday', '2026-12-26'], ['a Sunday', '2026-12-27'], ['New Year\'s Day', '2027-01-01'], ['a year the calendar of record does not hold', '2040-01-04'],
  ])('a check on %s is handed with its date and no count', (_what, nextCheckDate) => {
    const check = packetFor('T1', { plan: { followedDay: '2026-12-02', nextCheckDate } }).plan.nextCheck;
    expect(Object.keys(check)).toEqual(['date', 'text']);
    expect(check.date).toBe(nextCheckDate);
  });
  it('a plan followed after the night is handed as it is: the builder decides nothing about it', () => {
    expect(packetFor('T1', { plan: { followedDay: '2026-12-22', nextCheckDate: null } }).plan.followed).toEqual({ date: '2026-12-22', text: 'Tue Dec 22' });
  });
});
