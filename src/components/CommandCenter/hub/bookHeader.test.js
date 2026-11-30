// src/components/CommandCenter/hub/bookHeader.test.js
//
// The portfolio hub's slice 5 — THE HEADER'S MARKET STATE (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md PH-16;
// Amendment D PH-49, as Amendment F PH-65 replaces its words: "Market open" during the session and "Market closed" at every other time; no
// tick). The word is read from the built market state's `state` (src/utils/marketSchedule.js getMarketState), the one the hub already reads
// at render. Every state that source can give has one of the two words; anything else has none.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Parser } from 'acorn';
import { describe, expect, it } from 'vitest';
import { bookMarketWordOf } from './bookHeader';
import { PORTFOLIO_HUB_COPY as BOOK } from './hubCopy';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEDULE = readFileSync(path.resolve(HERE, '..', '..', '..', 'utils', 'marketSchedule.js'), 'utf8').replace(/\r\n/g, '\n');

/** Every literal getMarketState() assigns to its `state`, read from the parse (so a comment or another function's string never counts). */
function builtStates(source = SCHEDULE) {
  const fn = Parser.parse(source, { ecmaVersion: 'latest', sourceType: 'module' }).body
    .map((node) => (node.type === 'ExportNamedDeclaration' ? node.declaration : node))
    .find((node) => node?.type === 'FunctionDeclaration' && node.id.name === 'getMarketState');
  const states = new Set();
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'AssignmentExpression' && node.left.type === 'Identifier' && node.left.name === 'state' && node.right.type === 'Literal') states.add(node.right.value);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'start' || k === 'end') continue;
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(fn);
  return [...states].sort();
}

describe('the header\'s market word, from the built market state (PH-49; Amendment F PH-65)', () => {
  it.each([
    ['OPEN', 'Market open'],
    // PH-65: every time but the session reads "Market closed" — after the close, before the open, and the ten minutes before the open on a
    // trading day (marketSchedule.js PRE_MARKET_WINDOW_MINUTES).
    ['CLOSED_AFTERHOURS', 'Market closed'],
    ['PRE_MARKET', 'Market closed'],
    ['CLOSED_WEEKEND', 'Market closed'],
    ['CLOSED_HOLIDAY', 'Market closed'],
  ])('%s reads "%s"', (state, word) => {
    expect(bookMarketWordOf({ state, isOpen: state === 'OPEN' })).toBe(word);
    // Only `state` is read: the jsdom suites hand { state, isOpen } alone, and isOpen never overrides the state.
    expect(bookMarketWordOf({ state })).toBe(word);
    expect(bookMarketWordOf({ state, isOpen: state !== 'OPEN' })).toBe(word);
  });

  it('the words are the hub\'s own copy, pinned (PH-45)', () => {
    expect(bookMarketWordOf({ state: 'OPEN' })).toBe(BOOK.header.marketOpen);
    expect(bookMarketWordOf({ state: 'CLOSED_AFTERHOURS' })).toBe(BOOK.header.marketClosed);
    expect(bookMarketWordOf({ state: 'CLOSED_WEEKEND' })).toBe(BOOK.header.marketClosed);
    // PH-65: the header's table holds the two words and no third.
    expect(BOOK.header).toEqual({ marketOpen: 'Market open', marketClosed: 'Market closed' });
  });

  it('a state the source does not give, or no state at all, has no word: nothing is guessed', () => {
    for (const market of [null, undefined, {}, { isOpen: true }, { state: 'open' }, { state: 'CLOSED' }, { state: '' }, { state: 3 }, 'OPEN']) {
      expect(bookMarketWordOf(market), JSON.stringify(market)).toBeNull();
    }
  });

  it('every state getMarketState() can give has a word: a new state in the built source fails here first', () => {
    const states = builtStates();
    expect(states).toEqual(['CLOSED_AFTERHOURS', 'CLOSED_HOLIDAY', 'CLOSED_WEEKEND', 'OPEN', 'PRE_MARKET']);
    for (const state of states) expect(bookMarketWordOf({ state }), state).not.toBeNull();
    // PH-65: each gives one of the two words, and only the session gives "Market open".
    for (const state of states) expect(['Market open', 'Market closed'], state).toContain(bookMarketWordOf({ state }));
    expect(states.filter((state) => bookMarketWordOf({ state }) === 'Market open')).toEqual(['OPEN']);
    // The census bites: a planted state is found.
    const planted = SCHEDULE.replace("state = 'PRE_MARKET';", "state = 'PRE_MARKET'; if (day === 9) state = 'HALTED';");
    expect(planted).not.toBe(SCHEDULE);
    expect(builtStates(planted)).toContain('HALTED');
  });
});
