# EDGAR 10-K risk-factor tracker

Compares each company's last two 10-K filings on SEC EDGAR, finds what changed in the risk factors
(Item 1A), and asks Claude for a short plain-English card about the changes for players of the game.
Standalone Python; it does not touch the app.

## Setup

```
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt      # Windows; .venv/bin/pip elsewhere
```

| Setting | What it is |
|---|---|
| `SEC_USER_AGENT` | Required. Contact string for SEC, `"AppName research you@example.com"`. Read from the environment (on Windows also from the user's saved environment variables); never hard-coded. |
| `ANTHROPIC_API_KEY`, or `ant auth login` | Claude credentials. `CLAUDE_KEY_FILE` may instead point at an env file holding `ANTHROPIC_API_KEY=` or `CLAUDE_API_KEY=`; the key is read at run time and never printed. |
| `BUDGET_USD` | Hard spend cap, default 140. The running total is in `data/spend.json`. |
| `EDGAR_CACHE_DIR`, `EDGAR_DATA_DIR`, `SPEND_FILE` | Optional locations; default `cache/`, `data/`, `data/spend.json`. |

## Do not spend with this code yet

The 2026-12-16 review (`docs/audits/20261216_EDGAR_RISK_FACTORS_REVIEW.md`) found ways this code can pay twice or lose track
of the cap. Until they are fixed, do not run `plan`, `submit`, `summarize` or `run_sample.py --summarize`:

- EC2: running `plan`/`submit` again before `collect` re-sends and re-pays the same companies.
- EC6: `summarize` and `run_sample.py --summarize` buy refused, truncated and even ok cards again.
- EC7: a re-diff between `submit` and `collect` puts a card on data it was not made from.
- EC8(a): a missing `data/spend.json`, or `EDGAR_DATA_DIR` set without `SPEND_FILE`, starts a fresh $140.
- EC3, EC4: a dropped connection or a Ctrl-C during `submit` can leave a billed batch that nothing tracks.

The free commands (`diff`, `estimate`, `report`, `export`, the tests) are safe.

## Commands

```
.venv/Scripts/python -m unittest discover -s tests          # offline tests
.venv/Scripts/python run_sample.py AAPL NVDA XOM=34088       # one company or a few; free unless --summarize
.venv/Scripts/python run_batch.py diff --top 25 --name top25 # free: fetch, extract, diff
.venv/Scripts/python run_batch.py estimate --name top25      # what the cards would cost
.venv/Scripts/python run_batch.py plan --name all            # who fits under the cap, largest first
.venv/Scripts/python run_batch.py submit --name all          # sends the plan as Message Batches
.venv/Scripts/python run_batch.py collect                    # records results; safe to repeat
.venv/Scripts/python run_batch.py report --name all          # extraction failures and card counts
.venv/Scripts/python run_batch.py export --name all          # exports/cards_all.jsonl.gz
```

Every call goes through `budget.py`: the estimate is checked (and, for a batch, reserved) before anything
is sent, and the actual cost from the response's usage is recorded after. `submit` skips a company whose
card was paid for (ok, refused, truncated, unparseable) and resends only errored, expired or canceled
batch requests, but it does not know about a batch still in flight (EC2), and `summarize` skips only ok
cards (EC6).

## Files

| Path | Kept in git | What |
|---|---|---|
| `edgar_client.py` | yes | EDGAR access: ticker list, submissions, filings; 8 requests a second, disk cache, retries |
| `extract_item1a.py` | yes | HTML to paragraphs with bold/italic, finds Item 1A, splits it into risks |
| `diff_risks.py` | yes | Matches last year's risks to this year's and labels them; lists changed figures |
| `budget.py` | yes | Cost math, hard cap, reservations, plan selection |
| `summarize.py` | yes | Claude request (claude-opus-5-5, effort medium, JSON schema), card parsing, batches |
| `pipeline.py`, `run_sample.py`, `run_batch.py` | yes | One company end to end; the batch runner |
| `exports/cards_all.jsonl.gz` | yes | Every card from the 2026-12-14 run, one JSON line per company (the card, the two filings it compares, counts, cost) |
| `exports/review_flags_2026-12-16.json` | yes | Ticker to review finding ids, for every company a confirmed finding touches; join it to the cards on `ticker` |
| `cache/`, `data/` | no | SEC responses (gigabytes) and per-company diffs with full risk text, spend total, batch state |

## The 2026-12-14 run

4,134 cards for $115.17 of the $140 cap. What ran, what was left out and why, and every rule added beyond
the original spec are in `docs/audits/20261214_EDGAR_RISK_FACTORS_RUN_REPORT.md`. The 2026-12-16 review found defects that
affect some cards (about 1,100 lost text sent to Claude; 38 tickers were read from the wrong section); its record is
`docs/audits/20261216_EDGAR_RISK_FACTORS_REVIEW.md` and the affected tickers are in `exports/review_flags_2026-12-16.json`.
