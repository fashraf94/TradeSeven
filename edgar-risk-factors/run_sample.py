"""Run the pipeline for a few tickers.

  python run_sample.py AAPL NVDA JPM XOM=34088            # diffs only (free); TICKER=CIK overrides the CIK
  python run_sample.py AAPL --estimate                    # also print the summary cost estimate
  python run_sample.py AAPL --summarize                   # also write a Claude card (spends money, capped)

Output: data/{TICKER}_{newFY}_vs_{oldFY}.json
"""
from __future__ import annotations

import argparse
import sys

import budget as budget_mod
import edgar_client as ec
import pipeline


def resolve(arg: str) -> tuple[str, int, str]:
    if "=" in arg:
        t, c = arg.split("=", 1)
        return ec.normalize_ticker(t), int(c), ec.ticker_map().get(ec.normalize_ticker(t), {}).get("title", "")
    t = ec.normalize_ticker(arg)
    info = ec.ticker_map().get(t)
    if not info:
        raise SystemExit(f"unknown ticker {arg}")
    return t, info["cik"], info["title"]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("tickers", nargs="+")
    ap.add_argument("--refresh", action="store_true", help="ignore the SEC cache")
    ap.add_argument("--estimate", action="store_true", help="print the summary cost estimate")
    ap.add_argument("--summarize", action="store_true", help="call Claude for a card (spends money)")
    args = ap.parse_args(argv)

    b = budget_mod.Budget()
    client = None
    if args.summarize:
        import summarize
        client = summarize.make_client()
    for arg in args.tickers:
        ticker, cik, title = resolve(arg)
        rec = pipeline.compare(cik, ticker, title, refresh=args.refresh)
        line = f"{ticker:6} cik={cik:<8} {rec['status']}"
        if rec["status"] == "ok":
            c = rec["counts"]
            line += (f"  FY{rec['new']['fy']} vs FY{rec['old']['fy']}  risks {rec['old']['n_risks']}->{rec['new']['n_risks']}"
                     f"  new={c['new']} removed={c['removed']} reworded={c['reworded']} unchanged={c['unchanged']}"
                     f"  -> {rec['_path']}")
        elif rec["status"] == "extract_failed":
            line += f"  {rec['failed']}"
        print(line)
        if rec["status"] != "ok" or not (args.estimate or args.summarize):
            continue
        import summarize
        if args.estimate:
            if summarize.needs_summary(rec):
                print(f"        estimate: single ${summarize.estimate_for(rec, False):.4f}, batch ${summarize.estimate_for(rec, True):.4f}")
            else:
                print("        estimate: no call needed (nothing changed)")
        if args.summarize:
            card = summarize.summarize_one(rec, client, b)
            rec["card"] = card
            pipeline.save(rec, rec["_path"])
            print(f"        card: {card.get('status')}  cost ${card.get('cost_usd', 0):.4f}  spent so far ${b.spent:.4f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
