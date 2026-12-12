// api/_utils/sharedResearch/gate.form.test.js
//
// The research form, slice A (beta task 1.2) — THE FORM'S SWITCH, read at call time. sharedResearchFormMode() answers
// 'allowlist' only for the literal 'allowlist'; any other value, a missing export and a read that throws answer 'off' —
// so a test file that mocks the flags module without the new name (every route test written before this task) reads
// the switch off. sharedResearchFormOnFor(uid) also needs the cockpit's server-side allowlist.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ value: 'off', throws: false, present: true, allowlisted: true }));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'on',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() {
    if (state.throws) throw new Error('boom');
    if (!state.present) throw new Error('[vitest] No "SHARED_RESEARCH_FORM_MODE" export is defined on the mock');
    return state.value;
  },
}));
vi.mock('../callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.allowlisted && uid === 'u1' }));

const { sharedResearchFormMode, sharedResearchFormOnFor } = await import('./gate.js');

beforeEach(() => Object.assign(state, { value: 'off', throws: false, present: true, allowlisted: true }));

describe('sharedResearchFormMode()', () => {
  it.each([['allowlist', 'allowlist'], ['off', 'off'], ['on', 'off'], ['ALLOWLIST', 'off'], ['', 'off'], [null, 'off'], [undefined, 'off'], [true, 'off']])('%j → %s', (value, want) => {
    state.value = value;
    expect(sharedResearchFormMode()).toBe(want);
  });
  it('a read that throws, or a mock without the export, answers off — never throws', () => {
    state.throws = true;
    expect(sharedResearchFormMode()).toBe('off');
    state.throws = false;
    state.present = false;
    expect(sharedResearchFormMode()).toBe('off');
  });
  it('is read at call time, not at module scope', () => {
    expect(sharedResearchFormMode()).toBe('off');
    state.value = 'allowlist';
    expect(sharedResearchFormMode()).toBe('allowlist');
  });
});

describe('sharedResearchFormOnFor(uid)', () => {
  it('off: nobody', () => {
    expect(sharedResearchFormOnFor('u1')).toBe(false);
  });
  it('allowlist: only a uid the cockpit allowlist admits', () => {
    state.value = 'allowlist';
    expect(sharedResearchFormOnFor('u1')).toBe(true);
    expect(sharedResearchFormOnFor('u2')).toBe(false);
    state.allowlisted = false;
    expect(sharedResearchFormOnFor('u1')).toBe(false);
  });
  it.each([[''], [null], [undefined], [42]])('no uid (%j): false', (uid) => {
    state.value = 'allowlist';
    expect(sharedResearchFormOnFor(uid)).toBe(false);
  });
});
