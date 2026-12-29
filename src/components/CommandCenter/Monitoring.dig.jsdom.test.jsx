// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.dig.jsdom.test.jsx
//
// Monitoring in tabs — THE DIG DEEPER TAB (sections/MonitorDig.jsx) and THE FIRST SLIDE'S PICTURES (sections/MonitorPicture.jsx) IN THE OPEN ROW, from
// the server's own answers: what is drawn, what a press does and what is read aloud. What the tab says is hub/monitorDigModel.js's test, which pictures
// a plan has hub/monitorPictures.js's, and where they stand hub/monitorDrawings.js's.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: () => null }));

import * as service from '../../services/directionPlansService';
import { go, here, openRow, press, said, sizedButtons, slide } from './__fixtures__/monitoringKit';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { all, holesIn, q, textOf } from './__fixtures__/plansHubKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { worlds: W } = await readWorlds(service, net);
const row = openRow();
const STOCK = 'Quanta Services';

/** The row with its Dig Deeper tab open. */
const show = (name, more) => { row.show(typeof name === 'string' ? W[name] : name, more); press('[data-hub-monitor-tab="dig"]'); };
const openTab = () => q('[role="tab"][aria-selected="true"]').dataset.hubMonitorTab;
const sources = () => [...slide('sources').querySelectorAll('[data-hub-dig-source]')];

let errors;
beforeEach(() => { row.reset(); errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  row.close();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

describe('the tab', () => {
  it('has two slides and opens on the first; no button in it digs', () => {
    show('quiet');
    expect([openTab(), here(), all('[data-hub-monitor-name]').map((el) => el.textContent), textOf('[role="tabpanel"] [aria-live="polite"]')]).toEqual(['dig', ['open'], ['Still open', 'What the research stands on'], 'Still open, 1 of 2']);
    expect([slide('open').querySelectorAll('button').length, sources().length]).toEqual([0, 4]);
  });
  it('the word beside the agent leads to it from another tab and from its second slide, with the open part said there', () => {
    row.show(W.quiet);
    press('[data-hub-monitor-word="open"]');
    expect([openTab(), here(), said('open')]).toEqual(['dig', ['open'], 'No source yet shows this part of the idea: "Data centers are running short of power."']);
    go('sources');
    press('[data-hub-monitor-word="open"]');
    expect(here()).toEqual(['open']);
  });
});

describe('what is still open', () => {
  const gap = () => { const svg = slide('open').querySelector('[data-hub-dig-gap]'); return [svg.dataset.hubDigGap, svg.getAttribute('aria-hidden'), [...svg.querySelectorAll('[data-hub-dig-drawn]')].map((el) => el.dataset.hubDigDrawn)]; };
  /** The wires and the circles with a dashed edge: what is marked as open. */
  const dashed = () => slide('open').querySelectorAll('[stroke-dasharray]').length;
  it('two pictures with the open part\'s mark between them, and one sentence under it', () => {
    show('parts_second_open');
    expect([gap(), dashed(), said('open')]).toEqual([['open', 'true', ['data-centers-and-cell-towers', 'building-crews']], 1, `How it reaches ${STOCK}.Not supported yet.`.replace('.Not', '. Not')]);
    show('parts_shown');
    expect([gap()[0], dashed(), said('open')]).toEqual(['sourced', 0, 'Every part of the idea has a source.']);
  });
  it('a plan with no part has its mark and its own open question', () => {
    show('parts_none');
    expect([gap(), said('open')]).toEqual([['open', 'true', ['building-crews']], 'The open question: Will the backlog keep growing?']);
  });
  it('parts that could not be read have no picture, and say so in its place', () => {
    show({ ...W.quiet, panel: { ...W.quiet.panel, parts: null } });
    expect([slide('open').querySelector('svg'), slide('open').textContent]).toEqual([null, 'Still openNot known this time']);
  });
});

describe('what the research stands on', () => {
  it('a source is a pressed button that says in the box what it was cited for, its site and its day; it is no link', () => {
    show('quiet');
    go('sources');
    expect(sources().map((el) => el.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false']);
    expect(said('sources')).toBe(`About ${STOCK} · Companies around it. utilitybrief.example, Wed Dec 9. It was there when you made the plan.`);
    press(sources()[3]);
    expect(sources().map((el) => el.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true']);
    expect(said('sources')).toBe('The plan\'s test · The open question. orderbook.example, Fri Dec 18. It was there when you made the plan.');
    expect(slide('sources').querySelectorAll('a').length).toBe(0);
    // What the others would say only holds its room.
    expect([...slide('sources').querySelectorAll('[data-hub-monitor-reading] p[aria-hidden]')]).toHaveLength(4);
  });
  it('two columns on a wide row, one on a phone', () => {
    const columns = () => sources()[0].parentElement.style.gridTemplateColumns;
    show('quiet');
    expect(columns()).toBe('repeat(2, minmax(0, 1fr))');
    show('quiet', { width: 362 });
    expect(columns()).toBe('repeat(1, minmax(0, 1fr))');
  });
  it('no source, and sources that could not be read, each say so and have no box', () => {
    show('sources_none');
    expect([slide('sources').textContent, sources().length]).toEqual(['What the research stands onNo source counts toward this plan yet.', 0]);
    show('not_read');
    expect([slide('sources').textContent, slide('sources').querySelector('[data-hub-monitor-reading]')]).toEqual(['What the research stands onNot known this time', null]);
  });
  it('a source cited for what has no word here has its day and its site alone, on its button and in the box', () => {
    const [source] = W.quiet.panel.sources;
    show({ ...W.quiet, panel: { ...W.quiet.panel, sources: [{ ...source, parts: ['a_new_one'] }] } });
    go('sources');
    expect([sources().map((el) => [el.childElementCount, el.textContent]), said('sources')]).toEqual([[[1, 'Dec 9 · utilitybrief.example']], 'utilitybrief.example, Wed Dec 9. It was there when you made the plan.']);
  });
  it('a panel that was read again with fewer sources says one that is still there', () => {
    show('quiet');
    go('sources');
    press(sources()[3]);
    row.again(W.sources_one);
    expect([sources().map((el) => el.getAttribute('aria-pressed')), said('sources')]).toEqual([['true'], 'A fact in the plan. gridwork.example, Mon Dec 14. It was there when you made the plan.']);
  });
});

it.each(Object.keys(W).flatMap((name) => [[name, 292], [name, 932]]))('%s at %i px: both slides whole, everything drawn is silent, every button has a name and none a size of its own', (name, width) => {
  show(name, { width });
  expect(all('[data-hub-monitor-slide]').map((el) => el.dataset.hubMonitorSlide)).toEqual(['open', 'sources']);
  expect(holesIn(document.body)).toEqual([]);
  expect(all('svg').filter((el) => !el.closest('[aria-hidden="true"]'))).toEqual([]);
  expect(all('button').filter((el) => !(el.getAttribute('aria-label') ?? el.textContent.trim()))).toEqual([]);
  expect([sizedButtons(), all('[data-hub-monitor-title]').map((el) => el.textContent)]).toEqual([[], ['Still open', 'What the research stands on']]);
  expect(document.body.textContent).not.toMatch(/\bis (?:looking|working|reading|checking|thinking)\b/);
});

// ── the first slide's pictures ──────────────────────────────────────────────

describe('the idea\'s pictures', () => {
  const drawn = () => [...slide('idea').querySelectorAll('[data-hub-monitor-drawn]')].map((el) => el.dataset.hubMonitorDrawn);
  const names = () => [...slide('idea').querySelectorAll('[data-hub-monitor-happening], [data-hub-monitor-company]')].map((el) => el.textContent);
  it.each([
    ['quiet', ['data-centers-and-cell-towers', 'electric-utilities', 'building-crews'], ['Data centers', 'Power lines', STOCK]],
    ['parts_one', ['electric-grid-equipment', 'building-crews'], ['Grid equipment', STOCK]],
    ['parts_none', ['building-crews'], [STOCK]],
    ['contrarian', ['data-centers-and-cell-towers', 'mobile-and-home-internet'], ['Data centers', 'Cisco Systems']],
  ])('%s: what is happening, then the company, each over its name', (name, pictures, called) => {
    for (const width of [292, 362, 772, 932]) { row.show(W[name], { width }); expect([drawn(), names()], `${width}`).toEqual([pictures, called]); }
  });
  it('the drawing is silent and its names are read; only the company can be pressed, and a name on a phone takes two lines at most', () => {
    row.show(W.quiet, { width: 362 });
    const [centers, , company] = [...slide('idea').querySelectorAll('[data-hub-monitor-happening], [data-hub-monitor-company]')];
    expect([slide('idea').querySelector('svg').getAttribute('aria-hidden'), centers.tagName, company.tagName, centers.closest('[aria-hidden]')]).toEqual(['true', 'SPAN', 'BUTTON', null]);
    expect([centers.firstElementChild.style.WebkitLineClamp, company.lastElementChild.style.WebkitLineClamp]).toEqual(['2', '2']);
    row.show(W.quiet, { width: 932 });
    expect(q('[data-hub-monitor-company]').lastElementChild.style.whiteSpace).toBe('nowrap');
  });
  it('every shape has its own colors: none is a token\'s name that a paint attribute cannot read', () => {
    row.show(W.quiet);
    const paints = [...slide('idea').querySelectorAll('[data-hub-monitor-drawn] *')].flatMap((el) => [el.getAttribute('fill'), el.getAttribute('stroke')]).filter(Boolean);
    expect(paints.length).toBeGreaterThan(50);
    expect(paints.filter((paint) => !/^(?:#[0-9a-f]{6}|none)$/.test(paint))).toEqual([]);
  });
});
