"""Hard spend cap for Claude calls, persisted in data/spend.json so it survives restarts.

Pricing (claude-opus-5-5): $4 per million input tokens, $20 per million output tokens; Message Batches
API requests cost half. Estimates are deliberately pessimistic on output (the full max_tokens).

  estimate(prompt_chars, max_tokens) = ((prompt_chars / 3.5 + 1500) * $4 + max_tokens * $20) / 1e6  (x0.5 batch)
  check(est)  -> raises BudgetExceeded if spent + reserved + est > cap
  record(usage, batch) -> adds the actual cost from a response's usage
  reserve(key, est) / settle(key) -> hold an in-flight batch's estimate until its results are recorded,
                                     so a restart cannot submit a second batch against the same money
  plan(items, est_fn) -> takes items in order until the next would pass the cap: (send, left_out)

Cap: env BUDGET_USD, default 140. File: env SPEND_FILE, default data/spend.json.
"""
from __future__ import annotations

import json
import os
import threading
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_CAP_USD = 140.0
MODEL = "claude-opus-5-5"

# $ per million tokens (input, output). A refusal fallback attempt bills at the fallback model's rate.
PRICES = {
    "claude-opus-5-5": (4.0, 20.0),
    "claude-opus-5": (5.0, 25.0),
    "claude-opus-4-8": (5.0, 25.0),
}
UNKNOWN_MODEL_PRICE = (10.0, 50.0)  # pessimistic, so an unexpected model can only over-count
CACHE_WRITE_FACTOR = 1.25
CACHE_READ_FACTOR = 0.1
BATCH_FACTOR = 0.5
CHARS_PER_TOKEN = 3.5
INPUT_OVERHEAD_TOKENS = 1500


class BudgetExceeded(Exception):
    pass


def estimate(prompt_chars: int, max_tokens: int, batch: bool = False) -> float:
    pin, pout = PRICES[MODEL]
    cost = ((prompt_chars / CHARS_PER_TOKEN + INPUT_OVERHEAD_TOKENS) * pin + max_tokens * pout) / 1e6
    return cost * (BATCH_FACTOR if batch else 1.0)


def _get(obj, name: str, default=None):
    if obj is None:
        return default
    if isinstance(obj, dict):
        return obj.get(name, default)
    return getattr(obj, name, default)


def _tokens_cost(u, model: str | None) -> float:
    pin, pout = PRICES.get(model or MODEL, UNKNOWN_MODEL_PRICE)
    inp = (_get(u, "input_tokens") or 0)
    inp += (_get(u, "cache_creation_input_tokens") or 0) * CACHE_WRITE_FACTOR
    inp += (_get(u, "cache_read_input_tokens") or 0) * CACHE_READ_FACTOR
    out = _get(u, "output_tokens") or 0
    return (inp * pin + out * pout) / 1e6


def usage_cost(usage, batch: bool = False, model: str | None = None) -> float:
    """Actual cost of a response. With refusal fallbacks, usage.iterations lists every attempt (top-level
    usage covers only the attempt that produced the message), so the attempts are summed when present."""
    iterations = _get(usage, "iterations") or []
    if iterations:
        cost = sum(_tokens_cost(it, _get(it, "model") or model) for it in iterations)
    else:
        cost = _tokens_cost(usage, model)
    return cost * (BATCH_FACTOR if batch else 1.0)


def usage_tokens(usage) -> tuple[int, int]:
    iterations = _get(usage, "iterations") or []
    src = iterations or [usage]
    return (sum(_get(u, "input_tokens") or 0 for u in src), sum(_get(u, "output_tokens") or 0 for u in src))


class Budget:
    def __init__(self, path: str | os.PathLike | None = None, cap: float | None = None):
        self.path = Path(path or os.environ.get("SPEND_FILE") or HERE / "data" / "spend.json")
        self.cap = float(cap if cap is not None else os.environ.get("BUDGET_USD", DEFAULT_CAP_USD))
        self._lock = threading.Lock()

    # -- persistence
    def _load(self) -> dict:
        if self.path.exists():
            data = json.loads(self.path.read_text(encoding="utf-8"))
        else:
            data = {}
        data.setdefault("spent_usd", 0.0)
        data.setdefault("reserved", {})
        data.setdefault("calls", 0)
        data.setdefault("input_tokens", 0)
        data.setdefault("output_tokens", 0)
        data.setdefault("log", [])
        return data

    def _save(self, data: dict) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        data["cap_usd"] = self.cap
        data["updated"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    # -- reads
    @property
    def spent(self) -> float:
        return float(self._load()["spent_usd"])

    @property
    def reserved(self) -> float:
        return float(sum(self._load()["reserved"].values()))

    @property
    def remaining(self) -> float:
        d = self._load()
        return self.cap - float(d["spent_usd"]) - float(sum(d["reserved"].values()))

    # -- the cap
    def check(self, est: float) -> None:
        d = self._load()
        committed = float(d["spent_usd"]) + float(sum(d["reserved"].values()))
        if committed + est > self.cap + 1e-9:
            raise BudgetExceeded(
                f"spent ${d['spent_usd']:.4f} + reserved ${committed - d['spent_usd']:.4f} + estimate ${est:.4f} "
                f"> cap ${self.cap:.2f}")

    def record(self, usage, batch: bool = False, label: str | None = None, model: str | None = None) -> float:
        cost = usage_cost(usage, batch=batch, model=model)
        tin, tout = usage_tokens(usage)
        with self._lock:
            d = self._load()
            d["spent_usd"] = round(float(d["spent_usd"]) + cost, 8)
            d["calls"] += 1
            d["input_tokens"] += tin
            d["output_tokens"] += tout
            d["log"].append({"t": time.strftime("%Y-%m-%dT%H:%M:%S"), "label": label, "batch": batch,
                             "input_tokens": tin, "output_tokens": tout, "cost_usd": round(cost, 6)})
            self._save(d)
        return cost

    def reserve(self, key: str, est: float) -> None:
        with self._lock:
            self.check(est)
            d = self._load()
            d["reserved"][key] = round(float(d["reserved"].get(key, 0.0)) + est, 8)
            self._save(d)

    def rename_reservation(self, old: str, new: str) -> None:
        with self._lock:
            d = self._load()
            if old in d["reserved"]:
                d["reserved"][new] = d["reserved"].pop(old)
                self._save(d)

    def settle(self, key: str) -> None:
        with self._lock:
            d = self._load()
            if d["reserved"].pop(key, None) is not None:
                self._save(d)

    def plan(self, items: list, est_fn) -> tuple[list, list]:
        """Take items in order until the next one would pass the cap. Returns (send, left_out)."""
        d = self._load()
        running = float(d["spent_usd"]) + float(sum(d["reserved"].values()))
        send = []
        for k, item in enumerate(items):
            e = est_fn(item)
            if running + e > self.cap + 1e-9:
                return send, list(items[k:])
            send.append(item)
            running += e
        return send, []
