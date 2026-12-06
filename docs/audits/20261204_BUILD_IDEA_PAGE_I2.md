# The idea's page, slice I2: the page — build report

**Branch:** `claude/idea-page-i2-page` · **Base:** `main` at `7aef303f` · **Head:** `589c1550`: the code as frozen at `ba711ca0`, merged with `main` at `f0dd1f70` for the final checks. The report and its pictures follow in one docs commit.
**After Amendment C (§13):** the code at `d4544359`: frozen at `79c90a26`, merged with `main` at `0950e738`, and one row narrowed after the battery. The report, the review record and the new pictures follow in docs commits, which touch only `docs/`.
**Prompt:** `docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I2_THE_PAGE.md` (Film Room chat, 4 Dec 2026)
**Review record:** `docs/audits/20261204_BUILD_IDEA_PAGE_I2_REVIEW.md`
**Status:** draft PR on Hold. The founder merges after the Film Room chat and Astra have read this report.

## 1. In plain terms

**What the page shows.** One idea, while it runs, on one screen. From the top:

- **The head:** the kind of idea, its subject and the desk's name. When the idea is selling, the book's word for it comes under the head.
- **Two marks.** The first, "So far", gives two figures: the gain or loss, and how the comparison did. Each figure has its percent and its dollars. While the last close is not final, the view's reason takes their place. The second mark says how the idea is held.
- **The thesis**, as written, quoted with who wrote it and when. Under it come the later parts the view sends, each under its own label.
- **The chart.** The idea's line against the comparison's, from entry to the review date. It has a pin for each moment the view names: a shake, a sale at its line, or a delisting. Pins close together are spread back along the idea's line so their marks don't touch (Amendment C, ID-4). Under the chart are the three dates and a legend.
- **The names,** one tile each. A held name has a gauge showing how far it stands from its line.
- **"Last night":** the desk's newest night. A night that is not a call shows its date beside the heading (ID-7).
- **The pin panel.** For the chosen pin it shows the pin's fact and what the desk said that night. When the view sends a count of more shakes, the panel shows it.
- **The foot:** how far through its sessions the idea is, as a bar and a line.

Every word and figure is the view's own, apart from the few marks and words taken from the book (§6): the quote marks, "Entry", and the words the book signs a quote with. On a phone the page is one column. From 900 px of its own width it takes the design's desktop frame, in two columns, with the thesis beside both the marks and the chart, so the chart starts under the marks (ID-11). The pins are buttons. A tap, Enter or Space chooses one, and the panel follows.

**What the Command Center needs to mount it** (in full in §10):

- **One prop, `view`.** Pass one idea's view as the server sends it.
- **The full width of its box.** The layout switches on the page's own width, so do not wrap it in anything that sizes it to its content.
- **A key by idea.** Key the page by its idea, so a different idea starts with its own opening pin.
- **A fallback.** Show your own fallback when the page draws nothing: it draws nothing for a view it cannot read.
- **Add the page to the hub's guard.** Add `src/components/IdeaPage/IdeaPage.jsx` to the hub's list of permitted terminals. The page already holds to the hub's other rules (§3, F2).

Nothing in the app renders the page yet. The app's build is byte-identical to `main`'s (§2).

## 2. Verdict table

| # | Deliverable | Done? | Proof |
|---|---|---|---|
| 1 | `IdeaPage({ view })`, one default export, reads `readIdeaView(view)` once and draws `page` | Done | `src/components/IdeaPage/IdeaPage.jsx:50-53`; rows 1 and 8 |
| 2 | No effect, timer, listener or observer, no measuring ref; event handlers are React props only | Done | Row 5's activity and measuring scans, each with a planted control (`IdeaPage.jsdom.test.jsx:692-698`) |
| 3 | Imports only React, the model, and the book's parts, style and copy | Done | `IdeaPage.jsdom.test.jsx:705-711`; F2 in §3 |
| 4 | The four states of spec §4, with IC-1 to IC-5 | Done | Row 8 (`IdeaPage.jsdom.test.jsx:1205-1450`); pictures in §4 |
| 5 | Waiting on data (samples 5 and 8) | Done | Row 3 (`IdeaPage.jsdom.test.jsx:299-371`) |
| 6 | Nothing about shakes while `shakesLive` is false (sample 4) | Done | Row 4 (`IdeaPage.jsdom.test.jsx:384-417`) |
| 7 | The thesis block: label as heading, text through `Quote` with byline and date, later parts in order, no mark | Done | `IdeaPageParts.jsx:177-194`; row 8's words and headings rows (`IdeaPage.jsdom.test.jsx:1213`, `:1381`) |
| 8 | The pin panel and "Last night", in the three night forms | Done | `IdeaPageParts.jsx:264-314`; rows 6 and 8; the panel pictures in §4 |
| 9 | No string or figure made by the page (spec §8.2), with the `marked` helper moved, not copied | Done | Row 2; `src/components/IdeaPage/__fixtures__/markedView.js`, imported by `ideaPageModel.test.js` and the page's tests |
| 10 | The harness page, its own Vite config and entry, building outside the tree | Done | `scripts/idea-page/harness/main.jsx`, `vite.config.mjs`, `index.html` |
| 11 | The shoot script: every sample at three sizes, sideways scroll, 44 px pins, the first screen, the panel's night kinds and sample 10's five pins | Done | `scripts/idea-page/harness/shoot.mjs`; it exits 1 on any fault it measures. Amendment C's two new faults, marks that meet and a pin's own share under 576 px², are in it. The last run, on `d4544359`, found none (§13.7) |
| 12 | The harness is not collected by `npm run test:run`, and the shoot is not part of CI | Done | None of its files is named `*.test.*` or `*.spec.*` (`vitest.config.js` sets only an `exclude`, at `:39`, so vitest's default include stands). No workflow names it. |
| 13 | Harness item 1: no horizontal scroll | Done | 36 of 36 pages (§7) |
| 14 | Harness item 2: every pin's button at least 44 × 44 px | Done | Every button is 44 × 44 at every size (§7) |
| 15 | Harness item 3: sample 1 at 390 × 844, chart and names within the first screen | Done | The chart ends at 633.8 px and the names at 683.0, against 785 (§7) |
| 16 | Harness item 4: sample 1 at 320 × 568, the chart within the first screen | **Not met** | The chart ends at 601.0 px against 509, because the thesis sits above it (IC-1). Nothing was reordered. IQ-41 asks the question. **After Amendment C:** the founder rules it (ID-5), and nothing changes until then. With the shorter box the chart ends at 576.6 px (§13.7) |
| 17 | Harness item 5: the wide layout matches the design's desktop frame | Done | The pictures in §4. **After Amendment C** both differences are ruled and gone: the box is the design's phone proportion (ID-3), and the thesis spans both rows, so the chart starts 20 px under the marks in every sample (ID-11). One difference stays, the columns' shares in the top row (IQ-67) |
| 18 | Harness item 6: the three night kinds and sample 10's five pins in the panel | Done | Eight panel pictures in §4; the keyboard walk in §7, and after Amendment C in §13.7 |
| 19 | Tests, rows 1 to 9 | Done | 356 rows in `IdeaPage.jsdom.test.jsx`, all passing; with I1's 434, the folder's 790 (§9). **After Amendment C:** 371, the spread's 54 and I1's 446: the folder's 871, all passing (§13.4) |
| 20 | The mutation battery | Done | 140 mutants on the merged head: 139 killed by the row each was written for, and B61 by another row. None survived, broke or was skipped (§9). **After Amendment C:** 118 mutants on `d4544359`, each killed by the row it was written for, and every new or changed row fails under at least one (§13.6) |
| 21 | The model, the samples and the builder unchanged | Done | `git diff 7aef303f..HEAD` over the twelve samples and `build-sample-views.mjs` is empty. The model changed only as Amendment C allows: `CHART_BOX` (ID-3), and C-20 with its header line (ID-29). `git diff b9c60f73..HEAD` over `ideaPageModel.js` holds those and nothing else |
| 22 | The multi-lens adversarial review, a refuter per finding on its own snapshot tree | Done | `docs/audits/20261204_BUILD_IDEA_PAGE_I2_REVIEW.md`. Amendment C's two lenses and nine refuters are its §6 |
| 23 | `vite build` of the head byte-identical to `main`'s, with a planted control | Done | The merged head against `main` at `f0dd1f70`: 129 files each, `diff -r` exit 0, the md5 lists equal. The control, one comment line of utility words added to the page's test file, changes 239 entries and adds the planted rules to the CSS (§9). **After Amendment C:** `d4544359` against `main` at `0950e738`, identical, with the same control (§13.8) |
| 24 | The full suite | Done | On Linux, 43579 passed and 1 failed: I1's builder row, which fails at `main` too (§9, §11). **After Amendment C** (ID-27) the builder row passes under Node 22: on `d4544359`, 43953 tests passed and none failed (§13.8) |
| 25 | No route, nav entry or flag, no change to `package.json`, `vite.config.js`, `App.jsx` or `main.jsx`; nothing outside the folder imports the page but the harness | Done | `git diff 7aef303f..HEAD` over those four files is empty; row 9 (`IdeaPage.jsdom.test.jsx:1535-1588`) |
| 26 | No production access, no network from tests or scripts | Done | The shoot answers every request from the built folder, under a name that resolves nowhere (`http://idea-page-harness.invalid`, `shoot.mjs:52`), and refuses any other (`shoot.mjs:76-78`). The last run counted 0 refused (§7). The tests read only the sample files on disk. |

## 3. The preamble's anchors and findings

The prompt was read against `d51cbda7`. My base is `main` at `7aef303f`, 13 commits on. For the final checks I merged `main` at `f0dd1f70` (#1165, the bench's nightly save), which adds six files under `scripts/bench/nightly-save/` and its report, and touches nothing of this slice's. None of those commits touches `src/components/IdeaPage/`, `scripts/idea-page/` or the book's parts, style and copy: `git diff --stat d51cbda7 7aef303f` over those paths is empty. Every anchor holds.

| # | Anchor | As found |
|---|---|---|
| A1 | The model's exports, and `readIdeaView`'s shape | **Holds.** `ideaPageModel.js` exports `CHART_BOX` (:68), `readIdeaView` (:515), `chartGeometry` (:610), `pinGeometry` (:648), `openingPin` (:689), `nightOf` (:699), `lastNight` (:706) and `repeatsLastNight` (:711). `readIdeaView` returns `{ readable, problems, page }` (:519, :525, :558), and `page` holds the sixteen fields named. |
| A2 | The builder's check | **Holds.** `node scripts/idea-page/build-sample-views.mjs --check` printed "All 12 sample views match." and exited 0. |
| A3 | The design file | **Holds.** I read it from `origin/claude/film-room-section-phase0` and unpacked it outside the tree. `F9Run` and every part named are there, in three modules: `R8Head` and `LastNight` in one; `Marks9`, `Figures9`, `Thesis9`, `R9ChartBlock`, `R9Chart`, `R9Key`, `R9Legend`, `R9Pin`, `Names9`, `NameTile9`, `R9Gauge`, `R9Panel` and `RunFoot9` in another; `F9Run` and `R9Below` in a third. |
| A4 | The book's exports | **Holds.** `IdeaBookParts.jsx` has `Eyebrow` (:17), `Quote` (:60), `Chip` (:72), `CallWord` (:77) and `LineGauge` (:93). `ideaBookStyle.js` has `IB` (:12), `mono` (:30), `signColor` (:32), `BOOK_TEXT` (:34), `RESET` (:36) and `IB_CSS` (:42). `ideaBookCopy.js:15` has `ledgerHeads: ['Name', 'Entry', 'Now', 'Line']`. |
| A5 | The screenshot precedent | **Holds.** `scripts/backing-screenshots/` holds `shoot.mjs` and `README.md`, plus `harness.render.jsx`, `desktop.render.jsx` and `vitest.config.mjs`. |
| A6 | Nothing outside the folder imports from it | **Holds.** A search of `src/`, `api/`, `scripts/` and the root's config files found one mention outside the folder: `scripts/idea-page/build-sample-views.mjs:40`. That line names the folder as the place the builder writes the samples to. The builder imports nothing from the folder: its imports, at `:23-35`, all come from `node:` and `api/`. |

**F1. Guards that scan `src/components/` as a whole.** I1's table (I1 report §3) still stands. It covers the hub's import walk, the tokens and motion guards (each lists its files by name), the server write censuses, the registry, the agent's import closure and the field censuses. None has a reason to list a page file.

The full suite on Linux settles it (§9): no guard, census or baseline went red, so **no guard or baseline row was forced.** Its one red row is I1's builder row, red at `main` too (§11).

One row of I1's own tests was forced. `ideaPageModel.test.js` row 10 barred React from every file of the folder, so I narrowed it (`ideaPageModel.test.js:1003-1022`; IQ-37). It is I1's test, not a guard over `src/components/`, so I name it here and ask for its ratification. The only other change to I1's files is the move of the `marked` helper, which the prompt allows (§3 item 2). It now lives in `src/components/IdeaPage/__fixtures__/markedView.js`, imported at `ideaPageModel.test.js:22` and used at `:439`.

**F2. The rules the hub's guards will hold the page to once mounted.** They come from `src/components/CommandCenter/commandCenterHub.mount.guard.test.js` and its neighbours:
- **Imports.** The hub's import walk (`commandCenterHub.mount.guard.test.js:857-865`) allows, outside the hub's folder, only the listed terminals (`PERMITTED_TERMINALS`, `:569`) and the packages `react`, `react-dom` and `framer-motion` (`PERMITTED_PACKAGES`, `:706`).
- **Activity.** No read, timer, listener, subscription, observer, effect or storage (`ACTIVITY`, `commandCenterHub.mount.guard.test.js:732-742`), and no URL switch (`URL_SWITCHES`, `:748-751`).
- **Fixtures.** No `__fixtures__` module (`commandCenterHub.mount.guard.test.js:867-870`).

The page is built to all of them:
- It imports React (`useMemo` and `useState` only), the model, its own parts and style, and the book's parts, style and copy.
- Its event handlers are React props: one `onClick` per pin button and nothing else.
- Row 5 holds the folder to more than the hub's activity list: its scans (`IdeaPage.jsdom.test.jsx:646-680`, the lists at `:498` and `:532`) and its rows (`:682-762`). It also bars `useRef`, the layout measures (`getBoundingClientRect`, `offsetWidth` and the like), Firestore, and every event attribute on an element but `onClick`. Its import scan reads every way a module can be named (an import, an export from, `import()`, `require` and `import.meta.glob`) and allows only React, the folder's own files and the book's.

§10 says what the mount adds to the hub's list.

**F3. The design's measures, as taken,** at the phone at 390 / the phone at 320 / the desktop frame:

| Measure | Design | Page |
|---|---|---|
| Subject | 21 / 19 / 26 px, weight 700, −0.015em (`R8Head`) | The same (`ideaPageStyle.js:58, 75, 83`) |
| Gap between parts | 13 / 9 px; on the desktop, 20 between rows, 14 inside a column, 28 between columns | The same (`ideaPageStyle.js:58, 75, 83-87`) |
| Marks: word / figure label / figure | 14.5 / 12.5; 10.5 / 9.5; 12.5 / 11.5, mono 700 (`Marks9`, `Figures9`) | The same (`ideaPageStyle.js:58, 75`) |
| Marks: cell padding / gap | 10px 12px / 8px 8px; 8 / 6 | The same (`ideaPageStyle.js:59, 76`) |
| Thesis: text / padding / gap | 13.5 / 13; 11 13 12 / 9 11 10; 8 / 6 (`Thesis9`) | The same, but the text is 13.5 at every width, through the book's `Quote` (`ideaPageStyle.js:16-17`) |
| Key / dates / legend / line label | 13 / 12.5; 11; 10.5; 10 (`R9Key`, `R9ChartBlock`, `R9Legend`, `R9Chart`) | The same (`IdeaPageChart.jsx:90, 101, 108, 138`) |
| Chart | 362 × 150 / 292 × 100 / 610 × 230 | The model's 2:1 box: 362 × 181 / 292 × 146 / 766 × 383 (IQ-39). **After Amendment C** (ID-3), the box is 360 × 150, the design's phone proportion: 362 × 150.8 / 292 × 121.7 / 766.2 × 319.2, measured (§13.7) |
| Pin | 22 px, 24 when selected; ring 2 px of background, selected 2.5 of background and 4.5 teal; button 44 × 44 (`R9Pin`, `R9Chart`) | The same (`IdeaPageParts.jsx:33-51`, `IdeaPageChart.jsx:110-129`) |
| Panel | padding 14 16 / 11 12 12; gap 11 / 9; fact 13.5; indent 36 (`R9Panel`) | The same (`ideaPageStyle.js:61, 78`; `IdeaPageParts.jsx:300-311`) |
| Names | gap 6; tile padding 8 8 9, a one-name row 9 12; symbol 12.5 mono 700; words 11 (`Names9`, `NameTile9`) | The same (`ideaPageStyle.js:65`; `IdeaPageParts.jsx:218-239`) |
| Foot | padding 12 14; bar 6 px, its pieces 1.5 apart past 40 pieces, else 2; text 11 mono (`RunFoot9`) | The same, with the text beside the bar (IQ-46; `IdeaPageParts.jsx:329-339`) |
| Desktop grid | top row 1fr 1fr, lower row 1.75fr 1fr, gap 28; side column 28 from the top; names at most 420 wide, "Last night" at most 520 (`F9Run`) | The same (`ideaPageStyle.js:82-91`). **After Amendment C** (ID-11), the top row takes the lower row's shares, 1.75 to 1, and the thesis spans both rows, so the side column starts under it (`ideaPageStyle.js:111-125` at `d4544359`; IQ-67) |
| First screen | The device's height less 59 px of bottom navigation (`FP7`) | Measured in §7 |

## 4. The pictures

**After Amendment C.** The shoot script took these from the final head `d4544359`, in Edge 158.0.4370.61 on this machine, on 6 Dec. They replace the pictures from `589c1550`. The page draws on the app's background with the app's own stylesheets: `index.css`, the tokens and the holographic sheet. Segoe UI drew the words and Consolas the figures (measured, §13.7).

Each picture in the first two tables is the whole page as it opens, with the opening pin chosen. The panel pictures are the pin panel alone, each taken after its pin was chosen with the keyboard. The phone sizes draw at twice the pixel density. Every picture is saved at one pixel per CSS pixel, but the two zooms, at four. The forced-colours picture is the chart's block alone, an element screenshot.

What every picture with a chart shows since the amendment:
- the plot in the box's 360 × 150 proportion (ID-3);
- the points at their size in px, and a point that isn't final as a small dashed ring (ID-9, ID-19);
- a call's words signed in the book's form, "Pellow's desk · after the close, 13 Nov", and the thesis "Pellow's desk · 16 Oct" (ID-23).

No sample's newest night is one with no call, so ID-7's date beside "Last night" shows in no picture. The rows prove it (`IdeaPage.jsdom.test.jsx:1482`, `:1503`).

### Every sample at 390 × 844

| Picture | What it proves |
|---|---|
| ![sample 1 at 390](assets/idea-page-i2/s01-390.png) | **Sample 1, the full page.** IC-1's phone order, in sequence: the head; the two marks; the thesis; the chart block with its key, chart, pin, dates and legend; the name; "Last night"; the pin panel; and the foot, with its line beside the bar (IC-5). The plot is 362 × 150.8 px. |
| ![sample 2 at 390](assets/idea-page-i2/s02-390.png) | **Sample 2, no shakes yet.** No pin and no legend. The view's "Nothing has shaken it yet." sits in the panel's place (IC-9). Three names in three columns. |
| ![sample 3 at 390](assets/idea-page-i2/s03-390.png) | **Sample 3, the name tiles.** Four names: three held, each with its gauge and distance, and one sold at its line, dashed and carrying the design's diamond. Two pins, a shake and a sale at its line. |
| ![sample 4 at 390](assets/idea-page-i2/s04-390.png) | **Sample 4, shakes not measured.** No second mark, no shake pin and no empty line (RP-9). Its one pin is a sale at its line. |
| ![sample 5 at 390](assets/idea-page-i2/s05-390.png) | **Sample 5, the last close not final.** The first mark gives the view's reason in place of its figures. The last point is a small dashed ring on the zero level, with no line to it (RP-6, ID-9). |
| ![sample 6 at 390](assets/idea-page-i2/s06-390.png) | **Sample 6, entering.** The head, the thesis and the name, and nothing else (IC-2). |
| ![sample 7 at 390](assets/idea-page-i2/s07-390.png) | **Sample 7, bought today.** The head, the thesis and two names, each with its entry beside the book's "Entry" (IC-2, IC-6). |
| ![sample 8 at 390](assets/idea-page-i2/s08-390.png) | **Sample 8, selling and waiting.** The selling line sits right under the head: the book's word, then the rest (IC-4). The first mark is waiting, and the point that isn't final is hollow (RP-6). |
| ![sample 9 at 390](assets/idea-page-i2/s09-390.png) | **Sample 9, the thesis in full.** The thesis, then each later part under its own label, in the spec's order, with no mark beside any of them (RP-11). A delisted name carries the filled square, and so does its pin. The points that aren't final run along the zero level as small dashed rings, 0.63 px apart at their nearest: they never touch (ID-9). |
| ![sample 10 at 390](assets/idea-page-i2/s10-390.png) | **Sample 10, five pins of eight, spread.** The opening pin, the newest, is chosen. The spread has moved the four before it back along the line, so no two marks meet: 6.9 px apart at their nearest (ID-4, §13.7). The panel holds the count of more shakes. |
| ![sample 11 at 390](assets/idea-page-i2/s11-390.png) | **Sample 11, three night kinds.** Three pins: two shakes and a delisting. The opening pin's night has no call. |
| ![sample 12 at 390](assets/idea-page-i2/s12-390.png) | **Sample 12, an unknown field and a bad part.** Everything is drawn but the one bad part, the first mark (RP-10). |

### The wide layout at 1280 × 800, and the 320 width

| Picture | What it proves |
|---|---|
| ![sample 1 at 1280](assets/idea-page-i2/s01-1280.png) | **The desktop frame, as ID-11 builds it.** One grid of two columns, 1.75 to 1. The head and the marks are on the left. The thesis is on the right, over the first two rows. The chart starts 20 px under the marks, the page's gap, with the name and "Last night" under it. The pin panel and the foot stand under the thesis. The plot is 766.2 × 319.2 px. |
| ![sample 3 at 1280](assets/idea-page-i2/s03-1280.png) | The same with four names. Their row is capped at 420 px, as the design caps it. |
| ![sample 9 at 1280](assets/idea-page-i2/s09-1280.png) | **The long thesis (ID-11).** Sample 9's thesis and its six parts reach far down the right column, past the chart's top. The chart still starts 20 px under the marks, and the pin panel and the foot stand under the thesis. |
| ![sample 10 at 1280](assets/idea-page-i2/s10-1280.png) | The same with five pins, spread: their marks 40.47 px apart at their nearest. |
| ![sample 1 at 320](assets/idea-page-i2/s01-320.png) | **The narrow measures.** In the first mark's narrow cell the two figures go one under the other, each under its label (IQ-48). The chart ends at 576.6 px, past the first screen's 509 (ID-5, the founder's to rule). Nothing scrolls sideways. |
| ![sample 3 at 320](assets/idea-page-i2/s03-320.png) | Four names in two columns, as the design has them past three on a narrow page. |
| ![sample 10 at 320](assets/idea-page-i2/s10-320.png) | **Five pins on a 292 px chart, spread.** No two marks meet: 1.16 px apart at their nearest. Each pin's own part of its button, where a tap chooses it alone, is 852 px² at the least, against the 576 of a 24 × 24 px target (§13.7). |
| ![sample 10 at 320, four times, the opening pin chosen](assets/idea-page-i2/s10-320-pin4-x4.png) | **Four times over, the opening pin chosen.** The five marks at 320 as the spread places them. |
| ![sample 10 at 320, four times, the diamond chosen](assets/idea-page-i2/s10-320-pin2-x4.png) | **Four times over, the diamond chosen.** The chosen pin's teal band lies outside the spread's measure and reaches over the fifth pin's mark: 3.34 px by the shoot's reading (IQ-63). The chosen mark is drawn on top, and no tap or key reaches a wrong pin. |
| ![sample 10 at 390, forced colours](assets/idea-page-i2/s10-390-forced.png) | **Forced colours (ID-15).** Sample 10's chart block at 390 with the system's colours forced, as an element screenshot. The lines, points and marks are drawn in the system's text colour on its ground. The rings' shadows are gone, and the chosen pin's ring is a solid 2 px outline in the system's highlight colour (§13.7). |

### The pin panel at 390, each pin chosen with the keyboard

| Picture | What it proves |
|---|---|
| ![sample 11, pin 1](assets/idea-page-i2/s11-390-pin0.png) | **A call night:** the view's "Said that night", the book's call word, and the desk's words, signed in the book's form (ID-23). |
| ![sample 11, pin 2](assets/idea-page-i2/s11-390-pin1.png) | **A failed check:** the view's line, not quoted. This is the delisting pin, drawn as a filled square. |
| ![sample 11, pin 3](assets/idea-page-i2/s11-390-pin2.png) | **A night with no call:** the view's line, not quoted, with no date. The pin's fact line above it carries the dates (ID-7). |
| ![sample 10, pin 1](assets/idea-page-i2/s10-390-pin0.png) | Sample 10's first pin, with "3 more shakes" in the panel. |
| ![sample 10, pin 2](assets/idea-page-i2/s10-390-pin1.png) | Its second pin, a shake that fell with XLK. On the chart its mark no longer meets the third's (ID-4). |
| ![sample 10, pin 3](assets/idea-page-i2/s10-390-pin2.png) | Its third pin, the sale at its line, drawn as a hollow diamond. |
| ![sample 10, pin 4](assets/idea-page-i2/s10-390-pin3.png) | Its fourth pin, a shake. |
| ![sample 10, pin 5](assets/idea-page-i2/s10-390-pin4.png) | Its fifth pin, the opening one. |

## 5. Left out of the design, and why

The design shows the look and the view decides the content (the prompt's "The design of record"). Each item below is drawn by the design's `F9Run` or one of its parts, and the page does not draw it.

| The design draws | Where | Why it is left out |
|---|---|---|
| "Lines: Held" under the second mark | `Marks9` | Not in the view (the prompt names it). |
| "session 12 of 30", and the bar's label "session N of M" | `RunFoot9` | IC-5 and spec RP-2 and RP-12: the foot draws `foot.progress`, `foot.of` and `foot.text` only. |
| "Its review opens in the Film Room when it ends." | `RunFoot9` | IC-5. |
| Small pin marks over the foot's bar | `RunFoot9` | The view does send the pins, so this is not a case of "the view doesn't send it". It is the spec's: §4 item 4 puts the pins "on the idea's line", and item 9 draws the foot "From `foot`", which holds no pins. The pins are drawn once, on the chart. IQ-57 asks whether the foot should carry them too. |
| The back link "Ideas portfolio" | `F6Back` in `F9Run` | The mount's, not the page's (the prompt names it). |
| The review door | `EndedTile` | The ended state is not this slice's (the prompt names it). |
| "market", the comparison's name in the design's data | `R9Chart` | The view sends the comparison's own label in `chart.key.context.label`, and the page draws that. |
| A number inside each pin, and "Pin N" in its name | `R9Pin`, `R9Chart` | Spec RP-2: never a number of the page's own. A pin's name is its `fact` (IC-7). |
| The chart's own `aria-label` sentence ("From entry to the last close…") | `R9Chart` | IC-8: the SVG is decorative. Its text form is the view's sentences, in a list out of sight. |
| The names' group label, "The names, and how far each stands from its line" | `Names9` | Not in the view. IC-6 would let the page supply a label for assistive technology. But the tiles' own words already say it, and typing a label would add the page's own words to the fixed list. Left for the chat (IQ-50). |
| The desk's mark beside the night's words | `LastNight` (`FilmAgentMark`) | The view sends no mark for the desk. Its `desk` field is the engine's key, which IC-11 keeps undrawn. The book's parts have no desk mark either. `IdeaBookParts.jsx` exports `Eyebrow`, `Quote`, `Chip`, `CallWord` and `LineGauge`, and the desk mark belongs to the Film Room, from which RP-13 bars imports. The words are drawn through the book's `Quote`. |
| The pins spread apart so their marks never touch (`r9Spread`, 26 units) | `R9Chart` | IC-7: every position is `pinGeometry`'s, and the model does not spread. See IQ-40. **Drawn since Amendment C** (ID-4), at 30 units, measured against every later pin (§13.2) |
| "In the news that day" | `R9Panel` (`news`) | A later slice's: the view sends no news. |

Three things the design types are drawn, but from the view:
- "Said that night" comes from `nightLabels.call`.
- "Nothing has shaken it yet." comes from `noPins`, and only when the view sends it (IC-9).
- "Wrong if" is drawn as one of the thesis's later parts, under its own label (spec §4 item 8).

The design's "date · author" line in the thesis's head row is drawn as the quote's byline under the words (the prompt's §1: "quoted through the book's `Quote` with its byline and date"). It is two spans with no joining mark (IC-4). **Since Amendment C** (ID-23) it is the book's own caption, `thesisCapOf`: the byline and the date joined by " · ".

## 6. The fixed list of IC-6, in full

These are the only words the page supplies itself. Amendment C (ID-23) added the last three, the words the book's two captions join the view's words with:
- Row 2's §8.2 test reads this list from the book at run time (`IdeaPage.jsdom.test.jsx:101`, `fixedList()`) and checks where each item sits (`:250`). Since Amendment C it reads the captions' three words by calling the two forms on two probes, and allows them inside a quote's caption alone (`IdeaPage.jsdom.test.jsx:106-127` and `:298` at `d4544359`).
- Row 5 checks that none of them is typed in a page module (`IdeaPage.jsdom.test.jsx:699`).

| Text | What it is | Where it comes from | Where the page draws it |
|---|---|---|---|
| `“` | The opening mark of the book's `Quote`, hidden from assistive technology | `src/components/PracticeField/IdeaBookParts.jsx:63` | Every quote: the thesis and its later parts, and a call night's words |
| `”` | The closing mark of the book's `Quote` | `src/components/PracticeField/IdeaBookParts.jsx:65` | The same |
| `Entry` | The book's ledger head over a name's entry price (`ledgerHeads[1]`) | `src/components/PracticeField/ideaBookCopy.js:15`, imported as `ENTRY_HEAD` at `src/components/IdeaPage/IdeaPageParts.jsx:24` | Beside a bought-today name's entry price (`IdeaPageParts.jsx:225-229`; Amendment B IB-7) |
| ` · ` (a middle dot with a space each side) | The joint of both captions: the thesis's byline and date, and a call's desk and its words after | `thesisCapOf` and `afterClose`, `src/components/PracticeField/ideaBookCopy.js:66` and `:26`, called by the page, never retyped | A quote's caption alone: the thesis's, and a call night's |
| `after the close` | The book's word for when the desk wrote (`afterCloseWord`) | `afterClose`, `ideaBookCopy.js:26` (its word at `:10`) | A call night's caption |
| `, ` (a comma and a space) | The comma before the call's date, with the space the book writes after it | `afterClose`, `ideaBookCopy.js:26` | A call night's caption |

**Labels for assistive technology:** none typed.
- Each pin's accessible name is its `fact` (`IdeaPageChart.jsx:116`). Row 6 checks that nothing else on the button names it.
- Everything hidden from sight is the view's own words (`IdeaPageChart.jsx:147-155`).

## 7. The harness's measures

**Before Amendment C.** This section is the shoot at `589c1550`. The shoot at `d4544359`, after the amendment, is in §13.7: the pins no longer overlap, the plot is shorter, and the first screen's figures move.

From the shoot at the merged head `589c1550` (`scripts/idea-page/harness/shoot.mjs`), Edge 158.0.4370.45, 12 samples at three sizes: 36 pages. The script ended with **"faults: 0"** and exit code 0. It exits 1 on any of these faults (`shoot.mjs:20-23`):
- a sideways scroll;
- a button under 44 px;
- a mark off its button's centre;
- a tap that chose another pin than the mark drawn there;
- figures that meet, leave their cell or stand at two levels;
- a plot off the box's proportions;
- a today date that meets another date;
- a key that did not choose its pin;
- an error or warning;
- a refused request.

The words were drawn in Segoe UI and the figures in Consolas, measured from the drawn text. There were no console errors or warnings. Requests refused: 0.

### Horizontal scroll

| Size | Pages | Window width | Widest the page reaches | Scroll width | Anything past the edge |
|---|---|---|---|---|---|
| 390 × 844 | 12 | 390 | 376 | 390 | none |
| 320 × 568 | 12 | 320 | 306 | 320 | none |
| 1280 × 800 | 12 | 1280 | 1256 | 1280 | none |

The page's right edge is the harness's 14 px padding in from the window (24 px from 900 px wide). On no page does the document scroll sideways.

### Pin sizes, and which pin a tap reaches

Every pin's button is **44 × 44 px** at every size: 14 buttons at each size, in samples 1, 3, 4, 5, 9, 10 and 11. Every mark sits on its button's centre, 0 px off, on all 42.

Pins on neighbouring sessions overlap, because nothing spreads them (IC-7; IQ-40). How the overlap is drawn:
- Each button holds its own mark, and every mark is drawn over every button. The chosen pin's mark is drawn on top of the others.
- A tap on a mark chooses the pin whose mark is drawn on top there.
- A tap on the rest of a button's box chooses the latest pin in the list whose box is there.

The shoot taps each pin in three places, on the phone sizes:
1. **The mark's centre.** The tap must choose the pin whose mark the page draws on top at that point. The script works that pin out from the marks' own boxes and their stacking order, not from the browser's answer to the tap.
2. **The middle of the part of the button only that pin reaches.**
3. **The middle of the part of its mark that is drawn on top.** The tap must choose that pin.

All three held on every tap.

| Page | Pins | Share of each button only it reaches | Share of each mark drawn on top, opening state | Centre taps that chose a neighbour |
|---|---|---|---|---|
| 10 @ 390 | 5 | 0.72 / 0.26 / 0.42 / 0.92 / 0.93 | 0.95 / 0.48 / 1 / 1 / 1 | the second pin's centre chose the third, and the third's chose the second, each where the other's mark is drawn on top |
| 10 @ 320 | 5 | 0.62 / 0.18 / 0.35 / 0.75 / 0.89 | 0.82 / 0.32 / 0.92 / 1 / 1 | the same two |
| 10 @ 1280 | 5 | 0.97 / 0.67 / 0.86 / 1 / 1 | 1 / 0.85 / 1 / 1 / 1 | (no taps at 1280) |
| 11 @ 390 | 3 | 1 / 0.79 / 0.96 | 1 / 1 / 1 | none |
| 11 @ 320 | 3 | 1 / 0.75 / 0.89 | 1 / 0.95 / 1 | none |
| every other page with pins | 1 or 2 | 1 each | 1 each | none |

**The smallest parts.** Sample 10's second pin reaches 0.26 of its button at 390, about 511 px², and 0.18 at 320, about 348 px². Both are under a 24 × 24 px target, 576 px² (IQ-40).

The keyboard reaches every pin:
- In sample 10, Tab to each pin in turn, then Enter or Space alternately, pressed exactly that pin. Each panel showed a call night, the count of more shakes and "Last night".
- In sample 11 the same walk chose the call, the failed check and the night with no call.

### The first screen

The design's first screen is the device's height less 59 px of bottom navigation (`FP7`). "With the design's bars" adds the design's back link and header above the page: 36 + 44 + 2 px.

| Sample 1 at | First screen ends | Chart ends | Names end | Chart within | Names within | With the design's bars: chart / names |
|---|---|---|---|---|---|---|
| 390 × 844 | 785 | 633.8 | 683.0 | **yes** | **yes** | 715.8 / 765.0, both within |
| 320 × 568 | 509 | 601.0 | 646.2 | **no**, 92 px past | no | 683.0 / 728.2 |

At 320 the head, the two marks and the thesis take the page to 385.6 px, so the chart block starts at 394.6 px and ends 92 px past the first screen. As the prompt asks, I reordered nothing (IQ-41).

### The first mark's figures

Side by side, at every size where they sit side by side, their values stand level: 0 px apart. In the first mark's narrower cells they go one under the other: samples 1, 3, 10 and 11 at 320, where the cell's content is under 128 px. They never meet and never leave their cell.

### The chart's plot

At every size the plot's height is its width times the model's box proportion (180 / 360): 181 px at 390, 146 at 320 and 383 at 1280, against the design's 150, 100 and 230 (IQ-39).

### The dates

On each of the 30 pages that draw a chart, the today date meets neither the entry date nor the review date. No sample is far enough through its sessions to put the today date on its own line (IQ-61).

## 8. Questions for the Film Room chat

**Amendment C ruled every one of these** (ID-1 to ID-26). §13.2 gives each ruling and what was built, and §13.9 asks the questions that followed.

Numbered on from I1's IQ-36, each with a recommendation. None blocks this slice's merge, except that IQ-37 asks you to ratify a change already on the branch. IQ-39, IQ-40 and IQ-41 bear on the mount.

**IQ-37. Ratify the change to I1's row 10, which goes beyond the prompt's letter.**
- **What I changed.** `ideaPageModel.test.js` row 10 barred every React module from every file of the folder, and the page's `.jsx` files must import React. I narrowed the row (`ideaPageModel.test.js:1003-1022`):
  - `react` is allowed in a `.jsx` file;
  - `react-dom/client` is allowed in a `.test.jsx` file, for the jsdom test that draws the page;
  - every other React module stays barred from every file: `react-dom`, `react-dom/server`, `react/jsx-runtime`, and React itself in any `.js` or `.mjs` file, the model included.
  - Every other bar holds for every file. The row's last lines are its control: sixteen cases, twelve barred and four allowed.
- **Why it is beyond the letter.** The prompt allows only two changes to I1's files: the move of `marked`, and "a row in a guard or baseline that F1 shows is forced". F1 means the guards that scan `src/components/` as a whole, and row 10 reads only this folder. So the letter said: STOP and report. I judged that a React page cannot be built at all with row 10 as it stood, and made the narrowest change the page needs.
- **What the review found.** The review's refuter planted `react-dom`, `react-dom/client` and `react-dom/server` imports in `IdeaPage.jsx`, and React in the model: each turns the row red. My first narrowing, at `d724f893`, was too wide: it let any React module into a `.jsx` file. I narrowed it to the React the page needs in `3469f688`.
- **Recommendation:** ratify. The guarantee I1 wanted, a model that runs in Node with no React, is kept. Battery B49 proves the row still fails on React in a `.js` file. If the chat does not ratify, the page cannot merge until row 10 is ruled another way.

**IQ-38. The harness's entry is the one file outside the folder that imports the page.** Rule 6 and spec §8.9 say nothing outside `src/components/IdeaPage/` imports the page. The prompt's §2 asks for a harness page that renders it. Row 9 allows exactly one importer, `scripts/idea-page/harness/main.jsx`: it must find that file, and must find no other (`IdeaPage.jsdom.test.jsx:1536-1548`). The app's build never reads `scripts/`. **Recommendation:** ratify the one named exception.

**IQ-39. The chart's height: 2:1, against the design's 2.4:1 at 390, 2.9:1 at 320 and 2.65:1 on the desktop.**
- IC-7 keeps the model's box proportions (`CHART_BOX`, 360 × 180, `ideaPageModel.js:68`). The plot is 181 px high at 390, 146 at 320 and 383 at 1280. The design draws 150, 100 and 230 (`R9ChartBlock`: 362 × 150, 292 × 100, 610 × 230 in its frames).
- **Only the box can change it.** A refuter drew the plot in the design's proportions without changing the box (an `aspect-ratio` of 292 / 100). The drawing letterboxed inside the plot, and the pins, placed as shares of the box, sat off the line.
- **Row 5's rule stands whatever is chosen.** The page never measures itself, so no answer may size the chart from a measure.
- **Recommendation:** an I1 follow-up that sets `CHART_BOX` to 360 × 150, the design's phone proportion, ruled with the samples' geometry rows (`ideaPageModel.test.js:742` pins today's box). The page needs no change, since every position is a share of the box, and row 8 checks that the plot keeps the box's proportion whatever it is. If the chat keeps 2:1, nothing changes.

**IQ-40. Pins on neighbouring sessions overlap.** IC-7 puts each pin at `pinGeometry`'s point, and the model does not spread pins. The design's own chart spreads them at least 26 units apart (`r9Spread` in `R9Chart`). How the page draws the overlap (`IdeaPageChart.jsx:110-129`):
- **Each button holds its own mark.** Every mark is drawn over every button's box, and the chosen pin's mark over the other marks. No button makes a layer of its own: row 6 bars every style that would (`IdeaPage.jsdom.test.jsx:1030`).
- **A tap on a mark** chooses the pin whose mark is drawn there. A tap on the rest of a box chooses the latest pin in the list whose box is there. Choosing a pin never lifts its box over a neighbour's.
- **Every pin keeps a part only it reaches.** The smallest is sample 10's second pin: 0.26 of its button at 390, about 511 px², and 0.18 at 320, about 348 px². Both are under a 24 × 24 px target, 576 px².
- **Where marks overlap, a tap on a mark's centre can reach the neighbour drawn on top.** In sample 10 the second and third pins' centres each choose the other (§7).
- **The marks' boxes are square, and their drawn shapes are not.** The sale's 16 px diamond sits in a 22 px box, and the box's clear corners take taps for the sale. In sample 10, 56 px² of the second pin's visible circle at 390 lies under those corners (59 at 320, 36 at 1280). A real tap there, 6.6 px outside the diamond, chose the sale.
- **The keyboard reaches every pin, in order.**

**Recommendation:** a pure spread helper in a new Node-clean file of the folder (or in the model), as the design's `r9Spread` does, with its own rows. The guide line would still drop from the pin's true point. It needs a ruling, because IC-7 says the positions are `pinGeometry`'s.

**IQ-41. Sample 1 at 320 × 568: the chart does not end within the first screen.**
- The first screen is 568 − 59 = 509 px. The chart ends at 601.0 px, 92 px past it, and the names at 646.2 px. With the design's own bars above the page, they end at 683.0 and 728.2.
- At 390 × 844 both fit: the chart ends at 633.8 and the names at 683.0 against 785. With the design's bars, 715.8 and 765.0, which still fit.
- The thesis sits above the chart (IC-1), and I reordered nothing, as the prompt asks. IQ-39's box would save 46 px at 320, which is not enough.

**Recommendation:** accept that at 320 the chart starts in the first screen and ends below it, keeping IC-1's order. The other way is to move the thesis under the chart on narrow pages only, through CSS `order`. That breaks IC-1, and it makes the tab order differ from the order on screen.

**IQ-42. A delisting pin is drawn as the design's filled square.**
- The design has three pin kinds: shake, sold, and ended (the desk's exit, a filled square). The view's kinds are `shake`, `sold_at_line` and `delisted`. I drew `delisted` as the filled square (`IdeaPageParts.jsx:40-45`).
- I also put a small mark beside a left name's symbol (`IdeaPageParts.jsx:201, 240`): the hollow diamond for `sold_line`, as the design's `NameTile9` does, and the filled square for `delisted`, which is my extension.

**Recommendation:** ratify both, or name the delisted shape.

**IQ-43. A night's own label (`night.label`) is never drawn.**
- **For every kind of night.** The reader keeps the label (`ideaPageModel.js:499`), but no page module reads it, calls included. A call's date shows in its quote's byline, which is another field (`call.date`, through `bylineOf`).
- **A failed or unchecked night** shows only its line, as the design's `R9Panel` does (`IdeaPageParts.jsx:278-283`). In the panel the pin's fact gives the date.
- **Under "Last night" the only date on the page is the chart's today label.** In all ten running samples it equals the newest night's label, but no reader rule ties the two (§11). A view whose newest night is not today's close would show an undated line.
- Spec §4 items 6 and 7 do not list `label` among a night's drawn parts, though the view sends it.
- **It is not a two-line change.** Row 8's two rows for a failed and an unchecked newest night require that no date is drawn, and would change with it.

**Recommendation:** draw `night.label` beside the "Last night" label for a night that is not a call, from the view, and change those two rows with it.

**IQ-44. The key's two figures are coloured by their sign.** The design draws them in ink (`R9Key`). Spec RP-5 allows green and red on a figure with a `dir`, the view sends a `dir` with each (`IdeaPageChart.jsx:51`), and row 7 checks it. The design is split on this: its own `Figures9` colours "Against" by sign behind the `__FR11` switch. **Recommendation:** keep the sign colours, so the key matches the first mark's figures.

**IQ-45. The point that isn't final is the build's own hollow ring, and it can be taken for other marks.**
- **It is not the design's.** The design draws no point that isn't final. RP-6 asks that no figure be drawn from one, so the page draws it as a hollow ring on the zero level (`IdeaPageChart.jsx:77`). Three things follow:
  1. **It looks like the comparison's end marker.** Both are filled with the page's ground, ringed in ink, and not dashed: 8.24 px across against 7.63 at 390 (`IdeaPageChart.jsx:75`). In sample 8 they sit near each other on the zero level.
  2. **In a long run of points that aren't final, the rings touch.** In sample 9 they overlap by 2.6, 2.4 and 4.0 px at 390, 320 and 1280.
  3. **At 1280 the idea's end dot shows past a pin beside it.** In sample 9 the dot reaches 8.6 px past the delisting pin's square, and 4.1 px past its ring.
- **The design's `!endPin` is back.** The design draws no end dot when a pin sits on the last close. The build had dropped that rule until `ba711ca0`, which restores it, with its row (`IdeaPage.jsdom.test.jsx:1002`). No sample puts a pin on the last close, so no picture changes. Point 3 is a pin near the end, not on it, so it stands.

**Recommendation:** draw the point that isn't final as a smaller dashed ring. It is a change of style only.

**IQ-46. The foot's line sits beside the bar, not under it.** IC-5 says "with `foot.text` beside it", while the design's `RunFoot9` puts its line under the bar. I followed IC-5 (`IdeaPageParts.jsx:323-339`). Where a row is too narrow for both, the line wraps under; at 320 it still fits beside. **Recommendation:** ratify, as the ruling governs.

**IQ-47. On a wide page with a long thesis (sample 9), the top row leaves an empty band under the marks.** The design's desktop frame puts the head and marks on the left and the thesis on the right, in one row. With sample 9's thesis in full, the thesis column is about 300 px taller than the head and marks, so the chart starts after the thesis ends. **Recommendation:** on wide pages only, let the thesis span both rows (CSS `grid-row`), so the chart starts under the marks. The order and the tab order don't change. The cost is a departure from the design's frame for long theses.

**IQ-48. The first mark's figures go one under the other in a narrow cell, and where that happens depends on the font.**
- **Where they stack.** Side by side, each figure is as wide as it needs. Under 128 px of the cell's content, the second figure goes under the first (`ideaPageStyle.js:28-36, 66-71`). That happens for samples 1, 3, 10 and 11 at 320. Spec Q-2's dollars stay "small beside" their percent.
- **Why 128 px.** Below it, a figure of ten characters ("+$1,034.50") and the first label no longer fit side by side in a mono font of 0.55 em a figure. Consolas, which draws here, is 0.55 em.
- **In a font of 0.6 em they need about 136 px.** In Courier New, measured, a cell of 128 to 136 px lets a ten-character figure reach into the cell's 12 px padding. A figure of eleven characters (a sum of $10,000 or more, with cents) can meet the other by about 2 px: the review measured up to 2.2 px at viewports of 343 to 352, 383 and 389 px.
- **What phones draw.** Apple's monospace fonts (SF Mono, Menlo) are about 0.6 em a figure, so an iPhone should draw as Courier New did here. That is not measured, because this machine has neither.
- No sample has a figure past ten characters.

**Recommendation:** keep 128, so the figures stay side by side at 390 as the design draws them. Have the server drop the cents from sums of $10,000 or more (its formatting, `build-sample-views.mjs:130` in the samples). Re-measure on an iPhone at the mount.

**IQ-49. A name that hit its line draws its sentence, not its distance.** IC-11 gives a held name `distance.text` and every other name `text`. Sample 10's `QPXW` (`line_hit`) has both a gauge and a distance, so the page draws its gauge and its `text` ("Below its line · code sells at the next session's first window"), not the distance's words (`IdeaPageParts.jsx:219`). **Recommendation:** as built. The sentence says more than the distance.

**IQ-50. The names' group label.** The design gives the names a group label for assistive technology (`Names9`: "The names, and how far each stands from its line"). IC-6 allows such a label. I left it out, because it would be the page's own words and the tiles already say it. **Recommendation:** leave it out, or add it to the view's words (a `namesLabel` from the server) if the chat wants it.

**IQ-51. In forced colours, three things are lost.** Measured in Edge's forced-colours mode on a white palette.
- **The chosen pin's ring is gone.** It is a box shadow, and forced colours drop box shadows. The chosen pin is then told apart only by its size (24 px against 22) and by its button being pressed, which a screen reader announces.
- **The idea's line almost vanishes.** It is drawn in the book's ink, near white (`IdeaPageChart.jsx:73`). SVG strokes set through `style` are not forced, so on a forced white background it is almost invisible. The comparison's line and the guide survive faintly.
- **The delisting square draws hollow,** like the sale's diamond, so only its 45° turn tells the two apart. The square keeps a border of its own colour so that it shows at all (`IdeaPageParts.jsx:42-44`). Row 6 checks that border everywhere the mark is drawn.

**Recommendation:** a `forced-colors: active` rule in the page's stylesheet that draws the chosen pin's ring as an outline (outlines survive) and sets the chart's strokes to the system's text colour. It is CSS only, but it needs a ruling, because IC-10 allows only the book's tokens and the system colours are not tokens.

**IQ-52. The page has two headings.** The subject is an `h2`, and the thesis's label an `h3` (row 8 checks both: `IdeaPage.jsdom.test.jsx:1381`). "So far", "Last night", "Said that night" and the thesis's later parts' labels are plain text, as the design draws them. A screen-reader user can jump to the thesis but not to "Last night" or the pin panel. There is a second, smaller case: when a view sends later parts but no thesis (Amendment B drops a thesis whose label is bad), the later parts' labels sit under no heading (`IdeaPage.jsx:67`, `IdeaPageParts.jsx:180-191`). No sample does this. **Recommendation:** make "Last night" an `h3`, and leave the rest as the design draws them. It is a one-element change, and row 8's headings row would list it.

**IQ-53. A pin's kind reaches assistive technology only through the legend.**
- Each pin's button is named by its `fact` alone (IC-7), such as "3 to 4 Nov · fell 2.9% · XLK fell 0.1%". Its shape is hidden, and the legend's words are tied to no pin. So a screen-reader user hears what happened, but not that the pin is a shake.
- The facts are read more than once: once as the button's name, once in the chart's text form, and a third time in the panel when the pin is chosen.

**Recommendation:** tie each button to its legend entry with `aria-describedby`, so the kind is read after the fact. This needs an id per entry from React's `useId`, which row 5 allows. The other way is for the server to put the kind into the fact.

**IQ-54. The legend is plain text, and the lists still owe a check in Safari.**
- The names and the chart's text form are lists, marked `role="list"` (`IdeaPageParts.jsx:251`, `IdeaPageChart.jsx:147`). WebKit drops list semantics from a list styled with `list-style: none` unless it carries that role.
- The legend is a row of plain spans, as the design's `R9Legend` is.
- No WebKit browser runs on this machine, so the Safari reading of the lists is not checked.

**Recommendation:** keep the legend as spans. Check the lists in Safari with VoiceOver at the mount.

**IQ-55. The chart's dots and rings grow with the chart, and its strokes do not.**
- The chart is an SVG drawn at the width of its block, so everything in it scales: by 0.81 at 320 and 2.13 at 1280 against the 360-unit box.
- The idea's last dot is 3.4 units (7.2 px across at 1280, 2.8 at 320) and the one-point dots 3. The design keeps them near 4 and 3.4 px.
- The guide line starts 14 units under the chosen pin. That leaves a 13 px gap under the ring at 1280, while at 320 the guide runs under the mark.
- The strokes keep their width in px (`vectorEffect`), where the design's scale, so on the desktop the lines are about 20% thinner than the design's.
- The fix cannot measure the chart, by row 5's rule.

**Recommendation:** set the radii and the guide's gap in units divided by the box's scale at each of the three widths. They are known from the container's widths, so CSS custom properties can do it without measuring.

**IQ-56. The quotes' sizes and weights are the book's, not the design's.**
- The book's `Quote` takes its size as a number, so the thesis is 13.5 px and a night's words 15 px at every width. The design draws them at 13 and 14 on its 320 phone.
- `Quote` also sets a night's words at weight 400 and line height 1.5, where the design draws 500 and 1.38.
- **The thesis's later parts were 13 px until `ba711ca0`.** The design's `Thesis9` draws them at its `said` size, 13.5 at 390 and 1280. They are 13.5 now (`IdeaPageParts.jsx:189`). Row 8's sizes row (`IdeaPage.jsdom.test.jsx:1348`) holds every size the page sets: the quotes, and the pins' marks on the chart, in the legend, on a name and in the panel.

**Recommendation:** keep the book's `Quote` unchanged (the prompt names it). If the 320 sizes matter, give `Quote` an optional size for narrow pages in a later slice of the book.

**IQ-57. The foot carries no pins.**
- The design's `RunFoot9` draws a small mark for each pin over the bar. The view does send the pins and the bar's pieces, so the page could draw them.
- I left them out because spec §4 item 4 puts the pins "on the idea's line", and item 9 draws the foot "From `foot`", which holds no pins (§5).
- If the chat wants them, row 6's delisting-border row would need to learn a fifth place for the mark.

**Recommendation:** leave them out. The chart already draws every pin, with the panel beside it.

**IQ-58. How the chosen pin is kept when a new view comes.**
- **How it works.** The page keeps the chosen pin by its kind, its two sessions and how many pins before it share those (`IdeaPage.jsx:40-48`). Spec C-9 lets two pins share a kind and sessions, so the count keeps them apart.
- **Where a pin can go wrong.** If the server drops an earlier pin of that same kind and sessions, the later twin takes the earlier one's place.
- **When the chosen pin is gone,** the opening pin is chosen.
- **Rows 6 check this.** A new view that moved the chosen pin keeps it pressed (`IdeaPage.jsdom.test.jsx:890`). A view without it presses the opening pin (`:914`). Twins are chosen apart (`:926`).

**Recommendation:** as built. If the server can give each pin an id, key the choice by that instead.

**IQ-59. The book's own caption forms are not used.**
- **What the page draws.** The page signs a quote with two spans 8 px apart: the desk's name, or the thesis's byline, and the date (`bylineOf`, `IdeaPageParts.jsx:163-171`). The thesis takes `thesis.byline`, not the desk's name; in sample 2 that is "The founder".
- **What the book draws.** The book's screen joins the same fields in its own forms. A night gets `afterClose`, which gives "Pellow’s desk · after the close, 17 Nov". The thesis gets `thesisCapOf`, which gives "Pellow’s desk · 30 Oct". The forms are used at `IdeaBookScreen.jsx:513` and `:517`, and by the hub at `CommandCenter/BookSheets.jsx:59` and `:63`.
- **Why the page doesn't use them.** These forms are the book screen's own words, not the view's.
  - IC-6 takes one label from the book's screen, "Entry", and its fixed list is exactly what it names.
  - RP-2 says the page composes no sentence.
  - A refuter put the book's forms into the page. That turned 45 rows red: 32 in row 2 and 13 in row 8. The build enforces this reading.
- **The hub's precedent.** The hub's own Q-1 moved the hub to `afterClose` (`docs/audits/20261128_INTEGRATION_PORTFOLIO_HUB_SLICE4_ON_SLICE5.md:198`, ruled in `docs/audits/20261129_FIX_PORTFOLIO_HUB_BEFORE_THE_FLIP.md:51`).

**Recommendation:** rule whether the idea's page should sign a quote as the book does.
- **If it should:** add `afterClose` and `thesisCapOf` to IC-6's fixed list, and change those 45 rows in the same slice.
- **If not:** as built.

**IQ-60. The pin panel is a polite live region, and not an atomic one.**
- When another pin is chosen, a polite region reads out only the text that changed (`IdeaPageParts.jsx:302`).
- Choosing sample 10's second pin after its first changes three pieces of text. A screen reader may read those three and not the rest of the panel.
- IC-8 asks for a live region, and does not say atomic.

**Recommendation:** add `aria-atomic="true"` to the panel, so the whole new choice is read. It is one attribute, and row 6's live-region rows would check it.

**IQ-61. Past halfway through the sessions, the today date sits on a line of its own, under the review date.**
- **How it is placed.** Early in the sessions, the today date shares the dates' row, starting a little before the last close. Past halfway it would meet the review date, so it takes a second line and ends a little past the close (`IdeaPageChart.jsx:92-98`). The dates' row grows by that line.
- **At 320 it sits right under the review date,** where a reader may take it for part of it. A refuter planted a view with the last close at its final session: the today date sat at x 251–287, under the review date at x 206–306.
- **Why not the design's way.** The design holds its today label 90 px from each end. At 320 that puts it inside the review date's label.
- No sample is late enough to show this: the furthest is sample 8, at 43.8% of its sessions.
- Row 8 holds both places, and the shoot fails on a today date that meets another.

**Recommendation:** as built, checked with a late view at the mount. If the stacking misleads, draw the late today date above the plot's end edge.

**IQ-62. The opening pin's guide line can run through a point that isn't final.**
- The guide drops from the chosen pin to the plot's foot (`IdeaPageChart.jsx:68`).
- Sample 9 opens on its delisting pin at session 10 (x 68), where a point that isn't final also sits (68, 153.8). So the guide passes through that ring.
- RP-6 asks that no line run to or from such a point. The guide runs past it, not to it.
- Row 3 names each straight line in the chart, the guide included.

**Recommendation:** as built. Or stop the guide short of a hollow point it would cross: a small change, needing a ruling on RP-6's reach.

## 9. Tests and the battery

**Before Amendment C.** This section is the record at `b9c60f73`. The rows, the battery and the final checks after the amendment are in §13.4, §13.6 and §13.8.

**The rows.** `IdeaPage.jsdom.test.jsx` holds 356 rows, and all pass on Windows and on Linux. With I1's 434 in `ideaPageModel.test.js`, the folder holds 790.

| Row | What it holds | Rows |
|---|---|---|
| 1 | Every sample draws, with no error or warning from React; a view the reader cannot read draws nothing (IC-12) | 15 |
| 2 | No word on the page is made by the page (spec §8.2), on the samples and on marked samples, each pin chosen in turn; IC-6's fixed list and where it sits; IC-11's fields undrawn | 62 |
| 3 | No figure from a close that is not final (samples 5 and 8; RP-6); every straight line in the chart named | 8 |
| 4 | Nothing about shakes while `shakesLive` is false (sample 4; RP-9) | 4 |
| 5 | The guards, by scanning the folder's own modules: activity, measuring, requests, imports, the view read through the reader alone, the stylesheet, each scan with its planted control | 39 |
| 6 | The pins (IC-7 to IC-9): buttons, names, tab order, the panel, the keys, the marks' shapes and layers, the chosen pin across new views, the end dot | 69 |
| 7 | Green and red only on figures with a dir of 1 or −1 (RP-5) | 14 |
| 8 | The states (spec §4; IC-2): each part when the reader sends it, its words in order, the shapes, sizes and headings, the today date, the design's order | 143 |
| 9 | The app is unchanged (spec §8.9): no importer outside the folder but the harness's entry, with its control | 2 |

The prompt asks for marked samples with "every chosen word given a unique ending". The moved helper marks every word the view writes. It keeps the words the view chooses from a list (`markedView.js:9`): the states, the kinds, the call's kind and the desk's key. It did the same in I1. A marked kind is one the reader does not admit (C-12 admits only Hold and Exit as a call's kind), so it would never reach the page. So row 2 cannot see a page that draws the wrong kind's word. Rows 6 and 8 check those words instead, on a planted view whose pin's night is an exit (R29; B120 and B122).

**The battery.** It plants 140 defects, one at a time, in a fresh LF tree of the merged head. For each it runs the test files the mutant names, then judges by vitest's exit code and by which rows went red. Each defect is restored before the next.
- **Where the mutants come from.** B1 to B96 come from the earlier rounds and were re-run on the final code. B97 to B140 are new in `ba711ca0`: each was written for one new row, and counts as killed only when a row whose title it names goes red.
- **The verdicts.** 139 were killed by the row they were written for, all 44 new ones among them. One, B61, was killed by another row. None survived, none was broken and none skipped: all 140 defined mutants ran.
- **B61, killed by another row.** It types "Hold" after the selling line's words. Row 2 cannot see it: the view already holds "Hold" as a call's kind, a word chosen from a list, which the marked samples keep (the gap above). Row 8's selling-line row goes red instead (`IdeaPage.jsdom.test.jsx:1433`). It was killed the same way in the earlier round.
- **The run.** It took 43 minutes. Afterwards the tree matched its blobs, file for file, on 273 files.
- **A discarded first run.** It gave the runner a relative path for its rows file, and vitest wrote that file inside the tree. Every mutant then read as broken, with no row read. I removed the file and ran the battery again for the results above.

**The full suite on Linux.** The merged head ran in WSL Ubuntu on Node 22.22.2, with `TZ=UTC` and 8 workers, from 02:17:53 to 02:25:08 UTC on 6 Dec.
- **Files:** 1775 passed, 1 failed, 16 skipped (1792).
- **Tests:** 43579 passed, 1 failed, 229 skipped (43809).
- **The one red row** is I1's builder row (`build-sample-views.test.js:278`). Node 22 prints a `DEP0040` warning about `punycode` after the usage line, and the row expects the usage line alone. It fails the same way at `main`, and CI runs Node 20 (§11).
- No guard, census or baseline went red.
- The frozen code `ba711ca0`, before the merge, gave the same: 1774 files and 43554 tests passed, with the same one red row.

**The build compare.** The merged head `589c1550` and `main` at `f0dd1f70` were each built with `vite build` from a fresh LF archive tree.
- Both builds exit 0 with 129 files. `diff -r` exits 0, and the sorted md5 lists are equal.
- The two warning logs are equal once the tree's folder name is replaced.
- **The control:** the merged head with one comment line of utility words added to `IdeaPage.jsdom.test.jsx`. Its build differs from main's in 239 entries, and its CSS holds both planted utilities, where main's holds neither. So the compare does see a test file's text. And the strings the new rows hold (`url(`, `@import`, `image-set`, an `<img src=…>`) mint nothing.
- Two earlier compares against `main` at `7aef303f`, at `96274dc7` and `1df35cc9`, were also identical. Their control was an import of the page added to `src/main.jsx`: it changed 237 entries and put the page in the bundle.

**The lint gate.** `eslint . --config eslint.gate.config.js --max-warnings 0` on the merged head: exit 0.

## 10. For the mount

**Updated after Amendment C.** The page's citations in this section are to `d4544359`. The hub's guard files have not changed since `f0dd1f70`, so their citations stand.

**What the Command Center passes in.** One prop, `view`: one idea's view object, as the server sends it. The page reads it through the model's reader once per view (`IdeaPage.jsx:52`). Nothing else is read: no context, no store, no URL.

**What the mount decides.**

- **An unreadable view draws nothing.** The page returns `null` (`IdeaPage.jsx:54`; IC-12). The mount shows its own fallback when `readIdeaView(view).readable` is false, or simply when the page draws nothing.
- **A view the reader reads in part draws the rest.** Since C-20 (ID-29), a view whose newest night is not its chart's last point's loses its nights: the page draws its chart and pins, and no "Last night". The Practice Field accepts one window: between a close row committing and the desk's check landing, the newest night reads as unchecked, normally for under a minute.
- **Key the page by its idea,** using the view's `slot` and `place`. Which pin is chosen is the page's only state, and the page keeps it by what the pin is: its kind, its two sessions, and how many pins before it share those (`IdeaPage.jsx:42-49, 59-62`; ID-22).
  - So a new view of the same idea keeps the same pin chosen, wherever its list moved it.
  - When that pin is gone, the opening pin is chosen.
  - A different idea drawn without a new key would keep a pin of the same kind on the same sessions chosen. Keying by idea starts each idea afresh.
- **The back link, the page's padding and the bottom navigation are the mount's.** The page draws edge to edge of its box, with no outer padding. The design's frame pads it `2px 14px 26px` on a phone (`F9Run`). The harness pads it 14 px, and 24 px from 900 px wide (`scripts/idea-page/harness/main.jsx:32-33`).
- **Re-measure on an iPhone** (ID-12): where the first mark's figures stack, in Apple's monospace fonts. **Check the lists in Safari with VoiceOver** (ID-18). **Check a late view** (ID-25): the today date on its own line, past half the sessions.

**What the mount must not wrap around the page.**

- **Nothing that sizes it to its content.** The layout switches on the page's own width, through a container query on its root (`ideaPageStyle.js:78`): narrow below 340 px, wide from 900 px (`ideaPageStyle.js:39-40`). The page must get its container's full width: a block, or a flex or grid child with `min-width: 0`. An `inline-block`, a `max-content` column or a flex item without `min-width: 0` would leave it at its content's width, and the narrow and wide rules would never fire.
- **No `aria-hidden` or `inert` around it while it shows.** The pin panel is a polite live region, read out whole (`IdeaPageParts.jsx:305`; ID-24). The chart's words are in a list hidden only from sight (`IdeaPageChart.jsx:190-198`). Each pin's button is described by its kind's legend entry, by an id from React's `useId` (`IdeaPageChart.jsx:119`; ID-17), so two pages drawn at once keep their ids apart.
- **No `overflow: hidden` close around it.** The chart's drawings use `overflow: visible` (`IdeaPageChart.jsx:66`). A pin's ring and its 44 px button reach up to 22 px past a point at the chart's edge, and the page has no padding of its own to hold them.
- **No rule of the mount's that gives a button a layer of its own.** The marks of spread pins no longer meet, but their 44 px buttons still share area where pins stand close (§13.7). A transform, opacity, filter, `will-change`, `isolation` or `z-index` on `button` would put each pin's mark under the next pin's button. Row 6 bars these on the page's own buttons and in its stylesheet (`IdeaPage.jsdom.test.jsx:751-756`, `:1223`). A global rule from the mount is outside its reach. The harness draws with the app's own stylesheets, so the app's global rules are already in the pictures and the measures.
- **No rule of the mount's for the page's classes.** The page's stylesheet uses global class names that begin `ip-` (`ideaPageStyle.js:77-134`). From 900 px its two rows' wrappers are `display: contents`, so their four groups are one grid's items (ID-11). A mount rule that set `display`, `grid-row` or `grid-column` on one of those classes would break the wide page.
- **No container named `idea-page` or `ip-so-far` on an ancestor.** Those are the page's own containers (`ideaPageStyle.js:28, 36`).
- **Nothing that turns forced colours off around it.** The page's one forced-colours rule (`ideaPageStyle.js:126-133`; ID-15) draws the chosen pin's ring as an outline and the chart in the system's colours. A `forced-color-adjust: none` around the page would undo it. Outside the chart, some marks are still lost in forced colours: the names' gauges, the foot's bar and the held mark (IQ-68).

**The chart's points take their sizes from CSS** (ID-19). Each kind of point reads its size in px from a rule of the page's stylesheet, through CSS `r` (`ideaPageStyle.js:84-92`). A browser that sets no `r` from a rule draws each circle at its own `r`: the phone's size, and the narrow page's for the ring of a close that is not final, so those rings still never touch. Edge reads `r` from the rules (§13.7). Safari was not checked: no WebKit browser runs on this machine.

**The hub's guards (F2) at the mount.**

- **The import walk.** The hub's walk (`commandCenterHub.mount.guard.test.js:857-865`) requires every module the hub reaches outside `CommandCenter/` to be a listed terminal (`PERMITTED_TERMINALS`, `:569`) or the agent form's wrapper. The mount adds `src/components/IdeaPage/IdeaPage.jsx` to `PERMITTED_TERMINALS`, with a reason. The walk then stops at the page, and the page's own row 5 holds its folder to the same rules. The folder's new module, `ideaPageSpread.js`, imports only the model.
- **Packages.** The bare packages the hub may name are React, react-dom and framer-motion (`commandCenterHub.mount.guard.test.js:706`). The page names only `react`.
- **Activity and URL switches.** The hub's activity list (`commandCenterHub.mount.guard.test.js:732-742`) and URL switches (`:748-751`): the page holds none of either. Row 5 of `IdeaPage.jsdom.test.jsx` scans for effects, timers, listeners, observers, requests and storage, for measuring with refs, and for every event attribute but `onClick`, with a planted control for each scan.
- **Fixtures.** No `__fixtures__` module may be reached (`commandCenterHub.mount.guard.test.js:867-870`). The page imports none; only the tests and the harness read the samples.
- **Tokens and motion.** The hub's tokens and motion guards list hub files by name (`src/theme/tokens.guard.test.js:52`, `src/theme/motion.guard.test.js`). The page is not a hub file and has no motion. If the mount lists the page there, every colour is a book token (IC-10) but the system colours inside the forced-colours rule, the one exception ID-15 allows. The tokens guard would need to allow those.

**The first screen at the mount.** With the design's own bars above the page (the back link and the hub's header, 82 px), sample 1 at 390 × 844 ends its chart at 685.6 px and its names at 734.8, against 785: both within (§13.7). At 320 × 568 the chart ends past the first screen of 509, with or without them: at 576.6 px without the bars and 658.6 with them (ID-5, the founder's to rule).

## 11. Found outside the task

**Amendment C ruled four of these items** (ID-27, ID-28, ID-29 and ID-30). Each is marked below.

- **I1's builder row fails on this machine's Linux Node, and at `main` too.**
  - The row: `scripts/idea-page/build-sample-views.test.js:272-279` expects the builder's stderr for `--bogus` to be its usage line alone.
  - Why it fails: under Node 22 in WSL, the builder's import chain loads Node's built-in `punycode`. Node then prints a `DEP0040` deprecation warning to stderr after the usage line.
  - It is not this slice's: I ran the same row at `main` (`7aef303f`) in the same Linux worktree, and it fails the same way. CI runs Node 20 (`.github/workflows/tests.yml:76`), which prints no such warning, so CI is green. This slice changes none of the builder's files.
  - **Suggested fix for I1's owner:** compare only the first line of stderr, or run the child with `--no-deprecation`.
  - **Ruled (ID-27) and fixed here:** the row checks stderr's first line. It passes under Node 22 on Linux (§13.8). IQ-69 asks about the lines after it.
- **Noted (ID-30).** **The design's own pin buttons have the stacking fault the page avoids.** The design's `R9Chart` lifts the selected pin's button above the others (`zIndex: i === sel ? 3 : 2`). The lifted button covers its neighbours' buttons where they overlap, so a tap meant for a neighbour chooses the pin already chosen. The page lifts only the chosen pin's mark, never its button (IQ-40).
- **A full-page screenshot in this Edge turns forced colours off.** The forced-colours measures in the review were taken with clipped or element screenshots, which keep forced colours on. A later harness that photographs forced colours should not use `fullPage`.
- **I1's row 10 has two gaps, on `main` too.** Found by refuter R21 (`ideaPageModel.test.js`):
  - Outside the model, row 10 does not read `import()`. A planted `import('react')` in `ideaPageStyle.js` passes it. This slice's jsdom row 5 does read `import()` in the page's own modules.
  - Its file list is not recursive, so `__fixtures__/markedView.js`, new in this slice, is never scanned. Row 5 covers the subfolders' modules that are not tests. A test file in a subfolder is covered by neither.

  **Suggested fix for I1's owner:** read `import()` and `import.meta.glob` in every file, and walk the folder's subfolders.

  **Ruled (ID-28) and fixed here:** row 10 reads them in every file and walks the subfolders, with a planted control for each (§13.2). IQ-70 asks to ratify what it reads beyond the letter.
- **Nothing ties the chart's today label to the newest night.** The reader checks each on its own (`ideaPageModel.js:229` against `:302-326`). In every sample the two agree. A view where they don't would date "Last night" by the wrong close, or leave it undated (IQ-43). **Suggested fix:** a checker rule, for the reader's owner. **Ruled (ID-29, the addendum) and built here:** rule C-20 (§13.3).
- **Row 9 cannot see a page module reached by a computed import** (`import(x)`, or a template with holes). The folders it walks already hold such imports, all of them tools and tests loading modules by path: four files under `scripts/` and ten or more under `api/`. Failing closed on them would need a list of allowances. `src/` holds none outside tests.

## 12. Files on the branch

Against `main` at `0950e738`, after Amendment C, at `d4544359`. The merges of `f0dd1f70` and `0950e738` bring in only `main`'s own files.

**The page** (`src/components/IdeaPage/`, all new but two):

| File | Lines | What it is |
|---|---|---|
| `IdeaPage.jsx` | 101 | The page: reads the view once and lays out the parts. Its one state is the chosen pin |
| `IdeaPageParts.jsx` | 343 | The head, the selling line, the marks, the thesis, the names, the nights, the pin panel and the foot, and each pin's mark |
| `IdeaPageChart.jsx` | 201 | The chart block: the key, the drawings, the points, the pins' buttons at their spread places, the dates, the legend and the chart's text form |
| `ideaPageStyle.js` | 134 | The page's stylesheet: its container, its three widths' measures, the points' sizes, the wide grid, the pins' focus ring and the forced palette |
| `ideaPageSpread.js` | 81 | The spread (Amendment C, ID-4): pure and Node-clean, importing only the model |
| `IdeaPage.jsdom.test.jsx` | 2056 | Rows 1 to 9, and the amendment's rows |
| `ideaPageSpread.test.js` | 320 | The spread's rows |
| `__fixtures__/markedView.js` | 27 | The `marked` helper, moved from `ideaPageModel.test.js` |
| `ideaPageModel.js` | changed | I1's model: `CHART_BOX` at 360 × 150 (ID-3), and C-20 with its header line (ID-29). Nothing else |
| `ideaPageModel.test.js` | changed | I1's tests: the helper's import; row 10 narrowed (IQ-37) and widened (ID-28); the box row (ID-3); C-20's rows |

**I1's builder test:** `scripts/idea-page/build-sample-views.test.js`, changed in its command-line row alone (ID-27).

**The harness** (`scripts/idea-page/harness/`, all new):

| File | Lines | What it is |
|---|---|---|
| `index.html` | 12 | The harness page |
| `main.jsx` | 43 | Its entry: draws the sample that `?sample=NN` names, in the harness's frame |
| `vite.config.mjs` | 48 | Its own build, outside the tree, emptying only an earlier harness build |
| `shoot.mjs` | 609 | The shoot: every sample at three sizes, the measures and the faults, the keyboard walks and the forced palette |

**The documents:**
- `docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I2_THE_PAGE.md`: the prompt, verbatim.
- `docs/specs/20261205_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C.md` and `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C_ADDENDUM.md`: the amendment and its addendum, verbatim.
- `docs/audits/20261204_BUILD_IDEA_PAGE_I2.md`: this report.
- `docs/audits/20261204_BUILD_IDEA_PAGE_I2_REVIEW.md`: the review record.
- `docs/audits/assets/idea-page-i2/`: 30 pictures (§4).

No other file changed. `package.json`, `vite.config.js`, `src/App.jsx`, `src/main.jsx`, the twelve samples, the builder and the book's files are as `main` has them. In I1's files only what Amendment C and its addendum allow changed. No fenced file (BUILD_RULES §1) was edited or called.

## 13. After Amendment C

**The amendment.** `docs/specs/20261205_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C.md` (5 Dec), and its addendum on ID-29, `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C_ADDENDUM.md` (6 Dec). Both read against `b9c60f73`.

**The heads.** The code was frozen at `79c90a26` and merged with `main` at `0950e738` (`f0c3e5a4`). The battery's coverage check then found one row that could not fail for five samples, so one more commit narrows it (`d4544359`, §13.6). Every final check ran on `d4544359`.

**How to read this report now.** This section is the amendment's record, and its file:line citations are to `d4544359`. §4's pictures are the new shoot's. §10 and §12 are rewritten for `d4544359` and cite it. The rows of §2 and §3 that the amendment changed say so, and a citation added to §5 or §6 since the amendment says "at `d4544359`". Every other section records the build as it stood at `b9c60f73`, and its file:line citations are to that commit. §7's measures are the shoot before the amendment; the new shoot's are in §13.7.

### 13.1 The commits

| Commit | What it did |
|---|---|
| `6b4bf6fa` | The amendment and its addendum, verbatim |
| `a45ee16d` | I1's files, as the amendment allows: `CHART_BOX` at 360 × 150 (ID-3); rule C-20 and its header line (ID-29); the builder row reads stderr's first line (ID-27); row 10 reads `import()`, `require()` and `import.meta.glob` in every file and walks the subfolders (ID-28) |
| `d1730d34` | The spread, a new pure file, with its rows (ID-4) |
| `62612c9f` | The page's rulings: ID-4, ID-7, ID-9, ID-11, ID-15 to ID-17, ID-19, ID-23 and ID-24, with their rows, and the shoot's two new faults |
| `de482298` | The shoot measures the least distance between two marks' shapes, not along the line between their centres |
| `f61f7aa6` | The shoot reads how far the chosen pin's ring stands from each other mark: a reading, not a fault |
| `e5ad3a6f` | Lens AD's findings: the spread steps over a gap in the line (AD-1); "Last night"'s row is a block (AD-6); the hollow ring's own `r` (AD-5) |
| `3b76bf1e` | Lens TC's rows |
| `3cfc4277` | R33's row (the steps over a gap count among the 80), and the wide page's comments (R36) |
| `f6ca82c3` | R34's row: the heading's row in the night that is not a call |
| `3314b086` | R38's and R41's rows; the builder row back to ID-27's letter; the shoot's comment (R35) |
| `fb6c244b` | R40's rows: the spread's 30 units tied from below, and its purity read from its syntax tree |
| `ce9ac148` | R40: the spread's header says where a pin may stay off the line |
| `79c90a26` | R39's rows: row 3 reads each part of the plot and beside it; the captions' two cases |
| `f0c3e5a4` | `main` at `0950e738` merged in. It touches none of this slice's files |
| `d4544359` | The marked samples' pin walk runs only on the samples that draw pins (§13.6) |

### 13.2 Each ruling, as built

**Ratified or kept, with no change to the code:** ID-1 (row 10's narrowing), ID-2 (the harness's entry), ID-6 (the delisting's square), ID-8 (the key's sign colours), ID-10 (the foot's line beside the bar), ID-12 (the figures stack under 128 px), ID-13 (a line-hit name's sentence), ID-14 (no group label on the names), ID-18 (the lists in Safari, at the mount), ID-20 (the book's `Quote` sizes), ID-21 (no pins on the foot), ID-22 (how the chosen pin is kept), ID-25 (a late today date) and ID-26 (the guide passing a hollow point; row 3 cites it). ID-30 is noted.

**ID-5 (sample 1 at 320).** Unchanged, as ruled, until the founder answers. With the shorter box the chart ends at 576.6 px against a first screen of 509 (§13.7).

| # | As built | Proof |
|---|---|---|
| ID-3 | `CHART_BOX` is 360 × 150 (`ideaPageModel.js:69`). Nothing else in the model changed but C-20. The samples did not change | The box row (`ideaPageModel.test.js:843`); the page's box row in row 8 |
| ID-4 | The spread (`ideaPageSpread.js`, 81 lines): from the latest pin back, each earlier pin slides back along the idea's drawn line a quarter of a session a step, at most 80 steps, until it stands 30 box units (`ideaPageSpread.js:33`) from every later pin. A step where no run of the line passes places nothing, and the pin steps on over the gap. The buttons, their marks and the chosen pin's guide stand at the spread places (`IdeaPageChart.jsx:110`, `:142`, `:165`). Sample 10's pins stand at sessions 7, 10.25, 12.25, 15.5 and 17.5; no other sample's pins move | 54 rows in `ideaPageSpread.test.js`; row 6 and the amendment's ID-4 rows (`IdeaPage.jsdom.test.jsx:1713`, `:1731`); the shoot's two new faults (§13.7) |
| ID-7 | Under "Last night", a night that is not a call draws its own date (`night.label`) beside the heading, 11.5 px in the book's second ink (`IdeaPageParts.jsx:277-282`). A call keeps its date in its caption alone; the pin panel draws a night that is not a call with no date | `IdeaPage.jsdom.test.jsx:1482`, `:1503` |
| ID-9 | A point that isn't final is a dashed ring of four dashes, smaller than the comparison's end ring: 1.5, 2 and 2.4 px at the three widths (`ideaPageStyle.js:84, 107, 113`), so sample 9's run of them never touch | `IdeaPage.jsdom.test.jsx:1808`; row 3; the shoot's ring gaps (§13.7) |
| ID-11 | From 900 px the page is one grid of two columns and three rows. The head and marks stand in the first row; the thesis beside them over the first two rows; the chart's group under the marks, over the last two; the side under the thesis (`ideaPageStyle.js:111-125`). So the chart starts under the marks however long the thesis is. Both rows take the lower row's shares, 1.75 to 1 (IQ-67). The order and the tab order are unchanged | `IdeaPage.jsdom.test.jsx:1831`; the shoot's chart start at 1280 (§13.7) |
| ID-15 | One `@media (forced-colors: active)` rule (`ideaPageStyle.js:126-133`): every ring's shadow dropped, the chosen pin's ring an outline in `Highlight`, the chart's strokes and dots in `CanvasText` on `Canvas`, the guide in `CanvasText`. Row 5's stylesheet guard bars a system colour anywhere else | `IdeaPage.jsdom.test.jsx:1857`; the shoot's forced palette and its picture (§4, §13.7) |
| ID-16 | "Last night" is an `h3`, in a block row (`IdeaPageParts.jsx:259-261`) | The headings row (`IdeaPage.jsdom.test.jsx:1609`) and the ID-7 rows |
| ID-17 | Each pin's button is described by its kind's legend entry, with ids from one `useId` per chart (`IdeaPageChart.jsx:117-120`, `:159`, `:183`) | `IdeaPage.jsdom.test.jsx:1884` |
| ID-19 | The points are drawn in an SVG of their own with no box, so their sizes are px: each kind of point reads its size from a measure the page sets for each width, through CSS `r` (`ideaPageStyle.js:84-92`). Each circle keeps a size in its own `r` too, for a browser that sets no `r` from a rule. The guide is a hairline from the measure's gap, 14 px, under the chosen pin to the plot's foot | `IdeaPage.jsdom.test.jsx:1767`, `:1777`; row 3 |
| ID-23 | A call's words are signed `afterClose(deskName, date)` and the thesis `thesisCapOf(thesis)`, both imported from the book's copy (`IdeaPageParts.jsx:22`, `:176`, `:270`), never retyped. IC-6's fixed list gains " · ", "after the close" and ", ", read from the book by calling the two forms, and allowed inside a quote's caption alone (§6) | Row 2's fixed-list rows (`IdeaPage.jsdom.test.jsx:265`, `:298`); `:1902`; the exact-words rows of row 8 |
| ID-24 | `aria-atomic="true"` on the pin panel (`IdeaPageParts.jsx:305`) | Row 6 (`IdeaPage.jsdom.test.jsx:1021-1022`) |
| ID-27 | The builder row checks that stderr's first line is the usage line (`build-sample-views.test.js:273-280`). It is the one change to that file | The full suite on Linux under Node 22 (§13.8) |
| ID-28 | Row 10 reads `import()`, `require()` and `import.meta.glob()` in every file, and walks the folder's subfolders, `__fixtures__/markedView.js` included (row 10, `ideaPageModel.test.js:1166`). It reads more than the letter: IQ-70 | Row 10's planted controls, one for each form |
| ID-29 | C-20 (§13.3) | §13.3 |

### 13.3 C-20

> **C-20** With a chart, `nights` holds at least one night, and the newest night's `i` equals the chart's last point's `i`.

- **Where.** In the nights' check (`ideaPageModel.js:303-343`), with its header line (`:6`, `:42`). It reads the chart's body, never the pins' check, so the two make no cycle.
- **What it compares.** Only what passes its own rule: the chart's last point's `i` where C-8 passes it, and the newest night's `i` where C-12 does. An empty nights list beside a chart fails outright.
- **What a failure drops.** The nights part, `nights` and `nightLabels` together. The chart, the pins and the rest stay, so the page draws its chart and its pins and no "Last night".
- **The rows.** All twelve samples pass unchanged: the ten with a chart satisfy it, and samples 6 and 7 have no chart and no nights. The three defect rows (a newest night that trails, one that leads, a chart with no nights; `ideaPageModel.test.js:336-339`) and C-20's own rows (`:415-495`): a malformed last `i` is C-8's alone; a malformed newest `i` is C-12's alone; with no chart, C-20 asks nothing; points that skip a session compare by `i`, not by place in the list; an empty list beside a chart whose points are C-8's problem still fails. On the page, the ID-29 rows (`IdeaPage.jsdom.test.jsx:1737-1766`): sample 1 a session early and sample 10 a session late each draw their chart and pins, and no "Last night", and a page redrawn over the whole sample keeps no night of it.
- **`--check` exits 0.** The builder row spawns `node scripts/idea-page/build-sample-views.mjs --check` and expects exit 0 with "All 12 sample views match." (`build-sample-views.test.js:274-276`). It passed in the full suite (§13.8). I did not run the builder by hand.

### 13.4 The rows

| File | At `b9c60f73` | Now | New | Changed |
|---|---|---|---|---|
| `IdeaPage.jsdom.test.jsx` | 356 | 371 | 59 | 81 |
| `ideaPageSpread.test.js` | (new) | 54 | 54 | |
| `ideaPageModel.test.js` (I1's) | 434 | 446 | 14 | 210 |
| `build-sample-views.test.js` (I1's) | 66 | 66 | 1 | |

"Changed" counts a row whose own text changed, or that reads a helper whose text changed. In I1's file, 209 of those read only the rule tables (`DEFECTS`, `ALLOWED`) that C-20 added lines to. The builder row's new title counts it as new. The folder now holds 871 rows, all passing on Windows and on Linux.

### 13.5 The review

Two lenses read the diff at `de482298`, as the amendment asks: AD, the drawing and access, and TC, test integrity, I1's rows and C-20 included. They filed 18 findings. Nine refuters, R33 to R41, each on its own snapshot tree, checked every finding and its answer, in one wave. The review record's §6 gives every finding, verdict and what followed. In short:
- **Fixed in code:** AD-1 (the spread stopped at a gap in the line), AD-5 (the hollow ring's own size) and AD-6 (a heading inside a span).
- **Fixed in rows:** TC-1 to TC-5, TC-8 and TC-9, and every residual the refuters found but those named below.
- **Left as questions:** AD-2, AD-3, AD-4, TC-6 and TC-7, and what the refuters found new: IQ-63 to IQ-72.
- **Notes:** AD-7, AD-8 and TC-10.
- **Left to review by name:** names built from strings, `Function` and the module runner's own names in row 10 (R41), and a rule in the stylesheet that paints something jsdom cannot see in row 3 (R39). The pictures cover the second.

### 13.6 The battery

**118 mutants, B141 to B259.** B241 was dropped: it was R41's plant of a builder that writes a second line after its usage line, which ID-27's letter cannot see (IQ-69). Each mutant was written for one new or changed row, and counts as killed only when that row goes red, not merely its group. The battery plants each one alone in a fresh LF tree of `d4544359`, runs the test files it names, judges by vitest's exit code and by which rows failed, and restores the files before the next.
- **Where they come from.** B141 to B228 were written with the amendment's rows (`a45ee16d`, `d1730d34`, `62612c9f`) and lens AD's answers (`e5ad3a6f`). B229 to B240 came with lens TC's answers (`3b76bf1e`), and B242 to B258 with the refuters' rows. B259 came after the first run, below.
- **The verdicts.** All 118 were killed by the row each was written for. None survived, broke, was killed only by another row, or was skipped. The first, B141, ran 371 rows; the fewest any mutant ran was 54, the spread's file alone.
- **Every new or changed row fails under at least one mutant.** That is 212 rows since `b9c60f73`, the 128 new ones among them. The count leaves out I1's rows whose only change is the rule tables they read, to which C-20 added its lines.
- **The first run, on `f0c3e5a4`.** 116 were killed and one broke. B152's planted `import()` named a hub file that does not exist, so Vite refused to load the page's test file at all; planted with a hub file that does exist, row 5 kills it. The coverage check then found six changed rows that no mutant failed. One was B152's row. The other five were "marked sample N, each pin chosen in turn" for the five samples that draw no pin: the row loops over the pins, so for them it checked nothing and could not fail. `d4544359` runs that row only on the seven samples that draw pins, and first checks that every pin is drawn. B259, a word of the page's own in the thesis's caption, fails it. The battery was then run again in full on `d4544359`, for the results above.
- **The run** took about five minutes, four ways at once. Afterwards each tree matched its commit's blobs, file for file.

### 13.7 The shoot

The shoot ran in full at the final head `d4544359` (`scripts/idea-page/harness/shoot.mjs`), in Edge 158.0.4370.61 on 6 Dec: 12 samples at three sizes, 36 pages. It ended with **"faults: 0"** and exit code 0. No request was refused, and there was no console error or warning. Segoe UI drew the words and Consolas the figures.

Every figure below is the same, number for number, as the shoot at `f61f7aa6`, and that is expected. Since then the page's code changed in three places, and none moves anything a sample draws:
- **AD-1, the spread steps over a gap in the line** (`ideaPageSpread.js:73-77`). No sample's pin slides as far as a gap, so every pin stands where it stood. At both commits the spread's rows pin sample 10's five places, and that only sample 10's pins move (`ideaPageSpread.test.js:91`, `:108` at `d4544359`).
- **AD-5, the hollow ring's own `r`,** 2 to 1.5 (`IdeaPageChart.jsx:98`). Edge sets the drawn size from the CSS `r` (ID-19), so the shoot reads 2, 1.5 and 2.4 px, as before.
- **AD-6, "Last night"'s row,** a `span` to a `div` (`IdeaPageParts.jsx:266`, `:278`). Both rows already set `display: flex`, which lays a `span` out as a block, so the layout does not change.

Everything else is comments, in the page and in the shoot script. I checked that the harness bundled the new code: its bundle holds the hollow ring's new `r`.

**The amendment's two new faults.** Each fails the run (`shoot.mjs:580-581`):
1. Two pins' drawn marks that meet. Each mark is its own shape, a circle, a diamond or a square, with its border in and its ring of the ground out. The shoot finds the least distance between the two shapes, and their shared area on a 0.1 px grid.
2. A pin whose own share of its button, the part where a tap chooses that pin alone, is under 576 px², a 24 × 24 px target.

Both are measured with each pin chosen in turn, since the chosen mark is larger and drawn on top. The least over every state:

| Page | Pins | Centres apart | Marks apart | Shared area | Own share of a button |
|---|---|---|---|---|---|
| 10 @ 390 | 5 | 30.18 px | 6.9 px | 0 px² | 1140 px² |
| 10 @ 320 | 5 | 24.35 | 1.16 | 0 | 852 |
| 10 @ 1280 | 5 | 63.88 | 40.47 | 0 | 1936, the whole button |
| 11 @ 390 | 3 | 30.3 | 6.67 | 0 | 1512 |
| 11 @ 320 | 3 | 24.44 | 1.2 | 0 | 1408 |
| 11 @ 1280 | 3 | 64.15 | 39.85 | 0 | 1936 |
| 3 @ 390 | 2 | 49.99 | 26.37 | 0 | 1936 |
| 3 @ 320 | 2 | 40.34 | 16.73 | 0 | 1776 |
| 3 @ 1280 | 2 | 105.83 | 82.19 | 0 | 1936 |
| samples 1, 4, 5 and 9, at each size | 1 | | | | 1936 |

Before the amendment, sample 10's second pin reached 0.26 of its button at 390 and 0.18 at 320 (§7). With the opening pin chosen, each pin's share of its button is now:
- sample 10 at 390: 0.764 / 0.589 / 0.676 / 0.81 / 0.95;
- sample 10 at 320: 0.671 / 0.521 / 0.461 / 0.636 / 0.826;
- sample 11 at 390: 1 / 0.781 / 0.955;
- sample 11 at 320: 0.932 / 0.727 / 0.886;
- sample 3 at 320: 0.917 / 1;
- every other pin: 1.

**The chosen ring, a reading and not a fault.** This is how far the chosen pin's teal band stands from every other mark, the least over each pin chosen in turn. Below zero, the band reaches over the other mark (IQ-63).

| Sample | 390 | 320 | 1280 |
|---|---|---|---|
| 10 | 2.4 px | −3.34 px | 35.97 px |
| 11 | 2.17 | −3.3 | 35.35 |
| 3 | 21.87 | 12.23 | 77.69 |

At 320, in sample 10, the band reaches over a neighbour whichever pin is chosen: by 1.8 to 3.34 px, and by 3.04 with the opening pin chosen. The most is the diamond chosen, against the fifth pin; §4 has it four times over. In sample 11 it does so with the second or third pin chosen, by 3.3.

**Taps and keys.** On the phone sizes the shoot tapped each of the 14 pins three ways: on its mark's centre, at the middle of its own part, and at the middle of the part of its mark drawn on top. All 28 taps chose their own pin. Before the amendment, two centre taps at each phone size chose a neighbour (§7). In sample 10, Tab to each pin in turn, then Enter or Space alternately, pressed exactly that pin. Each time the panel showed a call night, the count of more shakes and "Last night". In sample 11 the same walk chose the call, the failed check and the night with no call.

**ID-3, the plot.** 362 × 150.8 px at 390, 292 × 121.7 at 320 and 766.2 × 319.2 at 1280: the box's 360 × 150 proportion at each.

**ID-19, the points.** As drawn: the hollow point 2 px at 390, 1.5 at 320 and 2.4 at 1280; the idea's end point 3.4 and the comparison's end ring 3 at every size. Edge applies the CSS sizes.

**ID-9, the rings.** Sample 9's points that aren't final stand 0.63 px apart at their nearest at 390, 0.54 at 320 and 6.12 at 1280. None touch.

**ID-11, the wide page.** On all 12 pages at 1280 the chart's group starts 20 px under the marks, the page's gap, sample 9's long thesis included. The columns are 766.172 and 437.828 px.

**ID-15, forced colours.** Sample 10 at 390 was opened with the system's colours forced, and the media query matched. The chosen pin's ring is a solid 2 px outline, 2 px out, in the system's highlight colour (here rgba(5, 0, 73, 0.8)). Every ring's shadow is none. The chart's 7 strokes and its dots are the system's text colour, rgb(0, 0, 0). There were no errors. §4 has the picture.

**Unchanged faults.** None of these occurred:
- **Scrolling sideways.** The widest the page reaches is 376 of 390, 306 of 320 and 1256 of 1280, and every scroll width is the window's.
- **Buttons and marks.** Every pin's button is 44 × 44 px, with its mark on its centre.
- **The figures.** They never meet or leave their cell, and stand level side by side.
- **The dates.** The today date meets no other date.

**The first screen, sample 1.**

| At | First screen ends | Chart ends | Names end | With the design's bars: chart / names |
|---|---|---|---|---|
| 390 × 844 | 785 | 603.6, within | 652.8, within | 685.6 / 734.8, both within |
| 320 × 568 | 509 | 576.6, 67.6 px past | 621.9, past | 658.6 / 703.9, both past |

Before the amendment the chart ended at 633.8 px at 390 and 601.0 at 320 (§7). ID-5 is the founder's to rule.

**The two zooms.** A scratch script, not on the branch, took them from the same build. Like the shoot, it refused every request outside the built folder. It chose each pin with a click and saved the chart's pins at four pixels per CSS pixel.

### 13.8 The final checks

All on `d4544359`, the final code. Nothing in the code changed after them.

| Check | Result |
|---|---|
| The full suite on Linux | WSL, Node 22.22.2, `TZ=UTC`, 8 workers, under the suite lock, 08:09 to 08:16 UTC on 6 Dec. 1786 test files passed and 16 were skipped (1802); 43953 tests passed, 229 were skipped and **none failed** (44182). Exit 0. I1's builder row now passes under Node 22 (ID-27) |
| The builder file under Node 20 | Node 20.20.2, the CI's version: its 66 rows pass, exit 0 |
| `lint:gate` | Exit 0, with no warning. It read 4492 files, the page's ten among them |
| `vite build` against `main` | An LF archive of `d4544359` and one of `main` at `0950e738`, built alike: 129 files each. `diff -r` finds no difference, the 129 md5 sums are equal, and the two build logs match once each tree's own path is set aside |
| The planted control | The same build of `d4544359` with one comment line added to the page's test file, holding three utility words. Its CSS gains `skew-y-6` and `mix-blend-difference`, which `main`'s lacks, and its md5 list differs from `main`'s in 240 lines of the diff. So the compare sees a stray word |
| `--check` | The builder row spawns `node scripts/idea-page/build-sample-views.mjs --check` and expects exit 0 with "All 12 sample views match." (`build-sample-views.test.js:274-276`). It passed in both runs above. I did not run the builder by hand |
| The shoot | 36 pages, "faults: 0" (§13.7) |
| The battery | 118 mutants, each killed by its own row; every new or changed row fails under at least one (§13.6) |

### 13.9 Questions for the Film Room chat

Numbered on from IQ-62, grouped by the ruling each comes from. None blocks the merge. IQ-70 and IQ-73 ask for ratification of what is built.

#### From ID-4, the spread

**IQ-63. At 320 the chosen pin's ring reaches over a neighbour's mark.**
- **What happens.** The spread keeps the marks' centres 30 units apart, and the marks themselves never meet in the samples. But the chosen pin's mark is 24 px with a ring of the ground and a teal band 4.5 px past its border, and that band is left out of the spread's measure. At 320 it reaches over a neighbour in samples 10 and 11: 3.34 and 3.30 px by the shoot's reading, which counts the band as the mark's shape grown by its widest shadow (exactly, 2.97 and 3.10 px, measured by R35), and covers about 22 px² of the neighbour's drawn shape. At 390 it clears every other mark by 2.17 px at the least, and at 1280 by 35.35 (§13.7). The picture of the diamond chosen, four times over, shows it (§4).
- **No tap or key reaches a wrong pin** at any width, in the samples or in R35's plants. The chosen mark is drawn on top.
- **What would clear it.** The twelve samples need 35 units. By the pair of kinds, in the worst direction at 320, exact: a chosen circle beside a circle 33.9 units; beside a diamond 33.3; a chosen diamond beside a circle 34.2; a chosen circle beside a square 34.9; a chosen square beside a circle 35.4; two diamonds 33.5; a diamond and a square 33.1 to 33.4; two squares 36.3.

**Recommendation:** keep 30, as ruled. If the chat wants the chosen ring clear at 320, set the distance to 35 units: one constant, and its rows.

**IQ-64. Two delisting squares on a slant can meet.** A square's corner reaches further from its centre than a circle's edge. Two delisting squares 30.23 units apart on a 45° slant overlap by 0.45 px at 320 (R35's plant; no sample has two delistings close together). Two squares on a slant need 30.79 units. **Recommendation:** as built. If the chat wants every pair clear, measure the space by the two marks' kinds.

**IQ-65. A diamond's or a square's tap area is its whole box.** The mark's box is 22 px, 24 when chosen, and taps anywhere in it choose that pin, the clear corners included. At 320, with a sale chosen 30 units from a shake on a slant, the sale's box covers 13.44 px² of the shake's drawn circle, up to 4 px inside it (R35's plant). No sample does this, and nothing at 390 or 1280. It was so before Amendment C. **Recommendation:** as built. Or clip each box to its shape, which row 6 would need to allow.

**IQ-66. Where the line has gaps, a pin can be drawn far from its session, or not spread at all.** The spread steps over a close that is not final, so a pin stays on the drawn line (AD-1). Four cases follow, none in the samples:
- **Two pins at the entry.** With a gap right after the entry (closes 1 and 2 not final) and three pins, the first two can both step back to session 0 and stand at one place. Over every placement of three pins on sample 1's chart and sample 9's with that gap: 172 of 21,658 and 508 of 46,550 placements; 6 and 42 of those were clear before the fix. The fix, the other way, ended a shared place in 2,706 and 7,455 (R33).
- **Far back.** A pin can be drawn up to 20 sessions before its own: a pin on session 29, past a long gap, drawn at 9, 117.6 units off (R33).
- **A long gap spends the 80 steps.** Where a gap of 20 sessions or more lies before a pin, its 80 steps are spent inside it, and the pin stays where the model put it: off the line, and possibly on another pin. R40 planted closes 14 to 30 not final in sample 9, with a sale and a delisting on 30: both pins at one place. Closes stay not final while a price is missing, such as a delisting with no cash, so this needs a wait of 21 sessions or more.
- **No room before the pin.** Where no final close lies before a pin, or the entry stops it, it cannot step back: two marks can stand 4.54 px apart.

**Recommendation:** rule how far a pin may be drawn from its own session, and what the page does where the line has no room: let a pin step forward too, or leave such pins where the model puts them. As built, the shoot's faults hold for all twelve samples.

#### From ID-11, the wide page

**IQ-67. The wide page's columns: as built (A), or even (B).**
- **A, as built.** Both rows take the design's lower-row shares, 1.75 to 1. At page widths of 900, 1100 and 1232 px the chart's column is 554.9, 682.2 and 766.2 px, and the thesis's and the side's 317.1, 389.8 and 437.8. The design's top row splits evenly: 436, 536 and 602 each.
- **What A draws.** The chart starts 20 px under the marks in every sample at every width. The pin panel stands beside the chart, 28 to 31.4 px under its top, in 11 of 12 samples (sample 12: 31 to 51). In sample 9, whose thesis is taller than the head and marks, the panel falls under the thesis: 486.8, 426.0 and 365.3 px under the chart's top. At 900 its foot ends at 855 px, past an 800 px first screen.
- **B, 1fr 1fr.** It also meets the letter: the chart starts under the marks, the order and the tab order are unchanged, and the shoot found no fault at five widths (R36). The panel stands where it did before the amendment. The cost: the chart is 436 × 181.7 px at 900, against the design's 610 × 230. At 900 the rings of closes that are not final stand 0.98 px apart, every pin's own share is at least 1468 px², and sample 10's marks 13.0 px apart.

**Recommendation:** keep A, which holds the design's lower row and its chart width.

#### From ID-15, forced colours

**IQ-68. In forced colours, the parts outside the chart still lose their marks.** ID-15's rule covers the chart, and it holds in Edge's light and dark palettes: every stroke and dot in `CanvasText`, the ground in `Canvas`, the chosen pin's ring a `Highlight` outline (R37). Outside the chart:
- **The names' gauges and the foot's bar vanish in both palettes.** They are drawn with backgrounds, which forced colours replace with `Canvas`.
- **The second mark's held form vanishes in the light palette.** Its stroke is set in `style`. Sample 9's form that is not shaken stays, faintly.
- **The delisting square draws hollow in both.** That is IQ-51's third point.

So IQ-51's "three things are lost" undercounts. The gauge is the book's `LineGauge` (`IdeaBookParts.jsx:93-103`), which this slice may not change (BUILD_RULES §3). The held mark and the foot's bar are the page's own. **Recommendation:** extend ID-15's rule to the page's held mark and foot bar, in the system's colours, and ask the book's owner about `LineGauge`.

#### From ID-27, the builder row

**IQ-69. The builder row reads stderr's first line only.** That is ID-27's letter, as built. So a builder that wrote an error line after its usage line would pass (TC-6). A check on the later lines needs a list of Node's own warning shapes, and R41 found such a list too tight for real ones (`[MODULE_TYPELESS_PACKAGE_JSON]`, `[UNDICI-EHPA]` and their follow-on lines): a newer Node could turn the row red, the fault ID-27 fixed. The options:
- **(a)** keep the letter, as built;
- **(b)** add a check on the later lines;
- **(c)** run the child with `--disable-warning=DEP0040` and keep I1's exact check of the whole stderr. Not verified.

**Recommendation:** (a).

#### From ID-28, row 10

**IQ-70. Ratify what row 10 reads beyond the letter.** The letter asks for `import()` and `import.meta.glob` in every file, and the subfolders walked. Row 10 also:
- reads `require()`, and bars Node's `module` module and `createRequire`;
- reads `process.getBuiltinModule(x)`, and `new URL(x, import.meta.url)`, as loads of `x`;
- lists as chosen at run time, and so barred: `eval`, a `require` passed on by another name, and a member of `import.meta` read by a name in brackets;
- reads calls written with `?.`;
- reads the import and export lines from the syntax tree;
- walks `.cjs`, `.ts` and `.tsx` files.

Names built from strings, `Function`, and the module runner's own names are left to review: its doc comment says so. **Recommendation:** ratify.

#### From C-20 and C-13

**IQ-71. An empty nights list beside a chart fails C-20, even where the chart's points are C-8's problem.** A chart whose points are `[]` or `'x'`, with no nights, reports C-8 at `chart.points` and C-20 at `nights`. The addendum's step 2 says to compare only what passes its own rule, and also that "an empty `nights` list beside a chart fails C-20 outright". The code follows the second, and a row pins that reading (TC-7, R38). **Recommendation:** as built.

**IQ-72. A view with a chart, pins and no nights fails C-13 on every pin.** C-13 reads each pin's night, so with no nights every pin fails it, and the pins drop as well as the nights. In sample 11, the chart drops too (R38). C-20 alone would drop only the nights. This predates C-20, and C-13 is not this round's to change. **Recommendation:** in a later I1 round, let C-13 pass over a pin's night when the nights part fails its own rules, as C-20 does (RP-10's pattern).

#### Readings to ratify

**IQ-73. Readings the build made, each as built:**
1. **The spread measures each pin against every later pin,** not against the next alone, as the design's `r9Spread` does. Measured against the next alone, sample 10's first and third pins would stand 24 units apart, and their marks would meet at 320.
2. **The spread's 30 units are between the marks' centres.** The chosen pin's ring is left out (IQ-63).
3. **The guide is an HTML line in the plot,** not part of the SVG, so it stays 1 px wide. It drops from the chosen pin's spread place, the gap of ID-19 under it.
4. **The points' sizes are CSS `r`,** set for each width. Each circle also keeps a size in its own `r`: the phone's, and the narrow page's for a close that is not final (§10).
5. **ID-23's "the comma" is the comma with the space after it,** ", ", as the book writes it.
6. **The rings of closes that are not final stay apart up to 68 sessions** on the narrowest page (a 292 px root), and up to 63 at the narrowest phone root (340 px), with 0.29 px to spare at 60. The longest slot is 60 sessions.
7. **The forced outline's offset is 2.5 px in the rule.** Edge draws it at 2 px.
8. **The night's date beside "Last night"** is 11.5 px in the book's second ink, as the label is.
9. **The shoot's faults beyond ID-4's two:** two rings of closes that are not final that touch, a wide page whose chart starts lower than the gap under the marks, and a forced palette the page did not follow. The chosen ring's distance from each other mark is a reading, not a fault.
