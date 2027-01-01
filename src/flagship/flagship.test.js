// src/flagship/flagship.test.js
//
// The flagship game's rules, played. This file runs in Node, and its imports
// are the guard that the folder stays Node-clean (BUILD_RULES §4): a browser
// module anywhere below these imports breaks this file. Never mock them.
//
// The first block is the acceptance test: the mockup's sample week, played by
// these rules and scored by the app's own calculateAssetScoreV3, has to end the
// way the mockup ended it: 709 to 612, and seven other weeks. (One of the seven
// is a point lower on purpose; the fixture says why.) The rest hold each rule of
// docs/FLAGSHIP_GAME_RULES.md on its own.

import { describe, expect, it } from 'vitest';
import { calculateAssetScoreV3 } from '../utils/baggerBombUtils.js';
import { VALID_TEMPO_VALUES } from '../../api/_utils/tempoDialBands.js';
import sample from './__fixtures__/sampleWeek.json';
import { CHECK, CUP, DRAFT, GROUP, PLACES, STARS, STYLES, STYLE_BY_PUSH } from './rules.js';
import { planAtCheck, planPrices, planWorth, playDay, settleCheck } from './plan.js';
import { PICKS, byPlayer, favorites, ideaOf, rosterOf, roundOf, seatOf, teamPick } from './draft.js';
import { fellHard, lineupAfterFall, lineupAfterSigning, lineupProblem, signing, teamLineup, tradePlaces, withHomework } from './lineup.js';
import { groupWeek, teamDay, weekSessions } from './week.js';
import { GROUP_MATCHES, cupWinner, firstRound, nextRound, standings, winnerOf } from './cup.js';

const MIN = 60_000;
const words = (s) => (s ? s.split(' ') : []);
/** 9:30 AM ET on a normal day, and the check that goes with it (Monday, January 11, 2027). */
const WEEK = weekSessions('2027-01-11');
const [{ openMs: OPEN, checkMs: TWO }] = WEEK;

// ── The sample week ─────────────────────────────────────────────────────────

const closeBefore = (symbol, day) => sample.stocks[symbol].moves.slice(0, day).reduce((p, m) => p * (1 + m[m.length - 1] / 100), sample.stocks[symbol].lastClose);

/** The mockup's half hours as price bars. It has no opening gaps: the first bar starts at the last close. */
function sampleDay(symbol, day, role, style) {
  const { normalDayPct, moves } = sample.stocks[symbol], lastClose = closeBefore(symbol, day), session = WEEK[day], { openMs } = session;
  const price = (pct) => lastClose * (1 + pct / 100), [first, ...rest] = moves[day];
  const bars = rest.map((pct, k) => {
    const path = k === 0 ? [0, first, pct] : [moves[day][k], pct];
    return { at: openMs + k * 30 * MIN, open: price(path[0]), high: price(Math.max(...path)), low: price(Math.min(...path)), close: price(pct) };
  });
  return { symbol, role, normalDayPct, lastClose, session, bars, styles: style ? [{ at: openMs, style }] : [] };
}
const seven = (lineup, day, styles) => words(lineup).map((symbol, k) => sampleDay(symbol, day, PLACES[k], styles.length > 1 ? styles[k] : styles[0]));

describe('the sample week of the mockup, scored by the app', () => {
  it.each(sample.weeks.map((w) => [w.total.join(' to '), w.name, w]))('ends %s: %s', (total, _name, week) => {
    const played = week.days.map((d, day) => {
      const mine = seven(d.mine, day, words(d.styles)), { checkMs } = WEEK[day];
      const check = checkMs ? planAtCheck(mine, checkMs) : null, told = week.calls[day];
      if (check) expect(check).toMatchObject({ symbol: told.symbol, reached: told.reached });
      // in the mockup the two agents split and the player answers at once
      const call = check && settleCheck({ check, checkMs, now: checkMs, answer: { how: told.how, at: checkMs }, views: { shadow: check.choices[0], coach: check.choices[1] } });
      if (call) expect(call.by).toBe('you');
      return [teamDay(mine, call).points, teamDay(seven(d.theirs, day, [])).points];
    });
    expect(played).toEqual(week.days.map((d) => d.points));
    expect(played.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]).join(' to ')).toBe(total);
  });

  it('sets the same lineups from what each agent thought that morning', () => {
    sample.mornings.forEach((m, day) => {
      const lineup = teamLineup({ roster: words(m.shadow).sort(), shadow: words(m.shadow), coach: words(m.coach), studied: words(m.studied), fell: words(m.fell) });
      expect(lineup.join(' ')).toBe(sample.weeks[0].days[day].mine);
    });
  });

  it('drafts the same seven from what each agent wanted', () => {
    const picks = words(sample.draft.picks), ideas = [];
    expect(rosterOf(picks, sample.draft.seat)).toEqual(sample.draft.mine.map((m) => m.symbol));
    for (const { pick, symbol, shadow, coach } of sample.draft.mine) {
      const { symbol: took, by } = teamPick({ shadow: [picks[0], shadow], coach: [coach], board: [], taken: picks.slice(0, pick), ideas });
      expect(took).toBe(symbol);
      expect(ideaOf(symbol, { shadow, coach })).toBe(by);
      ideas.push(by);
    }
    expect(ideas).toEqual(['shadow', 'coach', 'shadow', 'both', 'coach', 'both', 'both']);
  });

  it('is won by the team with the most points, which is what backing pays on', () => {
    const [{ days, total }] = sample.weeks, by = days.map((d) => ({ us: d.points[0], them: d.points[1] }));
    expect(groupWeek({ teams: ['us', 'them'], days: by, sessions: 5 })).toEqual({ points: { us: total[0], them: total[1] }, daysIn: 5, final: true, winners: ['us'] });
    expect(groupWeek({ teams: ['us', 'them'], days: by.slice(0, 2), sessions: 5 })).toMatchObject({ final: false, winners: ['them'] });
    expect(groupWeek({ teams: ['us', 'them'], days: [], sessions: 5 })).toMatchObject({ points: { us: 0, them: 0 }, winners: [] });
    expect(groupWeek({ teams: ['a', 'b', 'c'], days: [{ a: 5, b: 5, c: -9 }], sessions: 1 }).winners).toEqual(['a', 'b']);
    // a day on which one team's stocks had no prices, in a week with a holiday: it has as many points as before, and the week ends after its last day
    expect(groupWeek({ teams: ['a', 'b'], days: [{ a: 5, b: 9 }, { a: 1 }, { a: 1, b: 1 }, { a: 1, b: 1 }], sessions: 4 })).toEqual({ points: { a: 8, b: 11 }, daysIn: 4, final: true, winners: ['b'] });
  });
});

// ── One stock, one day ──────────────────────────────────────────────────────

/** A stock at $100 that moves 2% on a normal day: Balanced banks at $103.00 and gets out at $98.20. */
const day = (rows, more = {}) => ({
  symbol: 'XYZ', role: 'support', normalDayPct: 2, lastClose: 100, session: WEEK[0],
  bars: rows.map(([at, open, high, low, close]) => ({ at: OPEN + at * MIN, open, high, low, close })), ...more,
});
const flat = (at, price) => [at, price, price, price, price];
const style = (name, at = 0) => ({ at: OPEN + at * MIN, style: name });

describe('a plan', () => {
  it('shows its prices in whole cents, and those cents decide', () => {
    expect(planPrices({ start: 100, normalDayPct: 2, style: 'safe' })).toEqual({ start: 100, bank: 102, out: 99 });
    expect(planPrices({ start: 100, normalDayPct: 2 })).toEqual({ start: 100, bank: 103, out: 98.2 });
    expect(planPrices({ start: 100, normalDayPct: 2, style: 'bold' })).toEqual({ start: 100, bank: 104, out: 97.2 });
    expect(planPrices({ start: 70, normalDayPct: 2 })).toEqual({ start: 70, bank: 72.1, out: 68.74 }); // 72.10000000000001 and 68.73999999999999 on the way
    const p = planPrices({ start: 598, normalDayPct: 3.2 }); // 626.704 and 580.7776
    expect(p).toMatchObject({ bank: 626.71, out: 580.77 });
    const just = (high) => playDay({ ...day([[0, 598, high, 598, 620]]), normalDayPct: 3.2, lastClose: 598 });
    expect(just(626.7).end).toBeNull();
    expect(just(626.71)).toMatchObject({ end: { why: 'bank', price: 626.71 }, badges: ['bagger', 'doubleBagger'] });
  });

  it('holds a price against its own the way the player reads both, and never pays less than the price on the screen', () => {
    // Balanced banks at 103.00 and gets out at 98.20: a price that reads the same has got there, one that reads a cent short has not
    const at = (price) => playDay(day([flat(0, 100), flat(5, price)])).end, touched = (high, low) => playDay(day([[0, 100, high, low, 100]])).end, end = (why, min, price) => ({ why, at: OPEN + min * MIN, price });
    expect([at(102.9951), at(102.9949), at(98.2049), at(98.2051)]).toEqual([end('bank', 5, 103), null, end('out', 5, 98.2), null]);
    expect([touched(102.9951, 100), touched(102.9949, 100), touched(100, 98.2049), touched(100, 98.2051)]).toEqual([end('bank', 0, 103), null, end('out', 0, 98.2), null]);
    const worth = (now) => planWorth({ symbol: 'XYZ', role: 'support', normalDayPct: 2, start: 100, now });
    expect([worth(102.9951), worth(102.9949), worth(98.2049)]).toEqual([{ works: 75, fails: 75 }, { works: 75, fails: -18 }, { works: -18, fails: -18 }]);
  });

  it('always earns the bomb it was aimed at when it banks', () => {
    for (let k = 1; k <= 400; k += 1) {
      const lastClose = Math.round(700 + k * 9137.31) / 100, normalDayPct = 0.8 + ((k * 7) % 43) / 10, name = Object.keys(STYLES)[k % 3];
      const { bank } = planPrices({ start: lastClose, normalDayPct, style: name });
      const p = playDay({ ...day([[0, lastClose, bank + 1, lastClose, bank]]), lastClose, normalDayPct, styles: [style(name)] });
      expect(p.end).toMatchObject({ why: 'bank', price: bank });
      expect(p.badges).toHaveLength({ safe: 1, balanced: 2, bold: 3 }[name]);
    }
  });

  it('is worth what the app scores for its two ends, in its role', () => {
    const w = (role, name) => planWorth({ symbol: 'GEV', role, normalDayPct: 3.2, start: 598, style: name });
    expect(w('star', 'balanced')).toEqual({ works: 141, fails: -58 }); // 4.8% x 10 x 2 + 45, 2.88% x 10 x 2
    expect(w('support', 'safe')).toEqual({ works: 47, fails: -16 });
    expect(w('core', 'bold')).toEqual({ works: 191, fails: -77 }); // 96 + 95, 67.2 + a Bust
    expect(planWorth({ symbol: 'GEV', role: 'core', normalDayPct: 3.2, start: 598, raiseTo: null }).works).toBeNull();
  });

  it('pays to the point what it said it was worth', () => {
    for (let k = 1; k <= 300; k += 1) {
      const lastClose = Math.round(900 + k * 7713.7) / 100, normalDayPct = 0.7 + ((k * 11) % 47) / 10, name = Object.keys(STYLES)[k % 3], role = PLACES[k % 7];
      const { bank, out } = planPrices({ start: lastClose, normalDayPct, style: name }), worth = planWorth({ symbol: 'XYZ', role, normalDayPct, start: lastClose, style: name });
      const p = (high, low) => playDay({ ...day([[0, lastClose, high, low, lastClose]]), role, lastClose, normalDayPct, styles: [style(name)] }).points;
      expect([p(bank, lastClose), p(lastClose, out)]).toEqual([worth.works, worth.fails]);
    }
  });

  it('says while its day is on what it still pays: the bombs and the busts it has already stay, and a price behind it is the price of the moment', () => {
    // up to a BaggerBomb and back: 30 for the bank price and both bombs of the way, and -18 + 15 when it gets out
    const soFar = { symbol: 'XYZ', role: 'support', normalDayPct: 2, start: 100, hi: 1.2, lo: -0.5, now: 101 };
    expect(planWorth(soFar)).toEqual({ works: 75, fails: -3 });
    expect(planWorth({ ...soFar, hi: 0, style: 'bold', lo: -1.1, now: 98 })).toEqual({ works: 125, fails: -38 }); // a Bust on the way takes 10 from both ends
    // made Safe above its bank price, or below its get-out price: it ends at the next price, and nothing else can come of it
    expect([planWorth({ ...soFar, style: 'safe', now: 102.4 }), planWorth({ ...soFar, style: 'safe', hi: 0, now: 98.8 })]).toEqual([{ works: 39, fails: 39 }, { works: -12, fails: -12 }]);
    for (let k = 1; k <= 300; k += 1) {
      const start = Math.round(2000 + k * 6113.7) / 100, normalDayPct = 0.9 + ((k * 13) % 41) / 10, name = Object.keys(STYLES)[k % 3], role = PLACES[k % 7], { bank, out } = planPrices({ start, normalDayPct, style: name });
      const between = (share) => Math.round((out + (bank - out) * share) * 100) / 100, high = Math.max(start, between(0.55 + (k % 5) / 12)), low = Math.min(start, between(0.45 - (k % 4) / 10)), now = between(0.5);
      const played = (...more) => playDay({ ...day([[0, start, high, low, now], ...more]), role, lastClose: start, normalDayPct, styles: [style(name)] }), { hi, lo, end } = played();
      const worth = planWorth({ symbol: 'XYZ', role, normalDayPct, start, style: name, hi, lo, now });
      expect(end).toBeNull();
      expect([played([5, now, bank, now, bank]).points, played([5, now, now, out, out]).points]).toEqual([worth.works, worth.fails]);
    }
  });

  it('runs to the close when neither price comes, and scores exactly like the app', () => {
    const p = playDay(day([[0, 100, 102.4, 99, 101], [5, 101, 101.5, 98.5, 100.7]]));
    expect(p).toMatchObject({ status: 'open', end: null, price: 100.7, pct: 0.7, hi: 1.2, lo: -0.75, points: 22, badges: ['bagger'] });
    const app = calculateAssetScoreV3({ symbol: 'XYZ', tier: 'support', baseATR: 2 }, 0.7, {}, { highChange: 2.4, lowChange: -1.5 });
    expect([p.points, p.bonus, p.badges]).toEqual([app.totalPoints, app.bonusPoints, app.badges]);
    expect(playDay(day([flat(0, 99.99)])).points).toBe(0); // and not -0, which the app's own sum gives here
  });

  it('stops at its price: what the stock does later counts for nothing', () => {
    const p = playDay(day([[0, 100, 103.5, 99.9, 103.4], [5, 103.4, 109, 90, 91]]));
    expect(p).toMatchObject({ status: 'ended', end: { why: 'bank', at: OPEN, price: 103 }, pct: 3, points: 75, badges: ['bagger', 'doubleBagger'], now: { price: 91 } });
    const q = playDay(day([[0, 100, 100, 98.1, 98.3], [5, 98.3, 110, 98.3, 110]]));
    expect(q).toMatchObject({ status: 'ended', end: { why: 'out', price: 98.2 }, pct: -1.8, points: -18, badges: [] });
  });

  it('got out when one bar touched both prices, and an earlier bomb stays', () => {
    expect(playDay(day([[0, 100, 104, 98, 103]])).end).toMatchObject({ why: 'out', price: 98.2 });
    expect(playDay(day([[0, 100, 102.2, 100, 102], [5, 102, 104, 98, 103]]))).toMatchObject({ end: { why: 'out' }, points: -3, badges: ['bagger'] });
    expect(playDay(day([flat(0, 100), [5, 102.2, 102.3, 98, 98.5]]))).toMatchObject({ end: { why: 'out', price: 98.2 }, points: -3, badges: ['bagger'] }); // and so does one the same bar opened past
  });

  it('had the Bust first when one bar touched a Bust and the bank price', () => {
    expect(playDay(day([[0, 100, 104.2, 97.9, 104]], { styles: [style('bold')] }))).toMatchObject({ end: { why: 'bank', price: 104 }, lo: -1.05, points: 125, badges: ['bagger', 'doubleBagger', 'tenBagger', 'bust'] });
  });

  it('ends at the opening price when the stock opens past one of its prices', () => {
    expect(playDay(day([[0, 107, 108, 106, 106]]))).toMatchObject({ end: { why: 'bank', price: 107 }, points: 165, badges: ['bagger', 'doubleBagger', 'tenBagger'] });
    expect(playDay(day([[0, 95, 99, 94, 99]]))).toMatchObject({ end: { why: 'out', price: 95 }, points: -115, badges: ['bust', 'crash', 'meltdown'] });
  });

  it("counts from the opening price on a stock's first day, so an overnight jump pays nobody", () => {
    const p = playDay(day([[0, 107, 108, 106, 107.5]], { firstDay: true }));
    expect(p).toMatchObject({ start: 107, end: null, points: 5, badges: [] });
    expect(playDay(day([[0, 107, 110.3, 107, 110]], { firstDay: true, lastClose: undefined })).end).toMatchObject({ why: 'bank', price: 110.21 });
  });

  it('changes from the next bar on, and ends at once when the price is already past the new one', () => {
    const rows = [[0, 100, 102.5, 100, 102.4], [5, 102.4, 102.6, 102, 102.1], [10, 102.1, 102.2, 101, 101]];
    expect(playDay(day(rows)).end).toBeNull();
    expect(playDay(day(rows, { styles: [style('balanced'), style('safe', 3)] })).end).toEqual({ why: 'bank', at: OPEN + 5 * MIN, price: 102.4 });
    expect(playDay(day(rows, { styles: [style('safe')] })).end).toEqual({ why: 'bank', at: OPEN, price: 102 });
    const fell = [[0, 100, 100, 98.5, 98.6], [5, 98.6, 99, 98.5, 99]];
    expect(playDay(day(fell, { styles: [style('balanced'), style('safe', 1)] })).end).toEqual({ why: 'out', at: OPEN + 5 * MIN, price: 98.6 });
    // it says how bold it is by now, and not yet what was said after the last price there is
    expect([3, 10, 11].map((min) => playDay(day(rows, { styles: [style('balanced'), style('bold', min)] })).style)).toEqual(['bold', 'bold', 'balanced']);
  });

  it('counts only from the bell to the close, and ends on the official close', () => {
    const early = flat(-30, 120), late = flat(391, 80), d = day([flat(0, 101), flat(389, 101.5)]);
    expect(playDay(day([early, flat(0, 101), flat(389, 101.5), flat(390, 130), late]))).toEqual(playDay(d));
    expect(playDay(day([early, flat(0, 101), late], { firstDay: true })).start).toBe(101);
    expect(playDay({ ...d, close: 101.7 })).toMatchObject({ status: 'open', price: 101.7, points: 17 });
    expect(playDay({ ...d, close: 103 }).end).toEqual({ why: 'bank', at: WEEK[0].closeMs, price: 103 });
    expect(playDay(day([], { close: 101 }))).toMatchObject({ status: 'open', points: 10 }); // no bars, only the close
  });

  it('is Balanced when nobody chose, and reads bars in any order', () => {
    const rows = [[0, 100, 101, 100, 101], [5, 101, 103.2, 101, 103]], d = day(rows);
    expect(playDay({ ...d, bars: [...d.bars].reverse() })).toEqual(playDay(d));
    expect(playDay(d)).toMatchObject({ style: 'balanced', end: { price: 103 } });
  });

  it('scores nothing, and says so, without a price or a normal day', () => {
    const none = { status: 'no_data', points: 0, end: null, badges: [], price: null, pct: 0, x: 0, hi: 0, lo: 0, now: null }; // a screen that asks how far it is gets a number
    for (const d of [day([]), day([[0, 100, 99, 100, 100]]), day([[0, 100, 104, 101, 96]]), day([flat(0, 101)], { normalDayPct: 0 }), day([flat(0, 101)], { normalDayPct: undefined }), day([flat(0, 101)], { lastClose: null }), day([], { firstDay: true }), { ...day([]), bars: undefined }, { ...day([]), bars: [null] }]) {
      expect(playDay(d)).toMatchObject(none);
    }
    // a broken bar is left out, the rest of the day still plays
    const d = day([flat(0, 101)]);
    expect(playDay({ ...d, bars: [...d.bars, { at: OPEN + 5 * MIN, open: 0, high: 0, low: 0, close: 0 }] })).toMatchObject({ price: 101, points: 10 });
  });
});

// ── The check at 2:00 PM ────────────────────────────────────────────────────

describe('the plan check', () => {
  const at = (min) => (TWO - OPEN) / MIN + min; // minutes from the bell to a moment around the check
  const settle = (check, more = {}) => settleCheck({ check, checkMs: TWO, now: TWO + 60 * MIN, views: { shadow: check.choices[0], coach: check.choices[1] }, ...more });
  const reached = (after) => day([flat(0, 100), [at(-10), 102, 103.4, 102, 103.2], ...after]);

  it('talks about the stock furthest along that is still running', () => {
    const done = day([[0, 100, 103.5, 100, 103.5]], { symbol: 'DONE' }), slow = day([flat(0, 100.5)], { symbol: 'SLOW' }), far = day([flat(0, 101.2)], { symbol: 'FAR' });
    expect(planAtCheck([slow, done, far], TWO)).toEqual({ symbol: 'FAR', place: 2, x: 0.6, reached: false, raiseTo: null, choices: ['keep', 'bank'] });
    expect(planAtCheck([{ ...far, symbol: 'TWIN' }, far], TWO).symbol).toBe('TWIN'); // even: the higher place
    expect(planAtCheck([done, day([])], TWO)).toBeNull();
    // only what happened before the check is known at the check
    expect(planAtCheck([slow, day([flat(0, 100), flat(at(0), 102.9)], { symbol: 'LATER', close: 102.9 })], TWO).symbol).toBe('SLOW');
    // nor does a stock without any prices yet take the check away from the others
    expect(planAtCheck([{ ...day([], { symbol: 'NONE' }), bars: undefined }, slow], TWO).symbol).toBe('SLOW');
    // and in the evening, with the answer and the close in hand, it was about the same plan
    const settled = { ...far, close: 105, call: settle(planAtCheck([far], TWO), { answer: { how: 'bank', at: TWO } }) };
    expect(planAtCheck([slow, done, settled], TWO)).toEqual(planAtCheck([slow, done, far], TWO));
  });

  it('can raise a plan that reached its price in the half hour before and is still there', () => {
    expect(planAtCheck([reached([])], TWO)).toMatchObject({ x: 1.6, reached: true, raiseTo: 2, choices: ['raise', 'bank'] });
    expect(planAtCheck([day([flat(0, 100), [at(-31), 102, 103.4, 102, 103.2]])], TWO)).toBeNull(); // too long ago
    expect(planAtCheck([day([flat(0, 100), [at(-10), 102, 103.4, 102, 102.9]])], TWO)).toBeNull(); // slipped back: banked, done
    expect(planAtCheck([day([flat(0, 100), [at(-5), 102, 104.6, 102, 104.4]])], TWO)).toMatchObject({ reached: true, raiseTo: null }); // no bomb left: to the close
    // a hair under its price, and it reads the same: still there, and raised to the bomb after the one it has
    expect(planAtCheck([day([flat(0, 100), [at(-10), 102, 103.4, 102, 102.9951]])], TWO)).toMatchObject({ reached: true, raiseTo: 2 });
  });

  it('keeps, banks or raises, and the plan plays on from there', () => {
    const rest = [flat(at(5), 103.6), [at(60), 103.6, 104.2, 103.5, 104.1]], d = reached(rest), check = planAtCheck([d], TWO);
    const played = (how, min = 3) => playDay({ ...d, call: settle(check, { answer: { how, at: TWO + min * MIN } }) });
    expect(playDay(d)).toMatchObject({ end: { why: 'bank', price: 103 }, points: 75 }); // nobody spoke: banked at its price
    expect(played('bank')).toMatchObject({ end: { why: 'call', at: TWO + 3 * MIN, price: 103.6 }, points: 81 }); // the first price after the answer
    expect(played('raise')).toMatchObject({ end: { why: 'bank', price: 104 }, points: 135, badges: ['bagger', 'doubleBagger', 'tenBagger'] });
    const open = day([flat(0, 101), ...rest.map(([m]) => flat(m, 101.4))]), c = planAtCheck([open], TWO);
    expect(playDay({ ...open, call: settle(c, { answer: { how: 'bank', at: TWO } }) })).toMatchObject({ end: { why: 'call', price: 101.4 }, points: 14 });
    expect(playDay({ ...open, call: settle(c, { answer: { how: 'keep', at: TWO } }) })).toEqual(playDay(open));
  });

  it('never pays less than the price a plan had already reached, and never pays a spike nobody could have taken', () => {
    const d = reached([flat(at(2), 105), flat(at(5), 102.5), flat(at(90), 101)]), check = planAtCheck([d], TWO);
    expect(playDay({ ...d, call: settle(check, { answer: { how: 'bank', at: TWO + 4 * MIN } }) })).toMatchObject({ end: { why: 'bank', price: 103 }, points: 75 });
    const raised = playDay({ ...d, call: settle(check, { answer: { how: 'raise', at: TWO + 4 * MIN } }) });
    expect(raised).toMatchObject({ status: 'open', pct: 1, badges: ['bagger', 'doubleBagger'], points: 55 }); // the 105 passed before the answer
  });

  it('a raised plan still gets out, and a later word on the dial wins', () => {
    const rest = [flat(at(5), 103.5), [at(30), 103.5, 103.6, 98, 98.5]], d = reached(rest), check = planAtCheck([d], TWO), call = settle(check, { answer: { how: 'raise', at: TWO } });
    expect(playDay({ ...d, call })).toMatchObject({ end: { why: 'out', price: 98.2 } });
    expect(playDay({ ...d, call, styles: [{ at: TWO + 10 * MIN, style: 'safe' }] }).end).toEqual({ why: 'bank', at: TWO + 30 * MIN, price: 103.5 });
    // both at the very same moment: the raise stands, unless the word on the dial came after it
    const ends = (more) => playDay({ ...d, call, styles: [{ at: TWO, style: 'safe', ...more }] }).end.why;
    expect([ends(), ends({ after: true })]).toEqual(['out', 'bank']);
    const top = day([flat(0, 100), [at(-5), 102, 104.6, 102, 104.4], flat(at(0), 104.5), flat(at(100), 109)]), last = planAtCheck([top], TWO);
    expect(playDay({ ...top, call: settle(last, { answer: { how: 'raise', at: TWO } }) })).toMatchObject({ status: 'open', price: 109, points: 185 });
  });

  it('a raised price belongs to the style it was raised from: another style goes by its own, and back on the first one it is back', () => {
    const d = reached([flat(at(5), 103.5), flat(at(10), 103.5), flat(at(15), 103.5), [at(30), 103.5, 104.3, 103.4, 104.2]]), call = settle(planAtCheck([d], TWO), { answer: { how: 'raise', at: TWO } });
    const ends = (...styles) => playDay({ ...d, call, styles: styles.map(([name, min, more]) => ({ at: TWO + min * MIN, style: name, ...more })) }).end;
    expect(ends()).toEqual({ why: 'bank', at: TWO + 30 * MIN, price: 104 });
    expect(ends(['bold', 6], ['balanced', 8])).toEqual({ why: 'bank', at: TWO + 30 * MIN, price: 104 });
    expect(ends(['bold', 0, { after: true }], ['balanced', 0, { after: true }])).toEqual({ why: 'bank', at: TWO + 30 * MIN, price: 104 });
    expect(ends(['safe', 6], ['balanced', 8])).toEqual({ why: 'bank', at: TWO + 30 * MIN, price: 104 }); // both words before the next price: only the last one counts
    expect(ends(['safe', 6], ['balanced', 11])).toEqual({ why: 'bank', at: TWO + 10 * MIN, price: 103.5 }); // as Safe it was past its price, and a plan that ended stays ended
  });

  it('changes nothing when the plan ended by itself before the answer', () => {
    const d = day([flat(0, 102), [at(1), 102, 103.1, 102, 103.1], flat(at(10), 104.5)]), check = planAtCheck([d], TWO);
    expect(check.reached).toBe(false);
    expect(playDay({ ...d, call: settle(check, { answer: { how: 'bank', at: TWO + 8 * MIN } }) }).end).toEqual({ why: 'bank', at: TWO + 1 * MIN, price: 103 });
  });

  it('works before the next price is in', () => {
    const open = day([flat(0, 101)]), d = reached([]);
    expect(playDay({ ...open, call: settle(planAtCheck([open], TWO), { answer: { how: 'bank', at: TWO } }) }).end).toEqual({ why: 'call', at: TWO, price: 101 });
    expect(playDay({ ...d, call: settle(planAtCheck([d], TWO), { answer: { how: 'raise', at: TWO } }) })).toMatchObject({ status: 'open', price: 103.2, hi: 1.6 });
  });

  it('asks the player only when the two agents split, for fifteen minutes', () => {
    const check = planAtCheck([day([flat(0, 101)])], TWO), split = { shadow: 'bank', coach: 'keep' };
    expect(settle(check, { views: { shadow: 'bank', coach: 'bank' } })).toMatchObject({ how: 'bank', by: 'both', at: TWO });
    expect(settle(check, { views: split, now: TWO + 14 * MIN })).toBeNull();
    expect(settle(check, { views: split, now: TWO + 14 * MIN, answer: { how: 'bank', at: TWO + 14 * MIN } })).toMatchObject({ how: 'bank', by: 'you', at: TWO + 14 * MIN });
    expect(settle(check, { views: split })).toMatchObject({ how: 'keep', by: 'away', at: TWO + 15 * MIN }); // Coach, unless the player named Shadow
    expect(settle(check, { views: split, away: 'shadow' })).toMatchObject({ how: 'bank', by: 'away' });
    for (const answer of [{ how: 'bank', at: TWO + 15 * MIN }, { how: 'bank', at: TWO - 1 }, { how: 'raise', at: TWO }]) expect(settle(check, { views: split, answer }).by).toBe('away');
  });

  it('follows a standing order, and an agent that said nothing changes nothing', () => {
    const up = planAtCheck([day([flat(0, 101)])], TWO), down = planAtCheck([day([flat(0, 99)])], TWO), even = planAtCheck([day([flat(0, 100)])], TWO);
    expect(settle(up, { order: 'bank' })).toMatchObject({ how: 'bank', by: 'order', at: TWO });
    expect(settle(up, { order: 'keep', views: { shadow: 'bank', coach: 'bank' } })).toMatchObject({ how: 'keep', by: 'order' });
    expect([settle(down, { order: 'bank' }).how, settle(even, { order: 'bank' }).how]).toEqual(['keep', 'keep']); // there is no gain to bank
    const slips = (price) => playDay({ ...day([flat(0, 101), flat(at(0), price)]), call: settle(up, { order: 'bank' }) }).end?.price ?? null;
    expect([slips(100.4), slips(100), slips(99.5)]).toEqual([100.4, null, null]); // and none when it is gone by the first price after the check
    expect(playDay({ ...day([flat(0, 101), flat(at(0), 99.5)]), call: settle(up, { answer: { how: 'bank', at: TWO } }) }).end.price).toBe(99.5); // the player may take a small loss
    expect(settle(up, { views: { shadow: 'bank', coach: null } })).toMatchObject({ how: 'keep', by: 'plan' });
    expect(settle(up, { views: null })).toMatchObject({ how: 'keep', by: 'plan' });
  });

  it('only ever touches the stock it was about', () => {
    const a = day([flat(0, 101), flat(at(1), 101)], { symbol: 'A' }), b = day([flat(0, 100.5), flat(at(1), 100.5)], { symbol: 'B' });
    const call = settle(planAtCheck([a, b], TWO), { order: 'bank' });
    expect(teamDay([a, b], call).stocks.map((s) => s.end?.why ?? null)).toEqual(['call', null]);
    expect(teamDay([a, b], call).points).toBe(15);
  });
});

// ── The week, the draft, the lineup, a signing ──────────────────────────────

describe('the week', () => {
  const et = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(ms);
  const checks = (monday) => weekSessions(monday).map((s) => (s.checkMs ? et(s.checkMs) : null));

  it('is checked at 2:00 PM on its first and last trading day', () => {
    expect(checks('2027-01-11')).toEqual(['Mon 2:00 PM', null, null, null, 'Fri 2:00 PM']);
    expect(checks('2027-01-18')).toEqual(['Tue 2:00 PM', null, null, 'Fri 2:00 PM']); // Monday is a holiday: four days
    expect(checks('2026-11-23')).toEqual(['Mon 2:00 PM', null, null, 'Fri 11:00 AM']); // closes at 1:00 PM after Thanksgiving
    expect(checks('2027-03-15')[0]).toBe('Mon 2:00 PM'); // the clocks have changed
  });

  it('is never guessed', () => {
    expect(weekSessions('2027-01-12')).toBeNull();
    expect(weekSessions('2027-12-27')).toEqual(expect.any(Array));
    expect(weekSessions('2028-01-03')).toBeNull(); // the app's calendar ends with 2027
    expect(weekSessions('soon')).toBeNull();
  });
});

describe('the draft', () => {
  it('is a snake of 28 picks: the player picks in odd rounds, the team in even ones', () => {
    expect(PICKS).toBe(28);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(seatOf)).toEqual([0, 1, 2, 3, 3, 2, 1, 0, 0]);
    expect([0, 1, 2, 3].map((seat) => rosterOf([...Array(PICKS).keys()], seat).length)).toEqual([7, 7, 7, 7]);
    expect([0, 1, 2, 3, 4, 5, 6].map((r) => byPlayer(r * DRAFT.teams))).toEqual([true, false, true, false, true, false, true]);
    expect(roundOf(27)).toBe(6);
  });

  it('lets the two agents take turns when they split', () => {
    const pick = (ideas) => teamPick({ shadow: ['S'], coach: ['C'], board: ['S', 'C'], ideas });
    expect([[], ['shadow'], ['shadow', 'coach'], ['coach', 'both', 'player'], ['shadow', 'player']].map((i) => pick(i).by)).toEqual(['shadow', 'coach', 'shadow', 'shadow', 'coach']);
    expect(teamPick({ shadow: ['X', 'S'], coach: ['X', 'C'], board: [], taken: [] })).toEqual({ symbol: 'X', by: 'both' });
    expect([['S', 'shadow'], ['C', 'coach'], ['Z', 'player']].map(([s]) => ideaOf(s, { shadow: 'S', coach: 'C' }))).toEqual(['shadow', 'coach', 'player']);
  });

  it('never stalls: an agent with nothing to say takes what the board shows next', () => {
    expect(favorites({ shadow: ['A'], coach: [], board: ['A', 'B', 'C'], taken: ['A'] })).toEqual({ shadow: 'B', coach: 'B' });
    expect([favorites({ shadow: ['C'], board: ['A', 'B', 'C'] }), favorites({ coach: ['C'], board: ['A', 'B', 'C'] })]).toEqual([{ shadow: 'C', coach: 'A' }, { shadow: 'A', coach: 'C' }]); // and never what the other one wants
    expect(teamPick({ board: ['A', 'B'], taken: ['A'] })).toEqual({ symbol: 'B', by: 'both' });
    expect(teamPick({ board: ['A'], taken: ['A'] }).symbol).toBeNull();
  });
});

describe('the lineup', () => {
  const roster = words('A B C D E F G'), base = { roster, shadow: words('A B C D E F G'), coach: words('G F E D C B A') };

  it('names one Star each, both from studied stocks while there are any', () => {
    expect(teamLineup({ ...base, studied: roster }).join('')).toBe('AGFEDCB');
    expect(teamLineup({ ...base, studied: ['C', 'D'] }).join('')).toBe('CDGFEBA');
    expect(teamLineup({ ...base, studied: ['C'] }).join('')).toBe('CGFEDBA'); // one studied: the coach's first fills the other Star
    expect(teamLineup({ ...base, studied: [] }).join('')).toBe('AGFEDCB');
    expect(teamLineup({ roster, shadow: ['B', 'nobody'], coach: null, studied: roster }).join('')).toBe('BACDEFG'); // an agent left some out
  });

  it('moves a stock that fell hard down to Support, when that is the standing order', () => {
    expect(teamLineup({ ...base, studied: roster, fell: ['G', 'A'] }).join('')).toBe('BFEDCGA');
    expect([fellHard(-2, 2), fellHard(-1.99, 2), fellHard(3, 2)]).toEqual([true, false, false]);
  });

  it('refuses a lineup that is not the roster, or a Star nobody studied', () => {
    const say = (s, studied = ['A', 'B', 'C']) => lineupProblem({ lineup: s.split(''), roster, studied });
    expect([say('ABCDEFG'), say('ABCDEF'), say('ABCDEFF'), say('ABCDEFX'), say('ADBCEFG')]).toEqual([null, 'not_the_roster', 'not_the_roster', 'not_the_roster', 'star_not_studied']);
    expect([say('ADBCEFG', ['A']), say('DEABCFG', ['A']), say('DEABCFG', [])]).toEqual([null, 'star_not_studied', null]);
  });

  it('trades two places, but not into a Star without homework', () => {
    const trade = (a, b, studied = ['A', 'B', 'C']) => tradePlaces({ lineup: roster, a, b, studied });
    expect(trade('A', 'C').lineup.join('')).toBe('CBADEFG');
    expect(trade('F', 'D').lineup.join('')).toBe('ABCFEDG');
    expect(trade('A', 'D')).toEqual({ ok: false, why: 'star_not_studied', symbol: 'D' });
    expect(trade('D', 'A')).toEqual({ ok: false, why: 'star_not_studied', symbol: 'D' });
    expect(trade('A', 'B', []).ok).toBe(true); // both are Stars already
    expect([trade('A', 'Z'), trade('Z', 'A')]).toEqual(Array(2).fill({ ok: false, why: 'not_in_lineup', symbol: 'Z' }));
    // one studied stock: B stands in as a Star, and the player may send another one in its place, but never for the one that is studied
    expect(trade('B', 'F', ['A']).lineup.join('')).toBe('AFCDEBG');
    expect([trade('A', 'F', ['A']), trade('B', 'D', ['A', 'C'])]).toEqual([{ ok: false, why: 'star_not_studied', symbol: 'F' }, { ok: false, why: 'star_not_studied', symbol: 'D' }]);
  });

  it("moves a stock that fell hard to the end of the player's own lineup too, and never leaves a Star without homework for it", () => {
    const own = (fell, studied) => lineupAfterFall({ lineup: words('D B A C E F G'), fell, studied }).join('');
    expect([own(['B'], ['A', 'B', 'D']), own(['D', 'A'], ['A', 'B', 'C', 'D']), own([], ['B', 'D'])]).toEqual(['DACEFGB', 'BCEFGDA', 'DBACEFG']);
    expect(own(['B'], ['B', 'D'])).toBe('DBACEFG'); // nobody else is studied
  });

  it('puts a signing in the place of the stock that left, or below the Stars until it is studied', () => {
    const put = (drop, studied) => lineupAfterSigning({ lineup: roster, add: 'N', drop, studied }).join('');
    expect(put('E', ['A', 'B'])).toBe('ABCDNFG');
    expect(put('A', ['A', 'B', 'D'])).toBe('DBCNEFG');
    expect(put('A', ['A', 'B', 'D', 'N'])).toBe('NBCDEFG');
    expect(put('A', [])).toBe('NBCDEFG'); // nobody below is studied either
    expect(put('E', ['A', 'N'])).toBe('ANCDBFG'); // B stood in as a Star, and the new one has been studied
  });

  it('gives the place of a stand-in Star to the first one below that has been studied', () => {
    const home = (studied) => withHomework({ lineup: words('D B A C E F G'), studied }).join('');
    expect([home(['B']), home(['B', 'F']), home(['F', 'G']), home([]), home(['D', 'B', 'A'])]).toEqual(['DBACEFG', 'FBACEDG', 'FGACEDB', 'DBACEFG', 'DBACEFG']);
  });
});

describe('a signing', () => {
  const rosters = { us: words('A B C D E F G'), them: words('H I J K L M O') }, inPlay = words('A B C D E F G H I J K L M O N P');
  const sign = (more) => signing({ at: WEEK[1].openMs + MIN, team: 'us', add: 'N', drop: 'C', rosters, inPlay, used: 0, sessions: WEEK, ...more });

  it('plays from the next bell that has not rung', () => {
    expect(sign()).toEqual({ ok: true, from: '2027-01-13', roster: words('A B N D E F G') });
    expect(sign({ at: WEEK[1].openMs - 1 }).from).toBe('2027-01-12');
    expect(sign({ at: WEEK[1].openMs }).from).toBe('2027-01-13'); // the bell has rung
    expect(sign({ at: WEEK[0].openMs - 12 * 60 * MIN }).from).toBe('2027-01-11');
    expect(sign({ at: WEEK[4].openMs })).toEqual({ ok: false, why: 'week_is_over' });
  });

  it('is one a week, of a stock that is free and in play, for one of your own', () => {
    expect([sign({ used: 1 }), sign({ add: 'H' }), sign({ add: 'B' }), sign({ add: 'ZZZ' }), sign({ drop: 'H' }), sign({ team: 'nobody' })].map((r) => r.why))
      .toEqual(['none_left', 'taken', 'taken', 'not_in_play', 'not_yours', 'not_yours']);
  });
});

// ── The group and the cup ───────────────────────────────────────────────────

describe('the group', () => {
  const m = (a, b, aPoints, bPoints) => ({ a, b, aPoints, bPoints });
  it('has everybody meet everybody once in three weeks', () => {
    expect(GROUP_MATCHES).toHaveLength(GROUP.weeks);
    expect(GROUP_MATCHES.map((w) => w.flat().sort())).toEqual(Array(GROUP.weeks).fill([0, 1, 2, 3]));
    expect(new Set(GROUP_MATCHES.flat().map((m) => m.join())).size).toBe(6);
  });

  it('ranks by wins, half a win for a tie, then points, then the best week', () => {
    const table = standings(['A', 'B', 'C', 'D'], [m('A', 'B', 500, 400), m('C', 'D', 300, 300), m('A', 'C', 200, 250), m('B', 'D', 600, 100)]);
    expect(table.map((r) => [r.team, r.wins, r.losses, r.ties, r.points, r.place, r.through])).toEqual([
      ['C', 1, 0, 1, 550, 1, true], ['B', 1, 1, 0, 1000, 2, true], ['A', 1, 1, 0, 700, 3, false], ['D', 0, 1, 1, 400, 4, false],
    ]);
    const even = standings(['A', 'B', 'C', 'D'], [m('A', 'B', 100, 100), m('C', 'D', 95, 110), m('A', 'C', 100, 105), m('B', 'D', 100, 90)]);
    expect(even.map((r) => r.team)).toEqual(['B', 'D', 'C', 'A']); // D and C have the same record and points: the better single week
    const ties = standings(['A', 'B', 'C', 'D'], [m('A', 'B', 100, 100), m('A', 'C', 100, 100), m('D', 'B', 300, 200), m('D', 'C', 300, 400)]);
    expect(ties.map((r) => r.team)).toEqual(['C', 'D', 'A', 'B']); // A's two ties are worth D's one win, and D has more points
    expect(standings(['A', 'B', 'C', 'D'], []).map((r) => r.team)).toEqual(['A', 'B', 'C', 'D']);
    expect([winnerOf(m('A', 'B', 1, 2)), winnerOf(m('A', 'B', 2, 1)), winnerOf(m('A', 'B', 2, 2))]).toEqual(['B', 'A', null]);
  });

  it('counts the points of a week that is still being played, and its winner only once it has ended', () => {
    const played = [m('A', 'B', 500, 400), m('C', 'D', 300, 350)], now = [{ ...m('A', 'C', 10, 260), live: true }, { ...m('B', 'D', 40, 40), live: true }];
    const row = ({ team, wins, losses, ties, points, best }) => [team, wins, losses, ties, points, best];
    expect(standings(['A', 'B', 'C', 'D'], [...played, ...now]).map(row)).toEqual([['A', 1, 0, 0, 510, 500], ['D', 1, 0, 0, 390, 350], ['C', 0, 1, 0, 560, 300], ['B', 0, 1, 0, 440, 400]]);
    expect(standings(['A', 'B', 'C', 'D'], [...played, ...now.map((x) => ({ ...x, live: false }))]).map(row)).toEqual([['D', 1, 0, 1, 390, 350], ['C', 1, 1, 0, 560, 300], ['A', 1, 1, 0, 510, 500], ['B', 0, 1, 1, 440, 400]]);
  });
});

describe('the cup', () => {
  const row = (team, wins, points) => ({ team, wins, ties: 0, points, best: 0 });
  const tables = [[row('H1', 3, 900), row('H2', 2, 800)], [row('C1', 2, 700), row('C2', 2, 650)], [row('S1', 3, 950), row('S2', 1, 500)], [row('P1', 2, 720), row('P2', 2, 640)]];
  const played = (matches, points) => matches.map((m, k) => ({ ...m, aPoints: points[k][0], bPoints: points[k][1] }));
  const pairs = (matches) => matches.map((m) => `${m.a.team} ${m.b.team}`);

  it('starts with every group winner against a runner-up of another group, as the mockup draws it', () => {
    const first = firstRound(tables);
    expect(pairs(first)).toEqual(['H1 C2', 'S1 P2', 'C1 H2', 'P1 S2']);
    expect(first.map((m) => [m.match, m.draft, m.a.seed, m.b.seed])).toEqual([[1, 1, 2, 6], [2, 1, 1, 7], [3, 2, 4, 5], [4, 2, 3, 8]]);
    expect(firstRound(tables.slice(1))).toBeNull();
  });

  it('plays down to a final and a match for third, and a tie goes to the higher seed', () => {
    const semis = nextRound(played(firstRound(tables), [[10, 10], [5, 6], [1, 2], [9, 3]]));
    expect([...firstRound(tables), ...semis].map((m) => `${m.round} ${m.match}${m.forThird ? ' for third' : ''}`)).toEqual(['quarterfinal 1', 'quarterfinal 2', 'quarterfinal 3', 'quarterfinal 4', 'semifinal 1', 'semifinal 2']);
    expect(pairs(semis)).toEqual(['H1 P2', 'H2 P1']);
    const last = nextRound(played(semis, [[4, 8], [7, 7]]));
    expect(pairs(last)).toEqual(['P2 P1', 'H1 H2']);
    expect(last.map((m) => [m.round, m.draft, m.forThird])).toEqual([['final', 1, false], ['final', 1, true]]);
    expect(cupWinner(played(last, [[3, 1], [0, 0]])[0]).team).toBe('P2');
    expect(nextRound(played(last, [[3, 1], [0, 0]]))).toBeNull();
  });
});

// ── The numbers ─────────────────────────────────────────────────────────────

describe('the numbers of the game', () => {
  it('are the ones in docs/FLAGSHIP_GAME_RULES.md', () => {
    expect(PLACES.join(' ')).toBe('star star core core support support support');
    expect([STARS, DRAFT.teams, DRAFT.rounds, DRAFT.pickMs, GROUP.advance, CUP.groups * GROUP.advance]).toEqual([2, 4, 7, 45_000, 2, 8]);
    expect(Object.values(STYLES).map((s) => [s.label, s.bank, s.out])).toEqual([['Safe', 1, 0.5], ['Balanced', 1.5, 0.9], ['Bold', 2, 1.4]]);
    expect([CHECK.beforeCloseMs, CHECK.reachedWithinMs, CHECK.answerWithinMs].map((ms) => ms / MIN)).toEqual([120, 30, 15]);
    expect(VALID_TEMPO_VALUES.map((push) => STYLE_BY_PUSH[push])).toEqual(['safe', 'balanced', 'bold']); // the app's own words for a coach's push
  });
});
