// src/components/Flagship/model/models.test.js
//
// WHAT THE SCREENS SAY, at every stop of weeks played by dice, for somebody who
// stands anywhere in the game (src/flagship/__fixtures__/weeks.js). Three kinds
// of checks: every text is one a player can read; a number that stands in two
// places is the same number (BUILD_RULES §9); and what a button offers is what
// the rules allow. And nobody says anything that only tomorrow can tell. The
// models are plain functions, so this runs in Node. The weeks are played once,
// and every check goes through all of their stops.

import { beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * The sample's market knows the whole week, and somebody in the middle of it does not. While `clock.now` holds a moment,
 * whatever the screens ask the market about a later one is written down in `clock.early`.
 */
const clock = vi.hoisted(() => {
  const made = { now: null, asked: 0, charts: 0, early: new Set() };
  /** A look at `symbol` at a moment: one that has not come yet is written down. */
  made.look = (name, symbol, day, step) => {
    const { now } = made;
    if (!now) return;
    made.asked += 1;
    if (day > now.day || (day === now.day && step > now.step)) made.early.add(`${name} of ${symbol} on day ${day}, step ${step}, asked for on day ${now.day}, step ${now.step}`);
  };
  return made;
});
/** A chart is read once and then kept, so what it was asked for is looked at before it is. */
vi.mock('../../../flagship/sample/charts.js', async (original) => {
  const { chartAt, watchOn } = await original(), { CLOSE } = await import('../../../flagship/sample/market.js');
  return {
    chartAt: (symbol, closed) => { clock.charts += clock.now ? 1 : 0; clock.look('the chart', symbol, closed - 1, CLOSE); return chartAt(symbol, closed); },
    watchOn: (symbol, day, step) => { clock.look('what is watched', symbol, day, step); return watchOn(symbol, day, step); },
  };
});
vi.mock('../../../flagship/sample/market.js', async (original) => {
  const market = await original(), { look } = clock;
  const upTo = (name, moment) => [name, (...args) => { look(name, args[0], ...moment(...args)); return market[name](...args); }];
  return {
    ...market,
    pathOf: (symbol, day) => new Proxy(market.pathOf(symbol, day), { get: (path, key) => { if (/^\d+$/.test(String(key))) look('the path', symbol, day, Number(key)); return Reflect.get(path, key); } }),
    ...Object.fromEntries([
      upTo('priceAt', (_, day, step) => [day, step]), upTo('barsOf', (_, day, step) => [day, step]), upTo('candlesOf', (_, last) => [last?.day ?? -1, last?.step ?? 0]),
      upTo('closeBefore', (_, day) => [day - 1, market.CLOSE]), upTo('lastDays', (_, day) => [day - 1, market.CLOSE]),
    ]),
  };
});

import { PICKS, seatOf } from '../../../flagship/draft.js';
import { PATTERN_IDS } from '../../../flagship/patterns.js';
import { factsOf } from '../../../flagship/__fixtures__/sample.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { STYLES } from '../../../flagship/rules.js';
import { SLATE } from '../../../flagship/sample/slate.js';
import { dice, anyLoadout, fingerprint, playAtRandom } from '../../../flagship/__fixtures__/weeks.js';
import { START, TABS, tappedNow, uiReducer } from '../uiState';
import { inPoints } from '../words';
import { aboutModel, aboutWhom } from './aboutModel';
import { analysisModel } from './analysisModel';
import { PLOT, bombModel, levelList } from './bombModel';
import { chartModel, levelsModel } from './chartModel';
import { draftModel, starPlan } from './draftModel';
import { draftTalk } from './draftTalkModel';
import { freeLine, freeModel } from './freeModel';
import { cupModel, groupLine, groupModel } from './groupModel';
import { huddleLine } from './huddleLine';
import { huddleModel, momentOf } from './huddleModel';
import { lineupModel } from './lineupModel';
import { coachSheet, directionSheet, firstPage } from './loadoutModel';
import { matchModel } from './matchModel';
import { notesOn } from './notesModel';
import { pageModel } from './pageModel';
import { patternsModel } from './patternModel';
import { endedAs } from './planModel';
import { recordModel } from './recordModel';
import { replayOf } from './replayModel';
import { sevenModel } from './sevenModel';
import { sheetModel } from './sheetModel';
import { stageModel } from './stageModel';
import { teamLog } from './teamLog';

const pick = (list, random) => list[Math.floor(random() * list.length)];
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** A number as the screens write it, back to a number: '−1,204' is -1204, '·' is nothing yet. */
const read = (text) => (text === '\u00b7' ? 0 : Number(text.replace('\u2212', '-').replace(/[+,]/g, '')));
const ui = (...moves) => moves.reduce(uiReducer, START);

// ── Every model of a moment ─────────────────────────────────────────────────

/** A stock to look at: the one they argue about or write a plan for, one of ours, or any. */
const anyStock = (facts, random) => {
  const luck = random(), busy = facts.phase === 'check' ? facts.check(facts.day).symbol : Object.keys(facts.state.writing)[0];
  return busy && luck < 0.5 ? busy : luck < 0.4 ? pick(facts.roster(facts.day), random) : pick(SLATE, random).symbol;
};

/** A stock's own page with its three views, and one of the eight patterns as it plays on the chart's, each of them in turn. */
let turn = 0;
function pageOf(facts, symbol, at) {
  const page = pageModel(facts, symbol, at), bombs = bombModel(facts, page), pattern = PATTERN_IDS[turn++ % PATTERN_IDS.length];
  return {
    page, analysis: analysisModel(facts, page), chart: [chartModel(facts, page, '1D'), chartModel(facts, page, '1W')], levels: levelsModel(facts, page), bombs, list: levelList(bombs),
    patterns: patternsModel(facts, page), replay: replayOf(facts, { symbol, pattern, planDay: page.planDay, start: page.start }),
  };
}

function loadoutScreens(facts, random) {
  const edit = (when) => ({ what: 'coach', when, loadout: anyLoadout(random) }), one = edit('now');
  return { first: firstPage(facts), coach: coachSheet(facts, one), half: coachSheet(facts, { ...one, loadout: { ...one.loadout, habits: one.loadout.habits.slice(1) } }), direction: directionSheet(facts, edit('next')) };
}

function draftScreens(facts, random) {
  const { symbol } = pick(SLATE, random), board = facts.draftBoard().board, row = board.length ? pick(board.slice(0, 14), random) : null;
  const opened = ui(['openRow', row]), paged = ui(['see', symbol]);
  return { draft: draftModel(facts, opened), long: draftModel(facts, START, 40), talk: [START, opened, paged].map((at) => draftTalk(facts, at)), page: pageOf(facts, symbol, paged) };
}

function weekScreens(facts, random) {
  const symbol = anyStock(facts, random), side = facts.sideOf(symbol), tab = pick(TABS, random).id, day = lineupModel(facts, START).canTrade ? facts.openDay ?? facts.day : facts.day;
  const how = side === 'mine' ? pick(['look', 'lift', 'denied'], random) : 'look', at = ui(['go', tab], ['tap', { symbol, side, phase: facts.phase, how }]), asked = ui(['askHuddle', pick(['worry', 'win', 'rival'], random)]), paged = ui(['go', tab], ['see', symbol]);
  const whom = aboutWhom(facts, at, tappedNow(at, facts)), pageWhom = aboutWhom(facts, paged, null), cardWhom = aboutWhom(facts, ui(['go', 'free']), null);
  return {
    stage: ['phone', 'wide'].flatMap((screen) => [true, false].map((large) => stageModel(facts, large, screen))), match: matchModel(facts), lineup: [START, ui(['showDay', facts.day]), at].map((u) => lineupModel(facts, u)),
    free: [START, at].map((u) => freeModel(facts, u)), group: groupModel(facts), cup: cupModel(facts), line: TABS.map((t) => huddleLine(facts, t.id, { free: freeLine(facts, at), group: groupLine(facts) })),
    huddle: [START, asked].map((u) => huddleModel(facts, u, 6)), record: recordModel(facts), seven: sevenModel(facts), notes: notesOn(facts, symbol),
    sheet: side === 'free' ? null : sheetModel(facts, { symbol, side, how }, day), about: [[at, whom], [paged, pageWhom], [ui(['go', 'free']), cardWhom]].map(([u, w]) => w && aboutModel(facts, u, w)), page: pageOf(facts, symbol, paged),
  };
}

const screensOf = (facts, random) => ({ loadout: loadoutScreens, draft: draftScreens, week: weekScreens }[facts.stage])(facts, random);

/** Every text and every number somewhere in a model, with the way to it. And whatever has no value at all. */
function leaves(value, way = '', found = []) {
  if (value === undefined || typeof value === 'string' || typeof value === 'number') found.push([way, value]);
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, v]) => leaves(v, `${way}.${key}`, found));
  return found;
}

/** Every stop of a dozen weeks with everything the screens say there, worked out with the clock on. */
vi.setConfig({ testTimeout: 60_000 }); // thousands of screens: a few seconds, and more on a busy machine
const STOPS = [];
const seenAt = (facts, random) => { clock.now = { day: facts.day, step: facts.started ? facts.step : -1 }; try { return screensOf(factsOf(facts.state), random); } finally { clock.now = null; } };
beforeAll(() => {
  vi.useFakeTimers();
  for (let seed = 101; seed <= 112; seed += 1) {
    const random = dice(seed), game = createSampleGame(), leave = game.subscribe(() => {});
    playAtRandom({ game, random, wait: (ms) => vi.advanceTimersByTime(ms), look: (facts, when) => { STOPS.push({ facts, screens: seenAt(facts, random), at: `week ${seed}, ${when}, day ${facts.day} step ${facts.step}` }); } });
    leave();
  }
  vi.useRealTimers();
}, 60_000);
const inThe = (stage, check) => { const stops = STOPS.filter((s) => s.facts.stage === stage); expect(stops.length).toBeGreaterThan(100); stops.forEach(({ facts, screens, at }) => check(facts, screens, at)); };

describe('every text on every screen', () => {
  /** Words that only a mistake puts on a screen, a minus sign that is a hyphen, and spaces or stops that do not belong. */
  const WRONG = /undefined|NaN|\bnull\b|Infinity|\[object|\btrue\b|\bfalse\b|(?:^|[\s(])-\d|\u2014| {2}|^\s|\s$|\s[.,?!]|(?<!\.)\.\.(?!\.)|,[.,]|\.,|\$-|\+\+/;
  /** Shapes, colors, keys and ids are not read by anybody. */
  const SHAPE = /^M[\d.]|^polygon\(|\.(?:id|key|kind|tint|ink|is|date)$/;

  it('can be read, every number is one, and nothing is missing', () => {
    const wrong = new Set();
    let read = 0;
    for (const { screens, at } of STOPS) {
      for (const [way, value] of leaves(screens)) {
        read += 1;
        if (value === undefined || (typeof value === 'number' ? !Number.isFinite(value) : !SHAPE.test(value) && !SHAPE.test(way) && WRONG.test(value))) wrong.add(`${at}${way}: ${value}`);
      }
    }
    expect([...wrong].slice(0, 20)).toEqual([]);
    expect(read).toBeGreaterThan(100_000);
  });
});

describe('what nobody can know yet', () => {
  it('no screen asks the market about a moment that has not come', () => {
    expect([...clock.early].slice(0, 20)).toEqual([]);
    expect(clock.asked).toBeGreaterThan(100_000);
    expect(clock.charts).toBeGreaterThan(10_000);
  });
});

/**
 * What the screens said on January 1, 2027: the mockup's words, screen by screen, and what three reviews then mended. A word, a
 * number or an order that changes anywhere in the twelve weeks changes the fingerprint of its model, which says where to
 * look. Changed on purpose? Then `npx vitest run src/components/Flagship/model -u` writes the new ones down.
 */
describe('the dozen weeks', () => {
  it('read the way they read on January 1, 2027', () => {
    const said = {};
    for (const { facts, screens } of STOPS) {
      const { page, ...rest } = screens, parts = { ...rest, ...(page && Object.fromEntries(Object.entries(page).map(([part, shown]) => [`page ${part}`, shown]))) };
      Object.entries(parts).forEach(([model, shown]) => { (said[`${facts.stage}: ${model}`] ??= []).push(fingerprint(shown)); });
    }
    expect(Object.fromEntries(Object.entries(said).map(([model, all]) => [model, `${all.length} looks, ${fingerprint(all)}`]))).toMatchInlineSnapshot(`
      {
        "draft: draft": "246 looks, ebdb7087",
        "draft: long": "246 looks, 79315737",
        "draft: page analysis": "246 looks, df8b82df",
        "draft: page bombs": "246 looks, b6235f49",
        "draft: page chart": "246 looks, 2fb49b02",
        "draft: page levels": "246 looks, 52362fa2",
        "draft: page list": "246 looks, 93fdea6f",
        "draft: page page": "246 looks, 0a400241",
        "draft: page patterns": "246 looks, a9b3ed46",
        "draft: page replay": "246 looks, e2813b8e",
        "draft: talk": "246 looks, 54fad61d",
        "loadout: coach": "12 looks, bb856d3a",
        "loadout: direction": "12 looks, d6456dfb",
        "loadout: first": "12 looks, 9e6b486d",
        "loadout: half": "12 looks, b052b64f",
        "week: about": "694 looks, d267690a",
        "week: cup": "694 looks, 95531c08",
        "week: free": "694 looks, 562f73e3",
        "week: group": "694 looks, e594e6fa",
        "week: huddle": "694 looks, bc4564c8",
        "week: line": "694 looks, 3579841b",
        "week: lineup": "694 looks, 984168c0",
        "week: match": "694 looks, 818ccb50",
        "week: notes": "694 looks, 4f2ffa73",
        "week: page analysis": "694 looks, 44e21f06",
        "week: page bombs": "694 looks, f795d897",
        "week: page chart": "694 looks, 8e6f1490",
        "week: page levels": "694 looks, 56af380e",
        "week: page list": "694 looks, b7ac60e2",
        "week: page page": "694 looks, f24010d7",
        "week: page patterns": "694 looks, 0d013147",
        "week: page replay": "694 looks, 788cde86",
        "week: record": "694 looks, 21368865",
        "week: seven": "694 looks, 864baf58",
        "week: sheet": "694 looks, 6ce84f26",
        "week: stage": "694 looks, c2900177",
      }
    `);
  });
});

describe('a number that stands in two places is the same number', () => {
  it('in the week: the score, the seven, the days, the record and the log', () => {
    inThe('week', (facts, screens, at) => {
      const { stage, match, lineup, group, record, seven, page } = screens, { mine, theirs } = stage[0], today = facts.started;
      for (const s of stage) expect([s.mine, s.theirs], at).toEqual([mine, theirs]);
      expect(sum(match.days.map((d) => read(d.mine))), at).toBe(read(mine));
      expect(sum(match.days.map((d) => read(d.theirs))), at).toBe(read(theirs));
      if (today) {
        expect(sum(match.rows.map((r) => r.mine.points)), at).toBe(read(match.days[facts.day].mine));
        expect(sum(match.rows.map((r) => r.theirs.points)), at).toBe(read(match.days[facts.day].theirs));
        lineup[0].cards.forEach((card, k) => expect(read(card.note.split(/[ ,]/)[0]), `${at} ${card.symbol}`).toBe(match.rows[k].mine.points));
      }
      const own = group.matches.find((m) => m.mine);
      expect([own.own, own.theirs], at).toEqual([mine, theirs]);

      // the record's four parts are the whole score, and its three endings the plans that are done
      expect(sum(record.parts.map((p) => read(p.points))), at).toBe(read(mine));
      if (facts.over) expect(sum(record.plans.map((p) => read(p.points))), at).toBe(read(mine));
      if (facts.over) expect(sum(record.plans.map((p) => p.count)), at).toBe(35);

      // the seven plans together are the seven rows
      if (facts.phase !== 'after') {
        const worth = (row, end) => (row.done ? row.made : row.plan[end] ?? row.made);
        expect(read(seven.totals[0].points), at).toBe(sum(seven.rows.map((r) => worth(r, 'works'))));
        expect(read(seven.totals[seven.totals.length - 1].points), at).toBe(sum(seven.rows.map((r) => worth(r, 'fails'))));
      }
      // what the log says a plan made is what the day says it made
      for (const { key, text } of teamLog(facts, 99)) {
        const ended = text.match(/^(\w+) (?:reached its price: banked|fell to its exit:) (\S+)$/), d = Number(key.split(':')[0]);
        if (ended) expect(read(ended[2]), `${at} ${text}`).toBe(facts.stockDay(ended[1], d, d === facts.day ? facts.step : facts.closeStep, facts.lineup(d).indexOf(ended[1])).points);
      }
      // a stock's page says what its row says
      const { page: p, analysis, bombs } = page, row = match.rows.map((r) => r.mine).find((f) => f.symbol === p.symbol);
      if (today && row && p.place >= 0) {
        expect(p.status.facts.some((f) => f.text === inPoints(row.points)) || !!p.tie, `${at} ${p.symbol} ${JSON.stringify(p.status)}`).toBe(true);
        if (p.live && analysis.plan.now) expect(read(analysis.plan.now.text.split(' ')[0]), at).toBe(row.points);
        expect(bombs.bead.ended, at).toBe(endedAs(row));
      }
    });
  });

  it('on a stock\'s page: the plan, the player\'s say, the chart and the bombs', () => {
    for (const { facts, screens: { page }, at } of STOPS) {
      if (!page) continue;
      const { page: p, analysis, levels, chart, bombs } = page, where = `${at} ${p.symbol} (${p.side})`;
      if (!p.plan) { expect([analysis.plan, analysis.say, levels.levels, chart[0].marks], where).toEqual([null, null, null, null]); continue; }
      const { bank, out, start } = p.plan.prices, [day] = chart;
      // while the two argue about a plan that got there, the list says "your call" where the page says that it can no longer fail
      expect(analysis.plan).toMatchObject({ start: p.plan.start, out: p.plan.out, ends: { lose: { points: p.plan.lose === 'your call' ? '\u2013' : p.plan.lose } } });
      expect(day.marks.plan, where).toMatchObject({ stop: out, target: bank, close: start });
      expect(levels.levels.out, where).toBe(p.plan.out);
      expect(levels.levels.bank, where).toBe(p.plan.bank ?? 'The close');
      expect(out, where).toBeLessThan(start);
      if (bank !== null) expect(bank, where).toBeGreaterThan(start);
      const on = analysis.say?.cards.find((c) => c.on);
      if (on && !p.live) expect([on.win, on.lose], where).toEqual([p.plan.win, p.plan.lose]);
      if (bombs.plan?.bank && p.planDay === facts.day) expect(bombs.plan.bank.text, where).toBe(!p.plan.done ? `Plan banks ${p.plan.win}${p.plan.lose === 'your call' ? ', your call' : ''}` : p.plan.off.win ? 'Bank price' : `Plan banked ${p.plan.win}`);
      // the picture stands where the numbers say: out at the left end, the start between, the bank at the right
      expect(p.plan.zero, where).toBeGreaterThan(0);
      expect(p.plan.zero, where).toBeLessThan(100);
      for (const level of bombs.levels) { expect(level.y, where).toBeGreaterThanOrEqual(0); expect(level.y, where).toBeLessThanOrEqual(100); }
      expect(bombs.levels.map((l) => l.y)).toEqual(bombs.levels.map((l) => l.y).sort((a, b) => a - b));
      if (bombs.bead) expect(bombs.bead.spot * PLOT, where).toBeGreaterThanOrEqual(0);
    }
  });

  it('in the draft: who is on the clock, who takes what, and whose seven they are', () => {
    inThe('draft', (facts, { draft, long, talk }, at) => {
      const { picks, chosen, draft: now } = facts.state, ours = picks.filter((_, k) => seatOf(k) === facts.seats.you);
      expect(draft.slots.map((s) => s.symbol).filter(Boolean), at).toEqual(ours);
      expect(draft.team.map((t) => t.symbol), at).toEqual(ours);
      expect(draft.team.filter((t) => t.byYou), at).toHaveLength(chosen.length);
      expect(draft.slots.filter((s) => s.now), at).toHaveLength(!draft.full && seatOf(picks.length) === facts.seats.you ? 1 : 0);
      if (draft.full) { expect(draft.head.title, at).toBe('Your seven are in'); expect(picks).toHaveLength(PICKS); return; }
      expect(long.rows.map((r) => r.symbol).some((s) => picks.includes(s)), at).toBe(false);
      for (const who of ['shadow', 'coach']) {
        const { symbol, plan } = draft.wants[who];
        expect(symbol, at).toBe(facts.draftBoard()[who][0]);
        expect([plan.win, plan.lose], at).toEqual([starPlan(facts, symbol).win, starPlan(facts, symbol).lose]);
        expect(facts.hasPlan(symbol), at).toBe(true); // an agent has written the plan of what it asks for
      }
      if (now.talk?.said === 'who') expect([draft.wants.shadow, draft.wants.coach].filter((w) => w.state === 'takes').map((w) => w.symbol), at).toContain(now.talk.symbol);
      expect(draft.mine, at).toBe(talk[0].scene.turn === true);
    });
  });
});

describe('a button offers only what the rules allow', () => {
  it('on the free agents, a stock\'s page and the lineup', () => {
    const offered = new Set();
    inThe('week', (facts, screens, at) => {
      const { free, page: { page }, huddle: [huddle], lineup, sheet } = screens;
      for (const { card, room } of free) {
        offered.add(`card ${card.can}`);
        if (card.can === 'sign') { expect([facts.canSign, facts.sideOf(card.symbol), facts.roster(facts.joinDay).includes(room.drop)], at).toEqual([true, 'free', true]); expect(facts.waits(card.symbol, room.drop), at).toBeNull(); }
        if (card.can === 'write') expect(facts.hasPlan(card.symbol), at).toBe(false);
        if (card.can === 'signed') expect(facts.signed.symbol, at).toBe(card.symbol);
      }
      for (const { id, text } of page.actions) {
        offered.add(`page ${id}`);
        if (id === 'sign') expect(facts.canSign && page.free, `${at} ${text}`).toBe(true);
        if (id === 'move') expect([facts.openDay === null, facts.roster(facts.openDay).includes(page.symbol)], at).toEqual([false, true]);
        if (id === 'shadow' || id === 'coach') expect(facts.phase, at).toBe('check');
      }
      offered.add(`moment ${huddle.moment}`);
      expect(huddle.moment, at).toBe(momentOf(facts));
      if (huddle.moment === 'tie') expect(huddle.scene.symbol, at).toBe(facts.check(facts.day).symbol);
      if (huddle.sign?.symbol) expect([facts.canSign, facts.hasPlan(huddle.sign.symbol), facts.waits(huddle.sign.symbol, huddle.sign.drop)], at).toEqual([true, true, null]);
      expect(lineup[0].canTrade, at).toBe(!facts.started);
      if (sheet?.plan && facts.over) expect(sheet.plan.canChange, at).toBe(false);
    });
    // the dice have been everywhere that counts
    expect([...offered].sort()).toEqual([
      'card see', 'card sign', 'card signed', 'card wait', 'card watch', 'card write',
      'moment after', 'moment before', 'moment called', 'moment over', 'moment quiet', 'moment sign', 'moment study', 'moment tie',
      'page coach', 'page move', 'page off', 'page shadow', 'page sign', 'page watch', 'page write',
    ]);
  });
});

describe('a plan that has ended', () => {
  it('stays as bold as it was on the sheet, whatever the player asks for tomorrow', () => {
    let changed = 0;
    for (const { facts, at } of STOPS.filter((s) => s.facts.started && s.facts.phase !== 'after')) {
      facts.lineup(facts.day).forEach((symbol, place) => {
        const now = facts.stockDay(symbol, facts.day, facts.step, place), picked = facts.styleAt(symbol);
        if (!now.end) return;
        const { plan } = sheetModel(facts, { symbol, side: 'mine', how: 'look' }, facts.day);
        expect([plan.label, plan.picked], `${at} ${symbol}`).toEqual([STYLES[now.style].label, picked]);
        if (picked !== now.style) changed += 1;
      });
    }
    expect(changed).toBeGreaterThan(5);
  });
});

describe('the top of the screen', () => {
  const at = (lead) => { const [x] = stageModel({ week: { mine: lead, theirs: 0 }, lead, chance: 50, over: false, rival: { manager: 'Maya' }, phase: 'before', day: 0, now: 0, dateOf: () => '2027-02-01' }, true).seamShape.match(/[\d.]+/); return Number(x); };
  it('leans toward whoever is behind', () => {
    expect(at(100)).toBeGreaterThan(at(0));
    expect(at(-100)).toBeLessThan(at(0));
    expect(at(5000)).toBe(at(200)); // and never pushes a side off the screen
  });
  it('says who won, or that nobody did', () => {
    const over = (lead) => stageModel({ week: { mine: 500 + lead, theirs: 500 }, lead, chance: lead >= 0 ? 100 : 0, over: true, rival: { manager: 'Maya' }, phase: 'over', day: 4, now: 0, dateOf: () => '2027-02-05' }, true);
    expect([over(3).result, over(-3).result, over(0).result]).toEqual(['You won', 'Maya won', 'A tie']);
    expect([over(0).share, over(0).theirShare]).toEqual([50, 'A tie']);
  });
});
