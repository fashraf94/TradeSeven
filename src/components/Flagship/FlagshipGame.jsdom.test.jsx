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
   * Every word, button, icon and figure at every stop, on January 1, 2027. The day before the screens had been compared with
   * the mockup; what two reviews then mended has been read word for word. Changed on purpose? Then `npx vitest run src/components/Flagship -u` writes the new ones down.
   */
  it('says what it said on January 1, 2027, on all three', () => {
    expect(Object.fromEntries(Object.entries(SAID).map(([stop, by]) => [stop, [PHONE, DOCKED, ROOMY].map((width) => by[width] ?? 'not there').join(', ')]))).toMatchInlineSnapshot(`
      {
        "113 behind": "b5587e88, 66e2e767, 38a6deaf",
        "2:00 PM": "cb749b40, bc739488, d9d3098d",
        "Friday, 2:00 PM": "4d41d3ea, c1315e9c, d19df5aa",
        "Monday morning": "a2d588bb, 9b31f7f0, 89380648",
        "Monday runs": "43351be6, ea9bf8d6, 93af30f6",
        "Monday's close": "0dfe6741, ee27770b, 020d7a09",
        "Monday's close, Free agents": "677b8761, d571ca53, 599d2137",
        "Monday's close, Group": "91ac3266, 035ee89d, e223196a",
        "Monday's close, Lineup": "38e011d0, 8ebf3b35, 133137bd",
        "Monday's close, Match": "0fa42d44, 71440392, 36d6a3b2",
        "Wednesday morning": "3cea120c, 66e2e767, 38a6deaf",
        "a bomb goes off": "75adbd24, f94ac00b, c5d0b878",
        "a plan in the draft": "97f1c5e6, 04499365, 988eb545",
        "a question to both": "760342e6, 4007e5b4, 41b8c2cf",
        "a stock nobody studied": "6d00c75f, 0e6e42b5, 95516c9f",
        "a stock of the board": "e2463c2a, e1d0c128, 7eb38400",
        "a stock picked up": "c484b3ee, 5f64c596, 3ae726b8",
        "no plan yet": "a1c206d8, d56c755b, 60f429f1",
        "one from the list": "1b499e53, b914d064, 31539cfc",
        "one of ours": "76adb10c, 7271e944, 43c2c142",
        "one of theirs": "e0202381, 0a86ef4e, aabcad78",
        "pick 1, and the others": "4a0d2f96, 740e7e45, 1f126cbe",
        "pick 1, yours": "356a9d24, f9c73c89, d4b0f3d9",
        "pick 3, and the others": "a6fdb0cd, 4f2c0a98, d7dce0bb",
        "pick 3, yours": "5f93cccf, 22b57dbc, 8bde6777",
        "pick 5, and the others": "4d852f32, a73fc07f, cd032124",
        "pick 5, yours": "22010601, 47e78134, d1fb6ee0",
        "pick 7, and the others": "860b821c, 6a95c703, 6a95c703",
        "pick 7, yours": "c6c1cd4f, e2b8c8ce, 217b6f85",
        "signed": "977245de, 08592305, 7f2be9ef",
        "studied tonight": "b6df4231, 82b7d8d4, 4fe3ff90",
        "the Huddle, Now": "a3fdf1a9, e264d031, 50c4c268",
        "the Huddle, Plans": "a960d016, d160d5de, 25abc125",
        "the Huddle, Record": "7df81a33, eb800b7b, 20bc5ffa",
        "the coaches": "3a4ade3a, 1ab8ff96, 1ab8ff96",
        "the cup": "857beaa6, 0869f9ff, not there",
        "the directions": "051c0b2e, d77df078, d77df078",
        "the end, Free agents": "76230c5a, fa322533, fcc716a5",
        "the end, Group": "38df8d7c, b3204080, 25a338ed",
        "the end, Lineup": "77552646, 37cd4fe1, ca62b277",
        "the end, Match": "c961ac03, 4c3d55d8, 1db2e653",
        "the first bell": "b4c9dcad, 3351d77f, 914142b5",
        "the free agents": "b433872c, d01b7c8a, fdff3bc4",
        "the group": "14a9dd28, e264d031, 50c4c268",
        "the last bell": "f8f580f0, 2098ddbe, 88a717ff",
        "the last seven plans": "24b58a52, 4c3d55d8, 1db2e653",
        "the lineup": "a7789d68, eb4b76b9, be9c33ef",
        "the lineup, locked": "1231b21d, 46bc04a2, dbbc7b0e",
        "the loadout": "0ecdac62, f7d2755b, f7d2755b",
        "the player's word": "5bc2df01, 765ba9b3, 8b653d90",
        "the record": "047d13e0, c108f50a, 1322a979",
        "their plan": "22b47d7d, b81871fe, 3c99d174",
        "they look": "b26d12c6, aeb499f0, 783c185a",
        "they split, Now": "f00a3dc8, bc739488, d9d3098d",
        "they split, Plans": "21199c02, 768993c2, 6dfb8175",
        "they split, Record": "c3a70487, 68bf71c7, 094ee6be",
        "they write one": "ab8d7f42, fa9d8945, b9c317ff",
        "tomorrow": "c8bd593b, 3cbdb454, 18bc8d78",
        "what they found": "c7d70722, 8aedd2ed, 477bf273",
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
    expect(said(document.activeElement)).toBe('GEV, your Star, Uptrend holding');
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
    expect(said(document.activeElement)).toBe('GEV, your Star, Uptrend holding'); // where the player was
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
