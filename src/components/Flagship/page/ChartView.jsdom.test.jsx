// @vitest-environment jsdom
//
// src/components/Flagship/page/ChartView.jsdom.test.jsx
//
// The app's chart comes in a file of its own, over a network that may be gone
// for a moment. Then the page says so, and asks for the file again when the
// player does. (What the chart is given, and a chart that cannot be drawn, are
// in ../screens.jsdom.test.jsx.)

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

const file = vi.hoisted(() => ({ asked: 0, gone: 2 }));
vi.mock('../../Research/StockChart', () => {
  file.asked += 1;
  if (file.asked <= file.gone) throw new Error('503');
  return { default: () => <p>the candles</p> };
});

import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { pageModel } from '../model/pageModel';
import { START } from '../uiState';
import ChartView from './ChartView';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it('a chart whose file did not come is asked for again, as often as the player wants', async () => {
  const facts = createSampleGame({ startAt: 'monday' }).snapshot(), page = pageModel(facts, 'GEV', START), caught = vi.fn(), host = document.createElement('div');
  const root = createRoot(host, { onCaughtError: caught }), settled = () => act(async () => { await vi.dynamicImportSettled(); });
  const says = () => [host.querySelector('[role="status"]')?.textContent, host.textContent.includes('the candles'), host.textContent.includes('On its chart today')], again = () => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Try again');
  await act(async () => { root.render(<ChartView facts={facts} page={page} />); });
  await settled();
  for (const asked of [1, 2]) {
    expect([file.asked, says()]).toEqual([asked, ['The chart did not load', false, true]]);
    act(() => { again().click(); });
    expect(says()).toEqual(['Loading the chart', false, true]);
    await settled();
  }
  expect([file.asked, says(), again()]).toEqual([3, [undefined, true, true], undefined]);
  expect(caught).toHaveBeenCalledTimes(2);
  act(() => root.unmount());
});
