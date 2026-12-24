// api/_utils/offeredDirections/catalogue.js
//
// Pilot build S2 — THE CATALOGUE, LOOKED UP. Pure. The entries and their words are lines.js's; this file finds one by its
// id, gives the rotation's order, and says what is wrong with a catalogue (rule 2's plain part, and the rulings' sizes).
//
// offeredTextOf IS THE LOOKUP THE ROUTE USES for a start by an offer's id: it answers over the WHOLE catalogue, whatever
// was offered tonight, so an id offered on an earlier night still finds its words. It reads nothing.

import { createHash } from 'node:crypto';
import { CATALOGUE, SECTOR_NAMES } from './lines.js';
import { ROTATION_LANES, ROTATION_SPREAD, ROTATION_STEP, TEXT_MAX } from './model.js';
import { directionTextProblemsOf } from './rule2.js';

const BY_ID = new Map(CATALOGUE.map((e) => [e.id, e]));

/** The catalogue's entry for an id (`{ id, text, sectors }`), or null. */
export const offeredEntryOf = (id) => (typeof id === 'string' && BY_ID.has(id) ? BY_ID.get(id) : null);
/** An offered direction's words by its id, or null when no entry has that id. */
export const offeredTextOf = (id) => offeredEntryOf(id)?.text ?? null;

/** The sectors, by id, in the order lines.js names them. */
export const SECTOR_IDS = Object.freeze(Object.keys(SECTOR_NAMES));

/** The catalogue's version: the first 12 hex characters of the SHA-256 of every id with its words and sectors. */
export const CATALOGUE_VERSION = createHash('sha256').update(JSON.stringify(CATALOGUE.map((e) => [e.id, e.text, e.sectors])), 'utf8').digest('hex').slice(0, 12);

/** The rotation's order over a catalogue: every ROTATION_STEP-th entry, round and round. */
export const rotationOrderOf = (catalogue) => Object.freeze(catalogue.map((_e, i) => catalogue[(i * ROTATION_STEP) % catalogue.length].id));
export const ROTATION_ORDER = rotationOrderOf(CATALOGUE);

const ID_SHAPE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const sharesASector = (a, b) => a.sectors.some((s) => b.sectors.includes(s));

/**
 * What is wrong with a catalogue, one line a problem; empty when nothing is. Its ids and texts are each used once; each
 * text passes rule 2's plain part; each entry names sectors that exist; every sector has at least two entries; and the
 * rotation's order holds every entry once, in whole lanes, with no two neighbours, no night's three and no two entries
 * of a lane sharing a sector.
 */
export function catalogueProblemsOf(catalogue = CATALOGUE) {
  const out = [];
  const ids = new Set();
  const texts = new Set();
  for (const e of catalogue) {
    const id = typeof e?.id === 'string' ? e.id : 'no_id';
    if (!ID_SHAPE.test(id)) out.push(`${id}: id_shape`);
    if (ids.has(id)) out.push(`${id}: id_twice`);
    ids.add(id);
    for (const p of directionTextProblemsOf(e?.text, TEXT_MAX)) out.push(`${id}: ${p}`);
    const key = typeof e?.text === 'string' ? e.text.toLowerCase() : '';
    if (texts.has(key)) out.push(`${id}: text_twice`);
    texts.add(key);
    if (!Array.isArray(e?.sectors) || e.sectors.length === 0 || e.sectors.some((s) => !SECTOR_IDS.includes(s)) || new Set(e.sectors).size !== e.sectors.length) out.push(`${id}: sectors`);
  }
  if (out.length > 0) return out;
  for (const s of SECTOR_IDS) if (catalogue.filter((e) => e.sectors.includes(s)).length < 2) out.push(`${s}: fewer_than_two`);
  const n = catalogue.length;
  const order = rotationOrderOf(catalogue).map((id) => catalogue.find((e) => e.id === id));
  if (new Set(order).size !== n) out.push('rotation: not_every_entry_once');
  else if (n < 3 * ROTATION_SPREAD) out.push('rotation: too_few_for_three_apart');
  else if (n % ROTATION_LANES !== 0) out.push('rotation: not_whole_lanes');
  else {
    // a lane is every ROTATION_LANES-th place. A slot that steps past an entry steps along its lane, so no two of a
    // lane's entries may share a sector: the night's three then stay in three sectors wherever a slot lands
    for (let lane = 0; lane < ROTATION_LANES; lane += 1) {
      const inLane = order.filter((_e, i) => i % ROTATION_LANES === lane);
      for (let i = 0; i < inLane.length; i += 1) {
        for (let j = i + 1; j < inLane.length; j += 1) if (sharesASector(inLane[i], inLane[j])) out.push(`rotation: a_lane_shares_a_sector (${inLane[i].id}, ${inLane[j].id})`);
      }
    }
    for (let i = 0; i < n; i += 1) {
      const [a, next, b, c] = [order[i], order[(i + 1) % n], order[(i + ROTATION_SPREAD) % n], order[(i + 2 * ROTATION_SPREAD) % n]];
      if (sharesASector(a, next)) out.push(`rotation: neighbours_share_a_sector (${a.id}, ${next.id})`);
      // the second and the third of this night are the first and the second of the night ROTATION_SPREAD places on
      if (sharesASector(a, b) || sharesASector(a, c)) out.push(`rotation: a_night_shares_a_sector (${a.id}, ${b.id}, ${c.id})`);
    }
  }
  return out;
}
