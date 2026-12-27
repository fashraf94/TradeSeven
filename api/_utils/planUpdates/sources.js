// api/_utils/planUpdates/sources.js
//
// Monitoring in tabs, the server half, Part C — THE SOURCES A PLAN'S RESEARCH COUNTED, one a site, and the evidence level
// stored beside them. Pure: reader.js reads the plan's own research session and its record and hands both in.
//
// THE COUNT IS THE LEVEL'S OWN. Which findings count, and what a site is, are directionPlans/evidence.js
// countedSourcesOf's, asked again over the same form, record and searches the level was worked out from. So the list is
// as long as the count stored with the level (sources.test.js). A plan alone cannot give it: it keeps no search's date
// and no finding's own words.
//
// ONE A SITE, as the level counts them: the site, one link of it with that page's day, and which parts of the idea it was
// cited for. The link and the day are of the site's newest counted page, the first cited of them on a tie.
//
// NEVER "FOR" OR "AGAINST": nothing stored says which way a source points, so nothing here does.

import { EVIDENCE_LEVELS, SOURCE_PARTS } from './model.js';
import { countedSourcesOf, resultDaysOf } from './source.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const listOf = (v) => (Array.isArray(v) ? v : []);

/**
 * The findings each part of the idea cites, by the part. directionPlans/evidence.js citedIdsOf reads the same places as
 * one list, with no parts; sources.test.js holds the two to the same ids, one place at a time.
 */
function citedBy(form) {
  const chosen = form.choice?.symbol ? listOf(form.candidates).find((c) => c?.symbol === form.choice.symbol) : null;
  const { fact, wrongIf, question, peers } = isObject(form.fields) ? form.fields : {};
  return {
    premise: [form.premise?.findingId],
    company: [chosen?.findingId],
    link: [chosen?.linkFindingId],
    fact: [fact?.findingId, fact?.citedFindingId],
    wrong_if: listOf(wrongIf?.findingIds),
    question: listOf(question?.findingIds),
    peers: listOf(peers?.items).map((p) => p?.findingId),
  };
}

/**
 * The counted sources, one a site, in the order the idea cites them: `{ site, url, day, parts }`. Null when the session
 * holds no form or its record could not be read: that is not "no sources".
 */
export function sourcesOf({ session, record }) {
  const form = session?.form;
  if (!isObject(form) || !Array.isArray(record?.findings)) return null;
  const counted = countedSourcesOf({ form, findings: record.findings, urls: resultDaysOf(session, []) });
  const cited = citedBy(form);
  return [...new Set(counted.map((s) => s.site))].map((site) => {
    const pages = counted.filter((s) => s.site === site);
    const days = pages.map((p) => p.day).filter((d) => d !== null).sort();
    const newest = days.length === 0 ? pages[0] : pages.find((p) => p.day === days.at(-1));
    return { site, url: newest.url, day: newest.day, parts: SOURCE_PARTS.filter((part) => pages.some((p) => cited[part].includes(p.findingId))) };
  });
}

/** The evidence level stored when the research was finished, or null when the session holds none this build can read. */
export function storedLevelOf(session) {
  const level = session?.planRow?.evidence?.level;
  return EVIDENCE_LEVELS.includes(level) ? level : null;
}
