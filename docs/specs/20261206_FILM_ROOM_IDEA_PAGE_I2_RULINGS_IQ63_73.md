# The idea's page, slice I2: rulings on IQ-63 to IQ-73 (after Amendment C)

**Date:** 6 Dec 2026 · **From:** the Film Room chat · **Answers:** `docs/audits/20261204_BUILD_IDEA_PAGE_I2.md` §13.9, read against the pushed head `ae101bf5` (code `d4544359`).

**No build follows from this file on its own.** Eight rulings change nothing. Three (ID-34, ID-36 and ID-40) are small changes that wait for the next round on the page: Astra's changes on PR #1168 if there are any, otherwise the mount's prompt. When that round comes, commit this file verbatim as `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_I2_RULINGS_IQ63_73.md`.

## What the Film Room checked itself

- The model's diff against `main` is exactly `CHART_BOX` (360 × 150) and rule C-20 with its header lines. The builder test's diff is the one line of ID-27.
- The checker passes all twelve samples at the head (sample 12 keeps its one planted problem, C-6).
- The spread leaves sample 10's nearest pins 30.0 box units apart (9.3 before) and moves its first three pins back by 1.5, 1.25 and 0.75 sessions. Samples 3 and 11 don't move.
- A newest night that trails reports C-20 at `nights`, and the reader then returns no nights.
- The pictures: sample 10 at 320 and 390, sample 9 at 1280, and the two close-ups.

## The rulings

| # | Question | Ruling |
|---|---|---|
| ID-31 | IQ-63: at 320 the chosen pin's ring reaches about 3 px over a neighbour | **Keep 30 units.** The chosen mark is drawn on top, no tap or key reaches a wrong pin, and it happens only at 320. A wider space would move pins further from their own sessions at every width. |
| ID-32 | IQ-64: two delisting squares on a slant can meet by 0.45 px | **As built.** No sample has it, and two delistings close together in one idea are rare. |
| ID-33 | IQ-65: a diamond's or square's tap area is its whole box | **As built.** |
| ID-34 | IQ-66: where the line has gaps, a pin can be drawn far from its session, or two pins can share a place | **Changed, in the next round on the page.** The Practice Field confirmed on 6 Dec that the book has no cap on the wait: a cashless delisting or a sale with no eligible price keeps every later close not final until a sale, the cash, or the chart's end, so up to 59 sessions on a long idea. A gap can hold several pins: a cashless delisting always sits on one, a sale at the line can while another name waits, and so can a second delisting. Shake pins never do. So: (1) a pin slides along one continuous path, never across a gap. The path is the idea's drawn line plus, through each gap, a level at the last final close's height, which is where the model already puts a pin whose session is not final (`pinGeometry`). This replaces AD-1's stepping over a gap. (2) A pin whose session is not final starts where the model puts it and slides back along that level, a quarter-session a step, onto the line before the gap if it must. (3) The rest is unchanged: 30 units from every later pin, at most 80 steps, never before the entry; a pin that cannot clear stays at the last place the path gave it. Rows: sample 9 with closes 10 to 60 not final and a sale and a delisting on neighbouring sessions inside the gap (the pins stand apart, each on the level); R40's plant (closes 14 to 30 not final, two pins on 30) no longer puts both pins at one place; no pin is drawn on a session the path does not pass. The twelve samples' places do not change (sample 9's one pin keeps its place). |
| ID-35 | IQ-67: the wide page's columns | **A, as built** (1.75 to 1 in both rows). It keeps the design's chart width. |
| ID-36 | IQ-68: in forced colours, the held mark and the foot's bar vanish | **Adopted, in the next round on the page.** Extend ID-15's one rule to the page's own held mark and foot bar, in the system's colours. The book's `LineGauge` stays unchanged; the Film Room raises it with the book's owner. |
| ID-37 | IQ-69: the builder row reads stderr's first line only | **(a), as built.** |
| ID-38 | IQ-70: what row 10 reads beyond the letter | **Ratified.** |
| ID-39 | IQ-71: an empty nights list beside a chart fails C-20 even where the chart's points fail C-8 | **As built.** "Fails outright" governs. |
| ID-40 | IQ-72: a chart with pins and no nights fails C-13 on every pin | **Adopted, in the next round on the page.** C-13 passes over a pin's night when the nights part fails its own rules, as C-20 does (RP-10). So an empty nights list drops the nights alone, and the chart and pins stay. This is the one change that round may make to the checker, with its rows. ID-34's change is to the page's own spread file, not to the model. |
| ID-41 | IQ-73: the nine readings | **Ratified, all nine.** Measuring each pin against every later pin (reading 1) is right: the design's own rule would let sample 10's first and third marks meet at 320. |

## Still open

- **ID-5 (IQ-41), the founder's.** At 320 × 568 sample 1's chart now ends 67.6 px past the first screen (92 px before the shorter box). The order stays as built until the founder answers.
- **ID-7 shows in no picture.** No sample's newest night lacks a call. The rows cover it. The Practice Field's first real view with a failed or unchecked last night is the place to look at it.

## Next

Astra reviews the page from the report's §4 pictures. Then the founder merges #1168. The Command Center's mount is the next slice.
