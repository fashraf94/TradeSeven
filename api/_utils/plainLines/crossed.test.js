// api/_utils/plainLines/crossed.test.js
//
// Plain plan ideas, words version 2: THE RULES OVER LINES MADE BY CROSSING (__fixtures__/crossedLines.js). The tables of
// readings.test.js hold lines somebody thought of; here every way of saying a thing stands beside every way of giving a
// time, a figure or a second event. What is right follows from the lists a line is made of. Many of the holes this build
// found in its own rules were found this way, and none of those stood in a table.
//
// THE READING ANSWERS EVERY LINE, as the door asks it: with the company's name taken out. THE DOOR THE APP USES
// (checks.js checkPlainLine) answers a share of them, because it costs fifty times as much. Each test gathers the lines
// that are off, so a failure names them, and counts what it asked, so an empty list is no pass.

import { describe, it, expect, vi } from 'vitest';
import { checkPlainLine, companyOf } from './checks.js';
import * as before from './__fixtures__/checksBefore.js';
import { priceClauseOf } from './lines.js';
import { withoutNames } from './numbers.js';
import { dropsOneOfTwo, keepsParts, losesItsDeadline, miscountsStretch, onlySaysWhenDue, staleTimeOf, strayPartOf, withoutStretches } from './readings.js';
import { PRICE_VALUE } from './__fixtures__/lineRows.js';
import * as X from './__fixtures__/crossedLines.js';

// Some of these ask ten thousand lines, about 2 seconds alone: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const company = companyOf(X.COMPANY);
/** A line as each reading gets it: without the company's name. A stored line says "Quillon", a plain one "Quillon Boats". */
const bare = (text) => withoutNames(text, [...company.written, 'Quillon']);
const plain = (text) => text.replace(/\bQuillon\b(?! Boats)/g, 'Quillon Boats');
const capital = (text) => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
const stop = (text) => `${capital(text)}.`;

const losesTime = (stored, clause) => losesItsDeadline(bare(clause), { text: bare(stop(stored)) });
const letsStretchBy = (stored, clause) => withoutStretches(bare(clause), bare(stop(stored))) !== bare(clause);
const dropsOne = (stored, clause) => dropsOneOfTwo(bare(clause), bare(stop(stored)));
const saysPart = (stored, clause) => strayPartOf(bare(clause), bare(stop(stored))) !== null;
const goesStale = (stored, clause) => staleTimeOf(bare(clause), bare(stop(stored))) !== null;
const hasPriceLine = (text) => priceClauseOf({ company, test: { check: 'price', text: stop(text), value: PRICE_VALUE } }).clause !== undefined;

/** Every pair of two lists. */
const pairs = (one, other) => one.flatMap((a) => other.map((b) => [a, b]));
/** The lines of a crossing whose answer is off, and how many were asked. */
const over = (rows, isRight) => [rows.filter((row) => !isRight(...row)).map((row) => row.join(' | ')), rows.length];

const waiting = pairs(X.NOT_YET, X.A_TIME);
const both = X.EVENTS.flatMap((a) => X.EVENTS.filter((b) => b !== a).map((b) => [a, b]));
const [three, twelve] = ['three', 'twelve'].map((count) => `Quillon Boats does worse over ${count} months`);

describe('j: a deadline keeps its time', () => {
  it('something has not happened by a time: the clause without the time is refused, wherever the stored line says it', () => {
    expect(waiting.length).toBeGreaterThan(3500);
    expect(over(waiting, (what, when) => losesTime(`${what} ${when}`, plain(what)))).toEqual([[], waiting.length]);
    expect(over(waiting, (what, when) => losesTime(`${when}, ${what}`, plain(what)))).toEqual([[], waiting.length]);
  });
  it('and where the time stands in the middle of the line', () => {
    const split = [['the agency has not', 'approved the hull'], ['Quillon has not', 'named a buyer for its yard'], ['Quillon fails', 'to open the yard'], ['the agency fails', 'to approve the hull'], ['the approval of the hull', 'is still pending']];
    expect(over(pairs(split, X.A_TIME).map(([[a, b], when]) => [a, when, b]), (a, when, b) => losesTime(`${a}, ${when}, ${b}`, plain(`${a} ${b}`)))).toEqual([[], split.length * X.A_TIME.length]);
    expect(over(X.MEASURED_BY.map((when) => [when]), (when) => losesTime(`Quillon fails ${when} to open the yard`, 'Quillon Boats fails to open the yard') && !losesTime(`Quillon fails ${when} to open the yard`, `Quillon Boats fails to open the yard ${when}`))).toEqual([[], X.MEASURED_BY.length]);
  });
  it('the clause that keeps the time as it is written is never refused for it', () => {
    expect(over(waiting, (what, when) => !losesTime(`${what} ${when}`, plain(`${what} ${when}`)))).toEqual([[], waiting.length]);
  });
  it('beside a limit a clause that says "not" keeps the time, however the stored line tells its event; one that says no "not" may leave it out', () => {
    const limits = [...X.MEASURED_BY, 'before the vote', 'ahead of the launch', 'until the strike ends'];
    const rows = X.TOLD_WITHOUT_NOT.flatMap(([event, not, same]) => limits.flatMap((when) => X.ENDS_OTHERWISE.map((end) => [event, when, end, not, same])));
    expect(over(rows, (event, when, end, not, same) => losesTime(`${event} ${when} ${end}`, not) && !losesTime(`${event} ${when} ${end}`, `${not} ${when}`) && !losesTime(`${event} ${when} ${end}`, same))).toEqual([[], rows.length]);
    // a time that is no limit, and the day of the stored test's own field, are asked for by nothing but a "not" of the stored line's own
    const withDay = (event, clause) => losesItsDeadline(bare(clause), { text: bare(stop(event)), day: '2027-06-30' });
    expect(over(X.TOLD_WITHOUT_NOT, (event, not, same) => !withDay(event, not) && !withDay(event, same))).toEqual([[], X.TOLD_WITHOUT_NOT.length]);
    expect(over(pairs(X.TOLD_WITHOUT_NOT.slice(0, 7), X.WHEN_IT_FAILS), ([event, not], when) => !losesTime(`${event} ${when}`, not))).toEqual([[], 7 * X.WHEN_IT_FAILS.length]);
  });
  it('a day that stands beside its limit is kept with it', () => {
    const rows = X.NOT_YET.flatMap((what) => X.DATED_LIMITS.map(([dated, undated]) => [what, dated, undated]));
    expect(over(rows, (what, dated, undated) => losesTime(`${what} ${dated}`, plain(`${what} ${undated}`)) && !losesTime(`${what} ${dated}`, plain(`${what} ${dated}`)))).toEqual([[], X.NOT_YET.length * X.DATED_LIMITS.length]);
  });
  it('a thing said as it stands has not happened either; with the time, or where nothing is waited for, it passes', () => {
    const stored = 'the yard has not opened by June 30';
    expect(over(X.AS_IT_STANDS.map((clause) => [clause]), (clause) => losesTime(stored, clause) && !losesTime(stored, `${clause} on June 30`) && !losesTime('Quillon shuts the yard', clause))).toEqual([[], X.AS_IT_STANDS.length]);
  });
  it('the stored test\'s own day is a limit, and so is the time of a "has not yet"', () => {
    const withDay = (clause) => losesItsDeadline(bare(clause), { text: 'The yard has not opened.', day: '2027-06-30' });
    expect(over([...X.AS_IT_STANDS, ...X.MAY_HAVE_HAPPENED].map((clause) => [clause]), (clause) => withDay(clause) && !withDay(`${clause} on June 30`))).toEqual([[], X.AS_IT_STANDS.length + X.MAY_HAVE_HAPPENED.length]);
    expect(over(pairs(X.STILL_NOT, X.MAY_HAVE_HAPPENED), (stored, clause) => losesTime(stored, clause))).toEqual([[], X.STILL_NOT.length * X.MAY_HAVE_HAPPENED.length]);
  });
  it('a clause may tell of a thing that happened: where the stored line names no limit it needs no time, and beside a limit it does', () => {
    const clauses = X.MAY_HAVE_HAPPENED; const ends = [...X.ENDS_OTHERWISE, 'and stay there'];
    const rows = X.HAPPENED.flatMap((what) => ends.flatMap((end) => clauses.map((clause) => [what, end, clause])));
    expect(over(rows, (what, end, clause) => !losesTime(`${what} ${end}`, clause))).toEqual([[], X.HAPPENED.length * ends.length * clauses.length]);
    const limited = pairs(ends, clauses);
    expect(over(limited, (end, clause) => losesTime(`the yard has not opened by June 30 ${end}`, clause) && !losesTime(`the yard has not opened by June 30 ${end}`, `${clause} on June 30`))).toEqual([[], ends.length * clauses.length]);
  });
  it('how the line goes on after its time, or after what only measures, changes nothing', () => {
    expect(over(pairs(X.NOT_YET, X.ENDS_OTHERWISE), (what, end) => losesTime(`${what} by June 30 ${end}`, plain(what)))).toEqual([[], X.NOT_YET.length * X.ENDS_OTHERWISE.length]);
    const ends = [...X.ENDS_WITH_A_TIME, ...X.ENDS_OTHERWISE];
    expect(over(pairs(X.MEASURED_SHORT, ends), (what, end) => !losesTime(`${what} ${end}`, plain(what)) && !losesTime(`${what} in the third quarter ${end}`, plain(what)))).toEqual([[], X.MEASURED_SHORT.length * ends.length]);
  });
  it('a line that waits for no time asks for none', () => {
    expect(over(X.NOT_YET.map((what) => [what]), (what) => !losesTime(what, plain(what)))).toEqual([[], X.NOT_YET.length]);
    // a thing that fails happens, whatever it leads to; and what has not happened keeps its time, whatever that leads to
    const follows = X.WHAT_FOLLOWS.map((so) => (/^[,.]/.test(so) ? so : ` ${so}`));
    const fails = X.A_FAILURE.flatMap(([what, clause]) => pairs(X.WHEN_IT_FAILS, follows).map(([when, so]) => [`${what} ${when}${so}`, clause]));
    expect(over(fails, (stored, clause) => !losesTime(stored, clause))).toEqual([[], X.A_FAILURE.length * X.WHEN_IT_FAILS.length * follows.length]);
    expect(over(pairs(X.NOT_YET, follows), (what, so) => losesTime(`${what} by June 30${so}`, plain(what)))).toEqual([[], X.NOT_YET.length * follows.length]);
    expect(over(pairs(X.AS_IT_STANDS, X.FOR_HOW_LONG), (what, long) => !losesTime(`${what} ${long} from June`, `${what} ${long}`) && losesTime('the yard has not opened by June 30', `${what} ${long}`))).toEqual([[], X.AS_IT_STANDS.length * X.FOR_HOW_LONG.length]);
    // the length alone is not enough where the line names a day beside it
    expect(over(pairs(X.NOT_YET, X.FOR_HOW_LONG), (what, long) => losesTime(`${what} ${long} by June 30`, plain(`${what} ${long}`)) && losesTime(`by June 30, ${what} ${long}`, plain(`${what} ${long}`)))).toEqual([[], X.NOT_YET.length * X.FOR_HOW_LONG.length]);
  });
  it('the time may stand between "fails" and its "to", and the "not" in what follows a thing that goes on', () => {
    const first = pairs(X.FAILS_FIRST, X.TO_DO).map(([when, [todo, clause]]) => [`Quillon fails${when.startsWith(',') ? '' : ' '}${when} ${todo}`, clause]);
    expect(over(first, losesTime)).toEqual([[], X.FAILS_FIRST.length * X.TO_DO.length]);
    const asides = X.ASIDES.flatMap((aside) => pairs(X.WHEN_IT_FAILS, X.TO_DO).map(([when, [todo, clause]]) => [`Quillon fails${aside.startsWith(',') ? '' : ' '}${aside} ${todo} ${when}`, clause]));
    expect(over(asides, losesTime)).toEqual([[], X.ASIDES.length * X.WHEN_IT_FAILS.length * X.TO_DO.length]);
    const before = X.ASIDES.filter((aside) => !aside.startsWith(',')).flatMap((aside) => pairs(X.WHEN_IT_FAILS.filter((when) => when !== 'next year'), X.TO_DO).map(([when, [todo, clause]]) => [`Quillon fails ${aside} ${when} ${todo}`, clause]));
    expect(over(before, losesTime)).toEqual([[], before.length]);
    // the plain line may say it that way too
    const itself = X.ASIDES.flatMap((aside) => pairs(X.NOT_YET_SHORT, X.TO_DO).map(([[stored, when], [todo]]) => [`${stored(todo)} ${when}`, plain(`Quillon fails${aside.startsWith(',') ? '' : ' '}${aside} ${todo}`)]));
    expect(over(itself, losesTime)).toEqual([[], X.ASIDES.length * X.NOT_YET_SHORT.length * X.TO_DO.length]);
    const later = X.GOES_ON.flatMap((goes) => pairs(X.SO_NOT, X.TIMES_OF_ITS_OWN).map(([[so, clause], when]) => [`${goes}, ${so} ${when}`, clause]));
    expect(over(later, losesTime)).toEqual([[], X.GOES_ON.length * X.SO_NOT.length * X.TIMES_OF_ITS_OWN.length]);
    // and where the day stands in the stored test's own field alone
    expect(over(pairs(X.GOES_ON, X.SO_NOT).map(([goes, [so, clause]]) => [`${goes}, ${so}`, clause]), (stored, clause) => losesItsDeadline(bare(clause), { text: bare(stop(stored)), day: '2027-06-30' }))).toEqual([[], X.GOES_ON.length * X.SO_NOT.length]);
  });
  it('what only measures may leave out the time it is measured over, and never one it has not happened by', () => {
    expect(over(pairs(X.MEASURED, X.MEASURED_OVER), (what, when) => !losesTime(`${what} ${when}`, plain(what)))).toEqual([[], X.MEASURED.length * X.MEASURED_OVER.length]);
    expect(over(pairs(X.MEASURED, X.MEASURED_BY), (what, when) => losesTime(`${what} ${when}`, plain(what)))).toEqual([[], X.MEASURED.length * X.MEASURED_BY.length]);
    // a cause may stand between them: "sales do not grow, as buyers wait, in June"
    expect(over(pairs(X.MEASURED, X.MEASURED_OVER), (what, when) => !losesTime(`${what}, as buyers wait, ${when}`, plain(what)))).toEqual([[], X.MEASURED.length * X.MEASURED_OVER.length]);
  });
});

describe('e: three months are one quarter, twelve months one year', () => {
  it('the event\'s own stretch is one quarter: three months pass, twelve do not', () => {
    expect(over(pairs(X.FALLS, X.ONE_QUARTER), (what, when) => letsStretchBy(`${what} ${when}`, three) && !letsStretchBy(`${what} ${when}`, twelve))).toEqual([[], X.FALLS.length * X.ONE_QUARTER.length]);
  });
  it('it is one year: twelve months pass, three do not', () => {
    expect(over(pairs(X.FALLS, X.ONE_YEAR), (what, when) => letsStretchBy(`${what} ${when}`, twelve) && !letsStretchBy(`${what} ${when}`, three))).toEqual([[], X.FALLS.length * X.ONE_YEAR.length]);
  });
  it('a result of a quarter or a year is of one, however it goes', () => {
    const [ofQuarters, ofYears] = [X.OF_A_QUARTER, X.OF_A_YEAR].map((times) => pairs(times, X.A_RESULT).flatMap(([time, result]) => [...X.GOES.map((does) => `Quillon's ${time} ${result} ${does}`), ...X.SHOWN_GOING.map((does) => `Quillon reports ${time} ${result} ${does}`)]).map((stored) => [stored]));
    expect(over(ofQuarters, (stored) => letsStretchBy(stored, three) && !letsStretchBy(stored, twelve))).toEqual([[], X.OF_A_QUARTER.length * X.A_RESULT.length * (X.GOES.length + X.SHOWN_GOING.length)]);
    expect(over(ofYears, (stored) => letsStretchBy(stored, twelve) && !letsStretchBy(stored, three))).toEqual([[], X.OF_A_YEAR.length * X.A_RESULT.length * (X.GOES.length + X.SHOWN_GOING.length)]);
  });
  it('a line that counts them, or the reports that tell of them, lets neither by, whatever numbers it holds', () => {
    const miscounts = (stored, clause) => miscountsStretch(bare(clause), bare(stop(stored)));
    const counted = [...X.COUNTED_QUARTERS.map((stored) => [stored, three]), ...X.COUNTED_YEARS.map((stored) => [stored, twelve]), ...X.SEVERAL_REPORTS.flatMap((where) => [[`Quillon's quarterly sales fall in ${where}`, three], [`Quillon's annual sales fall in ${where}`, twelve]])];
    expect(over(counted, (stored, clause) => !letsStretchBy(stored, clause) && miscounts(stored, clause))).toEqual([[], X.COUNTED_QUARTERS.length + X.COUNTED_YEARS.length + X.SEVERAL_REPORTS.length * 2]);
    expect(over(X.ONE_REPORT.map((where) => [`Quillon's quarterly sales fall in ${where}`]), (stored) => letsStretchBy(stored, three) && !miscounts(stored, three))).toEqual([[], X.ONE_REPORT.length]);
  });
  it('"three months before" and "twelve months before" pass only where the stored line compares with the quarter or the year before', () => {
    const than = (count) => [`Quillon Boats sells less than in the ${count} months before`, `Quillon Boats sells less than ${count} months earlier`];
    const every = (stored, count) => than(count).every((clause) => letsStretchBy(stored, clause));
    const none = (stored, count) => than(count).every((clause) => !letsStretchBy(stored, clause));
    expect(over(X.FROM_THE_QUARTER_BEFORE.map((stored) => [stored]), (stored) => every(stored, 'three') && none(stored, 'twelve'))).toEqual([[], X.FROM_THE_QUARTER_BEFORE.length]);
    expect(over(X.NOT_THE_QUARTER_BEFORE.map((stored) => [stored]), (stored) => none(stored, 'three'))).toEqual([[], X.NOT_THE_QUARTER_BEFORE.length]);
    expect(over(X.FROM_THE_YEAR_BEFORE.map((stored) => [stored]), (stored) => every(stored, 'twelve') && none(stored, 'three'))).toEqual([[], X.FROM_THE_YEAR_BEFORE.length]);
    expect(over(X.NOT_THE_YEAR_BEFORE.map((stored) => [stored]), (stored) => none(stored, 'twelve'))).toEqual([[], X.NOT_THE_YEAR_BEFORE.length]);
    // the quarter before is one quarter, however many reports tell of it
    expect(over(X.SEVERAL_REPORTS.map((where) => [`Quillon's sales fall from the quarter before in ${where}`]), (stored) => every(stored, 'three'))).toEqual([[], X.SEVERAL_REPORTS.length]);
  });
  it('a thing paid or sold by the quarter or the year is no stretch of the event, and what it brings in is', () => {
    expect(over(X.PAID_BY_IT, (stored, count) => !letsStretchBy(stored, count === 'three' ? three : twelve))).toEqual([[], X.PAID_BY_IT.length]);
    expect(over(X.PAID_AND_MEASURED.map((what) => [what]), (what) => letsStretchBy(`Quillon's quarterly ${what} falls`, three) && letsStretchBy(`Quillon's annual ${what} falls`, twelve))).toEqual([[], X.PAID_AND_MEASURED.length]);
  });
  it('how the line goes on after its stretch, or its fall, changes nothing', () => {
    const than = 'Quillon Boats sells less than in the twelve months before';
    expect(over(pairs(X.A_YEAR_FALLS, X.ENDS_OTHERWISE), (what, end) => letsStretchBy(`${what} ${end}`, than) && letsStretchBy(`${what} ${end}`, twelve))).toEqual([[], X.A_YEAR_FALLS.length * X.ENDS_OTHERWISE.length]);
    expect(over(pairs(X.A_YEAR_AGAINST_MORE, X.ENDS_OTHERWISE), (what, end) => !letsStretchBy(`${what} ${end}`, than))).toEqual([[], X.A_YEAR_AGAINST_MORE.length * X.ENDS_OTHERWISE.length]);
    // "the third quarter since the recall" may count them, so the quarter has no number here
    const quarter = pairs(X.FALLS, X.ENDS_OTHERWISE);
    expect(over(quarter, (what, end) => letsStretchBy(`${what} in its next quarter ${end}`, three) && !letsStretchBy(`${what} for two quarters ${end}`, three))).toEqual([[], X.FALLS.length * X.ENDS_OTHERWISE.length]);
  });
  it('a line that counts them counts them however it goes on or begins; what is paid by the quarter stays that', () => {
    const lines = (starts) => pairs(starts, X.ENDS_OTHERWISE).flatMap(([what, end]) => [`${what} ${end}`, `${end}, ${what}`]).map((stored) => [stored]);
    expect(over(lines(X.COUNTED_QUARTERS), (stored) => !letsStretchBy(stored, three))).toEqual([[], X.COUNTED_QUARTERS.length * X.ENDS_OTHERWISE.length * 2]);
    expect(over(lines(X.COUNTED_YEARS), (stored) => !letsStretchBy(stored, twelve))).toEqual([[], X.COUNTED_YEARS.length * X.ENDS_OTHERWISE.length * 2]);
    expect(over(lines(X.PAID_BY_IT.map(([stored]) => stored)), (stored) => !letsStretchBy(stored, three) && !letsStretchBy(stored, twelve))).toEqual([[], X.PAID_BY_IT.length * X.ENDS_OTHERWISE.length * 2]);
  });
  it('it is neither, or the line names no stretch: none passes', () => {
    const rows = [...pairs(X.FALLS, X.NO_ONE_STRETCH), ...X.FALLS.map((what) => [what, 'again'])];
    expect(over(rows, (what, when) => [three, twelve].every((clause) => !letsStretchBy(`${what} ${when}`, clause)))).toEqual([[], X.FALLS.length * (X.NO_ONE_STRETCH.length + 1)]);
  });
});

describe('i and h: two things joined by "or"', () => {
  it('a clause that keeps one of the two is refused, whichever it keeps; one that keeps both is not', () => {
    const rows = both.flatMap(([a, b]) => X.JOINED.map((join) => [join(a[0], b[0]), a[1], b[1]]));
    expect(over(rows, (stored, one, other) => dropsOne(stored, one) && dropsOne(stored, other) && !dropsOne(stored, `${one} or ${other}`))).toEqual([[], both.length * X.JOINED.length]);
  });
  it('an "or" in what an event would mean is no second event; one before that tail, behind it or in a sentence of its own is', () => {
    expect(over(pairs(X.EVENTS, X.WOULD_MEAN), ([event, clause], so) => !dropsOne(`${event}${so}`, clause))).toEqual([[], X.EVENTS.length * X.WOULD_MEAN.length]);
    const two = pairs(both.filter((_, i) => i % 5 === 0), X.WOULD_MEAN).flatMap(([[a, b], so]) => [`${a[0]} or ${b[0]}${so}`, `${a[0]}${so}, or ${b[0]}`, `${a[0]}${so}; or ${b[0]}`, `${a[0]}${so}. Or ${b[0]}`, `${a[0]}${so}." Or ${b[0]}`, `${a[0]}${so}\u2026 Or ${b[0]}`].map((stored) => [stored, a[1], b[1]]));
    expect(over(two, (stored, one, other) => dropsOne(stored, one) && dropsOne(stored, other) && !dropsOne(stored, `${one} or ${other}`))).toEqual([[], Math.ceil(both.length / 5) * X.WOULD_MEAN.length * 6]);
    // "flat or lower" before the tail is still one state, and in the tail it is nothing the test asks for
    expect(over(pairs(X.A_STATE, X.WOULD_MEAN), (stored, so) => !dropsOne(`${stored}${so}`, 'sales of Quillon Boats do not grow') && dropsOne(`${stored}${so}`, 'sales of Quillon Boats fall'))).toEqual([[], X.A_STATE.length * X.WOULD_MEAN.length]);
    expect(over(pairs(X.EVENTS, X.A_STATE), ([event, clause], state) => !dropsOne(`${event}, so ${state}`, clause))).toEqual([[], X.EVENTS.length * X.A_STATE.length]);
    // a price test's text
    const moves = ['the stock falls 15% or more', 'the shares drop 15%', 'its stock closes 15% lower'];
    expect(over(pairs(moves, X.WOULD_MEAN), (text, so) => hasPriceLine(`${text}${so}`) && !hasPriceLine(`${text}${so}, or the Ohio yard shuts`) && !hasPriceLine(`the Ohio yard shuts or ${text}${so}`))).toEqual([[], moves.length * X.WOULD_MEAN.length]);
    expect(over(X.WOULD_MEAN.map((so) => [so]), (so) => !hasPriceLine(`Quillon's sales fall 15%${so}`))).toEqual([[], X.WOULD_MEAN.length]);
  });
  it('an "or" that only widens a figure is no second event', () => {
    expect(over(X.ONE_EVENT_WITH_OR.map((stored) => [stored]), (stored) => !dropsOne(stored, 'Quillon Boats does worse'))).toEqual([[], X.ONE_EVENT_WITH_OR.length]);
  });
  it('"flat or lower" is one state: a clause that says the thing does not grow holds it, one that holds a half does not', () => {
    const clause = (text) => plain(text.replace(/^sales/, 'sales of Quillon'));
    expect(over(pairs(X.FLAT_OR_LOWER, X.HOLDS_BOTH), (stored, says) => !dropsOne(stored, clause(says)))).toEqual([[], X.FLAT_OR_LOWER.length * X.HOLDS_BOTH.length]);
    expect(over(pairs(X.FLAT_OR_LOWER, X.HOLDS_ONE), (stored, says) => dropsOne(stored, clause(says)))).toEqual([[], X.FLAT_OR_LOWER.length * X.HOLDS_ONE.length]);
  });
  it('how the line goes on after the "or" makes no second event, and hides none', () => {
    const ends = [...X.ENDS_WITH_A_TIME, ...X.ENDS_OTHERWISE]; const grows = 'sales of Quillon Boats do not grow';
    expect(over(pairs(X.WIDENED, ends), (stored, end) => !dropsOne(`${stored} ${end}`, 'Quillon Boats does worse'))).toEqual([[], X.WIDENED.length * ends.length]);
    expect(over(pairs(X.EVENTS.slice(1).map(([event]) => `Quillon's sales fall 20% or more or ${event}`), ends), (stored, end) => dropsOne(`${stored} ${end}`, 'Quillon Boats does worse'))).toEqual([[], (X.EVENTS.length - 1) * ends.length]);
    // the state, with the same words after it in the plain line or without them; and either half alone
    expect(over(pairs(X.A_STATE, ends), (stored, end) => !dropsOne(`${stored} ${end}`, grows) && !dropsOne(`${stored} ${end}`, `${grows} ${end}`) && dropsOne(`${stored} ${end}`, 'sales of Quillon Boats fall') && dropsOne(`${stored} ${end}`, `sales of Quillon Boats stay flat ${end}`))).toEqual([[], X.A_STATE.length * ends.length]);
    expect(over(pairs(X.A_STATE.slice(1, 2), X.A_THING_OF_ITS_OWN), (stored, end) => dropsOne(`${stored} ${end}`, grows))).toEqual([[], X.A_THING_OF_ITS_OWN.length]);
    expect(over(pairs(X.A_STATE, X.A_REASON_THAT_MEASURES), (stored, end) => !dropsOne(`${stored} ${end}`, grows) && dropsOne(`${stored} ${end}`, 'sales of Quillon Boats fall'))).toEqual([[], X.A_STATE.length * X.A_REASON_THAT_MEASURES.length]);
    expect(over(pairs(['Quillon\'s sales stall or it slips on', 'Quillon\'s sales are flat, or it falls on'], X.SLIPS_ON), (stored, what) => dropsOne(`${stored} ${what}`, grows) && dropsOne(`${stored} ${what} in June`, grows))).toEqual([[], 2 * X.SLIPS_ON.length]);
    expect(over(pairs(X.OR_MORE, X.BEHIND_IT), (more, end) => !dropsOne(`Quillon's orders fall ${more} ${end}`, 'Quillon Boats does worse'))).toEqual([[], X.OR_MORE.length * X.BEHIND_IT.length]);
    expect(over(pairs(X.A_STATE, X.GROWS_LESS), (stored, less) => dropsOne(stored, `${grows} ${less}`))).toEqual([[], X.A_STATE.length * X.GROWS_LESS.length]);
    // and a price test's text
    const moves = ['the stock falls 15% or more', 'the shares drop 15%', 'its stock closes 15% lower'];
    expect(over(pairs(moves, ends), (text, end) => hasPriceLine(`${text} ${end}`) && !hasPriceLine(`${text} or Quillon's sales fall ${end}`))).toEqual([[], moves.length * ends.length]);
    expect(over(ends.map((end) => [end]), (end) => !hasPriceLine(`Quillon's sales fall 15% or more ${end}`))).toEqual([[], ends.length]);
  });
  it('a time is widened by no "more", a number close by does not hide a state, and a cause in front changes nothing', () => {
    const second = pairs(X.TIMES_BEFORE_OR, X.EVENTS_THAT_COMPARE).flatMap(([time, event]) => [' or ', ', or '].map((or) => `${time}${or}${event}`));
    expect(over(second.map((rest) => [rest]), (rest) => dropsOne(`Quillon's sales fall ${rest}`, 'Quillon Boats sells less') && !hasPriceLine(`the stock falls 15% ${rest}`))).toEqual([[], X.TIMES_BEFORE_OR.length * X.EVENTS_THAT_COMPARE.length * 2]);
    const later = pairs(X.A_DATE, X.OR_LATER).flatMap(([date, or]) => ['', ' because of the strike', ', as costs rise'].map((end) => `Quillon opens the yard ${date} or ${or}${end}`));
    expect(over(later.map((stored) => [stored]), (stored) => !dropsOne(stored, 'Quillon Boats opens the yard'))).toEqual([[], X.A_DATE.length * X.OR_LATER.length * 3]);
    const lengths = ['20%', ...X.LENGTHS_BEFORE_OR];
    expect(over(pairs(lengths, X.EVENTS_THAT_COMPARE), (long, event) => dropsOne(`Quillon's sales fall ${long}, or ${event}`, 'Quillon Boats sells less'))).toEqual([[], lengths.length * X.EVENTS_THAT_COMPARE.length]);
    const [grows, falls, flat] = ['do not grow', 'fall', 'stay flat'].map((does) => `sales of Quillon Boats ${does}`);
    expect(over(pairs(X.A_NUMBER_AHEAD, X.A_STATE).map(([ahead, state]) => [`${ahead} ${state}`]), (stored) => !dropsOne(stored, grows) && dropsOne(stored, falls) && dropsOne(stored, flat))).toEqual([[], X.A_NUMBER_AHEAD.length * X.A_STATE.length]);
    expect(over(pairs(X.WIDENED, X.ENDS_OTHERWISE), (stored, end) => !dropsOne(`${end}, ${stored}`, 'Quillon Boats does worse'))).toEqual([[], X.WIDENED.length * X.ENDS_OTHERWISE.length]);
    expect(over(pairs(X.A_STATE, X.ENDS_OTHERWISE), (stored, end) => !dropsOne(`${end}, ${stored}`, grows) && dropsOne(`${end}, ${stored}`, falls))).toEqual([[], X.A_STATE.length * X.ENDS_OTHERWISE.length]);
  });
  it('a price test speaks of the stock by any of its names and any of its moves, and of nothing else', () => {
    expect(over(pairs(X.THE_STOCK, X.ITS_MOVE), (what, does) => hasPriceLine(`${what} ${does}`))).toEqual([[], X.THE_STOCK.length * X.ITS_MOVE.length]);
    expect(over(pairs(X.NOT_THE_STOCK, X.A_FALL), (what, does) => !hasPriceLine(`${what} ${does}`))).toEqual([[], X.NOT_THE_STOCK.length * X.A_FALL.length]);
    expect(over(X.NO_PRICE.map((text) => [text]), (text) => !hasPriceLine(text))).toEqual([[], X.NO_PRICE.length]);
    expect(over(X.A_PRICE.map((text) => [text]), hasPriceLine)).toEqual([[], X.A_PRICE.length]);
  });
  it('and none is shown over a text that names a second event, on either side of the "or"', () => {
    const rows = X.EVENTS.flatMap(([event]) => ['the stock falls 15%', 'its shares drop 15% from the latest close'].flatMap((move) => [[`${event} or ${move}`], [`${move} or ${event}`], [`${move}, or ${event}`]]));
    expect(over(rows, (text) => !hasPriceLine(text))).toEqual([[], X.EVENTS.length * 6]);
  });
});

describe('b: a line that only says when a thing is due', () => {
  const dueOnly = (stored) => onlySaysWhenDue(bare(stop(stored)));
  it('names no event, whatever the thing, the word and the time', () => {
    const rows = pairs(X.A_THING, X.NOT_DUE).flatMap(([what, due]) => X.BEFORE_A_TIME.map((when) => [`${what} ${due} ${when}`]));
    expect(over(rows, dueOnly)).toEqual([[], X.A_THING.length * X.NOT_DUE.length * X.BEFORE_A_TIME.length]);
  });
  it('nor with a tail that says what it would mean; a second thing or a cause makes it an event', () => {
    const forms = ['is not expected before 2028', 'isn\'t due until late 2027', 'is expected no earlier than June 2027', 'is slated for 2028 at the earliest', 'is only expected in 2028', 'has not been scheduled before the end of the year'];
    const due = [...pairs(X.A_THING, forms).map(([what, is]) => `${what} ${is}`), 'no ruling is expected before June 30, 2027', 'nothing is planned until next year'];
    expect(over(due.map((stored) => [stored]), dueOnly)).toEqual([[], X.A_THING.length * forms.length + 2]);
    const tails = [...X.WOULD_MEAN, ...X.HOLDS_A_POINT];
    expect(over(pairs(due, tails), (stored, so) => dueOnly(`${stored}${so}`))).toEqual([[], due.length * tails.length]);
    // what stands right behind the time, with no comma, is a sentence of its own
    expect(over(due.map((stored) => [stored]), (stored) => !dueOnly(`${stored}. Boat orders fall`))).toEqual([[], due.length]);
    expect(over(pairs(due, X.NO_SUCH_TAIL), (stored, more) => !dueOnly(`${stored}${more}`) && !dueOnly(`${stored}, so buyers wait${more}`))).toEqual([[], due.length * X.NO_SUCH_TAIL.length]);
    // an event stays one, whatever tail it has
    const events = pairs(X.A_THING, X.HAPPENS).map(([what, does], i) => `${what} ${does} ${X.BY_A_TIME[i % X.BY_A_TIME.length]}`);
    expect(over(pairs(events, tails), (stored, so) => !dueOnly(`${stored}${so}`))).toEqual([[], events.length * tails.length]);
  });
  it('a deadline that passes, a delay and an expectation that changes are events', () => {
    const rows = pairs(X.A_THING, X.HAPPENS).flatMap(([what, does]) => X.BY_A_TIME.map((when) => [`${what} ${does} ${when}`]));
    expect(over(rows, (stored) => !dueOnly(stored))).toEqual([[], X.A_THING.length * X.HAPPENS.length * X.BY_A_TIME.length]);
  });
});

describe('g: words of time that go stale', () => {
  it('this, last, next, past, coming or current before a stretch is refused, and passes where the stored line says the same', () => {
    const rows = pairs(X.POINTS, X.HOW_MANY).flatMap(([which, many]) => X.TIMES.flatMap((time) => ['', 'the ', 'its '].map((the) => [`Quillon Boats sells fewer boats in ${the}${which} ${many}${time}`])));
    expect(over(rows, (clause) => goesStale('Quillon sells fewer boats', clause) && !goesStale(clause, clause))).toEqual([[], X.POINTS.length * X.HOW_MANY.length * X.TIMES.length * 3]);
  });
  it('words that stay true on any later day pass', () => {
    expect(over(X.FINE_TIMES.map((when) => [`Quillon Boats sells fewer boats ${when}`]), (clause) => !goesStale('Quillon sells fewer boats', clause))).toEqual([[], X.FINE_TIMES.length]);
  });
});

describe('f: a part of a whole, and a place in a row', () => {
  const parts = pairs(X.ORDINALS, X.WHOLES).flatMap(([o, whole]) => X.A_PART.map((say) => [say(o, whole)]));
  it('a place in a row passes, whatever is counted', () => {
    const rows = pairs(X.ORDINALS, X.COUNTED_THINGS).flatMap(([o, thing]) => X.A_PLACE.map((say) => [say(o, thing)]));
    expect(over(rows, (clause) => !saysPart('Quillon does worse', clause))).toEqual([[], X.ORDINALS.length * X.COUNTED_THINGS.length * X.A_PLACE.length]);
  });
  it('and both stay what they are however the line goes on', () => {
    const ends = [...X.ENDS_WITH_A_TIME.filter((end) => !/^(?:y\/y|year over year)$/.test(end)), ...X.ENDS_OTHERWISE]; const places = X.COUNTED_THINGS.slice(0, 6).flatMap((thing) => X.A_PLACE.map((say) => say('third', thing))); const some = X.A_PART.map((say) => say('fifth', X.WHOLES[0]));
    expect(over(pairs(places, ends), (place, end) => !saysPart('Quillon does worse', `${place} ${end}`))).toEqual([[], places.length * ends.length]);
    expect(over(pairs(some, ends), (what, end) => saysPart('Quillon does worse', `${what} ${end}`))).toEqual([[], some.length * ends.length]);
  });
  it('a part is refused, unless the stored line holds the same part; another part is refused then too', () => {
    expect(over(parts, (clause) => saysPart('Quillon does worse', clause))).toEqual([[], X.ORDINALS.length * X.WHOLES.length * X.A_PART.length]);
    expect(over(pairs(X.ORDINALS, X.A_PART_BESIDE), (o, what) => saysPart('Quillon does worse', `Quillon Boats sees a ${o} ${what}`))).toEqual([[], X.ORDINALS.length * X.A_PART_BESIDE.length]);
    expect(over(pairs(X.ORDINALS, X.WHOLES), (o, whole) => !saysPart(`${whole} drop a ${o} or more`, `${whole} fall by a ${o}`) && saysPart(`${whole} drop a ${o} or more`, `${whole} fall by two ${o}s`))).toEqual([[], X.ORDINALS.length * X.WHOLES.length]);
  });
  it('and the row is told of each part a clause leaves out', () => {
    expect(over(parts, (stored) => !keepsParts('it does worse', stop(stored)) && keepsParts(stored, stop(stored)))).toEqual([[], parts.length]);
  });
});

describe('the door the app uses, over a share of the same lines', () => {
  const [NO_DAY, ONE_OF_TWO, NUMBER, PART, STALE, DUE] = ['number/deadline_without_day', 'no_event/one_of_two', 'number/written_out', 'number/part_in_words', 'stale_time/moving_stretch', 'no_event/only_when_due'];
  const answerOf = (rules, stored, clause) => {
    const { refused } = rules.checkPlainLine('test', clause, { company, route: 'idea', stored: { text: stop(stored), figure: null, day: null } });
    return refused === null ? 'shown' : `${refused.reason}/${refused.category}`;
  };
  const worse = 'Quillon Boats does worse';
  const share = (rows, step) => rows.filter((_, i) => i % step === 0);
  /** [the stored line, the clause, what the door answers now]. */
  const lines = [
    ...share(waiting, 41).map(([what, when]) => [`${what} ${when}`, plain(what), NO_DAY]),
    ...share(pairs(X.MEASURED, X.MEASURED_OVER), 11).map(([what, when]) => [`${what} ${when}`, plain(what), 'shown']),
    ...share(pairs(X.FALLS, X.ONE_QUARTER), 17).flatMap(([what, when]) => [[`${what} ${when}`, three, 'shown'], [`${what} ${when}`, twelve, NUMBER]]),
    ...share(pairs(X.FALLS, X.ONE_YEAR), 17).flatMap(([what, when]) => [[`${what} ${when}`, twelve, 'shown'], [`${what} ${when}`, three, NUMBER]]),
    ...share(both, 7).map(([a, b]) => [`${a[0]} or ${b[0]}`, a[1], ONE_OF_TWO]),
    ...X.ONE_EVENT_WITH_OR.map((stored) => [stored, worse, 'shown']),
    ...share(pairs(X.A_THING, X.NOT_DUE), 5).map(([what, due], i) => [`${what} ${due} ${X.BEFORE_A_TIME[i % X.BEFORE_A_TIME.length]}`, worse, DUE]),
    ...share(pairs(X.A_THING, X.WOULD_MEAN), 5).map(([what, so], i) => [`${what} is not expected ${X.BEFORE_A_TIME[i % X.BEFORE_A_TIME.length]}${so}`, worse, DUE]),
    ...share(pairs(X.EVENTS, X.WOULD_MEAN), 7).map(([[event], so]) => [`${event}${so}`, worse, 'shown']),
    ...share(pairs(X.POINTS, X.TIMES), 5).map(([which, time]) => ['Quillon sells fewer boats', `Quillon Boats sells fewer boats in the ${which} ${time}`, STALE]),
    ...share(pairs(X.ORDINALS, X.COUNTED_THINGS), 5).map(([o, thing], i) => ['Quillon does worse', X.A_PLACE[i % X.A_PLACE.length](o, thing), 'shown']),
    // "two thirds" holds a number word too, and the number rule names it first
    ...X.A_PART.map((say, i) => ['Quillon does worse', say(X.ORDINALS[i % X.ORDINALS.length], 'the yards'), say('#', '').includes('two ') ? NUMBER : PART]),
  ];
  it('answers as the readings do', () => {
    expect(over(lines, (stored, clause, answer) => answerOf({ checkPlainLine }, stored, clause) === answer)).toEqual([[], lines.length]);
    expect(lines.length).toBeGreaterThan(300);
  });
  it('what changed since the rules before this build is what the page brought: new refusals of a line they showed, and a stretch they refused', () => {
    const both = lines.map(([stored, clause]) => [stored, clause, answerOf(before, stored, clause), answerOf({ checkPlainLine }, stored, clause)]);
    const changed = both.filter(([, , old, is]) => old !== is);
    const [refusedNow, shownNow] = [changed.filter(([, , old]) => old === 'shown'), changed.filter(([, , , is]) => is === 'shown')];
    expect(changed.length).toBe(refusedNow.length + shownNow.length);
    expect([...new Set(refusedNow.map(([, , , is]) => is))].sort()).toEqual([DUE, ONE_OF_TWO, NO_DAY, PART, STALE].sort());
    expect(shownNow.filter(([, clause, old]) => old !== NUMBER || !/ (?:three|twelve) months/.test(clause))).toEqual([]);
    expect(refusedNow.length).toBeGreaterThan(150);
    expect(shownNow.length).toBeGreaterThan(30);
  });
});
