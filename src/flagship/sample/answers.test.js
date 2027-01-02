// src/flagship/sample/answers.test.js
//
// ONE QUESTION, ONE ANSWER. facts.test.js follows the market and the two agents
// over whole days; this file asks factsOf the single questions that a screen
// prints as they come: whose idea a pick was, what each agent wants next, who
// had a call right, which stock moves, whose a stock is. Each answer is worked
// out here a second time, another way.

import { describe, expect, it } from 'vitest';
import { PICKS, seatOf } from '../draft.js';
import { PLACES, STYLE_BY_PUSH } from '../rules.js';
import { COACHES, PUSHES, coachOf } from '../coaches.js';
import { factsOf, nextPick } from '../__fixtures__/sample.js';
import { CHECK, CLOSE, WEEK } from './market.js';
import { coachChecks, coachMood, coachScore, fitsDirection, shadowScore, viewsAtCheck } from './opinions.js';
import { DIRECTIONS, LOADOUT, RIVAL, TEAMS, YOU } from './people.js';
import { createSampleGame } from './sampleGame.js';
import { SLATE, stockOf } from './slate.js';

const MONDAY = 0, TUESDAY = 1, WEDNESDAY = 2, THURSDAY = 3;
const SYMBOLS = SLATE.map((s) => s.symbol), SUPPORT = PLACES.indexOf('support');
const groupOf = (symbol) => stockOf(symbol).groups[0];
const withCoach = (id, more) => ({ ...LOADOUT, coach: id, habits: coachOf(id).starts, ...more });
const DIVERSIFIER = withCoach('diversifier');

/** A week somebody plays without motion, so it goes from stop to stop. */
function open(startAt, moves = () => {}) {
  const game = createSampleGame({ startAt, calm: true });
  moves(game.act, () => game.snapshot());
  return { act: game.act, facts: () => game.snapshot() };
}
/** A draft with the player's first picks made, and the others' after each. */
const draft = (loadout = LOADOUT, ...picks) => open('draft', (act) => { act.setLoadout(loadout); picks.forEach((symbol) => act.draft(symbol)); });
/** The week after a draft that was left to the team. */
const week = (loadout, moves = () => {}) => open('draft', (act, facts) => { act.setLoadout(loadout); act.leaveDraftToTeam(); act.toWeek(); moves(act, facts); });
const toWednesday = (act) => { act.play(); act.answer('coach'); act.play(); };

describe('in the draft', () => {
  it('the board opens with the three stocks both agents together want most, and the loadout names the same three', () => {
    for (const { id } of COACHES) {
      const loadout = withCoach(id), { opensWith, draftBoard } = draft(loadout).facts(), both = (s) => shadowScore(s, loadout) + coachScore(s, loadout, []);
      const all = SYMBOLS.slice().sort((a, b) => both(b) - both(a) || a.localeCompare(b));
      expect(opensWith(loadout), id).toEqual(all.slice(0, 3));
      expect(draftBoard().board, id).toEqual(all.filter((s) => draftBoard().board.includes(s))); // two are gone already
    }
  });

  it('a first choice is the first choice of the one who has it', () => {
    const { draftBoard, wantedBy } = draft().facts(), { shadow: [shadow], coach: [coach] } = draftBoard();
    expect(shadow).not.toBe(coach);
    expect([shadow, coach].map((s) => wantedBy(s).first)).toEqual([{ shadow: true, coach: false }, { shadow: false, coach: true }]);
  });

  it('what each agent would want after a pick is another stock, and for a Diversifier one of another group', () => {
    for (const loadout of [LOADOUT, ...PUSHES.map((p) => ({ ...DIVERSIFIER, push: p.id }))]) {
      const { draftBoard, wantsAfter } = draft(loadout).facts();
      for (const symbol of draftBoard().board) {
        const next = wantsAfter(symbol);
        expect([next.shadow, next.coach], symbol).not.toContain(symbol);
        if (loadout !== LOADOUT) expect(groupOf(next.coach), `${next.coach} after ${symbol}`).not.toBe(groupOf(symbol));
      }
    }
  });

  it('a Diversifier counts the picks made so far, and names the group it counts', () => {
    const { act, facts } = draft(DIVERSIFIER), name = (symbol) => facts().groupName(symbol);
    SYMBOLS.forEach((symbol) => expect(facts().coachLine(symbol), symbol).toBe(`Our only one in ${name(symbol)}. It fills a gap.`));
    act.draft('GEV');
    const { team } = facts().draftBoard(), held = (symbol) => team.filter((s) => s !== symbol && groupOf(s) === groupOf(symbol)).length;
    facts().draftBoard().board.forEach((symbol) => expect(facts().coachLine(symbol), symbol).toBe(held(symbol) ? `Our second in ${name(symbol)}. That is plenty.` : `Our only one in ${name(symbol)}. It fills a gap.`));
    expect(team).toHaveLength(2);
  });

  it('whose idea a pick was goes by the team as it was then, so the two take turns to the end', () => {
    const { act, facts } = draft(DIVERSIFIER, 'COST');
    act.leaveDraftToTeam();
    expect(facts().draftBoard().mine.map((m) => m.idea)).toEqual(['coach', 'shadow', 'coach', 'shadow', 'coach', 'shadow', 'coach']);
  });

  it('a stock the player drafted is theirs, with a plan, and one that is gone is somebody else\'s', () => {
    const before = draft().facts(), { hasPlan, sideOf } = draft(LOADOUT, 'KO').facts();
    expect([before.hasPlan('KO'), before.sideOf('KO')]).toEqual([false, 'board']); // on nobody's short list
    expect([hasPlan('KO'), sideOf('KO'), sideOf('TSLA')]).toEqual([true, 'board', 'gone']);
  });

  it('a rival whose own list has run out takes the first stock that is left, and never one of the player\'s direction', () => {
    const { wants } = TEAMS[RIVAL], picks = [...wants, ...SYMBOLS.filter((s) => !wants.includes(s)).slice(-5)], left = SYMBOLS.filter((s) => !picks.includes(s));
    expect(seatOf(picks.length)).toBe(RIVAL);
    expect(fitsDirection(left[0], LOADOUT)).toBe(true);
    expect(nextPick(picks, LOADOUT)).toBe(left.find((s) => !fitsDirection(s, LOADOUT)));
  });

  it('a direction counts the stocks Shadow has studied in it, the way the board shows who fits', () => {
    const { studiedIn } = open('loadout').facts(), studied = SYMBOLS.filter((s) => stockOf(s).studied > 0);
    expect(studiedIn()).toEqual(studied);
    DIRECTIONS.forEach(({ id }) => expect(studiedIn(id), id).toEqual(studied.filter((s) => fitsDirection(s, { direction: id }))));
  });
});

describe('among the free agents', () => {
  it('each agent\'s order goes by its own rating', () => {
    const { freeOrder, rate, roster, day } = open('wednesday').facts(), order = freeOrder();
    for (const who of ['shadow', 'coach']) {
      const rated = order[who].map((s) => rate(s, roster(day))[who]);
      expect(rated, who).toEqual(rated.slice().sort((a, b) => b - a));
    }
    expect(order.shadow).not.toEqual(order.coach);
  });

  it('a stock that ran gains with every coach but the Contrarian, who stays away from it', () => {
    for (const { id } of COACHES) {
      const { ran, rate, roster, day, loadout } = week(withCoach(id), toWednesday).facts();
      for (const symbol of SYMBOLS.filter((s) => Math.abs(ran(s)) > 0.01)) {
        expect(Math.sign(rate(symbol, roster(day)).coach - coachScore(symbol, loadout, roster(day))), `${id}, ${symbol}`).toBe(Math.sign(ran(symbol)) * (id === 'contrarian' ? -1 : 1));
      }
    }
  });

  it('whoever is asked names a stock that answers the question and has a plan, and the coach one it likes when there is one', () => {
    let further = 0;
    for (const { id } of COACHES) for (const push of PUSHES) for (const moves of [() => {}, toWednesday]) {
      const { act, facts } = week(withCoach(id, { push: push.id }), moves);
      for (const question of ['beat', 'fit', 'up', 'safe', 'move']) {
        act.ask(question);
        const { answer, roster, day, loadout, hasPlan } = facts(), { pool, shadow, coach } = answer(), fits = ['beat', 'fit'].includes(question) ? pool : pool.slice(0, 4), likes = (s) => coachMood(s, loadout, roster(day)) > 0;
        const at = `${id}, ${push.id}, day ${day}, ${question}`;
        expect(fits, at).toContain(shadow);
        expect(fits, at).toContain(coach);
        expect(likes(coach) || !fits.some(likes), `${at}: ${coach}`).toBe(true);
        expect([hasPlan(shadow), hasPlan(coach)], at).toEqual([true, true]);
        if (![shadow, coach].every((s) => pool.slice(0, 4).includes(s))) further += 1; // the first four have a plan anyway
      }
    }
    expect(further).toBeGreaterThan(10);
  });

  it('before a day has closed "who is moving" goes by the charts: a breakout first, a falling stock last', () => {
    const { act, facts } = open('monday'), order = ['breakout', 'up', 'turning', 'sideways', 'falling'];
    act.ask('move');
    const charts = facts().answer().pool.map((s) => order.indexOf(stockOf(s).setup));
    expect(charts).toEqual(charts.slice().sort((a, b) => a - b));
    expect(new Set(charts).size).toBe(order.length);
  });

  it('a plan is the one the coach wrote when nothing was asked for, as bold as the coach plays where the chart shows nothing, and one the player changed stays there', () => {
    for (const { id } of PUSHES) {
      const { act, facts } = week({ ...LOADOUT, push: id }), { free, styleFor, question, cameAs, chartOn } = facts(), bare = SYMBOLS.filter((s) => !chartOn(s).there.length);
      expect(question).toBe('beat');
      free().forEach(({ symbol }) => expect(styleFor(symbol), `${id}, ${symbol}`).toBe(cameAs(symbol)));
      expect([bare.length, new Set(bare.map(styleFor))], id).toEqual([8, new Set([STYLE_BY_PUSH[id]])]);
      act.ask('up');
      const symbol = facts().answer().ready.find((s) => { act.ask('safe'); const gone = !facts().hasPlan(s); act.ask('up'); return gone; }); // it has a plan only for this question
      act.setStyle(symbol, 'safe');
      act.ask('safe');
      expect([facts().answer().ready.includes(symbol), facts().hasPlan(symbol), facts().styleFor(symbol)]).toEqual([false, true, 'safe']);
    }
  });
});

describe('in the week', () => {
  it('while the two argue about a plan nobody offers to play it another way, though they would a moment before', () => {
    const arguing = open('check').facts(), before = factsOf({ ...arguing.state, phase: 'open', step: CHECK - 1 }), offered = (facts) => ['up', 'safe'].map((question) => facts.ours(question).map((o) => o.symbol));
    expect([arguing.check(MONDAY).symbol, offered(before), offered(arguing)]).toEqual(['GEV', [['MU'], ['GEV', 'VST']], [['MU'], ['VST', 'AVGO']]]); // bolder: the one right under its old high; safer: GEV no longer
  });

  it('a stock has made nothing yet until it has played, which is not the same as no points', () => {
    const { act, facts } = open('wednesday'), made = (...symbols) => symbols.map((s) => facts().made(s));
    act.sign('NRG', 'HOOD', 'bold');
    expect(made('NRG', 'CEG', 'TSLA')).toEqual([null, null, null]);
    const [hood] = made('HOOD');
    expect(hood).toEqual(expect.any(Number));
    act.play();
    expect(made('NRG', 'HOOD', 'CEG')).toEqual([expect.any(Number), hood, null]);
  });

  it('a stock counts from the opening price on its first day, and only then', () => {
    const { isFirst } = open('wednesday', (act) => act.sign('NRG', 'HOOD', 'bold')).facts();
    expect([MONDAY, TUESDAY, WEDNESDAY, THURSDAY].map((d) => ['GEV', 'NRG'].map((s) => isFirst(s, d)))).toEqual([[true, true], [false, false], [false, true], [false, false]]);
  });

  it('a signing plays the plan it came with, and is not "changed by you" for a word that was said before', () => {
    const { act, facts } = open('wednesday');
    act.setStyle('NRG', 'safe');
    act.sign('NRG', 'HOOD', 'bold');
    expect([facts().cameAs('NRG'), facts().styleAt('NRG'), facts().state.styles.NRG]).toEqual(['bold', 'bold', [{ day: WEDNESDAY, step: 0, style: 'bold' }]]);
  });

  it('a stock that fell hard has a Support\'s place from both agents, when the order says so', () => {
    const { act, facts } = open('wednesday'), places = () => Object.values(facts().placeFor('VST', WEDNESDAY));
    expect(facts().fellOn(WEDNESDAY)).toEqual(['VST']);
    expect(places().every((place) => place >= SUPPORT)).toBe(true);
    act.setOrder('fell', 'leave');
    expect(places().some((place) => place < SUPPORT)).toBe(true);
  });

  it('the plan at 2:00 PM is as bold as the player made it', () => {
    for (const style of ['safe', 'balanced', 'bold']) {
      const { check, lineup } = open('monday', (act, facts) => { facts().roster(MONDAY).forEach((s) => act.setStyle(s, style)); act.play(); }).facts();
      expect(lineup(MONDAY)).toContain(check(MONDAY).symbol);
      expect(check(MONDAY).style).toBe(style);
    }
  });

  it('a call that came to the same either way was right, whoever made it', () => {
    // ISRG and six stocks that fell on Monday: it is furthest along at 2:00 PM, and it closes where it stood
    const seven = ['ISRG', ...SYMBOLS.filter((s) => stockOf(s).week[MONDAY] < 0).slice(0, 6)], rest = SYMBOLS.filter((s) => !seven.includes(s)), picks = Array.from({ length: PICKS }, (_, pick) => (seatOf(pick) === YOU ? seven : rest).shift());
    const { state } = open('wednesday').facts(), call = { symbol: 'ISRG', at: WEEK[MONDAY].checkMs, reached: false, raiseTo: null }, worth = (how, by) => factsOf({ ...state, picks, locked: {}, calls: { [MONDAY]: { ...call, how, with: by } } });
    const { check, callWorth } = worth('bank', 'shadow');
    expect(check(MONDAY)).toMatchObject({ symbol: 'ISRG', views: { shadow: 'bank', coach: 'keep' } });
    expect(callWorth(MONDAY)).toMatchObject({ worth: 0, right: 'shadow' });
    expect(worth('keep', 'coach').callWorth(MONDAY)).toMatchObject({ worth: 0, right: 'coach' });
  });

  it('in the evening a coach reads the chart with the day\'s new close in it', () => {
    for (const { id } of COACHES) {
      const { act, facts } = week(withCoach(id));
      act.play(); act.answer('coach');
      expect(facts()).toMatchObject({ phase: 'after', day: MONDAY });
      const { loadout, roster } = facts(), read = (symbol, closed) => coachChecks(symbol, loadout, roster(MONDAY), closed);
      SYMBOLS.forEach((symbol) => expect(facts().coachChecks(symbol), `${id}, ${symbol}`).toEqual(read(symbol, 1)));
    }
    expect(SYMBOLS.some((s) => JSON.stringify(coachChecks(s, LOADOUT, [], 0)) !== JSON.stringify(coachChecks(s, LOADOUT, [], 1)))).toBe(true);
  });

  it('a level\'s price is the last whole cent that has not reached a bust, and the first one that has reached a bomb', () => {
    const { levelAt } = open('monday').facts(), days = (symbol, start, price) => Math.round((((price / start - 1) * 100) / stockOf(symbol).normalDayPct) * 1e9) / 1e9;
    SYMBOLS.forEach((symbol) => [1, 1.5, 2].forEach((level) => {
      const start = stockOf(symbol).close, [bomb, bust] = [levelAt(symbol, start, level), levelAt(symbol, start, -level)], at = (price) => days(symbol, start, price);
      expect([at(bomb) >= level, at(bomb - 0.01) < level, at(bust) <= -level, at(bust + 0.01) > -level], `${symbol} ${level}`).toEqual([true, true, true, true]);
    }));
  });

  it('a coach does at 2:00 PM what its card promises', () => {
    for (const { id, atTwo } of COACHES) {
      const [monday, friday] = [MONDAY, WEEK.length - 1].map((day) => viewsAtCheck({ reached: false }, day, withCoach(id)).coach);
      expect([monday, friday], `${id}: ${atTwo}`).toEqual([/until the last day$/.test(atTwo) ? 'keep' : 'bank', 'bank']);
      expect(/^Bank/.test(atTwo), `${id}: ${atTwo}`).toBe(monday === 'bank');
    }
  });

  it('the splits of the weeks before come newest first, like every list of calls', () => {
    const { pastSplits } = open('monday').facts(), order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    expect(pastSplits.map((s) => s.day)).toEqual(pastSplits.map((s) => s.day).sort((a, b) => order.indexOf(b) - order.indexOf(a)));
    expect(pastSplits.length).toBeGreaterThan(1);
  });

  it('the whole day\'s prices lie inside its candle, also where a stock turned back', () => {
    const { act, facts } = open('monday');
    act.play(); act.answer('coach');
    const { candles, track, stock } = facts();
    SYMBOLS.forEach((symbol) => {
      const { high, low } = candles(symbol).pop(), prices = track(symbol).map((t) => t.price);
      expect(prices).toHaveLength(CLOSE + 1);
      expect([high >= Math.max(...prices), low <= Math.min(...prices), high < Math.max(stock(symbol).close, ...prices) * 1.02], symbol).toEqual([true, true, true]);
    });
    expect(SYMBOLS.some((s) => Math.max(...track(s).map((t) => t.price)) > track(s)[CLOSE].price * 1.005)).toBe(true);
  });

  it('a day that has closed keeps its volume, whatever time it is today', () => {
    const { state } = open('wednesday').facts(), at = (step) => factsOf({ ...state, day: WEDNESDAY, phase: 'open', step }), before = (symbol, step) => at(step).candles(symbol).slice(0, -1).map((c) => c.volume);
    SYMBOLS.slice(0, 8).forEach((symbol) => expect(before(symbol, 0), symbol).toEqual(before(symbol, CHECK)));
  });
});
