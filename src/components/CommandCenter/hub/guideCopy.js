// src/components/CommandCenter/hub/guideCopy.js
//
// The onboarding guide — EVERY WORD IT SAYS, in one table, as the founder approved them (Dec 24, 2026; the go's section 4; the three lines of G7:
// Dec 29, 2026). The names in the comments (M1, G4, T3) are that list's. A word the hub had already is not written twice: "1 of 2 today", "Try again", "Play the pattern" and
// the League week's checking line are read from their own tables.
//   - `agent` is what the research agent is called where the word stands: `agentCalled` below.
//   - A date, a count and a stock's name are handed in and never written here. The date is the server's, in the hub's own words for a day.
// Pinned to the letter by hub/guideCopy.test.js.

/** The research agent's name; without one, the hub's own words for it, small in the middle of a sentence. */
export function agentCalled(name) {
  return name ? { first: name, inside: name } : { first: 'Your agent', inside: 'your agent' };
}

export const GUIDE_COPY = /* @__PURE__ */ Object.freeze({
  meet: Object.freeze({
    title: 'Meet your two agents', // M1
    lead: 'They work on the same plan from two sides. One checks the business. The other reads the price chart.', // M2
    agent: 'Your research agent', // M3
    agentDoes: 'You give it a direction. It finds companies, checks facts against their sources, and writes down what could go wrong.',
    named: 'You named it when you signed up.', // M4
    archetype: 'Your archetype', // M5
    pick: 'Pick one',
    archetypeDoes: 'It reads the price chart every market night and waits for its own pattern.',
    /** By the archetype's code: M6, M7. One that is offered has its line here. */
    one: Object.freeze({
      momentum_chaser: 'Joins strength. It waits for a rising stock to dip and turn back up.',
      diversifier: 'Adds what is missing. It waits for a stock to climb back over its average, in a sector your plans do not cover.',
    }),
    go: 'Continue', // M9
    pickFirst: 'Pick an archetype to continue.',
    later: 'You can change it later.',
    traits: (archetype) => `This also replaces your agent's traits with ${archetype}'s starter set.`,
    /** M10: a League week holds it, with the day it is scored after or without one; or a game runs on the ranked agent itself. */
    lockedWeek: (archetype, day) => `Your archetype stays ${archetype} until your League week is scored${day ? `, after the close on ${day}` : ''}. You can go on with ${archetype}, and change it then.`,
    lockedGame: (archetype) => `You are in a game right now, so your archetype stays ${archetype} until it ends. You can go on with ${archetype}, and change it after the game.`,
    /** M11: the same two, for an archetype with no pattern in this pilot. */
    lockedWeekNoPattern: (archetype, day) => `Your archetype stays ${archetype} until your League week is scored${day ? `, after the close on ${day}` : ''}, and ${archetype} has no pattern in this pilot. Your research agent can start. Pick another archetype when the week is scored.`,
    lockedGameNoPattern: (archetype) => `You are in a game right now, and ${archetype} has no pattern in this pilot. Your research agent can start. Pick another archetype when the game ends.`,
    notSaved: 'Your pick was not saved. Try again.', // M12
  }),
  strip: Object.freeze({
    parts: Object.freeze(['Meet your agents', 'Start with a thought', 'Watch them work', 'Read a plan', 'Follow it']), // G1
    step: (n, of) => `Step ${n} of ${of}`, // G2
    skip: 'Skip the guide', // G3
    start: (agent) => `Bring something you saw, or say it in your own words. ${agent.first} helps you turn it into a direction.`, // G4
    wait: 'While they work, watch the pattern your archetype waits for.', // G5
    /** G6: "Open one" with several plans, "Open it" with one; the chart's part only for an archetype with a pattern. */
    read: (several, archetype) => `Open ${several ? 'one' : 'it'}. You will see the idea${archetype ? `, what could go wrong, and what ${archetype} sees on the chart` : ' and what could go wrong'}.`,
    nothing: 'No plan this time. That happens, and it is better than a weak plan. Try another direction.', // G7
    /** Only while the companies the research found are buttons under it. */
    nothingNamed: 'No plan this time. That happens, and it is better than a weak plan. Try a company the research found, or another direction.',
    nothingBothUsed: 'No plan this time. That happens, and it is better than a weak plan. You can give another direction tomorrow.',
  }),
  places: Object.freeze({
    title: 'Where do you hear about stocks?', // P1
    /** P2: by the server's code for the place. */
    names: Object.freeze({ x: 'X', news: 'News', youtube: 'YouTube', reddit: 'Reddit', tiktok: 'TikTok' }),
    bring: Object.freeze({ x: 'Bring a post you saw', news: 'Bring a story you saw', youtube: 'Bring a video you saw', reddit: 'Bring a post you saw', tiktok: 'Bring a post you saw' }),
    tell: (agent) => `Tell ${agent.inside}`,
    own: 'Or say it your way: my power bill keeps going up', // P3
    ownPhone: 'Or say it your way',
    go: 'Continue',
    empty: 'Type a thought first, or pick a place above.', // P7
  }),
  thought: Object.freeze({
    /** P4 */
    saw: Object.freeze({
      x: 'What did you see on X?',
      news: 'What did you see in the news?',
      youtube: 'What did you see on YouTube?',
      reddit: 'What did you see on Reddit?',
      tiktok: 'What did you see on TikTok?',
    }),
    lead: 'Put the idea in your own words. Leave out the tips and the price talk.', // P5
    /** P6: an example in the empty box, never sent. */
    example: Object.freeze({
      x: 'Data centers need more power than whole towns',
      news: 'Utilities are spending more on the power grid',
      youtube: 'Nuclear plants are opening again',
      reddit: 'My electric bill doubled since they built the data center',
      tiktok: 'Everyone at my gym is on the weight-loss shot',
    }),
    go: 'Continue',
    back: 'Back',
  }),
  direction: Object.freeze({
    title: 'Your thought becomes a direction', // T1
    /** T2 */
    from: Object.freeze({
      x: 'What you saw on X',
      news: 'What you saw in the news',
      youtube: 'What you saw on YouTube',
      reddit: 'What you saw on Reddit',
      tiktok: 'What you saw on TikTok',
      own_words: 'What you said',
    }),
    asks: (agent) => `What ${agent.inside} asks`, // T3
    question: 'What do people buy, build or need here?',
    then: 'Name that, and it looks for the companies behind it.',
    title2: 'Your direction', // T4
    example: 'For example: electricity for data centers',
    find: 'Find plans',
    usesOneOfTwo: 'This uses one of your two directions today.', // T5
    usesLast: 'This uses your last direction today.',
    empty: 'Name the thing first. For example: electricity for data centers.', // T6
  }),
  example: Object.freeze({
    tag: 'Example', // W1
    title: (archetype) => `What your ${archetype} waits for`,
    /** W2: by the archetype's code; `days` is the average's own length. */
    lead: Object.freeze({
      momentum_chaser: () => 'It looks for a rising stock that dips and turns back up. These prices are made up.',
      diversifier: (days) => `It looks for a stock that climbs back over its ${days}-day average. These prices are made up.`,
    }),
    end: 'It stops where the pattern stops. What a price does next is never known.', // W3
    play: 'Play the example', // W4
    stock: 'An example stock',
    day: (n) => `day ${n}`,
    see: 'See them',
    close: 'Close',
  }),
  sheet: Object.freeze({
    title: 'You brought a thought. This is a plan.', // C1
    /** C2 */
    from: Object.freeze({ x: 'From X', news: 'From the news', youtube: 'From YouTube', reddit: 'From Reddit', tiktok: 'From TikTok', own_words: 'Your thought' }),
    plan: (stock) => `The ${stock} plan`,
    /** C3: the head over the plan's side of each row, the thought's side, and the plan's. */
    reaches: (company) => `${company}, and how the idea reaches it`,
    wrongFirst: 'What could go wrong, written down first',
    neverSays: 'It never says how it could be wrong.',
    wrongIf: (test) => `Wrong if ${test}.`,
    watches: 'Somebody keeps watching',
    tomorrow: 'Tomorrow there is a new one in the feed.',
    lookAgain: 'You would have to look again on your own.',
    checks: (agent, day) => (day
      ? `Follow it, and ${agent.inside} checks it after the close on ${day}, then keeps checking while you follow it.`
      : `Follow it, and ${agent.inside} keeps checking it.`),
    go: (n) => (n === 1 ? 'See my plan' : `See my ${n} plans`), // C4
  }),
  points: Object.freeze({
    idea: 'This is the idea', // F2
    ideaIs: (stock, agent, sources) => `One line on what ${stock} sells here, and who buys it. ${agent.first} wrote it${sources ? ', and the Evidence tab shows the sources' : ''}.`,
    /**
     * F2 for a plan that opens with its idea in plain words (approved Dec 27, 2026): the whole line when what the company sells stands under
     * the opening, and its first sentence alone when nothing does. `ideaIs` stays for a plan from a company or a ticker alone.
     */
    opensIs: (stock, sells) => `What has to happen, and who gains if it does.${sells ? ` Under it is what ${stock} sells.` : ''}`,
    wrong: 'This matters most', // F3
    wrongIs: (agent) => `${agent.first} writes down what would prove the idea wrong before you follow it. If this happens, the idea is wrong.`,
    none: 'No pattern here, and that is normal', // F4
    noneIs: (archetype) => `On most nights most stocks have none. ${archetype} looks again every market night, and a Play button shows up here when it finds one.`,
    part: (archetype) => `${archetype} sees part of its pattern`,
    partIs: 'Press Play to see how far it got. It looks again every market night.',
    found: (archetype) => `${archetype} found its pattern`, // F5
    foundIs: (levels) => `Press Play to watch it step by step.${levels ? ' It ends on a stop and a target.' : ''}`,
    follow: 'Want to keep watching it?', // F6
    followIs: (several) => `Follow the plan and your agents keep checking it for you.${several ? ' If not, go back and open another one.' : ''}`,
    next: 'Next', // F7
    skip: 'Skip',
    close: 'Close',
  }),
  followed: Object.freeze({
    // N1. A name that ends in a full stop (First BanCorp.) has the sentence's own.
    title: (stock) => `You follow ${stock}${stock.endsWith('.') ? '' : '.'} Now your agents watch it for you.`,
    bought: 'Nothing has been bought.', // N2
    nights: (archetype) => `${archetype} reads the chart every market night`, // N3
    checks: (agent) => `${agent.first} checks the idea every five market days`, // N4
    /** In the day's place when the server sends none: the day has passed, and the check is made on the next market night. */
    nextNight: 'the next market night',
    /** N5: the third is the archetype's. */
    questions: Object.freeze([
      Object.freeze({ ask: 'Is anything going wrong?', how: () => 'It reads the news against what could go wrong.' }),
      Object.freeze({ ask: 'Is the idea more true or less true?', how: () => 'It shows which parts of the idea have a source, and which do not.' }),
      Object.freeze({ ask: 'Is there something worth a new plan?', how: (archetype) => `${archetype} looks for its pattern on the chart.` }),
    ]),
    where: 'Show me where I see it', // N6
    openOther: (stock) => `Open the ${stock} plan`,
  }),
  end: Object.freeze({
    where: 'This is where the plans you follow live.', // E1, its first sentence: the second waits for the update panel
    finish: 'Finish the guide', // E2
  }),
});
