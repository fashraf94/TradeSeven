# The idea's page, running state — spec V1.1, Amendment B: rulings on slice I1's build report

**Date:** 4 Dec 2026 · **From:** the Film Room chat · **For:** the slice I1 build session, in the same session, on the same branch.
**Answers:** `docs/audits/20261204_BUILD_IDEA_PAGE_I1.md` §6, questions IQ-11 to IQ-36, and the review record's open items. The founder approves these rulings by sending them.
**Commit, on the branch:** this file, verbatim, as `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_B.md`.
**Read against:** the branch head `de516446`, code head `0c098b89`.

## The instruction

**Go, on the same branch and the same PR (#1160).** Apply the rulings below, rebuild the samples they touch, add the rows that prove them, and push. Where a ruling and the spec, Amendment A or the prompt disagree, this amendment wins.

The report and the review were good work. The five bugs were real and the fixes are right. Nothing below undoes a fix.

**Why the same PR.** The Practice Field must reproduce the twelve files byte for byte. `main` should only ever carry the samples as this amendment leaves them, so the contract changes land before the merge, not after it.

## The rulings

### Needed before the Practice Field can match the files

| # | Question | Ruling |
|---|---|---|
| IB-1 | IQ-11: the shake rule | **The rule stays the Practice Field's** (spec, settled item 3). Until it lands, their tests take each sample's shakes (`from`, `to`, `tag`) as input and work out only the facts' figures. **One change now, to the figures' base:** a shake's "fell" and the comparison's move are the percent change of each line's value from `from` to `to`, where a point's value is 1 + its percent ÷ 100. Not the difference of the two points in percentage points. One decimal, in the book's `pctText` form. Why: "fell 5.1%" must mean the idea lost 5.1% of its value over those sessions. The point difference overstates the move on an idea that is up and understates it on one that is down. If the Practice Field's rule differs when it lands, the builder is re-run in a small follow-up, as you proposed. Rebuild samples 1, 3, 5, 10 and 11. |
| IB-2 | IQ-12: rounding and base | **Adopted as built.** Appendix A gains the rule (below). |
| IB-3 | IQ-13: sample 12 | **Adopted as you recommend.** The Practice Field builds sample 12 from its inputs, applies the same two plants (`build-sample-views.mjs:634-638`), then compares the bytes. |
| IB-4 | IQ-14: the sale and delisting pin facts | **Date first, as a shake's fact.** Three new §5 lines, held in the Practice Field's copy module. `{date}` is the date of the pin's `to` close, in the book's form. |
| | | Sold at its line: "{date} · {symbol} sold at its line by code", for example "12 Nov · KQZT sold at its line by code". |
| | | Delisted, waiting to sell: "{date} · {symbol} delisted · code sells it when a price comes". |
| | | Closed by its delisting: "{date} · {symbol} closed by its delisting". |
| | | Rebuild samples 3, 4, 9, 10 and 11. |
| IB-5 | IQ-15: the chart key's label for the idea's line | **"This idea",** as a new §5 line. |
| IB-6 | IQ-16: two lines with no field | **Adopted. Both fields are added now, before the Practice Field builds.** |
| | | `thesis.label`: the heading "The thesis, as written", on every view that has a thesis. Non-empty text. A bad one drops the thesis part. |
| | | `selling`: `{ word, rest }`, exactly as the book sends it (`bookView.js:685-688`): `word` from `SELLING_WORDS`, `rest` the book's `SELLS_NEXT_WINDOW`. Present when, and only when, `state` is `selling`. Its own part: a bad one drops the selling line alone. Sample 8 gains it. |
| IB-7 | IQ-17: entries for bought-today | **The page draws each bought-today name's entry,** as spec §4 says ("As entering, with each name's entry"). The book already sends it (`nameView`, `bookView.js:510`, `:518`), and sample 7 carries it. IA-11 is widened: for a `bought_today` name the checker also checks `entry`, as text or `null`, and the reader keeps it. §7 row 7 keeps its wording. |

### Where the prompt and the spec disagreed: as built, all four kept

| # | Question | Ruling |
|---|---|---|
| IB-8 | IQ-18: `place` | **Always 1 in version 1.** Relaxed in version 2. |
| IB-9 | IQ-19: where a pin sits | **Where the drawn line passes the pin's middle x,** with the prompt's rule as the fallback. The prompt's `:107` is superseded. |
| IB-10 | IQ-20: a pin ending on a point that is not final | **At the last final value before it.** The pin marks where the idea last stood. |
| IB-11 | IQ-21: the first mark when the last close is not final | **The reason in place of the figures** (RP-6). |

### Readings the checker made stricter: all adopted

| # | Question | Ruling |
|---|---|---|
| IB-12 | IQ-22: absent against `null` | **Strict, as built.** The view leaves an unused field out. It sends `null` only where Appendix A says so. IA-8's wording is corrected: before the first close, `soFar` and `foot` are absent, and `chart` and `held` are `null`. |
| IB-13 | IQ-23: rules beyond C-1 to C-15 | **Adopted into the rule list:** C-16, C-17, C-18, and every stricter reading you list. |
| IB-14 | IQ-24: the legend's order | **§5's order, as built.** |
| IB-15 | IQ-25: the head part | **One part, as built.** |
| IB-16 | IQ-26: a one-name idea with no level | **Allowed.** It is IA-1's bare tile. |

### Cross-checks

| # | Question | Ruling |
|---|---|---|
| IB-17 | IQ-27: the second mark against the pins | **Check it.** Form `none` means no shake pin and no `morePins`. Form `shaken` means at least one shake pin or a `morePins`. The problem's path is `held.form`; it drops the second mark and keeps the chart. |
| IB-18 | IQ-28: the foot against the chart | **Add all three checks to C-15,** when a chart is sent: `foot.of` equals `chart.sessions`; `foot.day` equals the last point's `i`; `foot.progress` equals `day ÷ of`, computed exactly as the book does. The path is `foot`; it drops the foot alone. All twelve samples already agree (checked here). The Practice Field is asked to confirm that `day` and the last point's `i` can't differ at any hour of the day. If they can, the second check is removed in a follow-up. |
| IB-19 | IQ-29: a sold or delisted name with no pin | **Left to the Practice Field's tests** (RP-8). |
| IB-20 | IQ-30: a pin's night against its `to` | **Check it under C-13.** When a pin has a `night`, `nights[night].i` equals the pin's `to`. Every sample already agrees. |
| IB-21 | IQ-31: `desk` and `source` values | **Non-empty text, as built.** Move the two lists to `src/data/` only if a later slice needs them. |
| IB-22 | IQ-32: the idea's state against its names | **Not checked.** |
| IB-23 | IQ-33: two pins with the same `from` | **Allowed.** |

### Smaller points

| # | Question | Ruling |
|---|---|---|
| IB-24 | IQ-34: "its fixed basket" | **The book's words stay.** |
| IB-25 | IQ-35: a run of one final point | **Slice I2 draws it as a dot.** Carried to I2. |
| IB-26 | IQ-36: the usage line's exit code | **2, as built.** |

### The review's open items

| # | Item | Ruling |
|---|---|---|
| IB-27 | F5-8: sample 10's night 18 contradicts its figures | **Fix it in this rebuild.** Samples are shared test ground and will be screenshotted in I2, so none may contradict itself. Put the line-hit words on night 19, the close where QPXW first closes below its line, and give night 18 words that fit its figures. Check samples 1 to 12 for any other invented night that disagrees with its own closes. |
| IB-28 | §9 item 1: the failed-check line mixes ’ and ' | **The samples copy the book as it is.** The Practice Field decides whether to fix `CODE_FALLBACK_NOTE` (`agentConfig.js:80`). If it does, the builder is re-run then. |
| IB-29 | T4-6(c), N-5, N-7, F5-9 | **Recorded, as you recorded them.** No action. |

## What changes in the spec's Appendix A

| Field | Now reads |
|---|---|
| `thesis.label` | New. Text: the heading of §5, "The thesis, as written" |
| `selling` | New. `{ word, rest }`, as the book sends it. Present when, and only when, `state` is `selling` |
| `chart.points[]` | `idea` and `context` are percent from the starting amount, as the book measures it, rounded to two decimals |
| `chart.line` | `at` in the same form, two decimals |
| `chart.key` | `idea.label` is "This idea" |
| `names[]` | As Amendment A, and a `bought_today` name's `entry` is read by the page |
| `held` | `form` agrees with the pins (IB-17) |
| `pins[]` | A sale's and a delisting's `fact` follow IB-4. A pin's `night`, when present, is the night of its `to` |
| `foot` | Agrees with the chart (IB-18). `progress` and `distance.gauge` are sent unrounded, as the book computes them |

## What changes in §5 (new lines)

| Line | Wording |
|---|---|
| The chart key's label for the idea | "This idea" |
| A sale's pin | "{date} · {symbol} sold at its line by code" |
| A delisting's pin, not yet sold | "{date} · {symbol} delisted · code sells it when a price comes" |
| A delisting's pin, sold | "{date} · {symbol} closed by its delisting" |

## What changes in the prompt's rules

| Rule | Now reads |
|---|---|
| C-2 | As built, and `thesis.label` is non-empty text |
| C-3 or a new rule, your choice | `selling` is `{ word, rest }` of non-empty text when `state` is `selling`, and absent otherwise |
| C-7 | As built, and `held.form` agrees with the pins (IB-17) |
| C-13 | As Amendment A, and `nights[night].i` equals the pin's `to` |
| C-14 | As Amendment A, and a `bought_today` name's `entry` is text or `null` |
| C-15 | As Amendment A, and the three checks of IB-18 |

Name the parts and paths as you see fit, and say which you chose in the report.

## The checks

BUILD_RULES §2, in proportion to the diff:

- **Rows** for each new or changed rule: a planted defect fails at its path, and what Appendix A allows passes.
- **The samples:** `--check` exits 0, and row 8's byte compare holds for all twelve.
- **A review of the diff by two lenses:** the checker against this amendment, and the samples' fidelity to the book. Each finding gets a refuter on its own tree.
- **The mutation battery** for every new or changed rule, and for the rows that read the rebuilt samples. Every new row must fail under at least one mutant.
- **`vite build`** of the new head against `main`: byte-identical, with the planted control.
- **The full suite on Linux and `lint:gate`.**

## For the report

- Add a short section to the build report, "After Amendment B", rather than a new report. List the commits, the rows added, what each rebuilt sample changed, and the battery's counts.
- Restate §5's "copied, not called" table where it changed. The Practice Field checks those lines first.

## Carried to slice I2

These are for the next slice's prompt, not for this build:

- A run of one final point is drawn as a dot (IB-25).
- `desk` is the engine's key and is never drawn (report §9 item 2).
- The x scale follows the book: `i` runs from 0, the entry session's own close, to `sessions`. Not the design's `of − 1` (report §9 item 3).

## Then

Push to `claude/idea-page-i1-contract-model`. In the PR description, replace the Hold line with: "Ready: the Film Room chat has read the report, and Amendment B is applied. The founder merges." Mark the PR ready for review. Do not merge. Stop there.
