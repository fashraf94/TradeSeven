SWITCH PROMPT — Explore to the allowlist (the founder's one-line PR)
For: Claude Code, a new session, in `C:\Users\fashr\portfolio-duel`.
From: the Explore chat, Nov 29, 2026, for the founder.
This is the flip PR that `src/config/exploreFlags.js` describes under RUNWAY: `EXPLORE_MODE` moves one step, `'off'` → `'allowlist'`. It is not a build PR. No behaviour is written here; the behaviour was built and reviewed in Explore Build 1 (#1106), Build 2 (#1125) and the follow-ups (#1129).
What the step does, in plain terms: on the Search page, a player the research server admits (the founder and FT_QA) gets the Explore tab in front. Everyone else's Search page looks as it does today, and the nav still says "Search".
Preamble

1. `git fetch origin`. Cut `claude/explore-allowlist-switch` from current `origin/main`.
2. Commit this prompt first, at `docs/specs/20261129_SWITCH_PROMPT_EXPLORE_ALLOWLIST.md`.
3. The runway's conditions, as the founder attests them (Nov 29, 2026). You cannot check production, and you must not try. Record them in the report as the founder's statement:
   * `npm run deploy:rules` and `npm run deploy:indexes` were run from `main` against the `tradeseven` project.
   * Both pilot stories are published: `ai-buildout` (overview, version 6) and `dominion-data-centers` (deep, version 2), `publishedAt 2026-11-30T01:05:07.166Z`; 12 of 12 sources matched by machine; 4 of 4 carried figures sourced.
4. Verify in the repo, read-only, and STOP if any is false:
   * `firestore.rules` holds the `exploreStories` block and the `users/{userId}/exploreBookmarks/{storyId}` block.
   * `firestore.indexes.json` holds the `exploreStories` index (`status` ascending, `publishedAt` descending).
   * `EXPLORE_MODE` is `'off'` and `EXPLORE_COMPARE_ROUTE` is `false` on `main`.
   * `SHARED_RESEARCH_MODE` is `'allowlist'` or `'on'` (the server's gate is what admits a player at Explore's `'allowlist'`).

The change

1. `src/config/exploreFlags.js`: the literal `export const EXPLORE_MODE = 'off';` becomes `'allowlist'`.
2. The same file's docstring, RUNWAY sentence only: say that `'off'` shipped with Build 1 and that `'allowlist'` is live as of this PR, after the rules, the index and the pilot pair. Keep everything `exploreFlags.test.js` asserts: the words `RUNWAY:`, `Never a build PR`, the ROLLBACK sentence exactly as written, and the `Pinned by:` pointer.
3. `src/config/exploreFlags.test.js`: the first row moves with the literal (its title and its two expectations), as the row's own comment says. No other row of that file changes.
4. `src/config/flagPinGuard.test.js`: only if its `EXPLORE_MODE intentionally ABSENT` note states the value; then correct the note's words and nothing else. Both strings `exploreFlags.test.js` looks for stay.

Do not touch: `EXPLORE_COMPARE_ROUTE` or its pin; any file under `src/components/` except a test's flag mock (below); `api/`; `scripts/`; `firestore.rules`; `firestore.indexes.json`.
Rows that read the real switch
Run the full suite after the change. For every row that fails because it read the real `EXPLORE_MODE` and expected `'off'`:

* List it in the report with its file and its words.
* If the row is about the `'off'` state, pin `'off'` in that suite's own flag mock so it keeps proving what it proves. Never delete or loosen a row.
* If the row asserts the shipped value, move it with the flip and say so.
* STOP and report if a failing row is about anything other than the value of the switch.

The nav rows stay as they are: at `'allowlist'` the nav still says "Search" (the `'on'` step reconciles them, not this one).
Checks

* `npm run lint:gate`.
* Full suite in WSL (`~/pd-ci`, suite lock, `TZ=UTC`, `--maxWorkers=8`).
* `npm run test:rules` (expected unchanged).
* Minified build, with a bundle diff against `main`. State plainly what now differs: which chunks changed, whether the entry's exports are the same, and that with `'allowlist'` the Search page can now request the Explore chunks.
* One mutant: the literal put back to `'off'` with the pin left at `'allowlist'`. It must be KILLED by the first row; restore byte for byte.
* Review: not mandatory under BUILD_RULES §2 at this size. Say so.

Report
`docs/audits/<build date>_SWITCH_EXPLORE_ALLOWLIST.md`, in plain terms:

1. Verdict table (the change, the checks, the mutant).
2. The founder's attested conditions (preamble 3) and the repo checks (preamble 4).
3. What every player's Search page now does that it did not at `'off'`: read the code and state it exactly. Which requests a player who is not admitted now makes (the one research read, and whether the stories or bookmarks are read before admission is known), what each answers, and what they see.
4. Every row that changed, with its reason.
5. The bundle diff.
6. Rollback: the one-line PR that moves the literal and its pin back to `'off'`.

End the session message with: the PR number, the head hash, the Vercel preview link for the branch, and one line: "Draft · the founder merges · this PR turns Explore on for the allowlist."
