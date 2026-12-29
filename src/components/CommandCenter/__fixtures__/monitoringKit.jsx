// src/components/CommandCenter/__fixtures__/monitoringKit.jsx
//
// Monitoring in tabs — THE TESTS' KIT for an open row: one of the server's own answers (monitoringWorlds.js) as the hook holds it, drawn at a
// width with the agent and the archetype around it, and what a test asks of the screen. It stands where the hook stands: what the player sends is
// kept in `did`. A test file stands in for the network, for the agent's drawing and for reduced motion itself.

import React, { act, useMemo, useRef, useState } from 'react';
import { click, mount } from './hubTestKit';
import { q, all, wordsOf } from './plansHubKit';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';
import { HubAgentFormContext } from '../HubAgentForm';
import Monitoring from '../sections/Monitoring';

/** What the hook holds for an open row (src/hooks/useHubPlans.js), with `more` of it on top: a press that is out, an answer, a refusal. */
export const monitorOf = ({ panel }, more) => ({ key: 'k', opened: 1, id: panel.planId, status: 'ready', panel, error: null, busy: null, done: null, gone: false, replay: null, ...more });
/** What the player has read on from, as the hook's `heard` takes it away. */
const HEARD = { done: null, error: null, gone: false };

/** The row around it hears the keys, as FollowedRows.jsx does. What was read on from is gone until other facts are handed in. */
function Row({ world, width, monitor, agent, today, monitoring, did }) {
  const keys = useRef(null);
  const [read, setRead] = useState(null);
  const asked = useMemo(() => ({ ...monitoring, heard: () => { did.heard += 1; setRead(monitor); } }), [monitoring, monitor, did]);
  const held = monitorOf(world, { ...monitor, ...(read === monitor ? HEARD : null) });
  return (
    <HubAgentFormContext.Provider value={{ status: 'ready', agent: { id: 'a', name: agent, archetype: 'trendfollower' } }}>
      <PerGameLoadoutContext.Provider value={{ agent: { id: 'a', archetype: 'trend_follower' } }}>
        <div onKeyDown={(event) => keys.current?.(event)}>
          <button type="button" data-row="">row</button>
          <Monitoring keys={keys} id="m" row={world.row} monitor={held} monitoring={asked} width={width} today={today ?? world.today} onOpenPlan={() => { did.opened += 1; }} onNewIdea={() => { did.ideas += 1; }} />
        </div>
      </PerGameLoadoutContext.Provider>
    </HubAgentFormContext.Provider>
  );
}

/** One open row at a time: `show(world, more)` draws it, `again(world, more)` draws the same one with other facts, `did` is what was pressed. */
export function openRow() {
  const row = { view: null, did: null };
  row.reset = () => { row.did = { answered: [], opened: 0, ideas: 0, retried: 0, replayed: 0, heard: 0, lets: true }; };
  row.reset();
  const monitoring = {
    open: () => {}, close: () => {}, retry: () => { row.did.retried += 1; }, replay: () => { row.did.replayed += 1; },
    answer: async (said) => { row.did.answered.push(said); return row.did.lets; },
  };
  const element = (world, { width = 932, monitor = {}, agent = 'Atlas', today } = {}) => <Row world={world} width={width} monitor={monitor} agent={agent} today={today} monitoring={monitoring} did={row.did} />;
  row.close = () => { row.view?.unmount(); row.view = null; };
  row.show = (world, more) => { row.close(); row.view = mount(element(world, more)); return row.view; };
  row.again = (world, more) => row.view.rerender(element(world, more));
  return row;
}

export const slide = (id) => q(`[data-hub-monitor-slide="${id}"]`);
/** The slides a player can reach: always one. */
export const here = () => all('[data-hub-monitor-slide]').filter((el) => !el.hasAttribute('inert')).map((el) => el.dataset.hubMonitorSlide);
/** What the box under a slide's picture says. */
export const said = (id) => wordsOf(slide(id)?.querySelector('[data-hub-monitor-said]'));
/** The buttons under a slide by their names, the two of "Was this useful?" left out. */
export const acts = (id = 'check') => [...slide(id).querySelectorAll('[data-hub-monitor-act]')].map((el) => el.dataset.hubMonitorAct).filter((name) => !name.includes('useful'));
export const button = (name, id = 'check') => slide(id).querySelector(`[data-hub-monitor-act="${name}"]`);
export const press = (target) => { const el = typeof target === 'string' ? q(target) : target; if (!el) throw new Error(`nothing to press: ${target}`); click(el); };
export const go = (id) => press(`[data-hub-monitor-name="${id}"]`);
/** The buttons with a size of their own: the app gives every button 16 px (src/index.css), so it would be lost. It stands on the words inside. */
export const sizedButtons = () => all('button').filter((el) => /\d/.test(el.style.fontSize)).map((el) => el.outerHTML.slice(0, 160));
export const settle = () => act(async () => { for (let i = 0; i < 6; i += 1) await Promise.resolve(); });
const { focus } = HTMLElement.prototype;
/** What a browser's `focus()` does and jsdom's does not: a thing in a part that is out of reach does not take it. A test puts it in its place. */
export function focusAsBrowsers(...args) { if (!this.closest('[inert]')) focus.apply(this, args); }
