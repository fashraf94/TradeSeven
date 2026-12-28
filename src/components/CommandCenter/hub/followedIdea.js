// src/components/CommandCenter/hub/followedIdea.js
//
// Monitoring in tabs — A FOLLOWED PLAN'S IDEA AND ITS SHORT NAME, IN ONE PLACE. The screens ask here, and nowhere else, which sentence stands
// for a plan's idea, which of the player's own words may be quoted for a part that has no source, and what a stock is called in a sentence.
//   - The heading is `row.idea`, the plan's stored line. The words are `row.direction`, the player's own. Both are the row's, so the panel sends neither.
//   - The short name is the guide's rule (hub/guideModel.js stockOf), written out here because the guide's files may not be read while the guide is
//     off (portfolioHub.flagOffBundle.test.js). followedIdea.test.js holds the two equal.
// THE SEAM FOR "PLAIN PLAN IDEAS", PART A (the go of Dec 27, 2026, section 1.3): once that build is on main, `ideaOf` reads its opening sentence and
// the quoted half of it, and the short name is its own function's. Nothing outside this file changes with it.
// Pure: no React, clock, storage or read.

/** What a company's whole name can end in that nobody says: its legal form, and the kind of its share (hub/guideModel.js says why each is here). */
const FORM = /[\s,]+(?:inc\.?|incorporated|corp\.?|corporation|co\.?|company|ltd\.?|limited|p\.?l\.?c\.?|llc|l\.?p\.?|[nb]\.?v\.?|s\.?p\.?a\.?|s\.?a\.?(?:a|b\.?(?:\s+de\s+c\.?v\.?)?)?|s\/a|a\/?s|asa|oyj|ag|se|pbc|tbk|pt|national\s+association|\((?:the|cayman|persero)\))$/i;
const SHARE = /(?:[\s,]+(?:(?:(?:class|series)\s+)?[a-c]|(?:common|ordinary|capital)\s+(?:stock|shares?)|(?:american\s+)?deposit[ao]ry\s+(?:shares?|receipts?)|new\s+york\s+registry\s+shares|ad[rs]|drc|snats|sponsored|rep\s+\d+|ord|pref|units?|bats|(?:inc\.?|corporation)\s+series\s+[a-c]\s.+)|\s*&|\s+and|\s+-)$/i;
const SAID_WHOLE = /^(?:southern\s+co(?:\.|mpany)?|(?:news|pool)\s+corp(?:\.|oration)?|people\s+inc(?:\.|orporated)?|tmc\s+the\s+metals\s+company)$/i;

/** A company by its whole name, or by its symbol: a plan's own, or one around it. */
export const companyOf = (of) => of.name ?? of.symbol;

/** The same company as a sentence says it, by its short name: "Home Depot" for "The Home Depot, Inc.". */
export function stockOf(of) {
  const whole = companyOf(of);
  let short = whole.trim().replace(/^(?:the|joint\s+stock\s+company)\s+/i, '');
  while ((FORM.test(short) || SHARE.test(short)) && !SAID_WHOLE.test(short)) short = short.replace(FORM, '').replace(SHARE, '').trim();
  return short || whole;
}

/**
 * The plan's idea as the screens draw it.
 * @returns {{ heading: string|null, words: string|null }}  the sentence that stands for the idea, and the player's own words, or null for none
 */
export const ideaOf = (row) => ({ heading: row.idea || null, words: row.direction || null });

/**
 * The player's own words in quotes, as the end of a sentence: their own last mark is kept, so the sentence never ends in two, and words
 * without one get the sentence's full stop after the quote.
 */
export function quotedEnd(words) {
  const said = words.trim();
  return /[.!?…]$/.test(said) ? `"${said}"` : `"${said}".`;
}
