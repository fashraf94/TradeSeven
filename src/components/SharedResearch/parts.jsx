// src/components/SharedResearch/parts.jsx
//
// Shared Research — the sheet's small parts (spec §7.1 parts): tags, notices,
// the running line, disclosures, fields, buttons, a finding, a company card and
// a lead. Every word is SR_COPY's or the server's; every colour a token.
// Accessibility (K-10): role="status" on running lines, role="alert" on
// failures, aria-expanded on disclosures, 44 px targets.

import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { SR_COPY as COPY } from './sharedResearchCopy';
import { T, S, wash, buttonStyle, linkStyle } from './sharedResearchStyle';
import { labelOf, toneOf, dateLineOf, sourceLabelOf, safeUrlOf, formatDay, withoutRole } from './sharedResearchView';
import { ELIGIBILITY_LABELS } from '../../constants/sharedResearch';
// B7b: inside the five questions' frame body text draws at 15 px or more; elsewhere each size as written
import { useInFrame, useTextSize } from './frameContext';

/** Small text on a tone's own wash: purple is too dark for 4.5:1 at these sizes, so its words are drawn in ink (review c4). */
const textOn = (tone) => (tone === 'purple' ? T.ink2 : T[tone] ?? T.ink3);

export function Eyebrow({ children, tone = null, as = 'div' }) {
  return React.createElement(as, { style: { ...S.eyebrow, color: tone ? textOn(tone) : T.ink3 } }, children);
}

export function Tag({ tone = 'ink3', children, dim = false }) {
  const color = tone === 'purple' ? T.ink : textOn(tone);
  const fs = useTextSize();
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 999, fontSize: fs(11.5), fontWeight: 700, lineHeight: 1.5, color, background: dim ? 'transparent' : wash(tone === 'ink3' ? 'ink-2' : tone, 0.1), border: `1px solid ${dim ? T.hair : wash(tone === 'ink3' ? 'ink-2' : tone, 0.35)}`, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
      {children}
    </span>
  );
}

/** The label a finding wears, from (kind, status, statusReason) only. */
export function StatusTag({ finding }) {
  return <Tag tone={toneOf(finding)}>{labelOf(finding)}</Tag>;
}

export function Notice({ tone = 'copper', role = undefined, children, attrs = {} }) {
  const fs = useTextSize();
  return (
    <div role={role} {...attrs} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 12, background: wash(tone, 0.08), border: `1px solid ${wash(tone, 0.35)}`, minWidth: 0 }}>
      <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: T[tone], flexShrink: 0, marginTop: 7 }} />
      <div style={{ ...S.body, fontSize: fs(13.5), flex: 1 }}>{children}</div>
    </div>
  );
}

/** A request in flight — and only then (K-8). A still dot: no motion to reduce. */
export function Running({ children, attrs = {} }) {
  const fs = useTextSize();
  return (
    <div role="status" aria-live="polite" {...attrs} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '10px 14px', borderRadius: 14, background: wash('teal', 0.08), border: `1px solid ${wash('teal', 0.4)}` }}>
      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: T.teal, flexShrink: 0 }} />
      <span style={{ ...S.body, fontWeight: 600, fontSize: fs(S.body.fontSize) }}>{children}</span>
    </div>
  );
}

export function Button({ kind = 'secondary', full = false, disabled = false, onClick, children, label, attrs = {} }) {
  return (
    <button type="button" onClick={disabled ? undefined : onClick} disabled={disabled} aria-label={label} {...attrs} style={buttonStyle(kind, { full, disabled })}>
      {children}
    </button>
  );
}

export function LinkButton({ onClick, children, expanded, controls, disabled = false, tone = null, label, attrs = {} }) {
  return (
    <button type="button" onClick={disabled ? undefined : onClick} disabled={disabled} aria-expanded={expanded} aria-controls={controls} aria-label={label} {...attrs} style={{ ...linkStyle, ...(tone ? { color: T[tone] } : {}), ...(disabled ? { opacity: 0.5, cursor: 'not-allowed' } : {}) }}>
      {children}
    </button>
  );
}

export function Disclosure({ label, count = null, children, attrs = {} }) {
  const fs = useTextSize();
  const [open, setOpen] = useState(false);
  const id = `sr-disclosure${useId()}`;
  return (
    <section {...attrs} style={{ borderRadius: 14, border: `1px solid ${T.hair}`, background: T.surface, overflow: 'hidden' }}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} style={{ appearance: 'none', font: 'inherit', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 48, padding: '8px 14px', textAlign: 'left', color: T.ink }}>
        <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
        {count !== null && <span style={{ fontSize: fs(12), color: T.ink3 }}>{count}</span>}
        <span aria-hidden="true" style={{ color: T.ink3 }}>{open ? '▾' : '▸'}</span>
      </button>
      {open && <div id={id} style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>}
    </section>
  );
}

/** A labelled field; its help is tied to the input (aria-describedby, review c10) when the input is the one child. */
export function Field({ id, label, help = null, children }) {
  const helpId = help ? `${id}-help` : null;
  const input = helpId && React.isValidElement(children) && !children.props['aria-describedby'] ? React.cloneElement(children, { 'aria-describedby': helpId }) : children;
  return (
    <div style={{ minWidth: 0 }}>
      <label htmlFor={id} style={S.label}>{label}</label>
      {input}
      {help && <p id={helpId} style={{ ...S.small, marginTop: 6 }}>{help}</p>}
    </div>
  );
}

/**
 * The proposed question's box. It grows to show the whole question: two fixed rows cut a beat's question off
 * mid-line on a 320 px phone (the B2 renders). The input is border-box, so its height is the content's scrollHeight
 * plus its two 1 px borders. jsdom measures 0, and the rows stand there. Other props (Field's aria-describedby)
 * pass through.
 */
export function QuestionBox({ value, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} value={value} rows={2} maxLength={500} {...rest} style={{ ...S.input, minHeight: 70, fontWeight: 600, resize: 'vertical' }} />;
}

/** A finding's date line (K-6 g): its own date (and "published"), or "Undated · read {date}" — never the read as the fact's date. */
export function DateLine({ finding }) {
  const d = dateLineOf(finding);
  if (!d) return null;
  if (d.kind === 'undated') return <span data-sr-date="undated">{COPY.undated(d.text)}</span>;
  if (d.kind === 'published') return <span data-sr-date="published">{COPY.published(d.published)}</span>;
  return <span data-sr-date="dated">{d.published ? `${d.text} · ${COPY.published(d.published)}` : d.text}</span>;
}

/** One finding: its label, its fact, its source and dates, its reason when unresolved. */
export function Finding({ finding, superseded = false }) {
  const url = safeUrlOf(finding);
  const source = sourceLabelOf(finding);
  const words = finding.kind === 'observation';
  const fs = useTextSize();
  // B7b: inside the five questions' frame the source link is a 44 px target; elsewhere as today
  const link = useInFrame() ? { color: T.teal, display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44 } : { color: T.teal };
  return (
    <div data-sr-finding={finding.findingId} style={{ padding: '10px 12px', borderRadius: 12, background: T.bg, border: `1px solid ${superseded ? T.hair : wash(toneOf(finding), 0.3)}`, borderStyle: superseded ? 'dashed' : 'solid', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <div style={S.row}>
        <StatusTag finding={finding} />
        {superseded && <Tag dim>{COPY.superseded}</Tag>}
      </div>
      <p style={{ ...S.body, fontSize: fs(13.5), color: superseded ? T.ink2 : T.ink }}>{finding.fact}</p>
      <div style={{ ...S.small, display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: fs(S.small.fontSize) }}>
        {words && formatDay(finding.at) ? <span>{COPY.youWhen(formatDay(finding.at))}</span> : null}
        {!words && source && <span>{source}</span>}
        {!words && <DateLine finding={finding} />}
        {url && <a href={url} target="_blank" rel="noreferrer noopener" style={link}>{COPY.openSource}</a>}
      </div>
    </div>
  );
}

/** A supported company (spec §4.4): the server's card, its evidence, its open question, its eligibility, its two actions. */
export function CompanyCard({ company, findings, canExamine, onExamine, onAdopt, disabled = false, adoptDisabled = disabled }) {
  const [open, setOpen] = useState(false);
  const id = `sr-company${useId()}`;
  const evidence = company.evidence.map((fid) => findings.get(fid)).filter(Boolean);
  return (
    <div data-sr-company={company.symbol} style={{ ...S.card, border: `1px solid ${wash('teal', 0.3)}` }}>
      <div style={S.row}>
        <span style={{ fontSize: 16, fontWeight: 700, color: T.ink, overflowWrap: 'anywhere' }}>{company.name}</span>
        <Tag tone="teal" dim>{company.role}</Tag>
        <span style={{ fontSize: 12.5, color: T.ink3 }}>{company.symbol}</span>
      </div>
      <p style={S.body}>{company.relationship}</p>
      {company.openQuestion && (
        <p style={{ ...S.meta }}><span style={{ color: T.ink3 }}>{COPY.stillOpen}</span>{withoutRole(company.openQuestion.fact)}</p>
      )}
      <div style={S.row}>
        <span style={S.small}>{ELIGIBILITY_LABELS[company.eligibility] ?? ELIGIBILITY_LABELS.unresolved}</span>
        <LinkButton expanded={open} controls={id} onClick={() => setOpen((v) => !v)}>{open ? COPY.hideEvidence : COPY.evidenceN(evidence.length)}</LinkButton>
      </div>
      {open && <div id={id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{evidence.map((f) => <Finding key={f.findingId} finding={f} />)}</div>}
      <div style={S.actions}>
        {canExamine && <Button kind="primary" disabled={disabled} onClick={onExamine} label={COPY.examineLabel(company.name)} attrs={{ 'data-sr-examine': company.symbol }}>{COPY.examine}</Button>}
        {onAdopt && <Button kind="secondary" disabled={adoptDisabled} onClick={onAdopt} label={COPY.toIdeaLabel(company.name)} attrs={{ 'data-sr-adopt-from': company.symbol }}>{COPY.toIdea}</Button>}
      </div>
    </div>
  );
}

/**
 * A lead (spec §4.4): named, never an adoption choice. The lead's own label is the server's: a company it could not
 * identify (`unresolved: 'identity_unresolved'`) is Unresolved with that reason; otherwise the status of its best
 * finding. That finding keeps its own label below it — a sourced fact ABOUT a lead (that it is privately held) is
 * Source-backed, while the lead stays unresolved.
 */
export function Lead({ lead, findings }) {
  const best = lead.findingIds.map((fid) => findings.get(fid)).filter(Boolean).find((f) => f.status === lead.status) ?? null;
  return (
    <div data-sr-lead={lead.name} style={{ ...S.card, border: `1px dashed ${T.hair}` }}>
      <div style={S.row}>
        <span style={{ fontSize: 14.5, fontWeight: 600, color: T.ink, overflowWrap: 'anywhere' }}>{lead.name}</span>
        <Tag dim>{COPY.lead}</Tag>
        {lead.symbol ? <span style={{ fontSize: 12.5, color: T.ink3 }}>{lead.symbol}</span> : <span style={S.small}>{ELIGIBILITY_LABELS.unresolved}</span>}
      </div>
      {best && <Finding finding={best} />}
      <p style={S.small}>{COPY.leadNote}</p>
    </div>
  );
}

// ── the stored rows (Build 3b PR A, RU-21; a research company's row, section 6) ──────────────────────────────────

/**
 * A game stock's row as one line (RU-21): name and symbol, the sector, "Ranked {n} of {total} in {sector}" exactly as
 * the server's row carries it (BUILD_RULES §9: no rounding, no re-derivation), and the date it was computed. A row with
 * no rank leaves the rank line out.
 */
const storedRowLineOf = (row) => [
  row.name !== row.symbol ? `${row.name} · ${row.symbol}` : row.symbol,
  row.peer?.sector ?? null,
  row.ranking ? COPY.storedRank(row.ranking.rank, row.ranking.of, row.ranking.sector) : null,
  row.peer?.asOf && formatDay(row.peer.asOf) ? COPY.asOf(formatDay(row.peer.asOf)) : null,
].filter(Boolean).join(' · ');

/**
 * A research company's row (section 6; RU-15, RU-19): name and symbol, its sector, "Research only · no rank", the date its
 * numbers were fetched, then each kept measure that is not null; the currency line once when a measure is held back; or
 * why no numbers show.
 */
function ResearchRow({ row }) {
  const R = COPY.research;
  const metrics = row.numbers === 'shown' && row.peer?.metrics ? row.peer.metrics : null;
  const held = Array.isArray(row.heldBack) ? row.heldBack : [];
  const shown = metrics ? R.measures.filter(([key]) => typeof metrics[key] === 'number' && Number.isFinite(metrics[key])) : [];
  const day = row.peer?.asOf ? formatDay(row.peer.asOf) : null;
  const showHeld = metrics !== null && held.length !== 0 && typeof row.reportsIn === 'string';
  const showStale = metrics !== null && row.stale === true;
  return (
    <div data-sr-research-row={row.symbol} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <p style={S.meta}>{[row.name !== row.symbol ? `${row.name} · ${row.symbol}` : row.symbol, row.peer?.sector ?? null, R.noRank, day ? COPY.asOf(day) : null].filter(Boolean).join(' · ')}</p>
      {shown.map(([key, label, kind]) => <p key={key} style={S.small} data-sr-measure={key}>{R.measure(label, R.value(kind, metrics[key]))}</p>)}
      {showHeld && <p style={S.small} data-sr-held-back="">{R.heldBack(row.reportsIn)}</p>}
      {showStale && <p style={S.small}>{R.stale}</p>}
      {row.numbers === 'not_fetched' && <p style={S.small} data-sr-not-fetched="">{R.notFetched}</p>}
      {row.numbers === 'not_available' && <p style={S.small} data-sr-not-available="">{R.notAvailable}</p>}
    </div>
  );
}

/** One stored row: a research company's (research: true), else a game stock's single line. */
export function StoredRow({ row }) {
  if (row?.research === true) return <ResearchRow row={row} />;
  return <p style={S.meta}>{storedRowLineOf(row)}</p>;
}
