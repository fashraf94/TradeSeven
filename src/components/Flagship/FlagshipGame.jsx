// src/components/Flagship/FlagshipGame.jsx
//
// THE FLAGSHIP GAME, one week of it: what the player brings, the draft, then
// the week itself. A stock's own page and the loadout's sheets open over
// whatever is on the screen.
//
// It reads one moment of the week (`facts`) and asks for changes through `act`.
// Both come from a game store: today the sample week (src/flagship/sample),
// later the live one. No screen works out a point, a price or a lineup itself.

import React, { useEffect, useSyncExternalStore } from 'react';
import { APP_BAR, C, GAME_CSS } from './gameStyle';
import DraftPage from './DraftPage';
import LoadoutPage from './LoadoutPage';
import LoadoutSheet from './LoadoutSheet';
import StockPage from './StockPage';
import WeekFrame from './WeekFrame';
import { roomFor } from './model/freeModel';
import { loadoutFor } from './model/loadoutModel';
import { useGameUi } from './uiState';

/** @param {React.ReactNode} [o.more] what a stock's page shows after its plan: the app's own research sections */
export default function FlagshipGame({ game, calm = false, more = null }) {
  const facts = useSyncExternalStore(game.subscribe, game.snapshot), { act } = game, { stage, phase } = facts, { late } = facts.state.draft;
  const [ui, go] = useGameUi(), openSheet = (what, when = 'now') => go.edit(what, loadoutFor(facts, when), when), { edit } = ui;

  // the clock ran out while the player was reading: show what the team took for them
  useEffect(() => { if (late) go.drafted(); }, [late, go]);

  const draft = (symbol) => { act.draft(symbol); go.drafted(); };
  /** Everything a stock's own page can do. */
  const onPage = {
    view: go.pageTab, see: go.see, open: go.open, close: go.closePage, style: act.setStyle, study: act.study, keepNote: act.keepNote, carry: act.carry,
    act: (id, { symbol }) => ({
      shadow: () => act.answer('shadow'), coach: () => act.answer('coach'), write: () => act.writePlan(symbol), watch: () => act.watch(symbol), sign: () => act.sign(symbol, roomFor(facts, ui).drop, facts.styleFor(symbol)), draft: () => draft(symbol),
      // to the lineup, with this stock already picked up
      move: () => go.go('lineup', { tomorrowOf: facts.started ? facts.day : null, tapped: { symbol, side: 'mine', phase, how: 'lift' } }),
    }[id])(),
  };
  const onDraft = { draft, open: go.openRow, see: go.see, write: (symbol) => { act.writePlan(symbol); go.see(symbol); }, finish: () => { act.leaveDraftToTeam(); go.drafted(); }, done: () => { go.restart(); act.toWeek(); } };
  const onSheet = { tune: go.tune, habit: go.habit, close: go.closeEdit, done: () => { act.setLoadout(edit.loadout, edit.when); go.closeEdit(); } };

  return (
    <div data-flagship data-calm={calm || undefined} style={{ position: 'relative', height: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: APP_BAR, background: C.ground, overflow: 'hidden' }}>
      <style>{GAME_CSS}</style>
      {stage === 'loadout' && <LoadoutPage facts={facts} calm={calm} on={{ edit: openSheet, enter: act.enterDraft }} />}
      {stage === 'draft' && <DraftPage facts={facts} ui={ui} calm={calm} on={onDraft} />}
      {stage === 'week' && <WeekFrame facts={facts} act={act} ui={ui} go={go} calm={calm} onEdit={openSheet} />}
      {edit && <LoadoutSheet facts={facts} edit={edit} calm={calm} on={onSheet} />}
      {ui.page && <StockPage facts={facts} ui={ui} on={onPage} calm={calm} more={more} />}
    </div>
  );
}
