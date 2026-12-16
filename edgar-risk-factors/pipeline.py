"""One company: last two 10-Ks -> extract Item 1A -> diff -> data/{TICKER}_{newFY}_vs_{oldFY}.json."""
from __future__ import annotations

import json
import os
import re
from datetime import date, timedelta
from pathlib import Path

import diff_risks
import edgar_client as ec
import extract_item1a

HERE = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("EDGAR_DATA_DIR", HERE / "data"))
STALE_AFTER_DAYS = 548  # newest 10-K filed more than ~18 months ago: the company has stopped filing them


def output_path(ticker: str, new_fy: str, old_fy: str) -> Path:
    safe = re.sub(r"[^A-Za-z0-9-]", "-", ticker)
    return DATA_DIR / f"{safe}_{new_fy}_vs_{old_fy}.json"


def _fy_pair(new: dict, old: dict) -> tuple[str, str]:
    nf, of = ec.fiscal_year(new), ec.fiscal_year(old)
    if nf == of:  # two 10-Ks for periods ending in the same calendar year (transition period)
        return new.get("period") or nf, old.get("period") or of
    return nf, of


def compare(cik: int, ticker: str, title: str = "", refresh: bool = False, write: bool = True) -> dict:
    """Run the free part of the pipeline for one company and return the record (written to disk if ok)."""
    rec: dict = {"ticker": ticker, "cik": cik, "company": title, "card": None}
    try:
        filings = ec.list_10k(cik, 2, refresh=refresh)
    except ec.EdgarNotFound:
        rec["status"] = "no_submissions"
        return rec
    if len(filings) < 2:
        rec["status"] = "fewer_than_two_10k"
        rec["n_10k"] = len(filings)
        try:
            forms = set(ec.submissions(cik).get("filings", {}).get("recent", {}).get("form", []))
        except ec.EdgarError:
            forms = set()
        if "8-K12B" in forms or "8-K12G3" in forms:
            rec["status"] = "successor_issuer"  # e.g. a new holding company whose 10-Ks sit under the old CIK
        return rec
    new_f, old_f = filings
    if new_f["filingDate"] < (date.today() - timedelta(days=STALE_AFTER_DAYS)).isoformat():
        rec.update(status="stale_10k", newest_10k=new_f["filingDate"])
        return rec

    parts = {}
    for key, f in (("new", new_f), ("old", old_f)):
        info = {"fy": ec.fiscal_year(f), "period": f["period"], "filingDate": f["filingDate"],
                "accession": f["accession"], "url": ec.filing_url(cik, f)}
        try:
            html = ec.filing_html(cik, f, refresh=refresh)
        except ec.EdgarError as e:
            info.update(extract_status="download_error", error=str(e))
            parts[key] = (info, None)
            continue
        ext = extract_item1a.extract(html)
        info.update(extract_status=ext["status"], method=ext.get("method"), n_risks=len(ext["risks"]),
                    section_chars=ext.get("section_chars"), item1a_candidates=len(ext.get("item1a", {}).get("candidates", [])))
        if ext["status"] not in ("ok",):
            info["section_text"] = ext.get("section_text")
            info["error"] = ext.get("error")
        parts[key] = (info, ext)
    rec["new"], new_ext = parts["new"]
    rec["old"], old_ext = parts["old"]
    nf, of = _fy_pair(new_f, old_f)
    rec["new"]["fy"], rec["old"]["fy"] = nf, of

    bad = [k for k in ("new", "old") if rec[k]["extract_status"] != "ok"]
    if bad:
        rec["status"] = "extract_failed"
        rec["failed"] = {k: rec[k]["extract_status"] for k in bad}
        return rec

    d = diff_risks.diff_risks(old_ext["risks"], new_ext["risks"])
    rec.update(status="ok", diff_version=d["diff_version"], counts=d["counts"],
               risks_with_changed_figures=d["risks_with_changed_figures"],
               boilerplate_sentences_dropped=d["boilerplate_sentences_dropped"], risks=d["risks"])
    if write:
        path = output_path(ticker, nf, of)
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            import summarize  # lazy: only needed to keep a card already paid for
            try:
                old = load(path)
            except (OSError, ValueError):
                old = None
            if old and old.get("cik") == cik:
                summarize.carry_card(old, rec)
        save(rec, path)
        rec["_path"] = str(path)
    return rec


def load(path: str | Path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(rec: dict, path: str | Path) -> None:
    """Atomic write (temp file + replace), so a reader never sees half a record."""
    path = Path(path)
    out = {k: v for k, v in rec.items() if k != "_path"}
    tmp = path.with_name(path.name + f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)
