// api/_utils/stockNotebook/words.js
//
// EVERY SENTENCE THE NOTEBOOK'S READER WRITES, in one file. All of them are drafts until Flash says yes (WORDS_STATUS). What a record already says
// in words of its own, such as a fact or a check's line, is shown as it stands and is not here.
//
// Plain sentences: none tells the player what to do, or what a stock does next. A number comes from the caller in tenths of a percent, so that a
// sentence and the picture beside it say the same one (BUILD_RULES §9).

export const WORDS_STATUS = 'draft';

const percent = (tenths) => `${(Math.abs(tenths) / 10).toFixed(1)}%`;
const SAME = 'at about the same price';
const moved = (tenths) => (tenths === 0 ? SAME : `${tenths > 0 ? 'up' : 'down'} ${percent(tenths)}`);

export const WORDS = Object.freeze({
  quoted: (text) => `“${text}”`,

  // the company
  source: 'Source',
  found: Object.freeze({ research: 'Found in your research.', check: 'Found by a nightly check.' }),
  /** What the check made of it, in the words Flash approved for the check's own lines (planChecks/lines.js). */
  bearing: Object.freeze({ read_through: 'It may relate to your reason.', strained: 'It may go against your reason.' }),
  cameBack: 'Came back beside a new plan.',

  // a plan that was followed
  following: 'You are following it',
  /** Who ended it, and where code did, why: the reasons a plan keeps (ideaPlans), and `code` for one that is not named here. */
  over: Object.freeze({ player: 'You stopped following it', wrong_if_price: 'Your wrong-if ended the plan', code: 'The plan ended' }),
  /** `tenths` null: no close came between its first day and its last, or one of the two is missing. */
  ending: (over, tenths) => (tenths === null ? `${over}.` : `${over}, ${moved(tenths)}.`),
  soFar: (tenths) => `So far it is ${moved(tenths)}.`,
  later: (tenths) => `A month later it was ${tenths === 0 ? SAME : `${percent(tenths)} ${tenths > 0 ? 'higher' : 'lower'}`}.`,
  question: 'The question',
  reason: (text) => `Your reason: ${text}`,
  wrongIf: (text) => `Your wrong-if: ${text}`,
  began: (text) => `It began with your words: “${text}”`,
  started: 'You started following it.',
  report: 'Its report came out.',

  // the player's own note
  wrote: 'You wrote it.',

  // what is still unknown
  planAsks: 'Your plan asks this.',
  nextCheck: (day) => `Its next check is ${day}.`,
  sells: (name) => `What does ${name} sell, and who buys it?`,
  sellsHow: Object.freeze({ dig: 'Dig Deeper can find it.', none: 'The research for your first plan can find it.' }),
  averages: 'What does it do when it comes back to its averages?',
  averagesHow: 'A look at its chart can find it.',
  plays: 'How do your plans on it turn out?',
  playsHow: 'This shelf starts with your first plan.',
});
