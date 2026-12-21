# Scheduler guard (row F): the Wire version is in no generation key (Q-1 condition)

21 Dec 2026. Read at main `b7c6cc115`. Every line below is VERIFIED: I read it.

## Verdict

| Question | Answer |
|---|---|
| Is `WIRE_GENERATION_VERSION` part of a dedup, idempotency, cache or "done today" key that decides whether a story is generated? | **No.** |
| Could moving from 24 to 25 make a story generate twice, or generate again? | **No.** The version is written into records as a label and is read in one place only, the editorial review's epoch check. That check is switched off, and it never makes a story. |
| STOP? | No. The bump goes ahead as approved. |

## How the version travels

1. It is defined once, at `api/_utils/wireContracts.js:195` (`WIRE_GENERATION_VERSION = 24`).
2. `getGenerationConfig` copies it onto the frozen execution object, at `api/_utils/wireGenerationConfig.js:112`.
3. The model request never carries it. `generationParams` (`api/_utils/wireModelCall.js:55-63`) copies only the model, max tokens, temperature, thinking and output config.
4. `provenanceStamp` (`wireModelCall.js:68-73`) returns `{ generationVersion, continuityEnabled }` beside the model's answer.
5. The seams pass that pair to `publishStoryWithWire`. It is stored as a label on the Wire envelope (`api/_utils/wireWriteThrough.js:162`) and on the ledger entry (`:408`).

The whole repo outside tests has 7 code lines that name the version. They are the definition, the copy, the stamp, the two stores, and the two reads at `api/_utils/wireEditorialRun.js:156-157`.

## The keys that decide generation, and what they are made of

| Key | Made of | Version in it? |
|---|---|---|
| Idempotency key, `buildIdempotencyKey` (`api/_utils/wireIdentity.js:20-25`) | `${seam}:${triggerRef}:${marketDate}` | No |
| Payload hash, `computePayloadHash` (`wireIdentity.js:101-103`) | SHA-256 of the canonical facts only | No. It is computed at `wireWriteThrough.js:145`, before the envelope (`:147`) gets its label (`:162`) |
| Chain key, `chainKeyOf` (`api/_utils/wireChains.js:24`) | reporter, primary ticker, event type | No |
| Story id | `db.collection('fantasyTimesStories').doc()`, a random id (`wireWriteThrough.js:139`) | No |
| Batch "went through Wire" test (`api/fantasytimes/poll-batch.js:181`) | `Boolean(batchData.wireMarketDate)` | No. The stored pair is only carried through, at `:186` and `:204` |

The other uses of the execution object in the seam files are log lines that print `executionConfig.model` only (generate-column, generate-econ, generate-mover, generate-pulse and generate-recap; ingest-deepdive passes `.model` to a log).

## The one real effect, which is switched off

`entryEpochOf` (`api/_utils/wireEditorialRun.js:154-162`) puts the version into the editorial review's gateEpoch. `assessEpochHomogeneity` (`:164`, called at `:336`) makes a sample that mixes v24 and v25 entries not gate-eligible (`:230`), and records it as `{ mixed: true }` (`:355`).

That run happens only when `getWireFlags().editorialEnabled` is on and the day is a UTC Sunday (`api/cron/process-pending-reflections.js:266`). `editorialEnabled` is `EDITORIAL_REVIEW_ENABLED === true` (`api/_utils/wireFlags.js:38`), and the flag is `false` (`src/config/featureFlags.js:1639`).

The review reads stories and writes a review record. It makes no story. So the bump cannot cause a second generation, and the epoch reset stays dormant while the flag is off. The v23 and v24 notes record the same thing (`api/_utils/wireContracts.js:183-184`, `:193-194`).

## No second version moves

`WIRE_VALIDATOR_VERSION` must move with the generation version only when `TICKER_TO_SECTOR`'s value changes (`api/_utils/wireGenerationSurface.js:239-256`, `assessTickerUniverseCaveat`). This change does not touch it.

The surface is a fixed list (`wireGenerationSurface.js:61-104`), not a walk of imports. So the new `api/_utils/cronSecretAuth.js`, which eight surface files now import, does not join the surface.

The one stored-field change is therefore `generationConfig.generationVersion: 25` on Wire envelopes and entries written after release.
