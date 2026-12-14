// api/_utils/sharedResearch/formRoute.js
//
// Beta task 1.5 (a typed direction as a way in) — WHICH ROUTE A SENTENCE TAKES, pure. The read step's one model call
// (formPrompt.js buildFormReadSystemPrompt, no search) says which of four kinds the player's sentence is; code decides
// the route here and only ever tightens: the route is an idea unless every condition for another holds (build prompt
// section 3.2, and the plan's rulings of 13 Dec on how task 1.6's companiesNamedBy is read).
//
//   always an idea   the read failed, or its answer is not one code reads; the sentence holds an event word
//                    (eventWordOf) or a figure with a unit (percentsIn, FORM_FIGURE_WITH_UNIT)
//   direction        the model said so, its area words pass the honesty checks and fit FORM_AREA_WORDS_MAX, and
//                    companiesNamedBy finds no listed company named by strict, everyday or lower case (a company read
//                    only by `whole`, "waste management stocks", leaves the model's reading standing); the area words
//                    bring no figure and no listed company of their own, read the same way, save one the player's
//                    sentence names only by `whole` (the model repeating the player's phrase: the plan's ruling on Q4)
//   one_company      the model said so, companiesNamedBy finds exactly one listed company (by any reading, `whole`
//                    too), and it is the company the model gave
//   none             the model said so, with one of the three kinds, and no listed company is named by strict, everyday
//                    or lower case (the plan's "one more rule")
//
// The model's own reading is stored beside code's (`said`), as the premise keeps `stateSaid`, with the reason code
// overrode it (`overrode`), and everything companiesNamedBy returned (`named`, with `by`) whatever the route. The model's
// plain line is stored (`line`) and never shown; a none form shows only its fixed line (`shown`). Code reads the names
// by the list's own names, so the same sentence reads the same way in every form. Nothing here calls a model, reads a
// store or reads a clock: the route adds the call's step id, cost and times.

import { FORM_ROUTES, FORM_NONE_KINDS, FORM_AREA_WORDS_MAX, FORM_READ_WORDS_VERSION } from '../../../src/constants/sharedResearch.js';
import { gameUniverse } from './companies.js';
import { companiesNamedBy, companyOf, eventWordOf, percentsIn, wordsFailOf } from './form.js';
import { FORM_FIGURE_WITH_UNIT, FORM_NONE_LINES } from './formWords.js';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** The model's plain line is stored, never shown: kept to this many characters. */
const READ_LINE_MAX = 300;
/** The readings by which a named company moves a direction or a none reading to an idea (the plan's ruling, 13 Dec). */
export const NAMES_A_COMPANY = Object.freeze(['strict', 'everyday', 'lower case']);

/** The first figure with a unit in the player's words ("$10 billion", "40%"), as written or as a percent; else null. */
export function figureOf(text) {
  const s = String(text ?? '');
  const money = FORM_FIGURE_WITH_UNIT.exec(s);
  if (money) return clean(money[0]);
  const percents = percentsIn(s);
  return percents.length ? `${percents[0]}%` : null;
}

/** The route block of a read that could not run, or whose decision threw: an idea, as in any doubt. */
export function failedReadRouteOf(reason) {
  return {
    state: 'read', kind: 'idea', said: null, overrode: 'read_failed', failed: String(reason ?? 'read_failed'), named: [], eventWord: null, figure: null,
    area: null, company: null, noneKind: null, line: null, shown: null, wordsVersion: FORM_READ_WORDS_VERSION,
  };
}

/**
 * The route block when formRouteOf itself threw on a reply (the route answers 200 as an idea): the model's own reading
 * and the names the sentence holds are kept where they can be read (review DWA-9), so the measurement loses nothing.
 */
export function threwRouteOf({ sentence, turn, universe = gameUniverse }) {
  const route = failedReadRouteOf('route_threw');
  const said = turn?.ok === true && FORM_ROUTES.includes(turn.output?.reading) ? turn.output.reading : null;
  let named = [];
  try {
    named = companiesNamedBy(String(sentence ?? ''), { universe }).map(({ symbol, name, by }) => ({ symbol, name, by }));
  } catch {
    named = []; // the names stay unread: the route is an idea all the same
  }
  return { ...route, said, named };
}

/**
 * The route a sentence takes after its read step.
 * @param {{ sentence: string, turn: { ok: boolean, output?: object, reason?: string }|null, universe?: object }} p
 *   `turn`: the read call's result (modelTurn.js runTurn), null when no call was made; `universe`: the session's list
 * @returns {object} the route block: { state: 'read', kind, said, overrode, failed, named, eventWord, figure, area,
 *   company, noneKind, line, shown, wordsVersion }
 */
export function formRouteOf({ sentence, turn, universe = gameUniverse }) {
  const text = String(sentence ?? '');
  const named = companiesNamedBy(text, { universe }).map(({ symbol, name, by }) => ({ symbol, name, by }));
  const output = turn?.ok === true && turn.output && typeof turn.output === 'object' && !Array.isArray(turn.output) ? turn.output : null;
  const said = output && FORM_ROUTES.includes(output.reading) ? output.reading : null;
  const failed = output ? null : turn ? (turn.ok === true ? 'unparseable_output' : String(turn.reason ?? 'read_failed')) : 'no_call';
  const base = {
    state: 'read', said, failed, named, eventWord: eventWordOf(text), figure: figureOf(text), area: null, company: null, noneKind: null,
    line: clean(output?.plain).slice(0, READ_LINE_MAX) || null, shown: null, wordsVersion: FORM_READ_WORDS_VERSION,
  };
  const idea = (overrode) => ({ ...base, kind: 'idea', overrode });
  if (!output) return idea('read_failed');
  if (!said) return idea('unrecognised');
  if (said === 'idea') return idea(null);
  // always an idea: an event word, or a figure with a unit (code only tightens)
  if (base.eventWord) return idea('event_word');
  if (base.figure) return idea('figure');
  if (said === 'one_company') {
    // exactly one listed company named, by any reading, and the one the model gave: its company as companyOf resolves it,
    // and its name as companiesNamedBy reads it ("Apple" names AAPL on the research list, where companyOf finds several
    // names that begin so) — together exactly that one symbol, or an idea
    if (named.length !== 1) return idea('company_count');
    const givenName = clean(output.company?.name);
    const given = new Set([
      companyOf(output.company ?? {}, { universe }).symbol,
      ...(givenName ? companiesNamedBy(givenName, { universe }) : []).map((n) => n.symbol),
    ].filter(Boolean));
    if (given.size !== 1 || !given.has(named[0].symbol)) return idea('company_mismatch');
    return { ...base, kind: 'one_company', overrode: null, company: { symbol: named[0].symbol, name: named[0].name } };
  }
  // direction and none: a company named by strict, everyday or lower case makes it an idea; `whole` alone does not
  if (named.some((n) => NAMES_A_COMPANY.includes(n.by))) return idea('names_company');
  if (said === 'direction') {
    const area = clean(output.area);
    if (!area) return idea('unrecognised');
    if (area.length > FORM_AREA_WORDS_MAX || wordsFailOf(area)) return idea('area_words');
    // the model's area words bring no figure and no listed company of their own: the player named none by strict,
    // everyday or lower case, or the sentence would be an idea by now (review DWA-6; a tightening, rule 5). A company
    // the area words read by strict, everyday or lower case counts, as in the player's sentence, unless the sentence
    // already names it only by `whole`: then the model has only repeated the player's phrase ("quantum computing
    // stocks", area "Quantum Computing"), and the direction stands (the plan's ruling on Q4, 14 Dec)
    const repeated = (n) => named.some((p) => p.symbol === n.symbol && p.by === 'whole');
    if (figureOf(area) || companiesNamedBy(area, { universe }).some((n) => NAMES_A_COMPANY.includes(n.by) && !repeated(n))) return idea('area_words');
    return { ...base, kind: 'direction', overrode: null, area };
  }
  if (!FORM_NONE_KINDS.includes(output.noneKind)) return idea('unrecognised');
  return { ...base, kind: 'none', overrode: null, noneKind: output.noneKind, shown: FORM_NONE_LINES[output.noneKind] };
}
