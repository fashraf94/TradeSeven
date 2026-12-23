// api/_utils/planPicture/plan.js
//
// Pilot build S3 — THE PLAN'S OWN MARKS FOR THE CHART, pure: the wrong-if's price level, its date, the next check's date and
// the next report. Only what the plan, or the finished form, already stores (rule 9): each is copied field by named field,
// nothing is worked out again, and nothing of research's words, sources or notes is read.
//
// THE LEVEL AND THE SPLITS. The level is a price as it stood after the close it was set from (`closeDate`). A stored split
// dated between that day and the picture's night, either way round, puts the level and the candles on two bases: the level
// is then withheld, by name, and never restated here.

import { WHY } from './model.js';
import { exactSplitsIn, priceText } from './source.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const oneOf = (v, list) => (list.includes(v) ? v : null);

/** The wrong-if a plan froze from its form, or a finished form holds: only a filled one counts. */
const wrongIfOf = (fields) => (isObject(fields?.wrongIf) && fields.wrongIf.state === 'filled' && isObject(fields.wrongIf.value) ? fields.wrongIf : null);

/**
 * What the marks are read from, whether the caller handed in a followed plan or a finished form not followed yet.
 * @param {{ plan?: object|null, form?: object|null }} a
 */
export const marksSourceOf = ({ plan = null, form = null }) => (plan !== null
  ? { fields: isObject(plan.research?.fields) ? plan.research.fields : {}, nextCheck: isObject(plan.nextCheck) ? plan.nextCheck : {} }
  : { fields: isObject(form?.fields) ? form.fields : {}, nextCheck: isObject(form?.fields?.nextCheck) ? form.fields.nextCheck : {} });

/** The day the wrong-if's price was set from, for the reader: the stored splits are needed back to it. Null when it has none. */
export function levelSetOn(from) {
  const w = wrongIfOf(from.fields);
  return w?.check === 'price' && isDay(w.value.closeDate) ? w.value.closeDate : null;
}

function levelOf(w, { history, night }) {
  const no = (why) => ({ level: null, text: null, direction: null, setOn: null, why });
  if (w === null) return no(WHY.notStored);
  if (w.check !== 'price') return no(WHY.notAPrice);
  const { level, closeDate, direction } = w.value;
  if (!isPrice(level) || !isDay(closeDate)) return no(WHY.notStored);
  const [first, last] = closeDate < night ? [closeDate, night] : [night, closeDate];
  if (exactSplitsIn(history, first, last).length > 0) return no(WHY.splitSince);
  return { level, text: priceText(level), direction: oneOf(direction, ['falls', 'rises']), setOn: closeDate, why: null };
}

function wrongIfDateOf(w) {
  if (w === null) return { date: null, why: WHY.notStored };
  if (w.check !== 'date') return { date: null, why: WHY.notADate };
  return isDay(w.value.date) ? { date: w.value.date, why: null } : { date: null, why: WHY.notStored };
}

/**
 * The next report the plan stores: the one its next check waits on, else the first after the picture's night of those the
 * form found when it set the check. No calendar is asked.
 */
function nextReportOf({ fields, nextCheck }, night) {
  if (nextCheck.rule === 'earnings' && isDay(nextCheck.date) && hasText(nextCheck.earningsSymbol)) return { date: nextCheck.date, symbol: nextCheck.earningsSymbol, why: null };
  const stored = Array.isArray(fields.nextCheck?.earningsWithin15) ? fields.nextCheck.earningsWithin15 : [];
  const ahead = stored.filter((e) => isObject(e) && isDay(e.date) && hasText(e.symbol) && e.date > night)
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.symbol < b.symbol ? -1 : 1));
  return ahead.length > 0 ? { date: ahead[0].date, symbol: ahead[0].symbol, why: null } : { date: null, symbol: null, why: WHY.noReportStored };
}

/**
 * @param {object} from     marksSourceOf's
 * @param {object} a
 * @param {object} a.history  the stock's history, its stored splits read through the later of the night and the level's day
 * @param {string} a.night
 */
export function marksOf(from, { history, night }) {
  const w = wrongIfOf(from.fields);
  return {
    wrongIf: levelOf(w, { history, night }),
    wrongIfDate: wrongIfDateOf(w),
    nextCheck: { date: isDay(from.nextCheck.date) ? from.nextCheck.date : null, why: isDay(from.nextCheck.date) ? null : WHY.notStored },
    nextReport: nextReportOf(from, night),
  };
}
