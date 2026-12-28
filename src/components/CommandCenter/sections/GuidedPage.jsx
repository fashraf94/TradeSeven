// src/components/CommandCenter/sections/GuidedPage.jsx
//
// The onboarding guide, parts 4 and 5 — A PLAN'S OWN PAGE while the guide is on, in the page's place (sections/PlansTab.jsx). The page is
// today's (sections/PlanPage.jsx) with what the guide has to say about it:
//   - THE POINTERS, one at a time, in their order, and each once (hub/guideModel.js pointsOf, walkOf). A part that is not there is passed over, and
//     one whose chart comes after its place was passed is the next. The card that stands stays until the player goes on, whatever comes; and a page
//     that opens with nothing left to say but the chart's pointer and the Follow is given its chart first. None stands while a pattern plays or a
//     sheet is open, and once a player was opened the pointer that asks for it is behind the player. Skip, Close and Escape end them for good in
//     this browser, and so does the last of them when it was answered by a press on Play;
//   - THE EXAMPLE, for a plan whose chart has nothing to play;
//   - THE FIRST FOLLOW: the guide's mark is written at once, so a reload does not bring the guide back, and this visit is shown what happens now
//     (sections/GuideFollowed.jsx) until the player goes on. A plan that turns out to be stopped already is watched by nobody: its own page says so.
// For a player whose guide is over, or who has followed a plan before, it is today's page.
// THE FOCUS: a pointer the player moved to takes it. The first one takes nothing: the page has just opened. A card that goes with the focus in it,
// for whatever reason, gives it to the page; and when a chart that comes draws the card's side of the page anew, the new card has it at once.
// No effect, timer, listener or observer.

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { GuidePointsContext, useGuide } from '../hub/guideContext';
import { POINTS, guideAtOf, hasPattern, otherPlanOf, pointName, pointsOf, stockOf, toChooseOf, walkOf } from '../hub/guideModel';
import { runIsOn } from '../hub/planRunModel';
import { GuideExampleSheet, useExample } from './GuideExample';
import GuideFollowed from './GuideFollowed';
import PlanPage from './PlanPage';

/** A pointer's title and text, in the approved words. */
function wordsOf(point, { stock, agent, archetype, several }) {
  const { points } = GUIDE;
  switch (point.at) {
    // A plan that opens with its idea in plain words has the line for that; today's line is for one from a company or a ticker alone.
    case POINTS.IDEA: return [points.idea, point.opens ? points.opensIs(stock, point.opens === 'sells') : points.ideaIs(stock, agent, point.sources)];
    case POINTS.WRONG: return [points.wrong, points.wrongIs(agent)];
    case POINTS.PATTERN:
      if (point.is === 'none') return [points.none, points.noneIs(archetype.name)];
      return point.is === 'part' ? [points.part(archetype.name), points.partIs] : [points.found(archetype.name), points.foundIs(point.levels)];
    default: return [points.follow, points.followIs(several)];
  }
}

const pageIn = (el) => el.querySelector('[data-hub-plan-page]');
/** The pointers behind the player, with one more of them. */
const behind = (seen, name) => (seen.includes(name) ? seen : [...seen, name]);

/**
 * @param {object}   p.plans   the hub's one read of the tab; its `page` is open
 * @param {object}   p.row     the plan's row as the board holds it now, or as it was when the page opened
 * @param {object}   p.sheet   the tab's own sheets
 * @param {string[]} p.queue   the run's ticks that are still to light: none lights while this page is open
 * @param {Function} p.arrive  the page's ref (sections/PlansTab.jsx)
 * @param {Function} p.onBack  to the board, on the half the plan is in
 * @param {Function} p.onOpen  opens another plan's page
 */
export default function GuidedPage({ plans, row, sheet, queue, arrive, onBack, onOpen, reducedMotion }) {
  const guide = useGuide();
  const { page } = plans;
  const { view, endOf } = plans.read;
  const archetype = hasPattern(guide?.archetype?.codeId) ? guide.archetype : null;
  const { picture, player } = useExample(archetype?.codeId ?? null, reducedMotion);
  const [opener, setOpener] = useState(null);
  // The pointer that stands, or that the player went on to; none as the page opens. Another plan's page is another one of these, but for the one opened
  // from right after the first Follow, and by then no pointer stands any more.
  const [stood, setStood] = useState(null);
  const body = useRef(null);

  // The player went on, or came back from a pattern: the pointer that comes takes the focus the last control had, once. One that is there as
  // the page opens, or as the player comes back to this tab, takes nothing.
  const moved = useRef(false);
  const standing = useRef(null);
  const arriveCard = useCallback((el) => {
    // Told of its going too, while it is still in the page: framer-motion hands a ref no cleanup.
    if (!el) {
      if (standing.current.contains(document.activeElement)) {
        moved.current = true;
        // Nothing to hand it to when the whole page goes with the card.
        if (body.current) pageIn(body.current)?.focus({ preventScroll: true });
      }
      return;
    }
    standing.current = el;
    if (moved.current) el.focus({ preventScroll: true });
    moved.current = false;
    el.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion ? 'instant' : 'smooth' });
  }, [reducedMotion]);

  const change = guide?.change;
  const watch = useCallback((el) => {
    if (!el || !change) return undefined;
    change((visit) => ({ playing: true, seen: behind(visit.seen, POINTS.PATTERN) }));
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

  const drawn = (onFollow, toBoard) => <PlanPage arrive={arrive} page={page} row={row} chart={page.chart} onRetryChart={plans.retryChart} onBack={toBoard} onRetry={() => plans.openPage(row)} onFollow={onFollow} onStop={plans.stopFollowing} />;
  if (guide === null) return drawn(plans.follow, onBack);

  const { agent, visit } = guide;
  const stock = stockOf(row);
  // Did the run have something to show that the player has not seen? It goes on, or its last ticks light only where it is drawn.
  const runs = runIsOn(view.run) || queue.length > 0;
  const first = visit.after !== null && !visit.after.end;
  if (first && page.facts?.following) {
    const other = otherPlanOf(view.rows, page.row.sessionId);
    // The board's own row is read again after the Follow, and as the player comes back to the app: it knows of a day that has passed since.
    const day = row.kind === 'followed' ? row.checkDay : page.facts.saved.nextCheck?.day ?? null;
    return (
      <GuideFollowed
        stock={stock}
        day={day === null ? null : formatHubMarketDate(day)}
        agent={agent}
        archetype={archetype}
        other={other === null ? null : stockOf(other)}
        paused={sheet.sheet !== null}
        arrive={arriveFollowed}
        onWhere={(event) => { change({ after: { ...visit.after, end: true } }); onBack(event); }}
        onOther={() => { change({ after: null }); onOpen(other); }}
        reducedMotion={reducedMotion}
      />
    );
  }

  const waits = archetype !== null && page.chart?.status === 'loading';
  const walk = walkOf(points, { at: stood, seen: visit.seen, waits });
  // Set while it renders, the hub's own pattern.
  if (walk.now !== null && walk.now.at !== stood) setStood(walk.now.at);
  const covered = visit.playing || player.open || sheet.sheet !== null;
  const now = covered ? null : walk.now;
  const end = () => guide.mark('pointers');
  const [title, text] = now === null ? [] : wordsOf(now, { stock, agent, archetype, several: toChooseOf(view, endOf) > 1 });
  const card = now === null ? null : {
    at: now.at, title, text, place: walk.place, of: points.length, arrive: arriveCard, reducedMotion,
    onNext: walk.next === null ? null : () => { moved.current = true; setStood(walk.next.at); change({ seen: behind(visit.seen, pointName(now)) }); },
    onClose: end,
  };
  // All are behind the player, and the last by a press on Play: there is no card left to close.
  const passed = !covered && !waits && points.length > 0 && walk.place === points.length && visit.seen.includes(POINTS.PATTERN);
  const onExample = on && picture !== null ? (event) => { setOpener(event.currentTarget); player.press(); } : null;

  const follow = async () => {
    const done = await plans.follow();
    if (done && on) {
      followed.current = true;
      guide.mark('over');
      change({ after: { end: false, done: runs ? null : view.run?.runId ?? null } });
    }
    return done;
  };
  // Back from a plan that was stopped already: nothing of the first Follow was shown, and nothing of it is left to finish.
  const back = first ? (event) => { change({ after: null }); onBack(event); } : onBack;
  return (
    <GuidePointsContext value={{ card, watch: walks ? watch : null, onExample }}>
      <div ref={body} style={{ minWidth: 0 }} onKeyDown={(event) => { if (event.key === 'Escape' && card !== null) end(); }}>
        {drawn(follow, back)}
        {passed ? <span ref={(el) => { if (el) end(); }} hidden data-hub-guide-owes="" /> : null}
      </div>
      {player.open ? <GuideExampleSheet picture={picture} player={player} archetype={archetype} opener={opener} fallbackFocus={pageIn(body.current)} onClose={player.close} reducedMotion={reducedMotion} /> : null}
    </GuidePointsContext>
  );
}
