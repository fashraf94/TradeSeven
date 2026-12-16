// @vitest-environment jsdom
//
// CorrelationLab — "Explain this read" explains ONLY the read on screen
// (prompt B). A real mount with clicks (createRoot + act): the smoke file renders
// to a string with no effects and no clicks, and every row here needs both.
// The network is one mocked fetchWithAuth; nothing leaves the process.
//
// What the rows pin (founder rulings C and D, the approved lines):
//   • the request names the read by its meta.contractHash (the binding the
//     narrator checks before its cache and before the model);
//   • the button shows only when the read carries that hash and is not partial;
//     a partial read shows the approved line instead;
//   • an explanation that arrives after a newer run began is dropped;
//   • a 409 result_mismatch shows the approved line; every other failure keeps
//     today's line.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const net = vi.hoisted(() => ({ calls: [], answer: null }));
const flags = vi.hoisted(() => ({ narration: true }));

// Firebase config throws at module load without env (the smoke file's idiom);
// the two source hooks read Firestore — neither is under test here.
vi.mock('../../firebase/config', () => ({ auth: {}, db: {}, default: {} }));
vi.mock('../../hooks/useWatchlistGroup', () => ({ default: () => null }));
vi.mock('../../hooks/useAgentBookGroup', () => ({ default: () => null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: (url, opts) => {
    const body = JSON.parse(opts.body);
    net.calls.push([String(url), body]);
    return net.answer(String(url), body);
  },
}));
// The rows hold with the narration flag ON (its live value today); pinned here so
// they keep meaning the same thing if the flag is ever rolled back. One row turns
// it OFF (the rollback) through the getter.
vi.mock('../../config/featureFlags', async (importOriginal) => ({
  ...(await importOriginal()),
  get CORRELATION_NARRATION_ENABLED() { return flags.narration; },
}));

import CorrelationLab from './CorrelationLab.jsx';

const PARTIAL_LINE = 'Explanations are for full reads. Run it again when every stock loads.';
const MISMATCH_LINE = 'This read has changed. Run it again, then ask for the explanation.';
const ERROR_LINE = 'Couldn’t explain this read right now.';
const EXPLAIN = 'Explain this read';

// A minimal deep-dive payload: every field the results view reads, nothing more.
function deepDive({ partial = false, contractHash, corr20 = 0.5, docId = 'a'.repeat(40) } = {}) {
  return {
    meta: {
      group: ['XOM', 'CVX', 'COP'],
      droppedSymbols: partial ? ['COP'] : [],
      partial,
      driver: 'BRENT',
      driverLabel: 'Brent crude (BNO)',
      driverUnit: '% change',
      joinedCloses: 300,
      lookbackDays: 504,
      docId,
      firstEligibleInflectionDate: null,
      computedAt: '2026-12-16T18:00:00.000Z',
      cached: false,
      ...(contractHash ? { contractHash } : {}),
    },
    byWindow: { corr20: { value: corr20 }, corr60: { value: 0.4 } },
    beta: { window: 40, latest: { beta: 1.1, alpha: 0, r: 0.5, eventDate: '2026-12-15' }, interpretation: 'group % move per 1% move in Brent', unit: '% change' },
    leadLag: { verdict: 'none', bestLag: 0, corrAtBestLag: 0.5, lag0Corr: 0.5, table: [] },
    divergence: { latest: null },
    conditional: null,
    cohesion: null,
    inflections: [],
    baseRates: { group: null, driver: null, byCondition: null },
    suppressed: { inflections: false },
    series: { corr20: [], corr60: [], beta40: [] },
  };
}

const reply = (status, body) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });
function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let container;
let root;
let reads; // the queue of deep-dive answers, one per Run click
let explains; // the queue of narrate answers, one per Explain click

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  net.calls.length = 0;
  reads = [];
  explains = [];
  net.answer = (url) => {
    const next = url.includes('correlation-narrate') ? explains.shift() : reads.shift();
    if (!next) throw new Error(`unexpected request: ${url}`);
    return typeof next === 'function' ? next() : next;
  };
});
afterEach(() => {
  flags.narration = true;
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => container.textContent;
const button = (label) => [...container.querySelectorAll('button')].find((b) => b.textContent === label) ?? null;
const click = async (label) => {
  const b = button(label);
  if (!b) throw new Error(`no "${label}" button`);
  await act(async () => { b.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await flush();
};
const mount = async () => {
  await act(async () => { root.render(<CorrelationLab isDesktop embedded />); });
  await flush();
};
const narrateCalls = () => net.calls.filter(([u]) => u.includes('correlation-narrate')).map(([, b]) => b);

describe('CorrelationLab — "Explain this read" binds to the read on screen', () => {
  it('a full read with a contractHash shows the button, and the request names that read by its hash', async () => {
    reads.push(reply(200, deepDive({ contractHash: 'c'.repeat(40) })));
    explains.push(reply(200, { narration: 'The link is moderate.', source: 'generated', cached: false, versions: {} }));
    await mount();
    await click('Run');
    expect(button(EXPLAIN)).not.toBeNull();
    await click(EXPLAIN);
    expect(narrateCalls()).toHaveLength(1);
    expect(narrateCalls()[0]).toMatchObject({ docId: 'a'.repeat(40), contractHash: 'c'.repeat(40) });
    expect(text()).toContain('The link is moderate.');
  });

  it('a partial read hides the button and shows the approved line instead', async () => {
    // Even with a hash (the server never stamps a partial read), a partial read is not offered.
    reads.push(reply(200, deepDive({ partial: true, contractHash: 'c'.repeat(40) })));
    await mount();
    await click('Run');
    expect(text()).toContain('Partial result'); // the read really is on screen
    expect(button(EXPLAIN)).toBeNull();
    expect(text()).toContain(PARTIAL_LINE);
  });

  it('a partial read as the server sends it (no contractHash) shows the approved line and no button', async () => {
    reads.push(reply(200, deepDive({ partial: true })));
    await mount();
    await click('Run');
    expect(text()).toContain('Partial result'); // the read really is on screen
    expect(button(EXPLAIN)).toBeNull();
    expect(text()).toContain(PARTIAL_LINE);
  });

  it('a full read without a contractHash (not stored, or synthesis dark) offers no explanation at all', async () => {
    reads.push(reply(200, deepDive({})));
    await mount();
    await click('Run');
    expect(text()).toContain('Link — 1-month / 3-month'); // the read really is on screen
    expect(button(EXPLAIN)).toBeNull();
    expect(text()).not.toContain(PARTIAL_LINE);
    expect(narrateCalls()).toEqual([]);
  });

  it('an explanation that arrives after a newer run began is dropped (it would describe the old read)', async () => {
    const late = deferred();
    reads.push(reply(200, deepDive({ contractHash: '1'.repeat(40) })));
    reads.push(reply(200, deepDive({ contractHash: '2'.repeat(40), corr20: 0.71, docId: 'b'.repeat(40) })));
    explains.push(() => late.promise);
    await mount();
    await click('Run');
    await click(EXPLAIN);
    expect(text()).toContain('Explaining…');
    await click('Run'); // a newer read
    expect(text()).toContain('0.71');
    late.resolve({ ok: true, status: 200, json: async () => ({ narration: 'WORDS ABOUT THE OLD READ', source: 'generated', cached: false, versions: {} }) });
    await flush();
    expect(text()).not.toContain('WORDS ABOUT THE OLD READ');
    expect(button(EXPLAIN)).not.toBeNull(); // the new read can still be explained
  });

  it('a late FAILURE after a newer run began is dropped too (no stale error line under the new read)', async () => {
    const late = deferred();
    reads.push(reply(200, deepDive({ contractHash: '1'.repeat(40) })));
    reads.push(reply(200, deepDive({ contractHash: '2'.repeat(40), corr20: 0.71, docId: 'b'.repeat(40) })));
    explains.push(() => late.promise);
    await mount();
    await click('Run');
    await click(EXPLAIN);
    await click('Run');
    late.resolve({ ok: false, status: 409, json: async () => ({ error: 'result_mismatch' }) });
    await flush();
    expect(text()).not.toContain(MISMATCH_LINE);
    expect(text()).not.toContain(ERROR_LINE);
    expect(button(EXPLAIN)).not.toBeNull();
  });

  it('409 result_mismatch shows the approved line', async () => {
    reads.push(reply(200, deepDive({ contractHash: 'c'.repeat(40) })));
    explains.push(reply(409, { error: 'result_mismatch' }));
    await mount();
    await click('Run');
    await click(EXPLAIN);
    expect(text()).toContain(MISMATCH_LINE);
    expect(text()).not.toContain(ERROR_LINE);
  });

  it.each([
    ['409 no_contract', () => reply(409, { error: 'no_contract' })],
    ['500 with an unreadable body', () => Promise.resolve({ ok: false, status: 500, json: async () => { throw new Error('not json'); } })],
    ['a network failure', () => Promise.reject(new Error('offline'))],
  ])('every other failure keeps today\'s line: %s', async (_label, answer) => {
    reads.push(reply(200, deepDive({ contractHash: 'c'.repeat(40) })));
    explains.push(answer);
    await mount();
    await click('Run');
    await click(EXPLAIN);
    expect(text()).toContain(ERROR_LINE);
    expect(text()).not.toContain(MISMATCH_LINE);
  });

  it('narration flag OFF (a rollback): no button and no partial-read line, on a full or a partial read', async () => {
    flags.narration = false;
    reads.push(reply(200, deepDive({ partial: true, contractHash: 'c'.repeat(40) })));
    reads.push(reply(200, deepDive({ contractHash: 'c'.repeat(40) })));
    await mount();
    await click('Run');
    expect(text()).toContain('Partial result'); // the partial read really is on screen
    expect(text()).not.toContain(PARTIAL_LINE);
    expect(button(EXPLAIN)).toBeNull();
    await click('Run');
    expect(text()).toContain('Link — 1-month / 3-month'); // the full read really is on screen
    expect(button(EXPLAIN)).toBeNull();
  });
});
