// @vitest-environment jsdom
//
// src/components/Flagship/spoken.jsdom.test.jsx
//
// WHAT A SCREEN READER SAYS BY ITSELF (model/spokenModel.js). Somebody who
// cannot see the screen has to hear that the day began, that the two need them,
// and what came up after a tap, and none of it twice. A day's numbers change
// every half hour; those nobody reads out.

import { describe, expect, it } from 'vitest';
import { PHONE, ROOMY, SCREENS, all, has, key, loaded, onScreen, press, reopen, show, text, until, wait } from './__fixtures__/onScreen.js';

onScreen();

const HUDDLE = /^Huddle\. /;
const READY = 'Ready for Monday. Seven stocks, seven plans. The bell is at 9:30.', SPLIT = 'They split on GEV. You break the tie. 15 minutes left.';
const GEV = 'GE Vernova. Shadow: Star for me. Makes the turbines data centers wait for. I studied it 3 times. Coach: Star for me. Climbing for weeks. My kind of stock.';
const NRG = 'NRG Energy. Shadow: Sign it. Sells power in Texas, where the data centers are going. I have not studied it yet. Coach: I like it. It just broke out. I want in early.';

/** Whatever the game says by itself now. On a phone a page over everything speaks for itself. */
const now = () => all('[role="status"]').map((el) => el.textContent).filter(Boolean);
/** Listens from here on: what is new since it was asked last, one text after the other. */
function listen() {
  let last = now();
  return () => { const is = now(), fresh = is.filter((words) => !last.includes(words)); last = is; return fresh; };
}

describe('a day', () => {
  it.each(SCREENS)('is told in five sentences, whatever its numbers do, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' }), heard = [...now()], fresh = listen(), scores = new Set();
    const follow = async (done) => { for (let n = 0; !done(); n += 1) { if (n > 900) throw new Error('it never came'); await wait(50); heard.push(...fresh()); scores.add(game.snapshot().week.mine); } };
    press(/Start Monday$/);
    heard.push(...fresh());
    await follow(() => game.snapshot().phase === 'check');
    await wait(5000);
    expect(fresh()).toEqual([]); // while they wait nothing is said again
    if (width === PHONE) press(HUDDLE);
    press(/^Side with Coach/);
    heard.push(...fresh());
    await follow(() => game.snapshot().phase === 'after');
    await wait(5000);
    heard.push(...fresh());
    expect(heard).toEqual([READY, 'Nothing needs you. They check the plans at 2:00 PM.', SPLIT, 'You and Coach: keep the plan. Shadow is in. One team.', 'Monday is yours. 215 to 112. The call on GEV was worth 83.']);
    expect(scores.size).toBeGreaterThan(8);
  });
});

describe('after a tap', () => {
  it.each(SCREENS)('both verdicts on the stock are read out, and where the week stands is not said again on the way back, on %s', (_, width) => {
    show(width, { startAt: 'monday' });
    const fresh = listen(), say = (...names) => { names.forEach((name) => press(name)); return fresh(); };
    expect([now(), say('GEV, your Star'), say('GEV, your Star'), say('GEV, your Star')]).toEqual([[READY], [GEV], [], [GEV]]);
    expect([say('Group'), say('Match')]).toEqual([[], []]);
    expect([say('Free agents'), say('Group'), say('Free agents')]).toEqual([[NRG], [], [NRG]]); // the card on top of the free agents is a stock too
  });

  it.each(SCREENS)('the lineup says what comes next, what was done, and why not, on %s', (_, width) => {
    show(width, { startAt: 'monday' });
    press('Lineup');
    const fresh = listen(), say = (name) => { press(name); return fresh(); };
    expect([say(/^MU, /), say(/^ETN, /)]).toEqual([['Now pick who trades places with MU.'], ['You changed it. It counts from the bell.']]);
    expect([say(/^HOOD, /), say(/^GEV, /)]).toEqual([['Now pick who trades places with HOOD.'], ['Robinhood. Shadow: Not yet. A Star needs my homework first. Give me one night. Coach: I would play it. Climbing for weeks. My kind of stock.']]);
  });

  it.each(SCREENS)('a free agent says that its plan is being written, and then what they think of it, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    press('Free agents');
    const fresh = listen(), { symbol } = game.snapshot().free().find((f) => !game.snapshot().hasPlan(f.symbol));
    press(new RegExp(`^${symbol}, `));
    fresh();
    press(/^Make a plan/);
    expect(fresh()).toEqual(['They are writing a plan.']);
    await until(() => !game.snapshot().state.writing[symbol]);
    expect(fresh()).toEqual([expect.stringMatching(/Shadow: .+ Coach: .+/)]);
  });
});

describe('after a question', () => {
  it.each(SCREENS)('in the Huddle both answers are read out, on %s', (_, width) => {
    show(width, { startAt: 'monday' });
    if (width === PHONE) press(HUDDLE);
    const fresh = listen();
    press(/^Can we win/);
    expect(fresh()).toEqual([expect.stringMatching(/^Shadow: .+\. .+ Coach: .+\. .+/)]);
    press(/^Can we win/);
    expect(fresh()).toEqual([]);
  });

  it.each(SCREENS)('to the free agents: that they are looking, and then what they found, on %s', async (_, width) => {
    const game = show(width, { startAt: 'wednesday' });
    press('Free agents');
    const fresh = listen();
    press(/^How can we protect/);
    expect(game.snapshot().state.looking).toBeTruthy();
    expect(fresh()).toEqual([`Looking at ${game.snapshot().free().length} free agents. Only calm ones, with a safe plan.`]);
    await until(() => !game.snapshot().state.looking);
    expect(fresh()).toEqual([expect.stringMatching(/Shadow: .+ Coach: .+/)]);
  });

  it.each(SCREENS)('to the free agents, and something else is opened while they look: what they found is told once that is closed, on %s', async (_, width) => {
    const game = show(width, { startAt: 'wednesday' });
    ['Free agents', /^How can we protect/, width === PHONE ? HUDDLE : 'See the plan for NRG'].forEach((name) => press(name));
    await loaded();
    const fresh = listen();
    await until(() => !game.snapshot().state.looking);
    expect(fresh()).toEqual([]);
    press(/^Close/);
    expect(fresh()).toEqual([expect.stringMatching(/Shadow: .+ Coach: .+/)]);
  });
});

describe('a stock\'s page', () => {
  it.each(SCREENS)('says that the two split while the player reads about another stock, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    press(/Start Monday$/);
    press('MU, your Core');
    press(/^See the plan/);
    await loaded();
    const fresh = listen();
    await until(() => game.snapshot().phase === 'check');
    expect(fresh()).toEqual(['They split on GEV. You decide.']);
    expect(has('They split on GEV. You decide.')).toBe(width === PHONE); // there it is also the button that leads to them; on a desktop they stand beside the page
    key('Escape');
  });
});

describe('on a phone', () => {
  it.each([['a stock\'s page', 'MU, your Core', /^See the plan/], ['a loadout sheet', HUDDLE, 'Plans', /^Coach for next week/]])('%s over everything says what happens, and nothing under it says it again', async (_, ...names) => {
    const game = show(PHONE, { startAt: 'monday' }), split = (said) => said.filter((words) => /^They split on GEV/.test(words)).length, everywhere = () => [...document.querySelectorAll('[role="status"]')].map((el) => el.textContent);
    press(/Start Monday$/);
    names.forEach((name) => press(name));
    await loaded();
    await until(() => game.snapshot().phase === 'check');
    expect([split(now()), split(everywhere())]).toEqual([1, 1]);
  });
});

describe('each thing once, whatever else is open', () => {
  const START = 'Nothing needs you. They check the plans at 2:00 PM.', YES = 'You and Coach: keep the plan. Shadow is in. One team.', EVENING = 'Monday is yours. 215 to 112. The call on GEV was worth 83.', MONDAY = [START, SPLIT, YES, EVENING];
  const ANSWER = /^(Side with Coach|Keep the plan)/, MU = 'Now pick who trades places with MU.', CHANGED = 'You changed it. It counts from the bell.', TEAMS = 'Each agent names one Star. Pick two to trade places.';
  const PWR = 'Your new signing: Quanta Services. Joins Tuesday. HOOD leaves at the bell. Shadow: Give me one night with PWR.', NIGHT = 'Quanta Services. Shadow studies it tonight. It can be a Star from Tuesday.';

  /** From here to the evening of Monday: everything that is said, with the tie answered where `answer` says. */
  async function toEvening(game, fresh, answer = () => press(ANSWER)) {
    const heard = [], until = async (phase) => { for (let n = 0; game.snapshot().phase !== phase; n += 1) { if (n > 900) throw new Error('it never came'); await wait(50); heard.push(...fresh()); } };
    await until('check');
    answer();
    heard.push(...fresh());
    await until('after');
    await wait(3000);
    return [...heard, ...fresh()];
  }
  const inHuddle = (width, ...names) => () => { if (width === PHONE) press(HUDDLE); names.forEach((name) => press(name)); if (width === PHONE) press('Close the Huddle'); };

  it.each(SCREENS)('a day is told while the free agents are open, and their card is not read out again, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    press('Free agents');
    const fresh = listen();
    press(/Start Monday$/);
    expect([...fresh(), ...await toEvening(game, fresh, inHuddle(width, ANSWER))]).toEqual(MONDAY);
  });

  it.each(SCREENS)('a day is told after its next lineup was changed, and the change only once, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    ['Lineup', /Start Monday$/, 'Tue'].forEach((name) => press(name));
    const fresh = listen(), say = (...names) => { names.forEach((name) => press(name)); return fresh(); };
    expect([say(/^MU, /), say(/^ETN, /)]).toEqual([[MU], [CHANGED]]);
    expect([say('Match'), say('Lineup', 'Tue'), say(/^MU, /), say(/^MU, /)]).toEqual([[], [], [MU], []]); // gone and back, picked up and put down
    expect([say('Undo'), say(/^MU, /), say(/^ETN, /)]).toEqual([[TEAMS], [MU], [CHANGED]]);
    expect(await toEvening(game, fresh, inHuddle(width, ANSWER))).toEqual(MONDAY.slice(1));
  });

  it.each(SCREENS)('a day is told over a question that is still open, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' }), ask = () => { if (width === PHONE) press(HUDDLE); press(/^Can we win/); };
    ask();
    if (width === PHONE) press('Close the Huddle');
    const fresh = listen();
    press(/Start Monday$/);
    const heard = fresh();
    if (width === PHONE) { ask(); fresh(); }
    expect([...heard, ...await toEvening(game, fresh)]).toEqual(MONDAY);
  });

  it.each(SCREENS)('a day is told over a stock\'s page, the answer given there too, and the way back says nothing, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    [/Start Monday$/, 'GEV, your Star', /^See the plan/].forEach((name) => press(name));
    expect(now()).toEqual([]); // the page says its own name, and what was said before it is over
    const fresh = listen();
    expect(await toEvening(game, fresh)).toEqual(['They split on GEV. You decide.', YES, EVENING]);
    press(/^Close/);
    expect(now()).toEqual([]);
  });

  it.each(SCREENS)('a day is told under the sheet that changes next week\'s coach, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    press(/Start Monday$/);
    if (width === PHONE) press(HUDDLE);
    ['Plans', /^Coach for next week/].forEach((name) => press(name));
    const heard = [], fresh = listen();
    for (let n = 0; game.snapshot().phase !== 'check'; n += 1) { if (n > 900) throw new Error('it never came'); await wait(50); heard.push(...fresh()); }
    expect(heard).toEqual([SPLIT]);
  });

  it.each(SCREENS)('the tie is not told again after a look at a stock, and its own stock has a sheet only on a phone, on %s', (_, width) => {
    show(width, { startAt: 'check' });
    const fresh = listen(), say = (...names) => { names.forEach((name) => press(name)); return fresh(); };
    expect([now(), say('MU, your Core'), say('MU, your Core'), say('Group'), say('Match')]).toEqual([[SPLIT], [expect.stringMatching(/^Micron\. Shadow: Star for me\. /)], [], [], []]);
    expect(say('GEV, your Star')).toEqual(width === PHONE ? [GEV] : []); // on a desktop the Huddle goes on about the tie
  });

  it.each(SCREENS)('a signing and the night it gets are told once, on %s', async (_, width) => {
    const game = show(width, { startAt: 'monday' });
    press('Free agents');
    const fresh = listen(), say = (...names) => { names.forEach((name) => press(name)); return fresh(); };
    press(/Start Monday$/);
    await toEvening(game, fresh, inHuddle(width, ANSWER));
    expect([say(/^Sign PWR/), say('Match'), say('Free agents')]).toEqual([[PWR], [], []]);
    expect([say(/^Dig deeper on PWR/), say('Group'), say('Free agents')]).toEqual([[NIGHT], [], []]);
  });

  it.each(SCREENS)('a day goes on while a new stock still waits for its night, on %s', async (_, width) => {
    const game = show(width, { startAt: 'wednesday' });
    press('Free agents');
    const fresh = listen(), heard = [];
    press(/^Sign NRG/);
    expect(fresh()).toEqual(['Your new signing: NRG Energy. Joins today. HOOD leaves at the bell. Shadow: Give me one night with NRG.']);
    press(/Start Wednesday$/);
    for (let n = 0; game.snapshot().phase !== 'check'; n += 1) { if (n > 2000) throw new Error('it never came'); await wait(50); heard.push(...fresh()); }
    expect(heard).toEqual(['Nothing needs you. The plans are doing the work.', START, 'They split on NRG. You break the tie. 15 minutes left.']); // nobody is needed before Friday
  });
});

describe('whose words they are', () => {
  it.each(SCREENS)('a rival\'s stock has its place on a phone\'s sheet, and on a desktop the Huddle\'s own words, on %s', (_, width) => {
    show(width, { startAt: 'monday' });
    const fresh = listen();
    press(/^INTC, /);
    const [words, more] = fresh(), line = 'Still rebuilding its chip business.';
    expect(more).toBeUndefined();
    expect(words).toContain(width === PHONE ? `Intel. Shadow: Maya's Core. ${line} Coach: ` : `Intel. Shadow: It can swing. ${line} Coach: `);
    const [shadow, coach] = words.replace('Intel. Shadow: ', '').split(' Coach: ');
    for (const sentence of [shadow, coach].flatMap((said) => said.match(/[^.]+/g)).map((s) => s.trim()).filter(Boolean)) expect(text()).toContain(sentence); // and they stand on the screen
  });
});

describe('the draft', () => {
  it('says on a wide screen that a plan is being written', async () => {
    const game = show(ROOMY, { startAt: 'draft' }), symbol = game.snapshot().draftBoard().board.find((s) => !game.snapshot().hasPlan(s));
    press(new RegExp(`^${symbol}, `));
    const fresh = listen();
    press(/^Make a plan/);
    expect(fresh()).toEqual(['They are writing a plan.']);
    await until(() => !game.snapshot().state.writing[symbol]);
    expect(fresh()).toHaveLength(1);
    expect(text()).not.toContain('They are writing a plan.');
  });

  it.each(SCREENS)('tells the player\'s own turn once, whatever they look at until then, on %s', async (_, width) => {
    for (const names of [[], [/^VST, /], [/^VST, /, /^See the plan(,| for) VST/]]) {
      const game = show(width, { startAt: 'draft' }), heard = [];
      expect(now()).toEqual(['Your pick. Then your team picks the next one.']);
      ['Draft GEV', ...names].forEach((name) => press(name));
      await loaded();
      const fresh = listen();
      await until(() => { heard.push(...fresh()); return !game.snapshot().state.draft.running; });
      expect([...heard, ...fresh()]).toEqual(['Your pick. Your team took RCL. It was Coach\'s turn.']);
      reopen();
    }
  });
});
