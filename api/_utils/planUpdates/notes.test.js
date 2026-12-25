// api/_utils/planUpdates/notes.test.js
//
// Monitoring in tabs, the server half, Part D: THE AGENT'S NOTES, one page a week. The rows say each rule in words; the last
// part makes a few thousand plans by the plan store's own functions, keeps of each check only what the check's job keeps,
// and holds every claim a page makes to what really happened: above all that no week is said to have had no check when
// one ran and left nothing behind.

import { describe, it, expect } from 'vitest';
import { checkedPlanOf, stoppedPlanOf } from '../ideaPlans/model.js';
import { planOfNight } from '../planChecks/__fixtures__/checkNight.js';
import { nightCloseIsoOf } from '../planWakes/model.js';
import { ANSWERS, CHECK_RESULTS, NOTE_ACTS, NOTE_CODES, NOTE_DAY_CODES, NOTE_WEEKS } from './model.js';
import { endedDayOf, lastCheckOf } from './panel.js';
import { notesOf, weekOf } from './notes.js';

// one plan, made once: the fixture runs a whole research form for each
const PLAN = Object.freeze(planOfNight());
/** That plan, followed at `at` (Tuesday 22 Dec 2026, two in the afternoon in New York). */
const followedAt = (at = '2026-12-22T19:00:00.000Z') => ({ ...PLAN, createdAt: at });
// each session's close, worked out once: the generated stories ask for the same few hundred thousands of times
const closes = {};
const closeOf = (night) => (Object.hasOwn(closes, night) ? closes[night] : (closes[night] = nightCloseIsoOf(night)));
const morningOf = (night) => new Date(Date.parse(`${night}T12:40:00.000Z`) + 86_400_000).toISOString();
const HEALTH = { quiet: 'holding', read_through: 'holding', strained: 'strained', wrong_if: 'broken' };
/**
 * A plan after these checks, by the plan store's own function, and the updates they stored.
 * Each: `[night, result, more]`; `more`: `kept: false` for a check that stored no update, `items`, `state` for a quiet
 * one's health, `day` for the close that ended the plan.
 */
function checkedOn(plan, checks) {
  const updates = [];
  const last = checks.reduce((p, [night, result, { kept = true, items = [], state = null, day = night } = {}]) => {
    const before = p.health.state;
    const after = state ?? HEALTH[result] ?? before;
    const checkId = `check-${night}`;
    if (kept) updates.unshift({ updateId: `u-${night}`, checkId, planId: p.planId, userId: p.userId, night, at: morningOf(night), result, items, health: { before, after } });
    return checkedPlanOf(p, {
      nowIso: morningOf(night), night, nightCloseIso: closeOf(night), checkId, result, health: { state: after, reason: 'x', strainedChecks: 0, calmChecks: 0 },
      ends: result === 'wrong_if' ? { by: 'code', reason: 'price_hit', day, storyLine: 'Ended by its wrong-if.' } : null,
    });
  }, plan);
  return { plan: last, updates };
}
const notes = ({ plan, updates = [] }, { todayEt = '2026-12-31', nextDay = null, acts = [], older = false, ...over } = {}) => notesOf({
  plan, updates, lastCheck: lastCheckOf(plan), endedDay: endedDayOf(plan), nextDay, acts, older, todayEt, ...over,
});
const NONE = { checks: 0, found: 0, gaps: 0, every: true };

describe('the pages', () => {
  it('the drawing\'s first check: the week the plan was picked, then the week of the check, with what the player did and the next check on the last', () => {
    const world = checkedOn(followedAt(), [['2026-12-30', 'quiet']]);
    expect(notes(world, { nextDay: '2027-01-07', acts: [{ at: '2026-12-31T18:00:00.000Z', code: 'keep' }] })).toEqual({
      weeks: [
        { week: '2026-12-21', days: [null, 'followed', null, null, 'closed'], code: 'picked', numbers: NONE, did: [{ day: '2026-12-22', code: 'followed' }], next: null },
        { week: '2026-12-28', days: [null, null, 'check_quiet', null, 'closed'], code: 'quiet', numbers: { ...NONE, checks: 1 }, did: [{ day: '2026-12-31', code: 'keep' }], next: '2027-01-07' },
      ],
      older: false,
    });
  });
  it('a plan followed today: one page', () => {
    expect(notes({ plan: followedAt() }, { todayEt: '2026-12-22', nextDay: '2026-12-30' }).weeks).toEqual([
      { week: '2026-12-21', days: [null, 'followed', null, null, 'closed'], code: 'picked', numbers: NONE, did: [{ day: '2026-12-22', code: 'followed' }], next: '2026-12-30' },
    ]);
  });
  it('one page a week with none left out, the newest last, fourteen at most', () => {
    const plan = followedAt('2026-12-22T19:00:00.000Z');
    const shown = notes({ plan }, { todayEt: '2027-03-23' }).weeks.map((w) => w.week);
    expect([shown.length, shown[0], shown.at(-1)]).toEqual([14, '2026-12-21', '2027-03-22']);
    shown.forEach((week, i) => { if (i > 0) expect(Date.parse(week) - Date.parse(shown[i - 1])).toBe(7 * 86_400_000); });
    const later = notes({ plan }, { todayEt: '2027-03-30' }).weeks;
    expect([later.length, later[0].week, later[0].code, NOTE_WEEKS]).toEqual([14, '2026-12-28', 'no_check', 14]);
  });
  it('a week runs from Monday to Sunday: Friday\'s check, which runs on Saturday, is Friday\'s; a follow or an answer of a weekend is that week\'s, on no drawn day', () => {
    expect(['2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03'].map(weekOf)).toEqual(Array(4).fill('2026-12-28'));
    expect([weekOf('2026-12-27'), weekOf('2027-01-04')]).toEqual(['2026-12-21', '2027-01-04']);
    const world = checkedOn(followedAt('2026-12-13T02:00:00.000Z'), [['2026-12-18', 'quiet']]); // Saturday evening in New York
    const { weeks } = notes(world, { todayEt: '2026-12-20', acts: [{ at: '2026-12-20T16:00:00.000Z', code: 'useful' }] });
    expect(weeks).toEqual([
      { week: '2026-12-07', days: [null, null, null, null, null], code: 'picked', numbers: NONE, did: [{ day: '2026-12-12', code: 'followed' }], next: null },
      { week: '2026-12-14', days: [null, null, null, null, 'check_quiet'], code: 'quiet', numbers: { ...NONE, checks: 1 }, did: [{ day: '2026-12-20', code: 'useful' }], next: null },
    ]);
  });
  it('across the new year, and past the last year the market calendar holds: a day nothing is known of is not said to be closed', () => {
    const { weeks } = notes({ plan: followedAt('2026-12-22T19:00:00.000Z') }, { todayEt: '2027-01-20' });
    expect(weeks.map((w) => [w.week, w.days])).toEqual([
      ['2026-12-21', [null, 'followed', null, null, 'closed']], ['2026-12-28', [null, null, null, null, 'closed']], ['2027-01-04', Array(5).fill(null)],
      ['2027-01-11', Array(5).fill(null)], ['2027-01-18', ['closed', null, null, null, null]],
    ]);
    const end = notes({ plan: followedAt('2027-12-21T19:00:00.000Z') }, { todayEt: '2028-01-19' });
    expect(end.weeks.map((w) => w.days)).toEqual([[null, 'followed', null, null, 'closed'], ...Array(4).fill(Array(5).fill(null))]);
  });
  it('the next check is on the current week alone, and only as the panel says it', () => {
    const world = checkedOn(followedAt(), [['2026-12-30', 'quiet']]);
    expect(notes(world, { todayEt: '2027-01-05', nextDay: '2027-01-07' }).weeks.map((w) => w.next)).toEqual([null, null, '2027-01-07']);
    expect(notes(world, { todayEt: '2027-01-05', nextDay: null }).weeks.map((w) => w.next)).toEqual([null, null, null]);
  });
  it('a plan whose follow time cannot be read has no pages', () => {
    for (const createdAt of [undefined, null, '', 'soon', 5]) expect(notes({ plan: { ...followedAt(), createdAt } })).toBeNull();
  });
});

describe('what a week\'s page is written by', () => {
  const week2 = (...checks) => notes(checkedOn(followedAt(), checks), { todayEt: '2027-01-03' }).weeks[1];
  it.each([
    ['a quiet check', [['2026-12-30', 'quiet']], 'quiet'],
    ['two quiet checks', [['2026-12-28', 'quiet'], ['2026-12-30', 'quiet']], 'quiet'],
    ['something to read', [['2026-12-28', 'quiet'], ['2026-12-30', 'read_through']], 'touched'],
    ['a check that could not read everything', [['2026-12-28', 'data_gap'], ['2026-12-29', 'quiet']], 'gap'],
    ['a gap, and something to read', [['2026-12-28', 'data_gap'], ['2026-12-29', 'read_through']], 'touched'],
    ['a strained check, whatever came after it', [['2026-12-28', 'strained'], ['2026-12-29', 'read_through']], 'strained'],
    ['the plan\'s end, whatever came before it', [['2026-12-28', 'strained'], ['2026-12-30', 'wrong_if']], 'ended'],
    ['no check', [], 'no_check'],
  ])('%s', (_what, checks, code) => { expect(week2(...checks).code).toBe(code); });
  it('the week it was picked is that, unless a check found something', () => {
    const first = (...checks) => notes(checkedOn(followedAt(), checks), { todayEt: '2026-12-24' }).weeks[0];
    expect([first(), first(['2026-12-23', 'quiet']), first(['2026-12-23', 'data_gap']), first(['2026-12-23', 'read_through']), first(['2026-12-23', 'strained'])].map((w) => w.code)).toEqual(['picked', 'picked', 'picked', 'touched', 'strained']);
    expect(first(['2026-12-23', 'data_gap']).numbers).toEqual({ checks: 1, found: 0, gaps: 1, every: true });
  });
  it('a plan that stays strained is strained every week until it is not, though its quiet checks leave nothing', () => {
    const silent = { kept: false, state: 'strained' };
    const world = checkedOn(followedAt(), [['2026-12-30', 'strained'], ['2027-01-05', 'quiet', silent], ['2027-01-12', 'quiet', silent], ['2027-01-20', 'quiet'], ['2027-01-27', 'quiet']]);
    const { weeks } = notes(world, { todayEt: '2027-02-02' });
    expect(weeks.map((w) => [w.week, w.code, w.numbers.checks, w.numbers.every])).toEqual([
      ['2026-12-21', 'picked', 0, false], ['2026-12-28', 'strained', 1, false], ['2027-01-04', 'strained', 0, false], ['2027-01-11', 'strained', 0, false], ['2027-01-18', 'quiet', 1, false], ['2027-01-25', 'quiet', 1, false],
      ['2027-02-01', 'no_check', 0, true],
    ]);
    // still strained tonight, its last check a quiet one that stored nothing: said to have been checked, and strained
    const now = notes(checkedOn(followedAt(), [['2026-12-30', 'strained'], ['2027-01-05', 'quiet', silent], ['2027-01-06', 'quiet', silent]]), { todayEt: '2027-01-12' }).weeks;
    expect(now.slice(2).map((w) => [w.days, w.code, w.numbers.checks, w.numbers.every])).toEqual([
      [[null, null, 'check_quiet', null, null], 'strained', 1, false], [Array(5).fill(null), 'strained', 0, true],
    ]);
  });
  it('its numbers: the checks known, the things they named, and those that could not read everything', () => {
    const items = (n) => ({ items: Array.from({ length: n }, () => ({ kind: 'headline' })) });
    expect(week2(['2026-12-28', 'data_gap', items(2)], ['2026-12-29', 'read_through', items(1)], ['2026-12-30', 'quiet']).numbers).toEqual({ checks: 3, found: 3, gaps: 1, every: true });
  });
});

describe('a week with no check known', () => {
  const at = (world, over) => notes(world, { todayEt: '2027-01-20', ...over }).weeks.slice(1).map((w) => [w.code, w.numbers.every]);
  it('no check has ever run: none in any week, for certain', () => {
    expect(at({ plan: followedAt() })).toEqual(Array(4).fill(['no_check', true]));
  });
  it('every check of the plan is known: its revision says how many there were', () => {
    expect(at(checkedOn(followedAt(), [['2026-12-30', 'quiet'], ['2027-01-13', 'quiet']]))).toEqual([['quiet', true], ['no_check', true], ['quiet', true], ['no_check', true]]);
  });
  it('one check left nothing behind: a week before the last check is not known, and one that began after it is', () => {
    const world = checkedOn(followedAt(), [['2026-12-30', 'quiet'], ['2027-01-06', 'quiet', { kept: false }], ['2027-01-13', 'quiet']]);
    expect(at(world)).toEqual([['quiet', false], [null, false], ['quiet', false], ['no_check', true]]);
  });
  it('an update that was not read is one not known, and so is a revision that something else raised', () => {
    const world = checkedOn(followedAt(), [['2026-12-30', 'quiet'], ['2027-01-13', 'quiet']]);
    expect(at({ ...world, updates: world.updates.slice(0, 1) })).toEqual([[null, false], [null, false], ['quiet', false], ['no_check', true]]);
    for (const rev of [world.plan.rev + 1, undefined, null, '3']) expect(at({ ...world, plan: { ...world.plan, rev } }), String(rev)).toEqual([['quiet', false], [null, false], ['quiet', false], ['no_check', true]]);
  });
  it('a last check this build cannot read: no week without one is claimed', () => {
    const plan = { ...checkedOn(followedAt(), [['2026-12-30', 'quiet']]).plan, lastCheck: { night: '2026-12-30', result: 'a_new_one' } };
    expect(at({ plan })).toEqual(Array(4).fill([null, false]));
  });
  it('a result that ends a plan, on a plan still followed: nothing is said of that week', () => {
    const plan = { ...followedAt(), rev: 2, lastCheck: { night: '2026-12-30', checkId: 'c', at: morningOf('2026-12-30'), result: 'wrong_if' } };
    expect(notes({ plan }, { todayEt: '2027-01-05' }).weeks.map((w) => [w.code, w.days[2]])).toEqual([['picked', null], [null, 'check_wrong_if'], ['no_check', null]]);
  });
});

describe('a plan that has ended', () => {
  it('by its own price test: the last page is the week it ended in', () => {
    const { weeks } = notes(checkedOn(followedAt(), [['2026-12-30', 'quiet'], ['2027-01-06', 'wrong_if']]), { todayEt: '2027-02-10', nextDay: '2027-02-11' });
    expect(weeks.map((w) => [w.week, w.code, w.next])).toEqual([['2026-12-21', 'picked', null], ['2026-12-28', 'quiet', null], ['2027-01-04', 'ended', null]]);
    expect(weeks.at(-1)).toMatchObject({ days: [null, null, 'ended', null, null], numbers: { ...NONE, checks: 1 }, did: [] });
  });
  it('the close that ended it was weeks before the check that saw it: both weeks are there, and both are its end', () => {
    const { weeks } = notes(checkedOn(followedAt(), [['2027-01-13', 'wrong_if', { day: '2026-12-31' }]]), { todayEt: '2027-02-10' });
    expect(weeks.map((w) => [w.week, w.code, w.days])).toEqual([
      ['2026-12-21', 'picked', [null, 'followed', null, null, 'closed']], ['2026-12-28', 'ended', [null, null, null, 'ended', 'closed']],
      ['2027-01-04', 'no_check', Array(5).fill(null)], ['2027-01-11', 'ended', [null, null, 'check_wrong_if', null, null]],
    ]);
  });
  it('by the player\'s own Stop, from the plan itself, once: an answer\'s own entry of it is not a second one', () => {
    const { plan, updates } = checkedOn(followedAt(), [['2026-12-30', 'quiet']]);
    const stopped = stoppedPlanOf(plan, { nowIso: '2027-01-05T15:00:00.000Z' });
    const { weeks } = notes({ plan: stopped, updates }, { todayEt: '2027-01-20', acts: [{ at: '2026-12-31T15:00:00.000Z', code: 'keep' }] });
    expect(weeks.map((w) => [w.week, w.code, w.numbers.every, w.did])).toEqual([
      ['2026-12-21', 'picked', true, [{ day: '2026-12-22', code: 'followed' }]], ['2026-12-28', 'quiet', true, [{ day: '2026-12-31', code: 'keep' }]], ['2027-01-04', 'ended', true, [{ day: '2027-01-05', code: 'stop' }]],
    ]);
    // the Stop raised the revision by one and was no check: a check that left nothing is still seen to be missing
    const missing = checkedOn(followedAt(), [['2026-12-30', 'quiet'], ['2027-01-04', 'quiet', { kept: false }], ['2027-01-05', 'quiet']]);
    expect(notes({ plan: stoppedPlanOf(missing.plan, { nowIso: '2027-01-06T15:00:00.000Z' }), updates: missing.updates }).weeks.map((w) => w.numbers.every)).toEqual([false, false, false]);
  });
  it('a mark given after the last week is on no page; one given in it is', () => {
    const world = checkedOn(followedAt(), [['2027-01-06', 'wrong_if']]);
    const did = (at) => notes(world, { todayEt: '2027-02-10', acts: [{ at, code: 'not_useful' }] }).weeks.flatMap((w) => w.did.map((d) => d.code));
    expect([did('2027-01-09T15:00:00.000Z'), did('2027-01-20T15:00:00.000Z')]).toEqual([['followed', 'not_useful'], ['followed']]);
  });
});

describe('what the player did', () => {
  const world = checkedOn(followedAt(), [['2026-12-30', 'read_through']]);
  it('in the order it was done, each on its own Eastern day, whichever update it was about', () => {
    const acts = [{ at: '2027-01-01T03:00:00.000Z', code: 'useful' }, { at: '2026-12-31T15:00:00.000Z', code: 'keep' }, { at: '2026-12-31T16:00:00.000Z', code: 'check_again' }];
    // three in the morning in London is still the evening before in New York
    expect(notes(world, { acts }).weeks[1].did).toEqual([{ day: '2026-12-31', code: 'keep' }, { day: '2026-12-31', code: 'check_again' }, { day: '2026-12-31', code: 'useful' }]);
  });
  it('answers that could not be read are not known, in every week: null, and never an empty list', () => {
    expect(notes(world, { acts: null }).weeks.map((w) => w.did)).toEqual([null, null]);
  });
  it('one whose time cannot be read is left out, and `older` is passed on', () => {
    const shown = notes(world, { acts: [{ at: 'soon', code: 'keep' }, { at: null, code: 'useful' }], older: true });
    expect([shown.weeks[1].did, shown.older]).toEqual([[], true]);
  });
});

describe('over a few thousand plans, no page claims what did not happen', () => {
  // a small fixed generator, so every run asks the same
  let seed = 20261225;
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const pick = (list) => list[Math.floor(next() * list.length)];
  const SESSIONS = Array.from({ length: 420 }, (_, i) => new Date(Date.UTC(2026, 9, 1) + i * 86_400_000).toISOString().slice(0, 10)).filter((d) => closeOf(d) !== null);

  /** One plan's true story: its checks, and of each only what the job keeps (a strained plan's quiet check, and one with no line, keep no update). */
  function story() {
    const start = Math.floor(next() * 150);
    const plan = followedAt(`${SESSIONS[start]}T${pick(['15:00:00.000Z', '22:00:00.000Z'])}`);
    const truth = [];
    let [at, state] = [start, 'not_checked'];
    const gap = pick([1, 3, 8, 12]);
    for (let n = Math.floor(next() * 14); n > 0 && truth.at(-1)?.[1] !== 'wrong_if'; n -= 1) {
      at += 1 + Math.floor(next() * gap);
      const result = pick(['quiet', 'quiet', 'quiet', 'read_through', 'strained', 'data_gap', ...(next() < 0.2 ? ['wrong_if'] : [])]);
      const calm = state === 'strained' && result === 'quiet' && next() < 0.7;
      const noLine = ['quiet', 'data_gap'].includes(result) && next() < 0.1;
      const after = result === 'data_gap' ? state : result === 'quiet' ? (calm || (noLine && state === 'strained') ? state : 'holding') : HEALTH[result];
      truth.push([SESSIONS[at], result, { kept: !calm && !noLine, state: after, items: result === 'read_through' ? [{}] : [], day: SESSIONS[Math.max(start, at - Math.floor(next() * 6))] }]);
      state = after;
    }
    const made = checkedOn(plan, truth);
    const lastDay = truth.at(-1)?.[0] ?? SESSIONS[start];
    const stopped = made.plan.status === 'following' && next() < 0.3;
    return { truth, updates: made.updates, plan: stopped ? stoppedPlanOf(made.plan, { nowIso: `${lastDay}T23:00:00.000Z` }) : made.plan, todayEt: SESSIONS[Math.min(at + Math.floor(next() * 30), SESSIONS.length - 1)] };
  }

  it('every number, every day and every code against the true story', () => {
    const seen = { codes: new Set(), days: new Set(), hidden: 0, unsure: 0, sure: 0 };
    // what a page says beside what happened, kept only where the two differ: a check for each number would take a minute
    const wrong = [];
    for (let i = 0; i < 3000; i += 1) {
      const { truth, plan, updates, todayEt } = story();
      const cut = next() < 0.1 ? updates.slice(0, 3) : updates; // a plan with more updates than are read
      const page = notes({ plan, updates: cut }, { todayEt });
      const holds = (what, is, ...said) => { if (is !== true) wrong.push([what, ...said, JSON.stringify({ created: plan.createdAt, status: plan.status, todayEt, truth: truth.map(([n, r, m]) => [n, r, m.kept, m.state]) })]); };
      const endedDay = endedDayOf(plan);
      for (const w of page.weeks) {
        const real = truth.filter(([night]) => weekOf(night) === w.week);
        const had = (r) => real.some(([, result]) => result === r);
        const sunday = new Date(Date.parse(w.week) + 6 * 86_400_000).toISOString().slice(0, 10);
        const stood = truth.filter(([night]) => night <= sunday).at(-1)?.[2].state ?? 'not_checked';
        seen.codes.add(w.code);
        // the counts are never more than there were, and are all of them when they say so
        holds('no more checks than there were', w.numbers.checks <= real.length, w);
        if (w.numbers.every) { seen.sure += 1; holds('all of them', w.numbers.checks === real.length && w.numbers.gaps === real.filter(([, r]) => r === 'data_gap').length, w); } else seen.unsure += 1;
        if (w.code === 'no_check') holds('no check at all', real.length === 0 && w.numbers.every, w);
        if (w.code === null) holds('not known', w.numbers.checks === 0 && !w.numbers.every, w);
        // what mattered most is never missed for want of an update: only quiet checks and gaps leave none
        const isEnd = (endedDay !== null && weekOf(endedDay) === w.week) || had('wrong_if');
        holds('the end', (w.code === 'ended') === isEnd, w);
        if (!isEnd && cut === updates) {
          holds('strained', (w.code === 'strained') === (had('strained') || stood === 'strained'), w);
          if (w.code !== 'strained') holds('something to read', (w.code === 'touched') === had('read_through'), w);
        }
        if (w.code === 'quiet' && w.numbers.every) holds('quiet', real.length > 0 && !had('data_gap'), w);
        // each drawn day
        w.days.forEach((code, d) => {
          seen.days.add(code);
          const day = new Date(Date.parse(w.week) + d * 86_400_000).toISOString().slice(0, 10);
          const check = real.find(([night]) => night === day);
          if (code?.startsWith('check_')) holds('the day of a check', code === `check_${check?.[1]}`, day, code);
          else if (check && !['ended', 'followed'].includes(code)) { seen.hidden += 1; holds('a check not known', code === null && !w.numbers.every && !(check[2].kept && cut === updates), day, code); }
        });
      }
      // the plan's own last check is always there to see
      const [lastNight] = truth.at(-1) ?? [];
      const shown = page.weeks.find((w) => lastNight && w.week === weekOf(lastNight));
      if (shown) holds('the last check', shown.numbers.checks > 0, shown);
      holds('the pages in order', page.weeks.every((w, n) => n === 0 || w.week > page.weeks[n - 1].week) && page.weeks.length <= NOTE_WEEKS);
    }
    expect(wrong.slice(0, 3)).toEqual([]);
    // the stories hold every case, and the checks that left nothing are among them
    expect([...seen.codes].filter((c) => c !== null).sort()).toEqual([...NOTE_CODES].sort());
    expect([...seen.days].filter((c) => c !== null).sort()).toEqual([...NOTE_DAY_CODES].filter((c) => c !== 'check_wrong_if' || seen.days.has(c)).sort());
    expect([seen.hidden > 500, seen.unsure > 1000, seen.sure > 5000]).toEqual([true, true, true]);
  });
  it('the lists of codes hold the check\'s results and the panel\'s own answers', () => {
    expect(NOTE_DAY_CODES).toEqual(['ended', 'followed', ...CHECK_RESULTS.map((r) => `check_${r}`), 'closed']);
    expect(NOTE_ACTS).toEqual(['followed', ANSWERS.keep, ANSWERS.again, ANSWERS.stop, 'useful', 'not_useful']);
  });
});
