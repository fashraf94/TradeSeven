# Build prompt: the idea's page, slice I2b — Astra's findings and the open rulings, before the mount

**Date:** 6 Dec 2026 · **From:** the Film Room chat · **For:** a Claude Code session on `fashraf94/TradeSeven`. The I2 session is best, because it already knows the page.
**Branch:** `claude/idea-page-i2b-before-mount`, from `main` after PR #1168 has merged.
**Commit, first, on the branch:** this file, verbatim, as `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_D.md`. It is Amendment D. Where it disagrees with the spec, an earlier amendment or the I2 prompt, this file wins.
**Read first:**
- `BUILD_RULES.md`;
- the spec and Amendments A to C, with C's addendum;
- the I2 build report (`docs/audits/20261204_BUILD_IDEA_PAGE_I2.md`), §13 in particular;
- the rulings on IQ-63 to IQ-73, which are committed by this round (below).

## Why this round

Astra reviewed the page from I2's pictures and found two things a player could misread:
- the chart's figures are undated when today's close is missing;
- a spread pin can sit on a different dip from its own.

Three small rulings from IQ-63 to IQ-73 were also held for this round. The Practice Field agreed the four word changes below, and the founder approved them. Nothing here is mounted: the Command Center's mount is the next slice.

**Also commit**, verbatim: `IDEA_PAGE_I2_RULINGS_IQ63_73_AFTER_AMENDMENT_C_20261206.md`, as `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_I2_RULINGS_IQ63_73.md`. The founder will paste it after this prompt.

## The rulings

### Contract and samples (I1's files: allowed in this round, as named)

**IE-1 (Astra AS-1): the key's figures are dated when today's close is missing.**
- The chart key gains `chart.key.asOf`, a text. The view sends it exactly when the chart's last point is not final and an earlier point is final. Otherwise it is absent.
- The words are "As of {date}", with the date of the last final point as the book's `dayLabel` writes it. Sample 5 reads "As of 16 Nov". The phrase follows the book's own "Marks as of the close, {date}." (`bookViewCopy.js:184`).
- Add checker rule **C-21**: `chart.key.asOf` is text exactly when the last point is not final and an earlier point is final, and is absent otherwise. Compare only what passes its own rule (RP-10, as C-20 does). The path is `chart.key.asOf`.
- The page draws it in the key row after the two figures, in the book's second ink, at the key's size. The word comes from the view (RP-2).
- The builder writes it as a new line, `asOf: (date) => \`As of ${date}\``. Samples 5, 8 and 9 gain it.
- Appendix A's `chart.key` row gains `asOf`.
- **What a C-21 fault drops is your call, as a question.** RP-10 would drop the chart, so the page shows no figures rather than undated ones. If that seems too much, propose an alternative in the report; don't build it.

**IE-2 (AS-4): "Against {fund}" becomes "Gap to {fund}"** in the first mark (the builder's `NEW_LINES.against`). It changes every sample with figures. "vs" was rejected, because it can still read as the fund's own return. The hub's words don't change.

**IE-3 (AS-6): a held name's distance reads "{pct} above its line",** the twin of the book's `NAME_SENTENCES.belowLine`, in place of "{pct} away" (the builder, `:193`). It is a new line for the idea view only. The hub keeps "away" for now, because it needs a width check at 320 first.

**IE-4 (AS-5): a failed night reads "{desk} could not complete that night's check."** It replaces `FAILED_CHECK.sentence` for the idea view's nights only (the builder, `:221`). Three reasons:
- "today's" is wrong on a past night;
- "nothing changed" can be false, because code may have acted that night (sample 11's delisting);
- the night's own label already carries its date.

`CODE_FALLBACK_NOTE`, the hub's sentence and the stored note don't change.

**IE-5 (ID-40): C-13 passes over a pin's night when the nights part fails its own rules,** as C-20 does (RP-10). An empty nights list beside a chart then drops the nights alone. The chart and the pins stay. Add the rows from IQ-72's case (sample 11 with no nights).

After IE-1 to IE-4, re-run the builder with `--write`. Then `--check` must exit 0, and every changed sample must still pass the checker. **List every sample whose bytes changed, and why,** in the report. The Practice Field reproduces them.

### The page (I2's files)

**IE-6 (Astra AS-2): show where the chosen pin belongs.**
- When a pin is chosen, draw its span on the plot's foot from `fromX` to `toX` (`pinGeometry` already returns both). Draw it as a short bar in the chosen ring's teal. A pin whose `from` equals its `to` gets a tick 1 session wide.
- The guide runs from the drawn mark to the middle of that span. It is vertical when the pin did not move, and slanted when the spread moved it.
- No new words.
- The shoot gains a reading of the chosen pin's offset from its span's middle, at each size, and a **fault** when the guide's end falls outside the span.
- Picture sample 10 with its first pin chosen at 320 and 390. That shake spans 29 to 30 Oct and is drawn on an earlier dip.

**IE-7 (ID-34): a pin slides along one continuous path, never across a gap.**
- The path is the idea's drawn line plus, through each run of closes that are not final, a level at the last final close's height. That level is where `pinGeometry` already puts a pin whose session is not final.
- This replaces AD-1's stepping over a gap.
- The 30 units, the 80 steps, the check against every later pin and the stop at the entry don't change.
- Rows:
  - sample 9 with closes 10 to 60 not final, and a sale and a delisting on neighbouring sessions inside the gap: the pins stand apart, each on the level;
  - R40's plant no longer puts two pins at one place;
  - no pin is drawn on a session the path doesn't pass.
- The twelve samples' pin places don't change.

The Practice Field confirmed on 6 Dec that the book has no cap on the wait. A run of closes that are not final can last up to 59 sessions, and sales and delistings can sit inside it.

**IE-8 (ID-36): forced colours, outside the chart.** Extend ID-15's one rule to the page's own held mark and foot bar, in the system's colours. The book's `LineGauge` stays unchanged. List it as a question for the book's owner.

**IE-9 (Astra AS-3): on narrow pages, a link from the chart to the chosen pin's panel.**
- On the narrow layout only, put a link under the pin legend. The panel there sits below the names and "Last night", so a tap otherwise changes something off-screen.
- The link's text is the chosen pin's own `fact`, from the view. It is an in-page anchor to the panel's id, from `useId`. Add no effect, scroll call or timer: the hub's guards stand.
- On the wide layout, where the panel stands beside the chart, draw nothing new.
- Add rows for its href, its text and its absence on wide pages.

**Unchanged:** IC-1's order. The thesis stays above the chart at 320 (Astra's AS-8 agrees, and the founder's card recommends it). If the founder rules otherwise before you finish, the Film Room will say so.

## Checks

These are BUILD_RULES §2's checks, in proportion to the diff:
- **Rows:** every change has rows, and each row fails under its planted defect.
- **Two lenses** on the diff, each finding with a refuter on its own snapshot tree:
  - the contract and the samples (IE-1 to IE-5), with test integrity;
  - the drawing and access (IE-6 to IE-9).
- **The mutation battery** for every new or changed row. Every one must fail under at least one mutant.
- **The shoot,** in full: 36 pages, "faults: 0", with IE-6's new fault.
- **`vite build`** against `main`: byte-identical, with the planted control.
- **The full suite on Linux, and `lint:gate`.**
- **`node scripts/idea-page/build-sample-views.mjs --check`:** run it by hand this time, as well as through its test, and show its output.

## Report

Write `docs/audits/20261206_BUILD_IDEA_PAGE_I2B.md`, with pictures in `docs/audits/assets/idea-page-i2b/`:
- samples 5 and 9 at 390, showing "As of";
- sample 10 at 320 and 390 with its first pin chosen, showing its span and guide;
- sample 11 with its failed night chosen;
- sample 3, showing "above its line";
- sample 4, showing "Gap to";
- sample 10 at 320, showing the link;
- one forced-colours picture of a page with a held mark.

The report's sections:
- each ruling as built, with its proof;
- the samples whose bytes changed, and why;
- the rows, the battery and the shoot;
- the checks;
- questions, numbered from IQ-74.

Keep "For the mount" (§10 of I2's report) current in this report.

## Then

Push. Open a **draft** PR whose first line is the Hold line, with the report linked. Don't merge. Stop.
