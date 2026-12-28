# The pilot audit's other nine fixes: build record

December 27, 2026. Items A, B, D, F, G, H, I, J and K. Branch `claude/pilot-audit-fixes`, on top of pull request 1247
(the 2027 holidays, item C), which goes first. One commit per item, then the review's fixes. The review is in
`20261227_PILOT_AUDIT_FIXES_REVIEW.md`.

## Verdict

| Item | What was wrong | What happens now | Commits | Its tests |
|---|---|---|---|---|
| **A. Profiles** | Any signed-in account could read every player's profile, e-mail included | An account reads its own profile only. The League gets other players' names, and nothing else, from the server | `0771ed1cb`, `e5fb0e4e5`, `72e6001d9`, `e8305ebfb` | `api/tournament/player-names.test.js`, `src/services/tournamentGroupService.playerNames.test.js`, `src/services/profileReadCensus.guard.test.js`, `test/rules/usersOwnerRead.rules.mjs` |
| **B. Prices after the close** | 10:00 AM's price was still shown at 8:00 PM, and Thursday's on Friday evening | The closing price. If it cannot be asked for, the last real price the app had | `2ed1c2413`, `18050b022`, `bd396a028` | `src/services/cacheService.afterTheClose.jsdom.test.js`, `src/services/eodhdAPI.afterTheClose.jsdom.test.js`, `src/utils/marketSchedule.lastClose.test.js`, `src/hooks/useDashboardScores.afterTheClose.jsdom.test.jsx`, `src/services/wsCacheBridge.afterTheClose.jsdom.test.js` |
| **D. The battle review** | All winter it was written 35 minutes before the close | It waits for the close, and a third evening run gives winter its second chance | `3cce2386f` | `api/cron/agent-batch-review.closeHold.test.js` |
| **F. Traits** | One failed load took every trait off an agent | A trait comes off only when the rules were really read | `1afd3243d`, `0b9725c54` | `src/hooks/useTraits.failedLoad.jsdom.test.jsx` |
| **G. A broken sign-up** | The player could neither sign in nor sign up again | The next sign-in makes the missing profile | `7774a3d51` | `src/firebase/authService.halfSignUp.test.js` |
| **H. A failed profile read** | A signed-in player landed on the login page and stayed there | The app tries again behind the loading screen | `5829dab8b` | `src/contexts/UserContext.failedRead.jsdom.test.jsx`, `src/App.neverTheLoginPage.jsdom.test.jsx` |
| **I. Closing a watchlist** | It went to the login page | It goes back to where the player was | `e2a2b64eb` | `src/App.neverTheLoginPage.jsdom.test.jsx` |
| **J. The score counter** | It could stop on an old number | It ends on the newest one | `d9c596b27`, `49b6d77dc` | `src/components/shared/AnimatedScore.newest.test.jsx` |
| **K. The Capitol Hill card** | Made-up trades under real politicians' names, blurred | Plain blurred blocks, nothing to read | `5af1eb1cb` | `src/components/Search/InstitutionalCards.capitolHill.test.jsx` |

Three more commits hold tests only: `ee70f84af`, `962f235ce` and `945cf4833`. `d731a60c5` merges main at `a18336d37`; it
touches none of these files. No fenced file, no switch, no pin and no calendar file changed. **No guard list needed a line
for the new route.**

## 1. The rule the founder publishes (item A)

One line changes, `firestore.rules:198`, in the block `match /users/{userId}`:

```
before:  allow read: if request.auth != null;
after:   allow read: if request.auth != null && request.auth.uid == userId;
```

Creating, updating and deleting a profile stay as they were, and so does every other block.

**The order.** The app first: this pull request is merged and live. Then the founder publishes the rules by hand, before
the first pilot invite. Merging does not publish them. Until then every signed-in account can still read every profile.

**A tab opened before the update** still asks for the profiles itself. Once the rule is published it shows "Player" for the
others in the League, until it is reloaded. Nothing else in it changes.

**The proof.** Six rows against the database emulator pass with the new line. With the old line put back, two of them fail.

## 2. The names lookup (item A)

- `GET /api/tournament/player-names`, signed-in only. At most 50 ids in a request (`src/constants/leagueTournament.js:503`),
  30 requests a minute for a player and 60 for an address (`api/tournament/player-names.js:31-33`). It answers names and
  nothing else, and nothing is kept in between (`no-store`).
- A name that is an e-mail address, or equals the part of that account's e-mail before the @, reads "Player"
  (`api/tournament/player-names.js:52`). That holds for the player's own seat too. No stored name is changed.
- The app asks for each name once, and tries three times: at once, after 1.5 seconds and after 6 more. When the server
  does not answer, the League shows "Player", as before.
- The names come from our server now. On the first opening they may come a moment later than before.

## 3. Prices after the close (item B)

One rule decides for every reader of the browser's store (`src/utils/marketSchedule.js:287`):

- With the market closed, a price or a day's chart that was stored before the last close is not shown. The app asks again.
- One stored after it is kept until the next opening once it is surely the last of the day: the quote's own time is the
  close or later, or it was asked for 30 minutes or more after the close. For a day's chart it is three hours, because our
  own server may hand out one that is two hours old. Until then it is asked for again every two minutes (five for a chart).
- "The last close" comes from the calendar of record, half days included.
- When asking again fails: the last real price the app had, on this page, in another tab or on an earlier visit. **The
  made-up numbers are untouched**: in the session, and where no real price was ever stored, a failed request answers
  exactly as before. `SHADOW_CPU_QUOTE_INTEGRITY_ENABLED` and its pin are untouched.

**What a player sees.** From about 3:16 to 3:20 PM Central, a screen that refreshes itself or is opened then shows the
closing price. A day's chart can lag up to about 2 hours and 10 minutes behind the close.

**The old dashboard** (`src/hooks/useDashboardScores.js`), which nobody sees today, keeps working. While a closing price is
not there yet it asks every 15 seconds.

## 4. The battle review (item D)

- Before the close an active battle waits for a later run (`api/cron/agent-batch-review.js:102`). A battle that is already
  over is reviewed as before. On weekends, holidays and half days nothing changes.
- `vercel.json:210` is `25 20,21,22 * * 1-5`: in winter 2:25, 3:25 and 4:25 PM Central, in summer one hour later. It is the
  same job, and the count of schedules stays 52.
- A review that was written is never paid for twice. One that fails is tried again at the next run, so up to three times an
  evening and not two.

## 5. The other six, in short

- **F.** A tap on a trait before the agent's traits were read is refused with the sentence the app already had ("Couldn't
  update that trait. Please try again."), and both lists are read again. When all of an agent's rules really are gone, its
  traits stay listed until the player takes them off.
- **G.** The missing profile gets the fields a sign-up writes, and cannot write over one that turns out to be there. A name
  that was never saved is "Player".
- **H.** The pauses grow from half a second to 15 seconds (`src/firebase/authService.js:294`). While the database cannot be
  reached at opening, the loading screen stays up. "There is no such profile" goes to the login page at once, where signing
  in makes it. A read that the database refuses goes there after three more tries.
- **I.** The app remembers the screen a list was opened over (`src/App.jsx:5178`). A list opened from the Forge reopens the
  Forge on its Lists area.
- **J.** The recorded frames of the counter's motion did not change.
- **K.** Same place, same size, same blur.

**Item 7.4 of the first look, the dashboard's "something went wrong" button, is not mended.** The same change does not reach
it: it needs its own edit in two places (`src/App.jsx:9043, 9113`) and a guard that counts those calls would have to change.

## 6. The read-only answer: can a night job miss its day's own bar? No

`api/_utils/marketDataCache.js:136` keeps a day's bars until the next opening, however early in the day they were read.

- **The nightly prices job, the setup scan and the plan check cannot read them.** I followed every import from each job's
  file, on the merged code: 39, 70 and 151 modules. They take only small helpers from that file, for dates and symbols, and
  never one that answers from the store. The same holds for the plan's morning run (76), the setup evidence sweep (30) and
  the setup read route (36). As a control, the same search does find the one real way, below.
- `dailyBars` downloads the exchange's day file itself. `setupEvidence` asks the vendor itself and keeps one copy per
  finished day. `research/setup-read` reads only those copies.
- **Who asks the store and always asks for fresh bars:** `api/_utils/evalMarketData.js:189, 256`,
  `api/cron/agent-evaluate.js:1333, 1818, 3005, 5419`, `api/agent/decide.js:1106`, `api/cron/agent-daily-scores.js:279`.
- **Who may get a day read earlier:** the debate (`api/agent/debate.js:235`), the research chat (`api/agent/research.js:171`),
  the season's evaluation (`api/_utils/seasonEvalContext.js:41`), the batch reader (`api/_utils/marketDataCache.js:1175`) and
  the institutional job (`api/cron/compute-institutional-intelligence.js:210`). The huddle's `evidence/lastClose` asks for
  the day before and gives no answer when the newest bar is too old.

So nothing here stands in the way of the switch that is about to go on.

## 7. Listed, not fixed

**To fix before any battle longer than one day returns:** item E, the lost bonus day. In a made-up two-day battle one failed
price banks 0 bonus points and not 45, and no later run repairs it (`api/cron/agent-daily-scores.js:110, 162, 207`). Every
battle the app starts lasts one day.

From the first look:

1. The news desk's holiday check reads the date in UTC (`api/_utils/marketHolidayCheck.js:8`). More in pull request 1247's record.
2. Two day counts know no holidays in any year (`api/cron/snake-draft-autopick.js:119-165`,
   `src/firebase/firebaseService.js:736-782`).
3. The dashboard's "something went wrong" button goes to the login page (section 5).
4. "Notify Me" on the Capitol Hill card saves nothing and says "You're on the list"
   (`src/components/Search/InstitutionalCards.jsx:589`).
5. A review written a day late carries the later date (`api/cron/agent-batch-review.js:366`).

Found in this build. All are older than it, unless it says so:

6. **The chart with one bar per day can be a day behind.** It is kept for up to 24 hours
   (`src/utils/marketSchedule.js:23`), so a stock opened on Thursday at 10:00 AM and again on Friday evening ends on
   Wednesday. The stock page then counts the day's change from Wednesday's close (`src/components/Research/useResearchData.js:363`).
   I ran this on the code before and after the build: the same result.
7. **Half of an e-mail address can still be read elsewhere,** where a player has no other name: the season's leaderboard
   (`api/season/create-entry.js:209`, `api/_utils/seasonLeaderboard.js:51`), the backing cards
   (`api/_utils/backingTeamLabels.js:245`), practice battles (`firestore.rules:213-214`) and the month board. The season's
   one may also catch a player who enters within an hour of signing up, before the sign-in token carries the chosen name
   (not confirmed). No other place stores a whole address.
8. In winter an evening has room for about ten finished battles. The eleventh is reviewed the next day, with that day's date.
   *New: before, the early run took such battles too, 35 minutes before the close.*
9. About twenty players behind one internet address who open the League in the same minute can reach the names limit. They
   see "Player" until the League is opened again. *New.*
10. If the names lookup hangs, a replay opens after up to 44 seconds. *New.*
11. The last real price carries no "as of" and has no age limit. *New.*
12. While the provider answers "not available" after the close, each screen asks again at its own pace. *New.*
13. A one-minute chart that stays open over the close asks every 15 seconds, when the server then has no bars. *New.*
14. When the live feed is switched on again: a second tab whose feed has stalled could pass an old tick on as the last real
    price. *New, and it cannot happen today:* nothing starts that copying (`src/App.jsx:17` only imports it).
15. A crypto day chart is stored with the stocks' day charts and follows the stock market's hours.
16. Film Room, Forge, a list, and back: the Film Room's Back button then goes to the dashboard. *New; it was the login page.*
17. If another tab signs in to an account without a readable profile, the screen stays as it is, with nobody signed in.

## 8. Existing tests that changed

- `src/components/Research/Sheet/sheetViewer.authSwitch.jsdom.test.jsx`: two rows described a late answer being shown under
  another account's session. They now say that it is dropped (item H). One new row keeps the case they protected.
- `src/components/League/leagueRawIds.guard.test.jsx` and `leagueDevPods.guard.test.jsx`: the names come through the real
  route now. They protect the same as before.
- Comments only: `src/services/eodhdAPI.placeholderPrices.test.js`, `src/App.xpModal.jsdom.test.jsx`,
  `api/cron/agent-batch-review.reviewPending.test.js`.

## 9. The bugs planted

155 bugs, each planted alone: **154 were caught.** The one left over needs a watchlist to be opened from the login page, which
no player can do. Every bug, and the row that caught it, is in the review record, section 3.

| Item | Rows in its tests | Of these, failing on the code before the build | Bugs planted, and caught |
|---|---|---|---|
| A | 48 | 41 | 40, all |
| B | 64 | 41 | 50, all |
| D | 13 | 7 | 6, all |
| F | 19 | 12 | 15, all |
| G | 10 | 7 | 8, all |
| H | 28 | 18 | 17, all |
| I | 7 | 6 | 5, and 4 |
| J | 14 | 8 | 10, all |
| K | 4 | 4 | 4, all |
| **All** | **207** | **144** | **155, and 154** |

The other 63 rows hold what was right before and has to stay so. The rows of a file that cannot load on the old code, because
the route it tests is new, are counted as failing.

## 10. The checks

All on the last code commit, `d731a60c5`. The commit after it adds only this page and the review record.

| Check | Where | Result |
|---|---|---|
| The full suite, once, after the last code edit | Linux, Node 20, UTC, 8 workers | **Exit code 0** in 764 seconds, the counts below |
| The database rules tests, all of them | The same Linux copy, on the database emulator | Exit code 0: 68 files, 1,115 tests |
| The lint gate | The same Linux copy | Exit code 0 |
| `vite build` | The same Linux copy | Exit code 0, 4,335 modules |
| This build's own 21 test files | Windows | 302 of 302 |
| Trial merge with `origin/main` (`1b527b3ff`) | Fetched just before | Clean, no shared file |
| Trial merge with each open draft: 1250 (`a6440fabc`), 1248 (`98a0ea2dc`), 1247, 1094, 1070, 980 | The same | Clean, no shared file |
| The tests that walk the whole repository, and this build's own, on the merged result | The same Linux copy | Exit code 0: 139 files, 8,498 tests; and 22 files, 341 tests (with pull request 1247's) |

```
 Test Files  2101 passed | 16 skipped (2117)
      Tests  58778 passed | 231 skipped (59009)
```

The 16 skipped files are the same as in pull request 1247's run: they need a browser or an emulator of their own, or they are
the tools that record screens.

**Main moved while the checks ran:** pull request 1249 (the plan check) was merged. It shares no file with this build, and
the answer in section 6 is the same on the merged code.

**Not run:** the live site, the live database, a look in a browser. No paid call was made.
