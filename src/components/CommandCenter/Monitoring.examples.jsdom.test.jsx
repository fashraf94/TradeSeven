// @vitest-environment jsdom
//
// src/components/CommandCenter/Monitoring.examples.jsdom.test.jsx
//
// Monitoring in tabs — EVERY EXAMPLE THE SERVER MAKES (__fixtures__/monitoringAnswers.json), drawn as an open row on the narrowest phone and on a
// wide row. What must hold for all of them: the slides are the ones its plan has, each stored line is there whole, every label that was sent
// is, a fact that was not sent leaves no hole, nothing says that the agent is at work now, and everything that can be pressed has a name.

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));
vi.mock('../AgentForm/AgentForm', () => ({ default: () => null }));

import * as service from '../../services/directionPlansService';
import { here, openRow, press, said, sizedButtons, slide } from './__fixtures__/monitoringKit';
import { readWorlds } from './__fixtures__/monitoringWorlds';
import { all, holesIn, q } from './__fixtures__/plansHubKit';
import { planSlidesOf } from './hub/monitorModel';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { worlds: W, answers: A } = await readWorlds(service, net);
const row = openRow();

let errors;
beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => {
  row.close();
  expect(errors.mock.calls.map(([line]) => String(line).slice(0, 200))).toEqual([]);
  vi.restoreAllMocks();
});

/** Everything on the screen that a screen reader cannot be given, and every control without a name. */
const unnamed = () => [
  ...all('svg').filter((el) => !el.closest('[aria-hidden="true"]')),
  ...all('button').filter((el) => !(el.getAttribute('aria-label') ?? el.getAttribute('aria-labelledby') ?? el.textContent.trim())),
  ...all('[aria-labelledby]').filter((el) => el.getAttribute('aria-labelledby').split(' ').some((id) => !document.getElementById(id)?.textContent)),
].map((el) => el.outerHTML.slice(0, 160));

/** An answer of the player leaves a panel of its own: each is drawn as an example too. */
const EXAMPLES = [...Object.entries(W), ...Object.entries(A).map(([name, { panel }]) => [`after ${name}`, { ...W.quiet, panel }])];

it.each(EXAMPLES.flatMap(([name, world]) => [[name, 292, world], [name, 932, world]]))('%s at %i px', (_name, width, world) => {
  const { panel } = world;
  row.show(world, { width });
  expect(all('[data-hub-monitor-slide]').map((el) => el.dataset.hubMonitorSlide)).toEqual(planSlidesOf(panel).map((one) => one.id));
  expect(here()).toEqual(['idea']);
  expect(holesIn(document.body)).toEqual([]);
  expect(unnamed()).toEqual([]);
  expect(sizedButtons()).toEqual([]);
  expect(all('[data-hub-monitor-title]').filter((el) => el.textContent === '')).toEqual([]);
  // The plan's own test, whole.
  expect(said('wrong')).toContain(panel.test.line);
  // What the company sells is the row's own line, whole, on a press; a row without one shows none, whatever the panel holds.
  const [company, sent] = [q('[data-hub-monitor-company]'), panel.parts?.link?.sells ?? null];
  // Its name has one size, whether it can be pressed or not. Three pictures on the narrowest phone leave each name a little less.
  expect(company.lastElementChild.style.fontSize).toBe(width === 932 ? '14px' : all('[data-hub-monitor-drawn]').length === 3 ? '12px' : '13px');
  if (world.row.sells) { press(company); expect(said('idea')).toBe(world.row.sells); } else expect([company.tagName, sent !== null && slide('idea').textContent.includes(sent)]).toEqual(['SPAN', false]);
  // The archetype's line, whole, and never without its labels, on its card and beside the agent.
  const labels = panel.scan?.labels ?? [];
  expect(all('[data-hub-answer="worth"] [data-hub-monitor-label]').map((el) => el.textContent)).toEqual(labels);
  if (q('[data-hub-monitor-word="scan"]')) expect(all('[data-hub-monitor-caption] [data-hub-monitor-label]').map((el) => el.textContent)).toEqual(labels);
  if (panel.scan?.line) { press('[data-hub-answer-press="worth"]'); expect(said('check')).toContain(panel.scan.line); }
  // The replay's button only where the server has one to send.
  expect(q('[data-hub-answer="worth"] [data-hub-replay-door]') !== null).toBe(panel.pattern?.replay === true && panel.ended === null);
  // The check's own stored line, whole; one that says a check will come again is not said once the plan has ended.
  press('[data-hub-answer-press="wrong"]');
  if (panel.update?.current && panel.update.line) expect(said('check').includes(panel.update.line.text)).toBe(!(panel.ended && panel.update.result === 'data_gap'));
  expect(document.body.textContent).not.toMatch(/\bis (?:looking|working|reading|checking|thinking)\b/);
});
