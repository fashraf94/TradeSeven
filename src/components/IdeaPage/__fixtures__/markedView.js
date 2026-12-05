// src/components/IdeaPage/__fixtures__/markedView.js
//
// THE IDEA'S PAGE — a test helper shared by the model's tests (ideaPageModel.test.js, slice I1) and the page's
// (IdeaPage.jsdom.test.jsx, slice I2). Moved here from the model's test file by slice I2, unchanged in what it does.
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

/** The fields whose words are chosen from a list, not written: they keep their words in a marked sample. */
export const CHOSEN = /^(state|slot|desk|held\.form|(pins|pinsLegend|nights)\[\d+\]\.kind|nights\[\d+\]\.call\.kind|names\[\d+\]\.state)$/;

/**
 * A view with every word of its own made unique: a reader (or a page) that wrote a word of its own, even one the samples
 * all share, would show against it. Its numbers stay as they are: IB-18 ties progress to its day and length, so a
 * progress set apart from them is a problem of the view, not a mark. The view passed in is not changed.
 */
export function markedView(view) {
  let count = 0;
  const mark = (value, at) => {
    if (typeof value === 'string') return CHOSEN.test(at) ? value : `${value} ·${(count += 1)}`;
    if (Array.isArray(value)) return value.map((x, k) => mark(x, `${at}[${k}]`));
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, x]) => [key, mark(x, at ? `${at}.${key}` : key)]));
    }
    return value;
  };
  return mark(view, '');
}
