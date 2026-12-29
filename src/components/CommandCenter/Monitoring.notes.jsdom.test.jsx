// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.notes.jsdom.test.jsx
//
// Monitoring in tabs — THE AGENT NOTES TAB IN THE OPEN ROW (sections/MonitorNotes.jsx), from the server's own answers: what is drawn, what is read
// aloud, and how a player moves through many weeks. What a page says is hub/monitorNotesModel.js's test.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: () => null }));

import * as service from '../../services/directionPlansService';
import { press as key } from './__fixtures__/hubTestKit';
import { go, here, openRow, press, said, sizedButtons, slide } from './__fixtures__/monitoringKit';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { all, holesIn, q, textOf } from './__fixtures__/plansHubKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { worlds: W } = await readWorlds(service, net);
const row = openRow();

/** The row with its Agent Notes tab open. */
const show = (name, more) => { row.show(typeof name === 'string' ? W[name] : name, more); press('[data-hub-monitor-tab="notes"]'); };
const names = () => all('[data-hub-monitor-name]').map((el) => el.dataset.hubMonitorName);
const part = (week, name) => slide(week).querySelector(`[data-hub-notes-${name}]`)?.textContent ?? null;
/** The example with so many weeks, a quiet check in each. */
const weeksLong = (count) => {
  const monday = (i) => new Date(Date.UTC(2026, 11, 21 + 7 * i, 12)).toISOString().slice(0, 10);
  const weeks = Array.from({ length: count }, (_, i) => ({ ...W.quiet.panel.notes.weeks[1], week: monday(i), days: [null, null, 'check_quiet', null, null], next: null }));
  return { ...W.quiet, today: monday(count - 1), panel: { ...W.quiet.panel, notes: { weeks, older: false } } };
};

let errors;
beforeEach(() => { row.reset(); errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  row.close();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

describe('a week\'s page', () => {
  it('the tab opens on the newest week, with its note, its days, what the player did and what comes next', () => {
    show('quiet');
    expect([q('[role="tab"][aria-selected="true"]').textContent, here(), textOf('[role="tabpanel"] [aria-live="polite"]')]).toEqual(['Agent Notes', ['2026-12-28'], 'Week of Dec 28, 2 of 2']);
    expect(['note', 'sign', 'did', 'next'].map((name) => part('2026-12-28', name))).toEqual(['I checked once this week. Nothing touched the idea.', 'Atlas, still writing this week', 'What you didNothing this week.', 'What comes nextMy next check is Thu Jan 7.']);
    expect([slide('2026-12-28').querySelector('[data-hub-monitor-title]').textContent, said('2026-12-28'), slide('2026-12-28').querySelectorAll('button').length]).toEqual(['Week of Dec 28', 'Saved with this plan.', 0]);
    go('2026-12-21');
    expect([here(), part('2026-12-21', 'sign'), part('2026-12-21', 'did'), part('2026-12-21', 'next')]).toEqual([['2026-12-21'], 'Atlas', 'What you didYou followed the plan on Tuesday.', null]);
  });
  it('a past week whose check did not run says so, and one in which none was due says that; this week says when the stock reports next week', () => {
    const { calendar, notes } = W.weeks.panel;
    const without = (monday, days) => ({ ...W.weeks, panel: { ...W.weeks.panel, notes: { ...notes, weeks: notes.weeks.map((one) => (one.week === monday ? { ...one, days, code: 'no_check', did: [], numbers: { ...one.numbers, checks: 0 } } : one)) } } });
    // The week before left the plan strained, so the next market day had one due. The follow of Dec 22 has its fifth market day on Dec 30.
    show(without('2027-01-18', ['closed', null, null, null, null]));
    go('2027-01-18');
    expect([here(), part('2027-01-18', 'note'), part('2027-01-18', 'sign')]).toEqual([['2027-01-18'], 'No check ran this week.', 'Atlas']);
    const [first, second] = notes.weeks;
    show({ ...W.weeks, panel: { ...W.weeks.panel, notes: { ...notes, weeks: [{ ...first, week: '2026-12-14', days: [null, null, null, null, 'followed'] }, { ...second, week: '2026-12-21', days: [null, null, null, null, 'closed'], code: 'no_check', numbers: { ...second.numbers, checks: 0 } }, ...notes.weeks.slice(1)] } } });
    go('2026-12-21');
    expect(part('2026-12-21', 'note')).toBe('No check was due this week.');
    const { panel } = W.before_on;
    show({ ...W.before_on, panel: { ...panel, calendar: { ...calendar, days: panel.calendar.days.map((d) => (d.kind === 'company' && d.code === 'report' ? { ...d, day: '2027-01-08' } : d)) } } });
    expect([here(), part('2026-12-28', 'note')]).toEqual([['2026-12-28'], 'No check yet this week. Quanta Services reports next week.']);
  });
  it('a day with something on it is read aloud with its date, and an empty one is only drawn', () => {
    show('quiet');
    const days = [...slide('2026-12-28').querySelectorAll('[data-hub-notes-day]')];
    expect(days.map((el) => [el.dataset.hubNotesDay, el.getAttribute('role'), el.getAttribute('aria-label'), el.getAttribute('aria-hidden')])).toEqual([
      ['', null, null, 'true'], ['', null, null, 'true'], ['check', 'img', 'Wed Dec 30: Check', null], ['', null, null, 'true'], ['closed', 'img', 'Fri Jan 1: Closed', null],
    ]);
    expect(days.map((el) => [el.textContent, el.querySelectorAll('svg').length])).toEqual([['Mon', 0], ['Tue', 0], ['Wed', 1], ['Thu', 0], ['Fri', 1]]);
  });
  it('a phone has the page in one column, without the agent\'s name under the note', () => {
    show('quiet', { width: 362 });
    const page = slide('2026-12-28').querySelector('[data-hub-notes-note]').parentElement.parentElement;
    expect([page.style.gridTemplateColumns, part('2026-12-28', 'sign'), part('2026-12-28', 'note')]).toEqual(['minmax(0, 1fr)', null, 'I checked once this week. Nothing touched the idea.']);
  });
  it('a week of which nothing is known has no note and no name under one: its days and what the player did take the whole width', () => {
    const [first, last] = W.quiet.panel.notes.weeks;
    show({ ...W.quiet, panel: { ...W.quiet.panel, notes: { weeks: [first, { ...last, days: [null, null, null, null, 'closed'], code: null, numbers: { ...last.numbers, checks: 0, every: false }, did: null }], older: false }, calendar: null } });
    expect(['note', 'sign', 'did', 'next'].map((name) => part('2026-12-28', name))).toEqual([null, null, null, 'What comes nextMy next check is Thu Jan 7.']);
    expect(slide('2026-12-28').querySelector('[data-hub-notes-days]').parentElement.parentElement.style.gridTemplateColumns).toBe('minmax(0, 1fr)');
  });
  it('notes that could not be read say so on one slide', () => {
    show({ ...W.quiet, panel: { ...W.quiet.panel, notes: null } });
    expect([here(), names(), slide('notes').textContent, textOf('[role="tabpanel"] [aria-live="polite"]')]).toEqual([['notes'], ['notes'], 'Agent NotesNot known this time', 'Agent Notes, 1 of 1']);
  });
});

describe('many weeks', () => {
  const at = (i) => new Date(Date.UTC(2026, 11, 21 + 7 * i, 12)).toISOString().slice(0, 10);
  const span = (from, to) => Array.from({ length: to - from }, (_, i) => at(from + i));
  it.each([292, 362, 932])('at %i px seven names stand around the open one, and the arrows reach the rest', (width) => {
    show(weeksLong(14), { width });
    expect([names(), here()]).toEqual([span(7, 14), [at(13)]]);
    for (const [to, from] of [[12, 7], [11, 7], [10, 7], [9, 6], [8, 5]]) { press('[data-hub-monitor-arrow="back"]'); expect([here(), names()], `${to}`).toEqual([[at(to)], span(from, from + 7)]); }
    for (let i = 0; i < 8; i += 1) press('[data-hub-monitor-arrow="back"]');
    expect([here(), names(), q('[data-hub-monitor-arrow="back"]').getAttribute('aria-disabled')]).toEqual([[at(0)], span(0, 7), 'true']);
    expect(all('[data-hub-monitor-name]').map((el) => el.getAttribute('aria-current'))).toEqual(['true', ...Array(6).fill(null)]);
  });
  it('seven weeks and fewer all have their names', () => {
    for (const count of [1, 6, 7]) { show(weeksLong(count)); expect(names()).toEqual(span(0, count)); }
  });
  it('a name the player is on may go with the next slide: the focus goes on to the open one, and an arrow keeps its own', () => {
    show(weeksLong(14));
    const first = q(`[data-hub-monitor-name="${at(7)}"]`);
    first.focus();
    // Four slides back the first name in view is still there; the row's own keys move the slides from any of them.
    for (const to of [12, 11, 10, 9]) { key(document.activeElement, 'ArrowLeft'); expect(document.activeElement.dataset.hubMonitorName, `${to}`).toBe(at(to)); }
    // A name at the far end of those in view goes as the open one moves away from it.
    const far = q(`[data-hub-monitor-name="${at(12)}"]`);
    far.focus();
    key(far, 'ArrowLeft');
    expect([far.isConnected, document.activeElement.dataset.hubMonitorName, here()]).toEqual([false, at(8), [at(8)]]);
    const back = q('[data-hub-monitor-arrow="back"]');
    back.focus();
    press(back);
    expect([document.activeElement, here()]).toEqual([back, [at(7)]]);
  });
  it('what the player pressed beside the agent keeps the focus when it opens another tab, also after a press on the open name', () => {
    show(weeksLong(14));
    const open = q(`[data-hub-monitor-name="${at(13)}"]`);
    open.focus();
    press(open);
    const word = q('[data-hub-monitor-word="open"]');
    word.focus();
    press(word);
    expect([document.activeElement, here()]).toEqual([word, ['open']]);
  });
});

it.each(Object.keys(W).flatMap((name) => [[name, 292], [name, 932]]))('%s at %i px: every week whole, everything drawn is silent, every button has a name and none a size of its own', (name, width) => {
  show(name, { width });
  expect(all('[data-hub-monitor-slide]').map((el) => el.dataset.hubMonitorSlide)).toEqual(W[name].panel.notes?.weeks.map(({ week }) => week) ?? ['notes']);
  expect(holesIn(document.body)).toEqual([]);
  expect(all('svg').filter((el) => !el.closest('[aria-hidden="true"], [role="img"]'))).toEqual([]);
  expect(all('button').filter((el) => !(el.getAttribute('aria-label') ?? el.textContent.trim()))).toEqual([]);
  expect([sizedButtons(), all('[data-hub-monitor-title]').filter((el) => el.textContent === '')]).toEqual([[], []]);
  expect(document.body.textContent).not.toMatch(/\bis (?:looking|working|reading|checking|thinking)\b/);
});
