// src/flagship/sample/sampleGame.test.js
//
// The sample game, played. It runs in Node and imports the real rules, so it
// also guards that the sample stays Node-clean. Nothing here is mocked but the
// clock: the store's timers run on vitest's fake ones.
//
// The acceptance test is the mockup's usual week, once in jumps (motion turned
// down) and once on the week's own clocks. In the mockup it ended 709 to 612, and
// ../flagship.test.js still plays it that way with the plans it had. Since every
// plan rests on the stock's chart (../patterns.js, ../lines.js) the same picks and
// answers come to 726 to 590. Ten weeks of dice are written down as they ended on
// January 1, 2027. A change anywhere in the sample moves one.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK as CHECK_RULE, STARS } from '../rules.js';
import { PICKS, byPlayer, seatOf } from '../draft.js';
import { GROUP_MATCHES } from '../cup.js';
import { COACHES } from '../coaches.js';
import { USUAL, dice, playAtRandom } from '../__fixtures__/weeks.js';
import { factsOf, teamChoice } from '../__fixtures__/sample.js';
import { STARTS, createSampleGame } from './sampleGame.js';
import { SLATE } from './slate.js';
import { CHECK, CLOSE, HALF_HOUR, WEEK, timeOf } from './market.js';
import { GROUP, LOADOUT, TEAMS, YOU } from './people.js';
import { coachOf } from '../coaches.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const SYMBOLS = SLATE.map((s) => s.symbol);
/** The days the two agents check a plan. */
const MONDAY = 0, FRIDAY = 4;

const open = (o) => { const game = createSampleGame(o), facts = () => game.snapshot(), leave = game.subscribe(() => {}); return { game, act: game.act, facts, state: () => facts().state, leave }; };
/** Lets the clocks run until something is true. Returns how long that took, in ms. */
function until(done, most = 120_000) {
  let ms = 0;
  while (!done()) { if (ms >= most) throw new Error('it never came'); vi.advanceTimersByTime(20); ms += 20; }
  return ms;
}

vi.setConfig({ testTimeout: 60_000 }); // whole weeks by the dozen: a few seconds, and more on a busy machine
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('the usual week of the mockup', () => {
  const ended = { week: { mine: 726, theirs: 590 }, days: [{ mine: 219, theirs: 92 }, { mine: -30, theirs: 173 }, { mine: 164, theirs: 50 }, { mine: 87, theirs: 87 }, { mine: 286, theirs: 188 }] };

  it('ends 726 to 590 in jumps, for somebody who asked for less motion', () => {
    const { act, facts, state } = open({ calm: true });
    act.enterDraft();
    while (state().picks.length < PICKS) act.draft(USUAL.draft(facts()));
    expect(facts().drafted(YOU)).toEqual(['GEV', 'RCL', 'MU', 'VST', 'ETN', 'HOOD', 'AVGO']);
    act.toWeek();
    expect(facts().lineup(MONDAY)).toEqual(['GEV', 'RCL', 'VST', 'MU', 'HOOD', 'ETN', 'AVGO']);

    act.play();
    expect(facts()).toMatchObject({ day: MONDAY, step: CHECK, phase: 'check', today: { mine: 124, theirs: 59 } });
    expect(facts().check(MONDAY)).toMatchObject({ symbol: 'GEV', reached: false, views: { shadow: 'bank', coach: 'keep' } });
    act.answer(USUAL.monday);
    expect(facts()).toMatchObject({ day: MONDAY, phase: 'after', week: ended.days[0] });
    expect(facts().callWorth(MONDAY)).toMatchObject({ symbol: 'GEV', how: 'keep', by: 'you', with: 'coach', worth: 87, right: 'coach' });

    act.play();
    expect(facts()).toMatchObject({ day: 2, phase: 'before', lead: -76, behind: true, question: 'up' });
    expect(facts().answer()).toMatchObject({ shadow: 'NRG', coach: 'SHOP' });
    expect(USUAL.wednesday(act)).toMatchObject({ ok: true });
    expect(facts().lineup(2)).toEqual(['GEV', 'RCL', 'MU', 'ETN', 'AVGO', 'NRG', 'VST']); // one night before it can be a Star
    expect(facts().lineup(FRIDAY)[0]).toBe('NRG');

    act.play();
    expect(facts()).toMatchObject({ day: FRIDAY, step: CHECK, phase: 'check' });
    act.answer(USUAL.friday);
    expect(facts()).toMatchObject({ phase: 'over', over: true, chance: 100, ...ended });
    expect(facts().callWorth(FRIDAY)).toMatchObject({ symbol: 'NRG', by: 'you', with: 'shadow', worth: 82, right: 'shadow' });
    expect(facts().made('NRG')).toBe(287);
  });

  it('ends the same way on its own clocks, and waits at 2:00 PM for as long as the player needs', () => {
    const { act, facts, state, leave } = open();
    act.enterDraft();
    while (state().picks.length < PICKS) { act.draft(USUAL.draft(facts())); until(() => !state().draft.running); }
    act.toWeek();

    act.play();
    const seen = [];
    until(() => { if (facts().started && seen[seen.length - 1] !== facts().step) seen.push(facts().step); return facts().phase === 'check'; });
    expect(seen).toEqual(Array.from({ length: CHECK + 1 }, (_, step) => step)); // Monday goes half hour by half hour
    vi.advanceTimersByTime(600_000);
    expect(facts()).toMatchObject({ day: MONDAY, step: CHECK, phase: 'check' });
    act.answer(USUAL.monday);
    until(() => facts().phase === 'after');
    vi.advanceTimersByTime(600_000);
    expect(facts()).toMatchObject({ day: MONDAY, phase: 'after' });

    act.play();
    until(() => facts().day === 2);
    expect(facts().phase).toBe('before'); // the week waits again: one signing
    USUAL.wednesday(act);
    act.play();
    until(() => facts().phase === 'check');
    expect(facts().day).toBe(FRIDAY);
    act.answer(USUAL.friday);
    until(() => facts().over);
    expect(facts()).toMatchObject(ended);
    leave();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(COACHES.map((c) => c.id))('comes to the same whether its clock ticks or jumps, with "%s" as the coach', (coach) => {
    const played = (calm, check) => {
      const { act, facts, leave } = open({ calm });
      act.setLoadout({ ...LOADOUT, coach, habits: [] });
      act.toWeek();
      act.setOrder('check', check);
      while (!facts().over) {
        if (facts().phase === 'check') act.answer('shadow'); else act.play();
        until(() => facts().phase !== 'open');
      }
      leave();
      return [facts().days, facts().state.calls, facts().days.map((_, d) => facts().lineup(d))];
    };
    for (const check of ['ask', 'keep', 'bank']) expect(played(true, check), check).toEqual(played(false, check));
  });

  it('starts over with the loadout picked for next week', () => {
    const { act, facts } = open({ calm: true, startAt: 'monday' });
    act.setLoadout({ ...LOADOUT, coach: 'guardian', habits: ['CP-02', 'CP-01'] }, 'next');
    expect(facts().coach.id).toBe('momentum_chaser');
    act.play(); act.answer('coach'); act.play(); act.play(); act.answer('away');
    expect(facts().over).toBe(true);
    act.play();
    expect(facts()).toMatchObject({ stage: 'week', day: 0, phase: 'before', week: { mine: 0, theirs: 0 }, coach: { id: 'guardian' } });
    const { calls, styles, signed, nextLoadout } = facts().state;
    expect([calls, styles, signed, nextLoadout]).toEqual([{}, {}, null, null]);
  });
});

describe('ten weeks of dice', () => {
  /** What a week came to, in one line. */
  const line = ({ loadout, signed, days, state: { calls } }) => [
    loadout.coach, loadout.push, loadout.direction, signed ? `${signed.symbol} for ${signed.drop}` : 'nobody signed',
    Object.entries(calls).map(([day, c]) => `${day} ${c ? `${c.how} ${c.symbol} (${c.by})` : 'no check'}`).join(', '),
    days.map((d) => `${d.mine}:${d.theirs}`).join(' '),
  ].join(' | ');

  it('end the way they ended on January 1, 2027', () => {
    const lines = Array.from({ length: 10 }, (_, k) => {
      const { game, facts, leave } = open();
      playAtRandom({ game, random: dice(k + 1), wait: (ms) => vi.advanceTimersByTime(ms), look: () => {} });
      leave();
      return line(facts());
    });
    expect(lines).toMatchInlineSnapshot(`
      [
        "degen | aggressive | steady | nobody signed | 0 keep COIN (you), 4 bank DECK (you) | 89:92 -18:173 256:50 5:87 264:188",
        "analyst | aggressive | shop | ANET for AVGO | 0 bank ETN (you), 4 keep SHOP (you) | 107:92 47:173 75:50 91:87 224:188",
        "analyst | measured | steady | nobody signed | 0 bank XOM (you), 4 bank KO (away) | 95:92 0:173 85:50 27:87 208:188",
        "guardian | measured | power | nobody signed | 0 keep GEV (you), 4 bank COST (you) | 124:92 -5:173 157:50 -26:87 221:188",
        "analyst | standard | power | VST for V | 0 bank GEV (order), 4 bank AMZN (order) | 102:92 -46:173 222:50 33:87 170:188",
        "degen | measured | shop | GEV for COST | 0 bank COIN (you), 4 bank SHOP (you) | 196:92 -96:173 179:50 -23:87 323:188",
        "momentum_chaser | aggressive | shop | DECK for ANET | 0 keep GEV (away), 4 keep SHOP (order) | 193:92 10:173 95:50 103:87 286:188",
        "momentum_chaser | aggressive | shop | ETN for AMZN | 0 keep GEV (you), 4 bank SHOP (away) | 270:92 -112:173 121:50 24:87 236:188",
        "contrarian | aggressive | steady | nobody signed | 0 keep CAT (you), 4 keep KO (you) | 85:84 89:97 46:89 137:55 206:252",
        "degen | aggressive | shop | nobody signed | 0 bank COIN (you), 4 keep DECK (you) | 98:92 -15:173 250:50 6:87 292:188",
      ]
    `);
  });
});

describe('at every moment of any week', () => {
  it('the numbers agree with each other, and nobody breaks a rule', () => {
    for (let seed = 11; seed <= 30; seed += 1) {
      const { game, leave } = open(), closed = new Map();
      playAtRandom({
        game, random: dice(seed), wait: (ms) => vi.advanceTimersByTime(ms),
        look: (facts, when) => {
          const at = `week ${seed}, ${when}, day ${facts.day} step ${facts.step}`, { day, step } = facts;
          if (facts.stage !== 'week') {
            const taken = facts.state.picks;
            expect(new Set(taken).size, at).toBe(taken.length);
            expect(facts.draftBoard().board.some((s) => taken.includes(s)), at).toBe(false);
            expect(facts.draftBoard().team, at).toEqual(taken.filter((_, pick) => seatOf(pick) === YOU));
            return;
          }
          // the score is the stocks, and the stocks are the score
          const ours = [...new Set([...facts.drafted(YOU), ...facts.roster(4)])];
          expect(sum(ours.map((s) => facts.made(s) ?? 0)), at).toBe(facts.week.mine);
          expect(sum(facts.days.map((d) => d?.mine ?? 0)), at).toBe(facts.week.mine);
          expect(sum(facts.days.map((d) => d?.theirs ?? 0)), at).toBe(facts.week.theirs);
          expect(facts.lead, at).toBe(facts.week.mine - facts.week.theirs);
          expect(facts.over ? facts.chance === (facts.lead >= 0 ? 100 : 0) : facts.chance >= 3 && facts.chance <= 97, `${at}: ${facts.chance}`).toBe(true); // nobody has won or lost before the last bell
          // everybody plays one match, and a team's points are its stocks' points
          const made = Object.fromEntries(facts.matches().flatMap((m) => [[m.a, m.aPoints], [m.b, m.bPoints]])), days = facts.days.map((d, k) => (d ? k : null)).filter((d) => d !== null);
          const theirs = (seat) => sum(days.flatMap((d) => facts.rivalLineup(d, seat).map((s, place) => facts.rivalDay(s, d, d === day ? facts.step : CLOSE, place).points)));
          expect(made, at).toEqual(Object.fromEntries(TEAMS.map((_, seat) => [seat, seat === YOU ? facts.week.mine : theirs(seat)])));
          // the table has the weeks before and this week's points, and this week's win once it is over; a record "before this week" has nothing of it; and the cup starts from that table, after the group's last week
          const record = (seat, now) => {
            const weeks = [...GROUP.played, ...now].filter((m) => m.a === seat || m.b === seat).map((m) => (m.a === seat ? [m.aPoints, m.bPoints] : [m.bPoints, m.aPoints])), ended = facts.over ? weeks : weeks.slice(0, 1);
            return { wins: ended.filter(([own, other]) => own > other).length, losses: ended.filter(([own, other]) => own < other).length, points: sum(weeks.map(([own]) => own)) };
          };
          const table = facts.table();
          table.forEach((row) => expect(row, `${at}, ${TEAMS[row.team].name}`).toMatchObject(record(row.team, facts.matches())));
          expect(table.map((row) => row.wins * 1e5 + row.points), at).toEqual(table.map((row) => row.wins * 1e5 + row.points).sort((a, b) => b - a));
          TEAMS.forEach(({ name }, seat) => expect(facts.recordOf(seat), `${at}, ${name}`).toMatchObject(record(seat, [])));
          expect([facts.cup().week, facts.cup().groups[0].table.map((row) => row.team)], at).toEqual([GROUP_MATCHES.length + 1, table.map((row) => TEAMS[row.team].name)]);
          // a day that has closed never changes again
          facts.days.slice(0, facts.closed).forEach((d, k) => { const was = closed.get(k) ?? d; expect(d, at).toEqual(was); closed.set(k, d); });

          for (const d of new Set([day, facts.openDay ?? day, 4])) {
            const seven = facts.lineup(d);
            expect(seven.slice().sort(), at).toEqual(facts.roster(d).slice().sort());
            expect(new Set(seven).size, at).toBe(7);
            expect(seven.slice(0, STARS).every((s) => facts.studied(s, d)), at).toBe(true);
            expect(new Set(facts.rivalLineup(d)).size, at).toBe(7);
          }
          const held = TEAMS.flatMap((_, seat) => (seat === YOU ? facts.roster(day) : facts.drafted(seat)));
          expect(new Set(held).size, at).toBe(held.length);
          expect([...facts.free().map((f) => f.symbol), ...held, ...(facts.signed && facts.signed.from > day ? [facts.signed.symbol] : [])].filter((s, k, all) => all.indexOf(s) === k).sort(), at).toEqual(SYMBOLS.slice().sort());
          // a plan that ended keeps what it made, whatever the stock does next. (At 2:00 PM one that just banked can be raised, and a call nobody answered counts at 2:15.)
          facts.lineup(day).forEach((symbol, place) => {
            if (step === 0 || !facts.started) return;
            const before = facts.stockDay(symbol, day, step - 1, place), now = facts.stockDay(symbol, day, step, place);
            if (before.end?.at <= timeOf(day, step - 1) && !(step === CHECK && before.end.why === 'bank')) expect(now.points, `${at} ${symbol}`).toBe(before.points);
          });
        },
      });
      leave();
    }
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('the draft', () => {
  const draft = (o) => open({ startAt: 'draft', ...o });

  it('opens on the player\'s pick, with two teams ahead', () => {
    const { facts, state } = draft();
    expect(state().picks).toEqual(['TSLA', 'NVDA']);
    expect(seatOf(2)).toBe(YOU);
    expect(facts().draftBoard().mine).toEqual([]);
  });

  it('takes the player\'s pick, lets the others pick, and lets the team talk first when its own round comes', () => {
    const { act, state } = draft();
    act.draft('GEV');
    expect(state()).toMatchObject({ picks: ['TSLA', 'NVDA', 'GEV'], chosen: [2] });
    act.draft('RCL'); // not the player's turn
    expect(state().picks).toHaveLength(3);
    until(() => state().draft.talk);
    const { talk } = state().draft;
    expect(talk.said).toBe('wants');
    until(() => state().draft.talk?.said === 'who');
    expect(state().draft.talk).toMatchObject({ symbol: talk.symbol, by: talk.by });
    until(() => !state().draft.talk);
    expect(state().picks.filter((_, pick) => seatOf(pick) === YOU)).toEqual(['GEV', talk.symbol]); // who it said it takes is who it took
    until(() => !state().draft.running);
    expect(seatOf(state().picks.length)).toBe(YOU);
    expect(byPlayer(state().picks.length)).toBe(true);
  });

  it('takes nothing that is gone or that nobody knows, and there is no day to start, nobody to sign and no lineup yet', () => {
    const { act, state } = draft();
    act.draft('TSLA'); act.draft('NOPE'); act.play();
    expect([act.sign('NRG', 'GEV', 'bold').ok, act.trade('GEV', 'RCL').ok]).toEqual([false, false]);
    expect(state()).toMatchObject({ stage: 'draft', picks: ['TSLA', 'NVDA'], chosen: [], phase: 'before', signed: null });
    expect(state().lineups).toEqual({});
  });

  it('picks for a player who is not there when the clock runs out, and says so', () => {
    const { act, state, facts } = draft(), would = facts().draftBoard();
    vi.advanceTimersByTime(10_000);
    expect(state().draft.clock).toBe(35);
    act.draft('MU');
    until(() => !state().draft.running);
    expect(state().draft.clock).toBe(45); // a new clock for the next pick
    const turn = teamChoice(state().picks, LOADOUT).symbol;
    expect(facts().draftBoard().board[0]).not.toBe(turn); // it is Coach's turn, and the board opens with another stock
    vi.advanceTimersByTime(45_000);
    expect(state().draft).toMatchObject({ clock: 0, late: null });
    vi.advanceTimersByTime(1000);
    const { late } = state().draft;
    expect(late).toBe(turn);
    expect(state().picks[10]).toBe(late);
    expect(state().chosen).toEqual([2]);
    expect(would.team).toEqual([]);
    until(() => !state().draft.running);
    expect([state().picks.length, state().draft.clock]).toEqual([18, 45]); // one pick is gone, not the ones after it: here the player's own turn comes again
  });

  it('starts the clock on the first pick when the player gets there, however long they looked at the loadout, and only one', () => {
    for (const looked of [300, 5000]) {
      const { act, state, leave } = open();
      vi.advanceTimersByTime(looked);
      act.enterDraft();
      vi.advanceTimersByTime(10_000);
      expect(state().draft.clock, `after ${looked} ms`).toBe(35);
      leave();
    }
  });

  it('takes no pick away from somebody who asked for less motion: the clock stands still', () => {
    const { state } = draft({ calm: true }), { picks } = state();
    vi.advanceTimersByTime(120_000);
    expect(state()).toMatchObject({ picks, draft: { clock: 45, late: null } });
  });

  it('remembers which stock the team took last and whose turn it was, on its clocks and in jumps', () => {
    for (const calm of [false, true]) {
      const { act, state } = draft({ calm }), taken = () => state().picks.filter((_, pick) => seatOf(pick) === YOU);
      expect(state().draft.last).toBeNull();
      act.draft('GEV');
      until(() => !state().draft.running);
      expect(state().draft.last, calm ? 'in jumps' : 'on its clocks').toEqual({ symbol: taken()[1], by: 'coach' });
    }
  });

  it('leaves the rest to the team in one go, and nobody\'s picks change when the week opens', () => {
    const { act, state, facts } = draft();
    act.draft('GEV');
    until(() => !state().draft.running);
    act.leaveDraftToTeam();
    const talks = [], took = until(() => { if (state().draft.talk) talks.push(state().draft.talk); return state().picks.length === PICKS; }), { picks } = state();
    expect([talks, took]).toEqual([[], 18 * 90]); // eighteen picks in a row, and the two do not stop to talk before the team's own
    act.draft(SYMBOLS.find((symbol) => !picks.includes(symbol))); // every team has its seven
    expect(state().picks).toBe(picks);
    act.toWeek();
    expect(facts()).toMatchObject({ stage: 'week', day: 0, phase: 'before' });
    expect(state().picks).toEqual(picks);
    expect(new Set(picks).size).toBe(PICKS);
  });

  it('goes on where it stopped when the player comes back to it', () => {
    const { game, act, state, leave } = draft();
    act.draft('GEV');
    vi.advanceTimersByTime(900);
    leave();
    const { picks } = state();
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
    expect(state().picks).toEqual(picks);
    const again = game.subscribe(() => {});
    until(() => !state().draft.running);
    expect(state().picks.length).toBeGreaterThan(picks.length);
    again();
  });
});

describe('the clocks', () => {
  it('do not run while nobody is looking, whatever is done, and the day goes on when the player comes back', () => {
    const { game, act, facts, leave } = open({ startAt: 'monday' });
    leave();
    act.play();
    act.ask('up');
    act.writePlan(facts().free().map((f) => f.symbol).find((s) => !facts().hasPlan(s)));
    expect(vi.getTimerCount()).toBe(0);
    expect(facts()).toMatchObject({ phase: 'open', step: 0 });
    const again = game.subscribe(() => {});
    until(() => facts().phase === 'check');
    expect(facts().step).toBe(CHECK);
    again();
  });
});

describe('the lineup', () => {
  it('trades two places before the bell, and only the next day\'s after it', () => {
    const { act, facts } = open({ startAt: 'monday', calm: true });
    const was = facts().lineup(0);
    expect(act.trade('GEV', 'MU')).toMatchObject({ ok: true });
    expect(facts().lineup(0)).toEqual(was.map((s) => ({ GEV: 'MU', MU: 'GEV' }[s] || s)));
    expect(facts().planned(0)).toEqual(was);
    act.undoLineup();
    expect(facts().lineup(0)).toEqual(was);

    act.play(); // 2:00 PM on Monday
    expect(act.trade('GEV', 'MU')).toMatchObject({ ok: true });
    expect(facts().lineup(0)).toEqual(was);
    expect(facts().lineup(1)).not.toEqual(facts().planned(1));
  });

  it('keeps a stock nobody studied out of a Star\'s place until the night is over', () => {
    const { act, facts } = open({ startAt: 'monday', calm: true });
    expect(facts().studied('HOOD', 4)).toBe(false);
    expect(act.trade('GEV', 'HOOD')).toMatchObject({ ok: false, symbol: 'HOOD' });
    act.study('HOOD');
    expect(act.trade('GEV', 'HOOD')).toMatchObject({ ok: false, symbol: 'HOOD' });
    act.play(); // after the bell the next lineup is Tuesday's, and by then it is studied
    expect(act.trade(facts().lineup(1)[0], 'HOOD')).toMatchObject({ ok: true });
  });

  it('is closed for good after Friday\'s bell', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true });
    act.play();
    expect(facts()).toMatchObject({ day: FRIDAY, openDay: null });
    expect(act.trade('GEV', 'MU')).toMatchObject({ ok: false, why: 'locked' });
  });
});

describe('a lineup the player set before a day closed', () => {
  /** Tuesday at 11:00 AM: the player sets Wednesday's lineup, and nobody knows yet that VST falls hard today. */
  const tuesday = (...trades) => {
    const game = open({ startAt: 'check' }), { act, facts } = game;
    act.answer('coach');
    until(() => facts().phase === 'after');
    act.play();
    until(() => facts().day === 1 && facts().step === 3);
    trades.forEach(([a, b]) => act.trade(a, b));
    return game;
  };

  it('follows the standing order for a stock that fell hard after that, and keeps the rest the way the player wanted it', () => {
    const { act, facts, state } = tuesday(['ETN', 'MU']), own = facts().lineup(2), places = (...symbols) => symbols.map((s) => facts().lineup(2).indexOf(s));
    expect(own.indexOf('VST')).toBeLessThan(4);
    until(() => facts().day === 2);
    expect(facts().fellOn(2)).toEqual(['VST']);
    expect(facts().lineup(2)).toEqual([...own.filter((s) => s !== 'VST'), 'VST']);
    expect(state().lowered).toEqual({ 2: ['VST'] });
    // the morning after, the player has the last word: the order does not take it back again
    act.trade('VST', facts().lineup(2)[3]);
    act.watch('SHOP');
    expect(places('VST')).toEqual([3]);
    act.undoLineup();
    expect([state().lineups, state().lowered, state().setAt]).toEqual([{}, {}, {}]);
    expect(facts().lineup(2)).toEqual(facts().planned(2));
  });

  it('is left alone when the order says to leave them, or when the stock plays as a Support already', () => {
    const left = tuesday(['ETN', 'MU']), own = left.facts().lineup(2);
    left.act.setOrder('fell', 'leave');
    until(() => left.facts().day === 2);
    expect([left.facts().lineup(2), left.state().lowered]).toEqual([own, {}]);
    const low = tuesday(), at = low.facts().lineup(2);
    low.act.trade('VST', at[5]);
    const set = low.facts().lineup(2);
    until(() => low.facts().day === 2);
    expect([low.facts().lineup(2), low.state().lowered]).toEqual([set, {}]);
  });

  it('moves every stock that fell hard to the end, also one that played as a Support already', () => {
    const { act, facts, state } = open({ startAt: 'check' });
    act.sign('AMD', 'HOOD', 'balanced'); // it joins on Tuesday, and falls hard that day, as VST does
    act.answer('coach');
    until(() => facts().phase === 'after');
    act.play();
    until(() => facts().day === 1 && facts().step === 3);
    const at = () => ['VST', 'AMD'].map((s) => facts().lineup(2).indexOf(s)), swap = (symbol, place) => { if (facts().lineup(2)[place] !== symbol) act.trade(symbol, facts().lineup(2)[place]); };
    swap('VST', 2); swap('AMD', 4);
    expect(at()).toEqual([2, 4]);
    until(() => facts().day === 2);
    expect(facts().fellOn(2).slice().sort()).toEqual(['AMD', 'VST']);
    expect(at()).toEqual([5, 6]); // and nobody that fell moves up into the place the other one left
    expect(state().lowered).toEqual({ 2: ['VST'] });
    expect(facts().planned(2).slice(5).sort()).toEqual(['AMD', 'VST']); // the agents' own word goes the same way
  });

  it('follows the order on the morning after too, when that is when the player gives it', () => {
    const { act, facts, state } = tuesday(['ETN', 'MU']), own = facts().lineup(2);
    act.setOrder('fell', 'leave');
    until(() => facts().day === 2);
    expect(facts().lineup(2)).toEqual(own);
    act.setOrder('fell', 'support');
    expect(facts().lineup(2)).toEqual([...own.filter((s) => s !== 'VST'), 'VST']);
    expect(state().lowered).toEqual({ 2: ['VST'] });
    act.trade('VST', facts().lineup(2)[3]);
    act.setOrder('away', 'shadow'); // another order does not ask again
    expect(facts().lineup(2).indexOf('VST')).toBe(3);
  });

  it('is the player\'s own again when they take the order back before the bell, unless they changed it since', () => {
    const { act, facts, state } = tuesday(['ETN', 'MU']), own = facts().lineup(2), named = facts().planned(2);
    until(() => facts().day === 2);
    const moved = facts().lineup(2), agreed = facts().planned(2);
    expect(moved).not.toEqual(own);
    act.setOrder('fell', 'leave');
    expect([facts().lineup(2), facts().planned(2), state().lowered[2]]).toEqual([own, named, []]);
    act.setOrder('fell', 'support'); // and there again
    expect([facts().lineup(2), facts().planned(2), state().lowered[2]]).toEqual([moved, agreed, ['VST']]);
    act.trade(moved[3], moved[4]);
    const last = facts().lineup(2);
    act.setOrder('fell', 'leave');
    expect(facts().lineup(2)).toEqual(last);
    act.undoLineup();
    expect(state().asSet).toEqual({});
  });

  it('stays as it was at the bell when they take the order back while that day runs', () => {
    const { act, facts } = tuesday(['ETN', 'MU']);
    until(() => facts().day === 2);
    act.play();
    const was = facts().lineup(2);
    expect([facts().phase, was[6]]).toEqual(['open', 'VST']);
    act.setOrder('fell', 'leave');
    expect(facts().lineup(2)).toEqual(was);
  });

  it('remembers when it was set', () => {
    const { facts, state } = tuesday(['ETN', 'MU']);
    expect(state().setAt).toEqual({ 2: facts().now });
    expect(facts().now).toBe(timeOf(1, 3));
  });
});

describe('a Star for want of homework', () => {
  it('can be another stock nobody studied, when the player would rather have that one', () => {
    const { act, facts } = open({ calm: true });
    act.setLoadout({ coach: 'degen', push: 'measured', direction: 'steady', habits: coachOf('degen').starts });
    act.enterDraft();
    while (facts().state.picks.length < PICKS) act.draft(facts().draftBoard().coach[0]);
    act.toWeek();
    const seven = facts().lineup(0), known = seven.filter((s) => facts().studied(s, 0)), [standIn] = seven.slice(0, STARS).filter((s) => !known.includes(s)), [other] = seven.slice(STARS).filter((s) => !known.includes(s));
    expect(known).toHaveLength(1);
    expect(act.trade(standIn, other)).toMatchObject({ ok: true });
    expect(facts().lineup(0).slice(0, STARS)).toContain(other);
    expect(act.trade(known[0], standIn)).toMatchObject({ ok: false, why: 'star_not_studied' });
    // one night later a second one has been studied, and the player's own lineup follows: it takes the stand-in's place
    act.play();
    const mine = facts().lineup(1), { openDay } = facts(), [low] = mine.slice(STARS + 2).filter((s) => !facts().studied(s, 1)), stand = mine.slice(0, STARS).find((s) => !facts().studied(s, 1));
    expect([openDay, act.trade(mine[3], mine[6]).ok]).toEqual([1, true]);
    act.study(low);
    expect(facts().studied(low, 1)).toBe(true);
    expect(facts().lineup(1).slice(0, STARS)).toContain(low);
    expect(facts().lineup(1).indexOf(stand)).toBeGreaterThanOrEqual(STARS);
  });
});

describe('a day that has started', () => {
  it('keeps its lineup and its points, whatever the player orders or asks for later', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true }), played = (...days) => days.map((d) => [facts().lineup(d), facts().planned(d), facts().fellOn(d), facts().days[d]]);
    expect(facts().fellOn(2)).toEqual(['VST']); // it fell hard on Tuesday, so it starts Wednesday in Support
    act.setOrder('fell', 'leave');
    expect(facts().fellOn(2)).toEqual([]); // a day that has not started follows the new order
    act.setOrder('fell', 'support');
    act.play(); // to Friday, 2:00 PM: every day of the week has started
    const was = played(0, 1, 2, 3, FRIDAY);
    act.setOrder('fell', 'leave');
    act.study('HOOD');
    expect(played(0, 1, 2, 3, FRIDAY)).toEqual(was);
    expect(facts().fellOn(2)).toEqual(['VST']);
  });

  it('is settled at its bell, not when the next one rings', () => {
    const { act, facts } = open({ startAt: 'wednesday' }), was = facts().planned(2);
    act.play();
    act.setOrder('fell', 'leave');
    expect(facts()).toMatchObject({ day: 2, phase: 'open' });
    expect([facts().fellOn(2), facts().planned(2)]).toEqual([['VST'], was]);
  });

  it('has one night of study a stock, and none for a stock Shadow knows', () => {
    const { act, facts } = open({ startAt: 'monday', calm: true });
    act.study('HOOD');
    act.study('GEV');
    act.play();
    act.study('HOOD');
    expect(facts().study).toEqual({ HOOD: 1 });
  });
});

describe('the free agents', () => {
  const wednesday = () => open({ startAt: 'wednesday', calm: true });

  it('join with the next bell, once a week, and their plan comes along', () => {
    const { act, facts } = wednesday();
    const { now } = facts();
    expect(act.sign('NRG', 'HOOD', 'bold')).toMatchObject({ ok: true });
    expect(facts().signed).toEqual({ symbol: 'NRG', drop: 'HOOD', from: 2, at: now });
    expect(facts().styleAt('NRG')).toBe('bold');
    expect(facts().roster(1)).toContain('HOOD');
    expect(facts().roster(2)).not.toContain('HOOD');
    expect(act.sign('SHOP', 'AVGO', 'bold').ok).toBe(false);
    expect(facts().signed.symbol).toBe('NRG');
  });

  it('join on the next day once the bell has rung', () => {
    const { act, facts } = open({ startAt: 'check' });
    expect(act.sign('NRG', 'HOOD', 'balanced')).toMatchObject({ ok: true });
    expect(facts().signed.from).toBe(1);
    expect(facts().lineup(0)).toContain('HOOD');
  });

  it('play their first day the way the player last said, also when that was said the day before', () => {
    const tuesday = (...styles) => {
      const { act, facts } = open({ startAt: 'check', calm: true });
      act.sign('CEG', 'HOOD', styles[0]);
      styles.slice(1).forEach((style) => act.setStyle('CEG', style));
      act.answer('coach'); act.play();
      const { style, aims, points } = facts().stockDay('CEG', 1, CLOSE, facts().lineup(1).indexOf('CEG'));
      return { style, aims, points };
    };
    expect(tuesday('balanced', 'safe')).toEqual(tuesday('safe'));
    expect(tuesday('balanced', 'safe', 'bold')).toEqual(tuesday('bold'));
    expect(tuesday('safe').points).not.toBe(tuesday('balanced').points);
  });

  it('come only from the market, and only for one of ours', () => {
    const { act, facts } = wednesday();
    expect(act.sign('TSLA', 'HOOD', 'bold').ok).toBe(false); // Maya's
    expect(act.sign('NRG', 'TSLA', 'bold').ok).toBe(false);
    expect(facts().signed).toBeNull();
  });

  it('are no longer to be had after Friday\'s bell', () => {
    const { act, facts } = wednesday();
    act.play();
    expect(facts()).toMatchObject({ day: FRIDAY, canSign: false });
    expect(act.sign('NRG', 'HOOD', 'bold').ok).toBe(false);
  });

  it('are all looked through for the two questions the score asks, and answered at once for the others', () => {
    const { act, state } = open({ startAt: 'wednesday' });
    for (const [question, looking] of [['up', true], ['beat', false], ['safe', true], ['fit', false], ['move', false]]) { act.ask(question); expect(state()).toMatchObject({ question, looking }); }
  });

  it('can be watched, and passed on for this week', () => {
    const { act, state } = wednesday();
    act.watch('SHOP'); act.watch('COIN'); act.watch('SHOP');
    expect(state().watching).toEqual({ SHOP: false, COIN: true });
    act.passOnSigning();
    expect(state().passed).toBe(true);
  });

  it('get a plan when the player asks for one: the trade first, then the reason', () => {
    const { act, facts, state } = open({ startAt: 'wednesday' }), bare = facts().free().map((f) => f.symbol).find((s) => !facts().hasPlan(s));
    act.writePlan(bare);
    expect(state().writing).toEqual({ [bare]: 'coach' });
    until(() => state().writing[bare] === 'shadow');
    expect(facts().hasPlan(bare)).toBe(false);
    until(() => !state().writing[bare]);
    expect(facts().hasPlan(bare)).toBe(true);
    act.writePlan(bare); // it has one now
    expect(state().writing).toEqual({});
  });

  it('two plans and a search at the same time all come to an end, also when the player leaves in the middle', () => {
    const { game, act, facts, state, leave } = open({ startAt: 'wednesday' }), [one, two] = facts().free().map((f) => f.symbol).filter((s) => !facts().hasPlan(s));
    act.writePlan(one);
    vi.advanceTimersByTime(600);
    act.writePlan(two);
    act.ask('up');
    vi.advanceTimersByTime(200);
    leave();
    vi.advanceTimersByTime(60_000);
    expect(state()).toMatchObject({ writing: { [one]: 'coach', [two]: 'coach' }, looking: true });
    const again = game.subscribe(() => {});
    until(() => !state().looking && Object.keys(state().writing).length === 0, 4000);
    expect([one, two].map((s) => facts().hasPlan(s))).toEqual([true, true]);
    again();
  });

  it('a plan that is written leaves the other one where it is, and none is written on into the next week', () => {
    const { act, facts, state } = open({ startAt: 'wednesday' }), [one, two] = facts().free().map((f) => f.symbol).filter((s) => !facts().hasPlan(s));
    act.writePlan(one);
    vi.advanceTimersByTime(600);
    act.writePlan(two);
    until(() => facts().hasPlan(one));
    expect([facts().hasPlan(two), state().writing]).toEqual([false, { [two]: 'shadow' }]);
    act.setOrder('check', 'keep');
    act.play();
    until(() => facts().over);
    const bare = facts().free().map((f) => f.symbol).find((s) => !facts().hasPlan(s));
    act.writePlan(bare);
    act.play(); // the next week
    vi.advanceTimersByTime(10_000);
    expect([state().day, state().phase, state().writing, state().written]).toEqual([0, 'before', {}, {}]);
  });
});

describe('the plans', () => {
  it('change from the moment the player says so, never before it', () => {
    const { act, facts } = open({ startAt: 'check' }), place = facts().lineup(0).indexOf('VST'), until = (step) => facts().stockDay('VST', 0, step, place), before = until(CHECK - 1);
    expect(until(CHECK).end).toBeNull();
    act.setStyle('VST', 'safe');
    expect([facts().styleAt('VST', 0, CHECK - 1), facts().styleAt('VST')]).toEqual(['balanced', 'safe']);
    expect(until(CHECK - 1)).toEqual(before);
  });

  it('change from the next day on once the last price is in, also in the moment before the day has closed', () => {
    const { act, facts, state } = open({ startAt: 'check' }), monday = () => facts().lineup(MONDAY).map((symbol, place) => facts().stockDay(symbol, MONDAY, CLOSE, place));
    act.answer('coach');
    until(() => facts().step === CLOSE);
    const was = monday();
    act.setStyle('MU', 'safe');
    act.setEveryStyle('bold');
    expect([facts().phase, monday()]).toEqual(['open', was]);
    expect(state().styles.MU).toEqual([{ day: 1, step: 0, style: 'safe' }, { day: 1, step: 0, style: 'bold' }]);
    expect(facts().roster(1).map((symbol) => facts().styleAt(symbol, 1, 0))).toEqual(Array(7).fill('bold'));
  });

  it('stay as they are after Friday\'s last price, also in the moment before the week is over', () => {
    const { act, facts, state } = open({ startAt: 'wednesday' });
    act.play();
    until(() => facts().phase === 'check');
    act.answer('shadow');
    until(() => facts().step === CLOSE);
    const was = state().styles;
    act.setStyle('GEV', 'safe');
    act.setEveryStyle('bold');
    expect([facts().day, facts().phase, state().styles]).toEqual([FRIDAY, 'open', was]);
    until(() => facts().over);
    act.setEveryStyle('bold');
    expect(state().styles).toEqual(was);
  });

  it('of the seven change for whoever plays tomorrow, once a signing is on the way and the day is over', () => {
    const { act, facts } = open({ startAt: 'check', calm: true });
    act.sign('NRG', 'HOOD', 'balanced');
    act.answer('coach');
    expect(facts()).toMatchObject({ day: MONDAY, phase: 'after' });
    act.setEveryStyle('bold');
    expect([...facts().roster(1), 'HOOD'].map((symbol) => facts().styleAt(symbol))).toEqual([...Array(7).fill('bold'), 'balanced']);
  });

  it('all change together on one tap', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true });
    act.setEveryStyle('bold');
    expect(new Set(facts().roster(2).map((s) => facts().styleAt(s)))).toEqual(new Set(['bold']));
    act.setStyle('GEV', 'safe');
    expect(facts().styleAt('GEV')).toBe('safe');
  });
});

describe('a word on a plan', () => {
  it('changes nothing when the plan plays that way already', () => {
    const { act, facts, state } = open({ startAt: 'wednesday', calm: true }), words = () => Object.entries(state().styles).map(([symbol, said]) => `${symbol} ${said.length}`);
    expect(facts().roster(2).filter((s) => facts().styleAt(s) === 'bold')).toEqual(['GEV', 'RCL', 'AVGO']); // as the coach wrote them: each broke out to a new high
    act.setStyle('GEV', 'bold');
    act.setEveryStyle();
    expect(words()).toEqual([]);
    act.setEveryStyle('balanced');
    expect(words()).toEqual(['GEV 1', 'RCL 1', 'AVGO 1']);
    act.setStyle('GEV', 'safe');
    act.setEveryStyle('safe');
    expect(words().sort()).toEqual(['AVGO 2', 'ETN 1', 'GEV 2', 'HOOD 1', 'MU 1', 'RCL 2', 'VST 1']);
  });

  it('leaves the ones before it standing, so there is a way back to how the plan was', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true }), was = (symbol) => [facts().styleAt(symbol), facts().styleBefore(symbol), facts().cameAs(symbol)];
    act.sign('NRG', 'HOOD', 'balanced');
    expect(was('NRG')).toEqual(['balanced', 'bold', 'balanced']);
    act.setStyle('NRG', 'safe');
    expect(was('NRG')).toEqual(['safe', 'balanced', 'balanced']); // it came Balanced, and it never played Bold
    act.setStyle('GEV', 'safe'); act.setStyle('GEV', 'balanced');
    expect(was('GEV')).toEqual(['balanced', 'safe', 'bold']);
    expect(was('MU')).toEqual(['balanced', 'balanced', 'balanced']);
  });

  it('back to what the coach wrote gives the plan back to the coach: the next morning it writes it anew, while a word of the player stays', () => {
    const friday = (...words) => {
      const { act, facts, state } = open({ startAt: 'wednesday', calm: true });
      words.forEach((style) => (style === 'all' ? act.setEveryStyle() : act.setStyle('AVGO', style)));
      const said = (state().styles.AVGO || []).map((w) => w.style);
      act.setOrder('check', 'keep');
      act.play();
      return [said, [2, 3, 4].map((d) => facts().styleAt('AVGO', d)), facts().cameAs('AVGO', 4)];
    };
    expect(friday()).toEqual([[], ['bold', 'balanced', 'balanced'], 'balanced']); // on Thursday morning its break is old news, and the coach goes by the climb
    expect(friday('safe', 'bold')).toEqual([['safe', null], ['bold', 'balanced', 'balanced'], 'balanced']);
    expect(friday('safe', 'all')).toEqual([['safe', null], ['bold', 'balanced', 'balanced'], 'balanced']);
    expect(friday('balanced')).toEqual([['balanced'], ['balanced', 'balanced', 'balanced'], 'balanced']);
    expect(friday('safe')).toEqual([['safe'], ['safe', 'safe', 'safe'], 'balanced']);
  });

  it('all seven at once go back to the way they came, a signed one to the plan it was signed with', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true }), all = () => facts().roster(2).map((s) => `${s} ${facts().styleAt(s)}`);
    act.sign('NRG', 'HOOD', 'balanced');
    const came = all();
    expect(came).toEqual(['GEV bold', 'RCL bold', 'MU balanced', 'VST balanced', 'ETN balanced', 'NRG balanced', 'AVGO bold'].sort((a, b) => came.indexOf(a) - came.indexOf(b)));
    act.setEveryStyle('safe'); act.setStyle('MU', 'bold');
    expect(all().filter((line) => came.includes(line))).toEqual([]);
    act.setEveryStyle();
    expect(all()).toEqual(came);
  });

  it('waits for the answer when the two agents are arguing about that very plan', () => {
    const { act, facts } = open({ startAt: 'check', calm: true });
    expect(facts().check(MONDAY).symbol).toBe('GEV');
    act.setStyle('GEV', 'safe');
    expect(facts().styleAt('GEV')).toBe('bold');
    act.setEveryStyle('balanced');
    expect(facts().roster(0).map((s) => facts().styleAt(s))).toEqual(facts().roster(0).map((s) => (s === 'GEV' ? 'bold' : 'balanced')));
    act.answer('coach');
    act.setStyle('GEV', 'safe');
    expect(facts().styleAt('GEV')).toBe('safe');
  });
});

describe('the loadout', () => {
  it('stays as it is once the week has begun: a new one waits for the next', () => {
    const { act, facts } = open({ startAt: 'wednesday', calm: true }), was = [facts().week, facts().lineup(0)];
    act.setLoadout({ ...LOADOUT, coach: 'guardian', habits: [] });
    expect(facts()).toMatchObject({ coach: { id: 'momentum_chaser' }, state: { nextLoadout: { coach: 'guardian' } } });
    expect([facts().week, facts().lineup(0)]).toEqual(was);
  });
});

describe('the 2:00 PM check', () => {
  const answered = (how, orders = {}) => { const { act, facts } = open({ startAt: 'check', calm: true }); Object.entries(orders).forEach(([id, value]) => act.setOrder(id, value)); act.answer(how); return facts(); };

  it('sides with whom the player says', () => {
    expect(answered('shadow').state.calls[0]).toMatchObject({ symbol: 'GEV', how: 'bank', by: 'you', with: 'shadow' });
    expect(answered('coach').state.calls[0]).toMatchObject({ symbol: 'GEV', how: 'keep', by: 'you', with: 'coach' });
  });

  it('goes to the one the player named when the player says nothing', () => {
    expect(answered('away').state.calls[0]).toMatchObject({ how: 'keep', by: 'away', with: 'coach' });
    expect(answered('away', { away: 'shadow' }).state.calls[0]).toMatchObject({ how: 'bank', by: 'away', with: 'shadow' });
  });

  it('is settled a quarter of an hour later when nobody answers, and the clock never runs behind that', () => {
    const late = (who, step) => factsOf({ ...answered(who).state, phase: 'open', step }).now - WEEK[0].checkMs;
    expect([late('coach', CHECK), late('away', CHECK), late('away', CHECK + 1)]).toEqual([0, CHECK_RULE.answerWithinMs, HALF_HOUR]);
  });

  it('goes on from half past two when nobody answered, and never turns the clock back', () => {
    const away = open({ startAt: 'check' }), spoke = open({ startAt: 'check' });
    away.act.answer('away'); spoke.act.answer('coach');
    expect([away.facts().step, away.facts().now, spoke.facts().step]).toEqual([CHECK + 1, timeOf(MONDAY, CHECK + 1), CHECK]);
    for (const who of ['away', 'coach']) for (const calm of [true, false]) {
      const { game, act, facts } = open({ startAt: 'monday', calm }), times = [];
      game.subscribe(() => times.push(facts().now));
      act.play();
      until(() => facts().phase === 'check');
      act.answer(who);
      until(() => facts().phase === 'after');
      expect(times, `${who}, ${calm ? 'in jumps' : 'on its clocks'}`).toEqual(times.slice().sort((a, b) => a - b));
    }
  });

  it('follows the player, not an order the player gave while the week waited: that one counts from the next check', () => {
    for (const check of ['bank', 'keep']) {
      expect(answered('coach', { check }).state.calls[0]).toMatchObject({ how: 'keep', by: 'you', with: 'coach' });
      expect(answered('shadow', { check }).state.calls[0]).toMatchObject({ how: 'bank', by: 'you', with: 'shadow' });
      expect(answered('away', { check }).state.calls[0]).toMatchObject({ how: 'keep', by: 'away' });
    }
  });

  it('does not stop the week when a standing order has answered it', () => {
    const { act, facts } = open({ startAt: 'monday', calm: true });
    act.setOrder('check', 'bank');
    act.play();
    expect(facts()).toMatchObject({ day: 0, phase: 'after' });
    expect(facts().state.calls[0]).toMatchObject({ symbol: 'GEV', how: 'bank', by: 'order' });
  });

  it('was worth what the day would have made without it', () => {
    const kept = answered('coach'), banked = answered('shadow');
    expect(kept.callWorth(0).worth).toBe(kept.today.mine - banked.today.mine);
    expect(banked.callWorth(0).worth).toBe(banked.today.mine - kept.today.mine);
    // nobody answered: both ways are played from 2:15 on, when it was decided
    const keptLate = answered('away'), bankedLate = answered('away', { away: 'shadow' });
    expect([keptLate.callWorth(0).worth, bankedLate.callWorth(0).worth]).toEqual([keptLate.today.mine - bankedLate.today.mine, bankedLate.today.mine - keptLate.today.mine]);
    expect([kept, banked, keptLate, bankedLate].map((f) => f.callWorth(0).right)).toEqual(['coach', 'coach', 'coach', 'coach']);
    expect(banked.callWorth(0).points).toBe(banked.stockDay('GEV', 0, CLOSE, 0).points);
  });

  it('leaves the player\'s own words about a call, one note for each, and a plan can go on in Ideas', () => {
    const { act, facts } = open({ startAt: 'check', calm: true });
    act.keepNote('GEV 0', 'Hold on to it.'); act.keepNote('NRG 4', 'Take it.'); act.keepNote('GEV 0', 'Hold on longer.');
    expect(facts().state.notes).toEqual({ 'GEV 0': 'Hold on longer.', 'NRG 4': 'Take it.' });
    act.carry('GEV'); act.carry('RCL'); act.carry('GEV');
    expect(facts().state.carried).toEqual({ GEV: false, RCL: true });
  });

  it('is answered once', () => {
    const { act, facts } = open({ startAt: 'check', calm: true });
    act.answer('shadow');
    act.answer('coach');
    expect(facts().state.calls[0].how).toBe('bank');
  });
});

describe('the ways in', () => {
  it.each(STARTS)('opens at "%s"', (startAt) => {
    const { facts } = open({ startAt });
    expect(facts()).toMatchObject({
      loadout: { stage: 'loadout' }, draft: { stage: 'draft', phase: 'before' }, monday: { stage: 'week', day: 0, phase: 'before' },
      check: { stage: 'week', day: 0, step: CHECK, phase: 'check' }, wednesday: { stage: 'week', day: 2, phase: 'before', lead: -76 },
    }[startAt]);
  });

  it('a week that was opened before the draft starts over before it, and one that was opened after it on its Monday', () => {
    const over = (startAt) => {
      const { act, facts } = open({ startAt, calm: true });
      if (startAt === 'draft') act.leaveDraftToTeam();
      if (facts().stage !== 'week') act.toWeek();
      act.setOrder('check', 'keep');
      while (!facts().over) { if (facts().phase === 'check') act.answer('coach'); else act.play(); }
      act.play();
      return facts().stage;
    };
    expect(Object.fromEntries(STARTS.map((startAt) => [startAt, over(startAt)]))).toEqual({ loadout: 'loadout', draft: 'loadout', monday: 'week', check: 'week', wednesday: 'week' });
  });

  it('plays Monday to the same score from every one of them', () => {
    for (const startAt of ['monday', 'check']) {
      const { act, facts } = open({ startAt, calm: true });
      if (startAt === 'monday') act.play();
      act.answer('coach');
      expect(facts().today).toEqual({ mine: 219, theirs: 92 });
      expect(facts().step).toBe(CLOSE);
    }
  });
});
