// src/components/CommandCenter/hub/pilotBand.test.js
//
// The band's model for a pilot player: the equipped archetype, the server's count, and nothing a book would have said.

import { describe, expect, it } from 'vitest';
import { BAND_SHAPES } from './bandModel';
import { pilotArchetypeOf, pilotBandOf, pilotGridStyle, pilotRegionLabel, pilotStatusOf } from './pilotBand';

const read = (name) => ({ status: 'ready', agent: { id: 'a', name } });
const view = (following) => ({ counts: { following } });

describe('the pilot player\'s band', () => {
  it('the archetype is the one they equipped, by the identity tables\' name; none, or one they do not name, is no half', () => {
    expect(pilotArchetypeOf({ archetype: 'diversifier' })).toEqual({ codeId: 'diversifier', name: 'Diversifier' });
    for (const agent of [null, undefined, {}, { archetype: null }, { archetype: '' }, { archetype: 'made_up' }, { archetype: 'toString' }]) expect(pilotArchetypeOf(agent)).toBeNull();
  });

  it('the agent\'s status is the server\'s count, above zero only', () => {
    expect([1, 2, 0, null, undefined, 1.5, '2'].map((n) => pilotStatusOf(view(n)))).toEqual(['Following 1 plan', 'Following 2 plans', null, null, null, null, null]);
    expect(pilotStatusOf(null)).toBeNull();
  });

  it('the band whole, and its region\'s name with and without an archetype', () => {
    const both = pilotBandOf(read('Atlas'), { agent: { archetype: 'degen' } }, { read: { view: view(2) } });
    expect(both.agent).toEqual({ name: 'Atlas', role: 'your research partner', status: 'Following 2 plans' });
    expect(pilotRegionLabel(both)).toBe(`Atlas and ${both.archetype.name}`);
    const one = pilotBandOf(read('Atlas'), { agent: {} }, { read: { view: view(0) } });
    expect(one).toEqual({ agent: { name: 'Atlas', role: 'your research partner', status: null }, archetype: null });
    expect(pilotRegionLabel(one)).toBe('Atlas');
    expect(pilotBandOf().agent.name).toBe('Your agent');
  });

  it('the grid is today\'s with an archetype, and loses its column with none', () => {
    const style = { display: 'grid', gridTemplateColumns: 'x', gridTemplateAreas: 'y', columnGap: 10 };
    const [both, one] = [{ archetype: {} }, { archetype: null }];
    for (const shape of Object.values(BAND_SHAPES)) expect(pilotGridStyle(style, shape, 1216, both)).toBe(style);
    expect(pilotGridStyle(style, BAND_SHAPES.P390, null, one)).toEqual({ ...style, gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateAreas: '"atext" "afig" "astat" "bar"' });
    expect(pilotGridStyle(style, BAND_SHAPES.DESK, 1216, one).gridTemplateAreas).toBe('"afig atext bar"');
  });
});
