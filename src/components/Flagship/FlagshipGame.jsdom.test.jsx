// @vitest-environment jsdom
//
// src/components/Flagship/FlagshipGame.jsdom.test.jsx
//
// THE GAME, PLAYED ON A SCREEN. The sample week is pressed through on a phone
// and on two widths of a desktop, from the loadout to the record, and at every
// stop the screen has to hold together (__fixtures__/onScreen.js sound) and to
// read the way it was written down. After it the longer ways through the game:
// a stock's own page, the lineup, the Huddle, the loadout, the draft and the
// preview. What every single press does stands in presses.jsdom.test.jsx.

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOCKED, PHONE, ROOMY, SCREENS, all, buttons, dialog, has, isOn, key, lastChart, loaded, onScreen, press, render, reopen, said, seen, show, sound, text, until, wait } from './__fixtures__/onScreen.js';
import { fingerprint } from '../../flagship/__fixtures__/weeks.js';
import FlagshipPreview from './FlagshipPreview';
import { matchModel } from './model/matchModel';
import { pageModel } from './model/pageModel';
import { START } from './uiState';

onScreen();

/** What every screen of the usual week says: by stop, on each of the three widths. */
const SAID = {};

describe('the whole week, pressed through', () => {
  it.each(SCREENS)('goes from the loadout to the record on %s, 726 to 590', async (_, width) => {
    const game = show(width), facts = () => game.snapshot(), phone = width === PHONE, phase = (name) => until(() => facts().phase === name);
    const stop = (name) => { sound(game); (SAID[name] ??= {})[width] = fingerprint(seen()); };
    /** Presses something, looks at what opens, and goes back. */
    const visit = (name, what, back = what) => { press(what); stop(name); press(back); };
    const huddle = (open = true) => { if (phone) press(open ? /^Huddle\. / : 'Close the Huddle'); };

    stop('the loadout');
    visit('the coaches', /^Coach: /, 'Close');
    visit('the directions', /^Direction: /, 'Close');

    press('Enter the draft');
    for (let round = 1; round <= 7; round += 2) {
      await until(() => !facts().state.draft.running);
      stop(`pick ${round}, yours`);
      if (round === 1) { visit('a stock of the board', /^VST, /); visit('a stock nobody studied', /^COST, /); visit('a plan in the draft', 'See the plan for GEV', /^Close/); }
      press(/^Draft /);
      await wait(900);
      stop(`pick ${round}, and the others`);
    }
    await until(() => has('Go to your match'));
    press('Go to your match');

    stop('Monday morning');
    visit('one of ours', 'RCL, your Star');
    visit('one of theirs', 'TSLA, Maya\'s Star');
    press('GEV, your Star');
    visit('the plan and its pattern', /^See the plan/, /^Close/);
    press('Lineup');
    stop('the lineup');
    visit('a stock picked up', /^GEV, Star/);
    press('Free agents');
    stop('the free agents');
    press(/^CEG, /);
    stop('one from the list');
    press('Group');
    stop('the group');
    if (has('Cup')) { press('Cup'); stop('the cup'); press(buttons('Group').pop()); }
    huddle();
    visit('a question to both', 'Who worries you?');
    for (const part of ['Plans', 'Record', 'Now']) { press(part); stop(`the Huddle, ${part}`); }
    huddle(false);

    press('Match');
    press(/9:10 AM/);
    await until(() => facts().started);
    stop('the first bell');
    await wait(2500);
    stop('Monday runs');
    await phase('check');
    stop('2:00 PM');
    press('Lineup');
    stop('the lineup, locked');
    visit('tomorrow', 'Tue', 'Mon');
    press(phone ? /2:00 PM/ : 'Match');
    for (const part of ['Plans', 'Record', 'Now']) { press(part); stop(`they split, ${part}`); }
    press(/^Side with Coach/);
    stop('the player\'s word');
    if (phone) { huddle(false); press('Match'); }
    await until(() => matchModel(facts()).rows.some((row) => row.mine.grew > 0));
    stop('a bomb goes off');
    if (phone) { press('Lineup'); huddle(); }
    await phase('after');
    stop('Monday\'s close');
    expect(facts().week).toEqual({ mine: 219, theirs: 92 });
    huddle(false);
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); stop(`Monday's close, ${tab}`); }
    press(/4:00 PM/);
    await phase('before');
    stop('Wednesday morning');

    huddle();
    stop('76 behind');
    press('How can we catch up?');
    expect(text()).toContain(`Looking at ${facts().free().length} free agents`);
    stop('they look');
    await until(() => !facts().state.looking);
    stop('what they found');
    press(/^PWR, /);
    stop('no plan yet');
    press('Make a plan');
    stop('they write one');
    await until(() => facts().hasPlan('PWR'));
    stop('their plan');
    press('Shadow says NRG');
    press(/^Sign NRG/);
    stop('signed');
    press('Dig deeper on NRG');
    stop('studied tonight');
    expect(facts().signed).toMatchObject({ symbol: 'NRG', drop: 'HOOD' });
    press('Match');
    press(/8:30 AM/);
    await phase('check');
    huddle();
    stop('Friday, 2:00 PM');
    press(/^Side with Shadow/);
    await phase('over');
    stop('the last bell');
    press('See what each of you added');
    stop('the record');
    press('Plans');
    stop('the last seven plans');
    expect(facts().week).toEqual({ mine: 726, theirs: 590 });
    for (const words of ['726', '590', 'You won']) expect(text()).toContain(words);
    huddle(false);
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); stop(`the end, ${tab}`); }
    huddle();
    if (phone) expect(isOn('Record')).toBe(true); // a week that is over opens on what each of them added
    huddle(false);

    press(/Final/); // and again from the start
    expect(facts().stage).toBe('loadout');
  });

  /**
   * Every word, button, icon and figure at every stop, on January 1, 2027. The day before the screens had been compared with
   * the mockup; what two reviews then mended has been read word for word. Changed on purpose? Then `npx vitest run src/components/Flagship -u` writes the new ones down.
   */
  it('says what it said on January 1, 2027, on all three', () => {
    expect(Object.fromEntries(Object.entries(SAID).map(([stop, by]) => [stop, [PHONE, DOCKED, ROOMY].map((width) => by[width] ?? 'not there').join(', ')]))).toMatchInlineSnapshot(`
      {
        "2:00 PM": "e2bb8bea, b4c9fe00, 88838caf",
        "76 behind": "cbcf106c, 11a68ba7, ccff06a3",
        "Friday, 2:00 PM": "acad72d8, 3aa224f2, 8e07e6c2",
        "Monday morning": "a46dea91, d90481ca, 6a992352",
        "Monday runs": "43351be6, ea9bf8d6, 93af30f6",
        "Monday's close": "93624f82, 29b5944a, 324b9205",
        "Monday's close, Free agents": "9ee8579e, 9f61fad9, 0bcf6adf",
        "Monday's close, Group": "e40edb33, c8a78a3b, 31a4f9ee",
        "Monday's close, Lineup": "3a0a936c, b1d0a984, 5f7679c0",
        "Monday's close, Match": "e68920c5, 334fc8ae, f9bda9b1",
        "Wednesday morning": "ff4b0efb, 11a68ba7, ccff06a3",
        "a bomb goes off": "8024115c, 4c85d60f, 3c45008e",
        "a plan in the draft": "fba33daa, cbfdc153, 837f1f67",
        "a question to both": "760342e6, 4007e5b4, 41b8c2cf",
        "a stock nobody studied": "35cb16b0, 2624f023, 2898ba6f",
        "a stock of the board": "7a76a797, f3946e16, 8a8f1e58",
        "a stock picked up": "279940c2, 8aadee32, 66319e44",
        "no plan yet": "9513fef8, ca6f1731, e8e19f27",
        "one from the list": "a9c3643d, cae4fa57, 40dc6d8f",
        "one of ours": "dc10a175, b52ac79d, b1affa11",
        "one of theirs": "fbd0123b, 8d6c73d0, 4c66528e",
        "pick 1, and the others": "a577bbd8, 54b5738f, b9dea2f2",
        "pick 1, yours": "325f4343, 1b904a60, b9ed8fca",
        "pick 3, and the others": "0617350b, 66e8bcfe, 794a5c4b",
        "pick 3, yours": "7649caf8, b9227749, 1bc6ecc4",
        "pick 5, and the others": "54ce4149, 71f456e0, eab24411",
        "pick 5, yours": "c8244173, 0e42d4ee, 143e53c4",
        "pick 7, and the others": "860b821c, 6a95c703, 6a95c703",
        "pick 7, yours": "d61f4050, 7d6589c3, f70ae094",
        "signed": "a37320b9, 482802ad, 83f2efc9",
        "studied tonight": "42808630, c96c8d3c, de088636",
        "the Huddle, Now": "a3fdf1a9, e264d031, 50c4c268",
        "the Huddle, Plans": "42fa2007, 38a330ff, 8559fcea",
        "the Huddle, Record": "7df81a33, eb800b7b, 20bc5ffa",
        "the coaches": "720bf882, 8d88f93c, 8d88f93c",
        "the cup": "857beaa6, 0869f9ff, not there",
        "the directions": "051c0b2e, d77df078, d77df078",
        "the end, Free agents": "9a13ee02, b31982c4, e2b367a2",
        "the end, Group": "a83f27e7, 8179c098, d48608d1",
        "the end, Lineup": "bfb9b756, 8418a1de, 16307c60",
        "the end, Match": "426dcb2c, f4d9151e, db7fab2c",
        "the first bell": "b4c9dcad, 3351d77f, 914142b5",
        "the free agents": "e92b4d9e, 2e841b6d, 9393e06b",
        "the group": "14a9dd28, e264d031, 50c4c268",
        "the last bell": "f20f297c, c899be0b, a488a341",
        "the last seven plans": "e723b9c1, f4d9151e, db7fab2c",
        "the lineup": "0cba8904, a3e8a3cd, c6801b33",
        "the lineup, locked": "7c584bfd, 9b2eec86, 41a8f60a",
        "the loadout": "0ecdac62, f7d2755b, f7d2755b",
        "the plan and its pattern": "9ea9b96e, 5a7211e0, c6ac76bd",
        "the player's word": "2da8b24b, cd55614d, bf734d92",
        "the record": "f36b85bd, d814fa68, acf498aa",
        "their plan": "3a32b38b, 75362cd3, fb6add9d",
        "they look": "04f5bccf, 662b26e2, b8656356",
        "they split, Now": "9f37cd74, b4c9fe00, 88838caf",
        "they split, Plans": "a88de524, ba7dac28, c686ccc3",
        "they split, Record": "36ddba8d, cea82ab1, 679a6d46",
        "they write one": "bee45d78, 885818ab, f0c6e3e7",
        "tomorrow": "01a84815, ea3c1dee, 91cf130a",
        "what they found": "faccd7c2, 11a9fc5e, eb30c4c6",
      }
    `);
  });
});

describe('a stock\'s own page', () => {
  it('covers a phone, takes the keyboard, and gives it back', () => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]); // jsdom lays nothing out
    const game = show(PHONE, { startAt: 'monday' });
    press('GEV, your Star');
    press('Close'); // the sheet of the stock
    expect(said(document.activeElement)).toBe('GEV, your Star, New High');
    press('GEV, your Star');
    press(/^See the plan/);
    expect(dialog().getAttribute('aria-label')).toBe('GEV, GE Vernova');
    expect(document.activeElement).toBe(dialog());
    expect(has('Match')).toBe(false); // nothing behind it can be reached
    key('Tab', { shift: true });
    expect(document.activeElement).toBe(buttons().pop());
    key('Tab');
    expect(document.activeElement).toBe(buttons()[0]);
    sound(game);
    key('Escape');
    expect(dialog()).toBeUndefined();
    expect(said(document.activeElement)).toBe('GEV, your Star, New High'); // where the player was
  });

  it('opens beside the Huddle on a desktop, which then talks about it', () => {
    const game = show(ROOMY, { startAt: 'monday' });
    press('MU, your Core');
    press(/^See the plan for MU/);
    expect(dialog().getAttribute('aria-label')).toBe('MU, Micron');
    expect(dialog().hasAttribute('aria-modal')).toBe(false);
    expect(document.activeElement).toBe(dialog());
    expect(has('GEV, your Star')).toBe(false); // the tab is under the page
    expect(has('Plans')).toBe(true); // the Huddle is not
    expect(said(all('aside')[0])).toContain('MU');
    sound(game);
    key('Escape');
    expect(dialog()).toBeUndefined();
    expect(has('GEV, your Star')).toBe(true);
    expect(!!document.activeElement.closest('aside')).toBe(true); // the plan was opened from the Huddle
  });

  it('shows the plan\'s own prices on the chart, and a bolder plan everywhere at once', async () => {
    const game = show(PHONE, { startAt: 'monday' }), mu = () => pageModel(game.snapshot(), 'MU', START).plan.prices, came = mu();
    press('MU, your Core');
    press(/^See the plan/);
    press(/^Bold, Knocking at Its High: /);
    expect([game.snapshot().cameAs('MU'), game.snapshot().styleAt('MU')]).toEqual(['balanced', 'bold']);
    expect([mu().bank > came.bank, mu().out < came.out]).toEqual([true, true]);
    press('Chart');
    await loaded();
    expect(document.querySelector('[data-chart]')).not.toBeNull();
    const { ruleMarks } = lastChart();
    expect(ruleMarks.plan).toMatchObject({ target: mu().bank, stop: mu().out });
    press('BaggerBomb');
    sound(game);
  });

  it('writes a plan for a stock that has none, while the player watches', async () => {
    const game = show(PHONE, { startAt: 'wednesday' });
    press('Free agents');
    press(/, no plan/);
    press('Make a plan');
    expect(text()).toContain('Coach is writing the trade');
    await wait(1100);
    expect(text()).toContain('Shadow is checking the reason');
    await wait(1200);
    expect(text()).not.toContain('Shadow is checking the reason');
    sound(game);
  });
});

describe('the lineup, by pressing two stocks', () => {
  it('trades their places, takes it back, and says why a stock nobody studied cannot be a Star', () => {
    const game = show(PHONE, { startAt: 'monday' }), stars = () => game.snapshot().lineup(0).slice(0, 2);
    press('Lineup');
    press(/^GEV, Star/);
    expect(has(/^GEV, Star.*picked up/)).toBe(true);
    press(/^MU, Core/);
    expect(stars()).toEqual(['MU', 'RCL']);
    press('Undo');
    expect(stars()).toEqual(['GEV', 'RCL']);
    press(/^GEV, Star/);
    press(/^HOOD, Support/);
    expect(stars()).toEqual(['GEV', 'RCL']);
    expect(text()).toMatch(/HOOD/);
    press(/^Dig deeper/);
    expect(game.snapshot().study).toHaveProperty('HOOD');
    sound(game);
  });
});

describe('the Huddle on a phone', () => {
  it('opens over the tab, closes back to it, and gives the keyboard back', () => {
    const game = show(PHONE, { startAt: 'check' });
    press('Lineup');
    press(/^Huddle\. .*They need you\.$/);
    expect(has(/^GEV, Star/)).toBe(false);
    for (const part of ['Plans', 'Record', 'Now']) { press(part); sound(game); }
    key('Escape');
    expect(has(/^GEV, Star/)).toBe(true);
    expect(said(document.activeElement)).toMatch(/^Huddle/);
  });

  it('keeps the seven plans as they are while the team waits for an answer, then lets the player change them', () => {
    const game = show(PHONE, { startAt: 'check', calm: true });
    press(/^Huddle/);
    press('Plans');
    expect(has('Bold')).toBe(false);
    press('Break the tie');
    press(/^Side with Shadow/);
    press('Plans');
    press('Bold');
    expect(new Set(game.snapshot().roster(1).map((s) => game.snapshot().styleAt(s, 1, 0)))).toEqual(new Set(['bold']));
    sound(game);
  });

  it('changes next week\'s loadout, and leaves this week\'s as it is', () => {
    const game = show(PHONE, { startAt: 'monday' });
    press(/^Huddle/);
    press('Plans');
    press(/^Coach for next week/);
    press('Contrarian');
    press('Use this coach');
    expect(game.snapshot().state.nextLoadout.coach).toBe('contrarian');
    expect(game.snapshot().coach.id).toBe('momentum_chaser');
    sound(game);
  });
});

describe('the loadout', () => {
  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('changes the coach only when the player says so, on %s', (_, width) => {
    const game = show(width), coach = () => game.snapshot().coach.id;
    press(/^Coach: Trend Follower/);
    press('Contrarian');
    sound(game);
    press('Close');
    expect(coach()).toBe('momentum_chaser');
    press(/^Coach: Trend Follower/);
    press('Contrarian');
    press('Use this coach');
    expect(coach()).toBe('contrarian');
    expect(has(/^Coach: Contrarian/)).toBe(true);
  });
});

describe('the draft', () => {
  it('covers a phone until it is over, and Escape does not end it', () => {
    show(PHONE, { startAt: 'draft' });
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
    key('Escape');
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
  });

  it('closes the page the player was reading when the clock runs out, and says what the team took', async () => {
    const game = show(PHONE, { startAt: 'draft' });
    press('See the plan for GEV');
    expect(dialog().getAttribute('aria-label')).toBe('GEV, GE Vernova');
    await wait(46_200);
    const { late } = game.snapshot().state.draft;
    expect(late).not.toBeNull();
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
    expect(text()).toContain(late);
    sound(game);
  });
});

describe('the preview', () => {
  afterEach(() => { window.history.replaceState(null, '', '/'); });
  const preview = (search, props) => { window.innerWidth = PHONE; window.history.replaceState(null, '', `/${search}`); render(<FlagshipPreview {...props} />); };

  it('opens where the address says, or at the start', () => {
    preview('?flagship=1&at=wednesday');
    expect(has(/8:30 AM/)).toBe(true);
    reopen();
    preview('?flagship=1&at=nowhere');
    expect(has('Enter the draft')).toBe(true);
  });

  it('leaves room for the app\'s bar only where there is one, and takes the bug button away while it is open', () => {
    const gone = () => [...document.querySelectorAll('style')].some((el) => el.textContent.includes('button[aria-label="Report a bug"] { display: none'));
    preview('?flagship=1');
    const game = document.querySelector('[data-flagship]');
    expect(game.style.paddingBottom).toContain('64px');
    expect(gone()).toBe(true);
    render(<FlagshipPreview isDesktop />);
    expect(game.style.paddingBottom).toBe('0px');
    render(null); // the player has left
    expect(gone()).toBe(false);
  });
});
