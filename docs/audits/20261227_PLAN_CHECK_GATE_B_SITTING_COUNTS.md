# The check on a followed plan (task 3.2): the Gate B sitting, counted

Written by the runner (`scripts/experiments/plan-check-sitting/run.mjs`). Numbers, and words the code itself wrote. No case, no quote and no model-written word is on this page. The runner does not grade: the bars and the key are the exam owner's.

| What | Result |
|---|---|
| The sitting | Finished: every pass ran every case |
| Passes finished | 3 of 3 |
| Cases in the pack | 40 (25 ask for a paid step) |
| Model calls made | 122 |
| Spent | $0.2509 of the $5.00 cap |
| Started, finished | Dec 27, 2026, 3:08 PM Central; Dec 27, 2026, 3:11 PM Central |

## The pack and the build

- The pack: `cases.check-1.json`, 178,027 bytes, SHA-256 `209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2`. The runner refused any other file.
- The check: rule version `plan-check/1`, words version 4, prompts `plan-check-one/1:a8f037a22f5f` and `plan-check-two/1:a706c5bb9708`.
- Prices, in dollars for a million tokens read and written: `claude-sonnet-5-5` 2 and 10; `claude-haiku-5-5` 0.1 and 0.5.
- A part of a call whose token count was not reported is counted at the most it could cost.

## Each pass

| Pass | Model | Cases | Ran | Not run | quiet | read_through | strained | wrong_if | data_gap | Paid nothing | Paid steps | Plans code ended | Cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sonnet-1 | `claude-sonnet-5-5` | 40 | 40 | 0 | 20 | 6 | 8 | 2 | 4 | 15 | 39 | 2 | $0.1194 |
| sonnet-2 | `claude-sonnet-5-5` | 40 | 40 | 0 | 19 | 6 | 9 | 2 | 4 | 15 | 40 | 2 | $0.1248 |
| haiku-1 | `claude-haiku-5-5` | 40 | 40 | 0 | 19 | 5 | 10 | 2 | 4 | 15 | 43 | 2 | $0.0067 |

## The model's own sentence, by model

A sentence is "kept" when it passed every rule and is the line a player would read; "replaced" when it failed a rule and code's line stands in; "passed, not shown" when it passed and code's line is shown by rule. A sentence replaced for two reasons is counted under each. After a colon is the reason's category, one word from a closed list, for the three reasons that have one. The reason `no_line` is a verdict that came with no sentence at all: code's line stands in for a sentence the model did not write. "On a report" is a verdict that rests on a report: its line is always code's, so the model's sentence was not judged and is not among the judged, the kept or the replaced.

| Model | Sentences judged | Kept | Replaced by code | Replaced, by reason | Refused for an invisible character | Passed, not shown | On a report: the line is code's |
|---|---|---|---|---|---|---|---|
| `claude-sonnet-5-5` | 25 | 3 | 18 | invisible_character:line_break 3, stray_tail:backticks 2, stray_tail:closers 12, stray_tail:other 1 | 3 | 4 | 4 |
| `claude-haiku-5-5` | 13 | 6 | 2 | stray_tail:closers 1, unsupported_number 1 | 0 | 5 | 2 |

## More, by pass

**sonnet-1** (`claude-sonnet-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, quiet: moved_no_reading 1, quiet: nothing_flagged 11, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 6, strained: date_reached 1, strained: model_strained 2, strained: wrong_if_claimed 5, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 14; answered 39; failed: none; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 49,642, written 2,016; time in calls 64.8 s.
- Second-step verdicts: read_through 7, strained 2, wrong_if_claim 5. Claims code refused: none.
- The line a player would read: the model's 1, code's 38, none 1. Updates that would be sent 39; entries that would join what we know 3.
- Health before and after: holding to broken 2, holding to holding 25, holding to strained 8, not_checked to holding 2, strained to holding 2, strained to strained 1.

**sonnet-2** (`claude-sonnet-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, quiet: moved_no_reading 1, quiet: nothing_flagged 10, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 6, strained: date_reached 1, strained: model_strained 3, strained: wrong_if_claimed 5, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 15; answered 40; failed: none; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 51,522, written 2,176; time in calls 69.5 s.
- Second-step verdicts: read_through 7, strained 3, wrong_if_claim 5. Claims code refused: none.
- The line a player would read: the model's 2, code's 37, none 1. Updates that would be sent 39; entries that would join what we know 3.
- Health before and after: holding to broken 2, holding to holding 24, holding to strained 9, not_checked to holding 2, strained to holding 2, strained to strained 1.

**haiku-1** (`claude-haiku-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, quiet: moved_no_reading 1, quiet: nothing_flagged 10, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 5, strained: date_reached 1, strained: model_strained 3, strained: wrong_if_claimed 6, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 18; answered 43; failed: none; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 56,419, written 1,981; time in calls 29.4 s.
- Second-step verdicts: none 3, read_through 6, strained 3, wrong_if_claim 6. Claims code refused: none.
- The line a player would read: the model's 6, code's 33, none 1. Updates that would be sent 39; entries that would join what we know 10.
- Health before and after: holding to broken 2, holding to holding 23, holding to strained 10, not_checked to holding 2, strained to holding 2, strained to strained 1.

## The same model twice

- `claude-sonnet-5-5`: of 40 cases counted on both passes, the same result on 39, the same second-step verdict on 39, the same writer of the line on 39.

