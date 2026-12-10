// api/_utils/sharedResearch/thesisSchema.js
//
// Shared Research — THE BUILDER TURN'S SCHEMA AND ITS VALIDATOR (Amendment B
// §B4.2; §B10 S-B3; K-4).
//
// ONE SCHEMA PER GOAL (the founder's S-1/S-2, Nov 17): each goal's schema holds
// `reply` (its description still says 600 characters; the server cuts the
// model's reply at 320 — §B13 T-3) plus only what that goal may land (ACCEPTS,
// the rule the validator enforces), with B1's `findings` and the builder's
// `companies` where S-1 lists them; B1's `summary`, `lines` and `nextAction`
// are gone. Builder companies drop `claim` and `openRef` (the card's why
// replaces the ledger's claims). A research goal's pick is a value and one
// reason; the reasons with refs exist only in the `pick` goal's schema (§B10
// S-B3). `direction` is asked in the schema of the research goal the card
// would offer next (turnShapeOf), or with findings and companies only.
//
// validateBuildTurn(output, ctx) runs in two halves:
//   1. B1's validator (stepSchema.validateStepTurn) on the turn's reply,
//      findings and companies, unchanged. ONLY its rules can fail the step: a
//      failure there is the step's failure, as on a ledger turn.
//   2. The proposals, against the record as this turn leaves it. A proposal
//      that breaks a rule is DROPPED with a note (`dropped:<what>:<rule>`) —
//      never the step's findings (K-4, the B1 `summaryWithheld` precedent):
//        rule 1  a reason counts only when every ref resolves to a current,
//                Source-backed finding and at least one is about that name (§B12
//                W-10); a name with no surviving
//                reason makes the why proposal incomplete (stored, not
//                confirmable; the reply names the company — SQ-3)
//        rule 2  the point against needs a current finding, else none
//        rule 3  every written line passes B1's forbidden patterns, the
//                stray-ticker scan and the number rule (a number must sit in a
//                Source-backed finding the line cites); and no line promises a
//                service (B1's KB check, here on every builder turn)
//        rule 4  a wrong-if option that names a price is dropped
//        rule 5  a names pick or proposal names only supported companies
//        rule 6  the `pick` goal cites only findings already on the record
//      Each goal lands only its own proposals; the rest are ignored with a note.
//   Amendment C (B7a) K-7: `find_against` lands the point against on a set why
//      (rules 2 and 3, as the why's own point against), wrong-if options (rules 3
//      and 4) and a wrong-if pick. When its point against is dropped or comes back
//      empty, the reply is replaced by NO_AGAINST_LINE.
// When the goal's own proposal is dropped whole, the reply is replaced by a
// plain line that says what landed (never a false sentence).

import { currentFindingsOf } from '../researchRecords/model.js';
import { ADOPTABLE_HORIZONS, PICK_PARTS, THESIS_PARTS, THESIS_LIMITS as L } from '../../../src/constants/sharedResearch.js';
import { STEP_SCHEMA, validateStepTurn, sentencesOf, promisesService, ACRONYMS, INDEX_NAMES, excusingUniverseOf, removalUnitsOf } from './stepSchema.js';
import { gameUniverse, companiesOf, resolveSymbol, isSameCompany, nameAsTickerOf, namesCompany } from './companies.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { NAMES_A_PRICE, lineFailOf, builderWordingOf } from './thesisWords.js';
import { applyProposals, cardContextOf } from './thesis.js';

export { NAMES_A_PRICE };

/**
 * The model's own reply, at most (§B13 T-3): cut at a sentence's end at 320 characters — the rule asks for two short
 * sentences, about 280. The server's own lines (the replaced reply, the dead-end line, the unsourced line) may take
 * the whole to THESIS_LIMITS.reply (600), as before. Kept here, not in THESIS_LIMITS: that module ships in the client.
 * The schema's description text is unchanged (no recompile).
 */
export const MODEL_REPLY_MAX = 320;

// ── the schemas (structured outputs: every object closed, every key required, nullable through anyOf) ──
//
// The API compiles a request's schema into a grammar. One schema holding every goal's proposals did not compile — the
// API's own words, Nov 17: "The compiled grammar is too large, which would cause performance issues." So each goal is
// asked in its own schema (S-1): `reply`, B1's `findings` (not for `pick`, which makes no search), the builder's
// `companies` (verify_source, map_segments, find_names, and `direction` with nothing else on offer), and the proposal
// fields that goal may land (ACCEPTS). Three "none" values stay an EMPTY STRING rather than null — the theme
// suggestion, a reason's symbol and the point against's text; the validator reads an empty string and a null alike.
// Every schema's size is pinned in thesisSchema.test.js at what compiled live (S-5).

const str = (description) => ({ type: 'string', description });
const nullable = (t) => ({ anyOf: [t, { type: 'null' }] });
const obj = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const refs = (description) => ({ type: 'array', items: { type: 'string' }, description });

const REPLY = str('Two or three plain sentences: what this step found and what it proposes for the card. At most 600 characters.');
const B1_COMPANY = STEP_SCHEMA.properties.companies.items.properties;
/** The builder's companies (S-2): B1's company without `claim` and `openRef` — the card's why replaces the ledger's claims. */
const COMPANIES = Object.freeze({
  type: 'array',
  description: STEP_SCHEMA.properties.companies.description,
  items: obj({ companyName: B1_COMPANY.companyName, symbolCandidate: B1_COMPANY.symbolCandidate, role: B1_COMPANY.role, relationshipRef: B1_COMPANY.relationshipRef }),
});
/** Each proposal field's schema. `pick` here is a research goal's: a value and one reason (S-2). */
const FIELD = Object.freeze({
  themeSuggestion: str('A theme for the thesis in a short phrase (at most 80 characters), only when the card has no theme; else an empty string.'),
  segments: {
    type: 'array',
    description: 'Two to five segments of the theme.',
    items: obj({
      label: str('The segment, at most 60 characters.'),
      line: str('One line saying what it covers, at most 120 characters.'),
      refs: refs('The finding ids or tempIds that back it; empty when it is your own reasoning.'),
    }),
  },
  why: nullable(obj({
    shared: str('The reason the names share, as a clause that follows "because" (at most 160 characters).'),
    reasons: {
      type: 'array',
      description: 'One reason per name, resting on Source-backed findings about that company.',
      items: obj({
        companyName: str('The company, in words.'),
        symbolCandidate: str('Its symbol, from the names on the card; an empty string when you do not know it.'),
        text: str('The reason, at most 200 characters.'),
        refs: refs('The Source-backed finding ids or tempIds about this company it rests on.'),
      }),
    },
    against: obj({
      text: str('The strongest point against, at most 240 characters; an empty string when you found none.'),
      refs: refs('The finding ids or tempIds it rests on.'),
    }),
  })),
  wrongIfOptions: {
    type: 'array',
    description: 'Up to three ways the thesis could be proved wrong, each a business condition, never a price.',
    items: obj({ text: str('A clause that follows "It\'s wrong if", at most 160 characters.'), refs: refs('The finding ids or tempIds it rests on, if any.') }),
  },
  timeFramePick: nullable(obj({
    horizon: { type: 'string', enum: [...ADOPTABLE_HORIZONS] },
    reason: str('Why it fits the why, at most 140 characters.'),
  })),
  pick: nullable(obj({
    value: str('Your choice exactly as the card writes it: a segment label, the symbols separated by commas, or a wrong-if option.'),
    reason: str('Your reason in one line, at most 140 characters.'),
  })),
  // Amendment C K-7: find_against's own field — never nullable; "none found" is the empty text with empty refs
  against: obj({
    text: str('The strongest sourced point against the why, at most 240 characters; an empty string when you found none.'),
    refs: refs('The finding ids or tempIds it rests on; empty when you found none.'),
  }),
});
/** The `pick` goal's pick (§B10 S-B3): its value, one line, and two or three reasons, each with the record findings it rests on. */
const PICK_GOAL_PICK = nullable(obj({
  value: str('Your choice exactly as the card writes it: a segment label, the symbols separated by commas, a wrong-if option, or a time frame.'),
  reason: str('Your reason in one line, at most 140 characters.'),
  reasons: {
    type: 'array',
    description: 'Two or three reasons, each tied to findings already on the record or given as your reasoning (refs empty).',
    items: obj({ text: str('One reason, at most 140 characters.'), refs: refs('The record finding ids it rests on; empty for your reasoning.') }),
  },
}));

// ── what each goal may land ───────────────────────────────────────────────────

export const PROPOSAL_FIELDS = Object.freeze(['themeSuggestion', 'segments', 'why', 'wrongIfOptions', 'timeFramePick', 'pick', 'against']);
const ACCEPTS = Object.freeze({
  verify_source: ['themeSuggestion'],
  map_segments: ['themeSuggestion', 'segments', 'pick'],
  find_names: ['pick'],
  build_why: ['why', 'wrongIfOptions', 'timeFramePick', 'pick'],
  pick: ['pick'],
  direction: [], // with nothing else on offer; otherwise it is asked, and lands, as the next research goal (turnShapeOf)
  find_against: ['against', 'wrongIfOptions', 'pick'], // Amendment C K-7: its pick is for the wrong-if
});
/**
 * strengthen is offered only on a part the player has set, so it asks for evidence, never a pick (§B12 Q-1 (a)): a
 * pick or a time-frame pick could never land there. It may revise a set part's proposal — the map, the why, the options.
 */
const STRENGTHEN_ACCEPTS = Object.freeze({
  theme: [], segment: ['segments'], names: [], why: ['why'], wrongIf: ['wrongIfOptions'], timeFrame: [],
});
/** The proposals a goal lands (each turn works on the goal it was given and on nothing else — rulebook §6). */
export const acceptsOf = (goal, part) => (goal === 'strengthen' ? (STRENGTHEN_ACCEPTS[part] ?? []) : (ACCEPTS[goal] ?? []));
/** The part a pick is for: the goal's own, or the request's part (pick, strengthen) — the server's, never the model's. */
const pickPartOf = (goal, part) => ({ map_segments: 'segment', find_names: 'names', build_why: 'wrongIf', find_against: 'wrongIf' }[goal] ?? (goal === 'pick' || goal === 'strengthen' ? part : null));
/** The proposal a goal is FOR: when it is dropped whole, the reply cannot stand (K-4). */
const MAIN = Object.freeze({ map_segments: 'map', build_why: 'why', pick: 'pick', find_against: 'against' });
/** The output field each main proposal comes from. */
const MAIN_FIELD = Object.freeze({ map: 'segments', why: 'why', pick: 'pick', against: 'against' });
/** The goals whose schema carries the builder's companies (S-1). */
const WITH_COMPANIES = Object.freeze(['verify_source', 'map_segments', 'find_names', 'direction']);

/**
 * The goal and part a turn is asked in (S-1): its own; for `direction`, the research goal the card would offer next
 * (the first offered that is neither `direction` nor `pick`, which makes no search), or `direction` itself — findings
 * and companies only — when none is; at the dead end, `find_names` (§B12 Q-2). `offered`: offeredGoalsOf(card, ctx) and
 * `deadEnd`: blockedNow(card, ctx), both read at the step's admission.
 */
export function turnShapeOf({ goal, part = null }, offered = [], { deadEnd = false } = {}) {
  if (goal !== 'direction') return { goal, part: goal === 'strengthen' || goal === 'pick' ? part : null };
  // §B12 Q-2 (b): at the dead end (thesis.js blockedNow), a direction step is asked as find_names — the goal the dead end
  // withholds — so a company it sources comes with its role and a names pick. Everywhere else S-1's letter stands.
  if (deadEnd) return { goal: 'find_names', part: null };
  const next = (Array.isArray(offered) ? offered : []).find((g) => g.goal !== 'direction' && g.goal !== 'pick') ?? null;
  return next ? { goal: next.goal, part: next.part ?? null } : { goal: 'direction', part: null };
}
/** A shape's schema key: the goal, or `strengthen:<part>`. */
export const schemaKeyOf = ({ goal, part = null }) => (goal === 'strengthen' ? `strengthen:${part}` : goal);

function schemaOf({ goal, part = null }) {
  const properties = { reply: REPLY };
  if (goal !== 'pick') properties.findings = STEP_SCHEMA.properties.findings;
  if (WITH_COMPANIES.includes(goal)) properties.companies = COMPANIES;
  for (const field of acceptsOf(goal, part)) properties[field] = goal === 'pick' && field === 'pick' ? PICK_GOAL_PICK : FIELD[field];
  return Object.freeze(obj(properties));
}
/** Every turn shape a builder step can be asked in — five goals, `strengthen` on each part, `direction` with none on offer. */
export const BUILD_SHAPES = Object.freeze([
  { goal: 'verify_source', part: null }, { goal: 'map_segments', part: null }, { goal: 'find_names', part: null }, { goal: 'build_why', part: null },
  { goal: 'pick', part: null }, ...THESIS_PARTS.map((part) => ({ goal: 'strengthen', part })), { goal: 'direction', part: null },
  { goal: 'find_against', part: null }, // Amendment C K-7: last, so every earlier schema keeps its key and its place
].map((s) => Object.freeze(s)));
/** One schema per shape, by key (S-1). The ledger's STEP_SCHEMA is untouched. */
export const BUILD_SCHEMAS = Object.freeze(Object.fromEntries(BUILD_SHAPES.map((s) => [schemaKeyOf(s), schemaOf(s)])));
/** The schema a turn of this shape is asked in. */
export const buildSchemaOf = (shape) => BUILD_SCHEMAS[schemaKeyOf(shape)];

// ── small helpers ─────────────────────────────────────────────────────────────

// eslint-disable-next-line no-control-regex -- control characters never reach a record
const clean = (v) => (typeof v === 'string' ? v.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '');
/** A names pick's tokens (B1, beta task 1.1): a comma, "&", "/", ";" or "and" — never a space first, so a name stays whole. */
const TOKEN_SPLIT = /\s*(?:,|&|\/|;|\band\b)\s*/i;
/** A token that is only a name's tail ("Company", "Inc.", "Co"), as "Eli Lilly and Company" splits: no token at all. */
const NAME_TAIL = /^(?:the\s+)?(?:company|companies|co|corp|corporation|inc|incorporated|ltd|limited|plc|group|holdings?|sons)\.?$/i;
/** The shape each proposal field must have to be read at all (a field that is not is dropped, never thrown on — RC-1). */
const FIELD_SHAPES = Object.freeze({
  themeSuggestion: (v) => typeof v === 'string', segments: Array.isArray, wrongIfOptions: Array.isArray,
  why: (v) => v !== null && typeof v === 'object' && !Array.isArray(v), timeFramePick: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
  pick: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
  against: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
});
/** The string ids of a list (a stored card's finding ids). */
const idsOfList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x) : []);
/** find_against's "none found" (the schema's empty text with empty refs): no point against was offered at all. */
const noneAgainst = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && clean(v.text) === '' && !(Array.isArray(v.refs) && v.refs.length > 0);

/**
 * The model's reply as the server keeps it (§B13 T-3; §B14 Q-3), never cut inside a sentence: whole when it fits in
 * `max`; else its first and its last sentence; else its first; else none fits — `runOn`, and the server's plain line
 * replaces it (review A2).
 * @returns {{ text: string, runOn: boolean }}
 */
export function keptReplyOf(text, max = MODEL_REPLY_MAX) {
  const t = String(text ?? '');
  if (t.length <= max) return { text: t, runOn: false };
  const s = sentencesOf(t);
  const first = s[0] ?? '';
  const last = s.length > 1 ? s[s.length - 1] : null;
  if (last !== null && first.length + 1 + last.length <= max) return { text: `${first} ${last}`, runOn: false };
  if (first.length <= max) return { text: first, runOn: false };
  return { text: '', runOn: true };
}

/** A map's theme suggestion is a short noun phrase (§B14 Q-5): at most six words, and it does not end like a sentence. */
export const MAP_THEME_WORDS_MAX = 6;

/** The same words, read loosely: case, spacing and closing punctuation aside (a theme suggestion against the player's words). */
const wordsOf = (s) => clean(s).toLowerCase().replace(/[\s.!?;:,]+$/u, '');
const sameWords = (a, b) => wordsOf(a) !== '' && wordsOf(a) === wordsOf(b);

/**
 * A text cut to `max` characters at a sentence's end (never inside a word or a figure: B3 review RB-7) — the first
 * sentence alone, when it is longer, at the last space before `max`.
 */
export function cutAtSentence(text, max) {
  const t = String(text ?? '');
  if (t.length <= max) return t;
  let out = '';
  for (const s of sentencesOf(t)) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  if (out) return out;
  const head = t.slice(0, max);
  const space = head.lastIndexOf(' ');
  return (space > 0 ? head.slice(0, space) : head).trimEnd();
}

/**
 * Validate one builder turn.
 * @param {object} output  the parsed model answer
 * @param {object} ctx     B1's validator context (record, items, readAt, partnerExchangeId, partnerAt, nowIso,
 *                         mintFindingId, names, partnerName, method, universe) plus:
 * @param {object} ctx.card   the card as the step began
 * @param {string} ctx.goal   the step's goal; `ctx.part` for strengthen and pick
 * @param {object} [ctx.shape] the goal and part the turn was asked in (turnShapeOf; `direction` takes the next goal's)
 * @returns {{ ok: true, findings, reply, notes, proposals } | { ok: false, rule, detail }}
 */
export function validateBuildTurn(output, ctx) {
  const { record, card, goal, part = null, partnerName = null, universe = gameUniverse, names = {} } = ctx;
  const shape = ctx.shape ?? turnShapeOf({ goal, part });
  if (!output || typeof output !== 'object') return { ok: false, rule: 'unparseable', detail: null };
  // What the turn's schema holds is all the validator reads (S-1; refuter SPL-4): findings on a `pick` turn, or companies
  // on a turn whose schema has none, are ignored with a note — the grammar never lets them through, and nor does this.
  const schema = buildSchemaOf(shape);
  const holds = (field) => !schema || Object.hasOwn(schema.properties, field);
  const preNotes = ['findings', 'companies'].filter((f) => !holds(f) && Array.isArray(output[f]) && output[f].length > 0).map((f) => `ignored:${f}`);
  const rawFindings = holds('findings') && Array.isArray(output.findings) ? output.findings : [];
  // The builder writes no ledger claim and no open question (S-2): whatever a company carries, B1 reads none.
  const companies = (holds('companies') && Array.isArray(output.companies) ? output.companies : []).map((c) => (c && typeof c === 'object' && !Array.isArray(c) ? { ...c, openRef: null, claim: null } : c));

  // 1. B1's validator on the reply, the findings and the companies — its rules alone can fail the step. The model's reply
  //    is kept within MODEL_REPLY_MAX (§B13 T-3: 320; §B14 Q-3: its first and last sentence, else its first) FIRST, so
  //    B1's number check reads the text that is kept (RB-7). A reply none of whose sentences fits is replaced below.
  const said = clean(output.reply);
  const kept = keptReplyOf(said, MODEL_REPLY_MAX);
  const b1 = validateStepTurn({
    reply: kept.runOn ? cutAtSentence(said, MODEL_REPLY_MAX) : kept.text, findings: rawFindings, companies,
    summary: null, lines: { support: null, complication: null, missing: null }, nextAction: null,
  }, ctx);
  if (!b1.ok) return b1;
  // A1: B1's "every finding dropped" plain line is the builder's to decide — only when this step landed nothing
  const ALL_DROPPED = 'reply_replaced:all_findings_dropped';
  const allDropped = b1.notes.includes(ALL_DROPPED);
  const notes = [...preNotes, ...b1.notes.filter((n) => n !== ALL_DROPPED)];
  const drop = (what, rule) => { notes.push(`dropped:${what}:${rule}`); };

  // This turn's tempIds → their minted ids, as B1 gives them (beta task 1.1, A1: a finding B1 dropped leaves a gap, so
  // never by position). A ref to a dropped finding falls away: the line is checked against the refs that remain.
  const temp = new Map(Object.entries(b1.tempIds ?? {}));
  const fellAway = new Set(b1.droppedTempIds ?? []);
  const superseded = new Set(b1.findings.map((f) => f.supersedes).filter(Boolean));
  const recordCurrent = currentFindingsOf(record);
  const after = new Map([...recordCurrent, ...b1.findings].filter((f) => !superseded.has(f.findingId)).map((f) => [f.findingId, f]));
  const onRecord = new Set(recordCurrent.map((f) => f.findingId).filter((id) => after.has(id)));
  /** A ref → a current finding id as this turn leaves the record, or undefined. `recordOnly`: rule 6. */
  const resolve = (ref, recordOnly = false) => {
    const r = typeof ref === 'string' ? ref.trim() : '';
    const id = !recordOnly && temp.has(r) ? temp.get(r) : r;
    return (recordOnly ? onRecord.has(id) : after.has(id)) ? id : undefined;
  };
  const resolveAll = (list, recordOnly = false) => {
    const ids = [];
    for (const ref of Array.isArray(list) ? list : []) {
      if (!recordOnly && typeof ref === 'string' && fellAway.has(ref.trim())) continue;
      const id = resolve(ref, recordOnly);
      if (id === undefined) return null;
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  };
  const verifiedOf = (ids) => ids.map((id) => after.get(id)).filter((f) => f?.status === 'verified');
  // Amendment C C7 R-3, the switch on: a point against needs a Source-backed finding — never the player's own observation
  const againstSourced = (ids) => ctx.frame !== true || ids.some((id) => after.get(id)?.status === 'verified' && after.get(id).kind !== 'observation');
  const recordVerified = [...after.values()].filter((f) => f.status === 'verified');
  /**
   * Rule 3 on one line (thesisWords.js): B1's forbidden patterns, the ticker scan, B1's service promise, the builder's own
   * wording, every number held. The ticker scan reads B1's wider universe (A2; ruling Q-7), so a word excused in a
   * finding does not drop the line that repeats it.
   */
  const scan = excusingUniverseOf(universe, { names: b1.excusedNames ?? [] });
  const lineFail = (text, held) => lineFailOf(text, held, { partnerName, universe: scan });
  /** A bounded line: cleaned, 1..max characters (an over-long line is dropped, never cut into the card). */
  const lineOf = (raw, max) => { const t = clean(raw); return t && t.length <= max ? t : null; };

  const accepts = acceptsOf(shape.goal, shape.part); // `direction` lands what the goal it was asked as lands
  const present = (field) => {
    const v = output[field];
    if (field === 'against' && noneAgainst(v)) return false; // Amendment C K-7: none found is no proposal
    return Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined;
  };
  for (const field of PROPOSAL_FIELDS) if (present(field) && !FIELD_SHAPES[field](output[field])) drop(field, 'malformed');
  const given = (field) => present(field) && FIELD_SHAPES[field](output[field]);
  for (const field of PROPOSAL_FIELDS) if (given(field) && !accepts.includes(field)) notes.push(`ignored:${field}`);
  const takes = (field) => given(field) && accepts.includes(field);

  const proposals = { goal, part, themeSuggestion: null, map: null, why: null, wrongIfOptions: null, timeFrame: null, pick: null };
  const recordAfter = { ...record, findings: [...(record?.findings ?? []), ...b1.findings] };
  const supportedAfterOf = () => companiesOf(recordAfter, { universe }).supported.map((c) => c.symbol);

  // the theme suggestion — only while the card has no theme and no suggestion yet (§B13 T-1: the first map suggests one;
  // a story keeps verify_source's), and never the player's own words handed back as the agent's (T-1: "in the agent's
  // own words")
  if (takes('themeSuggestion')) {
    const t = lineOf(output.themeSuggestion, L.theme);
    const suggested = typeof card.theme.suggestion === 'string' && card.theme.suggestion !== '';
    // §B14 Q-5, the map only (verify_source's suggestion is unchanged): a short noun phrase — at most six words, and not
    // ending like a sentence
    const map = shape.goal === 'map_segments';
    const why = card.theme.state === 'set' ? 'theme_set' : suggested ? 'theme_suggested' : !t ? 'length'
      : recordCurrent.some((f) => f.kind === 'observation' && sameWords(f.fact, t)) ? 'player_words'
        : map && t.split(/\s+/).filter(Boolean).length > MAP_THEME_WORDS_MAX ? 'too_many_words'
          : map && /[.?!]$/.test(t) ? 'sentence' : lineFail(t, recordVerified);
    if (why) drop('themeSuggestion', why);
    else proposals.themeSuggestion = t;
  }

  // the segment map (2–5)
  if (takes('segments')) {
    const map = [];
    output.segments.forEach((s, i) => {
      const label = lineOf(s?.label, L.segmentLabel);
      const line = lineOf(s?.line, L.segmentLine);
      const ids = resolveAll(s?.refs);
      if (!label || !line) return drop(`segment:${i}`, 'length');
      if (ids === null) return drop(`segment:${i}`, 'invalid_source');
      const held = verifiedOf(ids);
      const f = lineFail(label, held) || lineFail(line, held);
      if (f) return drop(`segment:${i}`, f);
      if (map.some((m) => m.label.toLowerCase() === label.toLowerCase())) return drop(`segment:${i}`, 'repeated');
      if (map.length >= L.segmentsMax) return drop(`segment:${i}`, 'too_many');
      map.push({ label, line, findingIds: ids });
      return undefined;
    });
    if (map.length >= L.segmentsMin) proposals.map = map;
    else drop('segments', 'too_few');
  }

  // the why (rules 1–3) — for the card's names only
  const incomplete = [];
  if (takes('why')) {
    const w = output.why;
    const forNames = card.names.state === 'set' ? [...card.names.value] : [];
    if (forNames.length === 0) {
      drop('why', 'names_unset');
    } else {
      const reasons = [];
      (Array.isArray(w.reasons) ? w.reasons : []).forEach((r, i) => {
        const text = lineOf(r?.text, L.reason);
        const companyName = clean(r?.companyName) || null;
        // the symbol given; else the name written as a ticker; else the one card name whose stored company name it IS
        // (a name read as a ticker in capitals only on a research session, and its everyday names count there — Build 3b)
        const symbol = resolveSymbol(r?.symbolCandidate, universe) ?? (companyName ? nameAsTickerOf(companyName, universe) : null)
          ?? (companyName ? (forNames.filter((s) => isSameCompany(companyName, { symbol: s, name: names[s] }, universe)).length === 1 ? forNames.find((s) => isSameCompany(companyName, { symbol: s, name: names[s] }, universe)) : null) : null);
        if (!text) return drop(`why.reason:${i}`, 'length');
        if (!symbol || !forNames.includes(symbol)) return drop(`why.reason:${i}`, 'not_a_name');
        if (companyName && !isSameCompany(companyName, { symbol, name: names[symbol] }, universe)) return drop(`why.reason:${i}`, 'identity_mismatch');
        const ids = resolveAll(r?.refs);
        if (ids === null) return drop(`why.reason:${i}`, 'invalid_source');
        // rule 1 (§B12 W-10): at least one ref, every ref a current Source-backed finding, at least one about the name
        if (ids.length === 0 || !ids.every((id) => after.get(id).status === 'verified') || !ids.some((id) => after.get(id).symbol === symbol)) return drop(`why.reason:${i}`, 'not_source_backed');
        const f = lineFail(text, verifiedOf(ids));
        if (f) return drop(`why.reason:${i}`, f);
        if (reasons.filter((x) => x.symbol === symbol).length >= L.reasonsPerName) return drop(`why.reason:${i}`, 'too_many');
        reasons.push({ symbol, text, findingIds: ids });
        return undefined;
      });
      const shared = lineOf(w.shared, L.shared);
      const sharedFail = !shared ? 'length' : lineFail(shared, verifiedOf(reasons.flatMap((r) => r.findingIds)));
      if (sharedFail) {
        drop('why', `shared_${sharedFail}`);
      } else {
        let against = null;
        // none: null, or an empty text with no refs (the schema's empty-string "none")
        if (w.against && (clean(w.against.text) !== '' || (Array.isArray(w.against.refs) && w.against.refs.length > 0))) {
          const text = lineOf(w.against.text, L.against);
          const ids = resolveAll(w.against.refs);
          const f = !text ? 'length' : ids === null ? 'invalid_source' : ids.length === 0 ? 'no_finding' : !againstSourced(ids) ? 'not_source_backed' : lineFail(text, verifiedOf(ids));
          if (f) drop('why.against', f);
          else against = { text, findingIds: ids };
        }
        incomplete.push(...forNames.filter((s) => !reasons.some((r) => r.symbol === s)));
        if (incomplete.length) notes.push(`why_incomplete:${incomplete.join(',')}`);
        proposals.why = { shared, reasons, against, forNames };
      }
    }
  }

  // the point against (find_against; Amendment C N-7 to N-9): rules 2 and 3, as the why's own point against — and only
  // for a set why with none yet, for the card's names (the landing re-checks all three on the fresh card)
  if (takes('against')) {
    const a = output.against;
    const forNames = card.names.state === 'set' ? [...card.names.value] : [];
    const text = lineOf(a.text, L.against);
    const ids = resolveAll(a.refs);
    // a point against already standing (every finding behind it current as this turn leaves the record) is kept; a stale
    // one is no point against (rule 2) and may be replaced (review F2b)
    const standing = card.why.against && idsOfList(card.why.against.findingIds).length > 0 && idsOfList(card.why.against.findingIds).every((id) => after.has(id));
    const f = card.why.state !== 'set' || forNames.length === 0 ? 'why_unset' : standing ? 'against_set'
      : !text ? 'length' : ids === null ? 'invalid_source' : ids.length === 0 ? 'no_finding' : !againstSourced(ids) ? 'not_source_backed' : lineFail(text, verifiedOf(ids));
    if (f) drop('against', f);
    else proposals.against = { text, findingIds: ids, forNames };
  }

  // find_against on a card whose wrong-if is set: options nothing could choose are not landed (review H7)
  const optionsBarred = shape.goal === 'find_against' && card.wrongIf.state === 'set' && takes('wrongIfOptions');
  if (optionsBarred) drop('wrongIfOptions', 'wrong_if_set');
  // the wrong-if options (rules 3 and 4)
  if (takes('wrongIfOptions') && !optionsBarred) {
    const options = [];
    output.wrongIfOptions.forEach((o, i) => {
      const text = lineOf(o?.text, L.wrongIfOption);
      const ids = resolveAll(o?.refs);
      const f = !text ? 'length' : ids === null ? 'invalid_source' : NAMES_A_PRICE.test(text) ? 'names_a_price' : lineFail(text, verifiedOf(ids));
      if (f) return drop(`wrongIf.option:${i}`, f);
      if (options.some((x) => x.text.toLowerCase() === text.toLowerCase())) return drop(`wrongIf.option:${i}`, 'repeated');
      if (options.length >= L.wrongIfOptions) return drop(`wrongIf.option:${i}`, 'too_many');
      options.push({ text, findingIds: ids });
      return undefined;
    });
    if (options.length) proposals.wrongIfOptions = options;
  }

  // the time-frame pick
  if (takes('timeFramePick')) {
    const t = output.timeFramePick;
    const reason = lineOf(t?.reason, L.pickReason);
    const f = card.timeFrame.state === 'set' ? 'time_frame_set' : !ADOPTABLE_HORIZONS.includes(t?.horizon) ? 'invalid_value' : !reason ? 'length' : lineFail(reason, recordVerified);
    if (f) drop('timeFramePick', f);
    else proposals.timeFrame = { value: t.horizon, reason };
  }

  // the pick (rules 3, 5 and 6; §B10 S-B3). Its part is the server's: the goal's own, or the request's (pick,
  // strengthen) — the schema gives the model no part to write (S-1). A research goal's pick is a value and one reason
  // with no refs (S-2), so it rests on nothing and its reason may state no number; the `pick` goal's reasons each cite
  // findings already on the record (rule 6), and the pick rests on the findings its kept reasons cite.
  /** A names pick's refused companies (B2; change 1): { index, token, symbol | null }; `pickAll`: every company it names. */
  let refusedPick = [];
  let pickAll = [];
  if (takes('pick')) {
    const p = output.pick;
    const recordOnly = goal === 'pick';
    const pickPart = pickPartOf(shape.goal, shape.part);
    const supportedAfter = supportedAfterOf();
    // B1 and B2 (beta task 1.1): a names pick is read token by token first, so a reason that names a company the pick
    // leaves off is kept off the card with it (review B-1: "the unsupported one is on no part of the card").
    const read = pickPart === 'names' ? namesPickOf(p?.value, { supportedAfter, names, universe }) : null;
    const namesLeftOff = read ? refusedMentionOf(read.refused, { output, names, universe }) : () => false;
    const leftOffSymbols = new Set((read?.refused ?? []).map((r) => r.symbol).filter(Boolean));
    /** A pick goal's reason that names a company the pick leaves off, or rests on a finding about one, goes (review B-1). */
    const aboutLeftOff = (text, rids) => namesLeftOff(text) || verifiedOf(rids).some((f) => leftOffSymbols.has(f.symbol));
    const reason = lineOf(p?.reason, L.pickReason);
    const reasons = [];
    const reasonNotes = [];
    if (recordOnly) {
      (Array.isArray(p.reasons) ? p.reasons : []).forEach((r, i) => {
        const text = lineOf(r?.text, L.pickReason);
        const rids = resolveAll(r?.refs, true);
        const f = !text ? 'length' : rids === null ? 'not_on_record' : lineFail(text, verifiedOf(rids)) || (aboutLeftOff(text, rids) ? 'refused_company' : null);
        if (f) return reasonNotes.push(`dropped:pick.reason:${i}:${f}`);
        if (reasons.length >= L.pickReasons) return reasonNotes.push(`dropped:pick.reason:${i}:too_many`);
        reasons.push({ text, findingIds: rids });
        return undefined;
      });
    }
    const ids = [...new Set(reasons.flatMap((r) => r.findingIds))];
    let value = null;
    let fail = null;
    let narrowNotes = [];
    if (!PICK_PARTS.includes(pickPart)) fail = 'wrong_part';
    else if (card[pickPart].state === 'set') fail = 'part_set';
    else if (pickPart === 'segment') {
      // B4: the label as written; else the one label that is the same words, case, spacing and closing punctuation
      // aside. A segment dropped from the map is on no list here, so a pick for it stays dropped.
      const labels = proposals.map ?? card.segment.map ?? [];
      const loose = labels.filter((m) => sameWords(m.label, p.value));
      value = labels.find((m) => m.label === clean(p.value))?.label ?? (loose.length === 1 ? loose[0].label : null);
    } else if (pickPart === 'names') {
      // B1 and B2 (beta task 1.1; RB-4 narrowed): each token is a symbol, a run of symbols, or the one supported company
      // whose name it is. The supported ones land; each other is left off with a note — a pick with none supported is
      // dropped, as before. What "supported" means does not change.
      refusedPick = read.refused;
      pickAll = read.all;
      const kept = read.symbols.filter((s) => supportedAfter.includes(s));
      value = kept.length >= L.namesMin && kept.length <= L.namesMax ? kept : null;
      // one note per company left off (review B-6: "Procter & Gamble" is one company, not two)
      narrowNotes = [...new Set(read.refused.map((r) => `narrowed:pick:${r.symbol ?? `#${r.index}`}:not_supported`))];
    } else if (pickPart === 'wrongIf') value = (proposals.wrongIfOptions ?? card.wrongIf.options).find((o) => o.text.toLowerCase() === clean(p.value).toLowerCase())?.text ?? null;
    else value = ADOPTABLE_HORIZONS.includes(clean(p.value)) ? clean(p.value) : null;
    // review E-5: a names pick with more supported names than the card holds is dropped for that, not for its links
    if (!fail && value === null) fail = pickPart === 'names' ? (read.symbols.filter((s) => supportedAfter.includes(s)).length > L.namesMax ? 'too_many' : 'not_supported') : 'not_a_choice';
    if (!fail && !reason) fail = 'length';
    // B3: a research goal's pick reason is held to the reply's own rule — a number counts when a Source-backed finding
    // on the record, as this turn leaves it, holds it. A number that still fails costs the reason, never the pick: the
    // card shows the pick with no reason. Every other rule (a stray word, a forbidden pattern, the wording) still drops
    // the pick, as before (A1's table: "unchanged"). The `pick` goal's reason is read as before.
    let shownReason = reason;
    if (!fail && recordOnly) fail = lineFail(reason, verifiedOf(ids));
    else if (!fail) {
      const rf = lineFail(reason, recordVerified);
      if (rf === 'unsupported_number') { notes.push(`dropped:pick.reason:${rf}`); shownReason = ''; }
      else fail = rf;
    }
    // review B-1: a narrowed pick's own reason was written for every name the partner gave ("Both have…"), so it is not
    // shown — the pick lands without it, as B3's does. A pick goal's reasons each cite findings and were read above.
    if (!fail && shownReason && read !== null && read.refused.length > 0) { notes.push('dropped:pick.reason:narrowed'); shownReason = ''; }
    if (fail) {
      drop('pick', fail);
    } else {
      notes.push(...reasonNotes, ...narrowNotes);
      if (recordOnly && reasons.length < 2) notes.push(`pick_reasons_few:${reasons.length}`);
      proposals.pick = { part: pickPart, value, reason: shownReason, findingIds: ids, reasons, asked: recordOnly };
    }
  }

  // What this step does to the card, exactly as recordStep will land it (a `card` op is refused while a step runs, so
  // the card cannot move meanwhile — RB-8): `cardChanged` is the answer's `changed.card`, and the plain line reads it.
  const preview = applyProposals(card, proposals, cardContextOf({ record: recordAfter, supported: companiesOf(recordAfter, { universe }).supported }));
  const cardChanged = JSON.stringify({ ...preview, rev: 0 }) !== JSON.stringify({ ...card, rev: 0 });
  const landed = Boolean(proposals.themeSuggestion || proposals.map || proposals.why || proposals.wrongIfOptions || proposals.timeFrame || proposals.pick || proposals.against);

  // The reply (K-4): B1's, already cut to MODEL_REPLY_MAX (320) at a sentence's end, with B1's failing sentences removed.
  // Replaced by the plain line when it cannot stand — B1 replaced it, it breaks the builder's own wording, the goal's own
  // proposal is missing, or everything the step proposed was dropped and that was more than a pick.
  let reply = allDropped ? b1.replyKept : b1.reply;
  const mainOf = (g, p) => MAIN[g] ?? (g === 'strengthen' && p === 'why' ? 'why' : null);
  // A `direction` turn is held to the reply rule of the goal it was asked as (refuter SPL-1) — only when it offered that
  // goal's own proposal: it is told to make one only when what it finds supports it, so a reply with none can stand.
  const asked = goal === 'direction' ? mainOf(shape.goal, shape.part) : null;
  const main = goal === 'direction' ? (asked && given(MAIN_FIELD[asked]) ? asked : null) : mainOf(goal, part);
  const offered = accepts.filter((f) => given(f));
  const deadEnd = (goal === 'find_names' || (goal === 'direction' && shape.goal === 'find_names')) && card.names.state !== 'set' && supportedAfterOf().length === 0;
  // §B13 T-3 (review A2): a reply whose first sentence alone runs past MODEL_REPLY_MAX cannot be kept at a sentence's
  // end; the server's plain line replaces it, never a mid-sentence cut
  const { runOn } = kept;
  // A pick with an empty value is the schema's "none": no pick was made, so C3 and the server's pick lines never read it
  // (it is handled exactly as before).
  const pickMade = takes('pick') && clean(output.pick?.value) !== '';
  const pickDropped = pickMade && !proposals.pick;
  const namesPick = pickMade && pickPartOf(shape.goal, shape.part) === 'names';
  const pickOnly = pickMade && offered.length === 1 && offered[0] === 'pick';
  const namesDead = deadEnd && namesAListedCompany(reply, universe);
  const replaceFor = notes.some((n) => n.startsWith('reply_replaced:')) ? 'b1'
    : allDropped && !landed ? 'all_findings_dropped'
    : runOn ? 'too_long'
    : reply && promisesService(reply, partnerName) ? 'service_promise'
      : reply && builderWordingOf(reply, partnerName) ? 'builder_wording'
      : main && !proposals[main] ? 'goal_proposal_dropped'
        // C3 (beta task 1.1): a pick that did not land no longer erases the reply; a dead end's reply loses only the
        // sentences naming a listed company (ruling Q-5 (iii)). Everything else offered and dropped still replaces it.
        : offered.length > 0 && !landed && !pickOnly ? 'proposals_dropped' : null;
  // DEAD_END_LINE is added where it was before: at a dead end whose reply the old rules replaced (RB-5, or all dropped).
  const deadEndLine = deadEnd && (replaceFor !== null || namesDead || (offered.length > 0 && !landed));
  // Amendment C K-7: a find_against step whose point against was dropped or came back empty — or a direction step asked as
  // one whose offered point against was dropped — says so in one plain server line, whatever else it said
  const noAgainst = (goal === 'find_against' || (goal === 'direction' && shape.goal === 'find_against' && given('against'))) && !proposals.against;
  const plainLine = () => {
    const line = builderFallbackReplyOf(b1.findings.length, { landed, cardChanged });
    return deadEndLine ? `${line} ${DEAD_END_LINE}` : line;
  };
  if (noAgainst) {
    notes.push('reply_replaced:no_against');
    reply = noAgainstLineOf({ landed });
  } else if (replaceFor) {
    if (replaceFor !== 'b1') notes.push(`reply_replaced:${replaceFor}`);
    reply = plainLine();
  } else {
    // Change 1: a reply may not keep recommending a company the server refused — each sentence naming one goes (when
    // unsure, it goes). Q-5 (iii): at a dead end, each sentence naming a listed company goes. Removed whole, by change
    // 2's units. Then the server's own lines; with no sentence left, the plain line stands in.
    // a pick dropped whole refuses every company it names; a narrowed one, those left off
    const refused = namesPick ? (pickDropped ? pickAll : refusedPick) : [];
    const mentionsRefused = refusedMentionOf(refused, { output, names, universe });
    let removedFor = null;
    const units = removalUnitsOf(reply).filter((unit) => {
      const why = deadEnd && namesAListedCompany(unit, universe) ? 'dead_end' : mentionsRefused(unit) ? 'refused_company' : null;
      if (why === null) return true;
      notes.push(`reply_sentence_removed:${why}`);
      removedFor ??= why;
      return false;
    });
    // The server's lines (rulings Q-6 and change 1): each company left off a narrowed pick, by name and symbol (an
    // unresolved word is never repeated); a pick that did not land; the dead end's line where it was added before.
    const lines = [];
    if (proposals.pick && namesPick) {
      for (const s of new Set(refused.map((r) => r.symbol).filter(Boolean))) lines.push({ text: narrowedLineOf(s, names), narrowed: s });
    }
    if (pickDropped && (namesPick || (pickOnly && !landed))) lines.push({ text: PICK_NOT_LANDED_LINE });
    if (deadEndLine) lines.push({ text: DEAD_END_LINE });
    if (units.length === 0 && removedFor !== null) {
      // no sentence is left: the plain line stands in (one note, as for any replaced reply)
      for (let i = notes.length - 1; i >= 0; i -= 1) if (notes[i].startsWith('reply_sentence_removed:')) notes.splice(i, 1);
      notes.push(`reply_replaced:${removedFor}`);
      reply = plainLine();
    } else if (units.length === 0 && offered.length > 0 && !landed) {
      notes.push('reply_replaced:proposals_dropped'); // no reply was written: the plain line, as before
      reply = plainLine();
    } else {
      reply = fitUnits(units, lines, L.reply, notes);
    }
  }
  if (incomplete.length) {
    const line = unsourcedLineOf(incomplete, names);
    reply = `${reply ? `${cutAtSentence(reply, L.reply - line.length - 1)} ` : ''}${line}`;
  }
  return { ok: true, findings: b1.findings, reply, notes, proposals, cardChanged };
}

/**
 * The server's line when find_against's point against did not reach the card (Amendment C K-7, N-9): none was found,
 * or the one found broke a rule — true in every case (review H6). When the step landed something else, the line says
 * the card shows it.
 */
export const NO_AGAINST_LINE = 'No point against could go on the card this step.';
export const NO_AGAINST_REST = 'The card shows what else this step proposes.';
export const noAgainstLineOf = ({ landed = false } = {}) => (landed ? `${NO_AGAINST_LINE} ${NO_AGAINST_REST}` : NO_AGAINST_LINE);

/** The server's line on a dead end (§B4.5): no company is picked to finish the card. */
export const DEAD_END_LINE = 'No listed company has a sourced connection yet; nothing is picked to finish the card.';
/**
 * Does a text name a company in the game's universe by its symbol (the acronyms and index names never count)? On a
 * research session (Build 3b section 5.7; review L2-6) a word of one or two capitals counts only as one of the game's own
 * symbols: "A", "IT", "ON", "PR" open or fill many a sentence and are directory symbols. On the game list this is exactly
 * as before.
 */
function namesAListedCompany(text, universe) {
  return (String(text ?? '').match(/\b[A-Z]{1,5}(?:[.-][A-Z])?\b/g) || []).some((w) => !ACRONYMS.includes(w) && !INDEX_NAMES.includes(w) && resolveSymbol(w, universe) !== null
    && (universe.strictCase !== true || w.length > 2 || resolveSymbol(w, gameUniverse) !== null));
}

// ── beta task 1.1: the names pick read token by token, and the reply's server lines ─────────────

/** The server's line when a pick did not reach the card (C3; ruling Q-6: it reads on its own). */
export const PICK_NOT_LANDED_LINE = "This step's pick did not reach the card.";
/** The server's line for a company left off a narrowed pick (B2; ruling Q-6): only a resolved company, by name and symbol. */
export function narrowedLineOf(symbol, names = {}) {
  const who = typeof names[symbol] === 'string' && names[symbol] && names[symbol] !== symbol ? `${names[symbol]} (${symbol})` : symbol;
  return `${who} is left off the card: its link to this idea is not yet checked against a source.`;
}

/**
 * A names pick, token by token (B1): a symbol; a run of symbols ("NVDA AMD"); or the ONE supported company whose name
 * it is, by isSameCompany (as the why's reasons read a name) — two or none is no company. "X (Y)" reads X, then Y. A
 * token no supported company answers to keeps a symbol only when it is one, or the one company of this turn's names it
 * is, so the server's line can name it; else it is refused unresolved (`symbol` null). Never a lookup on the game list.
 * `all`: every company the pick names (a pick dropped whole refuses each of them — change 1).
 * @returns {{ symbols: string[], refused: { index: number, token: string, symbol: string|null }[], all: object[] }}
 */
function namesPickOf(value, { supportedAfter, names = {}, universe = gameUniverse }) {
  const tokens = clean(value).split(TOKEN_SPLIT).map((s) => s.replace(/[.;:!?]+$/, '').trim()).filter((s) => s && !NAME_TAIL.test(s));
  const symbols = [];
  const refused = [];
  const all = [];
  const one = (list) => (list.length === 1 ? list[0] : null);
  // review B-5: a word written all in lower case is never read as a symbol — "so", "on", "all" and "be" are words
  const asSymbol = (w) => (lowerWord(w) ? null : resolveSymbol(w, universe));
  const byName = (t, among) => one(among.filter((s) => sameCompanyAs(t, s, names[s], universe)));
  tokens.forEach((token, index) => {
    const inner = /\(([^)]*)\)/.exec(token)?.[1]?.trim() || null;
    const outer = token.replace(/\s*\([^)]*\)/g, '').trim() || null;
    const forms = [outer, inner].filter(Boolean);
    let found = [];
    for (const f of forms) {
      const sym = asSymbol(f);
      const run = f.split(/\s+/);
      if (sym) found = [sym];
      else if (run.length > 1 && run.every((w) => asSymbol(w))) found = run.map((w) => asSymbol(w));
      else { const s = byName(f, supportedAfter); if (s) found = [s]; }
      if (found.length) break;
    }
    if (found.length === 0) {
      const named = forms.map((f) => byName(f, Object.keys(names))).find(Boolean) ?? null;
      refused.push({ index, token, symbol: named });
      all.push({ index, token, symbol: named });
      return;
    }
    for (const s of found) {
      if (symbols.includes(s) || refused.some((r) => r.symbol === s)) continue;
      all.push({ index, token, symbol: s });
      if (supportedAfter.includes(s)) symbols.push(s);
      else refused.push({ index, token, symbol: s });
    }
  });
  return { symbols, refused, all };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordIn = (text, w, flags) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(w)}($|[^\\p{L}\\p{N}])`, `u${flags}`).test(text);
/**
 * Change 1: does a sentence mention a company the server refused? By its symbol (as written, in capitals), by the token
 * as the partner wrote it, or by a name this answer, the stored names or the game list give it — matched as namesCompany
 * reads a name (its core, or a distinctive word of it). When unsure, it does.
 */
function refusedMentionOf(refused, { output, names = {}, universe = gameUniverse }) {
  if (refused.length === 0) return () => false;
  const given = [...(Array.isArray(output?.findings) ? output.findings : []), ...(Array.isArray(output?.companies) ? output.companies : [])]
    .map((x) => ({ candidate: clean(x?.symbolCandidate), name: clean(x?.companyName) })).filter((x) => x.name || x.candidate);
  const gameNames = Object.entries(GAME_COMPANY_NAMES);
  const research = typeof universe.sameCompany === 'function';
  const storedOf = (s) => [names[s], GAME_COMPANY_NAMES[s]].filter((n) => typeof n === 'string' && n).map(matchNameOf);
  const tests = refused.map((r) => {
    const inner = /\(([^)]*)\)/.exec(r.token)?.[1]?.trim();
    const forms = new Set([r.token, inner, r.token.replace(/\s*\([^)]*\)/g, '').trim()].filter(Boolean));
    // For removal only: an unresolved token learns its symbol from this answer's own company entries (by the candidate
    // as written, or by name), or from the ONE game company whose name it is — never to land anything.
    const symbols = new Set(r.symbol ? [r.symbol] : []);
    if (!r.symbol) {
      for (const f of [...forms]) {
        for (const g of given) if ((g.candidate === f || sameWords(g.name, f)) && resolveSymbol(g.candidate, universe)) symbols.add(resolveSymbol(g.candidate, universe));
        const game = gameNames.filter(([s, n]) => sameCompanyAs(f, s, matchNameOf(n), universe));
        if (game.length === 1) symbols.add(game[0][0]);
      }
    }
    // This answer's own entries for it (review B-3): by the candidate as written, by name, by symbol, or by a name that
    // is the same company as a stored one — each gives its name, and its candidate when that could be a ticker.
    for (const g of given) {
      const sym = resolveSymbol(g.candidate, universe);
      const same = (g.candidate && forms.has(g.candidate)) || [...forms].some((f) => sameWords(g.name, f)) || (sym !== null && symbols.has(sym))
        || (g.name !== '' && [...symbols].some((s) => storedOf(s).some((n) => sameCompanyAs(g.name, s, n, universe))));
      if (!same) continue;
      if (g.name) forms.add(g.name);
      if (TICKER_SHAPED.test(g.candidate)) forms.add(g.candidate);
    }
    // the stored names and the game list's (its share-class tail aside: review E-1, "General Motors Company Common Stock")
    for (const s of symbols) for (const n of storedOf(s)) forms.add(n);
    // A ticker-shaped form is matched only as written, in capitals ("SO" never removes "so"), its dotted form too
    // ("BRK.B" for BRK-B: review B-3); a name as namesCompany reads one (its core, or a distinctive word), whatever its
    // case — a very long one as plain text, never built into a pattern (review B-9). On a research session, a span of
    // capitalized words the session's own rule says is the company ("Google", "TSMC": review B-3) counts too.
    const exact = [...new Set([...symbols, ...[...symbols].map((s) => s.replace(/-/g, '.')), ...[...forms].filter((f) => TICKER_SHAPED.test(f))])];
    const named = [...forms].filter((f) => !TICKER_SHAPED.test(f));
    const byName = (unit, n) => (n.length > FORM_MAX ? unit.toLowerCase().includes(n.toLowerCase()) : wordIn(unit, n, 'i') || namesCompany(unit, { symbol: '', name: n }));
    const bySpan = (unit) => research && [...symbols].some((s) => capitalSpansOf(unit).some((span) => universe.sameCompany(span, { symbol: s, name: names[s] }) === true));
    return (unit) => exact.some((w) => wordIn(unit, w, '')) || named.some((n) => byName(unit, n)) || bySpan(unit);
  });
  return (unit) => tests.some((t) => t(unit));
}
/** A word that could be a ticker: one to five capitals, with at most one dotted or hyphened letter. */
const TICKER_SHAPED = /^[A-Z]{1,5}(?:[.-][A-Z])?$/;
/** A form this long is matched as plain text, never built into a pattern (review B-9). */
const FORM_MAX = 120;
/** A word written all in lower case ("so", "on", "all"): never read as a symbol (review B-5). */
const lowerWord = (w) => w === w.toLowerCase();
/**
 * isSameCompany for a name the partner wrote — except that a word written all in lower case is never the symbol it
 * spells on the game list's upper-casing shortcut ("so" is not Southern Company; "Meta" is still Meta Platforms).
 */
function sameCompanyAs(text, symbol, name, universe) {
  const word = lowerWord(text) && text.toUpperCase().replace(/\./g, '-') === symbol;
  return isSameCompany(text, { symbol: word ? '' : symbol, name }, universe);
}
/** A game name for matching only, its share-class tail aside ("… Company Common Stock", "… Ordinary Shares"). No data change. */
const matchNameOf = (n) => String(n).replace(/(?:\s+Class\s+[A-C])?\s+(?:Common\s+Stock|Ordinary\s+Shares)$/i, '').trim();
/** Words that may sit inside a company's name between capitalized words ("Bank of America", "Johnson and Johnson"). */
const SPAN_LINK = /^(?:of|and|&|de|la|du)$/;
const SPAN_WORDS_MAX = 5;
/** The runs of capitalized words in a unit, each part of a run up to five words, never starting or ending in a link. */
function capitalSpansOf(unit) {
  const words = String(unit).split(/\s+/).map((w) => w.replace(/^[("'“‘[]+/u, '').replace(/[)"'”’\].,;:!?]+$/u, '').replace(/['’]s$/u, '')).filter(Boolean);
  const spans = [];
  let run = [];
  const flush = () => {
    for (let i = 0; i < run.length; i += 1) {
      for (let j = i; j < Math.min(run.length, i + SPAN_WORDS_MAX); j += 1) if (!SPAN_LINK.test(run[i]) && !SPAN_LINK.test(run[j])) spans.push(run.slice(i, j + 1).join(' '));
    }
    run = [];
  };
  for (const w of words) {
    if (/^[\p{Lu}\p{N}]/u.test(w) || (run.length > 0 && SPAN_LINK.test(w))) run.push(w);
    else flush();
  }
  flush();
  return spans;
}

/**
 * The kept sentences, then the server's lines, never past `max` (review B-4): a company's line past the first goes
 * first, the last first; then the partner's sentences, the last first; then any server line left. Each one that goes
 * leaves a note, so the counts see it.
 */
function fitUnits(units, lines, max, notes) {
  const kept = [...units];
  const shown = [...lines];
  const whole = () => [...kept, ...shown.map((l) => l.text)].join(' ');
  while (whole().length > max) {
    const first = shown.findIndex((l) => l.narrowed);
    const extra = shown.findLastIndex((l, i) => l.narrowed && i !== first);
    if (extra >= 0) notes.push(`reply_line_dropped:narrowed:${shown.splice(extra, 1)[0].narrowed}`);
    else if (kept.length > 0) { kept.pop(); notes.push('reply_sentence_removed:too_long'); }
    else if (shown.length > 0) notes.push(`reply_line_dropped:${shown.pop().narrowed ?? 'server'}`);
    else break;
  }
  return whole();
}

/**
 * The plain reply in place of one that cannot stand (K-4; routine 15): what landed, never a false sentence. "The card
 * did not change." only when it did not; "The card shows what it proposes." when a proposal landed.
 */
export function builderFallbackReplyOf(n, { landed = false, cardChanged = true } = {}) {
  const head = `This step added ${n} ${n === 1 ? 'finding' : 'findings'}.`;
  return landed ? `${head} The card shows what it proposes.` : cardChanged ? head : `${head} The card did not change.`;
}

/** The server's line naming the names a why proposal has no Source-backed reason for (SQ-3: the reply names the company). */
export function unsourcedLineOf(symbols, names = {}) {
  const who = symbols.map((s) => (typeof names[s] === 'string' && names[s] && names[s] !== s ? `${names[s]} (${s})` : s));
  const list = who.length <= 1 ? who[0] : `${who.slice(0, -1).join(', ')} and ${who.at(-1)}`;
  return `No Source-backed reason was found for ${list} yet, so the why cannot be confirmed with ${symbols.length === 1 ? 'it' : 'them'}.`;
}

/** The symbols a builder answer names that need their company names read (the reasons' identity check). */
export function buildCandidateNamesOf(output) {
  const why = output?.why && typeof output.why === 'object' ? output.why : null;
  return (Array.isArray(why?.reasons) ? why.reasons : []).flatMap((r) => [r?.symbolCandidate, r?.companyName]);
}
