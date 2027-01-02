// src/flagship/sample/facts.test.js
//
// WHAT THE SCREENS CAN ASK about the sample week, one answer at a time, and the
// two files those answers stand on: the made-up market (market.js) and what the
// agents think (opinions.js). Three promises: the market reads like a real one,
// nothing is known before it has happened, and the agents say what they said
// when they were compared with the mockup.

import { describe, expect, it, vi } from 'vitest';
import { BAGGER_TIERS } from '../../constants/baggerBombScoring.js';
import { COACHES, PUSHES } from '../coaches.js';
import { PATTERN_IDS } from '../patterns.js';
import { seatOf } from '../draft.js';
import { fingerprint } from '../__fixtures__/weeks.js';
import { CHECK, CLOSE, HALF_HOUR, WEEK, barsOf, candlesOf, closeBefore, lastDays, monthPrices, pathOf, priceAt, timeOf, weekly } from './market.js';
import { coachChecks, coachLine, coachMood, coachReads, coachScore, isStudied, reasonsAtCheck, shadowReads, shadowScore, studyLine, stylesFor, viewsAtCheck, waitFor } from './opinions.js';
import { factsOf } from '../__fixtures__/sample.js';
import { LOADOUT, YOU } from './people.js';
import { createSampleGame } from './sampleGame.js';
import { SLATE, stockOf } from './slate.js';
import { STARS } from '../rules.js';

const MONDAY = 0, TUESDAY = 1, WEDNESDAY = 2, THURSDAY = 3, FRIDAY = 4;
const DAYS = WEEK.map((_, day) => day), SYMBOLS = SLATE.map((s) => s.symbol);
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** A week somebody plays without motion, so it goes from stop to stop. */
function open(startAt, moves = () => {}) {
  const game = createSampleGame({ startAt, calm: true });
  moves(game.act, () => game.snapshot());
  return { act: game.act, facts: () => game.snapshot() };
}
/** Wednesday morning with another loadout: the same team drafts for it, and Monday's call went with Coach. */
const wednesdayWith = (loadout) => open('draft', (act) => { act.setLoadout({ ...LOADOUT, ...loadout }); act.leaveDraftToTeam(); act.toWeek(); act.play(); act.answer('coach'); act.play(); });
/** The usual Wednesday: NRG joins for HOOD with a plan of this kind. Then on to Friday, 2:00 PM. */
const friday = (style) => open('wednesday', (act) => { act.sign('NRG', 'HOOD', style); act.study('NRG'); act.play(); });

describe('the market', () => {
  const everyDay = (check) => SYMBOLS.forEach((symbol) => DAYS.forEach((day) => check(symbol, day, `${symbol}, day ${day}`)));

  it('goes on each morning where it closed the day before, and began where last week ended', () => {
    SYMBOLS.forEach((symbol) => {
      expect(closeBefore(symbol, MONDAY), symbol).toBe(stockOf(symbol).close);
      expect(monthPrices(symbol).pop(), symbol).toBeCloseTo(stockOf(symbol).close, 8);
    });
    everyDay((symbol, day, at) => {
      expect(pathOf(symbol, day), at).toHaveLength(CLOSE + 1);
      expect(pathOf(symbol, day)[CLOSE], at).toBe(stockOf(symbol).week[day]);
      if (day < FRIDAY) expect(closeBefore(symbol, day + 1), at).toBeCloseTo(priceAt(symbol, day, CLOSE), 8);
    });
  });

  it('never reaches a bomb on the way that the day does not keep', () => {
    everyDay((symbol, day, at) => {
      const { normalDayPct } = stockOf(symbol), reached = (move) => BAGGER_TIERS.filter((bomb) => Math.abs(move) / normalDayPct >= bomb.multiplier).length, path = pathOf(symbol, day);
      expect(Math.max(...path.map(reached)), at).toBe(reached(path[CLOSE]));
    });
  });

  it('is cut into bars that hold every price of the day and touch each other', () => {
    everyDay((symbol, day, at) => {
      const last = closeBefore(symbol, day), prices = [last, ...pathOf(symbol, day).map((_, step) => priceAt(symbol, day, step))], bars = barsOf(symbol, day, CLOSE);
      expect(barsOf(symbol, day, 0), at).toEqual([{ at: WEEK[day].openMs, open: last, close: prices[1], high: Math.max(last, prices[1]), low: Math.min(last, prices[1]) }]);
      expect(bars.map((b) => b.at), at).toEqual(Array.from({ length: CLOSE }, (_, k) => timeOf(day, k)));
      expect(bars[0].open, at).toBe(last);
      bars.slice(1).forEach((bar, k) => expect(bar.open, at).toBe(bars[k].close));
      expect([Math.max(...bars.map((b) => b.high)), Math.min(...bars.map((b) => b.low)), bars[CLOSE - 1].close], at).toEqual([Math.max(...prices), Math.min(...prices), prices[CLOSE + 1]]);
      expect(barsOf(symbol, day, CHECK), at).toEqual(bars.slice(0, CHECK));
    });
  });

  it('has a candle for every weekday, and a week in one candle from Monday to Friday', () => {
    const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();
    SYMBOLS.forEach((symbol) => {
      const days = candlesOf(symbol, { day: WEDNESDAY, step: CHECK }), weeks = weekly(days), most = Math.max(...weeks.map((w) => w.volume));
      expect(days.map((c) => c.date).slice(-4)).toEqual(['2027-01-29', '2027-02-01', '2027-02-02', '2027-02-03']);
      expect(days.map((c) => c.n)).toEqual(days.map((_, k) => k + 1));
      days.slice(1).forEach((c, k) => expect([1, 2, 3, 4, 5].includes(weekday(c.date)) && c.date > days[k].date, c.date).toBe(true));
      days.forEach((c) => expect(c.high >= Math.max(c.open, c.close) && c.low <= Math.min(c.open, c.close), `${symbol} ${c.date}`).toBe(true));

      expect(weeks.slice(1).map((w) => weekday(w.date))).toEqual(weeks.slice(1).map(() => 1));
      expect(weeks.map((w) => w.date).pop()).toBe('2027-02-01');
      expect(most).toBe(1);
      weeks.forEach((week, k) => {
        const own = days.filter((c) => c.date >= week.date && (k === weeks.length - 1 || c.date < weeks[k + 1].date));
        expect(week, `${symbol} ${week.date}`).toMatchObject({ open: own[0].open, close: own[own.length - 1].close, high: Math.max(...own.map((c) => c.high)), low: Math.min(...own.map((c) => c.low)), n: sum(own.map((c) => c.n)) / own.length });
        expect(week.volume / weeks[1].volume).toBeCloseTo(sum(own.map((c) => c.volume)) / sum(days.filter((c) => c.date >= weeks[1].date && c.date < weeks[2].date).map((c) => c.volume)), 8);
      });
    });
  });
});

describe('nothing is known before it has happened', () => {
  const last = (facts, symbol) => facts.candles(symbol).pop();

  it('before a bell there is yesterday, and on Monday last week', () => {
    const monday = open('monday').facts(), wednesday = open('wednesday').facts();
    expect([monday.now, wednesday.now]).toEqual([WEEK[MONDAY].openMs - 20 * 60_000, WEEK[WEDNESDAY].openMs - 60 * 60_000]); // 9:10 and 8:30 AM ET
    expect([monday.joinDay, wednesday.joinDay, wednesday.openDay]).toEqual([MONDAY, WEDNESDAY, WEDNESDAY]);
    SYMBOLS.forEach((symbol) => {
      expect([monday.price(symbol), monday.dayMove(symbol), monday.track(symbol), last(monday, symbol).date], symbol).toEqual([stockOf(symbol).close, null, [], '2027-01-29']);
      expect([wednesday.price(symbol), wednesday.dayMove(symbol), wednesday.track(symbol)], symbol).toEqual([closeBefore(symbol, WEDNESDAY), stockOf(symbol).week[TUESDAY], []]);
      expect(last(wednesday, symbol), symbol).toMatchObject({ date: '2027-02-02', close: expect.closeTo(closeBefore(symbol, WEDNESDAY), 8) });
      expect(wednesday.startOn(symbol, THURSDAY), symbol).toBe(wednesday.price(symbol)); // nobody knows Wednesday's close yet
    });
  });

  it('during a day there is the day so far, and tomorrow starts from the price of the moment', () => {
    const facts = open('check').facts();
    expect([facts.now, facts.joinDay, facts.openDay]).toEqual([WEEK[MONDAY].checkMs, TUESDAY, TUESDAY]);
    SYMBOLS.forEach((symbol) => {
      const track = facts.track(symbol), price = priceAt(symbol, MONDAY, CHECK);
      expect(track.map((t) => t.pct), symbol).toEqual(pathOf(symbol, MONDAY).slice(0, CHECK + 1));
      expect(track[CHECK], symbol).toMatchObject({ at: facts.now, price });
      expect([facts.price(symbol), facts.startOn(symbol, MONDAY), facts.startOn(symbol, TUESDAY), facts.dayMove(symbol), facts.moved(symbol)], symbol).toEqual([price, stockOf(symbol).close, price, track[CHECK].pct, track[CHECK].pct]);
      const candle = last(facts, symbol), reached = [stockOf(symbol).close, ...track.map((t) => t.price)], usual = (stockOf(symbol).close * stockOf(symbol).normalDayPct) / 100;
      expect(candle, symbol).toMatchObject({ date: '2027-02-01', close: price });
      expect(candle.high, symbol).toBeLessThanOrEqual(Math.max(...reached) + usual * 0.1);
      expect(candle.low, symbol).toBeGreaterThanOrEqual(Math.min(...reached) - usual * 0.1);
    });
  });

  it('how a day ends changes tomorrow\'s lineup, and who would make room, only once it has ended', () => {
    const { state } = open('check').facts(), at = (day, phase, step) => factsOf({ ...state, day, phase, step });
    const tomorrow = (f) => [f.planned(f.day + 1), f.fellOn(f.day + 1), f.makesRoom()];
    for (const day of [MONDAY, TUESDAY, WEDNESDAY, THURSDAY]) {
      const morning = tomorrow(at(day, 'open', 0));
      for (let step = 1; step <= CLOSE; step += 1) expect(tomorrow(at(day, 'open', step)), `day ${day}, step ${step}`).toEqual(morning);
      expect(morning[1]).toEqual([]);
      expect(tomorrow(at(day, 'after', CLOSE)), `day ${day}, closed`).not.toEqual(morning);
    }
    expect(at(TUESDAY, 'after', CLOSE).fellOn(WEDNESDAY)).toEqual(['VST']);
  });

  it('a stock\'s last days are the last two that closed, and today so far', () => {
    const { act, facts } = open('monday'), moved = () => SYMBOLS.map((symbol) => facts().moved(symbol)), week = (symbol, ...days) => sum(days.map((d) => stockOf(symbol).week[d]));
    expect(new Set(moved())).toEqual(new Set([0]));
    act.play(); act.answer('coach'); // Monday has closed
    expect(moved()).toEqual(SYMBOLS.map((s) => week(s, MONDAY)));
    SYMBOLS.forEach((symbol) => expect([facts().startOn(symbol, TUESDAY), facts().track(symbol).length], symbol).toEqual([closeBefore(symbol, TUESDAY), CLOSE + 1]));
    act.play(); act.play(); // Friday, 2:00 PM
    expect([facts().closed, facts().joinDay, facts().openDay]).toEqual([FRIDAY, FRIDAY, null]);
    SYMBOLS.forEach((s) => expect(facts().moved(s), s).toBeCloseTo(week(s, WEDNESDAY, THURSDAY) + pathOf(s, FRIDAY)[CHECK], 8));
    act.answer('coach');
    expect(facts().closed).toBe(FRIDAY + 1);
  });

  it('what the two say about the free agents holds all day, and moves only once the day has closed', () => {
    const { state } = open('check').facts(), at = (day, phase, step, more) => factsOf({ ...state, day, phase, step, ...more });
    for (const question of ['up', 'safe', 'beat', 'move']) for (const day of [TUESDAY, WEDNESDAY, THURSDAY]) {
      const said = (phase, step) => { const f = at(day, phase, step, { question }), { asks, pool, shadow, coach } = f.answer(); return { asks, pool, shadow, coach, board: f.freeOrder(), waits: pool.slice(0, 6).map((s) => f.waits(s)) }; }, morning = said('open', 0);
      for (let step = 1; step <= CLOSE; step += 1) expect(said('open', step), `${question}, day ${day}, step ${step}`).toEqual(morning);
      expect(said('after', CLOSE).board, `${question}, day ${day}, closed`).not.toEqual(morning.board);
    }
  });

  it('what the score asks of the free agents goes by the last close, so the stock on the card stays there while the score moves', () => {
    const { state } = open('check').facts(), at = (day, phase, step) => factsOf({ ...state, day, phase, step }), crossed = [];
    for (const day of [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY]) {
      const said = (f) => [f.question, f.answer().asks, f.answer().shadow, f.stoodAhead], big = (f) => [f.behind, f.ahead].join(), morning = at(day, 'open', 0), stood = said(morning);
      for (let step = 1; step <= CLOSE; step += 1) {
        const f = at(day, 'open', step);
        expect(said(f), `day ${day}, step ${step}`).toEqual(stood);
        if (big(f) !== big(morning)) crossed.push(day);
      }
      const evening = at(day, day === FRIDAY ? 'over' : 'after', CLOSE);
      expect([evening.question, evening.stoodAhead], `day ${day}, closed`).toEqual([evening.behind ? 'up' : evening.ahead ? 'safe' : 'beat', evening.ahead]);
    }
    expect(new Set(crossed).size).toBeGreaterThan(1); // on two days at least the gap grew big, or stopped being big, before the close
  });

  it('the chart shows what a stock has traded so far today, and not how far it will go', () => {
    SYMBOLS.forEach((symbol) => DAYS.forEach((day) => {
      const { normalDayPct } = stockOf(symbol), full = (step) => candlesOf(symbol, { day, step }).pop().volume / ((step + 2) / (CLOSE + 2));
      pathOf(symbol, day).slice(0, CLOSE).forEach((pct, step) => expect(full(step), `${symbol}, day ${day}, step ${step}`).toBeCloseTo(0.5 + Math.min(0.45, Math.abs(pct) / normalDayPct / 4), 8));
    }));
  });

  it('after the last day there is no next one to ask about', () => {
    const facts = open('monday').facts();
    expect([facts.dateOf(FRIDAY), facts.checkOf(FRIDAY), facts.dateOf(FRIDAY + 1), facts.checkOf(FRIDAY + 1)]).toEqual(['2027-02-05', WEEK[FRIDAY].checkMs, null, null]);
  });

  it('the chance to win grows surer as the days go by', () => {
    const { act, facts } = open('monday'), seen = [facts().chance], stop = () => { seen.push(facts().chance); };
    act.play(); stop(); act.answer('coach'); stop(); act.play(); stop();
    act.sign('NRG', 'HOOD', 'bold'); act.study('NRG');
    act.play(); stop(); act.answer('shadow'); stop();
    expect(seen).toEqual([51, 64, 75, 35, 97, 100]); // even, 65 ahead, 127 ahead, 76 behind with three days left, 114 ahead with two hours left, won
  });
});

describe('a plan', () => {
  const day = (facts, symbol, d, step = CLOSE) => facts.stockDay(symbol, d, step, facts.lineup(d).indexOf(symbol));

  it('ends at a moment, and the player hears of it half an hour later, or at once when it was a call', () => {
    const balanced = (side) => open('monday', (act) => { act.setStyle('GEV', 'balanced'); act.play(); act.answer(side); }).facts(), kept = balanced('coach'), banked = balanced('shadow');
    expect(day(kept, 'GEV', MONDAY).end).toMatchObject({ why: 'bank', at: timeOf(MONDAY, 12), seen: timeOf(MONDAY, 12) + HALF_HOUR });
    expect(day(banked, 'GEV', MONDAY).end).toMatchObject({ why: 'call', at: WEEK[MONDAY].checkMs, seen: WEEK[MONDAY].checkMs });
    expect(day(banked, 'GEV', MONDAY, CHECK)).toMatchObject({ points: 58, end: { why: 'call' } }); // banked from that moment on
    expect(day(banked, 'GEV', MONDAY, CHECK - 1).end).toBeNull();
    DAYS.slice(0, 2).forEach((d) => kept.rivalLineup(d).forEach((s, k) => { const { end } = kept.rivalDay(s, d, CLOSE, k); if (end) expect(end.seen - end.at, s).toBe(end.at === WEEK[d].closeMs ? 0 : HALF_HOUR); }));
  });

  it('keeps the style and the aims it ended with, whatever is asked for afterwards', () => {
    const { act, facts } = open('check', (a) => a.answer('coach')), three = () => ['GEV', 'RCL', 'VST'].map((s) => day(facts(), s, MONDAY)), was = three();
    expect([facts().phase, was.map(({ style, aims }) => [style, aims.bank])]).toEqual(['after', [['bold', 2], ['bold', 2], ['balanced', 1.5]]]);
    act.setStyle('GEV', 'safe');
    act.setStyle('RCL', 'balanced');
    act.setStyle('VST', 'bold');
    expect(three()).toEqual(was); // Monday is over: the change counts from Tuesday's bell
    expect(['GEV', 'RCL', 'VST'].map((s) => [facts().styleAt(s, MONDAY), facts().styleAt(s, TUESDAY, 0)])).toEqual([['bold', 'safe'], ['bold', 'balanced'], ['balanced', 'bold']]);
    expect(facts().week).toEqual({ mine: 219, theirs: 92 });
  });

  it('that was banked at 2:00 PM stays what it was, and a word on it after that is about the next day', () => {
    vi.useFakeTimers();
    const game = createSampleGame({ startAt: 'check' }), { act } = game, facts = () => game.snapshot(), leave = game.subscribe(() => {});
    act.answer('shadow'); // bank GEV now
    const banked = () => day(facts(), 'GEV', MONDAY, facts().step), was = banked();
    expect(was).toMatchObject({ style: 'bold', aims: { bank: 2 }, end: { why: 'call' } });
    for (const style of ['balanced', 'safe']) { // one at the very moment of the call, and one half an hour later
      act.setStyle('GEV', style);
      expect(banked(), style).toMatchObject({ style: 'bold', aims: { bank: 2 }, points: was.points, end: was.end });
      expect([facts().styleAt('GEV', MONDAY), facts().styleAt('GEV', TUESDAY, 0), facts().styleFor('GEV')], style).toEqual(['bold', style, style]);
      while (facts().step === CHECK) vi.advanceTimersByTime(100);
    }
    act.setStyle('RCL', 'balanced'); // any other one changes from now on, as always
    expect([facts().styleAt('RCL', MONDAY, CHECK), facts().styleAt('RCL', MONDAY, facts().step)]).toEqual(['bold', 'balanced']);
    leave();
    vi.useRealTimers();
  });

  it('keeps its style after the last bell', () => {
    const { act, facts } = friday('bold');
    act.answer('shadow');
    const { styles } = facts().state;
    act.setStyle('GEV', 'safe');
    act.setEveryStyle('safe');
    expect(facts().state.styles).toBe(styles);
  });

  it('that reached its price just before 2:00 PM stays open while the two argue, and aims higher once it is raised', () => {
    const { act, facts } = friday('balanced');
    expect(facts().check(FRIDAY)).toMatchObject({ symbol: 'NRG', reached: true, raiseTo: 2, views: { shadow: 'raise', coach: 'bank' } });
    expect(day(facts(), 'NRG', FRIDAY, CHECK)).toMatchObject({ end: null, points: 157, aims: { bank: 1.5 } });
    act.answer('shadow');
    expect(day(facts(), 'NRG', FRIDAY)).toMatchObject({ end: { why: 'bank' }, points: 239, aims: { bank: 2, out: 0.9 } });
    expect(facts().callWorth(FRIDAY)).toMatchObject({ how: 'raise', worth: 82, right: 'shadow' });
    expect(day(facts(), 'GEV', FRIDAY).aims).toMatchObject({ bank: 1.5, raised: false }); // only the one they argued about

    const other = friday('balanced');
    other.act.answer('coach');
    expect(day(other.facts(), 'NRG', FRIDAY)).toMatchObject({ end: { why: 'call' }, points: 157, aims: { bank: 1.5 } });
    expect(other.facts().callWorth(FRIDAY)).toMatchObject({ how: 'bank', worth: -82, right: 'shadow' });
  });

  it('that was raised keeps its price for the style it was raised from, and another style goes by its own', () => {
    vi.useFakeTimers();
    const game = createSampleGame({ startAt: 'wednesday' }), { act } = game, facts = () => game.snapshot(), leave = game.subscribe(() => {});
    act.sign('NRG', 'HOOD', 'balanced');
    act.play();
    while (facts().phase !== 'check') vi.advanceTimersByTime(100);
    act.answer('shadow');
    expect(facts().callWorth(FRIDAY)).toBeNull(); // nobody knows yet what it was worth
    while (facts().step === CHECK) vi.advanceTimersByTime(100);
    const aims = () => day(facts(), 'NRG', FRIDAY, facts().step).aims.bank;
    expect(aims()).toBe(2);
    act.setStyle('NRG', 'balanced'); // it is Balanced already: a second press does not take the raise back
    expect(aims()).toBe(2);
    const price = () => day(facts(), 'NRG', FRIDAY, facts().step);
    act.setStyle('NRG', 'bold');
    expect(price()).toMatchObject({ style: 'bold', aims: { bank: 2, out: 1.4 }, end: null });
    act.setStyle('NRG', 'safe');
    expect(price()).toMatchObject({ style: 'safe', aims: { bank: 1, out: expect.closeTo(0.43, 2) }, end: null }); // just under Thursday's low
    act.setStyle('NRG', 'balanced'); // the step back is a step back: the raise is there again, and nothing was banked by it
    expect(price()).toMatchObject({ style: 'balanced', aims: { bank: 2, out: 0.9 }, end: null });
    while (!facts().over) vi.advanceTimersByTime(100);
    expect(price()).toMatchObject({ points: 167, end: { why: 'bank' }, aims: { bank: 2, out: 0.9 } }); // a Support, and all three bombs
    leave();
    vi.useRealTimers();
  });
});

describe('the two agents', () => {
  it('each have a place for every stock of ours', () => {
    const facts = open('monday').facts(), { shadow, coach } = Object.fromEntries(['shadow', 'coach'].map((who) => [who, facts.roster(MONDAY).slice().sort((a, b) => facts.placeFor(a, MONDAY)[who] - facts.placeFor(b, MONDAY)[who])]));
    expect([shadow, coach]).toEqual([['GEV', 'MU', 'VST', 'ETN', 'AVGO', 'RCL', 'HOOD'], ['RCL', 'GEV', 'VST', 'MU', 'HOOD', 'ETN', 'AVGO']]);
    expect(facts.lineup(MONDAY).slice(0, 2)).toEqual([shadow[0], coach[0]]); // each names one Star
  });

  it('never call a stock nobody studied a Star, while there is one they have', () => {
    for (const { id } of COACHES) for (const direction of ['power', 'shop', 'steady']) {
      const facts = wednesdayWith({ coach: id, direction, habits: [] }).facts(), free = facts.free().map((f) => f.symbol);
      for (const symbol of [...facts.roster(WEDNESDAY), ...free]) for (const who of ['shadow', 'coach']) {
        const others = facts.roster(WEDNESDAY).filter((s) => s !== symbol && facts.studied(s, WEDNESDAY));
        if (facts.placeFor(symbol, WEDNESDAY)[who] < STARS && !facts.studied(symbol, WEDNESDAY)) expect(others.length, `${id}, ${direction}, ${symbol} for ${who}`).toBeLessThan(STARS);
      }
    }
  });

  it('play one of ours on its own page the way they propose it beside the free agents', () => {
    for (const push of ['measured', 'standard', 'aggressive']) for (const question of ['up', 'safe']) {
      const { act, facts } = wednesdayWith({ push });
      act.ask(question);
      const ours = facts().ours(question);
      ours.forEach(({ symbol, by, style }) => expect(facts().stylesOf(symbol)[by], `${push}, ${question}, ${symbol}`).toBe(style));
      if (push === 'standard') expect(ours).toHaveLength(question === 'up' ? 1 : 0);
    }
  });

  it('propose nothing for ours while the player asks the free agents for the opposite of what the score does', () => {
    const { act, facts } = wednesdayWith({}), asks = (question) => { act.ask(question); return [facts().crossed(), facts().ours('up').length, facts().ours('safe').length]; };
    expect(facts().behind).toBe(true);
    expect([asks('up'), asks('safe'), asks('beat')]).toEqual([[false, 1, 2], [true, 0, 0], [false, 1, 2]]); // who beats ours asks for neither
    // once nobody can be signed any more the question is off the table, and only the score asks
    act.ask('safe');
    act.passOnSigning();
    expect(asks('safe')[0]).toBe(true);
    act.sign('NRG', 'HOOD', 'bold');
    expect(facts().crossed()).toBe(false);
    const ahead = { ...facts().state, signed: null, day: TUESDAY, phase: 'before', question: 'up' };
    expect([factsOf(ahead).ahead, factsOf(ahead).crossed(), factsOf({ ...ahead, question: 'safe' }).crossed()]).toEqual([true, true, false]);
  });

  it('weigh a stock against the team without the one that would leave for it', () => {
    const seen = new Set();
    for (const direction of ['power', 'shop', 'steady']) {
      const facts = wednesdayWith({ coach: 'diversifier', direction, habits: [] }).facts(), loadout = facts.loadout, team = facts.roster(WEDNESDAY);
      for (const symbol of SYMBOLS.filter((s) => !team.includes(s))) for (const drop of team) {
        const left = team.filter((s) => s !== drop), at = `${direction}: ${symbol} for ${drop}`;
        expect([facts.coachMood(symbol, WEDNESDAY, drop), facts.coachLine(symbol, WEDNESDAY, drop), facts.coachChecks(symbol, WEDNESDAY, drop)], at).toEqual([coachMood(symbol, loadout, left), coachLine(symbol, loadout, left, lastDays(symbol, 2) > 0), coachChecks(symbol, loadout, left, 2)]);
        if (facts.coachMood(symbol, WEDNESDAY, drop) !== facts.coachMood(symbol)) seen.add(symbol);
      }
    }
    expect(seen.size).toBeGreaterThan(5); // for these it makes the difference between yes and no
  });

  it('call a falling stock that is up over the last days that closed a bounce, and every other one what its chart is', () => {
    const kinds = new Set();
    for (const facts of [open('monday').facts(), open('check').facts(), factsOf({ ...open('wednesday').facts().state, day: TUESDAY }), open('wednesday').facts(), friday('bold').facts()]) for (const symbol of SYMBOLS) {
      const run = lastDays(symbol, facts.closed), { setup } = stockOf(symbol), looks = facts.looks(symbol);
      expect([looks, facts.ran(symbol)], `${symbol}, ${facts.closed} closed`).toEqual([setup === 'falling' && run > 0 ? 'bounce' : setup, run]);
      kinds.add(looks);
    }
    expect([...kinds].sort()).toEqual(['bounce', 'breakout', 'falling', 'sideways', 'turning', 'up']);
  });

  it('propose nothing for a plan that has ended', () => {
    const { act, facts } = friday('balanced'), names = (f) => f.ours('safe').map((o) => o.symbol), at = (step, more) => factsOf({ ...facts().state, phase: 'open', step, ...more }), place = facts().lineup(FRIDAY).indexOf('NRG');
    expect([CHECK - 1, CHECK].map((step) => !!at(step).stockDay('NRG', FRIDAY, step, place).end)).toEqual([false, true]); // it gets to its price at 2:00 PM
    expect([0, CHECK - 1, CHECK].map((step) => names(at(step)))).toEqual([['MU', 'NRG'], ['MU', 'NRG'], ['MU', 'GEV']]);
    const late = (step) => names(at(step, { calls: { ...facts().state.calls, [FRIDAY]: { symbol: 'GEV', how: 'keep', at: facts().now, by: 'you', reached: false, raiseTo: null, with: 'coach' } } }));
    expect([late(CLOSE - 1).length > 0, late(CLOSE)]).toEqual([true, []]); // at the last bell nothing can change any more
    act.answer('coach');
    expect(names(facts())).toEqual([]);
  });

  it('wait for a stock to leave only when its leaving makes room, and then it is one of those who can', () => {
    const seen = new Set();
    for (const direction of ['power', 'shop', 'steady']) for (const push of ['measured', 'standard', 'aggressive']) {
      const facts = wednesdayWith({ coach: 'diversifier', direction, push, habits: [] }).facts(), team = facts.roster(WEDNESDAY), waiting = (symbol, without) => facts.waits(symbol, without);
      for (const { symbol } of facts.free()) {
        const same = team.filter((s) => stockOf(s).groups[0] === stockOf(symbol).groups[0]), { choices } = facts.makesRoom(symbol), at = `${direction}, ${push}, ${symbol}`;
        seen.add(Math.min(2, same.length));
        expect(choices, at).toHaveLength(3);
        expect(choices.slice(0, 2), at).toEqual(expect.arrayContaining([...new Set([facts.makesRoom().shadow, facts.makesRoom().coach])]));
        expect(waiting(symbol), at).toEqual(same.length === 1 ? { above: true, price: null, why: same[0] } : null);
        if (same.length !== 1) continue;
        expect(choices, at).toContain(same[0]);
        expect([waiting(symbol, same[0]), waiting(symbol, team.find((s) => s !== same[0]))], at).toEqual([null, waiting(symbol)]);
      }
    }
    expect([...seen].sort()).toEqual([0, 1, 2]); // none of its group on the team, one, and more than one
  });

  it('wait for a price that holds all week, until a day closes beyond it', () => {
    let came = 0;
    for (const { id, habits } of COACHES) {
      const game = open('monday', (act) => act.setLoadout({ ...LOADOUT, coach: id, habits: habits.slice(0, 2).map((h) => h.id) })), { state } = factsOf({ ...game.facts().state, loadout: { ...LOADOUT, coach: id, habits: [] } }), first = factsOf(state);
      for (const symbol of SYMBOLS) {
        const wait = first.waits(symbol);
        expect(first.cameTo(symbol), `${id} ${symbol}`).toBeNull();
        if (!wait || wait.price === null) continue;
        expect([Math.round(wait.price * 100) / 100, wait.above ? wait.price > stockOf(symbol).close : wait.price < stockOf(symbol).close], `${id} ${symbol}`).toEqual([wait.price, true]);
        for (const day of DAYS) {
          const beyond = DAYS.slice(0, day).find((d) => { const last = Number(closeBefore(symbol, d + 1).toFixed(2)); return wait.above ? last >= wait.price : last <= wait.price; }), at = `${id} ${symbol}, day ${day}`;
          for (const [phase, step] of [['open', 0], ['open', CLOSE]]) { // what it trades at while a day is on does not count yet
            const f = factsOf({ ...state, day, phase, step });
            expect(f.waits(symbol), at).toEqual(beyond === undefined ? wait : null);
            expect(f.cameTo(symbol), at).toEqual(beyond === undefined ? null : { day: beyond, at: WEEK[beyond].closeMs, price: wait.price, above: wait.above });
          }
          came += beyond === undefined ? 0 : 1;
        }
      }
    }
    expect(came).toBeGreaterThan(20);
  });

  it('read the chart the player sees: every check that is about the chart is true of its candles up to the last close', () => {
    const average = (list) => sum(list) / list.length, days = (symbol, from, to) => ((to / from - 1) * 100) / stockOf(symbol).normalDayPct;
    const asked = new Set();
    for (const { id } of COACHES) for (const day of DAYS) {
      const facts = factsOf({ ...open('monday').facts().state, loadout: { ...LOADOUT, coach: id, habits: [] }, day, phase: 'open', step: 6 });
      for (const symbol of SYMBOLS) {
        const closes = facts.candles(symbol).slice(-29 - day, -1).map((c) => c.close), last = closes[closes.length - 1], far = days(symbol, Math.max(...closes), last), mean = average(closes.slice(-20)), at = `${id} ${symbol}, day ${day}`; // four weeks and the days since; the last candle is today's, and today is not over
        const said = Object.fromEntries(facts.coachChecks(symbol).map((c) => [c.text, c.ok])), is = (text, ok) => { if (!(text in said)) return; asked.add(text); expect(said[text], `${at}: ${text}`).toBe(ok); };
        is('Closed above its average', last > mean); is('Closed below its average', !(last > mean)); is('Closed higher than four weeks ago', last > closes[day]);
        is('Closed near its high', far >= -0.5); is('Closed not far below its high', far > -2); is('Up over the last five days', days(symbol, closes[closes.length - 6], last) >= 0.5);
        if ('It had a real dip' in said) {
          const month = closes.slice(-20), dip = Math.min(...month.map((c, k) => days(symbol, Math.max(...month.slice(0, k + 1)), c)));
          asked.add('It had a real dip');
          expect([said['It had a real dip'], said['Starting to turn'] && !(dip <= -1.5 && last > closes[closes.length - 3])], at).toEqual([dip <= -1.5, false]);
        }
      }
    }
    expect([...asked].sort()).toEqual(['Closed above its average', 'Closed below its average', 'Closed higher than four weeks ago', 'Closed near its high', 'Closed not far below its high', 'It had a real dip', 'Up over the last five days']);
  });

  it('start the week with as many yeses as the coach\'s verdict needs', () => {
    for (const { id } of COACHES) for (const symbol of SYMBOLS) for (const team of [[], ['GEV', 'VST'], ['RCL', 'GEV', 'JPM']]) {
      const loadout = { ...LOADOUT, coach: id }, yes = coachChecks(symbol, loadout, team).filter((c) => c.ok).length, mood = coachMood(symbol, loadout, team);
      expect(mood > 0 ? yes >= 2 : yes <= 2, `${id} ${symbol}: ${yes}, ${mood}`).toBe(true);
      if (mood < 0) expect(yes, `${id} ${symbol}`).toBeLessThan(2);
    }
  });

  it('do not call a stock that rose over the last days "still falling"', () => {
    const at = (day) => factsOf({ ...open('monday').facts().state, day, phase: 'open', step: 0 }), falling = SLATE.filter((s) => s.setup === 'falling').map((s) => s.symbol), rose = (symbol, day) => lastDays(symbol, day) > 0;
    const pairs = DAYS.flatMap((day) => falling.map((symbol) => [symbol, day]));
    pairs.forEach(([symbol, day]) => expect(at(day).coachLine(symbol), `${symbol}, day ${day}`).toBe(rose(symbol, day) ? 'Up lately, but its trend still points down.' : 'Still falling. I stay away.'));
    expect(new Set(pairs.map(([symbol, day]) => rose(symbol, day))).size).toBe(2);
  });

  it('name the level a plan waits for only when that is the price, and else how far it is from here', () => {
    const levels = (symbol) => { const month = monthPrices(symbol); return { 'its four week average': sum(month) / month.length, 'its old high': Math.max(...month.slice(0, 26)), 'its four week low': Math.min(...month) }; };
    for (const coach of ['momentum_chaser', 'contrarian']) SYMBOLS.forEach((symbol) => [0.9, 0.97, 1, 1.03, 1.1].forEach((k) => {
      const now = stockOf(symbol).close * k, wait = waitFor(symbol, { ...LOADOUT, coach }, [], now), at = `${coach} ${symbol} x${k}`;
      if (!wait) return;
      expect(wait.above ? wait.price > now : wait.price < now, at).toBe(true);
      const level = levels(symbol)[wait.why];
      if (level === undefined) expect(wait.why, at).toMatch(/from last week$/);
      else expect(Math.abs(wait.price - level), at).toBeLessThan(0.01); // in whole cents, never short of it
      if (level !== undefined) expect(wait.above ? wait.price >= level - 1e-6 : wait.price <= level + 1e-6, at).toBe(true);
    }));
  });

  it('do not call a small move a jump, or an ordinary day a lot', () => {
    const says = (x, known = true) => reasonsAtCheck({ x }, { shadow: 'bank', coach: 'bank' }, FRIDAY, LOADOUT, known);
    expect([0.4, 0.99, 1, 1.6].map((x) => says(x).shadow)).toEqual([...Array(2).fill('My notes do not explain a move like this. Take the points.'), ...Array(2).fill('My notes do not explain a jump this fast. Take the points.')]);
    expect([1, 1.04, 1.05, 1.6].map((x) => says(x).coach)).toEqual(['It ran its whole normal day. That is a lot.', 'It ran its whole normal day. That is a lot.', 'It ran 1.1 times its normal day. That is a lot.', 'It ran 1.6 times its normal day. That is a lot.']);
    expect(says(1.6, false).shadow).toBe('Nobody has studied it, so I cannot say why it is up. Take the points.');
  });

  it('do not make more of a move than it is, and on Friday the ones that let winners run say why they bank', () => {
    const says = (coach, x, day = FRIDAY) => { const loadout = { ...LOADOUT, coach }; return reasonsAtCheck({ x }, viewsAtCheck({ reached: false }, day, loadout), day, loadout, true).coach; };
    expect(COACHES.map(({ id }) => says(id, 0.5))).toEqual(['The week ends today. I take what it gave us.', 'A small gain is still a gain. Take it.', 'A small gain is still a gain. Take it.', 'The week ends today. I take what it gave us.', 'The week ends today. I take what it gave us.', 'Points in hand beat a maybe.']);
    expect(says('momentum_chaser', 1.9)).toBe('It ran 1.9 times its normal day. That is a lot.');
    expect(says('momentum_chaser', 1.9, MONDAY)).toBe('The trend is strong. I let winners run.');
  });

  it('play a stock the way the question asks when they named it for that, else their own way', () => {
    const { act, facts } = open('wednesday'), plays = (question, symbol) => { act.ask(question); return facts().stylesOf(symbol); };
    expect(plays('beat', 'NRG')).toEqual({ shadow: 'safe', coach: 'bold' }); // not studied, and behind
    expect(plays('up', 'NRG')).toEqual({ shadow: 'bold', coach: 'bold' }); // Shadow named it
    expect(plays('beat', 'PWR')).toEqual({ shadow: 'safe', coach: 'bold' });
    expect(plays('safe', 'PWR')).toEqual({ shadow: 'safe', coach: 'safe' }); // Coach named it
  });

  it('know before a signing in which place somebody new would start', () => {
    const places = new Set();
    for (const start of ['check', 'wednesday']) for (const own of [false, true]) {
      const { act, facts } = open(start), { joinDay } = facts(), seven = facts().lineup(joinDay);
      if (own) expect(act.trade(seven[2], seven[5]).ok).toBe(true);
      const { state } = facts(), before = facts();
      for (const { symbol } of before.free()) for (const drop of before.makesRoom(symbol).choices.concat(seven[0])) {
        const after = factsOf({ ...state, signed: { symbol, drop, from: joinDay, at: before.now }, styles: { ...state.styles, [symbol]: [{ day: joinDay, step: 0, style: 'bold' }] } }), place = after.lineup(joinDay).indexOf(symbol);
        expect(before.joinPlace(symbol, drop), `${start}, ${own ? 'own lineup' : 'the team\'s'}, ${symbol} for ${drop}`).toBe(place);
        places.add(place);
      }
    }
    expect(places.size).toBeGreaterThan(3); // not always the last one
    expect(Math.min(...places)).toBeGreaterThanOrEqual(STARS); // and never a Star's: nobody has studied them yet
  });

  it('stand by the Stars they had named when the player set a lineup, whatever the day brings after that', () => {
    const { act, facts } = open('check'), named = facts().planned(TUESDAY), last = named[6];
    expect(act.trade(last, named[5]).ok).toBe(true); // the player moves two Supports, and leaves both Stars alone
    const { state } = facts(), evening = factsOf({ ...state, calls: { [MONDAY]: null }, phase: 'after', step: CLOSE }), fresh = factsOf({ ...state, lineups: {}, named: {}, setAt: {}, calls: { [MONDAY]: null }, phase: 'after', step: CLOSE });
    expect(fresh.planned(TUESDAY)).not.toEqual(named); // after Monday they would order the seven differently
    expect(evening.planned(TUESDAY)).toEqual(named);
    expect(evening.lineup(TUESDAY).slice(0, STARS)).toEqual(named.slice(0, STARS));
    const joined = factsOf({ ...evening.state, signed: { symbol: 'NRG', drop: last, from: TUESDAY, at: 0 }, styles: { NRG: [{ day: TUESDAY, step: 0, style: 'bold' }] } });
    expect(joined.planned(TUESDAY)).toContain('NRG'); // another seven, so they think again
    act.undoLineup();
    expect(facts().state.named).toEqual({});
  });

  it('call somebody they signed one of ours at once, also when it joins tomorrow', () => {
    const { act, facts } = open('check');
    expect(facts().sideOf('NRG')).toBe('free');
    act.sign('NRG', 'HOOD', 'balanced');
    expect([facts().sideOf('NRG'), facts().sideOf('HOOD'), facts().hasPlan('NRG'), facts().roster(MONDAY).includes('NRG')]).toEqual(['mine', 'mine', true, false]);
  });

  it('name up to two of ours that gain the most from a bolder or a safer plan: only on a pattern for it, and never one that plays that way already', () => {
    const at = (push) => wednesdayWith({ push }).facts(), named = [];
    for (const [push, question, style] of [['standard', 'up', 'bold'], ['standard', 'safe', 'safe'], ['measured', 'up', 'bold'], ['aggressive', 'safe', 'safe']]) {
      const facts = at(push), lineup = facts.lineup(WEDNESDAY), can = lineup.filter((s) => facts.cameAs(s) !== style && facts.patternOn(s, style, WEDNESDAY)), worth = (s, as) => facts.planOf(s, { style: as, place: lineup.indexOf(s), start: facts.price(s), day: WEDNESDAY });
      const gain = (s) => { const was = worth(s, facts.cameAs(s)), now = worth(s, style); return style === 'bold' ? now.works - was.works + (now.fails - was.fails) * 0.4 : now.fails - was.fails - (was.works - now.works) * 0.15; };
      const ours = facts.ours(question), by = (who) => ours.find((o) => o.by === who), up = style === 'bold', first = by('shadow')?.symbol;
      const lists = { shadow: can.filter((s) => facts.studied(s, WEDNESDAY) && (!up || stockOf(s).setup !== 'falling')), coach: can.filter((s) => s !== first && (!up || facts.coachMood(s, WEDNESDAY) > 0)) };
      for (const [who, list] of Object.entries(lists)) {
        const offer = by(who), where = `${push}, ${question}, ${who}`;
        named.push(list.length > 0);
        if (!list.length) expect(offer, where).toBeUndefined();
        else expect([offer.style, list.includes(offer.symbol), gain(offer.symbol)], where).toEqual([style, true, Math.max(...list.map(gain))]);
      }
      expect(ours.length, `${push}, ${question}`).toBe(Object.values(lists).filter((list) => list.length).length);
    }
    expect([...new Set(named)].sort()).toEqual([false, true]); // now and then nobody has such a pattern
    expect(at('standard').ours('beat')).toEqual([]);
  });

  it('always split at 2:00 PM, and a coach that likes a stock never waits for anything', () => {
    for (const { id } of COACHES) {
      const loadout = { ...LOADOUT, coach: id };
      for (const day of [MONDAY, FRIDAY]) for (const reached of [true, false]) { const { shadow, coach } = viewsAtCheck({ reached }, day, loadout); expect([shadow, coach].sort(), id).toEqual(['bank', reached ? 'raise' : 'keep']); }
      SYMBOLS.forEach((s) => expect(waitFor(s, loadout, ['GEV', 'RCL'], 100) === null, `${id} ${s}`).toBe(coachMood(s, loadout, ['GEV', 'RCL']) > 0));
    }
  });

  // Written down after 517,164 comparisons with the mockup's own agents; what they wait for, what they read off a chart and some of their
  // words have been mended since. Changed on purpose? Then run this file with -u.
  it('say and score what they did on January 1, 2027', () => {
    const teams = [[], ['GEV', 'VST', 'MU'], ['NVDA', 'AVGO', 'RCL', 'GEV']], study = { HOOD: 2, NRG: 3, GEV: 1 }, leads = [-60, 0, 60], run = (s, d) => lastDays(s, d) / stockOf(s).normalDayPct;
    const said = Object.fromEntries(COACHES.map(({ id, habits }) => {
      const pairs = habits.flatMap((a, k) => habits.slice(k + 1).map((b) => [a.id, b.id])), loadouts = PUSHES.flatMap((push) => pairs.map((two) => ({ coach: id, push: push.id, habits: two, direction: 'power' }))), one = loadouts[0];
      const each = (list, of) => fingerprint(list.map((loadout) => SYMBOLS.map((s) => of(s, loadout))));
      return [id, {
        scores: each(loadouts, (s, l) => teams.map((team) => coachScore(s, l, team))), mornings: each(loadouts, (s, l) => DAYS.map((d) => coachReads(s, run(s, d), l))),
        words: each([one], (s, l) => teams.map((team) => [coachMood(s, l, team), coachLine(s, l, team), coachChecks(s, l, team)])), waits: each([one], (s, l) => teams.map((team) => waitFor(s, l, team, 100))),
        styles: each(loadouts, (s, l) => leads.flatMap((lead) => [true, false].flatMap((known) => [[], ...PATTERN_IDS.map((p) => [p]), PATTERN_IDS].map((there) => stylesFor(s, l, { there, known, lead }))))),
        checks: fingerprint([MONDAY, FRIDAY].flatMap((day) => [-0.4, 0.5, 1.6].flatMap((x) => [true, false].map((known) => { const views = viewsAtCheck({ reached: x > 1 }, day, one); return [views, reasonsAtCheck({ x }, views, day, one, known)]; })))),
      }];
    }));
    expect({ ...said, shadow: {
      scores: fingerprint(['power', 'shop', 'steady'].map((direction) => SYMBOLS.map((s) => [shadowScore(s, { direction }), shadowScore(s, { direction }, study)]))),
      mornings: fingerprint(SYMBOLS.map((s) => DAYS.map((d) => [shadowReads(s, d, run(s, d), { direction: 'power' }, study), run(s, d)]))), words: fingerprint(SYMBOLS.map((s) => DAYS.map((d) => [studyLine(s, d, study), isStudied(s, d, study)]))),
    } }).toMatchInlineSnapshot(`
      {
        "analyst": {
          "checks": "0aaf17cb",
          "mornings": "5af4d99c",
          "scores": "bbd7b50b",
          "styles": "20a3d545",
          "waits": "ac005138",
          "words": "0a0ef677",
        },
        "contrarian": {
          "checks": "b4620a01",
          "mornings": "e721bb71",
          "scores": "1410402a",
          "styles": "2f098aa5",
          "waits": "68668486",
          "words": "ae113bce",
        },
        "degen": {
          "checks": "ebb54a93",
          "mornings": "502aac31",
          "scores": "7eb01f43",
          "styles": "4384a9d5",
          "waits": "b4939698",
          "words": "f199940b",
        },
        "diversifier": {
          "checks": "069bd049",
          "mornings": "5c69c20b",
          "scores": "9e5bceb6",
          "styles": "20a3d545",
          "waits": "a8659957",
          "words": "9b1045c4",
        },
        "guardian": {
          "checks": "fc9c67ed",
          "mornings": "efa39711",
          "scores": "8cf7e83b",
          "styles": "0aee1975",
          "waits": "5bd399da",
          "words": "eb97834e",
        },
        "momentum_chaser": {
          "checks": "2dc875e9",
          "mornings": "e7dbf2b4",
          "scores": "b0144ea1",
          "styles": "719472a5",
          "waits": "ad088c8c",
          "words": "139daa02",
        },
        "shadow": {
          "mornings": "e6599ff6",
          "scores": "3c2cc2e7",
          "words": "4b27ae25",
        },
      }
    `);
  });
});

describe('whose a stock is', () => {
  it('is settled for every one of the forty at any moment', () => {
    const sign = (act) => act.sign('NRG', 'HOOD', 'balanced'), play = (act) => act.play(), coach = (act) => act.answer('coach');
    /** Who joined and who left by then. A signing of the evening is ours at once, and the one it replaces stays until the bell. */
    const at = { monday: ['monday', [], [], []], wednesday: ['wednesday', [], [], []], evening: ['check', [coach, sign], ['NRG'], []], morning: ['wednesday', [sign], ['NRG'], ['HOOD']], later: ['wednesday', [sign, play], ['NRG'], ['HOOD']] };
    for (const [moment, [startAt, moves, joined, left]] of Object.entries(at)) {
      const facts = open(startAt, (act) => moves.forEach((move) => move(act))).facts(), side = (name) => SYMBOLS.filter((s) => facts.sideOf(s) === name), list = (symbols) => [...symbols].sort();
      expect([moment, list(side('mine'))]).toEqual([moment, list([...facts.drafted(YOU).filter((s) => !left.includes(s)), ...joined])]);
      expect([moment, list(side('rival')), list(side('taken'))]).toEqual([moment, list(facts.drafted(facts.seats.rival)), list([1, 3].flatMap((seat) => facts.drafted(seat)))]);
      expect([moment, list(side('free')), list(['mine', 'rival', 'taken', 'free'].flatMap(side))]).toEqual([moment, list([...SYMBOLS.filter((s) => !facts.state.picks.includes(s) && !joined.includes(s)), ...left]), list(SYMBOLS)]);
    }
  });

  it('in the draft it is gone or still on the board, and ours are on the board with the rest', () => {
    for (const [many, moves] of [[2, () => {}], [28, (act) => act.leaveDraftToTeam()]]) {
      const facts = open('draft', moves).facts(), { picks } = facts.state, others = picks.filter((s, k) => seatOf(k) !== YOU);
      expect(SYMBOLS.filter((s) => facts.sideOf(s) === 'gone').sort()).toEqual([...others].sort());
      expect(SYMBOLS.filter((s) => facts.sideOf(s) === 'board').sort()).toEqual(SYMBOLS.filter((s) => !others.includes(s)).sort());
      expect([picks.length, others.length]).toEqual([many, many - Math.floor(many / 4)]);
    }
  });
});
