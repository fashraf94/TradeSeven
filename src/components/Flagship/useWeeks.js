// src/components/Flagship/useWeeks.js
//
// WHICH WEEK IS PLAYED while there is no live one: the made-up sample, or a
// real week that is over. The sample calls nobody. A real week's prices are
// asked for once the player chooses one (src/flagship/real/prices.js). When
// they do not all come, the sample is back with the same loadout, and the line
// on top of every page says so.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { prices } from '../../flagship/real/prices.js';
import { createRealGame } from '../../flagship/real/realGame.js';
import { weeksToPlay } from '../../flagship/real/weeks.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import { useAwake } from './parts/useAwake';
import { useMedia } from './parts/useMedia';
import { weekName } from './words';

const SAMPLE = 'sample';
/** A phone or a tablet. */
const HANDHELD = '(pointer: coarse)';

/** What stands on top of every page. `lost` is the real week that could not be played. */
function lineOf({ id, lost }, { done, of, bars, stoppedAt }) {
  if (lost) return `${stoppedAt ? `Real prices stopped at ${stoppedAt}` : `Prices are missing for ${lost}`}. This is the sample week.`;
  if (id === SAMPLE) return 'Sample week. Prices and results are made up.';
  return bars ? "Real prices. The agents' notes are samples." : `Real prices are coming in: ${done} of ${of}.`;
}
/** What a screen reader says by itself about them: not every price, only what changes for the player. */
const saidOf = ({ id, lost }, { days, bars }, line) => (lost ? line : id === SAMPLE ? '' : bars ? 'All the prices are in.' : days ? 'The draft is open.' : 'Real prices are coming in.');

/**
 * @param {{ startAt?: string, calm?: boolean }} o
 * @returns {{ game: Object, line: string, said: string, weeks: Object|null }} `weeks` is the choice the first page offers: { options, value, onPick }
 */
export function useWeeks({ startAt, calm = false }) {
  const [past, setPast] = useState(() => weeksToPlay(Date.now()).map((week) => ({ id: week[0].date, label: weekName(week), line: 'Real prices', week })));
  const [on, setOn] = useState(() => ({ id: SAMPLE, game: createSampleGame({ startAt, calm }) })), now = useSyncExternalStore(prices.subscribe, prices.snapshot), line = lineOf(on, now), handheld = useMedia(HANDHELD);

  const open = (id, { loadout }) => {
    const one = past.find((w) => w.id === id), game = one && createRealGame({ week: one.week, prices, loadout, calm });
    if (one && !game) setPast((list) => list.filter((w) => w !== one));
    setOn(game ? { id, game } : { id: SAMPLE, game: createSampleGame({ loadout, calm }), lost: one?.label });
  };

  useEffect(() => {
    if (on.id === SAMPLE) return undefined;
    const follow = () => { if (!on.game.catchUp()) open(on.id, on.game.snapshot()); }; // it opens the sample: this week cannot be played
    const deaf = prices.subscribe(follow);
    let enough = null;
    // A phone that shows something else cuts off what is on its way to this page, and one price that does not come ends the
    // week. So there they are asked for only while the game is on the screen. A computer goes on behind another tab.
    const ask = () => { if (!handheld || !document.hidden) enough ??= prices.want(); else { enough?.(); enough = null; } };
    ask();
    document.addEventListener('visibilitychange', ask);
    follow();
    return () => { document.removeEventListener('visibilitychange', ask); deaf(); enough?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a week is followed from the moment it is on until another one is
  }, [on, handheld]);

  useAwake(handheld && on.id !== SAMPLE && !now.bars);

  const options = [{ id: SAMPLE, label: 'Sample week', line: 'Made up' }, ...(now.stoppedAt ? [] : past)];
  return { game: on.game, line, said: saidOf(on, now, line), weeks: options.length > 1 ? { options, value: on.id, onPick: (id) => { if (id !== on.id) open(id, on.game.snapshot()); } } : null };
}
