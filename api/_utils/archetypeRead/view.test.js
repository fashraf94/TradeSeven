// api/_utils/archetypeRead/view.test.js
//
// Beta task 6.5 — THE PLAYER'S VIEW: named field by named field, so nothing the answer holds for the exam or the later
// model sentence reaches a player, and nothing a later field adds does either.

import { describe, it, expect } from 'vitest';
import { NO_ROW, ROWS, S, altered, doorOf } from './__fixtures__/rows.js';
import { LABELS } from './lines.js';
import { planReadOf } from './read.js';
import { playerViewOf } from './view.js';

const familyOf = (row) => row.id.slice(row.id.lastIndexOf('_') + 1);
const as = (row, symbol) => altered(row, { symbol, id: `${row.session}_${symbol}_${familyOf(row)}` });
const PLAN = { planId: 'plan-1', userId: 'player-1', choice: { symbol: 'AAPL' }, research: { candidates: [{ symbol: 'AAPL' }, { symbol: 'MSFT' }, { symbol: 'NVDA' }], fields: { peers: { items: [{ symbol: 'ORCL' }] } } } };
const tfRead = () => planReadOf({ archetype: 'momentum_chaser', plan: PLAN, doors: new Map([['AAPL', doorOf(ROWS.T1)], ['MSFT', doorOf(as(ROWS.T5, 'MSFT'))], ['NVDA', NO_ROW], ['ORCL', doorOf(as(ROWS.gap, 'ORCL'))]]) });
const dvRead = () => planReadOf({ archetype: 'diversifier', plan: PLAN, cover: { funds: [] }, doors: new Map([['AAPL', doorOf(as(ROWS.D2, 'AAPL'))], ['MSFT', doorOf(as(ROWS.D4, 'MSFT'))], ['NVDA', doorOf(as(ROWS.D8, 'NVDA'))], ['ORCL', doorOf(as(ROWS.D6, 'ORCL'))]]) });

const ctRead = () => planReadOf({ archetype: 'contrarian', plan: PLAN, doors: new Map([['AAPL', doorOf(as(ROWS.R1, 'AAPL'))], ['MSFT', doorOf(as(ROWS.R2, 'MSFT'))], ['NVDA', doorOf(as(ROWS.B2, 'NVDA'))], ['ORCL', doorOf(ROWS.B1)]]) });

/** Every key of a value, at any depth. */
const keysOf = (v) => (Array.isArray(v) ? v.flatMap(keysOf) : v !== null && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysOf(x)]) : []);

describe('the read as a player may be sent it', () => {
  it('a found setup: the answer, its word and sentence, the labels, the night, the two levels the chart draws, and what plays', () => {
    const view = playerViewOf(tfRead());
    expect(view).toEqual({
      version: 'archetype-read/1', state: 'read', labels: ['Look only'],
      stocks: [
        {
          symbol: 'AAPL', as: 'stock', answer: 'found', word: 'Found',
          line: 'Setup on Mon Dec 21. It is in an uptrend, dipped to its 20-day average ($97.55) in the last three sessions and closed back above at $100.40. The stop would sit at $96.75 and the target at $108.40.',
          labels: ['Look only'], night: S, levels: { stop: 96.7459, target: 108.4 }, pattern: 'pullback_resume', lastStep: 6,
        },
        {
          symbol: 'MSFT', as: 'candidate', answer: 'waiting', word: 'Waiting',
          line: 'Waiting. It closed at $102.00, at or above its 20-session high ($101.60), but on 1.4 times its usual volume. A breakout needs at least 1.5.',
          labels: ['Look only'], night: S, levels: null, pattern: 'breakout', lastStep: 4,
        },
        { symbol: 'NVDA', as: 'candidate', answer: 'not_computed_yet', word: null, line: null, labels: ['Look only'], night: S, levels: null, pattern: null, lastStep: null },
        { symbol: 'ORCL', as: 'peer', answer: 'not_judged', word: 'Not judged', line: 'Not judged on Mon Dec 21. A reading is missing: a session\'s price.', labels: ['Look only'], night: S, levels: null, pattern: null, lastStep: null },
      ],
    });
  });
  it('the Diversifier\'s carries both labels, and a setup with no target sends a stop and no target', () => {
    const view = playerViewOf(dvRead());
    const both = ['Look only', LABELS.results];
    expect(view.labels).toEqual(both);
    expect(view.stocks.map((s) => [s.symbol, s.answer, s.levels, s.pattern, s.lastStep, s.labels])).toEqual([
      ['AAPL', 'found', { stop: 91.646, target: null }, 'first_close_above_average', 5, both],
      ['MSFT', 'waiting', null, 'first_close_above_average', 3, both],
      ['NVDA', 'found', null, 'first_close_above_average', 5, both],
      ['ORCL', 'nothing_yet', null, null, null, both],
    ]);
  });
  it('the Contrarian\'s does too: its line, its stop and target or its stop alone, and how far its pattern plays', () => {
    const view = playerViewOf(ctRead());
    const both = ['Look only', LABELS.results];
    expect(view.labels).toEqual(both);
    expect(view.stocks.map((s) => [s.symbol, s.answer, s.word, s.levels, s.pattern, s.lastStep, s.labels])).toEqual([
      ['AAPL', 'found', 'Found', { stop: 47.975, target: 53.805 }, 'failed_breakdown_reclaim', 4, both],
      ['MSFT', 'found', 'Found', { stop: 46.975, target: null }, 'failed_breakdown_reclaim', 4, both],
      ['NVDA', 'nothing_yet', 'Nothing yet', null, 'failed_breakdown_reclaim', 2, both],
      ['ORCL', 'nothing_yet', 'Nothing yet', null, null, null, both],
    ]);
  });
  it('holds these keys and no other: no reason code, line code, fact, row id, family or rule version', () => {
    const allowed = ['version', 'state', 'labels', 'stocks', 'symbol', 'as', 'answer', 'word', 'line', 'night', 'levels', 'stop', 'target', 'pattern', 'lastStep'];
    for (const view of [playerViewOf(tfRead()), playerViewOf(dvRead()), playerViewOf(ctRead())]) {
      expect([...new Set(keysOf(view))].sort()).toEqual([...allowed].sort());
      expect(JSON.stringify(view)).not.toMatch(/reason|"code"|facts|rowId|versions|"family"|readings|tf1|dv1|ct1|notKnown|planId|"archetype"|momentum_chaser|setup-scan|"rule"|levels\/v/);
    }
  });
  it('what a later field adds to the answer is not sent', () => {
    const read = tfRead();
    const grown = { ...read, internal: 'note', stocks: read.stocks.map((s) => ({ ...s, debug: { row: 'whole' }, levels: s.levels && { ...s.levels, risk: 3.65 }, facts: { ...s.facts, secret: 1 } })) };
    expect(playerViewOf(grown)).toEqual(playerViewOf(read));
  });
  it('a player whose archetype has no family is sent that and nothing else: no line, no stock, no reason', () => {
    for (const archetype of ['degen', 'analyst', null]) {
      const view = playerViewOf(planReadOf({ archetype, plan: PLAN }));
      expect(view).toEqual({ version: 'archetype-read/1', state: 'no_family', labels: [], stocks: [] });
    }
    // anything that is not a read is sent as no read
    expect(playerViewOf({ version: 'archetype-read/1', state: 'something_else', labels: ['Look only'], stocks: [{ line: 'x' }] })).toEqual({ version: 'archetype-read/1', state: 'no_family', labels: [], stocks: [] });
  });
  it('sends a named field only as the plain text or number it is: an object put where one belongs is not passed on (the review\'s G4)', () => {
    const read = tfRead();
    const odd = {
      ...read, labels: ['Look only', { secret: 2 }],
      stocks: [
        { ...read.stocks[0], symbol: { secret: 1 }, as: null, answer: 7, word: ['secret'], line: { toString: () => 'secret' }, labels: [{ secret: 3 }, 'Look only'], night: 20261221, levels: { stop: '96.75', target: { secret: 4 } }, pattern: { secret: 5 }, lastStep: '6' },
        null, 'secret',
      ],
    };
    const view = playerViewOf(odd);
    expect(view.labels).toEqual(['Look only']);
    expect(view.stocks).toEqual([{ symbol: null, as: null, answer: null, word: null, line: null, labels: ['Look only'], night: null, levels: { stop: null, target: null }, pattern: null, lastStep: null }]);
    expect(JSON.stringify(view)).not.toMatch(/secret/);
    // a read as read.js makes it loses nothing by this: every named field of it is a text, a number or null already
    for (const r of [tfRead(), dvRead()]) {
      for (const [i, s] of r.stocks.entries()) {
        const sent = playerViewOf(r).stocks[i];
        expect([sent.symbol, sent.as, sent.answer, sent.word, sent.line, sent.night, sent.pattern, sent.lastStep, sent.labels]).toEqual([s.symbol, s.as, s.answer, s.word, s.line, s.night, s.pattern, s.lastStep, s.labels]);
        expect(sent.levels).toEqual(s.levels === null ? null : { stop: s.levels.stop, target: s.levels.target });
      }
    }
  });
  it('is frozen, and is the same bytes for the same read', () => {
    const view = playerViewOf(tfRead());
    expect([Object.isFrozen(view), Object.isFrozen(view.stocks), Object.isFrozen(view.stocks[0]), Object.isFrozen(view.stocks[0].levels), Object.isFrozen(view.stocks[0].labels), Object.isFrozen(view.labels)]).toEqual([true, true, true, true, true, true]);
    expect(JSON.stringify(playerViewOf(tfRead()))).toBe(JSON.stringify(view));
  });
});
