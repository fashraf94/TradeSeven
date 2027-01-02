// src/components/Flagship/FlagshipGame.jsx
//
// THE FLAGSHIP GAME, one week of it: what the player brings, the draft, then
// the week itself. A stock's own page and the loadout's sheets open over
// whatever is on the screen.
//
// It reads one moment of the week (`facts`) and asks for changes through `act`.
// Both come from a game store: today a week against the computer
// (src/flagship/solo), later the live one. No screen works out a point, a price
// or a lineup itself.
//
// The layout follows the room the app leaves it (parts/useMedia.js useLayout):
// a phone's page, or the wide one with the Huddle always beside it (wide/).

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { APP_BAR, AWAY, C, GAME_CSS, LAYER, ROOM } from './gameStyle';
import DraftPage from './DraftPage';
import LoadoutPage from './LoadoutPage';
import LoadoutSheet from './LoadoutSheet';
import Spoken from './Spoken';
import StockPage from './StockPage';
import WeekFrame from './WeekFrame';
import { roomFor } from './model/freeModel';
import { loadoutFor } from './model/loadoutModel';
import NoticeLine from './parts/NoticeLine';
import { Covered } from './parts/frame';
import { useKeepPlace } from './parts/useDialog';
import { useLayout } from './parts/useMedia';
import { useOnePress } from './parts/useOnePress';
import { useSpoken } from './parts/useSpoken';
import { useGameUi } from './uiState';
import WideDraft from './wide/Draft';
import WideLoadout from './wide/Loadout';
import WideSheet from './wide/Sheet';
import WideWeek from './wide/Week';

const FILL = { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' };

/**
 * @param {Object} o
 * @param {boolean} [o.bar] the app's bar stands at the bottom, as on a phone
 * @param {{ options: Array, value: string, onPick: Function }|null} [o.weeks] the weeks there are to play, when there is a choice: the page before the draft offers them
 * @param {React.ReactNode} [o.more] what a stock's page shows after its plan: the app's own research sections
 */
export default function FlagshipGame({ game, calm = false, bar = true, weeks = null, more = null }) {
  const box = useRef(null), layout = useLayout(box), wide = layout === 'docked' || layout === 'roomy', roomy = layout === 'roomy';
  const facts = useSyncExternalStore(game.subscribe, game.snapshot), { act } = game, { stage, phase } = facts, { late } = facts.state.draft;
  useKeepPlace(box);
  useOnePress();
  const [ui, go] = useGameUi(game), openSheet = (what, when = 'now') => go.edit(what, loadoutFor(facts, when), when), { edit } = ui, said = useSpoken(facts, ui, wide);

  // the week has moved on, so what was tapped before that counts no more
  useEffect(() => { go.moveOn(); }, [facts.day, phase, go]);

  // the clock ran out while the player was reading: show what the team took for them
  useEffect(() => { if (late) go.clearBoard(); }, [late, go]);

  const draft = (symbol) => { act.draft(symbol); go.clearBoard(); };
  /** Everything a stock's own page can do. */
  const onPage = {
    view: go.pageTab, see: go.see, open: go.open, close: go.closePage, style: act.setStyle, study: act.study, keepNote: act.keepNote, carry: act.carry,
    act: (id, { symbol }) => ({
      shadow: () => act.answer('shadow'), coach: () => act.answer('coach'), write: () => act.writePlan(symbol), watch: () => act.watch(symbol), sign: () => act.sign(symbol, roomFor(facts, ui, symbol).drop, facts.styleFor(symbol)), draft: () => draft(symbol),
      // to the lineup, with this stock already picked up
      move: () => go.go('lineup', { tomorrowOf: facts.started ? facts.day : null, tapped: { symbol, side: 'mine', phase, how: 'lift' } }),
    }[id])(),
  };
  const onDraft = { draft, open: go.openRow, see: go.see, write: (symbol) => { act.writePlan(symbol); go.see(symbol); }, finish: () => { act.leaveDraftToTeam(); go.clearBoard(); }, done: () => { go.restart(); act.toWeek(); } };
  const onSheet = { tune: go.tune, habit: go.habit, close: go.closeEdit, done: () => { act.setLoadout(edit.loadout, edit.when); go.closeEdit(); } };

  const phoneScreens = () => (
    <div style={{ ...FILL, width: '100%', maxWidth: ROOM.phone, margin: '0 auto' }}>
      <Covered.Provider value={!!(edit || ui.page)}>
        {stage === 'loadout' && <LoadoutPage facts={facts} weeks={weeks} calm={calm} on={{ edit: openSheet, enter: act.enterDraft }} />}
        {stage === 'draft' && <DraftPage facts={facts} ui={ui} calm={calm} on={onDraft} />}
        {stage === 'week' && <WeekFrame facts={facts} act={act} ui={ui} go={go} calm={calm} onEdit={openSheet} />}
      </Covered.Provider>
      {edit && <LoadoutSheet facts={facts} edit={edit} said={said} calm={calm} on={onSheet} />}
      {ui.page && <StockPage facts={facts} ui={ui} said={said} on={onPage} calm={calm} more={more} />}
    </div>
  );
  const wideScreens = () => (
    <>
      {/* under a loadout sheet the screen stays as it was, out of sight and out of reach */}
      <div style={{ ...FILL, ...(edit && AWAY) }}>
        <Covered.Provider value={!!edit}>
          {stage === 'loadout' && <WideLoadout facts={facts} weeks={weeks} calm={calm} roomy={roomy} on={{ edit: openSheet, enter: act.enterDraft }} />}
          {stage === 'draft' && <WideDraft facts={facts} ui={ui} calm={calm} roomy={roomy} on={{ ...onDraft, back: go.clearBoard }} onPage={onPage} more={more} />}
          {stage === 'week' && <WideWeek facts={facts} act={act} ui={ui} go={go} calm={calm} roomy={roomy} onEdit={openSheet} onPage={onPage} more={more} />}
        </Covered.Provider>
      </div>
      {edit && <WideSheet facts={facts} edit={edit} calm={calm} roomy={roomy} on={onSheet} />}
    </>
  );

  return (
    <div ref={box} tabIndex={-1} data-flagship data-layout={layout || undefined} data-calm={calm || undefined} style={{ position: 'relative', zIndex: bar ? LAYER.game : undefined, height: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: bar ? APP_BAR : 0, background: C.ground, overflow: 'hidden' }}>
      <style>{GAME_CSS}</style>
      <NoticeLine />
      {stage === 'week' && (wide || !(edit || ui.page)) && <Spoken text={said} />}{/* a page over everything says it itself */}
      {layout && <div style={{ ...FILL, position: 'relative' }}>{wide ? wideScreens() : phoneScreens()}</div>}
    </div>
  );
}
