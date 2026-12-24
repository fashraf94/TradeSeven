// scripts/experiments/setup-lab/cards.mjs
//
// The offline setup lab, THE CARD AS DATA. A card is a JSON document, not a function:
//
//   id, version      which card, and which writing of it: a change is a new version beside the old one
//   family           the group it belongs to (tf1, astra-count, lab)
//   archetype        whose setup finder it is meant for
//   name, description   plain words; no sentence here may say the card works (rule 6)
//   status           "untested", always (rule 6)
//   parent           null, or { id, version } of the card a variant was made from (session 2)
//   levelsRule       null, or the name of a levels rule that already exists: the lab writes no levels arithmetic of its own
//   sessions         optional: how many sessions, the night included, the card asks to be held and trusted before it judges
//   readings         the readings it uses, each under a name of its own (readings.mjs)
//   conditions       a tree over those names
//
// A CONDITION compares a reading with a constant, or with another reading times a factor:
//   { "left": "close", "op": ">", "right": "sma20" }                    close above the average
//   { "left": "volume", "op": ">=", "right": "volume_avg", "factor": 1.5 }  volume at least 1.5 times its average
//   { "left": "rank", "op": "<=", "value": 33 }                         a constant
// joined by { "all": [ … ] } and { "any": [ … ] }, and by two wrappers:
//   { "in_a_row": { "sessions": N, "of": condition } }   true on each of the last N sessions, the night included
//   { "within":   { "sessions": N, "of": condition } }   true on at least one of the last N sessions
// A wrapper may start `ago` sessions before the night. It is unfolded once, here: the condition is asked of each session by
// reading every reading that many sessions earlier, each still trusted through the night.
//
// A CARD THAT CANNOT BE JUDGED IS NEVER "NO" (rule 4). On a stock and a night the card first asks for its own sessions, then
// for every reading it uses, the unfolded ones included. One that is not known ends it there: "could not be judged", with
// the reading's reason. Only when every reading is known is the tree read, and it is read in exact decimals (rule 3).
//
// A MALFORMED CARD IS REFUSED with a line a person can act on: where in the document, what is there, what to write.

import { LabError, MAX_COMPARISONS, MAX_SESSIONS, OPS, RESULT, UNTESTED } from './constants.mjs';
import { compareValues, readingOf } from './readings.mjs';
import { AVERAGE_LEVELS_RULE, LEVELS_RULE } from './source.mjs';

/** The levels rules a card may name: the two that exist. */
export const LEVELS_RULES = Object.freeze([LEVELS_RULE, AVERAGE_LEVELS_RULE]);

const FIELDS = Object.freeze(['id', 'version', 'family', 'archetype', 'name', 'description', 'status', 'parent', 'change', 'levelsRule', 'sessions', 'source', 'readings', 'conditions']);
const SLUG = /^[a-z0-9][a-z0-9_-]*$/;
const NAME = /^[a-z][a-z0-9_]*$/;
/** Words that would say a card works (rule 6): refused in a name or a description. */
const CLAIMS = /\b(works?|working|wins?|winning|winners?|profit\w*|beats?|outperform\w*|proven|guarantee\w*|reliabl\w*|successful\w*)\b/i;
const WRAPPERS = Object.freeze({ in_a_row: 'every', within: 'some' });
const TESTS = Object.freeze({ '>': (c) => c > 0, '>=': (c) => c >= 0, '<': (c) => c < 0, '<=': (c) => c <= 0 });

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const said = (v) => JSON.stringify(v);

/** The name a reading goes by in a fire's row: its own, and how many sessions before the night when a wrapper moved it. */
export const nameAt = (name, shift) => (shift === 0 ? name : `${name}@-${shift}`);

/**
 * A card, checked and ready to judge. Throws a LabError when the document is malformed.
 * @param {object} doc the card's JSON document
 * @returns {{ doc, id, version, ref, levelsRule, sessions, used, judge(input, stock, i) }} `used`: every reading the card
 *   asks for, in the order the document meets them; `judge`: the card's answer for the stock's series and the night of index i
 */
export function cardOf(doc) {
  const who = isPlain(doc) && typeof doc.id === 'string' ? `card "${doc.id}"` : 'card';
  const fail = (where, message) => { throw new LabError(`${who}: ${where} ${message}`); };
  if (!isPlain(doc)) fail('the document', 'is not a JSON object: write { "id": …, "version": …, … }');

  const strange = Object.keys(doc).find((k) => !FIELDS.includes(k));
  if (strange) fail(`"${strange}"`, `is not a field of a card: the fields are ${FIELDS.join(', ')}`);
  const text = (field, pattern, shape) => {
    if (typeof doc[field] !== 'string' || doc[field].trim() === '') fail(`"${field}"`, `is ${said(doc[field])}: write ${shape}`);
    if (pattern && !pattern.test(doc[field])) fail(`"${field}"`, `is ${said(doc[field])}: write ${shape}`);
  };
  text('id', SLUG, 'a short id in lower case, digits and dashes, like "tf1-breakout"');
  if (!Number.isInteger(doc.version) || doc.version < 1) fail('"version"', `is ${said(doc.version)}: write a whole number from 1; a changed card is a new version`);
  text('family', SLUG, 'the family in lower case, like "tf1"');
  text('archetype', SLUG, 'the archetype in lower case, like "trend_follower"');
  text('name', null, 'the card\'s name in plain words');
  text('description', null, 'one or two plain sentences on what the card looks for');
  for (const field of ['name', 'description']) {
    const claim = CLAIMS.exec(doc[field]);
    if (claim) fail(`"${field}"`, `says "${claim[0]}": the lab counts where a card fires and never says a card works; describe what it looks for`);
  }
  if (doc.status !== UNTESTED) fail('"status"', `is ${said(doc.status)}: every card in the lab is "${UNTESTED}"`);
  const parent = doc.parent ?? null;
  if (parent !== null && !(isPlain(parent) && typeof parent.id === 'string' && SLUG.test(parent.id) && Number.isInteger(parent.version) && parent.version >= 1)) {
    fail('"parent"', `is ${said(doc.parent)}: write null, or { "id": "<the card it was made from>", "version": <its version> }`);
  }
  const levelsRule = doc.levelsRule ?? null;
  if (levelsRule !== null && !LEVELS_RULES.includes(levelsRule)) fail('"levelsRule"', `is ${said(doc.levelsRule)}: write null, or a levels rule that exists: ${LEVELS_RULES.join(', ')}`);
  const sessions = doc.sessions ?? null;
  if (sessions !== null && (!Number.isInteger(sessions) || sessions < 1 || sessions > MAX_SESSIONS)) fail('"sessions"', `is ${said(doc.sessions)}: write a whole number from 1 to ${MAX_SESSIONS}, or leave it out`);
  if (doc.source !== undefined && !isPlain(doc.source)) fail('"source"', `is ${said(doc.source)}: write { … } saying where the card came from, or leave it out`);
  if (doc.change !== undefined && !isPlain(doc.change)) fail('"change"', `is ${said(doc.change)}: a variant's one changed field is written { "field": …, "from": …, "to": … }`);

  if (!isPlain(doc.readings) || Object.keys(doc.readings).length === 0) fail('"readings"', 'is missing or empty: write { "<a name>": { "id": "<a reading of the catalogue>", "params": { … } }, … }');
  for (const name of Object.keys(doc.readings)) {
    if (!NAME.test(name)) fail(`readings.${name}`, 'is not a name the conditions can use: write lower case letters, digits and underscores, starting with a letter');
  }

  // every reading the card asks for, once each, in the order the document meets them
  const used = [];
  const at = new Map();
  const seen = new Set();
  const ask = (name, shift, where) => {
    if (typeof name !== 'string' || !Object.hasOwn(doc.readings, name)) fail(where, `is ${said(name)}: write the name of one of the card's readings (${Object.keys(doc.readings).join(', ')})`);
    seen.add(name);
    let reading;
    try {
      reading = readingOf(doc.readings[name], `readings.${name}`, shift);
    } catch (e) {
      if (e instanceof LabError) throw new LabError(`${who}: ${e.message}`);
      throw e;
    }
    if (reading.label) fail(where, `is "${name}", a label and not a number: it cannot be compared`);
    if (!at.has(reading.key)) {
      at.set(reading.key, used.length);
      used.push({ name: nameAt(name, shift), reading });
    }
    return at.get(reading.key);
  };

  let compared = 0;
  const build = (node, where, shift) => {
    if (!isPlain(node)) fail(where, `is ${said(node)}: a condition is { "left": …, "op": …, "right": … }, { "all": [ … ] }, { "any": [ … ] }, { "in_a_row": { … } } or { "within": { … } }`);
    const kinds = ['all', 'any', 'in_a_row', 'within', 'left'].filter((k) => Object.hasOwn(node, k));
    if (kinds.length !== 1) fail(where, `has ${kinds.length === 0 ? 'none' : kinds.join(' and ')} of "left", "all", "any", "in_a_row", "within": write exactly one`);
    const [kind] = kinds;
    const extra = (allowed) => {
      const k = Object.keys(node).find((key) => !allowed.includes(key));
      if (k) fail(`${where}.${k}`, `is not part of this condition: it takes ${allowed.join(', ')}`);
    };
    if (node.label !== undefined && (typeof node.label !== 'string' || node.label === '')) fail(`${where}.label`, `is ${said(node.label)}: write a short name for the condition, or leave it out`);
    // a condition's name is the card's words too (rule 6): read as words, its underscores and hyphens as spaces
    const boast = node.label === undefined ? null : CLAIMS.exec(node.label.replace(/[_-]+/g, ' '));
    if (boast) fail(`${where}.label`, `says "${boast[0]}": the lab counts where a card fires and never says a card works; name what the condition looks for`);

    if (kind === 'all' || kind === 'any') {
      extra([kind, 'label']);
      if (!Array.isArray(node[kind]) || node[kind].length === 0) fail(`${where}.${kind}`, 'is not a list of conditions: write [ condition, … ] with at least one');
      const parts = node[kind].map((child, n) => build(child, `${where}.${kind}[${n}]`, shift));
      return asked(kind === 'all' ? (cells) => parts.every((p) => p(cells)) : (cells) => parts.some((p) => p(cells)), groupOf(kind, parts));
    }

    if (kind === 'in_a_row' || kind === 'within') {
      extra([kind, 'label']);
      const w = node[kind];
      const here = `${where}.${kind}`;
      if (!isPlain(w)) fail(here, 'is written { "sessions": N, "of": condition }');
      const stray = Object.keys(w).find((k) => !['sessions', 'ago', 'of'].includes(k));
      if (stray) fail(`${here}.${stray}`, 'is not part of a wrapper: it takes sessions, ago, of');
      if (!Number.isInteger(w.sessions) || w.sessions < 1 || w.sessions > MAX_SESSIONS) fail(`${here}.sessions`, `is ${said(w.sessions)}: write a whole number of sessions from 1 to ${MAX_SESSIONS}`);
      const ago = w.ago ?? 0;
      if (!Number.isInteger(ago) || ago < 0 || ago > MAX_SESSIONS) fail(`${here}.ago`, `is ${said(w.ago)}: write how many sessions before the night the wrapper starts, from 0 to ${MAX_SESSIONS}, or leave it out`);
      const deepest = shift + ago + w.sessions - 1;
      if (deepest > MAX_SESSIONS) fail(here, `reaches ${deepest} sessions before the night: the file holds 243 nights, so the most is ${MAX_SESSIONS}`);
      const parts = Array.from({ length: w.sessions }, (_, k) => build(w.of, `${here}.of`, shift + ago + k));
      return asked(WRAPPERS[kind] === 'every' ? (cells) => parts.every((p) => p(cells)) : (cells) => parts.some((p) => p(cells)), groupOf(WRAPPERS[kind] === 'every' ? 'all' : 'any', parts));
    }

    extra(['left', 'op', 'right', 'factor', 'value', 'label']);
    if (!OPS.includes(node.op)) fail(`${where}.op`, `is ${said(node.op)}: write one of ${OPS.join(' ')}`);
    const hasRight = Object.hasOwn(node, 'right');
    const hasValue = Object.hasOwn(node, 'value');
    if (hasRight === hasValue) fail(where, 'compares its left reading with "right" (another reading) or with "value" (a constant): write exactly one of the two');
    const test = TESTS[node.op];
    compared += 1;
    if (compared > MAX_COMPARISONS) fail('conditions', `unfold into more than ${MAX_COMPARISONS} comparisons: a wrapper inside a wrapper multiplies; ask for fewer sessions`);
    const a = ask(node.left, shift, `${where}.left`);
    if (hasValue) {
      if (Object.hasOwn(node, 'factor')) fail(`${where}.factor`, 'goes with "right" only: a constant is written whole, in "value"');
      if (typeof node.value !== 'number' || !Number.isFinite(node.value)) fail(`${where}.value`, `is ${said(node.value)}: write a number`);
      const constant = { v: node.value, r: null };
      return asked((cells) => test(compareValues(cells[a], 1, constant)), { asks: `${used[a].reading.key} ${node.op} ${node.value}`, group: null });
    }
    // a factor written as null is not a factor left out: it is refused, so no card says "null" and means 1
    const factor = Object.hasOwn(node, 'factor') ? node.factor : 1;
    if (typeof factor !== 'number' || !Number.isFinite(factor)) fail(`${where}.factor`, `is ${said(node.factor)}: write a number, or leave it out for 1`);
    const b = ask(node.right, shift, `${where}.right`);
    return asked((cells) => test(compareValues(cells[a], factor, cells[b])), { asks: `${used[a].reading.key} ${node.op} ${factor} x ${used[b].reading.key}`, group: null });
  };

  const holds = build(doc.conditions, 'conditions', 0);
  const idle = Object.keys(doc.readings).find((name) => !seen.has(name));
  if (idle) fail(`readings.${idle}`, 'is used by no condition: use it, or take it out');

  const frozen = structuredClone(doc);
  const count = used.length;
  return {
    doc: frozen,
    id: doc.id,
    version: doc.version,
    ref: `${doc.id}@${doc.version}`,
    levelsRule,
    sessions,
    used,
    /**
     * What the card asks, written one way whatever its words: the same comparisons of the same readings, with its levels
     * rule and its window. Labels, the names a card gives its readings, a default written out, the order inside a group
     * and a group of one do not show in it. Two cards with the same line fire on the same stock-nights.
     */
    asks: `levels ${levelsRule ?? 'none'}; window ${sessions ?? 'none'}; ${holds.asks}`,
    /** The things the card asks all of, each written that one way: the items of its outermost "all", or its one condition. */
    items: Object.freeze(holds.group?.kind === 'all' ? [...holds.group.items] : [holds.asks]),
    /**
     * @returns {{ result: 'fire'|'no'|'not_judged', why?: string, by?: string, cells?: object[] }} `by`: the reading that was
     *   not known, "sessions" for the card's own window, or "night" for the stock's own night when the card names no
     *   window; `cells`: every reading's number, on a fire or a "no"
     */
    judge(input, stock, i) {
      // the card's own window of sessions; a card that names none still asks the stock's own night, so a stock with no
      // price that night is never judged by a card that reads only its sector fund or SPY (rule 4)
      const why = stock.trust(i - (sessions ?? 1) + 1, i);
      if (why) return { result: RESULT.notJudged, why, by: sessions === null ? 'night' : 'sessions' };
      const cells = new Array(count);
      for (let n = 0; n < count; n += 1) {
        const cell = used[n].reading.cell(input, stock, i);
        if (cell.why) return { result: RESULT.notJudged, why: cell.why, by: used[n].name };
        cells[n] = cell;
      }
      return { result: holds(cells) ? RESULT.fire : RESULT.no, cells };
    },
  };
}

/** A built condition with what it asks: `asks`, one line; `group`, its kind and items when it is an all or an any. */
function asked(holds, { asks, group }) {
  return Object.assign(holds, { asks, group });
}

/** What a group asks: its items once each and in one order, a group inside a group of the same kind opened up, a group of one as that one. */
function groupOf(kind, parts) {
  if (parts.length === 1) return { asks: parts[0].asks, group: parts[0].group };
  const items = new Set();
  for (const p of parts) {
    if (p.group?.kind === kind) for (const item of p.group.items) items.add(item);
    else items.add(p.asks);
  }
  const list = [...items].sort();
  return list.length === 1 ? { asks: list[0], group: null } : { asks: `${kind}[${list.join(' | ')}]`, group: { kind, items: list } };
}

/** Cards from a pack: a JSON document `{ "cards": [ … ] }`. Two cards of one id and version are refused. */
export function cardsOf(pack, where = 'pack') {
  if (!isPlain(pack) || !Array.isArray(pack.cards)) throw new LabError(`${where}: a pack is written { "cards": [ card, … ] }`);
  const cards = pack.cards.map(cardOf);
  const twice = cards.find((c, n) => cards.findIndex((o) => o.ref === c.ref) !== n);
  if (twice) throw new LabError(`${where}: card "${twice.id}" version ${twice.version} is written twice: a changed card is a new version`);
  return cards;
}
