"""Match last year's risks to this year's and label each one new / removed / unchanged / reworded.

Similarity is difflib.SequenceMatcher on lower-cased word lists (autojunk off: with it on, lists over 200
words have their common words junked, which skews ratios right at the 0.90 line).

  score = 0.6 * heading_similarity + 0.4 * body_similarity
  score = 0 when heading_similarity < 0.3 and body_similarity < 0.6
  a pair matches when score >= 0.45; matching is one-to-one, greedy by descending score.

matched, body >= 0.90  -> unchanged
matched, body <  0.90  -> reworded, with new_sentences (this year's sentences whose best match anywhere in
                          last year's Item 1A is under 0.8) and dropped_sentences (the reverse)
unmatched this year    -> new
unmatched last year    -> removed

Every matched risk (unchanged or reworded) also carries changed_figures: pairs {old, new} where this year's
sentence is last year's sentence (best match in the matched old risk >= 0.8) with different figures. Such a
sentence is in neither new_sentences nor dropped_sentences, and without this list a rewritten number in an
otherwise identical risk (e.g. "53% of our revenue" -> "31%") would never be reported. Figures are
percentages, dollar amounts, decimals and thousands-separated numbers; bare integers such as years are not,
so a date roll-forward is not a figure change. Labels and counts() are unaffected.

Sentences repeated 3+ times within one filing are boilerplate and dropped before any comparison.
"""
from __future__ import annotations

import bisect
import re
from collections import Counter
from difflib import SequenceMatcher

HEADING_WEIGHT = 0.6
BODY_WEIGHT = 0.4
MATCH_THRESHOLD = 0.45
ZERO_HEADING_BELOW = 0.3
ZERO_BODY_BELOW = 0.6
UNCHANGED_BODY = 0.90
NEW_SENTENCE_BELOW = 0.8
BOILERPLATE_REPEATS = 3
LABELS = ("new", "removed", "unchanged", "reworded")
DIFF_VERSION = 2  # 2: changed_figures on matched risks. Records written by an older version are recomputed.

RE_FIGURE = re.compile(
    r"\$\s?\d+(?:,\d{3})*(?:\.\d+)?"      # $5, $2,261, $7.91 (a trailing comma is punctuation)
    r"|\d+(?:\.\d+)?\s?(?:%|percent\b)"    # 31%, 87.4 %, 31 percent
    r"|\d+\.\d+"                           # 60.1 (billion)
    r"|\d{1,3}(?:,\d{3})+",                 # 31,000
    re.IGNORECASE)

RE_WORD = re.compile(r"\w+")
RE_NORM = re.compile(r"[^\w]+")


def words(text: str) -> list[str]:
    return RE_WORD.findall(text.lower())


def norm_sentence(s: str) -> str:
    return RE_NORM.sub(" ", s.lower()).strip()


def similarity(a: list[str], b: list[str]) -> float:
    if not a and not b:
        return 1.0
    if not a or not b:
        return 0.0
    return SequenceMatcher(None, a, b, autojunk=False).ratio()


def pair_score(h: float, b: float) -> float:
    if h < ZERO_HEADING_BELOW and b < ZERO_BODY_BELOW:
        return 0.0
    return HEADING_WEIGHT * h + BODY_WEIGHT * b


# ------------------------------------------------------------------ boilerplate

def drop_boilerplate(risks: list[dict]) -> tuple[list[dict], list[str]]:
    """Remove sentences that occur 3+ times in the filing. Returns (cleaned risks, boilerplate sentences)."""
    counts = Counter(norm_sentence(s) for r in risks for s in r.get("sentences", []))
    boiler = {k for k, n in counts.items() if n >= BOILERPLATE_REPEATS and k}
    cleaned = []
    for r in risks:
        sents = [s for s in r.get("sentences", []) if norm_sentence(s) not in boiler]
        cleaned.append({**r, "sentences": sents})
    return cleaned, sorted(boiler)


# ------------------------------------------------------------------ sentence index

class SentenceIndex:
    """Answers "does any sentence in the pool match this one at >= t?", skipping pairs by cheap upper bounds."""

    def __init__(self, sentences: list[str]):
        self.exact = {norm_sentence(s) for s in sentences}
        items = sorted(((len(w), w) for w in (words(s) for s in sentences) if w), key=lambda x: x[0])
        self.lengths = [n for n, _ in items]
        self.words = [w for _, w in items]
        self.counters = [Counter(w) for w in self.words]

    def reaches(self, sentence: str, threshold: float = NEW_SENTENCE_BELOW) -> bool:
        """True when some sentence in the pool has ratio >= threshold with this one."""
        if norm_sentence(sentence) in self.exact:
            return True
        w = words(sentence)
        if not w:
            return True
        n = len(w)
        # ratio <= 2*min(n, m)/(n+m), so only lengths m in [n*t/(2-t), n*(2-t)/t] can reach t
        lo = bisect.bisect_left(self.lengths, n * threshold / (2 - threshold))
        hi = bisect.bisect_right(self.lengths, n * (2 - threshold) / threshold)
        cw = Counter(w)
        sm = SequenceMatcher(None, autojunk=False)
        sm.set_seq2(w)
        for k in range(lo, hi):
            if 2.0 * sum((cw & self.counters[k]).values()) / (n + self.lengths[k]) < threshold:
                continue  # quick_ratio() upper bound already below the threshold
            sm.set_seq1(self.words[k])
            if sm.ratio() >= threshold:
                return True
        return False


def figures(sentence: str) -> list[str]:
    """The figures in a sentence, normalised ("31 percent" == "31%"), in order."""
    return [m.group(0).replace(" ", "").lower().replace("percent", "%") for m in RE_FIGURE.finditer(sentence)]


def changed_figures(new_sentences: list[str], old_sentences: list[str],
                    threshold: float = NEW_SENTENCE_BELOW) -> list[dict]:
    """Pairs {old, new}: this year's sentences whose closest sentence in the matched old risk scores
    >= threshold and has different figures."""
    exact = {norm_sentence(o) for o in old_sentences}
    pool = [(o, w, Counter(w)) for o, w in ((o, words(o)) for o in old_sentences) if w]
    out = []
    sm = SequenceMatcher(None, autojunk=False)
    for s in new_sentences:
        if norm_sentence(s) in exact:
            continue
        w = words(s)
        if not w:
            continue
        cw = Counter(w)
        sm.set_seq2(w)
        best, best_o = 0.0, None
        for o, ow, oc in pool:
            upper = 2.0 * sum((cw & oc).values()) / (len(w) + len(ow))
            if upper < threshold or upper <= best:
                continue
            sm.set_seq1(ow)
            r = sm.ratio()
            if r > best:
                best, best_o = r, o
        if best_o is not None and best >= threshold and figures(best_o) != figures(s):
            out.append({"old": best_o, "new": s})
    return out


def changed_sentences(sentences: list[str], primary: list[str], pool: "SentenceIndex") -> list[str]:
    """Sentences whose best match in the other filing is under NEW_SENTENCE_BELOW.

    The matched risk's own sentences are tried first (cheap, usually decisive); the whole filing second,
    so a sentence that only moved between risks is not reported as new.
    """
    local = SentenceIndex(primary)
    out = []
    for s in sentences:
        if local.reaches(s) or pool.reaches(s):
            continue
        out.append(s)
    return out


# ------------------------------------------------------------------ matching

def _body_words(r: dict) -> list[str]:
    return words(" ".join(r.get("sentences", [])))


def match_risks(old: list[dict], new: list[dict]) -> list[tuple[int, int, float, float, float]]:
    """One-to-one matches (old_idx, new_idx, score, heading_sim, body_sim), greedy by descending score."""
    oh = [words(r["heading"]) for r in old]
    nh = [words(r["heading"]) for r in new]
    ob = [_body_words(r) for r in old]
    nb = [_body_words(r) for r in new]
    ob_counts = [Counter(b) for b in ob]
    candidates = []
    for j in range(len(new)):
        hsm = SequenceMatcher(None, autojunk=False)
        hsm.set_seq2(nh[j])
        bsm = SequenceMatcher(None, autojunk=False)
        bsm.set_seq2(nb[j])
        nbc = Counter(nb[j])
        for i in range(len(old)):
            if not oh[i] and not nh[j]:
                h = 1.0
            elif not oh[i] or not nh[j]:
                h = 0.0
            else:
                hsm.set_seq1(oh[i])
                h = hsm.ratio()
            # Upper bound on body similarity (quick_ratio) before paying for ratio().
            if not ob[i] and not nb[j]:
                b_upper = 1.0
            elif not ob[i] or not nb[j]:
                b_upper = 0.0
            else:
                b_upper = 2.0 * sum((nbc & ob_counts[i]).values()) / (len(ob[i]) + len(nb[j]))
            if h < ZERO_HEADING_BELOW and b_upper < ZERO_BODY_BELOW:
                continue  # score is 0
            if HEADING_WEIGHT * h + BODY_WEIGHT * b_upper < MATCH_THRESHOLD:
                continue  # cannot reach the threshold
            if not ob[i] or not nb[j]:
                b = b_upper
            else:
                bsm.set_seq1(ob[i])
                b = bsm.ratio()
            score = pair_score(h, b)
            if score >= MATCH_THRESHOLD:
                candidates.append((score, h, b, i, j))
    candidates.sort(key=lambda c: (-c[0], -c[1], c[3], c[4]))
    used_old: set[int] = set()
    used_new: set[int] = set()
    matches = []
    for score, h, b, i, j in candidates:
        if i in used_old or j in used_new:
            continue
        used_old.add(i)
        used_new.add(j)
        matches.append((i, j, score, h, b))
    return matches


def diff_risks(old_risks: list[dict], new_risks: list[dict]) -> dict:
    """Return {"risks": [...labelled entries in this year's order, removed ones last...], "counts": {...}}."""
    old, old_boiler = drop_boilerplate(old_risks)
    new, new_boiler = drop_boilerplate(new_risks)
    matches = match_risks(old, new)
    by_new = {j: (i, score, h, b) for i, j, score, h, b in matches}
    matched_old = {i for i, *_ in matches}
    old_pool = SentenceIndex([s for r in old for s in r["sentences"]])
    new_pool = SentenceIndex([s for r in new for s in r["sentences"]])

    entries = []
    for j, r in enumerate(new):
        base = {"heading": r["heading"], "category": r.get("category")}
        if j not in by_new:
            entries.append({"label": "new", **base, "sentences": r["sentences"]})
            continue
        i, score, h, b = by_new[j]
        o = old[i]
        e = {**base, "old_heading": o["heading"], "score": round(score, 4),
             "heading_similarity": round(h, 4), "body_similarity": round(b, 4)}
        figs = changed_figures(r["sentences"], o["sentences"])
        if b >= UNCHANGED_BODY:
            entries.append({"label": "unchanged", **e, "changed_figures": figs})
        else:
            entries.append({
                "label": "reworded", **e,
                "new_sentences": changed_sentences(r["sentences"], o["sentences"], old_pool),
                "dropped_sentences": changed_sentences(o["sentences"], r["sentences"], new_pool),
                "changed_figures": figs,
            })
    for i, o in enumerate(old):
        if i not in matched_old:
            entries.append({"label": "removed", "heading": o["heading"], "category": o.get("category"),
                            "sentences": o["sentences"]})
    return {
        "diff_version": DIFF_VERSION,
        "risks": entries,
        "counts": counts(entries),
        "risks_with_changed_figures": sum(1 for e in entries if e.get("changed_figures")),
        "boilerplate_sentences_dropped": {"old": len(old_boiler), "new": len(new_boiler)},
    }


def counts(entries: list[dict]) -> dict:
    c = Counter(e["label"] for e in entries)
    return {label: c.get(label, 0) for label in LABELS}
