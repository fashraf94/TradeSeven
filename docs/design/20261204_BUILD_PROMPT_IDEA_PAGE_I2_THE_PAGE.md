# Build prompt — the idea's page, slice I2: the page

**From:** the Film Room chat, 4 Dec 2026 · **For:** a fresh local Claude Code session (Opus), fresh worktree from `main` · **Branch:** `claude/idea-page-i2-page`
**Attachments:** none.
**Read against:** `main` at `d51cbda7`, where slice I1 is merged (PR #1160).
**Commit, on the branch:** this prompt, verbatim, as `docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I2_THE_PAGE.md`.
**Governs, in this order:** this prompt's rulings (IC-1 to IC-12) → Amendment B → Amendment A → spec V1.1 (all in `docs/specs/`). Where they disagree, the earlier one in that list wins. Report the disagreement.

## What this is

Slice I1 built the ground: the checker, the reader, the chart's geometry and twelve sample views. This slice draws the page from them. It is one React component that takes one idea's view and draws it.

**Nothing in the app renders it yet.** The Command Center mounts it later, inside the portfolio hub's own switch. The app must not change.

## Rules

1. `git fetch origin`. Fresh worktree from `origin/main`. Open by reporting the branch, the HEAD and that the tree is clean.
2. Read `docs/BUILD_RULES.md` first. It is binding.
3. **Read spec V1.1, Amendment A and Amendment B in full,** then the I1 build report (`docs/audits/20261204_BUILD_IDEA_PAGE_I1.md`), §9 and §11 above all.
4. **Read the design of record** (below) before drawing anything.
5. **The page makes no string and no figure** (spec RP-2). Every word and number a player reads comes from the reader's `page`, with the only exceptions IC-6 lists.
6. **No route, no nav entry, no flag, no change to `package.json`, `vite.config.js`, `App.jsx` or `main.jsx`.** Nothing outside `src/components/IdeaPage/` imports the page.
7. **No production access of any kind.** No credential, no network from tests or scripts, no model and no EODHD call. The harness reads only the twelve sample files.
8. **No utility-looking words** in a test name, a string or a comment (spec RP-16). Tailwind reads every file outside `docs/`.
9. Push, open a **draft** PR with a Hold line, report and stop. Do not watch, poll or fix CI.

## The design of record

`docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html` is on the branch `origin/claude/film-room-section-phase0` (draft PR #1154), not on `main`. Read it with `git show origin/claude/film-room-section-phase0:docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html`.

- **It is a packed bundle.** The `<script type="__bundler/manifest">` block is JSON: each entry is base64, gzipped when `compressed` is true. Unpack it outside the tree, as I1's refuter 3 did.
- **The running page is `F9Run`.** Its frames are "The running page", "Running · a name already sold", "Running · not shaken yet", "Running · one name near its line", and the desktop frame "The running page".
- **Its parts:** `R8Head`, `Marks9` (with `Figures9`), `Thesis9`, `R9ChartBlock` (with `R9Chart`, `R9Key`, `R9Legend` and `R9Pin`), `Names9` (with `NameTile9` and `R9Gauge`), `LastNight`, `R9Below` (with `R9Panel`), and `RunFoot9`.
- **The phone frame** (`FP7`) measures the first screen as the device height less 59 px of bottom navigation. Its devices are 390 × 844 and 320 × 568. Its running frames check that the chart and the names end within that first screen.

**The design shows the look. The view decides the content.** Draw only what the view sends. Where the design shows something the view doesn't send, leave it out and list it in the report: for example "Lines: Held", "session 12 of 30", "market", the back link and the review door.

## The rulings for this slice

| # | Ruling |
|---|---|
| IC-1 | **The order is the design's `F9Run`.** Spec §4 says "the order is the design's", but its list puts the thesis and "Last night" in other places. That list was wrong, and the design wins. **On a phone:** the head, the selling line (IC-4), the two marks, the thesis, the chart block (key, chart, pins, legend), the names, "Last night", the pin panel, and the foot. **On a wide container:** the design's desktop frame. The head and the marks sit left with the thesis right. Below them, the chart, the names and "Last night" sit left, with the pin panel and the foot right. |
| IC-2 | **Entering and bought-today** have no marks, no chart, no pins, no nights and no foot. They draw the head, the thesis and the names, in that order (spec §4's table). |
| IC-3 | **The wide layout comes from CSS alone.** Use a container query on the page's own root, in a scoped style string like the book's `IB_CSS`. The page never measures itself (spec RP-7, and the hub's guard). Choose the breakpoint from the design's desktop frame and state it in the report. |
| IC-4 | **The selling line** (sample 8) sits directly under the head: `selling.word` and `selling.rest` as two spans, spaced by CSS. The page adds no joining text. |
| IC-5 | **The foot** is a progress bar from `foot.progress`. It may be cut into `foot.of` segments as the design does, with `foot.text` beside it. "session 12 of 30" and "Its review opens in the Film Room when it ends." are not drawn (spec RP-2, RP-12). |
| IC-6 | **The only text the page itself supplies:** labels for assistive technology; the fixed characters of the book's own parts that the page uses (for example `Quote`'s marks); and labels the book's own screen already shows, imported from `src/components/PracticeField/ideaBookCopy.js` and never retyped. The one such label needed now is "Entry" (`ideaBookCopy.js:15`, `ledgerHeads`), beside a bought-today name's entry price (Amendment B, IB-7). The §8.2 test's fixed list is exactly these, each imported where it can be. |
| IC-7 | **Each pin is an HTML button over the chart.** The chart keeps its `viewBox` proportions (width 100%, height from `aspect-ratio`), so a pin's left and top in percent are its `viewBox` x ÷ width and y ÷ height from `pinGeometry`. Nothing is measured. The visible mark keeps the design's size and shapes (`R9Pin`, one shape per kind). The button's hit area is at least 44 × 44 px. Its accessible name is the pin's `fact`, and it carries `aria-pressed` when selected. Tab order is the order of `page.pins`. |
| IC-8 | **The SVG is decorative** (`aria-hidden`). The chart's text form is the view's own sentences (spec RP-15): the key's two lines, the chart's three date labels, the line's label, and each pin's fact, in a visually hidden list. The pin panel is a polite live region, so a new selection is announced. |
| IC-9 | **Selection.** On opening, the selected pin is `openingPin(page.pins)`. Selection is the page's only state (`useState`). "Last night" is left out while `repeatsLastNight` is true for the selected pin. With no pins, the panel's place holds `noPins` when sent, and nothing otherwise. `morePins` sits in the panel, as the design's `R9Panel` has it. |
| IC-10 | **Colour.** Every colour comes from the book's tokens (`IB` in `ideaBookStyle.js`, through `cssVar`; BUILD_RULES §10). In the SVG, strokes and fills are set through `style`, never through presentation attributes, because a `var()` there is unreliable (BUILD_RULES §10, H8). Green and red appear only on a figure with a `dir`, through the book's `signColor` (spec RP-5). The chart's lines are ink tones. |
| IC-11 | **Not drawn:** `desk` (the engine's key, I1 report §9 item 2), `slot`, `place`, `slotLabel`, `namesText` and `source`. The head draws `kind`, `subject` and `deskName`, as spec §4 says. A name tile draws the symbol, the gauge and its sentence (`text`, or `distance.text` for a held name), plus the entry for a bought-today name (IC-6). A held name with no distance shows its symbol alone (IA-1). |
| IC-12 | **Carried from slice I1:** a run of one final point is drawn as a dot (IB-25). The x scale is the model's: `i` from 0, the entry session's own close, to `sessions`, and not the design's `of − 1` (I1 report §9 item 3). A view the reader can't read draws nothing: the component returns `null`, and the mount decides what to show. |

**Recorded here, from the I1 build report's §11** (ruled by the Film Room chat on 4 Dec, after Amendment B):

- **Q-B1:** a cross-check is skipped when the other side's field is itself malformed, so one bad field drops only its own part. RP-10 wins over the bare letter of IB-17, IB-18 and IB-20. As built.
- **Q-B2:** the Practice Field's shake-rule PR makes one sample's comparison move large enough that the ratio and the point difference print differently, and adds the row that fails under the point difference. Nothing for this slice.

## The preamble: check these before writing

This part is read-only. **If any anchor below is not as stated, STOP and report. If all hold, go on without waiting.**

| # | Anchor, as read at `d51cbda7` |
|---|---|
| A1 | `src/components/IdeaPage/ideaPageModel.js` exports `readIdeaView`, `CHART_BOX`, `chartGeometry`, `pinGeometry`, `openingPin`, `nightOf`, `lastNight` and `repeatsLastNight`. `readIdeaView` returns `{ readable, problems, page }`, and `page` holds `state`, `head`, `selling`, `soFar`, `held`, `chart`, `pins`, `pinsLegend`, `morePins`, `noPins`, `names`, `nights`, `nightLabels`, `thesis`, `thesisParts` and `foot`. |
| A2 | `node scripts/idea-page/build-sample-views.mjs --check` exits 0, and the twelve samples pass as I1 left them. |
| A3 | The design file reads from `origin/claude/film-room-section-phase0` and holds `F9Run` and the parts named above. |
| A4 | `src/components/PracticeField/IdeaBookParts.jsx` exports `Eyebrow`, `Quote`, `Chip`, `CallWord` and `LineGauge`. `ideaBookStyle.js` exports `IB`, `mono`, `signColor`, `BOOK_TEXT`, `RESET` and `IB_CSS`. `ideaBookCopy.js:15` holds `ledgerHeads` with "Entry". |
| A5 | `scripts/backing-screenshots/` holds the screenshot precedent (`shoot.mjs`, `README.md`). |
| A6 | Nothing outside `src/components/IdeaPage/` imports from that folder. |

**Also find, and report:**

- **F1.** Every guard, census or baseline test that scans `src/components/` as a whole and would need a row for new JSX files: tokens, motion, copy sweeps, number words, and any others. Add only the rows a failing guard forces, and list each one.
- **F2.** The rules the hub's guards will hold the page to once it is mounted (`src/components/CommandCenter/commandCenterHub.mount.guard.test.js` and its neighbours): effects, timers, listeners, observers, reads, imports. Build to them now, so the mount needs no change here.
- **F3.** The design's measures for the running page: type sizes, gaps, the chart's heights (100, 150 and 230 in the design), and the pin's size. Record what you take.

## What to build

### 1. The page: `src/components/IdeaPage/IdeaPage.jsx`, and its parts in the same folder

- **One default export, `IdeaPage({ view })`.** It calls `readIdeaView(view)` once and draws `page`. It fetches nothing and reads nothing else (spec RP-1).
- **No effect, timer, listener or observer of any kind,** and no `ref` that measures. Event handlers are React props only.
- **Imports:** React; the model; and the book's parts, style and copy from `src/components/PracticeField/` (spec RP-13). Nothing from `src/components/CommandCenter/`, `src/screens/filmRoomV2/`, `api/` or Firestore.
- **States:** the four of spec §4, with IC-1 to IC-5.
- **Waiting on data** (samples 5 and 8): the first mark shows `soFar.waiting` in place of its figures, and a point that isn't final is drawn hollow on the zero level, with no line to or from it (spec RP-6).
- **While `shakesLive` is false** (sample 4) there is no second mark, no shake pin and no "Nothing has shaken it yet." (spec RP-9). The reader already enforces this; the page adds nothing back.
- **The thesis block:** `thesis.label` as its heading, `thesis.text` quoted through the book's `Quote` with its byline and date, then each later part present, in the order of spec §4 item 8, each with its own label. No mark beside any of them (spec RP-11).
- **The pin panel:** the pin's `fact` and `tag`, then its night. A call night shows `nightLabels.call`, the book's `CallWord` for its kind, the desk's words through `Quote` with the desk's name and date, and `notCarriedOut` when present. A failed or unchecked night shows its `text`, not quoted.
- **"Last night":** `nightLabels.last` and the newest night, in the same three forms.

### 2. The harness and the screenshots: `scripts/idea-page/harness/`

Follow the precedent of `scripts/backing-screenshots/` where it fits. What this slice needs that the precedent lacks is a page you can click.

- **A harness page** that renders `IdeaPage` for one sample, chosen by `?sample=NN`, on the app's background with the app's fonts and tokens. It has its own Vite config and entry under `scripts/idea-page/harness/`, and builds to a folder outside the tree. The app's `vite.config.js` and its build inputs are untouched.
- **A shoot script** (Playwright, as `shoot.mjs` does; `playwright-core` is already a dependency) that, for every sample at 390 × 844, 320 × 568 and 1280 × 800:
  - photographs the page as it opens;
  - checks for no horizontal scroll;
  - checks that every pin's button is at least 44 × 44 px;
  - in sample 1, measures where the chart and the names end against the design's first screen (the device height less 59 px). See §5, items 3 and 4.
- **It also clicks through the pin panel's three night kinds** (sample 11), and through sample 10's five pins and its `morePins`, photographing each panel at 390.
- **Write the pictures outside the tree first.** Commit the ones the report shows under `docs/audits/assets/idea-page-i2/`, as the Armory build did.
- **The harness is not collected by `npm run test:run`,** and the shoot script is not part of CI.

### 3. The tests: `src/components/IdeaPage/IdeaPage.jsdom.test.jsx`, and any others the guards need

These hold the spec's §8 list. The ones jsdom cannot see belong to the harness (§5).

1. **Every sample renders** without throwing. Sample 12 draws every part but its one bad part.
2. **No string on the page is made by the page** (spec §8.2). Collect every text node and every `aria-label`. Each must be found in that sample's view, or in IC-6's fixed list. Run it also on marked samples made the way I1's model tests make them (`marked`, `ideaPageModel.test.js:441`): every chosen word given a unique ending. Move that helper into a shared test file in the folder rather than copying it. That move is the one change allowed to I1's files.
3. **No figure from a close that isn't final** (samples 5 and 8).
4. **Nothing about shakes while `shakesLive` is false** (sample 4), even when a view wrongly sends shake claims. The empty form is drawn when shakes are measured and there are none (sample 2).
5. **The guards, by scanning every file in `src/components/IdeaPage/`:**
   - no `useEffect`, `useLayoutEffect`, timer, `addEventListener` or observer;
   - no `fetch` and no Firestore import;
   - no import from `src/components/CommandCenter/`, `src/screens/filmRoomV2/` or `api/`;
   - no colour that isn't a book token;
   - no presentation attribute carrying a colour in the SVG.

   A planted control proves each scan sees its defect.
6. **The pins:** one button per pin, in list order; the opening pin is pressed; Enter and Space select a pin; the panel follows; "Last night" disappears exactly when `repeatsLastNight` is true.
7. **Green and red only on figures** (spec RP-5): every element whose colour is `IB.pos` or `IB.neg` holds a figure with a `dir` of 1 or −1.
8. **The states:** entering (sample 6) and bought-today (sample 7) draw no marks, chart or foot; bought-today draws each name's entry beside "Entry"; selling (sample 8) draws `selling` under the head.
9. **The app is unchanged** (spec §8.9): no file outside the folder imports the page, and the `vite build` compare below.

**Mutation check.** A row that cannot fail under the defect it names is not a guard. Plant each defect, see the row fail by vitest's exit code, and record the battery, as I1 did.

### 4. The model

**Leave `ideaPageModel.js`, the samples and the builder unchanged.** The Practice Field reproduces the samples byte for byte. If the page needs a pure helper, put it in a new file in the folder, Node-clean, with its own rows. If the page seems to need a change to the checker, the reader or a sample, **STOP and report.**

### 5. What the harness must show

1. Every sample at the three widths, with no horizontal scroll.
2. Every pin's button at least 44 × 44 px.
3. Sample 1 at 390 × 844: **the chart and the names end within the first screen.**
4. Sample 1 at 320 × 568: **the chart ends within the first screen.** If it doesn't, because the thesis sits above it (IC-1), don't reorder anything. Report the measures and raise a question.
5. The wide layout at 1280 matches the design's desktop frame.
6. The three night kinds and sample 10's five pins in the panel.

## The review

This slice will pass the BUILD_RULES §2 threshold. Run the multi-lens adversarial review, with each finding handed to a refuter on its own snapshot tree, an explicit `vite build`, the mutation check, and the record written to `docs/audits/20261204_BUILD_IDEA_PAGE_I2_REVIEW.md`. Use at least these lenses:

- the drawing against spec §4, IC-1 to IC-12 and the design;
- the words: RP-2 and IC-6, on every sample;
- accessibility: RP-15, IC-7 to IC-9, and the keyboard;
- the guards: the hub's rules (F2) and the app-unchanged guarantee;
- test integrity.

**The `vite build`:** the head against `main`, byte-identical, with a planted control proving the compare sees a change.

## Allowed paths

- `src/components/IdeaPage/`, for new files, plus moving the `marked` helper out of `ideaPageModel.test.js` (§3 item 2). I1's other files are read-only;
- `scripts/idea-page/harness/`, new;
- `docs/audits/assets/idea-page-i2/`;
- this prompt and the two reports below;
- a row in a guard or baseline that F1 shows is forced, and nothing else in that file.

**If the work seems to need any other file, STOP and report.**

## The report

Write `docs/audits/20261204_BUILD_IDEA_PAGE_I2.md`, and offer a byte-identical copy outside the tree (BUILD_RULES §3). The founder doesn't read code. Astra reviews the page from this report's pictures.

1. **In plain terms,** half a page: what the page shows, and what the Command Center needs to mount it.
2. **A verdict table:** each deliverable, done or not, with its proof.
3. **The preamble's anchors** A1 to A6 and findings F1 to F3, each with `file:line`.
4. **The pictures:** every sample at 390, then the wide layout and the 320 width for samples 1, 3 and 10, then the panel's night kinds. Each picture gets one line saying what it proves.
5. **Left out of the design,** and why: everything the design draws that the view doesn't send.
6. **The fixed list of IC-6,** in full.
7. **The harness's measures:** horizontal scroll, pin sizes, and the first screen.
8. **Questions for the Film Room chat,** numbered IQ-37 onward, each with your recommendation.
9. **The tests and the mutation battery.**
10. **For the mount:** what the Command Center must pass in and must not wrap around the page.
11. **Found outside the task.**
12. **Files on the branch.**

**The PR.** Draft. Its title has no "(Hold)". Its description opens with this line: "Hold: the founder merges after the Film Room chat and Astra have read the report." It cites changes by `file:line`, and confirms no fenced file was edited or called.

Print the branch, the HEAD, the PR's number and the report's path. **Stop.**
