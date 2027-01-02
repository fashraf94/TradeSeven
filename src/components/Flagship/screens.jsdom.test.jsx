// @vitest-environment jsdom
//
// src/components/Flagship/screens.jsdom.test.jsx
//
// WHAT A SCREEN SAYS WITHOUT WORDS, AND WHAT IT DOES BY ITSELF. First the small
// drawings, each drawn alone from numbers written by hand: a fuse, a plan's
// line, the team around a stock. Then the marks on the real screens, what
// follows the size of the window, what scrolls or takes the keyboard without
// being asked, and what stays still for somebody who wants less motion. The
// words are in FlagshipGame.jsdom.test.jsx, the presses in
// presses.jsdom.test.jsx.

import React, { act, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DOCKED, PHONE, ROOMY, SCREENS, all, breakChart, buttons, caught, dialog, draw, has, isOn, key, lastChart, lastFigure, loaded, onScreen, press, render, reopen, said, scrolls, show, showAs, sound, text, until, wait } from './__fixtures__/onScreen.js';
import { DRAFT } from '../../flagship/rules.js';
import { factsOf } from '../../flagship/__fixtures__/sample.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';
import FlagshipPreview from './FlagshipPreview';
import { Change } from './StockPage';
import { bombModel } from './model/bombModel';
import { chartModel } from './model/chartModel';
import { tieModel } from './model/checkModel';
import { underFuse } from './model/faceModel';
import { groupModel } from './model/groupModel';
import { matchModel } from './model/matchModel';
import { pageModel } from './model/pageModel';
import { stageModel } from './model/stageModel';
import { C, ONE_LINE, ROOM, fits, symbolFits, tint } from './gameStyle';
import Wants from './draft/Wants';
import { Picks } from './FreeTab';
import LoadoutPage from './LoadoutPage';
import LineupTab from './LineupTab';
import PlansPart from './huddle/PlansPart';
import Scene from './huddle/Scene';
import { Checks } from './page/AnalysisView';
import ChartView from './page/ChartView';
import { DirectionMark, Picked } from './parts/Direction';
import { Figure } from './parts/Figure';
import Fuse from './parts/Fuse';
import { Likes, PlanEnds } from './parts/ListParts';
import PickClock from './parts/PickClock';
import { Boldness, EmptyPlan, PlanBar, PlanCard, PlanInPlay, PlanLine } from './parts/PlanParts';
import { useDialog, useKeepPlace } from './parts/useDialog';
import Voice from './parts/Voice';
import { START } from './uiState';
import WideLoadout from './wide/Loadout';
import { marketTime, money, percent } from './words';

onScreen();

/** Every element of a part, whoever can hear it. */
const inside = (el, selector = '*') => [...el.querySelectorAll(selector)];
/** Who is drawn and how large, in the order of the screen: 'shadow 158'. */
const figures = (selector = '[data-figure]') => inside(document.body, selector).map(({ dataset }) => `${dataset.figure} ${dataset.size}`);
const bombs = (el) => inside(el, 'svg').map((svg) => [svg.style.left, svg.style.color === C.gold]);

describe('a stock\'s day as a fuse', () => {
  const look = (face) => {
    const fuse = draw(Fuse, { face: { state: 'open', mine: true, x: 0, hits: 0, grew: 0, aims: null, ...face } }), parts = [...fuse.children], { left, width, background } = parts[1].style;
    return {
      turned: fuse.style.transform, burns: [left, width, background], spark: parts.find((el) => el.style.background.startsWith('radial')).style.left, bombs: bombs(fuse), burst: parts.some((el) => el.style.animation.includes('fg-burst')),
      marks: parts.filter((el) => el.style.width === '2.5px').map((el) => [el.style.left, { [C.out]: 'out', [C.bank]: 'bank' }[el.style.background] ?? 'start']),
    };
  };

  it('burns from its start toward the bombs, and lights the ones it reached', () => {
    expect(look({ x: 1.6, hits: 2 })).toEqual({ turned: '', burns: ['50%', '32%', C.teal], spark: '82%', bombs: [['70%', true], ['80%', true], ['90%', false]], burst: false, marks: [['50%', 'start']] });
  });

  it('burns back in red when the stock falls', () => {
    expect(look({ x: -1.25 })).toMatchObject({ burns: ['25%', '25%', C.down], spark: '25%', bombs: [['70%', false], ['80%', false], ['90%', false]] });
  });

  it('runs the other way for the rival, in their color', () => {
    expect(look({ x: 0.5, mine: false })).toMatchObject({ turned: 'scaleX(-1)', burns: ['50%', '10%', C.rival] });
  });

  it('shows where the player\'s own plan banks and where it gets out, and no bank when it runs to the close', () => {
    expect(look({ aims: { out: 0.5, bank: 1.5 } }).marks).toEqual([['50%', 'start'], ['40%', 'out'], ['80%', 'bank']]);
    expect(look({ aims: { out: 1, bank: null } }).marks).toEqual([['50%', 'start'], ['30%', 'out']]);
  });

  it('waits at its start while there is no price yet, and bursts only as a bomb goes off', () => {
    expect(look({ state: 'waiting', x: 1.2, hits: 1 })).toMatchObject({ burns: ['50%', '0%', tint('ink-3', 60)], spark: '50%', bombs: [['70%', false], ['80%', false], ['90%', false]] });
    expect(look({ x: 1, hits: 1, grew: 15 }).burst).toBe(true);
  });
});

describe('a plan drawn small', () => {
  const plan = { lose: '\u221220', win: '+45', off: { lose: false, win: false }, zero: 40, bead: null, rising: true, bold: 1, label: 'Balanced', out: '$95.00', bank: '$110.00', bombs: [{ left: 62, lit: true }, { left: 81, lit: false }] };

  it('has as many bars lit as it is bold', () => {
    expect([0, 1, 2].map((level) => [...draw(Boldness, { level }).children].map((bar) => bar.style.background === C.ink))).toEqual([[true, false, false], [true, true, false], [true, true, true]]);
  });

  it('costs at the left and pays at the right of its line, with the stock on the way between them', () => {
    const line = (more) => { const [lose, way, win] = draw(PlanLine, { plan: { ...plan, ...more } }).children; return [[lose.textContent, lose.style.color], [...way.children].map((el) => [el.style.left, el.style.background]), [win.textContent, win.style.color]]; };
    expect(line()).toEqual([['\u221220', C.out], [['40%', C.ink]], ['+45', C.bank]]);
    expect(line({ bead: 70 })[1]).toEqual([['40%', C.ink], ['70%', C.teal]]);
    expect(line({ bead: 15, rising: false })[1]).toEqual([['40%', C.ink], ['15%', C.out]]);
  });

  it('dims the end it did not get to, once it is over', () => {
    const ends = (part, off) => { const el = draw(part, { plan: { ...plan, off } }); return ['\u221220', '+45'].map((points) => inside(el, 'span').find((s) => s.textContent === points).style.color); };
    for (const part of [PlanLine, PlanCard]) {
      expect(ends(part, { lose: false, win: false })).toEqual([C.out, C.bank]);
      expect(ends(part, { lose: true, win: false })).toEqual([C.ink3, C.bank]);
      expect(ends(part, { lose: false, win: true })).toEqual([C.out, C.ink3]);
      expect(ends(part, { lose: true, win: true })).toEqual([C.ink3, C.ink3]);
    }
  });

  it('fills its bar from the start to where the stock is, with a bomb at the end only when it banks there', () => {
    const bar = (more) => { const el = draw(PlanBar, { plan: { ...plan, ...more } }), fill = [...el.children].find((part) => part.style.opacity === '0.85'); return { fill: fill && [fill.style.left, fill.style.width, fill.style.background], bombs: bombs(el) }; };
    expect(bar()).toEqual({ fill: undefined, bombs: [['62%', true], ['81%', false], ['100%', true]] });
    expect(bar({ bead: 70 }).fill).toEqual(['40%', '30%', C.teal]);
    expect(bar({ bead: 15, rising: false }).fill).toEqual(['15%', '25%', C.out]);
    expect(bar({ bank: null }).bombs).toEqual([['62%', true], ['81%', false]]);
  });

  it('names its two prices on a card, and only the one when it runs to the close', () => {
    expect(said(draw(PlanCard, { plan }))).toBe('\u221220 +45 Out at $95.00 Bank at $110.00');
    expect(said(draw(PlanCard, { plan: { ...plan, bank: null, win: 'To the close' } }))).toBe('\u221220 To the close Out at $95.00');
  });

  it('can be changed where it is tapped only while there is something to change', () => {
    const onStyle = vi.fn();
    expect(said(draw(PlanInPlay, { plan: { ...plan, when: 'Plan for Tuesday', canChange: false, picked: 'bold', from: 'From the next bell.' }, onStyle }))).toBe('Plan for Tuesday \u221220 +45');
    expect(buttons()).toEqual([]);
    draw(PlanInPlay, { plan: { ...plan, when: null, canChange: true, picked: 'bold', from: 'From the next bell.' }, onStyle });
    expect([isOn('Safe'), isOn('Bold')]).toEqual([false, true]);
    expect(text()).toContain('From the next bell.');
    buttons('Safe')[0].click();
    expect(onStyle).toHaveBeenCalledWith('safe');
  });

  it('is an empty line while nobody has written it, with a light in it while somebody does', () => {
    expect([false, true].map((working) => draw(EmptyPlan, { working }).children.length)).toEqual([0, 1]);
  });

  it('asks for a plan in a list where there is none', () => {
    expect(said(draw(PlanEnds, { plan }))).toBe('\u221220 +45');
    expect(said(draw(PlanEnds, { plan: null }))).toBe('+ Plan');
  });
});

describe('the small marks', () => {
  it('the pick\'s clock is full at 45 seconds and empty at none', () => {
    const ring = (seconds) => { const clock = draw(PickClock, { seconds }), [, left] = inside(clock, 'circle'); return [clock.getAttribute('role'), said(clock), 1 - left.getAttribute('stroke-dashoffset') / left.getAttribute('stroke-dasharray')]; };
    expect(DRAFT.pickMs).toBe(45_000);
    for (const [seconds, full] of [[45, 1], [9, 0.2], [0, 0]]) expect(ring(seconds)).toEqual(['timer', `${seconds} seconds left`, expect.closeTo(full, 6)]);
  });

  it('a teal dot is Shadow\'s and a gold one the coach\'s', () => {
    const lit = (likes) => { render(<div><Likes {...likes} /></div>); return inside(document.body, 'span > span').map((dot) => dot.style.background); }, off = tint('white', 13);
    expect(lit({ shadow: true, coach: false })).toEqual([C.shadow, off]);
    expect(lit({ shadow: false, coach: true })).toEqual([off, C.coach]);
  });

  it('a direction has its own picture, and says what it means where nothing else does', () => {
    expect(['power', 'shop', 'steady', 'one of a later week'].map((id) => [...draw(DirectionMark, { id }).classList].find((name) => name.startsWith('lucide-')))).toEqual(['lucide-zap', 'lucide-shopping-bag', 'lucide-shield', 'lucide-compass']);
    expect(draw(DirectionMark, { id: 'power' }).getAttribute('aria-hidden')).toBe('true');
    const mark = draw(DirectionMark, { id: 'power', label: 'Fits your direction' });
    expect([mark.getAttribute('role'), mark.getAttribute('aria-hidden'), said(mark)]).toEqual(['img', null, 'Fits your direction']);
    expect([true, false].map((on) => inside(draw(Picked, { on }), 'svg').length)).toEqual([1, 0]);
  });

  it('a voice shows whose it is, its verdict, and what it was worth', () => {
    const voice = (o) => { const el = draw(Voice, { title: 'Why now', words: 'It held.', coach: 'contrarian', ...o }); return [inside(el, '[data-figure]').map((f) => f.dataset.figure).join() || said(el.firstElementChild), said(el)]; };
    expect(voice({ who: 'shadow' })).toEqual(['shadow', 'Why now \u201c It held. \u201d']);
    expect(voice({ who: 'coach', verdict: 'Keep it' })).toEqual(['contrarian', 'Why now Keep it \u201c It held. \u201d']);
    expect(voice({ who: 'you', side: 'Monday', worth: '+30', worthInk: C.up })).toEqual(['You', 'Why now Monday +30 \u201c It held. \u201d']);
    expect(inside(document.body, 'span').find((el) => el.textContent === '+30').style.color).toBe(C.up);
  });
});

describe('an agent\'s figure', () => {
  const asked = (props) => { draw(Figure, { size: 40, ...props }); const { archetype, allegiance, rate, reducedMotion } = lastFigure(); return [archetype, allegiance, rate, reducedMotion]; };

  it('wears its side\'s colors, and moves only where it is large and nobody minds', () => {
    expect(asked({})).toEqual([undefined, 'player', 'still', false]);
    expect(asked({ coach: 'degen', owner: 'rival', alive: true })).toEqual(['degen', 'opponent', 'half', false]);
    expect(asked({ coach: 'degen', alive: true, calm: true })).toEqual(['degen', 'player', 'still', true]);
    const [, others] = asked({ owner: 'other' });
    expect([undefined, 'player', 'opponent']).not.toContain(others);
  });

  it('stays out of sight until it has drawn itself', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    const figure = draw(Figure, { size: 40 });
    expect(figure.style.visibility).toBe('hidden');
    act(() => lastFigure().onStatus());
    expect(figure.style.visibility).toBe('');
  });
});

describe('the team around one stock', () => {
  const scene = { symbol: 'GEV', move: { text: '+2.0%', way: 1 }, fill: 0.25, tint: 'teal', side: null, byYou: false, calls: false };
  const look = (more, props) => {
    const el = draw(Scene, { scene: { ...scene, ...more }, coach: 'contrarian', ...props }), you = el.lastElementChild, lines = inside(el, 'svg[viewBox="0 0 42 12"]'), ring = inside(el, 'circle')[1];
    return {
      you: [you.style.left, you.style.opacity, you.style.animation.includes('fg-call')], lines: lines.map((line) => [Number(line.style.opacity), line.firstElementChild.getAttribute('stroke-width')]),
      full: ring ? 1 - parseFloat(ring.style.strokeDashoffset) / ring.getAttribute('stroke-dasharray') : 0, move: inside(el, 'span').find((s) => s.textContent === (more?.move ?? scene.move).text)?.style.color,
    };
  };

  it('has the player in the middle, and both sides open', () => {
    expect(look()).toEqual({ you: ['50%', '1', false], lines: [[0.7, '2.4'], [0.7, '2.4']], full: expect.closeTo(0.25, 6), move: C.up });
  });

  it('calls for the player while the two are split', () => {
    expect(look({ calls: true })).toMatchObject({ you: ['50%', '1', true], lines: [[1, '2.4'], [1, '2.4']] });
  });

  it('moves the player to the one they sided with, and lights that side\'s line alone', () => {
    expect(look({ side: 'shadow', byYou: true })).toMatchObject({ you: ['30%', '1', false], lines: [[1, '4'], [0.22, '2.4']] });
    expect(look({ side: 'coach', byYou: true })).toMatchObject({ you: ['70%', '1', false], lines: [[0.22, '2.4'], [1, '4']] });
  });

  it('leaves the player faint in the middle when somebody else decided, or when nothing here waits for them', () => {
    expect(look({ side: 'both' })).toMatchObject({ you: ['50%', '0.35', false], lines: [[1, '4'], [1, '4']] });
    expect(look({ away: true }).you).toEqual(['50%', '0.35', false]);
    expect(look({ turn: true }).you).toEqual(['50%', '1', true]); // their own pick
  });

  it('colors the move by its way, and its ring is empty for a stock that is down', () => {
    expect(look({ move: { text: '\u22121.0%', way: -1 }, fill: 0 })).toMatchObject({ full: 0, move: C.down });
    expect(look({ move: { text: '0.0%', way: 0 } }).move).toBe(C.ink2);
  });

  it('opens the stock\'s page, counts the seconds of a pick, or only shows', () => {
    const onSee = vi.fn();
    look({}, { onSee });
    buttons('See the plan for GEV, +2.0%')[0].click();
    expect(onSee).toHaveBeenCalledTimes(1);
    look({ seconds: 12 });
    expect([buttons().length, said(all('[role="timer"]')[0])]).toEqual([0, expect.stringMatching(/^12 seconds left/)]);
    look();
    expect([buttons().length, all('[role="timer"]').length]).toEqual([0, 0]);
  });

  it('says what a tap does for a stock that has no plan to show', () => {
    look({ see: 'Look closer at' }, { onSee: vi.fn() });
    expect(buttons().map(said)).toEqual(['Look closer at GEV, +2.0%']);
  });
});

describe('what each agent wants in the draft', () => {
  const plan = { lose: '\u221220', win: '+60', off: { lose: false, win: false }, zero: 30, bead: null, rising: true };
  const want = (who, symbol, state, more) => ({ who, symbol, name: `The ${symbol} company`, line: `${who} on ${symbol}`, more: '', plan, state, text: `${state} ${symbol}`, ...more });
  const on = { draft: vi.fn(), see: vi.fn() };
  const look = (shadow, coach, props) => {
    const el = draw(Wants, { wants: { shadow, coach, agree: shadow.symbol === coach.symbol }, coach: 'contrarian', on, ...props });
    return inside(el, 'section').map((card) => { const take = inside(card, 'button').pop(); return [card.getAttribute('aria-label'), card.style.opacity, inside(card, '[data-figure]').map(({ dataset }) => `${dataset.figure} ${dataset.mood}`).join(', '), take.disabled, take.style.background]; });
  };
  const gray = tint('white', 7);

  it('is the player\'s to take while it is their pick', () => {
    expect(look(want('shadow', 'GEV', 'yours'), want('coach', 'MU', 'yours'))).toEqual([['Shadow wants GEV', '1', 'shadow idle', false, C.shadow], ['Coach wants MU', '1', 'contrarian idle', false, C.coach]]);
    buttons('yours MU')[0].click();
    expect(on.draft).toHaveBeenLastCalledWith('MU');
    buttons('See the plan for GEV')[0].click();
    expect(on.see).toHaveBeenLastCalledWith('GEV');
  });

  it('lights the one that takes its stock and fades the one that waits', () => {
    expect(look(want('shadow', 'GEV', 'takes'), want('coach', 'MU', 'waits'))).toEqual([['Shadow wants GEV', '1', 'shadow confident', true, C.shadow], ['Coach wants MU', '0.42', 'contrarian waiting', true, gray]]);
    expect(look(want('shadow', 'GEV', 'wants'), want('coach', 'MU', 'quiet')).map(([, opacity, , off, ground]) => [opacity, off, ground])).toEqual([['1', true, gray], ['0.62', true, gray]]);
  });

  it('is one card with both on it when they agree, and each says why', () => {
    const both = [want('shadow', 'GEV', 'yours'), want('coach', 'GEV', 'yours')];
    expect(look(...both)).toEqual([['Both want GEV', '1', 'contrarian idle, shadow idle', false, C.shadow]]);
    expect(text()).toMatch(/Shadow shadow on GEV Coach coach on GEV/);
  });

  it('leaves the figures out where they stand over it already', () => {
    expect(look(want('shadow', 'GEV', 'yours'), want('coach', 'MU', 'yours'), { docked: true }).map(([, , who]) => who)).toEqual(['', '']);
    expect(look(want('shadow', 'GEV', 'yours'), want('coach', 'GEV', 'yours'), { docked: true }).map(([, , who]) => who)).toEqual(['']);
  });
});

describe('the marks of the week', () => {
  const later = (width) => { const game = show(width, { startAt: 'monday', calm: true }); press(/9:10 AM/); if (width === PHONE) press(/^Huddle\. /); press(/^Side with Coach/); return game; };
  /** The same week with something in it changed, for what the sample never comes to and a live week will. Gives back what the screens are told. */
  function changed(width, startAt, change) {
    const game = createSampleGame({ startAt });
    let of = null, told = null;
    const snapshot = () => { const facts = game.snapshot(); if (facts !== of) { of = facts; told = { ...facts, ...change(facts) }; } return told; };
    window.innerWidth = width;
    render(<FlagshipGame game={{ ...game, snapshot }} />);
    return snapshot;
  }

  it.each(SCREENS)('the chance fills its bar from the player\'s side, and today\'s column is lit, on %s', (_, width) => {
    const facts = show(width, { startAt: 'wednesday' }).snapshot(), bar = inside(document.body, 'span').find((el) => el.style.background === C.theirsBar), days = inside(document.querySelector('thead'), 'th').slice(1);
    expect(facts.chance).not.toBe(50);
    expect([bar.firstElementChild.style.width, bar.firstElementChild.style.background]).toEqual([`${stageModel(facts, true).share}%`, C.teal]);
    expect(days.filter((th) => th.style.color === C.ink).map((th) => th.textContent)).toEqual(['Wed']);
    inside(document.body, 'tbody tr').forEach((row) => expect(inside(row, 'td').map((td) => td.style.color === C.ink)).toEqual([false, false, true, false, false]));
  });

  it.each(SCREENS)('the two sides of a match mirror each other, on %s', (_, width) => {
    const facts = later(width).snapshot(), [{ mine, theirs }] = matchModel(facts).rows;
    if (width === PHONE) press('Close the Huddle');
    // the words of a side in the order they are seen, from the left
    const words = (row) => { const parts = [...row.children].map((el) => (el.style.flexWrap ? words(el) : [el.textContent])); return (row.style.flexDirection === 'row-reverse' ? parts.reverse() : parts).flat(); };
    const line = (symbol) => { const button = document.querySelector(`[data-symbol="${symbol}"]`); return words(width === ROOMY ? button : button.firstElementChild); };
    expect(line(mine.symbol)[0]).toMatch(new RegExp(`^${mine.symbol}`));
    expect(line(theirs.symbol).pop()).toMatch(new RegExp(`^${theirs.symbol}`));
    expect(line(theirs.symbol)).toHaveLength(3);
  });

  it.each(SCREENS)('a move has its color by its way, and one that reads 0.0%% has neither, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' }), faces = () => matchModel(game.snapshot()).rows.flatMap((row) => [row.mine, row.theirs]);
    press(/^Mon 9:10 AM/);
    await until(() => faces().some((face) => face.word === '0.0%'));
    for (const { symbol, word } of faces()) expect([symbol, word, inside(document.querySelector(`[data-symbol="${symbol}"]`), 'span').find((el) => el.textContent === word).style.color]).toEqual([symbol, word, word === '0.0%' ? C.ink2 : word.startsWith('+') ? C.up : C.down]);
  });

  it('the words under a fuse have the color of what they tell, on a desktop', () => {
    const inks = { banked: C.bank, out: C.out, bomb: C.gold, bust: C.out }, told = new Set();
    const look = (facts) => matchModel(facts).rows.flatMap((row) => [row.mine, row.theirs]).forEach((face) => {
      const { is, text: words } = underFuse(facts, face);
      told.add(is);
      expect([face.symbol, inside(document.querySelector(`[data-symbol="${face.symbol}"]`), 'span').find((el) => !el.children.length && el.textContent === words).style.color]).toEqual([face.symbol, inks[is] ?? C.ink3]);
    });
    const game = show(ROOMY, { startAt: 'monday', calm: true });
    act(() => game.act.setEveryStyle('safe'));
    press(/^Mon 9:10 AM/);
    look(game.snapshot());
    press(/^Side with Shadow/);
    look(game.snapshot());
    const kept = show(ROOMY, { startAt: 'check', calm: true });
    press(/^Side with Coach/);
    look(kept.snapshot()); // a bold plan runs on after its first bomb
    look(changed(ROOMY, 'check', (facts) => ({ stockDay: (symbol, ...asked) => ({ ...facts.stockDay(symbol, ...asked), ...(symbol === 'MU' && { end: null, lo: -1.1 }) }) }))()); // a bold plan holds through a Bust
    expect(Object.keys(inks).filter((is) => !told.has(is))).toEqual([]);
  });

  it.each(SCREENS)('the seam leans toward whoever trails, on %s', (_, width) => {
    const shapes = () => inside(document.body, 'div').map((el) => el.style.clipPath).filter(Boolean), edge = () => parseFloat(shapes()[0].split(',')[1]); // the player's side ends here
    const { mineShape, seamShape } = stageModel(show(width, { startAt: 'monday' }).snapshot(), true, width === PHONE ? 'phone' : 'wide'), even = edge();
    expect(shapes()).toEqual([mineShape, seamShape]); // the one fills the left side, the other is the line beside it
    show(width, { startAt: 'wednesday' }); // 113 behind
    expect(even - edge()).toBeGreaterThan(5);
  });

  /** The same week with other scores. */
  function scored(mine, theirs) {
    changed(PHONE, 'wednesday', (facts) => ({ week: { ...facts.week, mine, theirs } }));
    return (...scores) => scores.map((score) => inside(document.querySelector('header'), 'div').find((el) => el.children.length === 0 && el.textContent === score).style.fontSize);
  }
  it('a long score is set smaller where it would run into the clock, and only there', () => {
    const sizes = scored(1234, -1187);
    expect(sizes('1,234', '\u22121,187')).toEqual(['43px', '43px']);
    press('Lineup'); // the match folds to one line
    expect(sizes('1,234', '\u22121,187')).toEqual(['18px', '15px']);
    reopen();
    const usual = scored(172, 85);
    press('Lineup');
    expect(usual('172', '85')).toEqual(['27px', '27px']);
    reopen();
    const lost = scored(-312, 85);
    press('Lineup');
    expect(lost('\u2212312', '85')).toEqual(['23px', '27px']);
  });

  it('a week on the road breaks its line between its words, and never in a score', () => {
    show(PHONE, { startAt: 'wednesday' });
    press('Group');
    const won = inside(document.querySelector('main'), 'span').find((el) => el.textContent === 'Won 634\u2013521' && el.children.length);
    expect([won.style.whiteSpace, [...won.childNodes].map((n) => [n.textContent, n.style?.whiteSpace])]).toEqual(['', [['Won', 'nowrap'], [' ', undefined], ['634\u2013521', 'nowrap']]]);
  });

  it.each(SCREENS)('the card the player asks about is the one that is on, also once the lineup is locked, on %s', (_, width) => {
    show(width, { startAt: 'check' });
    press('Lineup');
    for (const card of [/^GEV, Star/, /^MU, Core/]) { press(card); expect(buttons().filter((b) => b.dataset.symbol && b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.symbol)).toEqual([String(card).slice(2, String(card).indexOf(','))]); }
  });

  it.each(SCREENS.slice(1))('the seconds of a pick stay in view while the player reads about a stock, on %s', async (_, width) => {
    show(width, { startAt: 'draft' });
    const clocks = () => all('[role="timer"]').map((el) => [el.getAttribute('aria-label'), !!el.closest('aside [data-scroll]')]);
    expect(clocks()).toEqual([['45 seconds left', true]]); // in the ring between the two
    press(/^GEV, /); // the stock takes the ring, so they go up into the Huddle's head
    await wait(2000);
    expect(clocks()).toEqual([['43 seconds left', false]]);
    press(/^See the plan/);
    await loaded();
    await wait(3000);
    expect(clocks()).toEqual([['40 seconds left', false]]);
    press('Draft GEV');
    press(/^MU, /);
    expect(clocks()).toEqual([]); // the others pick
  });

  it('the seconds of a pick also run over a stock that another team just took, on a phone', async () => {
    show(PHONE, { startAt: 'draft' });
    [/^GEV, /, 'Draft GEV', /^WMT, /, 'Make a plan for WMT'].forEach((name) => press(name));
    await until(() => /took it/.test(text()) && all('[role="timer"]').length > 0);
    expect(said(inside(dialog(), 'header')[0])).toMatch(/^WMT Walmart .* \d+ seconds left Close$/);
    await wait(2000);
    expect(said(dialog())).toMatch(/The house team took it/);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the table shows who goes through, and the player in it, on %s', (_, width) => {
    const facts = show(width, { startAt: 'wednesday' }).snapshot(), { rows } = groupModel(facts);
    press('Group');
    const lines = inside(document.body, 'tbody tr');
    expect(lines.map((tr) => inside(tr, 'th, td').map((cell) => cell.style.borderTop.includes('dashed')))).toEqual(rows.map((row, k) => [k === 2, k === 2, k === 2]));
    expect(lines.map((tr) => inside(tr, 'span').some((el) => el.style.color === C.teal))).toEqual(rows.map((row) => row.side === 'you'));
    expect(lines.map((tr) => tr.querySelector('[data-figure]').dataset.side).filter((side) => side === 'player')).toHaveLength(1);
    // a full dot is a week that has begun
    const dots = inside(document.body, 'ol > li > span[aria-hidden="true"]').filter((el) => el.style.borderRadius === '50%');
    expect(dots.map((dot) => dot.style.background)).toEqual([C.teal, C.gold, C.ground, C.ground]);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the side of a match that is behind is written fainter, on %s', (_, width) => {
    const ours = [];
    for (const startAt of ['wednesday', 'check']) {
      const { matches } = groupModel(show(width, { startAt }).snapshot());
      press('Group');
      const numbers = inside(document.body, 'main span').filter((el) => el.style.fontFamily.includes('Mono') && /^[\d,]+$/.test(el.textContent)).map((el) => [el.textContent, el.style.color === C.ink3]);
      expect(numbers).toEqual(matches.flatMap((m) => [[m.own, m.behind], [m.theirs, m.ahead]]));
      ours.push([matches[0].mine, matches[0].behind, matches[0].ahead]);
      reopen();
    }
    expect(ours).toEqual([[true, true, false], [true, false, true]]);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the player\'s team is marked in the cup, on %s', (_, width) => {
    const { me } = show(width, { startAt: 'wednesday' }).snapshot();
    press('Group');
    if (width === PHONE) press('Cup');
    const round = all('ol').find((el) => el.getAttribute('aria-label') === 'First round'), teams = inside(round, 'span').filter((el) => el.style.fontWeight === '700');
    expect(teams).toHaveLength(8);
    expect(teams.filter((el) => el.style.color === C.teal).map((el) => el.textContent)).toEqual([me.name]);
  });

  it('the Huddle\'s button asks for the player until the Huddle is open', () => {
    show(PHONE, { startAt: 'check' });
    const button = buttons(/^Huddle\. .*They need you\.$/)[0], beats = () => button.style.animation.includes('fg-need');
    expect([beats(), button.style.visibility]).toEqual([true, '']);
    press(button);
    expect([beats(), button.style.visibility]).toEqual([false, 'hidden']);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the record measures what each of the three added against the largest, and writes what was lost in red, on %s', (_, width) => {
    const red = [];
    for (const moment of [() => later(width), () => { show(width, { startAt: 'wednesday' }); if (width === PHONE) press(/^Huddle\. /); }]) {
      moment();
      press('Record');
      const list = all('ul')[0], parts = inside(list, 'li').map((li) => { const bar = inside(li, '[aria-hidden="true"] > span').find((el) => el.style.width.endsWith('%')), points = li.lastElementChild; return [points.textContent, bar.style.width, points.style.color === C.out]; });
      const made = parts.map(([points]) => Number(points.replace('\u2212', '-'))), most = Math.max(...made.map(Math.abs));
      expect(parts.length).toBeGreaterThan(2);
      parts.forEach(([, width_, lost], k) => { expect(parseFloat(width_)).toBeCloseTo((Math.abs(made[k]) / most) * 100, 0); expect(lost).toBe(made[k] < 0); });
      const plans = inside(document.querySelector('[aria-label="How the plans did"]'), 'div').filter((el) => !el.children.length && /^[+\u2212]\d+$/.test(el.textContent)).map((el) => [el.textContent, el.style.color === C.out]);
      expect(plans).toEqual(plans.map(([points]) => [points, points.startsWith('\u2212')]));
      red.push([parts.filter(([, , lost]) => lost).length, plans.filter(([, lost]) => lost).length]);
      reopen();
    }
    expect(red).toEqual([[0, 0], [1, 1]]);
  });
});

describe('what the player\'s call was worth', () => {
  it.each([['Coach', '+87', [C.up, C.bank]], ['Shadow', '\u221287', [C.down, C.out]]])('has its color wherever it is told, after siding with %s', (who, worth, [told, paid]) => {
    const inks = (name) => buttons(name).flatMap((b) => inside(b, 'span')).filter((el) => !el.children.length && el.textContent === worth).map((el) => el.style.color);
    show(PHONE, { startAt: 'check', calm: true });
    [/^Huddle/, new RegExp(`^Side with ${who}`), 'Close the Huddle', /Go to Wednesday$/, /^Huddle/].forEach((name) => press(name));
    expect(inks(/^Your call on GEV, Monday/)).toEqual([told]);
    press('Record');
    expect(inks(/^Mon You /)).toEqual([paid]);
    press('Now');
    press(/^Your call on GEV, Monday/);
    expect(inside(dialog(), 'span').filter((el) => !el.children.length && el.textContent === worth).map((el) => el.style.color)).toEqual([told]);
  });
});

// ── The window ──────────────────────────────────────────────────────────────

/** A window so many px tall. It can become lower or taller, and says how many parts of the game still listen to it. */
function windowOf(height, width = PHONE) {
  const lists = new Set();
  let now = { height, width };
  vi.stubGlobal('matchMedia', (query) => {
    const [, kind, side, px] = /\((min|max)-(height|width): (\d+)px\)/.exec(query) ?? [];
    return { get matches() { return kind === 'max' ? now[side] <= px : kind === 'min' && now[side] >= px; }, addEventListener: (_, tell) => lists.add(tell), removeEventListener: (_, tell) => lists.delete(tell) };
  });
  return { resize: (tall, wide = now.width) => act(() => { now = { height: tall, width: wide }; [...lists].forEach((tell) => tell()); }), listening: () => lists.size };
}
/** What tells the game that one of its boxes has another size. */
function boxes() {
  const watching = new Map();
  vi.stubGlobal('ResizeObserver', class { constructor(tell) { this.tell = tell; } observe(el) { watching.set(el, this.tell); } disconnect() { [...watching].forEach(([el, tell]) => { if (tell === this.tell) watching.delete(el); }); } });
  return { widen: (to) => act(() => { window.innerWidth = to; [...watching.values()].forEach((tell) => tell()); }), watched: () => watching.size };
}

describe('the room the game has', () => {
  const layout = () => document.querySelector('[data-flagship]').dataset.layout;

  it('decides the layout, also while the game is open, and the player stays where they are', () => {
    const { widen, watched } = boxes(), game = show(939, { startAt: 'monday' });
    expect(layout()).toBe('phone');
    press('Lineup');
    for (const [width, name] of [[940, 'docked'], [1259, 'docked'], [1260, 'roomy'], [939, 'phone']]) {
      widen(width);
      expect(layout()).toBe(name);
      expect(has(/^GEV, Star/)).toBe(true);
    }
    expect(game.snapshot().phase).toBe('before');
    expect(watched()).toBe(1);
    render(null);
    expect(watched()).toBe(0);
  });

  const cards = () => figures('[data-symbol] [data-figure]'), asks = () => buttons(/^How can we/).map((b) => b.style.height), brought = () => buttons(/Change it$/).map((b) => b.style.height);
  it.each([
    ['the loadout, on a phone', PHONE, 'loadout', [], 740, () => figures(), ['contrarian 198', 'momentum_chaser 244', 'shadow 138', 'momentum_chaser 108'], ['contrarian 138', 'momentum_chaser 166', 'shadow 104', 'momentum_chaser 80']],
    ['the coach\'s sheet, on a phone', PHONE, 'loadout', [/^Coach: /], 740, () => figures('[aria-modal] [data-figure]').slice(0, 2), ['momentum_chaser 312', 'momentum_chaser 58'], ['momentum_chaser 224', 'momentum_chaser 58']],
    ['the lineup, on a phone', PHONE, 'monday', ['Lineup'], 740, cards, ['shadow 156', 'momentum_chaser 146'], ['shadow 156', 'momentum_chaser 146']], // its cards are as tall as before
    ['the lineup, on a desktop', ROOMY, 'monday', ['Lineup'], 799, cards, ['shadow 330', 'momentum_chaser 324'], ['shadow 238', 'momentum_chaser 233']],
    ['the match, on a desktop', ROOMY, 'monday', [], 799, () => figures('header [data-figure]'), ['contrarian 185', 'momentum_chaser 225'], ['contrarian 146', 'momentum_chaser 178']],
    ['the Huddle, on a desktop', ROOMY, 'monday', [], 740, () => figures('aside [data-figure]').slice(0, 2), ['shadow 198', 'momentum_chaser 190'], ['shadow 158', 'momentum_chaser 158']],
    ['what the player brings, on a desktop', ROOMY, 'loadout', [], 799, brought, ['74px', '74px'], ['66px', '66px']],
    ['the questions, on a desktop', ROOMY, 'monday', ['Free agents'], 799, asks, ['82px', '82px'], ['66px', '66px']],
  ])('a low window gets smaller pictures: %s', (_, width, startAt, way, limit, measure, tall, low) => {
    const { resize, listening } = windowOf(limit + 1);
    show(width, { startAt, calm: true });
    way.forEach((name) => press(name));
    expect(measure()).toEqual(tall);
    resize(limit);
    expect(measure()).toEqual(low);
    render(null);
    expect(listening()).toBe(0);
  });

  it('folds the match to one line on a phone on its side, and leaves a stock\'s sheet nearly all the rest', () => {
    const { resize } = windowOf(481), head = () => document.querySelector('header').style.height;
    show(PHONE, { startAt: 'monday' });
    expect(head()).toBe('176px');
    resize(480);
    expect(head()).toBe('106px');
    press('GEV, your Star');
    const sheet = document.querySelector('section[aria-label="GEV"]').getAttribute('style');
    expect(sheet).toContain('max-height: max(100% - 118px, min(100% - 16px, 320px))');
  });

  it('leaves half the tab in sight when a stock was picked up, so that it can trade places with one it does not cover', () => {
    const most = (symbol) => document.querySelector(`section[aria-label="${symbol}"]`).style.maxHeight;
    show(PHONE, { startAt: 'monday' });
    press('Lineup');
    press(/^GEV, Star/);
    expect(most('GEV')).toBe('max(100% - 118px, 50%)');
    press(/^MU, .*trade places with it/);
    expect(said(all('[data-symbol]')[0])).toMatch(/^MU, Star/);
    reopen();
    show(PHONE, { startAt: 'check' }); // the lineup is locked: a tap only looks
    press('Lineup');
    press(/^GEV, Star/);
    expect(most('GEV')).toBe('max(100% - 118px, min(100% - 16px, 320px))');
  });

  it.each(SCREENS.slice(1))('folds the match to one line while a stock\'s page is open under it, on %s', async (_, width) => {
    show(width, { startAt: 'monday' });
    const tall = () => parseFloat(document.querySelector('main > header').style.height), open = tall();
    press('GEV, your Star');
    expect(tall()).toBe(open);
    press('See the plan, GEV');
    await loaded();
    expect(tall()).toBeLessThan(open / 2);
    key('Escape');
    expect(tall()).toBe(open);
  });

  it('folds it as well while the Huddle is open over it on a phone', () => {
    show(PHONE, { startAt: 'monday' });
    const tall = () => parseFloat(document.querySelector('header').style.height), open = tall();
    press(/^Huddle/);
    expect(tall()).toBeLessThan(open);
    press('Close the Huddle');
    expect(tall()).toBe(open);
  });

  it('puts the first help under the clock, which is in the middle where the match is one line', () => {
    const { resize } = windowOf(481), help = () => { const box = inside(document.querySelector('header'), 'div').find((el) => el.textContent === 'Tap the clock to play the day'), { left, right, margin } = box.style; return [left, right, margin, box.firstElementChild.style.right]; };
    show(PHONE, { startAt: 'monday' });
    expect(help()).toEqual(['', '14px', '', '26px']);
    resize(480);
    expect(help()).toEqual(['0px', '0px', '0px auto', 'calc(50% - 6px)']);
  });

  it('leaves the two figures out beside the small score on the narrowest phones, and a long score keeps its size there', () => {
    const { resize } = windowOf(800, 360), head = () => document.querySelector('header'), stands = () => inside(head(), 'div').filter((el) => el.children.length === 2 && /^(Gap & Go|Dip Society)/.test(el.textContent)).map((el) => [el.style.left || el.style.right, el.lastElementChild.style.fontSize]);
    const real = createSampleGame({ startAt: 'monday' });
    let of, told;
    window.innerWidth = PHONE;
    render(<FlagshipGame game={{ ...real, snapshot: () => { const facts = real.snapshot(); if (facts !== of) { of = facts; told = { ...facts, week: { ...facts.week, mine: 1234, theirs: 1187 } }; } return told; } }} />);
    press('Lineup');
    expect([inside(head(), '[data-figure]').length, stands()]).toEqual([2, [['62px', '18px'], ['62px', '18px']]]);
    resize(800, 359);
    expect([inside(head(), '[data-figure]').length, stands()]).toEqual([0, [['18px', '27px'], ['18px', '27px']]]);
    press('Match');
    expect(inside(head(), '[data-figure]')).toHaveLength(2); // the large stage has room for them
  });

  it('says in one line what the board opens with where a low window has no room for three cards', () => {
    const { resize } = windowOf(800), opens = () => said(all('[role="status"]').pop());
    show(ROOMY);
    press(/^Coach: /);
    expect(opens()).toBe('Your board opens with GEV GE Vernova MU Micron VST Vistra');
    resize(799);
    expect(opens()).toBe('Your board opens with GEV, MU and VST');
  });

  it('gives the candles what a window has left for them', async () => {
    const { resize } = windowOf(960);
    for (const width of [ROOMY, PHONE]) {
      show(width, { startAt: 'monday' });
      press('GEV, your Star');
      press(/^See the plan/);
      if (width === PHONE) press('Chart');
      await loaded();
      const heights = [960, 959, 800, 799].map((tall) => { resize(tall); return lastChart().height; });
      expect(heights).toEqual(width === PHONE ? [340, 340, 340, 340] : [420, 340, 340, 280]);
      reopen();
    }
  });
});

describe('long words on a narrow phone', () => {
  /** What a size in vw and px is on a phone so wide. */
  const sized = (css, width) => { const [, size, from, less, letters] = /^min\((\d[\d.]*)px, \((\d[\d.]*)vw - (\d[\d.]*)px\) \/ (\d[\d.]*)\)$/.exec(css).map(Number); return Math.round(Math.min(size, ((from * width) / 100 - less) / letters) * 10) / 10; };

  it('a size shrinks with the phone it is meant for, and is never larger than it says', () => {
    expect([fits(13), fits(17, 360)]).toEqual(['min(13px, 3.33vw)', 'min(17px, 4.72vw)']);
    expect([390, 360, 320].map((width) => ['MU', 'AVGO', 'GOOGL'].map((symbol) => sized(symbolFits(18, symbol, '33.33vw - 60px'), width)))).toEqual([[18, 18, 18], [18, 18, 16], [18, 15.6, 12.4]]);
  });

  it('a symbol on a card of the lineup leaves room for what its place multiplies', () => {
    const facts = createSampleGame({ startAt: 'wednesday' }).snapshot(), page = new DOMParser().parseFromString(renderToStaticMarkup(<LineupTab facts={facts} ui={START} tapped={null} onTap={() => {}} onUndo={() => {}} onDay={() => {}} />), 'text/html');
    const sizes = [...page.querySelectorAll('[data-symbol]')].map((card) => { const { symbol } = card.dataset, css = /font-size:(min\(\d.*?\) \/ [\d.]+\))/.exec(card.innerHTML)[1]; return [symbol, ...[390, 360, 320].map((width) => sized(css, width))]; });
    expect(sizes).toEqual([['GEV', 33, 33, 33], ['RCL', 33, 33, 33], ['MU', 23, 23, 23], ['HOOD', 23, 23, 23], ['ETN', 18, 18, 18], ['AVGO', 18, 18, 15.6], ['VST', 18, 18, 18]]);
  });

  it('what each agent found: a symbol of five letters takes the room of the figures, and the narrowest phones have none for them', () => {
    const size = { height: 44, radius: 15, out: 4, name: [13, 17], symbol: [16.5, 20], both: [14.5, 20], shadow: 40, coach: 35, below: 12, tight: { name: [12, 16], symbol: [15, 19], shadow: 27, coach: 24 } }, { resize } = windowOf(800, 360);
    const look = (shadow, coach, set = size) => { const box = draw(Picks, { picks: { shadow: { symbol: shadow, on: true }, coach: { symbol: coach, on: false } }, coach: 'trend_follower', size: set, onPick: () => {} }); return [inside(box, '[data-figure]').map((el) => Number(el.dataset.size)), inside(box, 'button > span:last-child').map((el) => el.style.fontSize)]; };
    expect(look('NRG', 'SHOP')).toEqual([[40, 35], ['16.5px', '16.5px']]);
    expect(look('GOOGL', 'SHOP')).toEqual([[27, 24], ['15px', '15px']]);
    expect(look(null, 'CMCSA')[0]).toEqual([27, 24]); // one that has no answer yet
    resize(800, 359);
    expect(look('NRG', 'SHOP')).toEqual([[], ['15px', '15px']]);
    expect(look('GOOGL', 'SHOP', { ...size, tight: undefined })).toEqual([[40, 35], ['16.5px', '16.5px']]); // a wide screen has room for everything
  });

  it('a button that says who comes and who goes breaks after the comma, and nowhere else', async () => {
    const parts = (button) => inside(button, 'span').filter((el) => el.style.display === 'inline-block').map((el) => el.textContent), line = (button) => inside(button, 'span').find((el) => el.style.fontWeight).style.whiteSpace;
    show(PHONE, { startAt: 'wednesday' });
    press('Free agents');
    const [sign] = buttons(/^Sign NRG, drop HOOD/);
    expect([parts(sign), line(sign), said(sign)]).toEqual([['Sign NRG,', 'drop HOOD'], 'normal', 'Sign NRG, drop HOOD']);
    press('See the plan for NRG');
    await loaded();
    const [same] = buttons(/^Sign NRG, drop HOOD/);
    expect([parts(same), line(same), said(same)]).toEqual([['Sign NRG,', 'drop HOOD'], '', 'Sign NRG, drop HOOD']);
  });

  it('the three small questions are never narrower than their words', () => {
    show(PHONE, { startAt: 'wednesday' });
    press('Free agents');
    expect(buttons('Who fits us?')[0].parentElement.style.gridTemplateColumns).toBe('repeat(3, minmax(max-content, 1fr))');
  });

  it('what stands at the end of a heading goes under it where a line has no room for both', () => {
    const { style, children } = inside(draw(Voice, { who: 'shadow', title: 'Shadow \u00b7 why now', side: '3 nights of study', words: 'So far.' }), 'div')[1];
    expect([style.flexWrap, children[1].textContent, children[1].style.marginLeft]).toEqual(['wrap', '3 nights of study', 'auto']);
  });

  it('on Match the move gives way to a long symbol and its points', () => {
    show(PHONE, { startAt: 'check' });
    for (const name of [/^GEV, your Star/, /^TSLA, Maya's Star/]) {
      const [line] = buttons(name)[0].children, [words, points] = line.children;
      expect([words.style.flexWrap, words.style.height, words.style.overflow, words.children.length, /%$/.test(words.textContent), /%/.test(points.textContent)]).toEqual(['wrap', '22px', 'hidden', 2, true, false]);
    }
  });

  it.each(SCREENS)('in Group a name never touches the points beside it, and no number breaks, on %s', (_, width) => {
    show(width, { startAt: 'wednesday' });
    press('Group');
    const [table] = inside(document.body, 'table'), matches = inside(document.body, 'div').filter((el) => /^minmax\(0, 1fr\) \d+px \d+px \d+px minmax\(0, 1fr\)$/.test(el.style.gridTemplateColumns));
    expect(inside(table, 'thead tr, td').map((el) => el.style.whiteSpace)).toEqual(Array(9).fill('nowrap')); // the head, and two numbers of each team
    expect(matches.length).toBeGreaterThan(1);
    expect(matches.filter((el) => !(parseFloat(el.style.columnGap) >= 4))).toEqual([]);
  });

  it.each(SCREENS)('a name of twenty letters ends in dots wherever it has one line, on %s', (_, width) => {
    const ours = 'Golden Parachute 401', theirs = 'Wednesday Dip Buyers', manager = 'AlexandraTheGreat', real = createSampleGame({ startAt: 'wednesday' }), swap = (text) => text.replaceAll('Gap & Go', ours).replaceAll('Dip Society', theirs).replaceAll('Maya', manager);
    /** The facts with other names, wherever one stands in them. */
    const renamed = (x) => (typeof x === 'string' ? swap(x) : Array.isArray(x) ? x.map(renamed) : x && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, renamed(v)])) : x);
    let of, told;
    window.innerWidth = width;
    render(<FlagshipGame game={{ ...real, snapshot: () => { const facts = real.snapshot(); if (facts !== of) { of = facts; told = { ...facts, me: renamed(facts.me), rival: renamed(facts.rival), group: renamed(facts.group), teams: renamed(facts.teams) }; } return told; } }} />);
    const whole = (el) => { const { whiteSpace, overflow, textOverflow } = el.style; return whiteSpace === ONE_LINE.whiteSpace && overflow === ONE_LINE.overflow && textOverflow === ONE_LINE.textOverflow; }, seen = [], bad = [];
    for (const tab of ['Match', 'Lineup', 'Group', 'Cup'].filter((name) => name !== 'Cup' || width !== ROOMY)) { // a desktop shows both at once
      press(tab);
      for (const el of inside(document.body)) if (el.children.length === 0 && [ours, theirs, manager].includes(el.textContent) && el.style.visibility !== 'hidden') { seen.push(el.textContent); if (!whole(el)) bad.push(`${tab}: ${el.textContent}, ${el.outerHTML.slice(0, 160)}`); }
    }
    expect(seen.length).toBeGreaterThan(8);
    expect(bad).toEqual([]);
    press('Match');
    const over = (name) => inside(document.body).find((el) => el.children.length === 0 && el.textContent === name && el.parentElement.style.position === 'absolute').parentElement.style; // above its score
    expect([ours, theirs].map((name) => over(name).maxWidth)).toEqual([over(ours).left, over(theirs).right].map((from) => `calc(50% - ${parseFloat(from) + 5}px)`)); // each keeps to its own half
  });
});

// ── What moves by itself ────────────────────────────────────────────────────

describe('what starts at its top', () => {
  /** Scrolled down a little, and back at its top after something happened. */
  const fromTheTop = (selector, happens) => { const box = document.querySelector(selector); box.scrollTop = 5; happens(); expect(document.querySelector(selector)).toBe(box); return box.scrollTop === 0; };

  it.each(SCREENS)('a new tab, on %s', (_, width) => {
    show(width, { startAt: 'monday', calm: true });
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) expect(fromTheTop('main [data-scroll]', () => press(tab))).toBe(true);
    expect(fromTheTop('main [data-scroll]', () => press('GEV, your Star'))).toBe(false); // but not the one the player is reading
  });

  it('a stock\'s page on a phone: another view of it, or another stock', () => {
    show(PHONE, { startAt: 'check' });
    press(/^MU, your Core/);
    press('See the plan, MU');
    const page = '[aria-modal] [data-scroll]';
    expect(fromTheTop(page, () => press('BaggerBomb'))).toBe(true);
    expect(fromTheTop(page, () => press('They split on GEV. You decide.'))).toBe(true);
    expect(fromTheTop(page, () => press(/^How big is this/))).toBe(false);
  });

  it('a stock\'s page on a desktop: both columns for another stock, the proof for another view', async () => {
    show(ROOMY, { startAt: 'monday' });
    press('Plans');
    press(/^GEV, 2x/);
    await loaded();
    const [plan, proof] = ['section[role="dialog"] header + div > [data-scroll]', 'section[role="dialog"] header + div > div:last-child > [data-scroll]'];
    expect([fromTheTop(plan, () => press('BaggerBomb')), fromTheTop(proof, () => press('Chart'))]).toEqual([false, true]);
    expect([fromTheTop(plan, () => press(/^MU, 1.5x/)), fromTheTop(proof, () => press(/^ETN, 1x/))]).toEqual([true, true]);
  });

  it('the Huddle beside the screen, whenever it turns to something else', () => {
    const game = show(ROOMY, { startAt: 'check' }), huddle = 'aside [data-scroll]';
    expect(fromTheTop(huddle, () => press('Plans'))).toBe(true);
    expect(fromTheTop(huddle, () => press('Now'))).toBe(true);
    expect(fromTheTop(huddle, () => press(/^MU, your Core/))).toBe(true);
    expect(fromTheTop(huddle, () => key('Escape'))).toBe(true);
    expect(fromTheTop(huddle, () => press(/^Side with Coach/))).toBe(true); // another moment of the week
    expect(game.snapshot().state.calls[0]).toBeDefined();
    expect(fromTheTop(huddle, () => press('Lineup'))).toBe(false);
    press(/^MU, Core/);
    press('Plans');
    expect(fromTheTop(huddle, () => key('Escape'))).toBe(false); // that part does not talk about the stock
  });
});

describe('what scrolls so that the player sees it', () => {
  const ways = () => scrolls.map(({ how, to }) => [how, to.top ?? to.block, to.behavior]);

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the draft goes back up when the turn changes, on %s', (_, width) => {
    for (const calm of [false, true]) {
      scrolls.length = 0;
      show(width, { startAt: 'draft', calm });
      expect(ways()).toEqual([]); // it opens at the top, and nothing moves by itself
      press('Draft GEV');
      expect(ways()).toEqual([['scrollTo', 0, calm ? 'auto' : 'smooth']]);
      reopen();
    }
  });

  it('a row of the draft\'s board that opens near the foot', () => {
    for (const [calm, behavior] of [[false, 'smooth'], [true, 'auto']]) {
      show(PHONE, { startAt: 'draft', calm });
      expect(ways()).toEqual([]);
      press(/^VST, /);
      expect(ways()).toEqual([['scrollIntoView', 'nearest', behavior]]);
      expect(scrolls[0].el.tagName).toBe('LI');
      press(/^VST, /);
      expect(ways()).toHaveLength(1);
      scrolls.length = 0;
      reopen();
    }
  });

  it('a tapped card that the stock\'s own sheet would cover', () => {
    const bottoms = { MU: 700, GEV: 300 }, box = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measured() { const bottom = this.dataset?.symbol ? bottoms[this.dataset.symbol] : this.hasAttribute('data-scroll') ? 780 : null; return bottom ? { ...box.call(this), bottom } : box.call(this); });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
    for (const [calm, behavior] of [[false, 'smooth'], [true, 'auto']]) {
      show(PHONE, { startAt: 'monday', calm });
      press('GEV, your Star'); // high up: nothing has to move
      expect(ways()).toEqual([]);
      press('MU, your Core'); // the sheet takes 300 of the 780, so the card's foot has to go from 700 to 460
      expect(ways()).toEqual([['scrollBy', 240, behavior]]);
      const room = document.querySelector('main [data-scroll]').lastElementChild;
      expect(room.style.height).toBe('232px'); // what the sheet takes, less what the Huddle's button took before
      const clear = () => document.querySelector('main [data-scroll]').style.scrollPaddingBottom; // what the keyboard goes to comes up over both
      expect(clear()).toBe('324px');
      press('Close');
      expect(room.style.height).toBe('0px');
      expect(clear()).toBe('92px');
      scrolls.length = 0;
      reopen();
    }
  });

  it('a tapped card once more when its sheet has something else to say, and not while the sheet only grows', () => {
    const { widen } = boxes(), box = Element.prototype.getBoundingClientRect, room = () => document.querySelector('main [data-scroll]').lastElementChild.style.height;
    let refused = 300;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measured() { const bottom = this.dataset?.symbol === 'HOOD' ? 700 : this.hasAttribute('data-scroll') ? 780 : null; return bottom ? { ...box.call(this), bottom } : box.call(this); });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function high() { return this.style.maxHeight.includes('50%') ? 150 : refused; }); // a stock that was picked up leaves half the tab in sight
    show(PHONE, { startAt: 'monday' });
    press('Lineup');
    scrolls.length = 0;
    press(/^HOOD, Support/);
    expect([ways(), room()]).toEqual([[['scrollBy', 90, 'smooth']], '82px']);
    press(/^GEV, Star/); // it may not be a Star yet, and its sheet says so
    expect([ways().slice(1), room()]).toEqual([[['scrollBy', 240, 'smooth']], '232px']);
    refused = 340;
    widen(PHONE);
    expect([ways().length, room()]).toEqual([2, '272px']);
    press('Close');
    expect(room()).toBe('0px');
  });
});

// ── The day under the finger, and the plan on the chart ─────────────────────

describe('the bombs of one day', () => {
  /** Opens a stock's page on its bombs, and gives back what they are drawn from. */
  const open = (game, symbol, place = 'Star') => { press(new RegExp(`^${symbol}, your ${place}`)); press(/^See (the|how|its)/); press('BaggerBomb'); return bombModel(game.snapshot(), pageModel(game.snapshot(), symbol, START)); };
  const picture = () => all('[role="img"]').find((el) => /30-minute closes/.test(el.getAttribute('aria-label')));
  const [title, plot, scale] = [0, 1, 2].map((n) => () => picture().children[n]);

  it('say the price and the time where the finger is, on the side that has room', () => {
    const game = show(PHONE, { startAt: 'check' });
    open(game, 'GEV');
    const track = game.snapshot().track('GEV'), { closeStep } = game.snapshot(), points = (type, x) => act(() => { plot().dispatchEvent(new PointerEvent(type, { clientX: x, bubbles: true })); });
    vi.spyOn(plot(), 'getBoundingClientRect').mockReturnValue({ left: 100, width: 260 });
    const tip = () => { const el = plot().lastElementChild, box = el.lastElementChild; return el.style.pointerEvents === 'none' ? [box.textContent, el.firstElementChild.style.left, box.style.marginLeft, box.style.transform] : null; };
    const at = (k, side) => [`${marketTime(track[k].at)}${money(track[k].price)} \u00b7 ${percent(track[k].pct)}`, `${(k / closeStep) * 100}%`, ...side], RIGHT = ['10px', ''], LEFT = ['-10px', 'translateX(-100%)'];
    expect([closeStep, track.length, tip()]).toEqual([13, 10, null]); // 2:00 PM: nine half hours are behind them
    points('pointermove', 100 + 4 * 20 + 3);
    expect(tip()).toEqual(at(4, RIGHT));
    points('pointerdown', 100 + 8 * 20 - 3);
    expect(tip()).toEqual(at(8, LEFT));
    points('pointermove', 100 + 12 * 20); // no price there yet: the newest one
    expect(tip()).toEqual(at(9, LEFT));
    points('pointermove', 40);
    expect(tip()).toEqual(at(0, RIGHT));
    points('pointerout', 40);
    expect(tip()).toBeNull();
  });

  it('say nothing under the finger before the bell', () => {
    open(show(PHONE, { startAt: 'monday' }), 'GEV');
    vi.spyOn(plot(), 'getBoundingClientRect').mockReturnValue({ left: 100, width: 260 });
    const before = plot().children.length;
    act(() => { plot().dispatchEvent(new PointerEvent('pointermove', { clientX: 200, bubbles: true })); });
    expect([plot().children.length, plot().style.cursor]).toEqual([before, 'default']);
  });

  it('climb from the start in the player\'s color, with the next bomb ringed and a mark at 2:00 PM', () => {
    const model = open(show(PHONE, { startAt: 'check' }), 'GEV'), bar = inside(scale(), 'div').find((el) => el.style.width === '8px');
    expect(title().textContent).toBe(model.title);
    expect([bar.style.top, bar.style.height, bar.style.background]).toEqual([`${Math.min(model.zero, model.bead.y)}%`, `${Math.abs(model.bead.y - model.zero)}%`, C.teal]);
    const ringed = inside(scale(), 'div').filter((el) => el.firstElementChild?.tagName === 'SPAN' && el.firstElementChild.style.borderRadius === '50%').map((el) => el.style.top);
    expect(ringed).toEqual(model.levels.filter((l) => l.next).map((l) => `${l.y}%`));
    expect(ringed).toHaveLength(2); // one each way
    const mark = inside(plot(), 'div').find((el) => el.style.border === `2px solid ${C.gold}`);
    expect([mark.style.left, mark.style.top]).toEqual([`${model.check.left}%`, `${model.check.y}%`]);
  });

  it('the plan\'s two prices stand at their own height, each in its color', () => {
    const model = open(show(PHONE, { startAt: 'check' }), 'GEV'), pill = ({ text: words }) => { const el = inside(plot(), 'div').find((x) => !x.children.length && x.textContent === words); return [el.parentElement.style.top, el.style.color]; };
    expect([pill(model.plan.bank), pill(model.plan.out)]).toEqual([[`${model.plan.bank.y}%`, C.bank], [`${model.plan.out.y}%`, C.out]]);
    expect(model.plan.bank.y).toBeLessThan(model.plan.out.y);
  });

  it('are drawn in the color of whose stock it is, and a level whose price has no room shows none', () => {
    const ink = () => inside(plot(), 'path')[0].closest('svg').style.color, prices = () => inside(scale(), 'span').filter((el) => /^\$[\d.,]+$/.test(el.textContent)).map((el) => el.textContent);
    const game = show(PHONE, { startAt: 'check', calm: true });
    press(/^TSLA, Maya's Star/);
    press(/^Look closer/);
    press('BaggerBomb');
    expect(ink()).toBe(C.rival);
    key('Escape');
    key('Escape');
    [/^Huddle/, /^Side with Coach/, 'Close the Huddle'].forEach((name) => press(name));
    const { levels } = open(game, 'GEV');
    expect(ink()).toBe(C.teal);
    expect(levels.filter((l) => l.hidden).length).toBeGreaterThan(0);
    expect(prices()).toEqual(levels.filter((l) => !l.hidden).map((l) => l.price));
  });

  it('fall in red, and after the plan got out the day runs on as a faint line', () => {
    const game = show(PHONE, { startAt: 'monday', calm: true });
    ['Huddle', 'Plans', 'Safe', 'Close the Huddle', /Start Monday$/, /Open the Huddle$/, /^Side with Coach/, 'Close the Huddle'].forEach((name) => press(name === 'Huddle' ? /^Huddle/ : name));
    const model = open(game, 'MU', 'Core'), bar = inside(scale(), 'div').find((el) => el.style.width === '8px');
    expect(model.bead).toMatchObject({ down: true, ended: 'out' });
    expect([bar.style.top, bar.style.height, bar.style.background]).toEqual([`${model.zero}%`, `${Math.abs(model.bead.y - model.zero)}%`, C.out]);
    expect(inside(plot(), 'path').map((path) => [path.getAttribute('d'), path.getAttribute('stroke-dasharray')])).toEqual([[model.after, '2 5'], [model.played, null]]);
    expect(text()).toContain('What happened');
  });
});

describe('the chart', () => {
  const page = (game, symbol) => pageModel(game.snapshot(), symbol, START), cards = () => buttons(/^(Patterns|Levels|Coach checks) /).map((b) => [said(b), b.getAttribute('aria-pressed')]);

  it('draws the prices of a plan where there is one, and the price it waits for', async () => {
    const game = showAs(PHONE, 'contrarian', 'measured', 'power');
    ['Free agents', 'See the plan for NRG', 'Chart'].forEach((name) => press(name));
    await loaded();
    const { wait: waits, plan } = page(game, 'NRG'), drawn = lastChart();
    expect(drawn.priceLines).toEqual([expect.objectContaining({ price: waits.price, title: 'Starts', emphasis: true })]); // the chart writes a name only on such a line
    expect(drawn.ruleMarks.plan).toMatchObject({ stop: plan.prices.out, target: plan.prices.bank });
    expect([drawn.planRoom > 0, drawn.smaData]).toEqual([true, chartModel(game.snapshot(), page(game, 'NRG'), '1D').average]);
    ['Close', 'Match', /^TSLA, /, /^Look closer/, 'Chart'].forEach((name) => press(name));
    expect(lastChart()).toMatchObject({ priceLines: null, ruleMarks: null, planRoom: undefined });
    expect(lastChart().ohlcvData).toEqual(chartModel(game.snapshot(), page(game, 'TSLA'), '1D').bars);
  });

  it('a plan that runs to the close has no reward to measure', async () => {
    const { act: play, snapshot } = createSampleGame({ startAt: 'check', calm: true });
    play.answer('coach');
    play.play();
    play.play();
    play.answer('shadow');
    const { state } = snapshot(), { symbol } = state.calls[4], levels = (calls) => { const facts = factsOf({ ...state, phase: 'open', step: 10, calls: { ...state.calls, ...calls } }); draw(ChartView, { facts, page: pageModel(facts, symbol, START) }); press(/^Levels/); return [/reward/.test(text()), /The close/.test(text())]; };
    expect(levels({})).toEqual([true, false]);
    expect(levels({ 4: { ...state.calls[4], how: 'raise', raiseTo: null } })).toEqual([false, true]);
    await loaded();
  });

  it('draws days or weeks, and has three cards under it', async () => {
    const game = show(PHONE, { startAt: 'monday' });
    [/^GEV, /, /^See the plan/, 'Chart'].forEach((name) => press(name));
    await loaded();
    expect([lastChart().timeframe, lastChart().priceLines]).toEqual(['1D', null]);
    act(() => { lastChart().onTimeframeChange('1W'); });
    expect(lastChart().timeframe).toBe('1W');
    expect(lastChart().ohlcvData).toEqual(chartModel(game.snapshot(), page(game, 'GEV'), '1W').bars);
    expect(cards()).toEqual([['Patterns 3 today', 'true'], ['Levels the plan', 'false'], [expect.stringMatching(/^Coach checks \d of 3$/), 'false']]);
    press(/^Coach checks/);
    expect([cards().map(([, on]) => on), has(/^Play /)]).toEqual([['false', 'false', 'true'], false]);
    press(/^Levels/);
    expect([cards().map(([, on]) => on), /The plan's levels/.test(text())]).toEqual([['false', 'true', 'false'], true]);
  });

  it('takes nothing with it when it cannot be drawn, and can be tried again', async () => {
    const game = show(PHONE, { startAt: 'monday' }), says = () => all('[role="status"]').map((el) => el.textContent).filter(Boolean);
    breakChart();
    [/^GEV, /, /^See the plan/, 'Chart'].forEach((name) => press(name));
    for (const once of ['the first time', 'the second time']) {
      await loaded();
      expect([once, new Set(caught.splice(0)), says()]).toEqual([once, new Set(['this chart cannot be drawn']), ['The chart did not load']]);
      expect(cards()).toHaveLength(3);
      if (once === 'the second time') breakChart(false);
      press('Try again');
      expect(document.activeElement.getAttribute('aria-label')).toBe('Chart'); // the button is gone, the keyboard is still in the view
    }
    await loaded();
    expect([says(), has('Try again')]).toEqual([[], false]);
    expect(lastChart().ohlcvData).toEqual(chartModel(game.snapshot(), page(game, 'GEV'), '1D').bars);
  });

  it('says so when a stock has no candles yet', () => {
    const facts = show(PHONE, { startAt: 'monday' }).snapshot(), view = draw(ChartView, { facts: { ...facts, candles: () => [] }, page: pageModel(facts, 'GEV', START) });
    expect(said(view)).toMatch(/^No candles yet Patterns \d today Levels/);
    expect(has('Try again')).toBe(false);
  });

  it.each(SCREENS)('is not built anew while the seconds of a pick run, on %s', async (_, width) => {
    show(width, { startAt: 'draft' });
    if (width !== PHONE) press(/^GEV, /);
    press(/^See the plan for GEV/);
    if (width !== ROOMY) press('Chart');
    await loaded();
    const given = () => ['ohlcvData', 'rawData', 'levels', 'smaData', 'ruleMarks', 'priceLines'].map((name) => lastChart()[name]), first = given(), times = vi.fn();
    expect(first[0].length).toBeGreaterThan(20);
    for (let n = 0; n < 3; n += 1) { await wait(1000); given().forEach((value, k) => { if (value !== first[k]) times(k); }); }
    expect(all('[role="timer"]').map((el) => el.getAttribute('aria-label'))).toContain('42 seconds left');
    expect(times).not.toHaveBeenCalled();
  });

  it('is told everything in plain numbers and words, so it can be compared as text', () => {
    for (const startAt of ['draft', 'monday', 'check', 'wednesday']) {
      const facts = createSampleGame({ startAt }).snapshot();
      for (const symbol of ['GEV', 'MU', 'NRG', 'TSLA']) for (const timeframe of ['1D', '1W']) { const model = chartModel(facts, pageModel(facts, symbol, START), timeframe); expect(JSON.parse(JSON.stringify(model))).toEqual(model); }
    }
  });
});

// ── A stock's page ──────────────────────────────────────────────────────────

describe('a stock\'s page', () => {
  it('shows a move of 0.0% without an arrow and without a color', () => {
    const look = (way, words) => { const el = draw(Change, { change: { text: words, way } }); return [said(el), el.style.color]; };
    expect([look(1, '2.0%'), look(-1, '2.0%'), look(0, '0.0%')]).toEqual([['up 2.0%', C.up], ['down 2.0%', C.down], ['0.0%', C.ink2]]);
  });

  const open = (symbol) => { press(new RegExp(`^${symbol}, your `)); press(new RegExp(`^See .*${symbol}|^See (the|how|its)`)); };
  const views = () => inside(all('[aria-label="Views"]')[0], 'button').map((b) => `${said(b)}${b.getAttribute('aria-pressed') === 'true' ? ', on' : ''}`);

  it.each([
    ['a phone', PHONE, ['Analysis, on', 'Chart', 'BaggerBomb'], ['Analysis, on', 'Chart', 'BaggerBomb']],
    ['a small desktop', DOCKED, ['Analysis, on', 'Chart', 'BaggerBomb'], ['Analysis, on', 'Chart', 'BaggerBomb']],
    ['a desktop', ROOMY, ['Chart', 'BaggerBomb, on'], ['Chart, on', 'BaggerBomb']],
  ])('opens on the plan, and with room for two columns on its proof beside it: the bombs while the two argue about it. On %s', async (_, width, argued, quiet) => {
    const game = show(width, { startAt: 'check' }), { symbol } = tieModel(game.snapshot()), other = game.snapshot().lineup(0).find((s) => s !== symbol), shows = () => [/Ask about/.test(text()), /All levels/.test(text())];
    open(symbol);
    await loaded();
    expect([views(), shows()]).toEqual([argued, [true, width === ROOMY]]);
    key('Escape');
    open(other);
    await loaded();
    expect([views(), shows()]).toEqual([quiet, [true, false]]);
    press('BaggerBomb');
    expect(shows()).toEqual([width === ROOMY, true]);
  });

  it.each([['a phone', PHONE, 1], ['a small desktop', DOCKED, 1], ['a desktop', ROOMY, 2]])('has each view as a part that the keyboard can stand on and scroll, on %s', async (_, width, parts) => {
    show(width, { startAt: 'monday' });
    open('GEV');
    await loaded();
    const views = () => inside(dialog(), '[role="region"]').map((el) => [el.getAttribute('aria-label'), el.tabIndex, 'scroll' in el.dataset, el.contains(inside(el, 'button, [data-chart], [role="img"]')[0])]), part = (name) => [name, 0, true, true];
    expect(views()).toEqual(['Analysis', 'Chart'].slice(0, parts).map(part));
    for (const name of ['BaggerBomb', 'Chart']) { press(name); await loaded(); expect(views()).toEqual(['Analysis', name].slice(-parts).map(part)); }
  });

  it('each thing the coach checks has its yes or its no', () => {
    expect(said(draw(Checks, { checks: [{ text: 'Closed above its average', ok: true }, { text: 'Closed near its high', ok: false }] }))).toBe('Yes: Closed above its average No: Closed near its high');
  });

  it('says by itself that the two are writing a plan, and not where nobody does', () => {
    const plan = () => inside(dialog(), '[aria-label="The plan"]').map((el) => el.getAttribute('role'));
    show(PHONE, { startAt: 'draft' });
    press(/^COST, /);
    press('Make a plan for COST');
    expect(plan()).toEqual(['status']);
    reopen();
    show(PHONE, { startAt: 'wednesday' });
    press('Free agents');
    press(/^Sign NRG/);
    press(/^AMD, /);
    expect(plan()).toEqual([null]);
  });

  it.each(SCREENS)('of a rival\'s stock it tells what each bomb would pay them, on %s', async (_, width) => {
    show(width, { startAt: 'wednesday' });
    press(/^TSLA, Maya's Star/);
    press(/^Look closer/);
    await loaded();
    expect(inside(dialog(), '[aria-label="Maya\'s plan"]').map(said)).toEqual(['Maya\'s plan: Maya\'s plan We cannot see their plan. This is what it can do to us. BaggerBomb +89 Double Bagger +156 TenBagger +243']);
  });

  it.each(SCREENS)('keeps the Tab key to itself only where it covers everything, on %s', async (_, width) => {
    show(width, { startAt: 'monday' });
    open('GEV');
    await loaded();
    act(() => inside(dialog(), 'button').pop().focus());
    expect(key('Tab')).toBe(width === PHONE);
  });

  it.each(SCREENS)('says at its top which way the stock went, and whether it fits the direction, on %s', async (_, width) => {
    const game = show(width, { startAt: 'check' }), top = () => inside(dialog(), 'header')[0], way = () => inside(top(), '[role="img"]').filter((el) => /^(up|down)$/.test(el.getAttribute('aria-label'))).map((el) => [el.getAttribute('aria-label'), el.textContent, el.parentElement.style.color]);
    for (const symbol of ['GEV', 'MU', 'HOOD']) {
      open(symbol);
      await loaded();
      const { change, inDirection } = pageModel(game.snapshot(), symbol, START);
      expect([symbol, way()]).toEqual([symbol, [change.way > 0 ? ['up', '\u25b2', C.up] : ['down', '\u25bc', C.down]]]);
      expect([symbol, /your direction/.test(said(top()))]).toEqual([symbol, inDirection]);
      key('Escape');
      expect(dialog()).toBeUndefined();
      if (width === PHONE) expect(has('Close')).toBe(false); // the stock's sheet went when its page came
    }
    expect(['GEV', 'MU', 'HOOD'].map((s) => pageModel(game.snapshot(), s, START)).map((p) => [p.change.way, p.inDirection])).toEqual([[1, true], [-1, true], [1, false]]);
  });
});

// ── The keyboard ────────────────────────────────────────────────────────────

describe('a part of the screen that opens', () => {
  /** A part with its own buttons, and nothing else of the game. */
  function Part({ onClose, modal, names = ['one', 'two', 'three'] }) { const box = useRef(null); useDialog(box, onClose, modal); return <div ref={box} tabIndex={-1} data-at="part">{names.map((name) => <button key={name} type="button" data-at={name}>{name}</button>)}<button type="button" disabled>off</button></div>; }
  const at = () => document.activeElement.dataset.at, tabFrom = (name, shift = false) => { act(() => { document.querySelector(`[data-at="${name}"]`).focus(); }); return [key('Tab', { shift }), at()]; };

  it('takes the keyboard, and Escape closes it as it is now and goes no further', () => {
    const [first, second, outside] = [vi.fn(), vi.fn(), vi.fn()];
    draw(Part, { onClose: first });
    expect(at()).toBe('part');
    draw(Part, { onClose: second });
    document.addEventListener('keydown', outside);
    try { key('Escape'); expect([first, second, outside].map((f) => f.mock.calls.length)).toEqual([0, 1, 0]); key('a'); expect([second, outside].map((f) => f.mock.calls.length)).toEqual([1, 1]); } finally { document.removeEventListener('keydown', outside); }
  });

  it('keeps the Tab key going round inside while it lies over everything, and only then', () => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]); // jsdom lays nothing out
    draw(Part, { onClose: null });
    expect([tabFrom('one'), tabFrom('two'), tabFrom('three')]).toEqual([[false, 'one'], [false, 'two'], [true, 'one']]);
    expect([tabFrom('three', true), tabFrom('one', true), tabFrom('part', true)]).toEqual([[false, 'three'], [true, 'three'], [true, 'three']]);
    key('Escape'); // nothing to close: it stays
    draw(Part, { onClose: null, names: [] });
    expect(tabFrom('part')).toEqual([true, 'part']); // nowhere to go
    reopen();
    draw(Part, { onClose: null, modal: false });
    expect([tabFrom('three'), tabFrom('one', true), tabFrom('part', true)]).toEqual([[false, 'three'], [false, 'one'], [false, 'part']]);
  });

  it.each(SCREENS)('on %s', async (_, width) => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]);
    const wide = width !== PHONE, stays = (box = dialog()) => { expect(document.activeElement).toBe(box); act(() => { inside(box, 'button:not(:disabled)').pop().focus(); }); return [box.getAttribute('aria-modal'), key('Tab')]; }, ALONE = ['true', true], BESIDE = [null, false];
    show(width);
    press(/^Coach: /);
    expect(stays()).toEqual(wide ? BESIDE : ALONE);
    reopen();
    show(width, { startAt: 'monday' });
    press(/^GEV, /);
    press(/^See the plan/);
    await loaded();
    expect(stays()).toEqual(wide ? BESIDE : ALONE);
    key('Escape');
    if (wide) return;
    key('Escape');
    press(/^Huddle/);
    expect(stays(all('[aria-label="Huddle"]')[0])).toEqual(BESIDE); // the tabs over it stay in use
  });
});

describe('the place of the keyboard', () => {
  /** A small game: two buttons, a page with two more, and a button of the app beside it. */
  function Small({ page = true, outside = true, second = null }) {
    const box = useRef(null);
    useKeepPlace(box);
    const button = (name, more) => <button key={name} type="button" data-at={name} {...more}>{name}</button>;
    return <div>{outside && button('outside')}<div ref={box} tabIndex={-1} data-flagship data-at="game">{button('first')}{button('second', second)}{page && <div tabIndex={-1} data-at="page">{page !== 'empty' && [button('one'), button('two')]}</div>}</div></div>;
  }
  const at = () => document.activeElement.dataset.at ?? 'nowhere', go = (...names) => act(() => { names.forEach((name) => document.querySelector(`[data-at="${name}"]`).focus()); });

  it('goes to the part a button stood in when the button goes away, and without scrolling', () => {
    draw(Small);
    go('first', 'one');
    const focused = vi.spyOn(HTMLElement.prototype, 'focus');
    draw(Small, { page: 'empty' });
    expect([at(), focused.mock.calls]).toEqual(['page', [[{ preventScroll: true }]]]);
  });

  it('goes back to where it was before when the whole part goes away, however long the player was in it', () => {
    draw(Small);
    go('second', 'first', ...Array.from({ length: 25 }, () => ['one', 'two']).flat());
    draw(Small, { page: false });
    expect(at()).toBe('first');
  });

  it('also after a walk through seventy buttons of that part, one after the other', () => {
    const Long = ({ page = true }) => { const box = useRef(null); useKeepPlace(box); return <div ref={box} tabIndex={-1} data-flagship data-at="game"><button type="button" data-at="first">first</button>{page && <div tabIndex={-1} data-at="page">{Array.from({ length: 70 }, (_, n) => <button key={n} type="button" data-at={`n${n}`}>{n}</button>)}</div>}</div>; };
    draw(Long);
    go('first', ...Array.from({ length: 70 }, (_, n) => `n${n}`));
    draw(Long, { page: false });
    expect(at()).toBe('first');
  });

  it('passes over what is out of sight or switched off, and has the game itself when nothing else is left', () => {
    for (const second of [{ style: { visibility: 'hidden' } }, { disabled: true }]) { reopen(); draw(Small); go('first', 'second', 'two'); draw(Small, { page: false, second }); expect(at()).toBe('first'); }
    reopen();
    draw(Small);
    go('two');
    draw(Small, { page: false });
    expect(at()).toBe('game');
  });

  it('leaves somebody alone who clicked beside a button, or who was outside the game', () => {
    draw(Small);
    go('first');
    act(() => { document.activeElement.blur(); });
    draw(Small, { page: false });
    expect(at()).toBe('nowhere');
    go('outside');
    draw(Small, { page: false, outside: false });
    expect(at()).toBe('nowhere');
  });

  it('is noted only while the game is there', () => {
    const [on, off] = [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')], notes = (spy) => spy.mock.calls.filter(([name]) => name === 'focusin').map(([, f]) => f);
    draw(Small);
    render(null);
    expect(notes(on)).toHaveLength(1);
    expect(notes(off)).toEqual(notes(on));
  });
});

describe('what scrolls', () => {
  it.each(SCREENS)('can be read to its end with the keyboard, also where there is nothing to press, on %s', (_, width) => {
    show(width, { startAt: 'wednesday' });
    const box = () => { const el = document.querySelector('main [data-scroll]'); return [el.tabIndex, el.getAttribute('role'), el.getAttribute('aria-label')]; };
    for (const tab of ['Match', 'Lineup', 'Free agents']) { press(tab); expect([tab, box()]).toEqual([tab, [-1, null, null]]); }
    press('Group');
    expect(box()).toEqual([0, 'region', 'Group']);
  });

  it.each(SCREENS)('holds what is placed inside it, so that no hidden word makes the game longer than the window, on %s', async (_, width) => {
    const loose = () => all('[data-scroll]').filter((el) => !/relative|absolute/.test(getComputedStyle(el).position)).length, at = (startAt, ...names) => { show(width, { startAt }); const found = [[startAt, loose()]]; for (const name of names) { press(name); found.push([String(name), loose()]); } reopen(); return found; };
    const found = [...at('loadout', /^Coach: .*Change it$/), ...at('loadout', /^Direction: .*Change it$/), ...at('draft', /^MU, /), ...at('wednesday', 'Lineup', 'Free agents', 'Group', ...(width === PHONE ? [/^Huddle/] : []), 'Plans', 'Record')];
    show(width, { startAt: 'wednesday' });
    press(/^GEV, your Star/);
    press(/^See the plan/);
    await loaded();
    expect([...found, ['page', loose()]].filter(([, n]) => n > 0)).toEqual([]);
  });
});

describe('a stock tapped on a phone', () => {
  const sheet = () => all('section').find((el) => /^(GEV|MU)\b/.test(el.getAttribute('aria-label') ?? ''));

  it('is put back by Escape', () => {
    show(PHONE, { startAt: 'monday' });
    press('GEV, your Star');
    expect(has('See the plan, GEV')).toBe(true);
    key('ArrowDown');
    expect(has('See the plan, GEV')).toBe(true);
    key('Escape');
    expect(has('See the plan, GEV')).toBe(false);
  });

  it('says its plan for the day the player looks at', () => {
    show(PHONE, { startAt: 'check' });
    ['Lineup', /^MU, Core/].forEach((name) => press(name));
    expect(said(sheet())).not.toContain('Tuesday');
    [/^MU, Core/, 'Tue', /^MU, /].forEach((name) => press(name));
    expect(said(sheet())).toContain('Tuesday\'s plan');
  });
});

// ── The Huddle's plans, and what the player brings ──────────────────────────

describe('what the Huddle says about the week', () => {
  const dots = () => inside(all('[aria-label="When they need you this week"]')[0], '[aria-hidden]').map((dot) => dot.style.background === C.teal && dot.style.border.endsWith(C.teal));

  it('a full dot is behind the player', () => {
    for (const [startAt, done] of [['monday', [false, false, false]], ['wednesday', [true, false, false]]]) {
      reopen();
      show(ROOMY, { startAt });
      press('Plans');
      expect([startAt, dots()]).toEqual([startAt, done]);
    }
    press('Free agents');
    press(/^Sign /);
    press('Plans');
    expect(dots()).toEqual([true, true, false]);
  });

  it.each(SCREENS)('each line of the log has a dot for everybody who had a hand in it, on %s', (_, width) => {
    show(width, { startAt: 'wednesday' });
    if (width === PHONE) press(/^Huddle\. /);
    const inks = [['Shadow', C.shadow], ['Coach', C.coach], ['you', C.you]], lines = inside(document.querySelector('[aria-label="What the team did"]'), 'li');
    const dots = lines.map((li) => inside(li, 'span').filter((el) => el.style.width === '10px' && el.style.borderRadius === '50%').map((el, k) => el.style.background === inks[k][1]));
    const names = lines.map((li) => /\(([^)]*)\)$/.exec(li.textContent)?.[1].split(', ') ?? []);
    expect(dots).toEqual(names.map((of) => inks.map(([name]) => of.includes(name))));
    expect(new Set(names.map((of) => of.join())).size).toBeGreaterThan(1);
  });

  it('one dial for all seven counts from tomorrow once today\'s plans are done', () => {
    const game = createSampleGame({ startAt: 'check' });
    game.act.answer('shadow'); // he banks GEV
    const facts = game.snapshot(), line = (day) => { draw(PlansPart, { facts: { ...facts, lineup: () => day, ours: () => [] }, on: {} }); return text().includes('Today is done. This counts from Tuesday.'); };
    expect([facts.phase, line(['GEV']), line(['GEV', 'MU'])]).toEqual(['open', true, false]);
  });

  it.each([['a phone', LoadoutPage], ['a desktop', WideLoadout]])('each of the two comes with their own weeks won and lost, on %s', (_, Loadout) => {
    const facts = createSampleGame().snapshot(), { you } = facts.seats;
    draw(Loadout, { facts: { ...facts, recordOf: (seat) => (seat === you ? { wins: 4, losses: 1 } : { wins: 0, losses: 5 }) }, calm: true, roomy: true, on: {} });
    const at = ['You and the Trend Follower', '4\u20131', '0\u20135', 'Maya and the Contrarian'].map((what) => text().indexOf(what));
    expect(at).not.toContain(-1);
    expect(at).toEqual(at.toSorted((a, b) => a - b)); // each record beside its own team
  });
});

// ── What stands around every page ───────────────────────────────────────────

describe('the frame of every page', () => {
  const LINE = 'Sample week. Prices and results are made up.';
  /** The line that says so, and that nothing stands over it: it is the first thing in the game, or on the page that covers the game. */
  const line = () => { const notes = all('[role="note"]'), [first] = all('[data-flagship] *').filter((el) => el.tagName !== 'STYLE' && el.textContent); return [notes.map((el) => el.textContent), !!first && (first === notes[0] || first.contains(notes[0]))]; };

  it.each(SCREENS)('the preview says on top of each of them that it is a sample, on %s', async (_, width) => {
    window.innerWidth = width;
    const phone = width === PHONE, stops = [];
    const look = (stop) => { stops.push([stop, ...line()]); }, at = async (...names) => { for (const name of names) press(name); await loaded(); look(String(names[names.length - 1])); };
    render(<FlagshipPreview />);
    look('the page before the draft');
    await at(/^Coach: /);
    key('Escape');
    await at(/^Direction: /);
    key('Escape');
    await at('Enter the draft');
    await until(() => has(/^Draft /));
    look('the draft, on the player\'s pick');
    if (phone) await at(buttons(/^See the plan for /)[0]); else await at(buttons(/, /)[0], /^See the plan/);
    key('Escape');
    reopen();
    render(<FlagshipPreview startAt="check" />);
    for (const tab of ['Lineup', 'Free agents', 'Group', ...(width === ROOMY ? [] : ['Cup']), 'Match']) await at(tab);
    await at('GEV, your Star');
    await at(/^See the|^See how/);
    key('Escape');
    if (phone) key('Escape');
    if (phone) await at(/^Huddle\. /);
    for (const part of ['Plans', 'Record', 'Now']) await at(part);
    expect(stops.length).toBeGreaterThan(14);
    expect(stops).toEqual(stops.map(([stop]) => [stop, [LINE], true]));
  });

  it('a game that is no sample says nothing there', () => {
    show(PHONE, { startAt: 'monday' });
    expect(all('[role="note"]')).toEqual([]);
    press(/^GEV, /);
    press(/^See the plan/);
    expect(all('[role="note"]')).toEqual([]);
  });

  it('a page over everything covers the whole window, and stands in its middle where that is wider than a phone', () => {
    show(PHONE, { startAt: 'monday' });
    [/^GEV, /, /^See the plan/].forEach((name) => press(name));
    const page = dialog(), [inner, ...others] = page.children;
    expect([page.style.position, page.style.inset, page.style.maxWidth, page.style.background]).toEqual(['fixed', '0px', '', C.ground]);
    expect(others).toEqual([]);
    expect([inner.style.maxWidth, inner.style.margin, inner.style.height]).toEqual([`${ROOM.phone}px`, '0px auto', '100%']);
  });

  it('on a phone the game stands over what the app puts above its bar, and leaves a wide window as it is', () => {
    const layer = () => document.querySelector('[data-flagship]').style.zIndex;
    show(PHONE, { startAt: 'monday' });
    expect(layer()).toBe('50'); // the app's Season strip has 49 (src/App.jsx), its bar 50 and comes later
    reopen();
    show(ROOMY, { startAt: 'monday', bar: false });
    expect(layer()).toBe('');
  });

  it.each(SCREENS)('the figures a page lies over stop moving until it is gone, on %s', async (_, width) => {
    const phone = width === PHONE, moving = (el) => inside(el, '[data-figure][data-rate="half"]'), paused = (el) => moving(el).filter((f) => f.dataset.paused).length, game = () => document.querySelector('[data-flagship]');
    show(width, { startAt: 'loadout' });
    const all1 = moving(game()).length;
    expect([all1 > 0, paused(game())]).toEqual([true, 0]);
    press(/^Coach: /);
    const sheet = phone ? dialog() : null;
    expect(paused(game())).toBe(all1);
    if (phone) expect([moving(sheet).length > 0, paused(sheet)]).toEqual([true, 0]);
    key('Escape');
    expect(paused(game())).toBe(0);
    reopen();
    show(width, { startAt: 'monday' });
    const all2 = moving(game()).length;
    press(/^GEV, /);
    press(/^See the plan/);
    await loaded();
    expect(paused(game())).toBe(phone ? all2 : 0); // a desktop shows the page beside them
    key('Escape');
    expect(paused(game())).toBe(0);
  });
});

// ── What the game is asked for from outside ─────────────────────────────────

describe('for somebody who wants less motion', () => {
  it.each(SCREENS)('nothing on the screen moves by itself, on %s', async (_, width) => {
    const look = async (calm) => {
      reopen();
      show(width, { startAt: 'check', calm });
      if (width === PHONE) press(/^Huddle/);
      const marks = [document.querySelector('[data-flagship]').dataset.calm], moving = new Set(inside(document.body, '[data-figure]').map(({ dataset: { rate, calm: still } }) => `${rate} ${still}`));
      press(/^See the plan for /);
      await loaded();
      if (width === PHONE) marks.push(dialog().dataset.calm); // it lies outside the game's own box
      return { marks, moving: [...moving].sort() };
    };
    const both = (is) => (width === PHONE ? [is, is] : [is]);
    expect(await look(true)).toEqual({ marks: both('true'), moving: ['still true', 'still undefined'] }); // the small ones are pictures for everybody
    expect(await look(false)).toEqual({ marks: both(undefined), moving: ['half undefined', 'still undefined'] });
  });
});

describe('a game whose clock nobody plays', () => {
  it.each(SCREENS)('shows the time and no button, on %s', (_, width) => {
    window.innerWidth = width;
    const sample = createSampleGame({ startAt: 'monday' }), game = { ...sample, act: { ...sample.act, play: undefined } };
    render(<FlagshipGame game={game} />);
    expect(text()).toContain('Mon 9:10 AM');
    expect(has(/9:10 AM/)).toBe(false);
    expect(text()).not.toMatch(/the clock to play/);
    sound(game);
  });
});

describe('the preview of the sample week', () => {
  it('starts where whoever shows it says', () => {
    window.innerWidth = PHONE;
    render(<FlagshipPreview startAt="wednesday" />);
    expect(has(/^Wed 8:30 AM/)).toBe(true);
  });

  it('names at the foot of a stock\'s page what stands there in the app, and a game of its own does not', () => {
    const foot = () => { press(/^GEV, your Star/); press(/^See the/); return text().includes('What\'s moving, Ranks, Smart Money and Sector follow here, as today.'); };
    window.innerWidth = PHONE;
    render(<FlagshipPreview startAt="monday" />);
    expect(foot()).toBe(true);
    show(PHONE, { startAt: 'monday' });
    expect(foot()).toBe(false);
  });
});
