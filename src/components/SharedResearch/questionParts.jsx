// src/components/SharedResearch/questionParts.jsx
//
// Shared Research — THE FIVE QUESTIONS' PARTS (B7b build prompt K-3, K-5, K-8, K-9, K-11, K-15; Amendment C §C4;
// design of record Round 4b, "Mid-way", "The readiness check", "Saved"): a question's state mark, the steps count with
// its pips, the investigation's question at the top with Edit, a question's row (one line closed; its work open), a
// research step's button and its purpose line, a step's report, and the five answers the saved screen and the
// readiness check draw.
//
// Every word is SR_COPY.questions' (or SR_COPY's); every colour a --ft-* token through the bridge; no motion. A step
// and a free action never look alike (§C4.6): a step is tinted and carries the count's pip; a free action is today's
// plain outline. No button here carries a cost label.

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { SR_COPY as COPY } from './sharedResearchCopy';
import { T, S, wash, buttonStyle, linkStyle } from './sharedResearchStyle';
import { Notice, Tag } from './parts';
import { Cover, WRAP, scrollParentOf } from './builderParts';
import {
  QUESTION_IDS, QUESTION_TEXT_MAX, addedLineOf, answerLineOf, emptyLineOf, numberOf, questionOf, questionTextOf, stillOpenOf,
} from './questionsView';

const Q = COPY.questions;
/** The frame's body text: 15 px or more (the phone rows). */
export const BODY = Object.freeze({ fontSize: 15, lineHeight: 1.45, color: T.ink, margin: 0, ...WRAP });
/** A one-line cut (a closed row's answer). */
const CLIP = Object.freeze({ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
/** A two-line cut (an answer on the readiness check and the saved screen; §C4.2). */
export const TWO_LINES = Object.freeze({ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
/** A small uppercase label (the purpose line's head, the blocks' names): a label, not body text. */
const LABEL = Object.freeze({ fontSize: 13, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', lineHeight: 1.35, color: T.teal, margin: 0 });
/** C8 W-10: the pinned question's cut — at most three lines, always, pinned or not (its height never follows the pin). */
const THREE_LINES = Object.freeze({ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' });

function Check({ size = 14, color }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/**
 * A question's state mark (K-5), from `state` as the server sent it: answered — filled, a check; partly — half filled;
 * open — an outline with its number. `flag` (the readiness check): a question not answered, in copper.
 */
export function StateDot({ n, state, size = 26, hot = false, flag = false }) {
  const answered = state === 'answered';
  const partly = state === 'partly';
  const ring = flag ? T.copper : answered || partly ? T.teal : hot ? T.ink2 : T.hair;
  return (
    <span aria-hidden="true" data-sr-q-dot={state} style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
      border: `1.5px solid ${ring}`, background: answered ? T.teal : partly ? `linear-gradient(90deg, ${wash('teal', 0.45)} 50%, transparent 50%)` : 'transparent',
      fontSize: 12.5, fontWeight: 700, color: flag ? T.copper : partly ? T.ink : T.ink2,
    }}>
      {answered ? <Check color={T.bg} /> : n}
    </span>
  );
}

/** K-3: one steps-left count with its pips — one pip per step of the budget, the steps left filled (the server's counts). */
export function StepsCount({ left, of }) {
  const total = Number.isSafeInteger(of) && of > 0 ? of : 0;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }} data-sr-q-steps={left}>
      <span aria-hidden="true" style={{ display: 'flex', gap: 3 }}>
        {Array.from({ length: total }, (_, i) => <span key={i} data-sr-q-pip={i < left ? 'left' : 'used'} style={{ width: 6, height: 10, borderRadius: 2, background: i < left ? T.teal : T.hair }} />)}
      </span>
      <span style={{ fontSize: 15, fontWeight: 600, color: T.ink, whiteSpace: 'nowrap' }}>{Q.stepsLeft(left, total)}</span>
    </span>
  );
}

/**
 * K-3, K-4: the investigation's question, always at the top — own words: the stored question, or the player's words
 * until one exists, with Edit (sends `set`, 1 to 140 characters; the server's refusal line under the box); a story or
 * a drop: the record's question. The steps count under it.
 * C8 W-7: `wording` ("{agent}'s wording", wordingMarkOf) sits beside Edit while the question is the agent's proposal.
 * C8 W-10: the question shows at most three lines, pinned or not, with More to show the whole of it.
 */
export function TopQuestion({ top, editable, busy, failure, onSave, stepsLeft, stepBudget, more = null, wording = null, topRef }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const boxRef = useRef(null);
  const editRef = useRef(null);
  const textRef = useRef(null);
  const id = `sr-q-edit${useId()}`;
  const textId = `sr-q-text${useId()}`;
  const [stuck, setStuck] = useState(false);
  // C8 W-10: the whole question shown (More), and whether three lines hold it (measured; jsdom measures 0 and offers More)
  const [whole, setWhole] = useState(false);
  const [fits, setFits] = useState(false);
  useEffect(() => { setWhole(false); }, [top.text]);
  // measured before the first paint (review R4: measured after it, More showed for a frame and the sheet jumped 22 px)
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || whole) return undefined;
    const measure = () => setFits(Boolean(el.clientHeight) && el.scrollHeight - el.clientHeight <= 1);
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [whole, top.text, editing]);
  // review A10: a refusal is shown only for a Save made in this edit — a Cancel and a fresh Edit start clean
  const [tried, setTried] = useState(false);
  useEffect(() => { if (editing) boxRef.current?.focus({ preventScroll: true }); }, [editing]);
  // pinned once the sheet has scrolled it to its top: only then does the page colour cover the sheet's top padding
  // (unpinned, that band would lie over the sheet's own title)
  useEffect(() => {
    const el = topRef?.current;
    const scroller = scrollParentOf(el);
    if (!el || !scroller) return undefined;
    const check = () => {
      const pad = parseFloat(getComputedStyle(scroller).paddingTop) || 0;
      setStuck(scroller.scrollTop > 0 && el.getBoundingClientRect().top - scroller.getBoundingClientRect().top <= pad + 1);
    };
    scroller.addEventListener('scroll', check, { passive: true });
    check();
    return () => scroller.removeEventListener('scroll', check);
  }, [topRef]);
  // review B11: the box grows to show the whole question (QuestionBox's rule); jsdom measures 0 and the rows stand
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) el.style.height = `${el.scrollHeight + 2}px`;
  }, [value, editing]);
  const words = value.trim();
  const ok = words.length >= 1 && words.length <= QUESTION_TEXT_MAX;
  const open = () => { setValue(top.text); setTried(false); setEditing(true); };
  // review B7: focus goes back to Edit itself — a control the sheet's Tab order knows
  const close = () => { setEditing(false); setTimeout(() => editRef.current?.focus({ preventScroll: true }), 0); };
  const save = async () => {
    if (!ok || busy) return;
    setTried(true);
    const answer = await onSave(words);
    if (answer?.ok && !answer.body?.error) close();
    else setTimeout(() => boxRef.current?.focus({ preventScroll: true }), 0); // review B8: a refusal keeps the player in the box
  };
  return (
    <div ref={topRef} data-sr-q-top="" style={{ position: 'sticky', top: 0, zIndex: 2, background: T.bg, display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 0 12px', borderBottom: `1px solid ${T.hair}` }}>
      {/* the page colour over the sheet's own top padding, so nothing scrolls into view above the pinned question */}
      {stuck && <Cover side="above" />}
      {editing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor={id} style={{ ...S.label, fontSize: 15 }}>{Q.editLabel}</label>
          {/* read-only while a request runs, never disabled: a disabled box drops its focus (review B8). Escape closes the
              edit only — it never reaches the sheet (review B1: HubSheet closes on an Escape that bubbles to it) */}
          <textarea id={id} ref={boxRef} value={value} rows={2} maxLength={QUESTION_TEXT_MAX} readOnly={busy} aria-disabled={busy || undefined} onChange={(e) => setValue(e.target.value)} aria-describedby={`${id}-count`} data-sr-q-edit-box=""
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }}
            style={{ ...S.input, minHeight: 70, resize: 'vertical', fontWeight: 600 }} />
          <span id={`${id}-count`} style={{ fontSize: 15, color: words.length > QUESTION_TEXT_MAX ? T.neg : T.ink2 }}>{Q.editCount(words.length)}</span>
          {tried && failure && <Notice role="alert" attrs={{ 'data-sr-q-edit-refused': failure.code ?? '' }}>{failure.message}</Notice>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={busy || !ok} onClick={save} data-sr-q-edit-save="" style={{ ...buttonStyle('secondary', { disabled: busy || !ok }), fontSize: 15 }}>{Q.saveEdit}</button>
            <button type="button" onClick={close} data-sr-q-edit-cancel="" style={{ ...buttonStyle('ghost'), fontSize: 15 }}>{Q.cancelEdit}</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            {/* C8 W-10: at most three lines, pinned or not — the cut never follows the pin (refuter N3: a clamp only while
                pinned made Chromium's scroll anchoring oscillate the sheet with a long question); More shows the whole */}
            <h2 ref={textRef} id={textId} style={{ margin: 0, flex: 1, minWidth: 0, fontSize: 18, lineHeight: 1.3, fontWeight: 700, color: T.ink, letterSpacing: '-0.01em', ...WRAP, ...(whole ? {} : THREE_LINES) }}
              data-sr-q-question={top.stored ? 'stored' : top.ownWords ? 'words' : 'record'} data-sr-q-whole={whole ? 'true' : 'false'}>{top.text}</h2>
            {editable && (
              <span style={{ marginTop: -10, flexShrink: 0 }}>
                <button ref={editRef} type="button" disabled={busy} onClick={busy ? undefined : open} data-sr-q-edit=""
                  style={{ ...linkStyle, fontSize: 15, minWidth: 44, justifyContent: 'center', ...(busy ? { opacity: 0.5, cursor: 'not-allowed' } : {}) }}>{Q.edit}</button>
              </span>
            )}
            {more}
          </div>
          {/* C8 W-7: the agent's wording, on its own line right under Edit (the question keeps its width at 320 px) */}
          {editable && wording && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }} data-sr-q-top-line="">
              <span style={{ fontSize: 15, lineHeight: 1.35, color: T.ink2, whiteSpace: 'nowrap' }} data-sr-q-wording="">{wording}</span>
            </div>
          )}
        </div>
      )}
      {/* the steps count, and (C8 W-10) More at the end of its line: the line's height is fixed and More's 44 px box adds
          none, so More coming or going never changes the pinned top's height — nothing for scroll anchoring to move */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 22 }} data-sr-q-steps-line="">
        <StepsCount left={stepsLeft} of={stepBudget} />
        {!editing && (!fits || whole) && (
          <button type="button" aria-expanded={whole} aria-controls={textId} aria-label={whole ? Q.lessQuestionLabel : Q.moreQuestionLabel} onClick={() => setWhole((v) => !v)} data-sr-q-more=""
            style={{ ...linkStyle, fontSize: 15, minWidth: 44, minHeight: 44, margin: '-11px 0 -11px auto', justifyContent: 'flex-end', flexShrink: 0 }}>{whole ? Q.lessQuestion : Q.moreQuestion}</button>
        )}
      </div>
    </div>
  );
}

/**
 * K-5: one question's row. Closed: one line — its mark, its question and its answer (cut short), a chevron — and, on
 * question 2 only, the research company's quiet second line (K-11). Open: its header, then its work (`children`).
 * The header is the row's one control: tapping it opens the row (or closes the open one).
 */
export function QuestionRow({ q, line, open, mark = null, onTap, panelId, compact = false, flag = false, attrs = {}, children = null }) {
  const n = numberOf(q);
  const text = questionTextOf(q.id);
  const state = Q.states[q.state] ?? q.state;
  const shown = line ?? emptyLineOf(q); // C8 W-2: "Open" only for an open question
  const label = Q.rowLabel(n, text, state, line);
  if (open && !compact) {
    return (
      <section data-sr-q-row={q.id} data-sr-q-open="true" data-sr-q-state={q.state} {...attrs} style={{ borderBottom: `1px solid ${T.hair}`, background: T.surface, borderRadius: 12 }}>
        <button type="button" aria-expanded="true" aria-controls={panelId} aria-label={label} onClick={onTap} data-sr-q-head={q.id}
          style={{ appearance: 'none', font: 'inherit', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '6px 12px', textAlign: 'left', color: T.ink, boxSizing: 'border-box', scrollMarginTop: 8 }}>
          <StateDot n={n} state={q.state} hot />
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 16.5, fontWeight: 700, lineHeight: 1.3 }}>{text}</span>
            <span style={{ fontSize: 15, color: T.ink2, lineHeight: 1.4 }}>{state}</span>
          </span>
          <span aria-hidden="true" style={{ color: T.ink2, fontSize: 15 }}>▾</span>
        </button>
        {mark && <div style={{ padding: '0 12px 8px 50px', fontSize: 15, lineHeight: 1.35, color: T.ink2 }} data-sr-q-research-mark="">{mark}</div>}
        <div id={panelId} role="region" aria-label={text} data-sr-q-panel={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '4px 12px 16px', minWidth: 0 }}>
          {children}
        </div>
      </section>
    );
  }
  return (
    <section data-sr-q-row={q.id} data-sr-q-open={open ? 'true' : 'false'} data-sr-q-state={q.state} {...attrs} style={{ borderBottom: `1px solid ${T.hair}`, background: open ? T.surface : 'transparent', borderRadius: open ? 12 : 0 }}>
      <button type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} aria-label={label} onClick={onTap} data-sr-q-head={q.id}
        style={{ appearance: 'none', font: 'inherit', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 44, padding: '0 12px', textAlign: 'left', color: T.ink, boxSizing: 'border-box', scrollMarginTop: 8 }}>
        <StateDot n={n} state={q.state} size={22} flag={flag} hot={open} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', fontSize: 15, lineHeight: 1.3 }}>
          <span style={{ flex: '0 1 auto', minWidth: 0, fontWeight: 600, ...CLIP }}>{text}</span>
          <span data-sr-q-line={line ? 'answer' : 'open'} style={{ flex: line ? '1 1 56px' : '0 0 auto', minWidth: line ? 56 : 'auto', color: flag ? T.copper : T.ink2, whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis' }}>{` · ${shown}`}</span>
        </span>
        <span aria-hidden="true" style={{ color: T.ink2, fontSize: 15 }}>›</span>
      </button>
      {mark && <div style={{ padding: '0 12px 10px 44px', fontSize: 15, lineHeight: 1.35, color: T.ink2 }} data-sr-q-research-mark="">{mark}</div>}
    </section>
  );
}

/** K-9: a research step — tinted, with the count's pip. No cost label (§C4.6). */
export function StepButton({ label, onClick, disabled = false, attrs = {} }) {
  return (
    <button type="button" onClick={disabled ? undefined : onClick} disabled={disabled} {...attrs}
      style={{ ...buttonStyle('secondary', { full: true, disabled }), justifyContent: 'flex-start', gap: 10, minHeight: 50, padding: '8px 14px', background: wash('teal', 0.14), border: `1px solid ${wash('teal', 0.55)}` }}>
      <span aria-hidden="true" style={{ width: 6, height: 10, borderRadius: 2, background: T.teal, flexShrink: 0 }} data-sr-q-pip="step" />
      <span style={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 600, color: T.ink, lineHeight: 1.3, overflowWrap: 'break-word' }}>{label}</span>
      <span aria-hidden="true" style={{ color: T.teal, fontSize: 16, flexShrink: 0 }}>→</span>
    </button>
  );
}

/** K-9: the purpose line before a research step — "Question {n} · {question}" and one line from the card — then the step. */
export function PurposeOffer({ purpose, label, onClick, disabled = false, attrs = {} }) {
  const lineId = `sr-q-purpose${useId()}`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-sr-q-offer="">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={LABEL} data-sr-q-purpose-head="">{purpose.head}</span>
        <p id={lineId} style={BODY} data-sr-q-purpose="">{purpose.line}</p>
      </div>
      <StepButton label={label} onClick={onClick} disabled={disabled} attrs={{ ...attrs, 'aria-describedby': lineId }} />
    </div>
  );
}

/**
 * K-8: a step's report — "Added:" from the stored report (addedLineOf), and "Still open:" from the question's `missing`
 * as it stands now (stillOpenOf). A report whose question is null (a typed direction that landed nothing) says what it
 * added only.
 */
export function ReportLines({ report, thesis, byId, supersededIds = null, agentName, attrs = {} }) {
  const q = report?.question ? questionOf(thesis, report.question) : null;
  // review A13: a lead finding corrected since the step added it carries today's "Superseded" mark
  const corrected = Boolean(report?.added?.leadFindingId && supersededIds?.has(report.added.leadFindingId));
  const row = (label, color, text, key, mark = null) => (
    <div style={{ display: 'grid', gridTemplateColumns: '88px minmax(0,1fr)', gap: 8 }} data-sr-q-report-line={key}>
      <span style={{ fontSize: 15, fontWeight: 700, color }}>{label}</span>
      <span style={BODY}>{text}{mark}</span>
    </div>
  );
  return (
    <div {...attrs} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 0', borderTop: `1px solid ${T.hair}`, borderBottom: `1px solid ${T.hair}` }} data-sr-q-report={report?.question ?? 'none'}>
      {row(Q.added, T.teal, addedLineOf(report, byId, agentName), 'added', corrected ? <span style={{ display: 'inline-flex', verticalAlign: 'middle', marginLeft: 6 }} data-sr-q-superseded=""><Tag dim>{COPY.superseded}</Tag></span> : null)}
      {q && row(Q.stillOpen, T.ink2, stillOpenOf(q, agentName), 'still-open')}
    </div>
  );
}

/**
 * K-14, K-15: the five answers, each under its question's name — two lines each (§C4.2) — with the point against under
 * answer 4 while the why is set and holds one (B7a §2.9).
 */
export function FiveAnswers({ thesis, byId, companies, agentName, attrs = {} }) {
  const why = thesis?.parts?.why ?? {};
  const against = ['set', 'stale'].includes(why.state) && why.against?.text ? why.against.text : null;
  return (
    <div {...attrs} style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-sr-q-answers="">
      {QUESTION_IDS.map((id) => {
        const q = questionOf(thesis, id);
        if (!q) return null;
        const line = answerLineOf(q, { thesis, byId, companies, agentName });
        return (
          <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-sr-q-answer={id} data-sr-q-state={q.state}>
            <span style={{ fontSize: 15, fontWeight: 600, color: T.ink2, lineHeight: 1.3 }}><span style={{ color: T.teal }}>{String(numberOf(q))}</span>{` · ${questionTextOf(id)}`}</span>
            <span style={{ ...BODY, ...TWO_LINES, fontSize: 15.5, lineHeight: 1.4, color: line ? T.ink : T.ink2 }}>{line ?? emptyLineOf(q)}</span>
            {id === 'breaks' && against && (
              <span style={{ ...BODY }} data-sr-q-against=""><span style={{ color: T.copper, fontWeight: 600 }}>{Q.pointAgainst}</span>{against}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Where `el` stands in the sheet's view: the band between the pinned top — where it sticks, below the sheet's own top
 * padding — and the pinned foot. `delta`: how far to scroll the sheet's box to bring `el` just under the pinned top.
 * Null where nothing lays out (jsdom) or outside a sheet.
 */
export function sheetViewOf(el, topEl = null, footEl = null) {
  const scroller = scrollParentOf(el);
  if (!el || !scroller) return null;
  const r = el.getBoundingClientRect();
  if (r.height === 0) return null;
  const s = scroller.getBoundingClientRect();
  const under = s.top + (parseFloat(getComputedStyle(scroller).paddingTop) || 0) + (topEl?.offsetHeight ?? 0);
  const above = footEl ? footEl.getBoundingClientRect().top : s.bottom;
  return { scroller, visible: r.top >= under - 1 && r.top + Math.min(r.height, 44) <= above + 1, delta: r.top - (under + 8) };
}

/**
 * Bring `el` just under the pinned top — the sheet's own scroll box only, never an ancestor (scrollIntoView may move an
 * overflow-hidden one). Nothing where nothing lays out.
 */
export function scrollIntoSheet(el, topEl = null) {
  const v = sheetViewOf(el, topEl);
  if (v && Math.abs(v.delta) >= 1) v.scroller.scrollTop += v.delta;
}

/**
 * The frame's room on the sheet's own scroll box: scroll padding as deep as the pinned top and the pinned foot, so a
 * control that takes focus, or a row scrolled into view, is never left under either. Put back when the frame goes.
 */
export function useFrameRoom(anchorRef, topRef, footRef, { active = true, footPresent = true } = {}) {
  useEffect(() => {
    if (!active) return undefined;
    const scroller = scrollParentOf(anchorRef.current);
    if (!scroller) return undefined;
    const before = { top: scroller.style.scrollPaddingTop, bottom: scroller.style.scrollPaddingBottom };
    const measure = () => {
      scroller.style.scrollPaddingTop = `${(topRef.current?.offsetHeight ?? 0) + 8}px`;
      scroller.style.scrollPaddingBottom = `${(footRef.current?.offsetHeight ?? 0) + 20}px`;
    };
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (topRef.current) ro?.observe(topRef.current);
    if (footRef.current) ro?.observe(footRef.current);
    return () => { ro?.disconnect(); scroller.style.scrollPaddingTop = before.top; scroller.style.scrollPaddingBottom = before.bottom; };
  }, [anchorRef, topRef, footRef, active, footPresent]); // a foot that leaves and comes back is a new node
}
