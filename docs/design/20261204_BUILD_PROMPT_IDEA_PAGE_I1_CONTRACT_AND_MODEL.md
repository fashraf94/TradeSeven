# Build prompt — the idea's page, slice I1: the contract and the model

**From:** the Film Room chat (Fable), 4 Dec 2026 · **For:** a fresh local Claude Code session (Opus), fresh worktree from `main` · **Branch:** `claude/idea-page-i1-contract-model`
**Attachments:** none. The spec is embedded in full at the end of this prompt.
**Commit, on the branch:**
- this prompt, verbatim, as `docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I1_CONTRACT_AND_MODEL.md`;
- the embedded spec, verbatim, as `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md`.

## What this is

The Ideas portfolio is getting one page for one open idea. Three chats build it: the Practice Field builds a view of the idea, this arc draws it, and the Command Center mounts it in the hub.

This slice is the ground the other two stand on. It holds no screen. It delivers:

1. **the page's pure model:** a checker for the view, a reader that survives a bad or unknown part, and the chart's geometry;
2. **twelve sample views,** as JSON files. The Practice Field's own tests will have to reproduce them byte for byte;
3. **the tests for both.**

Nothing in the app imports any of it yet. The app must not change.

## Rules

1. `git fetch origin`. Fresh worktree from `origin/main`. Open by reporting the branch, the HEAD and that the tree is clean.
2. Read `docs/BUILD_RULES.md` first. It is binding.
3. **Read the embedded spec in full before anything else.** Where this prompt and the spec disagree, the spec wins, and you report the disagreement.
4. **No screen in this slice.** No JSX, no component, no route, no nav entry, no flag, no change to `package.json`.
5. **No production access of any kind.** Read no credential. Run no script under `scripts/` except the one you write here, and that one reads no credential and touches no network.
6. **No model call and no EODHD call.**
7. **Every sample is invented** (spec RP-20): made-up companies and made-up symbols, words written for the sample, an invented agent name. No real book's holdings, no uid, no document id, and no line a desk or a player wrote. A comparison may name a real sector fund.
8. **No utility-looking words** in a test name, a string or a comment (spec RP-16).
9. Push, open a **draft** PR with a Hold line, report and stop. Do not watch, poll or fix CI.

## The preamble: check these before writing

This part is read-only. **If any anchor below is not as stated, STOP and report. If all hold, go on without waiting.**

| # | Anchor, as read at `01825bcc3` |
|---|---|
| A1 | `api/_utils/practiceField/bookView.js` exports `dayLabel`, `pctText`, `signedAmount`, `moneyText` and `amountText`. Their forms are "27 Nov", "+0.34%" with the book's own minus sign, and `dir` as −1, 0 or 1. |
| A2 | `api/_utils/practiceField/bookViewCopy.js` exports the book's fixed lines, among them `FAILED_CHECK`, `BUYS_NEXT_WINDOW`, `SELLS_NEXT_WINDOW`, `BOOK_WAITING_REASON`, `SLOT_NAMES`, `SOURCE_CHIPS`, `COMPARISON_NAMES`, `NAME_SENTENCES`, `GROUP_LINES`, `SELLING_WORDS` and `EXIT_NOT_CARRIED`. |
| A3 | `deskNamesOf` and `deskOwnWords` are exported from `bookView.js`. `deskNamesOf` gives the form a desk's name takes. |
| A4 | In `bookView.js`, a group's `state` is `open`, `entering`, `holding` or `selling`, and `nameView` gives each name a `state`, a `text` and, when held, a `distance` with a `gauge`. |
| A5 | No folder `src/components/IdeaPage/` exists. |
| A6 | `.gitattributes` holds narrow `text eol=lf` rules for byte-identity fixtures, and no repo-wide rule. |

**Also find, and report:**

- **F1.** Every guard, census or baseline test that scans `src/components/` or `scripts/` as a whole, and would need a row for the new files. Add only the rows a failing guard forces, and list each one.
- **F2.** Where the app's own list of stock symbols lives, so a test can prove the samples' symbols are not real ones there.
- **F3.** The exact `state` values `nameView` can return, and the fields a held name carries. The spec leaves `names[]` "as the book's view sends them today". Take the list from the code and record it.

## What to build

### 1. The model: `src/components/IdeaPage/ideaPageModel.js`

Pure and Node-clean: no React, no browser API, no import from `api/`, from `src/components/CommandCenter/` or from `src/screens/filmRoomV2/`. The Practice Field's server tests will import it to check their own view, so its test file's import is the dependency guard of BUILD_RULES §4 and must say so in a comment.

**It exports:**

| Export | What it does |
|---|---|
| `IDEA_VIEW_VERSION` | The number 1 |
| `checkIdeaView(view)` | Returns `{ ok, problems }`. Each problem is `{ path, rule }`: the field's path, and which rule of the list below it broke. It never throws |
| `readIdeaView(view)` | Returns the page's model. See "The reader" below |
| `CHART_BOX` | The chart's fixed `viewBox` size and its paddings, as numbers |
| `chartGeometry(chart)` | Positions in `viewBox` units. See "The geometry" below |
| `pinGeometry(pins, chart)` | Each pin's position on the idea's line |
| `openingPin(pins)` | The index of the pin selected on opening: the one with the greatest `to`, and the later in the list on a tie. −1 for none |
| `nightOf(pin, nights)`, `lastNight(nights)`, `repeatsLastNight(pin, nights)` | The night a pin points to, the newest night, and whether they are the same night |

**The checker's rules.** One rule for each row of the spec's Appendix A. At least these:

| Rule | It holds when |
|---|---|
| C-1 | `version` is 1 |
| C-2 | `state` is one of the four |
| C-3 | `slot` is one of the book's slot keys, and `place` is a whole number of 1 or more |
| C-4 | `slotLabel`, `deskName`, `kind`, `subject` and `namesText` are non-empty strings. `thesis.text` is a non-empty string. `thesis.byline` and `thesis.date` are a string or `null` |
| C-5 | Each later thesis part is absent, or `{ label, text }` with both non-empty |
| C-6 | `soFar` is absent for `entering` and `bought_today`. Otherwise it is the figures form or the waiting form, never both. Every `dir` is −1, 0 or 1 |
| C-7 | `shakesLive` is true or false. `held` is `null` while `shakesLive` is false, or the state is `entering` or `bought_today`. Otherwise it is `{ text, form }` |
| C-8 | `chart` is `null` for `entering` and `bought_today`. Otherwise: `points` is non-empty; each `i` is a whole number from 0 to `sessions`, strictly rising; **a point with `final` false has `idea` and `context` both `null`, and a point with `final` true has both as finite numbers**; `sessions` is a whole number above 0; the key and the labels are strings; `line`, when present, has a label and a finite `at` |
| C-9 | `pins` is a list, never `null`, of at most five, in rising order of `from`. Each has a known `kind`, `from` no greater than `to`, both within the chart's indexes, and a non-empty `fact`. There is no `shake` pin while `shakesLive` is false |
| C-10 | `pinsLegend` has an entry for every kind present in `pins` |
| C-11 | `noPins` is sent when, and only when, `shakesLive` is true and `pins` is empty |
| C-12 | `nights` rises by `i`. A `call` night has the book's call object. A `failed` or `unchecked` night has `text` and no call |
| C-13 | A pin's `night`, when present, is an index that exists in `nights` |
| C-14 | Each name has a symbol, a state from F3 and a text. A `gauge`, when present, is from 0 to 1 |
| C-15 | `foot.day` and `foot.of` are whole numbers, `foot.progress` is from 0 to 1, and `foot.text` is a string |

Where Appendix A is silent and the code answers, follow the code and list it in the report under "Read from the code, not from the spec". Where neither answers, choose the stricter reading and raise a question.

**The reader** (spec RP-9 and RP-10):

- **A field it doesn't know is ignored.** It is not a problem.
- **A part with a problem is dropped,** and the rest is read. The parts are: the head, the first mark, the second mark, the chart with its pins, the names, the nights, the thesis, each later thesis part on its own, and the foot.
- **A view whose `version` or `state` fails is not readable at all.** The reader returns `{ readable: false, problems }`.
- **While `shakesLive` is false** the second mark is absent, every `shake` pin is absent, and `noPins` is absent, whatever the view sent.
- **The reader makes no string and no figure.** Every text in its output is a string taken from the view unchanged.

**The geometry** (spec RP-3 and RP-7):

- **x** maps a session index from 0 to `chart.sessions` across the box, between its side paddings. The space after the last point is left empty.
- **y** maps one range for both lines. The range covers every non-null value of both lines, zero, and `line.at` when present, with a little headroom. A flat range is widened so nothing divides by zero.
- **A line is cut into runs.** No run reaches, leaves or crosses a point that isn't final.
- **A point that isn't final** is returned apart, on the zero level, to be drawn hollow.
- **A pin** sits at the middle of `from` and `to` on x. Its y is the idea's value at the last final point at or before `to`, or the zero level when there is none.
- **Nothing it returns is ever NaN or infinite,** for any view the checker passes.

### 2. The sample views

- **The files:** `src/components/IdeaPage/__fixtures__/ideaView.NN.short-name.json`, numbered 01 to 12 as the spec's §7.
- **One canonical form,** so the Practice Field can reproduce them: `JSON.stringify(view, null, 2)` plus one line feed, with keys in the order of Appendix A, encoded as UTF-8 with LF line ends.
- **A narrow `.gitattributes` rule** keeps them LF on every platform, as A6's precedent does.
- **A builder writes them:** `scripts/idea-page/build-sample-views.mjs`, with `--check` (compare, exit 1 on any difference) and `--write`. Any other argument prints the usage line and stops. It reads no credential and no network.
- **Lines the book has today come from the book's own code.** The builder calls the exported formatters and constants of A1 to A3 for them. Where a line's maker is not exported, write the line in exactly the form the code would give, and list each such line in the report under "Form copied, not called".
- **New lines use the wording of the spec's §5,** with dates and figures in the book's forms.
- **Each sample is small and readable.** A chart of 8 to 20 points is enough. Sample 10 needs enough sessions for seven shakes.
- **Runtime files never import the builder,** and the builder is the only file that may import from `api/`.

### 3. The tests

`src/components/IdeaPage/ideaPageModel.test.js`, in the Node environment, and `scripts/idea-page/build-sample-views.test.js`.

1. **Every sample passes the checker,** except sample 12, which fails in exactly the part it was made to break.
2. **Every rule C-1 to C-15 can fail.** For each, a row plants the defect in a sample and expects that rule's name at that path.
3. **The reader:** sample 12 loses its one bad part and keeps the rest; an unknown field changes nothing; a bad `version` is not readable.
4. **`shakesLive` false** removes the second mark, shake pins and `noPins`, even from a view that wrongly sends them. A sale's pin stays (sample 4).
5. **The geometry:** no run touches a point that isn't final (samples 5 and 8); the range holds zero and the line; index 0 and index `sessions` sit on the two paddings; a flat chart gives finite numbers; a pin with no final point before it sits on the zero level.
6. **`openingPin`** on samples 1, 3 and 10, and on an empty list.
7. **The reader makes no string:** every string in its output for every sample is found in that sample's file.
8. **The files are canonical:** each one equals the builder's output byte for byte, holds no carriage return, and ends with one line feed.
9. **The samples are invented:** no symbol in any sample is in the app's own symbol list (F2), and no string looks like a uid or a document id.
10. **The boundaries:** the model imports nothing from `api/`, React, the hub's folder or the Film Room's.

**Mutation check.** A row that cannot fail under the defect it names is not a guard. Plant each defect, see the row fail by vitest's exit code, and record the battery.

## The review

This slice will pass the BUILD_RULES §2 threshold on file count. Run the multi-lens adversarial review it requires, with each finding handed to a refuter, an explicit `vite build`, and the record written to `docs/audits/20261204_BUILD_IDEA_PAGE_I1_REVIEW.md`. Use at least these lenses: the checker against Appendix A, the reader's survival rules, the geometry's numbers, and test integrity.

## Allowed paths

- `src/components/IdeaPage/ideaPageModel.js` and its test;
- `src/components/IdeaPage/__fixtures__/`;
- `scripts/idea-page/`;
- `.gitattributes`, for the narrow rule only;
- the two documents named at the top, and the two reports below;
- a row in a guard or baseline that F1 shows is forced, and nothing else in that file.

**If the work seems to need any other file, STOP and report.**

## The report

Write `docs/audits/20261204_BUILD_IDEA_PAGE_I1.md`, and offer a byte-identical copy outside the tree (BUILD_RULES §3). The founder doesn't read code.

1. **In plain terms,** half a page: what now exists, and what the Practice Field and slice I2 can do with it.
2. **A verdict table:** each deliverable, done or not, with its proof.
3. **The preamble's anchors** A1 to A6 and findings F1 to F3, each with `file:line`.
4. **Read from the code, not from the spec.**
5. **Form copied, not called:** every sample line the builder could not make by calling the book's code. The Practice Field checks these first.
6. **Questions for the Film Room chat,** numbered IQ-1 onward, each with your recommendation. Include any place where Appendix A could be read two ways.
7. **The twelve samples,** one line each: its file, and what it proves.
8. **The tests and the mutation battery.**
9. **Found outside the task.**
10. **Files on the branch.**

**The PR.** Draft. Its description opens with this line: "Hold: the founder merges after the Film Room chat has read the report." It cites changes by `file:line`, and confirms no fenced file was edited or called.

Print the branch, the HEAD, the PR's number and the report's path. **Stop.**

---

# The embedded spec, verbatim

Commit everything below this line, unchanged, as `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md`.

---

# The idea's page, running state — build spec V1.1

**Date:** 4 Dec 2026 · **From:** the Film Room chat · **Replaces:** V1 of 3 Dec.
**Status:** the contract in Appendix A was accepted by the Practice Field chat on 4 Dec, with six corrections. All six are folded in here. Slice I1 can start.
**Read against:** `main` at `01825bcc3`.
**Design of record:** `docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html` (on draft PR #1154), the frames named "Running".
**Rulings behind it:** FR-2, FR-5, FR-6 and F-1 to F-4 (the founder, 27 Nov to 2 Dec); the Practice Field's replies of 28 Nov, 2 Dec, 3 Dec and 4 Dec; the Command Center's reply of 3 Dec.
**Repo destination:** `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md`, committed by slice I1. No docs-only PR.

## What changed from V1

| # | Change | From |
|---|---|---|
| 1 | The page has four states. "Waiting on data" is a condition of the figures, and an idea can be selling and waiting at once. | Practice Field, correction 1 |
| 2 | A chart point that isn't final carries no values. | Correction 2 |
| 3 | In version 1 the dashed line is the idea's own comparison. | Correction 3 |
| 4 | `pins` is a list from the first day. `shakesLive` says whether shakes are measured yet. | Correction 4 |
| 5 | The page asks for an idea by `slot` and `place`. | Correction 5 |
| 6 | The view chooses which pins to send, at most five. | Correction 6 |
| 7 | The sample files are written by slice I1, and every one is invented. | Their answer to point 5 |
| 8 | Dates, figures and `dir` follow the book's own forms: "27 Nov", "+0.34%", and −1, 0 or 1. | This chat, from reading `bookView.js` |
| 9 | The gap to SPY is not drawn in version 1. | This chat. The founder may overrule |
| 10 | The four questions of V1 §9 are recorded as adopted. | §9 |

## 1. In plain terms

- **What it is.** One page for one open idea in the Ideas portfolio. It shows what the desk said in advance, how the idea has moved against its comparison, how close each name is to its line, and what the desk said each night.
- **Why now.** The founder finds today's position panel unclear about an idea's thesis and its risk. This page replaces that panel for a medium- or long-term idea.
- **Three chats build it.**
  - The Practice Field builds one view of one idea.
  - This build draws that view.
  - The Command Center mounts the page in the hub.
- **How they stay in step.** Appendix A lists every field and every line of words the page reads. Both sides test against the same sample files, so neither waits on the other.
- **The page computes nothing and words nothing.** Every figure and every sentence arrives finished from the view. The page only places them.

## 2. What this build is, and is not

| In this build | Not in this build |
|---|---|
| The page's running state, as one component | The review, which is the same page once the idea has ended |
| Its pure model, and sample views to test against | The Film Room section and its tabs |
| A harness page for review, outside the app's routes | Mounting it in the hub: the Command Center's build |
| | The idea's view itself: the Practice Field's build |
| | News on a pin, the question's answer, and tracked plans |
| | Any short-term row: those keep today's panel |
| | Any write, any model call, any new store |

## 3. The rulings

| # | Ruling | Why |
|---|---|---|
| RP-1 | **One component, one input.** The page takes the idea's view as one object and draws it. It fetches nothing. | The hub allows no effect, timer, listener or observer inside what it mounts. |
| RP-2 | **The page computes no figure, composes no sentence and chooses nothing to show.** Every number a player reads, and every line of words, is a finished string in the view. | The hub composes no words around a server value, and one source means the hub and the Film Room can never disagree. |
| RP-3 | **The only numbers the page handles are for placing things:** a chart point's height, a gauge's fill, a progress fraction and an index. None is ever shown as text. | Geometry has to happen where the drawing is. |
| RP-4 | **The book's words and forms win.** Where the book's view already has words for something, the page uses them unchanged. Dates and figures arrive in the book's own forms. The design's wording is used only for lines the view doesn't have yet. | The founder's ruling D-1 applied to wording. §5 lists both groups. |
| RP-5 | **A figure is coloured by its own sign,** from its `dir`, in the book's gain and loss colours. Nothing else on the page is green or red. | The colour rule of round 11. |
| RP-6 | **A figure from a close that isn't final is never drawn.** A chart point that isn't final arrives with no values, and the first mark arrives with the view's reason in place of its figures. | The book's own rule today. The contract makes it impossible to break by forgetting a check. |
| RP-7 | **The chart is an SVG with a fixed `viewBox`, sized by CSS.** It never measures its own width. | The hub's guard. |
| RP-8 | **The view chooses the pins.** It merges shakes by sessions and sends at most five pins: every sale and delisting first, then the newest shakes. The page draws what it is sent. | A pin can't be merged by pixels without measuring, and a sale must never be hidden behind newer shakes. |
| RP-9 | **Until shakes are measured, the page claims nothing about them.** While `shakesLive` is false there is no second mark, no shake pin and no "nothing has shaken it" line. A sale at a line and a delisting are pins from the first day. | An idea must not read as "never shaken" when nothing has measured it. |
| RP-10 | **A field the page doesn't know is ignored.** A field it knows, in a form it doesn't expect, drops that one part and nothing else. | The Practice Field is still reworking how an idea begins, and asked for this. |
| RP-11 | **The thesis block shows what was written, as written.** Its later parts are drawn only when present. No mark sits beside any of them. | F-3, and the Practice Field's P3. |
| RP-12 | **The door to the review is not drawn in this build.** The line "Its review opens in the Film Room when it ends" waits for the Film Room section. | The hub draws no door to a place that doesn't exist (CC-4). |
| RP-13 | **The page lives in its own folder, `src/components/IdeaPage/`.** It imports nothing from the hub's folder or the Film Room's. It uses the book's tokens and parts from `src/components/PracticeField/`, as the hub's own sheets do. | The hub's import guard, and the Command Center's CC-6. |
| RP-14 | **No new switch.** Nothing in the app renders the page until the Command Center's build mounts it inside the portfolio hub's own switch. | With that switch off, the build must stay byte-identical. |
| RP-15 | **Every pin is a button** of at least 44 by 44 px, reachable by keyboard, with its fact as its name. The chart has a text form: the view's own sentences. | The game page's rule. |
| RP-16 | **Words in test names and comments stay plain.** No string that looks like a utility class. | Tailwind reads test files, and that breaks the hub's switch-off check. |
| RP-17 | **In version 1 the chart's dashed line is the idea's own comparison,** the one its result is measured against. | Only the comparison is stored at every close. The chart and "So far" then cannot disagree. |
| RP-18 | **An idea is asked for by `slot` and `place`.** `place` is a small whole number, fixed for the idea's life, and always 1 in version 1. No id leaves the view. | A slot will soon hold more than one idea. |
| RP-19 | **The gap to SPY is not drawn in version 1.** The first mark holds two figures. | The design draws two. A third figure beside a comparison that is usually a sector fund adds a number without a job. |
| RP-20 | **Every sample view is invented:** made-up companies, and words written for the sample. No real book's holdings, no id, and no line a desk or a player wrote. A comparison may name a real sector fund. | The Practice Field's condition. The files are committed and shared. |

## 4. The page, top to bottom

The order is the design's. Each part names the field it draws (Appendix A).

1. **The head.** The kind and the subject, then the desk's name. From `kind`, `subject` and `deskName`.
2. **The two marks.**
   - **First: "So far",** with two figures under it, each with its own label. From `soFar`. When the last close isn't final, the view's reason takes the figures' place (RP-6).
   - **Second: how it is held,** for example "Not shaken yet" or "Held through 2 shakes". From `held`. Not drawn while `shakesLive` is false (RP-9).
3. **The chart** (RP-7). From `chart`.
   - Two lines from entry to the last final close: the idea, solid, and its comparison, dashed (RP-17).
   - A key row naming both lines, with each line's figure.
   - Empty space from today to the review date.
   - Three date labels: the entry, today, and the review date.
   - A point that isn't final is drawn hollow on the baseline, and no line runs to it or from it.
   - For an idea with one name, its line as a faint dotted level, labelled.
4. **The pins,** on the idea's line. From `pins` (RP-8).
   - Three kinds, told apart by shape: a shake, a name sold at its line, and a name removed by a delisting.
   - A one-line legend under the chart, from `pinsLegend`.
   - On opening, the pin with the latest session is selected.
5. **The name tiles,** directly under the chart. From `names`.
   - Each holds the symbol, a short gauge and the view's sentence for that name.
   - The tile's state is the view's.
6. **The pin panel.** For the selected pin: its fact, its tag, and that night's entry from `nights`.
   - A night is one of three visible kinds: the desk's call with its reason, quoted; the book's line for a check that failed, not quoted; or the line for a night with no call.
7. **"Last night".** The newest entry of `nights`, under the chart. Not repeated when the selected pin is last night's.
8. **The thesis, as written** (RP-11). From `thesis`.
   - Its text, quoted, with who wrote it and when.
   - Then, when present and in this order: the observation, the question, the "Wrong if", the next decision if it works and if it doesn't, and the risk limit.
9. **The foot.** Session progress as a bar, and the view's line beside it. From `foot`.

**The page's four states,** each from the view's `state`:

| State | What the page shows |
|---|---|
| **Entering** | The head, the thesis, and the names with the view's "buys at the next window" line. No marks, no chart. |
| **Bought today** | As entering, with each name's entry. No chart until the first close after buying. |
| **Holding** | Everything above. |
| **Selling** | Everything above, with the view's line saying it sells at the next window. |

## 5. Whose words

**Used as the book's view has them today** (RP-4). The page changes none of these:

| Thing | The view's words today |
|---|---|
| A name's distance | "5.8% away", and its "near" state under 1% |
| A name bought today, waiting, sold or delisted | The view's sentence for each |
| A call | "Hold" or "Exit", the desk's reason, its desk and its date |
| An exit that wasn't carried out | The view's line beside the call |
| A check that failed | "{desk} could not complete today's check; nothing changed." |
| Entering, and sessions left | The view's lines |
| The comparison | The view's plain name: a fund's symbol, "holding the same stocks", or "its fixed basket" |
| A date | "27 Nov" |
| A percent, and an amount | "+0.34%" and "+$22.55" |

**New lines, in the design's wording.** The Practice Field's copy module holds these, and may send a change:

| Line | Wording |
|---|---|
| The first mark's label | "So far" |
| Its two labels | "Gain or loss" and "Against {comparison}" |
| The second mark | "Not shaken yet" · "Held through 1 shake" · "Held through {n} shakes" |
| The legend | "Shook it" · "Sold at its line" · "Removed by a delisting" |
| A shake's fact | "5 to 6 Nov · fell 5.1% · XLF rose 0.4%" |
| A shake's tag | "Fell alone" · "Fell with {name}" |
| More pins than five | "{n} more shakes" |
| No pins, with shakes measured | "Nothing has shaken it yet." |
| The pin panel's label for a call | "Said that night" |
| A night with no call | "No call that night" |
| The newest night's label | "Last night" |
| The thesis block's heading | "The thesis, as written" |
| The later parts' labels | "What it saw" · "The question" · "Wrong if" · "If it works" · "If it doesn't" · "Risk limit" |
| The chart's last label | "Review date · {date}" |
| The dotted level's label | "Its line" |

**Numbers in words are written as digits,** to pass the app's copy sweep.

## 6. The slices

| # | Slice | Holds | Waits on |
|---|---|---|---|
| I1 | **The contract and the model** | This spec, committed. The twelve sample views as JSON files. The page's pure model: it checks a view against Appendix A, applies RP-9 and RP-10, finds the pin selected on opening, and turns chart points into `viewBox` positions. Its tests. | Nothing |
| I2 | **The page** | `IdeaPage.jsx` and its parts. A harness page that renders each sample view at 390, 320 and 1280 wide. Tests for every state, for the keyboard, and for the guards in §8. Screenshots in the build report. | I1 |
| — | **The idea's view** (the Practice Field's build) | An endpoint that returns Appendix A for one of the caller's own ideas. Its tests reproduce I1's twelve files byte for byte. | Nothing |
| — | **The mount** (the Command Center's build) | The page in place of the position panel for a medium or long idea, inside the hub's switch. | I2, and the view |

- **I1 and the Practice Field's view can run side by side.** The sample files are the shared ground.
- **I2 is reviewed by Astra** before the Command Center mounts it.
- **Model: Opus** for I1 and I2.

## 7. The sample views

One JSON file for each, written by I1 (RP-20). They are the tests' input on both sides.

| # | Sample | What it proves |
|---|---|---|
| 1 | Holding, one name, shaken once, a call each night | The full page |
| 2 | Holding, three names, shakes measured, none yet | "Nothing has shaken it yet." |
| 3 | Holding, four names, one near its line, one sold at its line | The name tiles' states, and a second kind of pin |
| 4 | Holding, `shakesLive` false, with one name sold at its line | RP-9: no second mark and no shake claim, and the sale's pin still drawn |
| 5 | Holding, last close not final | RP-6: the reason in place of the figures, and a hollow point with no values |
| 6 | Entering | No marks and no chart |
| 7 | Bought today | Entries, and no chart |
| 8 | Selling, and waiting on data at once | Correction 1: a state and a condition together |
| 9 | Holding, with every later thesis part present | The thesis block in full |
| 10 | Holding, with seven shakes and one sale: five pins sent | The sale kept, the four newest shakes, and "3 more shakes" |
| 11 | Holding, with a failed check and a night with no call | The pin panel's three visible kinds |
| 12 | Holding, with an unknown field and one malformed part | RP-10: the rest of the page still draws |

## 8. What I2 must prove

1. **Every sample view renders** at 390, 320 and 1280 wide with no horizontal scroll.
2. **No string on the page is made by the page.** A test collects every text node and finds each one in the sample view, or in a short fixed list of labels for assistive technology.
3. **No figure is drawn from a close that isn't final** (samples 5 and 8).
4. **Nothing about shakes is drawn while `shakesLive` is false** (sample 4), and the empty form is drawn when shakes are measured and there are none (sample 2).
5. **The guards hold,** by a scan of every file in `src/components/IdeaPage/`:
   - no effect, timer, listener or observer;
   - no fetch and no Firestore import;
   - no import from `src/components/CommandCenter/` or `src/screens/filmRoomV2/`;
   - colours only from the book's tokens.
6. **The chart's first screen:** at 320 wide the chart ends above the fold in sample 1.
7. **Every pin is a button** of 44 by 44 px, in keyboard order, and the selected pin's panel is announced.
8. **Green and red appear only on figures** (RP-5).
9. **The app is unchanged.** No route, nav entry or screen renders the page, and the production bundle's entry chunk is byte-identical.

## 9. The founder's four questions, as adopted

V1 asked four questions. On 4 Dec the founder sent the contract to the Practice Field chat and asked for the next step, so each recommendation is taken as adopted. Any of them can be overruled before slice I2.

| # | Question | Adopted |
|---|---|---|
| Q-1 | Start slice I1 before the Practice Field's view exists? | **Yes.** The Practice Field agrees: I1 can start. |
| Q-2 | Percent or dollars on the first mark? | **Percent, with the dollars small beside it.** In the view, `text` is the percent and `sub` the dollars. |
| Q-3 | Leave the door to the review out until the Film Room section exists? | **Yes** (RP-12). |
| Q-4 | No new design round for the small states? | **Yes.** They are ruled in §4. |

## Appendix A — the idea's view, version 1

**Accepted by the Practice Field chat on 4 Dec, with its six corrections folded in.**

**The shape.** One object for one of the caller's own ideas, asked for by `slot` and `place` (RP-18). Text fields are finished strings in the book's own forms. `dir` is −1, 0 or 1, for colour only.

| Field | Form |
|---|---|
| `version` | The number 1 |
| `state` | `entering`, `bought_today`, `holding` or `selling` |
| `slot`, `place` | The slot's key, and a small whole number: always 1 in version 1 |
| `slotLabel`, `desk`, `deskName` | As the book's view sends them today |
| `kind`, `subject` | Text. The view decides both. For an idea drafted before desks wrote them: "Stock · {company}" for one name, and its names for several |
| `namesText` | Text, as today |
| `source` | The book's source chip, as today |
| `thesis.text`, `.byline`, `.date` | Text, as today |
| `thesis.observation`, `.question`, `.wrongIf`, `.ifItWorks`, `.ifItDoesnt`, `.riskLimit` | Each `{ label, text }`. Absent until a desk writes them |
| `soFar` | `{ label, gainOrLoss: { label, text, sub, dir }, against: { label, text, sub, dir } }`, or `{ label, waiting }` with `waiting` the view's reason. `text` is the percent and `sub` the dollars |
| `shakesLive` | True or false |
| `held` | `{ text, form }`, with `form` one of `none` or `shaken`. `null` while `shakesLive` is false |
| `chart` | `null` before the first close after buying. Otherwise the fields below |
| `chart.points[]` | `{ i, idea, context, final }`: the session's index from entry; two numbers, as percent from the starting amount; and whether the close is final. **When `final` is false, `idea` and `context` are `null`** |
| `chart.sessions` | The idea's length in sessions, a number |
| `chart.key` | `{ idea: { label, text, dir }, context: { label, text, dir } }`. `context.label` is the comparison's plain name (RP-17) |
| `chart.labels` | `{ entry, today, review }`, text |
| `chart.line` | For a one-name idea: `{ label, at }`, with `at` as percent from the starting amount. Otherwise absent |
| `pins` | A list from the first day, never `null`, oldest first, of at most five. The view chooses them (RP-8) |
| `pins[]` | `{ kind, from, to, fact, tag, night }`: `kind` is `shake`, `sold_at_line` or `delisted`; `from` and `to` are session indexes; `tag` is text or absent; `night` is an index into `nights`. No `shake` pin while `shakesLive` is false |
| `pinsLegend` | A list of `{ kind, text }` |
| `morePins` | Text, or absent |
| `noPins` | Text. Sent only when `shakesLive` is true and `pins` is empty |
| `nights[]` | `{ i, label, kind, call, text }`: `kind` is `call`, `failed` or `unchecked`; `call` is the book's call object, present when `kind` is `call`; `text` is the view's line for the other two kinds |
| `nightLabels` | `{ call, last }`: the two labels of §5 |
| `names[]` | As the book's view sends them today, with `gauge` |
| `foot` | `{ day, of, progress, text }`, as today |

**Settled with the Practice Field on 4 Dec:**

1. **The later parts' labels** are the view's to send. "Wrong if" stands, as FR-6 says.
2. **The sample files** are written by slice I1. The Practice Field's view tests must then reproduce the same twelve files byte for byte.
3. **The view handles** the endpoint, for the caller's own idea only; the new lines of §5 in its copy module; and the shake rule, when its measurement is done. Until then `shakesLive` is false.
