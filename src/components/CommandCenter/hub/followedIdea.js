// src/components/CommandCenter/hub/followedIdea.js
//
// Monitoring in tabs — A FOLLOWED PLAN'S IDEA, IN ONE PLACE. The screens ask here, and nowhere else, which sentences stand for a plan's idea, and
// which of the player's own words may be quoted for a part that has no source. All are made from the row; the panel's copies are never used.
//   - THE HEADING is the half from "If" on of the sentence a plan opens with (hub/planBoardModel.js openingOf), and the half that quotes the player
//     stands ABOVE it. An offered direction has one sentence and quotes nothing. A plan that has no opening, from a company or a ticker alone,
//     keeps its stored line.
//   - THE WORDS for a part without a source are the player's alone, in quotes and never after "You said": they end another sentence there. An
//     offered direction's words are the app's own. A plan with no opening can still hold typed words: the player picked a company the research had
//     not put forward.
//   - Both quotes are cut as on the board's row, and lose the one pair of quote marks the player typed around all of the words, by the same
//     functions. A plan's own page says them whole.
//   - WHAT THE COMPANY SELLS is the row's own line. An older plan has none.
// Pure: no React, clock, storage or read.

import { oneLineOf, OPENING_WORDS_MOST, openingOf, quotedWordsOf, unpairedOf } from './planBoardModel';

/** The player's own words as a sentence quotes them, or null when they typed none. Typed words that draw nothing open no plan, and are none here. */
function quoteOf({ cameFrom, direction }, opening) {
  const isTyped = cameFrom?.kind === 'company' || (opening !== null && cameFrom.kind !== 'offered');
  const words = isTyped ? unpairedOf(oneLineOf(direction)) : '';
  return words === '' ? null : `"${quotedWordsOf(words, OPENING_WORDS_MOST)}"`;
}

/**
 * The plan's idea as the screens draw it.
 * @returns {{ heading: string|null, above: string|null, quote: string|null, sells: string|null }}  the sentence that stands for the idea; the half
 *          that stands above it; the player's own words in quotes, with the mark that ends them; and what the company sells, unless that line is
 *          the heading already. null for none
 */
export function ideaOf(row) {
  const opening = openingOf(row, { most: OPENING_WORDS_MOST });
  const heading = opening?.then ?? (row.idea || null);
  return { heading, above: opening?.said ?? null, quote: quoteOf(row, opening), sells: row.sells && row.sells !== heading ? row.sells : null };
}
