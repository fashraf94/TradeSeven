"""Extract Item 1A (Risk Factors) from 10-K HTML and split it into individual risks.

1. paragraphs(): HTML -> paragraphs with bold/italic flags. Bold/italic come from <b>/<strong>/<i>/<em>,
   inline CSS (font-weight 600-900/bold, font-style italic/oblique, the `font:` shorthand) and simple
   class rules in <style>. Hidden content (ix:header, display:none) is skipped. A paragraph is "bold"
   ("italic") when at least STYLED_SHARE of its letters are.
2. find_item1a(): every paragraph that starts with "Item 1A" is a candidate; its section runs to the next
   paragraph that starts with "Item 1B", "Item 1C" or "Item 2". The candidate with the most text wins
   (the table of contents loses to the real section). Markers must start a paragraph, so a cross-reference
   such as "see Item 1A" inside body text is never a candidate or an end. (Item 1C, Cybersecurity, was added
   to 10-Ks in 2023 and sits between 1B and 2; it is an end marker so a filing without an Item 1B line does
   not fold the cybersecurity section into its risk factors.)
3. split_risks(): a styled (bold or italic), short paragraph is a risk heading; the paragraphs after it are
   its body. A heading followed directly by another heading is a category label, not a risk. Some filers
   (Microsoft, Chevron, Exxon) set each risk's heading in bold at the start of its first body paragraph;
   when a filing has at least as many such run-in heads as standalone headings, they start risks too.
   With fewer than 3 risks, fall back to one risk per substantial paragraph, its first sentence as heading.
"""
from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass, field

import lxml.html
from bs4 import UnicodeDammit
from lxml import etree

STYLED_SHARE = 0.9
MAX_HEADING_WORDS = 90
MIN_SECTION_CHARS = 1500  # below this the section is a stub (not required / incorporated by reference)
FALLBACK_MIN_WORDS = 25
MIN_RISKS = 3

BLOCK_TAGS = {
    "p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "table", "tbody", "thead",
    "tfoot", "blockquote", "section", "article", "body", "center", "pre", "dt", "dd", "dl", "caption", "hr",
    "header", "footer", "main", "nav", "aside", "address", "form", "fieldset", "page", "html",
}
CELL_TAGS = {"td", "th"}
SKIP_TAGS = {"script", "style", "head", "title", "noscript", "ix:header", "xbrli:context", "xml"}
BOLD_TAGS = {"b", "strong", "h1", "h2", "h3", "h4", "h5", "h6"}
ITALIC_TAGS = {"i", "em", "cite", "dfn"}

RE_DISPLAY_NONE = re.compile(r"display\s*:\s*none", re.I)
RE_ITEM_1A = re.compile(r"^\W*(?:part\s+i\W+)?item\W*1\s*\(?a\b", re.I)  # "Item 1A", "ITEM 1(A)"
RE_ITEM_END = re.compile(r"^\W*(?:part\s+i{1,2}\W+)?item\W*(?:1\s*\(?b|1\s*\(?c|2)\b", re.I)

# Fallback for 10-Ks laid out as an annual report with a cross-reference index, where "Item 1A" is only a
# table row ("Item 1A. Risk Factors 24-31") and the section itself is titled "Risk Factors".
RE_RF_TITLE = re.compile(r"^\W*(?:(?:part\s+i\W+)?item\W*1\s*\(?a\)?\W*)?risk\s+factors\W*$", re.I)
RE_RF_RUN_IN = re.compile(r"^RISK FACTORS\s*[.:\u2014\u2013-]\s*(?=\S)")  # "RISK FACTORS. The following ..."
END_TITLES = ("unresolved staff comments", "cybersecurity", "properties", "legal proceedings",
              "mine safety disclosures", "other key information", "selected financial data",
              "information about our executive officers", "executive officers of the registrant",
              "quantitative and qualitative disclosures about market risk",
              "financial statements and supplementary data",
              "management.s discussion and analysis of financial condition and results of operations")
RE_END_TITLE = re.compile(r"^\W*(?:(?:part\s+i{1,2}\W+)?item\W*\d+\s*\(?[a-c]?\)?\W*)?(?:"
                          + "|".join(t.replace(" ", r"\s+") for t in END_TITLES) + r")\W*$", re.I)
RE_END_RUN_IN = re.compile(r"^(?:" + "|".join(t.upper().replace(" ", r"\s+") for t in END_TITLES) + r")\s*[.:]")
RE_ANY_ITEM = re.compile(r"^\W*(?:part\s+[iv]+\W+)?item\W*\d", re.I)
RE_NOT_REQUIRED = re.compile(r"smaller reporting compan|not required|not applicable", re.I)
RE_BY_REFERENCE = re.compile(
    r"incorporated (?:herein )?by reference|refer to|see the (?:information|discussion|section)|is included in|"
    r"appears? (?:under|in)|set forth (?:under|in)|is contained in", re.I)
RE_PAGE_JUNK = re.compile(
    r"^(?:page\s*)?[-–—|\s]*(?:\d{1,4}|[ivxlc]{1,6})[-–—|\s]*$|^table of contents$|^index$|"
    r"^return to (?:the )?(?:table of contents|index|top)$|^back to (?:contents|top)$", re.I)
RE_BULLET = re.compile(r"^[•●◦▪■‣⁃∙·–—*\-]\s*")
RE_WS = re.compile(r"\s+")

# Words that end in a period without ending a sentence.
ABBREVIATIONS = {
    "u.s", "u.k", "u.s.a", "e.u", "inc", "corp", "co", "ltd", "llc", "plc", "l.p", "n.a", "s.a", "no", "nos",
    "e.g", "i.e", "etc", "vs", "v", "mr", "mrs", "ms", "dr", "st", "jr", "sr", "approx", "fig", "sec", "art",
    "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "est", "dept",
    "gov", "govt", "intl", "assn", "bros", "cf", "al", "p.r.c", "u.n", "d.c", "p.m", "a.m",
}
RE_SENT_BOUNDARY = re.compile(r"(?<=[.!?])[\"'”’)\]]*\s+(?=[\"'“‘(\[]?[A-Z0-9])")


@dataclass
class Para:
    text: str
    bold: bool = False
    italic: bool = False
    lead: str = ""  # styled run-in head ("Economic conditions.") when the rest of the paragraph is plain

    @property
    def styled(self) -> bool:
        return self.bold or self.italic

    @property
    def words(self) -> int:
        return len(self.text.split())


@dataclass
class Risk:
    heading: str
    sentences: list[str] = field(default_factory=list)
    category: str | None = None

    def to_dict(self) -> dict:
        return {"heading": self.heading, "category": self.category, "sentences": self.sentences}


# ----------------------------------------------------------------- HTML -> paragraphs

def decode_html(raw: bytes | str) -> str:
    if isinstance(raw, str):
        return raw
    dammit = UnicodeDammit(raw, ["utf-8", "windows-1252", "latin-1"], is_html=True)
    return dammit.unicode_markup or raw.decode("utf-8", errors="replace")


def _parse_css_decls(decls: str) -> tuple[bool | None, bool | None]:
    """(bold, italic) set by a CSS declaration block; None where it says nothing."""
    bold = italic = None
    for decl in decls.split(";"):
        if ":" not in decl:
            continue
        prop, _, val = decl.partition(":")
        prop = prop.strip().lower()
        val = val.strip().lower().replace("!important", "").strip()
        if prop == "font-weight":
            if val in ("bold", "bolder") or (val.isdigit() and int(val) >= 600):
                bold = True
            elif val in ("normal", "lighter") or (val.isdigit() and int(val) < 600):
                bold = False
        elif prop == "font-style":
            if val.startswith(("italic", "oblique")):
                italic = True
            elif val == "normal":
                italic = False
        elif prop == "font":
            toks = val.replace(",", " ").split()
            if "bold" in toks or "bolder" in toks or any(len(t) == 3 and t.isdigit() and int(t) >= 600 for t in toks):
                bold = True
            if "italic" in toks or "oblique" in toks:
                italic = True
    return bold, italic


def _class_rules(doc) -> dict[str, tuple[bool | None, bool | None]]:
    rules: dict[str, tuple[bool | None, bool | None]] = {}
    for st in doc.iter("style"):
        css = re.sub(r"/\*.*?\*/", "", st.text or "", flags=re.S)
        for m in re.finditer(r"([^{}]+)\{([^}]*)\}", css):
            b, i = _parse_css_decls(m.group(2))
            if b is None and i is None:
                continue
            for sel in m.group(1).split(","):
                sm = re.fullmatch(r"\s*[a-zA-Z0-9]*\.([\w-]+)\s*", sel)
                if sm:
                    rules[sm.group(1)] = (b, i)
    return rules


class _Builder:
    def __init__(self) -> None:
        self.paras: list[Para] = []
        self.runs: list[tuple[str, bool, bool]] = []

    def add(self, text: str | None, bold: bool, italic: bool) -> None:
        if text:
            self.runs.append((text, bold, italic))

    def flush(self) -> None:
        if not self.runs:
            return
        runs, self.runs = self.runs, []
        text = RE_WS.sub(" ", "".join(t for t, _, _ in runs).replace("\xa0", " ").replace("​", "")).strip()
        if not text:
            return
        letters = bold = italic = 0
        for t, b, i in runs:
            n = sum(1 for c in t if c.isalpha())
            letters += n
            bold += n if b else 0
            italic += n if i else 0
        if not letters:
            self.paras.append(Para(text))
            return
        para = Para(text, bold / letters >= STYLED_SHARE, italic / letters >= STYLED_SHARE)
        if not para.styled:
            para.lead = _run_in_head(runs)
        self.paras.append(para)


def _run_in_head(runs: list[tuple[str, bool, bool]]) -> str:
    """The paragraph's leading styled text when it reads as a run-in heading: the plain text after it has
    8+ words, and the head ends in . : or a dash, or has 4+ words (a one-word bold term is not a heading)."""
    lead: list[str] = []
    k = 0
    for k, (t, b, i) in enumerate(runs):
        if b or i or not t.strip():
            lead.append(t)
            continue
        if lead and t.strip() in (".", ":", "\u2014", "-", "\u2013"):  # closing punctuation in plain type
            lead.append(t)
            k += 1
        break
    else:
        return ""
    head = RE_WS.sub(" ", "".join(lead).replace("\xa0", " ")).strip()
    rest = " ".join(t for t, _, _ in runs[k:])
    n = len(head.split())
    if not head or not any(c.isalpha() for c in head) or n > MAX_HEADING_WORDS or len(rest.split()) < 8:
        return ""
    if not (head.endswith((".", ":", "\u2014", "-", "\u2013")) or n >= 4):
        return ""
    return head


def _tag(el) -> str:
    t = el.tag
    return t.lower() if isinstance(t, str) else ""


def paragraphs(html: bytes | str) -> list[Para]:
    text = decode_html(html)
    text = re.sub(r"^\s*<\?xml[^>]*\?>", "", text)
    if not text.strip():
        return []
    doc = lxml.html.document_fromstring(text)
    # iterwalk does not visit comments, so their tails would be lost; strip them, keeping the tails.
    etree.strip_elements(doc, etree.Comment, etree.ProcessingInstruction, with_tail=False)
    rules = _class_rules(doc)
    out = _Builder()

    styles: list[tuple[bool, bool, bool]] = [(False, False, False)]  # (bold, italic, skipped)
    walker = etree.iterwalk(doc, events=("start", "end"))
    for event, el in walker:
        tag = _tag(el)
        if event == "start":
            pb, pi, _ = styles[-1]
            st = el.get("style") or ""
            if not tag or tag in SKIP_TAGS or (st and RE_DISPLAY_NONE.search(st)):
                styles.append((pb, pi, True))
                walker.skip_subtree()
                continue
            if tag == "br":
                out.flush()
                styles.append((pb, pi, True))
                continue
            b, i = pb, pi
            if tag in BOLD_TAGS:
                b = True
            if tag in ITALIC_TAGS:
                i = True
            cls = el.get("class")
            if cls and rules:
                for c in cls.split():
                    if c in rules:
                        rb, ri = rules[c]
                        b = b if rb is None else rb
                        i = i if ri is None else ri
            if st:
                sb, si = _parse_css_decls(st)
                b = b if sb is None else sb
                i = i if si is None else si
            if tag in BLOCK_TAGS:
                out.flush()
            out.add(el.text, b, i)
            styles.append((b, i, False))
        else:
            b, i, skipped = styles.pop()
            if not skipped:
                if tag in BLOCK_TAGS:
                    out.flush()
                elif tag in CELL_TAGS:
                    out.add(" ", b, i)
            pb, pi, _ = styles[-1]
            out.add(el.tail, pb, pi)
    out.flush()
    return out.paras


# ----------------------------------------------------------------- Item 1A section

def find_item1a(paras: list[Para]) -> tuple[list[Para], dict]:
    """Return (section paragraphs, info). info["candidates"] lists every Item 1A match and its size."""
    starts = [i for i, p in enumerate(paras) if RE_ITEM_1A.match(p.text)]
    candidates = []
    for s in starts:
        end = len(paras)
        for j in range(s + 1, len(paras)):
            if RE_ITEM_END.match(paras[j].text):
                end = j
                break
        chars = sum(len(p.text) for p in paras[s + 1:end])
        candidates.append({"start": s, "end": end, "chars": chars, "has_end": end < len(paras)})
    info = {"candidates": [{k: c[k] for k in ("start", "chars", "has_end")} for c in candidates]}
    if not candidates:
        return [], info
    best = max(candidates, key=lambda c: c["chars"])
    section = paras[best["start"]:best["end"]]
    # The heading line itself may carry text ("Item 1A. Risk Factors. Our business ..."): keep the tail.
    head = section[0]
    rest = RE_ITEM_1A.sub("", head.text, count=1).strip(" .:-–—()")
    rest = re.sub(r"^risk\s+factors\W*", "", rest, flags=re.I).strip()
    body = ([Para(rest, head.bold, head.italic)] if rest else []) + section[1:]
    info.update(start=best["start"], end=best["end"], chars=best["chars"], has_end=best["has_end"])
    return body, info


def _rf_end(p: Para, start: Para) -> bool:
    if RE_ITEM_END.match(p.text) or RE_END_RUN_IN.match(p.text):
        return True
    if p.words <= 12 and RE_END_TITLE.match(p.text):
        return True
    # A heading in the start heading's own style (bold or italic, all capitals) that is not a risk category:
    # e.g. "RISK FACTORS" ... "MARKET-RELATED RISKS" ... "SUSTAINABILITY".
    return (start.styled and start.text.isupper() and p.styled and p.text.isupper() and p.words <= 8
            and "risk" not in p.text.lower())


def find_risk_factors_title(paras: list[Para]) -> tuple[list[Para], dict]:
    """Fallback when no usable "Item 1A" section exists: the "Risk Factors" titled section with the most text
    that ends at a known next-section title. A candidate with no end is never used."""
    candidates = []
    for s, p in enumerate(paras):
        run_in = bool(RE_RF_RUN_IN.match(p.text))
        if not run_in and not (p.words <= 8 and RE_RF_TITLE.match(p.text)):
            continue
        end = next((j for j in range(s + 1, len(paras)) if _rf_end(paras[j], p)), None)
        if end is None:
            continue
        chars = sum(len(q.text) for q in paras[s + 1:end]) + (len(p.text) if run_in else 0)
        candidates.append({"start": s, "end": end, "chars": chars, "run_in": run_in})
    info = {"candidates": [{k: c[k] for k in ("start", "chars")} for c in candidates]}
    if not candidates:
        return [], info
    best = max(candidates, key=lambda c: c["chars"])
    head = paras[best["start"]]
    body = paras[best["start"] + 1:best["end"]]
    if best["run_in"]:
        body = [Para(RE_RF_RUN_IN.sub("", head.text, count=1), head.bold, head.italic)] + body
    info.update(start=best["start"], end=best["end"], chars=best["chars"])
    return body, info


RE_SUMMARY_HEAD = re.compile(r"\bsummary\b", re.I)
RE_SUMMARY_END = re.compile(
    r"^risk factors\W*$|(?:above|foregoing|preceding) summary|summary (?:above|is (?:not|qualified|subject))", re.I)
RE_ENDS_SENTENCE = re.compile(r"[.!?:;][\"'\u201d\u2019)\]]*$")


def drop_summary(section: list[Para]) -> tuple[list[Para], int]:
    """Remove a 'Risk Factors Summary' bullet block at the top of the section; return (paras, n_dropped).

    The block starts at a short paragraph containing "summary" and ends at a "Risk Factors" line, at an
    "the above summary is ..." line (both dropped), or where a styled heading from inside the block repeats
    (the detailed section restarting with the same category heading; kept). No end found: nothing dropped.
    """
    for i, p in enumerate(section[:40]):
        if p.words <= 8 and RE_SUMMARY_HEAD.search(p.text) and (p.styled or p.words <= 4):
            seen: set[str] = set()
            for j in range(i + 1, min(len(section), i + 150)):
                q = section[j]
                if RE_SUMMARY_END.search(q.text) and q.words <= 40:
                    return section[:i] + section[j + 1:], j + 1 - i
                if q.styled and q.text.lower() in seen:
                    return section[:i] + section[j:], j - i
                if q.styled:
                    seen.add(q.text.lower())
            return section, 0
    return section, 0


def _footer_key(text: str) -> str:
    """Short lines with digits ("33 | 2026 Form 10-K") compare with the digits masked; others exactly."""
    t = text.lower()
    if len(t.split()) <= 8 and any(c.isdigit() for c in t):
        return re.sub(r"\d+", "#", t)
    return t


def clean_section(section: list[Para]) -> list[Para]:
    """Drop page numbers, 'Table of Contents' links, running headers/footers (short lines repeated 3+ times)
    and the risk-factor summary; strip bullets; re-join paragraphs a page break split mid-sentence."""
    out = [p for p in section if not RE_PAGE_JUNK.match(p.text)]
    # Running headers/footers repeat with a different page number ("33 | 2026 10-K"): mask digits to count.
    counts = Counter(_footer_key(p.text) for p in out if p.words <= 15)
    out = [p for p in out if not (p.words <= 15 and counts[_footer_key(p.text)] >= 3)]
    out, _ = drop_summary(out)
    cleaned: list[Para] = []
    for p in out:
        t = RE_BULLET.sub("", p.text).strip()
        if not t:
            continue
        prev = cleaned[-1] if cleaned else None
        if (prev is not None and not prev.styled and not p.styled and not p.lead and t[0].islower()
                and not RE_ENDS_SENTENCE.search(prev.text)):
            prev.text = prev.text + " " + t
            continue
        cleaned.append(Para(t, p.bold, p.italic, p.lead))
    return cleaned


# ----------------------------------------------------------------- sentences

def split_sentences(text: str) -> list[str]:
    text = RE_WS.sub(" ", text).strip()
    if not text:
        return []
    out: list[str] = []
    start = 0
    for m in RE_SENT_BOUNDARY.finditer(text):
        piece = text[start:m.start()].rstrip()
        last = piece.split(" ")[-1].rstrip(".!?\"'”’)]").lower() if piece else ""
        if last in ABBREVIATIONS or re.fullmatch(r"[a-z]", last) or re.fullmatch(r"(?:[a-z]\.)+[a-z]?", last):
            continue  # "U.S. Treasury", "J. Smith", "e.g. the" ...
        out.append(text[start:m.start()].strip())
        start = m.end()
    tail = text[start:].strip()
    if tail:
        out.append(tail)
    return [s for s in out if s]


# ----------------------------------------------------------------- risks

def is_heading(p: Para) -> bool:
    return p.styled and 2 <= p.words <= MAX_HEADING_WORDS and any(c.isalpha() for c in p.text)


def _split(section: list[Para], use_leads: bool) -> list[Risk]:
    risks: list[Risk] = []
    category: str | None = None
    current: Risk | None = None
    for idx, p in enumerate(section):
        if is_heading(p):
            nxt = section[idx + 1] if idx + 1 < len(section) else None
            if nxt is not None and (is_heading(nxt) or (use_leads and nxt.lead)):
                category = p.text  # a heading directly followed by another heading labels a group
                current = None
                continue
            current = Risk(heading=p.text, category=category)
            risks.append(current)
            continue
        if use_leads and p.lead:
            body = p.text[len(p.lead):].strip() if p.text.startswith(p.lead) else p.text
            current = Risk(heading=p.lead.rstrip(" .:\u2014\u2013-"), category=category,
                           sentences=split_sentences(body))
            risks.append(current)
            continue
        if current is not None:
            current.sentences.extend(split_sentences(p.text))
        # paragraphs before the first heading are the section's preamble, not a risk
    return [r for r in risks if r.sentences or len(r.heading.split()) >= 8]


def split_risks(section: list[Para]) -> tuple[list[Risk], str]:
    """Styled standalone headings; run-in heads too when the filing uses them at least as often as
    standalone risk headings; otherwise (fewer than 3 risks) one risk per paragraph by first sentence."""
    standard = _split(section, use_leads=False)
    n_leads = sum(1 for p in section if p.lead)
    if n_leads >= max(MIN_RISKS, len(standard)):
        with_leads = _split(section, use_leads=True)
        if len(with_leads) >= MIN_RISKS:
            return with_leads, "styled_run_in"
    if len(standard) >= MIN_RISKS:
        return standard, "styled_headings"
    return first_sentence_risks(section), "first_sentence"


def first_sentence_risks(section: list[Para]) -> list[Risk]:
    """Fallback: each substantial paragraph is a risk headed by its first sentence."""
    risks: list[Risk] = []
    for p in section:
        sents = split_sentences(p.text)
        if not sents:
            continue
        if p.words >= FALLBACK_MIN_WORDS or not risks:
            risks.append(Risk(heading=sents[0], sentences=sents[1:]))
        else:
            risks[-1].sentences.extend(sents)
    return risks


# ----------------------------------------------------------------- entry point

def _try_title_fallback(paras: list[Para], result: dict) -> None:
    """Replace a no_item_1a / too_short result with the "Risk Factors" titled section when that one is usable."""
    section, info = find_risk_factors_title(paras)
    result["risk_factors_title"] = info
    if not section:
        return
    section = clean_section(section)
    chars = sum(len(p.text) for p in section)
    if chars < MIN_SECTION_CHARS:
        return
    risks, method = split_risks(section)
    if len(risks) < MIN_RISKS:
        return
    result.update(status="ok", section_source="risk_factors_title", spec_status=result["status"],
                  section_chars=chars, method=method, risks=[r.to_dict() for r in risks])
    result.pop("section_text", None)


def extract(html: bytes | str) -> dict:
    """Parse one 10-K. status: ok | no_item_1a | not_required | by_reference | too_short | parse_error."""
    try:
        paras = paragraphs(html)
    except Exception as e:  # noqa: BLE001 - one bad document must not stop a batch
        return {"status": "parse_error", "error": f"{type(e).__name__}: {e}", "risks": []}
    section, info = find_item1a(paras)
    result = {"n_paragraphs": len(paras), "item1a": info, "risks": [], "method": None}
    if not info["candidates"]:
        result["status"] = "no_item_1a"
        _try_title_fallback(paras, result)
        return result
    section = clean_section(section)
    chars = sum(len(p.text) for p in section)
    result["section_chars"] = chars
    if chars < MIN_SECTION_CHARS:
        text = " ".join(p.text for p in section)
        result["section_text"] = text[:600]
        if RE_NOT_REQUIRED.search(text):
            result["status"] = "not_required"
        elif RE_BY_REFERENCE.search(text):
            result["status"] = "by_reference"
        else:
            result["status"] = "too_short"
            _try_title_fallback(paras, result)
        return result
    risks, method = split_risks(section)
    result["method"] = method
    result["risks"] = [r.to_dict() for r in risks]
    result["status"] = "ok" if len(risks) >= MIN_RISKS else "too_few_risks"
    return result
