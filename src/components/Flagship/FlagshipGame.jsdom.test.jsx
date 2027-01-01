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
  it.each(SCREENS)('goes from the loadout to the record on %s, 709 to 612', async (_, width) => {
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
    expect(facts().week).toEqual({ mine: 215, theirs: 112 });
    huddle(false);
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); stop(`Monday's close, ${tab}`); }
    press(/4:00 PM/);
    await phase('before');
    stop('Wednesday morning');

    huddle();
    stop('113 behind');
    press('How can we catch up?');
    expect(text()).toContain(`Looking at ${facts().free().length} free agents`);
    stop('they look');
    await until(() => !facts().state.looking);
    stop('what they found');
    press(/^PLTR, /);
    stop('no plan yet');
    press('Make a plan');
    stop('they write one');
    await until(() => facts().hasPlan('PLTR'));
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
    expect(facts().week).toEqual({ mine: 709, theirs: 612 });
    for (const words of ['709', '612', 'You won']) expect(text()).toContain(words);
    huddle(false);
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); stop(`the end, ${tab}`); }
    huddle();
    if (phone) expect(isOn('Record')).toBe(true); // a week that is over opens on what each of them added
    huddle(false);

    press(/Final/); // and again from the start
    expect(facts().stage).toBe('loadout');
  });

  /**
   * Every word, button, icon and figure at every stop, on December 31, 2026, after the screens had been compared with the
   * mockup. Changed on purpose? Then `npx vitest run src/components/Flagship -u` writes the new ones down.
   */
  it('says what it said on December 31, 2026, on all three', () => {
    expect(Object.fromEntries(Object.entries(SAID).map(([stop, by]) => [stop, [PHONE, DOCKED, ROOMY].map((width) => by[width] ?? 'not there').join(', ')]))).toMatchInlineSnapshot(`
      {
        "113 behind": "9f2908b0, 9f4f5a0b, 885f2e4b",
        "2:00 PM": "ffccaef0, ac8ef135, aa1fa5f8",
        "Friday, 2:00 PM": "417e2dfb, da76ec71, 2414f28f",
        "Monday morning": "062bc959, 62d96352, a53a825c",
        "Monday runs": "043939c0, f20fac78, e1e286da",
        "Monday's close": "6555428e, ff723763, 964021fb",
        "Monday's close, Free agents": "99aa51f6, 861672f0, c86cc0d6",
        "Monday's close, Group": "a0220367, 0b48148e, 46d7144d",
        "Monday's close, Lineup": "f1320130, 7c4588f7, f20748c9",
        "Monday's close, Match": "24543c97, ff723763, 964021fb",
        "Wednesday morning": "7219b990, 9f4f5a0b, 885f2e4b",
        "a bomb goes off": "81bc36f6, 0aa7672f, d8c97848",
        "a plan in the draft": "1c8f6452, d7383bd0, 08a9d1d8",
        "a question to both": "50be0f9a, 5fc55db1, 7b3f7498",
        "a stock nobody studied": "6d00c75f, 5091c7b6, 0aa0542c",
        "a stock of the board": "e2463c2a, 20cd26b1, e594b007",
        "a stock picked up": "0220cf83, ee0f6075, c63f858b",
        "no plan yet": "a7906425, c39a05cc, d9506132",
        "one from the list": "d2fa4528, b34a7e7b, c917e3ad",
        "one of ours": "1a103351, 13bf9793, 7fc85c2d",
        "one of theirs": "465641c2, 9283644a, 6c371dd6",
        "pick 1, and the others": "4a0d2f96, 01e6f92d, c29c6f4c",
        "pick 1, yours": "356a9d24, 31fc6e41, daec51a3",
        "pick 3, and the others": "a6fdb0cd, 5866cbb4, 47d812ad",
        "pick 3, yours": "5f93cccf, 93df8b80, e3298cd9",
        "pick 5, and the others": "4d852f32, 54bf228b, 63c82cf7",
        "pick 5, yours": "22010601, fc3c185c, ecd2c20a",
        "pick 7, and the others": "860b821c, fbd19dd7, fbd19dd7",
        "pick 7, yours": "23dbfb23, 04bf93b6, 8e89a416",
        "signed": "d742eae8, bd364e03, 61475f85",
        "studied tonight": "8982e3aa, 2e146793, 7d760371",
        "the Huddle, Now": "66d05cb1, ca8e0436, 44cdc8a7",
        "the Huddle, Plans": "009e885e, 8fffb0d3, 46513d24",
        "the Huddle, Record": "566882fb, 46578178, 5df54d81",
        "the coaches": "ca69241b, 26e38397, 26e38397",
        "the cup": "4e616943, 3590a556, not there",
        "the directions": "f2e5aa82, d77df078, d77df078",
        "the end, Free agents": "63d5a5b6, 6aa0b309, 8ae24893",
        "the end, Group": "957ac9c5, 3c2529bd, e3930d84",
        "the end, Lineup": "4cc34cea, e175d92d, 48d24dbf",
        "the end, Match": "7f916b35, d0cf842e, 6ce25459",
        "the first bell": "459530ba, f7bd9d44, e4cbb35c",
        "the free agents": "dad1bb36, 2dd34110, 9d650a42",
        "the group": "81172e63, ca8e0436, 44cdc8a7",
        "the last bell": "7c6bac54, 88b77454, 0edd3ec5",
        "the last seven plans": "dd55f8a0, d0cf842e, 6ce25459",
        "the lineup": "f51dd439, 1612b1c2, 51236d84",
        "the lineup, locked": "a12de19a, 6dc47516, 13676142",
        "the loadout": "0ecdac62, f7d2755b, f7d2755b",
        "the player's word": "1e8fd48f, 83cfe1e1, e2906bc8",
        "the record": "937e2302, ac0e21d4, d91061d3",
        "their plan": "c7e9de65, de5395c8, 69fe7276",
        "they look": "1467b196, 40687d9b, d422c9f1",
        "they split, Now": "84734679, ac8ef135, aa1fa5f8",
        "they split, Plans": "c1b5a030, a7d2bfcc, 711c07ad",
        "they split, Record": "c30564af, b5669fd3, e37249fe",
        "they write one": "0d8c1add, d6144bbc, 73e21236",
        "tomorrow": "b488f5ae, ac121d76, 7f8c34fa",
        "what they found": "8561567a, 8811ed27, 625ba935",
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
    expect(said(document.activeElement)).toBe('GEV, your Star');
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
    expect(said(document.activeElement)).toBe('GEV, your Star'); // where the player was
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
    const game = show(PHONE, { startAt: 'monday' }), gev = () => pageModel(game.snapshot(), 'GEV', START).plan.prices;
    press('GEV, your Star');
    press(/^See the plan/);
    press(/^Bold: /);
    expect(game.snapshot().styleAt('GEV')).toBe('bold');
    press('Chart');
    await loaded();
    expect(document.querySelector('[data-chart]')).not.toBeNull();
    const { ruleMarks } = lastChart();
    expect(ruleMarks.plan).toMatchObject({ target: gev().bank, stop: gev().out });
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
    preview('?flagship=1');
    const game = document.querySelector('[data-flagship]');
    expect(game.style.paddingBottom).toContain('64px');
    expect(document.querySelector('style').textContent).toContain('button[aria-label="Report a bug"]');
    render(<FlagshipPreview isDesktop />);
    expect(game.style.paddingBottom).toBe('0px');
  });
});
