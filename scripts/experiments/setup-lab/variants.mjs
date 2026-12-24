// scripts/experiments/setup-lab/variants.mjs
//
// The offline setup lab, VARIANTS (session 2). A variant is a card with ONE FIELD CHANGED, saved as a new version that names
// its parent. Its sheet sets the two side by side: the parent's fires, the variant's, how many were gained and lost, and how
// many nights and stocks moved. Counts only: a sheet says where two cards fire, never which is better (rules 1 and 6).
//
// THE ONE FIELD is named by its path in the card's document, as a JSON pointer:
//   /conditions/all/4/factor          a number of one condition
//   /conditions/all/3                 one condition, replaced whole
//   /conditions/all/-                 a condition added at the end of a list
//   /conditions/all/2  with to: null  a condition taken out of a list
//   /readings/high20/params/n         a number of one reading
//   /levelsRule, /sessions            the card's levels rule, or its window of sessions
// Nothing else of a card can be the field: its id, name, family and status are not what it looks for. And the field is one
// place, never a whole list: a card's list of conditions or its readings as a whole, or a new value that is a list, are
// refused, so a variant cannot rewrite a card and call it one change. (A card whose conditions are a single comparison has
// that comparison as its one place: /conditions.) One place may hold a group: "held for two closes" is two comparisons in
// the place of one, and the sheet shows the old value and the new whole.
//
// WHAT IS REFUSED AS NO CHANGE. A new value the card already has; and a change that leaves the card asking exactly what
// its parent asks (a label, an order inside a group, a default written out): that would be a new version of the same card.
// null takes a condition out of a list or clears /levelsRule or /sessions, and is refused anywhere else, where the card
// form would read it as "left out" while the record said "null".
//
// THE VARIANT'S WORDS. A variant keeps its parent's name. Its description says which version it was made from, which field
// changed, and that the sentence after is the parent's own: the parent's words no longer describe it in that one place.
//
// READINGS ARE THE CARD'S VOCABULARY, NOT ITS RULE. A new condition may need a reading the parent has no name for, and a
// replaced condition may leave one of the parent's readings unused. So a change may bring new readings with it (`readings`:
// new names only, each used by the changed card), and readings no condition uses any more are dropped. Both are written in
// the variant's `change` beside the field, so nothing moves unsaid; neither can change what a condition that was not touched
// reads, because a name the parent already has cannot be given again.

import { cardOf } from './cards.mjs';
import { LAB_VERSION, LabError, RESULT, UNTESTED } from './constants.mjs';
import { CODE, runCards, tablesOf } from './runner.mjs';
import { LIST_VERSION } from './source.mjs';

const fail = (where, message) => { throw new LabError(`variant: ${where} ${message}`); };
const said = (v) => JSON.stringify(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The parts of a card a variant may change. */
export const CHANGEABLE = Object.freeze(['conditions', 'readings', 'levelsRule', 'sessions']);

/** The fields null clears: a card may have no levels rule and no window of its own. Anywhere else null is refused. */
const CLEARABLE = Object.freeze(['/levelsRule', '/sessions']);
/** A reading's name, as the card form takes it. */
const NAME = /^[a-z][a-z0-9_]*$/;

/** The same value, whatever order its keys were written in. */
export const canonical = (v) => JSON.stringify(v, (_, x) => (isPlain(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const same = (a, b) => canonical(a) === canonical(b);

/** The steps of a field's path. */
export function stepsOf(field) {
  if (typeof field !== 'string' || !field.startsWith('/') || field.length < 2) fail('"field"', `is ${said(field)}: write the path of the one field, like /conditions/all/3 or /readings/high20/params/n`);
  const steps = field.slice(1).split('/').map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
  if (!CHANGEABLE.includes(steps[0])) fail('"field"', `is ${said(field)}: a variant changes what a card looks for, under ${CHANGEABLE.map((c) => `/${c}`).join(', ')}`);
  if (steps.some((s) => s === '' || s === '__proto__' || s === 'constructor' || s === 'prototype')) fail('"field"', `is ${said(field)}: every step of the path names a field or a place in a list`);
  return steps;
}

/**
 * Where a path leads in a document: the holder of its last step, that step as a key or an index, and what is there now.
 * `there: false`: nothing is written there (a key not written, or "-", the place after a list's last).
 */
function placeOf(doc, field) {
  const steps = stepsOf(field);
  let holder = doc;
  steps.slice(0, -1).forEach((step, n) => {
    const here = `/${steps.slice(0, n + 1).join('/')}`;
    const next = Array.isArray(holder) ? (/^(0|[1-9]\d*)$/.test(step) ? holder[Number(step)] : undefined) : Object.hasOwn(holder, step) ? holder[step] : undefined;
    if (next === null || typeof next !== 'object') fail('"field"', `is ${said(field)}: the card has nothing at ${here} to go into`);
    holder = next;
  });
  const last = steps.at(-1);
  if (Array.isArray(holder)) {
    if (last === '-') return { holder, key: holder.length, there: false, from: null };
    if (!/^(0|[1-9]\d*)$/.test(last) || Number(last) >= holder.length) fail('"field"', `is ${said(field)}: the list there has ${holder.length} entries, numbered from 0; write "-" for a new one at its end`);
    return { holder, key: Number(last), there: true, from: holder[Number(last)] };
  }
  const there = Object.hasOwn(holder, last);
  return { holder, key: last, there, from: there ? holder[last] : null };
}

/** What a card's document holds at a field: `{ there, value }`. */
export function valueAt(doc, field) {
  const { there, from } = placeOf(doc, field);
  return { there, value: from };
}

/** Every reading a tree of conditions names. */
function namesIn(node, out = new Set()) {
  if (Array.isArray(node)) node.forEach((n) => namesIn(n, out));
  else if (isPlain(node)) {
    for (const side of ['left', 'right']) if (typeof node[side] === 'string') out.add(node[side]);
    for (const kind of ['all', 'any']) if (node[kind] !== undefined) namesIn(node[kind], out);
    for (const kind of ['in_a_row', 'within']) if (isPlain(node[kind])) namesIn(node[kind].of, out);
  }
  return out;
}

/** The conditions that read a reading, each by its label, or by its path where it has none. */
function readersOf(node, name, here = '/conditions', out = []) {
  if (!isPlain(node)) return out;
  if (node.left === name || node.right === name) out.push(typeof node.label === 'string' ? node.label : here);
  for (const kind of ['all', 'any']) if (Array.isArray(node[kind])) node[kind].forEach((child, n) => readersOf(child, name, `${here}/${kind}/${n}`, out));
  for (const kind of ['in_a_row', 'within']) if (isPlain(node[kind])) readersOf(node[kind].of, name, `${here}/${kind}/of`, out);
  return out;
}

/**
 * A variant of a card: the parent with one field changed, as a new version that names it. The card form's own validator
 * checks the result, so a change that leaves a malformed card is refused with that validator's line.
 * @param {object} parent the parent card (cards.mjs cardOf's) or its document
 * @param {{ field: string, to: any, readings?: Record<string, object|string> }} change the one field and its new value;
 *   `readings`: readings the new value names that the parent has no name for
 * @param {{ version?: number }} [o] the variant's version: the parent's plus one when not given
 * @returns the variant, checked and ready (cardOf's): its document carries `parent` and `change`
 */
export function variantOf(parent, change, { version } = {}) {
  const parentDoc = parent?.doc ?? parent;
  if (!isPlain(parentDoc) || typeof parentDoc.id !== 'string') fail('the parent', 'is not a card');
  if (!isPlain(change)) fail('the change', 'is written { "field": "<the path of the one field>", "to": <its new value> }');
  const stray = Object.keys(change).find((k) => !['field', 'to', 'readings'].includes(k));
  if (stray) fail(`"${stray}"`, 'is not part of a change: it takes field, to, readings');
  if (!Object.hasOwn(change, 'to') || change.to === undefined) fail('"to"', 'is missing: write the field\'s new value');
  const next = version ?? parentDoc.version + 1;
  if (!Number.isInteger(next) || next <= parentDoc.version) fail('its version', `is ${said(next)}: a variant of version ${parentDoc.version} is a later version`);

  const doc = structuredClone(parentDoc);
  const steps = stepsOf(change.field);
  const wholeList = steps.length === 1 && (steps[0] === 'readings' || (steps[0] === 'conditions' && ['all', 'any'].some((k) => Array.isArray(parentDoc.conditions?.[k]))));
  if (wholeList) fail('"field"', `is ${said(change.field)}, the whole of the card's ${steps[0]}: name the one place inside it, like /${steps[0]}/${steps[0] === 'readings' ? Object.keys(parentDoc.readings)[0] : 'all/0'}`);
  if (Array.isArray(change.to)) fail('"to"', 'is a list: a variant changes one field; name one entry of the list, or "-" for a new one at its end');
  const place = placeOf(doc, change.field);
  if (place.there && same(place.from, change.to)) fail('"to"', `is ${said(change.to)}, what the card already has at ${change.field}: a variant changes one field`);
  if (Array.isArray(place.holder) && change.to === null) {
    // null in a list's place takes that one condition out
    if (!place.there) fail('"to"', 'is null at the end of a list: there is nothing there to take out');
    if (place.holder.length === 1) fail('"to"', `is null at ${change.field}, the only condition of its list: a list keeps at least one`);
    place.holder.splice(place.key, 1);
  } else {
    // anywhere else the card form would read null as "left out" (a factor of null as 1) while the record said "null"
    if (change.to === null && !CLEARABLE.includes(change.field)) fail('"to"', `is null at ${change.field}: null takes a condition out of a list, or clears ${CLEARABLE.join(' or ')}. To take a field out of a condition, replace the condition whole`);
    place.holder[place.key] = structuredClone(change.to);
  }

  if (Object.hasOwn(change, 'readings') && !isPlain(change.readings)) fail('"readings"', `is ${said(change.readings)}: write { "<a new name>": { "id": "<a reading of the catalogue>", "params": { … } } }, or leave it out`);
  const added = change.readings ?? {};
  for (const [name, spec] of Object.entries(added)) {
    // a name is checked here as the card form checks it, so the record never lists a reading the card does not hold
    if (!NAME.test(name)) fail(`readings.${name}`, 'is not a name the conditions can use: write lower case letters, digits and underscores, starting with a letter');
    if (Object.hasOwn(parentDoc.readings, name)) fail(`readings.${name}`, 'is a name the parent already uses: a change brings new names only, so no other condition reads something else');
    doc.readings[name] = structuredClone(spec);
  }
  // a reading the changed card no longer names is dropped; one the change brought and does not use is refused by the validator
  const used = namesIn(doc.conditions);
  const dropped = Object.keys(parentDoc.readings).filter((name) => Object.hasOwn(doc.readings, name) && !used.has(name));
  for (const name of dropped) delete doc.readings[name];

  doc.version = next;
  doc.status = UNTESTED;
  doc.parent = { id: parentDoc.id, version: parentDoc.version };
  // a changed reading is read by conditions the path does not name: the record names them, so nothing moves unsaid
  const readBy = steps[0] === 'readings' ? readersOf(doc.conditions, steps[1]) : [];
  doc.change = { field: change.field, from: place.there ? structuredClone(place.from) : null, to: structuredClone(change.to), readingsAdded: structuredClone(added), readingsDropped: dropped, readBy };
  // the parent's own words no longer describe the variant in that one place, so the variant says whose words they are
  doc.description = `Version ${parentDoc.version} of "${parentDoc.id}" with one field changed: ${change.field}. What version ${parentDoc.version} says of itself: ${parentDoc.description}`;
  // a variant is not the card its parent was copied from
  delete doc.source;
  const variant = cardOf(doc);
  // a label, an order or a default written out is no change to what a card looks for: it would be a new version of the same card
  if (variant.asks === cardOf(parentDoc).asks) fail('"to"', `at ${change.field} leaves the card asking exactly what version ${parentDoc.version} asks: a label, an order or a default written out is not a change to what a card looks for`);
  return variant;
}

/**
 * An idea, whatever the version, the path or the words: what the change takes out of what the card asks, and what it puts
 * in. A label, the name a card gives a reading, a default written out and the place in a list do not show in it; so the
 * same condition added to a later version, or written with another label, is the same idea. Read off the two cards as the
 * card form built them (cards.mjs `items`), never off the change as it was written.
 */
export function ideaOf(parent, variant) {
  const [was, now] = [new Set(parent.items), new Set(variant.items)];
  const parts = [];
  if (parent.levelsRule !== variant.levelsRule) parts.push(`levels rule ${parent.levelsRule ?? 'none'} becomes ${variant.levelsRule ?? 'none'}`);
  if (parent.sessions !== variant.sessions) parts.push(`window ${parent.sessions ?? 'none'} becomes ${variant.sessions ?? 'none'}`);
  const out = parent.items.filter((x) => !now.has(x));
  const into = variant.items.filter((x) => !was.has(x));
  if (out.length > 0) parts.push(`no longer asks ${out.join(' | ')}`);
  if (into.length > 0) parts.push(`asks ${into.join(' | ')}`);
  return `${parent.id}: ${parts.join('; ')}`;
}

const FIRE = CODE[RESULT.fire];
const NOT_JUDGED = CODE[RESULT.notJudged];

/**
 * A variant's sheet: where the parent fires and where the variant does, on the same input. Counts only.
 * @param {object} input input.mjs loadInput's or inputOf's
 * @param {object} parent the parent card
 * @param {object} variant its variant (variantOf's)
 * @param {{ stocks?: string[] }} [o] a part of the input's stocks, in the input's order
 */
export function sheetOf(input, parent, variant, { stocks = input.stocks } = {}) {
  const named = variant.doc.parent;
  if (!isPlain(named) || named.id !== parent.id || named.version !== parent.version) fail('the sheet', `is asked for ${variant.ref} beside ${parent.ref}, which is not the parent it names`);
  const run = runCards(input, [parent, variant], { rows: false, grid: true, stocks });
  const tables = tablesOf(run);
  const N = input.sessions.length;
  const [a, b] = run.grids;
  const fires = { parent: 0, variant: 0, kept: 0, gained: 0, lost: 0 };
  const gained = { total: 0, whereTheParentSaidNo: 0, whereTheParentCouldNotBeJudged: 0 };
  const lost = { total: 0, whereTheVariantSaysNo: 0, whereTheVariantCouldNotBeJudged: 0 };
  const nights = { parent: new Uint8Array(N), variant: new Uint8Array(N), gained: new Uint8Array(N), lost: new Uint8Array(N) };
  const moved = { parent: new Set(), variant: new Set(), gained: new Set(), lost: new Set() };
  stocks.forEach((symbol, at) => {
    for (let i = 0; i < N; i += 1) {
      const [x, y] = [a[at * N + i], b[at * N + i]];
      if (x !== FIRE && y !== FIRE) continue;
      if (x === FIRE) { fires.parent += 1; nights.parent[i] = 1; moved.parent.add(symbol); }
      if (y === FIRE) { fires.variant += 1; nights.variant[i] = 1; moved.variant.add(symbol); }
      if (x === FIRE && y === FIRE) fires.kept += 1;
      else if (y === FIRE) {
        fires.gained += 1; gained.total += 1; nights.gained[i] = 1; moved.gained.add(symbol);
        if (x === NOT_JUDGED) gained.whereTheParentCouldNotBeJudged += 1; else gained.whereTheParentSaidNo += 1;
      } else {
        fires.lost += 1; lost.total += 1; nights.lost[i] = 1; moved.lost.add(symbol);
        if (y === NOT_JUDGED) lost.whereTheVariantCouldNotBeJudged += 1; else lost.whereTheVariantSaysNo += 1;
      }
    }
  });
  const count = (flags) => flags.reduce((n, v) => n + v, 0);
  const either = (p, q) => p.reduce((n, v, i) => n + (v || q[i] ? 1 : 0), 0);
  const [p, v] = tables.cards;
  return {
    lab: LAB_VERSION,
    inputSha256: input.source?.sha256 ?? null,
    listVersion: LIST_VERSION,
    status: UNTESTED,
    parent: { id: parent.id, version: parent.version },
    variant: { id: variant.id, version: variant.version },
    change: variant.doc.change,
    idea: ideaOf(parent, variant),
    stocks: stocks.length,
    nightsHeld: N,
    stockNights: stocks.length * N,
    fires,
    gained,
    lost,
    nights: { withAParentFire: count(nights.parent), withAVariantFire: count(nights.variant), gainedAFire: count(nights.gained), lostAFire: count(nights.lost), moved: either(nights.gained, nights.lost) },
    stocksCounted: { withAParentFire: moved.parent.size, withAVariantFire: moved.variant.size, gainedAFire: moved.gained.size, lostAFire: moved.lost.size, moved: new Set([...moved.gained, ...moved.lost]).size },
    couldNotBeJudged: { parent: p.couldNotBeJudged, variant: v.couldNotBeJudged },
    independentFires: { parent: p.independent.independent, variant: v.independent.independent },
  };
}

const tallyLine = (tally) => Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';

/** A sheet as a page a person reads. Counts only. */
export function renderSheet(sheet) {
  const { fires, gained, lost, nights, stocksCounted: stocks, change } = sheet;
  return [
    `## ${sheet.variant.id}, version ${sheet.variant.version}: a variant of version ${sheet.parent.version}`,
    '',
    `${UNTESTED}. One field changed: \`${change.field}\`, from \`${said(change.from)}\` to \`${said(change.to)}\`.${Object.keys(change.readingsAdded).length > 0 ? ` Readings brought with it: ${Object.entries(change.readingsAdded).map(([name, spec]) => `${name} = \`${said(spec)}\``).join(', ')}.` : ''}${change.readingsDropped.length > 0 ? ` Readings no longer used: ${change.readingsDropped.join(', ')}.` : ''}${(change.readBy ?? []).length > 0 ? ` Conditions that read the changed reading, so all of them moved: ${change.readBy.join(', ')}.` : ''}`,
    `The idea, however it is written: ${sheet.idea}.`,
    `Input SHA-256 \`${sheet.inputSha256}\`. Lab \`${sheet.lab}\`. ${sheet.stocks} stocks on ${sheet.nightsHeld} nights: ${sheet.stockNights} stock-nights.`,
    '',
    '| | Parent | Variant |',
    '| --- | --- | --- |',
    `| Fires | ${fires.parent} | ${fires.variant} |`,
    `| Nights with a fire | ${nights.withAParentFire} | ${nights.withAVariantFire} |`,
    `| Stocks with a fire | ${stocks.withAParentFire} | ${stocks.withAVariantFire} |`,
    `| Independent fires | ${sheet.independentFires.parent} | ${sheet.independentFires.variant} |`,
    `| Could not be judged | ${sheet.couldNotBeJudged.parent.total} | ${sheet.couldNotBeJudged.variant.total} |`,
    '',
    `- Fires on both: ${fires.kept}.`,
    `- Fires gained (the variant fires, the parent does not): ${gained.total}. The parent said no on ${gained.whereTheParentSaidNo} and could not be judged on ${gained.whereTheParentCouldNotBeJudged}.`,
    `- Fires lost (the parent fires, the variant does not): ${lost.total}. The variant says no on ${lost.whereTheVariantSaysNo} and could not be judged on ${lost.whereTheVariantCouldNotBeJudged}.`,
    `- Nights that moved: ${nights.moved} of ${sheet.nightsHeld} (${nights.gainedAFire} gained a fire, ${nights.lostAFire} lost one).`,
    `- Stocks that moved: ${stocks.moved} of ${sheet.stocks} (${stocks.gainedAFire} gained a fire, ${stocks.lostAFire} lost one).`,
    `- Why the variant could not be judged: ${tallyLine(sheet.couldNotBeJudged.variant.byWhy)}.`,
    '',
    'These are counts of where two cards fire. Nothing here says which is the better card.',
    '',
  ].join('\n');
}
