# Flagship game, build 2 (the screens on the sample week): review record

Branch `claude/flagship-screens`, cut from the merged rules (PR 1279, main `ea2b6b53`), code at `6070192e0`. Reviewed January 1, 2027 (US Central). 123 files besides this record, +16,728 / −59; of the added lines 7,821 are code, 8,870 tests and their saved prints, 37 pages.

NON-FENCED. No fenced file is edited, no switch is added or flipped, no prompt is touched, nothing is called and nothing is saved. Of the app's own files one changes, `src/screens/LeagueScreen.jsx`, and one of its tests: `src/components/AgentForm/AgentForm.s1.jsdom.test.jsx` keeps a list of every file that draws an agent, and the game's file is on it now.

## 1. Verdict

| Question | Answer |
|---|---|
| How much review? | Four fresh readers, one part of the game each; four new ones told to prove every finding wrong and to break every mend; the app's own review tool over the whole branch; four last readers who only wrote mistakes to plant, to see whether the tests notice. Each on a copy. |
| How many findings? | 79 in the first round, 35 in the second, 3 by the review tool, 16 by the last four readers on their way, and 4 more that came up while the tests for those were written. All mended or named. |
| How many held? | All 79 were shown again on the old code: 79 CONFIRMED, 0 REFUTED. Of the 75 that had been mended, 60 mends held and 15 did not hold all the way; those and the new ones were mended after the second round. |
| What was the worst? | On a phone the second half of a double tap could land on the app's own bar, leave the game and lose the week. And while a day ran, the button "Sign NRG" could become "Sign PWR" in the moment before it was pressed, with one signing a week. |
| Did any finding touch the app outside the game? | One, and it was there before: the opened sidebar lies over the left 33 px of every screen (S17). Reported, not mended. Nothing of the game reaches the rest of the app: that claim was attacked twice and stands. |
| What stays open? | Section 8: named, not mended, each with its reason. None of them shows a wrong number in the sample week. |
| How good are the tests? | Section 7: 947 mistakes of the builder's own and 337 that the last four readers wrote, planted one at a time. Each of them that changes something for a player is noticed by a test today. |

## 2. How it was done

- **Isolation.** Every reader had its own `git archive` copy with `node_modules` linked, and was read-only on git and on the working tree. The second round got two trees each: the code the first round had read, and the code with its mends.
- **Proof, not opinion.** A finding counts only with a run that shows it: a test, a script over thousands of random weeks, or a real browser. What a reader only suspected is kept apart, and was looked into by the builder. Everything stated here was run or read (VERIFIED); what is only assumed says so.
- **Mends** each have a test that fails on the code before them; that was run on the old code, not assumed.
- **Nothing was refuted**, and that deserves a word, since a review that never refutes itself has usually not been run as an attack. The first readers were not allowed to hand in anything they could not run, so what would have been refuted never made the list; the second round's force went into the mends, where it broke one in five.

| Step | Read at | By | Result | Answered in |
|---|---|---|---|---|
| Round 1 | `2a86bfe9c` | four readers: the week's numbers; the words; the screens; the way in and out of the app | 79 findings | `d0ab7e4d6`, `262abbb78`, `a82d5dc53` |
| Round 2 | `2a86bfe9c` against `a82d5dc53` | four new readers: numbers, voices, wording, screens | 79 CONFIRMED; 60 of 75 mends hold; 35 new | `52686deb1`, `7e99ffcd8`, `1a6c7b850` |
| Review tool | `1a6c7b850` | `/code-review`, level high, the whole branch | 3 findings, 3 CONFIRMED by a failing test | `78cf9b1b0` |
| Last | `72a924667` | four readers, one part of the game each, who only wrote mistakes to plant | 337 mistakes; 16 findings on the way | `834919a9d`; the tests in the commits after it |

## 3. Round 1: the 79, and what the second round made of them

"Holds" means that the second reader tried to break the mend and its neighbours and could not. "Live" means that the sample week never shows it and a real week would.

### The week's numbers (24)

| | Level | Finding | Second round |
|---|---|---|---|
| N1 | High | While a day is on, "if it works" and "if it fails" left out the bombs and busts the stock had already | holds |
| N2 | High | A plan that was over showed other points on its page than it was paid | holds |
| N3 | High | A newcomer whose plan was changed on the day of the signing played its first day by the old plan | holds |
| N4 | High | An order given while the week waited at 2:00 PM overruled the answer the player then gave | holds |
| N5 | High | What a call was worth was wrong when nobody had answered | holds |
| N6 | High, live | A stock without a price read "NaN%" after the bell | holds |
| N7 | Medium | "Undo" brought back a plan the stock never had | holds |
| N8 | Medium | "Move it to Support" after a hard fall was not followed once the player had moved two stocks | did not hold with two falls on one day |
| N9 | Medium | A stock that only stands in as a Star could not be replaced | holds |
| N10 | Low | "Bank early" could bank a loss | holds |
| N11 | Low | One price bar that touched a Bust and the bank price skipped the Bust | holds |
| N12 | Low | A plan picked in the same half hour as "Raise it" was shown but not played | did not hold when nobody had answered |
| N13 | Low | A stock's first day was said to count from "the last close"; it counts from the opening price | holds |
| N14 | Low | The sample's prices are not whole cents | named only; it did show in 12 of 8,400 moments, mended in round 2 |
| N15 | Low | Today's volume bar knew in the morning how far the stock would go | holds |
| N16 | Low | The store let a pick, a signing or a new loadout through at the wrong moment | holds |
| N17 | Low | The rules page was wrong about who can meet in the match for third place | holds |
| N18 | Medium | After "Raise it", a press on the plan that was lit took the raise back | holds |
| N19 | Medium | "It ran 0.5 times its normal day. That is a lot." | holds |
| N20 | Medium | A coach's sheet said "Lets the plan run", and on Friday the same coach banked | holds |
| N21 | Low | "That is its four week low" about a price that was not | holds |
| N22 | Medium | Nine of the 24 habits change no score in the sample | named only, section 8 |
| N23 | Low | Three limits of the sample (cheap stocks, a week whose last day alone is short, "Play all seven" on a signing day) | named only, section 8 |
| N24 | Low | The rules page did not say where things are, and left rules out | holds but for four lines, mended |

### What the two agents say (23)

| | Level | Finding | Second round |
|---|---|---|---|
| V1 | High | "Sign it now" on a stock's page never said who leaves for it | holds |
| V2 | High | The page of a stock that leaves showed a plan it will not play, as a Star | holds |
| V3 | Medium | "In two days" added up three | holds |
| V4 | Medium | After Friday's bell: "This counts from undefined", "New prices tomorrow" | did not hold: it then named a Star whose plan was over |
| V5 | Medium | The plan the two argue about could be changed while they argued | holds |
| V6 | Medium | The agents offered a change to a plan that had ended | holds |
| V7 | Medium | The Huddle's offer and the stock's own page said opposite things | did not hold when the player asked the other question |
| V8 | Medium | "They would go bolder on two", and the two were never named | holds |
| V9 | Medium | An agent named a stock and said to pass on it | holds |
| V10 | Medium | "Sign it" with no signing left | holds |
| V11 | Medium | "It plays Support until then" beside "as your Core" | holds |
| V12 | Medium | "Waits for AVGO to leave" while AVGO was the one picked to go | did not hold when two of a kind are on the team |
| V13 | Medium | "Still falling" about a stock that was up | did not hold before the bell |
| V14 | Medium | "Who worries you?" answered with praise | holds |
| V15 | Medium | "GEV is my Star. Everyone already loves it." | did not hold: the same words came up on other screens |
| V16 | Medium | "Star for me" about a stock nobody had studied | holds |
| V17 | Medium | "Not now" on the card, "Coach can work with that" on the chart | holds |
| V18 | Medium | "We kept the plan. It slipped." about a plan that had banked | holds |
| V19 | Medium | A small loss taken early was called a gain | holds |
| V20 | Medium | "No ties to break yet" beside 16 points that came from the lineup | did not hold for a lineup set the day before |
| V21 | Medium | The log's times were from before the player acted | holds |
| V22 | Medium, live | Two agents who agree, or one without an answer: three screens told three stories | holds |
| V23 | Medium | "You banked it before the plan did" about a plan that had reached its price | holds |

### Names, numbers and live weeks (15)

| | Level | Finding | Second round |
|---|---|---|---|
| L1 | High, live | A week with a holiday: wrong names of days, and the Huddle's plans crashed | holds |
| L2 | Medium | A button's spoken name said less than what is written on it | holds |
| L3 | Low | After the close a fuse still counted toward the next bomb | holds |
| L4 | Low | The same bomb was +45 here and +30 there | holds |
| L5 | Low | "Next one is mine" when the next one was the player's | did not hold in rounds 2 and 4 |
| L6 | Low | "Give me one night" about a stock already being studied | holds |
| L7 | Low | "-1 points" | holds |
| L8 | Low | "A bold plan can win that back" when it could not | holds |
| L9 | Low | An arrow in a sentence that is read aloud | holds |
| L10 | Medium, live | A missing price read "$0.00", a missing free agent took the tab down | did not hold for one agent without an answer, and for a stock without any price |
| L11 | Medium | A move written "0.0%" was green or red | holds |
| L12 | Low | "It is saved" when nothing is saved | holds |
| L13 | Low | "1 minutes left"; the words after a raise past the last bomb; "It can hurt us" about a team we do not meet | holds |
| L14 | Medium | A screen reader heard nothing on a phone and too much on a desktop | did not hold once anything else was open |
| L15 | Low | Long numbers and names ran into each other on small phones | held in part |

### The screens, the way in, the guard (17)

| | Level | Finding | Second round |
|---|---|---|---|
| S1 | High | Beside a page that covers a phone layout a strip stayed open to what lies behind | holds |
| S2 | High | Two quick presses in one place did something that cannot be taken back | did not hold beside the named places: the app's bar, a held key, the keyboard's place |
| S3 | High | "Sign" changed its stock while the player reached for it | did not hold when nothing had been asked, nor for a stock the player had picked |
| S4 | High | A chart that did not load replaced the whole game with the app's error page | holds |
| S5 | Medium | The chart was built anew with every second of the pick clock | holds |
| S6 | Medium | A stock tapped before 2:00 PM came back and covered the answer | holds |
| S7 | Medium | On a phone on its side the sheet of a stock was 26 px high | holds, and brought two new ones |
| S8 | Medium | The BaggerBomb view could not be read to its end with the keyboard | holds |
| S9 | Low | Figures behind a page went on being drawn | holds |
| S10 | Low | While a day runs the clock was a button that did nothing | holds |
| S11 | Low | A tapped card of a locked lineup was not marked | holds |
| S12 | Medium | On a wide screen the pick clock disappeared when a stock was opened | did not hold on a phone, for a stock another team had just taken |
| S13 | Medium | The app's Season strip covered half of the Huddle button | holds |
| S14 | High | No screen said that the week is a sample | holds |
| S15 | Medium | The guard could be passed in eleven ways | holds for the eleven; seven more found |
| S16 | Low | Nothing showed while the game loaded | holds; a failed load is named only, section 8 |
| S17 | outside | The app's opened sidebar lies over the left 33 px of any screen | named only, section 8 |

Attacked in both rounds and never refuted: without `?flagship=1` no file of the game is loaded, no key is listened to, no style is added, nothing is saved and nothing is called.

## 4. Round 2: what it found beside the 79

The 15 mends that did not hold are in section 3, each with what was left. These are the others, each shown by a run; where two readers met the same thing it stands once. All are mended: the numbers in `52686deb1`, the words in `7e99ffcd8`, the screens and what a screen reader hears in `1a6c7b850`. "Brought" means that a mend of round 1 caused it.

| | Level | Finding | Now |
|---|---|---|---|
| R1 | High | While a day is on, "Make it safe" showed tomorrow's numbers, and the press changed today's plan at once | an offer carries its day, and its numbers are the plan's after the press |
| R2 | High | A free agent's card promised a Support's points, and the team then played it as a Core or a Star | one place for a newcomer, on the card and in the lineup |
| R3 | High | A plan changed "from Tuesday" rewrote what Monday's call had been worth | a closed call keeps its worth |
| R4 | High, live | Facts a live week can lack took the game down: a rival with three stocks, a stock whose chart nobody has read, a team without a coach | every screen opens without them and says so |
| R5 | High, live | In the group's third week the road showed the first week's match twice | each week its own match |
| R6 | Medium | After "Say nothing" a plan was shown as banked with points it did not get | an unanswered call counts at the price of its own moment |
| R7 | Medium, brought | The plans page said "Called ahead" about the check the player was being asked about | it says who settles a check the way the log does |
| R8 | Medium | The card of another plan promised an end that could no longer come | a price already passed says "ends now" and what it pays |
| R9 | Medium, rare | A price that read as reached did not bank (N14) | prices are compared as they are shown, in whole cents |
| R10 | Medium | "Tell me when it starts" never told, and a waiting plan never started | its price is fixed for the week, it starts after a close beyond it, and the Huddle says so |
| R11 | Medium | "Undo" after "Raise it" and another plan took the raise away, and could lose the week | a raise belongs to the plan it was raised from |
| R12 | Low | The log was silent about a hard fall in two cases | it tells both |
| R13 | Low | The order for a hard fall, given the morning after, moved the team's lineup but not the player's own | it moves both |
| R14 | Low | A stock nobody studied stayed a Star once a second one was known | the studied one takes its place |
| R15 | Low | "I cannot explain a jump this fast" about a third of a normal day; "1.0 times its normal day. That is a lot."; a low of four weeks that left this week out | said only of a move that deserves it; this week counts |
| R16 | Low | Four lines of the rules page were not true as written | put right |
| R17 | Low, live | "Until Friday" in a week that ends on a Thursday; a 0 that came out as −0 | "until the last day"; 0 |
| R18 | Medium, brought | A stock of ours that leaves tomorrow was "not ours" on its chart | it says that it leaves, and for whom |
| R19 | Medium, brought | "Not now. Our second in software." on the card that lets the first one go | the one that leaves no longer counts |
| R20 | Medium, brought | "Moving the most" was not in the order of its own numbers | the rows show the move the order goes by |
| R21 | Medium | "Who beats ours?" answered with a stock the list below ranks under ours | "Nobody free beats RCL right now. These come closest." |
| R22 | Medium | "GEV is my Star tomorrow", and one press later "I keep the Stars where they are" | said only when it is so |
| R23 | Medium | In the draft the coach liked what its own line turned down | it likes only its own kind |
| R24 | Medium, brought | "How can we catch up?" had no answer once no signing was left | "Every plan still on plays bold already." |
| R25 | Low | "I will watch it with you" after the plan was over; "You banked COST and COST"; the record asked to study a stock that leaves; "The one we left" named a stock nobody had named; a signed stock's card on Friday after its plan; an offer that did not say it counts from tomorrow; two presses in the evening a screen reader heard nothing about | each says what is so |
| R26 | Medium | A stock's page and the Huddle beside it gave one stock two places | both speak about the day of the plan they show |
| R27 | Medium | The coach's three checks of a chart contradicted the chart above them | worked out from the closes the chart draws |
| R28 | Low | "-165 minutes left"; "ANET is 1.0% from a BaggerBomb" at the closing bell; "Quiet so far" after a plan got out; "My Star cost us today" about a stock that never traded; "See the plan" while it is being written; "Needs $626.71 to bank" in the evening; "I keep it as my Star" after the player had moved it; "What happened" over a normal day's size | each says what is so |
| R29 | Medium | Group could not be read to its end with the keyboard on a desktop | every part that scrolls takes the keyboard |
| R30 | Low, brought | On a phone on its side the first help pointed at the rival's score | it stands under the clock |
| R31 | Medium, brought | On a phone on its side two stocks could not trade places | half the tab stays free for the second one |
| R32 | Low | After a walk through more than 20 buttons of a page the keyboard fell back to the top | it goes back to where it was |
| R33 | Low | Seven more ways past the guard | the guard sees them, and two more of their kind |
| R34 | Low | In the phone's layout the keyboard went behind a stock's sheet and the Huddle button | what has the keyboard is in sight |
| R35 | Low | Players' names of 20 letters lay over each other above the draft's picks | they end in dots |

## 5. The review tool, over the whole branch

| | Finding | Shown by | Now |
|---|---|---|---|
| T1 | "Leave it" after a hard fall, said before the bell, did not give the player's own lineup back | a test that fails on `1a6c7b850` | the lineup the player had set is back, unless they changed it since |
| T2 | On the day a newcomer first plays, its card showed tomorrow's plan and its page today's | a line in the table of truths, 60 cases and more | both show the plan of the day it plays |
| T3 | A tap on the coach that is picked already set its two habits back to the coach's own | a test that fails on `1a6c7b850` | the player's habits stay |

## 6. The last four readers: what they found on their way

Their job was to write mistakes that no test notices (section 7). While they read the code for that, they came upon 16 real ones, each with a test that showed it. The sample week could show the first six; none of them touched a point. The others need a live game.

| | Level | Finding | Now |
|---|---|---|---|
| P1 | Medium | The coach said "We have studied it, and a Star needs that" about a stock that is read only tonight | "Shadow reads it tonight, and a Star needs that." |
| P2 | Medium | A word about the plans after a day's last price still went to the day that was over, and after Friday's last price it still changed something | it counts for the next day's seven, the newcomer among them, and after Friday's last price for nobody |
| P3 | Medium | In the draft the button "Make a plan" went away while the plan was written, and the button that drafts grew into its place, under the finger | "Writing the plan..." stands in the same place until it is done |
| P4 | Low | On a desktop the draft had one spoken line for two things: once a stock was put back, a screen reader heard again whose turn it is | each has its own line and is told once |
| P5 | Low | The card of a tapped stock slid behind its sheet when the sheet got longer | the card stays in view |
| P6 | Low | Escape did not put back a stock that the player had put on the free agents' card | it does, and what lies over the card closes first |
| P7 | Low, live | Two places traded at the very moment of the bell: the player read that the stock had not been studied | the tab says that the lineup is locked |
| P8 to P10 | Medium, live | A player without a direction, without a next one being studied, or without a board to open with: the loadout, its sheet and the record did not open, or a sentence ended in the middle | they open, ask for a direction, and say nothing of what is not there |
| P11 | Medium, live | A coach who has named nobody for a pick took the draft down | its card says "Still looking" |
| P12 to P14 | Medium, live | A stock whose normal day nobody has worked out took the board and its page down, and a rival's was called slow; a wish of only one agent read "MU or undefined" | each says what is known, or nothing |
| P15 | Low, live | Two calls in the record that read the same were one and the same to React | each has a key of its own |
| P16 | Low, live | A team whose coach nobody knows has an agent on the stage and an empty place in the group's table | stays as it is, on purpose: every side of the stage has a figure, and it is the team's research agent |

Four more came up while the tests for these were written, all for a live game and all mended: an empty piece in the spoken name of a card whose chart nobody has read, an empty entry in a list, bomb prices of "NaN" for a stock whose normal day nobody knows, and "0.0% in two days" on a free agent nobody has a price for.

## 7. Planted mistakes

One mistake at a time was planted in a copy of the code, and the game's tests were run until one of them failed. Rounds 1 to 5 are the builder's own mistakes, round 6 is not. Before each round all of them pass without a mistake. What nobody noticed got a test that says what should happen, and that test was run with the mistake and without it; or the line went, when nothing could depend on it.

| Round | What was broken | Planted | Noticed at once | What became of the rest |
|---|---|---|---|---|
| 1 | The sample week: its facts, its store, its prices | 111 | 111 | |
| 2 | The words and numbers of the screens (`model/`, the moves) | 207 | 179 | 22 planted again in round 5; the other 6 lines are written anew since |
| 3 | The screens: what a press does, what shows when, what a screen reader says, what a mark means | 424 | 379 | 42 planted again in round 5; the other 3 lines are gone or written anew |
| 4 | The lines the second review's mends wrote | 110 | 98 | 10 have a test now; 2 conditions could change nothing and are gone |
| 5 | 64 that had got through before, 90 new ones in the screens, and 5 smaller slips beside those of round 4 | 159 | 128 | 25 have a test now; 3 conditions could change nothing and are gone; 3 change nothing anybody can see and stay (below) |

Together 947 different mistakes in these five.

The three of round 5 that stay: two conditions in `parts/useDialog.js` only keep the list of the keyboard's last places short, and in `parts/useSpoken.js` the other order of two words gives the same sentence one render later. Nobody can see or hear a difference.

**Round 6: mistakes somebody else wrote.** An author plants the mistakes they can imagine and writes tests for the same ones. So four readers who had written neither the code nor the tests each took one part of the game, read its code and its tests, looked through the lists of rounds 1 to 5 so as not to repeat them, and wrote the mistakes they expected to get through: 337. The saved prints (below) were left out of the run, so a mistake counted as noticed only when a test said what should happen.

| Part | Planted | Noticed by the tests as they were | Noticed now |
|---|---|---|---|
| The rules and the sample week | 70 | 9 | 69; the other one is no mistake any more, it is what the game does since P1 was mended |
| The words and numbers of the screens | 114 | 2 of the first 24; then the tests were written before the rest was planted | 114 |
| The phone's screens, and the way in | 78 | not asked: the tests were written first | 78 |
| The desktop, the loadout, the draft, the small parts | 75 | not asked, for the same reason | 75 |

So the good numbers of rounds 1 to 5 said less than they seemed to. Nine of 70 is what the named tests of that day were worth against somebody else's mistakes; without the saved prints the rest would have gone through. The answer is about 300 more tests: `src/flagship/sample/answers.test.js` and `model/answers.test.js` work every answer out a second time, `phone.jsdom.test.jsx` and `desk.jsdom.test.jsx` ask the screens what a press does, what is said aloud, what a color means and what can be reached, and older tests that asked less than their names said were widened. At the end all 337 were planted once more on the finished code: 336 noticed, and the one above.

**What a saved print holds.** Four tests compare with something that was saved: a fingerprint of every word in twelve weeks, the same for sixty stops of a week on three screens, the ends of ten weeks, and what the two agents say and how they score on January 1, 2027. They notice nearly every change and never say what would be right. In rounds 2 to 4 they were in the run, and 313 mistakes met one of them first; whether a named test notices those too was not asked. In round 5 two met a print first, and each of those has a named test that notices it; the last 51 were planted without the prints. The sentences themselves are held by `model/truths.test.js`: 47 lines of truth, each checked at every stop of ten weeks that meet every case between them. Run over 200 random weeks as well, on the finished code, they found no lie.

## 8. Named, not mended

| What | Where | Why it stays |
|---|---|---|
| The app's opened sidebar lies over the left 33 px of any screen (S17) | `src/components/Navigation/DesktopSidebar.jsx:180,188` | The app's own, and older than this branch. |
| With `LEAGUE_HIDE_ENABLED` on, `?flagship=1` opens nothing | `src/App.jsx:10243`, `src/config/featureFlags.js:152` | The League screen is then not there at all. The switch is off today; whoever turns it on hides the preview with it. |
| Nine of the 24 habits change no score in the sample: TF-04, CN-05, DV-04, SP-04, SP-05, FI-03, FI-04, CP-05, CP-04 (N22) | `src/flagship/coaches.js` | They are the app's own adjustments by name. The sample's two agents are simple and do not follow them; the live ones will. "Tighter Leash" and "Let Winners Run" promise something the sample does not show. |
| A plan for a stock under about $9 gets out inside a Bust (N23) | `src/flagship/plan.js` | Whole cents are too coarse there. None of the sample's 40 stocks is that cheap. To settle before the live game: a lowest price, or no such stock. |
| A week whose last day alone is short cannot be told (N23) | `checkStep`, `closeStep` in `src/flagship/sample/facts.js` | One number for all days of a week. Thanksgiving week 2027 is the first that needs two. |
| The cup knows teams by their names | `src/flagship/cup.js` | Two teams of one name would get one seed twice. The server build gives teams ids. |
| At the opening bell itself, with a real gap in the price, the sample's facts date a plan's change, an end and a line of the log by the half hour | `src/flagship/sample/facts.js` | The sample has no such gap. A live game brings its own facts. |
| The sample's store does not catch an unknown style, an unknown stock to study, or an answer that is nobody's | `src/flagship/sample/sampleGame.js` | No screen can say them. The server build checks what it is sent. |
| The sample's prices are not whole cents (N14) | `src/flagship/sample/market.js` | With whole cents the usual week no longer ends 709 to 612, which the approved mockup fixes. They are compared as shown, so it cannot be seen. |
| A load of the game that failed cannot be tried again without opening League anew (S16) | `src/screens/LeagueScreen.jsx` | The app's other lazy screens behave the same. |
| The browser's back button leaves the week | | As on every screen of the app. Nothing of the sample is saved. |
| React warns once about `rowGap` and `gap` when a chart opens | `src/components/Research/StockChart.jsx:1507` | The app's own chart, used as it is. |
| A live game must always bring the rival's name and, while a signing is open, somebody to let go | `src/flagship/sample/facts.js` is the model | Everything else may be missing: 22 kinds of gaps, a rival with three stocks among them, are each played through a week in `model/live.test.js` and opened on three screens in `missing.jsdom.test.jsx`, which also holds what no screen may say then. |
| A signing the store turns down is not told | `src/components/Flagship/weekMoves.js`, where the card signs | The screens offer a signing only when it can be had, and the sample's store then always takes it. A server can say no; the live build has to read the answer. |
| On a phone of 320 by 568 points a tapped card is out of sight while its stock's sheet is open | `src/components/Flagship/WeekFrame.jsx` | Only 8 px are left between the tabs and the sheet. The sheet names the stock itself and its button can be reached. On 360 by 640, 375 by 667 and everything larger that was looked at, the card stands right above its sheet. |
| The app's theme guards (`GUARDED_FILES`) do not list the game's files | `src/components/Flagship/flagship.guard.test.js` | The game has a guard of its own that reads every file of it, so the app's lists stay as they are. |

## 9. State after the mends

| Check | Result |
|---|---|
| The game's own tests | 1,134 in 22 files pass, on the code as it is here |
| Lint: both rule sets on the game's files, and `npm run lint:gate` over the whole app | clean |
| `vite build` | passes. The game is a file of its own, 327 kB (111 kB packed), loaded only when somebody opens it; the app's main file holds the six lines that ask for it and no word of the game |
| The whole week in a real browser, in real time | on a phone (390 wide) and on a desktop (1504 wide): 709 to 612, no error, no failed step, played once more on the finished code |
| Every text on ten screen sizes, 2,254 screens on each | run once more on the finished code: nothing is cut off. Two things are so on purpose: "Constellation Energy" ends in dots on a phone 360 wide, and the number on the Huddle's button stands over its edge |
| Main | `ea2b6b53` is inside the branch. Since then main has only the file of connections (#1274, `9b6754ca`), which touches nothing of the game: the two go together without a conflict |
| The app's full suite | GitHub ran it on `a758f27e5` together with main `9b6754ca`: 77,190 tests in 2,236 files pass and none fails (231 are skipped, none of them the game's). After that commit only tests of the sample week and this page changed. On `72a924667` one test had failed: `AgentForm.s1.jsdom.test.jsx` keeps a list of every file that draws an agent, and the game's file was missing from it. It is on the list since `834919a9d`. |
