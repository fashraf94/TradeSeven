// @vitest-environment jsdom
//
// src/components/CommandCenter/PlanPage.tabs.jsdom.test.jsx
//
// The plan page, session 2 (the go of 23 Dec 2026, 3.6) — THE TABS AND THE CHART'S SWITCHES, on the phone and wide. Three rules, each held here:
// a tab shows only what the server sent; a tab with nothing to show is not drawn; the screen works out no number. The pictures are the
// server's own (__fixtures__/planPageAnswers.json); the chart above the tabs is PlanPage.chart.jsdom.test.jsx's.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));

import { pictures as ANSWERS } from './__fixtures__/planPageAnswers.json';
import { click, mount } from './__fixtures__/hubTestKit';
import { eachLeftOut, holesIn } from './__fixtures__/plansHubKit';
import { formatHubMarketDate as day } from './hub/activityDates';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { chartOf, levelsInOrder, placeOf } from './hub/planChartModel';
import { HubLayoutContext } from './HubParts';
import PlanPage from './sections/PlanPage';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Some rows draw the page twenty times or more, which a busy machine takes seconds over.
vi.setConfig({ testTimeout: 30_000 });
const WORDS = PLANS.chart;
const LAYOUTS = ['phone', 'desktop'];
const TABS = ['why', 'technical', 'risks', 'evidence', 'dates'];

const ROW = {
  id: 'plan-1', name: 'Northline Grid', symbol: 'NRTL', idea: 'Its orders are growing.', direction: 'Power for data centers', span: { words: 'About three months' },
  risk: { word: 'Average', usualMove: 'Usually moves 1.8% in a day' }, answerBy: 'Next report Thu Feb 18', health: null, archetype: null, ended: null,
  evidence: { level: 'well', words: 'Well supported', counts: '6 sources, 4 from the last 30 days, 1 peer' },
};
const SAVED = {
  question: 'Will its orders last?', isTrue: { text: 'A trade paper reports a long wait for switchgear.', day: '2026-12-08' },
  sells: [{ symbol: 'NRTL', name: 'Northline Grid', sells: 'It sells the switchgear.' }, { symbol: 'CPVL', name: 'Coppervale Cable', sells: 'It sells the heavy cable.' }],
  fact: { text: 'It reported more orders.', link: 'https://www.news.example.com/a', day: '2026-12-09' }, wrongIf: 'Orders fall in its next report.',
  peers: [{ symbol: 'HLDN', name: 'Halden Cooling', why: 'It sells to the same builders.' }], nextCheck: { day: '2027-02-18', what: 'Whether orders are still rising.' },
};
const SOURCES = [{ text: 'Orders grew by a third.', link: 'https://news.example.com/orders', day: '2026-12-09', symbol: 'NRTL' }, { text: 'It names a new customer.', link: 'https://filings.example.com/b', day: null, symbol: 'CPVL' }];
const NOTHING = { question: null, isTrue: null, sells: [], fact: null, wrongIf: null, peers: [], nextCheck: null };
const STORY = [{ day: '2026-12-21', text: 'You started following NRTL.' }];
const FACTS = { following: true, story: STORY, sources: SOURCES, saved: SAVED };
const PAGE = { kind: 'followed', status: 'ready', opened: 1, busy: null, error: null, said: null, facts: FACTS };

let view;
let errors;
/** The layout a row draws on when it names none. */
let usual;
beforeEach(() => {
  usual = 'desktop';
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('the page asked for something'); });
});
afterEach(() => {
  view?.unmount();
  view = null;
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 160))).toEqual([]);
  expect(globalThis.fetch).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

const ready = (picture) => ({ status: 'ready', picture: typeof picture === 'string' ? ANSWERS[picture] : picture });
const element = (chart, layout, { row = {}, page = {}, facts = {} } = {}) => (
  <HubLayoutContext.Provider value={layout}>
    <PlanPage page={{ ...PAGE, facts: { ...FACTS, ...facts }, ...page }} row={{ ...ROW, ...row }} chart={chart} onRetryChart={() => {}} arrive={() => {}} onBack={() => {}} onRetry={() => {}} onFollow={async () => {}} onStop={async () => {}} />
  </HubLayoutContext.Provider>
);
const show = (chart, layout = usual, more) => { view?.unmount(); view = mount(element(chart, layout, more)); return view; };
const q = (sel) => view.host.querySelector(sel);
const all = (sel) => [...view.host.querySelectorAll(sel)];
const text = (sel) => q(sel)?.textContent ?? null;
const press = (target) => click(typeof target === 'string' ? q(target) : target);

const tabs = () => all('[data-hub-plan-tab]').map((el) => el.dataset.hubPlanTab);
const opened = () => [all('[data-hub-plan-tab][aria-selected="true"]').map((el) => el.dataset.hubPlanTab), all('[data-hub-plan-tab-panel]').map((el) => el.dataset.hubPlanTabPanel)];
const openTab = (key) => press(`[data-hub-plan-tab="${key}"]`);
const panel = () => q('[data-hub-plan-tab-panel]');
const parts = () => Object.fromEntries([...panel().querySelectorAll('[data-hub-plan-part]')].map((el) => [el.querySelector('h3').textContent, el.querySelector('div').textContent]));
const keyOn = (el, key, more) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }); act(() => { el.dispatchEvent(event); }); return event.defaultPrevented; };

describe.each(LAYOUTS)('the tabs, %s', (layout) => {
  it('five, in the mockup\'s order and words; Why is open, and only the open one is on the page', () => {
    show(ready('T1'), layout);
    expect(all('[data-hub-plan-tab]').map((el) => el.textContent)).toEqual(['Why', 'Technical', 'Risks', 'Evidence', 'Dates']);
    expect(opened()).toEqual([['why'], ['why']]);
    for (const key of TABS) { openTab(key); expect(opened()).toEqual([[key], [key]]); }
  });

  it('Why: the question, what has to be true, what each company sells, the dated fact with its source, the related companies', () => {
    show(null, layout);
    expect(parts()).toEqual({
      'The question': 'Will its orders last?',
      'What has to be true': 'A trade paper reports a long wait for switchgear.Tue Dec 8',
      'What it sells': 'Northline Grid NRTLIt sells the switchgear.Coppervale Cable CPVLIt sells the heavy cable.',
      'A dated fact': 'It reported more orders.news.example.com · Wed Dec 9',
      'Related companies': 'Halden Cooling HLDNIt sells to the same builders.',
    });
  });

  it('Risks: what would end the idea, whose report is next, and how much the stock usually moves with what that word means', () => {
    show(ready('naturalTurn'), layout);
    openTab('risks');
    expect(text('[data-hub-plan-risk="wrongIf"]')).toBe('What could go wrongOrders fall in its next report.If that happens, the idea is wrong.CPVL reports next on Thu Jan 28.');
    expect(text('[data-hub-plan-risk="moves"]')).toBe('RiskAverage · Usually moves 1.8% in a dayRisk is how much the stock usually moves in a day, next to the rest of the list.');
    // The card beside the chart is still there, and still the only one of its name.
    expect(all('[data-hub-plan-part="wrongIf"]')).toHaveLength(1);
  });

  it('Evidence: the level in words with its counts, what it is not, and each source with its link and its day', () => {
    show(null, layout);
    openTab('evidence');
    expect(text('[data-hub-plan-evidence-level]')).toBe('Well supported · 6 sources, 4 from the last 30 days, 1 peerConfidence is how much research is behind a plan. It is not the odds of a profit.');
    expect([panel().querySelector('h3').textContent, all('[data-hub-plan-source]').map((el) => el.textContent)]).toEqual(['Sources', ['Orders grew by a third.news.example.com · Wed Dec 9', 'It names a new customer.filings.example.com']]);
    expect(all('[data-hub-plan-source] a').map((a) => [a.href, a.target, a.rel])).toEqual(SOURCES.map((s) => [s.link, '_blank', 'noopener noreferrer']));
  });

  it('Dates: the server\'s, the soonest first; one without its day is last', () => {
    show(ready('wrongIfDate'), layout);
    openTab('dates');
    const dates = () => all('[data-hub-plan-date]').map((el) => [el.dataset.hubPlanDate, ...[...el.children].map((x) => x.textContent)]);
    expect(dates()).toEqual([['wrongIf', day(ANSWERS.wrongIfDate.plan.wrongIfDate.date), 'What could go wrong', SAVED.wrongIf], ['nextCheck', 'Thu Feb 18', 'The next check', 'Whether orders are still rising.']]);
    show(ready('naturalTurn'), layout, { facts: { saved: { ...SAVED, nextCheck: { day: null, what: 'Whether orders are still rising.' } } } });
    openTab('dates');
    expect(dates()).toEqual([['report', 'Thu Jan 28', 'CPVL reports next on Thu Jan 28.'], ['nextCheck', 'The next check', 'Whether orders are still rising.']]);
    show(ready('naturalTurn'), layout, { facts: { saved: { ...SAVED, nextCheck: { day: '2027-01-05', what: null } } } });
    openTab('dates');
    expect(dates()).toEqual([['nextCheck', 'Tue Jan 5', 'The next check'], ['report', 'Thu Jan 28', 'CPVL reports next on Thu Jan 28.']]);
  });

  it('Dates: a report the server does not name a company for is not among them, nor one without its day', () => {
    const { naturalTurn } = ANSWERS;
    for (const nextReport of [{ ...naturalTurn.plan.nextReport, symbol: null }, { ...naturalTurn.plan.nextReport, date: null }, null]) {
      show({ status: 'ready', picture: { ...naturalTurn, plan: { ...naturalTurn.plan, nextReport } } }, layout);
      openTab('dates');
      expect(all('[data-hub-plan-date]').map((el) => el.dataset.hubPlanDate)).toEqual(['nextCheck']);
    }
  });

  it('the plan\'s story stands under the tabs whichever is open, and Follow and Stop stay on the page', () => {
    show(ready('T1'), layout);
    for (const key of TABS) {
      openTab(key);
      expect([text('[data-hub-plan-story]'), q('[data-hub-plan-action="stop"]') !== null, q('[data-hub-plan-tabs]').compareDocumentPosition(q('[data-hub-plan-story]')) & Node.DOCUMENT_POSITION_FOLLOWING]).toEqual(['Mon Dec 21 · You started following NRTL.', true, 4]);
    }
  });
});

describe.each(LAYOUTS)('a tab with nothing to show is not drawn, %s', (layout) => {
  beforeEach(() => { usual = layout; });
  const without = (over) => ({ facts: { ...FACTS, ...over } });
  it('each goes with what it holds, and the others stay', () => {
    const cases = [
      ['why', null, { facts: { saved: { ...SAVED, question: null, isTrue: null, sells: [], fact: null, peers: [] } } }],
      ['technical', null, {}],
      ['risks', null, { ...without({ saved: { ...SAVED, wrongIf: null } }), row: { risk: null } }],
      ['evidence', null, { ...without({ sources: [] }), row: { evidence: null } }],
      ['dates', null, without({ saved: { ...SAVED, nextCheck: null } })],
    ];
    for (const [gone, chart, more] of cases) {
      show(gone === 'technical' ? chart : ready('T1'), layout, more);
      expect(tabs(), gone).toEqual(TABS.filter((key) => key !== gone));
    }
  });
  it('one thing is enough for its tab', () => {
    const enough = [
      ...[['question', SAVED.question], ['isTrue', SAVED.isTrue], ['sells', SAVED.sells], ['fact', SAVED.fact], ['peers', SAVED.peers]].map(([key, value]) => ['why', { facts: { sources: [], saved: { ...NOTHING, [key]: value } } }]),
      ['risks', { facts: { sources: [], saved: { ...NOTHING, wrongIf: SAVED.wrongIf } } }], ['risks', { facts: { sources: [], saved: NOTHING }, row: { risk: ROW.risk } }],
      ['evidence', { facts: { sources: SOURCES, saved: NOTHING } }], ['evidence', { facts: { sources: [], saved: NOTHING }, row: { evidence: ROW.evidence } }],
      ['dates', { facts: { sources: [], saved: { ...NOTHING, nextCheck: SAVED.nextCheck } } }],
    ];
    for (const [key, { facts, row }] of enough) {
      show(null, layout, { facts, row: { risk: null, evidence: null, ...row } });
      expect([tabs(), opened()]).toEqual([[key], [[key], [key]]]);
      expect(panel().textContent.length).toBeGreaterThan(4);
    }
  });
  it('none has anything: no row of tabs at all; nor before the plan\'s facts are here, nor when they failed', () => {
    show(null, layout, { facts: { sources: [], saved: NOTHING }, row: { risk: null, evidence: null } });
    expect([q('[data-hub-plan-tabs]'), q('[role="tablist"]')]).toEqual([null, null]);
    show(ready('T1'), layout, { page: { status: 'loading', facts: null } });
    expect(q('[data-hub-plan-tabs]')).toBeNull();
    show(ready('T1'), layout, { page: { status: 'error', facts: null, error: { network: true } } });
    expect(q('[data-hub-plan-tabs]')).toBeNull();
  });
  it('Technical is there only with a chart to draw: not while it loads, when it failed or was refused, nor for a plan that has none', () => {
    const none = [null, { status: 'loading' }, { status: 'error' }, { status: 'refused', code: 'not_found' }, ...Object.keys(ANSWERS).filter((name) => !ANSWERS[name].candles).map(ready)];
    expect(none.length).toBeGreaterThan(8);
    for (const chart of none) { show(chart); expect(tabs(), JSON.stringify(chart)?.slice(0, 80)).toEqual(TABS.filter((key) => key !== 'technical')); }
  });
  it('whatever fact is missing, no tab has a hole in it', () => {
    // What each cannot be read without, and the service therefore never leaves out (src/services/directionPlansService.js), is kept.
    const cases = [
      ...eachLeftOut(SAVED, ['isTrue.text', 'fact.text', 'sells.0', 'sells.0.sells', 'peers.0']).map(([p, saved]) => [p, { saved: { ...saved, sells: saved.sells ?? [], peers: saved.peers ?? [] } }, {}]),
      ...eachLeftOut(SOURCES[0], ['text', 'link']).map(([p, first]) => [`sources.${p}`, { sources: [first, SOURCES[1]] }, {}]),
      ...eachLeftOut({ risk: ROW.risk, evidence: ROW.evidence }, ['risk.word', 'evidence.words', 'evidence.level']).map(([p, row]) => [p, {}, row]),
    ];
    expect(cases.map(([p]) => p)).toEqual(expect.arrayContaining(['question', 'isTrue.day', 'sells.1.name', 'fact.link', 'fact.day', 'wrongIf', 'nextCheck.day', 'nextCheck.what', 'sources.day', 'risk', 'risk.usualMove', 'evidence']));
    for (const [missing, facts, row] of cases) {
      // The chart has no part in it: none of these facts reaches the Technical tab.
      show(null, layout, { facts, row });
      for (const key of tabs()) { openTab(key); expect(holesIn(panel()), `${missing}, ${key}`).toEqual([]); }
    }
  });
});

describe.each(LAYOUTS)('which tab is open, %s', (layout) => {
  beforeEach(() => { usual = layout; });
  const again = (chart, more) => view.rerender(element(chart, layout, more));
  it('the chart comes later: its tab takes its place, and nobody is moved', () => {
    show({ status: 'loading' });
    again(ready('T1'));
    expect([tabs(), opened()[0]]).toEqual([TABS, ['why']]);
    show({ status: 'loading' });
    openTab('risks');
    again(ready('T1'));
    expect([tabs(), opened()]).toEqual([TABS, [['risks'], ['risks']]]);
  });
  it('nor when the tab that was open at first was not picked, and the chart\'s comes in before it', () => {
    const more = { facts: { saved: { ...SAVED, question: null, isTrue: null, sells: [], fact: null, peers: [] } } };
    show({ status: 'loading' }, layout, more);
    expect([tabs(), opened()[0]]).toEqual([['risks', 'evidence', 'dates'], ['risks']]);
    again(ready('T1'), more);
    expect([tabs(), opened()]).toEqual([['technical', 'risks', 'evidence', 'dates'], [['risks'], ['risks']]]);
  });
  it('the open one goes: the first is open in its place, and the one that comes back is open again', () => {
    show(ready('T1'));
    openTab('technical');
    again({ status: 'error' });
    expect(opened()).toEqual([['why'], ['why']]);
    again(ready('T1'));
    expect(opened()[0]).toEqual(['technical']);
  });
  it('Follow keeps it; another opening of a page starts at the first', () => {
    show(ready('T1'), layout, { page: { kind: 'choose' } });
    openTab('evidence');
    again(ready('T1'), { page: { kind: 'followed' } });
    expect(opened()[0]).toEqual(['evidence']);
    again(ready('T1'), { page: { opened: 2 } });
    expect(opened()[0]).toEqual(['why']);
  });
});

describe.each(LAYOUTS)('for a keyboard and a screen reader, %s', (layout) => {
  beforeEach(() => { usual = layout; });
  it('one tab stop; the arrows, Home and End go round the tabs that are there, and the focus with them', () => {
    // Without a chart: a partial row, so a tab's place is not its place in the full list.
    show(null);
    const here = tabs();
    expect(here).toEqual(['why', 'risks', 'evidence', 'dates']);
    const at = () => { const el = document.activeElement; expect(all('[data-hub-plan-tab]').map((x) => x.tabIndex)).toEqual(here.map((key) => (key === el.dataset.hubPlanTab ? 0 : -1))); expect(opened()[0]).toEqual([el.dataset.hubPlanTab]); return el.dataset.hubPlanTab; };
    q('[data-hub-plan-tab="why"]').focus();
    const went = ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'ArrowLeft'].map((key) => { expect(keyOn(document.activeElement, key)).toBe(true); return at(); });
    expect(went).toEqual(['risks', 'evidence', 'dates', 'why', 'dates', 'why', 'dates', 'evidence']);
  });
  it('a modified arrow is the browser\'s own, and any other key is not the row\'s', () => {
    show(null);
    q('[data-hub-plan-tab="why"]').focus();
    expect([keyOn(document.activeElement, 'ArrowRight', { altKey: true }), keyOn(document.activeElement, 'ArrowRight', { ctrlKey: true }), keyOn(document.activeElement, 'ArrowRight', { metaKey: true }), keyOn(document.activeElement, 'a'), opened()[0]]).toEqual([false, false, false, false, ['why']]);
  });
  it('the row has the plan\'s name, each tab names its panel, and the panel its tab', () => {
    show(ready('T1'));
    expect(q('[role="tablist"]').getAttribute('aria-label')).toBe('Northline Grid · NRTL');
    for (const key of TABS) {
      openTab(key);
      const tab = q(`[data-hub-plan-tab="${key}"]`);
      expect([panel().getAttribute('role'), panel().tabIndex, panel().id === tab.getAttribute('aria-controls'), panel().getAttribute('aria-labelledby') === tab.id, tab.id.length > 4]).toEqual(['tabpanel', 0, true, true, true]);
    }
    expect(new Set(all('[id]').map((el) => el.id)).size).toBe(all('[id]').length);
  });
  it('while the pattern plays the tabs step back with the head, by a rule and nothing else', () => {
    show(ready('T1'));
    // With reduced motion nothing runs, so there is no such rule on the page.
    press('[data-hub-plan-play]');
    expect(all('style').map((el) => el.textContent).join('')).not.toContain('opacity');
    expect([tabs(), opened()[0]]).toEqual([TABS, ['why']]);
  });
});

// ── Technical ───────────────────────────────────────────────────────────────

const DRAWN = Object.keys(ANSWERS).filter((name) => ANSWERS[name].candles);
const PLAYS = DRAWN.filter((name) => ANSWERS[name].pattern);
const technical = (name, layout, more) => { show(ready(name), layout, more); openTab('technical'); };
const chart = () => q('[data-hub-plan-levels-chart]');
const tags = () => Object.fromEntries([...chart().querySelectorAll('[data-hub-plan-tag]')].map((el) => [el.dataset.hubPlanTag, el.textContent]));
const switches = () => all('[data-hub-plan-switch]').map((el) => [el.dataset.hubPlanSwitch, el.textContent, el.getAttribute('aria-pressed')]);
const toggle = (key) => press(`[data-hub-plan-switch="${key}"]`);
const lines = () => [...chart().querySelectorAll('svg path')].map((el) => el.getAttribute('d'));
const ring = () => { const el = chart().querySelector('[data-hub-plan-mark]'); return el && [Number(el.dataset.hubPlanMark), Number(el.dataset.hubPlanMarkAt), el.dataset.hubPlanMarkTone]; };
const pressed = () => all('[data-hub-plan-pick][aria-pressed="true"]').map((el) => Number(el.dataset.hubPlanPick));

describe.each(LAYOUTS)('Technical, %s', (layout) => {
  it.each(DRAWN)('%s: every candle, and each level the server sent with its own words; nothing it did not send', (name) => {
    const picture = ANSWERS[name];
    technical(name, layout);
    const { levels, latest, plan } = picture;
    const has = (level) => level.value !== null;
    expect(chart().querySelectorAll('[data-hub-plan-candle]')).toHaveLength(60);
    expect(tags()).toEqual({
      ...(has(levels.target) ? { target: `Target${levels.target.text}` } : null), ...(has(levels.stop) ? { stop: `Stop${levels.stop.text}` } : null),
      close: `Last close${latest.close.text}`,
      ...(has(latest.sma20) ? { sma20: `20-day average${latest.sma20.text}` } : null), ...(has(latest.sma50) ? { sma50: `50-day average${latest.sma50.text}` } : null),
      high20: `20-session high${levels.high20.text}`, low20: `20-session low${levels.low20.text}`, ...(plan.wrongIf.level !== null ? { wrong: plan.wrongIf.text } : null),
    });
    expect(switches()).toEqual([
      ...(has(levels.stop) || has(levels.target) ? [['levels', 'Stop and target', 'true']] : []), ['averages', 'Averages', 'true'], ['reach', '20-session high and low', 'true'],
    ]);
  });

  it('each switch takes its own group off the chart, and puts it back; nothing else on it moves', () => {
    technical('wrongIfPrice', layout);
    const whole = [tags(), lines(), [...chart().querySelectorAll('[data-hub-plan-candle] rect')].map((el) => el.getAttribute('y'))];
    const groups = { levels: ['target', 'stop'], averages: ['sma20', 'sma50'], reach: ['high20', 'low20'] };
    const drawnBy = chartOf(ANSWERS.wrongIfPrice, { phone: layout === 'phone', technical: true });
    for (const [key, own] of Object.entries(groups)) {
      toggle(key);
      expect(switches().map(([k, , on]) => [k, on])).toEqual(Object.keys(groups).map((k) => [k, String(k !== key)]));
      expect(Object.keys(tags())).toEqual(Object.keys(whole[0]).filter((tag) => !own.includes(tag)));
      expect([chart().querySelectorAll('[data-hub-plan-level]').length, lines().some((d) => d === `M${drawnBy.high20.x} ${drawnBy.high20.y}L1000 ${drawnBy.high20.y}`)]).toEqual([key === 'levels' ? 0 : 2, key !== 'reach']);
      expect([...chart().querySelectorAll('[data-hub-plan-candle] rect')].map((el) => el.getAttribute('y'))).toEqual(whole[2]);
      toggle(key);
      expect([tags(), lines()]).toEqual(whole.slice(0, 2));
    }
    // Nor do the tags of the others: each stands where it stood with every group on.
    const places = () => Object.fromEntries([...chart().querySelectorAll('[data-hub-plan-tag]')].map((el) => [el.dataset.hubPlanTag, el.style.top]));
    const stood = places();
    expect(new Set(Object.values(stood)).size).toBe(8);
    for (const [key, own] of Object.entries(groups)) {
      toggle(key);
      expect(places()).toEqual(Object.fromEntries(Object.entries(stood).filter(([tag]) => !own.includes(tag))));
      toggle(key);
    }
    // All of them off: the candles, the last close and the plan's own price stay.
    for (const key of Object.keys(groups)) toggle(key);
    expect(Object.keys(tags()).sort()).toEqual(['close', 'wrong']);
    // The switches are this chart's: the plan's own above keeps its levels.
    expect(q('[data-hub-plan-price-chart]').querySelectorAll('[data-hub-plan-level]')).toHaveLength(2);
  });

  it('the highest and the lowest of the 20 sessions are drawn from the day each was set', () => {
    technical('T1', layout);
    const made = chartOf(ANSWERS.T1, { phone: layout === 'phone', technical: true });
    for (const key of ['high20', 'low20']) {
      expect(lines()).toContain(`M${made[key].x} ${made[key].y}L1000 ${made[key].y}`);
      expect(made[key].x).toBe(made.candles[placeOf(ANSWERS.T1.candles.days, ANSWERS.T1.levels[key].day)].x);
    }
  });

  it.each(DRAWN)('%s: the list of key levels, the highest first, each as the server wrote it', (name) => {
    const picture = ANSWERS[name];
    technical(name, layout);
    const { levels, latest, plan, tiles, night } = picture;
    const says = {
      target: ['Target', tiles.target, levels.target.text], stop: ['Stop', tiles.stop, levels.stop.text], close: ['Last close', day(night), latest.close.text],
      sma20: ['20-day average', null, latest.sma20.text], sma50: ['50-day average', null, latest.sma50.text],
      high20: ['20-session high', day(levels.high20.day), levels.high20.text], low20: ['20-session low', day(levels.low20.day), levels.low20.text],
      wrong: [plan.wrongIf.direction === 'rises' ? 'Above here the idea is wrong' : 'Below here the idea is wrong', null, plan.wrongIf.text],
    };
    expect(all('[data-hub-plan-key-level]').map((el) => [el.dataset.hubPlanKeyLevel, el.textContent])).toEqual(levelsInOrder(picture).map((key) => [key, says[key].filter(Boolean).join('')]));
    expect([text('[data-hub-plan-key-levels] h3'), text('[data-hub-plan-key-levels] p')]).toEqual(['Key levels', 'The plan\'s and the pattern\'s own numbers.']);
  });

  it.each(PLAYS)('%s: the pattern\'s name, its answer and its steps, as sent; the step it plays to has its ring at first', (name) => {
    const picture = ANSWERS[name];
    technical(name, layout);
    expect([text('[data-hub-plan-pattern] h3'), text('[data-hub-plan-answer]')]).toEqual([picture.title, picture.answerWord]);
    const rows = all('[data-hub-plan-pattern-step]');
    expect(rows).toHaveLength(picture.steps.length);
    picture.steps.forEach((step, at) => {
      const words = rows[at].textContent;
      expect([rows[at].querySelector('[data-hub-plan-holds]')?.textContent ?? null, words.includes(step.heading), words.includes(step.line ?? '')]).toEqual([{ true: 'Holds', false: 'Does not hold', null: null }[step.holds], true, true]);
      // A button only when there is a day to put its ring on.
      const place = placeOf(picture.candles.days, step.day);
      expect(rows[at].querySelector('button') !== null).toBe(place >= 0);
      if (place < 0) return;
      const last = picture.steps[picture.through - 1].number;
      if (pressed()[0] !== step.number) press(rows[at].querySelector('button'));
      expect([pressed(), ring()], `${name} ${step.number}, last ${last}`).toEqual([[step.number], [step.number, place, { true: 'gold', false: 'neg', null: 'ink2' }[step.holds]]]);
    });
    technical(name, layout);
    const last = picture.steps[picture.through - 1];
    const place = placeOf(picture.candles.days, last.day);
    expect([pressed(), ring()?.[0] ?? null]).toEqual(place >= 0 ? [[last.number], last.number] : [[], null]);
    // And only the step with the ring stands out in the list.
    const marked = all('[data-hub-plan-pattern-step]').filter((el) => el.firstElementChild.style.background !== 'transparent').map((el) => Number(el.dataset.hubPlanPatternStep));
    expect(marked).toEqual(place >= 0 ? [last.number] : []);
  });

  it('what the player switched, and the step they picked, are as they left them when they come back to the tab; another opening starts anew', () => {
    technical('T1', layout);
    const atFirst = [switches(), pressed(), tags()];
    toggle('averages');
    press('[data-hub-plan-pick="3"]');
    const left = [switches(), pressed(), ring(), tags()];
    expect([left[0].map(([, , on]) => on), left[1], 'sma20' in left[3]]).toEqual([['true', 'false', 'true'], [3], false]);
    openTab('risks');
    expect(q('[data-hub-plan-levels-chart]')).toBeNull();
    openTab('technical');
    expect([switches(), pressed(), ring(), tags()]).toEqual(left);
    // A ring that was taken off stays off.
    press('[data-hub-plan-pick="3"]');
    openTab('why');
    openTab('technical');
    expect([pressed(), ring()]).toEqual([[], null]);
    technical('T1', layout);
    expect([switches(), pressed(), tags()]).toEqual(atFirst);
  });

  it('a switch keeps its focus ring inside itself: on the phone the row scrolls, and would cut one outside', () => {
    technical('T1', layout);
    const row = q('[data-hub-plan-switch]').parentElement;
    expect(row.style.overflowX).toBe(layout === 'phone' ? 'auto' : '');
    expect(all('[data-hub-plan-switch]').map((el) => el.hasAttribute('data-hub-inset-focus'))).toEqual([true, true, true]);
  });

  it('one ring at a time, and a second press takes it off', () => {
    technical('T1', layout);
    press('[data-hub-plan-pick="3"]');
    expect([pressed(), chart().querySelectorAll('[data-hub-plan-mark]').length]).toEqual([[3], 1]);
    press('[data-hub-plan-pick="3"]');
    expect([pressed(), ring()]).toEqual([[], null]);
    // The plan's own chart has none of it, and did not start to play.
    expect([q('[data-hub-plan-price-chart]').dataset.hubPlanPriceChart, q('[data-hub-plan-price-chart] [data-hub-plan-mark]')]).toEqual(['rest', null]);
  });

  it('with no pattern to show there is no card for one: the chart and its levels are there', () => {
    technical('T7', layout);
    expect([q('[data-hub-plan-pattern]'), chart() !== null, all('[data-hub-plan-key-level]').length, ring()]).toEqual([null, true, 5, null]);
  });

  it('a step that was not judged says what it waits for, has no word, and adds nothing to the chart but its ring', () => {
    technical('coverNotKnown', layout);
    const step = ANSWERS.coverNotKnown.steps.find((s) => s.holds === null);
    const row = q(`[data-hub-plan-pattern-step="${step.number}"]`);
    expect([row.querySelector('[data-hub-plan-holds]'), row.textContent.includes(step.line)]).toEqual([null, true]);
    const sector = (holds) => { const picture = { ...ANSWERS.T1, steps: ANSWERS.T1.steps.map((s) => (s.check === 'ahead_of_sector_fund' ? { ...s, holds } : s)) }; show(ready(picture), layout); openTab('technical'); return all('[data-hub-plan-pattern] [data-hub-plan-beside]').length; };
    const own = ANSWERS.D1.steps.find((s) => s.check === 'ahead_of_sector_fund');
    expect(own).toBeTruthy();
    const besides = (holds) => { show(ready({ ...ANSWERS.D1, steps: ANSWERS.D1.steps.map((s) => (s === own ? { ...s, holds } : s)) }), layout); openTab('technical'); return all('[data-hub-plan-pattern] [data-hub-plan-beside]').length; };
    expect([besides(true), besides(false), besides(null), sector(true)]).toEqual([1, 1, 0, 0]);
    // One with a day has its ring there, in neither color, and the average it is about is not made to stand out.
    const touch = ANSWERS.T1.steps.find((s) => s.check === 'pullback_touch');
    const strokes = (holds) => {
      show(ready({ ...ANSWERS.T1, steps: ANSWERS.T1.steps.map((s) => (s === touch ? { ...s, holds } : s)) }), layout);
      openTab('technical');
      press(`[data-hub-plan-pick="${touch.number}"]`);
      return [ring()[2], [...chart().querySelectorAll('svg path')].filter((el) => el.getAttribute('stroke-width') === '3.4').length];
    };
    expect([strokes(true), strokes(null)]).toEqual([['gold', 1], ['ink2', 0]]);
  });

  it('the chart is first; on the phone the pattern comes before the list of levels, and on the wide layout it stands beside the two', () => {
    technical('T1', layout);
    const parts6 = ['[data-hub-plan-technical-chart]', '[data-hub-plan-pattern]', '[data-hub-plan-key-levels]'].map(q);
    const inOrder = [...parts6].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).map((el) => parts6.indexOf(el));
    expect(inOrder).toEqual(layout === 'phone' ? [0, 1, 2] : [0, 2, 1]);
    expect(parts6[0].parentElement === parts6[1].parentElement).toBe(layout === 'phone');
    expect(parts6[0].parentElement).toBe(parts6[2].parentElement);
  });

  it.each(PLAYS)('%s: the server\'s labels are on the pattern\'s card', (name) => {
    technical(name, layout);
    expect(all('[data-hub-plan-pattern] [data-hub-plan-labels] span').map((el) => el.textContent)).toEqual(ANSWERS[name].labels);
  });
});

describe('(c) every number a player reads in a tab is the server\'s own words', () => {
  function numbersIn(root) {
    const out = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) out.push(walk.currentNode.data);
    for (const el of root.querySelectorAll('*')) for (const name of ['aria-label', 'title', 'alt']) if (el.hasAttribute(name)) out.push(el.getAttribute(name));
    return [...new Set(out.map((s) => s.trim()).filter((s) => /\d/.test(s)))];
  }
  function allowedOf(picture) {
    const { levels, latest, plan, tiles, night, steps, candles: { days }, fund } = picture;
    return new Set([
      ...Object.values(levels).map((l) => l?.text), ...Object.values(latest).map((l) => l?.text), plan.wrongIf.text, ...Object.values(tiles), picture.title,
      ...steps.flatMap((s) => [String(s.number), s.heading, s.line]), fund?.symbol,
      WORDS.average(20), WORDS.average(50), WORDS.high(20), WORDS.low(20), WORDS.highAndLow(20), WORDS.label(ROW.name, 60, day(days.at(-1).date)),
      ...[night, levels.high20.day, levels.low20.day, SAVED.isTrue.day, SAVED.fact.day, SAVED.nextCheck.day, SOURCES[0].day, plan.wrongIfDate.date, plan.nextReport.date].filter(Boolean).map(day),
      plan.nextReport.date && WORDS.reports(plan.nextReport.symbol, day(plan.nextReport.date)), `${ROW.risk.word} · ${ROW.risk.usualMove}`, `· ${ROW.evidence.counts}`,
    ].filter(Boolean));
  }
  it.each(DRAWN)('%s: each tab, on both layouts, and each step in turn', (name) => {
    const picture = ANSWERS[name];
    const allowed = allowedOf(picture);
    let read = 0;
    for (const layout of LAYOUTS) {
      show(ready(name), layout);
      for (const key of tabs()) {
        openTab(key);
        const found = numbersIn(q('[data-hub-plan-tabs]'));
        read += found.length;
        expect(found.filter((s) => !allowed.has(s)), key).toEqual([]);
        for (const pick of all('[data-hub-plan-pick]')) { press(pick); expect(numbersIn(q('[data-hub-plan-tabs]')).filter((s) => !allowed.has(s))).toEqual([]); }
      }
    }
    expect(read).toBeGreaterThan(20);
  });
  it('the check bites: a price the answer sends as a number alone is not one of them', () => {
    const allowed = allowedOf(ANSWERS.T1);
    const { high } = ANSWERS.T1.candles.days[20];
    for (const stray of [`$${high.toFixed(2)}`, String(high), String(ANSWERS.T1.levels.high20.value), '+8.0%', '-0.1%', '6 sources']) expect(allowed.has(stray), stray).toBe(false);
  });
});

describe('what the server holds is text, and is drawn as it came', () => {
  it('no markup, and no link but a web address\'s', () => {
    const odd = '<b>bold</b>';
    show(null, 'desktop', { facts: { sources: [{ text: odd, link: 'https://x.example/a', day: null, symbol: null }], saved: { ...SAVED, question: odd, isTrue: { text: odd, day: null }, sells: [{ symbol: odd, name: odd, sells: odd }], wrongIf: odd, nextCheck: { day: null, what: odd } } } });
    for (const key of tabs()) { openTab(key); expect([panel().querySelectorAll('b,script,img').length, panel().textContent.includes(odd)], key).toEqual([0, true]); }
  });
  it('with no claim that a source showed there is no such heading, and no word that one is missing', () => {
    show(ready('T1'), 'desktop', { facts: { saved: { ...SAVED, isTrue: null } } });
    expect(Object.keys(parts())).toEqual(['The question', 'What it sells', 'A dated fact', 'Related companies']);
  });
  it('no line of the tabs promises, scores or sells anything', () => {
    show(ready('T1'));
    for (const key of TABS) { openTab(key); expect(panel().textContent).not.toMatch(/guarantee|will rise|buy now|win rate|score|%\s*chance/i); }
  });
});
