# Build record: an e-mail, or half of it, is never a player's name for others

**Date:** 27 Dec 2026. **Branch:** `claude/pilot-names-no-email`, cut from `main` at `3afe05322`. **Status:** draft pull request on Hold. The founder merges.

The go: the plan thread's page of 27 Dec 2026, 9:36 PM CT ("the go"). It accepts the first look of the same day and rules on it. Lines are those of `de8bb7819`, the last commit before this record, looked up in that tree by a script.

## 1. Verdict

| What the go asked | Result |
|---|---|
| A. One shared rule, used in the names route, the month board (and the rank records), the seat and lobby helper, the claims route and the backing labels | **Built.** Section 2 |
| B. The Google sign-in and the season entry store "Player" where they stored the first half | **Built.** Section 3 |
| C. The check at sign-up, on the form and in `signUp`, with the founder's sentence | **Built.** Section 3 |
| The names route answers exactly as before | **Yes.** Its own tests are unchanged, and a new row compares the moved rule with the old text of it over 9,216 profile shapes |
| No new database read | **Yes.** The seat and lobby helper uses the e-mail of the verified sign-in token |
| A name never changes a score, a rank or an order | **Held by three tests,** on the month board with its standings, on the rank step, and on a locked game's ranking |
| `firestore.rules`, the calendar files, the fenced files, the switches | **Not touched** |
| The three lists that should not change | **Not changed, and green** |
| Any other list turning red | **None** |
| The review | **Done.** Four readers and a refuter: 8 claims confirmed, 1 partly, 2 refuted, no major finding. One of them changed the build: section 9 |
| The full suite, in WSL, after the last code edit | **Exit 0.** Test Files 2124 passed, 16 skipped (2140). Tests 60760 passed, 231 skipped (60991). It was the second run: section 9 |
| The lint gate, the build | **Exit 0**, **exit 0** |

## 2. The rule, and where it runs

`src/constants/leagueTournament.js` holds it, a module without imports that both `api/` and `src/` may load:

- `nameGivesEmailAway` (`src/constants/leagueTournament.js:558`): is this name an address, or the part before the @ of one of the account's own e-mails? Letter case and spaces at the ends do not count.
- `nameOthersMaySee` (`src/constants/leagueTournament.js:564`): the name as it is, or "Player" (`NEUTRAL_PLAYER_NAME`) when it is no name, an account id, or gives an e-mail away.
- `publicPlayerName` (`src/constants/leagueTournament.js:570`): the same for a stored profile. It moved here from the names route.

| Place | Line | Which e-mail it is checked against |
|---|---|---|
| The names route | `api/tournament/player-names.js:71` | the profile's |
| The month board, its contrarian list, and the career rank records | `api/_utils/tournamentLeaderboard.js:120` | the profile's |
| A live-draft seat (`api/tournament/slot-claim.js:25`) and the five lobby routes | `api/_utils/lobbyEndpoint.js:84` | the verified token's |
| A claim | `api/tournament/place-claim.js:140` | the verified token's |
| The backing labels: the profile's name | `api/_utils/backingTeamLabels.js:268` | the profile's |
| The backing labels: a pod's stored seat name | `api/_utils/backingTeamLabels.js:146` | none at hand: an address is caught, a half was checked when the seat was stored |
| A season entry | `api/season/create-entry.js:209` | the verified token's |
| A first Google sign-in | `src/firebase/authService.js:380` | the account's |

**One change inside the rule.** The names route looked for an address with the pattern `/\S@\S+\.\S/`. On a text made to slow it down, that pattern takes 1.3 seconds at 80,000 characters and four times as long for each doubling. A profile's name is short, but the seat, lobby and claim routes take the name from the request, and a hand-made request can send megabytes. `holdsAnAddress` (`src/constants/leagueTournament.js:551`) finds the same addresses in one pass: a test compares the two on 60,000 random texts, and reads two million characters in well under its 2 seconds.

**A missing name.** A seat, a lobby member and a claim without any name stored `null`. They now store "Player", the word every reader already showed for it (ruling 3).

**The backing labels.** The go asks for two things, and both hold. A half or an address *reads* "Player". The word "Player" that is already *stored* counts as no name (`api/_utils/backingTeamLabels.js:141`), so the team keeps its agent's name alone. What the screens print, for a team whose agent is Kestrel:

| The player's name is | The team's row, before | The team's row, after | The card's button, before | The card's button, after |
|---|---|---|---|---|
| their half (`hal.way`), or an address | Kestrel · hal.way | Kestrel · Player | Back hal.way & Kestrel | Back Player & Kestrel |
| "Player", as stored | Kestrel · Player | Kestrel | Back Player & Kestrel | Back Unnamed team & Kestrel |
| an ordinary name (`Hal W`) | Kestrel · Hal W | the same | Back Hal W & Kestrel | the same |

"Unnamed team" is what the card says today for a player without a name. Backing is switched off in production (`src/config/featureFlags.js:2611`), so nobody reads these yet.

## 3. What is stored, and the check at sign-up

- A first Google sign-in stores one checked name, twice (`username` and `displayName`): "Player" for an account without a name, or whose Google name is the half or an address.
- A season entry stores the same. Its old last word for a nameless player, "Trader", is gone: ruling 3's one word.
- The sentence is one constant, `USERNAME_GIVES_EMAIL_AWAY` (`src/constants/leagueTournament.js:575`): **"Other players see this name, so it can't be your e-mail address or the part before the @."**
- The form refuses first (`src/screens/HomeScreen.jsx:72`), after its two checks (passwords match, at least 3 characters). `signUp` refuses again (`src/firebase/authService.js:118`), after its length check, before an account is made. An address longer than 20 characters gets the sentence on the form, and the length message only from a caller that skips the form.

## 4. The tests by place

"Red before" was seen by running the final test files on an untouched copy of `3afe05322`: 44 rows red there, all green here. Each case below was seen red on its own. An ordinary name passes unchanged on both.

| Place | Half | Whole address | Ordinary name | Where |
|---|---|---|---|---|
| Live-draft seat (stored, and as another account reads the week's list) | red before | red before | same | `api/tournament/slot-endpoints.test.js:160` |
| Month board and contrarian list | red before | red before | same | `api/_utils/tournamentLeaderboard.test.js:231` |
| Career rank records | red before | red before | same | `api/_utils/tournamentRank.test.js:211` |
| The five lobby routes, one row each | red before | red before | same | `api/tournament/lobby-endpoints.test.js:439` |
| Claims | red before | red before | same | `api/tournament/place-claim.test.js:334` |
| Backing labels, and the four routes that use them | red before | red before | same | `api/_utils/backingTeamLabels.test.js:133` and one row in each of the four route files |
| Season entry | red before | red before | same | `api/season/create-entry.names.test.js` |
| Google sign-in, `signUp` | red before | red before | same | `src/firebase/authService.names.test.js` |
| The form | red before | red before | same | `src/screens/HomeScreen.signUpName.jsdom.test.jsx` |

- **The two guards.** `leagueRawIds.guard.test.jsx` has two more players, one with a half and one with a whole address as a name. They sit together in one field pod; the other keeps its CPU. `backingRawIds.guard.test.jsx` has one, with an agent.
- **The four backing test files.** The sample players Ada, Mira and Draco became "Ada L", "Mira K" and "Draco M", and each file has one row that keeps the old case.
- **One old row changed its expected value:** a claim without any name (`api/tournament/place-claim.test.js`) was `null` and is "Player".
- **Two old files changed a sample name.** `src/firebase/authService.halfSignUp.test.js` signed up "Whole" with a whole@ address, and `src/contexts/UserContext.failedRead.jsdom.test.jsx` signed up "Cleo" with a cleo@ address. Both are now refused, so they sign up "Whole W" and "Cleo C".

**Planted bugs:** 57, one at a time, in three separate copies of the tree, each undone by writing the file back. 41 came before the review: 40 were caught at once, and the one that was not (the token's name winning over the name the app sends) got a row and is caught now. 16 came after it, on the order of the standings and of a locked game (6) and on the backing labels as they are now (10): all caught.

## 5. What a player notices

- **A new player who types their half or their address as a username** gets the sentence, under the form's title, and can fix the name at once.
- **A new Google player without a usable name** is "Player" everywhere, for themselves too: the header (`src/components/CommandCenter/hub/hubDate.js:115`), the greeting, the side bar and the profile page (`src/screens/ProfileScreen.jsx:137`). They cannot change it yet (4b, listed).
- **A player whose stored name is the half or an address, from before this build,** still sees it in their own header and profile: nothing stored is changed. Others read "Player" for them on everything written from now on. So such a player can see their own name and not know that rivals see "Player".
- **What stays as it was stored:** seats claimed, lobbies joined and claims placed before this is live; past months' boards. The current month's board is rewritten on each weekday run, and a rank record at the player's next counted League week.

## 6. Two players called "Player" in one practice battle

Practice battles between two people tell the players apart by username: who won, the XP and the wins and losses (`src/App.jsx:5574`, `src/App.jsx:5617`). Joining compares account ids (`src/firebase/firebaseService.js:2024`). So two players with the same username would both count as the winner there, with one XP amount between them. Usernames were never unique, and an account whose profile had to be made at sign-in was already "Player" (`src/firebase/authService.js:93`), so this is not new. This build makes one shared name likelier.

**No player can get there today.** The review traced every door: the two-person lobby and the join screen open only from pop-ups that no drawn screen opens, and such a battle is never marked complete by time (`src/services/battleTimer.js:74`). The League, the month board and the rank records use account ids. If practice battles ever come back, they should compare account ids first. It is on the list in section 10.

## 7. Questions for the plan thread

1. **The length of a name in a request** (found in passing, there before this build). A seat, a lobby and a claim take the name from the request, and a seat and a claim store it at any length. A hand-made request from a signed-in account could store a name of almost a megabyte in a live-draft pod. A pod's record may hold one megabyte in all, so the next player's claim on that pod would fail with "Something went wrong" until the first one leaves. The review ran the first half (the long name is stored whole, against a stand-in database); the second half follows from the database's documented limit and was not run. The fix is one line each in `api/_utils/lobbyEndpoint.js:83` and `api/tournament/place-claim.js:139`: cut the name at 80 characters, as the lobby does (`src/constants/leagueTournament.js:619`), before the rule looks at it. **Not built: the go does not ask for it.** Recommended as its own small pull request before the first live drafts on Wednesday, January 13.

## 8. Decided while building

- `makeMissingProfile` (`src/firebase/authService.js:88`) is as it was. The go names the Google sign-in and the season entry; this one runs only when an e-mail account has no profile, and it takes the name typed at sign-up. An account that typed its half before this build and lost its profile would get it back. Others read "Player" for it.
- The word "Rival" in the draft room and the waiting room stays. It shows only for a seat stored without a name, and no new seat is.

## 9. The review

BUILD_RULES section 2: the change is over 10 files. Four fresh Sonnet 5.6 readers looked at it from four sides, each on its own `git archive` copy, read-only on git and on the shared tree, and told by name not to use the built-in advisor. A fifth, also fresh, was told to refute what the first three found, with a repro. The reader who plants bugs came last, on the code as it is now.

| Reader | On | Found |
|---|---|---|
| A. The go's words, and correctness | `ab9044665` | 1 minor, 2 notes |
| B. Ways an e-mail still leaks, and what breaks | `ab9044665` | 1 minor, 2 notes, and 1 thing that was there before |
| C. Do the tests prove it | `ab9044665` | 1 minor, 3 notes |
| M. Planted bugs of its own, and what changed after A, B and C | `26c05cc9b` | nothing |

**11 claims were put to the refuter: 8 CONFIRMED, 1 PARTLY, 2 REFUTED. No major finding.**

| Id | Grade | The claim | The refuter | What was done |
|---|---|---|---|---|
| NMA-1 | minor | A pod's seat name stored before this build under a half still shows on a backing card, and two comments say it cannot | CONFIRMED. Same output before the build. No route stores a new one | Comments corrected. The old seats are way 3: section 10 |
| NMA-2 | note | The comment above the rule says it runs wherever a name is stored | PARTLY. Practice battles do not use it; `makeMissingProfile` writes only the player's own profile, which no one else may read | Comment corrected |
| NMA-3 | note | The go's two sentences on the backing labels cannot both be met | **REFUTED.** A half that is read shows "Player"; a "Player" that was stored counts as no name | **The build was wrong and was changed.** Its first version hid a half altogether. It now does both: section 2 |
| NMB-1 | minor | Two players called "Player" are one person to a two-person practice battle | **REFUTED** as a live defect. The code does it, but no screen opens such a battle, and it is never marked complete by time | Written down: section 6 |
| NMB-2 | note | Look-alikes pass the rule | CONFIRMED | Listed with the near matches |
| NMB-3 | note | The lobby cuts a name at 80 characters after the rule has looked at it | CONFIRMED | Listed |
| NMB-P1 | minor, there before | A name of any length is stored in a pod's record | CONFIRMED in part by a run, in part from the database's documented limit | Not built. Question 1 in section 7 |
| NMC-1 | minor | "A name never changes an order" was not held for the standings, which are put in order on the screen | CONFIRMED. No test in 41 files that load the board, the ranks or the League caught a planted one | The row now sorts both boards through `rankLeaderboardEntries`, switch on and off, with two players level |
| NMC-2 | note | The rank step's row is handed its order | CONFIRMED | A new row runs a locked game with two sets of names, two players level |
| NMC-3 | note | A comment says the old pattern needs over an hour; it is about 15 minutes | CONFIRMED | Comment corrected |
| NMC-4 | note | No CPU sits in a field pod of the League guard any more | CONFIRMED | One does again |

**Reader M** planted 23 bugs in the nine app files: 19 caught, 4 missed. None of the four changes what anyone sees or what is stored: one is the same program, one needs an e-mail that starts with a space, and two need an account id of a shape this product does not make. It also planted seven bugs that let a name decide the order of the standings or of a locked game: all caught. It compared the database reads with `main`: the backing labels read one more profile, in the read they already make, for a seat that stores "Player". The go's words ask for that.

**After the review**, `main` was merged in (`3165c954f`: the plain plan ideas, no file in common), then the build and the lint gate ran on that commit, both exit 0, and the full suite.

**The full suite ran twice.** The first run, on `3165c954f`, was red: 4 files, 6 tests.

- Two of the six were this build's: the "Cleo" rows above, a file the readers and I had not looked at. The sample got a real name (`de8bb7819`, that one test file and nothing else). Then every test file that signs somebody up was listed by a search and run: 7 files, all green.
- Four were not: three rows in two files hit the 5-second limit (`scripts/experiments/base-cards-ten-session-replay/tenSessions.test.js`, `src/components/CommandCenter/hub/shadowCanvas.parity.test.js`) while other sessions were using the machine, and one row in `api/_utils/gemmaClient.test.js` is known to fail now and then under load. This build touches none of the three.

The go wants the suite after the last code edit, so it ran again on `de8bb7819`: exit 0, all four files green in it. Only this record was added after that.

## 10. Listed for after the pilot starts

- **A repair of names already stored** (way 3). Old battles are never repaired: they record the winner by username.
- **A way to change your name** (4b), display name only, never the username.
- **Near matches:** the half with a digit added or a dot removed, and look-alikes a player would have to make on purpose: an invisible character inside the half, full-width letters or a full-width @, a space beside the @.
- **The practice battles' read rule,** and "any signed-in account can change any practice battle" (`firestore.rules:223`): a rules change with its own tests.
- **A seat under any name by a hand-made request** (`api/_utils/lobbyEndpoint.js:82`). What it would take: `resolveDisplayName` reads `users/{uid}` itself and answers with `publicPlayerName`, so it waits for one read, and its six callers (`slot-claim` and the five lobby routes) wait for it. The name the app sends is then ignored. The claims route needs the same (`api/tournament/place-claim.js:139`). Two choices go with it: what a seat stores when the read fails (the checked sent name, or "Player"), and the row for a player's first hour. Six one-word call-site changes, one helper, one route, and the tests' databases gain a profile. About one short session.
- **Practice battles told apart by account id,** not username, if they ever come back (section 6).
- **A seat taken before this build under a half** shows the half until it is released, in the draft room and on a backing card. That is part of way 3.
- **A name of more than 80 characters in a lobby** is cut after the rule has looked at it, so a hand-made one can be cut down to the half. It shows only the sender's own half, and no live screen shows the lobby. The fix in question 1 (cut first) settles it.

## 11. What was not run

No live site, no live database, no deploy, no model call. Cost: $0. The Firestore rules tests were not run: no rule changed, and no file they load changed. No browser was opened: the form's row drives the real form in a stand-in page, and the backing screens were rendered the same way.
