"""Batch runner. Companies are taken in company_tickers.json order (SEC lists it roughly by market value),
one per CIK, largest first.

  python run_batch.py diff --top 25 --name top25 [--override XOM=34088]   # free: SEC + extract + diff
  python run_batch.py diff --all --name all                                # every filer; resumable
  python run_batch.py estimate --name top25                                # summary cost estimates
  python run_batch.py summarize --name top25                               # single calls (spends, capped)
  python run_batch.py plan --name all                                      # what fits under the cap, in batch
  python run_batch.py submit --name all                                    # Message Batches, per the plan
  python run_batch.py collect                                              # poll / record batch results
  python run_batch.py report --name all                                    # statuses + extractor failures

Index of a run: data/index_{name}.json. Per-company output: data/{TICKER}_{newFY}_vs_{oldFY}.json.
"""
from __future__ import annotations

import argparse
import gzip
import json
import sys
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

import budget as budget_mod
import diff_risks
import edgar_client as ec
import pipeline

DATA = pipeline.DATA_DIR


def log(msg: str) -> None:
    print(time.strftime("%H:%M:%S"), msg, flush=True)


def index_path(name: str) -> Path:
    return DATA / f"index_{name}.json"


def load_index(name: str) -> dict:
    return json.loads(index_path(name).read_text(encoding="utf-8"))


def companies(overrides: dict[str, int]) -> list[dict]:
    rows = ec.company_list()
    for r in rows:
        if r["ticker"] in overrides:
            r["cik_listed"] = r["cik"]
            r["cik"] = overrides[r["ticker"]]
    return rows


# ------------------------------------------------------------------ diff

def _prefetch(c: dict) -> dict:
    """Network phase for one company: filing list, then both 10-K documents (into the cache)."""
    try:
        fs = ec.list_10k(c["cik"], 2)
        if len(fs) == 2 and fs[0]["filingDate"] >= (date.today() - timedelta(days=pipeline.STALE_AFTER_DAYS)).isoformat():
            for f in fs:
                ec.filing_html(c["cik"], f)
        return {**c, "n_10k": len(fs)}
    except ec.EdgarForbidden:
        raise
    except ec.EdgarError as e:
        return {**c, "n_10k": None, "prefetch_error": str(e)}


def _offline_worker() -> None:
    import os
    os.environ["EDGAR_OFFLINE"] = "1"  # worker processes read the cache only; the parent did all fetching


def _compare(c: dict, redo: bool) -> dict:
    """CPU phase for one company (runs in a worker process; reads only the cache)."""
    try:
        fs = ec.list_10k(c["cik"], 2)
        if len(fs) == 2 and not redo:
            nf, of = pipeline._fy_pair(*fs)
            p = pipeline.output_path(c["ticker"], nf, of)
            if p.exists():
                rec = pipeline.load(p)
                if rec.get("cik") == c["cik"] and rec.get("diff_version") == diff_risks.DIFF_VERSION:
                    rec["_path"] = str(p)
                    return _summary(c, rec)
        rec = pipeline.compare(c["cik"], c["ticker"], c["title"])
    except Exception as e:  # noqa: BLE001 - one company must not stop the run
        return {**c, "status": "error", "error": f"{type(e).__name__}: {e}"}
    return _summary(c, rec)


def _summary(c: dict, rec: dict) -> dict:
    out = {**c, "status": rec["status"], "path": rec.get("_path")}
    for k in ("counts", "risks_with_changed_figures", "failed", "n_10k", "newest_10k"):
        if k in rec:
            out[k] = rec[k]
    for side in ("new", "old"):
        if side in rec:
            s = rec[side]
            out[side] = {k: s.get(k) for k in ("fy", "period", "url", "extract_status", "method", "n_risks",
                                               "section_chars", "item1a_candidates", "section_text", "error")
                         if s.get(k) is not None}
    return out


def cmd_diff(args) -> int:
    overrides = dict((t.upper(), int(c)) for t, c in (o.split("=") for o in args.override))
    rows = companies(overrides)
    ec.user_agent()  # fail fast without a User-Agent
    t0 = time.time()
    if args.top:
        chosen = []
        for c in rows:
            fs = ec.list_10k(c["cik"], 2)
            if len(fs) == 2 and fs[0]["filingDate"] >= (date.today() - timedelta(days=pipeline.STALE_AFTER_DAYS)).isoformat():
                chosen.append(c)
            else:
                log(f"skip {c['ticker']} (cik {c['cik']}): {len(fs)} current 10-K(s)")
            if len(chosen) == args.top:
                break
        rows = chosen
    elif args.limit:
        rows = rows[:args.limit]
    log(f"{len(rows)} companies; prefetching from SEC (max {ec.MAX_RPS} req/s)")

    pre = []
    with ThreadPoolExecutor(max_workers=args.threads) as pool:
        futs = {pool.submit(_prefetch, c): c for c in rows}
        for k, fut in enumerate(as_completed(futs), 1):
            pre.append(fut.result())
            if k % 200 == 0 or k == len(rows):
                log(f"prefetched {k}/{len(rows)}  {ec.stats}  {time.time() - t0:.0f}s")
    pre.sort(key=lambda c: c["rank"])

    log(f"extract + diff with {args.workers} processes")
    results = []
    with ProcessPoolExecutor(max_workers=args.workers, initializer=_offline_worker) as pool:
        futs = [pool.submit(_compare, c, args.redo) for c in pre]
        for k, fut in enumerate(as_completed(futs), 1):
            results.append(fut.result())
            if k % 200 == 0 or k == len(pre):
                log(f"compared {k}/{len(pre)}  {time.time() - t0:.0f}s")
    results.sort(key=lambda c: c["rank"])
    idx = {"name": args.name, "created": time.strftime("%Y-%m-%dT%H:%M:%S"), "overrides": overrides,
           "seconds": round(time.time() - t0), "companies": results}
    DATA.mkdir(parents=True, exist_ok=True)
    index_path(args.name).write_text(json.dumps(idx, indent=2, ensure_ascii=False), encoding="utf-8")
    log(f"status counts: {dict(Counter(r['status'] for r in results))}")
    log(f"wrote {index_path(args.name)}")
    return 0


# ------------------------------------------------------------------ summaries

def _ok_records(idx: dict):
    for c in idx["companies"]:
        if c["status"] == "ok" and c.get("path"):
            yield c, pipeline.load(c["path"])


def cmd_estimate(args) -> int:
    import summarize
    idx = load_index(args.name)
    tot_single = tot_batch = 0.0
    n = 0
    print(f"{'#':>3} {'ticker':7} {'FY':11} {'new':>4} {'rem':>4} {'rew':>4} {'unch':>4} {'chars':>7} {'single$':>8} {'batch$':>8}")
    for c, rec in _ok_records(idx):
        if not summarize.needs_summary(rec):
            continue
        _, st = summarize.request_params(rec)
        s1, sb = budget_mod.estimate(st["prompt_chars"], summarize.MAX_TOKENS), budget_mod.estimate(st["prompt_chars"], summarize.MAX_TOKENS, True)
        tot_single += s1
        tot_batch += sb
        n += 1
        if not args.quiet:
            k = rec["counts"]
            print(f"{c['rank']:>3} {c['ticker']:7} {rec['new']['fy']}v{rec['old']['fy']:6} {k['new']:>4} {k['removed']:>4} {k['reworded']:>4} "
                  f"{k['unchanged']:>4} {st['prompt_chars']:>7} {s1:>8.4f} {sb:>8.4f}")
    b = budget_mod.Budget()
    print(f"\n{n} companies need a card. Estimate: ${tot_single:.2f} as single calls, ${tot_batch:.2f} in batch. "
          f"Spent so far ${b.spent:.4f} of ${b.cap:.2f} (reserved ${b.reserved:.4f}).")
    return 0


def cmd_summarize(args) -> int:
    import summarize
    idx = load_index(args.name)
    b = budget_mod.Budget()
    client = summarize.make_client()
    done = Counter()
    for c, rec in _ok_records(idx):
        if args.only and c["ticker"] not in args.only:
            continue
        if (rec.get("card") or {}).get("status") == "ok" and not args.redo:
            continue
        try:
            card = summarize.summarize_one(rec, client, b)
        except budget_mod.BudgetExceeded as e:
            log(f"STOP at {c['ticker']}: {e}")
            break
        rec["card"] = card
        pipeline.save(rec, c["path"])
        done[card["status"]] += 1
        log(f"{c['ticker']:6} {card['status']:9} cost ${card.get('cost_usd', 0):.4f} (est ${card.get('estimate_usd', 0):.4f})"
            f"  spent ${b.spent:.4f}  {('| ' + card['card']['headline']) if card.get('card') else card.get('reason', card.get('error', ''))}")
    log(f"done: {dict(done)}; spent ${b.spent:.4f} of ${b.cap:.2f}")
    return 0


# A card is sent again only when no answer was paid for: never sent, or a batch request that errored, expired
# or was canceled. ok, refused, truncated, no_text and bad_json were billed and are reported, not resent.
RETRY_CARD_STATUSES = {None, "batch_errored", "batch_expired", "batch_canceled", "api_error"}

# Under a quarter of this year's risks matched to last year's: almost always the two filings were split
# differently (e.g. 175 risks one year, 35 the next), not a real rewrite. Planned rounds hold these back.
LOW_MATCH_SHARE = 0.25


def matched_share(rec: dict) -> float:
    k = rec.get("counts") or {}
    n = (rec.get("new") or {}).get("n_risks") or 0
    return (k.get("unchanged", 0) + k.get("reworded", 0)) / n if n else 0.0


def _pending_summaries(idx: dict):
    import summarize
    for c, rec in _ok_records(idx):
        if summarize.needs_summary(rec) and (rec.get("card") or {}).get("status") in RETRY_CARD_STATUSES:
            yield c, rec


def cmd_plan(args) -> int:
    import summarize
    idx = load_index(args.name)
    b = budget_mod.Budget()
    items, held = [], []
    for c, rec in _pending_summaries(idx):
        if matched_share(rec) < LOW_MATCH_SHARE:
            held.append({"rank": c["rank"], "ticker": c["ticker"], "path": c["path"], "counts": rec.get("counts"),
                         "n_risks": [rec["old"].get("n_risks"), rec["new"].get("n_risks")],
                         "methods": [rec["old"].get("method"), rec["new"].get("method")]})
            continue
        items.append({"rank": c["rank"], "ticker": c["ticker"], "path": c["path"],
                      "est": summarize.estimate_for(rec, batch=True)})
    send, left = b.plan(items, lambda it: it["est"])
    statuses = Counter(c["status"] for c in idx["companies"])
    plan = {"name": args.name, "created": time.strftime("%Y-%m-%dT%H:%M:%S"), "cap_usd": b.cap,
            "spent_usd": b.spent, "reserved_usd": b.reserved,
            "companies_in_index": len(idx["companies"]), "statuses": dict(statuses),
            "need_card": len(items), "held_low_match": len(held), "fit": len(send), "left_out": len(left),
            "est_send_usd": round(sum(i["est"] for i in send), 4), "est_left_out_usd": round(sum(i["est"] for i in left), 4),
            "send": send, "left": left, "held": held}
    p = DATA / f"plan_{args.name}.json"
    p.write_text(json.dumps(plan, indent=2), encoding="utf-8")
    share = len(send) / len(items) if items else 0
    print(json.dumps({k: v for k, v in plan.items() if k not in ("send", "left", "held")}, indent=2))
    print(f"{len(send)} of {len(items)} companies that need a card fit under the cap ({share:.0%}); "
          f"last in: {send[-1]['ticker'] if send else '-'}; first left out: {left[0]['ticker'] if left else '-'}")
    print(f"wrote {p}")
    return 0


def cmd_submit(args) -> int:
    import summarize
    plan = json.loads((DATA / f"plan_{args.name}.json").read_text(encoding="utf-8"))
    pairs = []
    for it in plan["send"]:
        rec = pipeline.load(it["path"])
        if (rec.get("card") or {}).get("status") not in RETRY_CARD_STATUSES:
            continue  # answered since the plan was made
        pairs.append((rec, Path(it["path"])))
    b = budget_mod.Budget()
    client = summarize.make_client()
    log(f"submitting {len(pairs)} requests in chunks of {summarize.BATCH_CHUNK}; remaining budget ${b.remaining:.2f}")
    states = summarize.submit_batches(pairs, client, b, DATA / "batches")
    for s in states:
        st = json.loads(s.read_text(encoding="utf-8"))
        log(f"batch {st['batch_id']}: {st['n_requests']} requests, reserved ${st['estimate_usd']:.2f}")
    return 0


def cmd_collect(args) -> int:
    import summarize
    b = budget_mod.Budget()
    client = summarize.make_client()
    for sp in sorted((DATA / "batches").glob("*.json")):
        res = summarize.collect_batch(sp, client, b)
        log(json.dumps(res))
    log(f"spent ${b.spent:.4f} of ${b.cap:.2f}; reserved ${b.reserved:.4f}")
    return 0


def cmd_report(args) -> int:
    idx = load_index(args.name)
    rows = idx["companies"]
    statuses = Counter(r["status"] for r in rows)
    extract_fail = Counter()
    failures = []
    for r in rows:
        if r["status"] == "extract_failed":
            for side, st in r["failed"].items():
                extract_fail[st] += 1
                failures.append({"rank": r["rank"], "ticker": r["ticker"], "cik": r["cik"], "side": side,
                                 "status": st, "fy": r.get(side, {}).get("fy"), "url": r.get(side, {}).get("url"),
                                 "section_text": (r.get(side, {}).get("section_text") or "")[:200]})
    cards = Counter()
    for c, rec in _ok_records(idx):
        cards[(rec.get("card") or {}).get("status", "none")] += 1
    methods = Counter(r.get("new", {}).get("method") for r in rows if r["status"] == "ok")
    rep = {"name": args.name, "companies": len(rows), "statuses": dict(statuses),
           "extract_failures_by_reason": dict(extract_fail), "methods": dict(methods), "cards": dict(cards),
           "failures": failures}
    p = DATA / f"report_{args.name}.json"
    p.write_text(json.dumps(rep, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k: v for k, v in rep.items() if k != "failures"}, indent=2))
    for f in failures[: args.show]:
        print(f"  {f['ticker']:7} {f['side']} FY{f['fy']} {f['status']:14} {f['url']}")
    print(f"wrote {p}")
    return 0


def cmd_export(args) -> int:
    """One JSON line per company with a card: the card plus what it was made from (no risk text).
    data/ is git-ignored and large; this file is the copy meant to be kept."""
    idx = load_index(args.name)
    out = Path(args.out) if args.out else pipeline.HERE / "exports" / f"cards_{args.name}.jsonl.gz"
    out.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    lines = []
    for c, rec in _ok_records(idx):
        card = rec.get("card") or {}
        if card.get("status") != "ok":
            continue
        row = {
            "rank": c["rank"] + 1, "ticker": c["ticker"], "cik": c["cik"], "company": rec.get("company"),
            "this_year": {k: rec["new"].get(k) for k in ("fy", "period", "filingDate", "accession", "url")},
            "last_year": {k: rec["old"].get(k) for k in ("fy", "period", "filingDate", "accession", "url")},
            "counts": rec.get("counts"), "risks_with_changed_figures": rec.get("risks_with_changed_figures"),
            "low_match": matched_share(rec) < LOW_MATCH_SHARE,
            "card": card["card"], "problems": card.get("problems") or [],
            "model": card.get("model"), "mode": card.get("mode"), "batch_id": card.get("batch_id"),
            "cost_usd": card.get("cost_usd"), "payload_sha": card.get("payload_sha"),
        }
        lines.append(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")
        n += 1
    data = "".join(lines).encode("utf-8")
    if out.suffix == ".gz":
        with out.open("wb") as raw, gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=0) as gz:
            gz.write(data)  # mtime 0 and no name: the same cards give the same bytes
    else:
        out.write_bytes(data)
    log(f"wrote {n} cards to {out}")
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("diff")
    g = d.add_mutually_exclusive_group(required=True)
    g.add_argument("--top", type=int, help="first N companies (in list order) with two current 10-Ks")
    g.add_argument("--all", action="store_true")
    g.add_argument("--limit", type=int, help="first N companies of the list, whatever they file")
    d.add_argument("--name", required=True)
    d.add_argument("--override", action="append", default=[], help="TICKER=CIK, e.g. XOM=34088")
    d.add_argument("--threads", type=int, default=8)
    d.add_argument("--workers", type=int, default=8)
    d.add_argument("--redo", action="store_true", help="recompute diffs even if output files exist")
    for name in ("estimate", "summarize", "plan", "submit", "report"):
        p = sub.add_parser(name)
        p.add_argument("--name", required=True)
        if name == "estimate":
            p.add_argument("--quiet", action="store_true")
        if name == "summarize":
            p.add_argument("--only", nargs="*")
            p.add_argument("--redo", action="store_true")
        if name == "report":
            p.add_argument("--show", type=int, default=40)
    sub.add_parser("collect")
    e = sub.add_parser("export")
    e.add_argument("--name", required=True)
    e.add_argument("--out", help="default: exports/cards_<name>.jsonl")
    args = ap.parse_args(argv)
    return {"diff": cmd_diff, "estimate": cmd_estimate, "summarize": cmd_summarize, "plan": cmd_plan,
            "submit": cmd_submit, "collect": cmd_collect, "report": cmd_report, "export": cmd_export}[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
