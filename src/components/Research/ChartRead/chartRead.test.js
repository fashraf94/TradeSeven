// src/components/Research/ChartRead/chartRead.test.js
//
// The Chart view's read — THE WORDING, THE SHEET AND WHAT CHANGED (build prompt §5, §6, §8; spec
// docs/specs/CHART_READ_SPEC_V1.md). Every state from a record made by the store's own evaluator (the
// fixtures go through the route's record fixture and its projection), the not-in-an-uptrend lead for each
// combination of failed checks and for a downtrend, every printed number equal to the record's to the cent,
// the change table row by row with every unlisted pair showing nothing, and the honesty sweep over every output.

import { describe, it, expect, beforeAll } from 'vitest';
import { STATE_ROWS, bodyFor, previousFor } from './__fixtures__/chartReadRecords.js';
import { readLineOf, readStateOf, checksOf, changeOf, uptrendRows, todayLineOf, todayTopLineOf, topLineText, backLineOf, CHANGE_TABLE, READ_STATES, CHECK_STATES } from './chartRead.js';
import { CHART_READ_COPY as C, RULE_SET_COPY, REFUSAL_WORDS, REFUSAL_FALLBACK } from './chartReadCopy.js';
import { ADAPTER_REFUSALS } from '../../../../api/_utils/setupEvaluator/dailyBarsAdapter.js';
import { formatVolume } from './format.js';

const SESSION = '2026-11-17'; // a Tuesday
const PREV_SESSION = '2026-11-16'; // the Monday before
const W = RULE_SET_COPY['tf-setup-v1'];
const B = {};
beforeAll(async () => {
  for (const s of Object.keys(STATE_ROWS)) B[s] = await bodyFor(s, { session: SESSION });
});
const clone = (x) => structuredClone(x);
// An INDEPENDENT cent rounding (half up on the decimal string, through an exponent shift — never toFixed on the double).
const cents = (v) => `$${(Math.round(Number(`${String(v)}e2`)) / 100).toFixed(2)}`;
const text = (l) => `${l.lead ?? ''}${l.rest}`;

describe('the eight states of §5, each from an evaluator-made record', () => {
  it('valid · Pullback and Resume: the lead, its 20-day to the cent, the second line, the date', () => {
    const l = readLineOf(B.VALID_PULLBACK);
    expect(l.state).toBe('valid_pullback');
    expect(l.eyebrow).toBe('Setup check · daily · unadjusted'); // R7-3: "unadjusted" moved here from the plot
    expect(l.asOf).toBe('as of Tue Nov 17 close');
    expect(text(l)).toBe(`Pullback and Resume · present — touched its 20-day (${cents(B.VALID_PULLBACK.read.facts.SMA_fast)}) and closed back above it.`);
    expect(l.second).toBe('Volume isn’t part of this pattern; participation is unconfirmed.');
    expect([l.glyph, l.hasChecks]).toEqual(['present', true]);
  });
  it('valid · Trend Breakout: the 20-session high to the cent and the volume over its average to one decimal; no second line', () => {
    const { read } = B.VALID_BREAKOUT;
    const l = readLineOf(B.VALID_BREAKOUT);
    expect(l.state).toBe('valid_breakout');
    const x = (Math.round(Number(`${String(read.facts.V / read.facts.V_avg)}e1`)) / 10).toFixed(1);
    expect(text(l)).toBe(`Trend Breakout · present — closed at or above the 20-session high (${cents(read.facts.swingHigh)}) on ${x}× average volume.`);
    expect(x).toBe('2.1');
    expect(l.second).toBeNull();
  });
  it('not in an uptrend: the failed checks only, and the second line that says it is not a downtrend call', () => {
    const l = readLineOf(B.REGIME_A);
    expect(l.state).toBe('regime');
    expect(text(l)).toBe(`Not in an uptrend — closed below its 20-day (${cents(B.REGIME_A.read.facts.SMA_fast)}).`);
    // FX-2 (founder Q-2): the second line names only what failed — here the close alone.
    expect(l.second).toBe('It changes with a close back above the 20-day. This is not a downtrend call.');
    expect(l.glyph).toBe('absent');
  });
  it('in an uptrend, no pattern: the two gaps, each number the record\'s', () => {
    const { read } = B.NO_SETUP;
    const l = readLineOf(B.NO_SETUP);
    expect(l.state).toBe('no_setup');
    expect(text(l)).toBe('In an uptrend; no entry pattern today.');
    expect(l.second).toBe(`A pullback needs a low at or below the 20-day (${cents(read.facts.SMA_fast)}). A breakout needs a close at or above ${cents(read.facts.swingHigh)} on 1.5× average volume.`);
  });
  it('stretched: the satisfied pattern named, the wait line', () => {
    const l = readLineOf(B.EXTENDED);
    expect(l.state).toBe('extended');
    expect(text(l)).toBe('Pullback and Resume pattern present, but stretched — the close is more than 2 ATR above the 20-day.');
    expect(l.second).toBe('The check says wait.');
    expect(l.glyph).toBe('wait');
    const both = clone(B.EXTENDED);
    both.read.patternsSatisfied = ['breakout', 'pullback_resume'];
    expect(readLineOf(both).lead).toBe('Trend Breakout and Pullback and Resume patterns present, but stretched');
  });
  it('unknown: the missing facts in words; no checks, no marks', () => {
    const l = readLineOf(B.UNKNOWN_V);
    expect(l.state).toBe('unknown');
    expect(text(l)).toBe('Not enough to read — the session’s volume is missing.');
    expect([l.hasChecks, l.marks, l.second]).toEqual([false, [], null]);
    const two = clone(B.UNKNOWN_V);
    two.read.missing = ['SMA_slow', 'SMA_slow_5ago'];
    expect(text(readLineOf(two))).toBe('Not enough to read — the 50-day and the 50-day five sessions ago are missing.');
    const hist = clone(B.UNKNOWN_V);
    hist.read.reason = 'insufficient_history';
    expect(text(readLineOf(hist))).toBe('Not enough to read — fewer than 55 completed sessions of history.');
    const low = clone(B.UNKNOWN_V);
    low.read.missing = [];
    low.read.pullbackLows[1].low = null;
    expect(text(readLineOf(low))).toBe('Not enough to read — a low of the last three sessions is missing.');
    expect(checksOf(B.UNKNOWN_V)).toBeNull();
  });
  it('refused: the reason in words; no checks, no marks, no change chip', () => {
    const l = readLineOf({ ...B.SPLIT, previous: { session: PREV_SESSION, verdict: 'valid', reason: null, pattern: 'pullback_resume', regime: 'uptrend', patternsSatisfied: ['pullback_resume'], checks: [] } });
    expect(l.state).toBe('refused');
    // FX-3 (founder Q-3): no "today" — the refused lead can sit beside an earlier date.
    expect(text(l)).toBe('No read for this stock — a split or dividend inside the window.');
    expect([l.hasChecks, l.marks, l.change, l.glyph]).toEqual([false, [], null, 'none']);
    const odd = clone(B.SPLIT);
    odd.read.reason = 'a_reason_from_tomorrow';
    expect(text(readLineOf(odd))).toBe(`No read for this stock — ${REFUSAL_FALLBACK}.`);
    expect(checksOf(B.SPLIT)).toBeNull();
  });
  it('no record: one line, no date, no checks', () => {
    const body = { answer: 'absent', symbol: 'ABC', servedAt: 1, sessionsTried: [SESSION, PREV_SESSION], read: null, previous: null };
    const l = readLineOf(body);
    expect(l).toMatchObject({ state: 'absent', asOf: null, lead: null, rest: 'Measured after each close; no read yet for this stock.', hasChecks: false, marks: [] });
    expect(checksOf(body)).toBeNull();
  });
  it('the refusal words cover the adapter\'s closed list exactly, so a reason never renders raw', () => {
    expect(Object.keys(REFUSAL_WORDS).sort()).toEqual([...ADAPTER_REFUSALS].sort());
  });
  it('READ_STATES and CHECK_STATES are closed lists; every fixture lands in one, none merges two', () => {
    const seen = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, readStateOf(b)]));
    expect(seen).toEqual({
      VALID_PULLBACK: 'valid_pullback', VALID_BREAKOUT: 'valid_breakout', NO_SETUP: 'no_setup', EXTENDED: 'extended', UNKNOWN_V: 'unknown',
      NO_ADJUSTMENT: 'valid_pullback', SPLIT: 'refused', REGIME_A: 'regime', REGIME_B: 'regime', REGIME_C: 'regime', REGIME_AB: 'regime',
      REGIME_AC: 'regime', REGIME_BC: 'regime', REGIME_ABC_FLAT: 'regime', DOWNTREND: 'regime',
      PULLBACK_NO_V: 'valid_pullback', EXTENDED_BREAKOUT: 'extended', LEVELS_ABOVE_ONE: 'valid_pullback', BOTH_PATTERNS: 'valid_breakout',
    });
    for (const s of Object.values(seen)) expect(READ_STATES).toContain(s);
    expect(CHECK_STATES).toEqual(['valid_pullback', 'valid_breakout', 'regime', 'no_setup', 'extended']);
  });
});

describe('RD-7: the not-in-an-uptrend lead names only the checks that failed', () => {
  const sma = (k) => cents(B[k].read.facts.SMA_fast);
  // FX-2 (founder Q-2): the second line is built from the same failed checks, in the checks' order, joined as nouns —
  // one row per combination of the three, and the downtrend (all three, the last sentence dropped).
  const CLOSE = 'a close back above the 20-day';
  const FAST = 'the 20-day back above the 50-day';
  const SLOW = 'the 50-day turning up';
  it.each([
    ['REGIME_A', () => `closed below its 20-day (${sma('REGIME_A')})`, CLOSE],
    ['REGIME_B', () => 'the 20-day is below the 50-day', FAST],
    ['REGIME_C', () => 'the 50-day is falling', SLOW],
    ['REGIME_AB', () => `closed below its 20-day (${sma('REGIME_AB')}), and the 20-day is below the 50-day`, `${CLOSE} and ${FAST}`],
    ['REGIME_AC', () => `closed below its 20-day (${sma('REGIME_AC')}), and the 50-day is falling`, `${CLOSE} and ${SLOW}`],
    ['REGIME_BC', () => 'the 20-day is below the 50-day, and the 50-day is falling', `${FAST} and ${SLOW}`],
    ['REGIME_ABC_FLAT', () => `closed at its 20-day (${sma('REGIME_ABC_FLAT')}), the 20-day is level with the 50-day, and the 50-day is flat over five sessions`, `${CLOSE}, ${FAST} and ${SLOW}`],
    ['DOWNTREND', () => `closed below its 20-day (${sma('DOWNTREND')}), the 20-day is below the 50-day, and the 50-day is falling`, `${CLOSE}, ${FAST} and ${SLOW}`],
  ])('%s', (k, parts, changes) => {
    const l = readLineOf(B[k]);
    expect(text(l)).toBe(`Not in an uptrend — ${parts()}.`);
    // "downtrend" only when the record's regime says so (RD-7); then the second line drops its last sentence.
    const down = B[k].read.regime === 'downtrend';
    expect(down).toBe(k === 'DOWNTREND');
    expect(l.second).toBe(down ? `It changes with ${changes}.` : `It changes with ${changes}. This is not a downtrend call.`);
  });
  it('FX-2: the second line\'s parts follow the uptrend rows\' own results (a row that passes is never named)', () => {
    for (const k of ['REGIME_A', 'REGIME_B', 'REGIME_C', 'REGIME_AB', 'REGIME_AC', 'REGIME_BC', 'REGIME_ABC_FLAT', 'DOWNTREND']) {
      const failed = uptrendRows(B[k].read).map((r) => r.result === false);
      const l = readLineOf(B[k]);
      expect([l.second.includes(CLOSE), l.second.includes(FAST), l.second.includes(SLOW)], k).toEqual(failed);
    }
  });
  it('never says "downtrend" when the record is no_trend, in the line or the checks', () => {
    for (const k of ['REGIME_A', 'REGIME_B', 'REGIME_C', 'REGIME_AB', 'REGIME_AC', 'REGIME_BC', 'REGIME_ABC_FLAT']) {
      expect(B[k].read.regime).toBe('no_trend');
      const l = readLineOf(B[k]);
      const all = [text(l), l.second, ...l.notes, JSON.stringify(checksOf(B[k]))].join(' ');
      expect(all.replace('This is not a downtrend call.', '')).not.toMatch(/downtrend/i);
    }
  });
  it('the uptrend rows: row 1 is the recorded pullback_close; the pairs AND to the recorded chain — or nothing is shown', () => {
    const rows = uptrendRows(B.REGIME_B.read);
    expect(rows.map((r) => r.result)).toEqual([true, false, true]);
    const tampered = clone(B.REGIME_B);
    tampered.read.checks.find((c) => c.id === 'regime_stack').result = true; // disagrees with its own pairs
    expect(uptrendRows(tampered.read)).toBeNull();
    expect(readLineOf(tampered).state).toBe('unshown');
    expect(checksOf(tampered)).toBeNull();
    const swapped = clone(B.REGIME_B);
    swapped.read.checks.find((c) => c.id === 'pullback_close').rhs = 1; // row 1's sides are not the chain's first pair
    expect(uptrendRows(swapped.read)).toBeNull();
  });
});

describe('the date and the footnotes (RD-8 – RD-10, round 6 F)', () => {
  it('RD-9: yesterday\'s record says so in the date (FX-3: "the latest close", true on a Saturday too)', () => {
    const b = clone(B.NO_SETUP);
    b.read.behind = true;
    expect(readLineOf(b).asOf).toBe('As of Tue Nov 17 close (the latest close isn’t in yet)');
  });
  it('RD-8: on a trading day whose own record is not in yet; never on a weekend, never once today\'s is in', () => {
    expect(readLineOf(B.VALID_PULLBACK, { todayEt: '2026-11-18', todayIsSession: true }).notes).toEqual(['Tuesday’s close. Today’s session is read after it ends.']);
    expect(readLineOf(B.VALID_PULLBACK, { todayEt: '2026-11-21', todayIsSession: false }).notes).toEqual([]);
    expect(readLineOf(B.VALID_PULLBACK, { todayEt: SESSION, todayIsSession: true }).notes).toEqual([]);
    expect(readLineOf(B.VALID_PULLBACK).notes).toEqual([]);
  });
  it('FX-3: no RD-8 footnote while the read is behind (its date already says the latest close is not in)', () => {
    const b = clone(B.VALID_PULLBACK);
    b.read.behind = true;
    expect(readLineOf(b, { todayEt: '2026-11-18', todayIsSession: true }).notes).toEqual([]);
    const split = clone(B.NO_ADJUSTMENT);
    split.read.behind = true; // RD-10 is not RD-8: it stays
    expect(readLineOf(split, { todayEt: '2026-11-18', todayIsSession: true }).notes).toEqual(['The split check couldn’t run on this record.']);
  });
  it('RD-10: adjustment data missing → the one footnote', () => {
    expect(readLineOf(B.NO_ADJUSTMENT).notes).toEqual(['The split check couldn’t run on this record.']);
    expect(readLineOf(B.VALID_PULLBACK).notes).toEqual([]);
  });
  it('the Battle chart: the read stays as text, says where its marks are, and drops its second line', () => {
    const l = readLineOf(B.VALID_PULLBACK, { todayEt: '2026-11-18', todayIsSession: true, battle: true });
    expect(l.notes).toEqual(['Daily marks are on 1D and 1W, not on these 30-minute bars.']);
    expect(l.second).toBeNull();
    expect(text(l)).toBe(text(readLineOf(B.VALID_PULLBACK)));
  });
});

describe('MK-2: an unknown rule set draws no marks and shows no checks; a record that cannot be worded is never shown in part', () => {
  it('another setupVersion', () => {
    const b = clone(B.VALID_PULLBACK);
    b.read.ruleSet.setupVersion = 'tf-setup-v2';
    const l = readLineOf(b);
    expect(l).toMatchObject({ state: 'unknown_rule_set', marks: [], hasChecks: false, rest: 'Measured by rule set tf-setup-v2; this app can’t show that rule’s marks yet.' });
    expect(checksOf(b)).toBeNull();
  });
  it('a valid record whose 20-day is null', () => {
    const b = clone(B.VALID_PULLBACK);
    b.read.facts.SMA_fast = null;
    expect(readLineOf(b)).toMatchObject({ state: 'unshown', rest: 'This record can’t be shown.', marks: [], hasChecks: false });
  });
  it('an invalid record with a reason off the list', () => {
    const b = clone(B.NO_SETUP);
    b.read.reason = 'something_else';
    expect(readLineOf(b).state).toBe('unshown');
  });
});

describe('every number printed equals the record\'s, to the cent (RD-6, BUILD_RULES §9)', () => {
  it('the line and the checks print only the record\'s own prices, each from its field', () => {
    for (const k of Object.keys(STATE_ROWS)) {
      const b = B[k];
      const l = readLineOf(b, { todayEt: '2026-11-18', todayIsSession: true });
      const sh = checksOf(b);
      const r = b.read;
      const allowed = new Set();
      const add = (v) => { if (typeof v === 'number' && Number.isFinite(v)) allowed.add(cents(v)); };
      for (const v of Object.values(r.facts || {})) add(v);
      for (const c of r.checks || []) { for (const s of [c.lhs, c.rhs]) (Array.isArray(s) ? s : [s]).forEach(add); }
      const printed = [text(l), l.second ?? '', ...(sh ? sh.groups.flatMap((g) => (g.rows || []).flatMap((x) => x.sides.map((s) => s[0]))) : []), sh?.lead ?? ''].join(' ').match(/\$\d[\d,]*\.\d{2}/g) || [];
      for (const p of printed) expect(allowed.has(p), `${k}: ${p}`).toBe(true);
    }
  });
  it('the 20-day prints the same string in the lead, the checks\' rows and mark 1', () => {
    const b = B.VALID_PULLBACK;
    const sma = cents(b.read.facts.SMA_fast);
    const l = readLineOf(b);
    const sh = checksOf(b);
    expect(text(l)).toContain(sma);
    const rows = sh.groups.flatMap((g) => g.rows || []);
    for (const key of ['closeAboveFast', 'touch', 'pullbackClose']) expect(rows.find((x) => x.key === key).sides[1][0]).toBe(sma);
    expect(rows.find((x) => x.key === 'fastAboveSlow').sides[0][0]).toBe(sma);
    expect(cents(l.marks.find((m) => m.n === 1).value)).toBe(sma);
  });
  it('a half-cent value rounds half up from its decimal, never by the double\'s binary (195.605 → $195.61)', () => {
    const b = clone(B.VALID_PULLBACK);
    // every copy of the 20-day the record carries (they must agree — review L2-10)
    b.read.facts.SMA_fast = 195.605;
    for (const c of b.read.checks) {
      if (c.id === 'pullback_close' || c.id === 'pullback_touch') c.rhs = 195.605;
      if (c.id === 'regime_stack') { c.lhs[1] = 195.605; c.rhs[0] = 195.605; }
    }
    expect(text(readLineOf(b))).toContain('($195.61)');
    expect((195.605).toFixed(2)).toBe('195.60'); // the trap avoided
  });
});

describe('the checks (§6, on the page since CP-1, CR-3, SH-1 – SH-5)', () => {
  it('valid · Pullback and Resume: the groups by purpose, their counts, the other pattern not present in quiet ink', () => {
    const sh = checksOf(B.VALID_PULLBACK, { sector: { percentile: 73, updatedAtMs: Date.parse('2026-11-18T18:44:00Z') } });
    expect(sh.groups.map((g) => [g.key, g.title, g.count, g.sub ?? null])).toEqual([
      ['uptrend', 'The uptrend', '3 of 3', null],
      ['pullback_resume', 'Pullback and Resume', '2 of 2', null],
      ['stretch', 'The stretch guard', null, null],
      ['breakout', 'Trend Breakout', 'not present', 'the other pattern'],
    ]);
    const breakout = sh.groups.find((g) => g.key === 'breakout');
    expect(breakout.rows.map((x) => x.result)).toEqual(['quiet', 'quiet']); // never a failure
    expect(sh.context).toEqual({ title: 'Context, not part of the check', name: 'Sector rank', value: '73 of 100 within its sector · 20 sessions · 0 is weakest · read Wed 1:44 PM ET; may include today’s unfinished session', def: 'A 20-session rank within the sector. Optional context, not part of the rule.' });
    expect(sh.other).toEqual([
      { title: 'The other reading', text: 'A failed bounce in a weakening trend.' },
      { title: 'What separates them', text: 'The next close against that session’s own 20-day. That number doesn’t exist yet; mark 1 is Tue’s.' },
    ]);
    expect(sh.foot).toEqual(['Rule set tf-setup-v1 · built as Trend Follower’s setup check', 'daily · completed sessions · prices unadjusted · as of Tue Nov 17 close', 'Read from the stored record. Nothing is computed here; no message cost.']);
    expect(sh.hint).toBe('tap a check to light its mark'); // PG-5: one hint above the checks; the date is the read's own (the band)
  });
  it('SH-1: each row — its name, both sides with their numbers, its definition, its marks (only those that exist)', () => {
    const sh = checksOf(B.VALID_PULLBACK);
    const rows = Object.fromEntries(sh.groups.flatMap((g) => g.rows || []).map((x) => [x.key, x]));
    const r = B.VALID_PULLBACK.read;
    expect(rows.touch).toEqual({ key: 'touch', name: 'The touch', def: W.rows.touch.def, sides: [[cents(r.checks.find((c) => c.id === 'pullback_touch').lhs), 'lowest of three lows'], [cents(r.facts.SMA_fast), '20-day']], marks: [4, 1], result: 'pass' });
    expect(rows.slowRising.marks).toEqual([2, 3]);
    expect(rows.extension.marks).toEqual([7]);
    expect(rows.volumeFloor.marks).toEqual([]);
    expect(rows.breakoutClose.sides[1][1]).toBe('high · Nov 16');
    const noSlow = clone(B.VALID_PULLBACK);
    noSlow.read.facts.SMA_slow_5ago = null; // mark 3 then does not exist, so no row names it
    expect(checksOf(noSlow).groups[0].rows.find((x) => x.key === 'slowRising').marks).toEqual([2]);
  });
  it('ST-3 (was SH-3): when the uptrend fails the pattern groups are not read — the model says so; no expander any more', () => {
    const sh = checksOf(B.REGIME_A);
    expect(sh.notRead).toBe(true);
    expect(sh.groups.map((g) => g.key)).toEqual(['uptrend', 'pullback_resume', 'stretch', 'breakout']);
    expect(sh.groups[0].count).toBe('2 of 3');
    expect(sh.groups.some((g) => 'collapsed' in g || 'expand' in g)).toBe(false);
    for (const k of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'NO_SETUP', 'EXTENDED']) expect(checksOf(B[k]).notRead, k).toBe(false);
    expect([C.notReadTitle, C.notReadBody]).toEqual(['Entry patterns · not read', 'Entry patterns are read only in an uptrend. Not read is not a fail.']);
  });
  it('valid · Trend Breakout: the pullback group is the other pattern, quiet when not satisfied', () => {
    const sh = checksOf(B.VALID_BREAKOUT);
    expect(sh.groups.map((g) => [g.key, g.count, g.sub ?? null])).toEqual([['uptrend', '3 of 3', null], ['pullback_resume', 'not present', 'the other pattern'], ['stretch', null, null], ['breakout', '2 of 2', null]]);
  });
  it('the sector rank absent, or without its time → "no reading" (never a guess)', () => {
    expect(checksOf(B.NO_SETUP).context.value).toBe('no reading');
    expect(checksOf(B.NO_SETUP, { sector: { percentile: 40, updatedAtMs: null } }).context.value).toBe('no reading');
    expect(checksOf(B.NO_SETUP, { sector: { percentile: null, updatedAtMs: 1 } }).context.value).toBe('no reading');
  });
  it('SH-5: every state that shows its checks has its other reading and what separates them', () => {
    for (const k of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'REGIME_A', 'NO_SETUP', 'EXTENDED', 'DOWNTREND']) {
      const sh = checksOf(B[k]);
      expect(sh.other).toHaveLength(2);
      for (const o of sh.other) expect(o.text.length).toBeGreaterThan(10);
    }
    expect(Object.keys(W.other).sort()).toEqual([...CHECK_STATES, 'regime_downtrend'].sort());
  });
  it('FX-6 (founder Q-6): the two lines kept and the three amended, word for word', () => {
    const lines = (k) => checksOf(B[k]).other.map((o) => o.text);
    // kept as built
    expect(lines('VALID_PULLBACK')).toEqual(['A failed bounce in a weakening trend.', 'The next close against that session’s own 20-day. That number doesn’t exist yet; mark 1 is Tue’s.']);
    expect(lines('EXTENDED')).toEqual(['Strength that keeps going without a pullback.', 'The close coming back within the stretch limit while the pattern still holds. Mark 7 is Tue’s limit; each session has its own.']);
    // amended
    expect(lines('VALID_BREAKOUT')).toEqual(['A breakout that slips back under the high it cleared.', 'The next closes against the high it cleared (mark 5).']);
    expect(lines('NO_SETUP')).toEqual(['A trend that is tiring, not pausing.', 'A low at or below the 20-day with a close back above it, or a close at or above the 20-session high on 1.5× average volume. Marks 1 and 5 are Tue’s; each session has its own.']);
    const regimeSeparates = 'The three uptrend checks: a close above the 20-day, the 20-day above the 50-day, and the 50-day rising. Marks 1 and 2 are Tue’s; mark 3 is the 50-day five sessions earlier.';
    expect(lines('DOWNTREND')).toEqual(['A bottom forming before the trend turns.', regimeSeparates]);
  });
  it('FX-6: the downtrend reading only where the record\'s regime is downtrend; every other not-in-an-uptrend record keeps the dip', () => {
    for (const k of ['REGIME_A', 'REGIME_B', 'REGIME_C', 'REGIME_AB', 'REGIME_AC', 'REGIME_BC', 'REGIME_ABC_FLAT']) {
      expect(B[k].read.regime, k).toBe('no_trend');
      expect(checksOf(B[k]).other[0].text, k).toBe('A dip inside a trend that hasn’t turned.');
    }
    const flipped = clone(B.REGIME_A);
    flipped.read.regime = 'downtrend';
    expect(checksOf(flipped).other[0].text).toBe('A bottom forming before the trend turns.');
  });
});

describe('what changed (CR-6): the fixed table, row by row; every unlisted pair shows nothing', () => {
  const PREV = {};
  beforeAll(async () => {
    for (const [code, state] of Object.entries({ VP: 'VALID_PULLBACK', VB: 'VALID_BREAKOUT', RN: 'REGIME_A', RD: 'DOWNTREND', NS: 'NO_SETUP', EX: 'EXTENDED', UN: 'UNKNOWN_V', RF: 'SPLIT', XB: 'EXTENDED_BREAKOUT' })) {
      PREV[code] = await previousFor(state, { session: PREV_SESSION });
    }
  });
  const CUR = { VP: 'VALID_PULLBACK', VB: 'VALID_BREAKOUT', RN: 'REGIME_A', RD: 'DOWNTREND', NS: 'NO_SETUP', EX: 'EXTENDED', UN: 'UNKNOWN_V', RF: 'SPLIT' };
  // prev → cur: W backWithinLimit · P newPullback · B newBreakout · S stretched · G patternGone · L leftUptrend ·
  // U backInUptrend · - none. FX-1 (founder Q-1): EX → VP is W (the stretched record already held the pullback).
  const MATRIX = {
    //     VP   VB   RN   RD   NS   EX   UN   RF
    VP: ['-', '-', 'L', 'L', 'G', 'S', '-', '-'],
    VB: ['-', '-', 'L', 'L', 'G', 'S', '-', '-'],
    RN: ['P', 'B', '-', '-', 'U', 'U', '-', '-'],
    RD: ['P', 'B', '-', '-', 'U', 'U', '-', '-'],
    NS: ['P', 'B', 'L', 'L', '-', '-', '-', '-'],
    EX: ['W', 'B', 'L', 'L', '-', '-', '-', '-'],
    UN: ['-', '-', '-', '-', '-', '-', '-', '-'],
    RF: ['-', '-', '-', '-', '-', '-', '-', '-'],
  };
  const LINES = { W: 'Since Mon: back within the stretch limit.', P: 'New since Mon: touched the 20-day and closed back above it.', B: 'New since Mon: closed at or above the 20-session high.', S: 'Since Mon: stretched past the limit.', G: 'Since Mon: the entry pattern is gone; still in an uptrend.', L: 'Since Mon: left the uptrend.', U: 'Since Mon: back in an uptrend.', '-': null };
  it('FX-1: after a stretched day that already held today\'s pattern — back within the limit; the New since rows no longer match that pair', () => {
    expect([PREV.EX.verdict, PREV.EX.reason, PREV.EX.patternsSatisfied]).toEqual(['invalid', 'extended', ['pullback_resume']]);
    expect([PREV.XB.verdict, PREV.XB.reason, PREV.XB.patternsSatisfied]).toEqual(['invalid', 'extended', ['breakout']]);
    expect(CHANGE_TABLE[0].key).toBe('backWithinLimit');
    expect(changeOf(B.VALID_PULLBACK.read, PREV.EX)).toBe(LINES.W);
    expect(changeOf(B.VALID_BREAKOUT.read, PREV.XB)).toBe(LINES.W);
    const newRows = CHANGE_TABLE.filter((r) => r.key === 'newPullback' || r.key === 'newBreakout');
    expect(newRows).toHaveLength(2);
    for (const r of newRows) {
      expect(r.when(PREV.EX, B.VALID_PULLBACK.read), r.key).toBe(false);
      expect(r.when(PREV.XB, B.VALID_BREAKOUT.read), r.key).toBe(false);
    }
    // a stretched day that held the OTHER pattern: today's pattern is new
    expect(changeOf(B.VALID_BREAKOUT.read, PREV.EX)).toBe(LINES.B);
    expect(changeOf(B.VALID_PULLBACK.read, PREV.XB)).toBe(LINES.P);
  });
  it('FX-1 (mutant FX1-d): only a STRETCHED previous record — one not in an uptrend that still held the pattern is New since', () => {
    const notUp = { ...PREV.RN, patternsSatisfied: ['pullback_resume'] }; // invalid · regime, the pattern held
    expect([notUp.verdict, notUp.reason]).toEqual(['invalid', 'regime']);
    expect(changeOf(B.VALID_PULLBACK.read, notUp)).toBe(LINES.P);
    expect(CHANGE_TABLE[0].when(notUp, B.VALID_PULLBACK.read)).toBe(false);
  });
  it('the 64 pairs', () => {
    const cols = Object.keys(CUR);
    for (const [p, row] of Object.entries(MATRIX)) {
      row.forEach((want, j) => {
        const cur = B[CUR[cols[j]]];
        expect(changeOf(cur.read, PREV[p]), `${p} → ${cols[j]}`).toBe(LINES[want]);
      });
    }
  });
  it('the order decides an overlap: not valid → valid · pullback beats not an uptrend → uptrend', () => {
    expect(CHANGE_TABLE[1].when(PREV.RN, B.VALID_PULLBACK.read)).toBe(true);
    expect(CHANGE_TABLE[6].when(PREV.RN, B.VALID_PULLBACK.read)).toBe(true);
    expect(changeOf(B.VALID_PULLBACK.read, PREV.RN)).toBe(LINES.P);
    expect(CHANGE_TABLE.map((r) => r.key)).toEqual(['backWithinLimit', 'newPullback', 'newBreakout', 'stretched', 'patternGone', 'leftUptrend', 'backInUptrend']);
  });
  it('no previous record → no chip; the read line carries the chip above the lead', () => {
    expect(changeOf(B.VALID_PULLBACK.read, null)).toBeNull();
    expect(readLineOf(B.VALID_PULLBACK).change).toBeNull();
    expect(readLineOf({ ...B.VALID_PULLBACK, previous: PREV.RN }).change).toBe(LINES.P);
  });
});

describe('the review (docs/audits/20261118_BUILD_CHART_READ.md §4, lens 1): each row failed before its fix', () => {
  it('L1-2: every checks state fails closed when the uptrend rows do not agree with the recorded chain — no checks, no marks', () => {
    for (const k of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'NO_SETUP', 'EXTENDED', 'REGIME_A']) {
      const b = clone(B[k]);
      b.read.checks.find((c) => c.id === 'pullback_close').rhs = 1;
      expect(readLineOf(b), k).toMatchObject({ state: 'unshown', hasChecks: false, marks: [] });
      expect(checksOf(b), k).toBeNull();
    }
  });
  it('L1-8: row 1 must be the chain\'s first pair with the chain\'s own operator', () => {
    const b = clone(B.VALID_PULLBACK);
    b.read.checks.find((c) => c.id === 'pullback_close').op = '>=';
    expect(uptrendRows(b.read)).toBeNull();
  });
  it('L1-3: an UNTESTABLE other pattern is never "not present": its rows show their own results', () => {
    const { read } = B.PULLBACK_NO_V;
    expect([read.verdict, read.pattern, read.patterns.breakout]).toEqual(['valid', 'pullback_resume', 'untestable']);
    const g = checksOf(B.PULLBACK_NO_V).groups.find((x) => x.key === 'breakout');
    expect(g.quiet).toBe(false);
    expect(g.count).not.toBe('not present');
    expect(g.rows.map((r) => r.result)).toEqual(['pass', 'unknown']);
    // a FAILED other pattern still reads "not present" in quiet ink
    expect(checksOf(B.VALID_PULLBACK).groups.find((x) => x.key === 'breakout')).toMatchObject({ quiet: true, count: 'not present' });
  });
  it('L1-8: a valid breakout whose pullback is satisfied too shows the pullback group as it is, not quiet', () => {
    const b = clone(B.VALID_BREAKOUT);
    b.read.patterns.pullback_resume = 'satisfied';
    b.read.patternsSatisfied = ['breakout', 'pullback_resume'];
    const g = checksOf(b).groups.find((x) => x.key === 'pullback_resume');
    expect(g.quiet).toBe(false);
    expect(g.count).not.toBe('not present');
  });
  it('L1-5: "the other pattern" labels the pattern the record did NOT name (a stretched breakout)', () => {
    const { read } = B.EXTENDED_BREAKOUT;
    expect([read.verdict, read.reason, read.patternsSatisfied]).toEqual(['invalid', 'extended', ['breakout']]);
    expect(readLineOf(B.EXTENDED_BREAKOUT).lead).toBe('Trend Breakout pattern present, but stretched');
    const sh = checksOf(B.EXTENDED_BREAKOUT);
    expect(sh.groups.find((x) => x.key === 'pullback_resume').sub).toBe('the other pattern');
    expect(sh.groups.find((x) => x.key === 'breakout').sub ?? null).toBeNull();
    expect(checksOf(B.EXTENDED).groups.find((x) => x.key === 'breakout').sub).toBe('the other pattern');
  });
  it('L1-1 / L1-8: the volume floor row prints the record\'s volume, its floor and its average, each from its own field', () => {
    const r = B.VALID_PULLBACK.read;
    const vol = r.checks.find((c) => c.id === 'breakout_volume');
    const row = checksOf(B.VALID_PULLBACK).groups.find((x) => x.key === 'breakout').rows.find((x) => x.key === 'volumeFloor');
    expect(row.sides).toEqual([[formatVolume(vol.lhs), 'volume'], [formatVolume(vol.rhs), `1.5 × the ${formatVolume(r.facts.V_avg)} average`]]);
    const b = clone(B.VALID_PULLBACK);
    b.read.facts.V_avg = 150_000;
    b.read.checks.find((c) => c.id === 'breakout_volume').rhs = 225_000;
    b.read.checks.find((c) => c.id === 'breakout_volume').lhs = 150_000;
    const r2 = checksOf(b).groups.find((x) => x.key === 'breakout').rows.find((x) => x.key === 'volumeFloor');
    expect(r2.sides).toEqual([['150K', 'volume'], ['225K', '1.5 × the 150K average']]);
  });
  it('L2-10: a record whose copies of one number disagree is not shown (the mark and the words would print two)', () => {
    for (const [fld, mut] of [['swingHigh.value', (r) => { r.swingHigh.value += 0.01; }], ['breakout_close.rhs', (r) => { r.checks.find((c) => c.id === 'breakout_close').rhs = 1; }], ['facts.SMA_fast', (r) => { r.facts.SMA_fast += 0.0001; }], ['swingLow.value', (r) => { r.swingLow.value = 1; }]]) {
      const b = clone(B.VALID_BREAKOUT);
      mut(b.read);
      expect(readLineOf(b).state, fld).toBe('unshown');
    }
    expect(readLineOf(B.VALID_BREAKOUT).state).toBe('valid_breakout');
  });
  it('L1-9: a record on another basis is never drawn on the raw candles: not shown', () => {
    const b = clone(B.VALID_PULLBACK);
    b.read.basis = 'adjusted';
    expect(readLineOf(b)).toMatchObject({ state: 'unshown', hasChecks: false, marks: [] });
  });
  it('L1-6: what separates the not-in-an-uptrend reading names the three uptrend checks, true whichever failed', () => {
    for (const k of ['REGIME_A', 'REGIME_B', 'REGIME_C']) {
      expect(checksOf(B[k]).other[1].text).toBe('The three uptrend checks: a close above the 20-day, the 20-day above the 50-day, and the 50-day rising. Marks 1 and 2 are Tue’s; mark 3 is the 50-day five sessions earlier.');
    }
  });
});

describe('CP-3: today so far — the header\'s price against the record\'s marks, never part of the check', () => {
  const ON = { todayEt: '2026-11-18', todayIsSession: true, sessionOpened: true };
  const at = (k, n) => cents(readLineOf(B[k]).marks.find((m) => m.n === n).value).slice(1); // a mark as the read prints it, no $
  const plus = (s, c) => (Math.round(Number(s) * 100) + c) / 100;
  const priced = (v) => v.toFixed(2);
  it('every clause: above / below / at the 20-day (1) and the 50-day (2), and the 20-session high (5) and low (6) only past them', () => {
    const k = 'VALID_PULLBACK';
    const p1 = at(k, 1);
    const l = readLineOf(B[k], { ...ON, headerPrice: priced(plus(p1, 1)) });
    const two = Number(at(k, 2)) < Number(priced(plus(p1, 1))) ? 'above' : 'below';
    expect(l.today).toBe(`Today so far: $${priced(plus(p1, 1))} — above Tue’s 20-day (1), ${two} Tue’s 50-day (2). Today’s own numbers are read after the close.`);
    // above the 20-session high: its clause appears; below the 20-session low: its clause appears
    const hi = readLineOf(B[k], { ...ON, headerPrice: priced(plus(at(k, 5), 1)) }).today;
    // FU-2 (founder Q-2): the clause prints the high it is above — the record's own value, as the marks print it
    expect(hi.endsWith(`, above Tue’s 20-session high ($${at(k, 5)}) (5). Today’s own numbers are read after the close.`)).toBe(true);
    expect(readLineOf(B[k], { ...ON, headerPrice: at(k, 5) }).today).not.toContain('(5)'); // AT the high: no clause
    const lo = readLineOf(B[k], { ...ON, headerPrice: priced(plus(at(k, 6), -1)) }).today;
    expect(lo).toContain(`, below Tue’s 20-session low ($${at(k, 6)}) (6).`);
    expect(readLineOf(B[k], { ...ON, headerPrice: at(k, 6) }).today).not.toContain('(6)');
  });
  it('FU-2: the high and low clauses print the record\'s own value through the marks\' formatter (half up, two places)', () => {
    const b = clone(B.VALID_PULLBACK);
    const r = b.read;
    // re-point the record's high and low (every copy, so the record still agrees with itself): a high with a third
    // decimal of 5 (prints half up), a low with one decimal (prints padded to two)
    const H = Number(`${r.facts.swingHigh.toFixed(2)}5`);
    const L = Number(r.facts.swingLow.toFixed(1));
    r.facts.swingHigh = H; r.swingHigh.value = H;
    for (const c of r.checks) if (c.id === 'breakout_close') c.rhs = H;
    r.facts.swingLow = L; r.swingLow.value = L;
    const line = readLineOf(b);
    expect(line.marks.find((m) => m.n === 5).value).toBe(H);
    expect(line.marks.find((m) => m.n === 6).value).toBe(L);
    const hiPrinted = `$${((Math.round(Number(H.toFixed(3).slice(0, -1)) * 100) + 1) / 100).toFixed(2)}`; // half up
    const hi = readLineOf(b, { ...ON, headerPrice: '9999.00' }).today;
    expect(hi).toContain(`, above Tue’s 20-session high (${hiPrinted}) (5).`);
    const lo = readLineOf(b, { ...ON, headerPrice: '1.00' }).today;
    expect(lo).toContain(`, below Tue’s 20-session low ($${L.toFixed(2)}) (6).`);
    expect(L.toFixed(2).endsWith('0')).toBe(true);
    // the 20-day and 50-day clauses still print no price: only the high and the low gained one
    expect(hi).toMatch(/ — above Tue’s 20-day \(1\), above Tue’s 50-day \(2\), above Tue’s 20-session high \(\$/);
  });
  it('"at" is equal to the cent, as both are printed; a cent either side is above or below', () => {
    const k = 'REGIME_B';
    const p1 = at(k, 1);
    expect(readLineOf(B[k], { ...ON, headerPrice: p1 }).today).toContain(' — at Tue’s 20-day (1),');
    expect(readLineOf(B[k], { ...ON, headerPrice: priced(plus(p1, 1)) }).today).toContain(' — above Tue’s 20-day (1),');
    expect(readLineOf(B[k], { ...ON, headerPrice: priced(plus(p1, -1)) }).today).toContain(' — below Tue’s 20-day (1),');
    // the mark compares as the read prints it (half up), never its raw double: a 20-day of 195.605 prints $195.61
    const b = clone(B.VALID_PULLBACK);
    b.read.facts.SMA_fast = 195.605;
    for (const c of b.read.checks) {
      if (c.id === 'pullback_close' || c.id === 'pullback_touch') c.rhs = 195.605;
      if (c.id === 'regime_stack') { c.lhs[1] = 195.605; c.rhs[0] = 195.605; }
    }
    expect(readLineOf(b, { ...ON, headerPrice: '195.61' }).today).toContain(' — at Tue’s 20-day (1),');
    expect(readLineOf(b, { ...ON, headerPrice: '195.60' }).today).toContain(' — below Tue’s 20-day (1),');
  });
  it('the founder\'s PANW numbers: $361.78 is above $347.45 (1) and below $366.70 (2)', () => {
    const b = clone(B.REGIME_B);
    const r = b.read;
    // re-point the record's 20-day and 50-day (every copy, so the record still agrees with itself)
    r.facts.SMA_fast = 347.45; r.facts.SMA_slow = 366.7;
    for (const c of r.checks) {
      if (c.id === 'pullback_close' || c.id === 'pullback_touch') c.rhs = 347.45;
      if (c.id === 'regime_stack') { c.lhs[1] = 347.45; c.rhs[0] = 347.45; c.rhs[1] = 366.7; }
    }
    const l = readLineOf(b, { ...ON, headerPrice: '361.78' });
    expect(l.today.startsWith('Today so far: $361.78 — above Tue’s 20-day (1), below Tue’s 50-day (2)')).toBe(true);
  });
  it('a mark that does not exist drops its clause; with neither 1 nor 2 there is no line', () => {
    const noSlow = clone(B.VALID_PULLBACK);
    noSlow.read.facts.SMA_slow = null;
    expect(readLineOf(noSlow).marks.some((m) => m.n === 2)).toBe(false);
    const t = readLineOf(noSlow, { ...ON, headerPrice: '1.00' }).today;
    expect(t).toBe(`Today so far: $1.00 — below Tue’s 20-day (1), below Tue’s 20-session low ($${at('VALID_PULLBACK', 6)}) (6). Today’s own numbers are read after the close.`);
    const line = readLineOf(B.VALID_PULLBACK);
    expect(todayLineOf({ ...line, marks: line.marks.filter((m) => m.n !== 1 && m.n !== 2), session: SESSION }, { ...ON, headerPrice: '1.00' })).toBeNull();
  });
  it('TD-1 (mutant TD-i): todayLineOf itself refuses a state with no checks, whatever marks it is handed', () => {
    const line = readLineOf(B.VALID_PULLBACK);
    for (const state of ['unknown', 'refused', 'absent', 'unknown_rule_set', 'unshown']) {
      expect(todayLineOf({ state, marks: line.marks, session: SESSION }, { ...ON, headerPrice: '200.00' }), state).toBeNull();
    }
    expect(todayLineOf({ state: 'valid_pullback', marks: line.marks, session: SESSION }, { ...ON, headerPrice: '200.00' })).not.toBeNull();
  });
  it('review L1-3: only a header printed to the cent — under $1 the header prints four places, and "at" could never mean equal to the cent', () => {
    const k = 'VALID_PULLBACK';
    for (const p of ['0.5030', '0.0123', '195.6', '195', '195.620']) expect(readLineOf(B[k], { ...ON, headerPrice: p }).today, p).toBeNull();
    expect(readLineOf(B[k], { ...ON, headerPrice: '195.62' }).today).not.toBeNull();
  });
  it('TD-1: each of its four conditions turned off alone hides the line', () => {
    const k = 'VALID_PULLBACK';
    const price = at(k, 1);
    expect(readLineOf(B[k], { ...ON, headerPrice: price }).today).not.toBeNull();
    // the read cannot be shown (a quiet state)
    for (const q of ['UNKNOWN_V', 'SPLIT']) expect(readLineOf(B[q], { ...ON, headerPrice: price }).today, q).toBeNull();
    // today is not a session later than the record's: a weekend, a holiday, the record's own day
    expect(readLineOf(B[k], { ...ON, todayIsSession: false, headerPrice: price }).today).toBeNull();
    expect(readLineOf(B[k], { ...ON, todayEt: SESSION, headerPrice: price }).today).toBeNull();
    // today's regular session has not opened
    expect(readLineOf(B[k], { ...ON, sessionOpened: false, headerPrice: price }).today).toBeNull();
    // the header has no price
    for (const p of [null, '', undefined, '—']) expect(readLineOf(B[k], { ...ON, headerPrice: p }).today, String(p)).toBeNull();
  });
  it('TD-4: it replaces RD-8\'s footnote whenever it shows; without it, the footnote stays', () => {
    const k = 'VALID_PULLBACK';
    expect(readLineOf(B[k], { ...ON, headerPrice: at(k, 1) }).notes).toEqual([]);
    expect(readLineOf(B[k], { ...ON, sessionOpened: false, headerPrice: at(k, 1) }).notes).toEqual(['Tuesday’s close. Today’s session is read after it ends.']);
    expect(readLineOf(B.NO_ADJUSTMENT, { ...ON, headerPrice: '100.00' }).notes).toEqual(['The split check couldn’t run on this record.']); // RD-10 is not RD-8
  });
  it('TD-6 and behind: on the Battle chart the same line; a behind read shows it too (TD-1 does not exclude it)', () => {
    const k = 'VALID_PULLBACK';
    const plain = readLineOf(B[k], { ...ON, headerPrice: at(k, 1) }).today;
    expect(readLineOf(B[k], { ...ON, battle: true, headerPrice: at(k, 1) }).today).toBe(plain);
    const behind = clone(B[k]);
    behind.read.behind = true;
    expect(readLineOf(behind, { ...ON, headerPrice: at(k, 1) }).today).toBe(plain);
  });
  it('TD-5: it changes nothing else — the lead, the state, the glyph, the marks, the checks and the change chip are the same with or without it', () => {
    for (const k of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'REGIME_A', 'NO_SETUP', 'EXTENDED']) {
      const without = readLineOf(B[k], { todayEt: '2026-11-18', todayIsSession: true });
      const withIt = readLineOf(B[k], { ...ON, headerPrice: at(k, 1) });
      expect(withIt.today, k).not.toBeNull();
      const strip = (l) => ({ ...l, today: null, top: null, notes: null });
      expect(strip(withIt), k).toEqual(strip(without));
    }
  });
});

describe('ST-9: the plot\'s top line — today so far, short; the same sides as the sentence (one source)', () => {
  const ON = { todayEt: '2026-11-18', todayIsSession: true, sessionOpened: true };
  const at = (k, n) => cents(readLineOf(B[k]).marks.find((m) => m.n === n).value).slice(1);
  const plus = (v, c) => ((Math.round(Number(v) * 100) + c) / 100).toFixed(2);
  const top = (k, price, extra = {}) => readLineOf(B[k], { ...ON, headerPrice: price, ...extra }).top;
  it('1 and 2 on one side: one clause with both squares — "Today so far $… · above ①②"', () => {
    const k = 'VALID_PULLBACK';
    const price = plus(Math.max(Number(at(k, 1)), Number(at(k, 2))), 1);
    const t = top(k, price);
    expect(t).toEqual({ lead: 'Today so far', price: `$${price}`, time: null, clauses: [{ side: 'above', marks: [1, 2] }] });
    expect(topLineText(t)).toBe(`Today so far $${price} · above 12`);
  });
  it('1 and 2 apart: "above ① · below ②"; at to the cent is its own word', () => {
    const b = clone(B.REGIME_B);
    const r = b.read;
    r.facts.SMA_fast = 347.45; r.facts.SMA_slow = 366.7;
    for (const c of r.checks) {
      if (c.id === 'pullback_close' || c.id === 'pullback_touch') c.rhs = 347.45;
      if (c.id === 'regime_stack') { c.lhs[1] = 347.45; c.rhs[0] = 347.45; c.rhs[1] = 366.7; }
    }
    // (REGIME_B's own 20-session high and low sit near these prices: a 5 or 6 clause may follow — its rows are below.)
    expect(readLineOf(b, { ...ON, headerPrice: '361.78' }).top.clauses.slice(0, 2)).toEqual([{ side: 'above', marks: [1] }, { side: 'below', marks: [2] }]);
    expect(readLineOf(b, { ...ON, headerPrice: '347.45' }).top.clauses.slice(0, 2)).toEqual([{ side: 'at', marks: [1] }, { side: 'below', marks: [2] }]);
  });
  it('5 only above the 20-session high, 6 only below the 20-session low (TD-3), each its own clause', () => {
    const k = 'VALID_PULLBACK';
    expect(top(k, plus(at(k, 5), 1)).clauses).toEqual([{ side: 'above', marks: [1, 2] }, { side: 'above', marks: [5] }]);
    expect(top(k, at(k, 5)).clauses.some((c) => c.marks.includes(5))).toBe(false);
    const lo = top(k, plus(at(k, 6), -1)).clauses;
    expect(lo.at(-1)).toEqual({ side: 'below', marks: [6] });
    expect(top(k, at(k, 6)).clauses.some((c) => c.marks.includes(6))).toBe(false);
  });
  it('one source: for every state and price, each clause\'s side is the sentence\'s word for that mark', () => {
    for (const k of ['VALID_PULLBACK', 'VALID_BREAKOUT', 'REGIME_A', 'REGIME_B', 'NO_SETUP', 'EXTENDED']) {
      for (const n of [1, 2, 5, 6]) {
        const m = readLineOf(B[k]).marks.find((x) => x.n === n);
        if (!m) continue;
        for (const c of [-1, 0, 1]) {
          const l = readLineOf(B[k], { ...ON, headerPrice: plus(cents(m.value).slice(1), c) });
          if (!l.top) { expect(l.today, k).toBeNull(); continue; }
          for (const cl of l.top.clauses) for (const x of cl.marks) expect(l.today, `${k} ${x}`).toMatch(new RegExp(`${cl.side} Tue’s [^,]*?\\(${x}\\)`));
        }
      }
    }
  });
  it('R7-4: a time only where the caller holds the price\'s own time; the read line never makes one up', () => {
    const k = 'VALID_PULLBACK';
    const line = readLineOf(B[k], { ...ON, headerPrice: at(k, 1) });
    expect(line.top.time).toBeNull();
    const withTime = todayTopLineOf({ state: line.state, marks: line.marks, session: SESSION }, { ...ON, headerPrice: at(k, 1) }, { time: '1:44 PM' });
    expect(withTime.time).toBe('1:44 PM');
    expect(topLineText(withTime)).toBe(`Today so far $${at(k, 1)} · 1:44 PM · ${withTime.clauses.map((c) => `${c.side} ${c.marks.join('')}`).join(' · ')}`);
    for (const t of [null, '', undefined, 5]) expect(todayTopLineOf({ state: line.state, marks: line.marks, session: SESSION }, { ...ON, headerPrice: at(k, 1) }, { time: t }).time, String(t)).toBeNull();
  });
  it('FA-4 (build prompt of 4 Dec 2026): the caller\'s time reaches the top line through readLineOf; nothing else changes', () => {
    const k = 'VALID_PULLBACK';
    const plain = readLineOf(B[k], { ...ON, headerPrice: at(k, 1) });
    const timed = readLineOf(B[k], { ...ON, headerPrice: at(k, 1), time: '1:07 PM ET' });
    expect(timed.top).toEqual({ ...plain.top, time: '1:07 PM ET' });
    expect(topLineText(timed.top)).toBe(`Today so far $${at(k, 1)} · 1:07 PM ET · ${timed.top.clauses.map((c) => `${c.side} ${c.marks.join('')}`).join(' · ')}`);
    expect({ ...timed, top: null }).toEqual({ ...plain, top: null }); // the sentence (CP-3) has no time
    for (const t of [null, '', 5]) expect(readLineOf(B[k], { ...ON, headerPrice: at(k, 1), time: t }).top.time, String(t)).toBeNull();
    // Where today so far does not show, a time brings no top line.
    expect(readLineOf(B[k], { ...ON, sessionOpened: false, headerPrice: at(k, 1), time: '1:07 PM ET' }).top).toBeNull();
  });
  it('TD-1: each condition turned off alone hides the top line with the sentence', () => {
    const k = 'VALID_PULLBACK';
    const price = at(k, 1);
    expect(top(k, price)).not.toBeNull();
    for (const q of ['UNKNOWN_V', 'SPLIT']) expect(readLineOf(B[q], { ...ON, headerPrice: price }).top, q).toBeNull();
    expect(top(k, price, { todayIsSession: false })).toBeNull();
    expect(top(k, price, { todayEt: SESSION })).toBeNull();
    expect(top(k, price, { sessionOpened: false })).toBeNull();
    for (const p of [null, '', undefined, '—', '0.5030']) expect(top(k, p), String(p)).toBeNull();
  });
});

describe('ST-10: the back bar\'s line — the lead\'s first clause', () => {
  it('each state that shows its checks: its lead, without a closing stop; nothing without a lead', () => {
    expect(['VALID_PULLBACK', 'VALID_BREAKOUT', 'REGIME_A', 'NO_SETUP', 'EXTENDED'].map((k) => backLineOf(readLineOf(B[k])))).toEqual([
      'Pullback and Resume · present', 'Trend Breakout · present', 'Not in an uptrend', 'In an uptrend; no entry pattern today', 'Pullback and Resume pattern present, but stretched',
    ]);
    expect(backLineOf(null)).toBeNull();
    expect(backLineOf({ lead: null })).toBeNull();
  });
});

describe('honesty (RD-13): every output, every state', () => {
  const FORBIDDEN = [/\bwill\b/i, /\blikely\b/i, /\bshould\s+buy\b/i, /\blive\b/i];
  const STOP_PRICE = /\b(stop|target|stop-loss|stoploss)\b[^.]{0,20}\$\s?\d/i;
  it('the line, the change chip, the notes, today so far and the checks', async () => {
    const prevs = await Promise.all(['VALID_PULLBACK', 'REGIME_A', 'NO_SETUP'].map((s) => previousFor(s, { session: PREV_SESSION })));
    const outs = [];
    for (const k of Object.keys(STATE_ROWS)) {
      for (const previous of [null, ...prevs]) {
        for (const battle of [false, true]) {
          const b = { ...B[k], previous };
          const m1 = b.read?.facts?.SMA_fast;
          // today so far with the header at, above and below the 20-day (CP-3, TD-5)
          for (const headerPrice of [null, ...(typeof m1 === 'number' ? [m1 - 0.37, m1, m1 + 0.61].map((v) => cents(v).slice(1)) : [])]) {
            const l = readLineOf(b, { todayEt: '2026-11-18', todayIsSession: true, battle, sessionOpened: true, headerPrice });
            outs.push(text(l), l.second ?? '', l.change ?? '', l.today ?? '', topLineText(l.top) ?? '', backLineOf(l) ?? '', ...l.notes, l.asOf ?? '', l.eyebrow);
          }
          const l = readLineOf(b, { todayEt: '2026-11-18', todayIsSession: true, battle });
          outs.push(text(l), l.second ?? '', l.change ?? '', ...l.notes, l.asOf ?? '');
          const sh = checksOf(b, { sector: { percentile: 12, updatedAtMs: Date.parse('2026-11-18T18:44:00Z') } });
          if (sh) outs.push(JSON.stringify(sh));
        }
      }
    }
    expect(outs.length).toBeGreaterThan(200);
    for (const s of outs) {
      for (const re of FORBIDDEN) expect(re.test(s), s).toBe(false);
      expect(STOP_PRICE.test(s), s).toBe(false);
    }
  });
});
