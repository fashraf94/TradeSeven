// src/components/IdeaPage/IdeaPage.jsx
//
// THE IDEA'S PAGE, slice I2 — the page (spec V1.1, docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md,
// with Amendments A and B, and the build prompt's rulings IC-1 to IC-12). One idea's view in, the page out.
//
// ONE COMPONENT, ONE INPUT (spec RP-1). `IdeaPage({ view })` reads the view once through the model's reader
// (ideaPageModel.js readIdeaView) and draws its `page`. It fetches nothing and reads nothing else. A view the reader cannot
// read draws nothing: the page returns null, and its mount decides what to show (IC-12).
//
// NOTHING IN THE APP RENDERS IT YET (spec RP-14). The Command Center mounts it later, inside the portfolio hub's own switch.
//
// THE ORDER (IC-1, the design's F9Run). The page is two rows, each of two groups, in one order that serves both layouts:
//   the top row      the head, the selling line and the two marks; then the thesis
//   the lower row    the chart block and the names, then "Last night"; then the pin panel and the foot
// On a phone each row is one column, so the whole page reads: head, selling line, marks, thesis, chart block, names, Last
// night, pin panel, foot. On a wide page (from 900 px of its own width; ideaPageStyle.js) the four groups stand in two
// columns, as the design's desktop frame draws its lower row, with the thesis beside both the marks and the chart, so the
// chart starts under the marks (Amendment C, ID-11). Nothing is reordered, so the tab order is the reading order.
// Entering and bought today (IC-2) draw only the head, the thesis and the names.
//
// SELECTION (IC-9) is the page's only state: which pin was chosen, the model's opening pin until one is. A pin is kept
// by what it is (its kind and its two sessions), not by its place in the list, so a new view of the same idea, whose
// pins have moved up a place, keeps the same pin pressed; a pin no longer in the view gives way to the opening pin.
// "Last night" is left out while the selected pin's night is the newest (repeatsLastNight).
//
// THE PANEL'S ID (Amendment D, IE-9). The pin panel takes an id from useId, and the chart block's link under the legend
// points to it, so on a narrow page, where the panel stands below the names, a reader can go from the chart to it.
//
// THE HUB'S RULES (spec RP-1, RP-7, RP-13). No effect, timer, listener, observer or read; no ref and no measure; event
// handlers are React props. Imports: React, the model, this folder's parts and style, and the book's (PracticeField/).
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import React, { useId, useMemo, useState } from 'react';
import { THESIS_PARTS, readIdeaView, openingPin, nightOf, lastNight, repeatsLastNight } from './ideaPageModel';
import ChartBlock from './IdeaPageChart';
import { Head, SellingLine, Marks, Thesis, Names, LastNight, PinPanel, NoPins, Foot } from './IdeaPageParts';
import { IP_CSS } from './ideaPageStyle';
import { IB } from '../PracticeField/ideaBookStyle';

/** The states whose idea has its first close: the marks, the chart, the nights and the foot are drawn (IC-2). */
const RUNNING = ['holding', 'selling'];

/** Each pin's name for the choice: its kind and its two sessions, and how many pins before it share those (C-9 allows it). */
function pinNames(pins) {
  const seen = {};
  return pins.map((p) => {
    const what = `${p.kind}|${p.from}|${p.to}`;
    seen[what] = (seen[what] || 0) + 1;
    return `${what}|${seen[what]}`;
  });
}

export default function IdeaPage({ view }) {
  const read = useMemo(() => readIdeaView(view), [view]);
  const [chosen, setChosen] = useState(null);
  const panelId = useId();
  if (!read.readable) return null;
  const page = read.page;
  const running = RUNNING.includes(page.state);

  const pins = running && page.chart ? page.pins : [];
  // The chosen pin, wherever a new view puts it; the opening pin until one is chosen, or once the chosen one has gone.
  const names = pinNames(pins);
  const kept = chosen === null ? -1 : names.indexOf(chosen);
  const selected = kept >= 0 ? kept : openingPin(pins);
  const pin = selected >= 0 ? pins[selected] : null;
  const nights = running ? page.nights : null;
  const newest = lastNight(nights);
  const showLast = newest !== null && !(pin && repeatsLastNight(pin, nights));
  const parts = THESIS_PARTS.filter((key) => page.thesisParts[key] !== null).map((key) => ({ key, ...page.thesisParts[key] }));
  const thesis = page.thesis || parts.length ? <Thesis thesis={page.thesis} parts={parts} /> : null;

  return (
    <div className="ip-root" data-ip-state={page.state} style={{ color: IB.ink }}>
      <style>{IP_CSS}</style>
      <div className="ip-page">
        <div className="ip-row">
          <div className="ip-col ip-lead">
            {page.head ? <Head head={page.head} /> : null}
            {running && page.selling ? <SellingLine selling={page.selling} /> : null}
            {running && (page.soFar || page.held) ? <Marks soFar={page.soFar} held={page.held} /> : null}
          </div>
          {thesis ? <div className="ip-col ip-thesis-col">{thesis}</div> : null}
        </div>
        <div className="ip-row">
          <div className="ip-col ip-run">
            {running && page.chart ? (
              <ChartBlock chart={page.chart} pins={pins} legend={page.pinsLegend} selected={selected} onSelect={(k) => setChosen(names[k])} panel={panelId} />
            ) : null}
            {page.names ? <div className="ip-names-box"><Names names={page.names} /></div> : null}
            {showLast ? <div className="ip-last-box"><LastNight label={page.nightLabels.last} night={newest} /></div> : null}
          </div>
          {running ? (
            <div className="ip-col ip-side">
              {pin ? <PinPanel id={panelId} pin={pin} night={nightOf(pin, nights)} label={page.nightLabels ? page.nightLabels.call : null} more={page.morePins} /> : null}
              {!pin && page.noPins !== null ? <NoPins text={page.noPins} /> : null}
              {page.foot ? <Foot foot={page.foot} /> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
