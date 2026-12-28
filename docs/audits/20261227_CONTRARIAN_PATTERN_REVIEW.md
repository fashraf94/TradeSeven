# The Contrarian's pattern on a plan: the fresh review

Sun Dec 27, 2026. Branch `claude/contrarian-pattern`. Ordered by the plan thread's go ("one fresh Sonnet 5.6 reader") and by section 2 of the build rules, which asks for a review of any change of ten files or more, with every finding put to someone told to refute it. This change is 37 files. Builder: Claude, Opus 5.6. Both readers: Claude Sonnet 5.6. What was built is in [the build record](20261227_CONTRARIAN_PATTERN_BUILD.md).

## Verdict

| Question | Answer |
|---|---|
| Did the review find anything major? | One (CP-1): the chart drew the wrong way to a Contrarian's target. I had found it on the drawn page and was fixing it when the report came. It is fixed in `6ff0dd5fd`. |
| How many findings? | Seven: six from the first reader, one from the second. |
| Confirmed or refuted | The six were each tried and none was refuted, so all six are CONFIRMED. The seventh (CR-1) was found by the second reader. I checked it against the job's schedule: it is right. |
| Settled here | Five: CP-1 in code, with tests; CP-3, CP-6 and CR-1 in a document and comments; CP-4 in the copy of record, once the founder had approved the label. |
| Left as they are | Two, each with its reason below: CP-2, CP-5. |
| Did anything a player reads change? | No words. The chart no longer draws a line that was wrong. |
| Anything else on the plan page that is false for a Contrarian? | The second reader looked for it and found nothing. |

## 1. How it was run

- **The first reader** had nine questions to put to the code: the words, rows not understood, nothing judged twice, what a player may read, "no commit state in which a registered family stops with an error", the replay, the calendar, the tests, and the comments and documents. It read commit `999067144`.
- **The second reader** had the first one's report word for word. Its task was to refute each finding with a case of its own, then to check the fixes, then to look for anything else on the plan page that is true for the other two archetypes and false for a Contrarian. It read the code before the fixes and commit `ab14515a8`.
- **Each on its own copy,** made by `git archive`, without `scripts/experiments` except for the two files the go names. Both were read-only and were told not to use the app's built-in advisor.
- **One reader, nine questions.** The build rules speak of several lenses, and the go of one reader. One reader was given all of them. That is less than the last builds had, and the second reader's third task was added to make up for some of it.

## 2. The findings

| Finding | Grade | Second reader | What was done |
|---|---|---|---|
| **CP-1.** The play's last step marks the 20-session high as the way to the target. A Contrarian's target is its 20-day average. | Major | CONFIRMED, major | **Fixed** (`6ff0dd5fd`). The line is drawn only when the target is that high. Two test rows hold it, and the old line was planted back and caught. The second reader checked that no right line is lost, and why it cannot be. |
| **CP-2.** On a damaged row whose checks contradict its list of failed checks, a false step can stand beside a "Found" line. | Minor | CONFIRMED, but a note | **Left.** The scan cannot write such a row: it makes the list from the checks, and a stored row is never changed. The other two families read their rows the same way. |
| **CP-3.** The screens' document said every plan followed as a Contrarian has `now`. It follows the archetype of today. | Minor | CONFIRMED, minor | **Fixed** (`ab14515a8`). |
| **CP-4.** The copy of record still says "No finished cases yet" in sections 1 and 6. | Note | CONFIRMED, note | **Left until the founder decided on the label, and then fixed** (`407de87b3`): the label was approved on Dec 27, 2026, and both places have it (section 1, and Part 2's rules, which stand after section 6). |
| **CP-5.** On a row that lacks a number its steps need, the panel can say "Found" and offer the play, and the picture then refuses. | Note | CONFIRMED, note | **Left.** The scan calls a row a setup only when every such number is there, so it cannot write one. Nothing half is shown. |
| **CP-6.** Three small wordings: when a report's check comes, which job's time was named, and a section missing from a comment. | Note | CONFIRMED, note | **Fixed** (`ab14515a8`). |
| **CR-1,** the second reader's. The corrected sentence said the job's next run checks a report due today. Before that morning's run it is the run after. | Minor | Its own finding | **Fixed,** in the commit that adds this page. |

One sentence in CP-1 went too far, the second reader says: "No test covers a Contrarian picture on the chart." The general rows did run on those pictures. None asked where the way to the target starts.

**What neither reader checked:** the test suite, lint and the build, which I ran; the drawn page in a browser, which I looked at; and the build record.

## 3. The checks on the finished code

They are in the build record, section 7, with the planted bugs in section 6.
