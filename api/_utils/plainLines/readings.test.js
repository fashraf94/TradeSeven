// api/_utils/plainLines/readings.test.js
//
// Plain plan ideas, words version 2: THE RULES a TO j OF THE BUILD PAGE (29 Dec 2026, section 4), each with a table of its
// own (__fixtures__/lineRows.js): made-up lines that must be refused, and near misses that must pass, at least eight of
// each. EVERY ROW GOES THROUGH THE DOOR THE APP USES: checks.js checkPlainLine for a line the model wrote, lines.js
// priceClauseOf for a price test, whose line is code's. The page's own rows (its section 7) go through the same doors.
//
// Below the tables: what each reading answers where a table's row cannot show it alone; what the plans row is told
// about a part and a stretch (lines.js `keeps`); and that no reading is slow on a long line.
//
// Lines made by crossing one list with another are crossed.test.js's; whether a line that passed before this build still
// passes is oldAndNew.test.js's.

import { describe, it, expect, vi } from 'vitest';
import { checkPlainLine, companyOf, REFUSALS } from './checks.js';
import { plainInputOf, plainLinesOf, priceClauseOf } from './lines.js';
import {
  dropsOneOfTwo, holdsUnitedStates, keepsParts, losesItsDeadline, miscountsStretch, namesTwoEvents, onlySaysWhenDue, speaksOfTheStock, staleTimeOf,
  strayPartOf, withoutInitialPoints, withoutStretches, withoutUnitedStates,
} from './readings.js';
import { companiesNamedBy } from '../sharedResearch/form.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../sharedResearch/sessionUniverse.js';
import { formOf } from './__fixtures__/forms.js';
import { COMPANIES, PAGE_PRICE_ROW, PAGE_ROWS, PRICE_VALUE, ROWS, TAIL_PRICE_ROWS, TAIL_ROWS } from './__fixtures__/lineRows.js';

// The long made-up lines take about 2 seconds alone: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const company = Object.fromEntries(Object.entries(COMPANIES).map(([key, c]) => [key, companyOf(c)]));
/** What the door answers for one line of the model's: 'shown', or the refusal as 'reason/category'. */
function answerOf(who, stored, plain, { kind = 'test', figure = null, day = null } = {}) {
  const { refused, shown, written } = checkPlainLine(kind, plain, { company: company[who], route: 'idea', stored: { text: stored, figure, day } });
  if (refused === null) { expect(shown).toBe(plain); return 'shown'; }
  expect(shown).toBeNull();
  expect(written).toBe(plain);
  return `${refused.reason}/${refused.category}`;
}
/** What code answers for a price test: 'shown', or why it writes no line. */
function priceAnswerOf(who, text) {
  const answer = priceClauseOf({ company: company[who], test: { check: 'price', text, value: PRICE_VALUE } });
  if (answer.clause === undefined) return `${answer.reason ?? 'missing'}/${answer.why}`;
  expect(answer).toEqual({ clause: `${company[who].short}'s stock falls 15% from its Dec 9 close` });
  return 'shown';
}
const RULES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
const ofModel = RULES.filter((r) => r !== 'h');

describe('the tables', () => {
  it('one for each rule, a to j, with at least eight lines that are refused and eight that pass', () => {
    expect(Object.keys(ROWS)).toEqual(RULES);
    for (const rule of RULES) {
      expect(ROWS[rule].refused.length, `${rule}, refused`).toBeGreaterThanOrEqual(8);
      expect(ROWS[rule].passes.length, `${rule}, passes`).toBeGreaterThanOrEqual(8);
      const at = rule === 'h' ? 2 : 3;
      for (const row of ROWS[rule].refused) expect(REFUSALS, row.join(' | ')).toContain(row[at].split('/')[0]);
      for (const row of ROWS[rule].passes) expect(row[at], row.join(' | ')).toBe('shown');
    }
  });
  it('no line stands twice, in one table or in two', () => {
    const seen = ofModel.flatMap((rule) => [...ROWS[rule].refused, ...ROWS[rule].passes].map(([who, stored, plain, , more]) => JSON.stringify([who, stored, plain, more ?? null])));
    expect(seen.filter((row, i) => seen.indexOf(row) !== i)).toEqual([]);
    expect(seen.length).toBeGreaterThan(180);
  });
  it('the made-up companies are on neither stock list; Whirlpool is the page\'s own company, and its lines are the page\'s', () => {
    for (const [key, { symbol, name }] of Object.entries(COMPANIES)) {
      const listed = [gameUniverse, RESEARCH_SESSION_UNIVERSE].flatMap((universe) => companiesNamedBy(name, { universe, names: {} }).map((c) => c.symbol));
      expect(listed, name).toEqual(key === 'washers' ? expect.arrayContaining([symbol]) : []);
    }
    for (const rule of RULES) for (const row of [...ROWS[rule].refused, ...ROWS[rule].passes]) expect(row[0]).not.toBe('washers');
  });
});

describe.each(ofModel)('rule %s, through the door of a line the model wrote', (rule) => {
  it.each(ROWS[rule].refused)('refused: %s, "%s", written "%s": %s', (who, stored, plain, answer, more) => {
    expect(answerOf(who, stored, plain, more)).toBe(answer);
  });
  it.each(ROWS[rule].passes)('a near miss that passes: %s, "%s", written "%s": %s', (who, stored, plain, answer, more) => {
    expect(answerOf(who, stored, plain, more)).toBe(answer);
  });
});

describe('rule h, through the door of a price test, whose line is code\'s', () => {
  it.each(ROWS.h.refused)('no plain test: %s, "%s": %s', (who, text, answer) => {
    expect(priceAnswerOf(who, text)).toBe(answer);
  });
  it.each(ROWS.h.passes)('code\'s own line, word for word: %s, "%s": %s', (who, text, answer) => {
    expect(priceAnswerOf(who, text)).toBe(answer);
  });
});

describe('the build page\'s own rows (its section 7)', () => {
  it.each(PAGE_ROWS)('"%s", written "%s": %s', (stored, plain, answer) => {
    expect(answerOf('washers', stored, plain)).toBe(answer);
  });
  it('a price test whose text speaks of sales first: code\'s own line is not shown', () => {
    expect(priceAnswerOf('washers', PAGE_PRICE_ROW[0])).toBe(PAGE_PRICE_ROW[1]);
  });
  it('a new line that is not expected before a year: refused whatever is written, also a line that is right in itself', () => {
    const [stored] = PAGE_ROWS[2];
    for (const plain of ['Whirlpool delays its new line', 'Whirlpool\'s new line comes late', 'the new line is not ready', 'Whirlpool\'s new line is not expected before 2028']) {
      expect(answerOf('washers', stored, plain), plain).toBe('no_event/only_when_due');
    }
  });
});

describe('the plan thread\'s word of 30 Dec 2026: b, h and i read a stored test without the tail that says what its event would mean', () => {
  it.each(TAIL_ROWS)('"%s", written "%s": %s', (stored, plain, answer) => {
    expect(answerOf('washers', stored, plain)).toBe(answer);
  });
  it.each(TAIL_PRICE_ROWS)('a price test, "%s": %s', (text, answer) => {
    expect(priceAnswerOf('washers', text)).toBe(answer);
  });
  it('where the word says "anything", whatever is written is refused', () => {
    const due = TAIL_ROWS.filter(([, , answer]) => answer === 'no_event/only_when_due').map(([stored]) => stored);
    expect(due).toHaveLength(4);
    for (const stored of due) {
      for (const plain of ['Whirlpool\'s new line opens well before 2028', 'Whirlpool delays its new line', 'the shortage lasts', 'Whirlpool\'s new line is not expected before 2028']) expect(answerOf('washers', stored, plain), `${stored} | ${plain}`).toBe('no_event/only_when_due');
    }
  });
  it('the tail begins right after a comma, with one of its words, and ends at a comma or a semicolon', () => {
    const due = 'The new hull is not expected before 2028';
    for (const tail of [
      ', so the old one sails on.', ',so the old one sails on', ', which would cost it $1.2 billion.', ', so the old one sails on, which would cost fuel.', ', as its Q3 report shows.', ', as the report shows.', ', as its own annual report says in June.',
      // a point ends nothing
      ', so the St. Louis yard stays shut.', ', which would leave it at No. 3.', ', so buyers wait. Orders fall.', ', so buyers wait! Orders fall.',
    ]) expect(onlySaysWhenDue(due + tail), tail).toBe(true);
    for (const tail of [
      // a second thing, wherever it stands
      ', and orders fall.', ', so buyers wait, and orders fall.', ', so buyers wait; orders fall.', ', so buyers wait. Orders fall, and a yard shuts.', '. Orders fall.',
      // a cause, and words that only begin like a tail
      ', as retailers cut orders.', ', as its report disappoints.', ', as trade shows close.', ', so far as it says.', ', soon after the vote.', ', showings of it stop.', ', so-called pilots quit.', ', cutting-edge hulls flop.',
      // no comma before it: left as it was (the record of the build, its written limits)
      ' so the old one sails on.', ' - which would keep the old one sailing.',
    ]) expect(onlySaysWhenDue(due + tail), tail).toBe(false);
  });
  it('for h and i the end of a sentence ends the tail too: a sentence of its own may name a second event', () => {
    for (const end of ['.', '!', '?', '\u2026', '...', '."', '.\u201D', '?\'', '.)']) {
      expect(dropsOneOfTwo('it loses the contract', `It loses the contract, which would hurt sales${end} Or it shuts a yard.`), end).toBe(true);
      expect(namesTwoEvents(`The stock falls 15%, which would mean weak demand${end} Or it shuts a yard.`), end).toBe(true);
    }
    expect(dropsOneOfTwo('it loses the contract', 'It loses the contract, which would cost it $1.2 billion or a yard.')).toBe(false);
    // so a point in a short form ends it as well, and a right line is refused, as before (the record of the build, its written limits)
    expect(dropsOneOfTwo('it loses the contract', 'It loses the contract, which would leave the St. Louis yard idle or half full.')).toBe(true);
  });
  it('the plain line is read whole: its own "or" counts wherever it stands, and h asks the whole text whether it speaks of the stock', () => {
    expect(dropsOneOfTwo('it loses the contract', 'It loses the contract, so buyers wait or leave.')).toBe(false);
    expect(dropsOneOfTwo('it loses the contract, so buyers wait or leave', 'It loses the contract or shuts a yard.')).toBe(false);
    expect(speaksOfTheStock('It loses the contract, which would send the stock down 15%.')).toBe(true);
    expect(namesTwoEvents('The stock falls 15%, which would mean tariffs or weak demand.')).toBe(false);
  });
  it('j keeps its own reading of what an event leads to: it knows neither ", showing ..." nor ", as its report states ..."', () => {
    const [test, clause] = ['The hull fails its test in June', 'the hull does not pass its test'];
    expect(losesItsDeadline(clause, { text: `${test}, leaving the yard with no work.` })).toBe(false);
    for (const tail of [', showing that the yard has no plan.', ', as its report states with no date.']) expect(losesItsDeadline(clause, { text: test + tail }), tail).toBe(true);
  });
});

describe('b: what names no event', () => {
  it.each(['none', 'None', 'NONE', 'none.', 'None.', ' none ', 'nOnE.'])('"%s" is the model\'s word for no event', (plain) => {
    expect(checkPlainLine('test', plain, { company: company.boats, route: 'idea', stored: { text: 'Quillon ships fewer boats.' } }).refused).toEqual({ reason: 'no_event', category: 'said_none' });
  });
  it('a question that says "None" is no plain test: it is read as a question', () => {
    expect(checkPlainLine('question', 'None', { company: company.boats, route: 'idea', stored: { text: 'Do more boats sell?' } }).refused).toEqual({ reason: 'shape', category: 'no_question_mark' });
    expect(answerOf('boats', 'The new ferry is not expected before 2028.', 'Does the new ferry sell well?', { kind: 'question' })).toBe('shown');
  });
  it('IN DOUBT IT IS AN EVENT: a time made of any word the list does not hold, and a line that says a thing more, are not caught', () => {
    for (const text of [
      'The new ferry is not expected before the harbour board votes.', 'The new ferry is not expected before the strike ends.', 'The new ferry is not planned, and the old one stops.',
      'The new ferry is not due before 2028 because its engine failed.', 'Quillon warns that its new ferry is not expected before 2028.', 'The new ferry is not expected.', 'The new ferry is planned for June.', '',
    ]) expect(onlySaysWhenDue(text), text).toBe(false);
  });
});

describe('d: one place in three spellings, and points that end nothing', () => {
  it('a stored line holds the place only as it is written, and money of that country is no place', () => {
    for (const held of ['Boats sell in the U.S.', 'Boats sell in the US.', 'Boats sell in the United States.', 'US-made boats sell.', 'Boats sell in the United  States.']) expect(holdsUnitedStates(held, company.boats), held).toBe(true);
    for (const not of ['They tell us that boats sell.', 'Sales fall below US$5 billion.', 'Sales fall below 5 billion US dollars.', 'The united states of the harbour vote.', 'USB cables sell.', 'The EU.S. fails.', '', null, undefined]) expect(holdsUnitedStates(not, company.boats), String(not)).toBe(false);
  });
  it('a company whose own name holds the place: a part of that name is no place, and the place beside it is one', () => {
    const foods = companyOf({ symbol: 'USZQ', name: 'US Zephyr Kitchens Corp' });
    expect(holdsUnitedStates('US Zephyr opens fewer kitchens.', foods)).toBe(false);
    expect(holdsUnitedStates('US Zephyr opens fewer kitchens in the US.', foods)).toBe(true);
    expect(holdsUnitedStates('US Zephyr opens fewer kitchens.', company.boats)).toBe(true);
  });
  it('each spelling is taken out whole, and nothing else is', () => {
    expect(withoutUnitedStates('U.S. boats, US boats, United States boats')).toBe('thisplace boats, thisplace boats, thisplace boats');
    for (const same of ['they tell us', 'USB boats', 'USA boats', 'the united states', 'A.U.S. boats']) expect(withoutUnitedStates(same)).toBe(same);
  });
  it('only a run of single capitals, each with its point, loses its points', () => {
    expect(withoutInitialPoints('fewer boats in the U.S.')).toBe('fewer boats in the US');
    expect(withoutInitialPoints('U.S. boats and U.K. boats')).toBe('US boats and UK boats');
    for (const same of ['J. Marl sells boats', 'boats stop.', 'u.s. boats', 'a 1.5 share', 'Inc. boats', 'e.g. boats']) expect(withoutInitialPoints(same)).toBe(same);
  });
});

describe('e: one quarter is three months, one year is twelve', () => {
  const three = (stored) => withoutStretches('fewer boats for three months', stored) === 'fewer boats for some months';
  const twelve = (stored) => withoutStretches('fewer boats for twelve months', stored) === 'fewer boats for some months';
  it.each([
    'in the next quarter', 'in Q3', 'in 3Q26', 'in fiscal Q2 2027', 'in the June quarter', 'than in the quarter before', 'than a quarter earlier', 'in a quarter', 'in the quarter ending June 30',
    'in the second quarter of the year', 'Quarterly sales fall', 'Quarter-over-quarter sales fall',
  ])('a single quarter: "%s"', (stored) => { expect(three(`Fewer boats ${stored}.`)).toBe(true); });
  it.each([
    'for two straight quarters', 'for several quarters', 'for a second quarter in a row', 'in the coming quarters', 'in every quarter', 'for a third consecutive quarter', 'in Q3 and Q4', 'in the first and second quarter',
    'by a quarter', 'for a quarter of the price', 'in a year', 'as a two-quarter slump', 'in three quarters of the harbours',
  ])('quarters counted, a fourth part, or no quarter: "%s"', (stored) => { expect(three(`Fewer boats ${stored}.`)).toBe(false); });
  it.each(['in the year', 'than the year before', 'than last year', 'for the year, a year after its best', 'in fiscal 2027', 'in its next fiscal year', 'in the full year', 'Annual sales fall', 'Yearly sales fall', 'Full-year sales fall'])('one year: "%s"', (stored) => { expect(twelve(`Fewer boats ${stored}.`)).toBe(true); });
  it.each([
    'for two years', 'in recent years', 'every year', 'in fiscal 2027 and 2028', 'in the half year', 'in the first half of the year', 'by the end of the year', 'by year end', 'in the quarter', 'in the fiscal fourth quarter',
    'in the year\'s first quarter', 'under a two-year contract',
  ])('years counted, a part of a year, or no year: "%s"', (stored) => { expect(twelve(`Fewer boats ${stored}.`)).toBe(false); });
  it.each([
    'than a year before', 'year over year', 'in the quarter from a year before', 'in the June quarter, year over year', 'in the third quarter of fiscal 2027', 'in the fiscal 2027 third quarter', 'in the month from a year before',
    'in March than the year before', 'in its monthly report than the year before', 'for a second year', 'for another year', 'in its third fiscal year', 'in its quarterly report than the year before', 'in the holidays than last year',
  ])('a year that is only measured against, or dates a shorter time, or is counted: "%s"', (stored) => { expect(twelve(`Fewer boats ${stored}.`)).toBe(false); });
  it.each([
    'for a second quarter', 'for a third weak quarter', 'for another quarter', 'for one more bad quarter', 'for the second quarter in two years', 'for the third quarter since the strike', 'in the last month of the quarter', 'in a week of the quarter',
    'for the third quarter in four', 'in either quarter', 'for the second quarter this year', 'for a fourth quarter running',
  ])('one more quarter of a row, and a shorter time inside a quarter: "%s"', (stored) => { expect(three(`Fewer boats ${stored}.`)).toBe(false); });
  it('"a third quarter loss" is a loss of the third quarter, and "a quarter with" is a time', () => {
    for (const stored of ['Quillon reports a third-quarter loss.', 'Quillon reports a third quarter loss.', 'Quillon has a quarter with fewer boats.', 'Fewer boats in its third quarter.', 'Fewer boats for the first quarter in two years.']) expect(three(stored), stored).toBe(true);
    for (const stored of ['Quillon loses a quarter with its new plan.', 'Fewer boats, by a quarter with the strike.']) expect(three(stored), stored).toBe(false);
  });
  it('a stretch that is written as a point a thing is measured against: only where the stored line measures against that point', () => {
    const allowed = (plain, stored) => withoutStretches(plain, stored) !== plain;
    for (const [plain, stored, answer] of [
      ['fewer boats than twelve months before', 'Quarterly boat sales fall from a year before.', true], ['fewer boats than twelve months earlier', 'Boat sales fall year over year in March.', true],
      ['fewer boats than twelve months ago', 'Annual boat sales fall.', true], ['fewer boats than twelve months before', 'Boat sales fall in the third quarter of fiscal 2027.', false],
      ['fewer boats than twelve months before', 'Boat sales fall from the quarter before.', false], ['fewer boats than in the twelve months before', 'Boat sales fall from the year before.', true],
      ['fewer boats than in the twelve months before', 'Quarterly boat sales fall from the year before.', false], ['fewer boats than in the twelve months before', 'Boat sales fall from a year before.', false],
      ['fewer boats than three months before', 'Boat sales fall from the quarter before.', true], ['fewer boats than in the three months before', 'Boat sales fall in the quarter from the one before.', true],
      ['fewer boats than three months before', 'Quarterly boat sales fall from a year before.', false], ['fewer boats than three months before', 'Boat sales fall in the next quarter.', false],
      ['fewer boats than three months earlier', 'Boat sales fall sequentially in the quarter.', true], ['fewer boats than three months earlier', 'Boat sales fall in the last quarter of the year.', false],
    ]) expect(allowed(plain, stored), `${plain} | ${stored}`).toBe(answer);
  });
  it('a quarter that is only a report\'s name: the year the line speaks of is the event\'s own', () => {
    expect(twelve('Quillon cuts its full-year sales forecast in its quarterly report.')).toBe(true);
    expect(three('Quillon cuts its full-year sales forecast in its quarterly report.')).toBe(false);
    expect(three('Boat sales fall in its quarterly report.')).toBe(true);
    expect(three('March boat sales fall in its quarterly report.')).toBe(false);
    expect(three('Quarterly sales figures fall from the year before.')).toBe(true);
    expect(twelve('Quarterly sales figures fall from the year before.')).toBe(false);
  });
  it('a place in the year only for the quarter that has that place', () => {
    const placed = (plain, stored) => withoutStretches(plain, stored) !== plain;
    for (const [place, stored, allowed] of [
      ['first', 'in the first quarter', true], ['first', 'in Q1', true], ['first', 'in the fourth quarter', false], ['last', 'in the fourth quarter', true], ['last', 'in the final quarter', true], ['last', 'in Q4', true],
      ['last', 'in the last quarter of 2027', true], ['last', 'in the last quarter', false], ['last', 'in the June quarter', false], ['second', 'in the second quarter', true], ['third', 'in Q2', false],
    ]) expect(placed(`fewer boats in the ${place} three months of the year`, `Fewer boats ${stored}.`), `${place}, ${stored}`).toBe(allowed);
  });
  it('the number of an allowed stretch alone is taken out: every other number of the line stays', () => {
    expect(withoutStretches('three yards close for three months', 'Yards close in the quarter.')).toBe('three yards close for some months');
    expect(withoutStretches('three-month sales fall', 'Quarterly sales fall.')).toBe('some-month sales fall');
    expect(answerOf('boats', 'Quillon closes yards in the quarter.', 'three yards close for three months')).toBe('number/written_out');
    expect(withoutStretches('twenty-three months', 'Sales fall in the quarter.')).toBe('twenty-three months');
  });
  it('WHERE THE STORED LINE COUNTS, "three months" is refused though a "three" stands there; a stretch it says itself passes', () => {
    expect(miscountsStretch('fewer boats for three months', 'Fewer boats for three straight quarters.')).toBe(true);
    expect(miscountsStretch('fewer boats for 3 months', 'Fewer boats for 3 straight quarters.')).toBe(true);
    expect(miscountsStretch('fewer boats for twelve months', 'Fewer boats for twelve years.')).toBe(true);
    expect(miscountsStretch('fewer boats for three months', 'Fewer boats for three months, over two quarters.')).toBe(false);
    expect(miscountsStretch('fewer boats for three months', 'Three yards sell fewer boats in the quarter.')).toBe(false);
    expect(miscountsStretch('fewer boats for three weeks', 'Fewer boats for three straight quarters.')).toBe(false);
    expect(answerOf('boats', 'Quillon ships 3% fewer boats for 3 straight quarters.', 'Quillon Boats sells fewer boats for 3 months')).toBe('number/written_out');
  });
});

describe('f: a part of a whole in words', () => {
  const part = (plain, stored = 'Fewer boats sell.') => strayPartOf(plain, stored);
  it('each part by its name, with how many of them', () => {
    expect(part('two thirds of its boats leak')).toEqual({ of: 3, count: 2 });
    expect(part('about a seventh of its boats leak')).toEqual({ of: 7, count: 1 });
    expect(part('a twentieth of its boats leak')).toEqual({ of: 20, count: 1 });
    expect(part('Quillon Boats loses a fifth')).toEqual({ of: 5, count: 1 });
    for (const plain of ['a third fewer boats sell', 'a further third fewer boats sell', 'sales fall by a third', 'one in ten fewer boats, a tenth of them', 'every third boat leaks', 'its last third of buyers leaves', 'one-third of its boats leak']) expect(part(plain), plain).not.toBeNull();
  });
  it('a place in a row is no part: after "its" or "the", and after "a" before a thing that is counted', () => {
    for (const plain of ['its third yard opens late', 'the third yard opens late', 'a third yard opens late', 'a third new yard opens late', 'Quillon Boats falls to third in ferries', 'a third-party supplier leaves', 'the second yard closes', 'a second of delay counts', 'a fifth generation of boats comes late']) expect(part(plain), plain).toBeNull();
  });
  it('A THING THAT ONLY DESCRIBES ANOTHER IS NO PLACE: what follows it must be the line\'s end, a joining word, or its own verb', () => {
    for (const plain of [
      'Quillon Boats loses a third market value', 'Quillon Boats loses a third customer base', 'Quillon Boats loses a third order book', 'Quillon Boats loses a third store traffic', 'a third store sales vanish', 'Quillon Boats cuts a third product range',
      'boat sales fall a third week for week', 'boat sales are down a third year on year', 'a third loan book shrinks',
    ]) expect(part(plain), plain).toEqual({ of: 3, count: 1 });
    for (const plain of [
      'a third customer leaves', 'a third yard opens late', 'a third yard closed', 'Quillon Boats loses a third customer', 'Quillon Boats loses a third customer in a row', 'its yard shuts and a third yard opens late', 'Quillon Boats opens a third yard late',
      'Does a third yard open late?', 'Will a third customer leave?', 'boat sales fall a third straight month', 'a third big customer leaves', 'a third yard, by the river, opens late',
    ]) expect(part(plain), plain).toBeNull();
  });
  it('WHERE THE CODE CANNOT TELL, IT IS A PART: a drop, a cut or a stake may be either; the stored line\'s own words make it a place', () => {
    for (const plain of ['Quillon Boats sees a third drop in sales', 'Quillon Boats sells a third stake', 'a third wave of returns comes']) expect(part(plain), plain).toEqual({ of: 3, count: 1 });
    expect(part('a third wave of returns comes', 'Quillon sees a third wave of returns.')).toBeNull();
  });
  it('the same part in the stored line, in words, lets it by; another part and a figure do not', () => {
    expect(part('a third of its buyers leave', 'Quillon loses one third of its buyers.')).toBeNull();
    expect(part('a quarter of its buyers leave', 'Quillon loses a fifth of its buyers.')).toBeNull(); // "a quarter" in a plain line is the word list's (a quarter is a stretch of time there)
    expect(answerOf('boats', 'Quillon loses a fifth of its buyers.', 'a quarter of its buyers leave')).toBe('trade_word/list');
    for (const stored of ['Quillon loses a fifth of its buyers.', 'Quillon loses two thirds of its buyers.', 'Quillon loses 33% of its buyers.', 'Quillon opens its third yard.']) expect(part('a third of its buyers leave', stored), stored).toEqual({ of: 3, count: 1 });
  });
  it('"half" is a number in words, as before', () => {
    expect(answerOf('boats', 'Quillon ships 14% fewer boats.', 'Quillon Boats sells half as many boats')).toBe('number/written_out');
    expect(part('half of its boats leak')).toBeNull();
  });
});

describe('g: words of time that go stale', () => {
  const stale = (plain, stored = 'Fewer boats sell.') => staleTimeOf(plain, stored);
  const stretches = ['year', 'years', 'month', 'months', 'week', 'weeks', 'season', 'spring', 'summer', 'autumn', 'fall', 'winter'];
  it('each of the six words before each stretch: with "the", with a number, with "few", and with one other word between', () => {
    for (const which of ['this', 'last', 'next', 'past', 'coming', 'current']) {
      for (const time of stretches.filter((t) => !(which === 'current' && t === 'fall'))) {
        for (const plain of [`fewer boats ${which} ${time}`, `fewer boats the ${which} ${time}`]) expect(stale(plain), plain).toBe('moving_stretch');
        if (time === 'fall') continue;
        for (const between of ['three', '12', 'few', 'holiday', 'two or three', 'fiscal']) expect(stale(`fewer boats the ${which} ${between} ${time}`), `${which} ${between} ${time}`).toBe('moving_stretch');
      }
    }
  });
  it('"today" and "currently" are a category of their own; "now" is not on the list', () => {
    expect(stale('fewer boats than today')).toBe('today');
    expect(stale('fewer boats currently sell')).toBe('today');
    expect(stale('fewer boats sell now')).toBeNull();
    expect(stale('fewer boats sell than now')).toBeNull();
  });
  it('what the stored line says in the same words passes, with a hyphen or without; another stretch does not', () => {
    expect(stale('fewer boats next year', 'Fewer boats next year.')).toBeNull();
    expect(stale('fewer boats in the next three months', 'Fewer boats over the next three months.')).toBeNull();
    expect(stale('fewer boats than today', 'Fewer boats than today.')).toBeNull();
    expect(stale('fewer boats next year', 'Fewer boats next month.')).toBe('moving_stretch');
    expect(stale('fewer boats in the next two years', 'Fewer boats next year.')).toBe('moving_stretch');
    expect(stale('fewer boats currently sell', 'Fewer boats than today.')).toBe('today');
  });
  it('the three things the page names pass', () => {
    for (const plain of ['fewer boats at its next report', 'fewer boats than in its last report', 'fewer boats than a year before', 'fewer boats at its next full-year report']) expect(stale(plain), plain).toBeNull();
    for (const [plain, stored, answer] of [
      ['fewer boats in the last three months of the year', 'Fewer boats in the fourth quarter.', null], ['fewer boats in the last three months of its year', 'Fewer boats in Q4.', null],
      ['fewer boats in the last three months of 2027', 'Fewer boats in the fourth quarter of 2027.', null], ['fewer boats in the first three months of the year', 'Fewer boats in Q1.', null],
      ['fewer boats in the last three months', 'Fewer boats in the fourth quarter.', 'moving_stretch'], ['fewer boats in the last three months of the year', 'Fewer boats in the third quarter.', 'moving_stretch'],
      ['fewer boats in the last three months of summer', 'Fewer boats in the fourth quarter.', 'moving_stretch'], ['fewer boats in the next three months of the year', 'Fewer boats in the fourth quarter.', 'moving_stretch'],
    ]) expect(stale(plain, stored), `${plain} | ${stored}`).toBe(answer);
  });
  it('a word that only looks like one: the verb "last", the last buyer, a fall in prices', () => {
    for (const plain of ['the engine will not last years', 'the engine cannot last ten years', 'the last buyer leaves', 'its next launch fails', 'boat prices fall', 'the current owner leaves', 'the last of the years-old boats sells']) expect(stale(plain), plain).toBeNull();
    // the verb takes no single stretch without a word between: "last year" is always the stretch
    expect(stale('boats sell better than they did last year')).toBe('moving_stretch');
  });
});

describe('h and i: the stock alone, and two events', () => {
  it('the text of a price test speaks of the stock, the shares or the close', () => {
    for (const text of [
      'The stock falls.', 'Its shares fall.', 'The share price falls.', 'It falls from its Dec 9 close.', 'Its closing price falls.', 'It closes below $34.', 'It closes at $34 or lower.', 'It closes at or below $34.', 'It closes 15% or more below its level.',
      'It closes 15 percent lower than on Dec 9.', 'It closes lower.', 'It closed 15% higher by June.',
    ]) expect(speaksOfTheStock(text), text).toBe(true);
    for (const text of [
      'It closes 2 lower docks.', 'It closes lower-tier yards.', 'It closes lower deck cabins.', 'It closes 15 yards under its new plan.', 'It closes down 15% of its yards.',
      'Its market share falls.', 'Its share of the boat market falls.', 'Earnings per share fall.', 'It shares a yard with a rival.', 'Its stock of boats grows.', 'Boats are out of stock.', 'The stock exchange stops.', 'It plans to close a yard.', 'A close rival wins.', 'The contract comes to a close.', '', null]) expect(speaksOfTheStock(text), String(text)).toBe(false);
  });
  it('an "or" that joins two things is a second event; one that widens a figure or a state is none', () => {
    for (const text of ['It loses the contract or closes a yard.', 'Costs rise, or sales fall.', 'It loses 2 buyers or closes a yard.', 'It cuts or drops its ferry line.', 'Sales fall 10% or the yard closes.']) expect(namesTwoEvents(text), text).toBe(true);
    for (const text of [
      '20% or more', '15% or lower', 'by 15 percent or more', '$5 billion or less', 'flat or lower', 'lower or flat', 'at or below $5', 'on or before June 30', 'one or two yards', 'June or July', 'Q3 or Q4', '1,000 boats or fewer', 'all or part of it',
      'a day or two', 'sooner or later', 'more or less', 'whether or not it sells', 'a week or so', 'no "or" at all'.replace('"or"', 'word'), '',
    ]) expect(namesTwoEvents(text), text).toBe(false);
  });
});

describe('i: "flat or lower" is one state, that nothing grows, and a clause that says one half of it drops the other', () => {
  it.each([
    'Boat sales are flat or lower.', 'Boat sales are lower or flat.', 'Boat sales are unchanged or fall.', 'Boat sales fall or stay flat.', 'Boat sales stay flat, or fall.', 'Boat sales do not grow, or decline.', 'Boat sales don\'t grow or they fall.',
    'Boat sales stop growing or drop from a year before.', 'Boat sales stall or shrink.', 'Growth is zero or negative.',
  ])('"%s"', (stored) => {
    expect(namesTwoEvents(stored)).toBe(false);
    for (const whole of ['boat sales do not grow', 'Quillon Boats sells no more boats than before', 'boat sales stop growing', 'boat sales fail to rise', 'boat sales don\'t increase', 'boat sales stay the same or fall']) expect(dropsOneOfTwo(whole, stored), whole).toBe(false);
    for (const half of ['boat sales fall', 'boat sales are flat', 'boat sales stay flat', 'Quillon Boats sells fewer boats', 'Quillon Boats gets no more orders', 'boat sales do not grow as fast', 'boat buyers leave']) expect(dropsOneOfTwo(half, stored), half).toBe(true);
  });
  it('a second thing that only begins like one is an event', () => {
    for (const stored of [
      'Boat sales are flat or fall short of the forecast.', 'Quillon does not grow or drops its ferry line.', 'Boat sales are flat or costs rise.', 'Boat sales fall 10% or more than 5 yards close.', 'Boat sales fall 10% or fewer than 5 yards stay open.',
    ]) { expect(namesTwoEvents(stored), stored).toBe(true); expect(dropsOneOfTwo('boat sales do not grow', stored), stored).toBe(true); }
  });
  it('a time that is widened is one time', () => {
    for (const stored of ['Quillon delivers the ferry in June or later.', 'Quillon delivers the ferry next year or later.', 'The stock falls 15% or deeper.', 'The stock falls to $34 or beneath.', 'The stock falls 15%, or more.']) expect(namesTwoEvents(stored), stored).toBe(false);
    for (const stored of ['Quillon delivers the ferry in June or later deliveries stop.', 'Quillon delivers the ferry in June or the tug sinks.']) expect(namesTwoEvents(stored), stored).toBe(true);
  });
});

describe('j: a deadline keeps its day, as exactly as the stored test gives it', () => {
  const loses = (plain, text, day = null) => losesItsDeadline(plain, { text, day });
  it.each([
    'By June 30, the yard has not opened.', 'The yard by June 30 has not opened.', 'As of June 30 the yard is not open.', 'Through June 30 the yard does not open.', 'On June 30 the yard is still shut.', 'In time for June 30 the yard does not open.',
    'The yard is not open ahead of June 30.', 'June 30 passes without the yard opening.', 'June 30 comes and goes with no open yard.', 'The June 30 deadline passes with no open yard.', 'The June 30 deadline for the yard passes with no opening.',
    'June 30 comes without an open yard.', 'Quillon lets June 30 pass without opening its yard.', 'The yard opens no sooner than June 30.', 'The yard takes longer than June 30 to open.', 'The yard is not open on June 30.', 'The yard does not open at all on June 30.',
    'The deadline of June 30 passes without the yard opening.', 'Quillon misses the June 30 deadline for its yard.', 'Quillon opens its yard later than June 30.', 'Quillon opens its yard after June 30, 2027.', 'Quillon delays its yard to June 30.', '30 June passes, and the yard is not open.',
  ])('the day is found wherever it stands: "%s"', (text) => {
    expect(loses('the yard is not open', text)).toBe(true);
    expect(loses('the yard is still shut', text)).toBe(true);
    expect(loses('the yard is not open by June', text)).toBe(true);
    expect(loses('the yard is not open by June 30', text)).toBe(false);
    expect(loses('the yard opens late', text)).toBe(false);
  });
  it.each([
    ['The yard is still shut in June.', 'the yard is not open by June'], ['The yard stays shut in 2027.', 'the yard stays shut in 2027'], ['At its next report the yard is still shut.', 'the yard is still shut at its next report'],
    ['The yard is not approved at the agency\'s June 30 meeting.', 'the yard is not approved at the June 30 meeting'], ['The yard is not open this year.', 'the yard is not open by the end of the year'], ['No buyer for the yard is named in June.', 'no buyer for the yard is named in June'],
    ['The yard is not open 90 days after the filing.', 'the yard is not open 90 days after the filing'], ['The yard does not open for two years.', 'the yard does not open for years'], ['The yard does not open in the summer.', 'the yard does not open in the summer'],
    ['Quillon misses its deadline for the yard.', 'the yard is not open by its deadline'], ['Quillon delays its yard until after the summer.', 'the yard is not open before the end of summer'], ['The yard is unfinished by year end.', 'the yard is not ready by the end of the year'],
  ])('a month, a year or a time in words, of a state that goes on: "%s"', (text, kept) => {
    expect(loses('the yard is not open', text)).toBe(true);
    expect(loses(kept, text)).toBe(false);
  });
  it('what is no deadline: a cause after "by", a time something is measured against, and a month a thing happens in', () => {
    for (const [plain, text] of [
      ['boat sales do not rise', 'Boat sales are not boosted by new results.'], ['boat sales do not grow', 'Boat sales do not grow in June.'], ['Quillon Boats sells no more boats', 'Quillon sells no more boats this summer.'],
      ['Quillon Boats does not beat its forecast', 'Quillon does not beat its forecast at its June 30 report.'], ['Quillon Boats still sells no more boats', 'Quillon still sells no more boats than in the year before.'],
      ['Quillon Boats does not raise its prices', 'Quillon does not raise its prices by 5%.'], ['boat sales do not reach their old level', 'Boat sales slip to 2019 levels.'],
    ]) expect(loses(plain, text), text).toBe(false);
  });
  it('a stored test with a day of its own and a "not": the clause has to say some time', () => {
    const day = '2027-06-30';
    expect(loses('Quillon Boats does not launch the ferry', 'Quillon does not launch the ferry on schedule.', day)).toBe(true);
    for (const plain of ['Quillon Boats does not launch the ferry on schedule', 'Quillon Boats does not launch the ferry by June 30', 'Quillon Boats launches the ferry late']) expect(loses(plain, 'Quillon does not launch the ferry on schedule.', day), plain).toBe(false);
    expect(loses('Quillon Boats does not launch the ferry', 'Quillon does not launch the ferry.')).toBe(false);
  });
  it('"do not fall" says no time', () => {
    expect(loses('fares do not fall', 'Fares do not fall by the end of the year.')).toBe(true);
    expect(loses('fares do not drop by the fall', 'Fares do not fall by the end of the year.')).toBe(false);
    expect(loses('fares do not drop in the fall', 'Fares do not fall by the end of the year.')).toBe(false);
  });
  it.each([
    ['a stored day asks for a day', 'The yard has not opened by June 30.', [['the yard is not open', true], ['the yard is not open by June', true], ['the yard is not open by June 30', false]]],
    ['a stored month asks for a month', 'The yard has not opened by June.', [['the yard is not open', true], ['the yard is not open by summer', true], ['the yard is not open by June', false], ['the yard is not open by June 30', false]]],
    ['a stored year asks for a year', 'The yard has not opened by 2028.', [['the yard is not open', true], ['the yard is not open by June', true], ['the yard is not open by 2028', false]]],
    ['a time in words asks for a time', 'The yard has not opened by its next report.', [['the yard is not open', true], ['the yard is not open at its next report', false], ['the yard is not open by the end of the year', false]]],
  ])('%s: "%s"', (_name, text, rows) => {
    for (const [plain, answer] of rows) expect(loses(plain, text), plain).toBe(answer);
  });
  it('the day of the stored test\'s own field counts, where its text says "has not"', () => {
    expect(loses('the yard is not open', 'The yard has not opened.', '2027-06-30')).toBe(true);
    expect(loses('the yard is not open by June 30', 'The yard has not opened.', '2027-06-30')).toBe(false);
    expect(loses('the hull trial does not meet its goal', 'The hull trial misses its goal.', '2027-06-30')).toBe(false);
    expect(loses('fewer boats sell', 'Fewer boats sell.', '2027-06-30')).toBe(false);
  });
  it('a clause that says it happens has no deadline to lose; one that says "not" of a thing that happened has, where the stored test names a limit', () => {
    expect(loses('the yard opens late', 'The yard has not opened by June 30.')).toBe(false);
    expect(loses('the yard closes', 'The yard closes by June 30.')).toBe(false);
    expect(loses('the yard does not open', 'The yard closes by June 30.')).toBe(true);
    expect(loses('the yard does not open', 'The yard closes in June.')).toBe(false);
  });
});

describe('what the plans row is told about a part and a stretch: a plain line that drops one leaves a number out', () => {
  /** `keeps` of the stored record, for a news test's text and a clause written from it. */
  const keepsOf = (text, clause) => {
    const form = formOf({ kind: 'news' });
    form.fields.wrongIf = { ...form.fields.wrongIf, text };
    const line = { written: clause, trimmed: null, refused: null, shown: clause };
    return plainLinesOf({
      form, input: plainInputOf(form), test: line, testBy: 'model', question: line, wordsVersion: 2, startedAt: '2026-12-29T20:00:01.000Z', at: '2026-12-29T20:00:03.000Z',
      call: { made: true, model: 'm', inputTokens: 1, outputTokens: 1, costUsd: 0, elapsedMs: 1, budgetMs: 1 },
    }).test.keeps;
  };
  it.each([
    ['a part kept', 'Zentrobe Sheds loses a third of its shops.', 'Zentrobe Sheds loses a third of its shops', true],
    ['the same part, said another way', 'Zentrobe Sheds loses a third of its shops.', 'one third of its shops leave Zentrobe Sheds', true],
    ['a part dropped', 'Zentrobe Sheds loses a third of its shops.', 'Zentrobe Sheds loses many of its shops', false],
    ['a fourth part dropped', 'Zentrobe Sheds loses a quarter of its shops.', 'Zentrobe Sheds loses many of its shops', false],
    ['a place in a row is no number the line must keep', 'Zentrobe Sheds opens its third yard late.', 'Zentrobe Sheds opens a yard late', true],
    ['a quarter that is a stretch is no number, and "three months" says it', 'Zentrobe Sheds sells fewer sheds in the next quarter.', 'Zentrobe Sheds sells fewer sheds for three months', true],
    ['"three months" for the quarter keeps no other three', 'Zentrobe Sheds closes three yards in the next quarter.', 'Zentrobe Sheds closes yards for three months', false],
    ['the three yards kept beside it', 'Zentrobe Sheds closes three yards in the next quarter.', 'Zentrobe Sheds closes three yards for three months', true],
    ['the year of the quarter dropped', 'Zentrobe Sheds sells fewer sheds in the fourth quarter of 2027.', 'Zentrobe Sheds sells fewer sheds in the last three months of the year', false],
    ['the year of the quarter kept', 'Zentrobe Sheds sells fewer sheds in the fourth quarter of 2027.', 'Zentrobe Sheds sells fewer sheds in the last three months of 2027', true],
  ])('%s', (_name, text, clause, keeps) => {
    expect(keepsOf(text, clause)).toBe(keeps);
  });
  it('"keeps every part" asks for the same part as often counted: two thirds are not kept by one third', () => {
    expect(keepsParts('two thirds of its boats leak', 'Two thirds of its boats leak.')).toBe(true);
    expect(keepsParts('a third of its boats leak', 'Two thirds of its boats leak.')).toBe(false);
    expect(keepsParts('boats leak', 'Boats leak.')).toBe(true);
  });
  it('what stands beside a thing in a row may be a part or a place: the clause keeps it, whichever it is', () => {
    expect(keepsParts('Quillon Boats loses a boat buyer', 'Quillon loses a third boat buyer.')).toBe(false);
    expect(keepsParts('Quillon Boats loses a third boat buyer', 'Quillon loses a third boat buyer.')).toBe(true);
  });
});

describe('no reading is slow, whatever a long answer holds', () => {
  // The model's answer is held to a few hundred tokens and a stored line is short, but a pattern that doubles its work with every word would
  // hang the plan's own request. Each line here is 4,000 characters of one repeated piece, the kind each pattern has to give up on.
  const PIECES = [
    'a ', 'the last ', 'last three ', '1 or ', 'or ', 'more or ', 'not by the ', 'not by the end of the ', 'by the the the ', 'first second ', 'U.S.', 'three-', 'three months ', 'a third ', 'one third of ', 'quarter of ', 'Q3 and ',
    'is not expected to be ', 'no expected to ', 'closes at least ', 'share of the ', 'this one ', 'a-b-', 'n\'t ', '1.', 'this two or three big ', 'the close of ', 'has not ', 'x', 'X',
  ];
  it('twelve readings and the whole check, over each of them', () => {
    const readings = [
      onlySaysWhenDue, speaksOfTheStock, namesTwoEvents, withoutUnitedStates, withoutInitialPoints, (t) => holdsUnitedStates(t, company.boats), (t) => losesItsDeadline(t, { text: t, day: '2027-06-30' }),
      (t) => withoutStretches(t, t), (t) => miscountsStretch(t, t), (t) => staleTimeOf(t, 'x'), (t) => strayPartOf(t, 'x'), (t) => keepsParts(t, t),
    ];
    expect(readings).toHaveLength(12);
    const started = performance.now();
    for (const piece of PIECES) {
      const line = piece.repeat(Math.ceil(4000 / piece.length)).slice(0, 4000);
      for (const end of ['', ' before 2028', '!']) for (const reading of readings) reading(`${line}${end}`);
      const { refused } = checkPlainLine('test', line, { company: company.boats, route: 'idea', stored: { text: line.slice(0, 400) } });
      expect(refused, piece).not.toBeNull();
    }
    // about a second here for all of them; a pattern that gets out of hand takes minutes
    expect(performance.now() - started).toBeLessThan(30_000);
  });
  it('and none falls over what is no text', () => {
    for (const none of [null, undefined, 7, {}, []]) {
      expect(onlySaysWhenDue(none)).toBe(false);
      expect(speaksOfTheStock(none)).toBe(false);
      expect(namesTwoEvents(none)).toBe(false);
      expect(withoutUnitedStates(none)).toBe('');
      expect(withoutStretches(none, none)).toBe('');
      expect(miscountsStretch(none, none)).toBe(false);
      expect(staleTimeOf(none, none)).toBeNull();
      expect(strayPartOf(none, none)).toBeNull();
      expect(keepsParts(none, none)).toBe(true);
    }
  });
});
