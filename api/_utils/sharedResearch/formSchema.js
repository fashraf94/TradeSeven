// api/_utils/sharedResearch/formSchema.js
//
// The research form, slice A (beta task 1.2) — WHAT EACH FORM STEP ASKS THE MODEL FOR (structured outputs). One schema
// per step kind, each small: a one-for-all schema was refused by the API ("the compiled grammar is too large"; memory
// note structured-outputs-union-limit), and the per-goal schemas that compiled had at most 9 objects, 7 arrays and 15
// unions. formSchema.test.js pins each schema's size under those numbers. Limits live in the descriptions; the form's
// checks (form.js) enforce them.
//
//   find   pass 1, step one: the money flow, the premise (its claim, an event or a condition, and its state), up to
//          three candidates (each with what it sells, whether it gains or loses if the idea is right, and one link,
//          or no link yet: the link step searches for it), the names kept as context, and the plain line
//   link   pass 1, step two (only when a candidate's link is not yet supported): one link per such candidate, with
//          whether it gains or loses
//   fill   pass 2: the five fields' parts the model writes (the question, the fact's finding, the wrong-if, the peers
//          and what to check); never a date for the check
//   retry  pass 2's held-back step: the fill without new findings (no search runs)
//
// Beta task 1.5 adds two, kept outside FORM_SCHEMAS (below): `read`, a sentence form's first request (no search), and
// `area`, a direction's first step in place of find.

import {
  RELATIONSHIP_ROLES, FORM_WRONG_IF_CHECKS, FORM_PRICE_MOVE_PERCENTS, FORM_PRICE_DIRECTIONS, FORM_PEER_RELATIONS, FORM_STEP_FINDINGS_MAX,
  FORM_FINDING_FACT_CHARS, FORM_MODEL_CONTEXT_MAX, FORM_PREMISE_CLAIMS, FORM_ROUTES, FORM_NONE_KINDS, FORM_AREA_WORDS_MAX,
} from '../../../src/constants/sharedResearch.js';

/** The finding kinds a form step may write: the step's own, less `inference` (a form field rests on a source). */
export const FORM_FINDING_KINDS = Object.freeze(['coverage', 'release', 'earnings_fact', 'product', 'relationship']);
export const PREMISE_STATES = Object.freeze(['shown', 'not_shown', 'stale', 'not_applicable']);
/**
 * The states a stored premise may hold: the model's four, and `unconfirmed`, which code alone sets (a condition no
 * dated source of this session shows: it stands as the player's own observation and does not stop the form).
 */
export const FORM_PREMISE_STATES = Object.freeze([...PREMISE_STATES, 'unconfirmed']);
/**
 * Whether the player's idea being right brings a company more sales (the second repair round, the founder's answer to
 * Q-B): each candidate of the find step and each link entry of the link step carries it. Only a company that gains is
 * a candidate (form.js passOneOf).
 */
export const FORM_IF_RIGHT = Object.freeze(['gains', 'loses']);
const IF_RIGHT = { type: 'string', enum: [...FORM_IF_RIGHT], description: 'gains: the idea being right brings this company more sales. loses: the sentence describes it losing customers, share or sales.' };

const str = (description) => ({ type: 'string', description });
const nullable = (t) => ({ anyOf: [t, { type: 'null' }] });
const obj = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const arr = (items, description) => ({ type: 'array', description, items });

const FINDINGS = arr(obj({
  tempId: str('Your own id for this finding in this answer, e.g. "t1".'),
  kind: { type: 'string', enum: [...FORM_FINDING_KINDS] },
  fact: str(`One fact a search item states, in your own words, at most ${FORM_FINDING_FACT_CHARS} characters. No ticker outside the list.`),
  symbol: nullable(str('The symbol, only from the list you were given; otherwise null.')),
  company: nullable(str('The company the fact is about, in words; null when it is about no one company.')),
  item: nullable({ type: 'integer', description: "The number of this step's search item that states the fact. A fact no item states is not written." }),
  date: nullable(str("The fact's own date, YYYY-MM-DD, when the item states one; else null.")),
}), `At most ${FORM_STEP_FINDINGS_MAX} new findings, each one fact from this step's search items.`);

const NAMED = obj({ name: str('The company, in words.'), symbol: nullable(str('Its symbol, only from the list; otherwise null.')) });

/** Pass 1, step one. */
export const FORM_FIND_SCHEMA = Object.freeze(obj({
  flow: obj({
    payers: arr(NAMED, 'Every company the player\'s sentence shows spending or buying, and the listed members of a group it names. One hop only.'),
    bought: str('What the payers are buying, in a few words.'),
    paid: arr(NAMED, 'Who is paid for it: the companies that sell it.'),
  }),
  premise: obj({
    claim: { type: 'string', enum: [...FORM_PREMISE_CLAIMS] },
    state: { type: 'string', enum: [...PREMISE_STATES] },
    ref: nullable(str('The finding (tempId or id) that shows the event or figure, or shows it is old; else null.')),
    line: str('One sentence on whether a source shows the event or figure in the player\'s sentence.'),
  }),
  findings: FINDINGS,
  candidates: arr(obj({
    name: str('The company, in words.'),
    symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
    role: { type: 'string', enum: [...RELATIONSHIP_ROLES] },
    sells: str('What it sells into the idea and who pays for it, one sentence, at most 200 characters.'),
    ifRight: IF_RIGHT,
    link: nullable(str('The tempId of a finding from this step, or the id of a finding on the record, that shows this one company\'s link; null when no item names it yet (the next step searches for it).')),
  }), 'At most 3 companies that get paid if the idea is right: each one gains if it is right.'),
  context: arr(obj({
    name: str('The company, in words.'),
    symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
    why: str('One line: why it is context, not a candidate, at most 200 characters.'),
  }), `At most ${FORM_MODEL_CONTEXT_MAX} companies named or found that are not candidates (buyers, partners, competitors, companies off the list).`),
  plain: str('One or two plain sentences on what this search shows. If no company on the list is paid, say so plainly.'),
}));

/** Pass 1, step two. */
export const FORM_LINK_SCHEMA = Object.freeze(obj({
  findings: FINDINGS,
  links: arr(obj({
    name: str('The candidate, in words, as named before.'),
    symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
    sells: str('What it sells into the idea and who pays for it, one sentence, at most 200 characters.'),
    ifRight: IF_RIGHT,
    link: str('The tempId of a finding from this step, or the id of a finding on the record, that shows this one company\'s link.'),
  }), 'One link for each candidate named in the request.'),
  plain: str('One or two plain sentences on what this search shows.'),
}));

const WRONG_IF = nullable(obj({
  text: str('The condition, written to follow "It\'s wrong if", at most 200 characters. No price target.'),
  check: { type: 'string', enum: [...FORM_WRONG_IF_CHECKS] },
  direction: nullable({ type: 'string', enum: [...FORM_PRICE_DIRECTIONS] }),
  percent: nullable({ type: 'integer', enum: [...FORM_PRICE_MOVE_PERCENTS] }),
  date: nullable(str('date check only: the day, YYYY-MM-DD, after today.')),
  figure: nullable(str('figure check only: the reported number, as a cited finding writes it.')),
  refs: arr({ type: 'string' }, 'The finding ids or tempIds it rests on.'),
}));
const PEERS = arr(obj({
  name: str('The company, in words.'),
  symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
  relation: { type: 'string', enum: [...FORM_PEER_RELATIONS] },
  why: str('One sentence: how it moves the chosen stock, at most 200 characters.'),
  ref: str('The tempId or finding id of the finding that shows its link: it names this stock and the chosen one.'),
}), 'Two or three stocks on the list.');
const FILL_PARTS = {
  question: nullable(str("The player's observation as one testable question, one sentence ending with ?, 20 to 140 characters.")),
  fact: nullable(str('The tempId or finding id of one dated fact about the chosen stock, from a search item.')),
  wrongIf: WRONG_IF,
  peers: PEERS,
  whatToCheck: nullable(str('What will be checked on the next check day, one sentence, at most 200 characters. Never a date or a day.')),
  plain: str('One or two plain sentences on what this step found.'),
};

/** Pass 2. */
export const FORM_FILL_SCHEMA = Object.freeze(obj({ findings: FINDINGS, ...FILL_PARTS }));
/** Pass 2's held-back step: no search ran, so no new finding. */
export const FORM_RETRY_SCHEMA = Object.freeze(obj({ ...FILL_PARTS }));

export const FORM_SCHEMAS = Object.freeze({ find: FORM_FIND_SCHEMA, link: FORM_LINK_SCHEMA, fill: FORM_FILL_SCHEMA, retry: FORM_RETRY_SCHEMA });
export const FORM_STEP_KINDS = Object.freeze(Object.keys(FORM_SCHEMAS));
/** The kinds that run a search (the retry never searches — ruling R1). */
export const SEARCHING_KINDS = Object.freeze(['find', 'link', 'fill']);

// ── beta task 1.5: the read step and the area step ──────────────────────────────────────────────────────────────────
// Kept outside FORM_SCHEMAS, so FORM_STEP_KINDS and SEARCHING_KINDS (pinned in formPrompt.test.js) stay as they are.

/**
 * The read step (no search): which of four kinds the player's sentence is, the area of a direction, the company of a
 * one_company reading, the kind of a none reading, and one plain line, which is stored and never shown.
 */
export const FORM_READ_SCHEMA = Object.freeze(obj({
  reading: { type: 'string', enum: [...FORM_ROUTES] },
  area: nullable(str(`direction only: the area or theme to look in, in a few plain words, at most ${FORM_AREA_WORDS_MAX} characters; otherwise null.`)),
  company: nullable(obj({
    name: str('The company, in words.'),
    symbol: nullable(str('Its symbol when the player wrote it; otherwise null.')),
  })),
  noneKind: nullable({ type: 'string', enum: [...FORM_NONE_KINDS] }),
  plain: str('One plain sentence on how you read the player\'s words.'),
}));

const AREA_IF_RIGHT = { type: 'string', enum: [...FORM_IF_RIGHT], description: 'gains: growth in this area brings this company more sales. loses: it is losing customers, share or sales in this area.' };

/**
 * A direction's first step, in place of find: no flow and no premise. The area's companies it found (the field keeps its
 * name, `sellers`: by name, a symbol only from the list), up to three candidates, the names kept as context, and the
 * plain line. Code reads the sellers as the paid side only for a context name's reason and for the honest end (the
 * plan's ruling on Q-C).
 * Words version 2 (the plan's ruling, 24 Dec 2026): the descriptions ask for the area's companies, the ones whose own
 * business the area names, as the step's lines do (formPrompt.js). Only descriptions changed: the fields, the two roles
 * and every type are as before.
 */
export const FORM_AREA_SCHEMA = Object.freeze(obj({
  findings: FINDINGS,
  sellers: arr(NAMED, 'Every one of the area\'s companies the search shows, the companies whose own business the area names: by name, with its symbol only from the list. A company that runs the business the area names belongs here, never among the area\'s buyers.'),
  candidates: arr(obj({
    name: str('The company, in words.'),
    symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
    role: { type: 'string', enum: [...RELATIONSHIP_ROLES] },
    sells: str('What it sells and who pays it, one sentence, at most 200 characters.'),
    ifRight: AREA_IF_RIGHT,
    link: nullable(str('The tempId of a finding from this step, or the id of a finding on the record, that shows this one company\'s link; null when no item names it yet (the next step searches for it).')),
  }), 'At most 3 of the area\'s companies on the list: each one gains as the area grows. Never a company that sells goods, equipment, software or services to the area\'s businesses, unless the area\'s own words name supplying.'),
  context: arr(obj({
    name: str('The company, in words.'),
    symbol: nullable(str('Its symbol, only from the list; otherwise null.')),
    why: str('One line: why it is context, not a candidate, at most 200 characters.'),
  }), `At most ${FORM_MODEL_CONTEXT_MAX} companies named or found that are not candidates (companies that sell to the area's businesses, unless the area's own words name supplying; customers; partners; companies off the list). Never a company in the business the area names as a buyer of the area.`),
  plain: str('One or two plain sentences on what this search shows. If none of the area\'s companies is on the list, say so plainly.'),
}));
