# The idea's page, running state: spec V1.1, Amendment C, addendum on ID-29

**Date:** 6 Dec 2026 · **From:** the Film Room chat · **For:** the slice I2 build session. Use the same session, the same branch and the same PR (#1168). Apply this together with Amendment C, or right after it if Amendment C is already under way.
**Commit, on the branch:** this file, verbatim, as `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_C_ADDENDUM.md`.
**Replaces:** Amendment C's ID-29 row ("No change in this round"). The Practice Field has now ruled, so the rule is added in this round.

## The ruling

**ID-29: the newest night is the night of the chart's last point.** Add rule **C-20** to the checker:

> **C-20** With a chart, `nights` holds at least one night, and the newest night's `i` equals the chart's last point's `i`.

The Practice Field's reasons, from its reading of the book at `main` f0dd1f70:

- A chart point exists for a session only once that session's close row exists. The desk's check runs after the close row is committed, and it writes to that same row (agentRun.js header, "WHEN" and "THE NOTES LIVE ON THE SESSION'S CLOSE ROW"). So a night can never be newer than the last point.
- A session can have a close row and no desk call. Its view still sends a night for the last point's session, using the same three-way read as `bookView.js` `callOf` (:620-630):
  - `call` when the desk's part holds an action and a reason for this idea;
  - `failed` when the part is the code fallback;
  - `unchecked` otherwise, including when a night failed to save.
- A last point with `final: false` still gets its night. Samples 05, 08 and 09 show this.

So a newest night that trails the last point is a fault in the view, and so is one that leads it. If the page drew such a night, it would show an older call under "Last night" beside today's point.

## How to build it

1. **Scope.** The rule applies only to a view with a chart. A view with `chart: null`, which is the case before the first close, has no rule here. Samples 06 and 07 are this case, with no nights.

2. **Compare only what passes its own rule** (RP-10, and Q-B1 as ratified). C-20 compares the two `i`s only when both of these hold:
   - the chart's last point's `i` passes C-8;
   - the newest night's `i` passes C-12.

   A malformed figure on either side is that part's own problem. The pattern is the foot's IB-18 cross-check in `checkFoot`.

   An empty `nights` list beside a chart fails C-20 outright.

3. **What a failure drops.** The path is `nights`, so the reader drops the nights part, which means `nights` and `nightLabels` together, as for any other nights fault. The chart, the pins and the rest stay.

   Showing no night is better than showing the wrong one. If the page's rows already cover a dropped nights part, no new page row is needed. If they don't, add one: a view that fails C-20 draws its chart and no "Last night".

4. **Where it goes.** C-20 lives in the nights' check and reads the chart's body, as the foot's check does. It must not create a cycle with the pins' check, which already reads `failingPaths(checkNights, v)` for C-13.

5. **The header.** In `ideaPageModel.js`, add C-20 to the rule list and change "C-1 to C-19" to "C-1 to C-20".

**What this lifts.** On top of Amendment C's four files, this allows exactly two more changes:
- the rule C-20 in `ideaPageModel.js`, with its header line;
- its rows in `ideaPageModel.test.js`.

Nothing else in the model changes, and the samples don't change.

**Rows.** Each row must fail under its planted defect.

- All 12 samples pass, unchanged:
  - the ten samples with a chart satisfy C-20 (checked against the samples at `main` d51cbda7: every newest night's `i` equals the last point's `i`);
  - samples 06 and 07 have no chart and no nights.
- A newest night that **trails**: sample 01 with its newest night's `i` set one below the last point, still rising, fails C-20 at `nights`. Read it and check that nights and nightLabels are dropped while the chart stays.
- A newest night that **leads**: the newest night's `i` is one above the last point and within `sessions`. It fails C-20.
- A chart with points and **no nights** fails C-20.
- A chart whose last point's `i` is malformed reports C-8 and **not** C-20.
- A newest night whose `i` is malformed reports C-12 and **not** C-20.
- `chart: null` with no nights does not report C-20.

**Checks.** These go into Amendment C's checks:
- the rows above;
- the mutation battery over them;
- the test-integrity lens, which covers C-20.

`node scripts/idea-page/build-sample-views.mjs --check` still exits 0. The vite build stays byte-identical with `main`.

**For the report.** List C-20 under "After Amendment C".

## One known window, accepted

Between the close row committing and the desk's check landing, the last night reads `unchecked` with "No call that night". This is normally under a minute in the same sweep. After that, the night becomes the call. The Practice Field and the Film Room both accept this, because the alternative is showing an older call beside today's point. Nothing is built for it.
