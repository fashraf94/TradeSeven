// api/_utils/archetypeRead/read.test.js
//
// Beta task 6.5 — THE READ, row by row (the build prompt's section 3): every line code from a stored row to its sentence
// letter for letter; every number in every sentence against the row; the five answers kept apart; a row the folder cannot
// read says nothing; the same row gives the same bytes, whatever order anything arrives in. The rows are the scan's own
// (__fixtures__/rows.js): its header has each one's arithmetic.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { altered, cheapDipBars, ct1Row, dipBars, doorOf, NO_NIGHT, NO_ROW, put, riseBars, ROWS, S, sectorFundOf, tf1Row } from './__fixtures__/rows.js';
import { FAMILIES } from './families.js';
import { priceText } from './format.js';
import { ANSWER_WORDS, LABELS, NOT_JUDGED_WHY, READ_LINES, VERSION_4 } from './lines.js';
import { ANSWERS, ROW_NOT_UNDERSTOOD } from './model.js';
import { coverOf, coverStocksOf, planReadOf, readOf, stocksOfPlan } from './read.js';
import { STOCK_UNIVERSE } from './source.js';

const NOT_COVERED = Object.freeze({ funds: [] });
const TECHNOLOGY = Object.freeze({ funds: ['XLK'] });
// the join could not read the sector of another followed plan (its stock has no row that night)
const SECTOR_NOT_KNOWN = Object.freeze({ funds: [], unknown: ['NOROW'] });
const TECHNOLOGY_AND_NOT_KNOWN = Object.freeze({ funds: ['XLK'], unknown: ['NOROW'] });
/** The two labels of a Diversifier's or a Contrarian's read. The second's words are spelled in lines.test.js alone (lines.js VERSION_4). */
const BOTH_LABELS = ['Look only', LABELS.results];
const familyOf = (row) => row.id.slice(row.id.lastIndexOf('_') + 1);
const coverFor = (family, cover) => (FAMILIES[family].needsCover ? cover ?? NOT_COVERED : null);
/** The read of a row, by its own family. */
const read = (row, cover = null) => readOf({ family: familyOf(row), symbol: row.symbol, door: doorOf(row), cover: coverFor(familyOf(row), cover) });

/**
 * THE CONTRARIAN'S LINES OF VERSION 5, WHOLE, as a player reads them: typed here and never put together the way the code does it, so a
 * part put in the wrong place shows. The words are drafts until the founder approves them (lines.js VERSION_5_DRAFTS).
 */
const FOUND_OPENS = {
  uptrend: 'Setup on {day}. It is in an uptrend, dipped under its 20-session floor ({floor})',
  downtrend: 'Setup on {day}. It is in a downtrend, dipped under its 20-session floor ({floor})',
  no_trend: 'Setup on {day}. It is in no clear trend, dipped under its 20-session floor ({floor})',
  not_known: 'Setup on {day}. It dipped under its 20-session floor ({floor})',
};
const FOUND_ENDS = {
  R1: ' to {low} and closed back above at {close}, on {volume_multiple} times its usual volume. The stop would sit at {stop} and the target at {target}.',
  R2: ' and closed back above at {close}, on {volume_multiple} times its usual volume. It already closed at or above its 20-day average ({average_20}), so there is no target.',
  R9: ' and closed back above at {close}, on {volume_multiple} times its usual volume. The numbers of {day} give no stop and target.',
};
const found = (code, trend) => `${FOUND_OPENS[trend]}${FOUND_ENDS[code]}`;
const NEVER_DIPPED = {
  above: 'Nothing yet. It closed at {close} on {day}, {gap}% above its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume.',
  under_a_tenth: 'Nothing yet. It closed at {close} on {day}, less than 0.1% above its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume.',
  at_the_floor: 'Nothing yet. It closed at {close} on {day}, at its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume.',
};
/** A stored price in whole millionths, for this test's own arithmetic. */
const millionths = (v) => BigInt(Math.round(v * 1e6));
/** The line a row should be said in, its places open: by the row's own stored numbers and word, worked out here. */
function lineFor(row, code) {
  if (code in FOUND_ENDS) return found(code, row.readings['ct1/trend'].value);
  if (code !== 'B1') return READ_LINES[code];
  const [close, floor] = ['ct1/close', 'ct1/low20_prior'].map((name) => millionths(row.readings[name].value));
  return NEVER_DIPPED[close === floor ? 'at_the_floor' : (close - floor) * 1000n < floor ? 'under_a_tenth' : 'above'];
}

// fixture, the join (dv1), answer, code, reason, the pattern that plays and its last step, the sentence
const SAID = [
  ['T1', null, 'found', 'T1', 'pullback_resume', 'pullback_resume', 6, 'Setup on Mon Dec 21. It is in an uptrend, dipped to its 20-day average ($97.55) in the last three sessions and closed back above at $100.40. The stop would sit at $96.75 and the target at $108.40.'],
  ['T2', null, 'found', 'T2', 'pullback_resume_no_target', 'pullback_resume', 6, 'Setup on Mon Dec 21. It is in an uptrend and dipped to its 20-day average ($97.63) in the last three sessions. It already closed at or above its 20-session high ($101.60), so there is no target.'],
  ['T2b', null, 'found', 'T2', 'pullback_resume_no_target', 'pullback_resume', 6, 'Setup on Mon Dec 21 and a breakout on the same day. It is in an uptrend and dipped to its 20-day average ($97.63) in the last three sessions. It already closed at or above its 20-session high ($101.60), so there is no target.'],
  ['T3', null, 'found', 'T3', 'breakout', 'breakout', 6, 'Setup on Mon Dec 21: a breakout. It closed at $102.00, at or above its 20-session high ($101.60), on 2.0 times its usual volume. This pattern has no stop and target rule yet.'],
  ['T3at', null, 'found', 'T3', 'breakout', 'breakout', 6, 'Setup on Mon Dec 21: a breakout. It closed at $102.00, at or above its 20-session high ($101.60), on 1.5 times its usual volume. This pattern has no stop and target rule yet.'],
  ['T4', null, 'waiting', 'T4', 'no_dip_to_the_average', 'pullback_resume', 3, 'Waiting. It is in an uptrend but has not come back to its 20-day average ($97.55) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above $101.60 on at least 1.5 times its usual volume.'],
  ['T5', null, 'waiting', 'T5', 'breakout_volume_short', 'breakout', 4, 'Waiting. It closed at $102.00, at or above its 20-session high ($101.60), but on 1.4 times its usual volume. A breakout needs at least 1.5.'],
  ['T5a', null, 'waiting', 'T5', 'breakout_volume_short', 'breakout', 4, 'Waiting. It closed at $102.00, at or above its 20-session high ($101.60), but on 1.4 times its usual volume. A breakout needs at least 1.5.'],
  ['T5b', null, 'waiting', 'T5', 'breakout_volume_short', 'breakout', 4, 'Waiting. It closed at $102.00, at or above its 20-session high ($101.60), but on 1.4 times its usual volume. A breakout needs at least 1.5.'],
  ['T6', null, 'waiting', 'T6', 'extended', 'breakout', 5, 'Waiting. The pattern is there but the price is stretched: it closed at $106.00, above my limit of $104.30. I do not chase. I am waiting for it to come back under that.'],
  ['T6p', null, 'waiting', 'T6', 'extended', 'pullback_resume', 5, 'Waiting. The pattern is there but the price is stretched: it closed at $105.00, above my limit of $104.22. I do not chase. I am waiting for it to come back under that.'],
  ['T7', null, 'nothing_yet', 'T7', 'no_trend', null, null, 'Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ($100.00), that above its 50-day ($100.00), and the 50-day rising.'],
  ['T8', null, 'nothing_yet', 'T8', 'downtrend', null, null, 'Nothing yet. It is in a downtrend, and I only join strength.'],
  ['T9', null, 'found', 'T9', 'pullback_resume_no_levels', 'pullback_resume', 6, 'Setup on Mon Dec 21. It is in an uptrend, dipped to its 20-day average ($2.91) in the last three sessions and closed back above at $3.00. The numbers of Mon Dec 21 give no stop and target.'],

  ['D1', NOT_COVERED, 'found', 'D1', 'first_close_above_average', 'first_close_above_average', 5, 'Setup on Mon Dec 21. It closed at $97.30, back above its 50-day average ($95.05) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add Technology, which your plans do not cover. The stop would sit at $91.65 and the target at $104.00.'],
  ['D2', NOT_COVERED, 'found', 'D2', 'first_close_above_average_no_target', 'first_close_above_average', 5, 'Setup on Mon Dec 21. It closed back above its 50-day average ($95.05) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ($95.50), so there is no target.'],
  ['D1', TECHNOLOGY, 'nothing_yet', 'D3', 'sector_covered', 'first_close_above_average', 4, 'The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.'],
  ['D2', TECHNOLOGY, 'nothing_yet', 'D3', 'sector_covered', 'first_close_above_average', 4, 'The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.'],
  ['D8', TECHNOLOGY, 'nothing_yet', 'D3', 'sector_covered', 'first_close_above_average', 4, 'The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.'],
  ['D4', NOT_COVERED, 'waiting', 'D4', 'below_average', 'first_close_above_average', 3, 'Waiting. It closed at $94.90, at or under its 50-day average ($95.00), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.'],
  ['D4', TECHNOLOGY, 'waiting', 'D4', 'below_average', 'first_close_above_average', 3, 'Waiting. It closed at $94.90, at or under its 50-day average ($95.00), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.'],
  ['D5', NOT_COVERED, 'nothing_yet', 'D5', 'below_average_lagging', null, null, 'Nothing yet. It is at or under its 50-day average ($95.00) and has lagged its sector fund over the last 20 sessions.'],
  ['D6', NOT_COVERED, 'nothing_yet', 'D6', 'already_above', null, null, 'Nothing yet. It is already above its 50-day average ($93.05). My setup is the first close back above it, and that day has passed.'],
  // above for weeks and behind its fund too: the scan calls it "already above" whatever the third check says, and so does the line
  ['D6l', NOT_COVERED, 'nothing_yet', 'D6', 'already_above', null, null, 'Nothing yet. It is already above its 50-day average ($93.05). My setup is the first close back above it, and that day has passed.'],
  ['D7', NOT_COVERED, 'nothing_yet', 'D7', 'lagging_sector', null, null, 'Nothing yet. It closed back above its 50-day average ($95.05) on Mon Dec 21, but it has lagged its sector fund over the last 20 sessions.'],
  ['D8', NOT_COVERED, 'found', 'D8', 'first_close_above_average_no_levels', 'first_close_above_average', 5, 'Setup on Mon Dec 21. It closed at $2.60, back above its 50-day average ($2.50) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add Technology, which your plans do not cover. The numbers of Mon Dec 21 give no stop and target.'],
  // the join could not read another followed plan's sector: a setup row is not judged, never found (the review's A-3)
  ['D1', SECTOR_NOT_KNOWN, 'not_judged', 'N3', 'cover_not_known', null, null, 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.'],
  ['D2', SECTOR_NOT_KNOWN, 'not_judged', 'N3', 'cover_not_known', null, null, 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.'],
  ['D8', SECTOR_NOT_KNOWN, 'not_judged', 'N3', 'cover_not_known', null, null, 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.'],
  // a plan the join did read covers the sector: that much is known. And a row that is no setup never asks the join
  ['D1', TECHNOLOGY_AND_NOT_KNOWN, 'nothing_yet', 'D3', 'sector_covered', 'first_close_above_average', 4, 'The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.'],
  ['D4', SECTOR_NOT_KNOWN, 'waiting', 'D4', 'below_average', 'first_close_above_average', 3, 'Waiting. It closed at $94.90, at or under its 50-day average ($95.00), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.'],

  // the Contrarian's: the words of B2 and B3 are spelled in lines.test.js alone and those of version 5 above, once. Typed are the numbers
  ['R1', null, 'found', 'R1', 'failed_breakdown_reclaim', 'failed_breakdown_reclaim', 4, put(found('R1', 'downtrend'), { day: 'Mon Dec 21', floor: '$49.80', low: '$48.30', close: '$50.10', volume_multiple: '1.3', stop: '$47.98', target: '$53.81' })],
  ['R1at', null, 'found', 'R1', 'failed_breakdown_reclaim', 'failed_breakdown_reclaim', 4, put(found('R1', 'downtrend'), { day: 'Mon Dec 21', floor: '$49.80', low: '$48.30', close: '$50.10', volume_multiple: '1.2', stop: '$47.98', target: '$53.81' })],
  // the low is under the floor by less than a cent, and both are written to the cent: as the other two families' lines do
  ['R1c', null, 'found', 'R1', 'failed_breakdown_reclaim', 'failed_breakdown_reclaim', 4, put(found('R1', 'downtrend'), { day: 'Mon Dec 21', floor: '$49.80', low: '$49.80', close: '$50.10', volume_multiple: '1.3', stop: '$49.50', target: '$53.81' })],
  ['R1n', null, 'found', 'R1', 'failed_breakdown_reclaim', 'failed_breakdown_reclaim', 4, put(found('R1', 'no_trend'), { day: 'Mon Dec 21', floor: '$47.40', low: '$47.30', close: '$48.50', volume_multiple: '1.3', stop: '$46.98', target: '$48.98' })],
  ['R2', null, 'found', 'R2', 'failed_breakdown_reclaim_no_target', 'failed_breakdown_reclaim', 4, put(found('R2', 'uptrend'), { day: 'Mon Dec 21', floor: '$47.40', close: '$49.50', volume_multiple: '1.3', average_20: '$49.03' })],
  ['R2n', null, 'found', 'R2', 'failed_breakdown_reclaim_no_target', 'failed_breakdown_reclaim', 4, put(found('R2', 'no_trend'), { day: 'Mon Dec 21', floor: '$49.80', close: '$54.50', volume_multiple: '1.3', average_20: '$54.03' })],
  ['R9', null, 'found', 'R9', 'failed_breakdown_reclaim_no_levels', 'failed_breakdown_reclaim', 4, put(found('R9', 'downtrend'), { day: 'Mon Dec 21', floor: '$2.51', close: '$2.70', volume_multiple: '1.3' })],
  ['B1', null, 'nothing_yet', 'B1', 'no_undercut', null, null, put(NEVER_DIPPED.above, { day: 'Mon Dec 21', close: '$50.10', gap: '0.6', floor: '$49.80' })],
  // a quiet day that made no new low fails two checks: the scan's word is the first one's, and so is the line
  ['B1q', null, 'nothing_yet', 'B1', 'no_undercut', null, null, put(NEVER_DIPPED.above, { day: 'Mon Dec 21', close: '$50.10', gap: '0.6', floor: '$49.80' })],
  // exactly at the floor, a hair above it, and a tenth of a percent above it to the last digit
  ['B1f', null, 'nothing_yet', 'B1', 'no_undercut', null, null, put(NEVER_DIPPED.at_the_floor, { day: 'Mon Dec 21', close: '$49.80', floor: '$49.80' })],
  ['B1t', null, 'nothing_yet', 'B1', 'no_undercut', null, null, put(NEVER_DIPPED.under_a_tenth, { day: 'Mon Dec 21', close: '$49.82', floor: '$49.80' })],
  ['B1x', null, 'nothing_yet', 'B1', 'no_undercut', null, null, put(NEVER_DIPPED.above, { day: 'Mon Dec 21', close: '$49.85', gap: '0.1', floor: '$49.80' })],
  ['B2', null, 'nothing_yet', 'B2', 'no_reclaim', 'failed_breakdown_reclaim', 2, put(VERSION_4.lines.B2, { floor: '$49.80', close: '$49.70' })],
  ['B2at', null, 'nothing_yet', 'B2', 'no_reclaim', 'failed_breakdown_reclaim', 2, put(VERSION_4.lines.B2, { floor: '$49.80', close: '$49.80' })],
  ['B2q', null, 'nothing_yet', 'B2', 'no_reclaim', 'failed_breakdown_reclaim', 2, put(VERSION_4.lines.B2, { floor: '$49.80', close: '$49.70' })],
  ['B3', null, 'nothing_yet', 'B3', 'quiet_volume', 'failed_breakdown_reclaim', 3, put(VERSION_4.lines.B3, { floor: '$49.80', volume_multiple: '1.1', volume_floor: '1.2' })],
  ['B3a', null, 'nothing_yet', 'B3', 'quiet_volume', 'failed_breakdown_reclaim', 3, put(VERSION_4.lines.B3, { floor: '$49.80', volume_multiple: '1.1', volume_floor: '1.2' })],

  ['short', null, 'not_judged', 'N1', 'insufficient_history', null, null, 'Not judged. It has too little price history for this read.'],
  ['dvShort', NOT_COVERED, 'not_judged', 'N1', 'insufficient_history', null, null, 'Not judged. It has too little price history for this read.'],
  ['split', null, 'not_judged', 'N2', 'split_in_window', null, null, 'Not judged. A stock split falls inside the price window, so the numbers of Mon Dec 21 cannot be trusted.'],
  ['dvSplit', TECHNOLOGY, 'not_judged', 'N2', 'split_in_window', null, null, 'Not judged. A stock split falls inside the price window, so the numbers of Mon Dec 21 cannot be trusted.'],
  ['bigSplit', null, 'not_judged', 'N2', 'basis_discontinuity', null, null, 'Not judged. A stock split falls inside the price window, so the numbers of Mon Dec 21 cannot be trusted.'],
  ['listed', null, 'not_judged', 'N2', 'not_trusted', null, null, 'Not judged. A stock split falls inside the price window, so the numbers of Mon Dec 21 cannot be trusted.'],
  ['gap', null, 'not_judged', 'N3', 'missing_bar', null, null, 'Not judged on Mon Dec 21. A reading is missing: a session\'s price.'],
  ['zero', null, 'not_judged', 'N3', 'missing_fact', null, null, 'Not judged on Mon Dec 21. A reading is missing: a price or a volume inside the window.'],
  ['unverified', null, 'not_judged', 'N3', 'split_unverified', null, null, 'Not judged on Mon Dec 21. A reading is missing: the ratio of a possible stock split.'],
  ['unknown', null, 'not_judged', 'N3', 'splits_unknown', null, null, 'Not judged on Mon Dec 21. A reading is missing: the split check for a session.'],
  ['fundNotHeld', NOT_COVERED, 'not_judged', 'N3', 'fund_not_held', null, null, 'Not judged on Mon Dec 21. A reading is missing: its sector fund\'s prices.'],
  ['fundGap', NOT_COVERED, 'not_judged', 'N3', 'fund_missing_bar', null, null, 'Not judged on Mon Dec 21. A reading is missing: its sector fund\'s prices.'],
  ['fundSplit', TECHNOLOGY, 'not_judged', 'N3', 'fund_split_in_window', null, null, 'Not judged on Mon Dec 21. A reading is missing: its sector fund\'s prices.'],
  ['ctShort', null, 'not_judged', 'N1', 'insufficient_history', null, null, 'Not judged. It has too little price history for this read.'],
  ['ctSplit', null, 'not_judged', 'N2', 'split_in_window', null, null, 'Not judged. A stock split falls inside the price window, so the numbers of Mon Dec 21 cannot be trusted.'],
  ['ctGap', null, 'not_judged', 'N3', 'missing_bar', null, null, 'Not judged on Mon Dec 21. A reading is missing: a session\'s price.'],
  ['ctVolume', null, 'not_judged', 'N3', 'unusable_volume', null, null, 'Not judged on Mon Dec 21. A reading is missing: a price or a volume inside the window.'],
];

describe('every line code, from its stored row to its sentence, letter for letter', () => {
  it.each(SAID)('%s (the join: %j) is %s, line %s, because %s', (name, cover, answer, code, reason, pattern, lastStep, line) => {
    const said = read(ROWS[name], cover);
    expect({ answer: said.answer, code: said.code, reason: said.reason, pattern: said.pattern, lastStep: said.lastStep }).toEqual({ answer, code, reason, pattern, lastStep });
    expect(said.line).toBe(line);
    expect(said.word).toBe(ANSWER_WORDS[answer]);
    expect([said.symbol, said.night, said.rowId]).toEqual([ROWS[name].symbol, S, ROWS[name].id]);
  });

  it('each code\'s answer is the one the lines file gives it: the Answer column of sections 2, 3 and 16, and "Not judged" for section 4', () => {
    const file = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md'), 'utf8').replace(/\r\n/g, '\n');
    const theirs = {};
    let section = null;
    for (const line of file.split('\n')) {
      const heading = /^## (\d+)\. /.exec(line);
      if (heading) section = Number(heading[1]);
      const cells = line.startsWith('|') ? line.split('|').slice(1, -1).map((c) => c.trim()) : [];
      if (/^[TDNRB]\d+$/.test(cells[0] ?? '')) theirs[cells[0]] = section === 4 ? 'Not judged' : cells[2];
    }
    expect(Object.keys(theirs)).toHaveLength(26);
    const mine = {};
    // a code's own rows: the Diversifier's N3 for a join that was not known is this folder's mapping, not a row of the file's table
    for (const [, cover, answer, code] of SAID) if (cover !== SECTOR_NOT_KNOWN || code !== 'N3') (mine[code] ??= new Set()).add(ANSWER_WORDS[answer]);
    for (const [code, word] of Object.entries(theirs)) expect([code, [...mine[code]]]).toEqual([code, [word]]);
  });
  it('every code of the lines file is reached by one of those rows, and every reason N3 can give', () => {
    expect([...new Set(SAID.map((s) => s[3]))].sort()).toEqual(Object.keys(READ_LINES).sort());
    const others = ['calendar_missing', 'asOf_not_a_session', 'unordered_bars', 'a_reason_added_later'].map((why) => read(altered(ROWS.gap, { why })));
    for (const said of others) expect([said.answer, said.code, said.line]).toEqual(['not_judged', 'N3', 'Not judged on Mon Dec 21. A reading is missing: the price window.']);
    const noFund = read(altered(ROWS.fundNotHeld, { why: 'no_sector_fund' }), NOT_COVERED);
    expect(noFund.line).toBe('Not judged on Mon Dec 21. A reading is missing: its sector fund\'s prices.');
    const whys = [...SAID.filter((s) => s[3] === 'N3').map((s) => read(ROWS[s[0]], s[1])), ...others, noFund].map((said) => said.facts.why.value);
    expect([...new Set(whys)].sort()).toEqual(Object.keys(NOT_JUDGED_WHY).sort());
  });

  it('a row the scan cannot make today, both patterns with a target, still gets T1 with the same-day words (the lines file, section 2)', () => {
    const said = read(altered(ROWS.T1, { pattern: 'breakout', patternsSatisfied: ['breakout', 'pullback_resume'] }));
    expect(said.line).toBe('Setup on Mon Dec 21 and a breakout on the same day. It is in an uptrend, dipped to its 20-day average ($97.55) in the last three sessions and closed back above at $100.40. The stop would sit at $96.75 and the target at $108.40.');
    expect([said.code, said.pattern, said.lastStep]).toEqual(['T1', 'pullback_resume', 6]);
    // and T9, when a night with both gives no levels
    expect(read(altered(ROWS.T9, { pattern: 'breakout', patternsSatisfied: ['breakout', 'pullback_resume'] })).line).toMatch(/^Setup on Mon Dec 21 and a breakout on the same day\. It is in an uptrend, dipped /);
  });

  it('a stretched night with both patterns plays Pullback and Resume, as a found night does', () => {
    const said = read(altered(ROWS.T6p, { patternsSatisfied: ['breakout', 'pullback_resume'] }));
    expect([said.code, said.pattern, said.lastStep]).toEqual(['T6', 'pullback_resume', 5]);
  });
});

// ── rule 4: every number in a line is a stored number ───────────────────────

/** Where each price of a line stands on the row: this test's own table, not the mapping's. */
const ON_ROW = {
  tf1: { close: 'tf1/close', sma20: 'tf1/sma20', sma50: 'tf1/sma50', high20: 'tf1/high20_prior', extension_limit: 'tf1/extension_guard' },
  dv1: { close: 'dv1/close', sma50: 'dv1/sma50', high20: 'dv1/high20_prior' },
  ct1: { close: 'ct1/close', low: 'ct1/low', floor: 'ct1/low20_prior', average_20: 'ct1/sma20' },
};
const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** What a sentence says against its row: every text that stands where a placeholder stood, each compared. Returns what differs. */
function numbersApart(row, code, sentence) {
  const family = familyOf(row);
  const template = lineFor(row, code);
  const names = [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  const shape = new RegExp(`^${template.split(/\{\w+\}/).map(literal).join('(.+?)')}$`);
  const found = shape.exec(sentence.replace('Setup on Mon Dec 21 and a breakout on the same day.', 'Setup on Mon Dec 21.'));
  if (!found) return ['the sentence is not its line with the placeholders filled'];
  const apart = [];
  names.forEach((name, i) => {
    const text = found[i + 1];
    if (name === 'day') { if (row.session !== '2026-12-21' || text !== 'Mon Dec 21') apart.push(`${name}: ${text}`); return; }
    if (name === 'sector') { if (text !== STOCK_UNIVERSE[row.sectorId].name) apart.push(`${name}: ${text}`); return; }
    if (name === 'why') { if (!Object.values(NOT_JUDGED_WHY).includes(text)) apart.push(`${name}: ${text}`); return; }
    if (name === 'gap') {
      // cut to one decimal: the text's tenths are the whole tenths of a percent the close is above the floor
      const [close, floor] = [millionths(row.readings['ct1/close'].value), millionths(row.readings['ct1/low20_prior'].value)];
      const tenths = /^\d+\.\d$/.test(text) ? BigInt(text.replace('.', '')) : -1n;
      if (!(tenths > 0n && tenths * floor <= 1000n * (close - floor) && 1000n * (close - floor) < (tenths + 1n) * floor)) apart.push(`${name}: ${text}`);
      return;
    }
    if (name === 'volume_floor') {
      // the multiple the row was made with: its stored floor over its stored usual volume. Held to one part in a billion
      // and not to the last digit: on real rows the floating-point product can miss the stored floor by that digit (the
      // practice run met 14 such rows), and another multiple is parts in a hundred away.
      const [usual, floor] = [row.readings[`${family}/volume_avg20_prior`].value, row.readings[`${family}/volume_floor`].value];
      if (!/^\d+\.\d$/.test(text) || !(Math.abs(Number(text) * usual - floor) <= floor * 1e-9)) apart.push(`${name}: ${text}`);
      return;
    }
    if (name === 'volume_multiple') {
      // cut to one decimal: the text's tenths are the whole tenths of volume over usual volume
      const [volume, usual] = [row.readings[`${family}/volume`].value, row.readings[`${family}/volume_avg20_prior`].value];
      const tenths = Math.round(Number(text) * 10);
      if (!/^\d+\.\d$/.test(text) || !(tenths * usual <= 10 * volume && 10 * volume < (tenths + 1) * usual)) apart.push(`${name}: ${text}`);
      return;
    }
    const stored = name === 'stop' || name === 'target' ? row.levels[name] : row.readings[ON_ROW[family][name]].value;
    const shown = Number(text.replace(/[$,]/g, ''));
    if (!/^\$[\d,]+\.\d\d$/.test(text) || typeof stored !== 'number' || Math.abs(shown - stored) > 0.005 + 1e-9 || text !== priceText(stored)) apart.push(`${name}: ${text} against ${stored}`);
  });
  return apart;
}

describe('every number in every sentence is a stored number of its row (rule 4)', () => {
  it('each sentence above, placeholder by placeholder, against the row it was read from', () => {
    let compared = 0;
    for (const [name, , , code, , , , line] of SAID) {
      expect(numbersApart(ROWS[name], code, line), `${name} ${code}`).toEqual([]);
      compared += [...lineFor(ROWS[name], code).matchAll(/\{(\w+)\}/g)].length;
    }
    // the first two families' and the shared lines': 71, and the night's day in 28 of the sentences, twice in two of them (T9 and
    // D8). The Contrarian's: 7 in each of four R1, 5 in each of two R2 and in R9 (its day twice), 4 in each of three B1 and 3 in each
    // of the two that say no number for the gap, 2 in each of three B2 and 3 in each of two B3, which is 73; and 1, 2 and 2 in its N2
    // and two N3
    expect(compared).toBe(101 + 73 + 5);
  });
  it('planted: a gap one tenth off, rounded up, or said as nothing is caught, and so is another trend', () => {
    const b1 = SAID.find((s) => s[0] === 'B1')[7]; // 0.3 over 49.8 is 0.602…%
    expect(numbersApart(ROWS.B1, 'B1', b1)).toEqual([]);
    for (const planted of ['0.7', '0.5', '0.60', '1', '0.0', '-0.6']) expect(numbersApart(ROWS.B1, 'B1', b1.replace('0.6%', `${planted}%`)), planted).toEqual([`gap: ${planted}`]);
    expect(numbersApart(ROWS.B1t, 'B1', b1.replace('$50.10', '$49.82').replace('0.6%', '0.0%'))).toEqual(['the sentence is not its line with the placeholders filled']);
    const r1 = SAID.find((s) => s[0] === 'R1')[7];
    for (const other of ['It is in an uptrend, dipped', 'It is in no clear trend, dipped', 'It dipped']) expect(numbersApart(ROWS.R1, 'R1', r1.replace('It is in a downtrend, dipped', other)), other).toEqual(['the sentence is not its line with the placeholders filled']);
  });
  it('planted: one cent, one tenth, another sector or another number in a sentence is caught', () => {
    const t1 = SAID[0][7];
    const d1 = SAID.find((s) => s[3] === 'D1')[7];
    const t5 = SAID.find((s) => s[0] === 'T5a')[7];
    expect(numbersApart(ROWS.T1, 'T1', t1)).toEqual([]);
    for (const [was, planted] of [['Mon Dec 21', 'Tue Dec 22'], ['Mon Dec 21', 'Dec 21'], ['$96.75', '$96.76'], ['$96.75', '$96.74'], ['$97.55', '$97.56'], ['$108.40', '$108.41'], ['$100.40', '$100.4'], ['$100.40', '100.40']]) expect(numbersApart(ROWS.T1, 'T1', t1.replace(was, planted)), planted).toHaveLength(1);
    expect(numbersApart(ROWS.D1, 'D1', d1.replace('Technology', 'Financials'))).toHaveLength(1);
    expect(numbersApart(ROWS.D1, 'D1', d1.replace('$91.65', '$91.64'))).toHaveLength(1);
    // 1.46 times is 1.4: the rounded 1.5 is caught, and so is a floor that is not the row's
    expect(numbersApart(ROWS.T5a, 'T5', t5.replace('on 1.4 times', 'on 1.5 times'))).toHaveLength(1);
    expect(numbersApart(ROWS.T5a, 'T5', t5.replace('at least 1.5.', 'at least 1.4.'))).toHaveLength(1);
    expect(numbersApart(ROWS.T1, 'T1', `${t1} It also rose 4%.`)).toHaveLength(1);
    expect(numbersApart(ROWS.T1, 'T1', `It rose 4%. ${t1}`)).toEqual(['the sentence is not its line with the placeholders filled']);
  });
  it('each fact of the answer is the row\'s own number, and says where on the row it was read', () => {
    let facts = 0;
    for (const [name, cover] of SAID) {
      const row = ROWS[name];
      for (const [placeholder, fact] of Object.entries(read(row, cover).facts)) {
        facts += 1;
        if (fact.from.length === 1 && fact.from[0].startsWith('readings.')) expect(fact.value, `${name} ${placeholder}`).toBe(row.readings[fact.from[0].slice('readings.'.length)].value);
        else if (fact.from[0].startsWith('levels.')) expect(fact.value, `${name} ${placeholder}`).toBe(row.levels[fact.from[0].slice('levels.'.length)]);
        else if (placeholder === 'day') expect([fact.value, fact.text, fact.from], name).toEqual([row.session, 'Mon Dec 21', ['session']]);
        else if (placeholder === 'sector') expect([fact.value, fact.from]).toEqual([STOCK_UNIVERSE[row.sectorId].name, ['sectorId', 'code:api/_utils/rankingConfig.js']]);
        else if (placeholder === 'why') expect(fact.from, name).toEqual([cover === SECTOR_NOT_KNOWN ? 'cover.unknown' : 'why']);
        else if (placeholder === 'gap') expect([fact, `${fact.value.toFixed(1)}`], name).toEqual([{ value: Number(fact.text), text: fact.text, from: ['readings.ct1/close', 'readings.ct1/low20_prior'], how: 'cut_to_one_decimal' }, fact.text]);
        else expect([placeholder, fact.from, typeof fact.how]).toEqual([placeholder, expect.arrayContaining([`readings.${familyOf(row)}/volume_avg20_prior`]), 'string']);
        expect(typeof fact.text).toBe('string');
      }
    }
    // one fewer than the texts above for each of the three sentences that say their day twice
    expect(facts).toBe(101 + 73 + 5 - 3);
    // the facts of a line are the places it holds and no other: a night whose line says no number for its gap has no such fact
    for (const [name, cover, , code] of SAID) expect(Object.keys(read(ROWS[name], cover).facts).sort(), name).toEqual([...new Set([...lineFor(ROWS[name], code).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort());
  });
  it('the stop and the target of a found setup are the row\'s own levels: the line and the drawing read one stored number', () => {
    for (const [name, cover, answer, code] of SAID) {
      const row = ROWS[name];
      const said = read(row, cover);
      if (['T1', 'T2', 'D1', 'D2', 'R1', 'R2'].includes(code)) {
        expect(answer).toBe('found');
        expect(said.levels).toEqual({ rule: row.levels.rule, stop: row.levels.stop, target: row.levels.target });
        if (said.facts.stop) expect([said.facts.stop.value, said.facts.target.value]).toEqual([said.levels.stop, said.levels.target]);
        else expect([said.levels.target, said.notKnown]).toEqual([null, [{ what: 'target', why: code === 'R2' ? 'average_not_above_close' : 'prior_high_not_above_close' }]]);
      } else expect(said.levels, `${name} ${code}`).toBe(null);
    }
    expect(read(ROWS.T1).levels).toEqual({ rule: 'pullback-resume-levels/v0.1', stop: 96.7459, target: 108.4 });
    // Each is read from the row's levels and from nowhere else. On the scan's rows the target equals the 20-session high
    // reading, so a row whose levels differ from every reading tells the two apart (the battery's F23)
    for (const [name, cover] of [['T1', null], ['D1', NOT_COVERED], ['R1', null]]) {
      const row = ROWS[name];
      const plain = read(row, cover);
      expect([plain.facts.stop.from, plain.facts.target.from], name).toEqual([['levels.stop'], ['levels.target']]);
      const moved = read(altered(row, { levels: { ...row.levels, stop: 77.77, target: 111.11 } }), cover);
      expect(moved.line.endsWith('The stop would sit at $77.77 and the target at $111.11.'), name).toBe(true);
      expect([moved.levels.stop, moved.levels.target, moved.facts.stop.value, moved.facts.target.value], name).toEqual([77.77, 111.11, 77.77, 111.11]);
    }
    expect(read(ROWS.D1, NOT_COVERED).levels).toEqual({ rule: 'first-close-above-levels/v0.1', stop: 91.646, target: 104 });
    // a found setup with no levels says why, and one of a covered sector draws nothing
    expect([read(ROWS.T3).notKnown, read(ROWS.T9).notKnown, read(ROWS.D8, NOT_COVERED).notKnown, read(ROWS.R9).notKnown]).toEqual([[{ what: 'levels', why: 'no_levels_rule_for_breakout' }], [{ what: 'levels', why: 'no_levels' }], [{ what: 'levels', why: 'no_levels' }], [{ what: 'levels', why: 'no_levels' }]]);
    expect(read(ROWS.R1).levels).toEqual({ rule: 'failed-breakdown-levels/v0.1', stop: 47.975, target: 53.805 });
  });
});

describe('the volume multiple never says what the row\'s own check did not (docs/BUILD_RULES.md §9)', () => {
  it('under the line it is cut, never rounded up to it; at the line it is the line', () => {
    expect([read(ROWS.T5).facts.volume_multiple, read(ROWS.T5a).facts.volume_multiple.text, read(ROWS.T5b).facts.volume_multiple.text]).toEqual([
      { value: 1.4, text: '1.4', from: ['readings.tf1/volume', 'readings.tf1/volume_avg20_prior'], how: 'cut_to_one_decimal' }, '1.4', '1.4',
    ]);
    expect(read(ROWS.T3at).facts.volume_multiple).toEqual({ value: 1.5, text: '1.5', from: ['readings.tf1/volume', 'readings.tf1/volume_avg20_prior'], how: 'cut_to_one_decimal' });
    expect(read(ROWS.T4).facts.volume_floor).toEqual({ value: 1.5, text: '1.5', from: ['readings.tf1/volume_floor', 'readings.tf1/volume_avg20_prior'], how: 'the_rules_multiple' });
  });
  it('a row whose check and whose two stored numbers part by a last digit is written by its check', () => {
    const volumeOf = (row, value) => altered(row, { readings: { ...row.readings, 'tf1/volume': { ...row.readings['tf1/volume'], value } } });
    // the row found the volume short, and the two numbers divide to 1.5 exactly
    const short = read(volumeOf(ROWS.T5, 1_500_000));
    expect([short.code, short.facts.volume_multiple.text, short.facts.volume_multiple.how]).toEqual(['T5', '1.4', 'held_to_the_rows_check']);
    expect(short.line).toContain('but on 1.4 times its usual volume. A breakout needs at least 1.5.');
    // the row found a breakout, and the two numbers divide to 1.49
    const enough = read(volumeOf(ROWS.T3, 1_490_000));
    expect([enough.code, enough.facts.volume_multiple.text, enough.facts.volume_multiple.how]).toEqual(['T3', '1.5', 'held_to_the_rows_check']);
  });
});

describe('the Contrarian\'s volume, the same way: its own check is read and nothing is compared again', () => {
  const volumeOf = (row, value) => altered(row, { readings: { ...row.readings, 'ct1/volume': { ...row.readings['ct1/volume'], value } } });
  it('under the line it is cut, never rounded up to it; at the line it is the line; the multiple is the rule\'s and never the stored shares', () => {
    expect([ROWS.B3, ROWS.B3a, ROWS.R1at, ROWS.R1].map((row) => read(row).facts.volume_multiple)).toEqual(['1.1', '1.1', '1.2', '1.3'].map((text) => (
      { value: Number(text), text, from: ['readings.ct1/volume', 'readings.ct1/volume_avg20_prior'], how: 'cut_to_one_decimal' })));
    expect(ROWS.B3.readings['ct1/volume_floor'].value).toBe(1_200_000);
    expect(read(ROWS.B3).facts.volume_floor).toEqual({ value: 1.2, text: '1.2', from: ['readings.ct1/volume_floor', 'readings.ct1/volume_avg20_prior'], how: 'the_rules_multiple' });
    expect(read(ROWS.B3).facts.volume_floor.value).toBe(ROWS.B3.scan.ruleSet.volumeMultiple);
  });
  it('a row whose check and whose two stored numbers part by one tenth is written by its check, whichever way it found', () => {
    // the row found the volume short, and the two numbers divide to 1.2 exactly
    const short = read(volumeOf(ROWS.B3, 1_200_000));
    expect([short.code, short.facts.volume_multiple.text, short.facts.volume_multiple.how]).toEqual(['B3', '1.1', 'held_to_the_rows_check']);
    // the row found a setup, and the two numbers divide to 1.19
    for (const [row, code] of [[ROWS.R1, 'R1'], [ROWS.R2, 'R2'], [ROWS.R9, 'R9']]) {
      const enough = read(volumeOf(row, 1_190_000));
      expect([enough.code, enough.facts.volume_multiple.text, enough.facts.volume_multiple.how]).toEqual([code, '1.2', 'held_to_the_rows_check']);
    }
  });
});

// ── rule 3: five answers, never merged ──────────────────────────────────────

describe('the trend a found setup is said in (version 5 of the lines)', () => {
  const trendOf = (row, reading) => altered(row, { readings: { ...row.readings, 'ct1/trend': reading } });
  const FOUND = [['R1', '$49.80 $48.30 $50.10 1.3 $47.98 $53.81', ['floor', 'low', 'close', 'volume_multiple', 'stop', 'target']], ['R2', '$47.40 $49.50 1.3 $49.03', ['floor', 'close', 'volume_multiple', 'average_20']], ['R9', '$2.51 $2.70 1.3', ['floor', 'close', 'volume_multiple']]];
  const filledFor = ([code, texts, names], trend) => put(found(code, trend), { day: 'Mon Dec 21', ...Object.fromEntries(texts.split(' ').map((text, i) => [names[i], text])) });

  it('is the evaluator\'s own word: on the same bars, a Trend Follower\'s row carries it as its regime, in all three trends', () => {
    const seen = new Set();
    const closes = [47.5, 48.5, 49.5, 50.1, 52, 54.5, 58];
    const bars = [cheapDipBars(), ...[dipBars, riseBars].flatMap((make) => closes.map((close) => make(S, { today: { close, high: close + 1 } })))];
    for (const b of bars) {
      const [tf, ct] = [tf1Row('CSCO', b), ct1Row('CSCO', b)];
      expect(ct.readings['ct1/trend'].value).toBe(tf.entry.regime);
      expect(ct.answer).not.toBe('not_judged');
      seen.add(tf.entry.regime);
    }
    expect([...seen].sort()).toEqual(['downtrend', 'no_trend', 'uptrend']);
    expect([ROWS.T1.entry.regime, ROWS.T7.entry.regime, ROWS.T8.entry.regime]).toEqual(['uptrend', 'no_trend', 'downtrend']);
  });
  it('each of the three words, on each of the three found lines, opens the line and changes nothing else of the answer', () => {
    for (const line of FOUND) {
      const row = ROWS[line[0]];
      const none = read(trendOf(row, undefined));
      for (const trend of ['uptrend', 'downtrend', 'no_trend']) {
        const said = read(trendOf(row, { value: trend, from: '2026-10-02', to: S }));
        expect(said.line, `${line[0]} ${trend}`).toBe(filledFor(line, trend));
        // the code, the steps' pattern, the levels, the numbers, the labels: all as with no trend. The trend is a word of the line alone
        expect({ ...said, line: null }).toEqual({ ...none, line: null });
      }
      expect(none.line).toBe(filledFor(line, 'not_known'));
    }
  });
  it('a trend that is not known, or a word that is none of the three, says today\'s sentence: version 4\'s, letter for letter', () => {
    const not = [
      { value: null, from: null, to: null, why: 'missing_fact' }, undefined, null, 'uptrend', {}, { value: 'unknown' }, { value: 'sideways' }, { value: 'Uptrend' }, { value: 'uptrend ' }, { value: '' },
      { value: 'toString' }, { value: 'constructor' }, { value: '__proto__' }, { value: 1 }, { value: true }, { value: ['uptrend'] }, { value: { uptrend: 1 } },
      // a reading that names a reason is no reading, whatever stands beside it
      { value: 'uptrend', from: null, to: S, why: 'not_trusted' },
    ];
    for (const [code, texts, names] of FOUND) {
      const today = put(VERSION_4.lines[code], { day: 'Mon Dec 21', ...Object.fromEntries(texts.split(' ').map((text, i) => [names[i], text])) });
      for (const reading of not) expect(read(trendOf(ROWS[code], reading)).line, `${code} ${JSON.stringify(reading)}`).toBe(today);
    }
  });
  it('the scan makes no judged row without one: a price that cannot be used, on any session of the window, is not judged', () => {
    for (let i = 0; i < 55; i += 1) {
      for (const field of ['close', 'low']) {
        const row = ct1Row('CSCO', dipBars(S, { patch: (b) => { b[i][field] = 0; } }));
        expect([row.answer, row.readings['ct1/trend'].value], `${field} of session ${i}`).toEqual(['not_judged', null]);
      }
    }
  });
  it('reaches no other line: not the Contrarian\'s other lines, and no line of the Trend Follower or the Diversifier', () => {
    let read3 = 0;
    for (const [name, cover, , code] of SAID) {
      if (code in FOUND_ENDS) continue;
      const row = ROWS[name];
      const plain = read(row, cover);
      for (const trend of ['uptrend', 'downtrend', 'no_trend']) expect(read(trendOf(row, { value: trend, from: S, to: S }), cover), `${name} ${trend}`).toEqual(plain);
      read3 += 1;
    }
    expect(read3).toBe(SAID.length - 7);
  });
});

describe('how near its floor a night with no dip closed (version 5 of the lines)', () => {
  const closing = (close, floor = 49.8) => altered(ROWS.B1, { readings: { ...ROWS.B1.readings, 'ct1/close': { ...ROWS.B1.readings['ct1/close'], value: close }, 'ct1/low20_prior': { ...ROWS.B1.readings['ct1/low20_prior'], value: floor } } });
  it.each([
    // the plan thread's own numbers. Its page says 1.3%; cut and never rounded up, 1.2993…% is 1.2
    [76.4, 75.42, 'It closed at $76.40 on Mon Dec 21, 1.2% above its $75.42 floor, and never dipped under it.'],
    [100.1, 100, 'It closed at $100.10 on Mon Dec 21, 0.1% above its $100.00 floor, and never dipped under it.'],
    [51.99, 50, 'It closed at $51.99 on Mon Dec 21, 3.9% above its $50.00 floor, and never dipped under it.'],
    [112.5, 100, 'It closed at $112.50 on Mon Dec 21, 12.5% above its $100.00 floor, and never dipped under it.'],
    [49.8, 49.8, 'It closed at $49.80 on Mon Dec 21, at its $49.80 floor, and never dipped under it.'],
    [49.84, 49.8, 'It closed at $49.84 on Mon Dec 21, less than 0.1% above its $49.80 floor, and never dipped under it.'],
    // above the floor by less than a cent: both prices are written to the cent, and the words are still the row's own numbers'
    [49.8001, 49.8, 'It closed at $49.80 on Mon Dec 21, less than 0.1% above its $49.80 floor, and never dipped under it.'],
  ])('a close of %s over a floor of %s: %s', (close, floor, words) => {
    expect(read(closing(close, floor)).line).toBe(`Nothing yet. ${words} I am looking for a dip under that floor that closes back above it on active volume.`);
  });
  it('is never "0.0%", and the line is said of no close under its floor: such a row is not understood', () => {
    for (let k = 0; k <= 200; k += 1) expect(read(closing(Number((49.8 + k / 1000).toFixed(3)))).line, `${k}`).toMatch(k === 0 ? /, at its \$49\.80 floor,/ : k < 50 ? /, less than 0\.1% above its / : /, 0\.[1-4]% above its /);
    // the row as the scan writes it from bars that cannot be, a close under the day's own low; and by a hair
    const odd = ct1Row('ORCL', dipBars(S, { today: { low: 49.9, close: 49.7 } }));
    expect([odd.answer, odd.failed]).toEqual(['nothing_yet', 'no_undercut']);
    for (const row of [odd, closing(49.7), closing(49.7999999)]) {
      const said = read(row);
      expect([said.answer, said.code, said.line, said.reason, said.facts, said.notKnown]).toEqual(['not_judged', null, null, ROW_NOT_UNDERSTOOD, {}, [{ what: 'gap', why: ROW_NOT_UNDERSTOOD }]]);
    }
  });
  it('is said of no other line: B2 and B3 are version 4\'s, whatever the close', () => {
    for (const name of ['B2', 'B2at', 'B2q', 'B3', 'B3a']) expect([read(ROWS[name]).line.includes('%'), 'gap' in read(ROWS[name]).facts], name).toEqual([false, false]);
    expect([READ_LINES.B2, READ_LINES.B3]).toEqual([VERSION_4.lines.B2, VERSION_4.lines.B3]);
  });
});

describe('the five answers are never merged (rule 3)', () => {
  const all = SAID.map(([name, cover]) => [ROWS[name], read(ROWS[name], cover)]);

  it('found is the row\'s setup; waiting and nothing yet are a judged row; not judged is the row that could not be judged', () => {
    for (const [row, said] of all) {
      if (said.answer === 'found') expect(row.answer).toBe('setup');
      if (said.answer === 'waiting') expect(row.answer).toBe('nothing_yet');
      if (said.answer === 'nothing_yet') expect(['nothing_yet', 'setup']).toContain(row.answer);
      // not judged is the row that could not be judged, and one answer more that is made here: a Diversifier's setup
      // row whose join was not known
      if (said.reason === 'cover_not_known') expect([said.answer, row.answer, familyOf(row)]).toEqual(['not_judged', 'setup', 'dv1']);
      else expect(said.answer === 'not_judged').toBe(row.answer === 'not_judged');
    }
    expect(new Set(all.map(([, said]) => said.answer))).toEqual(new Set(['found', 'waiting', 'nothing_yet', 'not_judged']));
  });
  it('not judged is never shown as nothing yet: its word and its line say so, with no pattern and no levels', () => {
    const notJudged = all.filter(([row]) => row.answer === 'not_judged');
    expect(notJudged).toHaveLength(17);
    for (const [, said] of notJudged) {
      expect([said.word, said.pattern, said.lastStep, said.levels]).toEqual(['Not judged', null, null, null]);
      expect(said.line.startsWith('Not judged')).toBe(true);
      expect(said.line).not.toMatch(/Nothing yet|Waiting|Setup/);
      expect(said.notKnown[0]).toEqual({ what: 'setup', why: said.reason });
    }
    // and no sentence of the other answers opens with its words
    for (const [, said] of all.filter(([, s]) => s.answer !== 'not_judged')) expect(said.line.startsWith('Not judged')).toBe(false);
    // the one not judged that is made here, from a setup row whose join was not known, is said the same way
    const made = all.filter(([row, s]) => s.answer === 'not_judged' && row.answer !== 'not_judged');
    expect(made.map(([row, s]) => [row.answer, s.reason, s.word, s.pattern, s.lastStep, s.levels, s.line.startsWith('Not judged on Mon Dec 21.')])).toEqual(Array.from({ length: 3 }, () => ['setup', 'cover_not_known', 'Not judged', null, null, null, true]));
  });
  it('waiting is made here: only T4, T5, T6 and D4, and the row keeps its own answer', () => {
    expect([...new Set(all.filter(([, said]) => said.answer === 'waiting').map(([, said]) => said.code))].sort()).toEqual(['D4', 'T4', 'T5', 'T6']);
    for (const name of ['T4', 'T5', 'T6', 'D4']) {
      const before = JSON.stringify(ROWS[name]);
      read(ROWS[name], NOT_COVERED);
      expect(JSON.stringify(ROWS[name])).toBe(before);
      expect(ROWS[name].answer).toBe('nothing_yet');
    }
  });
  it('not computed yet is its own answer, with no word and no line: no finished night, and a night with no row for the stock', () => {
    const none = readOf({ family: 'tf1', symbol: 'AAPL', door: NO_NIGHT });
    expect(none).toEqual({
      family: 'tf1', symbol: 'AAPL', night: null, rowId: null, answer: 'not_computed_yet', word: null, code: null, reason: 'no_finished_night', line: null, facts: {}, checks: [], sectorFund: null,
      notKnown: [{ what: 'row', why: 'no_finished_night' }], levels: null, labels: ['Look only'], pattern: null, lastStep: null, versions: { read: 'archetype-read/1', lines: 'archetype-read-lines/5', scan: null },
    });
    const noRow = readOf({ family: 'dv1', symbol: 'CSCO', door: NO_ROW, cover: NOT_COVERED });
    expect([noRow.answer, noRow.reason, noRow.night, noRow.line, noRow.word, noRow.labels]).toEqual(['not_computed_yet', 'no_row_that_night', S, null, null, BOTH_LABELS]);
  });
  it('a row made by another version of the scan or of the family\'s rules is not read: not computed yet, never a line', () => {
    const scanOf = (row, patch) => altered(row, { scan: { ...structuredClone(row.scan), ...patch } });
    const others = [
      read(scanOf(ROWS.T1, { version: 'setup-scan/v2' })),
      read(scanOf(ROWS.T1, { ruleSet: { ...ROWS.T1.scan.ruleSet, thresholdsHash: '000000000000' } })),
      read(scanOf(ROWS.T1, { ruleSet: { ...ROWS.T1.scan.ruleSet, setupVersion: 'tf-setup-v2' } })),
      read(scanOf(ROWS.T1, { ruleSet: { ...ROWS.T1.scan.ruleSet, added: 1 } })),
      read(scanOf(ROWS.D1, { ruleSet: { setupVersion: 'dv-setup-v1', windows: { average: 60, high: 20, range: 14, strength: 20 } } }), NOT_COVERED),
      read(scanOf(ROWS.D1, { ruleSet: { setupVersion: 'dv-setup-v2', windows: { average: 50, high: 20, range: 14, strength: 20 } } }), NOT_COVERED),
      read(scanOf(ROWS.D1, { ruleSet: ROWS.T1.scan.ruleSet }), NOT_COVERED),
      // the Contrarian's lines say its windows and its multiple: a row of any other is not read, setup or not
      ...[ROWS.R1, ROWS.B3].flatMap((row) => [
        { volumeMultiple: 1.5 }, { setupVersion: 'ct-setup-v2' }, { sessions: 60 }, { windows: { ...row.scan.ruleSet.windows, floor: 10 } }, { windows: { ...row.scan.ruleSet.windows, average: 50 } },
      ].map((patch) => read(scanOf(row, { ruleSet: { ...row.scan.ruleSet, ...patch } })))),
      read(altered(ROWS.T1, { scan: null })),
      read(scanOf(ROWS.short, { version: 'setup-scan/v2' })),
    ];
    for (const said of others) expect([said.answer, said.reason, said.code, said.line, said.word, said.levels]).toEqual(['not_computed_yet', 'rule_version_unknown', null, null, null, null]);
    // the levels' rule and the two lists may move without the lines changing: such a row is still read
    expect(read(scanOf(ROWS.T1, { listVersion: 'another', notTrustedVersion: 'not-trusted/2' })).code).toBe('T1');
    // and the rule set in another key order is the same rule set
    expect(read(scanOf(ROWS.D1, { ruleSet: { windows: { strength: 20, range: 14, high: 20, average: 50 }, setupVersion: 'dv-setup-v1' } }), NOT_COVERED).code).toBe('D1');
  });
});

// ── a row the folder cannot read says nothing ───────────────────────────────

describe('a row this folder does not understand says nothing: not judged, with no code and no line', () => {
  const nothingSaid = (said) => {
    expect([said.answer, said.code, said.line, said.reason, said.levels, said.pattern, said.lastStep, said.facts, said.checks]).toEqual(['not_judged', null, null, ROW_NOT_UNDERSTOOD, null, null, null, {}, []]);
    // and it still carries its family's labels: every read carries "Look only" (rule 6; the review's T-5)
    expect(said.labels).toEqual(said.family === 'tf1' ? ['Look only'] : BOTH_LABELS);
  };
  const readingsOf = (row, name, reading) => altered(row, { readings: { ...row.readings, [name]: reading } });

  it('a row of another stock, night or family, or no row at all behind a "computed"', () => {
    nothingSaid(readOf({ family: 'tf1', symbol: 'MSFT', door: doorOf(ROWS.T1) }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: { state: 'computed', night: '2026-12-22', row: ROWS.T1 } }));
    nothingSaid(readOf({ family: 'dv1', symbol: 'AAPL', door: doorOf(ROWS.T1), cover: NOT_COVERED }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'CSCO', door: doorOf(ROWS.D1) }));
    nothingSaid(readOf({ family: 'ct1', symbol: 'CSCO', door: doorOf(ROWS.D1) }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'CSCO', door: doorOf(ROWS.R1) }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: { state: 'computed', night: S, row: null } }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: { state: 'computed', night: null, row: ROWS.T1 } }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: doorOf(altered(ROWS.T1, { id: `${S}_AAPL_tf2` })) }));
    // each of the three says so alone: a row whose id is right and whose own symbol, or own session, is another's (the battery's R09, R10)
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: doorOf(altered(ROWS.T1, { symbol: 'MSFT' })) }));
    nothingSaid(readOf({ family: 'tf1', symbol: 'AAPL', door: { state: 'computed', night: S, row: altered(ROWS.T1, { session: '2026-12-18' }) } }));
    nothingSaid(readOf({ family: 'dv1', symbol: 'CSCO', door: doorOf(altered(ROWS.D1, { symbol: 'MSFT' })), cover: NOT_COVERED }));
  });
  it('a row of a night that is no day of the calendar, judged or not: also one whose line names no day', () => {
    const never = '2026-02-30';
    for (const row of [ROWS.T1, ROWS.split, ROWS.gap, ROWS.short]) {
      const said = altered(row, { session: never, id: row.id.replace(S, never) });
      expect(readOf({ family: 'tf1', symbol: row.symbol, door: doorOf(row) }).code).not.toBeNull();
      nothingSaid(readOf({ family: 'tf1', symbol: row.symbol, door: { state: 'computed', night: never, row: said } }));
    }
  });
  it.each([
    ['an answer the scan does not give', altered(ROWS.T1, { answer: 'maybe' })],
    ['a setup of a pattern with no line', altered(ROWS.T3, { pattern: 'gap_and_go', patternsSatisfied: ['gap_and_go'] })],
    ['a setup with no pattern held', altered(ROWS.T1, { patternsSatisfied: [] })],
    ['a breakout with levels', altered(ROWS.T3, { levels: ROWS.T1.levels, levelsWhy: null })],
    ['a breakout whose levels are missing for another reason', altered(ROWS.T3, { levelsWhy: 'no_levels' })],
    ['a pullback with no levels and no reason', altered(ROWS.T1, { levels: null, levelsWhy: null })],
    ['a pullback with no levels for the breakout\'s reason', altered(ROWS.T1, { levels: null, levelsWhy: 'no_levels_rule_for_breakout' })],
    ['a kind of "nothing yet" the Trend Follower has no line for', altered(ROWS.T4, { failed: 'too_quiet' })],
    ['no setup, with neither breakout check failed', altered(ROWS.T4, { failedChecks: [{ id: 'pullback_touch', pattern: 'pullback_resume' }] })],
    ['no setup, the close under the high and the average touched', altered(ROWS.T4, { failedChecks: [{ id: 'breakout_close', pattern: 'breakout' }, { id: 'pullback_close', pattern: 'pullback_resume' }] })],
    ['a regime the evaluator does not name', altered(ROWS.T7, { entry: { ...ROWS.T7.entry, regime: 'sideways' } })],
    ['a regime failure in an uptrend', altered(ROWS.T7, { entry: { ...ROWS.T7.entry, regime: 'uptrend' } })],
    ['stretched, with no pattern held', altered(ROWS.T6, { patternsSatisfied: [] })],
    ['the failed checks not a list', altered(ROWS.T4, { failedChecks: null })],
  ])('tf1: %s', (_what, row) => {
    nothingSaid(read(row));
  });
  it.each([
    ['a setup of another pattern', altered(ROWS.D1, { pattern: 'pullback_resume' })],
    ['a setup with a failed check', altered(ROWS.D1, { failedChecks: [{ id: 'ahead_of_sector_fund', pattern: 'first_close_above_average' }] })],
    ['a setup with no sector fund', altered(ROWS.D1, { sectorFund: null })],
    ['a setup with no levels and no reason', altered(ROWS.D1, { levels: null, levelsWhy: null })],
    ['a kind the Diversifier has no line for', altered(ROWS.D4, { failed: 'too_quiet' })],
    ['a kind its checks do not make: waiting by name, behind its fund by its checks', altered(ROWS.D4, { failedChecks: ROWS.D5.failedChecks })],
    ['a kind its checks do not make: already above by name, under the average by its checks', altered(ROWS.D6, { failedChecks: ROWS.D4.failedChecks })],
    ['a kind its checks do not make: behind by name, ahead by its checks', altered(ROWS.D7, { failedChecks: ROWS.D6.failedChecks })],
    ['nothing yet, with no check failed', altered(ROWS.D5, { failedChecks: [] })],
    ['an answer the scan does not give', altered(ROWS.D1, { answer: 'found' })],
  ])('dv1: %s', (_what, row) => {
    nothingSaid(read(row, NOT_COVERED));
    nothingSaid(read(row, TECHNOLOGY));
  });
  const failed = (...ids) => ids.map((id) => ({ id, pattern: 'failed_breakdown_reclaim' }));
  it.each([
    ['a setup of another pattern', altered(ROWS.R1, { pattern: 'first_close_above_average' })],
    ['a setup of no pattern', altered(ROWS.R1, { pattern: null })],
    ['a setup with a failed check', altered(ROWS.R1, { failedChecks: failed('volume_floor') })],
    ['a setup with no levels and no reason', altered(ROWS.R1, { levels: null, levelsWhy: null })],
    ['a setup with no levels for the breakout\'s reason', altered(ROWS.R9, { levelsWhy: 'no_levels_rule_for_breakout' })],
    ['a setup whose levels are not there at all', altered(ROWS.R1, { levels: undefined })],
    ['no target, for the other families\' reason', altered(ROWS.R2, { levels: { ...ROWS.R2.levels, targetWhy: 'prior_high_not_above_close' } })],
    ['no target, and no reason', altered(ROWS.R2, { levels: { ...ROWS.R2.levels, targetWhy: null } })],
    ['a kind the Contrarian has no line for', altered(ROWS.B1, { failed: 'too_quiet' })],
    ['no kind at all', altered(ROWS.B1, { failed: null })],
    ['never dipped by name, closed under it by its checks', altered(ROWS.B1, { failedChecks: failed('reclaim') })],
    ['still broken by name, never dipped by its checks', altered(ROWS.B2, { failedChecks: failed('undercut', 'reclaim') })],
    ['quiet by name, still broken by its checks', altered(ROWS.B3, { failedChecks: failed('reclaim', 'volume_floor') })],
    ['still broken by name, only quiet by its checks', altered(ROWS.B2, { failedChecks: failed('volume_floor') })],
    ['nothing yet, with no check failed', altered(ROWS.B1, { failedChecks: [] })],
    ['nothing yet, for a check this mapping does not know', altered(ROWS.B1, { failedChecks: failed('a_check_added_later') })],
    ['the failed checks not a list', altered(ROWS.B2, { failedChecks: null })],
    ['a setup the row calls waiting', altered(ROWS.R1, { answer: 'waiting' })],
    ['a waiting night, which this pattern has none of, whatever its checks say', altered(ROWS.B2, { answer: 'waiting' })],
    ['an answer the scan does not give', altered(ROWS.B3, { answer: 'maybe' })],
  ])('ct1: %s', (_what, row) => {
    nothingSaid(read(row));
  });
  it('ct1: the first check that failed is by the scan\'s order and not by the list\'s', () => {
    expect(ROWS.B1q.failedChecks.map((c) => c.id)).toEqual(['undercut', 'volume_floor']);
    expect(read(altered(ROWS.B1q, { failedChecks: [...ROWS.B1q.failedChecks].reverse() })).code).toBe('B1');
    expect(read(altered(ROWS.B2q, { failedChecks: [...ROWS.B2q.failedChecks].reverse() })).code).toBe('B2');
  });
  it('a line whose number is not on the row is not said, and the answer names what was missing', () => {
    const cases = [
      [readingsOf(ROWS.T1, 'tf1/sma20', { value: null, from: null, to: null, why: 'missing_fact' }), ['sma20']],
      [readingsOf(ROWS.T1, 'tf1/close', { value: 100.4, from: S, to: S, why: 'not_trusted' }), ['close']],
      [readingsOf(ROWS.T1, 'tf1/close', { value: '100.40', from: S, to: S }), ['close']],
      [readingsOf(ROWS.T1, 'tf1/close', undefined), ['close']],
      [altered(ROWS.T1, { readings: {} }), ['sma20', 'close']],
      [altered(ROWS.T1, { readings: null }), ['sma20', 'close']],
      [altered(ROWS.T1, { levels: { ...ROWS.T1.levels, stop: null } }), ['stop']],
      [altered(ROWS.T1, { levels: { ...ROWS.T1.levels, target: Number.NaN } }), ['target']],
      [readingsOf(ROWS.T3, 'tf1/volume_avg20_prior', { value: 0, from: S, to: S }), ['volume_multiple']],
      [readingsOf(ROWS.T3, 'tf1/volume', { value: null, from: S, to: S, why: 'missing_fact' }), ['volume_multiple']],
      // a row made with another multiple: its stored floor is not 1.5 times its usual volume
      [readingsOf(ROWS.T4, 'tf1/volume_floor', { value: 2_000_000, from: S, to: S }), ['volume_floor']],
      [readingsOf(ROWS.T5, 'tf1/volume_floor', { value: 1_500_000.5, from: S, to: S }), ['volume_floor']],
      [readingsOf(ROWS.T6, 'tf1/extension_guard', { value: null, from: null, to: null, why: 'missing_fact' }), ['extension_limit']],
      [readingsOf(ROWS.T7, 'tf1/sma50', { value: Number.POSITIVE_INFINITY, from: S, to: S }), ['sma50']],
      // a price at or under zero is no price the scan stores (the review's B-4)
      [readingsOf(ROWS.T6, 'tf1/close', { value: -1, from: S, to: S }), ['close']],
      [readingsOf(ROWS.T1, 'tf1/sma20', { value: 0, from: S, to: S }), ['sma20']],
      [altered(ROWS.T1, { levels: { ...ROWS.T1.levels, stop: 0 } }), ['stop']],
      [altered(ROWS.T1, { levels: { ...ROWS.T1.levels, target: -5 } }), ['target']],
      // a volume that says more than one tenth against the row's own check contradicts the row (the review's B-3)
      [readingsOf(ROWS.T3, 'tf1/volume', { value: 500_000, from: S, to: S }), ['volume_multiple']],
      [readingsOf(ROWS.T3, 'tf1/volume', { value: 1_399_999, from: S, to: S }), ['volume_multiple']],
      [readingsOf(ROWS.T5, 'tf1/volume', { value: 5_000_000, from: S, to: S }), ['volume_multiple']],
      [readingsOf(ROWS.T5, 'tf1/volume', { value: 1_600_000, from: S, to: S }), ['volume_multiple']],
      // the Contrarian's, each number of each line
      ...[['R1', 'ct1/low20_prior', 'floor'], ['R1', 'ct1/close', 'close'], ['R1', 'ct1/low', 'low'], ['R2', 'ct1/sma20', 'average_20'], ['R9', 'ct1/low20_prior', 'floor'],
        ['B2', 'ct1/low20_prior', 'floor'], ['B2', 'ct1/close', 'close'], ['B3', 'ct1/low20_prior', 'floor'], ['B3', 'ct1/volume', 'volume_multiple'], ['R1', 'ct1/volume', 'volume_multiple']].map(([name, at, what]) => [
        readingsOf(ROWS[name], at, { value: null, from: null, to: null, why: 'missing_fact' }), [what]]),
      // B1's close and its floor are each a price of the line and a half of its gap
      [readingsOf(ROWS.B1, 'ct1/close', { value: null, from: null, to: null, why: 'missing_fact' }), ['close', 'gap']],
      [readingsOf(ROWS.B1, 'ct1/low20_prior', { value: null, from: null, to: null, why: 'missing_fact' }), ['gap', 'floor']],
      [readingsOf(ROWS.B1, 'ct1/low20_prior', { value: 0, from: S, to: S }), ['gap', 'floor']],
      [altered(ROWS.R1, { levels: { ...ROWS.R1.levels, stop: null } }), ['stop']],
      [altered(ROWS.R1, { levels: { ...ROWS.R1.levels, target: 0 } }), ['target']],
      [readingsOf(ROWS.B3, 'ct1/volume_floor', { value: 1_500_000, from: S, to: S }), ['volume_floor']],
      [readingsOf(ROWS.B3, 'ct1/volume', { value: 1_300_000, from: S, to: S }), ['volume_multiple']],
      [readingsOf(ROWS.R1, 'ct1/volume', { value: 1_000_000, from: S, to: S }), ['volume_multiple']],
    ];
    for (const [row, missing] of cases) {
      const said = read(row);
      nothingSaid(said);
      expect(said.notKnown).toEqual(missing.map((what) => ({ what, why: ROW_NOT_UNDERSTOOD })));
    }
    const dv = [
      [altered(ROWS.D1, { sectorId: 'XL?' }), NOT_COVERED, ['sector']],
      [altered(ROWS.D1, { sectorId: 'toString' }), NOT_COVERED, ['sector']],
      [altered(ROWS.D1, { sectorId: null }), TECHNOLOGY, ['sector']],
      [readingsOf(ROWS.D4, 'dv1/sma50', { value: null, from: null, to: null, why: 'missing_fact' }), NOT_COVERED, ['sma50']],
      [readingsOf(ROWS.D2, 'dv1/high20_prior', { value: null, from: null, to: null, why: 'missing_fact' }), NOT_COVERED, ['high20']],
    ];
    for (const [row, cover, missing] of dv) expect(read(row, cover).notKnown).toEqual(missing.map((what) => ({ what, why: ROW_NOT_UNDERSTOOD })));
  });
  it('levels that are not the row\'s own shape are not drawn and nothing is said', () => {
    nothingSaid(read(altered(ROWS.T2, { levels: { ...ROWS.T2.levels, stop: 'low' } })));
    nothingSaid(read(altered(ROWS.T2, { levels: { ...ROWS.T2.levels, rule: null } })));
    nothingSaid(read(altered(ROWS.D2, { levels: { ...ROWS.D2.levels, stop: null } }), NOT_COVERED));
    nothingSaid(read(altered(ROWS.T1, { levels: 'none' })));
    nothingSaid(read(altered(ROWS.R2, { levels: { ...ROWS.R2.levels, stop: 'low' } })));
    nothingSaid(read(altered(ROWS.R1, { levels: 'none' })));
  });
  it('a row that could not be judged and gives no reason says nothing either', () => {
    nothingSaid(read(altered(ROWS.gap, { why: null })));
    nothingSaid(read(altered(ROWS.gap, { why: '' })));
  });
  it('what the caller hands in wrongly is the caller\'s error, never an answer', () => {
    expect(() => readOf({ family: 'cn1', symbol: 'AAPL', door: doorOf(ROWS.T1) })).toThrow(/no family with a mapping/);
    expect(() => readOf({ family: 'toString', symbol: 'AAPL', door: doorOf(ROWS.T1) })).toThrow(/no family with a mapping/);
    expect(() => readOf({ family: 'tf1', symbol: '', door: doorOf(ROWS.T1) })).toThrow(/one symbol/);
    expect(() => readOf({ family: 'tf1', symbol: 'AAPL', door: null })).toThrow(/read door/);
    expect(() => readOf({ family: 'tf1', symbol: 'AAPL', door: { state: 'found', night: S, row: ROWS.T1 } })).toThrow(/read door/);
    expect(() => readOf({ family: 'dv1', symbol: 'CSCO', door: doorOf(ROWS.D1) })).toThrow(/takes the join/);
    expect(() => readOf({ family: 'dv1', symbol: 'CSCO', door: doorOf(ROWS.D1), cover: { funds: 'XLK' } })).toThrow(/takes the join/);
  });
});

// ── rule 11: the answer's shape; sameness ───────────────────────────────────

/** A copy with every map's keys in the opposite order, as another store might hand a document back. */
const reversed = (v) => (Array.isArray(v) ? v.map(reversed) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reversed(x)])) : v);
const deepFrozen = (v) => { if (v !== null && typeof v === 'object') { Object.values(v).forEach(deepFrozen); Object.freeze(v); } return v; };

describe('the structured answer (rule 11)', () => {
  it('holds these fields in this order, and nothing else, whatever the answer', () => {
    const fields = ['family', 'symbol', 'night', 'rowId', 'answer', 'word', 'code', 'reason', 'line', 'facts', 'checks', 'sectorFund', 'notKnown', 'levels', 'labels', 'pattern', 'lastStep', 'versions'];
    for (const [name, cover] of SAID) expect(Object.keys(read(ROWS[name], cover))).toEqual(fields);
    expect(Object.keys(readOf({ family: 'tf1', symbol: 'AAPL', door: NO_NIGHT }))).toEqual(fields);
    expect(Object.keys(read(altered(ROWS.T1, { answer: 'maybe' })))).toEqual(fields);
  });
  it('names the night, the family and the versions it was made by: this folder\'s two, and the row\'s own', () => {
    expect(read(ROWS.T1).versions).toEqual({ read: 'archetype-read/1', lines: 'archetype-read-lines/5', scan: ROWS.T1.scan });
    expect(read(ROWS.D1, NOT_COVERED).versions.scan).toEqual({ version: 'setup-scan/v1', ruleSet: { setupVersion: 'dv-setup-v1', windows: { average: 50, high: 20, range: 14, strength: 20 } }, levelsRule: 'first-close-above-levels/v0.1', listVersion: ROWS.D1.scan.listVersion, notTrustedVersion: 'not-trusted/1' });
    expect([read(ROWS.T1).family, read(ROWS.D1, NOT_COVERED).family, read(ROWS.T1).night]).toEqual(['tf1', 'dv1', S]);
  });
  it('carries "Look only" on every answer, and the label about results beside the Diversifier\'s and the Contrarian\'s', () => {
    for (const [name, cover] of SAID) expect(read(ROWS[name], cover).labels).toEqual(familyOf(ROWS[name]) === 'tf1' ? ['Look only'] : BOTH_LABELS);
    // the answers with no line carry them too: not computed yet, made by other rules, not understood
    const quiet = [
      readOf({ family: 'tf1', symbol: 'AAPL', door: NO_NIGHT }), readOf({ family: 'tf1', symbol: 'AAPL', door: NO_ROW }),
      read(altered(ROWS.T1, { scan: null })), read(altered(ROWS.T1, { answer: 'maybe' })), read(altered(ROWS.T1, { readings: {} })),
    ];
    for (const said of quiet) expect([said.line, said.labels]).toEqual([null, ['Look only']]);
    const quietDv = [readOf({ family: 'dv1', symbol: 'CSCO', door: NO_ROW, cover: NOT_COVERED }), read(altered(ROWS.D1, { answer: 'maybe' }), NOT_COVERED)];
    const quietCt = [readOf({ family: 'ct1', symbol: 'CSCO', door: NO_NIGHT }), read(altered(ROWS.R1, { scan: null })), read(altered(ROWS.R1, { answer: 'maybe' }))];
    for (const said of [...quietDv, ...quietCt]) expect([said.line, said.labels]).toEqual([null, BOTH_LABELS]);
  });
  it('carries the row\'s own stored checks and its sector fund: what the row decided on, as the scan stored it (the review\'s E-3)', () => {
    for (const [name, cover] of SAID) {
      const row = ROWS[name];
      const said = read(row, cover);
      expect(said.sectorFund, name).toBe(row.sectorFund);
      // on a row that could not be judged the checks mean nothing (the lines file, section 13): none is carried
      if (row.answer === 'not_judged') { expect(said.checks, name).toEqual([]); continue; }
      expect(said.checks, name).toEqual(row.entry.checks.map((c) => ({ id: c.id, holds: c.result, lhs: c.lhs, op: c.op, rhs: c.rhs })));
      expect(said.checks.length, name).toBeGreaterThan(2);
    }
    // the checks that tell two lines apart are there by the scan's own names, each with what it compared
    expect(read(ROWS.T4).checks.filter((c) => ['breakout_close', 'pullback_touch'].includes(c.id))).toEqual([
      { id: 'breakout_close', holds: false, lhs: 100.4, op: '>=', rhs: 101.6 }, { id: 'pullback_touch', holds: false, lhs: 98.3, op: '<=', rhs: 97.55 },
    ]);
    expect(read(ROWS.D5, NOT_COVERED).checks.map((c) => [c.id, c.holds])).toEqual([['close_above_average', false], ['prior_close_at_or_under_average', true], ['ahead_of_sector_fund', false]]);
    // carried, never judged again: a row with no checks, or with one that cannot be read, loses that entry and no line
    const none = read(altered(ROWS.T8, { entry: { ...ROWS.T8.entry, checks: null } }));
    expect([none.code, none.checks]).toEqual(['T8', []]);
    const odd = read(altered(ROWS.T8, { entry: { ...ROWS.T8.entry, checks: [null, { id: 'x' }, { id: '', result: true }, { id: 'y', result: true, lhs: 'a', op: 7, rhs: [1, 'b'] }, { id: 'z', result: false, lhs: [1, 2], op: '<', rhs: 3 }] } }));
    expect([odd.code, odd.checks]).toEqual(['T8', [{ id: 'y', holds: true, lhs: null, op: null, rhs: null }, { id: 'z', holds: false, lhs: [1, 2], op: '<', rhs: 3 }]]);
    // an answer that read no row carries none, and no fund
    const noNight = readOf({ family: 'tf1', symbol: 'AAPL', door: NO_NIGHT });
    expect([noNight.checks, noNight.sectorFund]).toEqual([[], null]);
  });
  it('is frozen all the way down, and shares nothing with the row', () => {
    const row = structuredClone(ROWS.T1);
    const said = read(row);
    const thawed = (v) => v !== null && typeof v === 'object' && (!Object.isFrozen(v) || Object.values(v).some(thawed));
    expect(thawed(said)).toBe(false);
    expect(Object.isFrozen(row)).toBe(false);
    expect(Object.isFrozen(row.scan)).toBe(false);
    expect(Object.isFrozen(row.levels)).toBe(false);
  });
  it('can be rebuilt from the stored row alone: the row as JSON, read again, gives the same answer', () => {
    for (const [name, cover] of SAID) expect(read(JSON.parse(JSON.stringify(ROWS[name])), cover)).toEqual(read(ROWS[name], cover));
  });
});

describe('the same stored row gives the same answer and the same sentence, every time (the prompt\'s proof 3)', () => {
  it('twice, and as bytes', () => {
    for (const [name, cover] of SAID) expect(JSON.stringify(read(ROWS[name], cover))).toBe(JSON.stringify(read(ROWS[name], cover)));
  });
  it('with every map of the row in the opposite key order', () => {
    for (const [name, cover] of SAID) {
      const turned = reversed(ROWS[name]);
      expect(Object.keys(turned)[0]).not.toBe(Object.keys(ROWS[name])[0]);
      expect(JSON.stringify(read(turned, cover))).toBe(JSON.stringify(read(ROWS[name], cover)));
    }
  });
  it('with the row frozen: nothing is written to it', () => {
    for (const [name, cover] of SAID) {
      const row = deepFrozen(structuredClone(ROWS[name]));
      expect(JSON.stringify(read(row, cover))).toBe(JSON.stringify(read(ROWS[name], cover)));
    }
  });
  it('with the join\'s funds in any order, and with funds of other sectors beside them', () => {
    const one = JSON.stringify(read(ROWS.D1, { funds: ['XLE', 'XLF', 'XLK'] }));
    expect(JSON.stringify(read(ROWS.D1, { funds: ['XLK', 'XLF', 'XLE'] }))).toBe(one);
    expect(JSON.stringify(read(ROWS.D1, { funds: ['XLK'] }))).toBe(one);
    expect(JSON.stringify(read(ROWS.D1, { funds: ['XLF', 'XLE'] }))).toBe(JSON.stringify(read(ROWS.D1, NOT_COVERED)));
  });
});

// ── a plan's stocks, the join, the whole read (rules 7, 9 and 10) ────────────

/** A fixture row as another stock's: for the plan's rows, where which stock it is matters and its prices do not. */
const as = (row, symbol) => altered(row, { symbol, id: `${row.session}_${symbol}_${familyOf(row)}` });
const PLAN = Object.freeze({
  planId: 'plan-1', userId: 'player-1', status: 'following', health: 'on_track',
  choice: { symbol: 'AAPL', name: 'Apple' },
  research: { candidates: [{ symbol: 'AAPL' }, { symbol: 'MSFT' }, { symbol: 'NVDA' }], fields: { peers: { items: [{ symbol: 'MSFT' }, { symbol: 'ORCL' }, { symbol: 'AAPL' }] } } },
});
const TF_DOORS = () => new Map([['AAPL', doorOf(ROWS.T1)], ['MSFT', doorOf(as(ROWS.T4, 'MSFT'))], ['NVDA', NO_ROW], ['ORCL', doorOf(as(ROWS.gap, 'ORCL'))]]);
const CT_DOORS = () => new Map([['AAPL', doorOf(as(ROWS.R1, 'AAPL'))], ['MSFT', doorOf(ROWS.B2)], ['NVDA', NO_ROW], ['ORCL', doorOf(as(ROWS.ctVolume, 'ORCL'))]]);
const DV_DOORS = () => new Map([['AAPL', doorOf(as(ROWS.D1, 'AAPL'))], ['MSFT', doorOf(as(ROWS.D4, 'MSFT'))], ['NVDA', doorOf(as(ROWS.D2, 'NVDA'))], ['ORCL', doorOf(as(ROWS.fundGap, 'ORCL'))]]);

describe('a plan\'s stocks', () => {
  it('the plan\'s stock, research\'s other candidates, then the peers, each once and in that order', () => {
    expect(stocksOfPlan(PLAN)).toEqual([{ symbol: 'AAPL', as: 'stock' }, { symbol: 'MSFT', as: 'candidate' }, { symbol: 'NVDA', as: 'candidate' }, { symbol: 'ORCL', as: 'peer' }]);
  });
  it('a plan with no research names its stock alone; one that names no stock names nothing', () => {
    expect(stocksOfPlan({ choice: { symbol: 'KO' } })).toEqual([{ symbol: 'KO', as: 'stock' }]);
    expect(stocksOfPlan({ choice: { symbol: 'KO' }, research: { candidates: 'KO', fields: { peers: { items: [null, {}, { symbol: '' }, { symbol: 7 }, { symbol: 'PEP' }] } } } })).toEqual([{ symbol: 'KO', as: 'stock' }, { symbol: 'PEP', as: 'peer' }]);
    for (const plan of [null, undefined, {}, { choice: {} }, { choice: { symbol: '' } }, { choice: { symbol: 5 } }]) expect(stocksOfPlan(plan)).toBe(null);
  });
  it('a symbol no row can be read for: such a stock names no plan to read, and such a candidate or peer is left out (the review\'s C-3)', () => {
    // a row's id is {night}_{symbol}_{family}: a slash, a space or an underscore would name another document or none
    for (const symbol of ['A/B', 'A/B/C', 'A B', 'AAPL_tf1', 'aapl', ' AAPL', 'AAPL ', '.A', '-A', 'TOOLONGSYMBOL1', 'A\nB']) {
      expect(stocksOfPlan({ choice: { symbol } }), symbol).toBe(null);
      expect(stocksOfPlan({ choice: { symbol: 'CSCO' }, research: { candidates: [{ symbol }], fields: { peers: { items: [{ symbol }, { symbol: 'ORCL' }] } } } }), symbol).toEqual([{ symbol: 'CSCO', as: 'stock' }, { symbol: 'ORCL', as: 'peer' }]);
    }
    for (const symbol of ['BRK-B', 'BF.B', 'A', 'GOOGL', '3M', 'ABCDEFGHIJKL']) expect(stocksOfPlan({ choice: { symbol } }), symbol).toEqual([{ symbol, as: 'stock' }]);
  });
});

describe('the join: "covered" (rule 9)', () => {
  const plans = [
    { planId: 'plan-1', symbol: 'CSCO', status: 'following' }, // the plan being read
    { planId: 'plan-2', symbol: 'JPM', status: 'following' },
    { planId: 'plan-3', symbol: 'XOM', status: 'ended' },
    { planId: 'plan-4', symbol: 'GS', status: 'following' },
    { planId: 'plan-5', symbol: null, status: 'following' },
    { planId: 'plan-6', symbol: 'NOROW', status: 'following' },
    { planId: 'plan-7', symbol: 'JPM', status: 'following' }, // a second plan on one stock
  ];
  /** A fixture row as `symbol`'s, in the sector of `fund`: what the join reads of a row is whose it is and its fund. */
  const rowIn = (row, symbol, fund) => altered(row, { symbol, id: `${row.session}_${symbol}_dv1`, sectorFund: fund, sectorId: fund });
  const doors = (over = {}) => new Map(Object.entries({ JPM: doorOf(rowIn(ROWS.D5, 'JPM', 'XLF')), GS: doorOf(ROWS.D7), NOROW: NO_ROW, ...over }));
  const me = { planId: 'plan-1' };

  it('the stocks it reads are those of the player\'s other followed plans, each once', () => {
    expect(coverStocksOf({ plan: me, plans })).toEqual(['GS', 'JPM', 'NOROW']);
    expect(coverStocksOf({ plan: { planId: 'plan-2' }, plans })).toEqual(['CSCO', 'GS', 'JPM', 'NOROW']); // plan-7 is another plan on JPM
    expect(coverStocksOf({ plan: me, plans: [plans[0]] })).toEqual([]);
  });
  it('a sector is covered when another of the player\'s followed plans is in it, by the sector fund on the scan\'s own row of its stock', () => {
    expect([ROWS.D7.symbol, ROWS.D7.sectorFund, sectorFundOf('GS'), sectorFundOf('JPM'), sectorFundOf('CSCO')]).toEqual(['GS', 'XLF', 'XLF', 'XLF', 'XLK']);
    expect(coverOf({ plan: me, plans, doors: doors() })).toEqual({ funds: ['XLF'], plans: 4, unknown: ['NOROW'] });
    // and the found setup of a stock in that sector reads D3, of another sector D1
    const cover = coverOf({ plan: me, plans, doors: doors() });
    // (one plan's sector was not known here, so a setup in a sector no known plan covers is not judged)
    expect([read(rowIn(ROWS.D1, 'BAC', 'XLF'), cover).code, read(ROWS.D1, cover).code, read(ROWS.D1, { ...cover, unknown: [] }).code]).toEqual(['D3', 'N3', 'D1']);
  });
  it('a row carries its sector fund whatever its answer: a plan whose stock was not judged tonight still covers its sector', () => {
    for (const row of [ROWS.dvShort, ROWS.dvSplit, ROWS.fundGap, ROWS.D1, ROWS.D4, ROWS.D6]) {
      expect(coverOf({ plan: me, plans, doors: doors({ JPM: doorOf(rowIn(row, 'JPM', 'XLE')), GS: doorOf(rowIn(row, 'GS', 'XLE')) }) })).toEqual({ funds: ['XLE'], plans: 4, unknown: ['NOROW'] });
    }
    for (const name of ['dvShort', 'dvSplit', 'fundNotHeld', 'fundGap', 'fundSplit']) expect([ROWS[name].answer, ROWS[name].sectorFund]).toEqual(['not_judged', 'XLK']);
  });
  it('a plan whose stock has no row the join can read covers nothing, and is named as not known', () => {
    const none = [NO_ROW, NO_NIGHT, { state: 'computed', night: S, row: null }, doorOf(ROWS.D7), doorOf(altered(rowIn(ROWS.D5, 'JPM', 'XLF'), { sectorFund: null })), doorOf(altered(rowIn(ROWS.D5, 'JPM', 'XLF'), { sectorFund: '' })), null, undefined];
    for (const door of none) expect(coverOf({ plan: me, plans, doors: doors({ JPM: door }) })).toEqual({ funds: ['XLF'], plans: 4, unknown: ['JPM', 'NOROW'] });
    expect(coverOf({ plan: me, plans, doors: doors({ JPM: NO_ROW, GS: NO_ROW }) })).toEqual({ funds: [], plans: 4, unknown: ['GS', 'JPM', 'NOROW'] });
  });
  it('covered is by the row\'s sector fund, the one the scan uses, and not by the sector\'s id (the battery\'s F14)', () => {
    // on today's list a sector's id and its fund are spelled alike; were Technology's fund another, the fund decides
    const moved = altered(ROWS.D1, { sectorFund: 'VGT' });
    expect([ROWS.D1.sectorId, ROWS.D1.sectorFund, moved.sectorId]).toEqual(['XLK', 'XLK', 'XLK']);
    expect([read(moved, { funds: ['VGT'] }).code, read(moved, { funds: ['XLK'] }).code, read(ROWS.D1, { funds: ['XLK'] }).code, read(ROWS.D1, { funds: ['VGT'] }).code]).toEqual(['D3', 'D1', 'D3', 'D1']);
    expect(read(moved, { funds: ['VGT'] }).line).toBe('The price setup was there on Mon Dec 21, but your plans already cover Technology. I add what is missing, so this one is not for me.');
    expect(read(moved, { funds: ['VGT'] }).sectorFund).toBe('VGT');
  });
  it('a followed plan whose symbol no row can be read for is not read, and is named as not known (the review\'s C-3)', () => {
    const odd = [...plans, { planId: 'plan-8', symbol: 'A/B', status: 'following' }, { planId: 'plan-9', symbol: 'x y', status: 'following' }, { planId: 'plan-10', symbol: 'A/B', status: 'following' }];
    expect(coverStocksOf({ plan: me, plans: odd })).toEqual(['GS', 'JPM', 'NOROW']);
    expect(coverOf({ plan: me, plans: odd, doors: doors() })).toEqual({ funds: ['XLF'], plans: 7, unknown: ['A/B', 'NOROW', 'x y'] });
    // an ended plan with such a symbol is no followed plan: it is not named
    expect(coverOf({ plan: me, plans: [...plans, { planId: 'plan-8', symbol: 'A/B', status: 'ended' }], doors: doors() }).unknown).toEqual(['NOROW']);
  });
  it('the plan itself covers nothing, an ended plan covers nothing, and with one plan and no others nothing is covered', () => {
    const all = doors({ CSCO: doorOf(ROWS.D1), XOM: doorOf(rowIn(ROWS.D5, 'XOM', 'XLE')) });
    expect(coverOf({ plan: me, plans: [plans[0]], doors: all })).toEqual({ funds: [], plans: 0, unknown: [] });
    expect(coverOf({ plan: me, plans: [plans[0], plans[2]], doors: all })).toEqual({ funds: [], plans: 0, unknown: [] });
    expect(coverOf({ plan: me, plans: [], doors: new Map() })).toEqual({ funds: [], plans: 0, unknown: [] });
    // read from another plan, the first one covers its sector
    expect(coverOf({ plan: { planId: 'plan-2' }, plans, doors: all }).funds).toEqual(['XLF', 'XLK']);
  });
  it('the same whatever order the plans and the rows come in, and a fund is named once', () => {
    const one = coverOf({ plan: me, plans, doors: doors() });
    expect(coverOf({ plan: me, plans: [...plans].reverse(), doors: new Map([...doors()].reverse()) })).toEqual(one);
    expect(one.funds).toEqual(['XLF']);
  });
  it('the caller hands in the plan, the plans and the read door\'s answer for each of those stocks', () => {
    expect(() => coverOf({ plan: {}, plans, doors: doors() })).toThrow(/the join takes the plan/);
    expect(() => coverOf({ plan: me, plans: null, doors: doors() })).toThrow(/the join takes the plan/);
    expect(() => coverOf({ plan: me, plans })).toThrow(/the join takes the read door's answers/);
    expect(() => coverOf({ plan: me, plans, doors: { JPM: NO_ROW } })).toThrow(/the join takes the read door's answers/);
    expect(() => coverOf({ plan: me, plans, doors: new Map([['JPM', NO_ROW]]) })).toThrow(/no read door answer was handed in for GS/);
    expect(() => coverStocksOf({ plan: {}, plans })).toThrow(/the join takes the plan/);
  });
  it('when the join could not read a followed plan\'s sector, a setup row is not judged: no line says "which your plans do not cover", and nothing plays or is drawn', () => {
    const unknown = { funds: [], plans: 1, unknown: ['NOROW'] };
    for (const name of ['D1', 'D2', 'D8']) {
      const said = read(ROWS[name], unknown);
      expect([said.answer, said.word, said.code, said.reason, said.line, said.levels, said.pattern, said.lastStep]).toEqual(['not_judged', 'Not judged', 'N3', 'cover_not_known', 'Not judged on Mon Dec 21. A reading is missing: the sector of another plan you follow.', null, null, null]);
      expect(said.notKnown).toEqual([{ what: 'cover', why: 'a_followed_plan_has_no_row' }]);
      expect(said.facts).toEqual({ day: { value: S, text: 'Mon Dec 21', from: ['session'] }, why: { value: 'another_plans_sector', text: 'the sector of another plan you follow', from: ['cover.unknown'] } });
      expect(said.line).not.toMatch(/do not cover|Setup on/);
    }
    // covered by a plan the join did read, the answer is D3 whatever else was not known
    const known = read(ROWS.D1, { funds: ['XLK'], plans: 2, unknown: ['NOROW'] });
    expect([known.code, known.notKnown]).toEqual(['D3', []]);
    // a row that is no setup never rested on the join
    for (const name of ['D4', 'D5', 'D6', 'D7', 'dvShort', 'fundGap']) expect(read(ROWS[name], unknown)).toEqual(read(ROWS[name], NOT_COVERED));
    // with every plan's sector read, the found line is said
    expect([read(ROWS.D1, { funds: [], unknown: [] }).code, read(ROWS.D1, { funds: [] }).code, read(ROWS.D1, { funds: [], unknown: null }).code]).toEqual(['D1', 'D1', 'D1']);
    // and the Trend Follower's read takes no join: nothing of this reaches it
    expect(readOf({ family: 'tf1', symbol: 'AAPL', door: doorOf(ROWS.T1), cover: unknown }).code).toBe('T1');
  });
});

describe('the archetype\'s read for a plan', () => {
  it('a Trend Follower gets the Trend Follower\'s read of each stock, and each says what it is to the plan', () => {
    const read1 = planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: TF_DOORS() });
    expect({ ...read1, stocks: null }).toEqual({ version: 'archetype-read/1', lines: 'archetype-read-lines/5', planId: 'plan-1', state: 'read', why: null, archetype: 'momentum_chaser', family: 'tf1', labels: ['Look only'], cover: null, stocks: null });
    expect(read1.stocks.map((s) => [s.as, s.symbol, s.family, s.answer, s.code])).toEqual([
      ['stock', 'AAPL', 'tf1', 'found', 'T1'], ['candidate', 'MSFT', 'tf1', 'waiting', 'T4'], ['candidate', 'NVDA', 'tf1', 'not_computed_yet', null], ['peer', 'ORCL', 'tf1', 'not_judged', 'N3'],
    ]);
    expect(Object.keys(read1.stocks[0])[0]).toBe('as');
    expect(read1.stocks[0]).toEqual({ as: 'stock', ...readOf({ family: 'tf1', symbol: 'AAPL', door: doorOf(ROWS.T1) }) });
  });
  it('a Diversifier gets the Diversifier\'s, with the join: with no other plan nothing is covered and D3 never shows, for a peer in the plan\'s own sector either', () => {
    const alone = planReadOf({ archetype: 'diversifier', plan: PLAN, doors: DV_DOORS(), cover: NOT_COVERED });
    expect([alone.family, alone.labels, alone.cover]).toEqual(['dv1', BOTH_LABELS, { funds: [], plans: null, unknown: [] }]);
    expect(alone.stocks.map((s) => [s.as, s.symbol, s.code])).toEqual([['stock', 'AAPL', 'D1'], ['candidate', 'MSFT', 'D4'], ['candidate', 'NVDA', 'D2'], ['peer', 'ORCL', 'N3']]);
    const covered = planReadOf({ archetype: 'diversifier', plan: PLAN, doors: DV_DOORS(), cover: { funds: ['XLK'], plans: 2, unknown: ['NOROW'] } });
    expect(covered.cover).toEqual({ funds: ['XLK'], plans: 2, unknown: ['NOROW'] });
    expect(covered.stocks.map((s) => [s.symbol, s.answer, s.code])).toEqual([['AAPL', 'nothing_yet', 'D3'], ['MSFT', 'waiting', 'D4'], ['NVDA', 'nothing_yet', 'D3'], ['ORCL', 'not_judged', 'N3']]);
    expect(() => planReadOf({ archetype: 'diversifier', plan: PLAN, doors: DV_DOORS() })).toThrow(/takes the join/);
  });
  it('a Contrarian gets the Contrarian\'s read of each stock, and no join: what the player\'s other plans cover changes nothing', () => {
    const doors = CT_DOORS();
    const ct = planReadOf({ archetype: 'contrarian', plan: PLAN, doors });
    expect({ ...ct, stocks: null }).toEqual({ version: 'archetype-read/1', lines: 'archetype-read-lines/5', planId: 'plan-1', state: 'read', why: null, archetype: 'contrarian', family: 'ct1', labels: BOTH_LABELS, cover: null, stocks: null });
    expect(ct.stocks.map((s) => [s.as, s.symbol, s.family, s.answer, s.code])).toEqual([
      ['stock', 'AAPL', 'ct1', 'found', 'R1'], ['candidate', 'MSFT', 'ct1', 'nothing_yet', 'B2'], ['candidate', 'NVDA', 'ct1', 'not_computed_yet', null], ['peer', 'ORCL', 'ct1', 'not_judged', 'N3'],
    ]);
    expect(planReadOf({ archetype: 'contrarian', plan: PLAN, doors, cover: TECHNOLOGY })).toEqual(ct);
  });
  it('one player, one archetype: a player is never read another family\'s rows (rule 7)', () => {
    // a Trend Follower handed the Diversifier's rows is told nothing of them, and the other way round
    const tf = planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: DV_DOORS() });
    expect(tf.stocks.map((s) => [s.family, s.code, s.line, s.reason])).toEqual(Array.from({ length: 4 }, () => ['tf1', null, null, 'row_not_understood']));
    const dv = planReadOf({ archetype: 'diversifier', plan: PLAN, doors: TF_DOORS(), cover: TECHNOLOGY });
    expect(dv.stocks.filter((s) => s.code !== null)).toEqual([]);
    expect(JSON.stringify(tf)).not.toMatch(/"D\d"|50-day average/);
    expect(JSON.stringify(tf)).not.toContain(LABELS.results);
    // and a Contrarian of either's, as either of the Contrarian's
    for (const [archetype, doors] of [['contrarian', TF_DOORS()], ['contrarian', DV_DOORS()], ['momentum_chaser', CT_DOORS()], ['diversifier', CT_DOORS()]]) {
      expect(planReadOf({ archetype, plan: PLAN, doors, cover: NOT_COVERED }).stocks.filter((s) => s.code !== null || s.line !== null), archetype).toEqual([]);
    }
  });
  it.each([
    ['analyst', 'archetype_has_no_family'], ['degen', 'archetype_has_no_family'], ['guardian', 'archetype_has_no_family'],
    ['Diversifier', 'archetype_has_no_family'], ['Contrarian', 'archetype_has_no_family'], ['tf1', 'archetype_has_no_family'], ['ct1', 'archetype_has_no_family'], ['toString', 'archetype_has_no_family'], ['', 'no_archetype'], ['  ', 'no_archetype'], [null, 'no_archetype'], [undefined, 'no_archetype'], [42, 'no_archetype'],
  ])('an archetype with no family on main (%j) answers `no_family` with no line at all', (archetype, why) => {
    const none = planReadOf({ archetype, plan: PLAN, doors: TF_DOORS(), cover: TECHNOLOGY });
    expect(none).toEqual({ version: 'archetype-read/1', lines: 'archetype-read-lines/5', planId: 'plan-1', state: 'no_family', why, archetype: typeof archetype === 'string' && archetype.trim() ? archetype : null, family: null, labels: [], cover: null, stocks: [] });
    // and it asks for no row: the doors are not needed
    expect(planReadOf({ archetype, plan: PLAN })).toEqual(none);
  });
  it('the plan\'s health and state change no answer: an ended plan gets the same plain lines (rule 10)', () => {
    const base = JSON.stringify(planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: TF_DOORS() }));
    const dvBase = JSON.stringify(planReadOf({ archetype: 'diversifier', plan: PLAN, doors: DV_DOORS(), cover: TECHNOLOGY }));
    for (const patch of [{ status: 'ended' }, { health: 'broken' }, { health: null, status: 'ended', endedAt: '2026-12-20T00:00:00.000Z' }, { health: 'needs_a_check', nextCheck: { date: '2026-12-24' }, story: [{ code: 'stopped' }] }]) {
      expect(JSON.stringify(planReadOf({ archetype: 'momentum_chaser', plan: { ...PLAN, ...patch }, doors: TF_DOORS() }))).toBe(base);
      expect(JSON.stringify(planReadOf({ archetype: 'diversifier', plan: { ...PLAN, ...patch }, doors: DV_DOORS(), cover: TECHNOLOGY }))).toBe(dvBase);
    }
  });
  it('each stock\'s answer is the same whatever order research listed the stocks in, and whatever order the rows arrived in', () => {
    const turned = { ...PLAN, research: { candidates: [...PLAN.research.candidates].reverse(), fields: { peers: { items: [...PLAN.research.fields.peers.items].reverse() } } } };
    const bySymbol = (r) => Object.fromEntries(r.stocks.map((s) => [s.symbol, JSON.stringify({ ...s, as: null })]));
    const one = planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: TF_DOORS() });
    expect(bySymbol(planReadOf({ archetype: 'momentum_chaser', plan: turned, doors: new Map([...TF_DOORS()].reverse()) }))).toEqual(bySymbol(one));
    expect(JSON.stringify(planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: new Map([...TF_DOORS()].reverse()) }))).toBe(JSON.stringify(one));
  });
  it('is frozen, and refuses a plan with no id or stock, and a stock with no door answer', () => {
    expect(Object.isFrozen(planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: TF_DOORS() }).stocks)).toBe(true);
    expect(() => planReadOf({ archetype: 'momentum_chaser', plan: { ...PLAN, planId: '' }, doors: TF_DOORS() })).toThrow(/no id or names no stock/);
    expect(() => planReadOf({ archetype: 'momentum_chaser', plan: { ...PLAN, choice: {} }, doors: TF_DOORS() })).toThrow(/no id or names no stock/);
    expect(() => planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: new Map([['AAPL', doorOf(ROWS.T1)]]) })).toThrow(/no read door answer was handed in for MSFT/);
    expect(() => planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: { AAPL: doorOf(ROWS.T1) } })).toThrow(/read door's answers/);
  });
});

describe('the answers are the model\'s names', () => {
  it('every answer a read gives is one of the five', () => {
    const five = Object.values(ANSWERS);
    expect(five).toEqual(['found', 'waiting', 'nothing_yet', 'not_judged', 'not_computed_yet']);
    for (const [name, cover] of SAID) expect(five).toContain(read(ROWS[name], cover).answer);
  });
});
