# The idea's page, running state — spec V1.1, Amendment C: rulings on slice I2's build report

**Date:** 5 Dec 2026 · **From:** the Film Room chat · **For:** the slice I2 build session, in the same session, on the same branch.
**Answers:** `docs/audits/20261204_BUILD_IDEA_PAGE_I2.md` §8 (IQ-37 to IQ-62) and §11. The founder approves these rulings by sending them.
**Commit, on the branch:** this file, verbatim, as `docs/specs/20261205_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C.md`.
**Read against:** the branch head `b9c60f73` (code `ba711ca0`, merged with `main` at `f0dd1f70`).

## The instruction

**Go, on the same branch and the same PR (#1168).** Apply the rulings below, re-take the pictures, and push. The PR stays a draft on Hold: Astra reviews the page from the new pictures, then the founder merges. Where a ruling here and the prompt or an earlier amendment disagree, this amendment wins.

The build and the review were careful work. The pictures show the page as the design meant it on a phone. Three things need changing before Astra sees it: the pins pile up on each other, the chart is too tall, and the desktop leaves a gap under the marks.

**What this amendment lifts.** The prompt barred changes to I1's files. This amendment allows exactly the four named in ID-3, ID-27 and ID-28, and no others. The samples and the checker's rules stay unchanged: `--check` must still exit 0.

## The rulings

### Ratified as built

| # | Question | Ruling |
|---|---|---|
| ID-1 | IQ-37: row 10 narrowed | **Ratified.** The prompt's letter was wrong: a React page could not pass I1's row 10 as it stood. Your narrowing keeps what row 10 was for, a model that runs in Node with no React. |
| ID-2 | IQ-38: the harness's entry imports the page | **Ratified,** as the one named exception. |
| ID-6 | IQ-42: the delisting's filled square, and the marks beside a left name's symbol | **Ratified, both.** |
| ID-8 | IQ-44: the key's figures coloured by sign | **Kept.** They match the first mark's figures (spec RP-5). |
| ID-10 | IQ-46: the foot's line beside the bar | **Ratified.** IC-5 governs. |
| ID-12 | IQ-48: the figures stack under 128 px | **Kept at 128.** No change to how the server writes money. Re-measure on an iPhone at the mount. |
| ID-13 | IQ-49: a line-hit name draws its sentence | **Ratified.** |
| ID-14 | IQ-50: no group label on the names | **Left out.** |
| ID-18 | IQ-54: the lists in Safari | **A check at the mount,** with VoiceOver. |
| ID-20 | IQ-56: the book's `Quote` sizes | **Kept.** The book's `Quote` stays unchanged. |
| ID-21 | IQ-57: no pins on the foot | **Left out.** The chart draws every pin. |
| ID-22 | IQ-58: how the chosen pin is kept | **As built.** If the view later gives each pin an id, key by that. |
| ID-25 | IQ-61: a late today date on its own line | **As built.** Check it with a late view at the mount. |
| ID-26 | IQ-62: the guide passing a hollow point | **As built.** It runs past the point, not to or from it. |

### Changes

| # | Question | Ruling |
|---|---|---|
| ID-3 | IQ-39: the chart's height | **Set `CHART_BOX` to 360 × 150,** the design's phone proportion. This is the one change allowed to `ideaPageModel.js`. Update the geometry rows that pin the old box (`ideaPageModel.test.js:742` and any others), and nothing else in the model. The samples are view data and don't change. |
| ID-4 | IQ-40: pins on neighbouring sessions overlap | **Spread the pins as the design does,** in a new pure, Node-clean file in the folder with its own rows. The design's `r9Spread` (in `R9Chart`'s module) slides an earlier pin back along the idea's line, a quarter-session at a time, until it stands a set distance from the next. So every pin stays on the drawn line. Use the model's units, with a distance of **30 box units**. At the narrow width that keeps the 24 px marks from touching (30 × 292 ÷ 360 ≈ 24 px). The button moves with its mark. The guide drops from the pin's spread point. Keyboard order and the chosen pin's identity (IQ-58) don't change. **The shoot gains two faults:** two pins' marks that meet; and a pin whose own share of its button is under 576 px² (24 × 24) at any size. Sample 10 must pass both at 320, 390 and 1280. |
| ID-5 | IQ-41: sample 1 at 320 × 568 | **The founder rules this.** Until the founder answers, keep IC-1's order: the chart starts on the first screen and ends below it at 320. Change nothing for it. |
| ID-7 | IQ-43: a night's label | **Adopted.** Draw `night.label` beside the "Last night" label for a night that is not a call. Change the two rows that require no date. |
| ID-9 | IQ-45: the point that isn't final | **Adopted.** Draw it as a smaller dashed ring, so it can't be taken for the comparison's end marker, and so rings in a run don't touch. |
| ID-11 | IQ-47: the band under the marks on a wide page | **Adopted.** On wide pages only, the thesis spans both rows (CSS `grid-row`), so the chart starts under the marks. The order and the tab order don't change. |
| ID-15 | IQ-51: forced colours | **Adopted.** Add a `@media (forced-colors: active)` rule: the chosen pin's ring becomes an outline, and the chart's strokes take the system's text colour. The system colours inside that one rule are the only exception to IC-10. |
| ID-16 | IQ-52: headings | **Adopted.** "Last night" becomes an `h3`. The rest stays as the design draws it. |
| ID-17 | IQ-53: a pin's kind for assistive technology | **Adopted.** Tie each pin's button to its legend entry with `aria-describedby`, with ids from `useId`. |
| ID-19 | IQ-55: dots and rings grow with the chart | **Adopted.** Set the radii and the guide's gap through CSS custom properties for each of the page's widths, so they hold the design's sizes in px. Nothing is measured. |
| ID-23 | IQ-59: how a quote is signed | **Sign quotes as the book and the hub do,** so the same night reads the same in both places (BUILD_RULES §9). Import `afterClose` and `thesisCapOf` from `ideaBookCopy.js:26` and `:66`, and never retype them. A call night is signed `afterClose(deskName, date)`. The thesis is signed `thesisCapOf(thesis)`. IC-6's fixed list gains the two forms' own words: " · ", "after the close" and the comma. Change the 45 rows with it. |
| ID-24 | IQ-60: the live region | **Adopted.** `aria-atomic="true"` on the pin panel. |

### Found outside the task

| # | Item | Ruling |
|---|---|---|
| ID-27 | I1's builder row fails under Node 22 (a deprecation warning after the usage line) | **Fix it here.** The row checks that stderr's first line is the usage line. This is the one change allowed to `build-sample-views.test.js`. |
| ID-28 | I1's row 10 misses `import()` outside the model, and doesn't walk subfolders | **Fix it here.** Row 10 reads `import()` and `import.meta.glob` in every file, and walks the folder's subfolders, `__fixtures__/markedView.js` included. A planted control proves each. |
| ID-29 | Nothing ties the chart's today label to the newest night | **Asked of the Practice Field first,** because a checker rule constrains their view. No change in this round. |
| ID-30 | The design's own stacking fault | **Noted.** The page avoids it. Nothing to do. |

## The checks

BUILD_RULES §2, in proportion to the diff:

- **Rows** for each change, each failing under its planted defect.
- **Two lenses on the diff**, each finding with a refuter on its own snapshot tree:
  - the drawing and access: ID-4, ID-7, ID-9, ID-11, ID-15 to ID-17, ID-19, ID-23 and ID-24;
  - test integrity, I1's rows included.
- **The mutation battery** for every new or changed row. Every new row must fail under at least one mutant.
- **The shoot,** re-run in full with the two new faults: 36 pages, "faults: 0".
- **`vite build`** of the new head against `main`: byte-identical, with the planted control.
- **The full suite on Linux and `lint:gate`.** I1's builder row should now pass under Node 22.
- **`node scripts/idea-page/build-sample-views.mjs --check`** exits 0.

## For the report

- **Add a section, "After Amendment C",** to the build report: the commits, the rows added, the battery's counts, and the shoot's measures for the two new faults.
- **Replace the pictures** in §4 with the new shoot's. Add sample 10 at 320 and 390 with its pins spread, sample 9 at 1280 (the long thesis), and one forced-colours picture of sample 10, as an element screenshot.
- **Update §10, "For the mount",** where these rulings change it.

## Then

Push to `claude/idea-page-i2-page`. Keep the PR a draft with its Hold line. Do not merge. Stop.
