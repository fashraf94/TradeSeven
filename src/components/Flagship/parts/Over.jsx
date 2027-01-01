// src/components/Flagship/parts/Over.jsx
//
// A page over everything else, the app's own bar included: a stock's page, the
// loadout's two sheets and the draft on a phone. It takes the keyboard while it
// is open (./useDialog.js).

import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { C, LAYER, ROOM } from '../gameStyle';
import NoticeLine from './NoticeLine';
import { useDialog } from './useDialog';

/** @param {(() => void)|null} [o.onClose] what Escape does; none = the page stays until the player is done with it */
export default function Over({ label, onClose = null, calm = false, background = C.panel, children }) {
  const box = useRef(null);
  useDialog(box, onClose);
  return createPortal(
    <div ref={box} data-flagship data-calm={calm || undefined} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} style={{ position: 'fixed', inset: 0, zIndex: LAYER.over, background: C.ground, animation: 'fg-fade .24s ease-out both' }}>
      {/* in a window wider than a phone the page stands in the middle, and what is beside it covers the game all the same */}
      <div style={{ height: '100%', maxWidth: ROOM.phone, margin: '0 auto', display: 'flex', flexDirection: 'column', paddingTop: 'env(safe-area-inset-top, 0px)', background, animation: 'fg-rise .24s ease-out both' }}>
        <NoticeLine />
        {children}
      </div>
    </div>,
    document.body,
  );
}
