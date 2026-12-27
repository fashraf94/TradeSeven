// @vitest-environment jsdom
// src/App.neverTheLoginPage.jsdom.test.jsx
//
// Pilot audit: a signed-in player is not sent to the login page.
//
// The app's first screen is still called 'home'. It used to be the main screen; it is the login page now. Closing a
// watchlist went to 'home' (item I), so a signed-in player who opened a list from the Forge ended on the login page.
// And one failed read of the player's profile at opening was taken for a sign-out (item H; the listener's own rows are
// in src/contexts/UserContext.failedRead.jsdom.test.jsx).
//
// The REAL App with a signed-in player. The Forge, the watchlist editor, the dashboard, the sidebar, Battle History and
// the login page are stand-ins that keep the callbacks App hands them, so each row presses what the player presses.
// The scaffolding is src/App.bootOrder.jsdom.test.jsx's.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.setConfig({ testTimeout: 60000 });

const fb = vi.hoisted(() => ({ auth: null, observers: [] }));
const at = vi.hoisted(() => ({}));

vi.mock('./firebase/config');
vi.mock('firebase/firestore');
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => fb.auth),
  onAuthStateChanged: vi.fn((auth, cb) => {
    Promise.resolve().then(() => cb(fb.auth.currentUser));
    fb.observers.push(cb);
    return () => { fb.observers = fb.observers.filter((o) => o !== cb); };
  }),
  signInWithEmailAndPassword: vi.fn(), signOut: vi.fn(), createUserWithEmailAndPassword: vi.fn(), sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(), GoogleAuthProvider: class {}, signInWithPopup: vi.fn(),
}));
vi.mock('./firebase/firebaseService', () => ({
  createBattle: vi.fn(async () => ({})), joinBattle: vi.fn(async () => ({})), subscribeToBattles: vi.fn(() => () => {}),
  createBaggerBombBattle: vi.fn(async () => ({})), createBaggerBombBattleV3: vi.fn(async () => ({})), createBaggerBombBattleV4: vi.fn(async () => ({})),
  joinBaggerBombBattle: vi.fn(async () => ({})), joinBaggerBombBattleV3: vi.fn(async () => ({})), joinBaggerBombBattleV4: vi.fn(async () => ({})),
  subscribeToLobby: vi.fn(() => () => {}), subscribeToAllLobbies: vi.fn(() => () => {}), getOpenBaggerBombBattles: vi.fn(async () => []), completeBattle: vi.fn(async () => ({})),
}));
const { stockAPIStub } = vi.hoisted(() => ({
  stockAPIStub: {
    getStockPrice: async () => null, getMultipleStockPrices: async () => ({}), getCryptoPrice: async () => null, getMultipleCryptoPrices: async () => ({}),
    searchStocks: async () => [], getQuote: async () => null, getPopularStocks: async () => [], getPopularCrypto: async () => [],
  },
}));
vi.mock('./services/eodhdAPI', () => ({
  stockAPI: stockAPIStub, POPULAR_CRYPTO: [], FALLBACK_CRYPTO_PRICES: {}, getMarketNews: vi.fn(async () => []), getTopMoversWithNews: vi.fn(async () => ({ gainers: [], losers: [] })),
  getMultipleStockNews: vi.fn(async () => ({})), getStockNews: vi.fn(async () => []), fetchLatestEarnings: vi.fn(async () => null), fetchHistoricalOHLCV: vi.fn(async () => []),
}));
vi.mock('./services/wsCacheBridge', () => ({ startWsCacheBridge: vi.fn(() => () => {}) }));
vi.mock('./hooks/useAgent', () => ({ default: () => ({ agent: { id: 'a1', name: 'Aurora', archetype: 'degen' }, hasAgent: true, loading: false }) }));
vi.mock('./hooks/useIsMobile', () => ({ useIsMobile: () => ({ isMobile: false, isTablet: false }) }));

const stand = vi.hoisted(() => (name) => function Stand(props) { at[name] = props; return `[${name}]`; });
vi.mock('./components/CommandCenter/CommandCenterHubGate', () => ({ default: stand('dashboard') }));
vi.mock('./components/Dashboard/CommandDashboardDesktop', () => ({ default: stand('dashboard') }));
vi.mock('./components/Forge/Watchlist/WatchlistEditor', () => ({ default: stand('watchlist') }));
vi.mock('./components/Navigation/DesktopSidebar', () => ({ default: stand('sidebar') }));
vi.mock('./screens/BattleHistoryScreen', () => ({ default: stand('battle history') }));
vi.mock('./screens/HomeScreen', () => ({ default: stand('login page') }));
// The Forge reads `initialArea` once, when it mounts, as the real one does.
vi.mock('./components/Forge/workshop/ForgeWorkshop', async () => {
  const { useState } = await import('react');
  return { default: function ForgeStand(props) { at.forge = props; const [area] = useState(props.initialArea); return `[forge][opened on ${area}]`; } };
});

import { auth as configAuth } from './firebase/config';
import * as firestore from 'firebase/firestore';
import PortfolioDuel from './App';
import { UserProvider } from './contexts/UserContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { FantasyTimesProvider } from './contexts/FantasyTimesContext';
import { resetAuthIdentityForTests } from './services/authIdentity';
import { requestOpenIdea } from './components/Forge/Watchlist/ideaNavigation';

fb.auth = configAuth;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};
HTMLCanvasElement.prototype.getContext = () => null; // jsdom has no canvas; the background draws nothing here

const USER_DOC = { auth: { uid: 'uid-A', email: 'tester@example.com' }, profile: { username: 'tester', displayName: 'Tester' }, stats: { xp: 2000, level: 3 } };
const SCREENS = ['forge', 'watchlist', 'dashboard', 'battle history', 'login page'];

let box;
let root;
let failUserReads;
let sawLoginPage;
const flush = async (n = 6) => { for (let i = 0; i < n; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const shown = () => SCREENS.filter((s) => box.textContent.includes(`[${s}]`)).join('+') || 'something else';
const forgeArea = () => /\[opened on (\w+)\]/.exec(box.textContent)?.[1];
const until = async (name, ms = 20_000) => {
  const t0 = Date.now();
  while (shown() !== name && Date.now() - t0 < ms) {
    sawLoginPage ||= shown() === 'login page';
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  }
  return shown();
};
const press = async (fn) => { await act(async () => { fn(); }); await flush(); };
const openApp = async () => {
  await act(async () => { root.render(<UserProvider><ThemeProvider><FantasyTimesProvider><PortfolioDuel /></FantasyTimesProvider></ThemeProvider></UserProvider>); });
};

beforeEach(() => {
  resetAuthIdentityForTests();
  failUserReads = 0;
  sawLoginPage = false;
  fb.observers = [];
  fb.auth.currentUser = { uid: 'uid-A', getIdToken: async () => 'tok' };
  firestore.doc.mockImplementation((_db, col, id) => ({ col, id }));
  firestore.getDoc.mockImplementation(async (ref) => {
    if (ref?.col === 'users' && failUserReads > 0) { failUserReads -= 1; throw Object.assign(new Error('offline'), { code: 'unavailable' }); }
    return ref ? { exists: () => true, data: () => USER_DOC } : { exists: () => false, data: () => null };
  });
  firestore.getDocs.mockImplementation(async () => ({ docs: [], empty: true, size: 0, forEach: () => {} }));
  for (const m of ['error', 'log', 'warn']) vi.spyOn(console, m).mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no network'); }));
  box = document.createElement('div');
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('a saved session whose profile read fails (item H)', () => {
  it('H once, at opening: the loading screen, then the dashboard, and the login page at no moment', async () => {
    failUserReads = 1;
    await openApp();
    await flush(10);
    expect(shown()).toBe('something else');
    expect(box.textContent).toContain('Loading...');
    expect(await until('dashboard')).toBe('dashboard');
    expect(sawLoginPage).toBe(false);
  });
});

describe('closing a watchlist goes back to where the player was (item I)', () => {
  it('I1 from the Forge’s Lists area: the Forge again, on its Lists area, and the dashboard under it', async () => {
    await openApp();
    expect(await until('dashboard')).toBe('dashboard');
    await press(() => at.dashboard.hub.onOpenForge());
    await press(() => at.forge.onViewWatchlist('w1', 'watchlists'));
    expect(await until('watchlist')).toBe('watchlist');
    expect(at.watchlist.watchlistId).toBe('w1');
    await press(() => at.watchlist.onClose());
    expect([shown(), forgeArea()]).toEqual(['forge', 'watchlists']);
    await press(() => at.forge.onClose());
    expect(shown()).toBe('dashboard');
  });

  it('I2 from the Forge’s signal chat, which names no way back: the same', async () => {
    await openApp();
    await until('dashboard');
    await press(() => at.dashboard.hub.onOpenForge());
    await press(() => at.forge.onViewWatchlist('w1'));
    await until('watchlist');
    await press(() => at.watchlist.onClose());
    expect([shown(), forgeArea()]).toEqual(['forge', 'watchlists']);
    await press(() => at.forge.onClose());
    expect(shown()).toBe('dashboard');
  });

  it('I3 from the battle’s "running without your idea" line: the dashboard, with no Forge over it', async () => {
    await openApp();
    await until('dashboard');
    await press(() => requestOpenIdea('w1'));
    expect(await until('watchlist')).toBe('watchlist');
    await press(() => at.watchlist.onClose());
    expect(shown()).toBe('dashboard');
  });

  it('I4 opened over another screen: that screen comes back, not the dashboard', async () => {
    await openApp();
    await until('dashboard');
    await press(() => at.sidebar.setScreen('battleHistory'));
    expect(await until('battle history')).toBe('battle history');
    await press(() => at.sidebar.setShowForge(true));
    expect(shown()).toBe('forge');
    await press(() => at.forge.onViewWatchlist('w1', 'watchlists'));
    await until('watchlist');
    await press(() => at.watchlist.onClose());
    expect(shown()).toBe('forge');
    await press(() => at.forge.onClose());
    expect(shown()).toBe('battle history');
  });

  it('I5 one list after another: the second visit remembers its own way in', async () => {
    await openApp();
    await until('dashboard');
    await press(() => at.dashboard.hub.onOpenForge());
    await press(() => at.forge.onViewWatchlist('w1', 'watchlists'));
    await until('watchlist');
    await press(() => at.watchlist.onClose());
    await press(() => at.forge.onClose());
    await press(() => requestOpenIdea('w2'));          // not from the Forge this time
    await until('watchlist');
    expect(at.watchlist.watchlistId).toBe('w2');
    await press(() => at.watchlist.onClose());
    expect(shown()).toBe('dashboard');
    await press(() => at.dashboard.hub.onOpenForge());  // and an ordinary Forge visit starts where it always does
    expect(forgeArea()).toBe('overview');
  });

  it('CONTROL the Forge opened and closed with no list: back on the dashboard', async () => {
    await openApp();
    await until('dashboard');
    await press(() => at.dashboard.hub.onOpenForge());
    expect(shown()).toBe('forge');
    await press(() => at.forge.onClose());
    expect(shown()).toBe('dashboard');
  });
});
