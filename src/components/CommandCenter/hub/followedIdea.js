// src/components/CommandCenter/hub/followedIdea.js
//
// Monitoring in tabs — A FOLLOWED PLAN'S IDEA, IN ONE PLACE. The screens ask here, and nowhere else, which sentence stands for a plan's idea, and
// which of the player's own words may be quoted for a part that has no source. Both are made from the row; the panel sends neither.
//   - THE HEADING is the sentence a plan opens with (hub/planBoardModel.js openingOf), whole, as on the plan's own page. A plan that has none, from
//     a company or a ticker alone, keeps its stored line.
//   - THE WORDS are the quote out of that sentence's quoted half: without "You said", because they end a sentence of their own here. An offered
//     direction quotes nothing: the player typed nothing.
//   - A plan with no opening can still hold words the player typed: they picked a company the research had not put forward. Those are quoted as typed.
// Pure: no React, clock, storage or read.

import { openingOf } from './planBoardModel';

/** Words in quotes, as the end of a sentence: their own last mark is kept, so it never ends twice, and words without one get the full stop after the quote. */
function quotedEnd(words) {
  const said = words.trim();
  return /[.!?…]$/.test(said) ? `"${said}"` : `"${said}".`;
}

/**
 * The plan's idea as the screens draw it.
 * @returns {{ heading: string|null, quote: string|null }}  the sentence that stands for the idea, and the player's own words in quotes, with the
 *          mark that ends them; null for none
 */
export function ideaOf(row) {
  const opening = openingOf(row);
  if (opening === null) return { heading: row.idea || null, quote: row.direction ? quotedEnd(row.direction) : null };
  return { heading: opening.whole, quote: opening.said === null ? null : opening.said.slice(opening.said.indexOf('"')) };
}
