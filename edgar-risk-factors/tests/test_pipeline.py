"""Offline tests: extraction, diffing, the budget, and the summarizer's use of the budget (fake client).

Run from edgar-risk-factors/:  .venv/Scripts/python -m unittest discover -s tests -v
No network, no API calls; spend files live in a temp directory, never data/spend.json.
"""
from __future__ import annotations

import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import budget as budget_mod  # noqa: E402
import diff_risks  # noqa: E402
import extract_item1a as ex  # noqa: E402
import summarize  # noqa: E402


def body(n: int, topic: str) -> str:
    return " ".join(f"Sentence {i} about {topic} explains how {topic} could hurt results in year {i}." for i in range(n))


def risk_html(heading: str, text: str, style: str = "font-weight:700") -> str:
    return f'<div><span style="{style}">{heading}</span></div><div><span>{text}</span></div>'


def tenk(risks_html: str, toc: bool = True, extra_before: str = "") -> str:
    toc_html = ("<table><tr><td>Item 1A.</td><td>Risk Factors</td><td>9</td></tr>"
                "<tr><td>Item 1B.</td><td>Unresolved Staff Comments</td><td>20</td></tr></table>") if toc else ""
    return ("<html><head><style>.hd{font-weight:bold}</style></head><body>"
            '<div style="display:none"><ix:header>Item 1A hidden xbrl</ix:header></div>'
            f"{toc_html}{extra_before}"
            "<div><b>Item 1A. Risk Factors</b></div>"
            "<div>The following risks could affect our business.</div>"
            f"{risks_html}"
            "<div><b>Item 1B. Unresolved Staff Comments</b></div><div>None.</div>"
            "<div><b>Item 2. Properties</b></div><div>We lease offices.</div></body></html>")


class TestParagraphs(unittest.TestCase):
    def test_styles_from_tags_inline_css_and_classes(self):
        html = ("<html><head><style>.hd { font-weight: bold } .it{font-style:italic}</style></head><body>"
                "<p><b>Tag bold heading</b></p>"
                '<p><span style="font-weight:700">Css bold heading</span></p>'
                '<p><span class="hd">Class bold heading</span></p>'
                '<p><span style="font-style:italic">Css italic heading</span></p>'
                '<p><span class="it">Class italic heading</span></p>'
                '<p><span style="font-weight:400">Plain text</span> with <b>a little bold</b> inside it here.</p>'
                "</body></html>")
        paras = ex.paragraphs(html)
        flags = {p.text: (p.bold, p.italic) for p in paras}
        self.assertEqual(flags["Tag bold heading"], (True, False))
        self.assertEqual(flags["Css bold heading"], (True, False))
        self.assertEqual(flags["Class bold heading"], (True, False))
        self.assertEqual(flags["Css italic heading"], (False, True))
        self.assertEqual(flags["Class italic heading"], (False, True))
        self.assertEqual(flags["Plain text with a little bold inside it here."], (False, False))

    def test_hidden_content_comments_cells_and_breaks(self):
        html = ("<html><body><div>Before<!-- note -->after</div>"
                '<div style="display:none">hidden text</div><ix:header>xbrl header</ix:header>'
                "<table><tr><td>Item 1A.</td><td>Risk Factors</td></tr></table>"
                "<p>line one<br>line two</p></body></html>")
        texts = [p.text for p in ex.paragraphs(html)]
        self.assertIn("Beforeafter", texts)  # a comment's tail is kept
        self.assertNotIn("hidden text", " ".join(texts))
        self.assertNotIn("xbrl header", " ".join(texts))
        self.assertIn("Item 1A. Risk Factors", texts)  # cells of one row join with a space
        self.assertIn("line one", texts)
        self.assertIn("line two", texts)

    def test_run_in_head(self):
        html = '<p><span style="font-weight:bold">Economic conditions.</span> The demand for energy is linked to growth.</p>'
        p = ex.paragraphs(html)[0]
        self.assertFalse(p.styled)
        self.assertEqual(p.lead, "Economic conditions.")


class TestItem1A(unittest.TestCase):
    # Fixtures are a few hundred characters; real sections are tens of thousands. Lower the stub floor.
    def setUp(self):
        self._floor = mock.patch.object(ex, "MIN_SECTION_CHARS", 200)
        self._floor.start()

    def tearDown(self):
        self._floor.stop()

    def test_picks_section_with_most_text_not_the_toc(self):
        risks = "".join(risk_html(f"Risk heading number {k} about topic {k}", body(6, f"topic{k}")) for k in range(4))
        paras = ex.paragraphs(tenk(risks))
        section, info = ex.find_item1a(paras)
        self.assertEqual(len(info["candidates"]), 2)  # the TOC row and the real heading (hidden XBRL skipped)
        self.assertTrue(section[0].text.startswith("The following risks"))
        self.assertFalse(any(p.text.startswith("Item 1B") for p in section))

    def test_cross_reference_is_not_a_candidate_and_in_text_item_2_is_not_an_end(self):
        filler = "<div>" + "Item 1 business text. " * 400 + "See Item 1A for more on risk.</div>"
        risks = "".join(risk_html(f"Risk heading number {k} about topic {k}", body(5, f"t{k}")) for k in range(3))
        risks += "<div>Our offices are described in Item 2 of this report, among other places.</div>"
        risks += risk_html("A final risk heading about the last topic", body(5, "last"))
        paras = ex.paragraphs(tenk(risks, extra_before=filler))
        section, info = ex.find_item1a(paras)
        self.assertEqual(len(info["candidates"]), 2)
        self.assertTrue(any("final risk heading" in p.text for p in section))

    def test_extract_splits_risks_and_uses_categories(self):
        risks = ('<div><b>Risks Related to Our Industry</b></div>'
                 + risk_html("Competition could reduce our market share and our margins.", body(4, "competition"))
                 + risk_html("Supply shortages could delay our product shipments to customers.", body(4, "supply"))
                 + '<div><b>Risks Related to Regulation</b></div>'
                 + risk_html("New laws on data privacy could raise our costs of doing business.", body(4, "privacy"))
                 + "<div>12</div><div>Table of Contents</div>")
        r = ex.extract(tenk(risks))
        self.assertEqual(r["status"], "ok")
        self.assertEqual(r["method"], "styled_headings")
        self.assertEqual([x["heading"][:11] for x in r["risks"]], ["Competition", "Supply shor", "New laws on"])
        self.assertEqual(r["risks"][0]["category"], "Risks Related to Our Industry")
        self.assertEqual(r["risks"][2]["category"], "Risks Related to Regulation")
        self.assertEqual(len(r["risks"][0]["sentences"]), 4)
        self.assertFalse(any("Table of Contents" in s for x in r["risks"] for s in x["sentences"]))

    def test_page_footers_with_changing_numbers_are_dropped(self):
        names = ["alpha", "bravo", "charlie", "delta"]
        risks = "".join(risk_html(f"Risk heading about the {n} topic and its effects", body(4, n))
                        + f"<div><b>{30 + k} | 2026 Form 10-K</b></div>" for k, n in enumerate(names))
        r = ex.extract(tenk(risks))
        self.assertEqual(len(r["risks"]), 4)
        self.assertFalse(any("10-K" in x["heading"] for x in r["risks"]))

    def test_run_in_heads_without_period_or_with_long_sentences(self):
        heads = ["Chevron is exposed to the effects of changing commodity prices",  # no closing period
                 "Our cloud strategy requires substantial investments, depends on evolving customer demand, and may "
                 "not be successful.",  # a long full sentence
                 "Operations could be disrupted by natural or human causes"]
        risks = "<div><b>BUSINESS RISK FACTORS</b></div>" + "".join(
            f'<div><span style="font-style:italic;font-weight:700">{h}</span><span> {body(3, f"r{k}")}</span></div>'
            for k, h in enumerate(heads)) + '<div><span style="font-weight:700">Hess</span> ' + body(2, "hess") + "</div>"
        r = ex.extract(tenk(risks))
        self.assertEqual(r["method"], "styled_run_in")
        self.assertEqual([x["heading"] for x in r["risks"]], [h.rstrip(".") for h in heads])
        self.assertEqual(r["risks"][0]["category"], "BUSINESS RISK FACTORS")
        self.assertEqual(len(r["risks"][2]["sentences"]), 5)  # the one-word bold "Hess" is not a heading

    def test_summary_block_is_dropped(self):
        summary = ("<div><b>Risk Factors Summary</b></div>"
                   "<div><b>Risks Related to Our Industry</b></div>"
                   "<div>Competition could reduce our market share and our margins.</div>"
                   "<div>Supply shortages could delay our product shipments.</div>")
        risks = summary + ('<div><b>Risks Related to Our Industry</b></div>'
                           + risk_html("Competition could reduce our market share and our margins.", body(4, "competition"))
                           + risk_html("Supply shortages could delay our product shipments to customers.", body(4, "supply"))
                           + risk_html("New laws on data privacy could raise our costs of doing business.", body(4, "privacy")))
        r = ex.extract(tenk(risks))
        self.assertEqual(len(r["risks"]), 3)
        self.assertTrue(all(len(x["sentences"]) == 4 for x in r["risks"]))

    def test_fallback_groups_by_first_sentence(self):
        paras = "".join(f"<div>First sentence of paragraph {k} names risk {k}. {body(3, f'p{k}')}</div>" for k in range(5))
        r = ex.extract(tenk(paras))
        self.assertEqual(r["method"], "first_sentence")
        self.assertEqual(r["risks"][1]["heading"], "First sentence of paragraph 0 names risk 0.")
        self.assertEqual(len(r["risks"]), 6)  # the intro paragraph plus five

    def test_run_in_heads_used_when_paragraph_headings_are_few(self):
        risks = "<div><b>Supply and Demand</b></div>" + "".join(
            f'<p><span style="font-weight:bold">Factor {k}.</span> {body(3, f"factor{k}")}</p>' for k in range(6))
        r = ex.extract(tenk(risks))
        self.assertEqual(r["method"], "styled_run_in")
        self.assertEqual([x["heading"] for x in r["risks"]], [f"Factor {k}" for k in range(6)])
        self.assertEqual(r["risks"][0]["category"], "Supply and Demand")

    def test_smaller_reporting_company_stub(self):
        html = ("<html><body><div><b>Item 1A. Risk Factors</b></div><div>As a smaller reporting company, we are not "
                "required to provide the information required by this Item.</div><div><b>Item 1B. Unresolved Staff "
                "Comments</b></div></body></html>")
        self.assertEqual(ex.extract(html)["status"], "not_required")

    def test_no_item_1a(self):
        self.assertEqual(ex.extract("<html><body><p>Nothing here.</p></body></html>")["status"], "no_item_1a")

    # Letter-named topics: short headings that differ only in digits would be dropped as page footers.
    TOPICS = ("alpha", "bravo", "charlie", "delta", "echo")

    def rf_risks(self, n: int) -> str:
        return "".join(risk_html(f"Risk heading about topic {t}", body(6, t)) for t in self.TOPICS[:n])

    @staticmethod
    def annual_report_style(risks_html: str, after: str = "<div><b>Cybersecurity</b></div><div>We protect systems.</div>",
                            title: str = "<div><b>Risk Factors</b></div>", index: bool = True) -> str:
        """A 10-K laid out as an annual report: "Item 1A" appears only as a cross-reference index row."""
        idx = ("<table><tr><td>Item 1A. Risk Factors</td><td>24-31</td></tr>"
               "<tr><td>Item 1C. Cybersecurity</td><td>31</td></tr></table>") if index else ""
        return ("<html><body><table><tr><td>Risk Factors</td><td>24</td></tr><tr><td>Cybersecurity</td><td>31</td>"
                "</tr></table><div>Overview of our year.</div>" + title + risks_html + after + idx + "</body></html>")

    def test_risk_factors_title_fallback_for_a_cross_reference_index(self):
        r = ex.extract(self.annual_report_style(self.rf_risks(4)))
        self.assertEqual(r["status"], "ok")
        self.assertEqual(r["section_source"], "risk_factors_title")
        self.assertEqual(r["spec_status"], "too_short")  # the spec's rule found only the "24-31" index row
        self.assertEqual([x["heading"] for x in r["risks"]], [f"Risk heading about topic {t}" for t in self.TOPICS[:4]])

    def test_title_fallback_needs_an_end_and_supports_run_in_titles(self):
        r = ex.extract(self.annual_report_style(self.rf_risks(4), after="", index=False))
        self.assertEqual(r["status"], "no_item_1a")  # no next-section title anywhere: the candidate is not used
        r = ex.extract(self.annual_report_style(
            self.rf_risks(4), title="<div>RISK FACTORS. The following discussion describes our material risks.</div>",
            after="<div>LEGAL PROCEEDINGS. See Note 20.</div>", index=False))
        self.assertEqual(r["status"], "ok")
        self.assertEqual([x["heading"] for x in r["risks"]], [f"Risk heading about topic {t}" for t in self.TOPICS[:4]])

    def test_title_fallback_stops_at_a_same_style_heading_that_is_not_a_risk_category(self):
        risks = ("<div><b>MARKET RISKS</b></div>" + self.rf_risks(3)
                 + "<div><b>SUSTAINABILITY</b></div>" + risk_html("Our green bonds may disappoint", body(6, "bonds")))
        r = ex.extract(self.annual_report_style(risks, title="<div><b>RISK FACTORS</b></div>", after=""))
        self.assertEqual(r["status"], "ok")
        self.assertEqual([x["heading"] for x in r["risks"]], [f"Risk heading about topic {t}" for t in self.TOPICS[:3]])
        self.assertEqual(r["risks"][0]["category"], "MARKET RISKS")

    def test_item_1a_in_parentheses(self):
        html = tenk(self.rf_risks(3), toc=False).replace("Item 1A. Risk Factors", "ITEM 1(A). RISK FACTORS").replace(
            "Item 1B.", "ITEM 1(B).")
        r = ex.extract(html)
        self.assertEqual(r["status"], "ok")
        self.assertNotIn("section_source", r)
        self.assertEqual([x["heading"] for x in r["risks"]], [f"Risk heading about topic {t}" for t in self.TOPICS[:3]])

    def test_sentence_split_keeps_abbreviations(self):
        s = ex.split_sentences("Sales in the U.S. fell 5%. Apple Inc. said so, e.g. in Jan. 2026. A third one!")
        self.assertEqual(s, ["Sales in the U.S. fell 5%.", "Apple Inc. said so, e.g. in Jan. 2026.", "A third one!"])


def R(heading: str, sentences: list[str]) -> dict:
    return {"heading": heading, "category": None, "sentences": sentences}


def _sentences(n: int, seed: int = 7) -> list[str]:
    import random
    rng = random.Random(seed)
    vocab = [f"{a}{b}" for a in ("tar", "mol", "vex", "quin", "dra", "pel", "sor", "lum", "nik", "bre")
             for b in ("ate", "on", "ix", "ura", "eld", "ost", "and", "ive", "ump", "ex")]
    return [" ".join(rng.choice(vocab) for _ in range(14)).capitalize() + "." for _ in range(n)]


S = _sentences(40)  # unrelated sentences, so swapping one moves body similarity by a clear step


class TestDiff(unittest.TestCase):
    def test_identical_filings_are_unchanged(self):
        risks = [R("Competition may hurt margins", S[0:5]), R("Supply chain disruptions", S[5:10]),
                 R("Regulation of privacy", S[10:15])]
        d = diff_risks.diff_risks(risks, json.loads(json.dumps(risks)))
        self.assertEqual(d["counts"], {"new": 0, "removed": 0, "unchanged": 3, "reworded": 0})

    def test_new_removed_reworded(self):
        old = [R("Competition may hurt margins", S[0:5]), R("Supply chain disruptions", S[5:10]),
               R("Pandemic risks to operations", S[10:15])]
        new = [R("Competition may hurt margins", S[0:5]),
               R("Supply chain disruptions", S[5:9] + ["Export controls on advanced chips to China cut our sales by a third."]),
               R("Artificial intelligence may change demand", S[20:25])]
        d = diff_risks.diff_risks(old, new)
        by = {e["heading"]: e for e in d["risks"]}
        self.assertEqual(by["Competition may hurt margins"]["label"], "unchanged")
        rw = by["Supply chain disruptions"]
        self.assertEqual(rw["label"], "reworded")
        self.assertEqual(rw["new_sentences"], ["Export controls on advanced chips to China cut our sales by a third."])
        self.assertEqual(rw["dropped_sentences"], [S[9]])
        self.assertEqual(by["Artificial intelligence may change demand"]["label"], "new")
        self.assertEqual(by["Pandemic risks to operations"]["label"], "removed")
        self.assertEqual(d["counts"], {"new": 1, "removed": 1, "unchanged": 1, "reworded": 1})

    def test_moved_sentence_is_not_new(self):
        old = [R("Alpha risk heading here", S[0:5]), R("Beta risk heading here", S[5:10])]
        new = [R("Alpha risk heading here", S[0:4] + [S[7]]), R("Beta risk heading here", S[5:10])]
        d = diff_risks.diff_risks(old, new)
        alpha = next(e for e in d["risks"] if e["heading"].startswith("Alpha"))
        self.assertEqual(alpha["label"], "reworded")
        self.assertEqual(alpha["new_sentences"], [])  # S[7] existed elsewhere last year

    def test_score_rules(self):
        self.assertEqual(diff_risks.pair_score(0.29, 0.59), 0.0)
        self.assertAlmostEqual(diff_risks.pair_score(0.29, 0.6), 0.6 * 0.29 + 0.4 * 0.6)
        self.assertAlmostEqual(diff_risks.pair_score(1.0, 0.0), 0.6)
        # Body identical but heading entirely different: 0.4 < 0.45, so no match -> one new, one removed.
        d = diff_risks.diff_risks([R("Alpha beta gamma delta", S[0:5])], [R("Completely other words here", S[0:5])])
        self.assertEqual(d["counts"], {"new": 1, "removed": 1, "unchanged": 0, "reworded": 0})
        # Same heading, unrelated body: 0.6*1 + 0.4*b >= 0.45 -> matched, reworded.
        d = diff_risks.diff_risks([R("Same heading words", S[0:5])], [R("Same heading words", S[20:25])])
        self.assertEqual(d["counts"]["reworded"], 1)

    def test_unchanged_threshold_is_body_similarity(self):
        old = [R("Heading kept the same", S[0:20])]
        new = [R("Heading kept the same", S[0:19] + [S[30]])]
        d = diff_risks.diff_risks(old, new)
        e = d["risks"][0]
        self.assertGreaterEqual(e["body_similarity"], 0.9)
        self.assertEqual(e["label"], "unchanged")

    def test_boilerplate_dropped(self):
        boiler = "Any of these events could have a material adverse effect on our business."
        risks = [R(f"Risk heading {k} words", S[k * 3:k * 3 + 3] + [boiler]) for k in range(3)]
        cleaned, dropped = diff_risks.drop_boilerplate(risks)
        self.assertEqual(len(dropped), 1)
        self.assertTrue(all(boiler not in r["sentences"] for r in cleaned))
        twice = [R(f"Risk heading {k} words", S[k * 3:k * 3 + 3] + ([boiler] if k < 2 else [])) for k in range(3)]
        self.assertEqual(diff_risks.drop_boilerplate(twice)[1], [])

    def test_matching_is_one_to_one(self):
        old = [R("Cyber attacks could disrupt systems", S[0:5])]
        new = [R("Cyber attacks could disrupt systems", S[0:5]), R("Cyber attacks could disrupt our systems", S[0:5])]
        d = diff_risks.diff_risks(old, new)
        self.assertEqual(d["counts"], {"new": 1, "removed": 0, "unchanged": 1, "reworded": 0})

    def test_counts_has_every_label(self):
        self.assertEqual(diff_risks.counts([]), {"new": 0, "removed": 0, "unchanged": 0, "reworded": 0})

    F_OLD = "We generated 53% of our revenue in fiscal year 2025 from sales outside the United States."
    F_NEW = "We generated 31% of our revenue in fiscal year 2026 from sales outside the United States."

    def test_changed_figure_in_an_unchanged_risk(self):
        old = [R("International sales and operations", S[0:10] + [self.F_OLD])]
        new = [R("International sales and operations", S[0:10] + [self.F_NEW])]
        d = diff_risks.diff_risks(old, new)
        e = d["risks"][0]
        self.assertEqual(e["label"], "unchanged")  # labels follow the spec's rules
        self.assertEqual(e["changed_figures"], [{"old": self.F_OLD, "new": self.F_NEW}])
        self.assertEqual(d["counts"], {"new": 0, "removed": 0, "unchanged": 1, "reworded": 0})
        self.assertEqual(d["risks_with_changed_figures"], 1)
        self.assertEqual(d["diff_version"], diff_risks.DIFF_VERSION)

    def test_year_roll_forward_is_not_a_figure_change(self):
        old = [R("Workforce and talent", S[0:10] + ["As of December 31, 2025, we had approximately 31,000 employees in 12 countries."])]
        new = [R("Workforce and talent", S[0:10] + ["As of December 31, 2026, we had approximately 31,000 employees in 12 countries."])]
        e = diff_risks.diff_risks(old, new)["risks"][0]
        self.assertEqual(e["label"], "unchanged")
        self.assertEqual(e["changed_figures"], [])

    def test_figure_edit_inside_a_reworded_risk(self):
        old = [R("International sales and operations", S[0:5] + [self.F_OLD])]
        new = [R("International sales and operations", S[0:3] + [S[30], self.F_NEW])]
        e = diff_risks.diff_risks(old, new)["risks"][0]
        self.assertEqual(e["label"], "reworded")
        self.assertEqual(e["new_sentences"], [S[30]])  # the figure sentence scores >= 0.8, so it is not "new"
        self.assertEqual(e["dropped_sentences"], [S[3], S[4]])
        self.assertEqual(e["changed_figures"], [{"old": self.F_OLD, "new": self.F_NEW}])

    def test_figures_are_normalised(self):
        self.assertEqual(diff_risks.figures("31 percent of sales"), diff_risks.figures("31% of sales"))
        self.assertEqual(diff_risks.figures("$1,000, and $7.91 and 60.1 billion and 31,000 staff"),
                         ["$1,000", "$7.91", "60.1", "31,000"])
        self.assertEqual(diff_risks.figures("On December 31, 2025, in fiscal 2026, 12 sites"), [])


def usage(inp=0, out=0, iterations=None):
    return SimpleNamespace(input_tokens=inp, output_tokens=out, cache_creation_input_tokens=0,
                           cache_read_input_tokens=0, iterations=iterations)


class TestBudget(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "spend.json"

    def tearDown(self):
        self.tmp.cleanup()

    def test_estimate_math(self):
        # 3500 chars -> 1000 tokens + 1500 overhead = 2500 input tokens * $4/M = $0.01; 4000 out * $20/M = $0.08
        self.assertAlmostEqual(budget_mod.estimate(3500, 4000), 0.09)
        self.assertAlmostEqual(budget_mod.estimate(3500, 4000, batch=True), 0.045)

    def test_record_cost_math_and_batch_halving(self):
        b = budget_mod.Budget(self.path, cap=100)
        self.assertAlmostEqual(b.record(usage(1_000_000, 0)), 4.0)
        self.assertAlmostEqual(b.record(usage(0, 1_000_000)), 20.0)
        self.assertAlmostEqual(b.record(usage(1_000_000, 1_000_000), batch=True), 12.0)
        self.assertAlmostEqual(b.spent, 36.0)

    def test_record_sums_fallback_iterations(self):
        b = budget_mod.Budget(self.path, cap=100)
        its = [SimpleNamespace(type="message", model="claude-opus-5-5", input_tokens=1_000_000, output_tokens=0,
                               cache_creation_input_tokens=0, cache_read_input_tokens=0),
               SimpleNamespace(type="fallback_message", model="claude-opus-5", input_tokens=1_000_000,
                               output_tokens=100_000, cache_creation_input_tokens=0, cache_read_input_tokens=0)]
        # top-level usage only covers the last attempt; the cost must include both
        cost = b.record(usage(1_000_000, 100_000, iterations=its))
        self.assertAlmostEqual(cost, 4.0 + 5.0 + 2.5)

    def test_total_persists_across_instances(self):
        budget_mod.Budget(self.path, cap=10).record(usage(250_000, 0))  # $1
        b2 = budget_mod.Budget(self.path, cap=10)
        self.assertAlmostEqual(b2.spent, 1.0)
        self.assertEqual(json.loads(self.path.read_text())["calls"], 1)

    def test_check_stops_at_cap(self):
        b = budget_mod.Budget(self.path, cap=1.0)
        b.check(1.0)  # exactly at the cap is allowed
        b.record(usage(125_000, 0))  # $0.50
        b.check(0.5)
        with self.assertRaises(budget_mod.BudgetExceeded):
            b.check(0.5001)

    def test_reservation_counts_until_settled(self):
        b = budget_mod.Budget(self.path, cap=1.0)
        b.reserve("batch_1", 0.8)
        with self.assertRaises(budget_mod.BudgetExceeded):
            b.check(0.3)
        with self.assertRaises(budget_mod.BudgetExceeded):
            b.reserve("batch_2", 0.3)
        budget_mod.Budget(self.path, cap=1.0).check(0.2)  # survives a restart
        b.settle("batch_1")
        b.check(1.0)

    def test_plan_takes_items_in_order_until_the_next_passes_the_cap(self):
        b = budget_mod.Budget(self.path, cap=1.0)
        b.record(usage(25_000, 0))  # $0.10 already spent
        items = [("A", 0.3), ("B", 0.3), ("C", 0.4), ("D", 0.1)]
        send, left = b.plan(items, lambda it: it[1])
        self.assertEqual([i[0] for i in send], ["A", "B"])  # C would pass the cap; D is not skipped ahead to
        self.assertEqual([i[0] for i in left], ["C", "D"])

    def test_cap_from_env(self):
        with mock.patch.dict(os.environ, {"BUDGET_USD": "12.5"}):
            self.assertEqual(budget_mod.Budget(self.path).cap, 12.5)
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("BUDGET_USD", None)
            self.assertEqual(budget_mod.Budget(self.path).cap, 140.0)


def diff_record(n_new=2, n_unchanged=3, sentence_len=1):
    risks = [{"label": "unchanged", "heading": f"U{k}", "old_heading": f"U{k}"} for k in range(n_unchanged)]
    risks += [{"label": "new", "heading": f"New risk {k}", "category": None,
               "sentences": [("word " * 40).strip() + f" {k}-{i}." for i in range(sentence_len)]} for k in range(n_new)]
    return {"ticker": "TST", "cik": 1, "company": "Test Co", "status": "ok",
            "new": {"fy": "2026", "period": "2026-12-31"}, "old": {"fy": "2025"},
            "counts": diff_risks.counts(risks), "risks": risks}


def fake_message(stop="end_turn", text=None, inp=10_000, out=1_000):
    content = [] if text is None else [SimpleNamespace(type="text", text=text)]
    return SimpleNamespace(stop_reason=stop, content=content, model="claude-opus-5-5", usage=usage(inp, out),
                           stop_details=SimpleNamespace(category="cyber") if stop == "refusal" else None)


GOOD_CARD = json.dumps({"headline": "A new risk appeared", "boilerplate_only": False,
                        "changes": [{"kind": "new", "theme": "AI", "plain_english": "x", "evidence": "word word",
                                     "materiality": 2}]})


class TestSummarize(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "spend.json"

    def tearDown(self):
        self.tmp.cleanup()

    def test_payload_excludes_unchanged_and_is_capped(self):
        text, stats = summarize.build_payload(diff_record(n_new=300, sentence_len=20))
        self.assertLessEqual(len(text), summarize.PAYLOAD_CAP_CHARS)
        self.assertGreater(stats["omitted"], 0)
        self.assertNotIn('"U0"', text)

    def test_check_happens_before_the_call(self):
        client = mock.MagicMock()
        b = budget_mod.Budget(self.path, cap=0.01)
        with self.assertRaises(budget_mod.BudgetExceeded):
            summarize.summarize_one(diff_record(), client, b)
        client.beta.messages.create.assert_not_called()

    def test_call_records_actual_cost_and_uses_fallbacks(self):
        client = mock.MagicMock()
        client.beta.messages.create.return_value = fake_message(text=GOOD_CARD, inp=10_000, out=1_000)
        b = budget_mod.Budget(self.path, cap=5)
        res = summarize.summarize_one(diff_record(), client, b)
        self.assertEqual(res["status"], "ok")
        self.assertAlmostEqual(b.spent, (10_000 * 4 + 1_000 * 20) / 1e6)
        kwargs = client.beta.messages.create.call_args.kwargs
        self.assertEqual(kwargs["fallbacks"], "default")
        self.assertEqual(kwargs["betas"], ["server-side-fallback-2026-07-01"])
        self.assertEqual(kwargs["model"], "claude-opus-5-5")
        self.assertEqual(kwargs["max_tokens"], 4000)
        self.assertEqual(kwargs["output_config"]["effort"], "medium")

    def test_refusal_and_truncation_are_not_parsed_but_are_paid_for(self):
        b = budget_mod.Budget(self.path, cap=5)
        for stop, status in (("refusal", "refused"), ("max_tokens", "truncated")):
            client = mock.MagicMock()
            client.beta.messages.create.return_value = fake_message(stop=stop, text='{"headl')
            res = summarize.summarize_one(diff_record(), client, b)
            self.assertEqual(res["status"], status)
        self.assertEqual(json.loads(self.path.read_text())["calls"], 2)

    def test_figure_only_change_is_sent(self):
        rec = diff_record(n_new=0, n_unchanged=3)
        self.assertFalse(summarize.needs_summary(rec))
        rec["risks"][1]["changed_figures"] = [{"old": "Sales abroad were 53% of revenue.",
                                               "new": "Sales abroad were 31% of revenue."}]
        self.assertTrue(summarize.needs_summary(rec))
        text, stats = summarize.build_payload(rec)
        doc = json.loads(text)
        self.assertEqual([c["heading"] for c in doc["changes"]], ["U1"])  # U0 and U2 have no figure change
        self.assertEqual(doc["changes"][0]["label"], "unchanged")
        self.assertEqual(doc["changes"][0]["changed_figures"][0]["new"], "Sales abroad were 31% of revenue.")

    def test_payload_without_figure_changes_has_no_figures_key(self):
        rec = diff_record(n_new=0, n_unchanged=0)
        rec["risks"] = [{"label": "reworded", "heading": "H", "old_heading": "H", "body_similarity": 0.5,
                         "new_sentences": ["a b c."], "dropped_sentences": [], "changed_figures": []}]
        self.assertNotIn("changed_figures", summarize.build_payload(rec)[0])

    def test_card_is_kept_only_for_identical_company_data(self):
        old = diff_record()
        old["card"] = {"status": "ok", "payload_sha": summarize.payload_sha(old)}
        same = json.loads(json.dumps({k: v for k, v in old.items() if k != "card"}))
        self.assertTrue(summarize.carry_card(old, same))
        self.assertEqual(same["card"]["status"], "ok")
        changed = json.loads(json.dumps({k: v for k, v in old.items() if k != "card"}))
        changed["risks"][0]["changed_figures"] = [{"old": "Was 53%.", "new": "Was 31%."}]
        self.assertFalse(summarize.carry_card(old, changed))
        self.assertNotIn("card", changed)
        failed = dict(old, card={"status": "batch_canceled", "payload_sha": old["card"]["payload_sha"]})
        self.assertFalse(summarize.carry_card(failed, json.loads(json.dumps(same))))

    def test_paid_answers_are_never_resent(self):
        import pipeline
        import run_batch
        comps = []
        for k, st in enumerate([None, "ok", "refused", "truncated", "bad_json", "no_text",
                                "batch_errored", "batch_expired", "batch_canceled"]):
            rec = diff_record()
            rec["card"] = {"status": st} if st else None
            path = Path(self.tmp.name) / f"T{k}.json"
            pipeline.save(rec, path)
            comps.append({"rank": k, "ticker": f"T{k}", "status": "ok", "path": str(path)})
        sent = sorted((r.get("card") or {}).get("status") or "none"
                      for _, r in run_batch._pending_summaries({"companies": comps}))
        self.assertEqual(sent, ["batch_canceled", "batch_errored", "batch_expired", "none"])

    def test_low_match_share(self):
        import run_batch
        rec = {"counts": {"new": 27, "removed": 146, "unchanged": 0, "reworded": 0}, "new": {"n_risks": 27}}
        self.assertEqual(run_batch.matched_share(rec), 0.0)
        rec = {"counts": {"new": 10, "removed": 9, "unchanged": 1, "reworded": 32}, "new": {"n_risks": 43}}
        self.assertGreater(run_batch.matched_share(rec), run_batch.LOW_MATCH_SHARE)  # JPM-style rewrite still sent

    def test_records_from_an_older_diff_version_are_recomputed(self):
        import pipeline
        import run_batch
        path = Path(self.tmp.name) / "TST_2026_vs_2025.json"
        c = {"rank": 0, "ticker": "TST", "cik": 1, "title": "Test Co"}
        fresh = dict(diff_record(), status="ok", diff_version=diff_risks.DIFF_VERSION)
        with mock.patch.object(run_batch.ec, "list_10k", return_value=[{}, {}]), \
                mock.patch.object(pipeline, "_fy_pair", return_value=("2026", "2025")), \
                mock.patch.object(pipeline, "output_path", return_value=path), \
                mock.patch.object(pipeline, "compare", return_value=dict(fresh, _path=str(path))) as compare:
            pipeline.save(dict(fresh, diff_version=diff_risks.DIFF_VERSION - 1), path)
            run_batch._compare(c, redo=False)
            self.assertEqual(compare.call_count, 1)  # stale version: recomputed
            pipeline.save(fresh, path)
            out = run_batch._compare(c, redo=False)
            self.assertEqual(compare.call_count, 1)  # current version: reused as is
            self.assertEqual(out["status"], "ok")

    def test_export_keeps_only_paid_cards_and_is_byte_stable(self):
        import gzip
        import pipeline
        import run_batch
        comps = []
        for k, st in enumerate(["ok", "refused", None]):
            rec = dict(diff_record(), new={"fy": "2026", "n_risks": 2}, old={"fy": "2025", "n_risks": 2},
                       counts={"new": 0, "removed": 0, "unchanged": 1, "reworded": 1})
            rec["card"] = {"status": st, "card": json.loads(GOOD_CARD)} if st else None
            path = Path(self.tmp.name) / f"T{k}.json"
            pipeline.save(rec, path)
            comps.append({"rank": k, "ticker": f"T{k}", "cik": k, "status": "ok", "path": str(path)})
        out = Path(self.tmp.name) / "cards.jsonl.gz"
        with mock.patch.object(run_batch, "load_index", return_value={"companies": comps}):
            run_batch.cmd_export(SimpleNamespace(name="t", out=str(out)))
            first = out.read_bytes()
            run_batch.cmd_export(SimpleNamespace(name="t", out=str(out)))
        self.assertEqual(out.read_bytes(), first)
        self.assertEqual(first[4:8], b"\x00\x00\x00\x00")  # gzip mtime field: 0, not the export time
        self.assertEqual(first[3] & 0x08, 0)  # no FNAME field: the output path is not stored
        rows = [json.loads(line) for line in gzip.decompress(first).decode("utf-8").splitlines()]
        self.assertEqual([r["ticker"] for r in rows], ["T0"])
        self.assertEqual(rows[0]["card"]["headline"], "A new risk appeared")

    def test_no_call_when_nothing_changed(self):
        client = mock.MagicMock()
        res = summarize.summarize_one(diff_record(n_new=0), client, budget_mod.Budget(self.path, cap=5))
        self.assertEqual(res["status"], "skipped")
        client.beta.messages.create.assert_not_called()

    def test_batch_reserves_then_records_each_result_once(self):
        d = Path(self.tmp.name)
        rec = diff_record()
        p = d / "TST.json"
        p.write_text(json.dumps(rec))
        client = mock.MagicMock()
        client.messages.batches.create.return_value = SimpleNamespace(id="msgbatch_1")
        b = budget_mod.Budget(self.path, cap=5)
        [state_path] = summarize.submit_batches([(rec, p)], client, b, d / "batches")
        self.assertGreater(b.reserved, 0)
        req = client.messages.batches.create.call_args.kwargs["requests"][0]
        self.assertNotIn("fallbacks", req["params"])
        cid = req["custom_id"]
        client.messages.batches.retrieve.return_value = SimpleNamespace(id="msgbatch_1", processing_status="ended")
        result = SimpleNamespace(custom_id=cid, result=SimpleNamespace(
            type="succeeded", message=fake_message(text=GOOD_CARD, inp=10_000, out=1_000)))
        client.messages.batches.results.return_value = [result]
        summarize.collect_batch(state_path, client, b)
        self.assertAlmostEqual(b.spent, (10_000 * 4 + 1_000 * 20) / 1e6 / 2)
        self.assertEqual(b.reserved, 0)
        self.assertEqual(json.loads(p.read_text())["card"]["status"], "ok")
        summarize.collect_batch(state_path, client, b)  # a second collect records nothing
        self.assertEqual(json.loads(self.path.read_text())["calls"], 1)


if __name__ == "__main__":
    unittest.main()
