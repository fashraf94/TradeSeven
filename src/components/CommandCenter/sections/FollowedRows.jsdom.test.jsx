// @vitest-environment jsdom
//
// src/components/CommandCenter/sections/FollowedRows.jsdom.test.jsx
//
// Monitoring in tabs — THE LIST OF THE PLANS FOLLOWED, alone: what a row says for every one of the server's examples, in both forms; one row open
// at a time; the keys and the focus; and that the row that was pressed keeps its place on the screen. And the short rows of an Overview, which lead
// to it (FollowedShort.jsx). In the hub, with the real reads, both are CommandCenterHub.monitoring.jsdom.test.jsx's.

import React, { useState } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));
vi.mock('../../AgentForm/AgentForm', () => ({ default: () => <i data-agent="" /> }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));

import * as service from '../../../services/directionPlansService';
import { click, injectTokens, installFakeLayout, mount, press as key } from '../__fixtures__/hubTestKit';
import { monitorOf } from '../__fixtures__/monitoringKit';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { all, holesIn, q, wordsOf } from '../__fixtures__/plansHubKit';
import { HubPlansContext } from '../hub/hubBookRead';
import { HubAgentFormContext } from '../HubAgentForm';
import FollowedRows from './FollowedRows';
import OverviewFollowed, { FollowingLine } from './FollowedShort';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { worlds: W } = await readWorlds(service, net);
const NAMES = Object.keys(W);
const [WIDE, PHONE] = [932, 362];
const COUNTS = { toChoose: 0, following: 2, max: 5 };
/** An example's row under an id of its own, for a list of several. */
const rowOf = (name, planId = name) => ({ ...W[name].row, planId });

let layout; let view; let did; let removeTokens;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => removeTokens());
beforeEach(() => { layout = installFakeLayout(); did = []; view = null; });
afterEach(() => { view?.unmount(); layout.restore(); vi.restoreAllMocks(); });

/** The hook's own mark: what of the Plans tab takes the focus as it is drawn. */
const arriving = { current: null };
/** What stands where the hook stands: a press opens the row with that example's panel, or with `more` of a state on top. */
function Hub({ rows, counts, part: Part, more = {}, start = null }) {
  const [open, setOpen] = useState(start);
  const monitor = open && { ...monitorOf(W[open] ?? W[rows.find((row) => row.planId === open).world ?? 'quiet'], more), id: open };
  const monitoring = {
    open: (row) => { did.push(['open', row.planId]); setOpen(row.planId); }, close: () => { did.push(['close']); setOpen(null); }, retry: () => did.push(['retry']), replay: () => {}, answer: async () => true,
  };
  const plans = { monitor, monitoring, read: { view: { rows, counts } }, openPage: (row) => did.push(['page', row.planId]), closePage: () => did.push(['closePage']), arriving };
  return (
    <HubAgentFormContext.Provider value={{ status: 'ready', agent: { id: 'a', name: 'Atlas', archetype: 'trendfollower' } }}>
      <HubPlansContext.Provider value={plans}><Part rows={rows} counts={counts} /></HubPlansContext.Provider>
    </HubAgentFormContext.Provider>
  );
}
const List = ({ rows, counts }) => <FollowedRows rows={rows} counts={counts} onOpenPlan={(row) => did.push(['page', row.planId])} onNewIdea={() => did.push(['idea'])} />;
const Overview = () => <OverviewFollowed onOpenMonitoring={() => did.push(['monitoring', arriving.current])} />;
const show = (rows, { width = WIDE, counts = COUNTS, part = List, ...more } = {}) => { layout.state.followedWidth = width; view = mount(<Hub rows={rows} counts={counts} part={part} {...more} />); };
const plan = (id) => q(`[data-hub-followed-plan="${id}"]`);
const button = (id) => plan(id).querySelector('[data-hub-plan-row]');
const row = (id) => plan(id).querySelector('[data-hub-followed-row]');
const inRow = (id, part) => wordsOf(row(id).querySelector(`[data-hub-followed-${part}]`));
const opened = () => all('[data-hub-monitor]').map((el) => el.closest('[data-hub-followed-plan]').dataset.hubFollowedPlan);
/** The words a screen reader is given for a row, its button's name aside. */
const heard = (id) => { const copy = row(id).cloneNode(true); copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove()); return [...copy.children].map((el) => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean); };

describe('a row, wide', () => {
  it('before the first check: the company, the whole test, the next check, the level with its counts, the last check', () => {
    show([rowOf('before_on')]);
    expect([row('before_on').firstElementChild.textContent, inRow('before_on', 'test'), inRow('before_on', 'next'), row('before_on').querySelector('[data-hub-plan-evidence]').textContent, inRow('before_on', 'state')]).toEqual([
      'PWR Quanta Services', "Quanta's backlog of signed work shrinks in its next report.", 'Wed Dec 30', 'Thin · 4 sources, 4 from the last 30 days, 3 peers', 'Not checked yet · first check Dec 30',
    ]);
    expect([...q('[data-hub-followed-columns]').children].map((el) => el.textContent)).toEqual(['Plan you follow', 'What could go wrong', 'Next check', 'Research', 'Last check']);
  });
  it('read aloud: the columns\' names are not, so a cell says what it is', () => {
    show([rowOf('quiet')]);
    expect(q('[data-hub-followed-columns]').getAttribute('aria-hidden')).toBe('true');
    expect(heard('quiet')).toEqual(['PWR Quanta Services', "What could go wrong: Quanta's backlog of signed work shrinks in its next report.", 'Next check Thu Jan 7', 'Research Thin · 4 sources, 4 from the last 30 days, 3 peers', 'Checked Dec 30 · quiet']);
  });
  it.each(NAMES)('%s: the test whole, a level never without its counts, and nothing beside a fact that was not sent', (name) => {
    show([rowOf(name)]);
    const { test, evidence, check } = W[name].row;
    expect(inRow(name, 'test')).toBe(test?.line ?? null);
    expect(row(name).querySelector('[data-hub-plan-evidence]').textContent).toBe(evidence ? `${evidence.words} · ${evidence.counts}` : 'Not known yet');
    expect(inRow(name, 'next') === null).toBe(!check?.next?.day && !check?.next?.due);
    expect(holesIn(plan(name))).toEqual([]);
  });
  it('the last check fills its first line before it begins a second, so no line begins with the middle dot', () => {
    show([rowOf('quiet')]);
    const cellOf = (part) => row('quiet').querySelector(`[data-hub-followed-${part}]`).closest('div');
    expect(['test', 'next', 'state'].map((part) => cellOf(part).style.textWrap)).toEqual(['pretty', 'pretty', 'wrap']);
  });
  it('a row sent nothing but its company', () => {
    show([{ ...rowOf('quiet'), test: null, evidence: null, check: null, health: null, name: null }]);
    expect([row('quiet').firstElementChild.textContent, inRow('quiet', 'test'), inRow('quiet', 'next'), inRow('quiet', 'state'), heard('quiet')]).toEqual(['PWR', null, null, null, ['PWR', 'Research Not known yet']]);
  });
});

// Plain plan ideas, Part B (dark; the plan thread's page of Dec 28, 2026, 6:03 PM CT, point 1): the server sends a plan's test in plain words too, only
// with its own switch on. One rule says which of the two a plan's row shows (hub/planBoardModel.js testLineOf), and a followed plan's row takes it too.
describe('the plan\'s test in plain words', () => {
  const STORED = "Quanta's backlog of signed work shrinks in its next report.";
  const LINE = 'the kettle boils more slowly than before';
  const PLAIN = { clause: LINE, case: 'keeps_all' };
  const htmlOf = (more, width) => { show([{ ...rowOf('quiet'), ...more }], { width }); const html = plan('quiet').outerHTML; view.unmount(); return html; };
  it('the switch off, as the server\'s examples are made: no row holds a plain test, and each says its stored test, shown and read aloud', () => {
    for (const name of NAMES) {
      show([rowOf(name)]);
      const stored = W[name].row.test?.line ?? null;
      expect([Object.hasOwn(W[name].row, 'plainTest'), inRow(name, 'test'), heard(name).filter((words) => words.startsWith('What could go wrong'))], name).toEqual([false, stored, stored ? [`What could go wrong: ${stored}`] : []]);
      view.unmount();
    }
    // One of them, word for word: what is shown, cell by cell, and what is read aloud.
    show([rowOf('strained')]);
    const research = 'Thin · 4 sources, 4 from the last 30 days, 3 peers';
    expect([row('strained').firstElementChild.textContent, inRow('strained', 'test'), inRow('strained', 'next'), row('strained').querySelector('[data-hub-plan-evidence]').textContent, inRow('strained', 'state')]).toEqual(['PWR Quanta Services', STORED, 'Thu Dec 31', research, 'Strained · your call']);
    expect(heard('strained')).toEqual(['PWR Quanta Services', `What could go wrong: ${STORED}`, 'Next check Thu Dec 31', `Research ${research}`, 'Strained · your call']);
  });
  it('it keeps every number and day: the plain clause stands in the stored test\'s place, shown and read aloud, and nothing else of the row changes', () => {
    show([{ ...rowOf('quiet'), plainTest: PLAIN }]);
    expect([inRow('quiet', 'test'), heard('quiet')[1], row('quiet').textContent.includes(STORED)]).toEqual([LINE, `What could go wrong: ${LINE}`, false]);
    view.unmount();
    expect(htmlOf({ plainTest: PLAIN }).replaceAll(LINE, STORED)).toBe(htmlOf({}));
  });
  // The founder's line of 30 Dec 2026: the column is named "What could go wrong", which is this clause's own title. "Where a cell carries the same
  // words in front, the cell shows the sentence alone and what is read aloud stays whole." So the title stands once over the column, never a
  // second time in the cell, and a screen reader, which is not given the columns' names, still hears it once before the sentence.
  it('it leaves a number or a day out: the cell shows the plain clause alone under the column\'s name, the title is read aloud once before it, and nothing else of the row changes', () => {
    const TITLED = `What could go wrong: ${LINE}`;
    show([{ ...rowOf('quiet'), plainTest: { clause: LINE, case: 'leaves_one_out' } }]);
    expect([inRow('quiet', 'test'), heard('quiet')[1], row('quiet').textContent.includes(STORED), row('quiet').textContent.includes('Idea wrong')]).toEqual([LINE, TITLED, false, false]);
    // once in what is read aloud, never in what is shown: the cell's own words do not say the column's name again
    expect([heard('quiet').join(' ').match(/What could go wrong/g).length, row('quiet').querySelector('[data-hub-followed-test]').closest('[aria-hidden="true"]').textContent]).toEqual([1, LINE]);
    expect([...q('[data-hub-followed-columns]').children].map((el) => el.textContent)[1]).toBe('What could go wrong');
    view.unmount();
    expect(htmlOf({ plainTest: { clause: LINE, case: 'leaves_one_out' } }).replaceAll(LINE, STORED)).toBe(htmlOf({}));
  });
  it.each([
    ['none was sent', undefined],
    ['none', null],
    ['its case is one this build does not know', { clause: LINE, case: 'a case from a later build' }],
    ['it has no words', { clause: ' ', case: 'keeps_all' }],
  ])('%s: today\'s row, to the letter', (_what, plainTest) => {
    expect(htmlOf({ plainTest })).toBe(htmlOf({}));
  });
  it('a plan with no stored test says none, even if a plain one came', () => {
    expect(htmlOf({ test: null, plainTest: PLAIN })).toBe(htmlOf({ test: null }));
    show([{ ...rowOf('quiet'), test: null, plainTest: PLAIN }]);
    expect([inRow('quiet', 'test'), row('quiet').textContent.includes(LINE), heard('quiet').some((words) => words.startsWith('What could go wrong'))]).toEqual([null, false, false]);
  });
  it('on a phone, and on an Overview, a closed row says no test, plain or stored: it is today\'s row, to the letter', () => {
    for (const plainTest of [PLAIN, { clause: LINE, case: 'leaves_one_out' }]) expect(htmlOf({ plainTest }, PHONE)).toBe(htmlOf({}, PHONE));
    for (const width of [WIDE, PHONE]) {
      const [plain, today] = [PLAIN, undefined].map((plainTest) => { show([{ ...rowOf('quiet'), plainTest }], { part: Overview, width }); const html = q('[data-hub-short-row]').outerHTML; view.unmount(); return html; });
      expect(plain, `${width}`).toBe(today);
      for (const words of [LINE, STORED, 'Idea wrong', 'What could go wrong']) expect(plain, words).not.toContain(words);
    }
  });
});

describe('a row, on a phone', () => {
  it.each(NAMES)('%s: the company, then the last check on its own line; the rest is in the open row', (name) => {
    show([rowOf(name)], { width: PHONE });
    expect([q('[data-hub-followed-columns]'), inRow(name, 'test'), inRow(name, 'next'), row(name).querySelector('[data-hub-plan-evidence]')]).toEqual([null, null, null, null]);
    expect(heard(name)).toEqual([row(name).firstElementChild.textContent, inRow(name, 'state')].filter(Boolean));
    expect(holesIn(plan(name))).toEqual([]);
  });
  it('no row of the last check, nor of the days in the head, begins with the dot: it stays with the words before it', () => {
    for (const width of [WIDE, PHONE]) {
      show([rowOf('quiet'), rowOf('strained')], { width });
      const raw = (id) => row(id).querySelector('[data-hub-followed-state]').textContent;
      expect([raw('quiet'), raw('strained')], `${width}`).toEqual(['Checked Dec 30\u00a0· quiet', 'Strained\u00a0· your call']);
      view.unmount();
    }
    show([rowOf('quiet')], { start: 'quiet' });
    expect(q('[data-hub-monitor-days]').textContent).toBe('Checked Wed Dec 30\u00a0· next check Thu Jan 7');
  });
  it('an open row leaves the last check to the head under it; one whose panel did not come keeps it', () => {
    show([rowOf('quiet')], { width: PHONE, start: 'quiet' });
    expect(inRow('quiet', 'state')).toBeNull();
    view.unmount();
    show([rowOf('quiet')], { width: PHONE, start: 'quiet', more: { status: 'error', panel: null, error: { network: true, message: null } } });
    expect(inRow('quiet', 'state')).toBe('Checked Dec 30 · quiet');
  });
});

describe('the count above the rows', () => {
  it.each([[{ following: 2, max: 5 }, 'Following 2 of 5'], [{ following: 0, max: 5 }, 'Following 0 of 5'], [{ following: 2, max: null }, 'Following 2 plans'], [{ following: 1, max: null }, 'Following 1 plan']])('%o: "%s", and it names the list; the same over the short rows', (counts, words) => {
    show([rowOf('quiet')], { counts });
    expect([q('[data-hub-followed-count]').textContent, q('[data-hub-followed]').getAttribute('aria-labelledby')]).toEqual([words, q('[data-hub-followed-count]').id]);
    view.unmount();
    show([rowOf('quiet')], { counts: { toChoose: 0, ...counts }, part: Overview });
    expect([q('[data-hub-followed-count]').textContent, q('[data-hub-followed-short]').getAttribute('aria-labelledby')]).toEqual([words, q('[data-hub-followed-count]').id]);
  });
});

describe('opening', () => {
  const THREE = () => [rowOf('quiet'), rowOf('strained'), rowOf('before_on')];
  it.each([WIDE, PHONE])('one row at a time, each by its own button, whose name says what it does (%i px)', (width) => {
    show(THREE(), { width });
    expect([button('strained').getAttribute('aria-expanded'), button('strained').getAttribute('aria-controls'), button('strained').getAttribute('aria-label'), opened()]).toEqual(['false', null, 'Open monitoring for Quanta Services', []]);
    button('strained').focus();
    click(button('strained'));
    const region = plan('strained').querySelector('[data-hub-monitor]');
    expect([opened(), button('strained').getAttribute('aria-expanded'), button('strained').getAttribute('aria-controls') === region.id, button('strained').getAttribute('aria-label')]).toEqual([['strained'], 'true', true, 'Close monitoring for Quanta Services']);
    expect(document.activeElement).toBe(button('strained'));
    click(button('quiet'));
    expect([opened(), button('strained').getAttribute('aria-expanded')]).toEqual([['quiet'], 'false']);
    click(button('quiet'));
    expect([opened(), did]).toEqual([[], [['open', 'strained'], ['open', 'quiet'], ['close']]]);
  });
  it('"Try again" in an open row that did not load goes with its line: the focus is on the row\'s own button first, which stays', () => {
    show(THREE(), { start: 'strained', more: { status: 'error', panel: null, error: { network: true, message: null } } });
    const again = q('[data-hub-monitor-act="retry"]');
    again.focus();
    click(again);
    expect([did, document.activeElement === button('strained')]).toEqual([[['retry']], true]);
  });
  it('the width the list has is the one its open row is drawn at', () => {
    show(THREE(), { start: 'quiet' });
    expect(q('[data-hub-monitor-form]').dataset.hubMonitorForm).toBe('wide');
    layout.resize({ followedWidth: 759 });
    expect([q('[data-hub-monitor-form]').dataset.hubMonitorForm, q('[data-hub-followed-columns]')]).toEqual(['phone', null]);
  });
  it('its last two cells say the open panel\'s check: a row never says another than what stands under it', () => {
    show([{ ...rowOf('quiet'), check: W.before_on.row.check }], { start: 'quiet' });
    expect([inRow('quiet', 'next'), inRow('quiet', 'state')]).toEqual(['Thu Jan 7', 'Checked Dec 30 · quiet']);
  });
  it('the arrow keys move the slides from the open row\'s own button too, and do nothing on a closed one', () => {
    show(THREE(), { start: 'quiet' });
    const now = () => all('[data-hub-monitor-slide]').filter((el) => !el.hasAttribute('inert')).map((el) => el.dataset.hubMonitorSlide);
    const [first] = now();
    button('strained').focus();
    key(button('strained'), 'ArrowRight');
    expect(now()).toEqual([first]);
    button('quiet').focus();
    key(button('quiet'), 'ArrowRight');
    expect(now()).not.toEqual([first]);
    key(button('quiet'), 'ArrowLeft');
    expect(now()).toEqual([first]);
  });
  it('the plan\'s own page is asked for by its row; the box, from a plan that ended', () => {
    show([rowOf('quiet'), rowOf('ended_test')], { start: 'quiet' });
    click(q('[data-hub-monitor-name="idea"]'));
    click(q('[data-hub-monitor-act="open"]'));
    click(button('ended_test'));
    click(q('[data-hub-monitor-act="newIdea"]'));
    expect(did).toEqual([['page', 'quiet'], ['open', 'ended_test'], ['idea']]);
  });
});

describe('the row that was pressed keeps its place on the screen', () => {
  const [ROW, OPEN] = [56, 700];
  /** The page as a browser would lay it out: every row, and what is open under one, below the one before; less what the pane is scrolled. */
  function layOut(pane) {
    const real = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const own = this.closest?.('[data-hub-followed-plan]');
      if (!own || !this.matches('[data-hub-plan-row]')) return real.call(this);
      let top = 100 - pane.scrollTop;
      for (const li of all('[data-hub-followed-plan]')) { if (li === own) break; top += ROW + (li.querySelector('[data-hub-monitor]') ? OPEN : 0); }
      return { ...real.call(this).toJSON?.(), top, left: 0, right: 0, bottom: top + ROW, width: 0, height: ROW };
    });
  }
  /** A pane that scrolls, as the hub's own on a phone. */
  function paneAround() {
    const pane = view.host;
    Object.assign(pane.style, { overflowY: 'auto' });
    Object.defineProperties(pane, { scrollHeight: { value: 3000 }, clientHeight: { value: 800 } });
    pane.scrollBy = vi.fn(({ top }) => { pane.scrollTop += top; });
    return pane;
  }
  const at = (id) => button(id).getBoundingClientRect().top;

  it('an open one above it closes in the same moment: what it took is taken off the scrolling, at once', () => {
    show([rowOf('quiet'), rowOf('strained'), rowOf('before_on')], { start: 'quiet' });
    const pane = paneAround();
    layOut(pane);
    pane.scrollTop = 600;
    const was = at('strained');
    click(button('strained'));
    expect([opened(), at('strained'), was, pane.scrollBy.mock.calls]).toEqual([['strained'], was, 256, [[{ top: -OPEN, behavior: 'instant' }]]]);
  });
  it('one above the open row, or with none open, moves nothing', () => {
    show([rowOf('quiet'), rowOf('strained')], { start: 'strained' });
    const pane = paneAround();
    layOut(pane);
    click(button('quiet'));
    click(button('quiet'));
    click(button('strained'));
    expect([opened(), pane.scrollBy.mock.calls]).toEqual([['strained'], []]);
  });
});

describe('the short rows on an Overview', () => {
  const short = (id) => q(`[data-hub-short="${id}"]`);
  const cells = (id) => [...short(id).closest('[data-hub-short-row]').children].map((el) => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const choose = { kind: 'choose', sessionId: 'form-1', symbol: 'NRTL', name: 'Northline Grid' };
  beforeEach(() => { arriving.current = null; });

  it('the plans followed alone, ended ones too; nothing with none, or while the tab was not read', () => {
    show([choose, rowOf('quiet'), rowOf('ended_player')], { part: Overview });
    expect([all('[data-hub-short]').map((el) => el.dataset.hubShort), q('[data-hub-followed-count]').textContent]).toEqual([['quiet', 'ended_player'], 'Following 2 of 5']);
    view.unmount();
    show([choose], { part: Overview });
    expect(q('[data-hub-followed-short]')).toBeNull();
    view.unmount();
    view = mount(<HubPlansContext.Provider value={{ monitor: null, monitoring: {}, read: { view: null } }}><Overview /></HubPlansContext.Provider>);
    expect(q('[data-hub-followed-short]')).toBeNull();
    view.unmount();
    view = mount(<Overview />);
    expect(q('[data-hub-followed-short]')).toBeNull();
  });
  it.each(NAMES)('%s, wide: the company, the last check as its row in Monitoring says it, and "Next check {day}" when there is one', (name) => {
    show([rowOf(name)]);
    const [state, next] = [inRow(name, 'state'), inRow(name, 'next')];
    const company = row(name).firstElementChild.textContent;
    view.unmount();
    show([rowOf(name)], { part: Overview });
    const { check } = W[name].row;
    expect(cells(name)).toEqual([company, state, next === null ? null : check.next.day ? `Next check ${next}` : next].filter(Boolean));
    const { symbol, name: known } = W[name].row;
    expect([short(name).getAttribute('aria-label'), holesIn(view.host)]).toEqual([`Open monitoring for ${known ? { PWR: 'Quanta Services', CSCO: 'Cisco Systems' }[symbol] : symbol}`, []]);
  });
  it.each(NAMES)('%s, on a phone: the company, then the last check on a line of its own', (name) => {
    show([rowOf(name)], { part: Overview, width: PHONE });
    expect([cells(name).length <= 2, q('[data-hub-short-next]'), short(name).closest('[data-hub-short-row]').style.minHeight]).toEqual([true, null, '58px']);
  });
  it('a press opens that plan in Monitoring, whose row is to take the focus, and chooses the section; one that is open there stays as it is', () => {
    show([rowOf('quiet'), rowOf('ended_test')], { part: Overview, start: 'quiet' });
    click(short('ended_test'));
    click(short('ended_test'));
    expect(did).toEqual([['open', 'ended_test'], ['monitoring', { row: 'ended_test' }], ['monitoring', { row: 'ended_test' }]]);
    // The way in beside the count asks for no row.
    arriving.current = null;
    click(q('[data-hub-open-monitoring]'));
    expect(did.at(-1)).toEqual(['monitoring', null]);
  });
  it('its row says the check of the open plan as it was read', () => {
    show([{ ...rowOf('quiet'), check: W.before_on.row.check }], { part: Overview, start: 'quiet' });
    expect(cells('quiet').slice(1)).toEqual(['Checked Dec 30 · quiet', 'Next check Thu Jan 7']);
  });
  it('the arrow points to where a press leads, and the row says to a screen reader what it does', () => {
    show([rowOf('quiet')], { part: Overview });
    const arrow = short('quiet').closest('[data-hub-short-row]').querySelector(':scope > span[aria-hidden="true"]');
    expect([arrow.querySelector('path').getAttribute('d'), short('quiet').hasAttribute('aria-expanded')]).toEqual([q('[data-hub-open-monitoring] path').getAttribute('d'), false]);
  });
});

describe('the one line Plans keeps', () => {
  it.each([[1, 'Following 1 plan'], [2, 'Following 2 plans'], [5, 'Following 5 plans']])('%i followed: "%s", and the way to Monitoring', (n, words) => {
    const onOpen = vi.fn();
    view = mount(<FollowingLine n={n} onOpen={onOpen} />);
    const line = q('[data-hub-following-line]');
    expect([line.firstElementChild.textContent, line.querySelectorAll('button').length, line.querySelector('button').textContent]).toEqual([words, 1, 'Open Monitoring']);
    click(line.querySelector('button'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
