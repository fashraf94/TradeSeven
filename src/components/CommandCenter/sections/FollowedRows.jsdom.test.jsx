// @vitest-environment jsdom
//
// src/components/CommandCenter/sections/FollowedRows.jsdom.test.jsx
//
// Monitoring in tabs — THE LIST OF THE PLANS FOLLOWED, alone: what a row says for every one of the server's examples, in both forms; one row open
// at a time; the keys and the focus; and that the row that was pressed keeps its place on the screen. In the hub, with the real reads, it is
// CommandCenterHub.monitoring.jsdom.test.jsx.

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
import { all, holesIn, q } from '../__fixtures__/plansHubKit';
import { HubPlansContext } from '../hub/hubBookRead';
import { HubAgentFormContext } from '../HubAgentForm';
import FollowedRows, { OverviewFollowed } from './FollowedRows';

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
const List = ({ rows, counts }) => <FollowedRows rows={rows} counts={counts} beside={<b data-beside="" />} onOpenPlan={(row) => did.push(['page', row.planId])} onNewIdea={() => did.push(['idea'])} />;
const Overview = () => <OverviewFollowed onOpenPlans={() => did.push(['plans', arriving.current])} beside={null} />;
const show = (rows, { width = WIDE, counts = COUNTS, part = List, ...more } = {}) => { layout.state.followedWidth = width; view = mount(<Hub rows={rows} counts={counts} part={part} {...more} />); };
const plan = (id) => q(`[data-hub-followed-plan="${id}"]`);
const button = (id) => plan(id).querySelector('[data-hub-plan-row]');
const row = (id) => plan(id).querySelector('[data-hub-followed-row]');
const inRow = (id, part) => row(id).querySelector(`[data-hub-followed-${part}]`)?.textContent ?? null;
const opened = () => all('[data-hub-monitor]').map((el) => el.closest('[data-hub-followed-plan]').dataset.hubFollowedPlan);
/** The words a screen reader is given for a row, its button's name aside. */
const heard = (id) => { const copy = row(id).cloneNode(true); copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove()); return [...copy.children].map((el) => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean); };

describe('a row, wide', () => {
  it('before the first check: the company, the whole test, the next check, the level with its counts, the last check', () => {
    show([rowOf('before_on')]);
    expect([row('before_on').firstElementChild.textContent, inRow('before_on', 'test'), inRow('before_on', 'next'), row('before_on').querySelector('[data-hub-plan-evidence]').textContent, inRow('before_on', 'state')]).toEqual([
      'PWR Quanta Services', "Quanta's backlog of signed work shrinks in its next report.", 'Wed Dec 30', 'Thin · 4 sources, 4 from the last 30 days, 3 peers', 'Not checked yet · first check Dec 30',
    ]);
    expect([...q('[data-hub-followed-columns]').children].map((el) => el.textContent)).toEqual(['Plan you follow', 'Idea wrong', 'Next check', 'Research', 'Last check']);
  });
  it('read aloud: the columns\' names are not, so a cell says what it is', () => {
    show([rowOf('quiet')]);
    expect(q('[data-hub-followed-columns]').getAttribute('aria-hidden')).toBe('true');
    expect(heard('quiet')).toEqual(['PWR Quanta Services', "Idea wrong: Quanta's backlog of signed work shrinks in its next report.", 'Next check Thu Jan 7', 'Research Thin · 4 sources, 4 from the last 30 days, 3 peers', 'Checked Dec 30 · quiet']);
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

describe('a row, on a phone', () => {
  it.each(NAMES)('%s: the company, then the last check on its own line; the rest is in the open row', (name) => {
    show([rowOf(name)], { width: PHONE });
    expect([q('[data-hub-followed-columns]'), inRow(name, 'test'), inRow(name, 'next'), row(name).querySelector('[data-hub-plan-evidence]')]).toEqual([null, null, null, null]);
    expect(heard(name)).toEqual([row(name).firstElementChild.textContent, inRow(name, 'state')].filter(Boolean));
    expect(holesIn(plan(name))).toEqual([]);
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
  it.each([[{ following: 2, max: 5 }, 'Following 2 of 5'], [{ following: 0, max: 5 }, 'Following 0 of 5'], [{ following: null, max: 5 }, 'Following'], [{ following: 2, max: null }, 'Following']])('%o: "%s", and it names the list', (counts, words) => {
    show([rowOf('quiet')], { counts });
    expect([q('[data-hub-followed-count]').textContent, q('[data-hub-followed]').getAttribute('aria-labelledby')]).toEqual([words, q('[data-hub-followed-count]').id]);
    expect(q('[data-beside]').parentElement).toBe(q('[data-hub-followed-count]').parentElement);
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

describe('the list on an Overview', () => {
  it('the plans followed alone, ended ones too; nothing with none, or while the tab was not read', () => {
    const choose = { kind: 'choose', sessionId: 'form-1', symbol: 'NRTL', name: 'Northline Grid' };
    show([choose, rowOf('quiet'), rowOf('ended_player')], { part: Overview });
    expect([all('[data-hub-followed-plan]').map((el) => el.dataset.hubFollowedPlan), q('[data-hub-followed-count]').textContent]).toEqual([['quiet', 'ended_player'], 'Following 2 of 5']);
    view.unmount();
    show([choose], { part: Overview });
    expect(q('[data-hub-followed]')).toBeNull();
    view.unmount();
    view = mount(<HubPlansContext.Provider value={{ monitor: null, monitoring: {}, read: { view: null } }}><Overview /></HubPlansContext.Provider>);
    expect(q('[data-hub-followed]')).toBeNull();
    view.unmount();
    view = mount(<Overview />);
    expect(q('[data-hub-followed]')).toBeNull();
  });
  it('what it opens is on the Plans tab, which is told what takes the focus: the plan\'s page, or the box, for which a page left open gives way', () => {
    show([rowOf('quiet'), rowOf('ended_test')], { part: Overview, start: 'quiet' });
    click(q('[data-hub-monitor-name="idea"]'));
    click(q('[data-hub-monitor-act="open"]'));
    click(button('ended_test'));
    click(q('[data-hub-monitor-act="newIdea"]'));
    expect(did).toEqual([['plans', 'page'], ['page', 'quiet'], ['open', 'ended_test'], ['plans', 'box'], ['closePage']]);
  });
});
