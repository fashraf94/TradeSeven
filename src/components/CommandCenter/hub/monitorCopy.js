// src/components/CommandCenter/hub/monitorCopy.js
//
// Monitoring in tabs — EVERY WORD ITS SCREENS SAY, in one table. The founder approved the lines on cards of Dec 24, 25 and 28, 2026, and three more
// with a yes on Dec 29: a later approval wins over an earlier one. No line here is a draft. Four labels are on no card, because they are the locked
// drawing's own: "Sector fund" (price.fundName), "High" and "Report" (replay.short), and the agent's name before "still writing this week"
// (notes.writing).
// A word the hub had already is not written twice: "Stop following", "Keep following", "What has to be true", "Try again", the chart's play
// words and its levels' names are read from PLANS_HUB_COPY. The scan's word and line, a check's own line, the plan's test and the steps are the server's, as sent.
//   - `agent` is what the research agent is called where the word stands: `agentOf` below.
//   - A date, a count, a percent, a price and a name are handed in and never written here, the length of an average too.
//   - `pattern` is the one part no card holds yet: the plan thread's lines A1 to A7 of Dec 31, 2026, letter for letter. They are drawn only while
//     their switch is on (src/config/planPatternStateFlags.js), and the founder reads them on the screen before it is.
// Pinned to the letter by hub/monitorCopy.test.js.

/** The research agent's name; without one, the hub's own words for it, small inside a sentence. The guide's own rule (guideCopy.js agentCalled), which may not be read while the guide is off; a test holds the two equal. */
export const agentOf = (name) => (name ? { first: name, inside: name } : { first: 'Your agent', inside: 'your agent' });

/** A name with its possessive ending, by the usual rule: "Eaton's", "Quanta Services'", and "Kohl's" as it is. A symbol is in capitals, so it always has the first. */
export const possessiveOf = (name) => (/[^\p{L}\p{N}]s$/u.test(name) ? name : `${name}${/s$/.test(name) ? '\'' : '\'s'}`);

export const MONITOR_COPY = /* @__PURE__ */ Object.freeze({
  /** The section: its name in the row of sections, which an open row says to a screen reader alone, and the link that leads to it. */
  section: Object.freeze({ name: 'Monitoring', open: 'Open Monitoring' }),
  /** A read that failed, with "Try again" beside it. */
  notLoaded: 'This could not be loaded.',
  /** The list of followed plans: its count, its five columns, and what each row says of its last check. `day` is the server's own short day. */
  rows: Object.freeze({
    count: (n, max) => `Following ${n} of ${max}`,
    columns: Object.freeze({ plan: 'Plan you follow', wrong: 'What could go wrong', next: 'Next check', research: 'Research', last: 'Last check' }),
    wrongIf: (test) => `What could go wrong: ${test}`,
    notChecked: 'Not checked yet',
    firstCheck: (day) => `Not checked yet · first check ${day}`,
    firstCheckDue: 'Not checked yet · first check due',
    quiet: (day) => `Checked ${day} · quiet`,
    readThrough: (day) => `Checked ${day} · something to read`,
    strained: 'Strained · your call',
    gap: (day) => `Checked ${day} · could not read everything`,
    ended: (day) => `Ended ${day}`,
  }),
  /**
   * The archetype's pattern on the stock of a followed plan (the plan thread's page of Dec 31, 2026, lines A1 to A7). A row says one line: the read's
   * answer for the read's own night, by the answer's code as the server sent it, or that there is no read for the stock. Each answer is for one
   * night: `day` is that night in the server's own words ("Mon Jan 11"). `archetype` is the archetype's name. `lead` stands under the pilot
   * Overview's heading, after its own lead, while the archetype has a pattern and a plan is followed. An archetype with no pattern has the plan
   * page's own line there (PLANS_HUB_COPY.chart.none), which is not written twice.
   */
  pattern: Object.freeze({
    answers: Object.freeze({
      found: (archetype, day) => `${possessiveOf(archetype)} pattern, ${day}: Found`,
      waiting: (archetype, day) => `${possessiveOf(archetype)} pattern, ${day}: Waiting`,
      nothing_yet: (archetype, day) => `${possessiveOf(archetype)} pattern, ${day}: Nothing yet`,
      not_judged: (archetype, day) => `${possessiveOf(archetype)} pattern, ${day}: Not judged`,
    }),
    noRead: (archetype) => `${possessiveOf(archetype)} pattern: No read for this stock`,
    lead: 'After each market day, your archetype looks for its pattern on the stock of each plan you follow.',
  }),
  /** The head: one line chosen by the server's code, and the two days under it. */
  head: Object.freeze({
    days: (checked, next) => `Checked ${checked} · next check ${next}`,
    checked: (day) => `Checked ${day}`,
    next: (day) => `Next check ${day}`,
    quiet: 'Nothing is going wrong.',
    oneOpen: 'One part of the idea still has no source.',
    noSource: 'Neither part of the idea has a source yet.',
    readThrough: 'There is news that touches the idea. Nothing is going wrong.',
    strained: 'Something counts against the idea. It is your call.',
    wrongIf: 'The plan ended. What would prove the idea wrong has happened.',
    gap: 'This check could not read everything. Nothing has changed.',
    notChecked: (day) => `Not checked yet. The first check is due ${day}.`,
    stillStrained: (day) => `Checked ${day}. Nothing new. Still strained.`,
  }),
  /** The words around the agent, and what each says. */
  mind: Object.freeze({
    report: (stock) => `${possessiveOf(stock)} report`,
    expected: (day) => `Expected ${day}.`,
    test: 'The plan\'s test',
    reports: (day) => `It reports ${day}.`,
    /** Of a day that is only expected so far. */
    reportExpected: (day) => `Its report is expected ${day}.`,
    headlines: (n) => (n === 1 ? '1 headline' : `${n} headlines`),
    allRead: 'All read for the last check.',
  }),
  tabs: Object.freeze({ plan: 'Plan', calendar: 'Calendar', dig: 'Dig Deeper', notes: 'Agent Notes' }),
  slides: Object.freeze({ idea: 'The idea', firstCheck: 'First check', lastCheck: 'Last check', wrong: 'What proves it wrong', price: 'Price', built: 'What built up' }),
  /** The idea's two parts. The level's words are the server's (api/_utils/directionPlans/lines.js ROW_LINES.evidence), by the code the panel sends; a test holds them equal. */
  idea: Object.freeze({
    hasSource: 'Has a source',
    open: 'Still open',
    noSourceYet: (words) => `No source yet shows this part of the idea: ${words}`,
    levels: Object.freeze({ thin: 'Thin', supported: 'Supported', well: 'Well supported' }),
    openPlan: (stock) => `Open the ${stock} plan`,
  }),
  /** The last check, in three answers. */
  answers: Object.freeze({
    title: 'The last check, in three answers',
    wrong: 'Is anything going wrong?',
    truer: 'Is the idea more true or less true?',
    worth: 'Is there something worth a new plan?',
    /** The heading before the first check, and what each question's answer comes from then: the guide's own three lines. */
    threeQuestions: 'The first check answers three questions.',
    willRead: 'It reads the news against what could go wrong.',
    willShow: 'It shows which parts of the idea have a source, and which do not.',
    willLook: (archetype) => `${archetype} looks for its pattern on the chart.`,
    no: 'No',
    closer: 'Closer to it',
    ended: 'Yes, the plan has ended',
    notKnown: 'Not known this time',
    noChange: 'No change',
    nothingTouches: 'Nothing in the news touches what could go wrong.',
    oneArticle: 'One article never ends a plan.',
    whyFell: (stock, percent, day) => `Why now: ${stock} fell ${percent}% on ${day}, an unusual move for it.`,
    whyRose: (stock, percent, day) => `Why now: ${stock} rose ${percent}% on ${day}, an unusual move for it.`,
    parts: (n, of) => `${n} of ${of} parts`,
    reaches: (stock) => `How it reaches ${stock}`,
    /** By the state of the part's source. */
    states: Object.freeze({
      shown: 'Shown by a source', not_shown: 'Not shown yet', stale: 'Shown, but the source is old', unconfirmed: 'Not confirmed',
      supported: 'Supported by a source', not_supported: 'Not supported yet',
    }),
    everyPart: 'Every part of the idea has a source.',
    onePartOpen: 'One part has a source. The other is still open.',
    health: 'Plan health',
    was: (state) => `was ${state}`,
    /** An answer was given on an update that is not there any more. */
    updateGone: 'This update is no longer here.',
  }),
  /** What the player can do, and the line after each. */
  act: Object.freeze({
    again: 'Check again',
    kept: 'You kept following.',
    next: (day) => `Next check ${day}.`,
    due: 'Next check is due.',
    whileStrained: (agent) => `While strained, ${agent.inside} looks again every market day.`,
    asked: (agent) => `Asked. ${agent.first} looks again at the next check.`,
    already: 'Already asked. It runs at the next check.',
    checksOff: 'Checks are switched off right now. Nothing was asked.',
    askFrom: (day) => `You can ask again from ${day}.`,
    stopped: (stock) => `You stopped following ${stock}.`,
    seeWhy: 'See why',
    newIdea: 'Start a new idea',
    wasUseful: 'Was this useful?',
    useful: 'Useful',
    notUseful: 'Not useful',
    saved: 'Saved.',
  }),
  /** What proves it wrong. */
  wrong: Object.freeze({
    title: 'What would prove it wrong',
    test: 'The plan\'s own test:',
    followed: 'Followed',
    today: 'today',
    days: (n) => (n === 1 ? '1 day' : `${n} days`),
    untilAnswer: 'until the answer',
    untilReport: 'until its next report',
    reports: (stock) => `${stock} reports`,
    expected: (day) => `expected ${day}`,
    answerBy: (day) => `Answer by ${day}`,
    wasDue: (day) => `Its answer was due ${day}.`,
    noSetDay: 'No set day.',
    looks: 'Each check looks for it.',
    noReport: (company) => `No report date yet for ${company}.`,
    notReadAhead: 'Report dates further ahead are not read yet.',
    notCovered: (company) => `No report calendar lists ${company}.`,
  }),
  /** The price since the follow. A percent is text already, with its sign. */
  price: Object.freeze({
    title: 'Price since you followed',
    fundName: 'Sector fund',
    stockSince: (stock, percent) => `${stock} ${percent}`,
    fundSince: (symbol, percent) => `sector fund ${symbol} ${percent}`,
    through: (day) => `through ${day}`,
    never: 'Price never changes how sure the research is.',
    none: (stock) => `No nightly prices for ${stock} yet.`,
    later: 'Shown after the first market day closes.',
    splitSince: (stock) => `Not shown. ${stock} or its sector fund split its shares since you followed.`,
  }),
  /** What has built up: the follow, and each check. */
  built: Object.freeze({
    title: 'What has built up on this plan',
    followed: 'You followed the plan.',
    first: 'First check.',
    checked: 'Checked.',
    early: 'Checked early after a price move.',
    untouched: 'Nothing touched the idea.',
  }),
  /** The calendar. */
  calendar: Object.freeze({
    /** Read aloud, for the four kinds of days as a group; then the kinds' names. The stock's own kind has the stock's name. */
    show: 'Show on the calendar',
    kinds: Object.freeze({ around: 'Companies around it', economy: 'Economy', plan: 'Your plan' }),
    /** On a phone; read aloud it is the whole name. */
    aroundShort: 'Around it',
    /** In a day's box. A company around it has its own name there, and the plan's own test `mind.test`. */
    words: Object.freeze({ followed: 'You followed', check: 'Check', report: 'Report day', jobs_report: 'Jobs report', fed_decision: 'Fed', consumer_prices: 'Prices (CPI)', closed: 'Closed', ended: 'Plan ended' }),
    /** Beside a date. */
    inDays: (n) => (n === 1 ? 'in 1 day' : `in ${n} days`),
    daysAgo: (n) => (n === 1 ? '1 day ago' : `${n} days ago`),
    expected: 'expected date',
    /** The plan's own days. */
    followed: 'You followed this plan.',
    lineStarts: 'The price line starts here.',
    firstCheck: (agent) => `${possessiveOf(agent.first)} first check`,
    checks: (agent) => `${agent.first} checks your plan.`,
    willRead: 'It reads the headlines, the prices and the report calendar.',
    checked: (agent, stock) => `${agent.first} checked ${stock}`,
    testToday: 'The plan\'s own test has its answer today.',
    /** What the newest check read. */
    read: 'What it read',
    noHeadlines: 'no headlines',
    moreHeadlines: (n) => `more than ${n} headlines`,
    nights: (n) => (n === 1 ? '1 night of prices' : `${n} nights of prices`),
    reportCalendar: 'the report calendar',
    /** The reports. Whose it is stands in front, and what to listen for after it, by how the company is linked. */
    afterReport: (agent) => `${agent.first} is set to check your plan after it.`,
    beforeOpen: (who) => `${who} reports before the market opens.`,
    afterClose: (who) => `${who} reports after the market closes.`,
    listen: 'Listen for:',
    around: Object.freeze({
      customer: Object.freeze({ is: (stock) => `It is a customer of ${stock}.`, hear: 'whether it plans to spend more or less.' }),
      supplier: Object.freeze({ is: (stock) => `It is a supplier of ${stock}.`, hear: 'whether its orders are growing or slowing.' }),
      competitor: Object.freeze({ is: (stock) => `It competes with ${stock}.`, hear: 'whether it is winning more business.' }),
    }),
    /** The economy's days, by the code that was sent. */
    economy: Object.freeze({
      jobs_report: Object.freeze({ title: 'Jobs report', what: 'How many jobs were added last month. It can move the whole market.' }),
      fed_decision: Object.freeze({ title: 'The Fed decides on rates', what: 'What it costs to borrow money. It can move the whole market.' }),
      consumer_prices: Object.freeze({ title: 'Price report (CPI)', what: 'How fast prices are rising. It can move the whole market.' }),
    }),
    /** A day without a market, and the holiday's usual name, by the code that was sent. */
    closed: 'Market closed',
    holidays: Object.freeze({
      new_year: 'New Year\'s Day', mlk_day: 'Martin Luther King Jr. Day', presidents_day: 'Presidents\' Day', good_friday: 'Good Friday', memorial_day: 'Memorial Day',
      juneteenth: 'Juneteenth', independence_day: 'Independence Day', labor_day: 'Labor Day', thanksgiving: 'Thanksgiving', christmas: 'Christmas',
    }),
    empty: (stock) => `Nothing on the calendar for ${stock} this month. Quiet months are normal.`,
    /** After the companies' names. */
    noDate: 'No report date published yet',
  }),
  /** Dig Deeper: what a source was cited for, and what the sources say of the idea. */
  dig: Object.freeze({
    /** The second slide, and what a source says: its site and its day, and since when it is there. */
    standsOn: 'What the research stands on',
    source: (site, day) => `${site}, ${day}.`,
    noDay: 'date not stated',
    wasThere: 'It was there when you made the plan.',
    /** What it was cited for, where no other tab has the word already. */
    about: (stock) => `About ${stock}`,
    fact: 'A fact in the plan',
    question: 'The open question',
    /** With no part open, for a plan that came from a direction; and with no source at all. */
    linkHasSource: (stock) => `A source shows how it reaches ${stock}. Whether it is happening is still open.`,
    noSourceCounts: 'No source counts toward this plan yet.',
  }),
  /** The agent's notes: a week's page by its Monday. A line another screen has already ("Nothing touched the idea.", "You kept following.") is read from there. */
  notes: Object.freeze({
    week: (day) => `Week of ${day}`,
    writing: (agent) => `${agent.first}, still writing this week`,
    /** The note: one or two of these. */
    picked: (stock) => `You picked ${stock}.`,
    noCheckDue: 'No check was due this week.',
    /** Of a past week in which one was due. */
    noCheckRan: 'No check ran this week.',
    noCheckYet: 'No check yet this week.',
    checked: (n) => (n === 1 ? 'I checked once this week.' : `I checked ${n} times this week.`),
    news: 'I found news that touches the idea.',
    against: 'Something counts against the idea. I left the call to you.',
    gap: 'I could not read everything.',
    reportsNow: (stock) => `${stock} reports this week.`,
    reportsNext: (stock) => `${stock} reports next week.`,
    reportsIn: (stock, n) => `${stock} reports in ${n === 1 ? '1 week' : `${n} weeks`}.`,
    ended: 'This plan ended.',
    youDid: 'What you did',
    followed: (weekday) => `You followed the plan on ${weekday}.`,
    again: 'You asked for another check.',
    useful: 'You marked my update as useful.',
    notUseful: 'You marked my update as not useful.',
    stopped: 'You stopped following.',
    nothing: 'Nothing this week.',
    older: 'Older answers are kept with the plan, but not shown here.',
    comesNext: 'What comes next',
    nextCheck: (day) => `My next check is ${day}.`,
    saved: 'Saved with this plan.',
  }),
  /** Read aloud. */
  spoken: Object.freeze({
    open: (stock) => `Open monitoring for ${stock}`,
    close: (stock) => `Close monitoring for ${stock}`,
    next: 'Next slide',
    previous: 'Previous slide',
    place: (name, n, of) => `${name}, ${n} of ${of}`,
  }),
  /** The replay behind the third answer. */
  replay: Object.freeze({
    open: 'Replay the pattern',
    openShort: 'Replay',
    /** Read aloud. */
    back: 'Back to the three answers',
    notShown: 'The replay cannot be shown right now.',
    title: (archetype) => `The ${archetype}'s pattern`,
    views: Object.freeze({ then: 'When you followed', now: 'Where it is now', next: 'Next hurdles' }),
    nowShort: 'Now',
    asOf: (archetype, day) => `The ${archetype}'s pattern, as it looked at the close of ${day}.`,
    /** On the chart. */
    followed: 'You followed',
    firstClose: (day) => `First close ${day}`,
    now: 'Now',
    target: (price) => `Target ${price}`,
    stop: (price) => `Stop ${price}`,
    /** Then and now, side by side; `short` stands on a phone. */
    table: Object.freeze({
      price: 'Price',
      above: (days) => `Above its ${days}-day average`,
      over: (fast, slow) => `${fast}-day above its ${slow}-day`,
      rising: (days) => `${days}-day rising`,
      toStop: 'Down to the stop',
      toTarget: 'Up to the target',
      short: Object.freeze({ above: (days) => `Over ${days}-day`, over: (fast, slow) => `${fast} over ${slow}`, rising: (days) => `${days} rising` }),
      reached: 'Reached',
      broken: 'Broken',
    }),
    /** Where it is now. The first of these opens the sentence, and one of the rest follows it. */
    since: (up, percent) => `${up ? 'Up' : 'Down'} ${percent} since you followed.`,
    sinceAndStop: (up, percent, away) => `${up ? 'Up' : 'Down'} ${percent} since you followed, and ${away} above the plan's stop.`,
    itWas: (day, away) => `On ${day} it was ${away} from the target.`,
    uptrendUnder: (away) => `Still in an uptrend, ${away} under the plan's target.`,
    uptrendNoDip: (days) => `Still in an uptrend, and still no dip to its ${days}-day average.`,
    underStop: (day) => `It closed under the plan's stop on ${day}.`,
    atTarget: (day) => `It reached the plan's target on ${day}.`,
    notWhole: 'This plan came in without a stop and a target, because its pattern was not whole.',
    noLevels: 'This plan came in without a stop and a target.',
    notKept: 'The pattern from that day was not kept, so there is nothing to compare it with.',
    split: 'The stock split since then, so that day\'s pattern cannot be compared with today\'s prices.',
    tooFar: 'That day is too far back to draw, so there is nothing to compare it with.',
    thenNotShown: 'That day\'s pattern cannot be shown, so there is nothing to compare it with.',
    thenNotReady: 'That night\'s pattern is not ready yet.',
    notKnownTonight: 'Not known tonight',
    tonightNotRead: 'Tonight\'s numbers could not be read.',
    /** Next hurdles: a level's name with its price, then how far it is. */
    level: Object.freeze({
      target: (price) => `The plan's target, ${price}.`,
      stop: (price) => `The plan's stop, ${price}.`,
      high: (sessions, price) => `Its ${sessions}-session high, ${price}.`,
      average: (days, price) => `Its ${days}-day average, ${price}.`,
      firstBack: (days, price) => `First: back above its ${days}-day average, ${price}.`,
      thenBack: (days, price) => `Then: back above its ${days}-day average, ${price}.`,
    }),
    /** What stands on a phone for an average, the high and the report; the other names are the plan page's (PLANS_HUB_COPY.chart). */
    short: Object.freeze({ average: (days) => `${days}-day`, high: 'High', report: 'Report' }),
    above: (away) => `${away} above.`,
    below: (away) => `${away} below.`,
    aboveClose: (away) => `${away} above the last close.`,
    belowClose: (away) => `${away} below the last close.`,
    nowBelow: (away) => `It is now ${away} below the last close.`,
    nowAbove: (away) => `It is now ${away} above the last close.`,
    reached: 'Reached.',
    passed: 'Passed.',
    broken: 'Broken.',
    uptrendAgain: 'That would be an uptrend again.',
    mustRise: (days) => `The ${days}-day has to rise again too.`,
    cameWithin: (away, day) => `It came within ${away} on ${day}.`,
    closeUnder: 'A close under it breaks the pattern, not the idea.',
    didBreak: 'That breaks the pattern, not the idea.',
    aDip: 'A dip to it that closes back above is what a new pattern needs.',
    report: (stock, day) => `${possessiveOf(stock)} report, expected ${day}.`,
    aboutIdea: 'The one hurdle that is about the idea, not the price.',
  }),
});
