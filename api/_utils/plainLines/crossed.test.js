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

import { describe, it, expect } from 'vitest';
import { checkPlainLine, companyOf } from './checks.js';
import * as before from './__fixtures__/checksBefore.js';
import { priceClauseOf } from './lines.js';
import { withoutNames } from './numbers.js';
import { dropsOneOfTwo, keepsParts, losesItsDeadline, onlySaysWhenDue, staleTimeOf, strayPartOf, withoutStretches } from './readings.js';
import { PRICE_VALUE } from './__fixtures__/lineRows.js';
import * as X from './__fixtures__/crossedLines.js';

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
    expect(over(waiting, (what, when) => losesTime(`${what} ${when}`, plain(what)))).toEqual([[], X.NOT_YET.length * X.A_TIME.length]);
    expect(over(waiting, (what, when) => losesTime(`${when}, ${what}`, plain(what)))[0]).toEqual([]);
    expect(waiting.length).toBeGreaterThan(3500);
  });
  it('the clause that keeps the time as it is written is never refused for it', () => {
    expect(over(waiting, (what, when) => !losesTime(`${what} ${when}`, plain(`${what} ${when}`)))[0]).toEqual([]);
  });
  it('a line that waits for no time asks for none', () => {
    expect(over(X.NOT_YET.map((what) => [what]), (what) => !losesTime(what, plain(what)))).toEqual([[], X.NOT_YET.length]);
  });
  it('what only measures may leave out the time it is measured over, and never one it has not happened by', () => {
    expect(over(pairs(X.MEASURED, X.MEASURED_OVER), (what, when) => !losesTime(`${what} ${when}`, plain(what)))).toEqual([[], X.MEASURED.length * X.MEASURED_OVER.length]);
    expect(over(pairs(X.MEASURED, X.MEASURED_BY), (what, when) => losesTime(`${what} ${when}`, plain(what)))).toEqual([[], X.MEASURED.length * X.MEASURED_BY.length]);
  });
});

describe('e: three months are one quarter, twelve months one year', () => {
  it('the event\'s own stretch is one quarter: three months pass, twelve do not', () => {
    expect(over(pairs(X.FALLS, X.ONE_QUARTER), (what, when) => letsStretchBy(`${what} ${when}`, three) && !letsStretchBy(`${what} ${when}`, twelve))).toEqual([[], X.FALLS.length * X.ONE_QUARTER.length]);
  });
  it('it is one year: twelve months pass, three do not', () => {
    expect(over(pairs(X.FALLS, X.ONE_YEAR), (what, when) => letsStretchBy(`${what} ${when}`, twelve) && !letsStretchBy(`${what} ${when}`, three))).toEqual([[], X.FALLS.length * X.ONE_YEAR.length]);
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
  it('an "or" that only widens a figure is no second event', () => {
    expect(over(X.ONE_EVENT_WITH_OR.map((stored) => [stored]), (stored) => !dropsOne(stored, 'Quillon Boats does worse'))).toEqual([[], X.ONE_EVENT_WITH_OR.length]);
  });
  it('a price test speaks of the stock by any of its names and any of its moves, and of nothing else', () => {
    expect(over(pairs(X.THE_STOCK, X.ITS_MOVE), (what, does) => hasPriceLine(`${what} ${does}`))).toEqual([[], X.THE_STOCK.length * X.ITS_MOVE.length]);
    expect(over(pairs(X.NOT_THE_STOCK, X.A_FALL), (what, does) => !hasPriceLine(`${what} ${does}`))).toEqual([[], X.NOT_THE_STOCK.length * X.A_FALL.length]);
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
  it('a part is refused, unless the stored line holds the same part; another part is refused then too', () => {
    expect(over(parts, (clause) => saysPart('Quillon does worse', clause))).toEqual([[], X.ORDINALS.length * X.WHOLES.length * X.A_PART.length]);
    expect(over(pairs(X.ORDINALS, X.A_PART_BESIDE), (o, what) => saysPart('Quillon does worse', `Quillon Boats sees a ${o} ${what}`))).toEqual([[], X.ORDINALS.length * X.A_PART_BESIDE.length]);
    expect(over(pairs(X.ORDINALS, X.WHOLES), (o, whole) => !saysPart(`${whole} drop a ${o} or more`, `${whole} fall by a ${o}`) && saysPart(`${whole} drop a ${o} or more`, `${whole} fall by two ${o}s`))).toEqual([[], X.ORDINALS.length * X.WHOLES.length]);
  });
  it('and the row is told of each part a clause leaves out', () => {
    expect(over(parts, (stored) => !keepsParts('it does worse', stop(stored)) && keepsParts(stored, stop(stored)))[0]).toEqual([]);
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
    ...share(pairs(X.POINTS, X.TIMES), 5).map(([which, time]) => ['Quillon sells fewer boats', `Quillon Boats sells fewer boats in the ${which} ${time}`, STALE]),
    ...share(pairs(X.ORDINALS, X.COUNTED_THINGS), 5).map(([o, thing], i) => ['Quillon does worse', X.A_PLACE[i % X.A_PLACE.length](o, thing), 'shown']),
    // "two thirds" holds a number word too, and the number rule names it first
    ...X.A_PART.map((say, i) => ['Quillon does worse', say(X.ORDINALS[i % X.ORDINALS.length], 'the yards'), say('#', '').includes('two ') ? NUMBER : PART]),
  ];
  it('answers as the readings do', () => {
    expect(over(lines, (stored, clause, answer) => answerOf({ checkPlainLine }, stored, clause) === answer)).toEqual([[], lines.length]);
    expect(lines.length).toBeGreaterThan(300);
  });
  it('and the rules before this build showed what is refused now, but for a stretch; and refused nothing here but a stretch that is shown now', () => {
    const was = lines.map(([stored, clause, is]) => [stored, clause, answerOf(before, stored, clause), is]);
    expect(was.filter(([, , old, is]) => old !== is && !(old === 'shown' && [NO_DAY, ONE_OF_TWO, DUE, STALE, PART].includes(is)) && !(old === NUMBER && is === 'shown')).map((row) => row.join(' | '))).toEqual([]);
    expect(was.filter(([, , old, is]) => old === 'shown' && is !== 'shown').length).toBeGreaterThan(100);
  });
});
