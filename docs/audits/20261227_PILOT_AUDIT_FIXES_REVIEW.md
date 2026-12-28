# The pilot audit's other nine fixes: review record

December 27, 2026. The build is described in `20261227_PILOT_AUDIT_FIXES_BUILD.md`. This page says who read it, what they
found, what became of each finding, and which bugs were planted.

## Verdict

| | |
|---|---|
| Readers | Ten fresh Sonnet 5.6 readers, read-only. None had the app's advisor, and none ran anything |
| Findings | **31: no blocker, 2 major, 21 minor, 8 nits**, by the readers' own grades |
| Checked against the code | 31 CONFIRMED, 0 REFUTED |
| Settled | 11 changed the app's code, 13 only a test or a comment, 7 are listed and not fixed |
| Bugs planted | 155, one at a time. 154 were caught; the last needs something no player can do (section 3) |

## 1. The readers and their questions

Each got a copy made with `git archive`, a list of files, and one question. `scripts/experiments` was left out of the
copies. Every finding was checked in the code by the builder as soon as that reader was done.

**Eight read the build** at `ee70f84af`, against the code before it (`f647bcbbf`).

| Reader | The question | Findings |
|---|---|---|
| W | Can any of the nine fixes change what a player with nothing wrong sees or can do? | None |
| S | Can sign-in, sign-up, a restored session or the player's own profile now fail, hang or show the wrong account? | None |
| H | Does any holiday copy, or any new reader of the calendar, differ from the calendar of record? | 1 |
| N | Can anyone still learn another player's e-mail or half of it, and can the names lookup fail badly or be abused? | 1 |
| C | Can an old or a made-up price still show between a close and the next opening, and can it ask without end? | 4 |
| D | Can a battle now miss its review, get two, get one too early, or get the wrong date? | 1 |
| T | Do items F, I, J and K hold in every order of events? | 4 |
| Q | Where can a small change bring a fault back while every test stays green? | 11 |

**Two read the fixes that came out of that**, at `962f235ce` and again at `945cf4833`: R the price store (4 findings),
V the names, the traits, the counter and the guard (5 findings).

## 2. Every finding, and what became of it

All 31 were confirmed in the code.

| Finding | Grade | What was wrong | Settled |
|---|---|---|---|
| PAF-Q1 (B) | **Major** | "The last real price" was tested on weekday evenings only. A change that broke it on a Saturday, on a holiday or at 9:25 AM in New York would have stayed green | Rows BA11 and BA9b |
| PAF-Q2 (B) | **Major** | One old line keeps the live feed's last tick from passing for the closing price. The new rule leans on it, and nothing tested it | New test `src/services/wsCacheBridge.afterTheClose.jsdom.test.js` |
| PAF-C1 (B) | Minor | A stock without any real price that was answered "NA" showed 0. If the next request failed, it showed a made-up price | Fixed in `18050b022`: rows BA12, BK8 |
| PAF-C2 (B) | Minor | While the provider answers "NA" after the close, each screen asks at its own pace and not every two minutes | Listed |
| PAF-C3 (B) | Minor | After opening the app again, the last real price could be an older one than the last the app had | Fixed in `18050b022`: row BK5 |
| PAF-C4 (B) | Minor | With the server away, a day's chart was lost at the second opening | Fixed in `18050b022`: rows BA9b, BK9 |
| PAF-Q3 (B) | Minor | A second read just before the opening was not tested | Row B15 |
| PAF-Q4 (B) | Minor | An answer without bars could take the day's chart off the screen | Fixed in `18050b022`: row BA9c |
| PAF-R1 (B) | Minor | Without 30-minute bars our server sends day-by-day ones. After the close they took the day's chart off the screen | Fixed in `bd396a028`: row BA9d |
| PAF-R2 (B) | Minor | A second tab's newer price was not seen | Fixed in `bd396a028`: row BK5b |
| PAF-R3 (B) | Nit | A player who keeps the one-minute view open over the close asks every 15 seconds, when the server then has no bars | Listed |
| PAF-R4 (B) | Minor | A second tab whose live feed has stalled could pass an old tick on as the last real price | Listed. It cannot happen today: nothing starts the live feed's copy into the store (`src/App.jsx:17` only imports it) |
| PAF-N1 (A) | Minor | About twenty players behind one internet address in the same minute can reach the names limit and see "Player" | Fixed in part in `e5fb0e4e5`: a name on its way is not asked for twice, and a refused request is not sent again at once (rows N4b, N6). The limit itself is listed |
| PAF-Q7 (A) | Minor | The second try after a server error was not tested | Row N6 counts the requests |
| PAF-Q8 (A) | Minor | The guard against reading another player's profile did not see parts of two files | It uses the repository's own reader of JavaScript now, `e5fb0e4e5` |
| PAF-Q9 (A) | Minor | Nothing tested that a refused request does not count towards the limit | New row in `api/tournament/player-names.test.js` |
| PAF-V1 (A) | Minor | Screens share one request for a name, so they shared its failure: two seconds without a connection, and names stayed "Player" | Fixed in `72e6001d9`: a third try, row N6c |
| PAF-V2 (A) | Nit | An answer that came after twelve seconds was thrown away | Fixed in `72e6001d9`: row N6e |
| PAF-V3 (A) | Nit | The guard's comment claimed more than the guard sees | Its limits are named, `72e6001d9` |
| PAF-V4 (A) | Minor | The guard's own filter dropped the case that V3 had added | The guard was mended in `e8305ebfb`: its examples go through the same filter as the app's files |
| PAF-V5 (A) | Nit | A replay waits for the names. If the names lookup hangs, it opens after up to 44 seconds | Listed |
| PAF-D1 (D) | Minor | In winter an evening has room for about ten finished battles. The eleventh is reviewed the next day, with that day's date | Listed |
| PAF-H1 (C) | Minor | The oldest battle's free agents know no half day. Older than this work | Listed in pull request 1247's record, section 4, point 5 |
| PAF-T1 (F) | Minor | After a refused tap, a trait added on another device in the same moment could be taken off | Fixed in `0b9725c54`: row F4c |
| PAF-T2 (F) | Nit | A comment said that the Forge shows the refusal. The Forge that players see offers no trait change | The comment is right now |
| PAF-Q11 (F) | Nit | An agent's page that arrives after a move to another agent was not tested | Row F11 |
| PAF-T3 (I) | Nit | Film Room, Forge, a list, and back: the Film Room's Back button then goes to the dashboard | Listed. Before, that way ended on the login page |
| PAF-Q5 (H) | Minor | Only one kind of passing failure was tested | Row H2b, six kinds |
| PAF-T4 (J) | Minor | A change under a hundredth was ignored even when it moved the digits (12.49 to 12.50) | Fixed in `49b6d77dc`: row J5c |
| PAF-Q6 (J) | Minor | A tiny change during the opening count could have stopped it halfway | Row J5b |
| PAF-Q10 (K) | Nit | The card's test knew three wordings only | Row K3 compares the card's whole text |

The builder used the app's built-in advisor twice in this build: before the first line of code, and before the last checks. No
reader had it.

After the last look, R called R1 and R2 closed. V called V1 and V2 closed and found V4, which was fixed after it. No reader
has read that last change: a filter in one test file, with two planted bugs of its own.

## 3. Every planted bug, and what caught it

155 bugs, each planted alone into a copy of `e8305ebfb`, with the tests meant for it run against it. **154 were caught.** The
one left over needs a watchlist to be opened from the login page, which no player can do.

- **The first list** had 110 bugs, on the build as it was before the review. 97 were caught, 10 slipped through, and 3 had not
  been planted properly. Nine of the ten got a row (`ee70f84af`; its title says ten). The tenth is the one above. The three
  were planted again and caught. One of those is the old database rule, planted in the emulator run and not in the list below.
- **The list grew** with every finding, and with each mistake the readers named as one the tests would miss.
- **The last run:** 147 of 155 were caught at once. Five never reached their test, which reads the files from the disk, and two
  did not do what their title said. Those seven were corrected, planted again and caught.
- **No bug counts as caught because a test ran out of time.** None of the 412 red rows of the last run is a time limit.

What the letters of the rows stand for: P the names route, N the names in the app, B, BC and BK the browser's store, BA the
price requests, BD the old dashboard, WB the live feed, L the last close. D and F to K are the items themselves.

**Item A** (40)

| The bug planted | Caught by |
|---|---|
| Names are answered to anybody | P10 a visitor is refused before anything is read (and 1 more) |
| A name that is half an e-mail is answered | P7 the part before the @: "Player" (and 3 more) |
| Only the same capitals count as the same half | P7 in other letters, or with blanks around it: "Player" |
| An old account's e-mail is not looked at | P7 an old profile, e-mail and name at the top level: "Player" |
| A whole e-mail as a name is answered | P7 the whole address: "Player" (and 1 more) |
| The answer carries more than the name | P1 names, by id: the display name, else the user name, else an old profile’s top-level … (and 1 more) |
| A computer player is looked up in the profiles | P4 a CPU seat and an odd id are never looked up, and do not spoil the others’ answer; an … |
| An odd id is looked up | P4 a CPU seat and an odd id are never looked up, and do not spoil the others’ answer; an … |
| Any number of ids is answered | P12 no ids, or more than the limit: refused, nothing read; exactly the limit is answered |
| An id named twice is read twice | P4 a CPU seat and an odd id are never looked up, and do not spoil the others’ answer; an … |
| A player may ask without end | P13 a player who asks too often is held back, another player is not, and a minute later … |
| All players share one limit | P13 a player who asks too often is held back, another player is not, and a minute later … |
| The limit per address is gone | P14 the shared checks come first, with the per-address limit, and their own answer ends it |
| A profile that could not be read is answered as "Player" | P5 a profile that cannot be read is left out, and the others are answered (and 1 more) |
| A database that is away is answered as "no names" | P6 none can be read: a failure that says nothing of the cause |
| The route answers more than GET | P11 only a GET |
| The answer may be kept by the network | P1 names, by id: the display name, else the user name, else an old profile’s top-level … |
| An id the server did not answer is shown raw | N6 no connection: "Player", never the id, after 3 request(s) and no more (and 9 more) |
| All ids go out in one request | N3 a full League screen asks in batches the server accepts, and gets everyone (and 1 more) |
| "Player" is kept as if it were the answer | N6 an answer without names: "Player", never the id, after 1 request(s) and no more |
| A later failure takes the names off the screen | N4 names already answered are not asked for again: a new group in the field asks for its … (and 1 more) |
| Names already on their way are asked for again | N4b nor are names already on their way: a League screen that opens in three steps asks … |
| A screen does not wait for the names another one asked for | N4b nor are names already on their way: a League screen that opens in three steps asks … |
| A server error is treated as "too many requests", and not asked again | N6 a server error: "Player", never the id, after 3 request(s) and no more (and 1 more) |
| Refused requests count too, so a player who keeps asking never gets in again | P13 a player who asks too often is held back, another player is not, and a minute later … |
| The profile helper is handed over as a value | the two helpers that take an id are only ever given the player's own |
| A profile is read by a path with a slash in front | every place that opens a profile opens the signed-in player's own |
| A profile is read in the lines the guard could not see before the review | every place that opens a profile opens the signed-in player's own |
| A League screen reads another player's profile itself | every place that opens a profile opens the signed-in player's own (and 23 more) |
| A request that got no answer is not sent again | N5 a request that fails is sent once more, and the names are there (and 7 more) |
| Two tries within two seconds, and a phone that has just woken up shows "Player" | N6 no connection: "Player", never the id, after 3 request(s) and no more (and 4 more) |
| It is sent again and again | N6 no connection: "Player", never the id, after 3 request(s) and no more (and 4 more) |
| Names once asked for without an answer are never asked for again | N6 no connection: "Player", never the id, after 3 request(s) and no more (and 6 more) |
| A request refused for too many requests is sent again at once | N6 too many requests (a second one now would be refused): "Player", never the id, after 1 … |
| A request that hangs is waited for without end | N6 a request that never comes back: "Player", never the id, after 3 request(s) and no more (and 1 more) |
| A request that hangs holds the screen for half an hour | N6d a request that hangs holds a screen up for three quarters of a minute at most |
| A server that needs nine seconds is given up before it answers | N4b nor are names already on their way: a League screen that opens in three steps asks … |
| A file that holds nothing else reads a profile by a longer path with "/users/" inside | every place that opens a profile opens the signed-in player's own |
| A file that holds nothing else lists every profile at the end of a longer path | every place that opens a profile opens the signed-in player's own |
| An answer that comes late is thrown away | N6e a server that needs fifteen seconds: its late answer counts |

**Item B** (50)

| The bug planted | Caught by |
|---|---|
| A stored price lives until the next opening, as before | B1 a price stored at 10:00 AM, at 3:05 PM (and 20 more) |
| A price from before the close is shown for its last two minutes | B2b a price stored one minute before the close: shown until the close, and not at it |
| The quote's own time counts for nothing | B10 the quote’s own time is the close: kept, over the weekend too, and through opening … (and 2 more) |
| Any time on the quote makes it the closing price | B4 asked at 3:01 PM, when the late feed still says 2:46 PM: shown for two minutes, then … (and 1 more) |
| A price asked for right after the close is final | B4 asked at 3:01 PM, when the late feed still says 2:46 PM: shown for two minutes, then … (and 3 more) |
| A chart asked for half an hour after the close is final | B13 a day’s chart: asked again after five minutes, and kept from three hours after the … |
| The day's chart is left out of the rule | B3 the day’s chart the same, also through opening the app again (and 3 more) |
| The rule also holds while the market is open | BC1 in the session a price lives two minutes (and 3 more) |
| On a day without a session there is no last close | L1 every day of every year it holds, around both closing times and at both ends of the day (and 6 more) |
| Every day closes at four | B8 a half day (December 24): 11:00 AM’s price at 12:05 PM, and after opening the app again (and 3 more) |
| One second too early, or too late | L1 every day of every year it holds, around both closing times and at both ends of the day (and 1 more) |
| The old dashboard asks for nothing after the close | BD1 the score never drops to zero, and moves to the closing price |
| The old dashboard drops to zero at the close | BD1 the score never drops to zero, and moves to the closing price |
| The old dashboard asks for every stock all evening | BD2 once the closing price is stored, nothing more is asked for; crypto is not asked for … |
| The old dashboard asks for crypto after the close, which it never did | BD2 once the closing price is stored, nothing more is asked for; crypto is not asked for … |
| The old dashboard's previous close is lost at the close | BD1 the score never drops to zero, and moves to the closing price |
| Opening the app does not clear out what is too old | BK3b opening the app throws out what is too old, except each stock’s last price |
| A price past showing comes back from the browser's storage | B3 the day’s chart the same, also through opening the app again (and 9 more) |
| A price of nothing takes the place of the last real one | BK2 a price of nothing, or a made-up one, does not take the place of a real one (and 2 more) |
| A made-up price is kept as a real one | BK2 a price of nothing, or a made-up one, does not take the place of a real one |
| Clearing everything leaves the last prices | BK4 "ask again" for one stock or for all of them leaves it, for that may fail as well … |
| With no connection after the close, a made-up price | BA2 no connection (and 10 more) |
| A stock left out of the answer gets a made-up price | BA2 the stock left out of the answer (and 1 more) |
| "NA" is shown as a price of nothing | BA2 "NA" for a price (and 1 more) |
| The last real price is stored as the answer, and nobody asks again | BA3 and it is asked for again next time: once the server answers, the closing price is … |
| A failed request in the session gives the last real price (not this build's to change) | BA7 in the session a failed request answers as before, also when a real price was stored |
| The last real price is given on weekday evenings only | BA11 the same on a Saturday: the last real price |
| On a holiday or before the bell a failed request gives a made-up price | BA11 the same on a Saturday: the last real price (and 4 more) |
| A chart that cannot be asked for again disappears | BA9 10:00 AM’s chart is asked for again after the close; when that fails, it is the one … (and 2 more) |
| An answer without bars takes the chart off the screen | BA9c an answer with no bars in it takes no chart off the screen after the close; in the … (and 1 more) |
| A price of nothing is forgotten, and a made-up one shown in its place | BA12 and when the next request fails (no connection), still nothing: no made-up number … (and 1 more) |
| A chart, or a price of nothing, is given however old it is | BK8 a price of nothing, where there never was a real one: until it would have been asked … |
| A price from the session is not written down | BK1 past showing, it is still there: in the session, after the close, and for the evening … (and 4 more) |
| A chart past showing is thrown out when the app is opened again | BK9 a day’s chart: still there however often the app is opened that evening, and gone … (and 1 more) |
| A chart past showing is thrown out of the browser's storage by the first look | BK9 a day’s chart: still there however often the app is opened that evening, and gone … (and 1 more) |
| The first look after the close throws away what a failure would need | BK8 a price of nothing, where there never was a real one: until it would have been asked … (and 7 more) |
| A full browser storage breaks the page | BK5b another tab’s newer price counts, also for a stock this tab never had; an older one … (and 1 more) |
| The live feed's last tick is stored after the close, as if it were the closing price | WB1 at the very close: no stock price is stored, minute after minute; crypto is, as before (and 2 more) |
| In the ten minutes before the bell only the first reader asks again | B15 the next session does not start on it |
| A stock's last real price is not written down | BK1 past showing, it is still there: in the session, after the close, and for the evening … (and 6 more) |
| After opening the app again the last real price is unknown | BK1 past showing, it is still there: in the session, after the close, and for the evening … (and 4 more) |
| This tab's own price wins over a newer one from another tab | BK5b another tab’s newer price counts, also for a stock this tab never had; an older one … |
| An older price that was written down wins over this page's newer one | BK5b another tab’s newer price counts, also for a stock this tab never had; an older one … |
| The price written down for a failure is shown as if it were a fresh one | BK6 but it is never SHOWN from there: opened again in the session, one minute later, the … |
| The price written down for a failure is thrown out like any old entry | BK1 past showing, it is still there: in the session, after the close, and for the evening … (and 3 more) |
| A crypto price is written down as a stock's last price | BC2 crypto trades all night: two minutes, after the close as well |
| A chart crowded out of the page's memory is not looked for in the browser's storage | BK9 a day’s chart: still there however often the app is opened that evening, and gone … |
| A chart without bars is asked for again at every look | BA9c an answer with no bars in it takes no chart off the screen after the close; in the … (and 1 more) |
| Day-by-day bars take the day's chart off the screen after the close | BA9d the server has no 30-minute bars and sends day-by-day ones: after the close the … |
| "ask again" forgets the last real price | BK4 "ask again" for one stock or for all of them leaves it, for that may fail as well … |

**Item D** (6)

| The bug planted | Caught by |
|---|---|
| Nothing waits for the close | D1 the 3:25 PM ET run writes no review, asks no model, and says one battle waits (and 2 more) |
| Battles that are over wait as well | D4 a battle already over is reviewed before the close all the same: its numbers are final (and 1 more) |
| At the very second of the close a battle still waits | the last millisecond before the close is before it; the close itself is not |
| A half day counts from four o'clock | DC2 an early close in winter, December 24, 2026: 20:25 UTC is after the 18:00 UTC close (and 1 more) |
| "today" is London's day | the day is New York’s: a run by hand at 8:30 PM there, when the date in London is already … |
| The third evening run is gone | on every trading day of every maintained year, at least two of the runs come after the … |

**Item F** (15)

| The bug planted | Caught by |
|---|---|
| Traits are taken off whatever the last rules load did | F3 the player moves to another agent whose rules fail to load: that agent keeps its traits (and 4 more) |
| An empty rules list takes every trait off | F2 the rules come back empty: nothing is saved, both traits stay |
| A load that fails keeps the mark of the one before | F8 back at an agent that got a trait on another device, and its rules fail to load this … |
| The same, when the Forge loads again after a change | F6 the reload after an equip fails: the new trait is not taken off again |
| An older load that answers last counts as the latest | F7 an older load that answers last, with the list from before the equip, does not take … |
| The same for the load at opening | F9 the load at opening answers last, after an equip: the new trait is not taken off |
| A list that was never read counts as read | F4 the agent’s page fails once: an equip is refused before anything is made, and the next … (and 3 more) |
| Putting a trait on is allowed before the list was read | F4 the agent’s page fails once: an equip is refused before anything is made, and the next … (and 1 more) |
| Taking one off is allowed before the list was read | F4b taking a trait off, and changing its strength, are refused the same way (and 1 more) |
| Changing a strength is allowed before the list was read | F4b taking a trait off, and changing its strength, are refused the same way |
| A refusal does not read the list again | F4 the agent’s page fails once: an equip is refused before anything is made, and the next … (and 1 more) |
| A refusal says nothing | F4 the agent’s page fails once: an equip is refused before anything is made, and the next … |
| A change made for one agent lands on the agent shown next | F10 the player moves to another agent while a change is being made: it is saved for the … |
| The first agent's late page takes the second one's traits off the screen | F11 the first agent’s page answers after the player moved on: the second’s traits stay on … |
| A refused tap reads only the agent's page again, and a trait put on elsewhere is taken off | F4c a trait was put on from another device between the failed read and the tap: it stays … |

**Item G** (8)

| The bug planted | Caught by |
|---|---|
| Signing in updates the profile before it knows that there is one | G1 the next sign-in makes the profile, with every field a sign-up writes and the chosen … (and 7 more) |
| The missing profile is written without looking again | G5 a profile that appears after "there is none" is kept and handed back, not written over (and 1 more) |
| A missing name becomes the first half of the e-mail | G2 the name was never saved either: the profile says "Player", and nothing of the e-mail (and 1 more) |
| A name of spaces counts as a name | G3 a name of blanks counts as no name |
| An ordinary sign-in hands back the old sign-in time | GC1 signs in with one small update, and gets the profile as stored, with this sign-in as … |
| An ordinary sign-in loses the rest of the account's fields | GC1 signs in with one small update, and gets the profile as stored, with this sign-in as … |
| A read that failed makes a new profile | G4 the read fails: the sign-in fails, and nothing is made |
| The profile made later lacks a field a sign-up writes | G1 the next sign-in makes the profile, with every field a sign-up writes and the chosen … |

**Item H** (17)

| The bug planted | Caught by |
|---|---|
| A failed read is reported as "nobody is signed in" | H once, at opening: the loading screen, then the dashboard, and the login page at no … (and 13 more) |
| An answer that arrives after a sign-out is shown | H3b a read that answers after the sign-out signs nobody in (and 3 more) |
| A sign-out leaves the next try running | H3 the player signs out during the wait: the login page at once, and no further try |
| A listener that was stopped goes on trying | H7 the app is closed during the wait: no further try |
| A read the database refuses is tried for ever | H6 the database refuses the read: three more tries behind the loading screen, then the … (and 2 more) |
| "there is no such profile" is tried again | H5 the database answers that there is no profile: the login page, with no second try (and 1 more) |
| A database that is away for a minute ends on the login page | H2 for two minutes on end: still the loading screen, with pauses that grow to fifteen … (and 6 more) |
| After the last pause it tries without a pause | H2 for two minutes on end: still the loading screen, with pauses that grow to fifteen … |
| Another account's session stays on screen while the new one is read | H8 Ada is on screen, Ben signs in in another tab, and his profile cannot be read: Ada’s … |
| The player's own session is taken off while it is read again | H12 the sign-in let the player in, then the listener’s own read fails: they stay in, with … |
| While it waits, the login page shows | H once, at opening: the loading screen, then the dashboard, and the login page at no … (and 12 more) |
| A late answer replaces the player that signing in just set | H11 the listener’s later try does not undo what the player did since signing in |
| With no profile to show, whoever was there stays | H8c and when he has no profile: nobody is signed in, not Ada under his account |
| At sign-up, "no profile yet" takes the new player off | H10 at sign-up the listener asks before the profile is written: its late "there is none" … |
| "deadline-exceeded" counts as a refusal | H2b deadline-exceeded passes as well: a minute later still the loading screen, and in as … |
| "resource-exhausted" counts as a refusal | H2b resource-exhausted passes as well: a minute later still the loading screen, and in as … |
| "aborted", "cancelled", "internal" and "unknown" count as refusals | H2b aborted passes as well: a minute later still the loading screen, and in as soon as it … (and 3 more) |

**Item I** (5)

| The bug planted | Caught by |
|---|---|
| Closing a list goes to the login page | I1 from the Forge’s Lists area: the Forge again, on its Lists area, and the dashboard … (and 4 more) |
| The screen underneath is not remembered | I4 opened over another screen: that screen comes back, not the dashboard |
| The list remembers itself as the screen underneath | I1 from the Forge’s Lists area: the Forge again, on its Lists area, and the dashboard … (and 4 more) |
| A list opened over the login page's name goes back to it | **Not caught.** No player can open a list from the login page |
| A list opened from the Forge does not bring the Forge back | I1 from the Forge’s Lists area: the Forge again, on its Lists area, and the dashboard … (and 2 more) |

**Item J** (10)

| The bug planted | Caught by |
|---|---|
| The opening count-up is not stopped by a newer number | J1 12 on opening, then 45, arriving any time in the first 1.2 seconds (and 2 more) |
| A change is measured from the last FINISHED number again | J6 the flash says which way the score just moved, not which way it moved since the last … |
| The same, where the screen shows decimals | J4 with two decimals, a pair that goes back and one that arrives early |
| The first number is not remembered | OFF arenaCpu: mount count-up, change+flash, overlap, sub-0.01 skip, small negative (and 2 more) |
| An accepted number is not remembered | OFF arenaPlayer: mount count-up, change+flash, overlap, sub-0.01 skip, small negative (and 9 more) |
| A number shown at once is not remembered | (2) instant mid-ramp AND mid-flash, with an OVERLAPPING older ramp: target in the first … (and 1 more) |
| A change too small to see stops the opening count-up half way | J5b a change under a hundredth while the opening count-up runs does not stop it part way |
| A change under a hundredth is ignored although it moves the digits | J5c a change under a hundredth that moves the digits counts: whole numbers (and 2 more) |
| The same, only where the screen shows one decimal | J5c a change under a hundredth that moves the digits counts: one decimal |
| A change that leaves the digits alone no longer flashes | JC4 a change of two tenths that leaves the digits alone still flashes |

**Item K** (4)

| The bug planted | Caught by |
|---|---|
| The made-up trades are back in the page's text | K1 has one blurred filler, and it holds no text at all (and 1 more) |
| The filler is read out to a screen reader again | K2 the filler is hidden from a screen reader and carries no words in an attribute either |
| A real name hides in a title | K2 the filler is hidden from a screen reader and carries no words in an attribute either |
| A made-up filing date is back | K1 has one blurred filler, and it holds no text at all (and 1 more) |
