// @vitest-environment jsdom
//
// src/components/CommandCenter/ConnectionsTab.jsdom.test.jsx
//
// Connections, as the hub holds it (sections/ConnectionsTab.jsx): what stands there while its screens load and when they did not come, over a loader each
// row controls; and `toBox`, what goes into the box on Plans and when nothing does, for every state the box can be in. The screens themselves are
// Connections.jsdom.test.jsx's, and the same way walked through the whole hub is CommandCenterHub.connections.jsdom.test.jsx's.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import { createConnectionsPanel, toBox } from './sections/ConnectionsTab';
import { boxIsOff } from './sections/DirectionBox';
import { plansViewOf } from '../../services/directionPlansService';
import { PLANS_ANSWERS as A, asOwner } from './__fixtures__/plansFixtures';
import { click, mount } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let view;
let errorSpy;
const probe = { props: null, broken: false };
function Screens(props) {
  probe.props = props;
  if (probe.broken) throw new Error('the screens broke');
  return <button type="button" data-screens="">screens</button>;
}
const MODULE = Object.freeze({ default: Screens });
beforeEach(() => {
  view = null;
  Object.assign(probe, { props: null, broken: false });
  // React reports a part that did not come on the console; the rows read the screen.
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { view?.unmount(); errorSpy.mockRestore(); });

const deferred = () => { let resolve; let reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const settle = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
const q = (sel) => document.querySelector(sel);
const panel = () => q('[role="tabpanel"]');
const failed = () => q('[data-hub-connections-failed]');
const again = () => failed().querySelector('button');
const WALK = Object.freeze({ current: null });
const show = (load, props = {}) => {
  const Panel = createConnectionsPanel(load);
  view = mount(<Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion {...props} />);
};

describe('while the screens load', () => {
  it('nothing is asked for before the tab is drawn; then once, and nothing is said until they are there', async () => {
    const out = deferred();
    const load = vi.fn(() => out.promise);
    const Panel = createConnectionsPanel(load);
    expect(load).not.toHaveBeenCalled();
    view = mount(<Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion />);
    await settle();
    expect([panel().textContent, panel().querySelector('[role], [aria-busy]'), load.mock.calls.length]).toEqual(['', null, 1]);
    out.resolve(MODULE);
    await settle();
    expect([q('[data-screens]') !== null, load.mock.calls.length]).toEqual([true, 1]);
  });

  it('the panel fades in, and stands there at once with reduced motion', () => {
    const shown = (reducedMotion) => { view?.unmount(); show(async () => MODULE, { reducedMotion }); return panel().firstElementChild.style.opacity; };
    expect([shown(false), shown(true)]).toEqual(['0', '1']);
  });

  it('the screens are handed the ref that holds the walk, and how far they may reach on a phone; the panel is the tab\'s', async () => {
    show(async () => MODULE);
    await settle();
    expect(probe.props.kept).toBe(WALK);
    expect([probe.props.bleed, probe.props.above, probe.props.reducedMotion, q('[data-hub-plans-strip]')]).toEqual([0, 64, true, null]);
    expect([panel().id, panel().getAttribute('aria-labelledby'), panel().tabIndex, panel().dataset.hubBookPanel]).toEqual(['panel', 'tab', 0, 'connections']);
    view.unmount();
    show(async () => MODULE, { phone: true });
    await settle();
    expect([probe.props.bleed, probe.props.above]).toEqual([14, 0]);
    // On a phone the Deploy strip steps aside, as on Plans.
    expect(q('[data-hub-plans-strip]').textContent).toMatch(/^\[data-hub-strip\].*\{ display: none !important; \}$/);
  });
});

describe('when they did not come', () => {
  it('its line is said, and Try again asks afresh: while that is out the button and the focus stay, and another press asks nothing', async () => {
    const outs = [deferred(), deferred(), deferred()];
    const load = vi.fn(() => outs[load.mock.calls.length - 1].promise);
    show(load);
    outs[0].reject(new Error('no'));
    await settle();
    expect([failed().querySelector('[role="alert"]').textContent, again().textContent, again().hasAttribute('aria-disabled')]).toEqual(['This could not be loaded.', 'Try again', false]);
    const said = failed().querySelector('[role="alert"]');
    again().focus();
    click(again());
    await settle();
    expect([load.mock.calls.length, again().getAttribute('aria-disabled'), again().getAttribute('aria-busy'), document.activeElement === again()]).toEqual([2, 'true', 'true', true]);
    click(again());
    await settle();
    expect(load).toHaveBeenCalledTimes(2);
    // It fails again: the same words, said anew.
    outs[1].reject(new Error('no'));
    await settle();
    expect([failed().querySelector('[role="alert"]').textContent, failed().querySelector('[role="alert"]') === said, again().hasAttribute('aria-disabled')]).toEqual(['This could not be loaded.', false, false]);
    // And comes: the button goes with its line, so the focus goes to the panel first.
    click(again());
    outs[2].resolve(MODULE);
    await settle();
    expect([failed(), q('[data-screens]') !== null, document.activeElement === panel(), load.mock.calls.length]).toEqual([null, true, true, 3]);
  });

  it('a player who has gone on with something else keeps the focus there when they come', async () => {
    const outs = [deferred(), deferred()];
    const load = vi.fn(() => outs[load.mock.calls.length - 1].promise);
    const Panel = createConnectionsPanel(load);
    view = mount(<><button type="button" data-elsewhere="">elsewhere</button><Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion /></>);
    outs[0].reject(new Error('no'));
    await settle();
    click(again());
    q('[data-elsewhere]').focus();
    outs[1].resolve(MODULE);
    await settle();
    expect([q('[data-screens]') !== null, document.activeElement === q('[data-elsewhere]')]).toEqual([true, true]);
  });

  it('a load that failed is not kept: the tab, left and opened again, waits for what Try again has out and says nothing meanwhile, or asks anew', async () => {
    // As the real one does it (hub/loadConnections.js): one promise for all who ask while it is out, let go of as it fails.
    const outs = [deferred(), deferred(), deferred()];
    let pending = null;
    const load = vi.fn(() => { pending ??= outs[load.mock.calls.length - 1].promise.catch((error) => { pending = null; throw error; }); return pending; });
    const Panel = createConnectionsPanel(load);
    const open = async () => { view = mount(<Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion />); await settle(); };
    const leave = () => { view.unmount(); view = null; };
    await open();
    outs[0].reject(new Error('no'));
    await settle();
    expect(failed()).not.toBeNull();
    leave();
    // Asked anew, and it fails again; Try again is out as the player leaves.
    await open();
    expect([failed(), panel().textContent]).toEqual([null, '']);
    outs[1].reject(new Error('no'));
    await settle();
    load.mockImplementation(() => { pending ??= outs[2].promise; return pending; });
    click(again());
    await settle();
    expect(again().getAttribute('aria-busy')).toBe('true');
    leave();
    await open();
    expect([failed(), panel().textContent]).toEqual([null, '']);
    outs[2].resolve(MODULE);
    await settle();
    expect([failed(), q('[data-screens]') !== null]).toEqual([null, true]);
    // And what has come stays: the next visit has it at once.
    leave();
    const asked = load.mock.calls.length;
    view = mount(<Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion />);
    expect([q('[data-screens]') !== null, load.mock.calls.length]).toEqual([true, asked]);
  });

  it('what Try again brought stays too: the next visit has it at once and asks for nothing', async () => {
    const load = vi.fn(async () => { if (load.mock.calls.length === 1) throw new Error('no'); return MODULE; });
    const Panel = createConnectionsPanel(load);
    const draw = () => { view = mount(<Panel plans={{ walk: WALK }} panelId="panel" tabId="tab" onSelectTab={() => {}} reducedMotion />); };
    draw();
    await settle();
    click(again());
    await settle();
    expect(q('[data-screens]')).not.toBeNull();
    view.unmount();
    draw();
    expect([q('[data-screens]') !== null, load.mock.calls.length]).toEqual([true, 2]);
  });

  it('screens that break as they are drawn say the same, and Try again draws them anew', async () => {
    probe.broken = true;
    show(async () => MODULE);
    await settle();
    expect(failed().textContent).toBe('This could not be loaded.Try again');
    probe.broken = false;
    click(again());
    await settle();
    expect([failed(), q('[data-screens]') !== null]).toEqual([null, true]);
  });
});

describe('into the box on Plans', () => {
  const OFFER = { id: 'ai-data-center-chips', text: 'Chips for AI data centers', why: 'A made-up reason.' };
  const PLACE = { direction: OFFER.text, offeredId: OFFER.id };
  /** What is done for a press, in its order, with the tab's answer `body`. */
  function done(body, { direction, offeredId } = PLACE, starting = { busy: false, error: null }) {
    const did = [];
    const plans = {
      read: { view: plansViewOf(body) }, starting, arriving: { current: null },
      fill: (...words) => did.push(['fill', ...words]), closePage: () => did.push(['closePage']),
    };
    toBox({ plans, onSelectTab: (tab) => did.push(['tab', tab, plans.arriving.current]) }, direction, offeredId);
    return did;
  }
  const OPENS = ['tab', 'plans', 'box'];

  it('open: the words go in, a page left open on Plans is closed, Plans opens, and the box is asked for', () => {
    expect(done(asOwner(A.empty))).toEqual([['fill', OFFER.text, null], ['closePage'], OPENS]);
    expect(done(asOwner(A.oneUsed), { direction: 'SMTC' })).toEqual([['fill', 'SMTC', null], ['closePage'], OPENS]);
  });

  it('an offer goes along only when the server offers it now, by its id and with these very words', () => {
    const fills = (offers, place) => done(asOwner({ ...A.empty, offers }), place)[0];
    expect(fills([{ ...OFFER, id: 'other', text: 'Something else' }, OFFER])).toEqual(['fill', OFFER.text, OFFER]);
    expect(fills([{ ...OFFER, text: `${OFFER.text} today` }])).toEqual(['fill', OFFER.text, null]);
    expect(fills([{ ...OFFER, id: 'other' }])).toEqual(['fill', OFFER.text, null]);
    expect(fills([OFFER], { direction: OFFER.text, offeredId: null })).toEqual(['fill', OFFER.text, null]);
    expect(fills([OFFER], { direction: OFFER.text })).toEqual(['fill', OFFER.text, null]);
  });

  it.each([
    ['a run is on', A.runFind],
    ['today\'s directions are used', A.bothUsed],
    ['the month is used up', A.monthUsed],
    ['research is paused', A.paused],
  ])('off, %s: Plans opens as it is, with nothing put in and nothing closed', (_what, body) => {
    const view_ = plansViewOf(asOwner(body));
    expect(boxIsOff(view_)).toBe(true);
    expect(done(asOwner({ ...body, offers: [OFFER] }))).toEqual([OPENS]);
  });

  it('a start that is out: the same, so the words it was sent with stay', () => {
    expect(done(asOwner({ ...A.empty, offers: [OFFER] }), PLACE, { busy: true, error: null })).toEqual([OPENS]);
    // One that failed is over: the box can be written in again.
    expect(done(asOwner(A.empty), PLACE, { busy: false, error: { message: null, network: true, unanswered: true } })[0]).toEqual(['fill', OFFER.text, null]);
  });

  it('before the note is accepted the answer has no offers and nothing else of the box: the words go in and wait behind the card', () => {
    expect(done(asOwner(A.noticeDue))).toEqual([['fill', OFFER.text, null], ['closePage'], OPENS]);
  });

  it('a run that has ended holds nothing back', () => {
    for (const body of [A.runNoneFound, A.runNoneFinished, A.runStopped]) expect(boxIsOff(plansViewOf(asOwner(body)))).toBe(false);
    for (const body of [A.runFind, A.runRead, A.runTwo[0]]) expect(boxIsOff(plansViewOf(asOwner(body)))).toBe(true);
  });
});
