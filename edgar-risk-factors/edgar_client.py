"""SEC EDGAR client: ticker -> CIK, 10-K filing list, filing HTML.

- At most MAX_RPS (8) network requests a second, shared by every thread in the process.
  Cache hits do not count. Run one downloading process at a time.
- Every successful response is cached on disk (gzip) under cache/; non-200 responses never are.
- 429 and 5xx (and network errors) are retried with exponential backoff, honoring Retry-After.
- 403 is not retried: SEC answers 403 to a missing/undeclared User-Agent or to a blocked client.

The User-Agent comes from env SEC_USER_AGENT ("AppName research email"); it is never hard-coded.
"""
from __future__ import annotations

import gzip
import json
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE_DIR = Path(os.environ.get("EDGAR_CACHE_DIR", HERE / "cache"))
MAX_RPS = 8
MAX_ATTEMPTS = 7

TICKERS_URL = "https://www.sec.gov/files/company_tickers.json"
SUBMISSIONS_URL = "https://data.sec.gov/submissions/{name}"
ARCHIVE_URL = "https://www.sec.gov/Archives/edgar/data/{cik}/{acc}/{doc}"


class EdgarError(Exception):
    pass


class EdgarForbidden(EdgarError):
    pass


class EdgarNotFound(EdgarError):
    pass


def _windows_user_env(name: str) -> str:
    """A user-level env var set after this process started (setx / SetEnvironmentVariable)."""
    if os.name != "nt":
        return ""
    try:
        import winreg

        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as k:
            return str(winreg.QueryValueEx(k, name)[0])
    except OSError:
        return ""


@lru_cache(maxsize=1)
def user_agent() -> str:
    ua = (os.environ.get("SEC_USER_AGENT") or _windows_user_env("SEC_USER_AGENT")).strip()
    if not ua or "@" not in ua:
        raise EdgarError('Set env SEC_USER_AGENT to "AppName research you@example.com" (SEC requires a contact email).')
    return ua


class RateLimiter:
    """Spaces request starts at least 1/rps seconds apart, across threads."""

    def __init__(self, rps: float):
        self.interval = 1.0 / rps
        self._lock = threading.Lock()
        self._next = 0.0

    def wait(self) -> None:
        with self._lock:
            now = time.monotonic()
            start = max(now, self._next)
            self._next = start + self.interval
        if start > now:
            time.sleep(start - now)


_limiter = RateLimiter(MAX_RPS)
_stats_lock = threading.Lock()
stats = {"network": 0, "cache_hits": 0, "retries": 0}


def _bump(key: str, n: int = 1) -> None:
    with _stats_lock:
        stats[key] += n


def cache_path(url: str) -> Path:
    p = urllib.parse.urlparse(url)
    rel = p.path.lstrip("/") or "index"
    return CACHE_DIR / p.netloc / (rel + ".gz")


def _decode_body(raw: bytes, encoding: str | None) -> bytes:
    enc = (encoding or "").lower()
    if enc == "gzip":
        return gzip.decompress(raw)
    if enc == "deflate":
        try:
            return zlib.decompress(raw)
        except zlib.error:
            return zlib.decompress(raw, -zlib.MAX_WBITS)
    return raw


def _retry_delay(attempt: int, retry_after: str | None) -> float:
    if retry_after:
        try:
            return min(float(retry_after), 120.0)
        except ValueError:
            pass
    return min(2.0 ** attempt, 60.0)


def fetch(url: str, refresh: bool = False, timeout: float = 60.0) -> bytes:
    """Return the response body for url, from the disk cache when present."""
    path = cache_path(url)
    if not refresh and path.exists():
        _bump("cache_hits")
        return gzip.decompress(path.read_bytes())

    if os.environ.get("EDGAR_OFFLINE"):
        raise EdgarError(f"offline (cache only) and not cached: {url}")
    headers = {"User-Agent": user_agent(), "Accept-Encoding": "gzip, deflate"}
    last_err: Exception | None = None
    for attempt in range(MAX_ATTEMPTS):
        _limiter.wait()
        _bump("network")
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = _decode_body(resp.read(), resp.headers.get("Content-Encoding"))
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix(path.suffix + f".tmp{os.getpid()}.{threading.get_ident()}")
            tmp.write_bytes(gzip.compress(body, compresslevel=6))
            os.replace(tmp, path)
            return body
        except urllib.error.HTTPError as e:
            if e.code == 403:
                raise EdgarForbidden(f"403 from SEC for {url}: check SEC_USER_AGENT; not retrying") from e
            if e.code == 404:
                raise EdgarNotFound(f"404 for {url}") from e
            if e.code == 429 or e.code >= 500:
                last_err = e
                _bump("retries")
                time.sleep(_retry_delay(attempt, e.headers.get("Retry-After") if e.headers else None))
                continue
            raise EdgarError(f"HTTP {e.code} for {url}") from e
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            last_err = e
            _bump("retries")
            time.sleep(_retry_delay(attempt, None))
            continue
    raise EdgarError(f"giving up on {url} after {MAX_ATTEMPTS} attempts: {last_err}")


def fetch_json(url: str, refresh: bool = False):
    return json.loads(fetch(url, refresh=refresh).decode("utf-8"))


# ---------------------------------------------------------------- companies

def normalize_ticker(t: str) -> str:
    return t.strip().upper().replace(".", "-")


def company_list(refresh: bool = False) -> list[dict]:
    """company_tickers.json in file order (SEC lists it roughly by market value), one row per CIK."""
    raw = fetch_json(TICKERS_URL, refresh=refresh)
    rows = [raw[k] for k in sorted(raw, key=lambda k: int(k))]
    seen: set[int] = set()
    out = []
    for i, r in enumerate(rows):
        cik = int(r["cik_str"])
        if cik in seen:
            continue
        seen.add(cik)
        out.append({"rank": len(out), "cik": cik, "ticker": normalize_ticker(r["ticker"]), "title": r["title"]})
    return out


def ticker_map(refresh: bool = False) -> dict[str, dict]:
    raw = fetch_json(TICKERS_URL, refresh=refresh)
    out: dict[str, dict] = {}
    for k in sorted(raw, key=lambda k: int(k)):
        r = raw[k]
        out.setdefault(normalize_ticker(r["ticker"]), {"cik": int(r["cik_str"]), "ticker": normalize_ticker(r["ticker"]), "title": r["title"]})
    return out


def cik_for(ticker: str) -> int:
    m = ticker_map()
    t = normalize_ticker(ticker)
    if t not in m:
        raise EdgarError(f"unknown ticker {ticker}")
    return m[t]["cik"]


# ---------------------------------------------------------------- filings

def _rows(cols: dict) -> list[dict]:
    keys = ["accessionNumber", "form", "primaryDocument", "reportDate", "filingDate"]
    n = len(cols.get("accessionNumber", []))
    return [{k: (cols.get(k) or [""] * n)[i] for k in keys} for i in range(n)]


def submissions(cik: int, refresh: bool = False) -> dict:
    return fetch_json(SUBMISSIONS_URL.format(name=f"CIK{cik:010d}.json"), refresh=refresh)


def list_10k(cik: int, n: int = 2, refresh: bool = False) -> list[dict]:
    """Newest-first 10-K filings (form exactly "10-K"; amendments excluded).

    filings.recent holds at most ~1000 filings, so heavy filers (banks' 424B2 volume) may need
    the older pages in filings.files[]; those are read only until n 10-Ks are found.
    """
    sub = submissions(cik, refresh=refresh)
    found: list[dict] = []

    def take(cols: dict) -> None:
        for r in _rows(cols):
            if r["form"] == "10-K" and r["primaryDocument"]:
                found.append({
                    "accession": r["accessionNumber"],
                    "primaryDocument": r["primaryDocument"],
                    "period": r["reportDate"],
                    "filingDate": r["filingDate"],
                })

    take(sub.get("filings", {}).get("recent", {}))
    for f in sub.get("filings", {}).get("files", []):
        if len(found) >= n:
            break
        take(fetch_json(SUBMISSIONS_URL.format(name=f["name"]), refresh=refresh))
    found.sort(key=lambda r: (r["filingDate"], r["accession"]), reverse=True)
    return found[:n]


def filing_url(cik: int, filing: dict) -> str:
    return ARCHIVE_URL.format(cik=int(cik), acc=filing["accession"].replace("-", ""), doc=filing["primaryDocument"])


def filing_html(cik: int, filing: dict, refresh: bool = False) -> bytes:
    return fetch(filing_url(cik, filing), refresh=refresh)


def fiscal_year(filing: dict) -> str:
    period = filing.get("period") or filing.get("filingDate") or ""
    return period[:4] or "unknown"
