# Build record: the groundwork for the onboarding guide

**Date:** 24 Dec 2026. **Branch:** `claude/guide-groundwork`, cut from `main` at `3498fab63`. **Switch:** `SHARED_RESEARCH_FORM_MODE`, still `'off'`. **Status:** draft pull request on Hold. The founder merges.

The go: the plan thread's page of 24 Dec 2026, 4:20 PM CT, Part 4 ("the small first pull request"). It follows `PHASE0_ONBOARDING_GUIDE_DEC24_2026.md`, whose section 5 names the ten places for the first item. The guide itself is not in here. The review record is `20261224_GUIDE_GROUNDWORK_REVIEW.md`.

**V** = I ran it or read the named line. **A** = I assume it.

## 1. Verdict

| What the go asked | Result |
|---|---|
| 1. `startedFrom`, rows 1 to 10 | **Built.** Section 2.1 |
| 2. A board row's check day, as a day | **Built.** A passed day is left out by the row's own rule. The browser compares no dates |
| 3. One short code for how a run ended | **Built.** Eleven codes, a closed list. No new words |
| 4. No automatic capital in the direction box | **Built** |
| 5. A passed check day is never printed | **Built.** Three more places than the Phase 0 report had named (section 3) |
| The touched tests and every guard, on Linux | On `aa26c4072`: exit 0. Test Files 414 passed, 6 skipped (420). Tests 15706 passed, 18 skipped (15724) |
| The full suite, once, in WSL | On `aa26c4072` (`TZ=UTC`, Node 20.20.2, 8 workers): exit 0. **Test Files 2042 passed, 16 skipped (2058).** Tests 55926 passed, 231 skipped (56157) |
| Lint gate | The whole tree on `aa26c4072`: exit 0 |
| With the tab's switch off: the same bundle, no new read, nothing stored | **Yes.** Section 5 |
| Planted bugs | 97 planted on `aa26c4072`, 97 caught, each undone by editing back |
| Fresh reviewers | Six, on Sonnet 5.6. Thirteen findings: ten fixed, three MINOR ones left with a reason. See the review record |
| Cost | $0. No model call, no search, no request to the live site, no read or write of the live database |

## 2. What is new

### 2.1 Where a direction started

A start may carry `startedFrom: { place, thought }`. The place is one of `x`, `news`, `youtube`, `reddit`, `tiktok`, `own_words` (`api/_utils/directionPlans/startedFrom.js:24`). The thought is cleaned like every typed word and cut at 160 characters. Anything else is dropped, and the run still starts.

| Where it is | Where it never is |
|---|---|
| On the run's session, beside `run` (`directionPlans/store.js:165`), and so on each of its plans' sessions | Inside `run` |
| On each finished plan's row, `planRow.startedFrom` (`directionPlans/row.js:156`) | In a prompt, a search, a log line, the event record or a cost record |
| In the answers: the run, a plan to choose, a followed plan. Named in the player's allowlist in both places (`invitedPlayers/playerView.js:127`, `:140`) | In the direction's place, or the direction in its place |
| On the plan page, one line under the plan's idea, in the approved words (`sections/PlanPage.jsx:286`) | On a plan that has none: no line |

- **No new write.** It is part of the same new session, written by the same write.
- **The same press.** A cut start that is sent again keeps its request id only when the place and the thought are the same too (`src/hooks/useHubPlans.js:375`).
- **Removal.** The player's removal deletes a session whole, so it goes with it. **V** `api/_utils/playerRemoval/model.js:25`
- **No screen sends it yet.** The guide will.

### 2.2 A board row's check day

`checkDay` on every row, `YYYY-MM-DD` or `null` (`directionPlans/row.js:240`). A followed plan's is the plan's own next check, not the day its research set. An ended plan has none.

### 2.3 How a run ended

`ending` on the run, `null` while it goes on (`directionPlans/run.js:81`, the list; `:401` and `:417`, the choice).

| Code | What it says |
|---|---|
| `all_finished`, `some_finished` | Every plan it opened is finished, or some are |
| `nothing_verified` | None is: the research of each went through, and each ended with a part that could not be verified |
| `none_finished` | None is, and that is not so of each: a part of the research failed, or a plan was given up or closed |
| `no_company` | No plan was opened: the first look ended and found no company |
| `not_researchable` | No plan was opened: the words hold nothing that can be researched |
| `first_look_failed` | No plan was opened: the first look could not be finished, or a part of it failed (the read of the words, a search) |
| `closed` | No plan was opened: the player closed it before |
| `no_plan` | No plan was opened, and none of the reasons above is known |
| `month`, `week` | It was stopped: the month ran out, or nothing moved it for a week |

**Only `no_company` and `nothing_verified` say that the research looked and nothing held up.** The guide's comforting line ("Better than a weak plan") belongs to these two alone. Each is given only when the run's own record shows that nothing failed which could have cost it a company or a part of a plan (`run.js:384`, `lookedToItsEnd`):

- the player's words were read, and the answer could be used. Without a reading, any words are researched as an idea;
- every search went through, the first look's too, and none was lost to a step that failed;
- a plan had a search of its own, which failed steps can use up;
- the last close was read, for a wrong-if on the price;
- the market calendar had a day for the next check.

A step that failed once and was run again, with its search, is not a failure. Neither are earnings dates that could not be read: the check day is then the first one all the same, and no part is left open. In every other case the code says that a part of the research failed, or that no reason is known. When in doubt the two codes are not given.

**Two small marks the go did not name.** Once stored, a step whose search failed looked just like a step that searched and found nothing. A close that could not be read left no trace after the next step. So the step now says so on its own record: `searchFailed: true` and `closeFailed: true`, each written only when that read failed (`api/forge/shared-research.js:1465`). They hold none of the player's words. They never reach an invited player: the allowlist does not name them, and a test holds that. The founder's own answers carry the whole form, as always, so the marks too. A step whose reads went through is stored exactly as before.

**For the guide:** the code speaks of the plans the run opened. Companies left out because the month ran short are beside it on the run (`leftOut`), so the guide can ask for both before it comforts.

### 2.4 The direction box

It asks the phone for no capital letter of its own (`sections/DirectionBox.jsx:29`).

### 2.5 A passed check day

- **The story.** Its first line ends after "You started following {label}." when the check day is before the Eastern day following began (`ideaPlans/words.js:39`, `ideaPlans/model.js:169`).
- **The plan page.** No check day that has passed is sent to it. Today itself is still said. What the check looks at stays.
- **What is stored does not change.** The day is taken out of a copy, in the route's answer (`directionPlans/pageCheckDay.js`). The plan's nightly checks read the stored plan, so they are not touched.

## 3. What the Phase 0 report had missed

| Found | Done |
|---|---|
| **A refused Stop hands the page the whole plan** (`plan_stale`), so a passed day came back that way | Left out there too |
| **The chart sends two marks of its own**, for the next check and for the next earnings report. For a check that waits on a report, the report's day is the check day. The page printed it in the Dates tab and on the card of what could go wrong. Two reviewers found this one | Left out of the chart's answer as well, once it has passed |
| **The event record writes the started line a second time**, with its own words builder | It asks the same function as the story, so the two always read alike. A plan with no check date at all is still refused there, as before |
| **Half a character** (a cut emoji) would make the store refuse the whole start | Such halves are removed from the thought, so this field can never stop a start |

So a passed day had six ways out to the plan page, and all six are closed: the read of a plan to choose, a followed plan's save, read, stop and refused stop, and the chart.

## 4. The words' version

`api/_utils/ideaPlans/words.js` stores a version of its lines on every plan, "so a later change of wording is known". A line now reads differently in one case, so I raised it from 1 to 2, with a comment that says what changed (`words.js:20`). No word is new.

Two golden tests hold plans saved before today: `api/forge/shared-research.planOff.golden.test.js` and `api/forge/shared-research.invitedOff.golden.test.js`. Their set-ups now say so (`wordsVersion: 1` on the plans they store by hand). The golden files themselves are not touched.

## 5. With the tab's switch off

| What | How it was checked | Result |
|---|---|---|
| **The same bundle** | `main` and `aa26c4072`, each built with Vite in the same folder on Linux, every file compared by its hash | All 66 files the app loads (63 scripts, the styles, the page, one drawing) have the same names and the same bytes. One debugging map differs, by the source text of `hubCopy.js` that it carries |
| The comparison sees a change | The same two builds with the switch turned on in the scratch copy | 119 files differ |
| **No new read, nothing stored** | `shared-research.guideGroundwork.route.test.js`, "with the form's switch off" | A start that carries `startedFrom` is answered as one that does not, and nothing is read or written for it. A finished form is answered with its day as stored, as before |

## 6. Guard additions

Each is a named addition. No check is loosened.

| Guard | Added |
|---|---|
| `api/_utils/invitedPlayers/playerView.test.js` | `startedFrom` and `ending` on the run, `startedFrom` and `checkDay` on a row, in the pinned shapes. A step's `searchFailed` and `closeFailed` are held not to be sent |
| `api/_utils/directionPlans/rules.test.js` | The run's two keys, and the two new files in the folder's list |
| `api/_utils/directionPlans/tab.test.js` | `startedFrom` in the fields the tab asks of a run |
| `api/_utils/directionPlans/row.test.js`, `api/forge/shared-research.run.route.test.js` | The new names in the exact shapes. The route's file also holds every answer's `ending` to the list, and an ended plan's `checkDay` to `null` |
| `api/_utils/ideaPlans/words.test.js` | The version, and the one-sentence line in the list of lines whose words are checked |
| `api/_utils/ideaEvents/model.test.js` | The event's started line is the story's, with a passed day and without |
| `api/_utils/planPicture/answer.route.test.js` | Four rows: the chart's answer holds no passed check day and no passed report day |
| `src/components/CommandCenter/hubCopy.guard.test.js` | The six approved lines, pinned word for word |
| `src/services/directionPlansService.test.js`, `src/hooks/useHubPlans.jsdom.test.jsx`, `src/components/CommandCenter/CommandCenterHub.plansBox.jsdom.test.jsx` | The answers recorded on 23 Dec have neither field, so they are read as `startedFrom: null, ending: null`. The box's row holds `autocapitalize="none"` |

Seven new test files stand beside the code they test: `startedFrom.test.js`, `pageCheckDay.test.js`, `runEnding.test.js`, `shared-research.guideGroundwork.route.test.js`, `directionPlansService.startedFrom.test.js`, `useHubPlans.startedFrom.jsdom.test.jsx`, `PlanPage.startedFrom.jsdom.test.jsx`.

## 7. The carries

**1. The player's copy.** `scripts/export-player-data.mjs` is not on `main`: it is in draft pull request fashraf94/TradeSeven#1239. `startedFrom` holds words the player typed, so the copy must have it. The place is `api/_utils/playerExport/model.js`, `COPY_STORES`, the `sessions` entry. Its `shape` goes through `sessionViewOf` and `PLAYER_ANSWER.session`, and neither names `startedFrom`, so it would be left out without a word. Whichever of the two merges second adds it there, with a row in `model.test.js`. **V** on the pushed branch, at `1512cfeba`.

**2. The update panel.** Draft pull request fashraf94/TradeSeven#1240 changes some of the same places. Checked at `44bdf28af`: the two conflict in five files, and whichever merges second takes `main` in first. In all five both sides are kept:

| File | What is kept |
|---|---|
| `api/_utils/directionPlans/row.js` | A comment: both texts |
| `api/_utils/directionPlans/tab.js`, `tab.test.js` | `startedFrom` in the run's fields, `lastCheck` in the plan's |
| `api/_utils/invitedPlayers/playerView.test.js` | `startedFrom`, `checkDay` and `check` in the row's pinned shape |
| `api/forge/shared-research.js` | The chart's line, which hands the clock on (`nowMs`), and then the panel's line |

**V** I tried exactly that on a test merge that is on no branch: both sides' tests and every repo-wide guard, exit 0, Test Files 479 passed, 6 skipped (485). Not the full suite: that is for whoever merges second.

**What the merge does not show:** a Stop from the panel that is refused (`plan_stale`) hands back the stored plan whole, so a passed check day comes with it. The plan page's own refused Stop leaves the day out. **V** on a scratch merge: `null` from the page's, `2026-12-18` from the panel's, on a Monday, 21 December. Whoever merges second cuts it the same way (`pagePlanOf`, `directionPlans/pageCheckDay.js`). No screen reads that answer yet. The panel's own read marks a day that has come or passed as `due`.

**3. The guide's own session.** When the guide sends a thought with a direction, the direction box must keep the thought with its draft. Otherwise "Try again" after a failed start sends the words alone, as a new start. No screen sends a thought today, so nothing is wrong yet.

The same session should also let the hook compare the thought when it asks whether a press was taken after a cut connection (`src/hooks/useHubPlans.js:93`). It compares the words only (review record, finding 13). The server cleans a thought, so the cleaned forms must be compared, or a press that was taken would not be known again.

## 8. Seen on the way, not changed

| Seen | Why it is left |
|---|---|
| **After a failure the line still says that no company was found.** A run whose search failed ends with the new, honest code, but its line is the one it always had ("No company on the list is paid in this idea's money flow.") | The line is older than this change, and the go says no new words. **For separate tasking:** it says something that was not looked at |
| **An ended plan whose check day is still ahead** shows that day on its Dates tab, though it is checked no more | The go says "passed". The board's row already leaves it out for an ended plan |
| **A story line keeps "Its next check is {day}."** after that day has passed | It was true on the day it was written, and the story is a dated record |
| Two more answers can hold a passed check day: the answers of the form's own actions, and the plain list of plans (`ideaPlans/store.js`) | No screen reads the day from either. **V** by a search of `src/` |
| **Between midnight in New York and the next morning's chart, a later report that is stored is not named** once the first has passed | A few hours, and before this change the passed one stood there. The cure belongs in the chart's own files, which measure from the chart's night by design |
| The answers still hold the list of reports found by the research (`earningsWithin15`), passed ones too | No screen reads it. **V** by a search of `src/` |

## 9. Never done

No request to the live site or a preview, no read or write of the live database, no deploy, no switch turned on, no model call, no search, no vendor call. The switch was turned on only in a scratch copy, for the build comparison's control.
