// src/components/CommandCenter/sections/GuidePlanSheet.jsx
//
// The onboarding guide — "YOU BROUGHT A THOUGHT. THIS IS A PLAN." (C1 to C4 of the approved words): what the player brought on the left, and what
// the first plan of the run holds in its place on the right. Shown once, for a run this visit saw going and that began with a thought of the
// player's own (sections/GuidedWork.jsx); without a thought there is nothing to set beside the plan, and no sheet.
//   - THE LEFT is the player's own words, as the server keeps them, and two plain facts about any post. The right is the plan's: its idea, its test and
//     its check day, each the server's as it was sent. A row whose fact is not there is left out, never filled in. The idea is the half of the plan's
//     opening sentence from "If" on (hub/planBoardModel.js openingOf); a plan that has no opening shows its line as before. The test is the
//     stored one after "Wrong if", or the plan's plain clause in its place when the server sent one that drops no number and no day of the stored
//     test. A plain clause that drops one is a sentence of its own under the row's head, and under it, small, what the agent watches for: the
//     exact test, in the plan page's words (testLineOf; plain plan ideas, Part B, dark behind the server's switch).
//   - THE DAY is the server's. With none (it has passed) the sentence goes without one.
//   - The rows come in one after another; a tap brings them all, and with reduced motion they are there at once.
// No effect, timer, listener or observer.

import React from 'react';
import { formatHubMarketDate } from '../hub/activityDates';
import { GUIDE_COPY as GUIDE } from '../hub/guideCopy';
import { companyOf, stockOf } from '../hub/guideModel';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, tint } from '../hub/hubStyle';
import { TEST_SHOWS, openingOf, plainSentenceOf, testLineOf } from '../hub/planBoardModel';
import { HubButton } from '../HubParts';
import HubSheet from '../HubSheet';
import { Arrive, useArrival } from './GuideParts';
import { OWN_WORDS, PlaceIcon } from './GuideThought';
import { quoted } from './PlanParts';

/** The two sides keep their shares at every width, so a row always reads across. */
const SIDES = /* @__PURE__ */ Object.freeze({ display: 'grid', gridTemplateColumns: 'minmax(0, 40fr) minmax(0, 60fr)' });

/** The rows there is something to say in: what the thought has, the small head over what the plan has, that, and what stands small under it. */
function rowsOf({ from, plan }, agent) {
  const { sheet } = GUIDE;
  // How the idea reaches the company: the half of the plan's opening from "If" on (the thought stands beside it, so it is not quoted again);
  // for a plan with no opening, its line as before.
  const reaches = openingOf(plan)?.then ?? plan.idea;
  // What could go wrong, by the board's rule (hub/planBoardModel.js testLineOf, the three cases): after "Wrong if", the plain clause when it keeps
  // every number and day of the stored test, else today's line. That sentence has its own full stop, and a clause can end in one. A plain clause
  // that leaves one out is the sentence itself, for the row's head says what it is, and the exact test stands under it.
  const test = testLineOf(plan);
  const titled = test?.shows === TEST_SHOWS.TITLED;
  return [
    reaches ? { key: 'idea', left: quoted(from.thought), mine: true, head: sheet.reaches(companyOf(plan)), right: reaches } : null,
    test ? {
      key: 'wrong', left: sheet.neverSays, head: sheet.wrongFirst, right: titled ? plainSentenceOf(test.clause) : sheet.wrongIf(test.clause.replace(/\.+$/, '')),
      under: titled ? PLANS.chart.watches(agent.inside, plan.test.line) : null,
    } : null,
    { key: 'watch', left: from.place === OWN_WORDS ? sheet.lookAgain : sheet.tomorrow, head: sheet.watches, right: sheet.checks(agent, plan.checkDay ? formatHubMarketDate(plan.checkDay) : null) },
  ].filter(Boolean);
}

/**
 * @param {object}   p.brought  broughtOf(view): the run, the thought it began with, its first plan on the board, and how many there are
 * @param {Function} p.onClose  any way it is closed
 * @param {object}   p.opener   what takes the focus after it: it opened by itself, so the strip does, which says what to do now
 */
export default function GuidePlanSheet({ brought, agent, phone, opener, onClose, reducedMotion }) {
  const { from, plan, count } = brought;
  const rows = rowsOf(brought, agent);
  const arrival = useArrival(rows.length, reducedMotion);
  const pad = phone ? '11px 11px 12px' : '14px 16px 15px';
  return (
    <HubSheet title={GUIDE.sheet.title} phone={phone} width={720} onClose={onClose} opener={opener} reducedMotion={reducedMotion}>
      <div data-hub-guide-plan-sheet={from.place} onClick={arrival.all}>
        <div style={{ borderRadius: 16, border: `1px solid ${HAIR}`, overflow: 'hidden' }}>
          <div style={{ ...SIDES, fontSize: phone ? 12.5 : 13.5, fontWeight: 600, lineHeight: 1.4 }}>
            <span data-hub-guide-from="" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: pad, color: C.ink2 }}><PlaceIcon place={from.place} size={17} />{GUIDE.sheet.from[from.place]}</span>
            <span style={{ padding: pad, color: C.teal, background: tint('teal', 0.09), overflowWrap: 'anywhere' }}>{GUIDE.sheet.plan(stockOf(plan))}</span>
          </div>
          {rows.map(({ key, left, mine, head, right, under }, i) => (
            <Arrive key={key} at={i + 1} arrival={arrival} data-hub-guide-beside={key} style={{ ...SIDES, borderTop: `1px solid ${HAIR}` }}>
              <p style={{ margin: 0, padding: pad, fontSize: phone ? 13.5 : 15, fontWeight: mine ? 600 : 400, lineHeight: 1.45, color: mine ? C.ink : C.ink2, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{left}</p>
              <div style={{ padding: pad, background: tint('teal', 0.09), minWidth: 0 }}>
                <h3 style={{ margin: '0 0 3px', fontSize: phone ? 11.5 : 12.5, fontWeight: 600, lineHeight: 1.4, color: C.teal, overflowWrap: 'anywhere' }}>{head}</h3>
                <p style={{ margin: 0, fontSize: phone ? 14 : 16, fontWeight: 600, lineHeight: 1.42, letterSpacing: '-0.006em', color: C.ink, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{right}</p>
                {under ? <p data-hub-guide-watches="" style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.45, color: C.ink2, overflowWrap: 'anywhere', textWrap: 'pretty' }}>{under}</p> : null}
              </div>
            </Arrive>
          ))}
        </div>
        <HubButton kind="primary" full onPress={onClose} data-hub-guide-plan-sheet-go="" style={{ marginTop: 16, minHeight: 50 }}>{GUIDE.sheet.go(count)}</HubButton>
      </div>
    </HubSheet>
  );
}
