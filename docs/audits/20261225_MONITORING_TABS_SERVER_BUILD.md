# Monitoring in tabs, the server half: the build record

Started Fri Dec 25, 2026. Branch `claude/monitoring-tabs-server`, cut from main at `9421a7a99`. Ordered by the plan thread's build prompt of Dec 25 (1:39 AM CT, last changed 11:49 AM CT) and its ten rulings of 2:00 PM CT the same day ("Go: build Parts A to E as the prompt says, with these rulings"). Builder: Claude, Opus 5.6. The founder merges.

This page says what was built and why each choice was made where the prompt left one open. The review has its own page.

## 1. What each part is

| Part | Where | What it does |
|---|---|---|
| A. Report dates, stored each night | `api/_utils/companyReports/`, called by `api/cron/plan-wake.js` | After the wake run has answered, a second and separate read of the vendor's report calendar: each admitted player's followed plan's own stock and its related companies, 5 market days back to 63 ahead. One document a stock in `companyReportDates`, naming no player and no plan. |
| B. The calendar | `api/_utils/planUpdates/calendar.js`, `holidays.js` | The panel's `calendar`: what happened on the plan and what is set to come, by day, in codes, days and names. |
| C. The price line, the sources, the level, the company | `api/_utils/planUpdates/since.js`, `sources.js`, `panel.js` | `price.series`: the price since following, day by day. `sources`: what the plan's research counted, one a site. `level`: the stored evidence level. `companyInfo`: the stock's name, its industry, and which list that came from. |

## 2. Decisions

### Part A

- **Whose plans.** Admitted players' followed plans only, by the same gate the wake run asks (ruling 2).
- **The wake run is not touched.** The second read runs only after a wake run that answered, on what is left of the job's own time, and its result is logged and never answered. A night the wake run refuses reads no calendar.
- **An empty answer.** A read that worked but holds no report at all, where storing it would wipe two or more companies' stored dates, counts as a failed read: every company keeps what it had (ruling 2).
- **What a new read replaces.** Everything from the start of its window on. Dates before the window stay for about 130 days. The night a stock's dates were last read is kept with them.
- **The rules.** `companyReportDates` is closed to every client in `firestore.rules`. The founder must publish the rules.

### Part B

- **The days shown.** From the first day of the month the plan was followed in, by the Eastern day of its follow time, at most three months back; to the same day three months ahead, or that month's last day when it has no such day; never past the last year the market calendar holds. When nothing is left to show there is no calendar.
- **A company nobody has read is not a company with no date.** `noDate` names each company with no report on any day shown and says why, in one code more than the prompt's shape: `none` (nothing is listed), `not_read` (never read, or the read no longer reaches today), `not_covered` (the vendor's calendar cannot be asked for it: share classes and symbols with a dot).
- **Which read the dates rest on** is one field more than the prompt's shape, `reports.by`: `nightly`, `research` or `both`. `readOn` is the oldest read's day, and `through` the nearest end, over the companies that were read.
- **The newer of the two reads wins.** A company's stored document may be older than the plan's own research (another player's plan had it read before). Then the research's dates are used until the nightly job has read the company again.
- **`expected`** is true for a report later than the 15th market day after today, and false when fewer than 15 market days are left on the calendar.
- **`afterCheck`** (ruling 3) is a yes-or-no, true only for a day not yet passed, on a followed plan the job could judge tonight, while both jobs run, for the plan's own stock or a company its research found. The job's rule cannot be loaded by a player's route, so the calendar holds a copy of it. A test holds the copy equal to the job's own decision over about a thousand plans, made by changing one and then two things at a time.
- **The checks on it** are the newest fifty stored updates and the plan's own last check. A strained plan's quiet check stores no update, so an older one of those is not on the calendar, and nothing says that a day had no check.
- **The economy** is three kinds: the Fed's rate decision, the jobs report and consumer prices. Every Fed entry of the macro calendar is a rate decision, and a test holds that.
- **Holidays.** The market calendar holds their names only in comments, so `holidays.js` keeps a table of codes. A test holds the table to the market calendar's closed weekdays, day for day, and each code to its holiday's own rule.
- **Where it is built.** In the reader, each newer part in its own try: one that cannot be read or built is null and is logged once, and the rest of the panel stands.

### Part C

- **`price.series`** is in whole tenths of a percent (37 is +3.7 percent), one entry a market day from the day the line counts from to the day it runs to. A day with no bar stands with `null`. The fund is `null` in every entry when the line leaves it out. It is withheld with the two figures.
- **`sources`** asks the level's own counter again, over the plan's research session and its record. A plan alone cannot give the list: it keeps no search's date and no finding's words. A site's link and day are of its newest counted page. `parts` is a list of codes: `premise`, `company`, `link`, `fact`, `wrong_if`, `question`, `peers`.
- **Null is not "none".** `sources` is null when the research could not be read, and an empty list when nothing was counted. `level` is null when none is stored.
- **`companyInfo.industry`** is the game's own list first, then the wider research list, in that list's own words. `list` says which (`game` or `research`), because the two lists name industries differently.
