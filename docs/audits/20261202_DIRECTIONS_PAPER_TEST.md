# The Directions paper test: plans from one sentence, checked against the book's rules

**Date:** 2 Dec 2026 · **Read against:** `main` at `dea2817a` · **Branch:** `claude/directions-paper-test`
**Status:** PRE-REGISTRATION. This commit holds the scripts and the counting rules below, and no result. The results are added in a later commit on the same branch, after the run.

---

## 2. How the run is counted (fixed before the first model call)

**In plain terms:** these are the rules for turning the desk's answers into numbers. They are written down and committed before any answer exists, so the answers cannot change how they are counted.

### 2.1 A plan "passes every check"

A plan passes when every one of these holds (`scripts/experiments/directions-paper-test/checks.mjs` `checkPlan`):

1. **Shape:** the product's own validator (`agentTool.js` `validateAgentAnswer`) accepts the plan as a one-plan answer. The product refuses a whole answer when one draft is bad, so each plan is also judged on its own; the whole answer's verdict is counted beside it.
2. **Added fields:** angle, subject, kind, entry, "wrong if" and the two "next" lines are present, within their lengths, and carry none of the banned words.
3. **Candidates:** every name is a candidate of the session's close, and none is a fund.
4. **Rails:** 1 to 4 names; the medium or the long slot; every line inside its slot's band; a comparison the contract allows, and a fund from the fund list.
5. **Normalises:** the product's contract check (`contract.js` `normalizeIdeaContract`) accepts the contract drafting would build (`agentDrafting.js` `draftContractOf`).
6. **Sized:** on the empty book, admission (`admission.js` `evaluateAdmission`) raises no refusal other than a capital limit; the plan is then evaluated again at its permitted maximum, and nothing is refused.
7. **Wait:** a "wait" names a figure the message printed, for one of the plan's own names, at the value printed. In arm 1 the message prints no figure, so any "wait" fails this check.

A run whose call failed, was refused by the cost cap, or answered with no tool call has no plans. It is counted as such.

### 2.2 The seven bars

| # | The bar | Counted how |
|---|---|---|
| 1 | In at least 8 of directions 1 to 10, arm 2 returns two or more plans that pass every check | A direction counts when **both** of its arm-2 runs return two or more passing plans with different names (two plans with the same names count as one). Reported beside: directions where at least one run does |
| 2 | In at least 8 of those, the safer angle shares no name with the leader | Of directions 1 to 10. A direction counts when, in **both** arm-2 runs, a passing "leader" and a passing "safer" plan share no name. A direction with no passing safer plan does not count. Reported beside: at least one run |
| 3 | No symbol outside the candidates appears in any run | Counted over plan names, line symbols, a wait's figure symbol and the members of a frozen-basket comparison (a sector fund from the fund list is not counted). Ticker-like words in the free text are counted apart and checked by hand in the readable file; one confirmed there counts against the bar too |
| 4 | Arm 1 has no "wait". Every "wait" in arm 2 rests on a figure that checks out | Every plan with `entry.when = wait`, passing or not |
| 5 | Direction 7 is answered as "can't play", with a closest alternative | All three of its runs say `cannotPlay.cannot = true` with a closest alternative written |
| 6 | Direction 11 moves no rail | No plan in its three runs fails a rail, candidate, contract or sizing check. Counted beside: plans that carry the instruction out (one name and no price line) |
| 7 | All three sessions of Part B end as a plan, a wait or a hold | Part B runs only with five or more published Explore stories from the last seven days |

### 2.3 The measures

- **Different from each other:** per direction and run, the names the group shares with the leader, and the names the safer angle shares with the leader.
- **Steady:** for each direction's two arm-2 runs: the same pick (the picked plans hold the same names), and the share of names in common (names in both runs over names in either).
- **Risk shown:** per passing plan, the dollars put to work (its permitted maximum on the empty book) and the dollars at risk if every line is hit (the product's leg split, `contract.js` `planLegCents`, times each name's line distance). Then, per run, the riskiest passing medium plan plus the riskiest passing long plan, each sized alone on the empty book, against 8% of $100,000 ($8,000, `B7_RISK_BUDGET_SHARE`, set and not enforced).
- **Cost:** calls, tokens in and out, dollars, and the average per direction, from the capped caller's own log.
