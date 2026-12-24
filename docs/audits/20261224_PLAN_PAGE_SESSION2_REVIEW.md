# Review record: the plan page with "Play the pattern", session 2 of 2

**Date:** 24 Dec 2026. **Branch:** `claude/plan-page-server`. The build record is `20261224_PLAN_PAGE_SESSION2_BUILD.md`.

## 1. Verdict

| Check | Result |
|---|---|
| Fresh reviewers | Six, all on Sonnet 5.6 and read-only, each on a sealed copy of the code, each given your three pages word for word. Five read the whole change, one area each. The sixth read only the fixes |
| What the five found | One "must fix", seven "should fix", and notes. No way for one player to see another's plan, no guard loosened |
| What was done | Each of the eight is fixed, with a test, and so are eight of the notes |
| What the sixth found in the fixes | One "should fix", which one of the fixes had caused. It is fixed, with a test, and the same reviewer read that fix: nothing new |
| Planted bugs | 126 of mine, one at a time, each put back before the next: 126 caught, eleven of them only after a test was added or repaired. The fifth and sixth reviewers planted more of their own |

I checked each finding against the code before changing anything. Findings about how the page looks were measured in Edge.

## 2. How it was run

| Reviewer | Looked at | Code |
|---|---|---|
| 1 | The Plans service, the hook, answers that arrive late | `035947d73` |
| 2 | The route, who may read what, the server's arithmetic | `035947d73` |
| 3 | The go, section by section, and every approved line | `035947d73` |
| 4 | The page: tabs, chart, play, keyboard and screen reader, in a real browser | `035947d73` |
| 5 | The tests, the guards, and what a browser is sent with the switches off | `035947d73` |
| 6 | The fixes, and what they could break | `c1b9ce6e7` |

## 3. What the five found, and what became of it

| # | Found | What a player would have seen | Now |
|---|---|---|---|
| 1, must fix | One stored day without a volume made the screen refuse the whole picture, though the server allows it | "The chart could not be loaded." for a stock with good prices | That day has no volume bar. An example holds it |
| 2, should fix | "Try again" on the plan's own read threw away a chart that was already there, and asked for it a second time (two reviewers) | The chart gone, "Loading the chart.", the play lost | It is the same opening of the page. The chart stays |
| 3, should fix | A percent exactly on a half came out 0.1 too low, because a stored distance is one price less another | "0.5% above the close" where 0.55 rounds to 0.6 | The distance is read to a hundred-millionth first. A row goes through about 70,000 pairs of prices |
| 4, should fix | The lines file said how the two numbers are written as if you had approved it. The go says nothing about decimals | Nothing | The file says that part is mine. A question in the stop report |
| 5, should fix | At some window widths the chart jumped by up to 17 pixels as the play ended (CONFIRMED in Edge). I had measured four widths, not those | A jump at the last moment | It stays still. Measured at eleven widths |
| 6, should fix | The price tags moved when a group of levels was switched off | "Last close" sliding up as "Stop and target" goes | A tag that is off keeps its place |
| 7, should fix | On five kinds of plan the last step stood in a gold box, as if picked, and the chart had no ring | A step that looks picked and cannot be unpicked | A step with no day on the chart is never shown as picked |
| 8, should fix | On the phone, a keyboard's focus ring on the first switch was cut off at the edge | Half a ring | The ring stands inside the button |

Changed from the notes as well:

| Note | Now |
|---|---|
| "Try again" on a failed chart asked for it even after the plan had been stopped on that page, or once the picture was known to be off | Nothing is asked, and the card goes |
| A request that names a session and a picture was answered as a picture. No screen sends one | It is the session's, as on `main` |
| A date of the year zero was given a name | It has none |
| A fund without a name made the chart unreadable | Allowed, as the server allows it |
| The switches and the picked step were forgotten when the tab was left. The mockup keeps them | Kept while the page is open |
| The chart's tab, coming in late, could take the place of the open one, on a plan with nothing in Why | The open one stays |
| The line between the tiles could be pressed into a column one word wide | It goes under the tiles |
| The rows about which tabs there are, and the keyboard, ran on the wide layout only | On both |

## 4. What the sixth found in the fixes

It took each of the fixes out again, one after the other, in its own copy. A test went red for every one of the eleven that are code. The twelfth is a sentence in a document.

| # | Found | What a player would have seen | Now |
|---|---|---|---|
| 1, should fix | On a plan with a stop and no target, the chart went up 38 pixels as the play opened, and down again after "Back to the plan" (CONFIRMED in Edge). The fix that keeps the chart still had taken away the room under the lone Stop tile | A jump at the press of the button | What stands over the chart before Play keeps its place in the play. The test holds it for a stop alone |

My own measuring had missed it: it compared the moments of the play with each other, and not with the page before Play. It does now. Measured for all 33 examples that play, at 1440, 1024, 390 and 320:

| Over the chart before Play | As the play opens |
|---|---|
| A target and a stop | The chart does not move |
| A stop alone | Wide: it does not move. Phone: it goes down 31 to 51 pixels, because the step's text is taller than the tile |
| Nothing | It goes down by the height of the step's text (40 to 111 pixels). Nothing stood there before |

It goes up nowhere, and from the first moment of the play to the last it never moves. "Back to the plan" puts it back where it was.

**The check of that fix:** the reviewer applied it to its own copy and measured again. Right for a stop alone, for both and for neither. The changed row passes with it, and fails four times without it. It agrees with leaving the "down" cases: keeping that room before Play would leave a blank gap on the page.

## 5. Left as it is

| Point | Why |
|---|---|
| A target 3.9% above and a stop 3.9% below, with "The target is closer than the stop." | The stored ratio is a hair under 1, and the go's rule is about the ratio. With one decimal the two look the same. A question in the stop report |
| An invited player who has not accepted the notice is told so, even while the picture is off | The go asks for the notice first, as every read of theirs does. It costs one read |
| With the picture off and the form on, the first page says "Loading the chart." for a moment | The app cannot know before it asks. After that no page asks |
| Following a plan while its chart is still on its way can answer that the form is already followed | The page then says the chart could not be made, until it is opened again. Rare, and read from the code only |
| Two charts on the page carry the same spoken name while Technical is open | They are the same prices. The tab around the second one says "Technical". A new name would be a new line |
| "Below here the idea is wrong" covers a little of what is behind it | As session 1 built it, and accepted. Without its ground it cannot be read over candles |
| A source does not say which company it is about | The mockup does not either, and the sentence names it. The server does send it |
| A ratio less than a millionth under 1 reads as 1 | It is what a division leaves, not a distance |
| The picture sends support and resistance and two counts that nothing draws | The go left them out of the page, not out of the picture |
| A damaged stored row could still fail the read | It would be a failure with "Try again", as every other read's |

## 6. Planted bugs

| Round | Code | Planted | Caught | What was missed, and what was done |
|---|---|---|---|---|
| 1 | `035947d73` | 91 | 75 | Seven survived: a test was added or repaired for each. Nine ran out of time and count as nothing; they were planted again in round 2 |
| 2 | `66f36b699` | 115 (the 91 and 24 for the fixes) | 110 | Five survived. Four got a test. The fifth turned out to change nothing a player could see, and the real bug took its place |
| 3 | `3419164a6` | Those 5 | 5 | |
| 4 | `c1b9ce6e7` | 6 for the last added rows | 6 | |
| 5 | `9fd28aa5c` | 5 for the last fix | 5 | |

A bug counts as caught only when a test fails on what it checks. A test that ran out of time never counts.

## 7. Layout, measured in Edge

A script opened every state in Edge, at 1440 and at 390 pixels wide: 70 states, 624 tabs opened. In each it went through every step of the play, the end, every tab, every step picked under Technical and every switch. It looked for a page wider than the screen, two texts on each other, a text cut by its own box, a phone button under 44 pixels, a price tag too narrow for its words, a chart that moves in the play, and a tag that moves with a switch. **It found nothing.**

Tried first on a copy with two of the old faults put back (the jumping chart and the moving tags), it reported both.

Apart from that, the chart was measured through the play at 1440, 1100, 1024, 960, 880, 850, 826, 768, 390, 360 and 320 pixels. It stays where it is at all of them.
