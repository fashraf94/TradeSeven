// src/components/CommandCenter/hub/monitorPictures.js
//
// Monitoring in tabs — WHICH PICTURES STAND FOR A PLAN'S IDEA, by the approved list's rules. The drawings, their names and the words that call them are
// src/data/ideaPictures.js's. A fixed list of words decides: no model is asked, and nothing is stored on a plan.
//   - THE COMPANY has the picture its symbol is listed for, else its industry's, else the plain building.
//   - WHAT IS HAPPENING has the pictures that the plan's own words call: a ready-made direction's own first, then what its direction says, then its
//     idea, in the order the words come. At most two, and never the company's own. When the words call that one alone, it stands for what is
//     happening and the company is the plain building.
//   - A PLAN SHOWS ONLY WHAT IT SAYS. Where the words call nothing, where the plan has no part, or where its parts could not be read, the company
//     stands alone. A plan without a first part has one picture before the company: no mark would stand between two.
// Pure: no React, clock, storage or read. The founder's count (scripts/idea-picture-count.mjs) loads this file in plain Node, which finds a file by its
// whole name alone: every import here is written with its ending.

import { IDEA_PICTURES } from '../../../data/ideaPictures.js';

const PLAIN = 'plain';
const pictureBy = (list, name) => Object.keys(IDEA_PICTURES).find((id) => IDEA_PICTURES[id][list]?.includes(name));

/** The picture of a company: by its symbol, else by its industry, as either stock list names it, else the plain building. */
export const pictureOfStock = (symbol, industry) => pictureBy('symbols', symbol) ?? pictureBy('industries', industry) ?? PLAIN;

/** Every word that calls a picture, the longest first, so that "power plants" is never read as something shorter inside it. */
const callingWords = () => Object.entries(IDEA_PICTURES).flatMap(([id, { words = [] }]) => words.map((word) => ({ word, id }))).sort((a, b) => b.word.length - a.word.length);

/** Every word of a sentence that calls a picture, in the order they come: `{ id, word, from, to }`. Whole words alone, and no letter is read twice. */
export function wordsThatCall(text) {
  const said = ` ${String(text ?? '').toLowerCase().replace(/[^a-z0-9&-]+/g, ' ')} `;
  const hits = [];
  for (const { word, id } of callingWords()) {
    for (let at = said.indexOf(` ${word} `); at >= 0; at = said.indexOf(` ${word} `, at + 1)) {
      const [from, to] = [at + 1, at + 1 + word.length];
      if (!hits.some((hit) => from < hit.to && to > hit.from)) hits.push({ id, word, from, to });
    }
  }
  return hits.sort((a, b) => a.from - b.from);
}

/** The pictures a sentence calls, each once. */
export const picturesCalledBy = (text) => [...new Set(wordsThatCall(text).map(({ id }) => id))];

/** The pictures a plan calls, each once and in their order: a ready-made direction's own, then what its direction says, then its idea. */
export function picturesCalledFor({ cameFrom, direction, idea }) {
  const offer = cameFrom?.offerId;
  return [...new Set([...(offer && Object.hasOwn(IDEA_PICTURES, offer) ? [offer] : []), ...picturesCalledBy(direction), ...picturesCalledBy(idea)])];
}

/**
 * A plan's pictures from left to right, the company last: `{ id, label }`.
 * @param {object} p.row          the followed plan's row
 * @param {object} p.panel        its panel
 * @param {Array|null} p.parts    monitorModel.js partsOf(...)'s
 * @param {string} p.stock        the company's short name (planBoardModel.js stockOf), its picture's label
 */
export function picturesOf({ row, panel, parts, stock }) {
  const own = pictureOfStock(panel.symbol, panel.companyInfo?.industry);
  const named = (id) => ({ id, label: IDEA_PICTURES[id].label });
  const alone = [{ id: own, label: stock }];
  if (!parts?.length) return alone;
  const called = picturesCalledFor(row);
  const happening = called.filter((id) => id !== own).slice(0, parts.some((part) => part.id === 'premise') ? 2 : 1);
  if (happening.length > 0) return [...happening.map(named), ...alone];
  return called.length > 0 ? [named(own), { id: PLAIN, label: stock }] : alone;
}
