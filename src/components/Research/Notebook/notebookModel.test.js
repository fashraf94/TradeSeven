// src/components/Research/Notebook/notebookModel.test.js
//
// What the notebook's screens work out from a notebook: the words beside a note, its order on a shelf, the note as it read on an earlier day,
// and the year played again.

import { describe, expect, it } from 'vitest';
import { APPLE, FIRST_LOOK, FIRST_NOTES } from './__fixtures__/appleNotebook.js';
import {
  ASK, LEAD, LEAST, chipOf, countOf, dayText, fillAt, fillOf, footOf, isDrawn, keyOf, noteOn, openingShelf, partsOf, placeOf, placesOn, readable,
  shelfNotes, shownPrices, sourceOf, storyDay, subtitlesOf, tallyOf, titleName, writerOf,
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
  it('finds a day among market days: the first on or after it, and the last for a day past them all', () => {
    const dates = ['2026-03-20', '2026-03-23', '2026-03-24', '2026-03-25'];
    expect(['2026-01-01', '2026-03-20', '2026-03-21', '2026-03-23', '2026-03-25', '2027-01-01'].map((day) => placeOf(dates, day))).toEqual([0, 0, 1, 1, 3, 3]);
  });
});

describe('what stands beside a note', () => {
  it('a count is worked out from the proof itself', () => {
    expect(countOf(noteOf('average').proof)).toEqual({ n: 7, of: 11 });
    const moves = [{ pct: -1 }, { pct: 2 }, { pct: 0 }, { pct: 3 }];
    expect(countOf({ kind: 'moves', says: 'fell', moves })).toEqual({ n: 1, of: 4 });
    expect(countOf({ kind: 'moves', says: 'rose', moves })).toEqual({ n: 2, of: 4 });
    expect(countOf(noteOf('phone').proof)).toBeNull();
    expect(countOf(null)).toBeNull();
  });
  it('a plan’s own result goes first, then the proof’s number, then what the note was given', () => {
    expect(Object.fromEntries(APPLE.notes.map((note) => [note.id, tallyOf(note, APPLE.plans)]))).toEqual({
      phone: '53%', sales: '+15%', chips: '', average: '7 of 11', microsoft: '56 of 100', reports: '6 of 8', sold: '+7.6%', climb: '−7.8%', own: '', held: '−2.3%',
    });
    expect(tallyOf({ proof: { kind: 'share', parts: [{ name: 'The rest', pct: 47 }, { name: 'iPhone', pct: 53, own: true }] } }, [])).toBe('53%');
    // A plan that still runs has come to nothing yet.
    const running = APPLE.plans.map((plan) => (plan.id === 'third' ? { ...plan, to: null, exit: null, movePct: null } : plan));
    expect(tallyOf(noteOf('held'), running)).toBe('');
  });
  it('the chip says new first, then what its plan came to, then how it stands', () => {
    const chip = (note) => chipOf(note, APPLE.plans);
    expect(chip(withNote('held', { isNew: true }))).toEqual({ text: 'New', tone: 'new' });
    expect(chip(noteOf('sold'))).toEqual({ text: '+7.6%', tone: 'up' });
    expect(chip(noteOf('climb'))).toEqual({ text: '−7.8%', tone: 'down' });
    expect(chipOf(noteOf('sold'), [{ ...APPLE.plans[0], movePct: 0 }])).toEqual({ text: '0.0%', tone: 'flat' });
    expect(['average', 'phone', 'microsoft', 'own'].map((id) => chip(noteOf(id)))).toEqual([
      { text: 'Still holds', tone: 'up' }, { text: 'Still true', tone: 'up' }, { text: 'Stopped', tone: 'stopped' }, { text: 'Your words', tone: 'own' },
    ]);
    // A look back on a plan that still runs has nothing to say yet.
    expect(chipOf(noteOf('held'), [])).toBeNull();
  });
  it('the player’s own words about a plan do not wear that plan’s result', () => {
    const own = withNote('own', { planId: 'second' });
    expect(chipOf(own, APPLE.plans)).toEqual({ text: 'Your words', tone: 'own' });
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
    expect([{ kind: 'visits', visits: [] }, { kind: 'moves', moves: [] }, { kind: 'years', years: [] }, { kind: 'a kind of a later day' }].map((proof) => kept(proof))).toEqual([null, null, null, null]);
    expect(readable(APPLE).notes[0]).toBe(APPLE.notes[0]);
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
  it('says what the pins and the violet are, where there are any', () => {
    expect(keyOf(FIRST_LOOK)).toBe('Apple before your first look. No notes yet.');
    expect(keyOf({ ...APPLE, plans: [] })).toBe('Each pin is a note, on the day you found it.');
    expect(keyOf(APPLE)).toBe('Each pin is a note. Violet is when we were in.');
    expect(keyOf({ ...APPLE, prices: { dates: [], closes: [] } })).toBe('Its price is not in right now.');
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

describe('a note as it read on an earlier day', () => {
  it('takes the words of that day, up to the day they changed', () => {
    const words = (id, day) => { const { state, line } = noteOn(noteOf(id), day); return [state, line, tallyOf(noteOn(noteOf(id), day), APPLE.plans)]; };
    expect(words('microsoft', '2026-04-08')).toEqual(['holds', 'It moves with Microsoft.', '63 of 100']);
    expect(words('microsoft', '2026-05-12')).toEqual(['holds', 'It moves with Microsoft.', '63 of 100']);
    expect(words('microsoft', '2026-05-13')).toEqual(['stopped', 'It no longer moves with Microsoft.', '53 of 100']);
    expect(words('microsoft', '2026-08-28')).toEqual(['stopped', 'It no longer moves with Microsoft.', '56 of 100']);
    expect(words('average', '2026-03-31')[2]).toBe('6 of 10');
    expect(words('average', '2026-04-01')[2]).toBe('7 of 11');
  });
  it('keeps no line of the story that had not happened, and nothing that speaks of today', () => {
    const then = noteOn({ ...noteOf('average'), isNew: true }, '2026-03-31');
    expect(then.story.map((line) => line.day)).toEqual(['2026-03-20', '2026-03-23']);
    expect(then.isNew).toBe(false);
    // What happened that day is in it.
    expect(noteOn(noteOf('average'), '2026-04-01').story.at(-1).text).toBe('The 11th time. It held again.');
    // What was kept with that day's words stays; today's own foot does not.
    expect(then.foot.text).toBe('Back at it today, for the 11th time.');
    expect(noteOn(noteOf('average'), '2026-06-01').foot).toBeNull();
    expect(noteOn(noteOf('chips'), '2026-12-30').story).toHaveLength(1);
  });
});

describe('the year, played again', () => {
  const prices = shownPrices(APPLE);
  const fill = fillOf(APPLE, prices.dates);

  it('rests on every note on the day it was found, and on a habit again on the day it stopped', () => {
    expect(fill.steps.map((step) => `${step.id} ${step.day}`)).toEqual([
      'average 2026-03-20', 'phone 2026-03-23', 'microsoft 2026-04-08', 'microsoft 2026-05-13', 'sold 2026-05-28', 'climb 2026-06-10', 'own 2026-06-10', 'reports 2026-07-27', 'held 2026-08-05', 'sales 2026-11-03', 'chips 2026-11-04',
    ]);
  });
  it('a habit that changed its words without stopping gets one rest, and one that was found stopped as well', () => {
    const days = (note) => fillOf({ ...APPLE, notes: [note, noteOf('chips')] }, prices.dates).steps.map((step) => step.day);
    expect(days(noteOf('reports'))).toEqual(['2026-07-27', '2026-11-04']);
    expect(days(withNote('microsoft', { earlier: [{ until: '2026-08-28', tally: '53 of 100' }] }))).toEqual(['2026-04-08', '2026-11-04']);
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
    expect(at(0)).toEqual({ id: 'average', at: LEAD, day: '2026-03-20' });
    expect(at(fill.steps[0].moves)).toEqual({ id: 'average', at: LEAD, day: '2026-03-20' });
    expect(at(fill.steps[0].moves + 1)).toMatchObject({ id: 'average', day: null });
    const climb = fill.steps.findIndex((step) => step.id === 'climb');
    expect(at(fill.steps[climb].starts).id).toBe('climb');
    expect(at(fill.steps[climb].starts - 1).id).toBe('sold');
    // Two notes of one day take their turns, with no day going by between them.
    expect(at(fill.steps[climb + 1].starts)).toMatchObject({ id: 'own', at: fill.steps[climb].at });
    const reports = fill.steps.find((step) => step.id === 'reports');
    expect(at(reports.moves + 3 * fill.pace).at).toBeCloseTo(reports.at + 3, 6);
    expect(at(fill.end).at).toBeCloseTo(prices.dates.length - 1, 6);
  });
  it('a plan’s picture ends on the day its note was found; no other proof is touched', () => {
    const proof = (id) => fill.notes.find((note) => note.id === id).proof;
    expect(proof('sold')).toEqual({ ...noteOf('sold').proof, until: '2026-05-28' });
    expect(proof('average')).toBe(noteOf('average').proof);
  });
  it('has nothing to play with one note, or with all of them on the last day', () => {
    expect(fillOf({ ...APPLE, notes: [noteOf('average')] }, prices.dates)).toBeNull();
    expect(fillOf({ ...FIRST_LOOK, notes: [FIRST_NOTES.average, FIRST_NOTES.phone] }, FIRST_LOOK.prices.dates)).toBeNull();
    expect(fillOf(FIRST_LOOK, FIRST_LOOK.prices.dates)).toBeNull();
    expect(fillOf(APPLE, [])).toBeNull();
  });
});
