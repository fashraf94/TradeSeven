// src/components/SharedResearch/screens/Questions.jsx
//
// Shared Research — THE FIVE QUESTIONS' FRAME (B7b build prompt K-2 to K-16; Amendment C §C4; design of record
// Round 4b on the phone, Round 4 D1 at 880 px and wider). Drawn by Builder.jsx for an answer whose `thesis.questions`
// is an array — the ANSWER decides, never the switch (K-2):
//
//   the work      the investigation's question at the top (with Edit on own words) and the steps count; the five
//                 questions, one open at a time (the server's `nextQuestion`, or the row the player tapped while it
//                 stood — K-6), every other row one line; inside the open one: the last report that served it, that
//                 step's reply, its answer and evidence (today's part panel), its offers — research steps each with
//                 its purpose line, free choices with today's controls — and "Or tap another row"; the whole
//                 conversation kept in a disclosure (K-12); the pinned foot: Conclude and the composer (K-13).
//   the check     Conclude opens it (never by itself): "Ready to save?", the five answers two lines each, a cost line
//                 for each question not answered, the sentence (or the sentence so far) and its edit, End without
//                 saving, and Save thesis pinned — ThesisReady's save behaviour whole, its layout changed (K-14).
//
// RENDER, NEVER DECIDE (Amendment B §B7, N-4): every state, missing item, next question, report, choice and readiness
// is the server's, drawn as received (questionsView.js labels them). One request at a time: every action goes through
// the hook's single `run`, and every control is disabled while one is in flight. Inside the frame no button carries a
// cost label and body text draws at 15 px or more (frameContext.js); outside it nothing here is drawn.

import React, { useEffect, useId, useRef, useState } from 'react';
import { SR_COPY as COPY } from '../sharedResearchCopy';
import { T, S } from '../sharedResearchStyle';
import { directionOfStep, findingsById, formatDay, remainingOf, stateOf, STATEMENT_MAX } from '../sharedResearchView';
import { conversationOf, directionOffered, themeLineOf } from '../thesisView';
import {
  AgainstLine, CardLine, ClearConfirm, Composer, Count, Cover, FOOT, FreeButton, Mine, MoreActions, PartPanel, PriceLines, Said, Sentence, ThemeLine,
  WhyBlock, WhyProposal, freeLabelOf, researchLabelOf, scrollParentOf,
} from '../builderParts';
import { Button, Disclosure, Finding, LinkButton, Notice, Running, StoredRow, Tag } from '../parts';
import { CostLabels, TextFloor } from '../frameContext';
import { AskedPick, FreeChoices, SaveOutcome } from './builderChoices';
import { SaveStates } from './Adopt';
import { BODY, PurposeOffer, QuestionRow, ReportLines, StateDot, StepButton, TopQuestion, TWO_LINES, scrollIntoSheet, sheetViewOf, useFrameRoom } from '../questionParts';
import {
  QUESTION_IDS, answerLineOf, answeredSince, checkpointLineOf, claimCheckLabelOf, costLinesOf, emptyLineOf, lastReportOf, movedOnFrom, numberOf, offersOf,
  openQuestionOf, purposeOf, questionOf, questionTextOf, researchMarkOf, topQuestionOf, wordingMarkOf,
} from '../questionsView';

const B = COPY.builder;
const Q = COPY.questions;
const RETRYABLE = new Set(['step_failed', 'network', 'step_in_flight', 'server_error']);
/** Body text inside the frame: 15 px or more (the phone rows). */
const FLOOR = 15;
const EYEBROW = Object.freeze({ ...S.eyebrow });
const PICK_QUESTION = Object.freeze({ segment: 'who', names: 'who', wrongIf: 'breaks', timeFrame: 'know' });
/** A research step's label inside the frame: today's, except the claim check on own words (C8 W-1). */
const stepLabelOf = (g, session) => claimCheckLabelOf(g, session) ?? researchLabelOf(g);

export default function QuestionsFrame(props) {
  return (
    <CostLabels.Provider value={false}>
      <TextFloor.Provider value={FLOOR}>
        <Frame {...props} />
      </TextFloor.Provider>
    </CostLabels.Provider>
  );
}

/** A question's answer block: today's part panel, open inside its question (no close; its Change when offered). */
function PartBlock({ part, ctx, change = null }) {
  const { thesis, companies, byId, agentName, open } = ctx;
  return (
    <PartPanel id={`${ctx.panelId}-${part}`} part={part} thesis={thesis} companies={companies} byId={byId} agentName={agentName}
      change={open ? change : null} onChange={() => ctx.onFree(change, undefined, ctx.questionId)} />
  );
}

/** K-7 item 3: the question's answer and its evidence, as today's part panel draws them. */
function AnswerBlocks({ q, ctx }) {
  const { thesis, byId, agentName, open, busy, offers } = ctx;
  const p = thesis.parts ?? {};
  const held = (part) => ['set', 'stale'].includes(p[part]?.state);
  const pick = open && thesis.pick?.asked && PICK_QUESTION[thesis.pick.part] === q.id ? thesis.pick : null;
  switch (q.id) {
    case 'real': {
      const checked = (q.check?.findingIds ?? []).map((id) => byId.get(id)).filter(Boolean);
      const themeLine = open ? themeLineOf(thesis) : null;
      const themeText = open ? (thesis.choices?.free ?? []).find((c) => c.part === 'theme' && c.input === 'text') ?? null : null;
      return (
        <>
          {checked.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-sr-q-check="">
              <span style={EYEBROW}>{Q.claimCheck}</span>
              {checked.map((f) => <Finding key={f.findingId} finding={f} />)}
            </div>
          )}
          {/* K-10: the theme — set, its part; suggested, its suggestion with Use it and Write your own; else Write your own */}
          {held('theme') && <PartBlock part="theme" ctx={ctx} />}
          {!held('theme') && themeLine && (
            <ThemeLine confirm={themeLine.confirm} agentName={agentName} disabled={busy} onConfirm={() => ctx.onFree(themeLine.confirm, undefined, q.id)}
              onWriteOwn={themeLine.text ? () => ctx.setThemeOwn((v) => !v) : null} expanded={ctx.themeOwn} controls={`${ctx.panelId}-theme-own`} />
          )}
          {!held('theme') && !themeLine && themeText && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={EYEBROW}>{B.parts.theme}</span>
              <LinkButton expanded={ctx.themeOwn} controls={`${ctx.panelId}-theme-own`} disabled={busy} onClick={() => ctx.setThemeOwn((v) => !v)} attrs={{ 'data-sr-q-theme-own': '' }}>{B.writeOwnTheme}</LinkButton>
            </div>
          )}
          {!held('theme') && themeText && ctx.themeOwn && (
            <div id={`${ctx.panelId}-theme-own`}>
              <Composer textChoice={themeText} directionOn={false} agentName={agentName} disabled={busy} onFree={(c, words) => ctx.sr.cardOp(c, { text: words })} onDirection={() => null} />
            </div>
          )}
        </>
      );
    }
    case 'who':
      return (
        <>
          {held('segment') && <PartBlock part="segment" ctx={ctx} change={offers.changes.segment ?? null} />}
          {held('names') && <PartBlock part="names" ctx={ctx} change={offers.changes.names ?? null} />}
          {pick && <AskedPick pick={pick} agentName={agentName} />}
        </>
      );
    case 'why':
      return (
        <>
          {held('why') && (
            <>
              <PartBlock part="why" ctx={ctx} change={offers.changes.why ?? null} />
              <WhyBlock thesis={thesis} agentName={agentName} against={false} />
            </>
          )}
          {open && p.why?.state === 'suggested' && <WhyProposal proposal={p.why.proposal} agentName={agentName} attrs={{ 'data-sr-why-proposal': '' }} />}
          {open && offers.revised && (
            <>
              <WhyProposal proposal={p.why.proposal} agentName={agentName} title={B.revised} attrs={{ 'data-sr-revised-proposal': '' }} />
              <FreeButton {...freeLabelOf(offers.revised, thesis, agentName)} disabled={busy} onClick={() => ctx.onFree(offers.revised, undefined, q.id)} attrs={{ 'data-sr-free': 'confirm:why:revised' }} />
            </>
          )}
        </>
      );
    case 'breaks': {
      const lines = p.wrongIf?.priceLines ?? [];
      return (
        <>
          {held('wrongIf') && <PartBlock part="wrongIf" ctx={ctx} change={offers.changes.wrongIf ?? null} />}
          {held('wrongIf') && lines.map((l) => <p key={l.symbol} style={BODY} data-sr-price-line={l.symbol}>{B.priceSet(l.symbol, l.level)}</p>)}
          {/* the point against, under answer 4 — only while the why is set (B7a §2.9: a kept one on an unset why is not drawn) */}
          {['set', 'stale'].includes(p.why?.state) && <AgainstLine against={p.why.against ?? null} />}
          {pick && <AskedPick pick={pick} agentName={agentName} />}
        </>
      );
    }
    case 'know': {
      const checkpoint = checkpointLineOf(q, ctx.companies);
      return (
        <>
          {checkpoint && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }} data-sr-q-checkpoint="">
              <span style={EYEBROW}>{Q.checkpoint}</span>
              <p style={{ ...BODY, fontSize: 16, fontWeight: 600 }}>{checkpoint}</p>
            </div>
          )}
          {held('timeFrame') && <PartBlock part="timeFrame" ctx={ctx} change={offers.changes.timeFrame ?? null} />}
          {pick && <AskedPick pick={pick} agentName={agentName} />}
        </>
      );
    }
    default:
      return null;
  }
}

/** The failures and the running line (as today's work view words them), drawn where the player's next tap is. */
function Status({ ctx }) {
  const { sr, busy, f } = ctx;
  return (
    <>
      {f.staleRunning && (
        <Notice role="status" tone="gold" attrs={{ 'data-sr-was-running': '' }}>
          <span>{COPY.wasRunning}</span> <span aria-hidden="true">·</span> <LinkButton disabled={busy} onClick={() => sr.loadSession(ctx.session.sessionId)} attrs={{ 'data-sr-check-again': '' }}>{B.checkAgain}</LinkButton>
        </Notice>
      )}
      {f.stepFailure && (
        <>
          <Notice role="alert" attrs={{ 'data-sr-step-failed': f.stepFailure.code }}>{f.stepFailure.message}</Notice>
          {f.retry && <StepButton label={B.tryAgainGoal(claimCheckLabelOf(f.retry, ctx.session) ?? B.goals[f.retry.goal] ?? f.retry.goal)} disabled={busy} onClick={() => sr.buildStep(f.retry)} attrs={{ 'data-sr-retry-step': '' }} />}
        </>
      )}
      {f.cardFailure && (
        <>
          <Notice role="alert" attrs={{ 'data-sr-card-failed': f.cardFailure.code }}>{f.cardFailure.message}</Notice>
          {f.cardFailure.attempt && ['network', 'server_error'].includes(f.cardFailure.code) && <Button kind="secondary" disabled={busy} onClick={() => sr.cardOp(f.cardFailure.attempt.choice, f.cardFailure.attempt.input)} attrs={{ 'data-sr-retry-card': '' }}>{COPY.retry}</Button>}
        </>
      )}
      {f.closeRefusal && <Notice role="alert" attrs={{ 'data-sr-refusal': f.closeRefusal.code }}>{f.closeRefusal.message}</Notice>}
      <SaveOutcome sr={sr} sessionId={ctx.session.sessionId} rev={ctx.thesis.rev} />
      {f.outOfSteps && <Notice role="status" tone="gold" attrs={{ 'data-sr-out-of-steps': '' }}>{B.outOfSteps(ctx.session.stepBudget ?? 0)}</Notice>}
    </>
  );
}

/** K-7 item 4: the question's offers — free choices with today's controls, then its research steps, each with its purpose line. */
function Offers({ q, ctx }) {
  const { sr, thesis, session, companies, agentName, busy, offers } = ctx;
  const segmentMap = q.id === 'who' && thesis.parts?.segment?.state !== 'set' && (thesis.parts?.segment?.map?.length ?? 0) > 0;
  const lead = offers.values.length > 0 ? (q.id === 'breaks' ? B.leadWrongIf : q.id === 'know' ? B.leadTimeFrame : null) : null;
  const leadId = `${ctx.panelId}-lead`;
  const values = <FreeChoices choices={offers.values} thesis={thesis} companies={companies} agentName={agentName} onFree={(c, input) => ctx.onFree(c, input, q.id)} disabled={busy} />;
  return (
    <>
      {segmentMap && (
        <div style={S.row} data-sr-map=""><Tag tone="gold">{B.map(agentName)}</Tag><Count n={new Set(thesis.parts.segment.map.flatMap((m) => m.findingIds ?? [])).size} /></div>
      )}
      {lead
        ? (
          <div role="group" aria-labelledby={leadId} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>
            <p id={leadId} style={{ ...BODY, fontWeight: 600 }} data-sr-lead={q.id}>{lead}</p>
            {values}
          </div>
        )
        : offers.values.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }}>{values}</div>}
      {offers.text && (
        <Composer textChoice={offers.text} directionOn={false} agentName={agentName} disabled={busy} onFree={(c, words) => sr.cardOp(c, { text: words })} onDirection={() => null} />
      )}
      {offers.priceLines && <PriceLines choice={offers.priceLines} lines={thesis.parts.wrongIf.priceLines} disabled={busy} onSend={(value) => sr.cardOp(offers.priceLines, value)} />}
      {offers.research.map((g) => {
        const purpose = purposeOf(g, { thesis, session });
        if (!purpose) return null;
        return <PurposeOffer key={`${g.goal}:${g.part ?? ''}`} purpose={purpose} label={stepLabelOf(g, session)} disabled={busy} onClick={() => sr.buildStep({ goal: g.goal, part: g.part ?? null })} attrs={{ 'data-sr-research': `${g.goal}${g.part ? `:${g.part}` : ''}` }} />;
      })}
      {offers.skip && <FreeButton label={B.skipSegment} disabled={busy} onClick={() => ctx.onFree(offers.skip, undefined, q.id)} attrs={{ 'data-sr-free': 'set:segment:skip' }} />}
    </>
  );
}

/** K-7: the open question's work, in order — the last report, that step's reply, the answer, the offers, "Or tap another row". */
function QuestionWork({ q, ctx }) {
  const { session, thesis, byId, agentName, open, running } = ctx;
  const last = lastReportOf(session, q.id);
  const local = { ...ctx, questionId: q.id, offers: offersOf(thesis, q.id) };
  // review R1: said only while the question it names is still answered (a superseded check can turn question 1 partly
  // again with nextQuestion standing, and the line must not outlive its answer)
  const movedQ = ctx.movedOn?.to === q.id ? questionOf(thesis, ctx.movedOn.from) : null;
  const movedFrom = movedQ?.state === 'answered' ? movedQ : null;
  return (
    <>
      {/* C8 W-9 (Round 4b): the frame moved on after an answer — said under this question's head */}
      {movedFrom && <p style={{ ...BODY, color: T.ink2 }} data-sr-q-moved-on={movedFrom.id}>{Q.movedOn(numberOf(movedFrom))}</p>}
      {last && <ReportLines report={last.report} thesis={thesis} byId={byId} supersededIds={ctx.supersededIds} agentName={agentName} attrs={{ 'data-sr-q-last-report': q.id }} />}
      {last && <Said name={agentName} text={last.text} folded attrs={{ 'data-sr-q-reply': q.id }} />}
      <AnswerBlocks q={q} ctx={local} />
      {open && ctx.statusHere && <Status ctx={ctx} />}
      {open && ctx.clearAsk?.where === q.id && (
        <ClearConfirm choice={ctx.clearAsk.choice} disabled={ctx.busy} onConfirm={ctx.confirmClear} onCancel={() => ctx.setClearAsk(null)} />
      )}
      {open && running && <Running attrs={{ 'data-sr-working': '' }}>{B.workingLine(agentName)}</Running>}
      {open && !running && <Offers q={q} ctx={local} />}
      {open && <p style={{ ...BODY, color: T.ink2 }} data-sr-q-tap-another="">{Q.tapAnother}</p>}
    </>
  );
}

/** K-12: today's log, kept — every line the player or the agent wrote — with a report whose question is null after its reply. */
function Conversation({ ctx }) {
  const { session, thesis, byId, agentName } = ctx;
  const rows = conversationOf(session);
  const lastSaid = rows.reduce((at, r, i) => (r.kind === 'said' ? i : at), -1);
  return (
    <Disclosure label={Q.conversation(rows.length)} attrs={{ 'data-sr-q-conversation': '' }}>
      <div role="log" aria-label={COPY.exchanges} data-sr-conversation="" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        {rows.map((row, i) => {
          const at = { 'data-sr-row': i };
          if (row.kind === 'said') {
            return (
              <React.Fragment key={row.key}>
                <Said name={agentName} text={row.text} folded={i !== lastSaid} attrs={{ ...at, 'data-sr-said': '' }} />
                {row.report && row.report.question === null && <ReportLines report={row.report} thesis={thesis} byId={byId} supersededIds={ctx.supersededIds} agentName={agentName} attrs={{ 'data-sr-q-null-report': '' }} />}
              </React.Fragment>
            );
          }
          if (row.kind === 'card') return <CardLine key={row.key} attrs={{ ...at, 'data-sr-card-line': '' }}>{B.cardLine(row.text)}</CardLine>;
          if (row.kind === 'tap') return <Mine key={row.key} tag={B.stepUsed} attrs={{ ...at, 'data-sr-tap': row.goal }}>{stepLabelOf({ goal: row.goal, part: row.part }, session)}</Mine>;
          if (row.kind === 'words') return <Mine key={row.key} tag={B.yourWordsTag} attrs={{ ...at, 'data-sr-words': '' }}>{row.text}</Mine>;
          if (row.kind === 'direction') return <Mine key={row.key} tag={B.directionTag} attrs={{ ...at, 'data-sr-direction': '' }}>{row.text}</Mine>;
          return <Mine key={row.key} attrs={at}>{row.text}</Mine>;
        })}
      </div>
    </Disclosure>
  );
}

/** K-14: one row of the readiness check — its mark (copper when not answered), its question, its answer on two lines. */
function ReadyRow({ q, line, mark, onTap }) {
  const n = numberOf(q);
  const flag = q.state !== 'answered';
  return (
    <section data-sr-q-ready-row={q.id} data-sr-q-state={q.state} style={{ borderBottom: `1px solid ${T.hair}` }}>
      <button type="button" onClick={onTap} aria-label={`${Q.rowLabel(n, questionTextOf(q.id), Q.states[q.state] ?? q.state, line)}${mark ? ` · ${mark}` : ''}`}
        style={{ appearance: 'none', font: 'inherit', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%', minHeight: 56, padding: '8px 4px', textAlign: 'left', color: T.ink, boxSizing: 'border-box' }}>
        <span style={{ paddingTop: 1 }}><StateDot n={n} state={q.state} size={22} flag={flag} /></span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{questionTextOf(q.id)}</span>
          <span style={{ ...BODY, ...TWO_LINES, color: line ? T.ink : T.copper }} data-sr-q-ready-line="">{line ?? emptyLineOf(q)}</span>
          {mark && <span style={{ ...BODY, color: T.ink2 }} data-sr-q-research-mark="">{mark}</span>}
        </span>
      </button>
    </section>
  );
}

/** K-14: the readiness check. ThesisReady's save behaviour whole — the rev, the statement edit, every refusal, card_stale, the uncertain save and "Check the record" — in Round 4b's layout. */
function ReadinessCheck({ ctx, edit, setEdit, onBack, onRow, headRef, footRef, topRef }) {
  const { sr, thesis, session, byId, companies, agentName, phone, mark } = ctx;
  const [editing, setEditing] = useState(edit !== null);
  const editRef = useRef(null);
  const issueId = `sr-q-save-issue${useId()}`;
  useEffect(() => {
    if (!editing) return;
    editRef.current?.focus({ preventScroll: true });
    // review B10: and in view — between the pinned top and the pinned foot
    const where = sheetViewOf(editRef.current, topRef?.current, footRef?.current);
    if (where && !where.visible) scrollIntoSheet(editRef.current, topRef?.current);
  }, [editing]);
  const status = sr.save.sessionId === session.sessionId ? sr.save.status : 'idle';
  const uncertain = status === 'uncertain' || status === 'checking';
  // as ThesisReady (screens/ThesisReady.jsx): a 429's wait holds the controls; the server trims first (refuter 2); saveIssue
  // judges the server's composed sentence — it holds Save unless the player's own sentence differs, and always for
  // too_many_evidence_refs (the refuter's R2)
  const busy = sr.pending !== null || sr.waiting || status === 'saving' || status === 'checking';
  const over = edit !== null && edit.trim().length > STATEMENT_MAX;
  const statement = edit !== null && edit.trim() && edit.trim() !== thesis.sentence ? edit.trim() : null;
  const issueHolds = Boolean(thesis.saveIssue) && (thesis.saveIssue.code === 'too_many_evidence_refs' || statement === null);
  const canSave = thesis.ready === true && !issueHolds && !busy && !uncertain && status !== 'closed' && !sr.waiting && !sr.gated
    && !(edit !== null && (!edit.trim() || over));
  const refusalHere = ['failed', 'stale'].includes(status) && sr.save.atRev === thesis.rev;
  const blockers = refusalHere && status === 'failed' && Array.isArray(sr.save.blockers) ? sr.save.blockers : null;
  const cardFailure = sr.failure?.action === 'card' ? sr.failure : null;
  const closeRefusal = sr.failure?.action === 'close' ? sr.failure : null;
  const costs = QUESTION_IDS.flatMap((id) => costLinesOf(questionOf(thesis, id), agentName));
  const hasSentence = typeof thesis.sentence === 'string' && thesis.sentence.length > 0;
  // review B3: when a save turns uncertain, Check the record (in the pinned foot) takes the focus Save had
  const checkSeen = useRef(status);
  useEffect(() => {
    if (checkSeen.current === status) return;
    checkSeen.current = status;
    if (status === 'uncertain') setTimeout(() => footRef?.current?.querySelector('[data-sr-check]')?.focus({ preventScroll: true }), 0);
  }, [status, footRef]);
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }} data-sr-q-ready="">
        <div><LinkButton disabled={sr.pending !== null} onClick={onBack} attrs={{ 'data-sr-q-back': '' }}>{Q.backToQuestions}</LinkButton></div>
        <h3 ref={headRef} tabIndex={-1} style={{ ...S.h3, fontSize: 20, outline: 'none' }} data-sr-q-ready-title="">{Q.readyTitle}</h3>
        <div data-sr-q-ready-rows="">
          {QUESTION_IDS.map((id) => {
            const q = questionOf(thesis, id);
            if (!q) return null;
            return <ReadyRow key={id} q={q} line={answerLineOf(q, { thesis, byId, companies, agentName })} mark={id === 'who' ? mark : null} onTap={() => onRow(id)} />;
          })}
        </div>
        {/* review B6: a live region — when a refused Save reads the card again, its new costs are announced */}
        <div role="status" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-sr-q-costs="">
          {costs.map((c) => <Notice key={c.text} tone={c.tone} attrs={{ 'data-sr-q-cost': c.code }}>{c.text}</Notice>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-sr-q-sentence="">
          <span style={EYEBROW}>{hasSentence ? Q.theThesis : Q.theThesisSoFar}</span>
          {editing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="sr-q-thesis-edit" style={{ ...S.label, fontSize: 15 }}>{B.editLabel}</label>
              <textarea id="sr-q-thesis-edit" ref={editRef} value={edit ?? thesis.sentence ?? ''} disabled={busy} rows={6} onChange={(e) => setEdit(e.target.value)}
                aria-describedby="sr-q-thesis-edit-count" style={{ ...S.input, minHeight: 150, resize: 'vertical' }} />
              <div style={S.row}>
                <span id="sr-q-thesis-edit-count" style={{ ...BODY, color: over ? T.neg : T.ink2 }}>{COPY.count((edit ?? thesis.sentence ?? '').length)}{over ? COPY.over : ''}</span>
                {edit !== null && <LinkButton disabled={busy} onClick={() => { setEdit(null); setEditing(false); }} attrs={{ 'data-sr-edit-reset': '' }}>{B.backToComposed}</LinkButton>}
              </div>
            </div>
          ) : (
            <>
              <Sentence thesis={thesis} agentName={agentName} readOnly size={16} />
              {hasSentence && <div><LinkButton disabled={busy} onClick={() => setEditing(true)} attrs={{ 'data-sr-edit': '' }}>{B.edit}</LinkButton></div>}
            </>
          )}
        </div>
        {cardFailure && <Notice role="alert" attrs={{ 'data-sr-card-failed': cardFailure.code }}>{cardFailure.message}</Notice>}
        {closeRefusal && <Notice role="alert" attrs={{ 'data-sr-refusal': closeRefusal.code }}>{closeRefusal.message}</Notice>}
        {!uncertain && status !== 'saving' && <FreeButton label={Q.endWithoutSaving} disabled={busy} onClick={() => sr.close('concluded')} attrs={{ 'data-sr-q-end': '' }} />}
      </div>
      <div ref={footRef} data-sr-foot="q-ready" style={FOOT}>
        <Cover />
        {issueHolds && <Notice role="status" tone="gold" attrs={{ 'data-sr-save-issue': thesis.saveIssue.code, id: issueId }}>{B.saveIssue[thesis.saveIssue.code] ?? COPY.server.step_failed}</Notice>}
        {/* review B3, B5: a save's outcome beside Save, in the pinned foot — never below it, off the screen */}
        {refusalHere && status === 'failed' && <Notice role="alert" attrs={{ 'data-sr-save': 'failed' }}>{sr.save.message}</Notice>}
        {blockers && blockers.length > 0 && <p style={BODY} data-sr-blockers="">{B.stillToSet(blockers.map((b) => B.parts[b.part] ?? b.part).join(', '))}</p>}
        {refusalHere && status === 'stale' && <Notice role="alert" tone="gold" attrs={{ 'data-sr-save': 'stale' }}>{sr.save.message}</Notice>}
        {status === 'notsaved' && <Notice role="status" tone="teal" attrs={{ 'data-sr-save': 'notsaved' }}>{COPY.notSaved}</Notice>}
        <SaveStates sr={sr} phone={phone} />
        {status === 'saving' && <Running>{B.saving}</Running>}
        {!uncertain && status !== 'saving' && status !== 'closed' && (
          <Button kind="primary" full disabled={!canSave} onClick={() => sr.adoptThesis({ statement })} attrs={{ 'data-sr-save-thesis': '', ...(issueHolds ? { 'aria-describedby': issueId } : {}) }}>
            {(refusalHere && status === 'failed') || status === 'notsaved' ? COPY.retry : B.save}
          </Button>
        )}
      </div>
    </>
  );
}

function Frame({ sr, agentName, phone, wide, open, viewingEarlier, onBackToCurrent, onOpenEarlier, onDiscard, onNewInvestigation, onClose, edit, setEdit }) {
  const { session, record, companies, thesis, previous } = sr.inv;
  const storedRows = Array.isArray(sr.inv.storedRows) ? sr.inv.storedRows : [];
  const state = stateOf(session, record);
  const [tapped, setTapped] = useState(null);
  // review A7: a save still unconfirmed for this investigation opens on the readiness check, where "Check the record" is
  const [view, setView] = useState(() => (sr.save.sessionId === session.sessionId && ['uncertain', 'checking'].includes(sr.save.status) ? 'ready' : 'work'));
  const [clearAsk, setClearAsk] = useState(null);
  const [themeOwn, setThemeOwn] = useState(false);
  const rootRef = useRef(null);
  const topRef = useRef(null);
  const footRef = useRef(null);
  const readyHeadRef = useRef(null);
  const panelId = `sr-q-panel${useId()}`;
  const byId = findingsById(record);
  // review A13: a finding corrected since a step added it is marked where its report names it
  const supersededIds = new Set((record?.superseded ?? []).map((f) => f?.findingId).filter(Boolean));
  const busy = sr.pending !== null || sr.waiting;
  const running = sr.running;
  const stepsLeft = remainingOf(session);
  const next = thesis.nextQuestion ?? null;
  const tappedId = tapped?.id ?? null;
  const tappedState = tappedId ? questionOf(thesis, tappedId)?.state ?? null : null;
  const openId = openQuestionOf(next, tapped, tappedState);
  // review A1 (K-6): once the server's nextQuestion moves, the tap is spent — it never revives when nextQuestion returns
  useEffect(() => { setTapped((t) => (t && t.atNext !== next ? null : t)); }, [next]);
  // C8 W-9: a step or a choice that turns the tapped question answered spends the tap too (the frame opens nextQuestion);
  // any other change of its state is only remembered, so a row tapped while already answered stays
  useEffect(() => {
    setTapped((t) => {
      if (!t || t.id !== tappedId || t.seen === tappedState) return t;
      return answeredSince(t, tappedState) ? null : { ...t, seen: tappedState };
    });
  }, [tappedId, tappedState]);
  // C8 W-9 (Round 4b): whenever the frame moves on after an answer, the question it opened says why, under its head —
  // until another question opens
  const [movedOn, setMovedOn] = useState(null);
  const drawnOpen = useRef(null);
  useEffect(() => {
    const before = drawnOpen.current;
    drawnOpen.current = { openId, state: openId ? questionOf(thesis, openId)?.state ?? null : null };
    const from = movedOnFrom(before, openId, thesis);
    if (from) setMovedOn({ from, to: openId });
    else if (before && before.openId !== openId) setMovedOn(null);
  }, [openId, thesis]);
  // review A9: Change's confirm speaks of the card it was opened on: another question opened, or a new card, retires it
  useEffect(() => { setClearAsk(null); }, [openId, thesis.rev]);
  const checking = open && view === 'ready';
  const mark = researchMarkOf(thesis, companies) ? Q.researchCompany : null;
  const hasComposer = open && !checking && directionOffered(thesis);
  const hasFoot = open && !checking;
  useFrameRoom(rootRef, topRef, footRef, { active: true, footPresent: hasFoot || checking });

  // the failures (as today's work view reads them): the one this page saw, or the session's (a reopened sheet)
  const last = session.lastStep ?? null;
  const seen = sr.failure?.action === 'step' && sr.failure.attempt?.builder ? sr.failure : null;
  const recordedDirection = last?.status === 'failed' ? directionOfStep(session, last.stepId) : null;
  const recorded = !seen && last?.status === 'failed'
    ? { code: 'step_failed', reason: last.error ?? null, message: last.error === 'findings_full' ? COPY.server.findings_full : COPY.server.step_failed, attempt: recordedDirection ? { builder: true, stepId: last.stepId, goal: 'direction', part: null, direction: recordedDirection } : null }
    : null;
  const stepFailure = seen ?? recorded;
  const f = {
    stepFailure,
    retry: stepFailure && RETRYABLE.has(stepFailure.code) && stepFailure.reason !== 'findings_full' && stepFailure.attempt ? stepFailure.attempt : null,
    staleRunning: !running && last?.status === 'running',
    cardFailure: sr.failure?.action === 'card' ? sr.failure : null,
    closeRefusal: sr.failure?.action === 'close' ? sr.failure : null,
    outOfSteps: open && (thesis.choices?.research ?? []).length === 0,
  };
  const readFailure = sr.failure?.action === 'read' ? sr.failure : null;
  const questionFailure = sr.failure?.action === 'question' ? sr.failure : null;

  // K-8 (today's rule): a Change that clears other parts, or a drop that clears the price lines, asks first, in its question
  const onFree = (choice, input, where) => {
    if (!choice) return null;
    if (Array.isArray(choice.clears) && choice.clears.length > 0 && (choice.op === 'clear' || choice.reason === 'drop_unsourced')) {
      setClearAsk({ choice, where });
      return null;
    }
    return sr.cardOp(choice, input);
  };
  const confirmClear = async () => { const c = clearAsk?.choice ?? null; setClearAsk(null); if (c) await sr.cardOp(c); };
  // K-6: tapping a row opens it (or closes the open one) — kept while the server's nextQuestion stands, and (C8 W-9) until
  // a step or a choice turns its question answered
  const tapOf = (id) => ({ id, atNext: next, seen: id ? questionOf(thesis, id)?.state ?? null : null });
  const tapRow = (id) => setTapped(tapOf(id === openId ? null : id));

  // After each answer the open question is in view and, when focus was lost with the control that held it, focused —
  // never on the first draw (which opens near the top), never while the player types elsewhere.
  const seenKey = useRef(null);
  const exchangesN = (session.exchanges ?? []).length;
  useEffect(() => {
    const key = `${view}|${openId}|${thesis.rev}|${exchangesN}`;
    const before = seenKey.current;
    seenKey.current = key;
    if (before === null || before === key || view !== 'work' || !openId) return;
    const head = rootRef.current?.querySelector(`[data-sr-q-head="${openId}"]`);
    if (!head) return;
    // in view = between the pinned top (where it sticks, under the sheet's top padding) and the pinned foot
    const where = sheetViewOf(head, topRef.current, footRef.current);
    if (where && !where.visible) scrollIntoSheet(head, topRef.current);
    const active = document.activeElement;
    if (!active || active === document.body || active.hasAttribute?.('data-shared-research-body')) head.focus({ preventScroll: true });
  }, [view, openId, thesis.rev, exchangesN]);
  // the readiness check takes focus at its title; back on the work, Conclude has it
  // The readiness check opens at its title, in view, with focus on its first control (review B7: the sheet's Tab order
  // knows only controls); back on the work, focus goes to the row the player chose there (review B9), else Conclude.
  const viewSeen = useRef(view);
  const backTo = useRef(null);
  useEffect(() => {
    if (viewSeen.current === view) return;
    viewSeen.current = view;
    if (view === 'ready') {
      const back = rootRef.current?.querySelector('[data-sr-q-back]') ?? null;
      scrollIntoSheet(back ?? readyHeadRef.current, topRef.current); // refuter N1: the focused control in view, the title just below
      back?.focus({ preventScroll: true });
      return;
    }
    const id = backTo.current;
    backTo.current = null;
    (id ? rootRef.current?.querySelector(`[data-sr-q-head="${id}"]`) : rootRef.current?.querySelector('[data-sr-q-conclude]'))?.focus({ preventScroll: true });
  }, [view]);
  // review B4: a save that lands swaps this frame for the saved screen — which opens at the sheet's top, "Thesis saved"
  // in view, never where the readiness check was scrolled
  const saveNow = useRef(sr.save);
  saveNow.current = sr.save;
  useEffect(() => {
    const scroller = scrollParentOf(rootRef.current);
    // the frame's last render saw the save in flight (saving, checking): the swap to the saved screen comes on the next
    return () => { if (scroller && ['saving', 'checking', 'saved', 'recovered'].includes(saveNow.current?.status)) scroller.scrollTop = 0; };
  }, []);
  // a closed investigation has no readiness check (End without saving, or ended elsewhere)
  useEffect(() => { if (!open && view !== 'work') setView('work'); }, [open, view]);

  const top = topQuestionOf(session, record);
  const ctx = {
    sr, thesis, session, record, companies, byId, supersededIds, agentName, open, busy, running, stepsLeft, phone, mark, panelId, onFree, clearAsk, setClearAsk, confirmClear,
    themeOwn, setThemeOwn, f, statusHere: true, movedOn,
  };
  const topEl = (
    <TopQuestion top={top} editable={open && top.ownWords} busy={busy} failure={questionFailure} onSave={(text) => sr.askQuestion({ mode: 'set', text })} wording={wordingMarkOf(session, agentName)}
      stepsLeft={stepsLeft} stepBudget={session.stepBudget ?? 0} topRef={topRef} more={open && !checking ? <MoreActions onDiscard={onDiscard} disabled={busy} where="top" /> : null} />
  );

  if (checking) {
    return (
      <div ref={rootRef} data-screen-label="Questions · ready to save?" data-sr-q-frame="ready" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, fontSize: 15 }}>
        {topEl}
        <ReadinessCheck ctx={ctx} edit={edit} setEdit={setEdit} headRef={readyHeadRef} footRef={footRef} topRef={topRef}
          onBack={() => setView('work')} onRow={(id) => { backTo.current = id; setTapped(tapOf(id)); setView('work'); }} />
      </div>
    );
  }

  const notes = (
    <>
      {viewingEarlier && (
        <>
          <div><LinkButton disabled={busy} onClick={onBackToCurrent}>{COPY.backToCurrent}</LinkButton></div>
          <Notice role="status" tone="teal">{COPY.earlierNote}</Notice>
        </>
      )}
      {readFailure && <Notice role="alert" attrs={{ 'data-sr-read-failed': readFailure.code }}>{readFailure.code === 'network' ? COPY.loadFailed : readFailure.message}</Notice>}
      {!viewingEarlier && previous && (
        <div style={S.row} data-sr-previous={previous.sessionId}>
          <span style={{ ...BODY, color: T.ink2 }}>{COPY.previous(formatDay(previous.endedAt) ?? '')}</span>
          <LinkButton disabled={busy} onClick={() => onOpenEarlier(previous.sessionId)}>{COPY.openEarlier}</LinkButton>
        </div>
      )}
    </>
  );
  const rowOf = (id, { compact = false, work = true } = {}) => {
    const q = questionOf(thesis, id);
    if (!q) return null;
    const isOpen = openId === id;
    return (
      <QuestionRow key={id} q={q} line={answerLineOf(q, { thesis, byId, companies, agentName })} open={isOpen} compact={compact} panelId={panelId}
        mark={id === 'who' ? mark : null} onTap={() => tapRow(id)}>
        {isOpen && work ? <QuestionWork q={q} ctx={ctx} /> : null}
      </QuestionRow>
    );
  };
  const after = (
    <>
      {!openId && open && <Status ctx={ctx} />}
      <Conversation ctx={ctx} />
      {session.universe === 'research' && storedRows.length > 0 && (
        <Disclosure label={COPY.storedFacts} count={storedRows.length} attrs={{ 'data-sr-stored': '' }}>
          {storedRows.map((row) => <StoredRow key={row.symbol} row={row} />)}
        </Disclosure>
      )}
      {state === 'completed' && <Notice role="status" tone="teal">{`${COPY.concluded} · ${formatDay(record.endedAt) ?? ''}. ${COPY.concludedBody}`}</Notice>}
      {state === 'abandoned' && <Notice role="status" tone="copper">{`${COPY.discarded} · ${formatDay(record.endedAt) ?? ''}. ${COPY.discardedBody}`}</Notice>}
      {!open && !viewingEarlier && (
        <div style={{ ...S.actions, paddingTop: 6, borderTop: `1px solid ${T.hair}` }}>
          <Button kind="primary" full={phone} onClick={onClose}>{COPY.returnCC}</Button>
          <LinkButton onClick={onNewInvestigation}>{COPY.newInv}</LinkButton>
        </div>
      )}
    </>
  );
  // K-13: the foot holds Conclude (a free action; the primary button once the thesis is ready) and today's composer
  const foot = hasFoot ? (
    <div ref={footRef} data-sr-foot="questions" style={FOOT}>
      <Cover />
      {thesis.ready === true
        ? <Button kind="primary" full disabled={busy} onClick={() => setView('ready')} attrs={{ 'data-sr-q-conclude': 'ready' }}>{Q.conclude}</Button>
        : <FreeButton label={Q.conclude} strong disabled={busy} onClick={() => setView('ready')} attrs={{ 'data-sr-q-conclude': 'not-ready' }} />}
      {hasComposer && (
        <Composer textChoice={null} directionOn agentName={agentName} disabled={busy} onFree={() => null} onDirection={(words) => sr.buildStep({ goal: 'direction', direction: words })} />
      )}
    </div>
  ) : null;

  // K-16 (Round 4 D1): at 880 px and wider — the open question's work, the conversation and the composer on the left;
  // the five questions on the right
  if (wide) {
    const q = openId ? questionOf(thesis, openId) : null;
    return (
      <div ref={rootRef} data-screen-label={`Questions · ${openId ?? 'none open'}`} data-sr-q-frame="two-column" style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, fontSize: 15 }}>
        {topEl}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }} data-sr-q-left="">
            {notes}
            {q && (
              <QuestionRow q={q} line={answerLineOf(q, { thesis, byId, companies, agentName })} open panelId={panelId} mark={q.id === 'who' ? mark : null} onTap={() => tapRow(q.id)} attrs={{ 'data-sr-q-work': '' }}>
                <QuestionWork q={q} ctx={ctx} />
              </QuestionRow>
            )}
            {after}
            {foot}
          </div>
          {/* review B2: not sticky — pinned at the sheet's top it slid under the pinned question, out of reach */}
          <div style={{ borderLeft: `1px solid ${T.hair}`, paddingLeft: 12 }} data-sr-q-rows="right">
            {QUESTION_IDS.map((id) => rowOf(id, { compact: true, work: false }))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div ref={rootRef} data-screen-label={`Questions · ${openId ?? 'none open'}`} data-sr-q-frame="one-column" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, fontSize: 15 }}>
      {topEl}
      {notes}
      <div data-sr-q-rows="list" style={{ display: 'flex', flexDirection: 'column' }}>
        {QUESTION_IDS.map((id) => rowOf(id))}
      </div>
      {after}
      {foot}
    </div>
  );
}
