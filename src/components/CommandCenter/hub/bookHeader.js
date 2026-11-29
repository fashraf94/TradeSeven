// src/components/CommandCenter/hub/bookHeader.js
//
// The portfolio hub's slice 5 — THE HEADER'S MARKET STATE in the book layout (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// PH-16; Amendment D PH-49). The header keeps today's date as today's header draws it and puts the market state where the account's name
// is today. The state is the one the hub already reads at render: hub/useHubReaders.js reads getMarketState() once per render for the
// games and, with the switch on, hands that same read out with its sections, with the instant it was made (`sections.market`:
// `{ read, at }`, review S5W-1). CommandCenterHub.jsx useShared writes the date of that instant, in today's header's own format, and
// this word after it. So both are as of the readers' last render; nothing here, or anywhere in the hub, ticks.
//
// bookMarketWordOf(market): the word for the built market state's `state` (src/utils/marketSchedule.js getMarketState) — "Market open"
// while it is OPEN; "Market closed" on a day it calls closed (CLOSED_WEEKEND, CLOSED_HOLIDAY); "After hours" for the rest of a trading day
// (CLOSED_AFTERHOURS, before the open and after the close, and PRE_MARKET, the ten minutes before the open). Any other value has no word
// (null): nothing is guessed. Reads only `state`. Pure: it reads only its argument and the copy table.

import { PORTFOLIO_HUB_COPY as BOOK } from './hubCopy';

/** PH-49: the header's word for the built market state, or null for a state the built source does not give. */
export function bookMarketWordOf(market) {
  const state = market && typeof market === 'object' ? market.state : null;
  if (state === 'OPEN') return BOOK.header.marketOpen;
  if (state === 'CLOSED_WEEKEND' || state === 'CLOSED_HOLIDAY') return BOOK.header.marketClosed;
  if (state === 'CLOSED_AFTERHOURS' || state === 'PRE_MARKET') return BOOK.header.afterHours;
  return null;
}
