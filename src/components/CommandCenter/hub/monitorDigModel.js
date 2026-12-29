// src/components/CommandCenter/hub/monitorDigModel.js
//
// Monitoring in tabs — WHAT THE DIG DEEPER TAB SAYS, FROM WHAT WAS SENT: the part of the idea that is still open, and the sources the plan's research
// stands on. Every word is hub/monitorCopy.js's, or one the panel's other tabs say already.
//   - The picture marks as open exactly what the sentence under it says is open.
//   - A plan that came from a direction has only its second part. With a source for it the sentence says that whether the idea is happening is still
//     open; with none it says nothing of that, and neither does the picture.
//   - A source is what it was cited for, its day and its site. None is said to be for or against the idea: nothing that is stored says so. What it was
//     cited for that has no word here (a newer server's) is left out, and with nothing else its day and its site stand alone.
//   - A null could not be read, and is said as that; an empty list is a plan for which no source counts.
// A paragraph is `{ lead, text }`, as in hub/monitorModel.js. Pure: no React, clock, storage or read; `today` is handed in.

import { formatHubMarketDate } from './activityDates';
import { ideaOf } from './followedIdea';
import { HUB_COPY, PLANS_HUB_COPY as PLANS } from './hubCopy';
import { MONITOR_COPY as M } from './monitorCopy';
import { partLineOf, partsOf, said, say, shortDay } from './monitorModel';
import { picturesOf } from './monitorPictures';
import { stockOf } from './planBoardModel';

/** The tab's two slides: always both, each of which says itself what could not be read. */
export const digSlides = () => [{ id: 'open', name: M.idea.open }, { id: 'sources', name: M.dig.standsOn }];

// ── what is still open ──────────────────────────────────────────────────────

const OPEN = 'open';
const SOURCED = 'sourced';
const stateOf = (part) => (part.open ? OPEN : SOURCED);
const named = (parts, id) => parts.find((part) => part.id === id) ?? null;

/** Every open part's own line, one after another; with none open, that; and for a plan without a part, its open question. */
function openLinesOf(parts, { row, quote, stock }) {
  if (parts.length === 0) return said(say(row.idea || null, `${M.dig.question}:`));
  const open = parts.filter((part) => part.open);
  if (open.length > 0) return open.map((part) => partLineOf(part, quote));
  return [say(named(parts, 'premise') ? M.answers.everyPart : M.dig.linkHasSource(stock))];
}

/**
 * The picture over that sentence: `left` is what is happening, with its picture where the plan's words call one, `ring` stands on the wire that
 * reaches the company, on the right. A state is 'open', 'sourced', or null where nothing is said. Without a left the ring stands in its place.
 */
function gapOf(parts, pictures) {
  const company = pictures.at(-1);
  if (parts.length === 0) return { left: null, ring: OPEN, company };
  const [premise, link] = [named(parts, 'premise'), named(parts, 'link')];
  const happening = pictures.length > 1 ? pictures[0] : null;
  const state = premise ? stateOf(premise) : link.open ? null : OPEN;
  const left = happening || state ? { id: happening?.id ?? null, label: happening?.label ?? premise?.name ?? null, state } : null;
  return { left, ring: link ? stateOf(link) : null, company };
}

/** `{ lines, gap }`: the paragraphs, and the picture, or null for parts that could not be read. */
export function openSlideOf({ row, panel }) {
  const stock = stockOf(row);
  const parts = partsOf(panel, stock);
  if (parts === null) return { lines: [say(M.answers.notKnown)], gap: null };
  return { lines: openLinesOf(parts, { row, quote: ideaOf(row).quote, stock }), gap: gapOf(parts, picturesOf({ row, panel, parts, stock })) };
}

// ── what the research stands on ─────────────────────────────────────────────

/** A source can be years old, and one from another year than today's says its year, as the hub's other days do. */
const withYear = (words, day, today) => (day.slice(0, 4) === today.slice(0, 4) ? words : `${words}, ${day.slice(0, 4)}`);

/**
 * The sources in the order they were sent, one a site: `{ sources, alone }`. Each has what it was cited for, its day with its site, and the line it says
 * when it is chosen; `title`, what it was cited for, is null when none of that has a word here. `alone` is what stands there when there is no source to show.
 */
export function sourcesSlideOf({ row, panel, today }) {
  const { sources } = panel;
  if (sources === null) return { sources: [], alone: M.answers.notKnown };
  if (sources.length === 0) return { sources: [], alone: M.dig.noSourceCounts };
  const stock = stockOf(row);
  const citedFor = {
    premise: PLANS.page.whatIsTrue, company: M.dig.about(stock), link: M.answers.reaches(stock), fact: M.dig.fact,
    wrong_if: M.mind.test, question: M.dig.question, peers: M.calendar.kinds.around,
  };
  return {
    sources: sources.map(({ site, day, parts }) => {
      const title = parts.map((part) => citedFor[part]).filter(Boolean).join(HUB_COPY.sep) || null;
      const [short, long] = day ? [withYear(shortDay(day), day, today), withYear(formatHubMarketDate(day), day, today)] : [M.dig.noDay, M.dig.noDay];
      return { site, title, foot: `${short}${HUB_COPY.sep}${site}`, line: say(`${M.dig.source(site, long)} ${M.dig.wasThere}`, title && `${title}.`) };
    }),
    alone: null,
  };
}
