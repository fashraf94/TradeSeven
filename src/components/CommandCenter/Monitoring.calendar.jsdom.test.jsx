// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.calendar.jsdom.test.jsx
//
// Monitoring in tabs — THE CALENDAR TAB (sections/MonitorCalendar.jsx) IN THE OPEN ROW, and how its tabs open (sections/Monitoring.jsx), from the
// server's own answers: what a press and a key do, what is read aloud, and where a word has room. What each day says is
// hub/monitorCalendarModel.test.js's. Whether letters fit in their boxes is measured in a browser, which jsdom cannot do.

import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: () => <canvas data-figure="" /> }));

import * as service from '../../services/directionPlansService';
import { press as key } from './__fixtures__/hubTestKit';
import { go, here, openRow, press, slide } from './__fixtures__/monitoringKit';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { all, holesIn, q, textOf, wordsOf } from './__fixtures__/plansHubKit';
import { calendarOf, SHOWN } from './hub/monitorCalendarModel';
import { agentOf } from './hub/monitorCopy';
import { formOf } from './hub/monitorDrawings';
import MonitorCalendar from './sections/MonitorCalendar';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 20_000 });
const { worlds: W } = await readWorlds(service, net);
const row = openRow();
const STOCK = 'Quanta Services';

/** The row with its Calendar open. */
const show = (name, more) => { row.show(typeof name === 'string' ? W[name] : name, more); press('[data-hub-monitor-tab="calendar"]'); };
const month = () => slide(here()[0]);
const day = (date) => q(`[data-hub-calendar-day="${date}"]`);
const chosen = () => [...month().querySelectorAll('[data-hub-calendar-day][aria-pressed="true"]')].map((el) => el.dataset.hubCalendarDay);
const told = () => month().querySelector('[data-hub-calendar-told]').textContent;
const kind = (name) => month().querySelector(`[data-hub-calendar-kind="${name}"]`);
const tab = (id) => q(`[data-hub-monitor-tab="${id}"]`);
const openTab = () => q('[role="tab"][aria-selected="true"]').dataset.hubMonitorTab;

let errors;
beforeEach(() => { row.reset(); errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  row.close();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

// ── the tabs ────────────────────────────────────────────────────────────────

describe('opening a tab', () => {
  it('a press opens it on its own slide: its name is the panel\'s, its months are the names under it, and one month can be reached', () => {
    show('quiet');
    expect([openTab(), here(), q('[role="tabpanel"]').getAttribute('aria-labelledby'), tab('calendar').getAttribute('aria-controls'), tab('plan').getAttribute('aria-controls')]).toEqual(['calendar', ['2027-01'], tab('calendar').id, q('[role="tabpanel"]').id, null]);
    expect(all('[data-hub-monitor-name]').map((el) => el.textContent)).toEqual(['December', 'January', 'February', 'March']);
    expect(textOf('[role="tabpanel"] [aria-live="polite"]')).toBe('January, 2 of 4');
  });
  it('the arrow keys open the next one and take the focus with them; Home and End go to the first and the last', () => {
    row.show(W.quiet);
    const steps = [];
    for (const name of ['ArrowRight', 'ArrowLeft', 'End', 'Home']) {
      act(() => q('[role="tab"][aria-selected="true"]').focus());
      key(document.activeElement, name);
      steps.push([name, openTab(), document.activeElement === tab(openTab()), document.activeElement.tabIndex]);
    }
    expect(steps[0]).toEqual(['ArrowRight', 'calendar', true, 0]);
    expect(steps[1]).toEqual(['ArrowLeft', 'plan', true, 0]);
    expect([steps[2][2], steps[2][1] !== 'plan', steps[3]]).toEqual([true, true, ['Home', 'plan', true, 0]]);
    // with another key held the browser keeps them
    for (const held of ['ctrlKey', 'altKey', 'metaKey']) key(tab('plan'), 'ArrowRight', { [held]: true });
    expect(openTab()).toBe('plan');
  });
  it('each tab keeps the slide the player left it on', () => {
    row.show(W.quiet);
    go('check');
    press(tab('calendar'));
    go('2027-03');
    press(tab('plan'));
    expect(here()).toEqual(['check']);
    press(tab('calendar'));
    expect(here()).toEqual(['2027-03']);
    // pressing the open one changes nothing
    press(tab('calendar'));
    expect(here()).toEqual(['2027-03']);
  });
  it('a tab stays on the slide it was opened on, also when it would open on another one by now', () => {
    row.show(W.quiet, { today: '2026-12-23' });
    press(tab('calendar'));
    expect(here()).toEqual(['2026-12']);
    row.again(W.quiet, { today: '2026-12-26' });
    expect(here()).toEqual(['2026-12']);
    row.show(W.quiet, { today: '2026-12-26' });
    press(tab('calendar'));
    expect(here()).toEqual(['2027-01']);
  });
  it('a month more, and the oldest one gone: the track stands on the month the player left it on, which has another place now', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function widthOf() { return this.dataset?.hubMonitorTrack === '' ? 700 : 0; });
    const track = () => q('[data-hub-monitor-track]');
    show('weeks');
    go('2027-03');
    expect([here(), track().scrollLeft]).toEqual([['2027-03'], 3 * 700]);
    const { panel } = W.weeks;
    row.again(W.weeks, { monitor: { panel: { ...panel, calendar: { ...panel.calendar, from: '2027-01-01', to: '2027-05-31' } } } });
    expect([here(), track().scrollLeft]).toEqual([['2027-03'], 2 * 700]);
  });
  it('a tab with less in it keeps the height the row had, until the row has another width', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function heightOf() { return this.getAttribute('role') === 'tabpanel' ? 512 : 0; });
    row.show(W.quiet);
    const least = () => q('[role="tabpanel"]').style.minHeight;
    expect(least()).toBe('0px');
    press(tab('calendar'));
    expect(least()).toBe('512px');
    row.again(W.quiet, { width: 772 });
    expect(least()).toBe('0px');
  });
  it('the arrow keys move the months from anywhere in the row, from a day too, and the focus is not left on one that went out of reach', () => {
    show('quiet');
    act(() => day('2027-01-08').focus());
    key(day('2027-01-08'), 'ArrowRight');
    expect([here(), document.activeElement === q('[data-hub-monitor-track]')]).toEqual([['2027-02'], true]);
    key(q('[data-row]'), 'ArrowLeft');
    expect(here()).toEqual(['2027-01']);
  });
});

describe('a word beside the agent leads to its own day', () => {
  it('from the Plan tab, with the day chosen and its thing said; the Plan tab stays where it was', () => {
    row.show(W.quiet);
    go('wrong');
    press('[data-hub-monitor-word="report"]');
    expect([openTab(), here(), chosen()]).toEqual(['calendar', ['2027-02'], ['2027-02-19']]);
    expect(told()).toContain(`${STOCK} reportsAtlas is set to check your plan after it.`);
    press('[data-hub-monitor-word="around"]');
    expect([here(), chosen()]).toEqual([['2027-01'], ['2027-01-29']]);
    expect(told()).toContain(`Eaton reportsIt is a supplier of ${STOCK}. Listen for: whether its orders are growing or slowing.`);
    press('[data-hub-monitor-word="test"]');
    expect([openTab(), here()]).toEqual(['plan', ['wrong']]);
  });
  it('also when its kind was switched off: the kinds are there again', () => {
    show('quiet');
    press(kind('around'));
    expect(day('2027-01-29')).toBeNull();
    press('[data-hub-monitor-word="around"]');
    expect([chosen(), kind('around').getAttribute('aria-pressed')]).toEqual([['2027-01-29'], 'true']);
  });
});

// ── the days ────────────────────────────────────────────────────────────────

describe('a day', () => {
  it('with something on it is a button that says its date and what it holds; an empty one is drawn and silent', () => {
    show('quiet');
    const days = [...month().querySelectorAll('[data-hub-calendar-day]')];
    expect(days.map((el) => el.getAttribute('aria-label'))).toEqual([
      'Fri Jan 1: Market closed', 'Thu Jan 7: Atlas checks your plan', 'Fri Jan 8: Jobs report', 'Wed Jan 13: Price report (CPI)', 'Mon Jan 18: Market closed', 'Wed Jan 27: The Fed decides on rates', 'Fri Jan 29: Eaton reports',
    ]);
    const cells = [...month().querySelector('[data-hub-calendar-month]').children].slice(7);
    expect([cells.length, cells.filter((el) => el.tagName === 'BUTTON').length, cells.filter((el) => el.tagName !== 'BUTTON').every((el) => el.getAttribute('aria-hidden') === 'true')]).toEqual([31, 7, true]);
    // The first of January 2027 was a Friday.
    expect(cells[0].style.gridColumnStart).toBe('6');
  });
  it('one is chosen at a time, and what it says is read aloud; what the others say only holds its room', () => {
    show('quiet');
    expect(chosen()).toEqual(['2027-01-07']);
    press(day('2027-01-13'));
    expect(chosen()).toEqual(['2027-01-13']);
    expect(told()).toBe('Wed Jan 13in 13 daysEconomyPrice report (CPI)How fast prices are rising. It can move the whole market.');
    const box = month().querySelector('[data-hub-calendar-told]');
    expect(box.getAttribute('aria-live')).toBe('polite');
    expect([...box.parentElement.children].slice(1).map((el) => [el.getAttribute('aria-hidden'), el.style.visibility, el.querySelectorAll('button').length])).toEqual(Array(7).fill(['true', 'hidden', 0]));
  });
  it('two things on one day: both by their words, one of them said', () => {
    show('weeks');
    go('2027-01');
    press(day('2027-01-08'));
    const things = () => [...month().querySelectorAll('[data-hub-calendar-told] [data-hub-calendar-thing]')].map((el) => [el.textContent, el.getAttribute('aria-pressed')]);
    expect([things(), told()]).toEqual([[['Check', 'true'], ['Jobs report', 'false']], expect.stringContaining(`Atlas checked ${STOCK}`)]);
    // Each is small on every width, and is pressed past its edge too.
    expect([...month().querySelectorAll('[data-hub-calendar-told] [data-hub-calendar-thing]')].map((el) => [el.style.position, el.querySelectorAll('[data-hub-monitor-reach]').length])).toEqual([['relative', 1], ['relative', 1]]);
    press(month().querySelector('[data-hub-calendar-thing="2027-01-08 jobs_report "]'));
    expect([things(), told()]).toEqual([[['Check', 'false'], ['Jobs report', 'true']], expect.stringContaining('How many jobs were added last month.')]);
    // an answer or a new read of the panel keeps the day and the thing
    row.again(W.weeks, { monitor: { busy: 'keep' } });
    expect(things()).toEqual([['Check', 'false'], ['Jobs report', 'true']]);
  });
  it('what the newest check read stands on that check\'s own day, and on no other', () => {
    show('weeks');
    go('2027-01');
    const read = () => wordsOf(month().querySelector('[data-hub-calendar-told] [data-hub-calendar-read]'));
    press(day('2027-01-25'));
    expect(read()).toBe('What it read 9 headlines · 4 nights of prices · the report calendar');
    for (const other of ['2027-01-07', '2027-01-19', '2027-01-13']) { press(day(other)); expect(read(), other).toBeNull(); }
  });
  it('an expected report says so beside its kind; on a phone beside its date', () => {
    show('quiet');
    press('[data-hub-monitor-word="report"]');
    expect(told()).toMatch(/^Fri Feb 19in 50 daysQuanta Services, expected date/);
    row.close();
    show('quiet', { width: 362 });
    press('[data-hub-monitor-word="report"]');
    expect(told()).toMatch(/^Fri Feb 19in 50 days, expected dateQuanta Services reports/);
  });
});

// ── the kinds ───────────────────────────────────────────────────────────────

describe('the four kinds', () => {
  it('are pressed buttons in a group with a name, and each takes its own days away and brings them back', () => {
    show('quiet');
    expect(month().querySelector('[role="group"]').getAttribute('aria-label')).toBe('Show on the calendar');
    expect(['company', 'around', 'economy', 'plan'].map((name) => [kind(name).textContent, kind(name).getAttribute('aria-pressed')])).toEqual([[STOCK, 'true'], ['Companies around it', 'true'], ['Economy', 'true'], ['Your plan', 'true']]);
    const days = () => [...month().querySelectorAll('[data-hub-calendar-day]')].map((el) => el.dataset.hubCalendarDay.slice(8));
    press(kind('economy'));
    expect([days(), kind('economy').getAttribute('aria-pressed'), kind('economy').querySelector('span').style.textDecoration]).toEqual([['01', '07', '18', '29'], 'false', 'line-through']);
    press(kind('plan'));
    // the chosen day went with its kind: the next one to come is said
    expect([days(), chosen()]).toEqual([['01', '18', '29'], ['2027-01-29']]);
    // for every month at once
    go('2027-02');
    expect([kind('economy').getAttribute('aria-pressed'), days()]).toEqual(['false', ['09', '15', '19']]);
    press(kind('economy')); press(kind('plan'));
    go('2027-01');
    expect([days(), chosen()]).toEqual([['01', '07', '08', '13', '18', '27', '29'], ['2027-01-07']]);
  });
  it('on a phone with shorter words, and read aloud in full', () => {
    for (const width of [362, 292]) {
      show('quiet', { width });
      expect(['company', 'around', 'economy', 'plan'].map((name) => [kind(name).textContent, kind(name).getAttribute('aria-label')])).toEqual([['PWR', null], ['Around it', 'Companies around it'], ['Economy', null], ['Your plan', null]]);
      // Pressed past its edge too, which it is not on a wide row.
      expect(['company', 'around', 'economy', 'plan'].map((name) => [kind(name).style.position, kind(name).querySelectorAll('[data-hub-monitor-reach]').length])).toEqual(Array(4).fill(['relative', 1]));
      row.close();
    }
    show('quiet');
    expect(['company', 'around', 'economy', 'plan'].flatMap((name) => [...kind(name).querySelectorAll('[data-hub-monitor-reach]')])).toEqual([]);
  });
  // On the smallest phones they need two lines. What reaches past an edge there stops at the other line's.
  it('where a phone needs two lines of them, the lines stand as far apart as a press reaches past one', () => {
    for (const width of [362, 292]) {
      show('quiet', { width });
      const reaches = ['company', 'around', 'economy', 'plan'].map((name) => kind(name).querySelector('[data-hub-monitor-reach]').style.inset);
      expect([Number.parseFloat(kind('plan').parentElement.style.gap), ...new Set(reaches)], `${width}`).toEqual([8, '-8px 0px -8px']);
      row.close();
    }
  });
  it('a long company name gives way to its symbol on a wide row too', () => {
    const world = { ...W.quiet, row: { ...W.quiet.row, name: 'International Business Machines Corporation' } };
    show(world);
    expect(kind('company').textContent).toBe('International Business Machines');
    row.close();
    show(world, { width: 772 });
    expect(kind('company').textContent).toBe('PWR');
  });
  it('a company without a day goes with its kind, and its room stays', () => {
    show('quiet');
    const foot = () => [...month().querySelectorAll('[data-hub-calendar-foot]')].map((el) => [el.textContent, el.closest('[aria-hidden="true"]') !== null]);
    expect(foot()).toEqual([['MasTec No report date published yet', false], ['MasTec No report date published yet', true]]);
    press(kind('around'));
    expect(foot()).toEqual([['MasTec No report date published yet', true]]);
  });
  // The approved card: "With more than one company the names are joined by commas; on a phone the line is cut with "…"." The names give way, so what is said of them is always there.
  describe('the foot, with the companies whose next report has no day', () => {
    const foot = () => [...month().querySelectorAll('[data-hub-calendar-foot]')].filter((el) => el.closest('[aria-hidden="true"]') === null);
    const isHeld = (el) => el.style.whiteSpace === 'nowrap' || Boolean(el.style.textOverflow || el.style.overflow);
    const held = (el) => [el, ...el.querySelectorAll('*')].filter(isHeld).map((one) => one.textContent);
    it.each([362, 332, 292])('on a phone\'s %i px several names have one row and are cut with "…", and what is said of them is whole; a name alone is never cut', (width) => {
      show('reports_missing', { width });
      const [several, ...others] = foot();
      const [names, says] = several.querySelector('strong').parentElement.children;
      expect([names.textContent, names.style.overflow, names.style.textOverflow, names.style.whiteSpace, names.parentElement.style.flexWrap]).toEqual(['Eaton, MasTec', 'hidden', 'ellipsis', 'nowrap', 'nowrap']);
      expect([says.textContent, says.style.flexShrink, says.style.whiteSpace, says.style.overflow]).toEqual(['No report date published yet', '0', 'nowrap', '']);
      expect(others.flatMap(held)).toEqual([]);
      row.close();
      show('quiet', { width });
      expect(foot().map((el) => [el.textContent, el.querySelector('strong').parentElement.style.flexWrap, held(el)])).toEqual([['MasTec No report date published yet', 'wrap', []]]);
    });
    it.each([932, 772])('on a wide row of %i px no name is cut', (width) => {
      show('reports_missing', { width });
      expect([foot().length > 0, foot().flatMap(held)]).toEqual([true, []]);
    });
  });
});

// ── the words in the days ───────────────────────────────────────────────────

describe('what stands in a day\'s box', () => {
  const inBox = (date) => day(date).textContent;
  it('from 880 px its word beside its mark; under that the mark alone', () => {
    show('quiet');
    expect(['2027-01-01', '2027-01-07', '2027-01-08', '2027-01-13', '2027-01-27', '2027-01-29'].map(inBox)).toEqual(['1Closed', '7Check', '8Jobs report', '13Prices (CPI)', '27Fed', '29Eaton']);
    for (const width of [772, 362, 292]) {
      show('quiet', { width });
      expect([...month().querySelectorAll('[data-hub-calendar-day]')].map((el) => el.textContent), `${width}`).toEqual(['1', '7', '8', '13', '18', '27', '29']);
      expect([...month().querySelectorAll('[data-hub-calendar-day]')].map((el) => el.querySelectorAll('svg').length)).toEqual(Array(7).fill(1));
      row.close();
    }
  });
  it('two things have their two marks and no word', () => {
    show('weeks');
    go('2027-01');
    expect([inBox('2027-01-08'), day('2027-01-08').querySelectorAll('svg').length]).toEqual(['8', 2]);
  });
  it('on the smallest phones today\'s mark stands under its number, which is wider there, and any other day\'s beside it; two stand under it on every phone', () => {
    show('weeks', { width: 292 });
    go('2027-01');
    expect(W.weeks.today).toBe('2027-01-29');
    expect(['2027-01-29', '2027-01-25', '2027-01-08'].map((date) => day(date).style.flexDirection)).toEqual(['column', 'row', 'column']);
    row.close();
    show('weeks', { width: 362 });
    go('2027-01');
    expect(['2027-01-29', '2027-01-25', '2027-01-08'].map((date) => day(date).style.flexDirection)).toEqual(['row', 'row', 'column']);
  });
  it('the letters keep their sizes on the server\'s render too', () => {
    const calendar = calendarOf({ ...W.quiet, agent: agentOf('Atlas') });
    const html = renderToStaticMarkup(<MonitorCalendar month="2027-01" calendar={calendar} shown={SHOWN} onShown={() => {}} form={formOf(932)} />);
    const sizes = new Set([...html.matchAll(/font-size:([\d.]+)px/g)].map(([, size]) => Number(size)));
    // Nothing on a calendar is smaller than the drawing's smallest word.
    expect(Math.min(...sizes)).toBe(11.5);
  });
});

describe('a day on a phone, where the marks of its things need room', () => {
  const daysOf = (width, calendar, id, off = []) => {
    const root = document.createElement('div');
    root.innerHTML = renderToStaticMarkup(<MonitorCalendar month={id} calendar={calendar} shown={{ ...SHOWN, off }} onShown={() => {}} form={formOf(width)} />);
    return [...root.querySelector('[data-hub-calendar-month]').children].slice(7);
  };
  const drawn = (...what) => daysOf(...what).map((el) => {
    const number = [...el.children].find((one) => one.textContent !== '');
    return { way: el.style.flexDirection, height: Number.parseFloat(el.style.minHeight), line: Number.parseFloat(number.style.fontSize) * Number(number.style.lineHeight), marks: [...el.querySelectorAll('svg')].map((svg) => svg.getAttribute('width')) };
  });
  /**
   * What a day whose marks stand under its number has between the ring and the number, above, and between the marks and the ring, below. This DOM lays
   * nothing out, so it is worked out here from what is read of the day (its least height, padding, gap and centering) and of the two (their heights,
   * margins, paddings and `top`). Nothing else is read: how many `lines` the marks take is given by hand.
   */
  const airOf = (el, { ring, lines }) => {
    const stylesOf = (one) => Object.fromEntries(one.getAttribute('style').split(';').map((rule) => rule.split(':')));
    const px = (value) => Number.parseFloat(value ?? 0);
    /** A margin or a padding, above and below. */
    const edges = (css, name) => { const [top, , foot = top] = (css[name] ?? '0').split(' '); return [px(css[`${name}-top`] ?? top), px(css[`${name}-bottom`] ?? foot)]; };
    const box = stylesOf(el);
    const [above, below] = edges(box, 'padding');
    const [number, marks] = [...el.children].map(stylesOf).filter((css) => css.position !== 'absolute').map((css, i) => {
      const [[over, under], [top, foot]] = [edges(css, 'margin'), edges(css, 'padding')];
      const inside = i === 0 ? px(css['font-size']) * px(css['line-height']) : lines * Number(el.querySelector('svg').getAttribute('width')) + (lines - 1) * px(css.gap);
      return { over, under, all: over + top + inside + foot + under, moved: px(css.top) };
    });
    const both = number.all + px(box.gap) + marks.all;
    const height = Math.max(px(box['min-height']), above + both + below);
    const from = above + (box['justify-content'] === 'center' ? (height - above - both - below) / 2 : 0);
    return [from + number.over + number.moved - ring, height - (from + both - marks.under + marks.moved) - ring];
  };
  /** A January with the things of these symbols and kinds moved to one day of it. */
  const movedTo = (day, world, ...moved) => { const { panel } = world; return calendarOf({ ...world, agent: agentOf('Atlas'), panel: { ...panel, calendar: { ...panel.calendar, days: panel.calendar.days.map((d) => (moved.includes(d.symbol ?? d.kind) && d.day.startsWith('2027') ? { ...d, day } : d)) } } }); };
  /** To the 8th, where the jobs report is. */
  const crowded = (...moved) => movedTo('2027-01-08', W.quiet, ...moved);
  /** To today, on which Eaton reports in this example. */
  const onToday = (...moved) => movedTo(W.weeks.today, W.weeks, ...moved);
  /** The open row on phones of 320, 360, 375, 390 and 430 px, on a tablet, and the widest that is drawn as a phone's. */
  const PHONES = [292, 332, 347, 362, 402, 388, 759];
  const at8 = (width, ...moved) => drawn(width, crowded(...moved), '2027-01')[7];
  const today = (width, ...moved) => drawn(width, onToday(...moved), '2027-01')[28];
  it('one stands beside the number, two and more under it on every phone, in one line or two', () => {
    for (const width of PHONES) {
      expect([at8(width), at8(width, 'ETN'), at8(width, 'ETN', 'plan')], `${width}`).toEqual([
        { way: 'row', height: 28, line: 15, marks: ['14'] },
        { way: 'column', height: 28, line: 12, marks: ['12', '12'] },
        { way: 'column', height: 28, line: 12, marks: ['10', '10', '10'] },
      ]);
    }
    expect([292, 332, 362].map((width) => at8(width, 'ETN', 'plan', 'PWR'))).toEqual([36, 36, 28].map((height) => ({ way: 'column', height, line: 12, marks: Array(4).fill('10') })));
  });
  it('today\'s one mark is where it was; its two are the smallest', () => {
    expect([292, 332, 347, 362].map((width) => today(width))).toEqual([['column', 31], ['column', 31], ['row', 28], ['row', 28]].map(([way, height]) => ({ way, height, line: 15, marks: ['14'] })));
    for (const width of PHONES) expect(today(width, 'PWR'), `${width}`).toEqual({ way: 'column', height: 28, line: 12, marks: ['10', '10'] });
  });
  it('on a computer a day with two things is as it was', () => {
    for (const width of [760, 932]) expect([at8(width, 'ETN'), today(width, 'PWR')], `${width}`).toEqual(Array(2).fill({ way: 'column', height: 40, line: 15, marks: ['15', '15'] }));
  });
  it('two and more stand inside the chosen day\'s ring above and below; today\'s number, which is as light as the ring, a pixel inside it with two things or three', () => {
    show('weeks', { width: 362 });
    go('2027-01');
    press(day('2027-01-08'));
    const ring = Number(/^inset 0 0 0 (\d+)px /.exec(day('2027-01-08').style.boxShadow)[1]);
    const air8 = (width, lines, ...moved) => airOf(daysOf(width, crowded(...moved), '2027-01')[7], { ring, lines });
    const airToday = (width, lines, ...moved) => airOf(daysOf(width, onToday(...moved), '2027-01')[28], { ring, lines });
    for (const width of PHONES) {
      expect([air8(width, 1, 'ETN'), air8(width, 1, 'ETN', 'plan')], `${width}`).toEqual([[0, 0], [1, 1]]);
      expect([airToday(width, 1, 'PWR'), airToday(width, 1, 'PWR', 'plan')], `${width}, today`).toEqual([[1, 1], [1, 1]]);
    }
    // Four are two lines on the smallest phones, and end at the ring there, today's too.
    expect([[292, 2], [332, 2], [362, 1]].map(([width, lines]) => [air8(width, lines, 'ETN', 'plan', 'PWR'), airToday(width, lines, 'PWR', 'plan', 'economy')])).toEqual([[[0, 0], [0, 0]], [[0, 0], [0, 0]], [[1, 1], [1, 1]]]);
  });
  const MONTHS = [
    ...['weeks', 'notes_older'].flatMap((name) => ['2026-12', '2027-01'].map((id) => [name, id, () => calendarOf({ ...W[name], agent: agentOf('Atlas') })])),
    ['a crowded day', '2027-01', () => crowded('ETN', 'plan', 'PWR')],
  ];
  it.each([292, 332, 362].flatMap((width) => MONTHS.map(([name, id, calendar]) => [width, name, id, calendar])))('at %i px, %s, %s: a kind that is switched off leaves the month, and no other day moves: every day keeps its height, its number\'s line and the side its marks stand on, and every other mark its size', (width, _name, id, calendar) => {
    const whole = drawn(width, calendar(), id);
    for (const off of [['company'], ['around'], ['economy'], ['plan'], ['company', 'around', 'economy', 'plan']]) {
      const left = drawn(width, calendar(), id, off);
      expect(left.map(({ way, height, line }) => [way, height, line]), `without ${off}`).toEqual(whole.map(({ way, height, line }) => [way, height, line]));
      left.forEach(({ marks }, i) => expect(marks, `without ${off}`).toEqual(whole[i].marks.slice(0, marks.length)));
    }
  });
});

// ── when there is none ──────────────────────────────────────────────────────

it('a calendar that could not be read is one slide that says so, never an empty month', () => {
  for (const width of [932, 362]) {
    show('not_read', { width });
    expect([all('[data-hub-monitor-slide]').length, textOf('[data-hub-monitor-slide]'), all('[data-hub-calendar-month]').length]).toEqual([1, 'CalendarNot known this time', 0]);
    expect(all('[data-hub-monitor-arrow]').map((el) => el.getAttribute('aria-disabled'))).toEqual(['true', 'true']);
    row.close();
  }
});

it.each(Object.keys(W).filter((name) => W[name].panel.calendar !== null))('%s: every month whole at both ends of the widths, one day of it chosen, every button with a name and none with a size of its own', (name) => {
  const calendar = calendarOf({ ...W[name], agent: agentOf('Atlas') });
  const root = document.createElement('div');
  const every = (what) => [...root.querySelectorAll(what)];
  for (const width of [292, 932]) for (const id of calendar.months) {
    root.innerHTML = renderToStaticMarkup(<MonitorCalendar month={id} calendar={calendar} shown={SHOWN} onShown={() => {}} form={formOf(width)} />);
    const [days, buttons] = [every('[data-hub-calendar-day]'), every('button')];
    expect([holesIn(root), days.filter((el) => el.getAttribute('aria-pressed') === 'true').length], `${id} at ${width}`).toEqual([[], days.length > 0 ? 1 : 0]);
    expect(every('svg').filter((el) => !el.closest('[aria-hidden="true"]'))).toEqual([]);
    expect(buttons.filter((el) => !(el.getAttribute('aria-label') ?? el.textContent.trim()) || /\d/.test(el.style.fontSize))).toEqual([]);
    expect(root.textContent).not.toMatch(/\bis (?:looking|working|reading|checking|thinking)\b/);
  }
});
