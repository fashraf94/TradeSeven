// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.jsdom.test.jsx
//
// Monitoring in tabs — THE OPEN ROW AND THE PLAN TAB'S FIVE SLIDES (sections/Monitoring.jsx, MonitorPlan.jsx, MonitorPicture.jsx, MonitorParts.jsx),
// drawn from the server's own answers (__fixtures__/monitoringAnswers.json) through the real service and the real models: what a press, a key, a
// swipe and a drag do, and what each slide says. Every example at once is Monitoring.examples.jsdom.test.jsx's, and what each sentence is, is
// hub/monitorModel.test.js's. Whether letters fit in their boxes is measured in a browser, which jsdom cannot do.

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, net: { next: null }, figure: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => f.net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: (props) => { f.figure = props; return <canvas data-figure="" />; } }));

import * as service from '../../services/directionPlansService';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { press as key } from './__fixtures__/hubTestKit';
import { acts, button, focusAsBrowsers, go, here, openRow, press, said, settle, slide } from './__fixtures__/monitoringKit';
import { all, q, textOf } from './__fixtures__/plansHubKit';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { MONITOR_COPY as M } from './hub/monitorCopy';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Some rows draw a whole open row several times over: more than five seconds on a machine that is busy with other tests.
vi.setConfig({ testTimeout: 20_000 });
const { worlds: W, answers: A } = await readWorlds(service, f.net);
const row = openRow();
const show = (name, more) => row.show(W[name], more);
let errors;

beforeEach(() => {
  f.reduced = true;
  row.reset();
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  row.close();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

// ── before the panel is there ───────────────────────────────────────────────

describe('while its panel is read, and when that fails', () => {
  it('the room is there from the first moment, by the form', () => {
    for (const [width, least] of [[292, 862], [362, 824], [932, 672]]) {
      show('quiet', { width, monitor: { status: 'loading', panel: null } });
      expect([q('[data-hub-monitor]').style.minHeight, q('[data-hub-monitor]').textContent]).toEqual([`${least}px`, PLANS.page.loading]);
      expect(q('[data-hub-monitor]').getAttribute('aria-label')).toBe('Monitoring');
    }
  });
  it('the server\'s own line when it sent one, else the draft; and one button that asks again', () => {
    show('quiet', { monitor: { status: 'error', panel: null, error: { network: false, message: 'This plan is not yours.' } } });
    expect(textOf('[role="alert"]')).toBe(`This plan is not yours.${PLANS.retry}`);
    show('quiet', { monitor: { status: 'error', panel: null, error: { network: true, message: null } } });
    expect(textOf('[role="alert"]')).toBe(`${M.notLoaded}${PLANS.retry}`);
    press('[data-hub-monitor-act="retry"]');
    expect(row.did.retried).toBe(1);
  });
});

// ── moving through the slides ───────────────────────────────────────────────

describe('the frame', () => {
  it('four tabs by their names: the first is open, and a press opens another one with what it holds', () => {
    show('quiet');
    const tabs = () => all('[role="tab"]').map((el) => [el.textContent, el.getAttribute('aria-selected'), el.tabIndex, el.getAttribute('aria-controls')]);
    const panelId = q('[role="tabpanel"]').id;
    expect(tabs()).toEqual([['Plan', 'true', 0, panelId], ['Calendar', 'false', -1, null], ['Dig Deeper', 'false', -1, null], ['Agent Notes', 'false', -1, null]]);
    for (const [name, slide] of [['calendar', '2027-01'], ['dig', 'open'], ['notes', '2026-12-28'], ['plan', 'idea']]) {
      press(`[data-hub-monitor-tab="${name}"]`);
      expect([here(), all('[role="tab"][aria-selected="true"]').map((el) => el.dataset.hubMonitorTab), q('[role="tabpanel"]').getAttribute('aria-labelledby')]).toEqual([[slide], [name], q(`[data-hub-monitor-tab="${name}"]`).id]);
    }
  });
  it('the arrows and the names move it, the first has nothing before it and the last nothing after it, and its place is read aloud', () => {
    show('quiet');
    const arrow = (which) => q(`[data-hub-monitor-arrow="${which}"]`);
    const aloud = () => textOf('[role="tabpanel"] [aria-live="polite"]');
    expect([arrow('back').getAttribute('aria-label'), arrow('back').getAttribute('aria-disabled'), arrow('on').getAttribute('aria-label'), arrow('on').getAttribute('aria-disabled'), aloud()]).toEqual(['Previous slide', 'true', 'Next slide', null, 'The idea, 1 of 5']);
    press(arrow('back'));
    expect(here()).toEqual(['idea']);
    press(arrow('on'));
    expect([here(), aloud(), all('[data-hub-monitor-name]').map((el) => el.getAttribute('aria-current'))]).toEqual([['check'], 'Last check, 2 of 5', [null, 'true', null, null, null]]);
    press(arrow('back'));
    expect(here()).toEqual(['idea']);
    go('built');
    expect([here(), arrow('on').getAttribute('aria-disabled')]).toEqual([['built'], 'true']);
    press(arrow('on'));
    expect(here()).toEqual(['built']);
  });
  it('on a phone the open slide has its name and the others a dot that a screen reader can name', () => {
    for (const width of [362, 292]) {
      show('quiet', { width });
      expect(all('[data-hub-monitor-name]').map((el) => [el.textContent, el.getAttribute('aria-label')])).toEqual([['The idea', null], ['', 'Last check'], ['', 'What proves it wrong'], ['', 'Price'], ['', 'What built up']]);
      go('wrong');
      expect(all('[data-hub-monitor-name]').map((el) => [el.textContent, el.getAttribute('aria-label')])).toEqual([['', 'The idea'], ['', 'Last check'], ['What proves it wrong', null], ['', 'Price'], ['', 'What built up']]);
    }
  });
  it('left and right move the slides from anywhere in the row, its own button too; with another key held the browser keeps them', () => {
    show('quiet');
    key(q('[data-row]'), 'ArrowRight');
    expect(here()).toEqual(['check']);
    key(q('[data-hub-answer-press="truer"]'), 'ArrowRight');
    expect(here()).toEqual(['wrong']);
    key(q('[data-hub-monitor-arrow="on"]'), 'ArrowLeft');
    expect(here()).toEqual(['check']);
    for (const held of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey']) key(q('[data-row]'), 'ArrowRight', { [held]: true });
    for (const other of ['ArrowUp', 'ArrowDown', 'Enter', 'a']) key(q('[data-row]'), other);
    expect(here()).toEqual(['check']);
    // At the first one there is nothing further left.
    key(q('[data-row]'), 'ArrowLeft'); key(q('[data-row]'), 'ArrowLeft');
    expect(here()).toEqual(['idea']);
  });
  it('on the four tabs the arrow keys belong to the tabs, and no slide of the open one moves', () => {
    show('quiet');
    key(q('[data-hub-monitor-tab="plan"]'), 'ArrowRight');
    expect(q('[role="tab"][aria-selected="true"]').textContent).toBe('Calendar');
    key(q('[data-hub-monitor-tab="calendar"]'), 'ArrowLeft');
    expect([q('[role="tab"][aria-selected="true"]').textContent, here()]).toEqual(['Plan', ['idea']]);
  });
  it('the focus is never left on a slide that went out of reach', () => {
    show('quiet');
    const door = button('open', 'idea');
    act(() => door.focus());
    key(door, 'ArrowRight');
    expect([here(), document.activeElement === q('[data-hub-monitor-track]')]).toEqual([['check'], true]);
    // There it can be seen: the hub's own ring, drawn inside the track.
    expect([q('[data-hub-monitor-track]').hasAttribute('data-hub-inset-focus'), q('[data-hub-monitor-track]').style.outline]).toEqual([true, '']);
    // From the row's own button it stays there.
    act(() => q('[data-row]').focus());
    key(q('[data-row]'), 'ArrowRight');
    expect(document.activeElement).toBe(q('[data-row]'));
  });
  it('an ended plan has no price: four slides, and a player who stood on that one is on the first', () => {
    show('quiet');
    go('price');
    row.again(W.ended_player);
    expect([all('[data-hub-monitor-slide]').length, here()]).toEqual([4, ['idea']]);
  });
});

describe('a swipe and a drag', () => {
  /** jsdom has no layout: the track gets a width, and a place that can be set. */
  const measured = (width = 700) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function widthOf() { return this.dataset?.hubMonitorTrack === '' ? width : 0; });
  };
  const track = () => q('[data-hub-monitor-track]');
  const pointer = (type, x, more = {}) => act(() => { const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0, ...more }); Object.defineProperty(event, 'pointerType', { value: more.pointerType ?? 'mouse' }); Object.defineProperty(event, 'pointerId', { value: 1 }); track().dispatchEvent(event); });
  const scrolled = (left) => act(() => { track().scrollLeft = left; track().dispatchEvent(new Event('scroll', { bubbles: false })); });

  it('a swipe: the slide nearest to where it was left is the one a player can reach', () => {
    measured();
    show('quiet');
    scrolled(300);
    expect(here()).toEqual(['idea']);
    scrolled(420);
    expect(here()).toEqual(['check']);
    scrolled(4 * 700 + 40);
    expect(here()).toEqual(['built']);
  });
  it('while it moves to a slide that was asked for, the ones it passes are not opened', () => {
    measured();
    show('quiet');
    go('price');
    scrolled(720);
    expect(here()).toEqual(['price']);
    scrolled(3 * 700);
    // It has arrived: from here on a swipe counts again.
    scrolled(2 * 700);
    expect(here()).toEqual(['wrong']);
  });
  it('a mouse drag takes the slide along, goes on by one past a small part of it, and left goes back', () => {
    measured();
    show('quiet');
    pointer('pointerdown', 500); pointer('pointermove', 497);
    expect(track().scrollLeft).toBe(0);
    pointer('pointermove', 380);
    expect(track().scrollLeft).toBe(120);
    pointer('pointerup', 380);
    expect(here()).toEqual(['check']);
    pointer('pointerdown', 300); pointer('pointermove', 420); pointer('pointerup', 420);
    expect(here()).toEqual(['idea']);
    // A short one goes back to where it began.
    pointer('pointerdown', 300); pointer('pointermove', 280); pointer('pointerup', 280);
    expect([here(), track().scrollLeft]).toEqual([['idea'], 0]);
  });
  it('a drag never presses what is under it; the press after it does, and so does a key', () => {
    measured();
    show('quiet');
    go('check');
    const card = q('[data-hub-answer-press="worth"]');
    const mouse = (detail) => act(() => { card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail })); });
    pointer('pointerdown', 300); pointer('pointermove', 280); pointer('pointerup', 280);
    mouse(1);
    expect(card.getAttribute('aria-pressed')).toBe('false');
    mouse(1);
    expect(card.getAttribute('aria-pressed')).toBe('true');
    pointer('pointerdown', 300); pointer('pointermove', 280); pointer('pointerup', 280);
    act(() => { q('[data-hub-answer-press="truer"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 })); });
    expect(q('[data-hub-answer-press="truer"]').getAttribute('aria-pressed')).toBe('true');
  });
  it('a finger is the browser\'s own: no drag is begun for it, nor for another button of the mouse', () => {
    measured();
    show('quiet');
    pointer('pointerdown', 500, { pointerType: 'touch' }); pointer('pointermove', 300, { pointerType: 'touch' }); pointer('pointerup', 300, { pointerType: 'touch' });
    pointer('pointerdown', 500, { button: 2 }); pointer('pointermove', 300); pointer('pointerup', 300);
    expect([track().scrollLeft, here()]).toEqual([0, ['idea']]);
  });
});

// ── the agent and its words ─────────────────────────────────────────────────

describe('the words around the agent', () => {
  const words = () => all('[data-hub-monitor-word]').map((el) => el.textContent);
  const lit = () => all('[data-hub-monitor-word]').filter((el) => el.dataset.hubMonitorLit === '').map((el) => el.dataset.hubMonitorWord);
  const caption = () => all('[data-hub-monitor-caption] > span').filter((el) => el.getAttribute('aria-hidden') !== 'true').map((el) => el.textContent);

  it('each has a stored fact behind it, and one of them is said', () => {
    show('quiet');
    expect(words()).toEqual(['Still open', 'Quanta Services\' report', 'The plan\'s test', 'Eaton', '6 headlines', 'Waiting']);
    expect([lit(), caption()]).toEqual([['open'], ['No source yet shows this part of the idea: "Data centers are running short of power."']]);
    show('before_off');
    expect(words()).toEqual(['Still open', 'The plan\'s test', 'Found']);
  });
  it('a press says it and goes to where it belongs: the slide, and the answer on it', () => {
    show('quiet');
    press('[data-hub-monitor-word="scan"]');
    expect([lit(), here(), q('[data-hub-answer-press="worth"]').getAttribute('aria-pressed')]).toEqual([['scan'], ['check'], 'true']);
    // Every label goes with the archetype's word here too.
    expect(caption()[0]).toContain(W.quiet.panel.scan.labels.join(''));
    press('[data-hub-monitor-word="headlines"]');
    expect([caption(), here(), q('[data-hub-answer-press="wrong"]').getAttribute('aria-pressed')]).toEqual([['All read for the last check.'], ['check'], 'true']);
    press('[data-hub-monitor-word="test"]');
    expect(here()).toEqual(['wrong']);
  });
  it('a company around it has its report on a day that is only expected, or on its day', () => {
    show('quiet');
    press('[data-hub-monitor-word="around"]');
    expect([lit(), caption()]).toEqual([['around'], ['Its report is expected Fri Jan 29.']]);
    show('due');
    press('[data-hub-monitor-word="around"]');
    expect([lit(), caption()]).toEqual([['around'], ['It reports Fri Jan 29.']]);
  });
  it('the word for what is still open leads to the tab that shows it, and the player\'s place in this one is kept', () => {
    show('quiet');
    go('price');
    press('[data-hub-monitor-word="open"]');
    expect([lit(), caption(), here()]).toEqual([['open'], ['No source yet shows this part of the idea: "Data centers are running short of power."'], ['open']]);
    press('[data-hub-monitor-tab="plan"]');
    expect(here()).toEqual(['price']);
  });
  it('the agent has its own name where a sentence names it, and the hub\'s words for it without one', () => {
    show('strained');
    expect(said('check')).toContain('While strained, Atlas looks again every market day.');
    show('strained', { agent: null });
    expect(said('check')).toContain('While strained, your agent looks again every market day.');
  });
  it('with reduced motion nothing takes turns and nothing runs: no frame, no light, and the agent is still', () => {
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame');
    show('quiet');
    expect([frames.mock.calls.length, q('[data-hub-monitor-light]'), f.figure.reducedMotion, f.figure.rate]).toEqual([0, null, true, 'still']);
  });
  it('they are said one after another, once; the last one gives way to the first; and a press ends it', () => {
    f.reduced = false;
    let now = 0;
    const due = new Map();
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((run) => { due.set(due.size + 1 + now, run); return due.size + now; });
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) => { due.delete(id); });
    const frames = (ms) => act(() => { for (let gone = 0; gone < ms; gone += 80) { now += 80; const run = [...due.values()]; due.clear(); run.forEach((one) => one(now)); } });
    show('quiet');
    expect([lit(), q('[data-hub-monitor-caption]').getAttribute('aria-live')]).toEqual([['open'], 'off']);
    frames(3560);
    expect(lit()).toEqual(['report']);
    frames(3400);
    expect(lit()).toEqual(['test']);
    expect([q('[data-hub-monitor-light]') !== null, f.figure.rate]).toEqual([true, 'half']);
    press('[data-hub-monitor-word="report"]');
    frames(8000);
    expect([lit(), q('[data-hub-monitor-caption]').getAttribute('aria-live')]).toEqual([['report'], 'polite']);
    show('quiet');
    frames(6 * 3400 + 200);
    expect(lit()).toEqual(['open']);
    expect(due.size).toBe(0);
  });
});

// ── the idea ────────────────────────────────────────────────────────────────

describe('the idea\'s slide', () => {
  const SELLS = 'Data centers need new power lines, and Quanta is hired to build them.';
  const badges = () => all('[data-hub-monitor-badge]').map((el) => [el.dataset.hubMonitorBadge, el.textContent]);
  const company = () => q('[data-hub-monitor-company]');
  /** What the slide's top says: the line above the heading, and the heading. */
  const top = () => [textOf('[data-hub-monitor-above]'), slide('idea').querySelector('[data-hub-monitor-title]').textContent];
  /** What can be pressed in the picture, and which of it is said. */
  const pressed = () => Object.fromEntries([...slide('idea').querySelectorAll('[aria-pressed]')].map((el) => [el.dataset.hubMonitorBadge ?? 'company', el.getAttribute('aria-pressed')]));
  it('the half from "If" on as its heading with the player\'s words above it, the level in words, a badge for each part, and the open one is said first', () => {
    show('quiet');
    expect([top(), textOf('[data-hub-monitor-level]'), badges(), said('idea')]).toEqual([
      ['You said "Data centers are running short of power."', 'If you are right, Quanta Services does more business.'], 'Research Thin', [['premise', 'Still open'], ['link', 'Has a source']], 'No source yet shows this part of the idea: "Data centers are running short of power."',
    ]);
    // The line above is read before the heading, and is no part of it.
    expect(q('[data-hub-monitor-above]').compareDocumentPosition(slide('idea').querySelector('[data-hub-monitor-title]'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    press('[data-hub-monitor-badge="link"]');
    expect([said('idea'), pressed()]).toEqual(['How it reaches Quanta Services. Supported by a source.', { company: 'false', premise: 'false', link: 'true' }]);
    press('[data-hub-monitor-slide="idea"] [data-hub-monitor-act="open"]');
    expect([row.did.opened, textOf('[data-hub-monitor-slide="idea"] [data-hub-monitor-act="open"]')]).toEqual([1, 'Open the Quanta Services plan']);
  });
  it('the company says what it sells when it is pressed, by its name or by its building; nothing says so before', () => {
    show('quiet');
    expect([company().tagName, company().textContent, said('idea').includes(SELLS), pressed()]).toEqual(['BUTTON', 'Quanta Services', false, { company: 'false', premise: 'true', link: 'false' }]);
    press('[data-hub-monitor-company]');
    expect([said('idea'), pressed()]).toEqual([SELLS, { company: 'true', premise: 'false', link: 'false' }]);
    press('[data-hub-monitor-badge="premise"]');
    expect([said('idea').includes(SELLS), pressed()]).toEqual([false, { company: 'false', premise: 'true', link: 'false' }]);
    press('[data-hub-monitor-building]');
    expect([said('idea'), pressed().company]).toEqual([SELLS, 'true']);
    // Everything the box can say keeps its room there, so nothing moves at a press.
    expect([...slide('idea').querySelectorAll('[data-hub-monitor-reading] p[aria-hidden]')].map((el) => el.textContent)).toEqual(['No source yet shows this part of the idea: "Data centers are running short of power."', 'How it reaches Quanta Services. Supported by a source.', SELLS]);
  });
  it('an older plan has no line on what the company sells and shows none: the name is a name, and no press says it', () => {
    show('older');
    expect([top(), company().tagName, company().textContent, q('[data-hub-monitor-building]')]).toEqual([['Your direction: "Data centers are running short of power."', 'If demand goes up, Quanta Services does more business.'], 'SPAN', 'Quanta Services', null]);
    for (const id of ['link', 'premise']) { press(`[data-hub-monitor-badge="${id}"]`); expect(slide('idea').textContent, id).not.toContain(SELLS); }
    expect(said('idea')).toBe('No source yet shows this part of the idea: "Data centers are running short of power."');
  });
  it('only the parts the plan has: one badge for a plan from a direction, none for a plan from a company, and no count for either', () => {
    show('parts_one');
    // An offered direction has one sentence, and quotes nothing.
    expect(top()).toEqual([null, 'If more power lines get built and repaired, Quanta Services sells more.']);
    expect([badges(), textOf('[data-hub-answer-under]') === null || !/ of /.test(textOf('[data-hub-answer="truer"] [data-hub-answer-under]') ?? '')]).toEqual([[['link', 'Has a source']], true]);
    show('parts_none');
    expect([top(), pressed()]).toEqual([[null, 'Will the backlog keep growing?'], {}]);
    expect([badges(), said('idea'), textOf('[data-hub-monitor-company]'), q('[data-hub-answer="truer"] [data-hub-answer-under]')]).toEqual([[], 'The plan\'s own test: Quanta\'s backlog of signed work shrinks in its next report.', 'Quanta Services', null]);
  });
  it('a plan with no part has its open question in the second answer: one open ring, and the question when it is pressed', () => {
    const rings = () => [...slide('check').querySelectorAll('[data-hub-answer="truer"] [data-hub-answer-picture] circle')].map((el) => el.getAttribute('stroke-dasharray'));
    show('parts_none');
    expect([rings(), textOf('[data-hub-answer="truer"] [data-hub-answer-says]')]).toEqual([['5 5'], 'No change']);
    press('[data-hub-answer-press="truer"]');
    expect(said('check')).toBe('The open question: Will the backlog keep growing?');
    // Parts that could not be read have no ring and no question.
    show('quiet', { monitor: { panel: { ...W.quiet.panel, parts: null } } });
    press('[data-hub-answer-press="truer"]');
    expect([rings(), said('check')]).toEqual([[], '']);
  });
  it('with no line at all there is no box: the button to the plan stands alone', () => {
    show('parts_none', { monitor: { panel: { ...W.parts_none.panel, test: null } } });
    expect([slide('idea').querySelector('[data-hub-monitor-reading]'), slide('idea').querySelector('[data-hub-monitor-act="open"]').textContent]).toEqual([null, 'Open the Quanta Services plan']);
    press('[data-hub-monitor-act="open"]');
    expect(row.did.opened).toBe(1);
  });
  it('a badge says the state of a part, and is described by the part\'s name', () => {
    for (const width of [932, 362]) {
      show('quiet', { width });
      expect(all('[data-hub-monitor-badge]').map((el) => document.getElementById(el.getAttribute('aria-describedby')).textContent)).toEqual(['What has to be true', 'How it reaches Quanta Services']);
    }
  });
  it('on a phone a badge has its mark, and its words for a screen reader, and is as wide as its mark wherever it stands', () => {
    show('quiet', { width: 362 });
    expect(all('[data-hub-monitor-badge]').map((el) => [el.textContent, el.getAttribute('aria-label')])).toEqual([['', 'Still open'], ['', 'Has a source']]);
    expect(all('[data-hub-monitor-badge]').map((el) => el.style.width)).toEqual(['max-content', 'max-content']);
  });
});

// ── the last check ──────────────────────────────────────────────────────────

describe('the three answers', () => {
  it('each is one button with its question and its word, and says its own line when it is pressed', () => {
    show('quiet');
    const nameOf = (id) => q(`[data-hub-answer-press="${id}"]`).getAttribute('aria-labelledby').split(' ').map((part) => document.getElementById(part).textContent).join(' ');
    expect(['wrong', 'truer', 'worth'].map(nameOf)).toEqual(['Is anything going wrong? No', 'Is the idea more true or less true? No change', 'Is there something worth a new plan? WaitingLook only']);
    expect(said('check')).toBe('Nothing in the news touches what could go wrong. Nothing new on PWR since you followed it.');
    press('[data-hub-answer-press="truer"]');
    expect(said('check')).toBe('One part has a source. The other is still open.');
    press('[data-hub-answer-press="worth"]');
    expect(said('check')).toBe(W.quiet.panel.scan.line);
  });
  it('the three words have one size, as drawn; one that is longer than any the drawing has is smaller', () => {
    const sizes = () => all('[data-hub-answer-says]').map((el) => [el.textContent, el.style.fontSize]);
    show('strained');
    expect(sizes()).toEqual([['Closer to it', '19px'], ['No change', '19px'], ['Waiting', '19px']]);
    show('strained', { width: 362 });
    expect(sizes().map(([, size]) => size)).toEqual(['15.5px', '15.5px', '15.5px']);
    show('gap');
    expect(sizes()[0]).toEqual(['Not known this time', '16px']);
  });
  it('the health\'s words under the first, the parts\' count under the second, and nothing under the third', () => {
    show('strained');
    expect(all('[data-hub-answer]').map((card) => card.querySelector('[data-hub-answer-under]')?.textContent ?? null)).toEqual(['Plan health Strained · was Not checked yet', '1 of 2 parts', null]);
  });
  it('on a phone the three pictures give way down to 44 px and no further, in the room that is kept for them as well; on a wide row to nothing', () => {
    const tracks = () => [slide('check').querySelector('[data-hub-answers]').lastElementChild, slide('check').querySelector('[data-hub-monitor-holds]')?.children[1].firstElementChild].filter(Boolean).map((el) => el.style.gridTemplateRows);
    for (const width of [292, 332, 362]) { show('strained', { width }); expect(tracks(), `${width}`).toEqual(['minmax(44px, 1fr) repeat(3, auto)', 'minmax(44px, 1fr) repeat(3, auto)']); }
    show('strained');
    expect(new Set(tracks())).toEqual(new Set(['minmax(0px, 1fr) repeat(3, auto)']));
  });
  it('on a phone the cards\' words stand once more, unseen, to keep their room: the same words, and nothing that can be found or pressed', () => {
    for (const name of ['quiet', 'diversifier', 'before_on', 'ended_test', 'contrarian']) {
      show(name, { width: 362 });
      const copy = slide('check').querySelector('[data-hub-monitor-holds]');
      expect([copy.getAttribute('aria-hidden'), copy.style.visibility, copy.querySelectorAll('button, a, [id], [tabindex], [data-hub-answer], [data-hub-answer-says], [data-hub-answer-under], [data-hub-monitor-label]').length]).toEqual(['true', 'hidden', 0]);
      const words = all('[data-hub-answer]').map((card) => card.textContent.replace(M.replay.openShort, ''));
      expect([...copy.children[1].firstElementChild.children].map((card) => card.textContent)).toEqual(words);
    }
  });
  it('before the first check: the heading, the day in the first two, what each answer reads, and the archetype\'s word already there', () => {
    show('before_on');
    expect([slide('check').querySelector('[data-hub-monitor-title]').textContent, all('[data-hub-answer-says]').map((el) => el.textContent), said('check')]).toEqual(['The first check answers three questions.', ['Wed Dec 30', 'Wed Dec 30', 'Found'], M.answers.willRead]);
    press('[data-hub-answer-press="worth"]');
    expect(said('check')).toBe(`Trend Follower looks for its pattern on the chart. ${W.before_on.panel.scan.line}`);
    expect(q('[data-hub-monitor-useful]')).toBe(null);
  });
  it('before the first check with checks off no day is known: the first two say that nothing was checked yet, and the first says it once', () => {
    show('before_off');
    expect(all('[data-hub-answer]').map((card) => [card.querySelector('[data-hub-answer-says]').textContent, card.querySelector('[data-hub-answer-under]')?.textContent ?? null])).toEqual([['Not checked yet', null], ['Not checked yet', '1 of 2 parts'], ['Found', null]]);
    show('before_on');
    expect(q('[data-hub-answer="wrong"] [data-hub-answer-under]').textContent).toBe('Plan health Not checked yet');
  });
  it('an ended plan has two answers and two buttons of its own: its page, and the box for a new idea', () => {
    show('ended_test');
    expect([all('[data-hub-answer]').map((el) => el.dataset.hubAnswer), acts(), textOf('[data-hub-answer="wrong"] [data-hub-answer-says]')]).toEqual([['wrong', 'truer'], ['why', 'newIdea'], 'Yes, the plan has ended']);
    press(button('why')); press(button('newIdea'));
    expect([row.did.opened, row.did.ideas, row.did.answered]).toEqual([1, 1, []]);
  });
});

describe('the four answers of the player', () => {
  it('Keep following and Check again send what they are; the filled one is the server\'s first', () => {
    show('quiet');
    expect(acts()).toEqual(['keep', 'again', 'stop']);
    press(button('keep')); press(button('again'));
    expect(row.did.answered).toEqual([{ op: 'keep' }, { op: 'again' }]);
    show('before_off');
    expect(acts()).toEqual(['stop']);
  });
  it('Stop following asks first, and the focus goes to the safe answer; choosing that one sends nothing', async () => {
    show('quiet');
    press(button('stop'));
    expect([said('check'), acts(), row.did.answered, document.activeElement.dataset.hubMonitorAct]).toEqual([PLANS.page.stopAsks, ['stays', 'stops'], [], 'stays']);
    press(button('stays'));
    expect([acts(), row.did.answered, document.activeElement.dataset.hubMonitorAct]).toEqual([['keep', 'again', 'stop'], [], 'stop']);
    press(button('stop')); press(button('stops'));
    await settle();
    expect(row.did.answered).toEqual([{ op: 'stop' }]);
  });
  it('a stop that was refused goes back to the buttons, with the line that says why', async () => {
    row.did.lets = false;
    show('quiet');
    press(button('stop')); press(button('stops'));
    row.again(W.quiet, { monitor: { error: { network: false, message: 'This plan changed. Look again.' } } });
    await settle();
    expect([said('check'), acts().includes('stop'), document.activeElement.dataset.hubMonitorAct]).toEqual(['This plan changed. Look again.', true, 'stop']);
  });
  it('a question is dropped when the player asks for another answer', () => {
    show('quiet');
    press(button('stop')); press('[data-hub-answer-press="truer"]');
    expect([said('check'), acts().includes('stops')]).toEqual(['One part has a source. The other is still open.', false]);
  });
  it.each([
    ['kept', 'You kept following. Next check Thu Jan 7.'], ['kept_no_next', 'You kept following.'], ['asked', 'Asked. Atlas looks again at the next check.'],
  ])('%s: its line stands where the buttons were and takes the focus, and a press on an answer brings them back', (name, line) => {
    const { panel, done } = A[name];
    show('quiet', { monitor: { panel, done } });
    expect([said('check'), acts(), document.activeElement === slide('check').querySelector('[data-hub-monitor-said]')]).toEqual([line, [], true]);
    press('[data-hub-answer-press="truer"]');
    expect(acts().length).toBeGreaterThan(0);
  });
  it.each([
    ['asked_already', 'Already asked. It runs at the next check.', ['keep', 'again', 'stop']], ['asked_too_soon', 'You can ask again from Tue Jan 5.', ['keep', 'again', 'stop']],
    ['asked_off', 'Checks are switched off right now. Nothing was asked.', ['keep', 'stop']],
  ])('%s: nothing was asked, so its line takes the focus and the player can still answer', (name, line, buttons) => {
    const { panel, done } = A[name];
    show('quiet', { monitor: { panel, done } });
    expect([said('check'), acts(), document.activeElement === slide('check').querySelector('[data-hub-monitor-said]')]).toEqual([line, buttons, true]);
  });
  it('stopped: the line, and the ended plan\'s own two buttons', () => {
    const { panel, done } = A.stopped;
    show('quiet', { monitor: { panel, done } });
    expect([said('check'), acts()]).toEqual(['You stopped following Quanta Services.', ['why', 'newIdea']]);
  });
  it('a refusal: the server\'s line, main\'s own for a line that was cut, and the draft for an update that is gone', () => {
    show('quiet', { monitor: { error: { network: false, message: 'Checks are off.' } } });
    expect([said('check'), acts().includes('keep')]).toEqual(['Checks are off.', true]);
    show('quiet', { monitor: { error: { network: true, message: null } } });
    expect(said('check')).toBe(PLANS.notice.dropped);
    show('quiet', { monitor: { error: { network: false, message: null } } });
    expect(said('check')).toBe(M.notLoaded);
    show('quiet', { monitor: { gone: true } });
    expect(said('check')).toBe('This update is no longer here.');
  });
  it('while an answer is out every button waits: it keeps its place, says so, and sends nothing more', () => {
    show('quiet', { monitor: { busy: 'keep' } });
    for (const id of ['keep', 'again', 'useful']) press(button(id));
    expect([row.did.answered, button('keep').getAttribute('aria-disabled'), button('keep').disabled]).toEqual([[], 'true', false]);
  });
  it('"Was this useful?": beside the heading on a wide row and under the buttons on a phone; saved, and then the word that was given', () => {
    show('quiet');
    const useful = () => q('[data-hub-monitor-useful]');
    const isUnder = () => Boolean(slide('check').querySelector('[data-hub-monitor-reading]').compareDocumentPosition(useful()) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect([useful().textContent, isUnder()]).toEqual(['Was this useful?UsefulNot useful', false]);
    press(button('not_useful'));
    expect(row.did.answered).toEqual([{ op: 'mark', mark: 'not_useful' }]);
    show('quiet', { width: 362 });
    expect(isUnder()).toBe(true);
    const { panel, done } = A.marked;
    show('quiet', { monitor: { panel, done } });
    expect([useful().textContent, document.activeElement.textContent]).toEqual(['Saved.', 'Saved.']);
    show('quiet', { monitor: { panel } });
    expect(useful().textContent).toBe('Was this useful?Useful');
  });
});

// ── reading on ──────────────────────────────────────────────────────────────

describe('the player reads on', () => {
  const tab = (id) => q(`[data-hub-monitor-tab="${id}"]`);
  const onTab = () => document.activeElement.dataset.hubMonitorTab ?? null;
  /** The two ways to the Calendar and back, each from where a player's focus is for it. */
  const WAYS = [
    ['a press', (id) => { act(() => tab(id).focus()); press(tab(id)); }],
    ['the keys', (id) => { act(() => tab(id === 'plan' ? 'calendar' : 'plan').focus()); key(document.activeElement, id === 'plan' ? 'ArrowLeft' : 'ArrowRight'); }],
  ];
  const DONE = [['kept', 'keep', 'You kept following. Next check Thu Jan 7.'], ['asked_already', 'again', 'Already asked. It runs at the next check.'], ['marked', 'useful', 'Saved.']];
  it.each(WAYS.flatMap(([way, to]) => DONE.map(([name, id, line]) => [name, way, id, line, to])))('%s, then another tab and back by %s: the focus stays on the tab, and what the answer did is said no more', (name, _, id, line, to) => {
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(focusAsBrowsers);
    const { panel, done } = A[name];
    show('quiet');
    go('check');
    act(() => button(id).focus());
    row.again(W.quiet, { monitor: { panel, done } });
    expect([slide('check').contains(document.activeElement), document.activeElement.textContent]).toEqual([true, line]);
    to('calendar');
    expect([onTab(), here()]).toEqual(['calendar', ['2027-01']]);
    to('plan');
    expect([onTab(), here(), acts(), slide('check').textContent.includes(line), row.did.heard]).toEqual(['plan', ['check'], ['keep', 'again', 'stop'], false, 1]);
  });
  /** What an answer can bring that is said on the check's slide: what it did, or why nothing was done. */
  const CAME = [
    ...DONE.map(([name, , line]) => [name, { panel: A[name].panel, done: A[name].done }, line]),
    ['a refusal', { error: { network: false, message: 'Checks are off.' } }, 'Checks are off.'],
    ['an update that is gone', { gone: true }, 'This update is no longer here.'],
  ];
  it.each(CAME)('%s: a line that was seen goes with the next tab, by way of another slide too', (_, came, line) => {
    show('quiet');
    go('check');
    row.again(W.quiet, { monitor: came });
    go('wrong');
    expect(row.did.heard).toBe(0);
    press(tab('calendar'));
    press(tab('plan'));
    go('check');
    expect([slide('check').textContent.includes(line), row.did.heard]).toEqual([false, 1]);
  });
  // An answer can take seconds, and the player need not wait for it on its slide.
  describe('an answer that comes while they are somewhere else in the row', () => {
    const [DOOR, BACK] = ['[data-hub-replay-door]', '[data-hub-replay-back]'];
    const replay = { status: 'ready', replay: W.quiet.replay };
    const AWAY = [
      ['on another tab', () => press(tab('calendar')), () => press(tab('plan'))],
      ['on another slide', () => go('wrong'), () => go('check')],
      ['on another slide, and on another tab after it', () => go('wrong'), () => { press(tab('calendar')); press(tab('plan')); go('check'); }],
      ['in the replay', () => press(DOOR), () => press(BACK)],
      ['in the replay, and on another tab after it', () => press(DOOR), () => { press(tab('calendar')); press(tab('plan')); press(BACK); }],
    ];
    it.each(AWAY.flatMap(([where, leave, back]) => CAME.map(([what, came, line]) => [what, where, leave, came, back, line])))('%s, %s: its line is there as they come back, and gone once they have read on', (_what, _where, leave, came, back, line) => {
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(focusAsBrowsers);
      show('quiet', { monitor: { replay } });
      go('check');
      leave();
      row.again(W.quiet, { monitor: { replay, ...came } });
      back();
      expect([here(), slide('check').textContent.includes(line)]).toEqual([['check'], true]);
      press(tab('calendar'));
      press(tab('plan'));
      expect([here(), slide('check').textContent.includes(line)]).toEqual([['check'], false]);
    });
    it.each(DONE.flatMap(([name, id, line]) => WAYS.map(([way, to]) => [name, way, id, line, to])))('%s, back by %s: the focus stays on the tab, the line that waited does not take it', (name, _way, id, line, to) => {
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(focusAsBrowsers);
      show('quiet');
      go('check');
      act(() => button(id).focus());
      to('calendar');
      row.again(W.quiet, { monitor: { panel: A[name].panel, done: A[name].done } });
      to('plan');
      expect([onTab(), slide('check').textContent.includes(line)]).toEqual(['plan', true]);
    });
    it('a word beside the agent that leads to one of the answers finds it waiting there; pressed again, the word says its own', () => {
      const pressed = () => q('[data-hub-answer-press][aria-pressed="true"]').dataset.hubAnswerPress;
      show('quiet');
      go('check');
      go('wrong');
      row.again(W.quiet, { monitor: { gone: true } });
      press('[data-hub-monitor-word="scan"]');
      expect([here(), pressed(), said('check'), row.did.heard]).toEqual([['check'], 'worth', 'This update is no longer here.', 0]);
      press('[data-hub-monitor-word="scan"]');
      expect([pressed(), said('check') === 'This update is no longer here.', row.did.heard]).toEqual(['worth', false, 1]);
    });
    it('the same refusal a second time waits as the first did', () => {
      show('quiet', { monitor: { replay, gone: true } });
      go('check');
      go('wrong');
      go('check');
      // Pressed again, and the replay opened before the answer is there.
      row.again(W.quiet, { monitor: { replay, busy: 'keep' } });
      press(DOOR);
      row.again(W.quiet, { monitor: { replay, gone: true } });
      press(tab('calendar'));
      press(tab('plan'));
      press(BACK);
      expect(said('check')).toBe('This update is no longer here.');
    });
  });
  it('an answer that comes while the focus is elsewhere in the row says its line and does not take the focus', () => {
    for (const [name, , line] of DONE) {
      const { panel, done } = A[name];
      show('quiet');
      go('check');
      act(() => q('[data-row]').focus());
      row.again(W.quiet, { monitor: { panel, done } });
      expect([slide('check').textContent.includes(line), document.activeElement === q('[data-row]')], name).toEqual([true, true]);
    }
  });
  it('the line that says why nothing was done goes too: with a press on one of the answers, and with a word of the agent that leads to one', () => {
    for (const [answer, reads] of [['truer', () => press('[data-hub-answer-press="truer"]')], ['worth', () => press('[data-hub-monitor-word="scan"]')]]) {
      row.reset();
      show('quiet', { monitor: { gone: true } });
      go('check');
      expect(said('check')).toBe('This update is no longer here.');
      reads();
      expect([said('check') === 'This update is no longer here.', q('[data-hub-answer-press][aria-pressed="true"]').dataset.hubAnswerPress, row.did.heard]).toEqual([false, answer, 1]);
    }
  });
  it('a word that leads to another slide of the same tab takes nothing away', () => {
    show('quiet', { monitor: { gone: true } });
    press('[data-hub-monitor-word="test"]');
    expect([here(), said('check'), row.did.heard]).toEqual([['wrong'], 'This update is no longer here.', 0]);
  });
});

// ── the other three slides ──────────────────────────────────────────────────

describe('what proves it wrong', () => {
  it('the days until the next report, and the plan\'s own test under them', () => {
    show('quiet');
    expect([textOf('[data-hub-monitor-count]'), said('wrong')]).toEqual(['50 daysuntil its next report', `The plan's own test: ${W.quiet.panel.test.line} No set day. Each check looks for it.`]);
    expect(slide('wrong').textContent).toContain('Quanta Services reportsexpected Feb 19');
  });
  it('a test with a day of its own counts to that; a report is never said to answer it', () => {
    show('test_date');
    expect([textOf('[data-hub-monitor-count]'), slide('wrong').textContent.includes('Answer by Fri Jan 29')]).toEqual(['29 daysuntil the answer', true]);
    show('quiet');
    expect(slide('wrong').textContent).not.toMatch(/answer/i);
  });
  it('no report date: that dates further ahead are not read yet while only the research looked, and that there is none once the nightly read ran', () => {
    show('no_report_known');
    expect([q('[data-hub-monitor-count]'), said('wrong').endsWith(M.wrong.notReadAhead)]).toEqual([null, true]);
    show('no_report_date');
    expect(said('wrong').endsWith('No report date yet for Quanta Services.')).toBe(true);
  });
});

describe('the price', () => {
  it('both lines by name, the newest day under them, a check\'s day on its own mark', () => {
    show('weeks');
    const { stock, fund } = W.weeks.panel.price;
    expect(said('price')).toBe(`Quanta Services ${stock.text}% · sector fund ${fund.symbol} ${fund.text}% · through Thu Jan 28Price never changes how sure the research is.`);
    press('[data-hub-monitor-slide="price"] [data-hub-monitor-mark="2026-12-30"]');
    expect(said('price')).toMatch(/through Wed Dec 30.*First check\./);
    press('[data-hub-monitor-slide="price"] [data-hub-monitor-mark="2027-01-25"]');
    expect(said('price')).toMatch(/through Mon Jan 25.*Checked\./);
  });
  it('a new day comes while the slide is open: the line goes on with it, also after a press on the newest day or a mouse that left the chart there, and an earlier day stays', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ left: 0, top: 0, width: 882, height: 246 }));
    const { panel } = W.weeks;
    const before = { ...W.weeks, panel: { ...panel, price: { ...panel.price, series: panel.price.series.slice(0, -1) } } };
    const sent = (type, x) => act(() => { const event = new MouseEvent(type, { bubbles: true, clientX: x, buttons: 0 }); if (type === 'pointermove') Object.defineProperty(event, 'pointerType', { value: 'mouse' }); q('[data-hub-monitor-price]').dispatchEvent(event); });
    const day = () => said('price').match(/through (\w+ \w+ \d+)/)[1];
    for (const [does, then, after] of [[() => {}, 'Wed Jan 27', 'Thu Jan 28'], [() => sent('click', 762), 'Wed Jan 27', 'Thu Jan 28'], [() => sent('pointermove', 762), 'Wed Jan 27', 'Thu Jan 28'], [() => sent('click', 52), 'Tue Dec 22', 'Tue Dec 22']]) {
      row.show(before);
      does();
      expect(day()).toBe(then);
      row.again(W.weeks);
      expect(day()).toBe(after);
    }
  });
  it('marks of checks a few days apart lie over each other: a press means the one it is nearest to, whichever of them takes it, and one by keys its own', () => {
    // As it stands on a phone: half as high again as it is drawn.
    const [chart, other] = [{ left: 10, top: 20, width: 292, height: 336 }, { left: 0, top: 0, width: 44, height: 44 }];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function boxOf() { return this.matches('[data-hub-monitor-price]') ? chart : other; });
    const marks = () => all('[data-hub-monitor-slide="price"] [data-hub-monitor-mark]');
    const on = () => marks().filter((el) => el.getAttribute('aria-pressed') === 'true').map((el) => el.dataset.hubMonitorMark);
    /** The middle of a mark on the chart, in px of the screen; and how far a place is from it. */
    const middleOf = (mark) => [(Number.parseFloat(mark.style.left) / 100) * chart.width, (Number.parseFloat(mark.style.top) / 100) * chart.height];
    const farOf = (mark, [x, y]) => Math.hypot(middleOf(mark)[0] - x, middleOf(mark)[1] - y);
    /** The press lands on the mark `taker`, at that place of the chart. */
    const tapOn = (taker, [x, y]) => act(() => { taker.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: chart.left + x, clientY: chart.top + y })); });
    for (const [name, many] of [['notes_older', 14], ['weeks', 6]]) {
      show(name, { width: 292 });
      expect(marks()).toHaveLength(many);
      for (const mark of marks()) for (const taker of [mark, marks().at(-1)]) {
        tapOn(taker, middleOf(mark));
        expect(on()).toEqual([mark.dataset.hubMonitorMark]);
        // And all round it, as far as it takes a press: never a mark that is farther from the finger than another.
        for (const [right, under] of [[21, 0], [-21, 0], [0, 21], [0, -21], [15, 15], [-15, 15], [15, -15], [-15, -15], [8, 0], [-8, 0]]) {
          const place = [middleOf(mark)[0] + right, middleOf(mark)[1] + under];
          tapOn(taker, place);
          expect(farOf(marks().find((el) => el.dataset.hubMonitorMark === on()[0]), place), `${name} ${mark.dataset.hubMonitorMark} ${right} ${under}`).toBeCloseTo(Math.min(...marks().map((one) => farOf(one, place))), 1);
        }
      }
      press(marks()[3]);
      expect(on()).toEqual([marks()[3].dataset.hubMonitorMark]);
    }
  });
  it('where the line is too long for its row, no row begins with the dot: it stays with the words before it', () => {
    show('weeks', { width: 332 });
    const raw = slide('price').querySelector('[data-hub-monitor-said]').textContent;
    expect([raw.split('\u00a0· ').length, raw.includes(' · ')]).toEqual([3, false]);
  });
  it('a mouse over it says that day without reading each one aloud, and a press stays on it', () => {
    show('weeks');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ left: 0, top: 0, width: 882, height: 246 }));
    const moved = (x) => { const event = new MouseEvent('pointermove', { bubbles: true, clientX: x, buttons: 0 }); Object.defineProperty(event, 'pointerType', { value: 'mouse' }); q('[data-hub-monitor-price]').dispatchEvent(event); };
    const pressed = (x) => q('[data-hub-monitor-price]').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x }));
    act(() => { moved(52); });
    expect([said('price').includes('through Tue Dec 22'), slide('price').querySelector('[data-hub-monitor-said]').getAttribute('aria-live')]).toEqual([true, 'off']);
    act(() => { pressed(762); });
    expect([said('price').includes('through Thu Jan 28'), slide('price').querySelector('[data-hub-monitor-said]').getAttribute('aria-live')]).toEqual([true, 'polite']);
    // Both before anything is drawn anew: the press stays, also on the day that stood there already.
    act(() => { moved(52); pressed(762); });
    expect([said('price').includes('through Thu Jan 28'), slide('price').querySelector('[data-hub-monitor-said]').getAttribute('aria-live')]).toEqual([true, 'polite']);
  });
  it('no price: the one line that says why, by what was sent', () => {
    for (const [name, line] of [['before_off', 'Shown after the first market day closes.'], ['price_split_since', 'Not shown. Quanta Services or its sector fund split its shares since you followed.'], ['price_split_not_known', 'Not known this time'], ['price_no_price', 'No nightly prices for Quanta Services yet.'], ['not_read', 'Not known this time']]) {
      show(name);
      expect([said('price'), q('[data-hub-monitor-price]')], name).toEqual([line, null]);
    }
  });
});

describe('what built up', () => {
  it('the follow and each check on the level\'s line; the newest is said, and a press says another', () => {
    show('weeks');
    const marks = () => all('[data-hub-monitor-slide="built"] [data-hub-monitor-mark]').map((el) => el.dataset.hubMonitorMark);
    expect(marks()[0]).toBe('2026-12-22');
    expect(said('built').startsWith('Mon Jan 25: Checked.')).toBe(true);
    press('[data-hub-monitor-slide="built"] [data-hub-monitor-mark="2026-12-22"]');
    expect(said('built')).toBe('Tue Dec 22: You followed the plan.');
    expect(['Thin', 'Supported', 'Well supported'].every((word) => slide('built').textContent.includes(word))).toBe(true);
  });
  it('a calendar that could not be read is said as that', () => {
    show('not_read');
    expect([said('built'), all('[data-hub-monitor-slide="built"] [data-hub-monitor-mark]')]).toEqual(['Not known this time', []]);
  });
  it('a mark says its day and what stands on it to a screen reader', () => {
    show('weeks');
    const names = all('[data-hub-monitor-slide="built"] [data-hub-monitor-mark]').map((el) => el.getAttribute('aria-label'));
    expect([names[0], names.at(-1)]).toEqual(['Tue Dec 22: You followed', 'Mon Jan 25: Check']);
  });
  it('a plan older than the calendar, with nothing on it yet: the heading alone, with no box and no word that something is not known', () => {
    const { panel } = W.quiet;
    show('quiet', { monitor: { panel: { ...panel, calendar: { ...panel.calendar, days: panel.calendar.days.filter((day) => day.kind !== 'plan') } } } });
    expect([slide('built').textContent, slide('built').querySelector('[data-hub-monitor-reading]')]).toEqual([M.built.title, null]);
  });
});

// ── a finger ────────────────────────────────────────────────────────────────

it('the open slide\'s name has room at its ends, but on the smallest phones, where the longest is wider than its place and that room would lie over the arrows', () => {
  for (const [width, room] of [[932, '0px 12px'], [772, '0px 12px'], [388, '0px 6px'], [362, '0px 6px'], [332, '0px'], [292, '0px']]) {
    show('quiet', { width });
    expect(q('[data-hub-monitor-name][aria-current="true"]').style.padding, `${width}`).toBe(room);
  }
});

it('on a phone a word beside the agent, and on the smallest ones a dot under the name, is pressed past its edge too; on a wide row nothing is', () => {
  const reaching = () => all('[data-hub-monitor-reach]').map(({ parentElement: el, ...reach }) => [el.tagName, el.style.position, el.dataset.hubMonitorWord ? 'word' : el.dataset.hubMonitorName ? 'dot' : null]);
  const words = Array(6).fill(['BUTTON', 'absolute', 'word']);
  for (const [width, some] of [[932, []], [772, []], [362, words], [292, [...words, ...Array(4).fill(['BUTTON', 'relative', 'dot'])]]]) {
    show('quiet', { width });
    expect(reaching(), `${width}`).toEqual(some);
    expect(all('[data-hub-monitor-reach]').every((el) => el.getAttribute('aria-hidden') === 'true' && el.textContent === '')).toBe(true);
  }
});
