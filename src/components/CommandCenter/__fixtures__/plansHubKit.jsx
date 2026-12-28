// src/components/CommandCenter/__fixtures__/plansHubKit.jsx
//
// The Plans tab, session 2 — THE TESTS' KIT: a pilot player's hub at either site, and a stand-in for the Plans tab's route that answers each
// call by its own name. It stands where fetchWithAuth stands, so what a test drives is the real service, the real run's loop and the real
// screens. Made-up answers only (plansFixtures.js); nothing here reaches a network.

import React, { act } from 'react';
import { worlds as MONITORING } from './monitoringAnswers.json';
import { NOTICE_ACCEPTED, PLANS_ANSWERS } from './plansFixtures';
import { click, mount } from './hubTestKit';

export const NOW = Date.UTC(2026, 11, 22, 15, 0);
export const UID = 'uid-A';
export const SITES = ['mobile', 'desktop'];

export const good = (body) => ({ status: 200, body });
export const refused = (status, body) => ({ status, body });
export const NEVER = () => new Promise(() => {});
export const CUT = () => { throw new TypeError('Failed to fetch'); };
export const settle = () => act(async () => { for (let i = 0; i < 16; i += 1) await Promise.resolve(); });
/** An answer held back until `land` is called. */
export function held(answer) {
  let land;
  const wait = new Promise((resolve) => { land = () => resolve(answer); });
  const ask = () => wait;
  ask.land = async () => { land(); await settle(); };
  return ask;
}

/** The hub's other readers, as a signed-in player without a book has them. */
export const readsOf = () => ({
  identity: { resolved: true, uid: UID, authEpoch: 2 },
  agent: { status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'diversifier', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: () => {}, hasAgent: true },
  window: { battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: () => {} },
  market: { state: 'OPEN', isOpen: true },
});

const nameOf = (url, method, body) => {
  // A followed plan's monitoring: its panel, and the replay of its pattern. Its answers are `panel`, with the op in the body.
  if (method === 'GET' && /[?&](?:panel=|replay=1)/.test(url)) return url.includes('replay=1') ? 'readReplay' : 'readPanel';
  if (method === 'GET') return url.includes('list=plans') ? 'list' : url.includes('runId=') ? 'readRun' : url.includes('picture=') ? 'readChart' : 'readSession';
  if (body.action === 'run') return body.op;
  return body.action === 'plan' ? { read: 'readPlan', save: 'follow', stop: 'stopPlan' }[body.op] : body.action;
};

/** An opened row's panel for one of the board's made-up plans: one of the server's own (monitoringAnswers.json), with what the row itself says of the plan. */
export const panelOf = (row, world = row.ended ? 'ended_player' : 'before_on') => ({
  ...MONITORING[world].panel, ...Object.fromEntries(['planId', 'rev', 'symbol', 'name', 'health', 'check'].filter((key) => row[key] !== undefined).map((key) => [key, row[key]])),
});

/** The route's stand-in. `on` holds an answer, or a function of the body that gives one, for each call; with none, an advance never answers. */
export function plansRoute() {
  const route = { calls: [], on: {} };
  /** The panel of the plan it was asked for, by that plan's row in the answer the tab was read from. */
  const readPanel = (_, { url }) => {
    const planId = new URLSearchParams(url.split('?')[1]).get('panel');
    return good({ panel: panelOf(route.on.list?.body?.rows?.find((row) => row.planId === planId) ?? { planId, rev: 1 }) });
  };
  route.reset = (on = {}) => Object.assign(route, { calls: [], on: { list: good(PLANS_ANSWERS.empty), advance: NEVER, readPanel, readChart: good({ picture: null, code: 'off' }), notice: good({ notice: { version: NOTICE_ACCEPTED.version, accepted: true } }), ...on } });
  route.named = (name) => route.calls.filter((c) => c.name === name);
  route.answer = async (url, opts) => {
    // The idea book's read, for an owner of one (`on.book`); everyone else has none.
    if (route.on.book && String(url).startsWith('/api/practice-field/book')) return { ok: true, status: 200, json: async () => route.on.book };
    if (!String(url).startsWith('/api/forge/shared-research')) return { ok: false, status: 404, json: async () => ({ error: 'not_found' }) };
    const method = opts?.method ?? 'GET';
    const body = opts?.body ? JSON.parse(opts.body) : null;
    const call = { name: nameOf(String(url), method, body), url: String(url), body };
    route.calls.push(call);
    const to = route.on[call.name];
    const a = typeof to === 'function' ? await to(body, call) : to;
    if (!a) throw new Error(`the test gave no answer for ${call.name}`);
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  };
  return route;
}

/** The hub (the test hands it over: only its gate names it in the app's own files) at one site, opened by a pilot player: on the Plans tab. */
export async function openHub(Hub, site, layout) {
  layout.state.hubWidth = site === 'mobile' ? 390 : 1216;
  const hub = {
    activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false },
    refreshActiveBattles: () => {}, openGame: () => {}, openFilmRoom: () => {}, onOpenForge: () => {}, setScreen: () => {},
  };
  const mounted = mount(<Hub site={site} hub={hub} />);
  await settle();
  /** The app draws the hub again, and its reads are asked once more. */
  const again = async () => { mounted.rerender(<Hub site={site} hub={{ ...hub }} />); await settle(); };
  return { ...mounted, again };
}

export const q = (sel) => document.querySelector(sel);
export const all = (sel) => [...document.querySelectorAll(sel)];
/** The words of a place, with the space that keeps a dot in its row read as a space. */
export const wordsOf = (el) => el?.textContent.replaceAll('\u00a0', ' ') ?? null;
export const textOf = (sel) => wordsOf(q(sel));
export const panel = () => q('[data-hub-book-panel]');
export async function tap(target) { click(typeof target === 'string' ? q(target) : target); await settle(); }
/** The hub's sections in the row over the panel; the one that is chosen, by its name without its count; and a press on one of them. */
export const sections = () => all('[data-hub-book-tabs] [role="tab"]');
export const sectionOn = () => sections().find((el) => el.getAttribute('aria-selected') === 'true')?.textContent.replace(/,.*$/, '').trim() ?? null;
export const pickSection = (name) => tap(sections().find((el) => el.textContent.startsWith(name)));
/** Monitoring with every row closed: the one that opened as the player arrived is closed again. */
export async function toClosedList() {
  if (sectionOn() !== 'Monitoring') await pickSection('Monitoring');
  const open = q('[data-hub-followed] [aria-expanded="true"]');
  if (open) await tap(open);
}
/** A followed plan's own page, the way a player gets there: its row in Monitoring, open in place, then "Open the {stock} plan" on the idea's slide. */
export async function openFollowed(planId) {
  if (sectionOn() !== 'Monitoring') await pickSection('Monitoring');
  const row = q(`[data-hub-plan-row="${planId}"]`);
  if (row.getAttribute('aria-expanded') !== 'true') await tap(row);
  await tap('[data-hub-monitor-name="idea"]');
  await tap('[data-hub-monitor-act="open"]');
}
/** The words typed into the box, the way React hears a keyboard. */
export async function type(words) {
  const field = q('[data-hub-plans-words]');
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(field, words);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle();
}
/** The same answer with each fact of it left out in turn, by its path; `keep` holds the paths a thing cannot be drawn without. */
export function eachLeftOut(value, keep, at = []) {
  if (value === null || typeof value !== 'object') return [];
  return Object.keys(value).flatMap((key) => {
    const path = [...at, key].join('.');
    if (keep.includes(path)) return [];
    return [[path, { ...value, [key]: null }], ...eachLeftOut(value[key], keep, [...at, key]).map(([p, v]) => [p, { ...value, [key]: v }])];
  });
}
/** What a fact that was not sent must never leave behind: a printed "null", an empty pair of quotes, a dot with nothing on one side of it. */
export const holesIn = (root) => [...root.querySelectorAll('*')].map((el) => el.textContent.trim()).filter((t) => /\bnull\b|undefined|NaN|\[object|""|^·|·$|· ·/.test(t));
/** The boxes of the run as drawn: `{ id: 'x..!.' }`, a letter a part: x lit, . not yet, ! not finished. */
export const boxes = () => Object.fromEntries(all('[data-hub-plans-run-box]').map((box) => [
  box.dataset.hubPlansRunBox, [...box.querySelectorAll('[data-hub-plans-tick]')].map((t) => ({ done: 'x', open: '.', failed: '!' })[t.dataset.hubPlansTick.split(':')[1]]).join(''),
]));
export const rowIds = () => all('[data-hub-plan-row]').map((row) => row.dataset.hubPlanRow);
/** The board's lanes as drawn: `[title, the ids in it]`. */
export const lanes = () => all('[data-hub-plans-lane]').map((lane) => [lane.querySelector('h3').textContent, [...lane.querySelectorAll('[data-hub-plan-row]')].map((row) => row.dataset.hubPlanRow)]);
