// src/components/CommandCenter/sections/GuidedPage.jsx
//
// The onboarding guide, parts 4 and 5 — A PLAN'S OWN PAGE while the guide is on, in the page's place (sections/PlansTab.jsx). The page is
// today's (sections/PlanPage.jsx) with what the guide has to say about it:
//   - THE POINTERS, one at a time, in their order (hub/guideModel.js pointsOf). A part that is not there is passed over, also one that comes later:
//     the walk never waits for a chart. None stands while a pattern plays or a sheet is open, and once a player was opened the pointer that asks
//     for it is behind the player. Skip, Close and Escape end them for good in this browser;
//   - THE EXAMPLE, for a plan whose chart has nothing to play;
//   - THE FIRST FOLLOW: the guide's mark is written at once, so a reload does not bring the guide back, and this visit is shown what happens now
//     (sections/GuideFollowed.jsx) until the player goes on.
// For a player whose guide is over, or who has followed a plan before, it is today's page.
// THE FOCUS: a pointer the player moved to takes it, and gives it to the page as it goes. The first one takes nothing: the page has just opened.
// No effect, timer, listener or observer.

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { GuidePointsContext, useGuide } from '../hub/guideContext';
import { POINTS, guideAtOf, hasPattern, otherPlanOf, pointNowOf, pointsOf, stockOf } from '../hub/guideModel';
import { GuideExampleSheet, useExample } from './GuideExample';
import GuideFollowed from './GuideFollowed';
import PlanPage from './PlanPage';

/** A pointer's title and text, in the approved words. */
function wordsOf(point, { stock, agent, archetype, several }) {
  const { points } = GUIDE;
  switch (point.at) {
    case POINTS.IDEA: return [points.idea, points.ideaIs(stock, agent, point.sources)];
    case POINTS.WRONG: return [points.wrong, points.wrongIs(agent)];
    case POINTS.PATTERN:
      if (point.is === 'none') return [points.none, points.noneIs(archetype.name)];
      return point.is === 'part' ? [points.part(archetype.name), points.partIs] : [points.found(archetype.name), points.foundIs(point.levels)];
    default: return [points.follow, points.followIs(several)];
  }
}

const pageIn = (el) => el.querySelector('[data-hub-plan-page]');

/**
 * @param {object}   p.plans   the hub's one read of the tab; its `page` is open
 * @param {object}   p.row     the plan's row as the board holds it now, or as it was when the page opened
 * @param {object}   p.sheet   the tab's own sheets
 * @param {Function} p.arrive  the page's ref (sections/PlansTab.jsx)
 * @param {Function} p.onBack  to the board, on the half the plan is in
 * @param {Function} p.onOpen  opens another plan's page
 */
export default function GuidedPage({ plans, row, sheet, arrive, onBack, onOpen, reducedMotion }) {
  const guide = useGuide();
  const { page } = plans;
  const { view } = plans.read;
  const archetype = hasPattern(guide?.archetype?.codeId) ? guide.archetype : null;
  const { picture, player } = useExample(archetype?.codeId ?? null, reducedMotion);
  const [opener, setOpener] = useState(null);
  const body = useRef(null);

  // The player went on, or came back from a pattern: the pointer that comes takes the focus the last control had, once. One that is there as
  // the page opens, or as the player comes back to this tab, takes nothing.
  const moved = useRef(false);
  const arriveCard = useCallback((el) => {
    if (!el) return;
    if (moved.current) el.focus({ preventScroll: true });
    moved.current = false;
    el.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion ? 'instant' : 'smooth' });
  }, [reducedMotion]);

  const change = guide?.change;
  const watch = useCallback((el) => {
    if (!el || !change) return undefined;
    change({ playing: true, watched: true });
    return () => {
      moved.current = true;
      change({ playing: false });
    };
  }, [change]);

  // Its heading takes the focus of the Follow button, which goes; and nothing when the player only comes back to this tab.
  const followed = useRef(false);
  const arriveFollowed = useCallback((el) => {
    if (!el || !followed.current) return;
    followed.current = false;
    el.focus({ preventScroll: true });
    el.closest('[data-hub-guide-followed]').scrollIntoView?.({ block: 'start' });
  }, []);

  const on = guide !== null && guideAtOf({ view, over: guide.marks.over, archetype: archetype?.codeId ?? null }) !== null;
  const walks = on && !guide.marks.pointers;
  const points = useMemo(() => (walks ? pointsOf({ page, row, chart: page.chart, archetype: archetype?.codeId ?? null }) : []), [walks, page, row, archetype?.codeId]);

  const drawn = (onFollow) => <PlanPage arrive={arrive} page={page} row={row} chart={page.chart} onRetryChart={plans.retryChart} onBack={onBack} onRetry={() => plans.openPage(row)} onFollow={onFollow} onStop={plans.stopFollowing} />;
  if (guide === null) return drawn(plans.follow);

  const { agent, visit } = guide;
  const stock = stockOf(row);
  if (visit.after !== null && !visit.after.end && page.kind === 'followed') {
    const other = otherPlanOf(view.rows, page.row.sessionId);
    const day = page.facts?.saved.nextCheck?.day ?? null;
    return (
      <GuideFollowed
        stock={stock}
        day={day === null ? null : formatHubMarketDate(day)}
        agent={agent}
        archetype={archetype}
        other={other === null ? null : stockOf(other)}
        arrive={arriveFollowed}
        onWhere={(event) => { change({ after: { end: true } }); onBack(event); }}
        onOther={() => { change({ after: null }); onOpen(other); }}
        reducedMotion={reducedMotion}
      />
    );
  }

  const list = visit.watched ? points.filter(({ at }) => at !== POINTS.PATTERN) : points;
  const now = visit.playing || player.open || sheet.sheet !== null ? null : pointNowOf(list, visit.point);
  const place = list.indexOf(now);
  const next = now === null ? null : list[place + 1] ?? null;
  /** The pointers are over. The page takes the focus the card had. */
  const end = () => {
    if (document.activeElement?.closest('[data-hub-guide-point]')) pageIn(body.current)?.focus({ preventScroll: true });
    guide.mark('pointers');
  };
  const [title, text] = now === null ? [] : wordsOf(now, { stock, agent, archetype, several: view.counts.toChoose > 1 });
  const card = now === null ? null : {
    at: now.at, title, text, place, of: list.length, arrive: arriveCard, reducedMotion,
    onNext: next === null ? null : () => { moved.current = true; change({ point: next.at }); },
    onClose: end,
  };
  const onExample = on && picture !== null ? (event) => { setOpener(event.currentTarget); player.press(); } : null;

  const follow = async () => {
    const done = await plans.follow();
    if (done && on) {
      followed.current = true;
      guide.mark('over');
      change({ after: { end: false } });
    }
    return done;
  };
  return (
    <GuidePointsContext value={{ card, watch: walks ? watch : null, onExample }}>
      <div ref={body} style={{ minWidth: 0 }} onKeyDown={(event) => { if (event.key === 'Escape' && card !== null) end(); }}>
        {drawn(follow)}
      </div>
      {player.open ? <GuideExampleSheet picture={picture} player={player} archetype={archetype} opener={opener} fallbackFocus={pageIn(body.current)} onClose={player.close} reducedMotion={reducedMotion} /> : null}
    </GuidePointsContext>
  );
}
