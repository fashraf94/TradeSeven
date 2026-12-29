// src/constants/companyShortName.js
//
// A COMPANY'S SHORT NAME, AS A SENTENCE SAYS IT: "Home Depot" for "The Home Depot, Inc.". THE SERVER'S COPY of the rule the screens
// keep in src/components/CommandCenter/hub/planBoardModel.js (stockOf): the plain lines (api/_utils/plainLines/) name a plan's company
// by it, so the company's name in a plain line is the name the screen says beside it.
//
// WHY A COPY: the hub loads nothing outside its own folder but the files its guard lists by name
// (commandCenterHub.mount.guard.test.js), and the server cannot load a screen file. So the rule stands in both places, and
// companyShortName.test.js holds the two to the same letters and the same answers: a change to one alone turns it red.
// Plain plan ideas, Part B (the go of 27 Dec 2026). Reads only its argument. No clock, no I/O, no imports.

/**
 * What a company's whole name can end in that nobody says: its legal form (here or in another country), and the kind of its share, in the ways the
 * lists the names come from write them. The server takes these off to look for a company in a text (api/_utils/sharedResearch/companies.js
 * coreNameOf, sessionUniverse.js SHARE_TAIL), and "Group", "Holding" and ".com" with them. Those can be a part of the name people say (Match Group,
 * On Holding, Trip.com), so here they stay.
 */
const FORM = /[\s,]+(?:inc\.?|incorporated|corp\.?|corporation|co\.?|company|ltd\.?|limited|p\.?l\.?c\.?|llc|l\.?p\.?|[nb]\.?v\.?|s\.?p\.?a\.?|s\.?a\.?(?:a|b\.?(?:\s+de\s+c\.?v\.?)?)?|s\/a|a\/?s|asa|oyj|ag|se|pbc|tbk|pt|national\s+association|\((?:the|cayman|persero)\))$/i;
const SHARE = /(?:[\s,]+(?:(?:(?:class|series)\s+)?[a-c]|(?:common|ordinary|capital)\s+(?:stock|shares?)|(?:american\s+)?deposit[ao]ry\s+(?:shares?|receipts?)|new\s+york\s+registry\s+shares|ad[rs]|drc|snats|sponsored|rep\s+\d+|ord|pref|units?|bats|(?:inc\.?|corporation)\s+series\s+[a-c]\s.+)|\s*&|\s+and|\s+-)$/i;
/** The names whose legal form people say as well: what is left without it is no name of the company ("News", "People", "TMC the metals"). */
const SAID_WHOLE = /^(?:southern\s+co(?:\.|mpany)?|(?:news|pool)\s+corp(?:\.|oration)?|people\s+inc(?:\.|orporated)?|tmc\s+the\s+metals\s+company)$/i;

/** A company's whole name as a sentence says it; the whole name when nothing of it is left. */
export function shortNameOf(whole) {
  let short = whole.trim().replace(/^(?:the|joint\s+stock\s+company)\s+/i, '');
  while ((FORM.test(short) || SHARE.test(short)) && !SAID_WHOLE.test(short)) short = short.replace(FORM, '').replace(SHARE, '').trim();
  return short || whole;
}
