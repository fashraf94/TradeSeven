# Build record: the Plans tab in the Command Center, session 1 of 2

**Date:** 23 Dec 2026. **Branch:** `claude/plans-tab`, cut from `main` at `88e7d8da7`. **Switch:** `SHARED_RESEARCH_FORM_MODE`, still `'off'`. **Status:** draft pull request on Hold (PR 1219). The founder merges.

**V** = I ran it or read the named line. **A** = I assume it.

## 1. Verdict

| What the go asked to be proved | Result |
|---|---|
| 1. With the switch off, nothing changes | **Held.** A whole-app build of `main` (`88e7d8da7`) and of the final code (`6c5258570`): 66 files each, all 66 the same byte for byte. With the switch off the new request is never made and nothing new is drawn (tests) |
| 2. Every row of the "who gets what" table | One test a row, on the phone and the wide layout. All pass |
| 3. Each part that cannot be drawn without a book | Never drawn for a pilot player. One test a part, seven parts and the band's split bar, on both layouts |
| 4. The five tabs, measured | Every word whole at 320, 360, 390, 768, 1024 and 1440 px, with and without the count. Section 6 |
| 5. The notice | Not ready, due and accepted are tested. Accepting sends one request, and it never starts a run |
| 6. Planted bugs | 104 planted one at a time on the final code: 104 caught, 0 not caught. The review record has the reviewers' own |
| The full suite, once, in WSL | 1,942 test files passed and none failed: 49,846 tests passed, 231 skipped (rows that need a browser or an emulator, for the most part; none is in the 26 test files this branch adds or changes). Run on commit `51fc265cd`; only this record changed after it |
| The band's two browser files (PH-116) | 9 of 9 rows pass, on the page with the switch off and on the page with it on |

**What is not here yet:** the direction box, the run, the board and the plan page are session 2. So once a pilot player accepts the note, the tab holds one line: "No plans yet. Give your agents a direction to start." There is nothing on the page yet to give a direction with. The switch must stay off until session 2 has merged.

## 2. What a player gets, with the switch on

| Player | They see |
|---|---|
| The founder (a book, on the owner list) | Today's Command Center, plus the Plans tab between Ideas and Setups, and an empty Updates place in the two sheets. It still opens on Overview |
| An invited player (no book) | The same tabbed Command Center, in an empty version of each part. It opens on Plans |
| The test account (no book, on the owner list) | Today's hub, no Plans tab |
| Anyone else | Exactly today's |

- One new request is made each time the Command Center opens, and one more on a return to the app. Nothing is asked while the app is hidden: a read that falls due then is made on the return.
- A player the server answers "not admitted" (404) is not asked again until the app is loaded again.
- An invited player sees today's hub for a moment, then one change, once both reads have answered. After that, while the app stays loaded, their Command Center opens as theirs at once.

## 3. The rulings this replaces

Ruling 5 of the go: the founder's rulings of 22 Dec 2026 (the Command Center stays, a Plans tab, the approved mockup's new-player view) replace these lines of `docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md`, **for a pilot player only**. A pilot player is one the server marks `pilot: true` and who has no book. For every other player the spec stands as written.

| Replaced, for a pilot player | It said | Now |
|---|---|---|
| Section 0 | "For a player with no book, nothing changes. They see today's hub." | A pilot player gets the tabbed hub, with every part in its empty version |
| Section 3 | "Every other case draws today's hub: not admitted, no book, a failed read, idle, loading." | No book plus the server's `pilot` marker draws the tabbed hub. A failed, idle or loading read still draws today's |
| PH-9 | "No placeholder band is ever shown to a player who may have no book." | The empty band is drawn, but only after the server says the player is a pilot. The one change a page load stays |

The spec file is not edited (records are locked). These readings of the other rulings were accepted with the go:

| Ruling | How it is kept for a pilot player |
|---|---|
| PH-38, the archetype is the book's | There is no book, so it is the archetype they equipped, with no "runs your short-term slot" line. None equipped, or one the app does not know: no archetype half at all |
| PH-41, the hub counts nothing | "Following 2 plans" and the tab's count are the server's numbers. With no number, nothing is said |
| PH-50, no "Shadow" | The same |
| PH-64 and PH-11, no reserved lines | Each empty line is a fact. The sheets' empty Updates place is the prompt's own exception |
| PH-88, CSS animation in one file | No new animation |
| PH-116, the band's two browser files | Run on the final code (section 1) |

## 4. How it is built

- **The decision** is one pure function, `hub/hubState.js`: `book`, `pilot` or `today`. A pilot player's shell still gets `layout: 'book'` plus a separate `pilot` marker, so the 43 places that ask "is this the book layout?" still ask exactly that.
- **The fork** is one line in `HubBookScope.jsx`. With the switch on, `HubPlansScope.jsx` makes the one read and hands the decision down.
- **The read** is `src/hooks/useHubPlans.js`, over a small client, `src/services/directionPlansService.js`. The last good answer, the 404s, "this player has no book" and an acceptance on its way are kept while the app is loaded, because the Command Center is taken down and put up again as a player moves about. A player who leaves in the middle of accepting comes back to the same request, never a second one. The client reads the answer field by field, so a cost, a code or an id the contract does not name cannot reach a screen. An evidence level with no counts is dropped whole.
- **The switch** is read as a plain comparison at each place it is used (36 places in 5 files), so with it off the build folds every new line away.

| New | Changed |
|---|---|
| `hub/hubState.js`, `hub/plansTabs.js`, `hub/pilotBand.js`, `HubPlansScope.jsx`, `PilotBand.jsx`, `NoticeSheet.jsx`, `sections/PlansTab.jsx`, `sections/PilotSections.jsx`, `__fixtures__/plansFixtures.js`, `src/hooks/useHubPlans.js`, `src/services/directionPlansService.js` | `HubBookScope.jsx`, `CommandCenterHub.jsx`, `BookLayout.jsx`, `BookSheets.jsx`, `BookBand.jsx` (exports only), `ShadowStage.jsx`, `hub/hubBookRead.js`, `hub/hubCopy.js` |

`hub/pilotBand.js`, `PilotBand.jsx` and the change to `ShadowStage.jsx` were not in my section 10 list. The band needed a file of its own, so that today's band is not edited line by line.

## 5. Guard additions

Exactly those of section 10, each a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `src/theme/tokens.guard.test.js`, `motion.guard.test.js` and their two baselines | The nine new hub files, each at zero |
| `commandCenterHub.mount.guard.test.js` | The new hook as a permitted module, its name, and the switch's name |
| `commandCenterHub.activity.guard.test.js` | The new hook's exact activity: two effects, two listeners for the return to the app, and no timer. Session 2 adds the polling timer the report spoke of |
| `hubCopy.guard.test.js` | Every new line pinned word for word. The two that repeat a server line are held equal to the server's |
| `portfolioHub.flagOffBundle.test.js` | Rows for this switch. To serve them, two of the file's own helpers (`bundle` and `withoutSwitch`) take one more optional argument. Without it they do what they did, so the older rows are unchanged |
| 13 existing hub test files | The third name, `SHARED_RESEARCH_FORM_MODE: 'off'`, in the stand-in for the switch's file. No expectation changes |

## 6. The five tabs, measured in the build

Headless Edge, the real hub built from this branch, made-up answers. The font is Segoe UI, which is what this PC draws for the app's own font list. I also measured in Arial and Verdana, because a phone draws another font.

| Window | Site | Tab height | Smallest gap between two words, no count | With the count |
|---|---|---|---|---|
| 320 px | phone | 46 px | 14.4 px | 14.4 px (the count is not drawn) |
| 360 px | phone | 46 px | 18.4 px | 16.4 px |
| 390 px | phone | 46 px | 21.4 px | 19.4 px |
| 768 px | phone (a tablet held upright) | 46 px | 59.2 px | 57.2 px |
| 768 px | wide, sidebar open | 44 px | 20.2 px | 16.2 px |
| 1024 px | wide, sidebar open | 44 px | 18.7 px | 14.2 px |
| 1440 px | wide, sidebar open | 44 px | 28.0 px | 28.0 px |

84 measurements: each window, both players, with and without the count, in three fonts. The tightest of all is Verdana at 320 px: 5.2 px.

- **Nothing is cut, nothing wraps, and nothing scrolls sideways** at any width, for either player, in any of the three fonts.
- **Under 360 px the count is not drawn.** The five words alone fill the row there.
- **Found by this measuring:** the count pushed the word "Plans" up by 1 px. Fixed, and measured level.

## 7. Choices I made that the go does not name

| Choice | Why | To change it |
|---|---|---|
| The read's address is `GET /api/forge/shared-research?list=plans` | The server chat has not named one | One line in `directionPlansService.js` |
| Code words for the evidence levels (`thin`, `supported`, `well`), the spans (`short`, `medium`, `longer`), the run's states and a box's states | The same | The lists at the top of the same file |
| A pilot player whose answer has no `notice` is treated as "not ready" | The note must never be skipped because a field is missing | `noticeStateOf` in `hub/plansTabs.js` |
| With no following count in the answer (before the note is accepted), the Overview says nothing about following | "You are not following any plans yet." would be a guess | `sections/PilotSections.jsx` |
| A failed acceptance with no line from the server says the server's own general line. A cut connection says "The connection dropped. This is the last update we have." | Both lines are approved already. The second was written for the tab's read, and here it is close, not exact | `NoticeSheet.jsx` |
| "No plans yet" is said only when the server's own numbers say none | Right after the note is accepted, the answer on hand holds no numbers | `plansNoneYet` in `hub/plansTabs.js` |
| Once the app has heard "no book", a later failed book read does not take the pilot page away | A failed refresh takes nothing away anywhere else in the hub either | `hub/hubState.js` |
| No pulse on the band without an archetype | The pulse runs between the two halves | `PilotBand.jsx` |
| On a phone's Plans tab the Deploy strip steps aside, unless a deployment is under way or has an answer to show | The accepted report, section 1 | `STRIP_STAYS` in `hub/plansTabs.js` |

## 8. For the server chat

The screen reads the contract as accepted, with these four things to confirm:

1. **The address** of the tab's one read (above), and that it answers 200 before the note is accepted, with `plansTab`, `pilot`, `notice` and `runs`.
2. **The code words** listed in section 7.
3. **Accepting the note** is the request that exists today: `POST /api/forge/shared-research` with `{ action: 'notice', op: 'accept', version }`. The screen counts it as accepted only when the answer holds `notice.accepted: true` and a version.
4. **`counts.following` before the note is accepted:** leave it out, or send the true number. The screen handles both.

## 9. Seen on the way, not changed

**Words for the founder.** None stops this session. Each is a line the founder approved, or may reword:

- **A new version of the note:** the card says to read it "before your first direction", also to a player who already follows plans.
- **"Following 1 plan"** (one, not several) was not in the report's list of lines. It is built as the plain singular.
- **The tab is read out as "Plans 3"** by a screen reader, with no word for what the 3 counts. Under 360 px the number is not read out at all.
- **The error line can read "… Try again. Try again":** the server's own line ends with "Try again.", and the link beside it says the same. Both are approved lines. One could be shorter.
- **A cut connection while accepting the note** says "The connection dropped. This is the last update we have." That line was approved for the tab. In the note it is close, not exact.
- **Right after the note is accepted the panel is blank** until the next answer comes: usually a moment, and up to 35 seconds on a bad connection. There is no approved line for it.

**Other:**

- **The Deploy card says "Unknown"** as the archetype's name for an agent with none equipped. That is today's card, on every layout. **V** by picture.

## 10. Never done

No request to the live site or a preview, no read or write of the live database, no deploy, no switch turned on, no model call, no search, no vendor call. Cost: $0. The pictures and measurements come from a scratch copy on this PC, where the switch was set for that copy only.
