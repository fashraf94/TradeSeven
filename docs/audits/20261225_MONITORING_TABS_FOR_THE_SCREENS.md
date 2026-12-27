# Monitoring in tabs: what the server sends, for the screens

Fri Dec 25, 2026. For the chat that draws the screens, and for the founder, who approves their words. What was built and why is in [the build record](20261225_MONITORING_TABS_SERVER_BUILD.md).

**The short of it**

- **Two answers.** The panel holds everything the four tabs need. The pattern's replay is a second read, asked only when the player presses for it.
- **Codes, days, numbers and yes-or-nos. No new sentence.** Every code that needs words is in section 3.
- **The approved drawing shows a few things that no field holds.** Section 4 lists them.
- **Both full examples** of one made-up plan are in [panel.json](20261225_MONITORING_TABS_EXAMPLE/panel.json) and [replay.json](20261225_MONITORING_TABS_EXAMPLE/replay.json).

## 1. How to ask

| Ask | Answer | When |
|---|---|---|
| `GET /api/forge/shared-research?panel=<planId>` | `{ panel }`, version `update-panel/2` | When the drop-down opens. It writes nothing. |
| `GET /api/forge/shared-research?picture=<planId>&replay=1` | `{ patternReplay, code }`, version `pattern-replay/1` | Only on the player's press, and only while `panel.pattern.replay` is true. When there is no answer, `patternReplay` is null and `code` says why. |

**A part that could not be read is null, and the rest stands.** Null never means "none": an empty list does.

**With today's switches** (the wake job, the check and the picture are all off):

- The report dates rest on the plan's own research, which reaches 15 market days. `reports.by` is then `research`.
- There is no next check, no `afterCheck` is true, and `pattern.replay` is false.
- `pattern.now` is sent, because the scan is on.

## 2. One example

A made-up plan on Deere, followed Dec 21, 2026 by a Trend Follower, checked Dec 23 and Dec 29, opened Jan 6, 2027. Long lists are cut here.

**In the panel**

```text
price: { state: "shown", from: "2026-12-21", through: "2027-01-05", stock: { symbol: "DE", percent: 2.8, text: "+2.8" }, fund: { symbol: "XLI", percent: 0.2, text: "+0.2" }, ..., series: [
  { day: "2026-12-21", stock: 0, fund: 0 }
  { day: "2026-12-22", stock: 8, fund: 2 }
  { day: "2027-01-05", stock: 28, fund: 2 }
  ... 10 in all
] }
calendar: { from: "2026-12-01", to: "2027-04-06", reports: { by: "nightly", readOn: "2027-01-05", through: "2027-04-07" },
  days: [
    { day: "2026-12-21", kind: "plan", code: "followed", symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false }
    { day: "2026-12-23", kind: "plan", code: "check_quiet", symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false }
    { day: "2026-12-25", kind: "closed", code: "christmas", symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false }
    { day: "2027-01-07", kind: "around", code: "report", symbol: "TSCO", name: "Tractor Supply", relation: "customer", timing: null, expected: false, afterCheck: true }
    { day: "2027-01-08", kind: "plan", code: "next_check", symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false }
    { day: "2027-01-13", kind: "economy", code: "consumer_prices", symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false }
    { day: "2027-02-18", kind: "company", code: "report", symbol: "DE", name: "Deere & Company", relation: null, timing: "before", expected: true, afterCheck: true }
    ... 24 in all
  ],
  noDate: [{ symbol: "CMI", name: "Cummins", relation: "supplier", why: "none" }] }
sources: [{ site: "news1.example.com", url: "https://news1.example.com/story-1", day: "2026-12-01", parts: ["fact", "wrong_if"] }]
level: "thin"
companyInfo: { name: "Deere & Company", industry: "Machinery", list: "game" }
pattern: { now: { night: "2027-01-05", title: "Trend Follower, Breakout", held: 3, of: 6,
  step: { number: 4, heading: "On active volume", why: null, line: "Not yet. Volume was 1.0 times its usual. A breakout needs at least 1.5." } },
  replay: true }
notes: { weeks: [
  { week: "2026-12-21", days: ["followed", null, "check_quiet", null, "closed"], code: "picked", numbers: { checks: 1, found: 0, gaps: 0, every: true }, did: [{ day: "2026-12-21", code: "followed" }], next: null }
  { week: "2026-12-28", days: [null, "check_read_through", null, null, "closed"], code: "touched", numbers: { checks: 1, found: 0, gaps: 0, every: true }, did: [{ day: "2026-12-30", code: "useful" }, { day: "2026-12-30", code: "keep" }], next: null }
  { week: "2027-01-04", days: [null, null, null, null, null], code: "no_check", numbers: { checks: 0, found: 0, gaps: 0, every: true }, did: [], next: "2027-01-08" }
], older: false }
```

**The replay**

```text
code: null
patternReplay: {
  version: "pattern-replay/1",
  then: { night: "2026-12-21", why: null, picture: { the plan page's picture of that night, whole: state "found", title "Trend Follower, Pullback and Resume", 60 candles, 6 steps } },
  since: { from: "2026-12-21", through: "2027-01-05", restated: false, splits: [], why: null, days: [
    { date: "2026-12-21", open: 100.4, high: 101.9, low: 98.9, close: 100.4, volume: 1000000 }
    ... 10 in all
  ] },
  now: { night: "2027-01-05",
    close: { value: 103.2, text: "$103.20", why: null }
    sma20: { value: 99.83, text: "$99.83", why: null }
    sma50: { value: 95.582, text: "$95.58", why: null }
    sma50_5ago: { value: 94.122, text: "$94.12", why: null }
    high20: { value: 103, text: "$103.00", why: null }
    stop: { value: 96.7459, text: "$96.75", why: null }
    target: { value: 108.4, text: "$108.40", why: null }
  },
  hurdles: [
    { code: "target", value: 108.4, text: "$108.40", away: "5.0%" }
  ],
  below: [
    { code: "sma20", value: 99.83, text: "$99.83", away: "3.3%" }
    { code: "stop", value: 96.7459, text: "$96.75", away: "6.3%" }
    { code: "sma50", value: 95.582, text: "$95.58", away: "7.4%" }
  ],
  passed: [
    { code: "high20", value: 103, text: "$103.00", away: "0.2%" }
  ],
  reportDay: "2027-02-18", labels: ["Look only"]
}
```

An invited player's replay lacks four fields of `then.picture`: `family`, `versions`, `usualRange`, and each step's `numbers`. The plan page's picture lacks the same four today. Do not draw from them.

## 3. The codes that need the founder's words

**Calendar**

| Field | Codes | What each says |
|---|---|---|
| A plan day | `followed`, `test_day`, `next_check`, `ended` | The day it was followed; the plan's own test, when the test is a date; the next check; the day it ended |
| A check that ran | `check_quiet`, `check_read_through`, `check_strained`, `check_data_gap`, `check_wrong_if` | Nothing new; something new that bears on the idea and does not go against it; something against it; something could not be read; the plan's own price test came true |
| `report` | `timing`: `before`, `after` or null | Before the market opens; after it closes; not said |
| | `relation`: `supplier`, `customer`, `competitor` | What the company is to the plan's stock |
| | `expected`: yes or no | More than 15 market days ahead. The vendor does not say whether a date is confirmed. |
| | `afterCheck`: yes or no | A check is set to follow it. The founder's approval is needed for "is set to check your plan after it". |
| Economy | `fed_decision`, `jobs_report`, `consumer_prices` | The Fed's rate decision; the jobs report; consumer prices |
| Market closed | `new_year`, `mlk_day`, `presidents_day`, `good_friday`, `memorial_day`, `juneteenth`, `independence_day`, `labor_day`, `thanksgiving`, `christmas` | The holiday |
| `noDate[].why` | `none`, `not_read`, `not_covered` | No report is listed; nobody has read its dates, or the read no longer reaches today; the vendor's calendar cannot be asked for it |
| `reports.by` | `nightly`, `research`, `both` | Which read the dates rest on. `readOn` means "as of the evening of this day". |

**Dig Deeper**

| Field | Codes | What each says |
|---|---|---|
| `sources[].parts` | `premise`, `company`, `link`, `fact`, `wrong_if`, `question`, `peers` | The part of the idea the source was cited for. Nothing stored says whether it speaks for the idea or against it. |
| `level` | `thin`, `supported`, `well` | The evidence level stored with the research. Null when none is stored. |

**Agent Notes**

| Field | Codes | What each says |
|---|---|---|
| A week's `code` | `picked`, `quiet`, `touched`, `strained`, `gap`, `ended`, `no_check`, or null | What mattered most that week. Null: none is known, and one may have run. |
| A weekday | `followed`, `ended`, one of the five check codes above, `closed`, or null | One mark a day |
| `did[].code` | `followed`, `keep`, `check_again`, `stop`, `useful`, `not_useful` | What the player did |
| `numbers.every` | yes or no | No: there may have been more checks than are counted here |
| `older` | yes or no | Yes: there are updates older than the twelve whose answers were read |
| `did` is null | | The player's answers could not be read this time |

**The pattern**

| Field | Codes | What each says |
|---|---|---|
| A level | `sma20`, `sma50`, `high20`, `target`, `stop` | The 20-day average, the 50-day average, the 20-session high, the plan's target, the plan's stop |
| The three lists | `hurdles`, `below`, `passed` | Above tonight's close, nearest first; the averages and the stop at or under it; a target or a high already reached, and a stop the price has fallen under |
| `then.why`: no picture of that night | `start_not_known`, `night_not_finished`, `row_not_kept`, `row_of_other_rules`, `too_long_ago`, `split_since`, `split_not_known` | The plan's own time cannot be read; that night is not finished yet; nothing of that night is kept; it was made by other rules; it is more than about 122 market days back; the stock has split since; whether it did is not known |
| | `no_bar_tonight`, `too_little_history`, `split_check_too_short`, `missing_bar`, `price_unusable`, `not_trusted`, `split_no_exact_ratio`, `splits_unknown`, `split_check_not_held`, `differs_from_the_row`, `row_not_understood` | The plan page's own reasons: a price or a split check of that night is missing, or two stored numbers do not agree. One sentence can serve them all. |
| `since.why`: no days since | `start_not_known`, `night_not_finished`, `too_long_ago`, or one of the plan page's own reasons | As above |
| `now.stop.why`, `now.target.why` | The code of `then.why` | There is no picture of that night to take them from |
| | `nothing_plays`, `a_step_before_does_not_hold` | The pattern was not whole that night, so the plan came in without them |
| | `no_levels`, `no_levels_rule_for_breakout`, `levels_rule_not_known`; for a target alone `prior_high_not_above_close` | The rule of its last step set none |
| Any other `now.<number>.why` | `missing_bar`, `missing_fact`, `not_trusted`, `basis_discontinuity`, `split_unverified`, `not_stored`; for a Diversifier's two borrowed averages also `row_not_kept`, `row_of_other_rules`, `differs_from_the_row` | A price is missing; a stored fact is missing; the stock is on the not-trusted list; a split inside the window; a split nobody could check; not in the stored row; the second row is missing, is of other rules, or disagrees. One sentence can serve them all. |
| The answer's own `code` | `off`, `not_found`, `plan_not_followed`, `plan_unreadable`, `no_archetype`, `archetype_has_no_family`, `no_replay_for_this_family`, `not_computed_yet`, `row_not_understood` | There is no replay. A player meets these only if something changed after the panel was read. One sentence can serve them all. |

`pattern.now` needs no new words. Its title, its heading and its line are the picture's approved ones, sent as text.

## 4. Where the approved drawing and the answer differ

1. **"The day your price line starts", under "You followed".** Not always so. A plan followed before the close starts its line at the close of the market day before. `price.from` has the day.
2. **The three sentences that a report answers the plan's own test** go (ruling 4). `test_day` is there for a test with a date, and for no other.
3. **A line under an event that says why it matters here, or what to listen for.** No field holds one. There is the company's name and its relation.
4. **The two average lines between the two nights.** The drawing runs them on. `since` has the daily bars alone, as the prompt asks.
5. **The chart when nothing is kept from that night.** The drawing's begins 46 market days before the follow, 30 on a phone. The answer has only the days since.
6. **One target in the drawing, two levels in the answer.** Both the plan's target and the 20-session high are sent (ruling 9).
7. **The two sentences on the best close since the follow** ("It came within ... on ..."). No field says so.
8. **A next check on a past week of the notes.** `next` is on the current week alone.

## 5. Good to know

**Days**

- The answer does not say which day is today in New York. The screen needs its own.
- **Changed Dec 27, 2026: a report due today has `afterCheck` true.** It was false. The job does check it, on the first morning after a market day that comes on or after the report's own day, so the plan thread ruled that today counts. It turns false at midnight in New York. That check comes later, at 8 AM there in winter and 9 AM in summer.
- `afterCheck` is "is set to" and no more: a report that moves twice around checks that ran is still marked, and no third check follows.
- A date that moved from past the research's 15 market days to inside them can stand twice until the next night's read.
- The checks on the calendar are those of the newest fifty updates, and the last one. A strained plan's quiet check leaves no update, so nothing may say that a day had no check.
- A company that has reported and has no next date yet is not in `noDate`: its past report is on the calendar.

**Numbers**

- `price.series` counts in tenths of a percent: 28 is +2.8 percent. A day with no price is in the list with null.
- `away` is text, `0.0%` exactly at the close, and null for a distance too small to say.
- `hurdles` can be empty, and so can all three lists, when tonight's row withholds the close.

**Notes**

- On the current week `no_check` means none so far.
- When a plan's last close and the check that saw it fall in two weeks, both read `ended`.
- A check on the day of the follow is counted, and the day shows `followed`.

**Pattern**

- `pattern.now` is by today's archetype. The replay is by the archetype the plan was followed with, where the plan keeps it. A player who has changed can see two different patterns.
- `replay` can be true on a night on which `now` is null.
- **A plan followed as a Contrarian has no replay** (added Dec 27, 2026). `replay` is false every night, and the replay's own answer is `no_replay_for_this_family`. A Contrarian of today has `now` like the others, on a night whose steps play.
- After a split inside the scan's window the scan withholds all of tonight's numbers. The replay then has the days since, and little else.
- `then.picture.case` is always null.
- `companyInfo.industry` comes from two lists that name industries differently. `list` says which.
