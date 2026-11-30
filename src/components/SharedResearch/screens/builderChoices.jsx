// src/components/SharedResearch/screens/builderChoices.jsx
//
// Shared Research — THE THESIS BUILDER'S SHARED CHOICE PARTS, moved here from Builder.jsx unchanged (B7b) so the
// five questions' frame (screens/Questions.jsx) draws today's controls without importing Builder.jsx: FreeChoices
// (K-5), the asked pick (DR-2; K-10) and a Save's refusal (K-12). Builder.jsx imports them from here and re-exports
// FreeChoices and SaveOutcome as before.

import React from 'react';
import { SR_COPY as COPY } from '../sharedResearchCopy';
import { T, S, wash } from '../sharedResearchStyle';
import { horizonLabelOf } from '../thesisView';
import { Count, FreeButton, KeepReasons, Mark, NamesPick, WRAP, basisTagOf, freeLabelOf } from '../builderParts';
import { Notice, Tag } from '../parts';
import { useTextSize } from '../frameContext';

const B = COPY.builder;

/**
 * A list of free choices as buttons (K-5): the names pick and the why's "keep some" draw their own inputs; Change and a
 * drop that clears ask first (K-8) through `onFree`.
 */
export function FreeChoices({ choices, thesis, companies, agentName, onFree, disabled }) {
  const pickConfirm = choices.find((c) => c.op === 'confirm' && c.part === 'names') ?? null;
  return choices.map((c, i) => {
    const key = `${c.op}:${c.part}:${JSON.stringify(c.value ?? c.options ?? null)}:${i}`;
    if (c.op === 'set' && c.part === 'names' && Array.isArray(c.options)) {
      return <NamesPick key={key} choice={c} pickConfirm={pickConfirm} thesis={thesis} companies={companies} agentName={agentName} disabled={disabled}
        onSend={(symbols) => onFree(c, symbols)} onConfirmPick={() => onFree(pickConfirm)} />;
    }
    if (c === pickConfirm && choices.some((x) => x.op === 'set' && x.part === 'names' && Array.isArray(x.options))) return null; // drawn inside the names pick
    if (c.op === 'set' && c.part === 'why' && Array.isArray(c.options)) {
      return <KeepReasons key={`${key}:${thesis?.rev ?? 0}`} choice={c} proposal={thesis?.parts?.why?.proposal} agentName={agentName} disabled={disabled} onSend={(value) => onFree(c, value)} />;
    }
    const look = freeLabelOf(c, thesis, agentName);
    return <FreeButton key={key} {...look} disabled={disabled} onClick={() => onFree(c)} attrs={{ 'data-sr-free': `${c.op}:${c.part}`, 'data-sr-free-value': typeof c.value === 'string' ? c.value : JSON.stringify(c.value ?? null) }} />;
  });
}

/** The asked pick (DR-2; K-10): the value and its reasons, each tagged from its own basis. Nothing is set by it. */
export function AskedPick({ pick, agentName }) {
  const value = Array.isArray(pick.value) ? pick.value.join(', ') : pick.part === 'timeFrame' ? horizonLabelOf(pick.value) ?? pick.value : pick.value;
  const reasonTag = basisTagOf(pick.basis, agentName);
  const fs = useTextSize(); // B7b: 15 px or more inside the five questions' frame; as written elsewhere
  return (
    <div style={{ ...S.card, gap: 8, border: `1px dashed ${wash('teal', 0.5)}` }} data-sr-asked-pick={pick.part}>
      <div style={S.row}><Mark tone="teal">{B.pickTag(agentName)}</Mark><Mark>{B.suggested}</Mark></div>
      <p style={{ ...S.body, ...WRAP, fontWeight: 700, fontSize: fs(S.body.fontSize) }}>{value}</p>
      {pick.reason && <p style={{ ...S.meta, ...WRAP, fontSize: fs(S.meta.fontSize) }}>{pick.reason} <span style={{ display: 'inline-flex', verticalAlign: 'middle' }}><Tag tone={reasonTag.tone}>{reasonTag.text}</Tag></span></p>}
      {(pick.reasons ?? []).map((r, i) => {
        const tag = basisTagOf(r.basis, agentName);
        return (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '16px minmax(0,1fr)', gap: 6, fontSize: fs(13.5), lineHeight: 1.45, color: T.ink }} data-sr-pick-basis={r.basis}>
            <span style={{ fontSize: fs(12), color: T.ink3 }}>{String(i + 1)}</span>
            <span>{r.text} <span style={{ display: 'inline-flex', gap: 6, verticalAlign: 'middle' }}><Tag tone={tag.tone}>{tag.text}</Tag>{r.basis === 'source' && <Count n={r.findingIds?.length ?? 0} />}</span></span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * A thesis Save's refusal (K-12), wherever the builder stands: the server's line, and `not_ready`'s blockers. The ready
 * view draws it beside Save; the work view draws it when the card the refusal brought is no longer ready (review 4B-3).
 */
export function SaveOutcome({ sr, sessionId, rev }) {
  const fs = useTextSize();
  if (sr.save.sessionId !== sessionId || !['failed', 'stale'].includes(sr.save.status) || sr.save.atRev !== rev) return null;
  const blockers = sr.save.status === 'failed' && Array.isArray(sr.save.blockers) ? sr.save.blockers : null;
  return (
    <>
      <Notice role="alert" tone={sr.save.status === 'stale' ? 'gold' : 'copper'} attrs={{ 'data-sr-save': sr.save.status }}>{sr.save.message}</Notice>
      {blockers && blockers.length > 0 && <p style={{ ...S.small, ...WRAP, fontSize: fs(S.small.fontSize) }} data-sr-blockers="">{B.stillToSet(blockers.map((b) => B.parts[b.part] ?? b.part).join(', '))}</p>}
    </>
  );
}
