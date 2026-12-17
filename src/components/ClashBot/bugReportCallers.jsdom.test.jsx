// @vitest-environment jsdom
//
// src/components/ClashBot/bugReportCallers.jsdom.test.jsx
//
// Open paid routes fix, rows A1 / A2 (17 Dec 2026): /api/bug-report now refuses a request without the
// player's Firebase token. These rows prove the two real callers send it — the widget's submit
// (any signed-in player) and the admin screen's list and status update (the founder) — by
// rendering each one and reading the request it actually makes. The token comes from the real
// fetchWithAuth; only the Firebase sign-in source beneath it is faked.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.mock('../../firebase/authService', () => ({ getIdToken: async () => 'id-token-of-the-signed-in-player' }));
vi.mock('./useErrorCapture', () => ({ default: () => ({ getRecentErrors: () => [], clearErrors: () => {} }) }));
vi.mock('../../hooks/useCooldown', () => ({
  useCooldown: () => ({ isOnCooldown: false, remainingSeconds: 0, trigger: (fn) => fn() }),
}));

import ClashBotWidget from './ClashBotWidget';
import BugReportAdmin from './BugReportAdmin';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};

const REPORT = {
  id: 'rep1',
  ticketNumber: 'CB-0001',
  status: 'new',
  userId: 'Flash',
  userDescription: 'The chart froze after I deployed',
  aiClassification: { severity: 'minor', category: 'ui', summary: 'Chart froze' },
  metadata: { screen: 'battle', userAgent: 'test-agent', recentErrors: [], isDesktop: true },
  createdAt: '2026-12-17T12:00:00.000Z',
};

let container;
let root;
let fetchSpy;
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  fetchSpy = vi.fn(async (url) => ({
    json: async () => (String(url).startsWith('/api/bug-report?')
      ? { success: true, reports: [REPORT], count: 1 }
      : { success: true, ticketNumber: 'CB-0009', reportId: 'r9' }),
  }));
  vi.stubGlobal('fetch', fetchSpy);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const settle = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(600); }); };
const authOf = (call) => call[1]?.headers?.Authorization;

function typeInto(input, text) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('the widget\'s submit carries the signed-in player\'s token (A1)', () => {
  it('a report filed from the widget reaches /api/bug-report with Authorization: Bearer <token>', async () => {
    await act(async () => {
      root.render(<ClashBotWidget user={{ uid: 'u1', username: 'Flash' }} screen="battle" gameMode="casual" currentBattle={{ id: 'b1' }} colors={{}} isDesktop />);
    });
    await act(async () => { container.querySelector('button[aria-label="Report a bug"]').click(); });
    await settle();
    const input = container.querySelector('input[placeholder="Describe the issue..."]');
    expect(input).not.toBeNull();
    await act(async () => { typeInto(input, 'The chart froze after I deployed my agent'); });
    await act(async () => { container.querySelector('button[aria-label="Send message"]').click(); });
    await settle();

    const calls = fetchSpy.mock.calls.filter(([url]) => url === '/api/bug-report');
    expect(calls).toHaveLength(1);
    expect(calls[0][1].method).toBe('POST');
    expect(authOf(calls[0])).toBe('Bearer id-token-of-the-signed-in-player');
    const sent = JSON.parse(calls[0][1].body);
    expect(sent.userDescription).toBe('The chart froze after I deployed my agent');
    expect(sent.metadata.userId).toBe('Flash');
    expect(container.textContent).toContain('CB-0009');
  });
});

describe('the admin screen\'s list and update carry the founder\'s token (A2)', () => {
  it('the list read and a status change both send Authorization: Bearer <token>', async () => {
    await act(async () => {
      root.render(<BugReportAdmin user={{ uid: 'u_founder', username: 'Flash' }} colors={{}} isDesktop onBack={() => {}} />);
    });
    await settle();
    const list = fetchSpy.mock.calls.filter(([url]) => url === '/api/bug-report?limit=50');
    expect(list.length).toBeGreaterThanOrEqual(1);
    for (const call of list) expect(authOf(call)).toBe('Bearer id-token-of-the-signed-in-player');
    expect(container.textContent).toContain('CB-0001');

    // Open the report, then mark it Fixed.
    const card = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('CB-0001'));
    await act(async () => { card.click(); });
    await settle();
    const fixed = [...container.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Fixed').pop();
    expect(fixed).toBeTruthy();
    await act(async () => { fixed.click(); });
    await settle();

    const updates = fetchSpy.mock.calls.filter(([url, init]) => url === '/api/bug-report' && init?.method === 'POST');
    expect(updates).toHaveLength(1);
    expect(authOf(updates[0])).toBe('Bearer id-token-of-the-signed-in-player');
    expect(JSON.parse(updates[0][1].body)).toMatchObject({ action: 'update', reportId: 'rep1', status: 'fixed' });
  });

  it.each([[403, 'Forbidden'], [401, 'Authentication required']])('a %s from the list says access was refused, not "running clean"', async (status, error) => {
    fetchSpy.mockImplementation(async () => ({ ok: false, status, json: async () => ({ success: false, error }) }));
    await act(async () => {
      root.render(<BugReportAdmin user={{ uid: 'u_not_listed', username: 'Flash' }} colors={{}} isDesktop onBack={() => {}} />);
    });
    await settle();
    expect(container.textContent).toContain('Access refused');
    expect(container.textContent).not.toContain('running clean');
  });

  // The refusal line shows only where the list is empty, so each admitted refresh below is checked on an empty list
  // (a refusal that never cleared would still read "Access refused" there) and then on a list with a report.
  it('a refusal clears once a later refresh is admitted', async () => {
    let answer = 'refuse';
    fetchSpy.mockImplementation(async () => (answer === 'refuse'
      ? { ok: false, status: 403, json: async () => ({ success: false, error: 'Forbidden' }) }
      : { ok: true, status: 200, json: async () => ({ success: true, reports: answer === 'empty' ? [] : [REPORT], count: answer === 'empty' ? 0 : 1 }) }));
    await act(async () => {
      root.render(<BugReportAdmin user={{ uid: 'u_founder', username: 'Flash' }} colors={{}} isDesktop onBack={() => {}} />);
    });
    await settle();
    expect(container.textContent).toContain('Access refused');
    answer = 'empty';
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    await settle();
    expect(container.textContent).not.toContain('Access refused');
    expect(container.textContent).toContain('running clean');
    answer = 'list';
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    await settle();
    expect(container.textContent).toContain('CB-0001');
  });

  it('an empty list from a founder still reads "running clean"', async () => {
    fetchSpy.mockImplementation(async () => ({ ok: true, status: 200, json: async () => ({ success: true, reports: [], count: 0 }) }));
    await act(async () => {
      root.render(<BugReportAdmin user={{ uid: 'u_founder', username: 'Flash' }} colors={{}} isDesktop onBack={() => {}} />);
    });
    await settle();
    expect(container.textContent).toContain('running clean');
    expect(container.textContent).not.toContain('Access refused');
  });
});
