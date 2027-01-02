// src/flagship/solo/game.js
//
// THE GAME AGAINST THE COMPUTER: the state of one week, and everything a player
// can do in it. The screens read it through factsOf (facts.js) and change it
// through `act`, and never touch the state themselves. Which week it is comes
// in from outside (`world`): the made-up sample is one, a real past week is
// another. A real one is known bit by bit, while its prices come in: then a
// world with more in it takes the place of the one before (`bring`).
//
// It is a small store: subscribe, snapshot, act. The other three teams, the
// two agents and the clock are played here, on timers that run only while
// somebody is looking. `calm` is for people who asked their device for less
// motion: nothing ticks, the draft and the week move in jumps.
//
// What it decides comes from the rules: settleCheck, signing and tradePlaces.
// It saves nothing and calls nothing. Leaving the page ends the week.

import { CHECK as CHECK_RULE, DRAFT, PLACES } from '../rules.js';
import { settleCheck } from '../plan.js';
import { PICKS, byPlayer, seatOf } from '../draft.js';
import { lineupAfterFall, signing, tradePlaces } from '../lineup.js';
import { SIGNING_DAY, factsOf, finishDraft, nextPick, onTheClock, teamChoice, teamsTurn } from './facts.js';
import { RUNG } from './moments.js';

/** The places below the Cores. */
const SUPPORT = PLACES.indexOf('support');
const PICK_CLOCK = DRAFT.pickMs / 1000;

/** How long the week waits, in ms: what a person can follow, no more. */
const WAIT = Object.freeze({
  otherTeam: 460, whileFinishing: 90, beforeOthers: 380, afterTeamPick: 420, agentsTalk: 1700,
  beforeBell: 500, halfHour: 600, quickStep: 330, afterCheck: 1500, afterOrder: 620, close: 700, quickClose: 260, nextDay: 420, tuesday: 250,
  look: 1300, writeTrade: 1000, checkReason: 1100,
});

const freshDraft = () => ({ running: false, finishing: false, clock: PICK_CLOCK, talk: null, last: null, late: null });

function weekAt(world, startAt, loadout = world.LOADOUT) {
  const drafted = startAt !== 'loadout' && startAt !== 'draft', { FIRST_PICKS = [] } = world;
  /** A week that opens after the draft: the player made all four of their own picks. */
  const everyOwnPick = () => Array.from({ length: PICKS }, (_, pick) => pick).filter((pick) => seatOf(pick) === world.YOU && byPlayer(pick));
  return {
    startAt, stage: drafted ? 'week' : startAt, loadout, nextLoadout: null,
    picks: drafted ? finishDraft(FIRST_PICKS, loadout, world) : FIRST_PICKS, chosen: drafted ? everyOwnPick() : [], draft: freshDraft(),
    phase: 'before', day: 0, step: 0, paused: false,
    lineups: {}, named: {}, setAt: {}, lowered: {}, asSet: {}, locked: {}, styles: {}, written: {}, writing: {}, signed: null, passed: false,
    study: {}, watching: {}, carried: {}, question: null, looking: false,
    orders: { check: 'ask', fell: 'support', away: 'coach' }, calls: {}, notes: {},
  };
}

/** The moments the preview can open at. */
export const STARTS = Object.freeze(['loadout', 'draft', 'monday', 'check', 'wednesday']);

/**
 * @param {Object} o
 * @param {Object} o.world       the week that is played (../sample/sampleGame.js lists what it brings)
 * @param {string} [o.startAt]   one of STARTS
 * @param {Object} [o.loadout]   what the player brings, when it is not the week's own
 * @param {boolean} [o.calm]     for somebody who asked for less motion
 */
export function createGame({ world: first, startAt = 'loadout', loadout: brought, calm = false }) {
  const { WEEK, CHECK, CLOSE, TEAMS, YOU, DAY_BY_DAY = false } = first, LAST = WEEK.length - 1;
  /**
   * The sample's first and last day are played slowly, half hour by half hour, and the days between them in a few steps; it
   * stops on its first evening and on its third morning. A real week is played day by day: all of it slowly, with a stop on
   * every evening too.
   */
  const isBigDay = (day) => DAY_BY_DAY || day === 0 || day === LAST, hasEvening = (day) => DAY_BY_DAY || day === 0, QUICK = [0, 3, 6, 9, 11, CLOSE];
  let world = first, state = weekAt(world, startAt, brought), facts = null;
  const inPlay = (symbol) => world.SLATE.some((s) => s.symbol === symbol);
  const listeners = new Set(), timers = {};

  const snapshot = () => (facts ??= factsOf(state, world));
  const set = (change) => {
    const closed = closedDays(), { fell } = state.orders;
    state = { ...state, ...(typeof change === 'function' ? change(state) : change) };
    facts = null;
    // a day has closed, or the order for a hard fall was only given once one had
    for (let d = state.orders.fell === fell || state.phase === 'open' || state.phase === 'check' ? closed + 1 : closed; d <= closedDays(); d += 1) afterFall(d);
    lockDays();
    listeners.forEach((listen) => listen());
  };
  const closedDays = () => (state.stage !== 'week' ? 0 : state.day + (state.phase === 'after' || state.phase === 'over' ? 1 : 0));
  /**
   * A lineup the player set for tomorrow while today was still on: once today has closed, the standing order for a hard fall
   * counts in it too, and in what the agents had named. Taken back before the bell, the order leaves both as they were
   * (`asSet`), unless the player has changed that lineup since.
   */
  function afterFall(day) {
    const { lineups, named, lowered, asSet, orders } = state;
    if (!lineups[day] || (orders.fell !== 'support' && !asSet[day])) return;
    const put = (own, names, low, before) => { state = { ...state, lineups: { ...lineups, [day]: own }, named: { ...named, [day]: names }, lowered: { ...lowered, [day]: low }, asSet: { ...asSet, [day]: before } }; facts = null; };
    if (orders.fell !== 'support') { put(asSet[day].own, asSet[day].names, [], null); return; }
    const { lineup, planned, roster, studied, fellOn } = snapshot(), own = lineup(day), fell = fellOn(day), low = fell.filter((s) => own.indexOf(s) < SUPPORT);
    if (!low.length) return;
    const after = (list) => lineupAfterFall({ lineup: list, fell, studied: roster(day).filter((s) => studied(s, day)) });
    put(after(own), after(planned(day)), low, { own: lineups[day], names: named[day] });
  }
  /** The team settles a day's lineup at its bell. What the player asks for or orders later counts from the next one. */
  function lockDays() {
    const last = state.stage !== 'week' ? -1 : state.phase === 'before' ? state.day - 1 : state.day, days = WEEK.map((_, d) => d).filter((d) => d <= last && !state.locked[d]);
    if (!days.length) return;
    const { planned, fellOn } = snapshot();
    state = { ...state, locked: { ...state.locked, ...Object.fromEntries(days.map((d) => [d, { planned: planned(d), fell: fellOn(d) }])) } };
    facts = null;
  }
  const setDraft = (change) => set((s) => ({ draft: { ...s.draft, ...change } }));
  /** Clocks that do not wait for each other: 'week' (or the draft), 'pick' for the player's own, 'look' for the free agents, and one for every plan being written. */
  const later = (clock, ms, then) => { clearTimeout(timers[clock]); if (listeners.size) timers[clock] = setTimeout(then, ms); };
  const stopAll = () => Object.values(timers).forEach(clearTimeout);

  // ── The draft ─────────────────────────────────────────────────────────────

  const put = (symbol, more) => set((s) => ({ picks: [...s.picks, symbol], ...more }));
  const draftDone = () => state.picks.length >= PICKS || (!state.draft.finishing && onTheClock(state.picks, world));

  /** Everybody else picks until it is the player's turn again, or to the end when the player leaves it to the team. */
  function others(finishing) {
    if (calm) {
      let { picks } = state, last = null;
      while (picks.length < PICKS && (finishing || !onTheClock(picks, world))) {
        const team = teamsTurn(picks, world) ? teamChoice(picks, state.loadout, world) : null;
        if (team) last = team;
        picks = [...picks, team ? team.symbol : nextPick(picks, state.loadout, world)];
      }
      set({ picks, draft: { ...freshDraft(), last } });
      return;
    }
    setDraft({ running: true, finishing });
    later('week', finishing ? WAIT.whileFinishing : WAIT.beforeOthers, draftStep);
  }

  function draftStep() {
    const { picks, draft, loadout } = state;
    if (state.stage !== 'draft' || !draft.running) return;
    if (draftDone()) { yourTurn(); return; }
    const team = teamsTurn(picks, world) && !draft.finishing ? teamChoice(picks, loadout, world) : null;
    if (team && draft.talk?.said !== 'who') {
      // the two agents talk first: what each wants, then whose turn it is
      setDraft({ talk: { ...team, said: draft.talk ? 'who' : 'wants' } });
      later('week', WAIT.agentsTalk, draftStep);
      return;
    }
    const symbol = team ? team.symbol : nextPick(picks, loadout, world);
    put(symbol, { draft: { ...draft, talk: null, ...(team ? { last: team } : {}) } });
    if (draftDone()) yourTurn();
    else later('week', team ? WAIT.afterTeamPick : draft.finishing ? WAIT.whileFinishing : WAIT.otherTeam, draftStep);
  }

  /** The others are done, or the draft is. The player's clock starts now; every pick set it to the full time. */
  function yourTurn() {
    setDraft({ running: false, finishing: false, talk: null });
    startClock();
  }

  /** The clock on the player's own pick. Nobody there at zero: the team picks, the way it picks in its own rounds. */
  const startClock = () => later('pick', 1000, pickClock);
  function pickClock() {
    if (state.stage !== 'draft' || state.draft.running || calm || !onTheClock(state.picks, world)) return;
    startClock();
    if (state.draft.clock > 0) { setDraft({ clock: state.draft.clock - 1 }); return; }
    const late = teamChoice(state.picks, state.loadout, world).symbol;
    put(late, { draft: { ...freshDraft(), late } });
    others(false);
  }

  // ── The week ──────────────────────────────────────────────────────────────

  /** What is decided at 2:00 PM on a day (../plan.js settleCheck), and which agent it sides with. */
  function decided(day, how) {
    const check = snapshot().check(day);
    if (!check) return null;
    const call = settleCheck({ check, checkMs: check.checkMs, now: check.checkMs, views: check.views, order: state.orders.check, away: state.orders.away, ...how });
    return call && { ...call, with: ['coach', 'shadow'].find((who) => check.views[who] === call.how) || null };
  }

  /** It is 2:00 PM: the week stops for the player when there is a tie to break, and goes on when a standing order or both agents answered it. */
  function reachCheck() {
    const { day } = state;
    if (day in state.calls) return false;
    const call = decided(day);
    if (!call && snapshot().check(day)) { set({ phase: 'check' }); return true; }
    set((s) => ({ calls: { ...s.calls, [day]: call } }));
    return false;
  }

  function weekStep() {
    const { day, step } = state, big = isBigDay(day);
    if (state.stage !== 'week' || state.phase !== 'open' || state.paused) return;
    if (big && step === CHECK && WEEK[day].checkMs && !(day in state.calls)) {
      if (!reachCheck()) later('week', WAIT.afterOrder, weekStep);
      return;
    }
    if (step >= CLOSE) { later('week', big ? WAIT.close : WAIT.quickClose, closeDay); return; }
    set({ step: big ? step + 1 : QUICK.find((s) => s > step) });
    later('week', big ? WAIT.halfHour : WAIT.quickStep, weekStep);
  }

  function closeDay() {
    if (state.day === LAST) set({ phase: 'over' });
    else if (hasEvening(state.day)) set({ phase: 'after' });
    else nextDay(WAIT.nextDay);
  }
  /** On to the next day: to its morning when the week stops there, else right into it. */
  function nextDay(ms) {
    const day = state.day + 1;
    if (day === SIGNING_DAY) { set({ day, step: 0, phase: 'before' }); return; }
    set({ day, step: 0, phase: 'open' });
    if (calm) jump(); else later('week', ms, weekStep);
  }

  /** With motion turned down the week jumps: to the open question, else to the end of the day. In the sample that is the end of its next slow day. */
  function jump() {
    const day = isBigDay(state.day) ? state.day : LAST;
    if (WEEK[day].checkMs && !(day in state.calls)) { set({ day, step: CHECK }); if (reachCheck()) return; }
    set({ day, step: CLOSE, phase: day === LAST ? 'over' : 'after' });
  }

  // ── The agents at work ────────────────────────────────────────────────────

  const look = () => later('look', WAIT.look, () => set({ looking: false }));
  const written = (symbol) => set((s) => ({ written: { ...s.written, [symbol]: true }, writing: Object.fromEntries(Object.entries(s.writing).filter(([other]) => other !== symbol)) }));
  /** The coach writes the trade, then Shadow checks the reason. */
  function write(symbol, by) {
    set((s) => ({ writing: { ...s.writing, [symbol]: by } }));
    later(`plan ${symbol}`, by === 'coach' ? WAIT.writeTrade : WAIT.checkReason, () => { if (by === 'coach') write(symbol, 'shadow'); else written(symbol); });
  }

  /** From this moment on, or from the next bell. A day is done with its last price, also while the week still stands at the close for a moment. */
  const fromNow = () => {
    const { stage, phase, day, step } = state;
    if (stage !== 'week') return { day: 0, step: 0 };
    if (step >= CLOSE) return { day: day + 1, step: 0 };
    return { day, step: world.PRINT && phase === 'open' && step === 0 ? RUNG : step }; // whoever has seen the opening price comes too late for it
  };
  /** After Friday's last price there is no plan left to change. */
  const isOver = () => state.stage === 'week' && state.day === LAST && state.step >= CLOSE;
  /**
   * One more word on how bold a stock plays. The earlier ones stay, so a step back is always there; `after` tells a word that
   * came after a call of the same moment from one before it. Whoever picks what the coach wrote that morning gives the plan
   * back to the coach (style null): then the next morning's is the coach's again. A signed stock has only the plan it came with.
   */
  const withStyle = (styles, symbol, style, from) => ({ ...styles, [symbol]: [...(styles[symbol] || []), { ...from, style: symbol !== state.signed?.symbol && style === snapshot().cameAs(symbol) ? null : style, ...(from.day in state.calls && from.step === CHECK && { after: true }) }] });
  /** Nobody changes a plan while the two agents argue about it: the player answers them first. */
  const argued = (symbol) => state.phase === 'check' && snapshot().check(state.day)?.symbol === symbol;

  const act = {
    // the loadout
    /** A week that has begun keeps its loadout; a new one waits for the next. */
    setLoadout: (loadout, when = 'now') => set(when === 'next' || state.stage === 'week' ? { nextLoadout: loadout } : { loadout }),
    /** Nobody can draft before every stock has its prices. */
    enterDraft() {
      if (!world.SLATE.length) return;
      let { picks } = state;
      while (!onTheClock(picks, world)) picks = [...picks, nextPick(picks, state.loadout, world)]; // the seats ahead of the player have picked when it opens
      set({ stage: 'draft', picks, draft: freshDraft() });
      startClock();
    },

    // the draft
    draft(symbol) {
      if (state.stage !== 'draft' || state.draft.running || !onTheClock(state.picks, world) || state.picks.includes(symbol) || !inPlay(symbol)) return;
      put(symbol, { chosen: [...state.chosen, state.picks.length], draft: freshDraft() });
      others(false);
    },
    leaveDraftToTeam: () => { if (!state.draft.running) others(true); },
    toWeek: () => { clearTimeout(timers.week); set((s) => ({ stage: 'week', picks: finishDraft(s.picks, s.loadout, world), draft: freshDraft() })); },

    /** The week's own clock: it starts the day, plays on to the next stop, or starts the whole week over. A week that is played day by day also stands still while the player wants it to. The bell waits for the prices. */
    play() {
      const { phase } = state;
      if (state.stage !== 'week') return;
      if (phase === 'before') {
        if (world.COMING) return;
        set({ phase: 'open' });
        if (calm) jump(); else later('week', WAIT.beforeBell, weekStep);
      } else if (phase === 'open') {
        if (!DAY_BY_DAY) return;
        set({ paused: !state.paused });
        if (!state.paused) later('week', WAIT.quickStep, weekStep);
      } else if (phase === 'after') {
        if (calm && !DAY_BY_DAY) set({ day: SIGNING_DAY, step: 0, phase: 'before' }); else nextDay(WAIT.tuesday);
      } else if (phase === 'over') {
        stopAll();
        set((s) => weekAt(world, STARTS.indexOf(s.startAt) > 1 ? 'monday' : 'loadout', s.nextLoadout || s.loadout));
      }
    },

    // the lineup
    /** Trade two places. Returns the rules' answer, so the screen can say why not. */
    trade(a, b) {
      const { openDay, lineup, planned, roster, studied, now } = snapshot();
      if (openDay === null || state.stage !== 'week') return { ok: false, why: 'locked', symbol: a };
      const answer = tradePlaces({ lineup: lineup(openDay), a, b, studied: roster(openDay).filter((s) => studied(s, openDay)) }), named = planned(openDay);
      if (answer.ok) set((s) => ({ lineups: { ...s.lineups, [openDay]: answer.lineup }, named: { ...s.named, [openDay]: named }, setAt: { ...s.setAt, [openDay]: now }, asSet: { ...s.asSet, [openDay]: null } }));
      return answer;
    },
    undoLineup() {
      const { openDay } = snapshot(), without = (days) => Object.fromEntries(Object.entries(days).filter(([day]) => Number(day) !== openDay));
      set((s) => ({ lineups: without(s.lineups), named: without(s.named), setAt: without(s.setAt), lowered: without(s.lowered), asSet: without(s.asSet) }));
    },
    /** Shadow reads up on a stock tonight; one it knows, or is reading already, it does not start again. */
    study: (symbol) => { if (!world.stockOf(symbol).studied && state.study[symbol] == null) set((s) => ({ study: { ...s.study, [symbol]: s.day + 1 } })); },

    // the plans
    /** From now on. A plan that plays that way already is left alone, so a second press never takes a raised price back. */
    setStyle: (symbol, style) => { if (!isOver() && !argued(symbol) && snapshot().styleFor(symbol) !== style) set((s) => ({ styles: withStyle(s.styles, symbol, style, fromNow()) })); },
    /** All seven at once. Without a style every plan goes back to the way it came. */
    setEveryStyle: (style = null) => {
      if (isOver()) return;
      const from = fromNow(), { roster, styleAt, cameAs } = snapshot(), to = (symbol) => style ?? cameAs(symbol), change = roster(from.day).filter((symbol) => !argued(symbol) && styleAt(symbol) !== to(symbol));
      if (change.length) set((s) => ({ styles: change.reduce((styles, symbol) => withStyle(styles, symbol, to(symbol), from), s.styles) }));
    },
    /** Ask both agents to write a plan for a stock that has none. */
    writePlan(symbol) {
      if (state.writing[symbol] || snapshot().hasPlan(symbol)) return;
      if (calm) written(symbol); else write(symbol, 'coach');
    },
    watch: (symbol) => set((s) => ({ watching: { ...s.watching, [symbol]: !s.watching[symbol] } })),
    carry: (symbol) => set((s) => ({ carried: { ...s.carried, [symbol]: !s.carried[symbol] } })),

    // the free agents
    /** A question for the team. For the two the score asks, both agents look through every free agent first. */
    ask(question) {
      const looking = !calm && (question === 'up' || question === 'safe');
      set({ question, looking });
      if (looking) look();
    },
    /** A signing brings its plan along, as bold as it was. */
    sign(symbol, drop, style) {
      const { roster, drafted, joinDay, now } = snapshot();
      if (state.stage !== 'week') return { ok: false, why: 'not_yet' };
      const answer = signing({
        at: now, team: YOU, add: symbol, drop, used: state.signed ? 1 : 0, sessions: WEEK, inPlay: world.SLATE.map((s) => s.symbol),
        rosters: Object.fromEntries(TEAMS.map((_, seat) => [seat, seat === YOU ? roster(joinDay) : drafted(seat)])),
      });
      if (!answer.ok) return answer;
      const from = WEEK.findIndex((session) => session.date === answer.from);
      set((s) => ({ signed: { symbol, drop, from, at: now }, styles: { ...s.styles, [symbol]: [{ day: from, step: 0, style }] } }));
      return answer;
    },
    passOnSigning: () => set({ passed: true }),

    // the 2:00 PM check
    /** Side with one of the two, or say nothing: after fifteen minutes the one the player named decides. An order given while the week waits counts from the next check. */
    answer(who) {
      if (state.phase !== 'check') return;
      const { day } = state, { checkMs, views } = snapshot().check(day);
      const call = decided(day, { order: 'ask', ...(who === 'away' ? { now: checkMs + CHECK_RULE.answerWithinMs } : { answer: { how: views[who], at: checkMs } }) });
      set((s) => ({ calls: { ...s.calls, [day]: call }, phase: 'open', ...(who === 'away' && { step: CHECK + 1 }) })); // nobody spoke for fifteen minutes, so the week is past them
      if (calm) jump(); else later('week', WAIT.afterCheck, weekStep);
    },
    setOrder: (id, value) => set((s) => ({ orders: { ...s.orders, [id]: value } })),
    /** The player's own words about a call, kept for the next time the two split the same way. */
    keepNote: (key, words) => set((s) => ({ notes: { ...s.notes, [key]: words } })),
  };

  /** The clocks run only while somebody is looking, and pick up where they stopped. */
  function subscribe(listen) {
    listeners.add(listen);
    if (listeners.size === 1) {
      startClock();
      if (state.stage === 'draft' && state.draft.running) later('week', WAIT.otherTeam, draftStep);
      if (state.stage === 'week' && state.phase === 'open' && !state.paused) later('week', WAIT.halfHour, weekStep);
      if (state.looking) look();
      Object.entries(state.writing).forEach(([symbol, by]) => write(symbol, by));
    }
    return () => { listeners.delete(listen); if (!listeners.size) stopAll(); };
  }

  if (startAt === 'check' || startAt === 'wednesday') { set({ step: CHECK, phase: 'open' }); reachCheck(); }
  if (startAt === 'wednesday') set({ calls: { 0: decided(0, { answer: { how: snapshot().check(0).views.coach, at: WEEK[0].checkMs } }) }, day: 2, step: 0, phase: 'before' });

  /** More of the week is known now. Its days and its teams stay what they were. */
  const bring = (next) => { world = next; facts = null; listeners.forEach((listen) => listen()); };

  return { subscribe, snapshot, act, bring };
}
