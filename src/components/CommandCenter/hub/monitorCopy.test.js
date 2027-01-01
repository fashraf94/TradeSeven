// src/components/CommandCenter/hub/monitorCopy.test.js
//
// The monitoring screens' words, TO THE LETTER. Each expected line is typed here from what the founder approved, on cards of Dec 24, 25 and 28, 2026
// and with a yes on Dec 29 (named in the first column), and four labels from the locked drawing (hub/monitorCopy.js names them), never read from the
// table. A changed word is a new approval, and both files change with it.

import { describe, expect, it } from 'vitest';
import { ROW } from '../../../../api/_utils/directionPlans/lines.js';
import { GUIDE_COPY, agentCalled } from './guideCopy';
import { PLANS_HUB_COPY } from './hubCopy';
import { MONITOR_COPY, agentOf, possessiveOf } from './monitorCopy';
import { titledTestOf } from './planBoardModel';

/** The table, noting each line that a row below reads: a line nobody typed from its card is found by its name. */
const read = new Set();
const watched = (table, at = '') => new Proxy({ ...table }, {
  get: (lines, key) => {
    const line = lines[key];
    if (line !== null && typeof line === 'object') return watched(line, `${at}${String(key)}.`);
    if (line !== undefined) read.add(`${at}${String(key)}`);
    return line;
  },
});
const M = watched(MONITOR_COPY);

const [SHADOW, NOBODY] = [agentOf('Shadow'), agentOf(null)];
const DAY = 'Wed Dec 30';
const TF = 'Trend Follower';
const { section, rows, pattern, head, mind, idea, answers, act, wrong, price, built, calendar, dig, notes, spoken, replay } = M;

const APPROVED = [
  // Dec 31, the plan thread's page ("A followed plan says what the archetype's pattern is doing"), section 10: lines A1 to A7, typed here from
  // that page. On no card yet: they are drawn only while their switch is on, and the founder reads them on the screen before it is. A4 is the
  // plan page's own line ("what the words lean on", below).
  ['A1, the read says found', pattern.answers.found(TF, 'Mon Jan 11'), 'Trend Follower\'s pattern, Mon Jan 11: Found'],
  ['A2, waiting', pattern.answers.waiting(TF, 'Mon Jan 11'), 'Trend Follower\'s pattern, Mon Jan 11: Waiting'],
  ['A3, nothing yet', pattern.answers.nothing_yet(TF, 'Mon Jan 11'), 'Trend Follower\'s pattern, Mon Jan 11: Nothing yet'],
  ['A5, no read for the stock', pattern.noRead(TF), 'Trend Follower\'s pattern: No read for this stock'],
  ['A6, not judged', pattern.answers.not_judged(TF, 'Mon Jan 11'), 'Trend Follower\'s pattern, Mon Jan 11: Not judged'],
  ['A7, the lead under the Overview\'s heading', pattern.lead, 'After each market day, your archetype looks for its pattern on the stock of each plan you follow.'],
  // Dec 24, the update panel
  ['O1', rows.count(3, 5), 'Following 3 of 5'],
  ['row, not checked yet', rows.firstCheck('Dec 30'), 'Not checked yet · first check Dec 30'],
  ['row, its day has come', rows.firstCheckDue, 'Not checked yet · first check due'],
  ['row, checks switched off', rows.notChecked, 'Not checked yet'],
  ['row, quiet', rows.quiet('Dec 30'), 'Checked Dec 30 · quiet'],
  ['row, news that touches the idea', rows.readThrough('Dec 30'), 'Checked Dec 30 · something to read'],
  ['row, strained', rows.strained, 'Strained · your call'],
  ['row, not everything read', rows.gap('Dec 30'), 'Checked Dec 30 · could not read everything'],
  ['row, ended', rows.ended('Dec 30'), 'Ended Dec 30'],
  ['H2 quiet', head.quiet, 'Nothing is going wrong.'],
  ['H2 quiet, one part open', `${head.quiet} ${head.oneOpen}`, 'Nothing is going wrong. One part of the idea still has no source.'],
  ['H2 quiet, both open', `${head.quiet} ${head.noSource}`, 'Nothing is going wrong. Neither part of the idea has a source yet.'],
  ['H2 news', head.readThrough, 'There is news that touches the idea. Nothing is going wrong.'],
  ['H2 strained', head.strained, 'Something counts against the idea. It is your call.'],
  ['H2 ended', head.wrongIf, 'The plan ended. What would prove the idea wrong has happened.'],
  ['H2 not everything read', head.gap, 'This check could not read everything. Nothing has changed.'],
  ['H3', head.notChecked(DAY), 'Not checked yet. The first check is due Wed Dec 30.'],
  ['H4', head.stillStrained(DAY), 'Checked Wed Dec 30. Nothing new. Still strained.'],
  ['H5 fell', answers.whyFell('Quanta', '5.2', 'Tuesday'), 'Why now: Quanta fell 5.2% on Tuesday, an unusual move for it.'],
  ['H5 rose', answers.whyRose('Quanta', '5.2', 'Tuesday'), 'Why now: Quanta rose 5.2% on Tuesday, an unusual move for it.'],
  ['Q1', answers.wrong, 'Is anything going wrong?'],
  ['Q1 quiet', answers.nothingTouches, 'Nothing in the news touches what could go wrong.'],
  ['Q1 strained', answers.oneArticle, 'One article never ends a plan.'],
  ['Q2', answers.truer, 'Is the idea more true or less true?'],
  ['Q2', answers.reaches('Quanta'), 'How it reaches Quanta'],
  ['Q2, a part with no source', idea.noSourceYet('utilities hire Quanta.'), 'No source yet shows this part of the idea: utilities hire Quanta.'],
  ['Q3', answers.worth, 'Is there something worth a new plan?'],
  ['the test', wrong.test, 'The plan\'s own test:'],
  ['the test\'s day has passed', wrong.wasDue('Mon Dec 28'), 'Its answer was due Mon Dec 28.'],
  ['the test\'s day (approved before Dec 24)', wrong.answerBy('Fri Jan 29'), 'Answer by Fri Jan 29'],
  ['price', price.title, 'Price since you followed'],
  ['price', [price.stockSince('Quanta', '+1.8%'), price.fundSince('XLI', '+0.6%'), price.through(DAY)].join(' · '), 'Quanta +1.8% · sector fund XLI +0.6% · through Wed Dec 30'],
  ['price, none', price.none('Quanta'), 'No nightly prices for Quanta yet.'],
  ['price, before the first close', price.later, 'Shown after the first market day closes.'],
  ['the middle button', act.again, 'Check again'],
  ['after Keep following', `${act.kept} ${act.next('Thu Jan 7')}`, 'You kept following. Next check Thu Jan 7.'],
  ['after Check again', act.asked(SHADOW), 'Asked. Shadow looks again at the next check.'],
  ['already asked', act.already, 'Already asked. It runs at the next check.'],
  ['asked not long ago', act.askFrom('Tue Jan 5'), 'You can ask again from Tue Jan 5.'],
  ['after Stop following', act.stopped('Quanta'), 'You stopped following Quanta.'],
  ['ended, first button', act.seeWhy, 'See why'],
  ['ended, second button', act.newIdea, 'Start a new idea'],
  ['mark', act.wasUseful, 'Was this useful?'],
  ['mark', act.useful, 'Useful'],
  ['mark', act.notUseful, 'Not useful'],
  ['mark, after a tap', act.saved, 'Saved.'],
  ['beside the buttons', act.due, 'Next check is due.'],
  ['beside the buttons, strained', act.whileStrained(SHADOW), 'While strained, Shadow looks again every market day.'],
  ['beside the update', answers.health, 'Plan health'],
  ['beside the update', answers.was('Holding'), 'was Holding'],
  // Dec 25, monitoring in tabs

  ['the top', head.days(DAY, 'Thu Jan 7'), 'Checked Wed Dec 30 · next check Thu Jan 7'],
  ['words, the report', mind.report('Quanta'), 'Quanta\'s report'],
  // Dec 28, the design's change C: the usual spelling of a name's ending, in the two lines that have one
  ['words, the report', mind.report('Quanta Services'), 'Quanta Services\' report'],
  ['words, the report', mind.report('Kohl\'s'), 'Kohl\'s report'],
  ['words, the report', mind.report('PWR'), 'PWR\'s report'],
  ['hurdle, the report', replay.report('Quanta Services', 'Fri Feb 19'), 'Quanta Services\' report, expected Fri Feb 19.'],
  ['hurdle, the report', replay.report('Kohl\'s', 'Fri Feb 19'), 'Kohl\'s report, expected Fri Feb 19.'],
  ['words, the report', mind.expected('Fri Feb 19'), 'Expected Fri Feb 19.'],
  ['words, the test', mind.test, 'The plan\'s test'],
  ['words, a company', mind.reports('Fri Jan 29'), 'It reports Fri Jan 29.'],
  // Dec 29: the three small lines of this table
  ['words, a company\'s expected day', mind.reportExpected('Fri Jan 29'), 'Its report is expected Fri Jan 29.'],
  ['Agent Notes, one was due and none ran', notes.noCheckRan, 'No check ran this week.'],
  ['Agent Notes, a report in the next week', notes.reportsNext('Quanta'), 'Quanta reports next week.'],
  ['words, headlines', mind.headlines(6), '6 headlines'],
  ['words, one headline', mind.headlines(1), '1 headline'],
  ['words, headlines', mind.allRead, 'All read for the last check.'],
  ['the idea', idea.hasSource, 'Has a source'],
  ['the idea', idea.open, 'Still open'],
  ['last check', answers.title, 'The last check, in three answers'],
  ['last check', answers.parts(1, 2), '1 of 2 parts'],
  ['wrong', wrong.title, 'What would prove it wrong'],
  ['wrong', wrong.followed, 'Followed'],
  ['wrong', wrong.today, 'today'],
  ['wrong', wrong.days(51), '51 days'],
  ['wrong, one day', wrong.days(1), '1 day'],
  ['wrong', wrong.untilAnswer, 'until the answer'],
  ['wrong, no set day', `${wrong.noSetDay} ${wrong.looks}`, 'No set day. Each check looks for it.'],
  ['wrong, no date', wrong.noReport('Quanta'), 'No report date yet for Quanta.'],
  ['wrong, the report', wrong.reports('Quanta'), 'Quanta reports'],
  ['price', price.never, 'Price never changes how sure the research is.'],
  ['built up', built.title, 'What has built up on this plan'],
  ['built up', built.followed, 'You followed the plan.'],
  ['built up', built.first, 'First check.'],
  ['built up', built.checked, 'Checked.'],
  ['built up', built.early, 'Checked early after a price move.'],
  ['built up', built.untouched, 'Nothing touched the idea.'],
  ['both parts have a source', answers.everyPart, 'Every part of the idea has a source.'],
  ['read aloud', spoken.next, 'Next slide'],
  ['read aloud', spoken.previous, 'Previous slide'],
  ['read aloud', spoken.open('Quanta'), 'Open monitoring for Quanta'],
  ['read aloud', spoken.close('Quanta'), 'Close monitoring for Quanta'],
  ['read aloud (the first look, answer I)', spoken.place('The idea', 1, 5), 'The idea, 1 of 5'],
  // Dec 25, one card: what changed after the server's first look
  ['wrong, a test without a day', wrong.untilReport, 'until its next report'],
  // Dec 25, the replay
  ['button', replay.open, 'Replay the pattern'],
  ['button on a phone', replay.openShort, 'Replay'],
  ['title', replay.title(TF), 'The Trend Follower\'s pattern'],
  ['first view', replay.asOf(TF, 'Tue Dec 22'), 'The Trend Follower\'s pattern, as it looked at the close of Tue Dec 22.'],
  ['chart', replay.followed, 'You followed'],
  ['chart, the price line starts elsewhere', replay.firstClose('Dec 21'), 'First close Dec 21'],
  ['chart', replay.now, 'Now'],
  ['chart', replay.target('$450.84'), 'Target $450.84'],
  ['chart', replay.stop('$416.96'), 'Stop $416.96'],
  ['now, still an uptrend, target ahead', `${replay.since(true, '1.7%')} ${replay.uptrendUnder('2.2%')}`, 'Up 1.7% since you followed. Still in an uptrend, 2.2% under the plan\'s target.'],
  ['now, still an uptrend, no dip', replay.uptrendNoDip(20), 'Still in an uptrend, and still no dip to its 20-day average.'],
  ['now, no uptrend', `${replay.sinceAndStop(false, '2.7%', '1.2%')} ${replay.itWas('Thu Dec 24', '1.1%')}`, 'Down 2.7% since you followed, and 1.2% above the plan\'s stop. On Thu Dec 24 it was 1.1% from the target.'],
  ['now, under the stop', replay.underStop(DAY), 'It closed under the plan\'s stop on Wed Dec 30.'],
  ['now, at the target', replay.atTarget(DAY), 'It reached the plan\'s target on Wed Dec 30.'],
  ['now, part of a pattern', replay.notWhole, 'This plan came in without a stop and a target, because its pattern was not whole.'],
  ['now, nothing kept', replay.notKept, 'The pattern from that day was not kept, so there is nothing to compare it with.'],
  ['now, the stock split', replay.split, 'The stock split since then, so that day\'s pattern cannot be compared with today\'s prices.'],
  ['now, too long ago', replay.tooFar, 'That day is too far back to draw, so there is nothing to compare it with.'],
  ['hurdle, the nearest average', `${replay.level.firstBack(50, '$401.94')} ${replay.above('0.1%')}`, 'First: back above its 50-day average, $401.94. 0.1% above.'],
  ['hurdle, the next one', `${replay.level.thenBack(20, '$428.74')} ${replay.above('6.8%')}`, 'Then: back above its 20-day average, $428.74. 6.8% above.'],
  ['hurdle, enough', replay.uptrendAgain, 'That would be an uptrend again.'],
  ['hurdle, not enough', replay.mustRise(50), 'The 50-day has to rise again too.'],
  ['hurdle, the target', `${replay.level.target('$450.84')} ${replay.aboveClose('2.2%')}`, 'The plan\'s target, $450.84. 2.2% above the last close.'],
  ['hurdle, the target', replay.cameWithin('1.1%', DAY), 'It came within 1.1% on Wed Dec 30.'],
  ['hurdle, no target', `${replay.level.high(20, '$447.80')} ${replay.aboveClose('0.1%')}`, 'Its 20-session high, $447.80. 0.1% above the last close.'],
  ['hurdle, the stop', `${replay.level.stop('$416.96')} ${replay.belowClose('5.5%')} ${replay.closeUnder}`, 'The plan\'s stop, $416.96. 5.5% below the last close. A close under it breaks the pattern, not the idea.'],
  ['hurdle, an average below', `${replay.level.average(20, '$435.34')} ${replay.below('1.4%')} ${replay.aDip}`, 'Its 20-day average, $435.34. 1.4% below. A dip to it that closes back above is what a new pattern needs.'],
  ['hurdle, the 50-day below', `${replay.level.average(50, '$404.59')} ${replay.belowClose('8.3%')}`, 'Its 50-day average, $404.59. 8.3% below the last close.'],
  ['hurdle, the report', `${replay.report('Quanta', 'Fri Feb 19')} ${replay.aboutIdea}`, 'Quanta\'s report, expected Fri Feb 19. The one hurdle that is about the idea, not the price.'],
  ['passed, a target', `${replay.level.target('$450.84')} ${replay.reached} ${replay.nowBelow('1.8%')}`, 'The plan\'s target, $450.84. Reached. It is now 1.8% below the last close.'],
  ['passed, a high', `${replay.level.high(20, '$457.30')} ${replay.passed} ${replay.nowBelow('0.3%')}`, 'Its 20-session high, $457.30. Passed. It is now 0.3% below the last close.'],
  ['passed, a stop', `${replay.level.stop('$416.96')} ${replay.broken} ${replay.nowAbove('3.9%')} ${replay.didBreak}`, 'The plan\'s stop, $416.96. Broken. It is now 3.9% above the last close. That breaks the pattern, not the idea.'],
  // Dec 27, approved words in a new spot
  ['now, a whole pattern without a stop and a target', replay.noLevels, 'This plan came in without a stop and a target.'],
  // Dec 28, 12:04 PM: the fourteen the first session showed on its local page
  ['before the first check', answers.threeQuestions, 'The first check answers three questions.'],
  ['two parts, one of them open', answers.onePartOpen, 'One part has a source. The other is still open.'],
  ['after Check again, with checks off', act.checksOff, 'Checks are switched off right now. Nothing was asked.'],
  ['after an answer, the update gone', answers.updateGone, 'This update is no longer here.'],
  ['no report date, and only some weeks read', wrong.notReadAhead, 'Report dates further ahead are not read yet.'],
  ['no report date, a company no calendar has', wrong.notCovered('Quanta'), 'No report calendar lists Quanta.'],
  ['price, after a split', price.splitSince('Quanta'), 'Not shown. Quanta or its sector fund split its shares since you followed.'],
  ['the replay, that night not finished', replay.thenNotReady, 'That night\'s pattern is not ready yet.'],
  ['the replay, any other reason', replay.thenNotShown, 'That day\'s pattern cannot be shown, so there is nothing to compare it with.'],
  ['the replay, a number missing', replay.notKnownTonight, 'Not known tonight'],
  ['the replay, no number', replay.tonightNotRead, 'Tonight\'s numbers could not be read.'],
  ['the replay, not at all', replay.notShown, 'The replay cannot be shown right now.'],
  ['a read that failed', M.notLoaded, 'This could not be loaded.'],
  ['read aloud', replay.back, 'Back to the three answers'],
  // Dec 24, part 4, on the calendar's day of the newest check
  ['what the check read', [calendar.read, mind.headlines(6), calendar.nights(5), calendar.reportCalendar], ['What it read', '6 headlines', '5 nights of prices', 'the report calendar']],
  ['what the check read, none, one and a list that was cut', [calendar.noHeadlines, mind.headlines(1), calendar.moreHeadlines(50)], ['no headlines', '1 headline', 'more than 50 headlines']],
  ['what the check read, one night (the spelling of "{n} nights of prices")', calendar.nights(1), '1 night of prices'],
  // Dec 25, the calendar
  ['calendar, the day of the follow', `${calendar.followed} ${calendar.lineStarts}`, 'You followed this plan. The price line starts here.'],
  ['calendar, the first check', calendar.firstCheck(SHADOW), 'Shadow\'s first check'],
  ['calendar, a check to come', `${calendar.checks(SHADOW)} ${calendar.willRead}`, 'Shadow checks your plan. It reads the headlines, the prices and the report calendar.'],
  ['calendar, the test\'s day', calendar.testToday, 'The plan\'s own test has its answer today.'],
  ['calendar, a check that ran (Dec 24, H1 without its day)', calendar.checked(SHADOW, 'Quanta'), 'Shadow checked Quanta'],
  ['calendar, the stock\'s report (changed on the later card of Dec 25)', calendar.afterReport(SHADOW), 'Shadow is set to check your plan after it.'],
  ['calendar, a customer', `${calendar.around.customer.is('Quanta')} ${calendar.listen} ${calendar.around.customer.hear}`, 'It is a customer of Quanta. Listen for: whether it plans to spend more or less.'],
  ['calendar, a supplier', `${calendar.around.supplier.is('Quanta')} ${calendar.listen} ${calendar.around.supplier.hear}`, 'It is a supplier of Quanta. Listen for: whether its orders are growing or slowing.'],
  ['calendar, a competitor', `${calendar.around.competitor.is('Quanta')} ${calendar.listen} ${calendar.around.competitor.hear}`, 'It competes with Quanta. Listen for: whether it is winning more business.'],
  ['calendar, an empty month', calendar.empty('Quanta'), 'Nothing on the calendar for Quanta this month. Quiet months are normal.'],
  ['calendar, beside a date', [calendar.inDays(7), calendar.daysAgo(3), calendar.expected], ['in 7 days', '3 days ago', 'expected date']],
  ['calendar, beside a date, one day', [calendar.inDays(1), calendar.daysAgo(1)], ['in 1 day', '1 day ago']],
  ['calendar, no date (the later card of Dec 25)', calendar.noDate, 'No report date published yet'],
  // Dec 25, Dig Deeper
  ['Dig Deeper, the second slide', dig.standsOn, 'What the research stands on'],
  ['Dig Deeper, under a source', `${dig.source('powerwatch.example', DAY)} ${dig.wasThere}`, 'powerwatch.example, Wed Dec 30. It was there when you made the plan.'],
  ['Dig Deeper, a source with no date (Dec 23)', dig.noDay, 'date not stated'],
  // Dec 28, 12:05 PM: the nine of the other tabs, and Monitoring's own two
  ['calendar, before the open', calendar.beforeOpen('Quanta'), 'Quanta reports before the market opens.'],
  ['calendar, after the close', calendar.afterClose('Quanta'), 'Quanta reports after the market closes.'],
  ['calendar, read aloud', calendar.show, 'Show on the calendar'],
  ['Dig Deeper, cited for', dig.about('Quanta'), 'About Quanta'],
  ['Dig Deeper, cited for', dig.fact, 'A fact in the plan'],
  ['Dig Deeper, cited for', dig.question, 'The open question'],
  ['Dig Deeper, from a direction', dig.linkHasSource('Quanta'), 'A source shows how it reaches Quanta. Whether it is happening is still open.'],
  ['Dig Deeper, no source', dig.noSourceCounts, 'No source counts toward this plan yet.'],
  ['Agent Notes, no check yet', notes.noCheckYet, 'No check yet this week.'],
  // the notes' other lines, from the card of Dec 25
  ['Agent Notes, a week', notes.week('Dec 28'), 'Week of Dec 28'],
  ['Agent Notes, the week that runs', notes.writing(SHADOW), 'Shadow, still writing this week'],
  ['Agent Notes, picked', notes.picked('Quanta'), 'You picked Quanta.'],
  ['Agent Notes, none due', notes.noCheckDue, 'No check was due this week.'],
  ['Agent Notes, one check', notes.checked(1), 'I checked once this week.'],
  ['Agent Notes, more', notes.checked(2), 'I checked 2 times this week.'],
  ['Agent Notes, news', notes.news, 'I found news that touches the idea.'],
  ['Agent Notes, strained', notes.against, 'Something counts against the idea. I left the call to you.'],
  ['Agent Notes, a gap', notes.gap, 'I could not read everything.'],
  ['Agent Notes, a report', notes.reportsNow('Quanta'), 'Quanta reports this week.'],
  ['Agent Notes, a report ahead', notes.reportsIn('Quanta', 7), 'Quanta reports in 7 weeks.'],
  ['Agent Notes, a report ahead by one', notes.reportsIn('Quanta', 1), 'Quanta reports in 1 week.'],
  ['Agent Notes, ended', notes.ended, 'This plan ended.'],
  ['Agent Notes, the player', notes.youDid, 'What you did'],
  ['Agent Notes, followed', notes.followed('Monday'), 'You followed the plan on Monday.'],
  ['Agent Notes, asked again', notes.again, 'You asked for another check.'],
  ['Agent Notes, useful', notes.useful, 'You marked my update as useful.'],
  ['Agent Notes, not useful', notes.notUseful, 'You marked my update as not useful.'],
  ['Agent Notes, stopped', notes.stopped, 'You stopped following.'],
  ['Agent Notes, nothing', notes.nothing, 'Nothing this week.'],
  ['Agent Notes, older answers', notes.older, 'Older answers are kept with the plan, but not shown here.'],
  ['Agent Notes, next', notes.comesNext, 'What comes next'],
  ['Agent Notes, the next check', notes.nextCheck('Thu Jan 7'), 'My next check is Thu Jan 7.'],
  ['Agent Notes, kept', notes.saved, 'Saved with this plan.'],
  ['the section\'s name', section.name, 'Monitoring'],
  ['the link to it', section.open, 'Open Monitoring'],
];

/** The words that come in sets. Read here, with the rows above, so the row that counts what was read sees them too. */
const { table, level } = replay;
const SETS = [
  ['the five columns', Object.values(rows.columns), ['Plan you follow', 'What could go wrong', 'Next check', 'Research', 'Last check']],
  ['what is read aloud for a row\'s test', [rows.wrongIf('orders fall')], ['What could go wrong: orders fall']],
  ['the top on a phone, and a check with no day after it', [head.next('Thu Jan 7'), head.checked(DAY)], ['Next check Thu Jan 7', 'Checked Wed Dec 30']],
  ['the four tabs', Object.values(M.tabs), ['Plan', 'Calendar', 'Dig Deeper', 'Agent Notes']],
  ['the slides', { ...M.slides }, { idea: 'The idea', firstCheck: 'First check', lastCheck: 'Last check', wrong: 'What proves it wrong', price: 'Price', built: 'What built up' }],
  ['the levels', { ...idea.levels }, { thin: 'Thin', supported: 'Supported', well: 'Well supported' }],
  ['the plan\'s own page', [idea.openPlan('Quanta')], ['Open the Quanta plan']],
  ['a part\'s state', { ...answers.states }, { shown: 'Shown by a source', not_shown: 'Not shown yet', stale: 'Shown, but the source is old', unconfirmed: 'Not confirmed', supported: 'Supported by a source', not_supported: 'Not supported yet' }],
  ['the answers', [answers.no, answers.closer, answers.ended, answers.notKnown, answers.noChange], ['No', 'Closer to it', 'Yes, the plan has ended', 'Not known this time', 'No change']],
  ['before the first check', [answers.willRead, answers.willShow, answers.willLook(TF)], ['It reads the news against what could go wrong.', 'It shows which parts of the idea have a source, and which do not.', 'Trend Follower looks for its pattern on the chart.']],
  ['a report too far ahead to be sure of', [wrong.expected('Fri Feb 19')], ['expected Fri Feb 19']],
  ['price, the fund\'s own label', [price.fundName], ['Sector fund']],
  ['the replay\'s views', [{ ...replay.views }, replay.nowShort], [{ then: 'When you followed', now: 'Where it is now', next: 'Next hurdles' }, 'Now']],
  ['then and now', [table.price, table.above(20), table.over(20, 50), table.rising(50), table.toStop, table.toTarget], ['Price', 'Above its 20-day average', '20-day above its 50-day', '50-day rising', 'Down to the stop', 'Up to the target']],
  ['then and now, the other pattern', [table.above(50), table.short.above(50)], ['Above its 50-day average', 'Over 50-day']],
  ['then and now on a phone', [table.short.above(20), table.short.over(20, 50), table.short.rising(50)], ['Over 20-day', '20 over 50', '50 rising']],
  ['then and now, passed', [table.reached, table.broken], ['Reached', 'Broken']],
  ['the levels\' names on a phone', [replay.short.average(20), replay.short.high, replay.short.report], ['20-day', 'High', 'Report']],
  ['the calendar\'s kinds, and the one that is shorter on a phone', [{ ...calendar.kinds }, calendar.aroundShort], [{ around: 'Companies around it', economy: 'Economy', plan: 'Your plan' }, 'Around it']],
  ['in a day\'s box', { ...calendar.words }, { followed: 'You followed', check: 'Check', report: 'Report day', jobs_report: 'Jobs report', fed_decision: 'Fed', consumer_prices: 'Prices (CPI)', closed: 'Closed', ended: 'Plan ended' }],
  ['the economy\'s days', Object.values(calendar.economy).map(({ title, what }) => [title, what]), [
    ['Jobs report', 'How many jobs were added last month. It can move the whole market.'],
    ['The Fed decides on rates', 'What it costs to borrow money. It can move the whole market.'],
    ['Price report (CPI)', 'How fast prices are rising. It can move the whole market.'],
  ]],
  ['a day without a market, and the holidays\' usual names', [calendar.closed, ...Object.values(calendar.holidays)], [
    'Market closed', 'New Year\'s Day', 'Martin Luther King Jr. Day', 'Presidents\' Day', 'Good Friday', 'Memorial Day', 'Juneteenth', 'Independence Day', 'Labor Day', 'Thanksgiving', 'Christmas',
  ]],
];

describe('the monitoring screens\' words are the approved ones', () => {
  it.each(APPROVED)('%s: %s', (_where, said, approved) => {
    expect(said).toEqual(approved);
  });

  it.each(SETS)('%s', (_where, said, approved) => {
    expect(said).toEqual(approved);
  });

  it('every line of the table is held above: a new one is named here until it is typed from its card', () => {
    const linesOf = (value, at) => (typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => linesOf(inner, [...at, key])) : [at.join('.')]);
    const lines = linesOf(MONITOR_COPY, []);
    expect(lines.length).toBeGreaterThan(150);
    expect(lines.filter((line) => !read.has(line))).toEqual([]);
  });
});


describe('what the words lean on', () => {
  // The founder's line of 30 Dec 2026: Monitoring's second column, and the same words read aloud, are "What could go wrong". Those are the words of
  // the plan page's card and of a plain test's own title, so a row's cell never says them a second time (sections/FollowedRows.jsx RowTest).
  it('the second column is named as the plan page\'s card is, and what is read aloud for a row is a plain test\'s own titled line, letter for letter', () => {
    expect([rows.columns.wrong, rows.wrongIf('orders fall')]).toEqual([PLANS_HUB_COPY.chart.risk, titledTestOf('orders fall')]);
    expect(rows.columns.wrong).toBe('What could go wrong');
  });

  it('without a name the agent is the hub\'s own words, small inside a sentence, as the guide calls it', () => {
    for (const name of ['Shadow', null, '']) expect(agentOf(name)).toEqual(agentCalled(name));
    expect(act.asked(NOBODY)).toBe('Asked. Your agent looks again at the next check.');
    expect(act.whileStrained(NOBODY)).toBe('While strained, your agent looks again every market day.');
  });

  it('the three questions, what each reads and the plan\'s own button are the guide\'s, word for word', () => {
    const [first, second, third] = GUIDE_COPY.followed.questions;
    expect([answers.wrong, answers.truer, answers.worth]).toEqual([first.ask, second.ask, third.ask]);
    expect([answers.willRead, answers.willShow, answers.willLook(TF)]).toEqual([first.how(TF), second.how(TF), third.how(TF)]);
    expect(idea.openPlan('Eaton')).toBe(GUIDE_COPY.followed.openOther('Eaton'));
  });

  it('the levels are the server\'s words, by the code the panel sends', () => {
    expect(MONITOR_COPY.idea.levels).toEqual(ROW.evidence);
  });

  // Line A4 (the plan thread's page of Dec 31, 2026): "with today's approved words", the plan page's own line for an archetype with no pattern.
  // It is read from the plan page's table and written nowhere in this one.
  it('line A4 is the plan page\'s own line, letter for letter, and the monitoring table does not write it again', () => {
    expect(PLANS_HUB_COPY.chart.none.archetype_has_no_family).toBe('Your agent\'s archetype has no pattern to show here yet.');
    expect(JSON.stringify(MONITOR_COPY, (_key, value) => (typeof value === 'function' ? value('x', 'y', 'z') : value))).not.toContain('has no pattern to show');
  });

  // The longest of the row's lines is 49 characters with the longest name of an archetype that has a pattern (the page: "390 px, the longest
  // line has 49 characters"), and the names with a pattern end the usual way.
  it('the row\'s lines: the archetype\'s name takes its possessive ending, and the longest line is 49 characters', () => {
    expect([possessiveOf('Trend Follower'), possessiveOf('Diversifier'), possessiveOf('Contrarian')]).toEqual(['Trend Follower\'s', 'Diversifier\'s', 'Contrarian\'s']);
    const lines = ['Trend Follower', 'Diversifier', 'Contrarian'].flatMap((name) => [...Object.values(MONITOR_COPY.pattern.answers).map((line) => line(name, 'Mon Jan 11')), MONITOR_COPY.pattern.noRead(name)]);
    expect(Math.max(...lines.map((line) => line.length))).toBe(49);
    expect(lines.filter((line) => line.length === 49)).toEqual(['Trend Follower\'s pattern, Mon Jan 11: Nothing yet']);
  });
  // "The archetype's name goes through `possessiveOf`." The three names above end the same way with a plain 's, so a name that ends in "s"
  // is put through every line: it takes the apostrophe alone, in the five lines as in the rule itself.
  it('every one of the row\'s lines puts the name through the possessive rule: a name that ends in "s" takes the apostrophe alone', () => {
    expect(possessiveOf('Chartists')).toBe('Chartists\'');
    expect(Object.fromEntries(Object.entries(MONITOR_COPY.pattern.answers).map(([answer, line]) => [answer, line('Chartists', 'Mon Jan 11')]))).toEqual({
      found: 'Chartists\' pattern, Mon Jan 11: Found',
      waiting: 'Chartists\' pattern, Mon Jan 11: Waiting',
      nothing_yet: 'Chartists\' pattern, Mon Jan 11: Nothing yet',
      not_judged: 'Chartists\' pattern, Mon Jan 11: Not judged',
    });
    expect(MONITOR_COPY.pattern.noRead('Chartists')).toBe('Chartists\' pattern: No read for this stock');
  });

  it('a word main has is not written again', () => {
    const { page, chart, retry } = PLANS_HUB_COPY;
    const said = JSON.stringify(MONITOR_COPY, (_key, value) => (typeof value === 'function' ? value('x', 'y', 'z') : value));
    for (const word of [page.keep, page.stop, page.stopAsks, page.whatIsTrue, page.loading, retry, chart.pause, chart.resume, chart.again, chart.average('x'), chart.high('x')]) expect(said, word).not.toContain(`"${word}"`);
  });

  it('no em dash, and nothing that says the agent is at work now', () => {
    const said = JSON.stringify([APPROVED.map(([, words]) => words), SETS.map(([, words]) => words)]);
    expect(said).not.toMatch(/[\u2013\u2014]/);
    expect(said).not.toMatch(/\b(?:is checking|is reading|is looking|working on it)\b/i);
  });
});
