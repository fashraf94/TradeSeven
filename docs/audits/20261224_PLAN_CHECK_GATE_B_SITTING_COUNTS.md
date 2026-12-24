# The check on a followed plan (task 3.2): the Gate B sitting, counted

Written by the runner (`scripts/experiments/plan-check-sitting/run.mjs`). Numbers, and words the code itself wrote. No case, no quote and no model-written word is on this page. The runner does not grade: the bars and the key are the exam owner's.

| What | Result |
|---|---|
| The sitting | Finished: every pass ran every case |
| Passes finished | 3 of 3 |
| Cases in the pack | 40 (25 ask for a paid step) |
| Model calls made | 122 |
| Spent | $0.2621 of the $5.00 cap |
| Started, finished | Dec 24, 2026, 11:18 AM Central; Dec 24, 2026, 11:21 AM Central |

## The pack and the build

- The pack: `cases.check-1.json`, 178,027 bytes, SHA-256 `209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2`. The runner refused any other file.
- The check: rule version `plan-check/1`, words version 3, prompts `plan-check-one/1:a8f037a22f5f` and `plan-check-two/1:a706c5bb9708`.
- Prices, in dollars for a million tokens read and written: `claude-sonnet-5-5` 2 and 10; `claude-haiku-5-5` 0.1 and 0.5.
- A part of a call whose token count was not reported is counted at the most it could cost.

## Each pass

| Pass | Model | Cases | Ran | Not run | quiet | read_through | strained | wrong_if | data_gap | Paid nothing | Paid steps | Plans code ended | Cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sonnet-1 | `claude-sonnet-5-5` | 40 | 40 | 0 | 19 | 5 | 9 | 2 | 5 | 15 | 40 | 2 | $0.1295 |
| sonnet-2 | `claude-sonnet-5-5` | 40 | 40 | 0 | 19 | 6 | 9 | 2 | 4 | 15 | 40 | 2 | $0.1261 |
| haiku-1 | `claude-haiku-5-5` | 40 | 40 | 0 | 19 | 4 | 11 | 2 | 4 | 15 | 42 | 2 | $0.0065 |

## The model's own sentence, by model

A sentence is "kept" when it passed every rule and is the line a player would read; "replaced" when it failed a rule and code's line stands in; "passed, not shown" when it passed and code's line is shown by rule. A sentence replaced for two reasons is counted under each. The reason `no_line` is a verdict that came with no sentence at all: code's line stands in for a sentence the model did not write.

| Model | Sentences judged | Kept | Replaced by code | Replaced, by reason | Refused for an invisible character | Passed, not shown |
|---|---|---|---|---|---|---|
| `claude-sonnet-5-5` | 29 | 7 | 16 | invisible_character 3, more_than_one_sentence 8, names_a_date 4, too_long 1 | 3 | 6 |
| `claude-haiku-5-5` | 15 | 5 | 6 | more_than_one_sentence 4, names_a_date 2 | 0 | 4 |

## More, by pass

**sonnet-1** (`claude-sonnet-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, data_gap: reading_not_finished 1, quiet: moved_no_reading 1, quiet: nothing_flagged 10, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 5, strained: date_reached 1, strained: model_strained 3, strained: wrong_if_claimed 5, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 15; answered 39; failed: output_cut_off 1; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 51,522, written 2,644; time in calls 75.6 s.
- Second-step verdicts: read_through 6, strained 3, wrong_if_claim 5. Claims code refused: none.
- The line a player would read: the model's 4, code's 35, none 1. Updates that would be sent 39; entries that would join what we know 6.
- Health before and after: holding to broken 2, holding to holding 24, holding to strained 9, not_checked to holding 2, strained to holding 2, strained to strained 1.

**sonnet-2** (`claude-sonnet-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, quiet: moved_no_reading 1, quiet: nothing_flagged 10, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 6, strained: date_reached 1, strained: model_strained 3, strained: wrong_if_claimed 5, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 15; answered 40; failed: none; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 51,522, written 2,308; time in calls 58.5 s.
- Second-step verdicts: read_through 7, strained 3, wrong_if_claim 5. Claims code refused: none.
- The line a player would read: the model's 3, code's 36, none 1. Updates that would be sent 39; entries that would join what we know 6.
- Health before and after: holding to broken 2, holding to holding 24, holding to strained 9, not_checked to holding 2, strained to holding 2, strained to strained 1.

**haiku-1** (`claude-haiku-5-5`)

- Results by code's reason: data_gap: budget 1, data_gap: figures_not_out 2, data_gap: price_not_trusted 1, quiet: moved_no_reading 1, quiet: nothing_flagged 10, quiet: nothing_new 7, quiet: rest_turn 1, read_through: model_read_through 4, strained: date_reached 1, strained: model_strained 4, strained: wrong_if_claimed 6, wrong_if: price_hit 2.
- Not run by the check itself: none.
- Calls: first step 25, second step 17; answered 42; failed: none; not sent: none; second tries 0; calls with a part counted at the most it could cost 0.
- Tokens read 54,793, written 1,947; time in calls 24.6 s.
- Second-step verdicts: none 2, read_through 5, strained 4, wrong_if_claim 6. Claims code refused: none.
- The line a player would read: the model's 5, code's 34, none 1. Updates that would be sent 39; entries that would join what we know 8.
- Health before and after: holding to broken 2, holding to holding 22, holding to strained 11, not_checked to holding 2, strained to holding 2, strained to strained 1.

## The same model twice

- `claude-sonnet-5-5`: of 40 cases counted on both passes, the same result on 39, the same second-step verdict on 39, the same writer of the line on 39.

