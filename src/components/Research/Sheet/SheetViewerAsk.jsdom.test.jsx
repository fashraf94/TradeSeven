// @vitest-environment jsdom
//
// THE ONE ASK AT THE APP ROOT (the follow-up build of 2 Dec 2026, OB-4): SheetViewerAsk, inside UserProvider in
// src/main.jsx, hands the signed-in uid to sheetViewer.js when the app loads and whenever the uid changes.
//   · under 'allowlist', a signed-in player: one request, and only one for the page's life (re-renders and remounts ask
//     nothing more); an account switch asks again; signing out drops the answer
//   · under 'off' or 'on': no request, ever
//   · it renders nothing; main.jsx mounts it once, inside UserProvider

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FLAG = vi.hoisted(() => ({ sheet: 'allowlist' }));
vi.mock('../../../config/researchModalFlags.js', () => ({
  get RESEARCH_MODAL_SHEET_MODE() { return FLAG.sheet; },
  RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']),
}));
const net = vi.hoisted(() => ({ calls: [], allowlisted: true }));
vi.mock('../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (u, o) => { net.calls.push([u, o?.method ?? null]); return { ok: true, status: 200, json: async () => ({ allowlisted: net.allowlisted }) }; },
}));
const USER = vi.hoisted(() => ({ value: { user: null, loading: false } }));
vi.mock('../../../contexts/UserContext', () => ({ useUser: () => USER.value }));

// The app's one Firebase auth (the redirect mock): whose token the auth fetch sends; each render sets it to the context's player.
vi.mock('../../../firebase/config');
import { auth } from '../../../firebase/config';
import SheetViewerAsk from './SheetViewerAsk.jsx';
import { sheetViewerVerdict, resetSheetViewerVerdict, SHEET_VIEWER_PATH } from './sheetViewer.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let container, root;
beforeEach(() => {
  FLAG.sheet = 'allowlist';
  net.calls.length = 0; net.allowlisted = true;
  USER.value = { user: null, loading: false };
  resetSheetViewerVerdict();
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); resetSheetViewerVerdict(); });
const settle = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
const render = async (user) => {
  USER.value = { user, loading: false };
  auth.currentUser = user ? { uid: user.uid } : null;
  await act(async () => { root.render(<SheetViewerAsk />); });
  await settle();
};
const asks = () => net.calls.filter((c) => c[0] === SHEET_VIEWER_PATH).length;

describe("under 'allowlist'", () => {
  it('a signed-in player: one request when the app loads; re-renders and a remount ask nothing more', async () => {
    await render({ uid: 'player-1' });
    expect(net.calls).toEqual([[SHEET_VIEWER_PATH, 'GET']]);
    expect(sheetViewerVerdict()).toBe(true);
    await render({ uid: 'player-1' });
    await render({ uid: 'player-1', displayName: 'a new object, the same uid' });
    act(() => root.unmount());
    root = createRoot(container);
    await render({ uid: 'player-1' });
    expect(asks()).toBe(1);
  });
  it('signed out: nothing; signing in asks once; an account switch asks again; signing out drops the answer', async () => {
    await render(null);
    expect(asks()).toBe(0);
    await render({ uid: 'player-1' });
    expect(asks()).toBe(1);
    expect(sheetViewerVerdict()).toBe(true);
    net.allowlisted = false;
    await render({ uid: 'player-2' });
    expect(asks()).toBe(2);
    expect(sheetViewerVerdict()).toBe(false);
    net.allowlisted = true;
    await render(null);
    expect(asks()).toBe(2);
    expect(sheetViewerVerdict()).toBe(false);
  });
  it('it renders nothing', async () => {
    await render({ uid: 'player-1' });
    expect(container.innerHTML).toBe('');
  });
});

describe.each(['off', 'on'])("under '%s'", (mode) => {
  it('no request, signed in or not', async () => {
    FLAG.sheet = mode;
    await render(null);
    await render({ uid: 'player-1' });
    await render({ uid: 'player-2' });
    expect(net.calls).toEqual([]);
    expect(sheetViewerVerdict()).toBe(false);
  });
});

describe('the app root mounts it once, inside UserProvider (src/main.jsx)', () => {
  it('one <SheetViewerAsk />, after <UserProvider> opens and before it closes; imported from this folder', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const main = readFileSync(path.join(here, '../../../main.jsx'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    expect(main.match(/<SheetViewerAsk\b/g)).toEqual(['<SheetViewerAsk']);
    expect(main).toMatch(/^import SheetViewerAsk from '\.\/components\/Research\/Sheet\/SheetViewerAsk';\r?$/m);
    const open = main.indexOf('<UserProvider>');
    const at = main.indexOf('<SheetViewerAsk />');
    const close = main.indexOf('</UserProvider>');
    expect(open).toBeGreaterThan(-1);
    expect(at).toBeGreaterThan(open);
    expect(close).toBeGreaterThan(at);
  });
});
