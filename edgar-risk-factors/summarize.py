"""Turn a risk-factor diff into a short card for players, with Claude (claude-opus-5-5).

- Only entries that are not "unchanged" are sent; the JSON payload is capped at 60,000 characters.
- Structured output (output_config.format, json_schema) + effort "medium", max_tokens 4000.
- Single calls: beta endpoint with server-side refusal fallbacks (betas server-side-fallback-2026-07-01,
  fallbacks "default"). Batch requests carry no fallbacks (the Batches API rejects the parameter).
- stop_reason is checked before content: "refusal" and "max_tokens" never parse as a card.
- Every call or batch goes through budget.Budget: check (or reserve) before, record after.

Auth: the SDK's own resolution (ANTHROPIC_API_KEY, or an `ant auth login` profile). If neither is set and
env CLAUDE_KEY_FILE names a dotenv file, ANTHROPIC_API_KEY or CLAUDE_API_KEY is read from it. The key is
never printed or written anywhere.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import time
import uuid
from pathlib import Path

import anthropic

import budget as budget_mod

HERE = Path(__file__).resolve().parent
MODEL = "claude-opus-5-5"
MAX_TOKENS = 4000
EFFORT = "medium"
PAYLOAD_CAP_CHARS = 60_000
ITEM_CAP_CHARS = 6_000
MAX_CHANGES = 5
FALLBACK_BETA = "server-side-fallback-2026-07-01"
BATCH_CHUNK = 2_000  # requests per batch; 2,000 x ~65 KB stays well under the 256 MB batch limit
KINDS = ["new", "removed", "sharpened", "softened", "reorganized"]

SYSTEM_PROMPT = """You explain changes in a company's annual-report risk factors (10-K Item 1A) to players of a stock fantasy game. The players are curious and smart but not finance experts.

You receive a JSON comparison of this year's and last year's risk factors for one company. Each entry is labelled:
- "new": a risk heading that has no counterpart last year (its full text is given);
- "removed": last year's risk with no counterpart this year;
- "reworded": a risk present in both years, with "new_sentences" (text added this year) and "dropped_sentences" (text from last year that is gone);
- "unchanged": a risk whose wording is essentially the same as last year, included only because figures in it changed.
Reworded and unchanged entries may carry "changed_figures": pairs of last year's sentence ("old") and this year's version of it ("new") in which a percentage or amount changed. Treat a changed figure as "sharpened" or "softened" by whether it shows more or less of the exposure the risk describes; skip routine updates that change nothing of substance.

Rules:
- Use only the text you are given. Do not add facts, news, numbers or context from anywhere else.
- No stock-price predictions, no investment advice, no buy/sell/hold language, no opinions on whether the stock is attractive.
- Separate real new exposure from rewording. Real new exposure is a risk, dependency, event, number or obligation the company did not disclose before, or a disclosed risk that became more specific or more serious. Moving, merging, splitting or re-phrasing text without new substance is rewording.
- Report at most 5 changes, the most material first. Skip trivial edits.
- kind: "new" = a risk that was not there before; "removed" = a risk that was dropped; "sharpened" = an existing risk made more specific or more serious (new figures, named events, stronger wording); "softened" = an existing risk toned down, narrowed or hedged; "reorganized" = moved, merged, split or reworded without new substance.
- theme: 1 to 4 words naming the topic (for example "AI regulation", "China revenue").
- plain_english: one or two short sentences a player can understand, saying what changed and why it matters to the business.
- evidence: an exact quote of under 25 words copied from the given text, supporting the change.
- materiality: 1 = minor, 2 = notable, 3 = significant for understanding the company.
- headline: under 20 words, the single most important change, or say plainly that the changes are mostly wording.
- boilerplate_only: true when nothing beyond rewording, reordering or legal boilerplate changed."""

CARD_SCHEMA = {
    "type": "object",
    "properties": {
        "headline": {"type": "string"},
        "changes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "kind": {"type": "string", "enum": KINDS},
                    "theme": {"type": "string"},
                    "plain_english": {"type": "string"},
                    "evidence": {"type": "string"},
                    "materiality": {"type": "integer", "enum": [1, 2, 3]},
                },
                "required": ["kind", "theme", "plain_english", "evidence", "materiality"],
                "additionalProperties": False,
            },
        },
        "boilerplate_only": {"type": "boolean"},
    },
    "required": ["headline", "changes", "boilerplate_only"],
    "additionalProperties": False,
}


# ------------------------------------------------------------------ client

def _key_from_file(path: str) -> str | None:
    p = Path(path)
    if not p.exists():
        return None
    values = {}
    for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
        m = re.match(r"\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$", line)
        if m:
            values[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return values.get("ANTHROPIC_API_KEY") or values.get("CLAUDE_API_KEY") or None


def make_client() -> anthropic.Anthropic:
    if os.environ.get("ANTHROPIC_API_KEY"):
        return anthropic.Anthropic()
    key_file = os.environ.get("CLAUDE_KEY_FILE")
    if key_file:
        key = _key_from_file(key_file)
        if not key:
            raise RuntimeError("CLAUDE_KEY_FILE is set but holds no ANTHROPIC_API_KEY / CLAUDE_API_KEY line")
        return anthropic.Anthropic(api_key=key)
    return anthropic.Anthropic()  # `ant auth login` profile, if any


# ------------------------------------------------------------------ payload

def changed_entries(diff: dict) -> list[dict]:
    """Entries worth sending: everything but unchanged risks, plus unchanged risks whose figures changed."""
    return [e for e in diff.get("risks", []) if e["label"] != "unchanged" or e.get("changed_figures")]


def _entry_payload(e: dict) -> dict:
    if e["label"] in ("new", "removed"):
        out = {"label": e["label"], "heading": e["heading"], "text": e.get("sentences", [])}
    else:
        out = {"label": e["label"], "heading": e["heading"]}
        if e.get("old_heading") and e["old_heading"] != e["heading"]:
            out["last_year_heading"] = e["old_heading"]
        if e["label"] == "reworded":
            out["body_similarity"] = e.get("body_similarity")
            out["new_sentences"] = e.get("new_sentences", [])
            out["dropped_sentences"] = e.get("dropped_sentences", [])
        # Only when non-empty: a payload without figure changes stays byte-identical to the version-1 one.
        if e.get("changed_figures"):
            out["changed_figures"] = e["changed_figures"]
    if e.get("category"):
        out["category"] = e["category"]
    # Keep one entry from crowding out the rest: trim its sentence lists from the end.
    for key in ("text", "new_sentences", "dropped_sentences", "changed_figures"):
        while key in out and len(json.dumps(out, ensure_ascii=False)) > ITEM_CAP_CHARS and len(out[key]) > 1:
            out[key] = out[key][:-1]
            out[f"{key}_truncated"] = True
    return out


def _priority(e: dict) -> tuple:
    order = {"new": 0, "reworded": 1, "removed": 2, "unchanged": 3}[e["label"]]
    weight = len(e.get("new_sentences", [])) + len(e.get("dropped_sentences", [])) if e["label"] == "reworded" else 0
    return (order, -weight)


def build_payload(diff: dict) -> tuple[str, dict]:
    """JSON text sent to the model (<= 60,000 chars) and stats on what was left out."""
    entries = sorted(changed_entries(diff), key=_priority)
    head = {
        "company": diff.get("company"), "ticker": diff.get("ticker"),
        "this_year": diff.get("new", {}).get("fy"), "last_year": diff.get("old", {}).get("fy"),
        "counts": diff.get("counts"),
    }
    included = []
    omitted = 0
    for e in entries:
        item = _entry_payload(e)
        trial = json.dumps({**head, "changes": included + [item]}, ensure_ascii=False)
        if len(trial) > PAYLOAD_CAP_CHARS - 200:
            omitted += 1
            continue
        included.append(item)
    doc = {**head, "changes": included}
    if omitted:
        doc["omitted_changes"] = omitted
    text = json.dumps(doc, ensure_ascii=False)
    assert len(text) <= PAYLOAD_CAP_CHARS
    return text, {"entries": len(entries), "included": len(included), "omitted": omitted, "chars": len(text)}


def request_params(diff: dict) -> tuple[dict, dict]:
    payload, stats = build_payload(diff)
    user = (f"Company: {diff.get('company')} ({diff.get('ticker')}). This year's 10-K: fiscal year "
            f"{diff.get('new', {}).get('fy')} (period ending {diff.get('new', {}).get('period')}); last year's: "
            f"fiscal year {diff.get('old', {}).get('fy')}.\n\nRisk factor comparison (JSON):\n{payload}")
    params = {
        "model": MODEL,
        "max_tokens": MAX_TOKENS,
        "system": SYSTEM_PROMPT,
        "messages": [{"role": "user", "content": user}],
        "output_config": {"effort": EFFORT, "format": {"type": "json_schema", "schema": CARD_SCHEMA}},
    }
    stats["prompt_chars"] = len(SYSTEM_PROMPT) + len(user)
    return params, stats


def payload_sha(diff: dict) -> str:
    """Fingerprint of the company data sent (the user message), so a card can be kept when a re-run of the
    diff produces exactly the same request text."""
    params, _ = request_params(diff)
    return hashlib.sha256(params["messages"][0]["content"].encode("utf-8")).hexdigest()


def carry_card(old: dict | None, new: dict) -> bool:
    """Copy an ok card from the old record to the new one when it was made from identical company data."""
    card = (old or {}).get("card") or {}
    if card.get("status") != "ok" or not card.get("payload_sha"):
        return False
    if not needs_summary(new) or payload_sha(new) != card["payload_sha"]:
        return False
    new["card"] = card
    return True


def needs_summary(diff: dict) -> bool:
    return diff.get("status") == "ok" and bool(changed_entries(diff))


def estimate_for(diff: dict, batch: bool) -> float:
    _, stats = request_params(diff)
    return budget_mod.estimate(stats["prompt_chars"], MAX_TOKENS, batch=batch)


# ------------------------------------------------------------------ response -> card

def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def parse_card(message, payload_text: str = "") -> dict:
    """Check stop_reason first; only a finished turn is parsed."""
    stop = getattr(message, "stop_reason", None)
    out: dict = {"model": getattr(message, "model", None), "stop_reason": stop}
    usage = getattr(message, "usage", None)
    iterations = getattr(usage, "iterations", None) or []
    out["fallback_used"] = any(getattr(it, "type", "") == "fallback_message" for it in iterations)
    if stop == "refusal":
        details = getattr(message, "stop_details", None)
        out.update(status="refused", category=getattr(details, "category", None))
        return out
    if stop == "max_tokens":
        out["status"] = "truncated"
        return out
    text = next((b.text for b in message.content if getattr(b, "type", "") == "text"), None)
    if text is None:
        out["status"] = "no_text"
        return out
    try:
        card = json.loads(text)
    except json.JSONDecodeError as e:
        out.update(status="bad_json", error=str(e))
        return out
    problems = []
    changes = card.get("changes", [])
    if len(changes) > MAX_CHANGES:
        problems.append(f"{len(changes)} changes; kept the first {MAX_CHANGES}")
        changes = changes[:MAX_CHANGES]
    if len(card.get("headline", "").split()) >= 20:
        problems.append("headline has 20+ words")
    hay = _norm(payload_text)
    for c in changes:
        if len(c.get("evidence", "").split()) >= 25:
            problems.append(f"evidence has 25+ words ({c.get('theme')})")
        if hay:
            c["evidence_verbatim"] = _norm(c.get("evidence", "")) in hay
    card["changes"] = changes
    out.update(status="ok", card=card, problems=problems)
    return out


# ------------------------------------------------------------------ single calls

def summarize_one(diff: dict, client, budget: budget_mod.Budget) -> dict:
    if not needs_summary(diff):
        return {"status": "skipped", "reason": "nothing but unchanged risks" if diff.get("status") == "ok"
                else f"diff status {diff.get('status')}"}
    params, stats = request_params(diff)
    est = budget_mod.estimate(stats["prompt_chars"], MAX_TOKENS, batch=False)
    budget.check(est)  # raises BudgetExceeded before any request is sent
    t0 = time.time()
    try:
        message = client.beta.messages.create(**params, betas=[FALLBACK_BETA], fallbacks="default")
    except anthropic.APIStatusError as e:
        return {"status": "api_error", "error": f"{e.status_code}: {e.message}", "estimate_usd": est}
    except anthropic.APIConnectionError as e:
        return {"status": "api_error", "error": f"connection: {e}", "estimate_usd": est}
    cost = budget.record(message.usage, batch=False, label=diff.get("ticker"))
    result = parse_card(message, params["messages"][0]["content"])
    result.update(cost_usd=round(cost, 6), estimate_usd=round(est, 6), payload=stats,
                  seconds=round(time.time() - t0, 1), mode="single",
                  payload_sha=hashlib.sha256(params["messages"][0]["content"].encode("utf-8")).hexdigest())
    return result


# ------------------------------------------------------------------ batches

def _write_json(path: Path, obj: dict) -> None:
    tmp = path.with_name(path.name + f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(obj, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


def custom_id_for(diff: dict) -> str:
    raw = f"{diff.get('ticker')}_{diff.get('new', {}).get('fy')}_{diff.get('old', {}).get('fy')}_{diff.get('cik')}"
    return re.sub(r"[^A-Za-z0-9_-]", "-", raw)[:64]


def submit_batches(diffs_with_paths: list[tuple[dict, Path]], client, budget: budget_mod.Budget,
                   state_dir: Path) -> list[Path]:
    """Submit in chunks. Each chunk's estimate is reserved before the batch is created and kept until
    collect_batch() has recorded every result. Returns the state files written."""
    from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
    from anthropic.types.messages.batch_create_params import Request

    state_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for start in range(0, len(diffs_with_paths), BATCH_CHUNK):
        chunk = diffs_with_paths[start:start + BATCH_CHUNK]
        requests, items, total_est = [], {}, 0.0
        for diff, path in chunk:
            params, stats = request_params(diff)
            cid = custom_id_for(diff)
            if cid in items:
                continue
            total_est += budget_mod.estimate(stats["prompt_chars"], MAX_TOKENS, batch=True)
            requests.append(Request(custom_id=cid, params=MessageCreateParamsNonStreaming(**params)))
            items[cid] = {"path": str(path),
                          "payload_sha": hashlib.sha256(params["messages"][0]["content"].encode("utf-8")).hexdigest()}
        temp_key = f"pending-{uuid.uuid4().hex[:12]}"
        budget.reserve(temp_key, total_est)  # raises BudgetExceeded; nothing is submitted then
        try:
            batch = client.messages.batches.create(requests=requests)
        except Exception:
            budget.settle(temp_key)
            raise
        budget.rename_reservation(temp_key, batch.id)
        state = {"batch_id": batch.id, "submitted": time.strftime("%Y-%m-%dT%H:%M:%S"),
                 "estimate_usd": round(total_est, 6), "n_requests": len(requests),
                 "items": items,
                 "recorded": {}, "done": False}
        sp = state_dir / f"{batch.id}.json"
        sp.write_text(json.dumps(state, indent=2), encoding="utf-8")
        written.append(sp)
    return written


def collect_batch(state_path: Path, client, budget: budget_mod.Budget) -> dict:
    """If the batch has ended, record each result once (persisting after each) and write cards."""
    state = json.loads(state_path.read_text(encoding="utf-8"))
    if state.get("done"):
        return {"batch_id": state["batch_id"], "status": "already collected"}
    batch = client.messages.batches.retrieve(state["batch_id"])
    if batch.processing_status != "ended":
        return {"batch_id": batch.id, "status": batch.processing_status,
                "counts": batch.request_counts.model_dump() if hasattr(batch.request_counts, "model_dump") else None}
    tally: dict[str, int] = {}
    for res in client.messages.batches.results(state["batch_id"]):
        cid = res.custom_id
        if cid in state["recorded"] or cid not in state["items"]:
            continue
        path = Path(state["items"][cid]["path"])
        diff = json.loads(path.read_text(encoding="utf-8"))
        rtype = res.result.type
        if rtype == "succeeded":
            msg = res.result.message
            cost = budget.record(msg.usage, batch=True, label=cid)
            params, _ = request_params(diff)
            card = parse_card(msg, params["messages"][0]["content"])
            card.update(cost_usd=round(cost, 6), mode="batch", batch_id=state["batch_id"],
                        payload_sha=state["items"][cid].get("payload_sha") or payload_sha(diff))
        else:
            card = {"status": f"batch_{rtype}", "mode": "batch", "batch_id": state["batch_id"]}
            if rtype == "errored":
                err = getattr(getattr(res.result, "error", None), "error", None)
                card["error"] = f"{getattr(err, 'type', '')}: {getattr(err, 'message', '')}"
        # Mark recorded before writing the card: a crash here may lose one card but never counts a cost twice.
        state["recorded"][cid] = card["status"]
        state_path.write_text(json.dumps(state, indent=2), encoding="utf-8")
        tally[card["status"]] = tally.get(card["status"], 0) + 1
        diff["card"] = card
        _write_json(path, diff)
    state["done"] = True
    state_path.write_text(json.dumps(state, indent=2), encoding="utf-8")
    budget.settle(state["batch_id"])
    return {"batch_id": state["batch_id"], "status": "collected", "tally": tally}
