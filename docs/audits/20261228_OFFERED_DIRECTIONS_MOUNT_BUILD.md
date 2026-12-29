# The offered directions on the Plans tab, 35 on offer and one held: build record

- Date: December 28, 2026
- Branch: `claude/offered-directions-mount`, cut from `origin/main` at `37c143621a9d7e0d1f248d2c736fa11c5d7b5bbc`
- The code is final at `6e9c6a169b5f7e8e0579d12b623cee56bc906cde`. This record comes after it.
- Letters followed: "Mount the offered directions on the Plans tab (35 on offer, one held)" (December 28, 2026, 8:26 PM CT) and "The offered directions' mount: first look accepted, go for Part 1" (9:11 PM CT), both from the plan thread. Where they differ, the second wins.
- Cost: $0. No model call, no vendor call, no live site, no live database, no deploy.

VERIFIED means it was checked on the final code in this session. ASSUMED means it was not, and why is said.

## 1. Verdict table

| Question | Answer |
|---|---|
| Is the build finished? | Yes, as a draft pull request on Hold. |
| Can a player see any of this today? | No. `OFFERED_DIRECTIONS_MODE` stays `'off'`, and the research form's own switch is off too. No switch moved. |
| What changes with the switch off? | Nothing. No offers are sent, an offer's id is refused, no document is read or written for them. The two rows the go names pass as they were. |
| Is `streaming-video` held on every path? | Yes. No slot offers it, no stored night shows it, and a start by its id is refused as unknown. It stays in the catalogue with its words. |
| Does every night still show three? | Yes, in a walk over every market night of 2026 and 2027 and 1,300 made-up weekdays, three ways each: three offers, three sectors, none held, none from the night before. |
| Can the offers fail or hold up the tab? | No. After 1.5 seconds, or on any failure, the tab answers as it does today with no offers. |
| Did the catalogue's version change? | No: `3cccf8117acf`. No offered text changed. |
| Did the tests pass? | Yes. The full suite ran once, on Linux, after the last code edit: exit code 0. Test Files: 2,154 passed, 16 skipped, none failed. |
| Planted bugs | 30 planted, 30 caught, on the final code (section 8). |
| Review | One fresh reader on Sonnet 5.6, read-only. No blocker. Seven findings: six fixed, one left as a known limit (section 7). |
| Does it merge? | With main: yes. With draft 1257: no conflict, but three rows go red. They go red without this branch too (section 9). |
| What happens next | The plan thread checks the branch. The founder marks ready and merges. |

## 2. What a player sees on the Plans tab

| When | What the player sees |
|---|---|
| The switch is off (today) | The box as it is now, with no offers. A request that names an offer's id gets "That is not possible right now. Reload the page." |
| The switch is on, on an ordinary night | "Or pick one" and three offers from three sectors. A tap puts the offer's words in the box and shows why it is offered. If the reason is the "unusually large move" line, its footnote stands under it in smaller type. "Find plans" starts it, and it counts as one of the day's two. |
| On a night whose rotation lands on the held entry | Three offers all the same. The slot takes the next entry of its lane, four places on. |
| When the read is slow | The tab, 1.5 seconds after the read began, with no offers. The read goes on after the answer, so the next visit has them. |
| When the read fails | The tab at its usual speed, with no offers. One line goes to the log. |

An invited player who has not accepted the notice gets no offers, and nothing is read for them.

## 3. The files changed

| File | What changed |
|---|---|
| `api/_utils/offeredDirections/model.js` | `HELD_IDS`, the one frozen list, with its reason beside it |
| `api/_utils/offeredDirections/catalogue.js` | `isHeld`, `ON_OFFER` (the 35) and `heldProblemsOf`, the held list's own check |
| `api/_utils/offeredDirections/chooser.js` | It takes from the 35. The rotation's order stays at 36 |
| `api/_utils/offeredDirections/night.js` | A stored night that holds a held entry is "not understood" |
| `api/_utils/offeredDirections/lines.js` | A comment only: a held id starts nothing |
| `api/_utils/directionPlans/offers.js` (new) | Tonight's three for the tab, under the 1.5 second cap, with the footnote on its one case |
| `api/_utils/directionPlans/run.js` | It holds no list of its own. A start asks the catalogue, behind the switch |
| `api/_utils/directionPlans/tab.js` | It is handed the offers and waits for them beside its other reads |
| `api/_utils/directionPlans/row.js`, `store.js` | Comments only |
| `api/_utils/invitedPlayers/playerView.js` | `footnote`, by name, in the invited players' answer list |
| `api/forge/shared-research.js` | The tab's read begins the offers' read after the notice check, and keeps a late one alive |
| `src/services/directionPlansService.js` | An offer's footnote is read, only beside a reason |
| `src/components/CommandCenter/sections/DirectionBox.jsx` | The footnote under the quiet line, 11.5 px against its 12.5, in the same token color |

No fenced file, database rule, index, protected-write list, schedule or switch was changed.

## 4. The catalogue as built

Version `3cccf8117acf`.

**Held (1):** `streaming-video`

**On offer (35):** `ai-data-center-chips`, `chip-making-equipment`, `business-software`, `cybersecurity-software`, `surgery-devices`, `prescription-medicines`, `health-insurance`, `banking-and-lending`, `card-payments`, `exchanges-and-brokerages`, `oil-and-gas-production`, `oil-and-gas-pipelines`, `fuel-refining`, `fast-food-and-coffee`, `home-building-and-improvement`, `online-shopping`, `cars-and-electric-vehicles`, `supermarkets-and-discount-stores`, `packaged-food-and-snacks`, `household-goods`, `defense-systems`, `railroads-and-delivery`, `electric-grid-equipment`, `factory-automation`, `industrial-gases-and-chemicals`, `fertilizer-and-crop-chemicals`, `copper-gold-and-steel`, `electric-utilities`, `data-center-electricity`, `nuclear-power`, `data-centers-and-cell-towers`, `warehouses-and-self-storage`, `apartments-and-senior-housing`, `mobile-and-home-internet`, `online-ads-and-social-media`.

**To release it, or to hold another:** change the one list in `model.js`. The tests that say which entry is held then go red and are changed with it: the held rows of `catalogue.test.js`, `chooser.test.js`, `reader.test.js`, `run.offers.test.js` and the route's own file. With nothing held, `chooser.test.js` does not load at all until its held rows are taken out.

**Of the 35, two cannot be held beside it:** `mobile-and-home-internet` and `online-ads-and-social-media`. Either would leave Communication Services with one entry on offer. A test says so.

## 5. The 1.5 second cap

| The go, section 4 | How it is built |
|---|---|
| Nothing read while the switch is off, or before the notice is accepted | The reader answers "off" before it looks at the database. The route begins the read after the notice check |
| The cap counts from the moment the read starts | The clock starts with the read, beside the tab's own reads |
| A late read is kept alive | It is handed to `waitUntil` where the runtime has it. Where there is none, nothing waits |
| No failure left unhandled | A failure is caught inside the read, early or late. A `waitUntil` that itself refuses is caught too |
| Two log lines | See below |
| The two comments | Corrected in `tab.js` and in the route |

The lines, as they stand in the log:

- `[direction-plans] the offered directions were not read within 1500 ms, so the tab has none`
- `[direction-plans] the late read of the offered directions: it ended as chosen, after 4250 ms` (or `it failed (code 14), after …`)
- A read that fails before the cap leaves one line: `[direction-plans] the offered directions were not read, so the tab has none: it failed (code 7)`

None names a player, a company or an offer's words.

## 6. Lists, guards and expected values that changed

| Where | What | Why |
|---|---|---|
| `offeredDirectionsImportGuard.test.js` | Two product files: `run.js` (`catalogue.js`, `lines.js`, `mode.js`) and `offers.js` (`lines.js`, `model.js`, `reader.js`) | The mount. The guard said this row would change |
| The same | Four test files: `offers.test.js`, `run.offers.test.js`, `shared-research.offeredDirections.route.test.js`, `shared-research.plainIdeas.route.test.js` | The mount's own tests |
| `playerView.js` and its test | `footnote` | The go, 1.2 |
| `reader.test.js`, "before the facts are in, too" | One expected value: slot two steps eight places, past the held entry, not four | Allowed by the go, section 3. The line that says why is in the row |
| `shared-research.plainIdeas.route.test.js` | It now hands its made-up offers to the tab's own list as well. Its row that used the removed list says the switch is off | Allowed by the go, section 3 |
| `rules.test.js` | Its row on the run's own list | Ruling 3 of the prompt: `run.js` stops holding a list. The list it read is gone |
| `shared-research.run.route.test.js:913` | A title only ("until the catalogue exists") | The reader's OM-4. The row at 2369 is unchanged |

The protected-write list, the rules and the indexes needed no entry.

## 7. The review

One fresh reader, Sonnet 5.6, on a `git archive` copy of `bcc5126d4`, with both letters word for word. It ran no test and changed nothing.

| Id | Grade | Finding | What became of it |
|---|---|---|---|
| OM-1 | Should | A row in `reader.test.js` would pass with the hold broken: on its night the held entry could never have won | Confirmed and fixed (`6e9c6a169`). The row now stands on a night where the held entry would lead. It goes red under bugs 1a, 1b, 1d and 1f |
| OM-2 | Nit | No row held "beside the tab's other reads", nor a `waitUntil` that refuses | Confirmed. Two rows added, and a bug planted against each |
| OM-3 | Nit | The import guard's header still said "not mounted" | Fixed |
| OM-4 | Nit | A row's title said "until the catalogue exists" | Fixed |
| OM-5 | Nit | A comment in `lines.js` said every id once offered can still be started | Fixed: not while it is held |
| OM-6 | Nit | If the tab's own reads fail while the offers are still being read, the late read reaches `waitUntil` only after the answer is out | Confirmed, not changed. The tab has already failed for its own reason, and the next visit reads the offers again. A known limit |
| OM-7 | Nit | A refused `waitUntil` put its own message in the log | Fixed: only its kind |

Its three questions:

1. The record and the counts page: this is the record. The counts page is left out (section 10).
2. Which expected values changed: section 6.
3. **A question for the plan thread.** The box keeps the picked offer while the page is open. If the night changes in that time, the new three show with none picked, while the old offer's words, reason and footnote stay. The reason names its own day, and the old id still starts, so nothing shown is false. The box already worked this way, but players could not reach it before. ASSUMED: not tried in a browser.

## 8. The planted bugs

Thirty bugs were planted on disk, one at a time, on the final code. Each was undone by editing back, and the file's hash was checked after. All thirty were caught. Numbers 1 to 7 are the go's own list; the rest are extra.

| No. | The bug | The row that caught it | Rows that went red |
|---|---|---|---|
| 1a | the held entry offered through slot one | chooser: "slot one: its sector leads on every night, and only the sector's other entries lead it" | 5 |
| 1b | the held entry offered through slot two | chooser: "slot two: its sector has the highest share on every night, and only the sector's other entries take the slot" | 4 |
| 1c | the held entry offered through the rotation | chooser: "the rotation: whichever slot lands on it takes the next entry of the lane" | 9 |
| 1d | the chooser takes from the whole catalogue again | chooser: the three rows above | 6 |
| 1e | a slot that lands on the held entry stays empty: two on that night | chooser: "a long walk … three, from three sectors, none held, none from the night before" | 7 |
| 1f | nothing is held | catalogue: "streaming-video and no other is held"; run.offers: "each of the 35 on offer finds its own words" | 7 |
| 1g | a second entry of its sector held as well | catalogue: "the other 35 are on offer … every sector still has two or more" | 8 |
| 2 | the held entry shown from a stored night | reader: "it is not understood: the held entry is not shown" | 3 |
| 3a | a start accepted with the held id | route: "a start by the held entry's id … is refused as unknown, and nothing is opened" | 3 |
| 3b | a start accepted with any id while the switch is off | route: "every id of the catalogue is refused as unknown, with words beside it too" | 4 |
| 4a | an older plan matched to an offer while the switch is off | run.offers: "no id finds words, and no older plan is matched to an offer" | 2 |
| 4b | an older plan not matched to the held entry | run.offers: "an older plan whose words are exactly one of the 36 texts is that offer, the held one too" | 1 |
| 5a | the footnote on the sector-move line | offers: "the footnote on the 'unusually large move' one alone, word for word" | 3 |
| 5b | the footnote on every reason | offers: the same row | 3 |
| 5c | the footnote missing from an invited player's answer | route: "the tab sends tonight's three …", for an invited player; playerView: "every name the view keeps, pinned" | 4 |
| 5d | the screen drops the footnote | service: "an offer is its id, its words, its reason and that reason's footnote" | 3 |
| 5e | the box never draws it | box: "a reason that comes with a footnote has it under the line once picked, and only then" | 2 |
| 6a | a slow read holds the tab past the cap | offers: "no offers at 1.5 seconds from the moment the read began, and not before" | 9 |
| 6b | a failing read fails the tab | route: "the offers cannot be read …: the tab answers all the same, with none" | 11 |
| 6c | a late failure left unhandled | offers: "a late failure is caught, and says its code and never its message" | 2 |
| 6d | the late read is not kept alive | route: "on the platform the late read is handed to waitUntil" | 6 |
| 6e | the answer waits for the late read | offers: the row of 6a | 9 |
| 6f | the late read ends with no line | offers: the row of 6a | 7 |
| 6g | a failure's own message in the log | offers: the row of 6c | 5 |
| 6h | the offers read before the notice is accepted | route: "before an invited player has accepted the notice nothing of the nights is read" | 1 |
| 6i | the nights read while the switch is off | route: "the tab sends no offers, and of the nights nothing is read and nothing written" | 16 |
| 7 | an offered start uses the words the screen sent | route: "a start by tonight's id, and by one offered on an earlier night, is given the catalogue's words" | 2 |
| 8 | the three in another order | offers: "the night's three, in the reader's order" | 3 |
| 9a | the offers read before the tab's own reads | route: "the offers are slow …" (each of the tab's own reads is asked for while the offers are awaited) | 4 |
| 9b | a refused waitUntil fails the tab | route: "the platform refuses to keep the late read: the tab answers all the same" | 2 |

Under 1f `chooser.test.js` did not load, so none of its rows are counted. Under 6b two more rows, of the plan's chart, timed out while another chat was using the machine; they are not counted.

## 9. The checks

| Check | Result |
|---|---|
| Lint gate (`npm run lint:gate`) | Exit code 0 |
| Emulator tests, once, on Linux | Exit code 0. 68 files and 1,115 rows passed |
| Every test that walks the repository or its imports, on Linux | Exit code 0. 537 files passed, 1 skipped; 20,291 rows passed, 6 skipped |
| Full suite, once, on Linux, 8 workers, after the last code edit | Exit code 0 (10:28 to 10:43 PM CT). `Test Files  2154 passed / 16 skipped (2170)`, `Tests  64522 passed / 231 skipped (64753)`. All 58 committed test files under `scripts/experiments`, the directions-3 harness's own among them, passed |
| Trial merge with `origin/main` | Main had not moved from `37c143621`, which this branch stands on. The merge gives this branch's own tree, so the suite above is the merged tree's |
| Trial merge with draft 1257 at `d5f17fe1c` | No conflict. The nearest tests of both sides on the merged tree: 156 files passed, 2 failed; 7,872 rows passed, 3 failed |

**The three red rows of the 1257 merge are not this build's.** They are "a followed plan's row is drawn by the same row" (desktop and phone, `PlanPlainLines.jsdom.test.jsx`) and "the two quotes are one" (`hub/followedIdea.test.js`). Main merged with 1257 alone, without this branch, goes red on the same three. This branch alone passes both files. They are 1257's own meeting with lines main has gained since it was cut, and that chat will see them when it takes main in. Its branch was not touched. The one product file both change is `src/services/directionPlansService.js`, in different places, and git keeps both.

On Windows, eight rows in five of the walking tests are red. They are platform reds (line ends and backslashes): the same five files pass on Linux.

**Pictures** of the box with made-up offers, at 320 and 390 px wide and on a desktop, are outside the repository and were given to the founder. The three offers came from this branch's own server code on a made-up night. Measured: nothing cut and no sideways scroll at any of the three.

Seen in the pictures and not changed: an offer's words sit slightly low in its chip, most of all at 320 px where a long one takes two lines. The chip is as it was before this build.

## 10. What was not run, and what was left out

- **The third run's counts page.** The go allows it only if a committed page or the founder gave the file's exact path. None does, so no file was opened, listed or searched, and the page is not here.
- **A real first read of a night.** Its true time on the live store is not known. The late-read log line is how it will be learned.
- **`waitUntil` on the platform itself.** The tests stand a double in its place.
- **The live site, a preview and a phone.** None was opened.
