// src/components/CommandCenter/hub/slidingRow.js
//
// The row of sections WITH SIX NAMES (hub/plansTabs.js CONNECTIONS_TAB_ORDER): each keeps its own width, and the row slides wherever they do not fit,
// on every layout. The five's row is BookLayout.jsx's own and stays as it is.
//   - THE OPEN ONE IS BROUGHT INTO VIEW by the row's own `scrollLeft`, from where the two stand now. Never by scrollIntoView: that moves the page too.
//   - Only when another tab is open, or the row has other tabs, another width or longer or shorter names than the last time it was brought: a row that
//     the player slides stays where they leave it.
// A row that slides cuts off what stands outside its tabs, so a tab's focus ring is drawn inside it (`data-hub-inset-focus`, hub/hubStyle.js).
// No effect, timer, listener or observer: the row's ref calls `bringOpenTab` each time the row is drawn.

import { C, HAIR } from './hubStyle';

/** On a phone it sticks to the top of the hub's pane, as the five's does. */
export function slidingRowStyle(phone) {
  const row = { display: 'flex', overflowX: 'auto', scrollbarWidth: 'none', borderBottom: `1px solid ${HAIR}`, minWidth: 0 };
  return phone ? { ...row, position: 'sticky', top: 0, zIndex: 3, padding: '4px 6px 0', background: C.bg } : { ...row, gap: 4 };
}

export const slidingTabStyle = (phone, compact) => ({ flex: 'none', padding: phone ? '0 9px' : compact ? '0 12px' : '0 16px' });

/** The middle of the open tab goes to the middle of the row, as far as the row can slide. `brought` holds the last one this was done for. */
export function bringOpenTab(row, brought) {
  const open = row?.querySelector('[aria-selected="true"]');
  if (!open) return;
  const is = `${open.id} ${row.children.length} ${row.clientWidth} ${row.scrollWidth}`;
  if (brought.current === is) return;
  brought.current = is;
  const [box, tab] = [row.getBoundingClientRect(), open.getBoundingClientRect()];
  row.scrollLeft += tab.left + tab.width / 2 - box.left - box.width / 2;
}
