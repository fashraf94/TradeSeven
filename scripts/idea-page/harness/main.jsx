// scripts/idea-page/harness/main.jsx
//
// THE IDEA'S PAGE, slice I2 — the harness's entry (the build prompt's section 2): the real IdeaPage for one of the twelve
// sample views, chosen by `?sample=NN` (01 when none is asked), on the book's background, with the app's own stylesheets
// and so its fonts and tokens. The samples are read at build time from the folder's fixtures, and nothing else is read:
// no request, no store, no credential.
//
// THE FRAME. The page draws no outer margin of its own; its mount gives it the hub's sides. The harness stands in for
// them: 14 px on a phone and 24 px from 900 px, the design's desktop frame (docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html,
// F9Run). The build report's section 7 records both.
//
// This is the one file outside src/components/IdeaPage/ that imports the page; the page's own test allows it by its path
// (IdeaPage.jsdom.test.jsx, row 9), and no app build reads this folder.
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';
import '../../../src/theme/tokens.css';
import '../../../src/styles/holographic.css';
import IdeaPage from '../../../src/components/IdeaPage/IdeaPage.jsx';
import { IB } from '../../../src/components/PracticeField/ideaBookStyle';

const FILES = import.meta.glob('../../../src/components/IdeaPage/__fixtures__/ideaView.*.json', { eager: true, import: 'default' });
const SAMPLES = Object.fromEntries(Object.entries(FILES).map(([file, view]) => [file.match(/ideaView\.(\d{2})\./)[1], view]));
const asked = String(new URLSearchParams(window.location.search).get('sample') || '1').padStart(2, '0');
const view = SAMPLES[asked];

const FRAME = `
html, body { background: ${IB.bg}; }
.harness-frame { box-sizing: border-box; width: 100%; padding: 14px 14px 32px; }
@media (min-width: 900px) { .harness-frame { padding: 24px 24px 40px; } }
`;

createRoot(document.getElementById('root')).render(
  <>
    <style>{FRAME}</style>
    <main className="harness-frame" data-harness-sample={asked}>
      {view ? <IdeaPage view={view} /> : <p style={{ color: IB.ink }}>{`There is no sample ${asked}.`}</p>}
    </main>
  </>,
);
