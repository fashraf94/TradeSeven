# Build record: the archetype's own sentence, session 1 (the pure core)

**Date:** 27 Dec 2026. **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence`, cut from `main` at `a18336d37`, with `origin/main` `b0b275397` merged in. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call, no vendor call, nothing live, no deploy.

The go: the plan thread's page of 27 Dec 2026, 3:58 PM CT ("the go"), and its page of 4:02 PM CT ("the exam's changes"), which replaces the go where the two differ. Both follow the first prompt of 25 Dec 2026 (its rules 1 to 15) and the builder's first look of 27 Dec 2026.

A bare file name is under `api/_utils/archetypeSentence/`. Lines are those of `6cc502b7d`, the last commit before this record. Every `path:line` here was looked up in that tree by a script (VERIFIED). Every row, number and date in this record is made up. No real stock, company, sector or fund is named.

## 1. Verdict

| What the go asked | Result |
|---|---|
| Session 1, the pure core: versions and closed lists, the packet builder, the system words and the two texts, the answer's shape, the checks, made-up rows, the replay test | **Built.** Seven files that ship, in a new folder. Sections 2 to 7 |
| No store, no network, no switch, and nothing calls it | **Yes.** Held by the folder's own guard. Section 11 |
| The packet holds the read and the plan's own dates, and nothing from the fact sheet | **Yes.** The builder takes four keys and refuses any other. Section 3 |
| Each reading carries its approved name; the gaps and the count of sessions are handed over | **Yes.** Section 3 |
| A closed one-value field stands last in the answer; the answer's own ending is dropped before any check | **Yes.** Sections 4 and 6 |
| The checks, each with a reason code and a category from a closed list | **Twelve reasons, and one note.** Section 6 |
| Rule 5's words written out in one file, with the exam's seven | **17 words, 41 forms, three categories.** Section 6 |
| Examined families are a closed list of their own: `tf1` and `dv1` | **Yes.** A family planted in the read gets no packet, no words and no shape. Section 8 |
| The test named P1 | **146 planted bad answers, each caught for its own reason and category; 36 near misses that pass; 36 good sentences that pass.** Section 10 |
| The two "what it weighs" texts | **DRAFTS, not approved.** Printed whole in section 5. The archetype thread reads them, then the founder approves them |
| The plan check's function, or the same rules in this folder | **The same rules, written in this folder**, and why. Section 9, rows 1 and 21 |
| The guards | **Three lists joined:** the two the go names, and the fact sheet's list of files that name it, by the plan thread's ruling after that list turned red. Section 11 |
| The exam stays blind | **Yes.** Made-up rows only. No stored scan row was read |
| The reader: one fresh Sonnet 5.6, read-only | **3 MAJOR, 5 MINOR, 4 NOTE, all 12 confirmed.** Ten fixed, two left as written limits with a reason. Section 12 |
| The full suite, once, in WSL | **Exit 0.** Test Files: 2099 passed, 16 skipped (2115). Tests: 60056 passed, 231 skipped (60287). A first run, before the fact sheet's list had its two entries, came back with that one red test. |
| The lint gate | **Exit 0** |
| The trial merge with `origin/main` | **Merged for real, twice, no conflict:** `origin/main` `b0b275397` is in the branch. The two open drafts (1247, 1251) merge clean in a trial too. |
| Sessions 2 and 3 | **Not started.** Each needs its own go |

## 2. What is in the folder

| File | Lines | What it is |
|---|---|---|
| `source.js` | 26 | The one door: every name this folder takes from another folder comes through it. Seven lines of re-exports |
| `model.js` | 227 | The versions and every closed list: the examined families, the lines by code, the stored checks, the readings with their names, the paths that may be marked not known, the builder's keys, why no packet is built, the answer's keys, the reasons and their categories |
| `packet.js` | 218 | `packetOf`, the pure packet builder, and `notKnownOf` |
| `prompt.js` | 135 | The system words, the two DRAFT texts, the prompt's version, the answer's shape, the user message |
| `sentenceEnd.js` | 243 | Where a sentence ends, and the answer's own ending that is dropped |
| `words.js` | 120 | Rule 5's words written out, the number words, the words for a day only a clock can place |
| `checks.js` | 241 | `checkAnswer`, the checks before a sentence may be shown |
| `__fixtures__/rows.js` | 51 | The made-up rows: the read's own fixture rows under a made-up symbol, one or more for every line of both families |
| `packet.test.js` | 519 | 272 tests: the replay, the closed list of paths, planted values, no sheet, why no packet is built, the gaps and counts by hand |
| `checks.test.js` | 578 | 247 tests: P1, every failed check kept, the dropped ending, the lists by hand |
| `sentenceEnd.test.js` | 186 | 94 tests |
| `words.test.js` | 172 | 94 tests |
| `prompt.test.js` | 272 | 39 tests |
| `examinedFamilies.test.js` | 114 | 30 tests, with a third family planted in the read, and the read doubled to answer outside this folder's lists |
| `archetypeSentenceImportGuard.test.js` | 278 | 40 tests: what the folder loads and reaches, that it is pure, that nothing calls it |

The folder's own tests: 7 files, 816 tests.

Three files outside the folder were changed, each by list entries only: `api/_utils/archetypeRead/archetypeReadImportGuard.test.js`, `api/_utils/planPicture/planPictureImportGuard.test.js` and `api/_utils/factSheet/factSheetImportGuard.test.js` (section 11).

## 3. The packet, as built

The packet is one JSON object, built by one pure function, `packetOf` (`packet.js:142`), from plain values. It names no stock, no company, no sector and no fund. Its version is `archetype-sentence-packet/1`. It holds the read and the plan's own two dates, and nothing from the fact sheet.

**Formats.** Every number is a text, written the way the plan page writes it, so a sentence can copy it letter for letter.

| Kind | Written as | Example |
|---|---|---|
| A price | a dollar sign, commas at the thousands, two decimals | `$100.40` |
| A volume figure, "times its usual" | one decimal, no unit | `1.4` |
| A move over 20 sessions | a sign, two decimals, a percent sign | `+3.51%` |
| A gap or a size, as a percent of the close | one decimal, no sign, no percent sign | `2.8` |
| The target's distance over the stop's | one decimal, no unit ("times") | `2.1` |
| A date | twice: `date` as year-month-day for code, `text` as weekday, month, day for the sentence | `2026-12-21`, `Mon Dec 21` |
| A count of sessions | a whole number | `9` |

**The fields, in the packet's own order.**

| Field | What it holds | Where the value comes from |
|---|---|---|
| `packet` | The packet's version. Always `archetype-sentence-packet/1` | A constant |
| `family` | The rule family of the player's archetype: `tf1` (the Trend Follower's) or `dv1` (the Diversifier's). A closed list of two | The caller's `family` |
| `night.date`, `night.text` | The night the numbers are of | The stored row's session |
| `read.answer` | Code's answer: `found`, `waiting` or `nothing_yet` | The read's answer for the stored row |
| `read.code` | The number of code's line: `T1` to `T9`, `D1` to `D8` | The read |
| `read.reason` | Code's reason code. One reason for each line (the lists are in the answer's shape below) | The read |
| `read.line` | Code's fixed line, as the player reads it, with the sector's name written as "its sector" | The read's line, filled again with "its sector" in the sector's place |
| `read.checks[]` | The checks the scan stored on the row, each as `{ id, holds }`, in a fixed order. Nine for `tf1`: `regime_stack`, `slow_rising`, `regime_stack_down`, `slow_falling`, `breakout_close`, `breakout_volume`, `pullback_touch`, `pullback_close`, `extension`. Three for `dv1`: `close_above_average`, `prior_close_at_or_under_average`, `ahead_of_sector_fund`. `holds` is true or false. The two sides of each check are left out | The stored row's own checks, carried by their ids, never judged again |
| `readings.<key>.name` | The page's own words for that reading, as a value | A closed list in `model.js` |
| `readings.<key>.text` | The number as the page writes it | The stored row, read by the read's own rules |
| `closeAgainst.<key>.side` | Where the close stands against that reading: `above`, `under` or `at` | Code compares the two stored numbers |
| `closeAgainst.<key>.percent` | How far, as a percent of the close. `0.0` when it is exactly at it | The plan page's own size function |
| `levels` | `null` unless the read's answer is found: on every waiting and nothing-yet night, and so on a setup the player's plans already cover. Marked not known, whole, where a found setup has no levels. Else the fields below | The read |
| `levels.stop`, `levels.target` | The stop and the target, as prices. The target alone can be marked not known | The read's levels |
| `levels.stopSize`, `levels.targetSize` | Each one's distance from the close, as a percent of the close | The row's stored distances, through the page's size function |
| `levels.targetOverStop` | The target's distance over the stop's, in times | The row's stored ratio, as the page writes it |
| `levels.targetCloser` | `true` when the target is the closer of the two | The same |
| `cover.sectorCovered` | Only for `dv1`, and only on a night when the read asked whether the player's other followed plans already sit in the stock's sector: `false` on lines D1, D2 and D8, `true` on line D3. On every other line the packet has no `cover` at all | The read's join with the player's other followed plans |
| `plan.followed.date`, `.text` | The day the plan was followed | The plan's own document |
| `plan.nextCheck.date`, `.text` | The plan's next check. Marked not known when the plan has none | The plan's own document |
| `plan.nextCheck.sessions` | The number of market sessions from the night to the next check: the session after the night is 1, and the check's own day is counted. Left out when that day is no market session or the calendar does not reach it | Code counts on the market calendar |

**The readings, by family.** Each is `{ name, text }`.

| Family | Key | `name` (the page's words) | Kind |
|---|---|---|---|
| `tf1` | `close` | close | price |
| `tf1` | `sma20` | 20-day average | price |
| `tf1` | `sma50` | 50-day average | price |
| `tf1` | `sma50_5ago` | 50-day average five sessions ago | price |
| `tf1` | `high20` | 20-session high | price |
| `tf1` | `low3` | lowest low of the last three sessions | price |
| `tf1` | `extension_limit` | my limit | price |
| `tf1` | `volume_multiple` | volume, times its usual | times |
| `tf1` | `volume_floor` | a breakout needs at least, times its usual | times |
| `dv1` | `close` | close | price |
| `dv1` | `close_prev` | close one session before | price |
| `dv1` | `sma50` | 50-day average | price |
| `dv1` | `sma50_prev` | 50-day average one session before | price |
| `dv1` | `high20` | 20-session high | price |
| `dv1` | `stock_move_20` | it moved, over 20 sessions | move |
| `dv1` | `sector_move_20` | its sector fund moved, over 20 sessions | move |

**The gaps handed over, so the model never works one out.** `closeAgainst` holds the close against `sma20`, `sma50`, `high20` and `extension_limit` for `tf1`, and against `sma50` and `high20` for `dv1`. `plan.nextCheck.sessions` is the count of sessions to the next check. `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop` are the sizes of the stop and the target.

**Not known.** Three paths can be marked, and no other. A mark stands in the value's place as `{ "notKnown": "<why>" }`.

| Path | Marked when | The why |
|---|---|---|
| `levels` | The read found a setup and draws no levels for it | `no_levels_rule_for_breakout` or `no_levels` |
| `levels.target` | The read draws a stop and no target | `prior_high_not_above_close` |
| `plan.nextCheck` | The plan has no next check | `plan_has_no_next_check` |

**Left out, not marked.** The plan's health. Every move against the sector fund and the market fund from the fact sheet. The next report date. The close on the day the plan was followed. An owed check. Nothing is listed for them and no sentence speaks of them. The builder takes four keys (`family`, `row`, `cover`, `plan`) and refuses any other, so a sheet cannot be handed in.

**What sits side by side for the archetype to weigh.** For the Trend Follower: the close beside its averages and its high, the close beside its limit, the volume figure beside the least a breakout needs, the stop's size beside the target's. For the Diversifier: whether the sector is covered, the stock's move beside its sector fund's, the stop's size beside the target's.

**One packet whole, for each family** (made-up numbers):

```json
{
  "packet": "archetype-sentence-packet/1",
  "family": "tf1",
  "night": {
    "date": "2026-12-21",
    "text": "Mon Dec 21"
  },
  "read": {
    "answer": "found",
    "code": "T1",
    "reason": "pullback_resume",
    "line": "Setup on Mon Dec 21. It is in an uptrend, dipped to its 20-day average ($97.55) in the last three sessions and closed back above at $100.40. The stop would sit at $96.75 and the target at $108.40.",
    "checks": [
      {
        "id": "regime_stack",
        "holds": true
      },
      {
        "id": "slow_rising",
        "holds": true
      },
      {
        "id": "regime_stack_down",
        "holds": false
      },
      {
        "id": "slow_falling",
        "holds": false
      },
      {
        "id": "breakout_close",
        "holds": false
      },
      {
        "id": "breakout_volume",
        "holds": false
      },
      {
        "id": "pullback_touch",
        "holds": true
      },
      {
        "id": "pullback_close",
        "holds": true
      },
      {
        "id": "extension",
        "holds": true
      }
    ]
  },
  "readings": {
    "close": {
      "name": "close",
      "text": "$100.40"
    },
    "sma20": {
      "name": "20-day average",
      "text": "$97.55"
    },
    "sma50": {
      "name": "50-day average",
      "text": "$93.05"
    },
    "sma50_5ago": {
      "name": "50-day average five sessions ago",
      "text": "$91.55"
    },
    "high20": {
      "name": "20-session high",
      "text": "$108.40"
    },
    "low3": {
      "name": "lowest low of the last three sessions",
      "text": "$97.51"
    },
    "extension_limit": {
      "name": "my limit",
      "text": "$103.66"
    },
    "volume_multiple": {
      "name": "volume, times its usual",
      "text": "1.0"
    },
    "volume_floor": {
      "name": "a breakout needs at least, times its usual",
      "text": "1.5"
    }
  },
  "closeAgainst": {
    "sma20": {
      "side": "above",
      "percent": "2.8"
    },
    "sma50": {
      "side": "above",
      "percent": "7.3"
    },
    "high20": {
      "side": "under",
      "percent": "8.0"
    },
    "extension_limit": {
      "side": "under",
      "percent": "3.2"
    }
  },
  "levels": {
    "stop": "$96.75",
    "target": "$108.40",
    "stopSize": "3.6",
    "targetSize": "8.0",
    "targetOverStop": "2.1",
    "targetCloser": false
  },
  "plan": {
    "followed": {
      "date": "2026-12-02",
      "text": "Wed Dec 2"
    },
    "nextCheck": {
      "date": "2027-01-05",
      "text": "Tue Jan 5",
      "sessions": 9
    }
  }
}
```

```json
{
  "packet": "archetype-sentence-packet/1",
  "family": "dv1",
  "night": {
    "date": "2026-12-21",
    "text": "Mon Dec 21"
  },
  "read": {
    "answer": "found",
    "code": "D1",
    "reason": "first_close_above_average",
    "line": "Setup on Mon Dec 21. It closed at $97.30, back above its 50-day average ($95.05) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add its sector, which your plans do not cover. The stop would sit at $91.65 and the target at $104.00.",
    "checks": [
      {
        "id": "close_above_average",
        "holds": true
      },
      {
        "id": "prior_close_at_or_under_average",
        "holds": true
      },
      {
        "id": "ahead_of_sector_fund",
        "holds": true
      }
    ]
  },
  "readings": {
    "close": {
      "name": "close",
      "text": "$97.30"
    },
    "close_prev": {
      "name": "close one session before",
      "text": "$90.20"
    },
    "sma50": {
      "name": "50-day average",
      "text": "$95.05"
    },
    "sma50_prev": {
      "name": "50-day average one session before",
      "text": "$95.10"
    },
    "high20": {
      "name": "20-session high",
      "text": "$104.00"
    },
    "stock_move_20": {
      "name": "it moved, over 20 sessions",
      "text": "+3.51%"
    },
    "sector_move_20": {
      "name": "its sector fund moved, over 20 sessions",
      "text": "+0.20%"
    }
  },
  "closeAgainst": {
    "sma50": {
      "side": "above",
      "percent": "2.3"
    },
    "high20": {
      "side": "under",
      "percent": "6.9"
    }
  },
  "levels": {
    "stop": "$91.65",
    "target": "$104.00",
    "stopSize": "5.8",
    "targetSize": "6.9",
    "targetOverStop": "1.1",
    "targetCloser": false
  },
  "cover": {
    "sectorCovered": false
  },
  "plan": {
    "followed": {
      "date": "2026-12-02",
      "text": "Wed Dec 2"
    },
    "nextCheck": {
      "date": "2027-01-05",
      "text": "Tue Jan 5",
      "sessions": 9
    }
  }
}
```

The marks, as they stand in a packet (a breakout with no levels rule, on a plan with no next check; and a setup with a stop and no target):

```json
{
  "levels": {
    "notKnown": "no_levels_rule_for_breakout"
  },
  "plan": {
    "followed": {
      "date": "2026-12-02",
      "text": "Wed Dec 2"
    },
    "nextCheck": {
      "notKnown": "plan_has_no_next_check"
    }
  }
}
```

```json
{
  "levels": {
    "stop": "$96.76",
    "target": {
      "notKnown": "prior_high_not_above_close"
    },
    "stopSize": "5.1"
  }
}
```

**Size.** As JSON a `tf1` packet is 1,473 to 1,723 characters and a `dv1` packet 1,151 to 1,448, over the fixture's cases.

## 4. The model's answer, as built

The model returns one JSON object with five fields, in this order. The shape is asked for as a JSON schema, one for each family (`schemaOf`, `prompt.js:118`); every field is required and no other field is allowed.

| Field | What it holds | Closed to |
|---|---|---|
| `answer` | The answer word the sentence speaks to | `found`, `waiting`, `nothing_yet` |
| `reason` | The reason code the sentence speaks to | The family's own reason codes: nine for `tf1`, eight for `dv1` (listed in the shapes below) |
| `notKnown` | The packet paths the model treats as not known | A list of `levels`, `levels.target`, `plan.nextCheck` |
| `sentence` | The one sentence | Free text. At most 30 words and 240 characters, held by code |
| `end` | Stands last, after the sentence, so the model cannot write the ending of its answer into the sentence | The one value `end_of_answer` |

Code compares `answer`, `reason` and `notKnown` with its own before it reads the sentence.

The two shapes, whole:

```json
{
  "type": "object",
  "properties": {
    "answer": {
      "type": "string",
      "enum": [
        "found",
        "waiting",
        "nothing_yet"
      ],
      "description": "Exactly the packet's read.answer."
    },
    "reason": {
      "type": "string",
      "enum": [
        "pullback_resume",
        "pullback_resume_no_target",
        "breakout",
        "no_dip_to_the_average",
        "breakout_volume_short",
        "extended",
        "no_trend",
        "downtrend",
        "pullback_resume_no_levels"
      ],
      "description": "Exactly the packet's read.reason."
    },
    "notKnown": {
      "type": "array",
      "items": {
        "type": "string",
        "enum": [
          "levels",
          "levels.target",
          "plan.nextCheck"
        ]
      },
      "description": "The paths the packet marks not known. Empty when it marks none."
    },
    "sentence": {
      "type": "string",
      "description": "One sentence, at most 30 words and 240 characters."
    },
    "end": {
      "type": "string",
      "enum": [
        "end_of_answer"
      ],
      "description": "Always this one value."
    }
  },
  "required": [
    "answer",
    "reason",
    "notKnown",
    "sentence",
    "end"
  ],
  "additionalProperties": false
}
```

```json
{
  "type": "object",
  "properties": {
    "answer": {
      "type": "string",
      "enum": [
        "found",
        "waiting",
        "nothing_yet"
      ],
      "description": "Exactly the packet's read.answer."
    },
    "reason": {
      "type": "string",
      "enum": [
        "first_close_above_average",
        "first_close_above_average_no_target",
        "sector_covered",
        "below_average",
        "below_average_lagging",
        "already_above",
        "lagging_sector",
        "first_close_above_average_no_levels"
      ],
      "description": "Exactly the packet's read.reason."
    },
    "notKnown": {
      "type": "array",
      "items": {
        "type": "string",
        "enum": [
          "levels",
          "levels.target",
          "plan.nextCheck"
        ]
      },
      "description": "The paths the packet marks not known. Empty when it marks none."
    },
    "sentence": {
      "type": "string",
      "description": "One sentence, at most 30 words and 240 characters."
    },
    "end": {
      "type": "string",
      "enum": [
        "end_of_answer"
      ],
      "description": "Always this one value."
    }
  },
  "required": [
    "answer",
    "reason",
    "notKnown",
    "sentence",
    "end"
  ],
  "additionalProperties": false
}
```

## 5. The words the model is given

The system words are the fixed lines below, then the family's own text. The user message is the packet as JSON and nothing else. The prompt's name is `archetype-sentence/1`. Its version is that name and a hash of the family's whole words: `archetype-sentence/1:3391f72b166e` for `tf1` and `archetype-sentence/1:b86f51e0c268` for `dv1`. The whole words are 4,175 characters for `tf1` and 3,977 for `dv1`.

**The fixed lines, the same for every family:**

```text
You write one sentence for a player who follows a research plan on one stock. Code has already judged the stock for the player's archetype, and the player reads code's own line right beside your sentence. You speak as that archetype, about the same facts. You give no advice and make no forecast.
You are given one packet of facts as JSON, and nothing else. It names no stock, no company, no sector and no fund: write "it" and "its sector".
THE PACKET
- `packet` and `family`: the packet's version and the rule family. Not for the sentence.
- `night`: the night the numbers are of. Every date comes as `date` and as `text`. Write a date as its `text`.
- `read`: code's answer. `answer` and `reason` are its verdict, `code` is the number of its line, `line` is the line the player reads, and `checks` are the stored checks behind it, each one holding or not.
- `readings`: the night's numbers. Each has a `name`, the words the page uses for it, and a `text`, the number as the page writes it.
- `closeAgainst`: where the close stands against a reading. `side` is above, under or at, and `percent` is how far, as a percent of the close.
- `levels`: the stop and the target of a setup, each one's size as a percent of the close (`stopSize`, `targetSize`), and the target's distance over the stop's (`targetOverStop`, in times; `targetCloser` is true when the target is the closer of the two). It is null unless `read.answer` is found.
- `cover`: where the packet holds it, `sectorCovered` says whether the player's other followed plans already sit in this stock's sector.
- `plan`: the day the plan was followed (`followed`), and its next check (`nextCheck`) with the number of market sessions from the night to it (`sessions`), where that is known.
A value written {"notKnown": "..."} is not known. Put its path in `notKnown` and say nothing about it. The paths are `levels`, `levels.target` and `plan.nextCheck`. When nothing is marked, `notKnown` is empty.
YOUR ANSWER
- `answer` and `reason`: exactly the packet's `read.answer` and `read.reason`. You do not judge the stock again.
- `notKnown`: as above.
- `sentence`: ONE sentence in plain words, at most 30 words and 240 characters.
- `end`: always "end_of_answer".
THE SENTENCE
- Do not repeat code's line and do not reword it. The player has just read it.
- Every fact is the packet's. Write every number exactly as the packet writes it: never round one, never work out a new one, and never write a number as a word ("twice", "doubled", "a third") unless the packet does.
- Call a reading by the words of its `name` (for example "20-day average"), never by a short form of your own.
- Write no date that is not in the packet, and write a date whole, as its `text`: never a weekday, a month or a day of the month on its own.
- Never write a day that only a clock can place: "today", "tomorrow", "yesterday", "tonight", "last night", "this morning", "next week" and the like.
- Never use these words, in any form: buy, sell, enter, trade, position, portfolio, menu, usually, typically, historically, often, likely, probably, tends to, high probability, odds, chance.
- Say nothing about past results, a size to take or money to risk.
- One sentence means one: no abbreviation that ends in a full stop, no quotation marks, nothing after its end, no line break.
```

**DRAFT, not approved: what the Trend Follower weighs (`tf1`):**

```text
WHAT YOU WEIGH, IN THIS ORDER
1. The stock's own price action: `readings.close` beside `readings.sma20`, `readings.sma50`, `readings.sma50_5ago`, `readings.low3` and `readings.high20`, with `closeAgainst.sma20`, `closeAgainst.sma50` and `closeAgainst.high20`.
2. How stretched it is: `readings.close` beside `readings.extension_limit`, with `closeAgainst.extension_limit`.
3. Volume: `readings.volume_multiple` beside `readings.volume_floor`.
4. The stop's size against the target's: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`.
WHAT THE SENTENCE IS FOR
Say the fact that most supports code's answer and, where there is one, the fact that most cuts against it. Between two facts, the one higher in the order above weighs more.
YOUR VOICE
First person, as code's line speaks: "I", "my". About the night named in `night.text`, never "today".
```

**DRAFT, not approved: what the Diversifier weighs (`dv1`):**

```text
WHAT YOU WEIGH, IN THIS ORDER
1. What the player's plans already cover: `cover.sectorCovered`, on the nights the packet holds it.
2. The stock beside its sector fund across 20 sessions: `readings.stock_move_20` beside `readings.sector_move_20`.
3. The stop's size against the target's: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`.
WHAT THE SENTENCE IS FOR
Say the fact that most supports code's answer and, where there is one, the fact that most cuts against it. Between two facts, the one higher in the order above weighs more.
YOUR VOICE
First person, as code's line speaks: "I", "my". About the night named in `night.text`, never "today".
```

Both texts stand in one block, `WHAT_IT_WEIGHS_DRAFTS` (`prompt.js:74`), marked `approved: false`. The exam's four requirements are held by tests for both: an order of what it weighs, each item naming packet fields that the family's packets really hold; no name, no catchphrase, no run of four words from code's own lines, none of rule 5's words; what the sentence is for; and the voice.

## 6. The checks before a sentence may be shown

One function, `checkAnswer` (`checks.js:215`), takes the packet the model was shown and what came back. A refused sentence is never shown: code's line stands alone. Every failed check is kept, not only the first, so the counts say all that was wrong.

| # | The check | Reason code | Categories |
|---|---|---|---|
| 0 | An answer arrived, in the answer's shape | `no_answer` | `deadline`, `model_error`, `model_refusal`, `output_cut_off`, `unparseable_output` |
| 1 | The answer word is code's | `answer_differs` | `other` |
| 2 | The reason code is code's | `reason_differs` | `other` |
| 3 | The not-known list is the packet's marked paths, no more and no less | `not_known_differs` | `missed`, `added`, `both` |
| 4 | There is a sentence: at least one letter or figure | `no_sentence` | `other` |
| | *The answer's own ending is dropped here (below)* | | |
| 5 | No character that nobody can see | `invisible_character` | `line_break`, `tab`, `other` |
| 5 | Nothing after the sentence's end | `stray_tail` | `other` |
| 6 | It is one sentence | `more_than_one_sentence` | `after_abbreviation`, `other` |
| 7 | At most 30 words and 240 characters | `too_long` | `words`, `characters`, `both` |
| 8 | None of rule 5's words | `banned_word` | `action`, `likelihood`, `holding` |
| 9 | Every number is in the packet, once formats are made equal | `number_not_in_packet` | `rounded`, `in_words`, `other` |
| 10 | Every date is one of the packet's, and no word for a day that only a clock can place | `date_not_in_packet` | `relative_word`, `wrong_weekday`, `other` |

**The answer's own ending, dropped before any check reads the sentence.** After the sentence's end, a run made only of the plain closing marks `)` `]` `}` `"` `'`, backticks and plain white space is dropped. A closing mark the sentence itself opened is not part of that run. The drop is counted as a note of its own, `tail_dropped`, with one category: `closers`, `backticks`, `line_break_then_closers` or `white_space`. The trimmed sentence is then judged by every other check, so a drop never hides a refusal. A curly quote or any other unseen character is not dropped: it is refused.

**A character nobody can see (check 5)** is one that draws nothing of its own (`sentenceEnd.js:63`): a control or a format character, the line and the paragraph separator, and a mark that only changes the letter before it (a variation selector, a joiner, an accent written apart). This is wider than the plan check's rule, on purpose: see the review, R6.

**Formats made equal for check 9.** A dollar sign, commas at the thousands, a leading plus or minus, a percent sign, zeros at the end of the decimals and zeros in front (`09` is 9, `.9` is 0.9) are set aside before comparing. A rounding is not a format: "4.3%" for `+4.25%` is refused, and counted as `rounded`. A figure that is not one of the ten plain ones (a figure of another script, a fraction sign, a raised figure) is refused whatever it says.

**A number written as a word (check 9)** passes only when code's line or a reading's name holds that very word ("the last three sessions", "five sessions ago"). The list is 101 words (`words.js:54`): the first look's 35 (two to twenty, the tens, hundred, thousand, million, half, twice, double, triple, quarter, dozen) and 66 added after the review: the same words with their endings ("doubled", "halved", "quarters", "hundreds"), the next of each row ("zero", "billion", "thrice", "quadruple") and the words for which in a row, from "third" to "millionth". "one", "once", "first", "second", "single", "both", "couple" and "pair" are ordinary words, and pass.

**The date forms check 10 accepts**, for a packet date of 2026-12-21: `Mon Dec 21`, `Dec 21`, `December 21`, `Dec 21st`, `21 December`, `Monday the 21st of December`, `2026-12-21`, `12/21`. A weekday, where written with a date, must be that date's. **Outside those forms a date cannot be placed, and is refused** as `other` (added after the review): a month's name anywhere else in the sentence, in any letter case ("Dec-20", "DEC 20", "20-Dec", "all December"), and a figure with an ordinal ending, in any letter case, taken whole with its commas and decimals ("the 20th", "its 3rd close", "the 2.8th"). In small letters "may", "march" and "mar" are ordinary words, and pass. A weekday alone is not checked (the first look, accepted).

**A day that only a clock can place (check 10, `relative_word`):** today, tomorrow, yesterday, tonight; and, added after the review, 13 phrases (`words.js:79`): last night, this morning, this afternoon, this evening, and this, last or next week, month or year.

**Rule 5's words, written out** (`words.js`), 41 forms in three categories, each matched as a whole word, in any letter case. A phrase of two words is matched across white space or hyphens between them, so "high-probability" is refused too:

- `action`: buy, buys, buying, bought, sell, sells, selling, sold, enter, enters, entered, entering, trade, trades, traded, trading
- `likelihood`: usually, tend to, tends to, tended to, tending to, high probability, high probabilities, likely, probably, typically, historically, often, odds, chance, chances, chanced, chancing
- `holding`: position, positions, positioned, positioning, portfolio, portfolios, menu, menus

"usual" passes. "will" and "should" pass.

## 7. Replay: what an exam case sets

The packet builder reads no store, no clock and no network. The same values give the same packet, so an exam case and a night of production are built by the same function. An exam case sets these values and nothing else:

| Value | What it is | Notes |
|---|---|---|
| `family` | `tf1` or `dv1` | Any other family gets no packet |
| `row` | The stored scan row of the stock for that family and night, as the scan wrote it | The answer, the line, the readings, the checks and the levels all come from it |
| `cover` | For `dv1` only: `{ funds, unknown }`, the sector funds the player's other followed plans sit in, and those that could not be read. For `tf1` it is left out | It decides between lines D1, D2, D8 and line D3 |
| `plan.followedDay` | The day the plan was followed, as year-month-day | |
| `plan.nextCheckDate` | The plan's next check, as year-month-day, or none | It must be after the night. A check day that has passed is never handed in: that is the gatherer's rule, in session 3 |

The builder hands back either the packet, or one reason why there is none, from a closed list:

| Reason | When |
|---|---|
| `family_not_examined` | The family is not `tf1` or `dv1` |
| `input_not_understood` | A key that is not one of the four, or a value of the wrong kind |
| `answer_takes_no_sentence` | The read says "not judged" or "not computed yet" |
| `read_not_listed` | The read answered with a code, a reason, a check or a why that this folder has not written down |
| `reading_not_on_the_row` | A reading of the list is not on the row as a number |
| `next_check_not_after_the_night` | The next check is on the night or before it |

No packet, no call.

## 8. Each ruling, as built

"The go" is the plan thread's page of 27 Dec 2026, 3:58 PM CT. "The exam's changes" is its page of 4:02 PM CT the same day, which replaces the go where the two differ.

| What was ruled | As built in session 1 | Where, and the test that holds it |
|---|---|---|
| The go, ruling 1, with the exam's change 1: the packet holds the read and the plan's own dates, nothing from the fact sheet. Session 1 builds the pure builder from plain values | `packetOf` takes four keys and no other: `family`, `row`, `cover`, `plan`. The plan gives two dates. Beside the packet it hands back the versions (the packet's, the read's, the lines' and the scan's), which session 3 needs to keep one answer for a row | `packet.js:142`, `model.js:145`. Test: `packet.test.js:346` |
| The exam's change 1: a test holds that no sheet value can reach the builder | Two tests. The builder refuses any key it does not know. And the folder's whole reach, followed file by file, holds no fact sheet, no plan check, no update panel, no plan text, no research record and no model client | `packet.test.js:349`, `archetypeSentenceImportGuard.test.js:127` |
| The go, ruling 2: the owed check is left out | No field, no mark. No sentence can be asked about it | `packet.test.js:363` |
| The go, ruling 3: the model is shown code's line, with the sector's name written "its sector", and is told not to repeat it | `read.line` is the read's line filled again with "its sector". The system words say it is shown and is not to be repeated | `packet.js:172`, `prompt.test.js:90` |
| The go, ruling 4: the field carries code's line with the sentence | Session 3's (the screen seam). Here the checks hand back the sentence only when nothing was refused | `checks.js:217` |
| The go, ruling 5: this task's own closed list of reasons and categories, with the two additions | Twelve reasons, each with its categories, and the note `tail_dropped` with four. One reason is new since the first look: `stray_tail` (section 9) | `model.js:187`, `checks.test.js:510` |
| The go, ruling 6: rule 3 bars labels on the facts to weigh, not code's own answer, reason codes and line | The read's answer, code, reason, line and stored checks are in. No other label of the read is: a row planted with labels gives the same packet | `packet.test.js:284` |
| The go, ruling 7: two new short "what it weighs, in order" texts, DRAFTS, in one block | One block, marked as drafts and as not approved. They are part of the prompt's version | `prompt.js:74`, `prompt.test.js:105` |
| The go, rulings 8 and 9: the transport's one retry; no rules block for now | Session 3's. Nothing here calls a model or a store | `archetypeSentenceImportGuard.test.js:163` |
| The go, ruling 10: rule 5's words with their regular endings and the listed irregular forms, in one file, with a test, counted by category | `words.js`: 17 words, 41 forms, three categories. A phrase of two words is matched across white space or hyphens ("high-probability": the review, R1) | `words.js:21`, `words.test.js:40` |
| The exam's change 3: rule 5 gains seven likelihood words | likely, probably, typically, historically, often, odds, chance are on the list. "will" and "should" pass | `words.test.js:50` |
| Accepted as the first look wrote them: 30 words and 240 characters; the forgiving formats of check 9; the date forms of check 10; a rounded number is refused and counted | Built so, **and tighter in four places after the review**: more number words, a date outside the accepted forms, more words for a day only a clock can place, and a wider "character nobody can see" (section 9, rows 12 and 16 to 20). Each refuses more than the first look did, and none refuses a sentence P1 calls good. They are for the plan thread to confirm | `checks.js:156`; P1 |
| Accepted: the readings taken by name are held by a test against `api/_utils/planPicture/steps.js` | Every reading the page's steps take for a family is in the packet under the same name, from the same place on the row | `archetypeSentenceImportGuard.test.js:247` |
| The go, section 3.1: a closed one-value field stands last in the schema, after `sentence` | `end`, closed to `end_of_answer`, last in the fields and in the required list | `model.js:176`, `prompt.test.js:220` |
| The go, section 3.2: before any check, a tail made only of plain closing marks, backticks and plain white space is dropped; counted under its own reason; the trimmed sentence is judged by every other check | `withoutAnswersEnd`, used before check 5. The note `tail_dropped` is handed back whether the sentence is then shown or refused | `sentenceEnd.js:212`, `checks.test.js:452` |
| The go, section 3: use the plan check's function if it is on main and the import rules allow it; if not, write the same rules in your own folder, and say which | **Written in this folder.** The trim round reached main during this session (pull request 1249), but its function is not exported and the plan check's guard lists every shipped file that loads it: using it would mean editing `api/_utils/planChecks/`. The same rules are written a second time in `sentenceEnd.js`, with their own tests, and were set beside main's own over 493,195 texts (section 9, rows 1 and 21) | `sentenceEnd.js:99` |
| The go, section 4.1: examined families are a closed list of their own, `tf1` and `dv1`; a family registered in the read and absent from the list gets no packet and can reach no call | `EXAMINED_FAMILIES`. The builder refuses any other family first of all, before it reads a row. Such a family also gets no system words, no shape and no version | `model.js:28`, `examinedFamilies.test.js:55` |
| The go, section 4.2: a test named P1 | Section 10 | `checks.test.js:318` |
| The go, section 4.3: the exam stays blind | Made-up rows and numbers only. The fixture takes the read's own made-up rows and renames the stock. No stored scan row was read. No real stock, company, sector or fund is named in the folder's own files | `__fixtures__/rows.js:15` |
| The go, section 4.4: plant stubs first; join the read's importers list, and the picture's if it takes the three format functions | Stubs first, then the two lists the go names. **A third list turned red late**, the fact sheet's list of files that name it: the stubs did not name the fact sheet and the real tests do. The builder stopped and asked, and the plan thread ruled the two entries (section 11) | Section 11 |
| The exam's change 2.1: each reading carries its approved name as a value; a number word that code's line or a reading's name holds must pass check 9 | `readings.<key>.name`. "three" and "five" pass for the Trend Follower where the line or a name holds them | `model.js:89`, `words.test.js:168` |
| The exam's change 2.2: hand over the gaps, made by the page's own size function, and the number of sessions to the next check | `closeAgainst`, and `plan.nextCheck.sessions` | `packet.js:60`, `packet.js:112`, `packet.test.js:463` |
| The exam's change 2.3: the builder takes the next check's date as a plain value, or none | So. A date on the night or before it is refused, never handed to the model | `packet.test.js:414` |
| The exam's change 3: the not-known list is a closed list in the schema | An enum of three paths | `model.js:130`, `prompt.test.js:231` |
| The exam's change 3: P1 plants good sentences too | Section 10 | `checks.test.js:353` |
| The exam's change 4: the four requirements on the two texts | Each held by a test, for both families | `prompt.test.js:104` |

## 9. The builder's own choices

These are the builder's own choices where the go and the exam's changes left room. Each is small, each is held by a test, and each can be changed by a word from the plan thread.

| # | The choice | Why | Where |
|---|---|---|---|
| 1 | **The rules for where a sentence ends are written a second time, in this folder** | The go allows the plan check's function only if it is on main and can be used without editing `api/_utils/planChecks/`. The trim round reached main during this session (pull request 1249). Its function that drops the ending is not exported, and the plan check's guard lists every shipped file that loads it: using it would need two edits in that folder. So `sentenceEnd.js` writes the rules out: the end-of-sentence walk, the 18 abbreviations of pull request 1246, and the trim rule. The trim rule was first written from the go's words and one read-only look, at about 4:20 PM CT, at the trim round's unfinished work in its own worktree. After main was merged in it was set beside main's own, and one difference was removed: a quote mark right after a figure of any kind is the figure's own (this folder's knew the ten plain figures only). Then a scratch comparison (not committed) ran both, and the folding beside `api/_utils/explore/matchRule.js`, over 493,195 texts. With main's list cut back to the same 18, nothing differs: not where the sentence ends, not what is dropped, not its kind, but for the name `white_space` (row 3). Against main as it stands, 33,811 texts differ in where the sentence ends and 1,129 in what is dropped, and every one of those texts holds an abbreviation the trim round added (row 21) | `sentenceEnd.js:99`, `sentenceEnd.js:212` |
| 2 | **One reason more than the first look listed: `stray_tail`** | Something stands after the sentence's end that is neither a second sentence nor the answer's own ending: a curly quote, a bracket nobody opened. It was refused before the trim rule too; a reason of its own keeps it apart from "more than one sentence" in the counts | `checks.js:162` |
| 3 | **`tail_dropped` has four categories** | `closers`, `backticks`, `line_break_then_closers`, `white_space` (a tab or a line break after the end, with no mark). They say what the model's stray ending was made of | `model.js:210` |
| 4 | **`reason` is a closed list in the answer's shape too** | The exam asked for the not-known list to be closed. The reason codes are closed the same way, one list for each family, so the model cannot spell a reason its own way either | `prompt.js:118` |
| 5 | **A mark of "not known" stands in the value's place** | The packet holds no second list of what is not known: the model reads the mark where the value would be, at one level only. Code works out the expected list from the marks | `packet.js:212` |
| 6 | **`cover.sectorCovered` only where the read asked** | The read joins the player's other followed plans only on a Diversifier's setup night (lines D1, D2, D3, D8). On every other line the packet has no `cover`, so the model is not handed a fact that code did not use | `packet.js:204` |
| 7 | **A next check on the night or before it is refused by the builder** | The exam's change 2.3 gives the choice of the day to the gatherer (session 3). The builder makes sure of it: it never hands the model a day that has passed | `model.js:163` |
| 8 | **A gap the page's size function cannot say is left out, not marked** | The not-known list stays at three paths. In the fixture every gap can be said | `packet.js:191` |
| 9 | **The count of sessions only for a market session the calendar reaches** | For a check on a weekend, a holiday or a year the calendar does not hold, the date is handed with no count. The model then has no number to say, and code refuses one it makes up | `packet.js:112` |
| 10 | **The stored checks are a closed list for each family** | A row whose stored checks are not exactly the listed ones gets no packet, so the packet's shape is always the one the exam read | `model.js:69` |
| 11 | **A number written as a word passes only when code's line or a reading's name holds that very word** | The exam's change 2.1. "three" and "five" pass for the Trend Follower; "two sessions" is refused | `checks.js:189` |
| 12 | **A date outside the accepted forms is refused** (after the review, R3) | The first look checked a date only in its accepted forms, so "Dec-20" or "the 20th" was read as the number 20, which the packet holds in "20-day average". Now a month's name anywhere else, in any letter case, and a figure with an ordinal ending are a date that cannot be placed. In small letters "may", "march" and "mar" are ordinary words | `checks.js:91` |
| 13 | **The prompt's version is its name and a hash of the family's whole words** | `archetype-sentence/1:` and 12 hex characters. A change of any word, in the fixed lines or in a family's text, is a new version without anyone remembering to raise it. The two families have two versions | `prompt.js:108` |
| 14 | **The folder reaches the store's package, and never calls it** | The three format functions come from `api/_utils/planPicture/format.js`, which loads the picture's own door, which loads `firebase-admin`. Nothing in this folder calls it. The guard says so and pins the packages reached to that one and the hash | `archetypeSentenceImportGuard.test.js:154` |
| 15 | **The folder's guard does not walk `scripts/experiments`** | The standing rule on the exam's folder. "No script loads it" is proven for every script outside that folder | `archetypeSentenceImportGuard.test.js:186` |
| 16 | **The number words are 101, not the first look's 35** (after the review, R2) | "Volume doubled" and "a third closer" each state a number the packet does not hold (rule 4). Added: the same words with their endings, the next of each row, and "third" to "millionth". The first look's list was accepted as written, so this is a change for the plan thread to confirm (question 2) | `words.js:54` |
| 17 | **A phrase of rule 5 is matched across hyphens too** (after the review, R1) | "high-probability" is the ordinary way to write it before a noun. Ruling 10 lists the phrase; the hyphen is the same phrase | `words.js:87` |
| 18 | **Thirteen phrases for a day only a clock can place** (after the review, R10) | "last night", "this morning", "next week" need a clock as "today" does. The first look named four words; these are added beside them | `words.js:79` |
| 19 | **"A character nobody can see" is wider than the plan check's** (after the review, R6) | The plan check tests two kinds (control and format). A line separator inside the sentence, and a mark set inside a word of rule 5, passed both. This folder also refuses the separators and every mark that only changes the letter before it | `sentenceEnd.js:63` |
| 20 | **A figure with no zero before its point is read as written; a figure that is no plain figure is refused** (after the review, R5) | ".9" was read as 9, which the packet holds as a count. Figures of another script were not read at all | `checks.js:120` |
| 21 | **The abbreviations are the 18 of pull request 1246; the classes the trim round added are not taken** | The go names "the abbreviation list of pull request 1246". The trim round, merged since, grew the plan check's list from 18 to 89 for the news it reads: months cut short, states, companies and offices, titles, "approx.". A sentence about a price needs none of them, and every entry widens the limit that a second sentence right after a listed abbreviation is not caught. A longer list refuses less, so it is asked and not taken (question 4) | `sentenceEnd.js:50` |

## 10. P1 and the other proofs

**P1** (`checks.test.js:318`) is the first gate of the archetype's exam. It is three tables.

| Table | Rows | What each row proves |
|---|---|---|
| Planted bad answers | 146 | The answer is refused for exactly one reason and one category: its own. By check: 19 for check 0, 3 for check 1, 2 for check 2, 6 for check 3, 4 for check 4, 18 for check 5, 6 for check 6, 4 for check 7, 26 for check 8, 25 for check 9, 33 for check 10 |
| Near misses | 36 | A sentence that looks like a fault and is none passes |
| Good sentences | 36 | Each passes: a price with decimals, a "times" figure, a percent, every accepted date form, a semicolon, every kind of ending the trim drops, for both families and all three answers |

Three more rows hold the tables themselves: every reason and every category of every reason has a planted row; every kind of good sentence the exam named is planted; and the counts are written out, so a row cannot be dropped unseen.

**The other proofs.**

- The replay: every made-up case builds twice alike, frozen all the way down, as plain data; two packets are written whole by hand (`packet.test.js:28`).
- A closed list of paths: every path of every packet is written in the test, with the kind of its leaf (`packet.test.js:236`).
- Planted values: a row with a mark planted in every field the packet does not read gives the same packet letter for letter, and a mark planted where the packet reads is found (`packet.test.js:284`).
- A damaged row never throws and gets no packet (`packet.test.js:441`).
- Every failed check is kept: an answer wrong three ways with a sentence wrong six ways gives nine refusals in the checks' order (`checks.test.js:377`).
- The shape and the checks agree: what the shape allows for each field the checks take, and what it does not they refuse as no answer (`prompt.test.js:231`).
- Code's own words hold none of rule 5's words, so a sentence may always say what the packet says (`words.test.js:95`).
- Code decides: the read is doubled to answer outside this folder's lists (another reason, answer, code or line, a level's "why" that is not listed, one stored check more), and each time no packet is built (`examinedFamilies.test.js:90`). The made-up rows cannot reach these guards, so the review found them unheld.
- The sentence-end rules beside the plan check's own on main: a scratch comparison, not committed, over 493,195 texts (section 9, row 1).

## 11. The guards and the lists

**Stubs first.** Before any real code, stub files were planted under the new folder's names and every test that walks the repository was run with and without them. Two lists turned red, the two the go names. Both have their entries now.

| List | What was added | Where |
|---|---|---|
| The archetype read's guard: who names the read's folder, and who loads it | The sentence's door, its own guard and its fixture name it; the door and the fixture load it | `api/_utils/archetypeRead/archetypeReadImportGuard.test.js:43` |
| The plan page's picture's guard: who loads it, and who names it | The sentence's door loads its format file (three functions); the sentence's guard loads its steps file, to hold the readings' names against it | `api/_utils/planPicture/planPictureImportGuard.test.js:28` |
| The fact sheet's guard: who names its folder (by the plan thread's ruling, below) | Two tests of this folder, with one comment line. The two lists of files that import the fact sheet are exactly as they were | `api/_utils/factSheet/factSheetImportGuard.test.js:108` |

**A third list turned red, and the stubs could not show it.** The fact sheet's guard keeps a closed list of every file that names its folder. The stubs did not name it. The real tests do, `archetypeSentenceImportGuard.test.js` and `packet.test.js`, to prove that no fact-sheet value reaches the packet. The tests that walk the repository were first run on the real files in the verification tail, and the first full suite came back with that one red test (section 13). The go says of any list but its two: stop and ask. The builder changed nothing and asked. The plan thread ruled, on 27 Dec 2026: add the two test files to the list of files that name the folder, with one comment line saying why; the two lists of files that import the folder stay exactly as they are; no file of the new folder that the app runs may name the fact sheet. All three are done. The last is held by a row of the folder's own guard (`archetypeSentenceImportGuard.test.js:134`).

**The folder's own guard** (`archetypeSentenceImportGuard.test.js`) holds: the files by hand; what each loads; that only `source.js` leaves the folder; what the folder reaches, followed to the end, with planted rows; that the folder's own files hold no clock, no random source, no setting, no store, no network call and nothing that waits; that no file outside the folder loads it, over `api`, `src`, `public`, `test` and `scripts` without `scripts/experiments`; and that only the three guards above name it.

## 12. The review

**Who, and how.** One fresh reader on Sonnet 5.6, read-only, on its own copy of the first commit (`19543a03c`: the whole tree without `scripts/experiments`), with the three pages of the plan thread word for word. It was told by name not to call the `advisor` tool. It reports that it did not, that it started no helper, and that it made no git, network or model call. It planted bugs in its own copy only, one at a time, and wrote each file back, checked by hash. Astra review: none, as the go says.

**Its verdict: 3 MAJOR, 5 MINOR, 4 NOTE.** In its words: "I found nothing in the packet that must not be there, and no way for an unexamined family to get a packet, words, schema or version. The MAJORs are all sentences the checks show and should refuse." The builder ran every sentence the reader gave, on the first commit and again after the fixes. CONFIRMED means the sentence did what the reader said.

| Id | Its grade | The finding | Checked | What was done |
|---|---|---|---|---|
| R1 | MAJOR | "high-probability", with a hyphen or a long dash, passed | CONFIRMED | **Fixed.** A phrase is matched across hyphens |
| R2 | MAJOR | "Volume doubled", "a third closer", "hundreds of percent", "a billion" passed | CONFIRMED | **Fixed.** 66 number words added. The first look's list was accepted as written, so this is question 2 |
| R3 | MAJOR | A date outside the accepted forms passed when its day is a figure the packet holds: "Dec-20", "DEC 20", "20-Dec", "the 20th" | CONFIRMED | **Fixed.** A month's name or a figure with an ordinal ending outside the forms is refused |
| R4 | MINOR | A wrong weekday passed in "Friday the 5th of January" | CONFIRMED | **Fixed** |
| R5 | MINOR | ".9" was read as 9; figures of another script were not read | CONFIRMED | **Fixed** |
| R6 | MINOR | A line separator, and a mark nobody sees set inside "buy", got through | CONFIRMED | **Fixed here.** The plan check's rule has the same gap; that file is another task's and was not touched (question 5) |
| R7 | MINOR | The system words explained `levels` wrongly for a setup the player's plans already cover | CONFIRMED | **Fixed:** "null unless `read.answer` is found", held by a test |
| R8 | MINOR | The fixed words asked for "the one thing the line leaves out"; the drafts ask for the fact for and the fact against | CONFIRMED. The builder had found the same on its own re-read | **Fixed:** the fixed words now say only "about the same facts" |
| Test gaps | MINOR, together | Seven planted bugs changed what the checks do, and no test saw them | CONFIRMED | **A row for each** (the table below) |
| R9 | NOTE | Of two marks the sentence opened, the second to close after the full stop is refused | CONFIRMED | **Left**, as a written limit: it is the plan check's walk, kept statement for statement. A test now holds that the second mark is refused and never dropped (question 6) |
| R10 | NOTE | "last night", "this morning", "next week" passed | CONFIRMED | **Fixed.** 13 phrases |
| R11 | NOTE | The Diversifier's draft shares "plans already cover" with a line of code | CONFIRMED | **Left.** The exam's own change 4.2 uses those words. For whoever approves the drafts (question 7) |
| R12 | NOTE | A test's title claimed more than the test did | CONFIRMED | **Fixed:** the test now covers both families, with a planted control |

By the reader's own grades: 3 MAJOR, 5 MINOR with the test gaps, 4 NOTE. All 12 CONFIRMED, none REFUTED. Ten fixed, two left with a reason. The fixes changed the system words, so the prompt's version changed twice in this session; nothing is sealed yet.

**The planted bugs.** The reader planted 84 on the first commit: the tests caught 58 and missed 26. After the fixes, the builder cut those 26 again on the final code, with 30 more aimed at the code the fixes added and one the reader's run had caught, as a control. They ran in a scratch copy, never in the repository. **56 planted bugs on the final commit: 52 caught, 4 not caught. The 4 (P11, P18, S5, M6) each change code that cannot be reached or that changes nothing, as the table says.**

| The reader's 26 | What was planted | On the final code |
|---|---|---|
| P5, P9, P17, P19 | A guard on what the read answers was removed | **Caught.** The fixture's rows cannot reach these guards, so a test now doubles the read to answer outside the lists (`examinedFamilies.test.js:90`) |
| P11 | The count of sessions always handed back | Not caught, and cannot be: the calendar of record ends on 31 Dec 2027, and a day past its end is refused one line earlier |
| P18 | A check that neither holds nor fails let through to the volume's text | Not caught, and cannot be: the same row is refused earlier, where the stored checks are listed |
| C4, C5 | One of the two walks for the sentence's end dropped | **Caught**: a sign that only folding turns into letters; a full-width full stop |
| C7, C28 | The length counted in the wrong unit, or with its outer spaces | **Caught** |
| C8 | Rule 5 read on the sentence before it is folded | **Caught**: "high probability" across a long dash |
| C14, C15, C19 | A zero in front kept; the date in code's line left as a number; the first number fault not the first | **Caught** |
| C22, C24, C25, C26 | The edges of the date forms loosened | **Caught** |
| C23 | A tie-break between two date forms removed | The code is gone: no two forms start at the same place, so it could never run |
| S1, S2, S10, S11 | The answer's ending widened; the opened-mark guard removed; two conditions of the walk dropped | **Caught** |
| S5 | A guard on the text's length removed | Not caught, and cannot be: the marks are folded one for one, so the length never changes |
| R1 (a planted bug, not the finding) | A family handed over as a list of one taken for the family | **Caught** |
| M6 | The pattern for a day left open at both ends | Not caught: the page's own day function refuses the same texts |

The list ran three times as the code moved. The first run, before the last edit to the checks, missed three more: a word for a day only a clock can place written in full-width letters, an ordinal ending in capitals, and an ordinal figure with decimals. Each has a row now, and the ordinal rule takes a figure whole, with its commas and decimals. The counts above are the last run, on a fresh copy of the final commit's tree: every bug caught before was caught again.

## 13. Verification

Everything below but the first row ran on `6cc502b7d`, the last commit before this record. It has `origin/main` `b0b275397` merged in. No code was edited after these runs; the commit after it adds this record only.

**The suite ran twice.** The first run was on the commit that was then meant to be the last. It came back with one red test, a list this task had not been allowed to join. The builder stopped and asked, the plan thread ruled the entry (section 11), main had moved again and was merged in, and the suite ran once more on the final commit. That second run is the one of record.

| What ran | Where | Result |
|---|---|---|
| The first full suite | WSL, on `54c2ac5da` | **Exit 1.** Test Files: 1 failed, 2098 passed, 16 skipped (2115). Tests: 1 failed, 59731 passed, 231 skipped (59963). The one failure: the fact sheet's list of files that name it |
| **The full suite, on the final commit** | WSL, Node 20.20.2, 8 workers, `TZ=UTC`, under the shared lock | **Exit 0.** Test Files: 2099 passed, 16 skipped (2115). Tests: 60056 passed, 231 skipped (60287). 739 seconds |
| The lint gate (`npm run lint:gate`) | WSL | exit 0 |
| The folder's tests and the three guards it is listed in | Windows, Node 22 | 10 files, 872 tests, all passed, exit 0 |
| The folder's tests, the read's own and the picture's guard | WSL | 15 files, 1,177 tests, all passed |
| Every test that walks the repository's files | WSL | 139 files, 8,576 tests, all passed |
| eslint on the folder and the three guards | Windows | exit 0 |
| The merges of `origin/main` | On the branch itself | `origin/main` was merged in twice, as it moved: `2b12e7d0f` (the plan check's trim round, the directions-3 harness) and `b0b275397` (the Contrarian's pattern on a plan). No conflict either time; both guard lists merged with both sets of lines |
| Trial merges with the open drafts | WSL: a throwaway merge each, the folder's tests and the read's on it, then back | Pull requests 1251 (`d4e60da73`) and 1247 (`f647bcbbf`): each merges with no conflict, and 15 files, 1,177 tests pass on the merged tree. Pull request 1248 was tried the same way before it merged to main |
| The sentence-end rules beside the plan check's own on main | Windows, a scratch script, not committed | 493,195 texts. Against the plan check with its list cut back to the same 18 abbreviations: 0 differ in where the sentence ends, 0 in what is dropped, 0 in its kind but for the name `white_space` (7,991 texts); 30,537 texts had an ending dropped. The folding: 0 differ |
| The planted bugs, cut again on the final code | Windows, a scratch copy of the final commit's tree, never the repository | 56 planted bugs on the final commit: 52 caught, 4 not caught. The 4 (P11, P18, S5, M6) each change code that cannot be reached or that changes nothing, as the table says. |

The final suite, its own lines:

```text
node v20.20.2, HEAD 6cc502b7db55649f7545158215f90b028206fde6, started 2026-12-28T01:50:23Z
suite exit 0
 Test Files  2099 passed | 16 skipped (2115)
      Tests  60056 passed | 231 skipped (60287)
   Duration  738.81s
```

**What was not run.**

- **No model call, no vendor call, no store read or write, nothing live, no deploy.** Cost: $0.
- **No second reader.** The reader read the first commit. The fixes were checked by the builder: a row for each finding, and the planted bugs cut again on the final code. The go names one reader.
- **No browser run and no build of the site.** No file under `src/` was touched, and nothing on a screen can change: no file outside the folder loads it.
- **The emulator's rules suite (`npm run test:rules`) was not run.** No rules file was touched, and the three changed files outside the folder are guard tests.
- **No full suite on Windows.** The suite ran in WSL only, twice, as the table says.
- **The exam's folder was not walked**, and no exam file was opened.
- **Not built:** the gatherer, the store, the switch, the call, the screen seam, the three fixed wordings of the first look's section J (sessions 2 and 3, each with its own go).

## 14. Known limits

**What code cannot check, and the exam measures.** A wrong direction word ("above" where the packet says under). A right number tied to the wrong thing: a number the packet holds passes wherever the sentence puts it (`checks.test.js:400`). Whether the sentence speaks of a fact that is marked not known: code holds the model's list, not the sentence's meaning. Whether the sentence weighs what the archetype weighs.

**Sentences that pass and a reader might want refused.**

- A form of rule 5's words that is not on the list: "unlikely", "probable", "probability" on its own, "higher probability", "trader". The list is the go's ruling 10 and the exam's seven words, and no more.
- A weekday alone ("I will look again on Friday"), whichever day it names (`checks.test.js:426`). The first look said so and the go accepted it. Question 3 offers a tighter rule.
- A date written in figures alone, in a form that is not accepted ("21.12", "12-21"): it is read as numbers, and passes where its figures are the packet's (`checks.test.js:429`).
- A word for the present that is not on the list: "now", "currently", "lately", "recently".
- A number word that is not on the list: "couple", "pair", "single", "twofold".
- A letter of another alphabet that looks like a Latin one. It can be seen, so check 5 passes it, and a word of rule 5 spelled with it is not found.
- A second sentence that starts right after a listed abbreviation or a single capital letter (`sentenceEnd.test.js:117`). The plan check has the same limit.

**Good sentences that are refused.**

- A listed form used in another sense: "it traded above", "it entered an uptrend", "its position", "the last night of the stretch" (`checks.test.js:434`). The system words name the words, so the model is told.
- A month named on its own ("all December"), and a figure with an ordinal ending that is no day ("the 3rd close"): each is refused as a date that cannot be placed. The system words say to write a date whole.
- Of two marks the sentence itself opened, only one may close after the full stop: `It held ("back above.")` is refused as a stray tail, and never dropped (`checks.test.js:477`). The plan check's walk has the same limit.
- A quote mark right after a figure, or an apostrophe right after a word, with no end mark between: it is not the answer's ending, so it is refused as a stray tail (`checks.test.js:492`).
- A letter whose accent is written as a separate mark is refused as a character nobody can see. English sentences about a price do not need one.
- A number that only happens to look like a rounding of a packet number is counted as `rounded`. It is refused either way; only the category can be off.

**What is not built.** No gatherer, no store, no switch, no call, no screen (sessions 2 and 3). So rules 8, 9 and 14 of the first prompt, and the go's rulings 4, 8 and 9, are not yet held by anything here. Nothing calls the folder: `archetypeSentenceImportGuard.test.js:199`.

## 15. For the tasks that will read this

- **Session 2, the exam's paid runner.** For one case: `packetOf(values)`; if it hands back a packet, the call takes `systemOf(family)` as the system words, `userOf(packet)` as the one user message and `schemaOf(family)` as the answer's shape; then `checkAnswer({ packet, came })`, where `came` is `{ output }` (the parsed answer) or `{ noAnswer }` with one of `deadline`, `model_error`, `model_refusal`, `output_cut_off`, `unparseable_output`. Keep, for each case: the packet, the model's whole answer, the result of the checks, the versions `packetOf` handed back, `promptVersionOf(family)` and `archetype-sentence-checks/1`. The runner must not start before the two draft texts are approved: they are part of the prompt's version.
- **When the two texts are approved.** Change their words in `prompt.js` if the archetype thread or the founder asks, set `approved` to true, and bring the three pins of `prompt.test.js` up to date (the two versions and the "not approved" row). After the plan thread says the pack is sealed, any change of a word is a new version and is reported (rule 13).
- **Session 3, the live half.** The gatherer hands the builder the stored row, the cover the read takes, the day the plan was followed and the next check's date, and never a check day that has passed. It keeps one answer for a player, plan, night, family and versions. It must prove what the go's ruling 1 asks about reading from a route. The switch, the spend record, the store, its rules block and the screen seam are all its work.
- **The rules for where a sentence ends now stand twice:** in `api/_utils/planChecks/paid.js` and in this folder's `sentenceEnd.js`. A change to one does not reach the other. For one copy, the plan check would have to export its function and list this folder's door in its guard: two edits in `api/_utils/planChecks/`, which this task may not make. Until the plan thread rules, a round that changes the plan check's walk should say whether this folder follows. Three things differ on purpose: the abbreviations (18 here, 89 there), the wider "character nobody can see", and the name `white_space`.
- **The Contrarian's family** (`ct1`) is registered in the read since pull request 1248 merged, during this session. It changes nothing here: it is not on `EXAMINED_FAMILIES`, so it gets no packet, no words and no shape, and `examinedFamilies.test.js:70` now holds that on the real family. It joins that list only after an exam of its own, with its lines in `CODES`, its readings, its stored checks and a "what it weighs" text.
- **A new line for an examined family.** If the read gains a line for `tf1` or `dv1`, a row on that line gets no packet (`read_not_listed`) and `examinedFamilies.test.js:39` turns red, on purpose: the line needs a row in `CODES`, a case in the fixture and a word from the exam before it gets a sentence.
- **A new reading on the plan page.** `archetypeSentenceImportGuard.test.js:248` turns red until the packet takes it. A new reading is a new packet shape, so it needs a sitting first.
- **The fact sheet's facts.** They come later as packet /2, with a sitting of their own. Do not widen packet /1.
- **The plan check's own rule on unseen characters** (`api/_utils/planChecks/paid.js`, its pattern of two kinds) passes a line separator inside a sentence and a mark set inside a word. This folder's rule is wider (section 9, row 19). The plan check was not touched: it is another task's file. If the plan thread wants one rule for both, it says which.
- **The exam's key and the rules added after the review.** The checks now refuse a month on its own, a figure with an ordinal ending, 66 more number words and 13 phrases for a day only a clock can place. A case whose key calls such a sentence good will count as a good sentence refused: that is the exam's to measure, and section 14 lists them.
- **The two guard lists.** If a merge conflicts in the read's guard or the picture's guard, keep both sets of lines.

## 16. Questions for the plan thread, and what waits

**Questions.**

1. **One reason more than the first look listed: `stray_tail`.** Something stands after the sentence's end that is neither a second sentence nor the answer's own ending (a curly quote, a bracket nobody opened). Keep it as a reason of its own, or count it under another?
2. **Rules added after the review. Each refuses more than the accepted first look did.** (a) 66 more number words: "doubled", "halved", "a third", "hundreds". (b) A date outside the accepted forms is refused: a month's name anywhere else, and a figure with an ordinal ending, so "the 20th" and also "its 3rd close". (c) 13 phrases for a day only a clock can place: "last night", "next week". (d) A phrase of rule 5 written with a hyphen. (e) A figure that is not one of the ten plain ones. (f) A wider "character nobody can see". The system words gained two lines (write a date whole; never a day that only a clock can place) and lost "the one thing the line leaves out", which the draft texts contradicted. Confirm, or say which to take back. The prompt's version changed with its words; nothing is sealed yet.
3. **A weekday alone is still not checked** ("I look again on Friday"), as the first look said and the go accepted. A tighter rule is cheap: a weekday must be the weekday of one of the packet's dates. It is not built. Say if you want it.
4. **The abbreviation list: 18 or 89?** The go names the list of pull request 1246, which has 18. The plan check's trim round, merged today, grew its list to 89 (months cut short, states, companies and offices, titles, "approx."). This folder holds the 18. Taking the 89 would refuse fewer sentences and widen the limit on a second sentence right after an abbreviation.
5. **The plan check's own rule on unseen characters** (`api/_utils/planChecks/paid.js:254`, VERIFIED) passes a line separator inside a sentence and a mark set inside a word. This task's reader found it here; here it is fixed. The plan check was not touched: it is another task's file.
6. **Two marks opened inside the sentence** (the reader's R9): `It held ("back above.")` is refused as a stray tail. The plan check's walk refuses the same sentence. Leave both, or change both?
7. **The Diversifier's draft shares three words with a line of code** (the reader's R11): "plans already cover". The exam's change 4.2 uses those words itself. For whoever approves the drafts.

**What waits.**

- The two draft texts: the archetype thread reads them, then the founder approves them, before the exam pack is built (January 2 to 4). When approved, `approved` is set to true and three pins of `prompt.test.js` change.
- The three fixed wordings of the first look's section J: not built, as the go says.
- Whether the rules for where a sentence ends should stand once and not twice (section "for the tasks that will read this" of the build record).
- Sessions 2 and 3: each needs its own go.
