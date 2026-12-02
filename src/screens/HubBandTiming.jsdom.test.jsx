// @vitest-environment jsdom
//
// src/screens/HubBandTiming.jsdom.test.jsx
//
// The band timing page (Amendment H PH-89): its gate (the Idea book's own read: the timing only for a player it admits), what it draws
// (both band figures live at the 390 shape's sizes, and the pulse — the hub's own sheet, its copy pinned equal here), its 60-second run
// on the engine's frame samples and the reading it shows; and App's two lines that reach it only with the switch on and the address.
// The gate runs the REAL Idea book read (src/components/PracticeField/useIdeaBook.js) with only its route and the identity stubbed: a
// mock of the hook's answer once hid that the page read the hook's `{ read, refresh }` as the read itself (the review's B1).

import React, { Component, act } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const forms = vi.hoisted(() => ({ next: 0, live: new Map() }));
vi.mock('../components/AgentForm/AgentForm', () => ({
  default: class AgentFormProbe extends Component {
    constructor(props) { super(props); this.id = ++forms.next; this.history = []; }
    componentDidMount() { forms.live.set(this.id, this); }
    componentWillUnmount() { forms.live.delete(this.id); }
    render() { this.history.push(this.props); return null; }
  },
}));
const engine = vi.hoisted(() => ({ listeners: new Set(), loads: 0 }));
vi.mock('../components/AgentForm/loadEngine', () => ({
  loadAgentFormEngine: () => { engine.loads += 1; return Promise.resolve({ getAgentFormEngine: () => ({ onFrame: (fn) => { engine.listeners.add(fn); return () => engine.listeners.delete(fn); } }) }); },
}));
/** The identity, and the book route's answer: `{ status, body }`, `'pending'` (never answers) or `'throws'` (a network failure). */
const gate = vi.hoisted(() => ({ identity: null, answer: 'pending', urls: [], seq: 0 }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => gate.identity }));
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => {
    gate.urls.push(String(url));
    if (gate.answer === 'pending') return new Promise(() => {});
    if (gate.answer === 'throws') throw new Error('network');
    return { ok: gate.answer.status >= 200 && gate.answer.status < 300, status: gate.answer.status, json: async () => gate.answer.body };
  },
}));

import HubBandTiming, { TIMING_COPY } from './HubBandTiming';
import { TIMING_AGENT_FILL, TIMING_AGENT_FILL_DEFAULT, TIMING_FIGURE, timingAgentDrawSize, timingPulseCss, timingSheetCss } from './hubBandTimingPulse';
import { bandPulseCss } from '../components/CommandCenter/BandPulse';
import { bandSheetCss } from '../components/CommandCenter/BookBand';
import { BAND_AGENT_FILL, BAND_AGENT_FILL_DEFAULT, bandAgentDrawSize, bandSizesOf } from '../components/CommandCenter/hub/bandModel';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;
beforeEach(() => {
  forms.live.clear();
  engine.listeners.clear();
  engine.loads = 0;
  // A new owner each row: the read keeps its last good answer per owner across mounts.
  gate.seq += 1;
  gate.identity = { resolved: true, uid: `uid-F${gate.seq}`, authEpoch: 1 };
  gate.answer = 'pending';
  gate.urls = [];
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});
const render = async () => { await act(async () => { root.render(<HubBandTiming />); }); await act(async () => { for (let i = 0; i < 6; i += 1) await Promise.resolve(); }); };
const probes = () => [...forms.live.values()].map((f) => f.history.at(-1));
const bookWith = (codeId) => ({ version: 3, archetype: { codeId, name: 'Trend Follower' } });
/** The route answers a book (a listed player). */
const admit = (codeId) => { gate.answer = { status: 200, body: { book: bookWith(codeId) } }; };

describe('the gate: the timing is drawn only for a player the Idea book\'s own read admits (PH-89)', () => {
  it('asks the existing read — the book route, through the Idea book\'s own reader — and nothing else', async () => {
    await render();
    expect(gate.urls).toEqual(['/api/practice-field/book']);
  });

  it.each([
    ['signed out', 'signed-out', 'pending', 'signed-out', TIMING_COPY.signIn],
    ['being checked (no answer yet)', 'listed', 'pending', 'checking', TIMING_COPY.checking],
    ['not on the list (the route\'s 404)', 'listed', { status: 404, body: { error: 'disabled' } }, 'closed', TIMING_COPY.closed],
    ['a read that failed (a 500)', 'listed', { status: 500, body: { error: 'internal' } }, 'failed', TIMING_COPY.failed],
    ['a read that failed (the network)', 'listed', 'throws', 'failed', TIMING_COPY.failed],
    ['an answer with no book', 'listed', { status: 200, body: { book: null } }, 'closed', TIMING_COPY.closed],
  ])('%s: no band, no figure, no start — only the words', async (_, who, answer, key, words) => {
    if (who === 'signed-out') gate.identity = { resolved: true, uid: null };
    gate.answer = answer;
    await render();
    expect(host.querySelector('[data-hub-band-timing-gate]').getAttribute('data-hub-band-timing-gate')).toBe(key);
    expect(host.textContent).toContain(words);
    expect(probes()).toHaveLength(0);
    expect(host.querySelector('[data-hub-stage]')).toBeNull();
    expect(host.querySelector('[data-hub-band-timing-start]')).toBeNull();
    expect(host.querySelector('style')).toBeNull();
  });

  it('admitted (a book): the band, both figures and the start', async () => {
    admit('momentum_chaser');
    await render();
    expect(host.querySelector('[data-hub-band-timing-gate]')).toBeNull();
    expect(host.querySelector('[data-hub-stage]')).not.toBeNull();
    expect(probes()).toHaveLength(2);
    expect(host.querySelector('[data-hub-band-timing-start]').textContent).toBe(TIMING_COPY.start);
  });
});

describe('what it draws: both band figures live at the phone\'s band size, and the pulse', () => {
  // The review's B3: the page answers whether the phone can draw TWO figures; with no figure for the book's archetype it offers no run.
  it.each(['retired_code', null])('a book whose archetype (%s) has no figure: the agent alone, the words, and no start', async (code) => {
    admit(code);
    await render();
    expect(probes()).toHaveLength(1);
    expect(probes()[0].archetype).toBeUndefined();
    expect(host.querySelector('[data-hub-band-timing-gate]').getAttribute('data-hub-band-timing-gate')).toBe('no-figure');
    expect(host.textContent).toContain(TIMING_COPY.noFigure);
    expect(host.querySelector('[data-hub-band-timing-start]')).toBeNull();
  });

  it.each(['momentum_chaser', 'degen', 'analyst', 'guardian'])('the book\'s archetype %s: the agent bare, drawn at its box times the fill and clipped; the archetype armoured at 116; both live', async (code) => {
    admit(code);
    await render();
    const [agent, archetype] = probes();
    expect(agent.archetype).toBeUndefined();
    expect(agent.size).toBe(bandAgentDrawSize('p390', null, code));
    expect(archetype.archetype).toBe(code);
    expect(archetype.size).toBe(bandSizesOf('p390').figure);
    for (const p of [agent, archetype]) {
      expect([p.rate, p.paused, p.reducedMotion, p.bloom, p.batched, p.clip]).toEqual(['live', false, false, 'css', true, true]);
    }
    expect(host.querySelector('[data-hub-agent-form]').parentElement.style.width).toBe('116px');
    expect(host.querySelector('style').textContent).toContain(bandSheetCss(116));
    expect(timingSheetCss(116)).toBe(bandSheetCss(116));
  });

  it('the pulse: the hub\'s own sheet, at the phone\'s shape and the plain beat, and its parts', async () => {
    admit('diversifier');
    await render();
    expect(host.querySelector('style').textContent).toContain(bandPulseCss({ wide: false, beat: 'open', paused: false }));
    expect([...host.querySelectorAll('[data-hub-band-rail]')]).toHaveLength(2);
    expect([...host.querySelectorAll('[data-hub-band-tick]')].map((el) => el.getAttribute('data-hub-band-tick'))).toEqual(['agent', 'archetype', 'bar-agent', 'bar-archetype']);
    // The page's root holds the filaments (it is positioned); the band does not (it is its own stacking context, as the hub's is).
    expect(host.querySelector('[data-hub-band-timing]').style.position).toBe('relative');
    expect([host.querySelector('[data-hub-stage]').style.position, host.querySelector('[data-hub-stage]').style.isolation]).toEqual(['', 'isolate']);
  });

  it('its copy of the pulse is the hub\'s, character for character, for every argument the hub passes', () => {
    for (const wide of [false, true]) for (const beat of ['open', 'quiet']) for (const paused of [false, true]) {
      expect(timingPulseCss({ wide, beat, paused }), JSON.stringify({ wide, beat, paused })).toBe(bandPulseCss({ wide, beat, paused }));
    }
    expect(timingPulseCss()).toBe(bandPulseCss());
  });

  it('its sizes are the hub\'s: the 390 shape\'s box, the agent\'s fill by archetype', () => {
    expect(TIMING_FIGURE).toBe(bandSizesOf('p390').figure);
    expect(TIMING_AGENT_FILL).toEqual(BAND_AGENT_FILL);
    expect(TIMING_AGENT_FILL_DEFAULT).toBe(BAND_AGENT_FILL_DEFAULT);
    for (const code of [...Object.keys(BAND_AGENT_FILL), 'retired_code', null, 'toString']) expect(timingAgentDrawSize(code), String(code)).toBe(bandAgentDrawSize('p390', null, code));
  });
});

describe('the run: 60 seconds of the engine\'s frame samples, then the reading', () => {
  it('collects only while it runs, shows the time left, and then the numbers, the verdict and the line to paste', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(Date.UTC(2026, 11, 2, 15, 0));
    admit('momentum_chaser');
    await render();
    expect(engine.listeners.size).toBe(0);
    await act(async () => { host.querySelector('[data-hub-band-timing-start]').click(); });
    await act(async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); });
    expect(engine.listeners.size).toBe(1);
    expect(host.querySelector('[data-hub-band-timing-running]').textContent).toBe(TIMING_COPY.running(60));
    // 60 frames a second for 60 seconds, each costing 5 ms: live.
    const [listen] = engine.listeners;
    for (let i = 0; i <= 3600; i += 1) listen({ t: 1000 + (i * 1000) / 60, cost: 5 });
    await act(async () => { vi.advanceTimersByTime(30000); });
    expect(host.querySelector('[data-hub-band-timing-running]').textContent).toBe(TIMING_COPY.running(30));
    await act(async () => { vi.advanceTimersByTime(30000); });
    expect(engine.listeners.size).toBe(0);
    expect(host.querySelector('[data-hub-band-timing-reading]').getAttribute('data-hub-band-timing-reading')).toBe('live');
    expect(host.querySelector('[data-hub-band-timing-verdict]').textContent).toBe(TIMING_COPY.verdict.live);
    expect(host.textContent).toContain(TIMING_COPY.fps(60));
    expect(host.textContent).toContain(TIMING_COPY.p95(5));
    expect(host.querySelector('[data-hub-band-timing-line]').textContent).toBe('Band timing on the phone: 60.0 fps, p95 5.00 ms, late 0.0%, 60 s → live');
    expect(host.querySelector('[data-hub-band-timing-start]').textContent).toBe(TIMING_COPY.again);
  });

  it('a run that drew one figure shows no verdict, and says so', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    admit('momentum_chaser');
    await render();
    await act(async () => { host.querySelector('[data-hub-band-timing-start]').click(); });
    await act(async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); });
    const [listen] = engine.listeners;
    for (let i = 0; i <= 3600; i += 1) listen({ t: 1000 + (i * 1000) / 60, cost: 5, views: 1 });
    await act(async () => { vi.advanceTimersByTime(60000); });
    expect(host.querySelector('[data-hub-band-timing-verdict]')).toBeNull();
    expect(host.querySelector('[data-hub-band-timing-short="one"]').textContent).toBe(TIMING_COPY.oneFigure);
  });

  it('a run that measured too little shows no verdict, and asks for another', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    admit('momentum_chaser');
    await render();
    await act(async () => { host.querySelector('[data-hub-band-timing-start]').click(); });
    await act(async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); });
    const [listen] = engine.listeners;
    for (let i = 0; i <= 600; i += 1) listen({ t: 1000 + (i * 1000) / 60, cost: 5 });
    await act(async () => { vi.advanceTimersByTime(60000); });
    expect(host.querySelector('[data-hub-band-timing-verdict]')).toBeNull();
    expect(host.querySelector('[data-hub-band-timing-short]').textContent).toBe(TIMING_COPY.short);
  });

  it('leaving the page mid-run stops listening', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    admit('momentum_chaser');
    await render();
    await act(async () => { host.querySelector('[data-hub-band-timing-start]').click(); });
    await act(async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); });
    expect(engine.listeners.size).toBe(1);
    act(() => root.unmount());
    expect(engine.listeners.size).toBe(0);
    root = createRoot(host);
  });
});

describe('App reaches the page only with the switch on and the address (PH-89)', () => {
  it('a literal ternary on the switch for the lazy page, and one block reading `?hubBandTiming=1` behind the same switch', () => {
    const app = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'App.jsx'), 'utf8').replace(/\r\n/g, '\n');
    expect(app).toContain("import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from './config/commandCenterPortfolioFlags';");
    expect(app).toContain("const HubBandTiming = COMMAND_CENTER_PORTFOLIO_HUB_ENABLED ? lazy(() => import('./screens/HubBandTiming')) : null;");
    expect(app).toContain("  if (COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && new URLSearchParams(window.location.search).get('hubBandTiming') === '1') {\n    return (\n      <Suspense fallback={<AppLoadingScreen />}>\n        <HubBandTiming />\n      </Suspense>\n    );\n  }");
    // Its code, comment lines left out: the lazy page (its name and its module) and its one element; the address read once.
    const code = app.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    expect(code.match(/\bHubBandTiming\b/g)).toHaveLength(3);
    expect(code.match(/hubBandTiming/g)).toHaveLength(1);
  });
});
