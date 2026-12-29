// api/_utils/offeredDirections/night.js
//
// Pilot build S2 — THE STORED NIGHT AND THE ANSWER, as shapes. Pure: reader.js reads and creates the document; this
// file says what it holds and how an answer is made from it.
//
// THE STORED NIGHT, offeredDirectionNights/{night}: the three ids with each one's reason code and the numbers its line
// is filled from, what was missing, the facts the choice rested on, and the versions it was made under. It holds prices,
// counts and catalogue ids only. NOTHING ABOUT A PLAYER IS IN IT (rule 7): no player asked for it by name, and none is
// recorded. It is created once and never written again.
//
// THE ANSWER: { night, state, offered: [{ id, text, why, whyCode }], areas, missing, version }. The words come from the
// catalogue and the lines at the time of the answer, by the stored id and the stored numbers, so what is shown for an
// id is always what a start by that id uses. `areas` is always empty in this build, and `missing` names it (ruling 7 of
// 23 Dec 2026).

import { CATALOGUE_VERSION, isHeld, offeredEntryOf } from './catalogue.js';
import { LINES_VERSION } from './lines.js';
import { MISSING, NIGHT_SCHEMA_VERSION, OFFERED_COUNT, OFFERED_DIRECTIONS_VERSION, STATES } from './model.js';
import { LIST_VERSION, NOT_TRUSTED_VERSION } from './source.js';
import { whyLineOf } from './words.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** One offered direction as an answer carries it, or null when its id is not the catalogue's or its line cannot be filled. */
export function offeredOf(night, chosen) {
  const entry = isObject(chosen) ? offeredEntryOf(chosen.id) : null;
  if (!entry) return null;
  if (chosen.whyCode === null || chosen.whyCode === undefined) return { id: entry.id, text: entry.text, why: null, whyCode: null };
  // a code that is no line's gets no line from words.js, so the whole stored night is then not understood
  const why = isObject(chosen.blanks) ? whyLineOf(chosen.whyCode, { ...chosen.blanks, night }) : null;
  return why === null ? null : { id: entry.id, text: entry.text, why, whyCode: chosen.whyCode };
}

/** The document a night stores. `chosen`: the chooser's answer; `basis`: what the choice rested on (prices and counts). */
export function nightDocOf({ night, createdAt, chosen, basis }) {
  return {
    schemaVersion: NIGHT_SCHEMA_VERSION,
    version: OFFERED_DIRECTIONS_VERSION,
    night,
    createdAt,
    offered: chosen.offered.map(({ slot, id, whyCode, blanks }) => ({ slot, id, whyCode: whyCode ?? null, blanks: blanks ?? null })),
    missing: [...chosen.missing],
    basis,
    madeWith: { catalogue: CATALOGUE_VERSION, lines: LINES_VERSION, list: LIST_VERSION, notTrusted: NOT_TRUSTED_VERSION },
  };
}

/**
 * A stored night read back: `{ offered, missing }`, or null when it is not one this code can read whole. A night that
 * holds an entry held since it was stored is not one either, so a held entry is shown from no night: that night then
 * shows its rotation's three, and storedIdsOf still gives every id it showed, for the night after to step past.
 */
export function storedNightOf(night, data) {
  if (!isObject(data) || data.schemaVersion !== NIGHT_SCHEMA_VERSION || data.version !== OFFERED_DIRECTIONS_VERSION || data.night !== night) return null;
  if (!Array.isArray(data.offered) || data.offered.length !== OFFERED_COUNT || !Array.isArray(data.missing) || data.missing.some((m) => typeof m !== 'string')) return null;
  const offered = data.offered.map((o) => offeredOf(night, o));
  if (offered.some((o) => o === null || isHeld(o.id)) || new Set(offered.map((o) => o.id)).size !== offered.length) return null;
  return { offered, missing: [...data.missing] };
}

/**
 * The catalogue ids a stored night holds, for barring them on the market night after: its three; or, for a document this
 * code cannot read whole, each id still found under `offered` that the catalogue holds (what it showed while it could be
 * read). Never a guess: an id that is not the catalogue's is left out.
 */
export function storedIdsOf(night, data) {
  const stored = storedNightOf(night, data);
  if (stored) return stored.offered.map((o) => o.id);
  const held = isObject(data) && Array.isArray(data.offered) ? data.offered : [];
  return [...new Set(held.map((o) => (isObject(o) ? offeredEntryOf(o.id)?.id ?? null : null)).filter((id) => id !== null))];
}

/** An answer. `areas` is not built yet: always empty, and named in `missing`. */
export function answerOf({ night, state, offered, missing }) {
  return { night, state, offered, areas: [], missing: [MISSING.areas, ...missing], version: OFFERED_DIRECTIONS_VERSION };
}

/** The answer while the switch is off: nothing was read, so nothing is said to be missing. */
export const offAnswer = () => ({ night: null, state: STATES.off, offered: [], areas: [], missing: [], version: OFFERED_DIRECTIONS_VERSION });
