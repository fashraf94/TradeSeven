// src/components/CommandCenter/sections/BookSetups.jsx
//
// The portfolio hub's slice 5 — THE SETUPS TAB, the archetype desk's own panel (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §4 slice 5, §5, PH-7, PH-11; Amendment D PH-45). Drawn only in the book layout (BookLayout.jsx BookPanel's Setups arm), from the view
// alone — the book scope's one read (HubBookScope.jsx), handed in. Top to bottom:
//   1. the heading line: "{the archetype}’s desk: what it holds, what it wrote and what it considered." The name is the band's (the view's
//      `archetype.name`, else the band's fallback; hub/bandModel.js bandArchetypeOf), which is the server's own desk name;
//   2. who runs the short-term slot: "Runs your short-term slot · {the archetype}" (Amendment F PH-68);
//   3. the short-term slot's idea, in the view's words: the desk's own call row for its slot (the view's `desks`, the archetype's desk) — its
//      slot, its names, its call's word, the call itself and who wrote it when, an Exit code did not carry out, the sale — and its day,
//      the slot's group line (the view's `groups`). An open slot reads as the built open-slot sentence, word for word; an entering one as
//      the built sentence for when it buys; a failed check as the built failed-check sentence. Nothing is counted, formatted or invented;
//   4. the desk's note, with its date, and 5. what the desk considered, each draft with its outcome and its reason: the Idea book's own
//      Desks content (DesksTab), whole but for its head (the desk's mark, name and lane) and its calls, which the parts' option turns off
//      (PracticeField/ideaBookPartsOptions.js `deskHeadAndCalls`): this panel draws those itself, in the order above. Not drawn when the
//      desk wrote no note and considered no draft, so no empty region is left.
// It shows no "Change", tests, "Up next", strategy cards or checks (PH-7, PH-11), and nothing in it is a control. No effect, timer,
// listener or observer (commandCenterHub.mount.guard.test.js scans this file).
// The round before the flip (the integration report's Q-1; the Fable cumulative review §G): the panel draws the Idea book's own parts
// where it has them — the call's word is the built CallWord (Exit solid, as the Idea book draws it), the call's caption is
// IDEA_BOOK_COPY.afterClose itself, and "Runs your short-term slot" carries the built DeskMark (none is drawn when the view has no
// archetype desk). The mount guard pins which hub files take each part. The cleanup after the flip (Amendment G PH-81): the mark sits in
// its own wrapper hidden from screen readers, as in the band's sheets, because the desk's name is written beside it; and the archetype's
// desk is found by the one table of desk ids (hub/bookTabs.js BOOK_DESK_IDS).
// Amendment J PH-108: "Runs your short-term slot", the archetype's name and the slot's name are each kept whole (BookBand.jsx KeptPart
// and KeptParts), so no slot word breaks inside itself; the words are unchanged.

import React from 'react';
import { DesksTab } from '../../PracticeField/IdeaBookScreen';
import { IdeaBookPartsOptions } from '../../PracticeField/ideaBookPartsOptions';
import { CallWord, DeskMark } from '../../PracticeField/IdeaBookParts';
import { IDEA_BOOK_COPY } from '../../PracticeField/ideaBookCopy';
import { bandArchetypeOf } from '../hub/bandModel';
import { BOOK_DESK_IDS } from '../hub/bookTabs';
import { PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { C, HAIR, HAIR_2, MONO } from '../hub/hubStyle';
import { KeptPart, KeptParts } from '../BookBand';

/** The view's id for the short-term slot (a key, never shown). The archetype's desk id is the one table's (BOOK_DESK_IDS). */
const SHORT_SLOT = 'short';

/** The parts' option here: the Desks content's head and calls off (this panel draws them), its note and drafts as they are. */
const SETUPS_PARTS = /* @__PURE__ */ Object.freeze({ deskHeadAndCalls: false });

/** The design's card (ccp3-setups.jsx s3Card): the surface, a hairline, 16 px corners. The app ships no global border-box. */
const card = (padding) => ({ borderRadius: 16, background: C.surface, border: `1px solid ${HAIR}`, padding, boxSizing: 'border-box', minWidth: 0 });
/** The book's own sentences (functions, not module-level objects: a table reading the style's values would ship with the switch off). */
const sentence = () => ({ margin: 0, fontSize: 13, lineHeight: 1.45, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' });

/** 3. The short-term slot's idea: the desk's call row for it (`row`), with its day from its group (`group`). */
function ShortIdea({ row, group }) {
  const open = row.state === 'open';
  const c = row.state === 'call' ? row.call : null;
  // The book's own sentence, where one takes the call's place: an open slot, an entering idea (with its full stop, as the Idea book's
  // Desks content draws it; review S5W-4), a failed check.
  const said = open ? row.text : row.state === 'entering' ? `${row.text}.` : c?.failed ? c.text : null;
  return (
    <div data-hub-setups="idea" data-hub-setups-state={row.state} style={{ ...card('11px 12px 12px'), display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 4, minHeight: 22 }}>
        <span data-hub-setups-slot="" style={{ fontSize: 13, fontWeight: 700, color: C.ink, lineHeight: 1.25 }}><KeptParts text={row.slotName} /></span>
        {!open && row.namesText ? <span data-hub-setups-names="" style={{ fontFamily: MONO, fontSize: 12, fontWeight: 600, color: C.ink, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{row.namesText}</span> : null}
        {!open && group?.line ? <span data-hub-setups-day="" style={{ fontFamily: MONO, fontSize: 11.5, color: C.ink2, lineHeight: 1.25 }}>{group.line}</span> : null}
        {c?.kind ? <span data-hub-setups-kind="" style={{ marginLeft: 'auto', display: 'inline-flex' }}><CallWord kind={c.kind} /></span> : null}
      </div>
      {said ? <p data-hub-setups-said="" style={sentence()}>{said}</p> : null}
      {c && !c.failed ? (
        // A figure with its caption, so who wrote the call and when is tied to its words (review S5W-3).
        <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {/* The desk's own words: drawn as written, never as markup (PH-45). */}
          <blockquote data-hub-setups-call="" style={{ margin: 0, padding: '0 0 0 10px', borderLeft: `2px solid ${HAIR_2}`, fontSize: 13.5, lineHeight: 1.5, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{c.text}</blockquote>
          <figcaption data-hub-setups-cap="" style={{ fontFamily: MONO, fontSize: 10.5, color: C.ink3, letterSpacing: '0.03em', lineHeight: 1.4, paddingLeft: 12 }}>{IDEA_BOOK_COPY.afterClose(c.deskName, c.date)}</figcaption>
        </figure>
      ) : null}
      {c?.notCarriedOut ? <p data-hub-setups-not-carried="" style={{ ...sentence(), fontSize: 12.5 }}>{c.notCarriedOut}</p> : null}
      {/* The sale, in the sentence the Idea book's Desks content draws for the same row (review S5G-1). */}
      {row.selling ? <p data-hub-setups-selling="" style={{ ...sentence(), fontSize: 12.5, color: C.ink }}>{`${row.selling.rest[0].toUpperCase()}${row.selling.rest.slice(1)}.`}</p> : null}
    </div>
  );
}

export default function BookSetups({ view, layout }) {
  const name = bandArchetypeOf(view).name ?? BOOK.band.archetypeFallback;
  const desk = view.desks.find((d) => d.desk === BOOK_DESK_IDS.archetype) ?? null;
  const row = desk ? desk.calls.find((c) => c.slot === SHORT_SLOT) ?? null : null;
  const group = view.groups.find((g) => g.slot === SHORT_SLOT) ?? null;
  return (
    <div data-hub-book-setups="" data-hub-setups-layout={layout} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, maxWidth: layout === 'desk' ? 560 : 'none' }}>
      <p data-hub-setups="heading" style={{ margin: 0, padding: '0 4px', fontSize: 13, lineHeight: 1.5, color: C.ink2, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{BOOK.setups.heading(name)}</p>
      <div data-hub-setups="runs" style={{ ...card('10px 12px'), display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, lineHeight: 1.35, color: C.ink2, overflowWrap: 'anywhere' }}>
        {desk ? <span aria-hidden="true" data-hub-setups-desk-mark="" style={{ display: 'flex', flexShrink: 0 }}><DeskMark desk={desk.desk} deskName={desk.deskName} size={24} /></span> : null}
        <span style={{ minWidth: 0 }}>
          <KeptPart text={BOOK.setups.runsLabel} />
          <span>{BOOK.setups.runsSep}</span>
          <span style={{ fontWeight: 700, color: C.ink }}><KeptPart text={name} /></span>
        </span>
      </div>
      {row ? <ShortIdea row={row} group={group} /> : null}
      {desk && (desk.note || desk.passed) ? (
        <div data-hub-setups="desk" style={{ minWidth: 0 }}>
          <IdeaBookPartsOptions.Provider value={SETUPS_PARTS}>
            <DesksTab view={{ ...view, desks: [desk] }} focus={BOOK_DESK_IDS.archetype} />
          </IdeaBookPartsOptions.Provider>
        </div>
      ) : null}
    </div>
  );
}
