# Monitoring in tabs, the server half: the build record

Started Fri Dec 25, 2026. Branch `claude/monitoring-tabs-server`, cut from main at `9421a7a99`. Ordered by the plan thread's build prompt of Dec 25 (1:39 AM CT, last changed 11:49 AM CT) and its ten rulings of 2:00 PM CT the same day ("Go: build Parts A to E as the prompt says, with these rulings"). Builder: Claude, Opus 5.6. The founder merges.

This page says what was built and why each choice was made where the prompt left one open. The review has [its own page](20261225_MONITORING_TABS_SERVER_REVIEW.md). What the screens are sent, with an example and every code that needs words, is on [a third](20261225_MONITORING_TABS_FOR_THE_SCREENS.md).

## 1. What each part is

| Part | Where | What it does |
|---|---|---|
| A. Report dates, stored each night | `api/_utils/companyReports/`, called by `api/cron/plan-wake.js` | After the wake run has answered, a second and separate read of the vendor's report calendar: each admitted player's followed plan's own stock and its related companies, 5 market days back to 63 ahead. One document a stock in `companyReportDates`, naming no player and no plan. |
| B. The calendar | `api/_utils/planUpdates/calendar.js`, `holidays.js` | The panel's `calendar`: what happened on the plan and what is set to come, by day, in codes, days and names. |
| C. The price line, the sources, the level, the company | `api/_utils/planUpdates/since.js`, `sources.js`, `panel.js` | `price.series`: the price since following, day by day. `sources`: what the plan's research counted, one a site. `level`: the stored evidence level. `companyInfo`: the stock's name, its industry, and which list that came from. |
| D. The agent's notes | `api/_utils/planUpdates/notes.js` | The panel's `notes`: one page a week, put together by code from the follow, the checks and what the player answered. Codes, days and numbers. |
| E1. The pattern, now | `api/_utils/planUpdates/pattern.js`, `api/_utils/planPicture/held.js` | The panel's `pattern`: how many of the archetype's steps hold tonight, the first one that does not with its own approved line, and whether the replay has an answer. |
| E2. The pattern's replay | `api/_utils/planPicture/replay.js`, `reader.js` `readPatternReplay`, `answer.js` | A second answer of the picture's route, `GET ?picture=<planId>&replay=1` → `{ patternReplay, code }`: the plan page's picture of the night the plan came in, the days since, and tonight's numbers and levels. |
| Two fields on a stored plan | `api/_utils/ideaPlans/model.js` | `ended.day`: the day of the close that ended the plan (ruling 5). `archetype`: the player's archetype on a new plan (the rulings' first addition). |

## 2. Decisions

### Part A

- **Whose plans.** Admitted players' followed plans only, by the same gate the wake run asks (ruling 2).
- **The wake run is not touched.** The second read runs only after a wake run that answered, on what is left of the job's own time, and its result is logged and never answered. A night the wake run refuses reads no calendar.
- **An empty answer.** One answer of the vendor (a request of up to thirty stocks) that holds no report at all, where storing it would wipe two or more companies' stored dates, counts as a failed read: every company in it keeps what it had (ruling 2). The same is asked of a night on which no answer held a report: then all of them are held back together, so a last request of one stock does not slip through. When another request of the night had reports, each empty one is judged by itself, as the ruling says. The ruling speaks of one answer. Asking it of the whole night as well is my reading of what it is for.
- **What a new read replaces.** Everything from the start of its window on. Dates before the window stay for about 130 days. The night a stock's dates were last read is kept with them.
- **A date that was never seen to pass.** Dates before the window stay as they are, as the prompt says. So a report that was still ahead when a stock was last read stays on its day when the next read comes more than five sessions after it, although the company may have reported on another day. It takes a gap in a stock's reads: a plan stopped and followed again, or the job switched off for a while.
- **The rules.** `companyReportDates` is closed to every client in `firestore.rules`. The founder must publish the rules.

### Part B

- **The days shown.** From the first day of the month the plan was followed in, by the Eastern day of its follow time, at most three months back; to the same day three months ahead, or that month's last day when it has no such day; never past the last year the market calendar holds. When nothing is left to show there is no calendar.
- **A company nobody has read is not a company with no date.** `noDate` names each company with no report on any day shown and says why, in one code more than the prompt's shape: `none` (nothing is listed), `not_read` (never read, or the read no longer reaches today), `not_covered` (the vendor's calendar cannot be asked for it: share classes and symbols with a dot).
- **Which read the dates rest on** is one field more than the prompt's shape, `reports.by`: `nightly`, `research` or `both`. `readOn` is the oldest read's day, and `through` the nearest end, over the companies that were read.
- **Until the nightly job has read a company as late as the plan's own research did,** the research has the word for the 15 market days it covers. A company's stored document may be older than that research, because another player's plan had it read before. It then still gives every day before and after those 15, and the time of day of a report both have. That stays so when the 15 days are over, so a date the research overruled does not come back. `reports.by` is then `both`. A date that moved from past the 15 days to inside them stands twice until the next night's read.
- **"None is listed" can say too much before that first read,** in two cases the plan keeps no mark of. The research's list begins the day after it, so a report due that same day is not known. And the research asks for a company only the peer map knows in a request of its own, whose failure is logged and not stored. After the nightly job's first read of the company neither is left.
- **`expected`** is true for a report later than the 15th market day after today, and false when fewer than 15 market days are left on the calendar.
- **`afterCheck`** (ruling 3) is a yes-or-no, true only for a day ahead, so not for a report due today, although that night's job is the one that checks it (a question in the review record's section 5), on a followed plan the job could judge tonight, while both jobs run, for the plan's own stock or a company its research found. The job's rule cannot be loaded by a player's route, so the calendar holds a copy of it. A test holds the copy equal to the job's own decision over about a thousand plans, made by changing one and then two things at a time. One rule of the job is outside it, because it rests on wakes that a player's route does not read: a report whose day moved after its check is checked once more and not a third time (R-4). A day that moves twice around checks that ran is then marked although no check follows.
- **The checks on it** are the newest fifty stored updates and the plan's own last check. A strained plan's quiet check stores no update, so an older one of those is not on the calendar, and nothing says that a day had no check.
- **The economy** is three kinds: the Fed's rate decision, the jobs report and consumer prices. Every Fed entry of the macro calendar is a rate decision, and a test holds that.
- **Holidays.** The market calendar holds their names only in comments, so `holidays.js` keeps a table of codes. A test holds the table to the market calendar's closed weekdays, day for day, and each code to its holiday's own rule.
- **Where it is built.** In the reader, each newer part in its own try: one that cannot be read or built is null and is logged once, and the rest of the panel stands.

### Part C

- **`price.series`** is in whole tenths of a percent (37 is +3.7 percent), one entry a market day from the day the line counts from to the day it runs to. A day with no bar stands with `null`. The fund is `null` in every entry when the line leaves it out. It is withheld with the two figures.
- **`sources`** asks the level's own counter again, over the plan's research session and its record. A plan alone cannot give the list: it keeps no search's date and no finding's words. A site's link and day are of its newest counted page. `parts` is a list of codes: `premise`, `company`, `link`, `fact`, `wrong_if`, `question`, `peers`.
- **Null is not "none".** `sources` is null when the research could not be read, and an empty list when nothing was counted. `level` is null when none is stored.
- **`companyInfo.industry`** is the game's own list first, then the wider research list, in that list's own words. `list` says which (`game` or `research`), because the two lists name industries differently.

### Part D

- **A week** runs from Monday to Sunday and its five market days are drawn. A check belongs to its night, so Friday's is Friday's although the job runs on Saturday. A follow or an answer has its own Eastern day, which can be a weekend's: it is then in that week's list and on no drawn day.
- **The pages** begin with the week the plan was followed in and end with today's. A plan that has ended ends with the week it ended in, or the week of the check that saw it, whichever is later. The newest 14 are kept. A mark given after that last week is on no page.
- **One code a week**, by what mattered most in it, in this order: `ended`, `strained`, `touched`, `picked`, `gap`, `quiet`, `no_check`. Its numbers say the rest: checks known, things they named, checks that could not read everything. A plan that stays strained is `strained` every week until a check says otherwise, also in a week with no check.
- **What is not known is said.** A strained plan's quiet check stores no update, and neither does a check that had nothing it could say. Each check raises the plan's revision by one, and so does the player's own Stop, so the revision tells whether every check is known. `numbers.every` says it. `no_check` is sent only when it is certain; otherwise the code is null. If something else ever raises the revision, the answer turns to "not all known".
- **What the player did** is read for the newest twelve updates at most, in one read by id: four entries for the newest, three for each of the eleven before it (a Stop ends the plan, which says so itself). `older` is the yes-or-no the rulings asked for. `did` is null when the answers could not be read, and an empty list when there are none.
- **On this week's page `no_check` means none so far.** The page is the last one of a followed plan, and `next` says the day of the check to come.
- **`next`** is the panel's own next check, on this week's page alone. The drawing shows one on a past week too; the prompt's letter does not.

### Part E

- **The day a plan ended (ruling 5).** `ended.day` is set only when the nightly check hands over a day that reads as one. The plan, the board's row and the panel use it. Where it is absent every reader answers as before. A player's own Stop has no such day. The player's copy carries it (`playerExport/model.js`).
- **The archetype on a new plan (the rulings' first addition).** The code that makes a plan has it in hand with no read: it is stamped on the research's session when the research is opened. So a new plan keeps the archetype its research was opened with. Plans made before have none, and today's is used for them.
  - It is cut from every answer that holds a plan whole (`pageCheckDay.js` `pagePlanOf`), so those answers are byte for byte what they were.
  - It is not in the player's copy, as the same stamp on the research session is not. It goes with the plan when the plan is removed.
- **`pattern.now` is today's archetype, the replay the plan's own.** Ruling 8 asks for today's. The replay prefers the stored one. For a player who has changed archetype since, the two can differ, and the panel then reads one more scan row to know whether the replay has an answer (only while the picture is on).
- **`pattern.replay` is true wherever the replay has an answer**, in the prompt's words, which is wider than the Phase 0 report's list: also on a night on which no step can be played, such as the night after a Diversifier's pattern was found. One function decides both (`planPicture/held.js` `replayCodeOf`), and a test at the route holds the yes-or-no to whether an answer comes back.
- **`pattern.now.step.why`** is the step's own code, as the picture has it. It is null for a step that does not hold, with one exception: a last step whose numbers give no stop and target says `no_levels`. Any other code says why the step is not judged; a breakout's last step, which sets no levels, is such a step.
- **The night the plan came in (ruling 6)** is the price line's first day. The rule stays in `planUpdates/since.js` (`startDayOf`), and the route hands that function to the picture's answer. This adds a fourth name to the one line by which the route imports the panel's folder.
- **Two guard lines are outside the ruled table:** that one, and `coverStocksOf` beside the ruled `coverOf` in the list of names the picture's one door passes on (`planPictureImportGuard.test.js`). It is the pure half of the cover: it names the stocks whose rows the cover needs.
- **The picture of that night** is `pictureOf` itself, fed that night's stored row, stored split checks and stored prices. A test holds it equal, whole, to what the plan's page drew that night, in every world the picture's tests have. Two things differ from the page by design: `case` is always null, because the scan keeps a case as it stands today and not as it stood; and the marks are the form's as it was followed, not the plan's since-moved next check.
- **Why there is no such picture** is one code: `start_not_known`, `night_not_finished` (followed after the scan's latest finished night), `row_not_kept`, `row_of_other_rules`, `too_long_ago` (older than the stored split check looks back, about 122 sessions), `split_since`, `split_not_known`, or the picture's own reason (`differs_from_the_row`, `missing_bar` and the like). The rest of the answer still stands.
- **The days between the two nights are bars alone.** The drawing runs its two average lines on through them. The prompt asks for the bars only, so no average of those days is sent.
- **The days since** use the picture's own window and split rule. Past the sessions the stored split check asked about nothing is claimed: no day is sent. On a night within them the days before a stored split are restated by its ratio, and the split is named.
- **Tonight's numbers** are the stored row's. A number the row withholds is null with the row's own reason code, which an invited player is sent too: `missing_bar`, `missing_fact`, `not_trusted`, `basis_discontinuity` (a split inside the window), `split_unverified`. The plan page's picture says the same facts in its own codes and lines. A Diversifier's row holds no 20-day average and no 50-day average five sessions back. Those two come from the momentum scan's row of the same stock and night, and only when both rows were made by one version of the scan and agree on the close and the 50-day average.
- **The three lists (ruling 9).** `hurdles`: above the close, the nearest first. `below`: the stop and the averages at or under it. `passed`: a target or a 20-session high at or under it, and a stop above it. A level exactly at the close is under it, at `0.0%`. `away` is null for a distance two decimals cannot say.
- **A Diversifier's cover that night** is rebuilt from the player's stored plans: those begun before this one and not ended by then, each by its stock's stored row of that night. A stock with no row leaves that step not known.

## 3. The documents one open panel reads

Counted by one throwaway test, run the same on main (`8fa0b7b33`) and on this branch's finished code: a followed plan of a Trend Follower with five related companies, three months (63 market days) after the follow, with every switch on.

| What is read | On main | On this branch |
|---|---|---|
| The plan | 1 | 1 |
| Its updates (one query; ten checks) | 10 | 10 |
| The prices of the stock and its fund | 2 | 2 |
| The nights' split answers, two a market day | 128 | 128 |
| The scan's read: the agent, the state, the row | 3 | 3 |
| The player's answers, by id | 4 | 31 |
| The report dates, one a company | none | 6 |
| The plan's research: its session and its record | none | 2 |
| **All of it** | **148** | **183** |

With no check yet it is 135 and 143. From twelve updates on, this branch reads 41 documents more than main and never more than that: the answers stop at 37. Opening a panel writes nothing.

The pattern's replay is asked for by a press of its own and reads 11 documents for a Trend Follower (12 when the days cross a new year), and 14 for a Diversifier with no other plan, with three more for each other plan followed at the time.

## 4. What was changed in others' tests

| File | What changed |
|---|---|
| `ideaPlans/model.checked.test.js` | Ruling 5 names three rows that pin the old choice. One changed: what the check hands over now keeps its day. The other two hand over no day and stand as the "absent" half. Rows for a day that is no day were added. |
| `ideaPlans/model.test.js` | The list of a new plan's fields holds `archetype`, with a row for where it comes from. |
| `shared-research.plan.route.test.js`, `planUpdates/answer.test.js` | An answer that holds a plan whole is the stored plan less the archetype. |
| `shared-research.planOff.golden.test.js`, `shared-research.invitedOff.golden.test.js` | The archetype is checked to be the agent's own, then taken out before the plan is stored. The golden files are main's, unchanged. |
| `playerExport` | The fixture and the list of plan fields hold `ended.day`. |

## 5. The planted bugs

Each bug was one small change to one file in a scratch copy of the branch, never in the working tree. That part's tests were run, and the original bytes put back. A bug counts as caught only when a row ran and failed for a reason other than time.

| Part | Planted | Caught |
|---|---|---|
| A, the nightly read | 30 | 30 |
| B, the calendar | 40 | 40 |
| C, the price line, the sources, the level, the company | 18 | 18 |
| D, the notes | 29 | 29 |
| E1, the pattern now | 19 | 19 |
| E2, the replay | 34 | 34 |
| The guard lists and the player's allowlist | 13 | 13 |
| **All of them** | **183** | **183** |

Three more were planted in the database rules on a copy, against the emulator: a signed-in read opened, a write opened, an admin claim opened. Each turned the denial test red.

- **The first round** had 156. It caught 153. Two got through: a second check in the notes that did nothing, which was removed, and a report on the plan's own night read that same evening, which got a row. One was caught only because a test ran out of time, and that test now fails by its own check.
- **Since the review** there are 28 more: 23 for what it changed or asked for, the four that its own planted bugs showed no row for, and one on a report due today. The one aimed at the removed check was dropped. All 183 were then planted on the finished code.
- **The unchanged copy** passed every set of rows but one. The picture's guard names a practice run under `scripts/experiments`, which the copies do not hold. In the full tree it passes.
