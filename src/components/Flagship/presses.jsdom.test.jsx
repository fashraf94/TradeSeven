// @vitest-environment jsdom
//
// src/components/Flagship/presses.jsdom.test.jsx
//
// EVERY PRESS DOES WHAT IT SAYS. One test for each kind of button in the game:
// it is pressed by its name, on a phone and on a desktop, and what is different
// afterwards is read from the week itself or from the screen. The way through a
// whole week stands in FlagshipGame.jsdom.test.jsx; what the marks mean, and
// what the game does by itself, in screens.jsdom.test.jsx.

import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { DOCKED, PHONE, ROOMY, SCREENS, all, buttons, dialog, has, isOn, key, lastChart, loaded, onScreen, over, press, render, reopen, said, scrolls, seen, show, showAs, sound, text, touch, until, wait } from './__fixtures__/onScreen.js';
import { coachOf } from '../../flagship/coaches.js';
import { LOADOUT } from '../../flagship/sample/people.js';

onScreen();

const ALL = [PHONE, DOCKED, ROOMY], WIDE = [DOCKED, ROOMY];
/** Only a phone has to open it; on a desktop it stands beside everything. */
const HUDDLE = /^Huddle\. /;

/** One kind of press on some of the three screens. Whatever it did, the screen still has to hold together. */
const on = (widths, what, run) => it.each(SCREENS.filter(([, width]) => widths.includes(width)))(`${what}, on %s`, async (_, width) => { sound(await run(width)); });

/** Opens the game where a test begins and presses the way there. A start of three words is another team's: its coach, its push and its direction. */
function go(width, start, ...names) {
  const game = Array.isArray(start) ? showAs(width, ...start) : show(width, typeof start === 'string' ? { startAt: start } : start);
  names.forEach((name) => { if (name !== HUDDLE || width === PHONE) press(name); });
  return game;
}
/** Whose page or sheet is open. */
const opened = () => dialog()?.getAttribute('aria-label');
/** The words of the buttons that are on in a named group. */
const onIn = (group) => buttons().filter((b) => b.closest('[role="group"]')?.getAttribute('aria-label') === group && b.getAttribute('aria-pressed') === 'true').map(said);

describe('what the player brings', () => {
  on([PHONE, ROOMY], 'a coach comes with its own two habits, and counts once it is used', (width) => {
    const game = go(width, 'loadout', /^Coach: /, 'Speculator'), { starts, habits } = coachOf('degen');
    expect(onIn('Two habits')).toEqual(habits.filter((h) => starts.includes(h.id)).map((h) => `${h.name} ${h.line}`));
    press('Use this coach');
    expect(dialog()).toBeUndefined();
    expect(game.snapshot().loadout).toEqual({ ...LOADOUT, coach: 'degen', habits: [...starts] });
    expect(has(/^Coach: Speculator/)).toBe(true);
    return game;
  });

  on([PHONE, ROOMY], 'how hard it pushes and its habits are the player\'s, and one habit too few waits', (width) => {
    const game = go(width, 'loadout', /^Coach: /);
    expect(has('Keep this coach')).toBe(true);
    press('Aggressive');
    expect(onIn('How hard it pushes')).toEqual(['Aggressive']);
    expect(has('Use this coach')).toBe(true);
    press(/^Confirm First/);
    expect(isOn(/^Confirm First/)).toBe(false);
    expect(buttons('Pick one more habit')[0].disabled).toBe(true);
    press(/^Strongest Sectors/);
    expect(isOn(/^Strongest Sectors/)).toBe(true);
    press(coachOf(LOADOUT.coach).name); // it is picked already: the two habits stay as the player wants them
    expect([isOn(/^Strongest Sectors/), isOn(/^Confirm First/)]).toEqual([true, false]);
    press('Use this coach');
    expect(game.snapshot().loadout).toEqual({ ...LOADOUT, push: 'aggressive', habits: ['TF-04', 'TF-03'] });
    return game;
  });

  on([PHONE, ROOMY], 'another direction is equipped', (width) => {
    const game = go(width, 'loadout', /^Direction: /);
    expect(opened()).toBe('Your direction');
    expect(onIn('Your directions')).toEqual([expect.stringMatching(/^Data center power/)]);
    press(/^Shoppers/);
    expect(onIn('Your directions')).toEqual([expect.stringMatching(/^Shoppers/)]);
    press('Equip Shoppers');
    expect(dialog()).toBeUndefined();
    expect(game.snapshot().loadout).toEqual({ ...LOADOUT, direction: 'shop' });
    return game;
  });

  on([PHONE, ROOMY], 'Escape puts a sheet away, and nothing has changed', (width) => {
    const game = go(width, 'loadout');
    for (const [sheet, name, pick] of [[/^Coach: /, 'Your coach', 'Contrarian'], [/^Direction: /, 'Your direction', /^Steady/]]) {
      press(sheet);
      expect(opened()).toBe(name);
      press(pick);
      key('Escape');
      expect(dialog()).toBeUndefined();
    }
    expect(game.snapshot().loadout).toEqual(LOADOUT);
    return game;
  });

  on([PHONE, ROOMY], 'next week\'s loadout opens the way it was left, and this week keeps its own', (width) => {
    const game = go(width, 'monday', HUDDLE, 'Plans', /^Coach for next week/, 'Contrarian', 'Use this coach', /^Direction for next week/, /^Shoppers/, 'Equip Shoppers');
    expect(game.snapshot().state.nextLoadout).toMatchObject({ coach: 'contrarian', direction: 'shop' });
    expect(game.snapshot().loadout).toEqual(LOADOUT);
    press(/^Coach for next week: Contrarian/);
    expect(onIn('Which coach')).toEqual(['Contrarian']);
    expect(has('Keep this coach')).toBe(true);
    press('Close');
    press(/^Direction for next week: Shoppers/);
    expect(onIn('Your directions')).toEqual([expect.stringMatching(/^Shoppers/)]);
    press('Close');
    return game;
  });
});

describe('the draft', () => {
  const openRows = () => buttons().filter((b) => b.closest('li') && (b.getAttribute('aria-expanded') ?? b.getAttribute('aria-pressed')) === 'true').map((b) => said(b).split(',')[0]);

  on(ALL, 'a stock is drafted from its card, from the board or from its own page, and whatever was open closes', (width) => {
    let game = null;
    for (const [symbol, ...way] of [['GEV', 'Draft GEV'], ['VST', /^VST, /, 'Draft VST'], ['GEV', 'See the plan for GEV', /^Draft GEV/]]) {
      if (game) reopen();
      game = go(width, 'draft', ...way);
      expect(game.snapshot().state).toMatchObject({ chosen: [2] });
      expect(game.snapshot().state.picks[2]).toBe(symbol);
      expect(openRows()).toEqual([]);
      expect(opened()).toBe(width === PHONE ? 'The draft' : undefined);
    }
    return game;
  });

  on(ALL, 'a row of the board opens, and a second press closes it', (width) => {
    const game = go(width, 'draft', /^VST, /);
    expect(openRows()).toEqual(['VST']);
    press(/^MU, /);
    expect(openRows()).toEqual(['MU']);
    press(/^MU, /);
    expect(openRows()).toEqual([]);
    return game;
  });

  on(WIDE, 'the Huddle talks about a stock of the board until the player goes back to what the two want', (width) => {
    const game = go(width, 'draft');
    expect(has('Back to what they want')).toBe(false);
    for (const back of [() => press('Back to what they want'), () => key('Escape')]) {
      press(/^VST, /);
      expect([has('Draft VST'), has('Draft GEV')]).toEqual([true, false]);
      back();
      expect([has('Draft VST'), has('Draft GEV')]).toEqual([false, true]);
    }
    return game;
  });

  on(WIDE, 'a page opens over the board, and Escape closes the page before it puts the stock back', async (width) => {
    const game = go(width, 'draft', /^VST, /, 'See the plan, VST');
    await loaded();
    expect(opened()).toBe('VST, Vistra');
    expect(has(/^MU, Micron/)).toBe(false);
    key('Escape');
    expect(dialog()).toBeUndefined();
    expect(openRows()).toEqual(['VST']);
    press(/^See the plan for VST/); // the ring in the Huddle opens it too
    expect(opened()).toBe('VST, Vistra');
    act(() => buttons('Back to what they want')[0].focus()); // Escape is the page's as long as one is open: in the Huddle beside it, it puts nothing back
    key('Escape');
    expect([opened(), has('Back to what they want')]).toEqual(['VST, Vistra', true]);
    return game;
  });

  on(ALL, 'the two write a plan for a stock of the board that has none', async (width) => {
    const game = go(width, 'draft', /^COST, /, width === PHONE ? 'Make a plan for COST' : 'Make a plan');
    expect(opened()).toBe(width === PHONE ? 'COST, Costco' : undefined);
    expect(game.snapshot().hasPlan('COST')).toBe(false);
    await wait(2200);
    expect(game.snapshot().hasPlan('COST')).toBe(true);
    press(/^Draft COST/);
    expect(game.snapshot().state.picks[2]).toBe('COST');
    return game;
  });

  on(ALL, 'while they write it their button says so, and the one that drafts stays where the finger knows it', async (width) => {
    const game = go(width, 'draft', /^COST, /), both = () => buttons(/^(Make a plan$|Writing|Draft COST|Wait)/).map((b) => [said(b), b.disabled]);
    if (width === PHONE) press('Make a plan for COST'); else { expect(both()).toEqual([['Make a plan', false], ['Draft COST', false]]); press('Make a plan'); }
    expect(both()).toEqual([['Writing the plan...', true], ['Draft COST', false]]);
    await until(() => game.snapshot().hasPlan('COST'));
    expect(both()).toEqual([[width === PHONE ? 'Draft COST with this plan' : 'Draft COST', false]]);
    return game;
  });

  on(ALL, 'a plan of the board is played bolder before its stock is drafted, and taken back', async (width) => {
    const game = go(width, 'draft', /^VST, /, /^See the plan(,| for) VST/), plan = () => [game.snapshot().styleAt('VST'), has('Undo'), text().includes('Changed by you')];
    await loaded();
    expect(plan()).toEqual(['balanced', false, false]);
    press(/^Bold, /);
    expect(plan()).toEqual(['bold', true, true]);
    press('Undo');
    expect(plan()).toEqual(['balanced', false, false]);
    return game;
  });

  on(ALL, 'while the others pick nobody can draft', (width) => {
    const game = go(width, 'draft', 'Draft GEV', /^VST, /);
    for (const name of [/^(Draft|Wants|Wait)/, 'Drafting...']) expect(buttons(name).map((b) => b.disabled)).toEqual(buttons(name).map(() => true));
    expect(buttons(/^(Draft|Wants|Wait)/).length).toBeGreaterThan(1);
    return game;
  });

  on(ALL, 'the team finishes the draft when the player leaves it to them, and the match follows with the first line of help', async (width) => {
    const game = go(width, 'draft', /^VST, /, 'Let the team finish my draft');
    expect(openRows()).toEqual([]);
    await until(() => has('Go to your match'));
    expect(game.snapshot().state).toMatchObject({ chosen: [], stage: 'draft' });
    press('Go to your match');
    expect(game.snapshot().stage).toBe('week');
    expect(text()).toContain('the clock to play the day');
    return game;
  });
});

describe('a stock on Match', () => {
  on(ALL, 'is put back by a second press, by its cross or by Escape', (width) => {
    const game = go(width, 'monday');
    for (const back of [() => press('GEV, your Star'), () => press(width === PHONE ? 'Close' : 'Stop looking at GEV'), () => key('Escape')]) {
      press('GEV, your Star');
      expect(isOn('GEV, your Star')).toBe(true);
      expect(has('See the plan, GEV')).toBe(true);
      back();
      expect(isOn('GEV, your Star')).toBe(false);
      expect(has('See the plan, GEV')).toBe(false);
    }
    return game;
  });

  on(WIDE, 'stays in the Huddle when Escape is pressed there beside its open page', async (width) => {
    const game = go(width, 'monday', 'GEV, your Star', 'See the plan, GEV');
    await loaded();
    expect(opened()).toMatch(/^GEV, /);
    act(() => buttons('Stop looking at GEV')[0].focus());
    key('Escape');
    expect([!!opened(), has('Stop looking at GEV')]).toEqual([true, true]);
    return game;
  });

  on(ALL, 'says whose it is', (width) => {
    const game = go(width, 'monday', 'TSLA, Maya\'s Star');
    expect(isOn('TSLA, Maya\'s Star')).toBe(true);
    expect(has('Bold')).toBe(false); // their plan is not ours to change
    press('Look closer, TSLA');
    expect(opened()).toBe('TSLA, Tesla');
    return game;
  });

  on(ALL, 'is played bolder from where it was pressed', (width) => {
    const game = go(width, 'monday', 'MU, your Core');
    expect(onIn('How bold the plan is')).toEqual(['Balanced']);
    press('Bold');
    expect(game.snapshot().styleAt('MU')).toBe('bold');
    expect(onIn('How bold the plan is')).toEqual(['Bold']);
    return game;
  });

  on(ALL, 'is no longer picked once the week has moved on', async (width) => {
    const game = go(width, 'monday', /9:10 AM/);
    await until(() => game.snapshot().started);
    press(/^MU, your Core/);
    expect(isOn(/^MU, your Core/)).toBe(true);
    await until(() => game.snapshot().phase === 'check');
    expect(isOn(/^MU, your Core/)).toBe(false);
    return game;
  });
});

describe('the lineup', () => {
  on(ALL, 'two stocks trade places, and back', (width) => {
    const game = go(width, 'monday', 'Lineup', /^GEV, Star/, /^MU, Core.*trade places with it/), stars = () => game.snapshot().lineup(0).slice(0, 2);
    expect(stars()).toEqual(['MU', 'RCL']);
    press('Undo');
    expect(stars()).toEqual(['GEV', 'RCL']);
    press(/^GEV, Star/);
    press(/^GEV, Star.*picked up/); // a second press puts it down
    expect(has(/picked up/)).toBe(false);
    return game;
  });

  on(ALL, 'a stock nobody studied cannot be a Star, and Shadow reads up on it', (width) => {
    const game = go(width, 'monday', 'Lineup', /^GEV, Star/, /^HOOD, Support/);
    expect(game.snapshot().lineup(0).slice(0, 2)).toEqual(['GEV', 'RCL']);
    press('Dig deeper on HOOD');
    expect(game.snapshot().study).toHaveProperty('HOOD');
    expect(has('Dig deeper on HOOD')).toBe(false);
    expect(has('See the plan, HOOD')).toBe(false); // the stock is put back with it
    return game;
  });

  on(ALL, 'a stock whose day has started is looked at, not picked up', (width) => {
    const game = go(width, 'check', 'Lineup', /^MU, Core/);
    expect(has(/picked up/)).toBe(false);
    expect(has('See the plan, MU')).toBe(true);
    press(/^MU, Core/);
    expect(has('See the plan, MU')).toBe(false);
    return game;
  });

  on(ALL, 'today or tomorrow is the player\'s to pick, and tomorrow\'s places can still change', (width) => {
    const game = go(width, 'check', 'Lineup');
    expect(onIn('Which day')).toEqual(['Mon']);
    press('Tue');
    expect(onIn('Which day')).toEqual(['Tue']);
    press(/^GEV, Star/);
    press(/^MU, Core/);
    expect(game.snapshot().lineup(1).slice(0, 2)).toEqual(['MU', 'RCL']);
    press(/^MU, Star/); // picked up, and its plan is tomorrow's
    expect(has('See the plan, MU')).toBe(true);
    expect(text()).toContain('Tuesday');
    press('Mon');
    expect(onIn('Which day')).toEqual(['Mon']);
    expect(has(/^GEV, Star/)).toBe(true);
    return game;
  });

  on(ALL, 'a page leads to it with its stock picked up, for the next day once today\'s places are locked', (width) => {
    let game = go(width, 'monday', 'MU, your Core', 'See the plan, MU', 'Move it in Monday\'s lineup');
    expect(dialog()).toBeUndefined();
    expect(has(/^MU, Core.*picked up/)).toBe(true);
    press(/^GEV, Star/);
    expect(game.snapshot().lineup(0)[0]).toBe('MU');
    reopen();
    game = go(width, { startAt: 'check', calm: true }, HUDDLE, /^Side with Coach/, ...(width === PHONE ? ['Close the Huddle'] : []), /^MU, your Core/, /^See .*, MU$/, 'Move it in Tuesday\'s lineup');
    expect(onIn('Which day')).toEqual(['Tue']);
    expect(has(/^MU, Support.*picked up/)).toBe(true); // it fell hard on Monday
    return game;
  });
});

describe('the free agents', () => {
  /** The stock on the card. */
  const card = () => all('section[tabindex="-1"]')[0].getAttribute('aria-label');

  on(ALL, 'a question brings other stocks, and two of them make both agents look first', async (width) => {
    const game = go(width, 'monday', 'Free agents', /^CEG, /);
    expect(card()).toBe('CEG, Constellation Energy');
    press('Who is moving?');
    expect(isOn('Who is moving?')).toBe(true);
    expect(card()).not.toBe('CEG, Constellation Energy'); // the stock that was looked up gives way to the answer
    press('How can we protect our lead?');
    expect(text()).toContain('Looking at');
    expect(has(/^Sign /)).toBe(false);
    await wait(1400);
    expect(isOn('How can we protect our lead?')).toBe(true);
    expect(text()).not.toContain('Looking at');
    return game;
  });

  on(ALL, 'so does a stock the Huddle led to, also once the team itself finds another one', (width) => {
    const game = go(width, ['contrarian', 'aggressive', 'shop'], /9:10 AM/, HUDDLE, 'Say nothing and Coach decides', /4:00 PM/, 'Look at GEV', /Start Wednesday$/), facts = game.snapshot();
    expect([facts.day, facts.answer().shadow, card()]).toEqual([4, 'MU', 'GEV, GE Vernova']);
    return game;
  });

  on(ALL, 'the stock the player put on the card stays there, whatever they open over it and however the days go, until they sign it', async (width) => {
    const game = go(width, 'monday', 'Free agents', /^CEG, /), shown = [], huddle = width === PHONE ? [HUDDLE, 'Close the Huddle'] : ['Plans', 'Now'];
    const look = (...names) => { names.forEach((name) => press(name)); shown.push(card()); }, at = async (day, phase) => { await until(() => game.snapshot().day === day && game.snapshot().phase === phase); look(); };
    look('See the plan for CEG', /^Close/); // its own page, and back
    look(/^HOOD, Ours/, /^Close/); // the page of one of ours
    look(...huddle);
    look(/Start Monday$/);
    await at(0, 'check');
    look(...(width === PHONE ? [HUDDLE, /^Side with Coach/, 'Close the Huddle'] : [/^Side with Coach/]));
    await at(0, 'after');
    look(/Go to Wednesday$/);
    await at(2, 'before');
    expect(shown).toEqual(Array(9).fill('CEG, Constellation Energy'));
    look('Make a plan'); // Monday's plan is gone, and the two wrote Wednesday's for others
    await until(() => has(/^Sign CEG, drop/));
    look();
    expect(shown.slice(9)).toEqual(Array(2).fill('CEG, Constellation Energy'));
    press(/^Sign CEG, drop/);
    expect(game.snapshot().signed.symbol).toBe('CEG');
    return game;
  });

  on(ALL, 'the player\'s own stock gives the card back to the team\'s once they ask something, leave the tab or put it back', (width) => {
    const game = go(width, 'monday', 'Free agents'), team = card(), mine = () => { press(/^CEG, /); expect(card()).toBe('CEG, Constellation Energy'); };
    mine();
    press('Who beats ours?');
    expect(card()).toBe(team);
    mine();
    ['Group', 'Free agents'].forEach((name) => press(name));
    expect(card()).toBe(team);
    for (const back of [() => key('Escape'), ...(width === PHONE ? [] : [() => press('Stop looking at CEG')])]) {
      for (const way of [[], ['See the plan for CEG', /^Close/]]) { // its own page was open in between, or not
        mine();
        way.forEach((name) => press(name));
        back();
        expect([card(), has('Stop looking at CEG')]).toEqual([team, false]);
      }
    }
    return game;
  });

  on(ALL, 'Escape closes what lies over the card, or nothing, before it puts the stock back', (width) => {
    const game = go(width, 'monday', 'Free agents', /^CEG, /, width === PHONE ? HUDDLE : 'See the plan for CEG'), under = () => document.querySelector('main section[tabindex="-1"]')?.getAttribute('aria-label');
    act(() => buttons(/Start Monday$/)[0].focus()); // the clock stands over both, on a desktop in the Huddle's own column
    key('Escape');
    expect(has(width === PHONE ? 'Close the Huddle' : /^Close/)).toBe(true);
    press(width === PHONE ? 'Close the Huddle' : /^Close/);
    expect([card(), under()]).toEqual(Array(2).fill('CEG, Constellation Energy'));
    return game;
  });

  on(ALL, 'the other agent\'s stock, and who makes room for it, are one press away', (width) => {
    const game = go(width, 'monday', 'Free agents', 'Coach says PWR');
    expect([isOn('Coach says PWR'), isOn('Shadow says NRG')]).toEqual([true, false]);
    press('Shadow says NRG');
    press('RCL Another option');
    expect([isOn('RCL Another option'), isOn('HOOD Shadow\'s choice')]).toEqual([true, false]);
    press('Sign NRG, drop RCL');
    expect(game.snapshot().signed).toMatchObject({ symbol: 'NRG', drop: 'RCL' });
    return game;
  });

  on(ALL, 'a stock joins as bold as its plan was made, from its own page or from the card', (width) => {
    let game = null;
    for (const way of [[], [/^Close/]]) {
      if (game) reopen();
      game = go(width, 'monday', 'Free agents', 'See the plan for NRG', /^Balanced, /, ...way, 'Sign NRG, drop HOOD'); // Coach wrote it bold
      expect(game.snapshot().signed).toMatchObject({ symbol: 'NRG', drop: 'HOOD' });
      expect(game.snapshot().styleAt('NRG')).toBe('balanced');
    }
    return game;
  });

  on(ALL, 'a stock of the list goes up to the card, and so does the player; one of ours opens its own page', (width) => {
    const game = go(width, 'monday', 'Free agents');
    scrolls.length = 0;
    press(/^CEG, /);
    expect(document.activeElement.getAttribute('aria-label')).toBe('CEG, Constellation Energy');
    expect(scrolls.map(({ how, el, to }) => [how, el.hasAttribute('data-scroll'), to.behavior])).toEqual([['scrollTo', true, 'smooth']]);
    press(/^HOOD, Ours/);
    expect(opened()).toBe('HOOD, Robinhood');
    return game;
  });

  on(ALL, 'a stock of the list that has no plan says so, also to a screen reader', (width) => {
    const game = go(width, 'monday', 'Free agents'), shown = buttons().filter((row) => row.textContent.includes('+ Plan'));
    expect(shown.length).toBeGreaterThan(0);
    expect(buttons(/, no plan yet/)).toEqual(shown);
    return game;
  });

  on(ALL, 'once the week\'s signing is made, every stock of the list opens its own page', (width) => {
    const game = go(width, 'monday', 'Free agents', 'Sign NRG, drop HOOD', /^CEG, /);
    expect(opened()).toBe('CEG, Constellation Energy');
    expect(text()).toContain('Your one signing is used');
    return game;
  });

  on(ALL, 'the two write a plan for a stock that has none', async (width) => {
    const game = go(width, 'wednesday', 'Free agents', /^AMD, /, 'Make a plan');
    expect(dialog()).toBeUndefined();
    await wait(2200);
    expect(game.snapshot().hasPlan('AMD')).toBe(true);
    expect(card()).toMatch(/^AMD/);
    return game;
  });

  on(ALL, 'a plan that waits for its price can be watched, and let go again', (width) => {
    const game = go(width, ['contrarian', 'measured', 'power'], 'Free agents');
    for (const way of [[], ['See the plan for NRG']]) {
      way.forEach(press);
      press('Tell me when it starts');
      expect(game.snapshot().state.watching.NRG).toBe(true);
      expect(isOn('Watching it')).toBe(true);
      press('Watching it');
      expect(game.snapshot().state.watching.NRG).toBe(false);
      expect(isOn('Tell me when it starts')).toBe(false);
    }
    return game;
  });

  on(ALL, 'a stock that waits for its price can be signed as well, for the one the player picked on its card', (width) => {
    const game = go(width, ['contrarian', 'measured', 'power'], 'Free agents'), room = () => buttons().filter((b) => b.closest('[role="group"]')?.getAttribute('aria-labelledby') === 'fg-room');
    expect([has('Tell me when it starts'), text().includes('Who makes room?'), room().map((b) => b.getAttribute('aria-pressed'))]).toEqual([true, true, ['true', 'false', 'false']]);
    press(room()[2]);
    const [leaves] = said(room()[2]).split(' ');
    press('See the plan for NRG');
    press(`Sign now, drop ${leaves}`);
    expect(game.snapshot().signed).toMatchObject({ symbol: 'NRG', drop: leaves });
    return game;
  });

  on(ALL, 'one of ours is played the way the team would, and taken back', (width) => {
    const game = go(width, 'wednesday', 'Free agents'), mu = () => game.snapshot().styleAt('MU', 2, 0);
    press('Make it bold: MU');
    expect(mu()).toBe('bold');
    expect(isOn('Undo: MU')).toBe(true);
    press('Undo: MU');
    expect(mu()).toBe('balanced');
    press(/^Shadow would play MU, Core, Knocking at Its High: /);
    expect(opened()).toBe('MU, Micron');
    return game;
  });
});

describe('the Huddle', () => {
  on(ALL, 'a question to both is asked, and put away by a second press or by leaving', (width) => {
    const game = go(width, 'monday', HUDDLE, 'Who worries you?');
    expect(isOn('Who worries you?')).toBe(true);
    press('Who worries you?');
    expect(isOn('Who worries you?')).toBe(false);
    for (const way of [['Plans', 'Now'], width === PHONE ? ['Close the Huddle', HUDDLE] : ['GEV, your Star', 'GEV, your Star']]) {
      press('Can we win?');
      way.forEach(press);
      expect(isOn('Can we win?')).toBe(false);
    }
    return game;
  });

  on(ALL, 'a question that leads to the free agents is no switch, and the others are', (width) => {
    const game = go(width, 'wednesday', HUDDLE, 'Keep my seven'), pressed = (name) => buttons(name).pop().getAttribute('aria-pressed');
    expect([pressed('How can we catch up?'), pressed('Can we win?')]).toEqual([null, 'false']);
    return game;
  });

  on(ALL, 'once the week is over what each of them added is one press away, unless the player looks at a stock', (width) => {
    const game = go(width, { startAt: 'monday', calm: true }, /9:10 AM/, HUDDLE, /^Side with Coach/, /4:00 PM/, /8:30 AM/, /^Side with Shadow/), leads = () => has('See what each of you added');
    expect(game.snapshot().phase).toBe('over');
    expect(leads()).toBe(true);
    if (width !== PHONE) {
      press('GEV, your Star');
      expect(leads()).toBe(false);
      key('Escape');
    }
    press('See what each of you added');
    expect(isOn('Record')).toBe(true);
    return game;
  });

  on(ALL, 'a tie is broken for the one the player sides with, or by the one they named', (width) => {
    let game = null;
    for (const [name, call] of [[/^Side with Shadow/, { by: 'you', with: 'shadow' }], [/^Side with Coach/, { by: 'you', with: 'coach' }], ['Say nothing and Coach decides', { by: 'away', with: 'coach' }]]) {
      if (game) reopen();
      game = go(width, 'check', HUDDLE, name);
      expect(game.snapshot().state.calls[0]).toMatchObject(call);
    }
    return game;
  });

  on(WIDE, 'leads to the plan they split on, and not once more while that page stands beside it', async (width) => {
    const game = go(width, 'check'), leads = () => has('See the plan for GEV');
    expect(leads()).toBe(true);
    press('See the plan for GEV');
    await loaded();
    expect([opened(), leads()]).toEqual(['GEV, GE Vernova', false]);
    press(/^Close/);
    expect([dialog(), leads()]).toEqual([undefined, true]);
    return game;
  });

  on(ALL, 'leads to the free agents, or keeps the seven', (width) => {
    let game = go(width, 'wednesday', HUDDLE, 'Who else?');
    expect(isOn('Shadow says NRG')).toBe(true);
    expect(has('Close the Huddle')).toBe(false);
    reopen();
    game = go(width, 'wednesday', HUDDLE, 'How can we catch up?');
    expect(game.snapshot().state).toMatchObject({ question: 'up', looking: true });
    reopen();
    game = go(width, 'wednesday', HUDDLE, 'Keep my seven');
    expect(game.snapshot().state.passed).toBe(true);
    expect(has('Keep my seven')).toBe(false);
    return game;
  });

  on(ALL, 'signs the one the two agree on, or leads to one that still waits for its price', (width) => {
    const monday = [/9:10 AM/, HUDDLE, 'Say nothing and Coach decides', /4:00 PM/];
    let game = go(width, ['momentum_chaser', 'standard', 'shop'], ...monday, 'Sign NRG, drop VST');
    expect(game.snapshot().signed).toMatchObject({ symbol: 'NRG', drop: 'VST' });
    reopen();
    game = go(width, ['contrarian', 'aggressive', 'shop'], ...monday, 'Look at GEV');
    expect(isOn('Shadow says GEV')).toBe(true);
    return game;
  });

  on(WIDE, 'goes on to what comes next once a stock it was talking about is signed', (width) => {
    const game = go(width, 'wednesday', 'Free agents', /^COIN, /), stands = () => [has('Stop looking at COIN'), text().includes('One night with COIN')];
    expect(stands()).toEqual([true, false]);
    press(/^Sign COIN, drop/);
    expect(stands()).toEqual([false, true]);
    return game;
  });

  /** What the two offer for our own plans, and how bold some of them play. On a desktop the free agents beside the Huddle ask the same. */
  const offered = () => [...new Set(buttons(/^Make it /).map(said))], plays = (game, ...symbols) => symbols.map((s) => game.snapshot().styleAt(s)), inHuddle = (name) => buttons(name).pop();

  on(ALL, 'once the signing is made, catching up is about the seven plans', (width) => {
    const game = go(width, 'wednesday', 'Free agents', 'Sign NRG, drop HOOD', HUDDLE);
    press(inHuddle('Dig deeper on NRG'));
    expect(game.snapshot().study).toHaveProperty('NRG');
    press('How can we catch up?');
    expect([isOn('Plans'), text().includes('Shadow would go bolder on one.'), offered()]).toEqual([true, true, ['Make it bold: MU']]);
    expect(plays(game, 'MU', 'NRG', 'VST')).toEqual(['balanced', 'bold', 'balanced']);
    press(inHuddle('Make it bold: MU'));
    expect(plays(game, 'MU', 'NRG', 'VST')).toEqual(['bold', 'bold', 'balanced']);
    press(inHuddle(/would play MU, .*See the plan$/));
    expect(opened()).toBe('MU, Micron');
    return game;
  });

  on(ALL, 'and so is protecting the lead, where each offer changes its own plan alone', (width) => {
    const game = go(width, { startAt: 'check', calm: true }, HUDDLE, /^Side with Coach/, ...(width === PHONE ? ['Close the Huddle'] : []), 'Free agents', 'Sign PWR, drop HOOD', HUDDLE);
    press(inHuddle('Dig deeper on PWR'));
    press(inHuddle('How can we protect our lead?'));
    expect([isOn('Plans'), text().includes('They would play two safer.'), offered()]).toEqual([true, true, ['Make it safe: GEV', 'Make it safe: AVGO']]);
    press(inHuddle('Make it safe: GEV'));
    expect(plays(game, 'GEV', 'AVGO')).toEqual(['safe', 'bold']);
    press(inHuddle('Undo: GEV'));
    expect(plays(game, 'GEV', 'AVGO')).toEqual(['bold', 'bold']);
    press(inHuddle(/would play AVGO, .*See the plan$/));
    expect(opened()).toMatch(/^AVGO, /);
    return game;
  });

  on(ALL, 'Shadow reads up on the stock the record names', (width) => {
    const game = go(width, 'wednesday', HUDDLE, 'Record', /^Dig deeper on /), [symbol] = Object.keys(game.snapshot().study);
    expect(symbol).toBe('HOOD');
    expect(has('Dig deeper on HOOD')).toBe(false);
    return game;
  });

  on(ALL, 'all seven plans change at once', (width) => {
    const game = go(width, 'monday', HUDDLE, 'Plans', 'Safe');
    expect(new Set(game.snapshot().roster(0).map((s) => game.snapshot().styleAt(s)))).toEqual(new Set(['safe']));
    expect(onIn('How bold all seven plans are')).toEqual(['Safe']);
    return game;
  });

  on(ALL, 'a standing order is what the player said last', (width) => {
    const game = go(width, 'monday', HUDDLE, 'Plans', 'Bank early', 'Leave it', 'Shadow decides');
    expect(game.snapshot().state.orders).toEqual({ check: 'bank', fell: 'leave', away: 'shadow' });
    for (const name of ['Bank early', 'Leave it', 'Shadow decides']) expect(isOn(name)).toBe(true);
    for (const name of ['Ask me', 'Move it to Support', 'Coach decides']) expect(isOn(name)).toBe(false);
    return game;
  });

  on(ALL, 'the plans, the record and the ring open a stock\'s own page, and the Huddle stays where it was', (width) => {
    const game = go(width, 'monday', HUDDLE, 'Plans');
    for (const [part, row, name] of [['Plans', /^ETN, 1x/, 'ETN, Eaton'], ['Record', /^Wk 1 You sided with Coach: keep VST/, 'VST, Vistra'], ['Now', /^See the plan for GEV, /, 'GEV, GE Vernova']]) {
      press(part);
      press(row);
      expect(opened()).toBe(name);
      key('Escape');
      expect(isOn(part)).toBe(true);
    }
    return game;
  });

  on(ALL, 'a stock is talked about without losing the tie', (width) => {
    const game = go(width, 'check', HUDDLE, 'Plans', 'Break the tie');
    expect(has(/^Side with Shadow/)).toBe(true);
    if (width === PHONE) return game;
    for (const way of [[/^MU, your Core/], [/^MU, your Core/, 'See the plan, MU']]) {
      way.forEach(press);
      expect(has(/^Side with Shadow/)).toBe(false);
      press('Back to the tie on GEV');
      expect(has(/^Side with Shadow/)).toBe(true);
      expect(dialog()).toBeUndefined();
    }
    return game;
  });

  on(WIDE, 'turns back to now when the two split, wherever it was', async (width) => {
    const game = go(width, 'monday', 'Record', /9:10 AM/);
    await until(() => game.snapshot().phase === 'check');
    expect(isOn('Now')).toBe(true);
    expect(has(/^Side with Shadow/)).toBe(true);
    return game;
  });
});

describe('a stock\'s own page', () => {
  on([PHONE], 'breaks the tie on its plan', (width) => {
    let game = null;
    for (const [name, how] of [['Bank it now', 'bank'], ['Keep the plan', 'keep']]) {
      if (game) reopen();
      game = go(width, 'check', /^GEV, your Star/, 'See the plan, GEV', name);
      expect(game.snapshot().state.calls[0]).toMatchObject({ by: 'you', how });
    }
    return game;
  });

  on([PHONE], 'leads to the stock the two split on', (width) => {
    const game = go(width, 'check', /^MU, your Core/, 'See the plan, MU', 'They split on GEV. You decide.');
    expect(opened()).toBe('GEV, GE Vernova');
    return game;
  });

  on(ALL, 'plays its plan bolder or safer, and takes it back', (width) => {
    let game = null;
    for (const [symbol, place, wrote, other] of [['MU', 'Core', 'balanced', 'bold'], ['GEV', 'Star', 'bold', 'safe']]) {
      if (game) reopen();
      game = go(width, 'monday', `${symbol}, your ${place}`, `See the plan, ${symbol}`);
      const lit = () => [game.snapshot().styleAt(symbol), buttons(/^(Safe|Balanced|Bold), /).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('aria-label').split(',')[0].toLowerCase()), has('Undo')];
      expect(lit()).toEqual([wrote, [wrote], false]);
      press(new RegExp(`^${other}, `, 'i'));
      expect(lit()).toEqual([other, [other], true]);
      press('Undo');
      expect(lit()).toEqual([wrote, [wrote], false]);
    }
    return game;
  });

  on(ALL, 'keeps what to do next time in the player\'s own words, and asks no more', (width) => {
    const game = go(width, 'wednesday', HUDDLE, /^Your call on GEV, Monday What do we do next time\?/, 'Keep the plan again');
    expect(Object.values(game.snapshot().state.notes)).toHaveLength(1);
    expect(has('Keep the plan again')).toBe(false);
    expect(text()).toContain(Object.values(game.snapshot().state.notes)[0]);
    press(/^Close/);
    expect(isOn('Now')).toBe(true);
    expect(has(/What do we do next time/)).toBe(false);
    return game;
  });

  on(ALL, 'carries a plan on in Ideas, or not', (width) => {
    const game = go(width, 'monday', 'MU, your Core', 'See the plan, MU', /^Carry this plan on in Ideas/);
    expect(game.snapshot().state.carried.MU).toBe(true);
    const row = () => buttons().find((b) => /Ideas/.test(said(b)));
    expect(row().getAttribute('aria-pressed')).toBe('true');
    press(row());
    expect(game.snapshot().state.carried.MU).toBe(false);
    expect(row().getAttribute('aria-pressed')).toBe('false');
    return game;
  });

  on(ALL, 'opens one question at a time', (width) => {
    const game = go(width, 'monday', 'GEV, your Star', 'See the plan, GEV'), answers = () => buttons(/\?/).filter((b) => b.closest('section')?.getAttribute('aria-label') === 'Ask about GEV').map((b) => b.getAttribute('aria-expanded'));
    expect(answers()).toEqual(['false', 'false']);
    press('How big is this for GE Vernova?');
    expect(answers()).toEqual(['true', 'false']);
    press(/^What does Coach check\?/);
    expect(answers()).toEqual(['false', 'true']);
    press(/^What does Coach check\?/);
    expect(answers()).toEqual(['false', 'false']);
    return game;
  });

  on(ALL, 'asks Shadow to read up on a stock nobody studied', (width) => {
    const game = go(width, 'monday', 'HOOD, your Support', 'See the plan, HOOD');
    press('Dig deeper on HOOD');
    expect(game.snapshot().study).toHaveProperty('HOOD');
    expect(has('Dig deeper on HOOD')).toBe(false);
    return game;
  });

  on(ALL, 'shows the same plan on the chart, by the day or by the week', async (width) => {
    const game = go(width, 'monday', 'GEV, your Star', 'See the plan, GEV', 'Chart');
    await loaded();
    const byDay = lastChart();
    expect(byDay).toMatchObject({ timeframe: '1D', ruleMarks: { plan: expect.anything() }, planRoom: expect.any(Number), priceLines: null });
    act(() => byDay.onTimeframeChange('1W'));
    expect(lastChart().timeframe).toBe('1W');
    expect(lastChart().ohlcvData.length).toBeLessThan(byDay.ohlcvData.length);
    const cards = () => [/^Patterns/, /^Levels/, /^Coach checks/].map(isOn);
    expect(cards()).toEqual([true, false, false]);
    press(/^Levels/);
    expect(cards()).toEqual([false, true, false]);
    press(/^Coach checks/);
    expect(cards()).toEqual([false, false, true]);
    expect(text()).not.toContain('This is the plan itself');
    return game;
  });
});

describe('the clock', () => {
  on(ALL, 'leads to the two agents while they wait for an answer', (width) => {
    const game = go(width, 'check', ...(width === PHONE ? ['Lineup'] : [/^MU, your Core/, 'See the plan, MU', 'Plans']), /2:00 PM/);
    expect(dialog()).toBeUndefined();
    expect(isOn('Now')).toBe(true);
    expect(has(/^Side with Shadow/)).toBe(true);
    expect(game.snapshot().phase).toBe('check');
    return game;
  });

  on(ALL, 'plays the week again from its first page once it is over', (width) => {
    const game = go(width, { startAt: 'monday', calm: true }, /9:10 AM/, HUDDLE, /^Side with Coach/, /4:00 PM/, /8:30 AM/, /^Side with Shadow/);
    expect(game.snapshot().phase).toBe('over');
    press('Group');
    press(/Final/);
    expect(game.snapshot()).toMatchObject({ stage: 'week', day: 0, phase: 'before' });
    expect(all('[aria-current="page"]').map(said)).toEqual(['Match']);
    expect(text()).toContain('the clock to play the day');
    return game;
  });

  it.each(SCREENS)('has nothing to press while a day runs, and keeps the keyboard until then, on %s', async (_, width) => {
    const game = go(width, 'monday', /Start Monday$/), clock = document.activeElement, before = game.snapshot();
    expect([clock.tagName, said(clock), clock.getAttribute('aria-disabled')]).toEqual(['BUTTON', 'Monday is on', 'true']);
    act(() => { clock.click(); });
    expect(game.snapshot()).toBe(before);
    await until(() => game.snapshot().phase === 'check');
    expect(document.activeElement).toBe(clock);
    expect([said(clock), clock.getAttribute('aria-disabled')]).toEqual(['Mon 2:00 PM. Open the Huddle', null]);
    press(clock);
    expect(has(/^Side with Shadow/)).toBe(true);
  });
});

describe('a tap', () => {
  it.each(SCREENS.slice(1))('on a stock counts until the day goes on, and does not come back later, on %s', async (_, width) => {
    const game = go(width, 'monday', /Start Monday$/, 'MU, your Core'), { phase } = game.snapshot(), shown = () => document.querySelectorAll('button[data-symbol][aria-pressed="true"]').length;
    expect([phase, shown()]).toEqual(['open', 1]);
    act(() => { buttons('Monday is on')[0].click(); }); // the clock has nothing to do now, and puts nothing back either
    expect(shown()).toBe(1);
    await until(() => game.snapshot().phase === 'check');
    expect(shown()).toBe(0);
    press(/^Side with Coach/);
    expect([game.snapshot().phase, shown()]).toEqual(['open', 0]); // the day is open again, as it was when the stock was tapped
  });
});

// ── Two presses in one ──────────────────────────────────────────────────────

describe('the second half of a double tap', () => {
  const FINISH = 'Let the team finish my draft';
  /** Presses whatever there is, all in the place of the press before and right after it. What the week and the screen were before is what they are after. */
  function again(game, ...moments) {
    const before = [game.snapshot(), seen()];
    for (const at of moments) buttons().forEach((b) => touch(b, { at }));
    expect([game.snapshot(), seen()]).toEqual(before);
    expect(game.snapshot()).toBe(before[0]);
  }

  on(ALL, 'leaves the draft alone that came up under the finger', (width) => {
    const game = go(width, 'loadout'), finishing = () => !!game.snapshot().state.draft.finishing;
    touch('Enter the draft', { at: 1000 });
    expect(game.snapshot().stage).toBe('draft');
    again(game, 1060, 1250, 1399, 1700, 2000); // each one soon after the one before it: still the same tap
    expect([has(FINISH), finishing()]).toEqual([true, false]);
    touch(FINISH, { at: 2400 });
    expect(finishing()).toBe(true);
    return game;
  });

  on(ALL, 'does nothing more after a pick, a call, a signing or a change of the loadout', (width) => {
    const draft = go(width, 'draft'), { length } = draft.snapshot().state.picks;
    touch('Draft GEV', { at: 1000 });
    expect(draft.snapshot().state.picks).toHaveLength(length + 1);
    again(draft, 1150);
    reopen();
    const day = go(width, 'check', HUDDLE);
    touch(/^Side with Coach/, { at: 1000 });
    expect(day.snapshot().state.calls[0]).toBeDefined();
    again(day, 1150);
    reopen();
    const wednesday = go(width, 'wednesday', 'Free agents');
    touch(/^Sign NRG/, { at: 1000 });
    expect(wednesday.snapshot().signed.symbol).toBe('NRG');
    again(wednesday, 1150);
    reopen();
    const before = go(width, 'loadout', /^Coach: /, 'Speculator');
    touch('Use this coach', { at: 1000 });
    expect(before.snapshot().loadout.coach).toBe('degen');
    again(before, 1150);
    return before;
  });

  it('does nothing on a phone\'s page over everything, nor once that page is gone', () => {
    const game = go(PHONE, 'draft', 'See the plan for GEV'), { length } = game.snapshot().state.picks;
    touch('Chart', { at: 1000 });
    again(game, 1200);
    touch('Draft GEV with this plan', { at: 2000 });
    expect([dialog().getAttribute('aria-label'), game.snapshot().state.picks.length]).toEqual(['The draft', length + 1]);
    again(game, 2200);
  });

  /** What the app has beside the game: its bar at the foot of a phone, one button and the strip over it, both as it builds them. */
  function appBar() {
    const bar = document.body.appendChild(document.createElement('nav')), pressed = [];
    bar.innerHTML = '<button type="button"><span>News</span></button><div><span>Season</span></div>';
    const [button, strip] = bar.children;
    button.addEventListener('click', () => pressed.push('News'));
    strip.addEventListener('click', () => pressed.push('Season'));
    return { bar, button, strip, word: button.firstChild, pressed };
  }

  it.each([['the draft\'s last button', 'draft', /^Let the team finish/, 'Go to your match'], ['a stock\'s page', 'monday', /^GEV, your Star/, /^See the plan/, /^Move it in Monday's lineup/], ['a loadout sheet', 'loadout', /^Coach: /, 'Speculator', 'Use this coach']])('does not reach the app\'s own bar, which comes up once %s is gone', async (_, start, ...names) => {
    const game = go(PHONE, start), last = names.pop(), app = appBar();
    for (const name of names) press(name);
    await until(() => has(last));
    expect(over()).toBeDefined();
    touch(last, { at: 1000, y: 820 });
    expect(over()).toBeUndefined();
    const before = game.snapshot();
    for (const [el, at] of [[app.word, 1180], [app.strip, 1390], [app.button, 1700]]) { // each one soon after the one before it
      expect(touch(el, { at, y: 826, type: 'mousedown' })).toBe(true); // nor does the keyboard go there
      expect(touch(el, { at, y: 826 })).toBe(true);
    }
    expect([app.pressed, game.snapshot() === before]).toEqual([[], true]);
    touch(app.strip, { at: 1800, x: 240, y: 826 }); // beside it
    expect([touch(app.button, { at: 2201, y: 826, type: 'mousedown' }), touch(app.button, { at: 2201, y: 826 })]).toEqual([false, false]); // and later
    expect(app.pressed).toEqual(['Season', 'News']);
    app.bar.remove();
  });

  it('is not heard any more once the player has left the game', () => {
    const app = appBar();
    go(PHONE, 'monday');
    touch('Lineup', { at: 1000, y: 826 });
    render(null);
    touch(app.button, { at: 1100, y: 826 });
    expect(app.pressed).toEqual(['News']);
    app.bar.remove();
  });

  it('is not what a held key does: Enter presses a button once, and goes on everywhere else', () => {
    const app = appBar();
    go(PHONE, 'loadout');
    act(() => buttons('Enter the draft')[0].focus());
    expect([key('Enter'), key('Enter', { repeat: true }), key('Enter', { repeat: true }), key('Enter')]).toEqual([false, true, true, false]);
    expect(key('ArrowDown', { repeat: true })).toBe(false); // a held arrow scrolls
    app.button.focus();
    expect(key('Enter', { repeat: true })).toBe(false); // the app's own button
    app.bar.remove();
  });

  it('is only what comes at once and in the same place: a press beside it, a key and a press after a miss all count', () => {
    const tab = () => all('[aria-current="page"]').map(said)[0];
    go(PHONE, 'monday');
    touch('Lineup', { at: 1000, x: 100, y: 20 });
    touch('Group', { at: 1100, x: 124, y: 20 });
    expect(tab()).toBe('Group');
    touch('Lineup', { at: 1200, x: 124, y: 43 });
    expect(tab()).toBe('Group');
    ['Match', 'Lineup'].forEach((name) => press(name)); // a key has no second half
    expect(tab()).toBe('Lineup');
    touch(document.querySelector('main'), { at: 5000 });
    touch('Group', { at: 5100 }); // the first one missed every button
    expect(tab()).toBe('Group');
    touch('Match', { at: 5499 });
    expect(tab()).toBe('Group');
    touch('Match', { at: 5899 });
    expect(tab()).toBe('Match');
    touch('Lineup', { at: 7000 });
    touch(document.querySelector('main'), { at: 7250 }); // a miss in between does not make the wait longer
    touch('Group', { at: 7450 });
    expect(tab()).toBe('Group');
  });

  it('is no matter of the app\'s own buttons: two quick presses on one of them are two', () => {
    const app = appBar();
    go(PHONE, 'monday');
    for (const at of [1000, 1100]) touch(app.button, { at, y: 826 });
    expect(app.pressed).toEqual(['News', 'News']);
    app.bar.remove();
  });
});
