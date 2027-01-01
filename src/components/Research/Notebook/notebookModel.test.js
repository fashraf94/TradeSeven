// src/components/Research/Notebook/notebookModel.test.js
//
// What the notebook's screens work out from a notebook: the words beside a note, its order on a shelf, the note as it read on an earlier day,
// and the year played again.

import { describe, expect, it } from 'vitest';
import { APPLE, FIRST_LOOK, FIRST_NOTES } from './__fixtures__/appleNotebook.js';
import {
  ASK, LEAD, LEAST, chipOf, countOf, dayText, fillAt, fillOf, footOf, isDrawn, keyOf, notebookOn, openingShelf, partsOf, placeOf, placesOn, playPoints,
  readable, rowEndOf, shelfNotes, shownPrices, sourceOf, storyDay, subtitlesOf, tallyOf, titleName, writerOf,
} from './notebookModel.js';

const noteOf = (id) => APPLE.notes.find((note) => note.id === id);
const ids = (notes) => notes.map((note) => note.id);
const withNote = (id, words) => ({ ...noteOf(id), ...words });

describe('days, as they are written', () => {
  it('names another year, and only another one', () => {
    expect(dayText('2026-03-20')).toBe('Mar 20');
    expect(dayText('2026-03-02', '2026-12-30')).toBe('Mar 2');
    expect(dayText('2025-12-31', '2026-01-02')).toBe('Dec 31, 2025');
  });
  it('says today, last night, yesterday and so far in a story', () => {
    const today = '2026-03-01';
    expect(storyDay({ day: today, night: true }, today)).toBe('Today');
    expect(storyDay({ day: '2026-02-28', night: true }, today)).toBe('Last night');
    expect(storyDay({ day: '2026-02-28' }, today)).toBe('Yesterday');
    expect(storyDay({ day: '2026-02-27', night: true }, today)).toBe('Feb 27');
    expect(storyDay({ day: null }, today)).toBe('So far');
  });
  it('finds a day among market days: a weekend stands on its Friday, never on the Monday that had not come', () => {
    const dates = ['2026-03-20', '2026-03-23', '2026-03-24', '2026-03-25'];
    expect(['2026-01-01', '2026-03-20', '2026-03-22', '2026-03-23', '2026-03-24', '2026-03-25', '2027-01-01'].map((day) => placeOf(dates, day))).toEqual([0, 0, 0, 1, 2, 3, 3]);
    expect(placeOf([], '2026-03-20')).toBe(0);
  });
});

describe('what stands beside a note', () => {
  it('a count is worked out from the proof itself', () => {
    expect(countOf(noteOf('average').proof)).toEqual({ n: 7, of: 11 });
    const moves = [{ pct: -1 }, { pct: 2 }, { pct: 0 }, { pct: 3 }];
    expect(countOf({ kind: 'moves', says: 'fell', moves })).toEqual({ n: 1, of: 4 });
    expect(countOf({ kind: 'moves', says: 'rose', moves })).toEqual({ n: 2, of: 4 });
    // A move that prints as 0.0% is not a fall, and not a rise.
    expect(['fell', 'rose'].map((says) => countOf({ kind: 'moves', says, moves: [{ pct: -0.04 }, { pct: 0.04 }, { pct: -0.06 }] }).n)).toEqual([1, 0]);
    expect(countOf(noteOf('microsoft').proof)).toEqual({ n: 56, of: 100 });
    expect(countOf(noteOf('phone').proof)).toBeNull();
    expect(countOf(null)).toBeNull();
  });
  it('a plan’s own result goes first, then the proof’s number, then what the note was given', () => {
    expect(Object.fromEntries(APPLE.notes.map((note) => [note.id, tallyOf(note, APPLE.plans)]))).toEqual({
      phone: '53%', sales: '+15%', chips: '', average: '7 of 11', microsoft: '56 of 100', reports: '6 of 8', sold: '+7.6%', climb: '−7.8%', own: '', held: '−2.3%',
    });
    expect(tallyOf({ proof: { kind: 'share', parts: [{ name: 'The rest', pct: 47 }, { name: 'iPhone', pct: 53, own: true }] } }, [])).toBe('53%');
    expect(tallyOf({ tally: 'half', proof: { kind: 'share', parts: [{ name: 'iPhone', pct: 53 }] } }, [])).toBe('half');
    // From nothing, or from a loss, there is no percent.
    const pair = (was, is) => tallyOf({ proof: { kind: 'pair', rows: [{ value: was }, { value: is }] } }, []);
    expect([pair(200, 150), pair(0, 150), pair(-3, 2), pair(3, -3)]).toEqual(['−25%', '', '', '−200%']);
    // A plan that still runs has come to nothing yet.
    const running = APPLE.plans.map((plan) => (plan.id === 'third' ? { ...plan, to: null, exit: null, movePct: null } : plan));
    expect(tallyOf(noteOf('held'), running)).toBe('');
    // One that is over and came to nothing says so.
    expect(tallyOf(noteOf('held'), [{ ...APPLE.plans[2], movePct: 0 }])).toBe('0.0%');
  });
  it('the chip says new first, then what its plan came to, then how it stands', () => {
    const chip = (note) => chipOf(note, APPLE.plans);
    expect(chip(withNote('held', { isNew: true }))).toEqual({ text: 'New', tone: 'new' });
    expect(chip(noteOf('sold'))).toEqual({ text: '+7.6%', tone: 'up' });
    expect(chip(noteOf('climb'))).toEqual({ text: '−7.8%', tone: 'down' });
    for (const movePct of [0, -0.04, 0.04]) expect(chipOf(noteOf('sold'), [{ ...APPLE.plans[0], movePct }])).toEqual({ text: '0.0%', tone: 'flat' });
    // A habit that stopped since the player last looked says so, before it says that it is new.
    expect(chip(withNote('microsoft', { isNew: true }))).toEqual({ text: 'Stopped', tone: 'stopped' });
    expect(['average', 'phone', 'microsoft', 'own'].map((id) => chip(noteOf(id)))).toEqual([
      { text: 'Still holds', tone: 'up' }, { text: 'Still true', tone: 'up' }, { text: 'Stopped', tone: 'stopped' }, { text: 'Your words', tone: 'own' },
    ]);
    // A look back on a plan that still runs has nothing to say yet.
    expect(chipOf(noteOf('held'), [])).toBeNull();
  });
  it('a row ends on that word when the note stopped or is new, and on its few letters otherwise', () => {
    const end = (note) => rowEndOf(note, APPLE.plans);
    expect(APPLE.notes.map(end)).toEqual([
      { text: '53%', tone: null }, { text: '+15%', tone: null }, { text: '', tone: null }, { text: '7 of 11', tone: null }, { text: 'Stopped', tone: 'stopped' }, { text: '6 of 8', tone: null },
      { text: '+7.6%', tone: 'up' }, { text: '−7.8%', tone: 'down' }, { text: '', tone: null }, { text: '−2.3%', tone: 'down' },
    ]);
    expect([withNote('held', { isNew: true }), withNote('microsoft', { isNew: true })].map((note) => end(note).text)).toEqual(['New', 'Stopped']);
    expect(rowEndOf(noteOf('held'), [])).toEqual({ text: '', tone: null });
  });
  it('the player’s own words about a plan do not wear that plan’s result', () => {
    const own = withNote('own', { planId: 'second' });
    expect(chipOf(own, APPLE.plans)).toEqual({ text: 'Your words', tone: 'own' });
    expect(rowEndOf(own, APPLE.plans)).toEqual({ text: '', tone: null });
  });
  it('the line under a picture has its day after its words', () => {
    expect(footOf(noteOf('sales'), '2026-12-30')).toEqual(['Source', 'Apple’s yearly results, Nov 2']);
    expect(footOf(noteOf('sales'), '2027-02-01')).toEqual(['Source', 'Apple’s yearly results, Nov 2, 2026']);
    expect(footOf(noteOf('average'), '2026-12-30')).toEqual(['Right now', 'The price is 8% above it.']);
    expect(footOf({ foot: null }, '2026-12-30')).toBeNull();
  });
  it('who wrote it and where it came from', () => {
    expect(['average', 'phone', 'held', 'own'].map((id) => writerOf(noteOf(id)))).toEqual(['Trend Follower', 'Shadow', 'Film Room', 'You']);
    expect([withNote('average', { byName: undefined }), withNote('phone', { byName: undefined })].map(writerOf)).toEqual(['Your archetype', 'Your research agent']);
    expect(['average', 'sales', 'phone', 'microsoft', 'held', 'own'].map((id) => sourceOf(noteOf(id), APPLE))).toEqual([
      'Found in the chart, Mar 20', 'Found by a nightly check, Nov 3', 'Found by Dig Deeper, Mar 23', 'The Correlation Lab, Apr 8', 'Your third plan, reviewed, Aug 5', 'Your own words, Jun 10',
    ]);
    expect(sourceOf(FIRST_NOTES.average, FIRST_LOOK)).toBe('Found in the chart, today');
    // After the tenth, and for a plan that is not in this notebook any more, a plan goes without its number.
    const plans = Array.from({ length: 11 }, (_, i) => ({ id: `p${i}` }));
    expect(sourceOf(withNote('held', { planId: 'p9' }), { plans, today: APPLE.today })).toBe('Your tenth plan, reviewed, Aug 5');
    expect(sourceOf(withNote('held', { planId: 'p10' }), { plans, today: APPLE.today })).toBe('Your plan, reviewed, Aug 5');
    expect(sourceOf(withNote('held', { planId: 'gone' }), { plans, today: APPLE.today })).toBe('Your plan, reviewed, Aug 5');
  });
  it('a habit opens in parts, its proof first and its story last; any other note is one page', () => {
    expect(partsOf(noteOf('average')).map((part) => [part.kind, part.title])).toEqual([['proof', 'The count'], ['compared', 'Compared'], ['story', 'Its story']]);
    expect(partsOf(noteOf('reports')).map((part) => part.title)).toEqual(['The next day', 'A month later', 'Its story']);
    expect(partsOf(noteOf('microsoft')).map((part) => part.title)).toEqual(['Year by year', 'Its story']);
    // Whatever a habit is drawn from, its first part has a name.
    expect(['sales', 'phone', 'chips', 'sold'].map((id) => partsOf({ ...noteOf(id), shelf: 'habits' })[0].title)).toEqual(['Then and now', 'The parts', 'In their words', 'The plan']);
    expect(partsOf(withNote('average', { proof: null }))).toEqual([]);
    expect(partsOf(noteOf('sold'))).toEqual([]);
  });
  it('knows which pictures fill their room', () => {
    expect(['visits', 'moves', 'years', 'plan', 'share', 'pair', 'quote'].map((kind) => isDrawn({ kind }))).toEqual([true, true, true, true, false, false, false]);
    expect(isDrawn(null)).toBe(false);
  });
  it('a note whose picture has nothing to be drawn from is told in words alone', () => {
    const kept = (proof, notebook = APPLE) => readable({ ...notebook, notes: [withNote('sold', { proof })] }).notes[0].proof;
    for (const { proof } of APPLE.notes) expect(kept(proof)).toBe(proof);
    expect(kept(null)).toBeNull();
    expect(kept({ kind: 'plan', planId: 'gone' })).toBeNull();
    // A plan from before the prices begin has no place among them, and with no prices none has.
    expect(kept(noteOf('sold').proof, { ...APPLE, prices: { dates: ['2026-06-01'], closes: [300] } })).toBeNull();
    expect(kept(noteOf('sold').proof, { ...APPLE, prices: { dates: [], closes: [] } })).toBeNull();
    const empty = [{ kind: 'visits', visits: [] }, { kind: 'moves', moves: [] }, { kind: 'years', years: [] }, { kind: 'share', parts: [{ name: 'iPhone', pct: 0 }] }, { kind: 'pair', rows: [] }, { kind: 'a kind of a later day' }];
    expect(empty.map((proof) => kept(proof))).toEqual(empty.map(() => null));
    readable(APPLE).notes.forEach((note, i) => expect(note).toBe(APPLE.notes[i]));
  });
  it('a further part with nothing to be drawn from is left out; what it is compared with stays', () => {
    const { more: [compared] } = noteOf('average');
    const month = noteOf('reports').more[0];
    const [note] = readable({ ...APPLE, notes: [withNote('reports', { more: [compared, { ...month, moves: [] }, month, { kind: 'plan', planId: 'gone', title: 'That plan' }] })] }).notes;
    expect(note.more).toEqual([compared, month]);
    expect(note.proof).toBe(noteOf('reports').proof);
  });
});

describe('what the picture of a plan tells', () => {
  const told = (proof, more = {}) => playPoints(proof, { ...APPLE, ...more }).map(({ kind, day, price }) => [kind, day, ...(price ? [price] : [])]);
  it('is where we came in and left, a report, and the price on a day after it, in the order they came', () => {
    expect(told(noteOf('sold').proof)).toEqual([['bought', '2026-03-23', 251.49], ['sold', '2026-04-28', 270.71], ['report', '2026-04-30'], ['later', '2026-05-28', 312.51]]);
    expect(told(noteOf('held').proof).map(([kind]) => kind)).toEqual(['bought', 'report', 'sold']);
    // Of a weekend: the last price there was.
    expect(told({ planId: 'first', later: '2026-05-30' }).at(-1)).toEqual(['later', '2026-05-30', 312.06]);
    expect(told({ planId: 'first', later: '2026-04-28' })).toHaveLength(2);
  });
  it('has nothing that comes after the last price: no report that is still to come, and no end of a plan that runs', () => {
    expect(told({ planId: 'third', report: '2027-01-28', later: '2027-02-10' }).map(([kind]) => kind)).toEqual(['bought', 'sold']);
    expect(told({ planId: 'third', later: '2026-08-10' }, { plans: [{ ...APPLE.plans[2], to: null, exit: null }] }).map(([kind]) => kind)).toEqual(['bought', 'later']);
    expect(told({ planId: 'third' }, { plans: [{ ...APPLE.plans[2], to: null, exit: null }] })).toEqual([['bought', '2026-07-09', 316.22]]);
    expect(playPoints(noteOf('sold').proof, notebookOn(APPLE, '2026-04-29')).map((point) => point.kind)).toEqual(['bought', 'sold']);
  });
});

describe('the shelves', () => {
  it('a shelf stands in the order its notes were found, and one that stopped comes last', () => {
    expect(ids(shelfNotes(APPLE.notes, 'habits'))).toEqual(['average', 'reports', 'microsoft']);
    expect(ids(shelfNotes([...APPLE.notes].reverse(), 'company'))).toEqual(['phone', 'sales', 'chips']);
    expect(ids(shelfNotes(APPLE.notes, 'plays'))).toEqual(['sold', 'climb', 'own', 'held']);
  });
  it('what is still unknown has the last place, where there is something', () => {
    expect(placesOn(APPLE.notes, 'habits', APPLE.unknown)).toEqual(['average', 'reports', 'microsoft', ASK]);
    expect(placesOn(APPLE.notes, 'habits', { habits: null })).toEqual(['average', 'reports', 'microsoft']);
    expect(placesOn([], 'plays', undefined)).toEqual([]);
  });
  it('opens on its habits, or on the first shelf with a note, or on what the player can do something about', () => {
    expect(openingShelf(APPLE)).toBe('habits');
    expect(openingShelf({ notes: [noteOf('sold'), noteOf('phone')] })).toBe('company');
    expect(openingShelf({ notes: [noteOf('sold')] })).toBe('plays');
    expect(openingShelf(FIRST_LOOK)).toBe('habits');
    // A question nobody can act on today is no place to start.
    expect(openingShelf({ notes: [], unknown: { ...FIRST_LOOK.unknown, habits: { question: '?', how: '', act: null } } })).toBe('company');
    expect(openingShelf({ notes: [], unknown: { plays: { question: '?', act: 'dig' } } })).toBe('plays');
    expect(openingShelf({ notes: [] })).toBe('company');
  });
});

describe('the top of the notebook', () => {
  it('a long name gives way to the symbol', () => {
    expect(titleName({ name: 'Bristol Myers', symbol: 'BMY' })).toBe('Bristol Myers');
    expect(titleName({ name: 'Morgan Stanley', symbol: 'MS' })).toBe('Morgan Stanley');
    expect(titleName({ name: 'Bank of America', symbol: 'BAC' })).toBe('BAC');
    expect(titleName({ name: '', symbol: 'F' })).toBe('F');
  });
  it('counts its notes and plans, with a shorter line for where that does not fit', () => {
    expect(subtitlesOf(APPLE)).toEqual(['10 notes and 3 plans since Mar 20', '10 notes since Mar 20']);
    expect(subtitlesOf({ ...APPLE, notes: [noteOf('sold')], plans: [APPLE.plans[0]] })[0]).toBe('1 note and 1 plan since Mar 20');
    expect(subtitlesOf({ ...APPLE, plans: [], today: '2027-01-04' })[0]).toBe('10 notes since Mar 20, 2026');
    expect(subtitlesOf({ ...APPLE, notes: [] })).toEqual(['No notes yet. Your first look was Mar 20', 'Your first look, Mar 20']);
    expect(subtitlesOf(FIRST_LOOK)).toEqual(['Your first look, Mar 20']);
    expect(subtitlesOf({ ...FIRST_LOOK, notes: [FIRST_NOTES.phone] })).toEqual(['1 note, found today']);
  });
  it('says what the pins and the thick line are, where there are any', () => {
    const says = (notebook) => keyOf(notebook, shownPrices(notebook).dates);
    expect(says(APPLE)).toBe('Pins are notes. The thick line is when we owned it.');
    expect(says({ ...APPLE, plans: [] })).toBe('Each pin is a note, on the day it was found.');
    expect(says({ ...APPLE, notes: [] })).toBe('The thick line is when we owned it. No notes yet.');
    // From the second day on the picture shows more than what was before the first look.
    expect(says({ ...APPLE, notes: [], plans: [] })).toBe('A note gets its pin on the day it is found.');
    expect(says(FIRST_LOOK)).toBe('Its price before your first look. No notes yet.');
    expect(says({ ...APPLE, prices: { dates: [], closes: [] } })).toBe('We do not have its price right now.');
  });
  it('speaks of the thick line once it can be seen: one of a few days among many is a dot, or under the dot of today', () => {
    const { dates } = APPLE.prices;
    const thick = (notebook, from, to) => keyOf({ ...notebook, plans: [{ ...APPLE.plans[0], from, to }] }, shownPrices(notebook).dates).includes('The thick line');
    // In since today, on the first day and on the last; in and out on one day; three days of its 219.
    expect([thick(FIRST_LOOK, '2026-03-20', null), thick(APPLE, '2026-12-30', null), thick(APPLE, '2026-04-06', '2026-04-06'), thick(APPLE, dates.at(-4), null)]).toEqual([false, false, false, false]);
    expect([thick(APPLE, dates.at(-5), null), thick(APPLE, '2026-04-06', '2026-04-10')]).toEqual([true, true]);
    // In its second week a notebook shows 45 days, and one of them is wide enough.
    const young = { ...APPLE, today: '2026-04-01', notes: [], prices: { dates: dates.slice(0, placeOf(dates, '2026-04-01') + 1), closes: APPLE.prices.closes.slice(0, placeOf(dates, '2026-04-01') + 1) } };
    expect([shownPrices(young).dates.length, thick(young, '2026-04-01', null), thick(young, '2026-03-31', null)]).toEqual([45, false, true]);
  });
  it('speaks of no thick line where the only plan was over before the prices begin', () => {
    const from = (day) => { const n = placeOf(APPLE.prices.dates, day); return { dates: APPLE.prices.dates.slice(n), closes: APPLE.prices.closes.slice(n) }; };
    const says = (day, notes) => { const notebook = { ...APPLE, prices: from(day), plans: [APPLE.plans[0]], notes }; return keyOf(notebook, shownPrices(notebook).dates); };
    // It ended on April 28: that day alone is a dot, and the four before it are a line.
    for (const day of ['2026-04-29', '2026-04-28']) expect([says(day, APPLE.notes), says(day, [])]).toEqual(['Each pin is a note, on the day it was found.', 'A note gets its pin on the day it is found.']);
    expect(says('2026-04-22', APPLE.notes)).toBe('Pins are notes. The thick line is when we owned it.');
  });
  it('shows half a year on the first day, and after it a month before the first look or nine weeks in all', () => {
    const shown = (notebook) => shownPrices(notebook).dates;
    expect(shown(FIRST_LOOK)).toHaveLength(LEAST.firstDay);
    const all = shown(APPLE);
    expect(all.indexOf(APPLE.since)).toBe(LEAD);
    expect(all.at(-1)).toBe(APPLE.today);
    expect(shownPrices(APPLE).closes).toHaveLength(all.length);
    expect(shown({ ...APPLE, since: '2026-12-29' })).toHaveLength(LEAST.after);
    // A stock that came to the market three months ago, and one of a week ago, show what there is.
    const young = { dates: APPLE.prices.dates.slice(-60), closes: APPLE.prices.closes.slice(-60) };
    expect(shown({ ...APPLE, prices: young, since: young.dates[10] })).toHaveLength(60);
    const week = { dates: APPLE.prices.dates.slice(-5), closes: APPLE.prices.closes.slice(-5) };
    expect(shown({ ...APPLE, prices: week, since: week.dates[0] })).toHaveLength(5);
    expect(shown({ ...APPLE, prices: week, since: week.dates.at(-1), today: week.dates.at(-1) })).toHaveLength(5);
  });
});

describe('the notebook as it stood on an earlier day', () => {
  const on = (day, more = {}) => notebookOn({ ...APPLE, ...more }, day);
  const noteAt = (id, day, more) => on(day, more).notes.find((note) => note.id === id);

  it('has what had been found by then, whatever day of the week it is', () => {
    expect(ids(on('2026-04-08').notes)).toEqual(['phone', 'average', 'microsoft']);
    const weekend = withNote('own', { day: '2026-04-11' });
    expect([on('2026-04-10', { notes: [weekend] }).notes.length, on('2026-04-11', { notes: [weekend] }).notes.length]).toEqual([0, 1]);
  });
  it('takes the words of that day, up to the day they changed', () => {
    const words = (id, day) => { const note = noteAt(id, day); return [note.state, note.line, tallyOf(note, APPLE.plans)]; };
    expect(words('microsoft', '2026-04-08')).toEqual(['holds', 'It moves with Microsoft.', '62 of 100']);
    expect(words('microsoft', '2026-05-12')).toEqual(['holds', 'It moves with Microsoft.', '62 of 100']);
    expect(words('microsoft', '2026-05-13')).toEqual(['stopped', 'It no longer moves with Microsoft.', '53 of 100']);
    expect(words('microsoft', '2026-08-28')).toEqual(['stopped', 'It no longer moves with Microsoft.', '56 of 100']);
    expect(words('average', '2026-03-31')[2]).toBe('6 of 10');
    expect(words('average', '2026-04-01')[2]).toBe('7 of 11');
  });
  it('keeps no line of the story that had not happened, and nothing that speaks of today', () => {
    const then = noteAt('average', '2026-03-31', { notes: [withNote('average', { isNew: true })] });
    expect(then.story.map((line) => line.day)).toEqual(['2026-03-20', '2026-03-23']);
    expect(then.isNew).toBe(false);
    // What happened that day is in it.
    expect(noteAt('average', '2026-04-01').story.at(-1).text).toBe('The 11th time. It held again.');
    // What was kept with that day’s words stays; today’s own foot does not.
    expect(then.foot.text).toBe('Back at it today, for the 11th time.');
    expect(noteAt('average', '2026-06-01').foot).toBeNull();
    expect(noteAt('chips', '2026-12-30').story).toHaveLength(1);
  });
  it('a plan that had not ended still runs, and one that had not begun is not there', () => {
    expect(on('2026-06-08').plans).toEqual([APPLE.plans[0], { ...APPLE.plans[1], to: null, exit: null, movePct: null }]);
    expect(on('2026-06-09').plans).toEqual(APPLE.plans.slice(0, 2));
    // So a note on a plan that runs has no result yet.
    const early = withNote('climb', { day: '2026-06-04' });
    expect(tallyOf(early, on('2026-06-08').plans)).toBe('');
    expect(tallyOf(early, on('2026-06-09').plans)).toBe('−7.8%');
  });
  it('asks nothing: what was unknown that day is not kept, and today’s questions are not that day’s', () => {
    expect(placesOn(on('2026-04-08').notes, 'company', on('2026-04-08').unknown)).toEqual(['phone']);
    expect(on(APPLE.today).unknown).toBeNull();
  });
  it('has no price of a later day', () => {
    expect(on('2026-04-08').prices.dates.at(-1)).toBe('2026-04-08');
    expect(on('2026-04-11').prices.dates.at(-1)).toBe('2026-04-10');
    expect(on('2026-04-08').prices.closes).toHaveLength(on('2026-04-08').prices.dates.length);
  });
  it('words of that day whose picture cannot be drawn are told in words alone', () => {
    const then = [{ until: '2026-05-13', proof: { kind: 'plan', planId: 'gone' } }, { until: '2026-08-28', proof: { kind: 'visits', visits: [] } }];
    const notes = [withNote('microsoft', { earlier: then })];
    expect(['2026-04-08', '2026-05-13'].map((day) => noteAt('microsoft', day, { notes }).proof)).toEqual([null, null]);
    expect(noteAt('microsoft', '2026-08-28', { notes }).proof).toBe(noteOf('microsoft').proof);
  });
});

describe('the year, played again', () => {
  const prices = shownPrices(APPLE);
  const fill = fillOf(APPLE, prices.dates);
  /** A habit that stopped on May 13, held again on June 9, said it in other words from July 1, and stopped again on August 28. */
  const turning = { ...APPLE, notes: [noteOf('average'), withNote('microsoft', { earlier: [['2026-05-13', 'holds'], ['2026-06-09', 'stopped'], ['2026-07-01', 'holds'], ['2026-08-28', 'holds']].map(([until, state]) => ({ until, state })) })] };

  it('rests on every note on the day it was found, and on a habit again on each day it stopped or held again', () => {
    expect(fill.steps.map((step) => `${step.id} ${step.day}`)).toEqual([
      'average 2026-03-20', 'phone 2026-03-23', 'microsoft 2026-04-08', 'microsoft 2026-05-13', 'sold 2026-05-28', 'climb 2026-06-10', 'own 2026-06-10', 'reports 2026-07-27', 'held 2026-08-05', 'sales 2026-11-03', 'chips 2026-11-04',
    ]);
    expect(fillOf(turning, prices.dates).steps.map((step) => `${step.id} ${step.day}`)).toEqual(['average 2026-03-20', 'microsoft 2026-04-08', 'microsoft 2026-05-13', 'microsoft 2026-06-09', 'microsoft 2026-08-28']);
  });
  it('a habit that changed its words without stopping gets one rest, and one that was found stopped as well', () => {
    const days = (note) => fillOf({ ...APPLE, notes: [note, noteOf('chips')] }, prices.dates).steps.map((step) => step.day);
    expect(days(noteOf('reports'))).toEqual(['2026-07-27', '2026-11-04']);
    expect(days(withNote('microsoft', { earlier: [{ until: '2026-08-28' }] }))).toEqual(['2026-04-08', '2026-11-04']);
  });
  it('a habit does not stop before the day it was found, whatever it was given: each rest has its note', () => {
    for (const until of ['2026-04-02', '2026-04-08']) {
      const notebook = { ...APPLE, notes: [noteOf('average'), withNote('microsoft', { earlier: [{ until, state: 'holds' }] }), noteOf('chips')] };
      const { steps } = fillOf(notebook, prices.dates);
      expect(steps.map((step) => step.id)).toEqual(['average', 'microsoft', 'chips']);
      steps.forEach((step) => expect(notebookOn(notebook, step.day).notes.some((note) => note.id === step.id)).toBe(true));
    }
  });
  it('time runs on without a gap, through the last market day, in about twelve seconds', () => {
    expect(fill.steps[0].starts).toBe(0);
    fill.steps.forEach((step, i) => {
      expect(step.moves).toBeGreaterThan(step.starts);
      if (i) expect(step.starts).toBeCloseTo(fill.steps[i - 1].moves + (step.at - fill.steps[i - 1].at) * fill.pace, 6);
    });
    const last = fill.steps.at(-1);
    expect(fill.end).toBeCloseTo(last.moves + (prices.dates.length - 1 - last.at) * fill.pace, 6);
    expect(fill.end).toBeGreaterThan(9000);
    expect(fill.end).toBeLessThan(14000);
  });
  it('a full notebook plays no longer than fifteen seconds', () => {
    const notes = Array.from({ length: 60 }, (_, i) => ({ ...noteOf('sales'), id: `n${i}`, day: prices.dates[30 + 2 * i] }));
    expect(fillOf({ ...APPLE, notes }, prices.dates).end).toBeLessThan(15000);
  });
  it('shows the note it rests on, then the days going by to the next one', () => {
    const at = (t) => fillAt(fill, t);
    expect(at(0)).toEqual({ id: 'average', at: LEAD, day: '2026-03-20', stood: '2026-03-20' });
    expect(at(fill.steps[0].moves)).toEqual(at(0));
    const climb = fill.steps.findIndex((step) => step.id === 'climb');
    expect(at(fill.steps[climb].starts).id).toBe('climb');
    expect(at(fill.steps[climb].starts - 1).id).toBe('sold');
    // Two notes of one day take their turns, with no day going by between them.
    expect(at(fill.steps[climb + 1].starts)).toMatchObject({ id: 'own', at: fill.steps[climb].at });
    // The days pass, and the notebook stands as it did when that note was found.
    const reports = fill.steps.find((step) => step.id === 'reports');
    expect(at(reports.moves + 3.5 * fill.pace)).toMatchObject({ id: 'reports', day: '2026-07-30', stood: '2026-07-27' });
    expect(at(reports.moves + 3.5 * fill.pace).at).toBeCloseTo(reports.at + 3.5, 6);
    expect(at(fill.end).at).toBeCloseTo(prices.dates.length - 1, 6);
  });
  it('a note of a weekend has its own day, while the line waits on Friday and then goes on to Monday', () => {
    const weekend = fillOf({ ...APPLE, notes: [noteOf('phone'), withNote('own', { day: '2026-04-11' }), noteOf('chips')] }, prices.dates);
    const [, own] = weekend.steps;
    const at = (days) => { const { id, day, stood, at: place } = fillAt(weekend, own.moves + days * weekend.pace); return [id, day, stood, prices.dates[Math.floor(place)]]; };
    expect([at(-1), at(0.5), at(1.5)]).toEqual([['own', '2026-04-11', '2026-04-11', '2026-04-10'], ['own', '2026-04-11', '2026-04-11', '2026-04-10'], ['own', '2026-04-13', '2026-04-11', '2026-04-13']]);
  });
  it('notes from before the first price stand on their own days, and no day goes by between them', () => {
    const late = { dates: prices.dates.filter((day) => day >= '2026-04-01') };
    const days = ['2026-03-20', '2026-03-30', '2026-04-01', '2026-05-04'];
    const early = fillOf({ ...APPLE, notes: days.map((day, i) => withNote('sales', { id: `n${i}`, day })) }, late.dates);
    expect(early.steps.map((step) => fillAt(early, step.starts).day)).toEqual(days);
    expect(early.steps.map((step) => step.at)).toEqual([0, 0, 0, placeOf(late.dates, '2026-05-04')]);
    expect(fillAt(early, early.steps[2].moves + 1.5 * early.pace).day).toBe('2026-04-02');
  });
  it('between two rests no note comes in, none stops and none holds again', () => {
    for (const notebook of [APPLE, turning]) {
      const { steps } = fillOf(notebook, prices.dates);
      steps.forEach((step, i) => {
        const next = steps[i + 1]?.day ?? '9999';
        const standing = (day) => notebookOn(notebook, day).notes.map((note) => `${note.id} ${note.state === 'stopped'}`);
        for (const day of prices.dates.filter((one) => one > step.day && one < next)) expect(standing(day), day).toEqual(standing(step.day));
      });
    }
  });
  it('has nothing to play with one note, or with all of them on the last day', () => {
    expect(fillOf({ ...APPLE, notes: [noteOf('average')] }, prices.dates)).toBeNull();
    expect(fillOf({ ...FIRST_LOOK, notes: [FIRST_NOTES.average, FIRST_NOTES.phone] }, FIRST_LOOK.prices.dates)).toBeNull();
    expect(fillOf(FIRST_LOOK, FIRST_LOOK.prices.dates)).toBeNull();
    expect(fillOf(APPLE, [])).toBeNull();
  });
});
