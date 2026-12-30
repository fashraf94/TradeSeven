// src/components/CommandCenter/hub/guideCopy.test.js
//
// The guide's words, TO THE LETTER of the founder's approval of Dec 24, 2026 (the go, section 4). Each expected line is typed here from that
// list, never read from the table. A changed word is a new approval, and both files change with it.

import { describe, expect, it } from 'vitest';
import { CHECK_INTERVAL_SESSIONS } from '../../../../api/_utils/planWakes/intervals.js';
import { GUIDE_COPY as G, agentCalled } from './guideCopy';

const NOVA = agentCalled('Nova');
const TF = 'Trend Follower';
const DAY = 'Wed Dec 30';

const LINES = [
  ['M1', G.meet.title, 'Meet your two agents'],
  ['M2', G.meet.lead, 'They work on the same plan from two sides. One checks the business. The other reads the price chart.'],
  ['M3', G.meet.agent, 'Your research agent'],
  ['M3', G.meet.agentDoes, 'You give it a direction. It finds companies, checks facts against their sources, and writes down what could go wrong.'],
  ['M4', G.meet.named, 'You named it when you signed up.'],
  ['M5', G.meet.archetype, 'Your archetype'],
  ['M5', G.meet.pick, 'Pick one'],
  ['M5', G.meet.archetypeDoes, 'It reads the price chart every market night and waits for its own pattern.'],
  ['M6', G.meet.one.momentum_chaser, 'Joins strength. It waits for a rising stock to dip and turn back up.'],
  ['M7', G.meet.one.diversifier, 'Adds what is missing. It waits for a stock to climb back over its average, in a sector your plans do not cover.'],
  ['M9', G.meet.go, 'Continue'],
  ['M9', G.meet.pickFirst, 'Pick an archetype to continue.'],
  ['M9', G.meet.later, 'You can change it later.'],
  ['new', G.meet.traits(TF), 'This also replaces your agent\'s traits with Trend Follower\'s starter set.'],
  ['M10 week', G.meet.lockedWeek(TF, DAY), 'Your archetype stays Trend Follower until your League week is scored, after the close on Wed Dec 30. You can go on with Trend Follower, and change it then.'],
  ['M10 week, no day', G.meet.lockedWeek(TF, null), 'Your archetype stays Trend Follower until your League week is scored. You can go on with Trend Follower, and change it then.'],
  ['M10 game', G.meet.lockedGame(TF), 'You are in a game right now, so your archetype stays Trend Follower until it ends. You can go on with Trend Follower, and change it after the game.'],
  ['M11 week', G.meet.lockedWeekNoPattern('Speculator', DAY), 'Your archetype stays Speculator until your League week is scored, after the close on Wed Dec 30, and Speculator has no pattern in this pilot. Your research agent can start. Pick another archetype when the week is scored.'],
  ['M11 week, no day', G.meet.lockedWeekNoPattern('Speculator', null), 'Your archetype stays Speculator until your League week is scored, and Speculator has no pattern in this pilot. Your research agent can start. Pick another archetype when the week is scored.'],
  ['M11 game', G.meet.lockedGameNoPattern('Speculator'), 'You are in a game right now, and Speculator has no pattern in this pilot. Your research agent can start. Pick another archetype when the game ends.'],
  ['M12', G.meet.notSaved, 'Your pick was not saved. Try again.'],
  ['G2', G.strip.step(2, 5), 'Step 2 of 5'],
  ['G3', G.strip.skip, 'Skip the guide'],
  ['G4', G.strip.start(NOVA), 'Bring something you saw, or say it in your own words. Nova helps you turn it into a direction.'],
  ['G5', G.strip.wait, 'While they work, watch the pattern your archetype waits for.'],
  ['G6 several', G.strip.read(true, TF), 'Open one. You will see the idea, what could go wrong, and what Trend Follower sees on the chart.'],
  ['G6 one', G.strip.read(false, TF), 'Open it. You will see the idea, what could go wrong, and what Trend Follower sees on the chart.'],
  ['G6 no pattern', G.strip.read(true, null), 'Open one. You will see the idea and what could go wrong.'],
  ['G6 no pattern, one', G.strip.read(false, null), 'Open it. You will see the idea and what could go wrong.'],
  // the founder's yes of 29 Dec 2026, letter for letter
  ['G7', G.strip.nothing, 'No plan this time. That happens, and it is better than a weak plan. Try another direction.'],
  ['G7 companies found', G.strip.nothingNamed, 'No plan this time. That happens, and it is better than a weak plan. Try a company the research found, or another direction.'],
  ['G7 both used', G.strip.nothingBothUsed, 'No plan this time. That happens, and it is better than a weak plan. You can give another direction tomorrow.'],
  ['P1', G.places.title, 'Where do you hear about stocks?'],
  ['P2', G.places.tell(NOVA), 'Tell Nova'],
  ['P3', G.places.own, 'Or say it your way: my power bill keeps going up'],
  ['P3 phone', G.places.ownPhone, 'Or say it your way'],
  ['P3', G.places.go, 'Continue'],
  ['P5', G.thought.lead, 'Put the idea in your own words. Leave out the tips and the price talk.'],
  ['P7', G.places.empty, 'Type a thought first, or pick a place above.'],
  ['Back', G.thought.back, 'Back'],
  ['T1', G.direction.title, 'Your thought becomes a direction'],
  ['T3', G.direction.asks(NOVA), 'What Nova asks'],
  ['T3', G.direction.question, 'What do people buy, build or need here?'],
  ['T3', G.direction.then, 'Name that, and it looks for the companies behind it.'],
  ['T4', G.direction.title2, 'Your direction'],
  ['T4', G.direction.example, 'For example: electricity for data centers'],
  ['T4', G.direction.find, 'Find plans'],
  ['T5', G.direction.usesOneOfTwo, 'This uses one of your two directions today.'],
  ['T5', G.direction.usesLast, 'This uses your last direction today.'],
  ['T6', G.direction.empty, 'Name the thing first. For example: electricity for data centers.'],
  ['W1', G.example.tag, 'Example'],
  ['W1', G.example.title(TF), 'What your Trend Follower waits for'],
  ['W2 Trend Follower', G.example.lead.momentum_chaser(50), 'It looks for a rising stock that dips and turns back up. These prices are made up.'],
  ['W2 Diversifier', G.example.lead.diversifier(50), 'It looks for a stock that climbs back over its 50-day average. These prices are made up.'],
  ['W3', G.example.end, 'It stops where the pattern stops. What a price does next is never known.'],
  ['W4', G.example.play, 'Play the example'],
  ['small words', G.example.stock, 'An example stock'],
  ['small words', G.example.day(12), 'day 12'],
  ['small words', G.example.see, 'See them'],
  ['small words', G.example.close, 'Close'],
  ['C1', G.sheet.title, 'You brought a thought. This is a plan.'],
  ['C2', G.sheet.plan('Quanta'), 'The Quanta plan'],
  ['C3 row 1', G.sheet.reaches('Quanta Services'), 'Quanta Services, and how the idea reaches it'],
  ['C3 row 2', G.sheet.neverSays, 'It never says how it could be wrong.'],
  ['C3 row 2', G.sheet.wrongIf('orders fall'), 'Wrong if orders fall.'],
  ['C3 row 2', G.sheet.wrongFirst, 'What could go wrong, written down first'],
  ['C3 row 3', G.sheet.tomorrow, 'Tomorrow there is a new one in the feed.'],
  ['C3 row 3', G.sheet.lookAgain, 'You would have to look again on your own.'],
  ['C3 row 3', G.sheet.checks(NOVA, DAY), 'Follow it, and Nova checks it after the close on Wed Dec 30, then keeps checking while you follow it.'],
  ['C3 row 3, no day', G.sheet.checks(NOVA, null), 'Follow it, and Nova keeps checking it.'],
  ['C3 row 3', G.sheet.watches, 'Somebody keeps watching'],
  ['C4', G.sheet.go(3), 'See my 3 plans'],
  ['C4 one', G.sheet.go(1), 'See my plan'],
  ['F2', G.points.idea, 'This is the idea'],
  ['F2', G.points.ideaIs('Quanta', NOVA, true), 'One line on what Quanta sells here, and who buys it. Nova wrote it, and the Evidence tab shows the sources.'],
  ['F2 no Evidence tab', G.points.ideaIs('Quanta', NOVA, false), 'One line on what Quanta sells here, and who buys it. Nova wrote it.'],
  // Plain plan ideas, Part A (approved on a card, Dec 27, 2026; the plan thread's ruling D3): a plan that opens with its idea.
  ['F2, a plan that opens with its idea', G.points.opensIs('Quanta', true), 'What has to happen, and who gains if it does. Under it is what Quanta sells.'],
  ['F2, the same with no line on what it sells', G.points.opensIs('Quanta', false), 'What has to happen, and who gains if it does.'],
  ['F3', G.points.wrong, 'This matters most'],
  ['F3', G.points.wrongIs(NOVA), 'Nova writes down what would prove the idea wrong before you follow it. If this happens, the idea is wrong.'],
  ['F4', G.points.none, 'No pattern here, and that is normal'],
  ['F4', G.points.noneIs(TF), 'On most nights most stocks have none. Trend Follower looks again every market night, and a Play button shows up here when it finds one.'],
  ['F4 part', G.points.part(TF), 'Trend Follower sees part of its pattern'],
  ['F4 part', G.points.partIs, 'Press Play to see how far it got. It looks again every market night.'],
  ['F5', G.points.found(TF), 'Trend Follower found its pattern'],
  ['F5 with both', G.points.foundIs(true), 'Press Play to watch it step by step. It ends on a stop and a target.'],
  ['F5 without', G.points.foundIs(false), 'Press Play to watch it step by step.'],
  ['F6', G.points.follow, 'Want to keep watching it?'],
  ['F6 several', G.points.followIs(true), 'Follow the plan and your agents keep checking it for you. If not, go back and open another one.'],
  ['F6 one', G.points.followIs(false), 'Follow the plan and your agents keep checking it for you.'],
  ['F7', G.points.next, 'Next'],
  ['F7', G.points.skip, 'Skip'],
  ['F7', G.points.close, 'Close'],
  ['N1', G.followed.title('Quanta'), 'You follow Quanta. Now your agents watch it for you.'],
  ['N1, a name that ends in a full stop', G.followed.title('First BanCorp.'), 'You follow First BanCorp. Now your agents watch it for you.'],
  ['N2', G.followed.bought, 'Nothing has been bought.'],
  ['N3', G.followed.nights(TF), 'Trend Follower reads the chart every market night'],
  ['N4', G.followed.checks(NOVA), 'Nova checks the idea every five market days'],
  ['carry 5', G.followed.nextNight, 'the next market night'],
  ['N6', G.followed.where, 'Show me where I see it'],
  ['N6', G.followed.openOther('Eaton'), 'Open the Eaton plan'],
  ['E1', G.end.where, 'This is where the plans you follow live.'],
  ['E2', G.end.finish, 'Finish the guide'],
];

const PLACES = ['x', 'news', 'youtube', 'reddit', 'tiktok'];

describe('the guide\'s words are the approved ones', () => {
  it.each(LINES)('%s: %s', (_name, said, approved) => {
    expect(said).toBe(approved);
  });

  it('G1: the five parts', () => {
    expect(G.strip.parts).toEqual(['Meet your agents', 'Start with a thought', 'Watch them work', 'Read a plan', 'Follow it']);
  });

  it('P2, P4, P6, T2, C2: each place has its own words', () => {
    expect(PLACES.map((p) => G.places.names[p])).toEqual(['X', 'News', 'YouTube', 'Reddit', 'TikTok']);
    expect(PLACES.map((p) => G.places.bring[p])).toEqual(['Bring a post you saw', 'Bring a story you saw', 'Bring a video you saw', 'Bring a post you saw', 'Bring a post you saw']);
    expect(PLACES.map((p) => G.thought.saw[p])).toEqual(['What did you see on X?', 'What did you see in the news?', 'What did you see on YouTube?', 'What did you see on Reddit?', 'What did you see on TikTok?']);
    expect(PLACES.map((p) => G.thought.example[p])).toEqual([
      'Data centers need more power than whole towns', 'Utilities are spending more on the power grid', 'Nuclear plants are opening again',
      'My electric bill doubled since they built the data center', 'Everyone at my gym is on the weight-loss shot',
    ]);
    expect([...PLACES, 'own_words'].map((p) => G.direction.from[p])).toEqual(['What you saw on X', 'What you saw in the news', 'What you saw on YouTube', 'What you saw on Reddit', 'What you saw on TikTok', 'What you said']);
    expect([...PLACES, 'own_words'].map((p) => G.sheet.from[p])).toEqual(['From X', 'From the news', 'From YouTube', 'From Reddit', 'From TikTok', 'Your thought']);
  });

  it('N5: the three questions, the third in the archetype\'s name', () => {
    expect(G.followed.questions.map((q) => [q.ask, q.how(TF)])).toEqual([
      ['Is anything going wrong?', 'It reads the news against what could go wrong.'],
      ['Is the idea more true or less true?', 'It shows which parts of the idea have a source, and which do not.'],
      ['Is there something worth a new plan?', 'Trend Follower looks for its pattern on the chart.'],
    ]);
  });
});

describe('what the words lean on', () => {
  it('without a name the agent is the hub\'s own words, small in the middle of a sentence', () => {
    const none = agentCalled(null);
    expect(G.strip.start(none)).toContain('. Your agent helps you');
    expect(G.places.tell(none)).toBe('Tell your agent');
    expect(G.direction.asks(none)).toBe('What your agent asks');
    expect(G.sheet.checks(none, null)).toBe('Follow it, and your agent keeps checking it.');
    expect(G.followed.checks(none)).toBe('Your agent checks the idea every five market days');
  });

  it('N4\'s "five" is the night check\'s own interval for a plan that is holding (api/_utils/planWakes/intervals.js)', () => {
    const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
    expect(G.followed.checks(NOVA)).toContain(` every ${words[CHECK_INTERVAL_SESSIONS.follow]} market days`);
  });

  it('no em dash, and none of the words the guide may not say', () => {
    const said = JSON.stringify([...LINES.map(([, words]) => words), ...Object.values(G.thought.example)]);
    expect(said).not.toMatch(/[\u2013\u2014]/);
    expect(said).not.toMatch(/All done|remember|overnight|last night/i);
  });
});
