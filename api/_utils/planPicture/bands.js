// api/_utils/planPicture/bands.js
//
// Pilot build S3 — SUPPORT AND RESISTANCE FOR THE CHART'S BACKGROUND, pure (the build prompt, question 2): what the older
// level detector of the research window finds on the picture's own bars, each as the two prices of its band and nothing
// else, with each price as text. Its score, its word for how much stands behind a level and its explanation are left here: the detector has not been
// examined, so a band is background only, and never a level of the plan.
//
// It is handed no average: the picture draws those as lines of their own, and a band is to come from past prices.

import { WHY } from './model.js';
import { detectLevels, priceText } from './source.js';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const bandOf = ({ priceRange: { low, high } }) => ({ low, high, lowText: priceText(low), highText: priceText(high) });
const readable = (found) => isPrice(found?.priceRange?.low) && isPrice(found?.priceRange?.high);

/**
 * @param {object[]} bars  newest first, as the detector takes them
 * @returns {{ support: object[], resistance: object[], why: string|null }}  each band { low, high, lowText, highText }
 */
export function bandsOf(bars) {
  const found = detectLevels(bars.map((b) => ({ date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume })), {});
  const [support, resistance] = [found.support, found.resistance].map((list) => list.filter(readable).map(bandOf));
  return { support, resistance, why: support.length + resistance.length === 0 ? WHY.noBand : null };
}
