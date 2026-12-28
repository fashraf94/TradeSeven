// src/components/CommandCenter/sections/PlanBoard.jsx
//
// The Plans tab, session 2 — THE BOARD (the go of 23 Dec 2026, section 4): the plans to choose from and the plans followed, arranged by
// confidence, time span or risk (hub/planBoardModel.js). Every fact on a row is the server's line, drawn as sent; a field it did not send
// draws nothing, so a row closes up around what it has.
//   - A level is never drawn without its counts, and nothing is ever written in the ring (sections/PlanParts.jsx PlanRing).
//   - What confidence is not ("not the odds of a profit") is on the board in every arrangement, since a row always shows its level.
//   - No price on any row: the server sends none, and the small chart is an index.
//   - A row opens with its idea in plain words (hub/planBoardModel.js openingOf): one sentence, made here from the row's facts and the approved
//     words. It stands alone in the idea's place, and the player's quoted words are not said a second time under it.
//   - What could go wrong is today's line after "Wrong if", or the plan's plain clause in its place when the server sent one that drops no
//     number and no day of the stored test (hub/planBoardModel.js testLineOf; plain plan ideas, Part B, dark behind the server's switch).
//   - A row opens the plan's own page. Nothing on the board follows a plan.
// A row carries the same `layoutId` as its box in the run (sections/PlanParts.jsx planLayoutId), so a finished plan travels to its place,
// and a row travels when the arrangement changes. With reduced motion nothing travels.
// No effect, timer, listener or observer.

import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { PLANS_HUB_COPY as PLANS } from '../hub/hubCopy';
import { C, HAIR, PHONE_TARGET, tint } from '../hub/hubStyle';
import { BOARD_HALVES, BOARD_SORTS, OPENING_WORDS_MOST, TEST_SHOWS, chartLineOf, draftTitledOf, lanesOf, measuresOf, openingOf, rowIdOf, testLineOf } from '../hub/planBoardModel';
import { Label, Tag, useHubComposition } from '../HubParts';
import { EvidenceWords, PlanRing, joined, planLayoutId, planLayoutOf, quoted } from './PlanParts';

/** A line of a row. Spans, not blocks: they sit in a button. */
function Line({ children, style, ...rest }) {
  return <span {...rest} style={{ display: 'block', fontSize: 12.5, lineHeight: 1.45, color: C.ink2, overflowWrap: 'anywhere', textWrap: 'pretty', ...style }}>{children}</span>;
}

const CHART = /* @__PURE__ */ Object.freeze({ width: 300, height: 44 });

function PlanChart({ path }) {
  const line = chartLineOf(path, CHART.width, CHART.height);
  if (line === null) return null;
  return (
    <svg data-hub-plan-chart="" viewBox={`0 0 ${CHART.width} ${CHART.height}`} preserveAspectRatio="none" width="100%" height={CHART.height} aria-hidden="true" style={{ display: 'block', marginTop: 9 }}>
      <path d={line} fill="none" strokeWidth={1.6} vectorEffect="non-scaling-stroke" style={{ stroke: C.ink2 }} />
    </svg>
  );
}

function PlanRow({ row, onOpen, arrive, reducedMotion }) {
  const id = rowIdOf(row);
  const facts = [row.span?.words, joined(row.risk?.word, row.risk?.usualMove), row.answerBy].filter(Boolean);
  // The sentence the plan opens with, alone in the idea's place; the player's words in it are cut when they are long. A plan that has none
  // (from a company or a ticker alone) keeps its line, and its quoted words under it.
  const opening = openingOf(row, { most: OPENING_WORDS_MOST });
  const idea = opening ? opening.whole : row.idea;
  // What could go wrong: the plain clause after "Wrong if" only when it keeps every number and day of the stored test, since the exact test is
  // not beside it here; else today's line (hub/planBoardModel.js testLineOf, the three cases). A row that was sent no plain test is today's row.
  const test = testLineOf(row);
  return (
    <motion.li
      layout={planLayoutOf(reducedMotion)}
      layoutId={planLayoutId(id, reducedMotion)}
      transition={motionToken('smooth', { reducedMotion })}
      style={{ listStyle: 'none', minWidth: 0 }}
    >
      <button
        ref={arrive}
        type="button"
        onClick={() => onOpen(row)}
        data-hub-plan-row={id}
        style={{
          appearance: 'none', font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'block', width: '100%', textAlign: 'left', minHeight: PHONE_TARGET,
          padding: '13px 13px 12px', borderRadius: 13, background: C.raised, border: `1px solid ${row.isNew ? tint('teal', 0.5) : HAIR}`,
        }}
      >
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ display: 'block', minWidth: 0 }}>
            <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '1px 8px', overflowWrap: 'anywhere' }}>
              <strong style={{ fontSize: 17, lineHeight: 1.3, letterSpacing: '-0.01em', color: C.ink }}>{row.symbol}</strong>
              <span style={{ fontSize: 12.5, lineHeight: 1.4, color: C.ink2 }}>{row.name}</span>
              {row.isNew ? <Tag>{PLANS.board.isNew}</Tag> : null}
            </span>
            <EvidenceWords row={row} />
          </span>
          <PlanRing evidence={row.evidence} archetype={row.archetype} />
        </span>
        {row.ended ? <Line data-hub-plan-ended="" style={{ marginTop: 8, color: C.ink, fontWeight: 600 }}>{row.ended}</Line> : null}
        {idea ? <Line data-hub-plan-idea="" data-hub-plan-opening={opening ? opening.kind : undefined} style={{ marginTop: 8, fontSize: 14, color: C.ink }}>{idea}</Line> : null}
        {row.path ? <PlanChart path={row.path} /> : null}
        {facts.length > 0 ? <span data-hub-plan-facts="" style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 14px', marginTop: 8 }}>{facts.map((fact) => <Line key={fact}>{fact}</Line>)}</span> : null}
        {row.health ? <Line data-hub-plan-health="" style={{ marginTop: 6, color: C.ink }}>{row.health.words}</Line> : null}
        {test ? (
          <span data-hub-plan-test="" data-hub-plan-plain={test.shows === TEST_SHOWS.TODAY ? undefined : test.case} style={{ display: 'flex', gap: 8, alignItems: 'baseline', justifyContent: 'space-between', marginTop: 9, paddingTop: 9, borderTop: `1px solid ${HAIR}` }}>
            <Line>{test.shows === TEST_SHOWS.TITLED ? draftTitledOf(test.clause) : PLANS.board.wrongIf(test.clause)}</Line>
            {row.test.percent === null ? null : <span data-hub-plan-percent="" style={{ fontSize: 12.5, fontWeight: 600, color: C.neg, whiteSpace: 'nowrap' }}>{`${row.test.percent}%`}</span>}
          </span>
        ) : null}
        {row.lastLine ? <Line data-hub-plan-last="" style={{ marginTop: 7 }}>{joined(row.lastLine.day, row.lastLine.text)}</Line> : null}
        {/* Left out under an opening: a typed one holds these words, and an offered direction's are not the player's own. */}
        {row.direction && !opening ? <Line data-hub-plan-direction="" style={{ marginTop: 7 }}>{quoted(row.direction)}</Line> : null}
        {row.leaves ? <Line data-hub-plan-leaves="" style={{ marginTop: 7, color: C.ink }}>{PLANS.board.leaves(row.leaves)}</Line> : null}
      </button>
    </motion.li>
  );
}

/** Two or three choices in one track, the chosen one pressed. On the phone each is a full touch target. */
function Choices({ label, value, options, onChoose, name }) {
  const phone = useHubComposition() === 'phone';
  return (
    <div role="group" aria-label={label} style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 2, padding: 3, borderRadius: 12, background: tint('scrim', 0.05), border: `1px solid ${HAIR}`, maxWidth: '100%' }}>
      {options.map(([key, words]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChoose(key)}
          data-hub-plans-choice={`${name}:${key}`}
          style={{ appearance: 'none', font: 'inherit', cursor: 'pointer', border: 'none', borderRadius: 9, flex: '1 1 auto', minHeight: phone ? PHONE_TARGET : 34, padding: phone ? '0 11px' : '0 13px', background: value === key ? tint('scrim', 0.12) : 'transparent', color: value === key ? C.ink : C.ink2 }}
        >
          <Label size={13} weight={600}>{words}</Label>
        </button>
      ))}
    </div>
  );
}

function Lane({ lane, onOpen, arriveRow, reducedMotion }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-hub-plans-lane={lane.key} style={{ minWidth: 0, borderRadius: 16, padding: '12px 10px 10px', background: tint('scrim', 0.025), border: `1px solid ${HAIR}` }}>
      <h3 id={id} style={{ margin: 0, padding: '0 4px 10px', fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, color: C.ink, overflowWrap: 'anywhere' }}>{lane.title}</h3>
      <ul style={{ margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 10, alignItems: 'start' }}>
        {lane.rows.map((row) => <PlanRow key={rowIdOf(row)} row={row} onOpen={onOpen} arrive={arriveRow} reducedMotion={reducedMotion} />)}
      </ul>
    </section>
  );
}

/**
 * @param {object[]} p.rows      every row the server sent
 * @param {string[]} p.held      those not drawn yet: their plans are still in their boxes in the run. A half that holds one is not empty
 * @param {{ half: string|null, sort: string }} p.shown   what the player picked; no half picked: the plans to choose from, unless there are none
 *                                             to draw and some are followed
 * @param {Function} p.arrive     and `arriveRow`: the refs of the board and of each row, for the focus on the way back (PlansTab.jsx)
 */
export default function PlanBoard({ rows, held, counts, shown, onShow, onOpen, arrive, arriveRow, reducedMotion }) {
  const inHalf = (half) => rows.filter((row) => row.kind === half);
  const half = shown.half ?? (inHalf(BOARD_HALVES.CHOOSE).every((row) => held.includes(rowIdOf(row))) && inHalf(BOARD_HALVES.FOLLOWED).length > 0 ? BOARD_HALVES.FOLLOWED : BOARD_HALVES.CHOOSE);
  const mine = inHalf(half).filter((row) => !held.includes(rowIdOf(row)));
  const empty = inHalf(half).length === 0;
  const choosing = half === BOARD_HALVES.CHOOSE;
  return (
    <div ref={arrive} data-hub-plans-board={half} data-hub-plans-sort={shown.sort} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px 18px' }}>
        <Choices
          label={PLANS.board.which}
          name="half"
          value={half}
          options={[[BOARD_HALVES.CHOOSE, PLANS.board.toChoose(counts.toChoose)], [BOARD_HALVES.FOLLOWED, PLANS.board.following(counts.following)]]}
          onChoose={(next) => onShow({ ...shown, half: next })}
        />
        {mine.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', minWidth: 0 }}>
            <span aria-hidden="true" style={{ fontSize: 13, color: C.ink2 }}>{PLANS.board.arrange}</span>
            <Choices label={PLANS.board.arrange} name="sort" value={shown.sort} options={BOARD_SORTS.map((key) => [key, PLANS.board.sorts[key]])} onChoose={(sort) => onShow({ ...shown, half, sort })} />
          </div>
        ) : null}
      </div>
      <p data-hub-plans-measure="" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty' }}>
        <strong data-hub-plans-nothing-bought="" style={{ display: 'block', color: C.ink, fontWeight: 600 }}>{PLANS.nothingBought}</strong>
        {mine.length > 0 ? measuresOf(shown.sort).map((line) => <span key={line} style={{ display: 'block' }}>{line}</span>) : null}
      </p>
      {mine.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 12, alignItems: 'start' }}>
          {lanesOf(mine, shown.sort).map((lane) => <Lane key={lane.key} lane={lane} onOpen={onOpen} arriveRow={arriveRow} reducedMotion={reducedMotion} />)}
        </div>
      ) : null}
      {empty ? <p data-hub-plans-half-empty="" style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: C.ink }}>{choosing ? PLANS.board.noneToChoose : PLANS.board.noneFollowed}</p> : null}
      {choosing && mine.length > 0 ? <p data-hub-plans-foot="" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty' }}>{PLANS.board.foot}</p> : null}
    </div>
  );
}
