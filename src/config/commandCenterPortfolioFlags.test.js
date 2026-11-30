// src/config/commandCenterPortfolioFlags.test.js
//
// The portfolio hub's slice 1 — THE SWITCH'S PIN (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md,
// ruling PH-20; BUILD_RULES §2). COMMAND_CENTER_PORTFOLIO_HUB_ENABLED shipped false; the flip PR moved the literal and its
// docstring, the first row below (its value; its title names none) and its DARK_BY_DESIGN entry in flagPinGuard.test.js in
// one commit, turned the third row around (the guard scans the module but no longer holds it dark), and added the last row:
// while the switch is on, the four switches it needs are on (cumulative review, answer D). A rollback moves the literal and
// the first row back to false; the entry stays out (a kill switch now). What the switch does is pinned by the decision's rows
// (src/components/CommandCenter/hub/hubLayout.test.js) and the hub's own suites
// (src/components/CommandCenter/CommandCenterHub.portfolioSwitch.jsdom.test.jsx and the book suites).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from './commandCenterPortfolioFlags.js';
import { AGENT_FORM_ARMORY_ENABLED, AGENT_FORM_HUB_ENABLED } from './agentFormFlags.js';
import { PER_GAME_LOADOUT_ENABLED } from './perGameLoadoutFlags.js';
import { PRACTICE_FIELD_SCREEN_ENABLED } from './practiceFieldScreenFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const lf = (s) => s.replace(/\r\n/g, '\n');
const SRC = lf(readFileSync(path.join(HERE, 'commandCenterPortfolioFlags.js'), 'utf8'));
const GUARD_SOURCE = lf(readFileSync(path.join(HERE, 'flagPinGuard.test.js'), 'utf8'));
/** The guard's code with its comments out, so a commented-out entry is not an entry (review P1T-5). */
const codeOf = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const GUARD = codeOf(GUARD_SOURCE);

/**
 * The switches the book layout needs, by name (cumulative review, answer D). Each name is the switch's own; a value is read
 * from its own module, never a copy. Not a bare pin of each (`expect(FLAG).toBe(true)`), on purpose: those live in each
 * switch's own pin file, and this row only couples them to this switch.
 */
const NEEDED = { AGENT_FORM_ARMORY_ENABLED, PER_GAME_LOADOUT_ENABLED, AGENT_FORM_HUB_ENABLED, PRACTICE_FIELD_SCREEN_ENABLED };

/** The needed switches that are off while the portfolio switch is on; none while it is off. */
const neededOff = (portfolioOn, needed) => (portfolioOn ? Object.keys(needed).filter((name) => needed[name] !== true) : []);

const neededMessage = (off) => `${off.join(', ')} ${off.length === 1 ? 'is' : 'are'} off while COMMAND_CENTER_PORTFOLIO_HUB_ENABLED is on: `
  + 'the book layout needs all four switches on (cumulative review, answer D). Turn COMMAND_CENTER_PORTFOLIO_HUB_ENABLED off '
  + '(src/config/commandCenterPortfolioFlags.js and its value row in this file) in the same change.';

describe('COMMAND_CENTER_PORTFOLIO_HUB_ENABLED — the pin (ruling PH-20, BUILD_RULES §2)', () => {
  it('holds the shipped value (the flip PR moved this literal with the flag\'s)', () => {
    // THE ROW THAT MOVED WITH THE FLIP, in the flip PR's own commit; a rollback moves it back.
    expect(COMMAND_CENTER_PORTFOLIO_HUB_ENABLED).toBe(true);
  });

  it('is a plain boolean-literal export with a Pinned-by pointer naming this file', () => {
    expect(SRC).toMatch(/^export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = (true|false);$/m);
    const idx = SRC.indexOf('export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = ');
    expect(SRC.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: commandCenterPortfolioFlags\.test\.js/);
  });

  it('the module has no imports and one export, and the guard scans it but no longer holds it dark by design (the flip removed the entry)', () => {
    expect(SRC).not.toMatch(/^\s*import\b/m);
    expect(SRC).not.toMatch(/\bimport\s*\(/);
    expect(SRC.match(/^export /gm)).toEqual(['export ']);
    expect(GUARD).toMatch(/^ {2}'src\/config\/commandCenterPortfolioFlags\.js',$/m);
    expect(GUARD).not.toMatch(/^ {2}COMMAND_CENTER_PORTFOLIO_HUB_ENABLED:$/m);
  });

  it('the guard rows read the guard\'s code, not its comments: an entry commented out is no entry (value-neutral: a sample, not the guard)', () => {
    const KEY = /^ {2}COMMAND_CENTER_PORTFOLIO_HUB_ENABLED:$/m;
    const entry = "  COMMAND_CENTER_PORTFOLIO_HUB_ENABLED:\n    'the runway note',\n";
    const live = `const DARK_BY_DESIGN = {\n${entry}};\n`;
    const commented = `const DARK_BY_DESIGN = {\n/*\n${entry}*/\n};\n`;
    expect(codeOf(live)).toMatch(KEY);
    // The key line is still there as text (so a plain text match would pass), but not as code.
    expect(commented).toMatch(KEY);
    expect(codeOf(commented)).not.toMatch(KEY);
  });

  it('while it is on, the four switches it needs are on: turning one off means turning this one off in the same change (answer D)', () => {
    const off = neededOff(COMMAND_CENTER_PORTFOLIO_HUB_ENABLED, NEEDED);
    expect(off, neededMessage(off)).toEqual([]);
  });

  it('the needed-switches row bites (value-neutral: samples, not the live switches)', () => {
    const allOn = { AGENT_FORM_ARMORY_ENABLED: true, PER_GAME_LOADOUT_ENABLED: true, AGENT_FORM_HUB_ENABLED: true, PRACTICE_FIELD_SCREEN_ENABLED: true };
    expect(Object.keys(NEEDED)).toEqual(Object.keys(allOn));
    expect(neededOff(true, allOn)).toEqual([]);
    for (const name of Object.keys(allOn)) {
      expect(neededOff(true, { ...allOn, [name]: false })).toEqual([name]);
      // With this switch off, a needed switch may be off.
      expect(neededOff(false, { ...allOn, [name]: false })).toEqual([]);
    }
    expect(neededMessage(['PER_GAME_LOADOUT_ENABLED'])).toMatch(/^PER_GAME_LOADOUT_ENABLED is off while COMMAND_CENTER_PORTFOLIO_HUB_ENABLED is on: .*Turn COMMAND_CENTER_PORTFOLIO_HUB_ENABLED off .* in the same change\.$/);
  });
});
