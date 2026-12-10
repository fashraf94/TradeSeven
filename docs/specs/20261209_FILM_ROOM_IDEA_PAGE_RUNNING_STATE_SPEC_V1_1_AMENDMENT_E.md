# The idea's page, running state: spec V1.1, Amendment E, rulings on slice I2b's build report

**Date:** 9 Dec 2026 · **From:** the Film Room chat · **For:** the slice I2b build session. Use the same session, the same branch (`claude/idea-page-i2b-before-mount`) and the same PR (#1173).
**Answers:** `docs/audits/20261206_BUILD_IDEA_PAGE_I2B.md` §8 (IQ-74 to IQ-84), read against the pushed head `36c2aa31` (code `37f3415b`).
**Commit, on the branch:** this file, verbatim, as `docs/specs/20261209_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_E.md`. Where it disagrees with Amendment D, this amendment wins.

## The instruction

**Go, on the same branch and PR.** Apply the four small changes below and re-take the pictures they touch. Push. Keep the PR a draft on Hold, and stop. The founder merges after the Film Room has read the addition to the report.

The build is good. The Film Room read the model's diff (C-21 and IE-5), and the pictures of samples 5, 10 and 11. Each of Astra's findings reads as it should.

## The rulings

### Ratified as built

| # | Question | Ruling |
|---|---|---|
| IF-1 | IQ-74: what a C-21 fault drops | **Keep RP-10: the chart goes, with its pins.** The view writes `asOf` from the same points the checker reads, so a C-21 fault means a broken writer, and a missing chart is the plainer signal. |
| IF-3 | IQ-76: what "the nights part fails" covers | **Ratified: any of the nights' own rules** (C-12, C-18, C-20). The reader drops that part whole, so comparing pins against it would protect nothing. |
| IF-7 | IQ-80: `LineGauge` in forced colours | **Asked of the Practice Field**, which owns the book's parts. Nothing to do here. |
| IF-8 | IQ-81: Appendix A | **The amendment carries the row for now.** Appendix A takes it in place when the spec is next re-issued as a whole version. Don't edit the spec's file. |
| IF-9 | IQ-82: the request scan's allowance | **Ratified.** |
| IF-10 | IQ-83: the two edges of the path | **Ratified, both.** The model keeps its placement. Only a planted view reaches the second edge. |
| IF-11 | IQ-84: the address after a tap | **Accepted as built.** It moves to "For the mount" as a check: after a tap, Back must stay inside the page and must not break the hub's own Back. If it does, the mount slice owns the jump. |

### Changes

| # | Question | Ruling |
|---|---|---|
| IF-2 | IQ-75: the apostrophes | **Use the curly ’ in every apostrophe of the builder's own lines.** That means "that night’s check" and the thesis label "If it doesn’t". It matches the desk names the view already sends, and the Practice Field's planned fix to the book's own straight apostrophe. Re-run the builder with `--write`. List the samples whose bytes change. Add a row that no line of `NEW_LINES` holds a straight apostrophe. |
| IF-4 | IQ-77: where the link shows | **Below 900 px: the narrow and the phone layouts.** The reason holds at 390 too, where sample 10's panel starts below the first screen. Change the one rule's query. On the wide layout, where the panel stands beside the chart, it still draws nothing. Update the rows and the shoot's check: drawn at 320 and 390, not at 1280. Re-measure sample 1's first screen at 390 in the report: it was within, and should stay within. |
| IF-5 | IQ-78: the link's name and size | **A 44 px tall tap area,** by padding, with no new words. **The name stays the pin's fact.** The repetition for a screen reader is accepted, and VoiceOver checks it at the mount (ID-18). |
| IF-6 | IQ-79: forced colours, the foot's pieces and the span | **Adopted, both:** <ul><li>Empty pieces of the foot's bar are drawn in `Canvas` with a `CanvasText` border, so filled and empty differ in any palette.</li><li>The chosen pin's span takes `Highlight`, like its ring, so the two read as one thing.</li></ul> The shoot's forced reading checks that filled and empty pieces differ, not only each piece's own colour. |

### Unchanged

**IC-1's order at 320 (ID-5).** This is still the founder's decision. Astra's AS-8 recommends keeping it. The link adds height at 390 too. Report sample 1's measures at 320 and 390.

## The checks

These are BUILD_RULES §2's checks, in proportion to this small diff:
- rows for each change, each failing under its planted defect;
- one review lens on the diff, with a refuter for each finding;
- the mutation battery for every new or changed row;
- the shoot in full, with "faults: 0";
- `vite build` against `main`, byte-identical, with the planted control;
- the full suite on Linux, and `lint:gate`;
- `--check` by hand, with its output shown.

## For the report

Add a section, "After Amendment E", with:
- the commits;
- the samples whose bytes changed (IF-2);
- the rows, the battery's counts and the shoot's new readings.

Replace these pictures:
- sample 10 at 320 with its first pin chosen;
- sample 10 at 390 with its first pin chosen, now showing the link;
- sample 11's failed night;
- the forced-colours foot.

Update §9, "For the mount", for IF-4, IF-5 and IF-11.

## Then

Push to `claude/idea-page-i2b-before-mount`. Keep the PR a draft with its Hold line. Don't merge. Stop.
