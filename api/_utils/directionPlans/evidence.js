// api/_utils/directionPlans/evidence.js
//
// THE EVIDENCE LEVEL (plans from a direction, session 2; the founder's rulings of 22 Dec 2026, answers 3 to 6: rule D,
// version `evidence-level/v0.1-provisional`). How much a finished research form found to stand on: a count of sources,
// worked out by code from the form and its own research record. It is never a score, a probability or odds; no model
// writes it and it is never printed into a model's prompt. Pure: no clock, no store, no network.
//
// WHAT IS COUNTED. The findings the finished form itself cites by id: its premise, the chosen stock's relationship and
// its link, the fact, the wrong-if's, the question's, and each kept peer's. Each id is resolved on the form's own
// research record. A cited finding counts as a source when it came from a search this form ran (it has a link) and its
// kept sentence does not say that its source leaves the thing out (NOT_STATED: "does not state", "no mention of", "is
// not disclosed"). Sources are told apart by SITE: the link's host, without a leading `www.`, `m.`, `mobile.` or `amp.`
// (answer 5: by site is the careful reading). A site's date is the newest date among its counted findings: the search
// result's own published date, else the finding's (form.js publishedDayOf). An undated source counts as a source and is
// never fresh (answer 4). Fresh is counted back from the day the form finished.
//
// THE LEVEL (rule D).
//   thin       two counted sources or fewer; or the premise is `not_shown` or `stale`; or the link to the chosen stock
//              is not supported.
//   well       the premise is shown (or there is none to show: a ticker's form), the link is supported (or there is
//              none to support), at least four counted sources, two of them dated within 90 days and one within 30.
//   supported  everything else. An `unconfirmed` premise is not thin by itself and is never well supported (answer 6).
// A form with an input missing is thin, with the reason said, and never an error.

import { publishedDayOf } from '../sharedResearch/form.js';

export const EVIDENCE_VERSION = 'evidence-level/v0.1-provisional';
export const EVIDENCE_LEVELS = Object.freeze(['thin', 'supported', 'well']);
/** Thin at this many counted sources or fewer. */
export const EVIDENCE_THIN_SOURCES = 2;
/** Well supported needs this many counted sources, this many dated within 90 days, and this many within 30. */
export const EVIDENCE_WELL = Object.freeze({ sources: 4, within90: 2, within30: 1 });
/** Why a form is thin (stored with the row; no line names them in this build). */
export const EVIDENCE_THIN_REASONS = Object.freeze(['few_sources', 'premise_not_shown', 'premise_stale', 'link_not_supported', 'input_missing']);

/** A kept sentence that says its source leaves the thing out: such a finding is cited, and is not a source for it. */
export const NOT_STATED = /\b(?:does|do|did)\s+not\s+(state|say|specify|mention|name|identify|disclose|describe|indicate|detail|break\s+out|give|address|report|list|provide|quantify|confirm)\b|\b(?:no|without)\s+(mention|information|details?|indication|statement)\b|\bis\s+not\s+(stated|specified|mentioned|named|identified|disclosed)\b/i;

/** A link's site: its host in lower case, without a leading `www.`, `m.`, `mobile.` or `amp.`; null when it is no link. */
export function siteOf(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^(?:www|m|mobile|amp)\./, '') || null;
  } catch {
    return null;
  }
}

const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** The candidate the form chose, by its symbol; null when the choice is no candidate's (a ticker, a name from the context). */
const chosenCandidateOf = (form) => (form?.choice?.symbol ? (Array.isArray(form.candidates) ? form.candidates : []).find((c) => c?.symbol === form.choice.symbol) ?? null : null);

/** The finding ids the finished form cites, each once, in the order above. */
export function citedIdsOf(form) {
  const chosen = chosenCandidateOf(form);
  const fields = form?.fields ?? {};
  const ids = [
    form?.premise?.findingId, chosen?.findingId, chosen?.linkFindingId, fields.fact?.findingId, fields.fact?.citedFindingId,
    ...(Array.isArray(fields.wrongIf?.findingIds) ? fields.wrongIf.findingIds : []),
    ...(Array.isArray(fields.question?.findingIds) ? fields.question.findingIds : []),
    ...(Array.isArray(fields.peers?.items) ? fields.peers.items : []).map((p) => p?.findingId),
  ];
  return [...new Set(ids.filter((id) => typeof id === 'string' && id))];
}

/**
 * The form's counted sources, one for each cited finding that counts: `{ findingId, url, site, day }` (`day` null when
 * undated). `findings`: the form's research record's findings; `urls`: the searches this form ran, link → published
 * date (form.js searchedUrlsOf).
 */
export function countedSourcesOf({ form, findings, urls }) {
  const byId = new Map((Array.isArray(findings) ? findings : []).filter((f) => typeof f?.findingId === 'string').map((f) => [f.findingId, f]));
  const dates = urls instanceof Map ? urls : new Map();
  const out = [];
  for (const id of citedIdsOf(form)) {
    const f = byId.get(id);
    if (!f) continue;
    const url = f.source?.recordKind === 'retrieval' && typeof f.source.url === 'string' ? f.source.url : null;
    const site = url ? siteOf(url) : null;
    if (!site || NOT_STATED.test(String(f.fact ?? ''))) continue;
    out.push({ findingId: id, url, site, day: publishedDayOf(f, dates) });
  }
  return out;
}

/**
 * The counts: distinct sources by `keyOf` (the site), and of them how many are dated at all, within 90 days and within 30
 * days of `finishedDay`. A source's date is the newest among its findings.
 */
export function sourceTallyOf(sources, { finishedDay, keyOf = (s) => s.site } = {}) {
  const newest = new Map();
  for (const s of sources) {
    const key = keyOf(s);
    const had = newest.get(key);
    if (!newest.has(key) || (s.day !== null && (had === null || s.day > had))) newest.set(key, s.day);
  }
  let dated = 0;
  let within90 = 0;
  let within30 = 0;
  for (const day of newest.values()) {
    if (day === null || !isDay(finishedDay)) continue;
    dated += 1;
    const age = daysBetween(day, finishedDay);
    if (age <= 90) within90 += 1;
    if (age <= 30) within30 += 1;
  }
  return { sources: newest.size, dated, within90, within30 };
}

/** The premise as the level reads it: its stored state, or `not_applicable` when the form has none to show. */
export const premiseOf = (form) => (typeof form?.premise?.state === 'string' ? form.premise.state : 'not_applicable');

/**
 * The link from the idea to the chosen stock: supported when the candidate chosen carries a link finding; not supported
 * when a candidate was chosen without one, or the player took a name from the context (no link was looked for); not
 * applicable when the words or a ticker named the company, so there was no link to find.
 */
export function linkOf(form) {
  const by = form?.choice?.by;
  if (by === 'agent' || (by === 'player' && form.choice.fromContext !== true)) return chosenCandidateOf(form)?.linkFindingId ? 'supported' : 'not_supported';
  return by === 'player' ? 'not_supported' : 'not_applicable';
}

/** The level and why it is thin, from the counts, the premise and the link (rule D). */
export function levelOf({ sources, within90, within30, premise, link }) {
  const reasons = [];
  if (!(sources > EVIDENCE_THIN_SOURCES)) reasons.push('few_sources');
  if (premise === 'not_shown') reasons.push('premise_not_shown');
  if (premise === 'stale') reasons.push('premise_stale');
  if (link === 'not_supported') reasons.push('link_not_supported');
  if (reasons.length > 0) return { level: 'thin', reasons };
  const premiseOk = premise === 'shown' || premise === 'not_applicable';
  const linkOk = link === 'supported' || link === 'not_applicable';
  const well = premiseOk && linkOk && sources >= EVIDENCE_WELL.sources && within90 >= EVIDENCE_WELL.within90 && within30 >= EVIDENCE_WELL.within30;
  return { level: well ? 'well' : 'supported', reasons: [] };
}

/**
 * A finished form's evidence, as the row stores it: the version, the level, why it is thin, and every count the level
 * and its line rest on. `finishedDay`: the Eastern day the form finished. Never throws: an input that is missing or
 * unreadable gives a thin level with `input_missing`.
 */
export function evidenceOf({ form, findings, urls, finishedDay }) {
  const peers = Array.isArray(form?.fields?.peers?.items) ? form.fields.peers.items.length : 0;
  try {
    if (!form || typeof form !== 'object' || !Array.isArray(findings) || !isDay(finishedDay)) throw new TypeError('an input is missing');
    const tally = sourceTallyOf(countedSourcesOf({ form, findings, urls }), { finishedDay });
    const premise = premiseOf(form);
    const link = linkOf(form);
    return { version: EVIDENCE_VERSION, ...levelOf({ ...tally, premise, link }), ...tally, peers, premise, link };
  } catch {
    return { version: EVIDENCE_VERSION, level: 'thin', reasons: ['input_missing'], sources: 0, dated: 0, within90: 0, within30: 0, peers, premise: null, link: null };
  }
}
