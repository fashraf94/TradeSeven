# The idea's page, running state — spec V1.1, Amendment A: rulings on slice I1's preamble

**Date:** 4 Dec 2026 · **From:** the Film Room chat · **For:** the slice I1 build session that stopped at its preamble, in the same session.
**Answers:** `20261204_BUILD_IDEA_PAGE_I1_PREAMBLE_STOP.md`, questions IQ-1 to IQ-10. The founder approves these rulings by sending them.
**Commit, on the branch:** this file, verbatim, as `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_A.md`, with the spec and the prompt.

## The instruction

**Go.** Build slice I1 as the prompt says, with the rulings below. Where a ruling and the spec or the prompt disagree, the ruling wins.

The stop was right. Anchor A4 was mine, and it was wrong in two details.

## The rulings

| # | Question | Ruling |
|---|---|---|
| IA-1 | IQ-1: a held name has no sentence of its own | **Follow the code.** A name in any state but `held` needs a non-empty `text`. A `held` name needs `distance` to be `null` or `{ text, near, gauge }`. A held name with no distance shows its symbol alone. |
| IA-2 | IQ-2: where the gauge lives | **`distance.gauge`,** where the book sends it today. No new field. C-14 checks it is from 0 to 1. |
| IA-3 | IQ-3: the fifth group state, `settled_today` | **Record it and change nothing.** It belongs to an idea that has ended. The idea's view keeps four states. |
| IA-4 | IQ-4: `noPins` on an idea not yet bought | **`noPins` is sent only when there is a chart,** `shakesLive` is true and `pins` is empty. Never for `entering` or `bought_today`. |
| IA-5 | IQ-5: what a pin's `night` counts | **The night's place in the `nights` list,** counting from 0. |
| IA-6 | IQ-6: a pin's `from` and `to` | **Each is the `i` of a point in `chart.points`.** |
| IA-7 | IQ-7: which line is `foot.text` | **The sessions-left line,** for example "37 sessions left". This overrules the session's recommendation. The Practice Field's reply of 4 Dec says which line its view sends: "`day`, `of`, `progress` and the sessions-left line". The bar already shows the day and the length. |
| IA-8 | IQ-8: `foot` before the first close | **Absent for `entering` and `bought_today`,** like `soFar` and `chart`. |
| IA-9 | IQ-9: `pinsLegend` | **Exactly one entry for each kind present in `pins`,** and no others. An empty list when there are no pins. |
| IA-10 | IQ-10: the branch name | **Push under the prompt's name:** `git push origin HEAD:claude/idea-page-i1-contract-model`. |

## Two more rulings the answers need

| # | Ruling | Why |
|---|---|---|
| IA-11 | **A sample's name carries every field the book sends for its state,** as the preamble's F3 table lists them. The checker checks only what the page reads: the symbol, the state, and the sentence as IA-1 defines it. The reader ignores the rest. | The Practice Field must reproduce the samples through its own code, and that code sends the whole name. |
| IA-12 | **A name's state is one of the eight in F3:** `entering`, `bought_today`, `held`, `line_hit`, `waiting`, `delisted`, `sold_line` and `sold`. A `line_hit` name has the held fields and a `text`. | The spec left this to the code. |

## What changes in the spec's Appendix A

| Field | Now reads |
|---|---|
| `names[]` | As the book's view sends them today, in one of the eight states of IA-12. The gauge is `distance.gauge` |
| `noPins` | Text. Sent only when there is a chart, `shakesLive` is true and `pins` is empty |
| `pins[]` | `from` and `to` are each the `i` of a point in `chart.points`. `night` is a place in the `nights` list, counting from 0 |
| `pinsLegend` | One entry for each kind present in `pins`, and no others |
| `foot` | `{ day, of, progress, text }`, with `text` the sessions-left line. Absent for `entering` and `bought_today` |

## What changes in the prompt's rules

| Rule | Now reads |
|---|---|
| C-9 | As written, and each of `from` and `to` is the `i` of a point in `chart.points` |
| C-10 | `pinsLegend` has exactly one entry for each kind present in `pins`, and no others |
| C-11 | `noPins` is sent when, and only when, there is a chart, `shakesLive` is true and `pins` is empty |
| C-13 | A pin's `night`, when present, is a place that exists in the `nights` list |
| C-14 | Each name has a symbol and one of the eight states. Any state but `held` has a non-empty `text`. A `held` name has `distance` as `null` or `{ text, near, gauge }`, with the gauge from 0 to 1 |
| C-15 | `foot` is absent for `entering` and `bought_today`. Otherwise `day` and `of` are whole numbers, `progress` is from 0 to 1, and `text` is a string |

## For the report

- **List every sample name object under "Form copied, not called",** since `nameView` is not exported. The Practice Field checks these first.
- **Sample 3 should show a held name with no distance,** beside the name near its line and the name sold at its line, so IA-1's bare tile is drawn in slice I2.
