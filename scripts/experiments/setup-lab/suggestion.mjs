// scripts/experiments/setup-lab/suggestion.mjs
//
// The offline setup lab, THE SUGGESTION FORM (session 2): the shape in which the Film Room will one day say "this is worth
// testing". A suggestion names a card and its version, the one field, the field's old and new value, a reason from a short
// fixed list, and the plans or cases that prompted it:
//
//   { "card": "tf1-breakout", "version": 1,
//     "field": "/conditions/all/4/factor", "from": 1.5, "to": 2,
//     "reason": "fired_too_often",
//     "promptedBy": [ { "kind": "plan", "id": "<the plan's id>" }, { "kind": "case", "id": "<the case's id>" } ] }
//
// The lab checks it and runs it as a variant (variants.mjs), and that is all it does with it. A SUGGESTION IS NEVER A RULE
// CHANGE: this file reads and returns values, writes nothing, and nothing in the lab writes to the product's rule sets
// (suggestion.test.js holds that). A single trade is the opening for curiosity, not a rule change.
//
// The old value is asked for so a suggestion written against another version of the card is caught: where the card has
// something else at that field, the suggestion is refused and says what the card has.

import { LabError, SUGGESTION_REASONS } from './constants.mjs';
import { canonical, valueAt, variantOf } from './variants.mjs';

/** What may have prompted a suggestion. */
export const PROMPT_KINDS = Object.freeze(['plan', 'case']);
/** A plan's or a case's id: up to 80 letters and digits, with - _ . : between them. */
export const PROMPT_ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;
const FIELDS = Object.freeze(['card', 'version', 'field', 'from', 'to', 'readings', 'reason', 'promptedBy']);
const SHAPE = '{ "card": …, "version": …, "field": …, "from": …, "to": …, "reason": …, "promptedBy": [ … ] }';

const fail = (where, message) => { throw new LabError(`suggestion: ${where} ${message}`); };
const said = (v) => JSON.stringify(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * A suggestion, checked against the cards the lab holds. Throws a LabError a person can act on.
 * @param {object} doc the suggestion's JSON document
 * @param {object[]} cards the cards the lab holds (cards.mjs cardOf's)
 * @returns {{ card: object, change: { field, to, readings? }, from: any, reason: string, promptedBy: object[] }} `card`: the
 *   card it is about; `change`: what variants.mjs variantOf takes
 */
export function suggestionOf(doc, cards) {
  if (!isPlain(doc)) fail('the document', `is not a JSON object: write ${SHAPE}`);
  const strange = Object.keys(doc).find((k) => !FIELDS.includes(k));
  if (strange) fail(`"${strange}"`, `is not part of a suggestion: it takes ${FIELDS.join(', ')}`);
  if (typeof doc.card !== 'string' || doc.card === '') fail('"card"', `is ${said(doc.card)}: write the id of a card the lab holds`);
  if (!Number.isInteger(doc.version)) fail('"version"', `is ${said(doc.version)}: write the card's version, a whole number`);
  const versions = cards.filter((c) => c.id === doc.card).map((c) => c.version).sort((a, b) => a - b);
  if (versions.length === 0) fail('"card"', `is ${said(doc.card)}: the lab holds no card of that id`);
  const card = cards.find((c) => c.id === doc.card && c.version === doc.version);
  if (!card) fail('"version"', `is ${doc.version}: the lab holds version ${versions.join(', ')} of "${doc.card}"`);

  const now = valueAt(card.doc, doc.field);
  if (!Object.hasOwn(doc, 'from') || doc.from === undefined) fail('"from"', 'is missing: write the field\'s value in that version of the card, or null where nothing is written');
  const held = now.there ? now.value : null;
  if (canonical(doc.from) !== canonical(held)) fail('"from"', `is ${said(doc.from)}: version ${card.version} of "${card.id}" has ${said(held)} at ${doc.field}. The suggestion was written against another card`);
  if (!Object.hasOwn(doc, 'to') || doc.to === undefined) fail('"to"', 'is missing: write the field\'s new value');

  if (!SUGGESTION_REASONS.includes(doc.reason)) fail('"reason"', `is ${said(doc.reason)}: write one of ${SUGGESTION_REASONS.join(', ')}`);
  const prompts = doc.promptedBy;
  if (!Array.isArray(prompts) || prompts.length === 0) fail('"promptedBy"', `is ${said(prompts)}: write the plans or cases that prompted it, as [ { "kind": "plan", "id": "<its id>" }, … ], at least one`);
  prompts.forEach((p, n) => {
    const here = `promptedBy[${n}]`;
    if (!isPlain(p)) fail(here, `is ${said(p)}: write { "kind": "plan" or "case", "id": "<its id>" }`);
    const extra = Object.keys(p).find((k) => k !== 'kind' && k !== 'id');
    if (extra) fail(`${here}.${extra}`, 'is not part of it: it takes kind and id');
    if (!PROMPT_KINDS.includes(p.kind)) fail(`${here}.kind`, `is ${said(p.kind)}: write one of ${PROMPT_KINDS.join(', ')}`);
    // an id, never a sentence: the memory keeps it, so no words about what a price did can ride in on it (rule 1)
    if (typeof p.id !== 'string' || !PROMPT_ID.test(p.id)) fail(`${here}.id`, `is ${said(p.id)}: write the ${p.kind}'s id as it is stored: letters and digits, with - _ . : between them, and no spaces`);
    if (prompts.findIndex((o) => isPlain(o) && o.kind === p.kind && o.id === p.id) !== n) fail(here, `names ${p.kind} "${p.id}" a second time: write each once`);
  });

  const change = { field: doc.field, to: doc.to, ...(doc.readings === undefined ? {} : { readings: doc.readings }) };
  // the change itself is checked by making the variant once: a field that cannot be changed, a new value that leaves a
  // malformed card, or a value the card already has is refused here with the line that says what to write
  variantOf(card, change);
  return { card, change, from: held, reason: doc.reason, promptedBy: prompts.map((p) => ({ kind: p.kind, id: p.id })) };
}
