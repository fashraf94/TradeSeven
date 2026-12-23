// src/components/CommandCenter/NoticeSheet.jsx
//
// The Plans tab, session 1 — THE NOTE A PILOT PLAYER READS FIRST, in a hub sheet. Every word of it is the server's (the read's `notice`:
// its title, its paragraphs and its button; api/_utils/invitedPlayers/notice.js), and it is drawn only when the server says it is ready.
// It never opens by itself: the card on the Plans tab opens it (sections/PlansTab.jsx), and closing it accepts nothing.
// The button sends the version shown and starts nothing. The sheet closes when the read says the note was accepted: the shell's own line
// (hub/plansTabs.js plansSheetLapsed), so it is never closed on a guess. While the answer is out the button stays where the focus is.

import React, { useState } from 'react';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { C } from './hub/hubStyle';
import HubSheet from './HubSheet';
import { HubButton } from './HubParts';

export default function NoticeSheet({ plans, phone = false, onClose, opener, fallbackFocus, reducedMotion }) {
  const notice = plans.read?.view?.notice ?? null;
  const { busy, error } = plans.accepting;
  // A refusal from the last time the sheet was open is not this one's.
  const [before] = useState(error);
  if (notice?.ready !== true) return null;
  return (
    <HubSheet title={notice.title} phone={phone} onClose={onClose} opener={opener} fallbackFocus={fallbackFocus} reducedMotion={reducedMotion}>
      <div data-hub-plans-notice={notice.version} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* The server's paragraphs, in order: their index is a stable key. */}
        {notice.paragraphs.map((words, i) => (
          <p key={i} style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{words}</p>
        ))}
        {/* Always in the page, so a screen reader hears the line when it arrives. */}
        <div role="status" data-hub-plans-notice-error="" style={{ fontSize: 13, lineHeight: 1.45, color: C.ink2 }}>
          {error && error !== before ? error.message ?? (error.network ? PLANS.notice.dropped : PLANS.failed) : null}
        </div>
        <HubButton kind="primary" full onPress={() => plans.accept(notice.version)} aria-busy={busy} data-hub-plans-notice-accept="" style={{ opacity: busy ? 0.6 : 1 }}>{notice.button}</HubButton>
      </div>
    </HubSheet>
  );
}
