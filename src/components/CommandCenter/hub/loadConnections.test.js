// src/components/CommandCenter/hub/loadConnections.test.js
//
// Connections — the loader, the hub graph's third load-time edge: its one import() is asked for once per page (the promise is kept) and let go of on a
// failure, so Try again starts afresh. The same two rows as loadSharedResearch.test.js, over a stand-in for the screens.

import { afterEach, describe, expect, it, vi } from 'vitest';

const SCREENS = '../sections/Connections.jsx';
function Stub() { return null; }

afterEach(() => {
  vi.doUnmock(SCREENS);
  vi.resetModules();
});

describe('loadConnections', () => {
  it('one import per page: every call answers the same kept promise, which gives the screens', async () => {
    vi.resetModules();
    const evaluations = { n: 0 };
    vi.doMock(SCREENS, () => { evaluations.n += 1; return { default: Stub }; });
    const { loadConnections } = await import('./loadConnections');
    const first = loadConnections();
    expect(loadConnections()).toBe(first);
    expect((await first).default).toBe(Stub);
    expect(loadConnections()).toBe(first);
    expect(evaluations.n).toBe(1);
  });

  it('a failed one is not kept: the next call is a new import, and it loads', async () => {
    vi.resetModules();
    vi.doMock(SCREENS, () => { throw new Error('the part did not come'); });
    const { loadConnections } = await import('./loadConnections');
    const failed = loadConnections();
    await expect(failed).rejects.toThrow();
    vi.doMock(SCREENS, () => ({ default: Stub }));
    const fresh = loadConnections();
    expect(fresh === failed).toBe(false);
    expect((await fresh).default).toBe(Stub);
    expect(loadConnections()).toBe(fresh);
  });
});
