# The archetype's read in the pilot: fixed lines for the Trend Follower and the Diversifier, v1

**Date:** 22 Dec 2026 · **From:** the archetype thread (Claude) · **For:** the plan thread (task 6.5's prompt) and Flash to approve
**Why:** Flash ruled on 22 Dec that the archetype's read is in the pilot, look only. Task 6.5 shows, for the plan's stock, research's candidates and the peers, one of three answers with its reason, from the nightly scan's rows, in fixed code lines with no model.
**Companion:** the Contrarian's lines, `CONTRARIAN_PLAYER_LINES_FINAL_V1_DEC22_2026.md` (lines B1 to B3, C, E are the same kind).
**Status:** player copy, open to Flash's edits. No rule is changed by a line. Part 2 (sections 7 to 11, the step lines for "Play the pattern") was added on the evening of 22 Dec.

---

## 1. The three answers, and what makes one "waiting"

- **Found:** the family's setup is on tonight.
- **Waiting:** the family's precondition holds and exactly one named price event is missing. Code can check that event, so "waiting" is never a mood.
- **Nothing yet:** the precondition does not hold, or the entry night has passed.
- **Not judged** is a fourth answer and is never shown as "nothing yet": a missing reading, a split in the window, too little history.

Every line is written by code. Same facts, same sentence. Every read in the pilot carries the label **Look only**. The Diversifier's and the Contrarian's setups also carry **No results shown yet**. The Trend Follower's shows no results line in the pilot.

## 2. Trend Follower (family `tf1`, the trend setup as it runs today)

Precondition: an uptrend (price above its 20-day average, that above its 50-day, the 50-day rising).

| Code | State in the row | Answer | Line |
|---|---|---|---|
| T1 | setup, Pullback and Resume, target present | Found | Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The stop would sit at {stop} and the target at {target}. |
| T2 | setup, Pullback and Resume, no target | Found | Setup on {day}. It is in an uptrend and dipped to its 20-day average ({sma20}) in the last three sessions. It already closed at or above its 20-session high ({high20}), so there is no target. |
| T3 | setup, Breakout only | Found | Setup on {day}: a breakout. It closed at {close}, at or above its 20-session high ({high20}), on {volume_multiple} times its usual volume. This pattern has no stop and target rule yet. |
| T4 | nothing_yet / no_setup, close under the high | Waiting | Waiting. It is in an uptrend but has not come back to its 20-day average ({sma20}) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above {high20} on at least {volume_floor} times its usual volume. |
| T5 | nothing_yet / no_setup, close at or above the high, volume short | Waiting | Waiting. It closed at {close}, at or above its 20-session high ({high20}), but on {volume_multiple} times its usual volume. A breakout needs at least {volume_floor}. |
| T6 | nothing_yet / extended | Waiting | Waiting. The pattern is there but the price is stretched: it closed at {close}, above my limit of {extension_limit}. I do not chase. I am waiting for it to come back under that. |
| T7 | nothing_yet / regime, no trend | Nothing yet | Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ({sma20}), that above its 50-day ({sma50}), and the 50-day rising. |
| T8 | nothing_yet / regime, downtrend | Nothing yet | Nothing yet. It is in a downtrend, and I only join strength. |
| T9 | setup, Pullback and Resume, no stop and no target on the row | Found | Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The numbers of {day} give no stop and target. |

When both patterns hold on one night, T1, T2 or T9 is shown with "and a breakout on the same day" added after "Setup on {day}".

## 3. Diversifier (card 5, "Uncovered sector entry"; the family is built in task 5.2's card 5 session)

The setup: the first close back above the 50-day average, by a stock that has beaten its sector fund over the last 20 sessions, in a sector the player does not already cover. Stop = the 50-day average minus one ATR14. Target = the prior 20-session high when above the close. The reason codes below are my suggestions for that session.

| Code | State | Answer | Line |
|---|---|---|---|
| D1 | setup, target present, sector not covered | Found | Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The stop would sit at {stop} and the target at {target}. |
| D2 | setup, no target | Found | Setup on {day}. It closed back above its 50-day average ({sma50}) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ({high20}), so there is no target. |
| D3 | price setup on, sector already covered (`sector_covered`) | Nothing yet | The price setup was there on {day}, but your plans already cover {sector}. I add what is missing, so this one is not for me. |
| D4 | close at or under the 50-day, ahead of its sector fund (`below_average`) | Waiting | Waiting. It closed at {close}, at or under its 50-day average ({sma50}), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average. |
| D5 | close at or under the 50-day, behind its sector fund (`below_average_lagging`) | Nothing yet | Nothing yet. It is at or under its 50-day average ({sma50}) and has lagged its sector fund over the last 20 sessions. |
| D6 | above the 50-day today and yesterday (`already_above`) | Nothing yet | Nothing yet. It is already above its 50-day average ({sma50}). My setup is the first close back above it, and that day has passed. |
| D7 | first close above today, behind its sector fund (`lagging_sector`) | Nothing yet | Nothing yet. It closed back above its 50-day average ({sma50}) on {day}, but it has lagged its sector fund over the last 20 sessions. |
| D8 | setup, no stop and no target on the row, sector not covered | Found | Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The numbers of {day} give no stop and target. |

**"Covered" in the pilot (decided with the plan thread, 22 Dec):** a sector is covered when another of the player's followed plans is in it, by the same sector fund the scan uses for the stock. The scan's row stays book-free, one row per stock. The join with the player's plans happens in task 6.5, which is where the paper book joins once paper opens (covered then means a plan with money on). With one plan and no others, nothing is covered and D3 never shows.

## 4. Not judged, the same three lines for every family

| Code | When | Line |
|---|---|---|
| N1 | too little history | Not judged. It has too little price history for this read. |
| N2 | a split inside the window, or a listed date | Not judged. A stock split falls inside the price window, so the numbers of {day} cannot be trusted. |
| N3 | any other missing reading | Not judged on {day}. A reading is missing: {why}. |

## 5. Placeholders

Prices with a dollar sign and two decimals: {close}, {sma20}, {sma50}, {high20}, {stop}, {target}, {extension_limit}. Bare numbers with one decimal, the sentence supplies "times": {volume_multiple}, {volume_floor} (1.5 for the trend breakout). {sector} is the sector's display name. {why} is a short plain reason from a fixed list. Days as the page writes them, "Mon Dec 21": {day}, the night the line speaks of.

The fixed list for {why}, in full:

1. "a session's price"
2. "a price or a volume inside the window"
3. "the ratio of a possible stock split"
4. "the split check for a session"
5. "its sector fund's prices"
6. "the price window"
7. "the sector of another plan you follow"

## 6. Notes for the build

1. "Waiting" is a mapping in task 6.5, not a new state in the scan: the row keeps `nothing_yet` with its reason, and 6.5 shows Waiting for T4, T5, T6 and D4.
2. T4 against T5 is read from two checks already on the row (`breakout_close`, `breakout_volume`). No new arithmetic.
3. In look-only mode no line mentions paper money, the stop band or a size. "Would sit" is deliberate: nothing is placed.
4. The stop and target in T1 and D1 are the numbers Flash wants drawn on the chart. The line and the drawing must read one stored number.
5. Each player sees their own archetype's read only.
6. Words used nowhere: buy, sell, enter, bought, sold, usually, tends to.

---

# Part 2. "Play the pattern": a fixed line for each step (added 22 Dec, evening)

**Why:** Flash approved the plan page's direction on 22 Dec and named "Play the pattern" its star feature. The chart walks through the archetype's pattern step by step, holds on each step with its numbers, and ends on the stop and target. The server hands the screen an ordered list of steps, each with its day, whether it holds and its two numbers, from the scan row's stored checks. Below is each step's heading and its line in two forms.

**Three rules for every pattern**
- A step that holds and a step that does not hold yet each have their own line. A step after the first one that fails is not judged on screen. It shows one shared line: **"Comes after the step before it."**
- The last step is always the stop and target. It is "set" only when every step before it holds.
- Look only, with "No results shown yet" beside the Diversifier's and the Contrarian's patterns.

## 7. Trend Follower, Pullback and Resume

Shown in this order, which is not the order code checks them. Check names are the stored ones.

| # | Heading | Holds | Does not hold yet | From |
|---|---|---|---|---|
| 1 | The trend is up | Its 20-day average ({sma20}) is above its 50-day average ({sma50}). | Not now. Its 20-day average ({sma20}) is at or under its 50-day ({sma50}). | `regime_stack`, second pair |
| 2 | The 50-day is rising | The 50-day average is {sma50}, up from {sma50_5ago} five sessions ago. | Not now. The 50-day average is {sma50}, against {sma50_5ago} five sessions ago. | `slow_rising` |
| 3 | It dipped to its 20-day average | On {low3_day} its low was {low3}, at or under the average ({sma20}). | Not yet. Its lowest low of the last three sessions is {low3}, above the average ({sma20}). | `pullback_touch` |
| 4 | It closed back above | It closed at {close}, above the average ({sma20}). | Not yet. It closed at {close}, at or under the average ({sma20}). | `pullback_close` |
| 5 | It is not stretched | The close ({close}) is at or under my limit of {extension_limit}. | Not yet. The close ({close}) is above my limit of {extension_limit}. I do not chase. | `extension` |
| 6 | That sets the stop and the target | Stop {stop}: just under the dip's low. Target {target}: the 20-session high. | Not set. | levels |

Step 6 with no target: "Stop {stop}: just under the dip's low. No target: it already closed at or above its 20-session high ({high20})."

## 8. Trend Follower, Breakout

| # | Heading | Holds | Does not hold yet | From |
|---|---|---|---|---|
| 1 | The trend is up | as step 1 above | as step 1 above | `regime_stack`, second pair |
| 2 | The 50-day is rising | as step 2 above | as step 2 above | `slow_rising` |
| 3 | It closed at a 20-session high | It closed at {close}, at or above its 20-session high ({high20}). | Not yet. It closed at {close}, under its 20-session high ({high20}). | `breakout_close` |
| 4 | On active volume | Volume was {volume_multiple} times its usual. A breakout needs at least {volume_floor}. | Not yet. Volume was {volume_multiple} times its usual. A breakout needs at least {volume_floor}. | `breakout_volume` |
| 5 | It is not stretched | as step 5 above | as step 5 above | `extension` |
| 6 | Stop and target | This pattern has no stop and target rule yet. | Not set. | none |

**Which trend pattern plays:** a found night plays its own pattern (both hold: Pullback and Resume, with "It also broke out on the same day."). Waiting T4 plays Pullback and Resume as far as step 3. Waiting T5 plays Breakout as far as step 4. Waiting T6 plays the pattern that held, as far as step 5. T7 and T8 play nothing and show their quiet line.

## 9. Diversifier, card 5: first close back above the 50-day average

The mockup's four steps, in its order, with one step added for the sector.

| # | Heading | Holds | Does not hold yet | From |
|---|---|---|---|---|
| 1 | It was under its 50-day average | On {prev_day} it closed at {close_prev}, at or under the average ({sma50_prev}). | Not now. On {prev_day} it closed at {close_prev}, already above the average ({sma50_prev}). | yesterday's close against yesterday's average |
| 2 | It beats its sector | Over 20 sessions it moved {stock_move_20}. Its sector fund moved {sector_move_20}. | Not yet. Over 20 sessions it moved {stock_move_20}. Its sector fund moved {sector_move_20}. | strength against the sector fund |
| 3 | It closed back above | On {day} it closed at {close}, above the average ({sma50}). | Not yet. On {day} it closed at {close}, at or under the average ({sma50}). | today's close against today's average |
| 4 | It adds a sector you do not cover | Your plans do not cover {sector}. | Your plans already cover {sector}. | the join in task 6.5 |
| 5 | That sets the stop and the target | Stop {stop}: the average less one usual day's range. Target {target}: the 20-session high. | Not set. | levels |

Step 5 with no target: "Stop {stop}: the average less one usual day's range. No target: it already closed at or above its 20-session high ({high20})."
Waiting D4 plays as far as step 3.

## 10. Contrarian, card 17: failed breakdown reclaim

Code's order and the shown order are the same. All of it happens in one session. The four steps and the line with no target are in section 16.

This pattern has no waiting state. A night that stops at step 2 or 3 plays that far. The plan page shows the steps; line B2 or B3 is read in the Monitoring panel.

## 11. New placeholders and notes for the build

- New: {sma50_5ago}, {low3} and {low3_day} (the lowest low of the last three sessions and its day), {close_prev}, {sma50_prev}, {stock_move_20} and {sector_move_20} (percents with a sign), {sector}. Days written the same way as {day}: {prev_day}, the session before it, and {low3_day}.
- **One stored check becomes two shown steps.** `regime_stack` is a chain (close above the 20-day above the 50-day). Its first pair is the same comparison as `pullback_close`, so step 4 uses that. Its second pair (20-day against 50-day) needs the server to compare the two stored numbers. That is the only comparison not already stored as its own check.
- **Beating the sector is two plain numbers.** The stored test is the change in the stock-to-fund ratio above zero, which is the same as the stock's 20-session move being larger than the fund's. Showing both moves needs those two numbers on the row.
- If six steps is too many for the trend patterns on a phone, steps 1 and 2 can share one stop on the chart under the heading "The trend is up".

## 12. Three rulings from the plan thread (22 Dec, late evening), and two more shared lines

1. Card 5 keeps the step "It adds a sector you do not cover". The screen takes a list of any length. The step comes from the join with the player's followed plans, so on a row that is not followed yet it is not known, never held. Its line then: **"Not known until you follow this plan."**
   Changed by the plan thread on Dec 23, 2026: the step is judged on a finished form as on a followed plan, because the archetype's read makes the join with the player's other followed plans for both.
2. The 20-day against the 50-day comparison is made on the server in the plan page's read, from the two stored numbers, and handed to the screen as a step like the others. The screen counts nothing.
3. The new placeholders are required fields of the read. Two are counted by the read from the stored bars and said to be so: the day of the three-session low, and the stock's and the fund's own 20-session moves. When a split falls in the window they are withheld, and the step's line is: **"Not available: a stock split falls inside the price window."**

## 13. The Diversifier's family as built (23 Dec): how the lines map to the row

The family is built as `dv1` (PR 1218, build record `docs/audits/20261224_SETUP_SCAN_SESSION4_BUILD.md`, section 7). No line text changes. The reason codes suggested in section 3 are replaced by the row's three stored checks. Read `row.answer` first: on a row that could not be judged the checks mean nothing.

| Line | `close_above_average` | `prior_close_at_or_under_average` | `ahead_of_sector_fund` |
|---|---|---|---|
| D1, D2 (found), D3 (found, sector covered) | true | true | true |
| D4 Waiting | false | any | true |
| D5 Nothing yet | false | any | false |
| D6 Nothing yet | true | false | any |
| D7 Nothing yet | true | true | false |

Placeholders to readings: {close} = `dv1/close`, {sma50} = `dv1/sma50`, {high20} = `dv1/high20_prior`, {stock_move_20} = `dv1/move20`, {sector_move_20} = `dv1/fund_move20`. The two moves are on the row after all, so Part 2's step 2 needs no extra count for this family. D3 and step 4 of section 9 come from task 6.5's join on `row.sectorId`, not from the scan.

## 14. Version 2 (approved by Flash as written, 23 Dec 2026)

This copy is the copy of record. A wording change edits it and `api/_utils/archetypeRead/lines.js` together, and a test holds the two equal. Version 2 is the lines' version `archetype-read-lines/2`; no rule version moves with it.

- Added: T9 (section 2), D8 (section 3), and the seven reasons {why} takes (section 5).
- Changed: D4 and D5 (section 3) say "at or under", which is the rule. They said "under".
- Two lines for the plan's page:
  - A stock with no read yet, because the scan has not finished a night or its rules changed that day: **"No read yet for this stock."**
  - The last step of "Play the pattern" for T9 and D8: its words are section 15's.

## 15. Version 3 (approved by Flash, 23 Dec 2026, late evening)

The lines' version is `archetype-read-lines/3`. No rule version moves with it. The tables above hold the new words.

- **Dates in place of "today", "yesterday" and "tonight".** {day} is the night the line speaks of and {prev_day} the session before it, both written the way the page writes a day. Only day words change. Changed: T1, T2, T3, T9, D1, D2, D3, D7, D8, N2, N3 (sections 2 to 4), and steps 1 and 3 of the Diversifier's pattern (section 9). The day in step 3 of Pullback and Resume is written the same way.
- The Contrarian's steps (section 10) keep their day words. They are not in this version: that family is not on `main`. (Version 4 gives them this form: section 16.)
- The second pattern of a night is a sentence of its own beside the steps (section 8). The read's line keeps the joined form (section 2).
- Three shared lines for a step that is not set or not known:
  - The last step for T9 and D8: **"Not set. The numbers of {day} give no stop and target."**
  - The sector step when another plan's sector could not be read: **"Not known for {day}. The sector of another plan you follow could not be read."**
  - The last step when the row was made by another levels rule: **"Not set. The stop and target cannot be shown for {day}."**
- Four lines for the plan page's two tiles, from the row's own stored levels at the close of {day}. {percent} is a bare number with one decimal, the line supplies the percent sign. {number} is a bare number with one decimal, cut and never rounded up. The four lines' words are approved; how the two numbers are written is the builder's choice, put to Flash in session 2's stop report, and so is this: {percent} is rounded half up, and has two decimals when one would read 0.0.
  - Under the Target tile: **"{percent}% above the close"**
  - Under the Stop tile: **"{percent}% below the close"**
  - Beside the tiles: **"The target is {number} times as far as the stop."**
  - Beside the tiles, when the stored ratio is under 1: **"The target is closer than the stop."**

## 16. Version 4 (approved by Flash as written, 27 Dec 2026)

Flash approved these words after seeing them on the build's local page. They are together here, and in one block named `VERSION_4` in `api/_utils/archetypeRead/lines.js`, so a changed word is one edit in each. The label also stands in section 1 and in Part 2's rules. The lines' version is `archetype-read-lines/4`. No rule version moves with it.

The words are the plan thread's page of 27 Dec 2026, "Lines for Flash: the Contrarian's pattern on a plan", with the archetype thread's review. The label is the archetype thread's.

**Two titles and a label**

- The title of section 9's pattern, in place of its heading: **"Diversifier, Back Above Its Average"**
- The title of section 10's pattern, in place of its heading: **"Contrarian, Dip and Reclaim"**
- The label beside the Diversifier's and the Contrarian's reads and patterns, in place of "No finished cases yet": **"No results shown yet"**

**The Contrarian's read (family `ct1`).** It has no waiting line: all of the pattern happens in one session.

| Code | State in the row | Answer | Line |
|---|---|---|---|
| R1 | setup, target present | Found | Setup on {day}. It dipped under its 20-session floor ({floor}) to {low} and closed back above at {close}, on {volume_multiple} times its usual volume. The stop would sit at {stop} and the target at {target}. |
| R2 | setup, no target (`average_not_above_close`) | Found | Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. It already closed at or above its 20-day average ({average_20}), so there is no target. |
| R9 | setup, no stop and no target on the row | Found | Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. The numbers of {day} give no stop and target. |
| B1 | nothing_yet / no_undercut | Nothing yet | Nothing yet. It closed at {close} on {day} and never dipped under its {floor} floor. I am looking for a dip under that floor that closes back above it on active volume. |
| B2 | nothing_yet / no_reclaim | Nothing yet | Nothing yet. It broke under its {floor} floor and closed at or under it at {close}. I do not act on a floor that is still broken. |
| B3 | nothing_yet / quiet_volume | Nothing yet | Nothing yet. It dipped under {floor} and closed back above, but on {volume_multiple} times its usual volume. My rule needs at least {volume_floor}. |

A night that could not be judged takes section 4's lines. A volume that cannot be used (`unusable_volume`) is N3 with the second reason of section 5's list.

**The Contrarian's steps (section 10's pattern)**

| # | Heading | Holds | Does not hold yet | From |
|---|---|---|---|---|
| 1 | It dipped under its floor | On {day} its low was {low}, under its 20-session floor ({floor}). | Not on {day}. Its low was {low}, at or above its 20-session floor ({floor}). | `undercut` |
| 2 | It closed back above | It closed at {close}, above the floor ({floor}). | Not on {day}. It closed at {close}, at or under the floor ({floor}). | `reclaim` |
| 3 | On active volume | Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}. | Not on {day}. Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}. | `volume_floor` |
| 4 | That sets the stop and the target | Stop {stop}: just under that day's low. Target {target}: the 20-day average. | Not set. | levels |

Step 4 with no target: "Stop {stop}: just under that day's low. No target: it already closed at or above its 20-day average ({average_20})."

The last step for R9 is section 15's line for T9 and D8. R1, R2 and R9 play all four steps, B2 plays as far as step 2, B3 as far as step 3, and B1 plays nothing.

**Placeholders.** Prices with a dollar sign and two decimals, as in section 5: {low}, {floor}, {average_20}. Readings: {close} = `ct1/close`, {low} = `ct1/low`, {floor} = `ct1/low20_prior`, {average_20} = `ct1/sma20`. {volume_multiple} is `ct1/volume` over `ct1/volume_avg20_prior`, cut and never rounded up. {volume_floor} is the rule's own multiple (1.2 here), not `ct1/volume_floor`, which is in shares.

## 17. Version 5 (approved by Flash as written, 27 Dec 2026)

Flash approved these words after seeing them on the build's local page. They are together here, and in one block named `VERSION_5` in `api/_utils/archetypeRead/lines.js`, so a changed word is one edit in each. The lines' version is `archetype-read-lines/5`. No rule version moves with it: every line says only what a stored row already holds.

The words are the archetype thread's, on the plan thread's page of 27 Dec 2026, "The Contrarian's sentences: how near the floor, and the trend".

**How near the floor a night with no dip closed (B1).** This line stands in place of section 16's B1.

- B1's line: **"Nothing yet. It closed at {close} on {day}, {gap}% above its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume."**
- Two nights say other words in place of "{gap}% above its {floor} floor". When the close is exactly the floor: **"at its {floor} floor"**
- When the close is above the floor and the percent, once cut, would print 0.0: **"less than 0.1% above its {floor} floor"**

{gap} is a bare number with one decimal, cut and never rounded up, the line supplies the percent sign: `ct1/close` less `ct1/low20_prior`, over `ct1/low20_prior`, worked out on the two stored decimals. A close under its floor cannot be a B1, and a row that says so is not understood.

**The trend a setup was found in (R1, R2 and R9).** The words below stand in place of "It dipped under". Everything after them is section 16's.

| The row's trend (`ct1/trend`) | The words |
|---|---|
| `uptrend` | It is in an uptrend, dipped under |
| `downtrend` | It is in a downtrend, dipped under |
| `no_trend` | It is in no clear trend, dipped under |
| not known, or a word that is none of the three | It dipped under |

The trend is the evaluator's own word, the one a Trend Follower's row carries as its regime. The line states it and concludes nothing from it. It is in no step, title or label.
