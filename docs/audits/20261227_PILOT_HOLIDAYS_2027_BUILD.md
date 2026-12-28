# The 2027 market holidays: build record

December 27, 2026. Pilot audit fixes, item C, on its own. Branch `claude/pilot-holidays-2027`, from main `9cd305694`.
The code is commit `074144b39`, the fuller test is `2d1cbfc13`. Every line number below is in the second.

## Verdict

| Question | Answer |
|---|---|
| Does any of the seven files still keep a list of its own? | No. Each asks the calendar of record, `src/utils/marketCalendar.js` |
| Were the two calendar files of record edited? | No. Both are the same as on main, byte for byte |
| What happens on New Year's Day, Friday, January 1, 2027? | The app says closed, the jobs skip, and the League's fifth day is Monday, January 4 (section 2) |
| Does anything read June 19, 2026, the one past day that changes? | No (section 3) |
| Does any copy still differ from the calendar of record? | On which days the market trades: no, on no day of 2026 or 2027. One old function differs in its hours, on the afternoon of the three half days (section 4, point 5) |
| A fenced file, a switch, a League rule, a new sentence for players? | None |
| Written to the live database, or to run by hand? | Nothing |

## 1. What changed

All seven lists ended with 2026. The function names stay. No typed-in date is left in any of the seven.

| File | What asks the calendar now |
|---|---|
| `src/utils/marketHolidays.js:2-4` | `isMarketHoliday`, and through it `isMarketOpen`, `getNextTradingDay`, `getTradingDaysFromDate` |
| `src/utils/marketSchedule.js:15, 87` | The half days. Its holidays come through `marketHolidays.js`, as before |
| `src/constants/battleTimingV4.js:7, 77, 188` | The trading day, and the free agents offered on a closed day |
| `api/_utils/marketHolidayCheck.js:5, 9` | The news desk's eight jobs |
| `api/cron/snake-draft-daily-scores.js:20` | The evening scores, the League's daily scores among them |
| `api/cron/process-draft-claims.js:36` | The morning free-agent claims, the League's among them |
| `api/cron/compute-daily-baggerbomb-levels.js:14, 64, 80` | Whether the job runs, and which day its levels are for |

Two exported lists that nothing imported (`US_MARKET_HOLIDAYS_2026`, in the first and the third file) are gone.

## 2. January 1, 2027, run on the real code

Every scheduled run of the eleven jobs that read one of the seven files, from Thursday, December 31, 6:00 PM Central to
Friday midnight, called at its own time on made-up data. Times are Central.

| Job | On main today | With this change |
|---|---|---|
| Evening scores, Friday 3:15 PM | Works, and banks a League day | Skips |
| Free-agent claims, Friday 8:25 AM | Works | Skips |
| Daily levels, Friday 7:30 PM | Works | Skips |
| Daily levels, Thursday 7:30 PM | Levels for Friday, January 1 | Levels for Monday, January 4 |
| News desk: 3 pulses, economics, recaps, movers, the weekly wrap, economics data | Work all Friday | Skip all Friday |
| News desk: earnings write-up, Thursday 11:00 PM | Works | Skips |
| News desk: earnings data, Friday 5:30 PM | Works | Skips |
| News desk: earnings data, Thursday 9:30 PM | Works | **Skips** (the UTC date is already January 1) |
| News desk: earnings data, Friday 9:30 PM | Works | **Still works** (the UTC date is already January 2) |

- The last two rows are the news desk's old habit of reading the date in UTC. It did the same around the 2026 holidays.
  It is listed for later, not changed here. Friday's late run asks for both days' reports
  (`api/fantasytimes/ingest-earnings.js:69-75`), so Thursday's late reports arrive a day late and are not lost.
- **The app:** at 10:00 AM Central it says the market is closed. From Thursday's close on, the next opening is Monday,
  January 4.
- **The League:** a week that began Monday, December 28 stands at four days on Friday. Its fifth day is Monday,
  January 4, and it is settled that evening (`api/_utils/tournamentOrchestrator.js:140-169`), as after Christmas.
- **The other scheduled jobs** reach none of the seven files (checked through their imports). Nothing changes for them.
  The League's own clock already read the calendar of record.

## 3. June 19, 2026, the one past day that changes

`battleTimingV4.js` and the daily levels job left Juneteenth out of their lists. Reading the calendar corrects that.
**Nothing stored and nothing computed again reads that day:**

- The day list for a new three-day battle is only ever built forward, from the next opening or from now
  (`src/firebase/firebaseService.js:1832, 2124`).
- The free agents ask about this moment only (`src/services/freeAgentRotationService.js:120, 168`,
  `src/screens/BaggerBombTrainingBattleViewV4.jsx:209, 215, 238`).
- The levels job asks about tonight and the next trading day only.
- Old battles may hold June 19 among their stored days. The code reads those as they were stored and never builds them
  again from the list (`src/services/dailyScoringV4Service.js:319`, `api/cron/baggerbomb-v4-daily-scores.js:132`,
  `src/hooks/useBaggerBombBattleV3.js:122`, `src/hooks/useBaggerBombBattleV4.js:150`).

## 4. What this change does not repair

1. **Days already stored.** An older three-day battle made on December 30 or 31, before this is live, keeps January 1. A
   casual draft finished then keeps January 1 as its first day (`src/services/draftService.js:515-529`); the evening job
   still counts its days right, from Monday. I found no way to start either from the screens players see today.
2. **A tab opened before the update** keeps the old list until it is reloaded.
3. **The news desk's date in UTC** (section 2). It also skips the Sunday-evening economics preview before a Monday
   holiday. In 2027 that is five Sundays: before January 18, February 15, May 31, July 5 and September 6.
4. **Two day counts that know no holidays in any year:** the auto-pick for casual drafts
   (`api/cron/snake-draft-autopick.js:117-165`) and the oldest battle's (`calculateBattleTiming`,
   `src/firebase/firebaseService.js`). They hold no list.
5. **The old three-day battle's free agents on a half day.** `getFreeAgentConfig`
   (`src/constants/battleTimingV4.js:173-196`) closes at 4:00 PM in New York on every day. So on November 27 and
   December 24, 2026, and on November 26, 2027, it still offers stocks from 1:00 to 4:00 PM. It was so before. It is an
   hour and not a day, and the go keeps this change to which days count, so it is listed. The test holds the difference
   to exactly those days.
6. **A note that is now out of date.** The comment in `api/_utils/marketSchedule.js:18-20` still speaks of eight copies of
   the 2026 list. That file may not be edited.

## 5. Other copies, checked and left alone

- `api/_utils/planUpdates/holidays.js` came with pull request 1245. It names each holiday by a code, and its own test
  holds it equal to the calendar of record. That test passes on this branch.
- `src/data/staticMacroEvents.js` and `api/week-ahead-events.js` hold old lists. Nothing uses either.
- A search of `src`, `api`, `scripts` and every data file, by date, by holiday name and by variable name, found no other
  list. `scripts/experiments` was left out.

## 6. The test, and the bugs planted against it

`api/_utils/marketHolidayCopies.test.js`, 39 rows. It asks each file about **every day** of every year in
`MAINTAINED_HOLIDAY_YEARS`, weekends too, and compares the answer with the calendar of record, half days included. The
app's schedule file is asked for everything it says at four times of each day. The three jobs run for real on every one
of those days, so a wrong extra closed day is caught too, and two of them count the day of three made-up battles. The test
sets the clock itself and never reads today's date. On main as it was, 30 of the 39 rows fail.

**33 bugs planted, at least one in each file: 32 caught.** Among them: the old list put back in each of the seven, one
single day missed, one ordinary day wrongly closed, June 19 missed again, a typed-in list that is right today, and every
one of the reader's own.

**The one that was not caught changes no answer.** It makes only the *first day* of a battle blind to holidays, in the
evening job. The count that follows skips closed days itself, so it comes out the same. Run over every day of both years,
in both jobs: the first day differs for 112 completion times, the count in none of 13,086.

## 7. The review

One fresh Sonnet 5.6 reader, read-only, without the advisor, on a `git archive` copy. Its question was the one ruled:
"does any copy still differ from the calendar of record, on any day of any maintained year?"

| Finding | Checked against the code | Settled |
|---|---|---|
| PAH-1. The old battle's free agents ignore half days | CONFIRMED, and older than this change | Listed (section 4, point 5) |
| PAH-2. Nothing watched the two jobs' own day counts | CONFIRMED, except for the first day, which changes no answer (section 6) | Fixed: new rows, bugs planted |
| PAH-3. Weekends, and four more answers of the app's schedule file, were not asked | CONFIRMED, each | Fixed: every day, everything that file says |
| PAH-4. The news desk's UTC date skips one run before the holiday and lets one through on it | CONFIRMED | Already in sections 2 and 4 |

The builder used the app's built-in advisor once in this build. The reader did not have it.

## 8. The checks

All on the last code commit, `2d1cbfc13`. The commit after it adds only this page.

| Check | Where | Result |
|---|---|---|
| The full suite, once, after the last code edit | Linux, Node 20, UTC, 8 workers | **Exit code 0** in 643 seconds, the counts below |
| The lint gate | The same Linux copy | Exit code 0 |
| `vite build` | The same Linux copy | Exit code 0, 4,335 modules |
| The new test, with the computer's clock on UTC and on Chicago time | Windows | 39 of 39, both times |
| Trial merge with `origin/main` (`9cd305694`, not moved since the start) | Fetched just before | Clean |
| Trial merge with each open draft: 1246 (`9a745685f`), 1094, 1070, 980 | The same | Clean. No draft changes a file of mine, and none brings a holiday list |

```
 Test Files  2084 passed | 16 skipped (2100)
      Tests  58345 passed | 231 skipped (58576)
```

The 16 skipped files skip themselves in this kind of run: 11 need a real browser, 4 only record goldens, and one is the
old rules file that needs the database emulator. Six old open pull requests are not drafts: 762, 761 and 451 merge
clean, and 760, 427 and 422 clash with main itself, not with this change.

**Not run:** the live site, the live database, a look in a browser, and the database rules tests, because no rule changed.
