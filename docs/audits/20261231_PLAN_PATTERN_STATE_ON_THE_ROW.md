# Build record: a followed plan's row says what the archetype's pattern is doing, behind a switch that is off

**Date:** Thursday, December 31, 2026, 8:19 PM CT. **Branch:** `claude/plan-pattern-state-row`, a draft pull request on Hold, cut from `a4d9a3e49e0f82791b62fd847a4b7b1d63c036a0` (the frozen head of pull request 1278, which holds Part 2). Main was `bebe97ef26a3ea5d8d5605a5e433585088bf73b0` when this was written, and pull request 1278 was not merged, so nothing was merged in from main. **The code is frozen at** `ba03fb7f19b09e5d83c7c7329332d8949a542cf9`; the commit after it adds this record and nothing else. **Cost:** $0. No model call, no paid command, no live database, no request to the live app.

"The page" is the plan thread's build page of December 31, 2026, 2:57 PM CT. "The rulings" are the ten of its answer of 3:24 PM CT. "The answer" is the plan thread's page of 5:01 PM CT that orders Part 1 built with a deadline. Every line cited below was read at the frozen commit in this session (VERIFIED), unless it says otherwise.

| Asked | Result |
|---|---|
| Part 1, behind a switch that is off | **Built.** `PLAN_PATTERN_STATE_ENABLED = false` (`src/config/planPatternStateFlags.js:27`). It was not turned on |
| Switch off | No pattern read begins, no timer is set, the tab's answer is byte for byte the answer without it, and the screens draw nothing new. Tests hold each (section 2) |
| The reads go with a deadline | One deadline for the set, `PLAN_PATTERN_DEADLINE_MS = 1500`, counted from the moment the reads begin. The tab can never fail because of the piece (section 2) |
| The read counts | 3 for a Trend Follower or Contrarian, 4 to 12 for a Diversifier, 1 with no pattern or no archetype. Five followed plans: 15, 60 or 5. Held by tests (section 3) |
| The lines | A1 to A7, letter for letter. No other player-facing line was added (section 4) |
| Guard, pin and list files | Four lists gained lines, in five files, all listed in section 5. Two guards that no page names were in the way of the screen's gate; neither was changed, the gate was moved instead |
| Files that must not move | Not one byte under `archetypeRead`, `archetypeSentence`, `setupScan` or `scripts/experiments`. `directionPlans/row.js`, `sharedResearch/modelTurn.js` and `researchUniverse.boundary.test.js` are untouched. Against main, the pull request also shows Part 2's 19 files until pull request 1278 is merged, the scan guard's one allowed line among them. Those are 1278's. This change touches four of them again: `planUpdates/answer.js`, `planUpdates/reader.js`, `planUpdatesImportGuard.test.js` and `api/forge/shared-research.js` |
| The review | Four readers and three refuters, once: 19 findings, none graded major (8 small, 11 notes); 18 CONFIRMED, 1 REFUTED. One round of mends. Then two fresh readers and a fourth refuter read the mends: no fault in a mend, nothing taken back, 7 more findings, all CONFIRMED. One of the 7 is graded small and stands as written limit 12: four comments say more than the code does (sections 6 and 7) |
| Planted faults | 54 on a copy of the frozen code, 54 caught: the answer's five, the page's four, 16 for the mends, 29 from the mutation reader's list (section 8) |
| Pictures | 24, at 1440 px and 390 px, made with made-up plans in a test build with the switch on (section 9) |
| Lint gate, build, full suite | Lint gate exit 0 and client build exit 0, on Linux. The full suite once on Linux after the last code edit: exit 0, 2,204 test files passed and 16 skipped of 2,220; nothing failed (section 11) |
| Not run | The rules suite on the emulator, a preview, the pictures again after the mends, the cheaper read (section 11) |

## 1. What was asked, in one paragraph

Each followed plan's short row says what the pattern of the player's archetype of today is doing on the plan's stock: found, waiting, nothing yet, not judged, or that there is no read for the stock. The answer comes from the archetype's read as it is stored, for the read's own night. The answer page adds how the reads go: they begin as early as they can, they share one deadline, a late row is drawn without the piece, and the tab never fails because of it.

## 2. What Part 1 does

**The switch.** One new flag file with one export, off (`src/config/planPatternStateFlags.js:27`), pinned by its own test and registered with the flag pin guard. Two places read it, and each takes only a literal `true` as on:

- The server's gate, `planPatternStateOn` (`api/_utils/directionPlans/rowPatterns.js:28`). The route asks it once and hands the tab's read a pattern rule only while it is on (`api/forge/shared-research.js:1838`).
- The screen's gate, in the hub's plans hook, where the hub takes the tab's answer (`src/hooks/useHubPlans.js:81` to `:86`, used once at `:357`). Off, a row that was sent a piece all the same loses it there, before anything of the hub holds the answer. An answer with no piece is handed on as the very object it is.

**Switch off, nothing happens.** Without a rule, `readPlansTab` calls the tab's read directly and sets nothing up around it (`api/_utils/directionPlans/tab.js:196` to `:198`). Tests hold: not one read more, no timer set, and the answer the same byte for byte (`api/_utils/directionPlans/tab.test.js`, the row "no rule handed (the switch off)"; `api/forge/shared-research.planPattern.route.test.js`, "the switch off: not one read more").

**The reads begin as early as they can.** With a rule, the tab chains the pattern reads onto its plans query: they begin the moment that query has answered, for every plan of the player's that is followed, in the tab's own order, five at most (`tab.js:232` to `:243`). An ended plan gets none. The tab goes on with its own reads meanwhile and awaits the pieces last (`tab.js:315`).

**One deadline for the set.** `beginRowPatterns` begins every read at once and answers with the pieces that are back when the deadline passes (`rowPatterns.js:46`, the timer at `:69`). The constant is its own, `PLAN_PATTERN_DEADLINE_MS = 1500` (`rowPatterns.js:25`); the offers' constant is not used. When every read is back earlier, it answers at once and clears the timer.

**At the deadline each row stands on its own.** A row whose read answered in time gets `pattern` (`tab.js:316`, `:322`). A row whose read was late, threw, or answered nothing is the row it is today: no field, nothing in its place. The server writes one log line that says how many were late and how many could not be read (`rowPatterns.js:61`).

**A late read is left alone, and its answer is thrown away.** The tab holds a copy of what was there at the deadline, and a read that lands later changes nothing (`rowPatterns.js:54` to `:64`). The read through the panel's door writes nothing: it makes two queries (`agents`, `ideaPlans`) and gets by id (`setupScanState`, `setupScanRows`), with no write, transaction, counter or cache. I checked that by reading the door's code, a test holds it for every kind of answer (`api/_utils/planUpdates/reader.test.js`, "it writes nothing"), and two readers confirmed it on their own.

**The tab can never fail because of the piece.** `beginRowPatterns` never rejects for anything its one caller hands it (written limit 13): a rule that throws as it is called, a read that rejects, and a read that never answers all end as a row without the piece. Should the tab fail on its own account, it fails with the store's own error as it always did, and its pattern reads are closed at that moment: none begins after, the timer is cleared, and no log line is written, because no row is sent (`tab.js:202` to `:208`, `rowPatterns.js:48`, `:67`). That holds while the reads are still out. A tab that fails after they have closed has already written its line (written limit 12).

**No cache, and the door is as it was.** The read goes through the update panel's door, `readScanOf`, by the player's archetype of today, never by the archetype the plan keeps (`api/_utils/planUpdates/reader.js:168` to `:170`). The door reads the player's agent once for each plan. That is left so and counted (section 3).

**The piece.** `rowPatternOf` makes it from the door's answer (`api/_utils/planUpdates/panel.js:325`): `{ archetype, answer, night, nightWords, why }`. `answer` is one of `found`, `waiting`, `nothing_yet`, `not_judged`, with the read's own night; or it is null and `why` says which of three: `no_archetype`, `no_pattern`, `no_read`. A stock that is not on the scan's list lands on `no_read`, never on `nothing_yet`.

**The invited players' view** passes the piece's five names on, so a pilot player is sent it (`api/_utils/invitedPlayers/playerView.js:187`).

**The client** keeps the piece on a followed row only, field by field, and drops anything it does not know (`src/services/directionPlansService.js:178`, `:193`). It reads no switch.

**The screen.** The hub's model makes the row's one line and the Overview's lead (`src/components/CommandCenter/hub/monitorModel.js:116`, `:135`). The line is drawn under the row's cells, on a grid row of its own, on Monitoring's list rows (`src/components/CommandCenter/sections/FollowedRows.jsx:76`, `:120`) and on both Overviews' short rows (`src/components/CommandCenter/sections/FollowedShort.jsx:69`). Lines A4 and A7 stand under the pilot Overview's heading alone (`src/components/CommandCenter/sections/PilotSections.jsx:64`). A player whose agent has no archetype gets nothing drawn, no row piece and no lead. A plan that has ended draws no line, by its row's word or by its open panel's.

## 3. The read counts, and how long the tab can wait

Counted by tests that stand in for the store and note every read (`api/_utils/planUpdates/reader.test.js:802` to `:863`). "In a row" is the longest chain of reads where each waited for the one before it.

| The player's archetype of today | Reads for one followed plan | In a row |
|---|---|---|
| Trend Follower, or Contrarian | 3 (the agent, the scan's last night, the stock's row) | 3 |
| Diversifier, no other followed plan | 4 (the player's plans are read beside the stock's row) | 3 |
| Diversifier, 1, 2 or 4 other followed stocks | 6, 8 or 12 (two more for each other stock) | 5 |
| An archetype with no pattern, or no archetype | 1 (the agent) | 1 |
| A scan with no finished night | 2 (the agent, the scan's state) | 2 |

**A player with five followed plans,** all asked together as the tab asks them:

| | The tab's own reads | The pattern's reads | Together |
|---|---|---|---|
| Before, and with the switch off | 8 | 0 | 8 |
| Trend Follower or Contrarian | 8 | 15, three in a row; the agent is read five times | 23 |
| Diversifier | 8 | 60, five in a row | 68 |
| No pattern, or no archetype | 8 | 5 | 13 |

The pattern's numbers are held by rows. The tab's own 8 (for a player whose five rows are stored and who has no run in flight) was counted once in a throwaway copy and is held by no row; what a row does hold is that the tab's own reads are the same reads with and without the rule. At the route, for three plans of a Trend Follower, the bill with the switch on is the bill with it off and nine reads more.

**How long the tab can wait.** With the switch on the tab answers, at the latest, 1,500 ms after its plans query answered, or when its own reads are done if that is later. So the piece adds at most 1.5 seconds, and only when a read is late. Rows hold both ends: a tab whose own reads take 1.4 seconds waits 0.1 second more, and a tab whose own reads take longer than the deadline is not held a moment longer.

**How often the Plans tab's read runs** (the read at `src/hooks/useHubPlans.js:357`): when the tab mounts and when its owner changes; on "Try again"; when the app comes back to the front with no run in flight, unless the tab was read within the last two seconds (`useHubPlans.js:89`); after the notice is accepted or refused; once a start is answered; when a plan of a run finishes and when a run ends; after Follow and after Stop. Nothing runs while the app is hidden.

## 4. The lines, and where each lives

Copied letter for letter from the page's section 10. The words live in the screen's own copy file; `api/_utils/archetypeRead/lines.js` did not move.

| Line | Words | Where |
|---|---|---|
| A1 | `{Archetype}'s pattern, {day}: Found` | `src/components/CommandCenter/hub/monitorCopy.js:49` |
| A2 | `{Archetype}'s pattern, {day}: Waiting` | `monitorCopy.js:50` |
| A3 | `{Archetype}'s pattern, {day}: Nothing yet` | `monitorCopy.js:51` |
| A4 | Your agent's archetype has no pattern to show here yet. | Not written again: read from today's approved line, `src/components/CommandCenter/hub/hubCopy.js:981`, which is untouched |
| A5 | `{Archetype}'s pattern: No read for this stock` | `monitorCopy.js:54` |
| A6 | `{Archetype}'s pattern, {day}: Not judged` | `monitorCopy.js:52` |
| A7 | After each market day, your archetype looks for its pattern on the stock of each plan you follow. | `monitorCopy.js:55` |

The archetype's name goes through `possessiveOf`, and the hub takes the name through `hub/archetypeLines.js`, its one door for an archetype's words. `{day}` is the read's own night in the server's words ("Mon Jan 11"). The heading "Nothing has been bought" and today's lead are as they were. The longest line with today's names has 49 characters.

## 5. Guard, pin and list files: every line changed

Names were added and counts raised. Nothing was removed and nothing loosened.

**`api/_utils/planUpdates/planUpdatesImportGuard.test.js`** (the update panel's own guard; ruling 1 and the answer's section 5 allow it):

- `planUpdatesImportGuard.test.js:244` the row's title says "its six functions" where it said five.
- `planUpdatesImportGuard.test.js:254` to `planUpdatesImportGuard.test.js:256` two comment lines added, and the pinned import line now ends `startDayOf, atFollowOf, readRowPattern }`.
- `planUpdatesImportGuard.test.js:262` added: the route names `readRowPattern` twice, its import and the tab's read.

**`src/config/flagPinGuard.test.js`** (the pin the other switches have, which the page asks for):

- `flagPinGuard.test.js:80` to `flagPinGuard.test.js:81` the new flag file joins `FLAG_SOURCE_MODULES`, with a comment line.
- `flagPinGuard.test.js:572` to `flagPinGuard.test.js:573` `PLAN_PATTERN_STATE_ENABLED` joins `DARK_BY_DESIGN`, with its note, which cites this record.

**`api/_utils/invitedPlayers/playerView.js`** with its test (the list of what a pilot player is sent):

- `playerView.js:185` to `:187` two comment lines and `pattern: { archetype, answer, night, nightWords, why }` in `TAB_ROW`.
- `playerView.test.js:171` to `:172` two comment lines; `:175` the pinned names gained `pattern{archetype,answer,night,nightWords,why}`; `:233` to `:234` the sample row gained the piece.
- **A judgment call to flag.** No page names this list. A pilot player cannot be sent the piece without it, and the page asks for the piece on the pilot's screens, so I took the list as part of what was asked. If that is wrong, these lines come out and the pilot's rows show no piece.

**`src/components/CommandCenter/hub/monitorCopy.test.js`** (the approved words of the monitoring copy):

- `monitorCopy.test.js:29` `pattern` joins the names taken from the copy.
- `monitorCopy.test.js:32` to `monitorCopy.test.js:40` three comment lines and six approved rows: A1, A2, A3, A5, A6, A7.
- From `monitorCopy.test.js:327` three rows under "what the words lean on": A4 is the plan page's own line and is not written twice; the longest line is 49 characters; and every line puts the name through the possessive rule (the last one added in the review's round of mends).

**Two guards that were NOT changed.** The screen's gate first stood in the hub's model. The hub's guard lists every module the hub may reach (`src/components/CommandCenter/commandCenterHub.mount.guard.test.js`), the switch's file is not on it, and no page names that list. The gate then went into the tab's client, whose own row says "this client reads no switch" (`src/services/directionPlansService.plain.test.js:50`), and no page names that row either. So the gate stands in the hub's plans hook, which already reads the onboarding guide's switch, and both guards are as they were. The client is byte for byte the reviewed file.

## 6. The review

The change is 28 files (2,378 lines added, 30 removed), so the build rules' review was run, once. Four readers, each on its own copy of the reviewed commit `393bd875291f1af2142e8052506a37e4294edc22` (a `git archive`, without `scripts/experiments`): the server against the letter (A), the screen and the words (B), an adversarial reader (C), and a mutation reader (D). Then three refuters, each on a copy of its own, told to refute. Every reader was given the three pages word for word, and was told never to call the `advisor` tool.

| Finding | Grade | What | Refuter | Outcome |
|---|---|---|---|---|
| PA-1, PC-1 | NOTE, MINOR | A tab that failed on its own account still began or kept its pattern reads, its timer outlived the request, and the log line said rows were sent without a piece when none was sent | CONFIRMED, small | Mended, with rows (section 7) |
| PA-2 | NOTE | A followed plan that names no stock gets no piece, not line A5 | REFUTED as a fault: such a plan cannot be stored | Left |
| PA-3, PC-4 | NOTE | A night more than five months back is written with its year, which makes the line longer than 49 characters; an impossible date draws nothing | CONFIRMED | Written limit 7 |
| PB-1 | MINOR | A comment named the wrong word | CONFIRMED | Mended |
| PB-2 | NOTE | No row read the line's place in the row's grid | CONFIRMED (planted wrong cells stayed green) | Mended with PD-2 |
| PB-3 | NOTE | The lead is worked out from the rows' pieces alone | CONFIRMED, no sentence broken | Written limit 5. Its last part, an ended row that holds a piece, is PC-2 |
| PB-4 | NOTE | The pin guard cited this record before it existed | CONFIRMED | This record |
| PC-2 | MINOR | A row read before its plan ended kept its pattern line beside "Ended". Reached by an ordinary Stop, or when the plan ended elsewhere and its row is opened | CONFIRMED, small | Mended, with rows |
| PC-3 | NOTE | A plan that is no object left a rejection unhandled. Not reachable through the tab | CONFIRMED | Mended, one row |
| PD-1 | MINOR | The switch-off screen row compared this build with itself, so a changed value on a row without a line would pass | CONFIRMED | Mended: main's own values are typed out |
| PD-2 | MINOR | 17 planted faults in the line's place, the row's gap, the arrow's span and the line's look stayed green | CONFIRMED; the refuter grades the look values as notes | Mended: rows read each from the page |
| PD-3 | MINOR | Nothing held that a stored plan of another kind gets no read and takes none of the five | CONFIRMED | Mended, one row |
| PD-4 | MINOR | Nothing held that only the plan's own stock is read | CONFIRMED; the refuter grades it a note: no plan the tab holds can carry research to the read | Mended, rows at the read and at the tab |
| PD-5 | MINOR | No row tried a name that ends in "s" | CONFIRMED | Mended, one row |
| PD-6 | NOTE | The rule that makes the piece had no rows of its own | CONFIRMED | Mended for two of its three faults; the third is written limit 8 |
| PD-7 | NOTE | Two catches rested on rows over the source's text alone | CONFIRMED | Mended for "awaited last"; the other is written limit 9 |
| PD-8 | NOTE | 10 planted faults change nothing a row could see, or are caught by files outside the reader's list | CONFIRMED | Left |

Counted from the hand-backs by a script: 19 findings by their readers' own grades, 8 MINOR and 11 NOTE, no MAJOR. The refuters confirmed 18 and refuted 1. PA-1 and PC-1 are one fault found twice.

The mutation reader planted 145 faults in its copy: 105 turned a row red, 40 did not. Of the 40, 27 were real gaps in the tests (findings PD-1 to PD-5), and 13 change nothing, cannot be reached, or are caught elsewhere (PD-6, PD-8). Every fault the page and the answer themselves ask for turned a row red.

The readers also confirmed, by running unless it says otherwise: the switch-off answer is the same byte for byte; the reads begin at the plans query and are awaited last; the deadline's constant and the one log line; that the door's read writes nothing; that lines A1 to A7 stand letter for letter and A4 is read from `hubCopy.js:981`; where the piece is drawn and where it is not; and that the files of section 5 of the page are untouched (by reading the diff).

## 7. The one round of mends, and reading them again

One round, in one commit. In product code:

1. **The screen's gate stands in the hub's plans hook** (section 5 says why).
2. **A tab that fails closes its pattern reads** (PA-1, PC-1). One refuter thought a written limit safer than new deadline code no reader had read. It named four conditions for a sound mend; the mend meets each and a row holds each, and fresh readers then read it.
3. **A plan that has ended draws no pattern line** and is not counted for the lead (PC-2).
4. **A plan that is no object** has its id read before the read begins (PC-3).
5. **The comment** (PB-1).

In tests: rows for every gap the mutation reader found (PD-1 to PD-7, PB-2), and rows for each mend.

**Reading the mends again.** Two fresh readers, who had seen nothing of the build, read the mend commit on copies of their own: one the server's mends (E), one the screen's, the gate's move among them (F). Then a fourth refuter, on a copy of its own. Neither reader found a fault in a mend, and nothing was taken back. They handed back seven findings, all graded NOTE. The refuter confirmed all seven and graded one of them MINOR.

| Finding | Grade | What | Refuter | Outcome |
|---|---|---|---|---|
| PE-1 | NOTE | The log line is still written for a tab that fails after its pattern reads have closed. Before the mend it was written for every failing tab; the mend narrowed that. Four comments, two in the code and two in tests, say no such line is written | CONFIRMED, graded MINOR for the comments alone. No sentence of the pages forbids the line, and no player sees it | Written limit 12. Not mended: the one round was used |
| PE-2 | NOTE | New with the mend: the deadline code rejects a `gone` that is no signal | CONFIRMED. The tab would not fail: it answers without pieces | Written limit 13 |
| PE-3 | NOTE | One new row stays green with the mend taken out | CONFIRMED: it records PE-1's limit, and other faults do turn it red | Left |
| PF-1 | NOTE | New with the gate's move: the gate is one entry, and the pin counts the tab's read in the hook alone | CONFIRMED. No second entry exists today; both walked every way a row reaches the hub | Written limit 14 |
| PF-2 | NOTE | Through the hook the hub reaches the switch's file, which is not on the hub guard's list | CONFIRMED, nothing loosened | Written limit 15 |
| PF-3 | NOTE | New with the mend: the lead's rule does not hand the open panel on | CONFIRMED, not reachable | Written limit 16 |
| PF-4 | NOTE | The record the pin guard cites must exist | CONFIRMED. The guard's note is true of the code, clause by clause | This record |

The two fresh readers planted 30 faults of their own on the mends, 21 on the server and 9 on the screen. Every one turned a row red.

**Counted over both passes by a script:** 26 findings; by their readers' own grades 8 MINOR and 18 NOTE, no MAJOR; 25 CONFIRMED and 1 REFUTED. The refuters graded three differently from their readers: PA-1 up to MINOR, PD-4 down to NOTE, PE-1 up to MINOR.

**How the readers kept to their limits.** I read all ten transcripts with a script, the scripts they wrote included. None called the `advisor` tool, none used the network or a connector, none wrote a file with its tools outside its own copy and scratch folder, none ran a command that walks a folder tree, and none opened a closed folder or `scripts/experiments` (the copies do not hold that folder). One thing was not as briefed: reader F ran three read-only git commands against this worktree (`diff --name-only`, `rev-parse`, `hash-object`), to check its copy against the commit. It named them in its hand-back, and they change nothing. A first version of that script also named a list file beside its copy, inside the scratchpad; no such file is there now.

## 8. Planted faults

54 faults, each planted alone on a copy of the frozen code (a `git archive` of it) by a script that makes the one edit, runs the rows that should hold it, and edits the file back. **54 of 54 turned a row red,** and every file went back byte for byte. None was planted in this worktree for that run. An earlier run of 51 of them, on the code before the gate's last move, also caught every one.

**The answer's five for the deadline:**

| Fault | Rows that went red |
|---|---|
| 1. A read that never answers | 34 |
| 2. A read that throws | 6 |
| 3. The deadline taken out | 16 |
| 4. A late read's answer used after the deadline | 3 |
| 5. The switch off and a piece still sent | 6 |

**The page's four for Part 1:**

| Fault | Rows that went red |
|---|---|
| "Nothing yet" shown for a stock with no read | 5 |
| Yesterday's night shown as tonight's | 13 |
| The plan's old archetype used | 1 |
| The piece drawn with the switch off | 12 |

**Sixteen for the mends:**

| Fault | Rows that went red |
|---|---|
| A failed tab does not close its pattern reads | 3 |
| Reads begin though the tab has already failed | 2 |
| The log line written for a tab that failed | 3 |
| The tab's failure is not heard by reads in flight | 3 |
| A failed tab throws another error than the store's own | 3 |
| Monitoring's row does not hand its open panel to the line's rule | 2 |
| The short row does not hand its open panel to the line's rule | 4 |
| The lead counts a plan whose open panel says it ended | 2 |
| An ended plan keeps its line | 5 |
| The lead counts ended plans | 1 |
| The screen's gate is on for anything but `false` | 1 |
| The tab's answer is taken without the gate | 12 |
| The gate is read once, when the file loads | 12 |
| The gate drops the piece of the first row alone | 12 |
| A plan that is no object is read for its id | 1 |
| A row to choose keeps a piece | 1 |

**Twenty-nine from the mutation reader's list,** each of which passed at the reviewed commit or was caught by a row over the source's text alone:

| Fault | Rows that went red |
|---|---|
| A stored plan of another kind is read (T02) | 1 |
| The rule is handed the plan with its research (T07) | 1 |
| Research reaches the read (D02) | 3 |
| The pieces awaited before the tab's other reads (T13) | 2 |
| A plain "'s" on an answer's line, and on the no-read line (Y07, Y08) | 1 each |
| A failed answer read as a piece; an unknown state said as "no read" (P05, P07) | 1 and 2 |
| 21 faults in the line's place, the row's gap, the arrow's span and the look of the line and the lead (X01 to X34) | 2 to 12 each |

**Of the mutation reader's 40 that were not caught, what was not planted again (12):** the pair of T07 and D02 together, since each half is now caught alone; seven that change nothing a row could see, because a second lock or a later check refuses the same input (R04 to R07, C04, M03, M05); three that the reader found caught by test files outside its list (T11, T12, X11); and one that cannot be reached, written limit 8 (P09).

## 9. The pictures

24 pictures and one file that says what was read of each line, in the founder's Downloads folder, under `PLAN_PATTERN_STATE_ROW_STOP_REPORT_DEC31_2026\pictures\`. Made with made-up plans, in a test build with the switch on, at 1440 px and at 390 px:

- Monitoring's list for a pilot player: every answer; an archetype with no pattern; one row open; and the list as it is today, with no piece sent. Monitoring's list over a book: every answer.
- The pilot's Overview: every answer with line A7; a Contrarian; an archetype with no pattern with line A4; no archetype; two reads late; and the Overview as it is today.
- The Overview over a book: every answer, and neither lead.

They were taken at the reviewed commit. The mends changed no value that is drawn: in the three files that draw the piece they changed only what is handed to the model's two rules, and a comment. They were not taken again.

## 10. Written limits

1. **The cheaper read** (the read's pure half, asked for all followed plans in one step) is for after the freeze, as ruling 6 says. It was not started.
2. **A Diversifier with five followed plans costs 60 reads** each time the tab is read with the switch on, five in a row. The deadline bounds the wait, not the reads.
3. **The door reads the player's agent once for each plan.** Left so, as the answer says, and counted.
4. **The row and an open panel can name different nights** for a moment: the row says the night of the tab's read, the panel the night of its own.
5. **Lines A4 and A7 are worked out from the pieces that arrived.** With every read late there is no lead for that read of the tab. With no followed plan there is no A4. The tab's answer says nothing of the archetype except on a piece.
6. **The line's ink is the hub's quiet ink** (`ink3`), at 12.5 px. The founder reads it on the screen before the switch is turned on.
7. **A night more than five months back is written with its year,** which makes the line longer than 49 characters. It needs the scan to finish no night for that long. An impossible date draws nothing.
8. **One lock in the rule that makes the piece has no row:** a stock with an answer and a night that is no day. The scan's view gives every computed stock its night.
9. **That the route hands the day on to the read is held by a row over the route's text,** not by behaviour. The day only matters for limit 7's year.
10. **The pictures are drawn in Segoe UI,** the test machine's font, not the app's own.
11. **One thing was not as the page asks, twice.** The page says scripts go to a file and are run by path. Once I changed my own scratch runner with a script typed inline, and once I counted this record's bytes with a one-line script typed inline. Neither touched a file of the repo.
12. **The log line can be written for a tab that then fails** (finding PE-1). When the reads have closed, at the deadline or with every read back and one of them thrown, the line is written; if the tab's own reads fail after that, the line said rows were sent and none was. Four comments say no such line is written, without that condition: two in the code (`rowPatterns.js:15`, `tab.js:200`) and two in tests (`api/_utils/directionPlans/tab.test.js:687`, `api/forge/shared-research.planPattern.route.test.js:249`). The refuter grades the comments small and the behaviour a note: no sentence of the pages forbids the line, it goes to the server's log alone, and before the mend it was written for every failing tab. The comments came with the mend and were found after the one round, so they stand as they are. Putting them right is four comment lines, for the plan thread to order.
13. **The deadline code refuses a `gone` that is neither a signal nor nothing** (finding PE-2): it rejects, though its own comment says it never does. Its one caller hands a signal or null, and the tab would catch the rejection and send its rows without pieces.
14. **The screen's gate is one entry** (finding PF-1). Every row reaches the hub through the hook's one read, and the pin holds that read and its gate. A second read in the hook would turn the pin red, and a new module under the hub would turn the hub's guard red. A second reader in another file the hub already reaches would be held by no row, and would have to take the gate too.
15. **Through the hook, the hub reaches the switch's file without it standing on the hub guard's list** (finding PF-2). The guard's walk stops at the hook and does not enter it. Nothing was loosened. That is for the guard's owner to know: the list holds the onboarding guide's switch by name, and it could hold this one, but no page names that list.
16. **The lead asks the row's own word alone whether a row draws its line** (`monitorModel.js:138`, finding PF-3), while the row itself also asks its open panel. They could differ only for a row that says it has ended and still holds a piece, and the server gives a piece to followed plans alone.

## 11. Tests, checks, and what was not run

Four test files are new, and hold 160 rows as the runner counts them: the switch's pin (8), the deadline (20), the route (11), and the hub's screens with the piece (121). Nine test files that were there changed: six gained rows, and three hold the guard and list lines of section 5.

| Check | Where | Result |
|---|---|---|
| Part 1's own test files, the hub's screens, and the folders of the hooks, the services and the switches | Linux, Node 20, frozen code | 273 files, 9,083 tests passed, exit 0 |
| Lint gate | Linux, Node 20, frozen code | exit 0 |
| Client build | Linux, Node 20, frozen code | exit 0 |
| Every guard and census, and the folders touched | Linux, Node 20, frozen code | 366 files, 24,459 tests passed, 2 skipped, exit 0. The hub's own guard, red at the reviewed commit, is green |
| The 54 planted faults | Windows, a copy of the frozen code | 54 of 54 caught (section 8) |
| **The full suite, once** | Linux, Node 20, `TZ=UTC`, 8 workers, frozen code | exit 0. Test files: 2,204 passed, 16 skipped, of 2,220. Tests: 75,188 passed, 231 skipped, of 75,419. 648 seconds. Nothing failed, so nothing was run again. The runner's own lines are below the table |
| Test-merge with every open pull request | the list from GitHub, 8:19 PM CT, frozen code | Twelve are open. Nine merge cleanly and share no file with this change (1279, 1278, 1274, 1094, 1070, 980, 762, 761, 451). Three conflict (760, 427, 422), and each conflicts the same way with main alone. 760's conflict is in `src/config/flagPinGuard.test.js`, where this change adds four lines: it is one region, the same one as against main alone, and this change's lines lie outside it and are kept |

```
 Test Files  2204 passed | 16 skipped (2220)
      Tests  75188 passed | 231 skipped (75419)
exit code 0
```

**Not run:**

- The rules suite on the emulator. No rules file, store or index changed.
- A preview. A preview shares the live database, and the page allows no request to the live app.
- The pictures, again after the mends (section 9).
- The cheaper read. Not started, as the answer says.
- The mutation reader's 105 caught faults, again on the frozen code. Its 40 that were not caught are covered in section 8.

**Fenced files.** None is edited, and none of their functions is called by this change. `src/utils/marketCalendar.js` is not touched.
