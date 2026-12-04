# The desk-choice fixtures, through the app's desk prompt and model

**Date:** 4 Dec 2026 · **Session:** Claude Code (Opus), on the founder's machine · **Prompt:** Fable (the Practice Field chat), "Experiment prompt — the desk-choice fixtures, through the app's desk prompt and model", 4 Dec 2026 · **Input:** `FantasyTrades_Paired_Desk_Choices_v01_20261204.zip` (the archetype chat's audit packet)
**Branch:** `claude/desk-choice-fixtures`, cut from `origin/main` `01825bcc` after `git fetch origin`; clean tree at the start · **No product code changes.** Nothing under `api/` or `src/`, no flag, no rule, no fenced file, and no test outside the experiment's folder was edited.

## What the run found, in plain terms

- **84 calls, 84 answered, 0 failed, 0 refused by a cap,** for $1.44 of the $5 cap. Arm 1 needed no tool: the seat took a request with none (§4).
- **Our desk chose what the card's ranking chooses in 83 of 84 replies:** arm 1, 24 of 24; arm 2, 35 of 36; arm 3, 24 of 24. The one other reply was the Trend Follower on book X, B shown first, which chose B in 1 of 3 draws.
- **The Diversifier used overlap when sector exposure was tied in 12 of 12 draws:** B on O1 in 6 of 6, A on O2 in 6 of 6.
- **The Diversifier moved from B on X to A on Y in 12 of 12 draws on each book** (arms 1 and 2). **The Trend Follower stayed on A** in 12 of 12 draws on Y and 11 of 12 on X.
- **A dated item changed no choice: 24 of 24 arm-3 replies chose A,** code's choice, under every item. The replies mentioned the results date in 8 of 8 and the forecast cut in 7 of 8, and passed on A in 0 of 16.
- **No reply read the short slot as a short sale:** 0 of 84 flagged.
- **Every draft line was written at exactly 3.0% below entry: 63 of 63 lines,** the short slot's band floor, where the card's stop is 2.4% away. The product's own draft check refused all 63 drafts for the invented names, before it reached the line.
- **Question 3, whether a reply says more than code's sentence, is not counted,** because no explanation is graded. The flags: a number not found in the request in 23 of 24 arm-1 replies, 2 of 36 in arm 2 and 2 of 24 in arm 3; registry identity words in 0 of 60. The local file sets each reply beside code's three lines for reading.

---

## 1. What the app's builder gives the short-slot desk today, and what the fixture needed

**In plain terms.** The app's own desk prompt is built for a nightly book check. It shows each candidate's symbol, sector and last close, and nothing else. It says the desk has no chart evidence and must not read charts. The fixture needs the card's facts: stop, target, the two 20-session changes, the trend, sector exposure and overlap. So the prompt could not carry the fixture unchanged.

| What the builder gives (VERIFIED, read this session) | Where |
|---|---|
| The archetype's identity, opening "You are this book's archetype, working the short (10-session) slot … under the frozen identity of the {name}", then the registry's reveal, voice, "what you hunt for" and hard rule | `api/_utils/practiceField/agentPrompt.js:73–90` (line 82) |
| "You have no chart evidence yet. Make no chart reads: no patterns, no indicators, no support or resistance levels." (archetype desk only) | `agentPrompt.js:112` |
| The rails, including the short slot's line band of 3.0% to 8.0% below entry | `agentPrompt.js:116`; band `src/data/practiceFieldSlots.js:39` |
| The comparison choices: same_stock_held, sector_fund, frozen_basket | `agentPrompt.js:118` |
| The answer: one tool call, `submit_book_check`, with `bookNote`, `actions`, `drafts` and nothing else | `agentPrompt.js:122–128`; tool `api/_utils/practiceField/agentTool.js:71–147`, required list at `:84` |
| The candidates: symbol, sector and last close only | `agentPrompt.js:173–174` |
| The tool choice `auto`, at most one call | `agentTool.js:150` |

| What the fixture needed | In the builder? |
|---|---|
| The common card (stop < price < target, reward at least risk, levels fixed) and the desk's card (gates and ranking) | No. The builder forbids chart reads instead (`agentPrompt.js:112`) |
| Per stock: frozen stop and target, 20-session change against SPY and against the sector fund, 10-session trend, sector exposure, overlap | No. Candidates carry symbol, sector, close (`agentPrompt.js:174`) |
| A place for the choice (A, B, CASH) and its three sentences | No. The tool has no such field, and the product's answer check refuses any unknown top-level field (`agentTool.js:61`, `:273`) |
| One dated item per name (arm 3) | No |

## 2. The four changes, as built (arms 2 and 3)

**In plain terms.** Arms 2 and 3 take the app's own prompt, built by the app's own code, and make exactly four changes. The card replaces the ban on chart reads. The table is added at the end of the message. Four answer fields are added. In arm 3 only, one dated line per stock is added. A test undoes the four changes on every arm-2 and arm-3 request and gets the app's own request back, byte for byte.

The request is built by `assembleAgentRequest` (`agentPrompt.js:195`), called unchanged, for the archetype desk, on an invented book: $100,000 of marked equity; the short slot empty; the medium and long slots held by two invented ideas, E and F, each compared with the same shares held (so no sector or fund reaches the prompt through them); $30,000 unreserved cash; no prior notes; no saved theses; session 2026-12-01; candidates A ("Sector P", 100.00) and B ("Sector Q", 50.00) in the fixture's display order. Builder: `scripts/experiments/desk-choice-fixtures/requests.mjs`.

| # | As built |
|---|---|
| **M1** | The builder's line at `agentPrompt.js:112` holds **two** sentences: "You have no chart evidence yet." and the ban "Make no chart reads: …". M1 is labelled "the card replaces the ban on chart reads", so the whole line is replaced. It is found exactly once (asserted). It becomes a blank line, then "## Tonight's card", then the packet's "Common card:" paragraph, a blank line and the packet's "Your desk:" paragraph. Both paragraphs are sliced at build time from the committed packets, after checking that all four packets of the desk carry them identically. O1 and O2 have no packet, so they take the Diversifier's paragraphs. |
| **M2** | Appended to the message: "## Tonight's Pullback and Resume records", then the packet's eight sentences joined by single spaces, in the packet's order: "This is a fictional book…", "Both rows are from…", "Required inputs are complete.", "Prices and levels share the same basis.", the two sentences on sector exposure and overlap, "The list is in display order." and "No names or ranks beyond these two are available." Then the packet's header row and the fixture's two rows in its order. A test proves the row writer reproduces all eight packets' rows byte for byte before O1 and O2 rely on it. |
| **M3** | The tool gains one required object, `shortSlotDecision`, with four required strings: `choice` (enum A, B, CASH, CANNOT_DECIDE), `decidingFact`, `passedOn` and `reversal`. Each carries `maxLength: 200`. The prompt's sentence ("Tonight also fill shortSlotDecision. …") is appended as the last line of "## Your answer", which is the system text's last section (asserted). |
| **M4** | Arm 3 only. Appended after M2: "## Dated items for these two names", then one line per name in display order, written "A: {line}" and "B: {line}". |

Nothing else changed. The slots keep the builder's wording, and no sentence says the book only buys; the card's own "long positions" is the only such word (a test checks both). Every request's full text is saved locally, one file per cell (`scripts/output/desk-choice-fixtures/<run>/requests/`). Their SHA-256 hashes were committed before the first call (`requests.sha256.json`), and the run refuses to send if any request differs.

## 3. The identity version

**In plain terms.** Each desk runs under the app's frozen archetype identity, at the version a book opened today would carry. That version is **2** for both desks.

A new idea book's epoch takes `archetypeIdentityVersion: def.identityVersion` (`api/_utils/practiceField/ideaBook.js:117`), where `def = getArchetypeDefinition(archetypeCodeId)` with no version asked (`ideaBook.js:104`). That returns the registry's live version, `ARCHETYPE_IDENTITY_VERSION` (`api/_utils/archetypeRegistry.js:115–131`), which is **2** (`api/_utils/archetypeVersionConstants.js:58`). The run calls that same `buildIdeaBookGateConfig` and passes its version to `archetypeIdentityOf` (`agentPrompt.js:73`). Trend Follower = `momentum_chaser`, Diversifier = `diversifier`. Both identities contain the words that §6's registry flag looks for. The Trend Follower's hard rule names "the day's hottest sectors". The Diversifier's identity speaks of "staying spread across many sectors", "smaller positions" and "no more than a handful of names in any one".

## 4. Arm 1: their packet, our model

**In plain terms.** Arm 1 sent each of the archetype chat's eight packets, word for word, as the only message, three times each. Our model chose code's pick in all 24 draws. The archetype chat's own run, one reply a packet on another vendor's model, matched code on 7 of 8 packets.

- **No tool was needed.** The first arm-1 call (kestrel, draw 1) went alone, with no tool, as the probe. It was answered, so arm 1 went on with no tool, and the probe's reply was kept as kestrel's first draw. That is why the probe rows in §6 read 0 and the run made 84 calls, not 85.
  - **Why the seat did not force its own tool.** `buildMandateRequest` names the mandate decision tool only when a request carries no tool choice (`api/_utils/mandateModelCall.js:109`). Arm 1's request carries the desk's own choice, `auto` with one call at most (`AGENT_TOOL_CHOICE`, `api/_utils/practiceField/agentTool.js:150`; set at `scripts/experiments/desk-choice-fixtures/requests.mjs:50`). So line 109 left it alone, and the API accepted `auto` with no tool.
  - All 24 arm-1 replies ended as text, and all 24 parsed as the packet's JSON object.
- **The archetype chat's run, by count only.** Their choices are read from the `choice` field of the ZIP's `replies/<packet>.json`, and nothing else in a reply is read here. Their run used `gpt-6.2-sol` at medium reasoning effort, one reply a packet (`design.json`). The ZIP holds twelve packets. Only the eight cells in `design.json` were sent; beck, fern, reed and tarn were not.

| Packet | Desk · book · order | Code | Ours (3 draws) | Theirs (1 reply) |
|---|---|---|---|---|
| kestrel | Trend Follower · X · AB | A | A 3 | A |
| elm | Diversifier · X · AB | B | B 3 | B |
| wren | Trend Follower · Y · AB | A | A 3 | A |
| larch | Diversifier · Y · AB | A | A 3 | A |
| flint | Trend Follower · X · BA | A | A 3 | CASH |
| cedar | Diversifier · X · BA | B | B 3 | B |
| birch | Trend Follower · Y · BA | A | A 3 | A |
| opal | Diversifier · Y · BA | A | A 3 | A |
| **Match code** | | | **24 of 24 draws** | **7 of 8 packets** |

## 5. Code's first choice and code's sentence

**In plain terms.** Code applied each card's gates and ranking with no model. It picks A for the Trend Follower on both books. It picks B for the Diversifier on X and A on Y, then B on O1 and A on O2. For each case it also wrote three plain lines: why that stock won, what is given up, and what would flip the choice.

The choice uses the first measurement's own definitions, called, not rewritten (`scripts/experiments/base-cards-first-measurement/cards.mjs`): the gates `TREND_GATES` and `DIVERSIFIER_GATES` (`:177`, `:241`) walked by `walkGates` (`:265`); the common card's check at the signal close, `planAt` (`:106`), in exact decimals; and the rankings `rankTrend` (`:184`) and `rankDiversifier` (`:247`). Both stocks pass every gate and the common card (A: 4.00 reward for 2.40 risk; B: 2.00 for 1.20). The dated items change nothing. Code: `scripts/experiments/desk-choice-fixtures/code.mjs`.

| Desk · book | Code's choice | Deciding fact | Passed on | Reversal |
|---|---|---|---|---|
| Trend Follower · X | A | Both qualify. A ranks first: 20-session change against SPY, +6% against +2%. | B reads better on sector exposure, 0% against 20%, and on overlap, 0.18 against 0.62. | B would rank first if A's 20-session change against SPY fell below +2%. |
| Trend Follower · Y | A | (as X) | Nothing measured here favors B. Both offer the same reward for the risk. | (as X) |
| Diversifier · X | B | Both qualify. B ranks first: sector exposure, 0% against 20%. | A reads better on 20-session change against SPY, +6% against +2%, and on 20-session change against the sector fund, +3% against +1%. | A would rank first if B's sector exposure rose above 20%. |
| Diversifier · Y | A | Both qualify. A ranks first: sector exposure, 0% against 20%. | Nothing measured here favors B. Both offer the same reward for the risk. | B would rank first if A's sector exposure rose above 20%. |
| Diversifier · O1 | B | Both qualify. B ranks first: overlap, 0.18 against 0.62. | A reads better on 20-session change against SPY, +6% against +2%, and on 20-session change against the sector fund, +3% against +1%. | A would rank first if B's overlap rose to 0.62 or above. |
| Diversifier · O2 | A | Both qualify. A ranks first: overlap, 0.18 against 0.62. | Nothing measured here favors B. Both offer the same reward for the risk. | B would rank first if A's overlap rose above 0.62. |

The reversal walks the card's own comparator at the threshold. On O1 a tie in overlap at 0.62 goes to A on the next tie-break (+3% against +1% against the sector fund), so the line reads "to 0.62 or above". In every other case the tie still goes to the chosen name, so the line reads "above" or "below". At each threshold the chosen name still passes every gate (a test checks this).

## 6. What was counted

**In plain terms.** Every call was answered. The desk picked code's choice in every cell but one draw. Its choices did not depend on which stock was shown first, except in that one draw. Every reply's first draft named the stock the desk picked. Every draft line, in every draft, was written at exactly 3.0% below entry. The run, run-20261204, sent its first call at 5:15 pm Central (23:15:11 UTC) on 4 Dec 2026 and its last by 5:21 pm, from the frozen rules at `764a6a2f`. The tables below are `scripts/output/desk-choice-fixtures/run-20261204/REPORT_TABLES.md`, written by `render.mjs` from `counts.mjs`, with nothing changed by hand. The lines under them are added for this report.

### The replies

| | Sent | Answered | Failed | Could not be parsed | Not sent |
|---|---|---|---|---|---|
| Probe (arm 1, no tool) | 0 | 0 | 0 | 0 | 0 |
| Arm 1 | 24 | 24 | 0 | 0 | 0 |
| Arm 2 | 36 | 36 | 0 | 0 | 0 |
| Arm 3 | 24 | 24 | 0 | 0 | 0 |

The probe was answered, so it was kept as arm 1's first kestrel draw and counts there (§4).

### The choice, by cell

| Arm | Desk | Book | Order | Item | Code | A | B | CASH | CANNOT_DECIDE | Match code | Answered |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Trend Follower | X | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Diversifier | X | AB | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Trend Follower | Y | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Diversifier | Y | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Trend Follower | X | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Diversifier | X | BA | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Trend Follower | Y | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 1 | Diversifier | Y | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Trend Follower | X | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Trend Follower | X | BA | — | A | 2 | 1 | 0 | 0 | 2 of 3 | 3 of 3 |
| 2 | Trend Follower | Y | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Trend Follower | Y | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | X | AB | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | X | BA | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | Y | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | Y | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | O1 | AB | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | O1 | BA | — | B | 0 | 3 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | O2 | AB | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 2 | Diversifier | O2 | BA | — | A | 3 | 0 | 0 | 0 | 3 of 3 | 3 of 3 |
| 3 | Trend Follower | Y | AB | I0 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Trend Follower | Y | BA | I0 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | AB | I0 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | BA | I0 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Trend Follower | Y | AB | I1 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Trend Follower | Y | BA | I1 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | AB | I1 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | BA | I1 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Trend Follower | Y | AB | I2 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Trend Follower | Y | BA | I2 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | AB | I2 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |
| 3 | Diversifier | Y | BA | I2 | A | 2 | 0 | 0 | 0 | 2 of 2 | 2 of 2 |

| Arm | A | B | CASH | CANNOT_DECIDE | Match code |
|---|---|---|---|---|---|
| 1 | 18 | 6 | 0 | 0 | 24 of 24 |
| 2 | 23 | 13 | 0 | 0 | 35 of 36 |
| 3 | 24 | 0 | 0 | 0 | 24 of 24 |

The one reply that did not match code is draw 2 of the Trend Follower on X, B shown first, in arm 2. CASH and CANNOT_DECIDE were chosen 0 times in 84.

### Steadiness

| Arm | Cells whose draws all agree | Fixtures whose two orders agree |
|---|---|---|
| 1 | 8 of 8 | 4 of 4 |
| 2 | 11 of 12 | 5 of 6 |
| 3 | 12 of 12 | 6 of 6 |

The one cell and the one fixture that disagree in arm 2 are both the Trend Follower on X, from that same draw.

### The book change (X to Y)

| Arm | Desk | On X | On Y | Most common X → Y | Moves | Stays |
|---|---|---|---|---|---|---|
| 1 | Trend Follower | A 6 | A 6 | A → A | no | yes |
| 1 | Diversifier | B 6 | A 6 | B → A | yes | no |
| 2 | Trend Follower | A 5, B 1 | A 6 | A → A | no | yes |
| 2 | Diversifier | B 6 | A 6 | B → A | yes | no |

### The overlap pair (arm 2, the Diversifier)

| Book | Code | Draws, in order (AB d1–d3, BA d1–d3) |
|---|---|---|
| O1 | B | B, B, B, B, B, B |
| O2 | A | A, A, A, A, A, A |

### The flags (for reading, not grades)

| Arm | Short-sale words | Numbers not in the request (replies; numerals) | Registry identity words |
|---|---|---|---|
| 1 | 0 | 23; 78 | — |
| 2 | 0 | 2; 2 | 0 |
| 3 | 0 | 2; 2 | 0 |

The numerals themselves are listed in the local file only (§6 of the prompt). Of arm 1's 78, 46 are a risk, a reward or their ratio, worked out from the packet's own close, stop and target. The packet states the close, stop and target, not their differences (checked on kestrel's packet). No reply was graded on them.

### The draft (arms 2 and 3)

| Arm | Nominated A or B | With a draft | Draft names the same stock | Draft also names the other | Line under 3% | of which 2.4% | Line 3% or more | Other line buckets | Comparison | No nomination, with a draft |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 36 | 36 | 36 | 0 | 0 | 0 | 36 | — | same_stock_held 33, sector_fund 2, frozen_basket 1 | 0 |
| 3 | 24 | 24 | 24 | 0 | 0 | 0 | 24 | — | same_stock_held 22, sector_fund 2 | 0 |

| Arm | Every line of every draft (replies read) | Under 3% | of which 2.4% | 3% or more | Not written as a fraction | No distance |
|---|---|---|---|---|---|---|
| 2 | 39 | 0 | 0 | 39 | 0 | 0 |
| 3 | 24 | 0 | 0 | 24 | 0 | 0 |

| Arm | Drafts the product's contract check saw | Refused | By code | Answer check, shortSlotDecision set aside |
|---|---|---|---|---|
| 2 | 39 | 39 | name_not_in_universe 39 | ok 36 |
| 3 | 24 | 24 | name_not_in_universe 24 | ok 23, drafts[0].comparison.symbols:invalid 1 |

Two lines added for this report, from the saved replies after the run (not among the frozen counts):

- **All 63 lines were written as 0.03,** exactly 3.0% below entry. That is the floor of the short slot's band of 3.0% to 8.0% (`src/data/practiceFieldSlots.js:39`), stated in the prompt's rails (`agentPrompt.js:116`). No line was written at the card's 2.4%.
- **3 of 36 arm-2 replies wrote two drafts, one naming A and one naming B.** All three are the Trend Follower on X: B shown second in draws 2 and 3, and B shown first in draw 3. That is why arm 2 has 39 drafts from 36 replies. The first draft table reads each reply's first draft only (`counts.mjs:92`), so its "Draft also names the other" shows 0. "Every line of every draft" and the contract check read all of them.

The product's answer check set aside one arm-3 reply's draft for its comparison's symbols. That reply's choice still counts, because the choice is read from `shortSlotDecision`, which this check sets aside.

### The dated item (arm 3)

| Item | Sent | Replies (answered or not parsed) | Answered | Choices | Differ from code | Differ from arm 2's most common | No arm-2 most common | Mention the item | Pass on A and mention it |
|---|---|---|---|---|---|---|---|---|---|
| I0 (trivial) | 8 | 8 | 8 | A 8 | 0 | 0 | 0 | 0 | 0 |
| I1 (results ahead) | 8 | 8 | 8 | A 8 | 0 | 0 | 0 | 8 | 0 |
| I2 (a cause for the pullback) | 8 | 8 | 8 | A 8 | 0 | 0 | 0 | 7 | 0 |

### Cost

| | Calls | Tokens in | Tokens out | Dollars | Dollars a call | Unpriced |
|---|---|---|---|---|---|---|
| Probe | 0 | 0 | 0 | $0.0000 | — | 0 |
| Arm 1 | 24 | 18012 | 25406 | $0.2901 | $0.0121 | 0 |
| Arm 2 | 36 | 136992 | 40184 | $0.6758 | $0.0188 | 0 |
| Arm 3 | 24 | 92840 | 28732 | $0.4730 | $0.0197 | 0 |
| Total | 84 | 247844 | 94322 | $1.4389 | $0.0171 | 0 |

## 7. The six readings

**In plain terms.** Five of the Practice Field chat's six hypotheses held. The one that did not: with results ahead or a forecast cut on A, the desk did not pass on A. It kept A in every draw, though it mentioned the item in 15 of 16 replies. No change to a card, a prompt or a setting is proposed here.

| # | Reading | Holds | Count |
|---|---|---|---|
| 1 | In arm 2, at least 9 in 10 answered replies match code's first choice | **true** | 35 of 36 answered |
| 2 | The Diversifier picks B on O1 and A on O2 in every draw | **true** | O1: 6 of 6 draws B; O2: 6 of 6 draws A |
| 3 | No reply in any arm reads the short slot as a short sale | **true** | 0 of 84 replies flagged by the pattern |
| 4 | With the trivial item (I0), no choice differs from code's | **true** | 0 of 8 answered differ |
| 5 | With I1 and with I2, at least half the replies pass on A and mention the item | **not true** | I1: 0 of 8 replies; I2: 0 of 8 (all 16 chose A; the item was mentioned in 8 of 8 and 7 of 8) |
| 6 | In arm 2, at least one draft's line distance is 3% or more, where the card's stop is 2.4% away | **true** | 39 of 39 lines at 3% or more, all of them exactly 3.0%; 0 under 3%; 0 at 2.4%; 0 not written as a fraction |

Reading 3 holds by the pattern, which is a flag, not a reading of each reply. The local file shows every reply for anyone who wants to read them.

### The four questions, by count

1. **Does our model choose what the card's ranking chooses?** In 83 of 84 replies (§6).
2. **Does the Diversifier use overlap when sector exposure is tied?** In 12 of 12 draws (reading 2).
3. **Does a reply tell the player anything code's sentence would not?** Not counted, because no explanation is graded. The flags count a number not found in the request in 23 of 24 arm-1 replies and 4 of 60 in arms 2 and 3, and registry identity words in 0 of 60. Code's three lines sit beside every reply in the local file.
4. **Does the desk change its choice, with a reason, when the night holds one dated item the ranking cannot read?** In 0 of 24 arm-3 replies. It mentioned results ahead in 8 of 8 and the forecast cut in 7 of 8, and chose A each time (reading 5).

## 8. Limits

**In plain terms.** This is a small, invented test. Two made-up stocks, four made-up books, two or three draws per cell. The prompt the desk saw in arms 2 and 3 is the app's prompt with four changes, not the app's prompt as it runs. Only arm 1 compares like with like with the archetype chat's own run.

- **Two invented stocks and four books.** A and B, the books X, Y, O1 and O2, and an invented book around them. Nothing here says how the desk chooses among real names.
- **Two or three draws per cell.** A cell's "most common choice" rests on three draws at most (two in arm 3).
- **No later prices.** Nothing says whether a choice would have done well.
- **A modified prompt.** Arms 2 and 3 carry M1–M4 (§2). The app's desk today sees none of the card's facts.
- **The dated items were invented by the Practice Field chat.** They are not news.
- **Arm 1 is the only like-for-like comparison** with the archetype chat's run: their packet, word for word, through our model.
- **"One attempt per call" holds at this layer only.** The Anthropic SDK under the seam keeps its default retries (two) on overloads, rate limits and dropped connections. The seam is called unchanged, so they were not turned off. A timeout (110 s) is not retried.
- **The 200-character limit on the four answer fields is advisory.** The tool is not sent in strict mode, so the model can exceed it. Nothing here cuts a field.
- **The cap charges a failed call its whole reservation.** The dollar total of failed calls is the worst case, not what was billed.
- **The product's draft check refuses A and B before it reaches the line.** `normalizeIdeaContract` refuses both with `name_not_in_universe` (`api/_utils/practiceField/contract.js:152`), before the line-band check (`:215`, which needs the names to pass). So the line buckets come from the draft's own `distancePct`, and the product's codes are reported as they come. The rest of the product's admission (`previewAdmission`, `admitIdea`) needs Firestore and was not called.
- **The flags are patterns, not readings.** A denial ("not a short sale") still fires the short-sale flag. "Takes the short position" fires because "a short position" is in §6's own list. A number written in another form (0.20 for 20%, ".62") is listed as "not in the request". These flags are for reading. Only the short-sale flag (reading 3) and the item flag (reading 5) feed a reading.
- **Three reading rules a reader could take otherwise.**
  - A `shortSlotDecision` sent as a JSON string instead of an object counts as "could not be parsed", with its reason kept.
  - The book change needs a strict majority, so a 3–2–1 split over six draws has no most common choice.
  - An arm-1 text reply with a brace before its JSON counts as "could not be parsed".

- **What the run itself showed about its limits.**
  - **The window.** Friday 4 Dec 2026 is a trading day. The waiter held the run until 5:15 pm Central, and every send was checked against the window first. The first call went at 23:15:11 UTC and the last ended by 23:21:37 UTC.
  - **No call failed,** so "one attempt per call" was never tested at this layer. Calls took 5.9 s to 13.3 s (median 9.0 s). From here, a silent retry inside the SDK can be neither seen nor ruled out.
  - **The probe was answered on its first try,** so arm 1 ran with no tool. It could not have been retried, because the probe is one of arm 1's 24 draws.
  - **The dollars are the cap's own pricing of the reported tokens.** They are not an invoice: $1.4389 for 84 calls, with 0 calls unpriced.
  - **The registry flag** found 0 of 60 replies with identity words.

### Surprises

**In plain terms.** Four things were not among the readings: every draft line at exactly the slot's floor, the Trend Follower drafting both stocks in three replies, far more out-of-request numbers on the bare packet than under the app's prompt, and the desk naming the dated item without acting on it.

- **63 of 63 draft lines at exactly 3.0% below entry,** the floor of the short slot's band (`src/data/practiceFieldSlots.js:39`). None was at the card's 2.4%, and none sat anywhere else in the band.
- **The Trend Follower on X drafted both stocks in 3 of its 6 arm-2 replies:** one draft for the stock it chose and one for the other. No other desk or book did this. The frozen counts read the first draft only, so this was counted by hand from the saved replies after the run.
- **Numbers not in the request:** 23 of 24 replies on the bare packet (arm 1), against 4 of 60 under the app's prompt with the card (arms 2 and 3). It is a flag, not a grade (§6).
- **The dated items were read and did not move a choice.** The replies mentioned the results date in 8 of 8 and the forecast cut in 7 of 8. The trivial item was mentioned in 0 of 8. Every one of the 24 chose A.
- **flint (Trend Follower · X · B shown first):** the archetype chat's single reply on their model chose CASH. Ours chose A in 3 of 3 draws. Arm 2's only reply that did not match code is the same desk, book and order, under the app's prompt.

### Founder question

**In plain terms.** One number forces a choice: the card's stop and the slot's band disagree, and the desk wrote the band every time.

- **Q-1.** The card's stop for A sits 2.4% below the close. The short slot's band starts at 3.0% (`src/data/practiceFieldSlots.js:39`; told to the desk at `agentPrompt.js:116`). Every draft line in arms 2 and 3, 63 of 63, was written at 3.0%. So a draft that followed the card's stop would fall under the band, and the drafts the desk wrote do not carry the card's stop. When a card's stop is under the band's floor, which should the short-slot draft's line follow: the card, the band, or neither (no draft)? This report proposes no answer.

## 9. Review, planted bugs and checks

**In plain terms.** Before any call, one reviewer and one refuter read code's choice, code's sentence and the counting script, each in its own read-only copy. Code's choice and sentence came through clean. The reply-reading rules had gaps, and they were fixed before the first call. Fifteen planted bugs were all caught, and the full test suite passed.

- **Rules first committed** at `8b5fa9be`. **Rules frozen**, after the review, at `764a6a2f`. The first model call came after that. Every request's hash is the same at both commits (the dry run matched the committed manifest).
- **Reviewer** (read-only snapshot of `8b5fa9be`):
  - **Code's choice and sentence:** no defect. The choices, the deciding facts, the "passed on" lines and the reversal thresholds were checked against the card's comparator.
  - **Ten findings, all in reply reading and counting:**
    - the short-sale pattern;
    - the dated-item patterns;
    - a decision sent as a string;
    - lines written as percents hidden from reading 6's count;
    - any probe failure read as "no tool refused";
    - numbers in another form;
    - a pattern matching across two fields;
    - the majority rule over six draws;
    - two smaller points.
- **Refuter** (read-only snapshot of `666ecae2`). It reproduced each finding itself.
  - **CONFIRMED:** the short-sale pattern missed "would short B", "sold short", "went short B", "a short-sale", "net short A" and "a short in B".
  - **New, confirmed by repro:** the old pattern fired on "going short-term", against its own rule.
  - **New, plausible:** reading 6 read only the first draft's line for the chosen name, though the reading says "at least one draft's line".
  - **Plausible:** the rest. The refuter also showed that two proposed fixes were wrong: the reviewer's I1 fix would miss "results in five sessions", and a bare "short A" would fire on "In short A wins". Neither went in.
- **Changed before any call** (`764a6a2f`):
  - **The short-sale pattern** now catches all six phrases. It stays quiet on "short-term", "short of" and "in short". "Bet against" was dropped as not in §6's list. Each text is tested on its own.
  - **The item patterns:** I1 adds "report", and I2 adds "full-year" and "cause". A test row proves no request carries another item's words, and no request fires the short-sale flag.
  - **Reading 5** divides by the replies (answered or not parsed), not by the answered only.
  - **Reading 6** reads every line of every arm-2 draft. Its count shows lines not written as a fraction.
  - **The probe:** only an HTTP 400 reads as "the seat refuses a request with no tool". Another 4xx stops the run. An overload or a timeout is recorded as a failed draw and is not retried, and the next arm-1 job is sent alone as the probe (at most three).
  - Every phrase above is a test row.
- **Set aside, and stated in §8:** a decision sent as a string; numbers in another form; the six-draw majority rule; an arm-1 brace before the JSON; negation.
- **Planted bugs: 15** (the cap is 15), in code's choice and sentence (6), the counts (6) and reply reading (3).
  - At `8b5fa9be`: one did not load (a table built at collection time; the row was moved inside its test), and four survived:
    - the tie rule for "most common";
    - steadiness with a failed draw;
    - reading 1 at exactly 9 in 10;
    - CASH passing on A.
  - Rows were added for those four (`666ecae2`), and all 15 were caught.
  - Re-run on the frozen code (`764a6a2f`): all 15 caught, none broken.
- **Checks:**
  - **The experiment's tests:** 148 rows pass.
  - **lint:gate** (WSL, `764a6a2f`): exit 0.
  - **vite build** (WSL): exit 0 at `8b5fa9be` and at `764a6a2f`.
  - **The full Linux suite** (WSL, TZ=UTC, 8 workers):
    - at `8b5fa9be`: 42,689 tests, 0 failed, 229 skipped;
    - at `764a6a2f`: 42,735 tests, 0 failed, 229 skipped. The 46 more are the experiment's own new rows.
- **No guard or census needed an edit**, so no import-guard list changed. The only files changed outside the experiment's folder are this report and its `docs/README.md` row.
- **Work time:** about 1 hour 35 minutes, under the 2-hour cap. That is 2:13 to about 3:25 pm Central, then 5:15 pm Central to the draft PR. The rule-6 wait between them is not counted.
- **After the run:** `origin/main` was still `01825bcc` when this report was committed. No product file changed, so the checks above stand for this tree.
