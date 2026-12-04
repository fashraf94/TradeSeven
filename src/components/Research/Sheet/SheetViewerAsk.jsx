// src/components/Research/Sheet/SheetViewerAsk.jsx
//
// OB-4 — the one ask, at the app root (src/main.jsx, inside UserProvider): when
// the signed-in uid it sees changes (sign-in, an account switch, sign-out) it
// hands it to startSheetViewerVerdict (sheetViewer.js), which asks only while
// RESEARCH_MODAL_SHEET_MODE or CHART_LEVELS_MODE reads 'allowlist' (VW-2) and
// only once per uid per page life.
// It renders nothing.

import { useEffect } from 'react';
import { useUser } from '../../../contexts/UserContext';
import { startSheetViewerVerdict } from './sheetViewer.js';

export default function SheetViewerAsk() {
  // Must sit under UserProvider (src/main.jsx): useUser throws outside it.
  const { user } = useUser();
  const uid = typeof user?.uid === 'string' && user.uid.length > 0 ? user.uid : null;
  useEffect(() => {
    startSheetViewerVerdict(uid).catch(() => {});
  }, [uid]);
  return null;
}
