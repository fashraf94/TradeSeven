// @vitest-environment jsdom
//
// src/screens/LeagueScreen.flagship.jsdom.test.jsx
//
// The flagship game's one way in: League with ?flagship=1 at the end of the
// address. Without it the League screen is the one it was, and the game is
// never even loaded. The screens around it are stand-ins; the switch is real.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const seen = vi.hoisted(() => ({ loaded: 0, redesign: false }));
vi.mock('../config/featureFlags', async (original) => ({ ...await original(), get LEAGUE_REDESIGN_ENABLED() { return seen.redesign; } }));
vi.mock('../contexts/ThemeContext', () => ({ useTheme: () => ({ tokens: {} }) }));
vi.mock('./LeagueParticipantView', () => ({ default: () => <p>today&apos;s League</p> }));
vi.mock('../components/League/LeagueHome', () => ({ default: () => <p>the lobby on a phone</p> }));
vi.mock('../components/League/LeagueLobbyDesktop', () => ({ default: () => <p>the lobby on a desktop</p> }));
vi.mock('../components/League/LeagueClimb', () => ({ default: () => <p>the climb</p> }));
vi.mock('../components/League/battleArena/LeagueBattleArena', () => ({ default: () => <p>the arena</p> }));
vi.mock('../components/Flagship/FlagshipPreview', () => { seen.loaded += 1; return { default: ({ isDesktop }) => <p>the flagship game {isDesktop ? 'beside the sidebar' : 'above the bar'}</p> }; });

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host, root;

/** The League screen as the app shows it at this address. The switch is read once, when the screen is loaded. */
async function league(search, props) {
  window.history.replaceState(null, '', `/${search}`);
  vi.resetModules();
  const { default: LeagueScreen } = await import('./LeagueScreen');
  await act(async () => { root.render(<LeagueScreen {...props} />); });
  await act(async () => { await vi.dynamicImportSettled(); });
  return host.textContent;
}

beforeEach(() => { seen.loaded = 0; seen.redesign = false; host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); window.history.replaceState(null, '', '/'); });

describe('League with ?flagship=1', () => {
  it('shows the game, and tells it whether the app\'s bar stands under it', async () => {
    expect(await league('?flagship=1')).toBe('the flagship game above the bar');
    expect(await league('?flagship=1&at=wednesday', { isDesktop: true })).toBe('the flagship game beside the sidebar');
    expect(seen.loaded).toBeGreaterThan(0);
  });
});

describe('League without it', () => {
  it.each(['', '?flagship=0', '?flagship=true', '?flagship', '?at=wednesday'])('is today\'s League at "/%s", and the game is not loaded', async (search) => {
    expect(await league(search)).toBe("today's League");
    expect(seen.loaded).toBe(0);
  });

  it('keeps its other ways in as they were', async () => {
    seen.redesign = true;
    expect(await league('')).toBe('the lobby on a phone');
    expect(await league('', { isDesktop: true })).toBe('the lobby on a desktop');
    seen.redesign = false;
    expect(await league('?leagueClimb=1')).toBe('the climb');
    expect(await league('?battleViewV2=1')).toBe('the arena');
    expect(seen.loaded).toBe(0);
  });
});
