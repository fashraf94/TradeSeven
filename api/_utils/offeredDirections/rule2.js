// api/_utils/offeredDirections/rule2.js
//
// Pilot build S2 — RULE 2, the part plain code can hold: an offered direction states an area and nothing else, and a
// reason line states a stored fact and nothing else. Pure, no import. What needs the stock lists (no company's name or
// ticker) and the research form's own checks (no event word, no figure, the route comes out a direction) is held by
// catalogue.test.js, which runs every text through the form's code on the game's list and on the research list.

/** Words of advice, forecast, odds, price or event. "surgery" is a word of medicine and is not one of them. */
export const ADVICE_WORDS = /\b(buy\w*|sell(?:ing|s)?|short|should|must|will|won't|expect\w*|forecast\w*|predict\w*|likely|odds|chances?|probabl\w*|guarantee\w*|prices?|priced|targets?|upside|downside|cheap\w*|expensive|undervalued|overvalued|bargains?|winners?|losers?|best|top|hot|boom\w*|soar\w*|surg(?:e|es|ed|ing)|rall(?:y|ies|ied|ying)|crash\w*|ris(?:e|es|ing)|fall(?:s|ing)?|gain\w*|beat\w*|outperform\w*|profit\w*|returns?|opportunit\w*|picks?|recommend\w*|bets?|earnings|results?|tomorrow|tonight|soon|upcoming)\b/i;
/** A digit, a percent sign or a sign of money: an offered direction holds none. */
const FIGURE = /[0-9%$€£¥]/;
/** A sign of money: a reason line holds none (it speaks in percent only). */
const MONEY = /[$€£¥]|\b(?:dollars?|cents?|usd)\b/i;

/** What is wrong with one offered direction's text, by code; empty when nothing is. */
export function directionTextProblemsOf(text, max) {
  if (typeof text !== 'string' || text.length === 0) return ['not_text'];
  const out = [];
  if (text.length > max) out.push('too_long');
  if (text !== text.trim() || /\s{2}/.test(text)) out.push('spacing');
  if (/[.!?:;]$/.test(text)) out.push('end_punctuation');
  if (ADVICE_WORDS.test(text)) out.push('advice_word');
  if (FIGURE.test(text)) out.push('figure');
  return out;
}

/** What is wrong with a reason line (its fixed words, or the line filled), by code; empty when nothing is. */
export function whyLineProblemsOf(line) {
  if (typeof line !== 'string' || line.length === 0) return ['not_text'];
  const out = [];
  if (ADVICE_WORDS.test(line)) out.push('advice_word');
  if (MONEY.test(line)) out.push('money');
  return out;
}
