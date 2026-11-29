// api/_utils/sharedResearch/gate.questions.test.js
//
// Shared Research B7a — THE FIVE QUESTIONS' SWITCH, read at call time (Amendment C N-1; K-1).
// sharedResearchQuestionsMode() answers 'on' only for the literal 'on'; any other value, a missing export and a read
// that throws answer 'off' — so a test file that mocks the flags module without the new name (every route test written
// before B7a) reads the switch off.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ value: 'off', throws: false, present: true }));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'on',
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  get SHARED_RESEARCH_QUESTIONS_MODE() {
    if (state.throws) throw new Error('boom');
    if (!state.present) throw new Error('[vitest] No "SHARED_RESEARCH_QUESTIONS_MODE" export is defined on the mock');
    return state.value;
  },
}));

const { sharedResearchQuestionsMode, sharedResearchBuilderMode, sharedResearchMode } = await import('./gate.js');

beforeEach(() => Object.assign(state, { value: 'off', throws: false, present: true }));

describe('sharedResearchQuestionsMode() (N-1)', () => {
  it.each([['on', 'on'], ['off', 'off'], ['ON', 'off'], ['allowlist', 'off'], ['', 'off'], [null, 'off'], [undefined, 'off'], [true, 'off']])('%j → %s', (value, want) => {
    state.value = value;
    expect(sharedResearchQuestionsMode()).toBe(want);
  });
  it('a read that throws, or a mock without the export, answers off — never throws', () => {
    state.throws = true;
    expect(sharedResearchQuestionsMode()).toBe('off');
    state.throws = false;
    state.present = false;
    expect(sharedResearchQuestionsMode()).toBe('off');
  });
  it('is read at call time, not at module scope', () => {
    expect(sharedResearchQuestionsMode()).toBe('off');
    state.value = 'on';
    expect(sharedResearchQuestionsMode()).toBe('on');
  });
  it('moves neither who may use Shared Research nor the shape a new investigation opens as', () => {
    state.value = 'on';
    expect([sharedResearchMode(), sharedResearchBuilderMode()]).toEqual(['on', 'on']);
    state.value = 'off';
    expect([sharedResearchMode(), sharedResearchBuilderMode()]).toEqual(['on', 'on']);
  });
});

describe('a mock that does not define the new name at all (how every pre-B7a route test mocks the module)', () => {
  it('reads off', async () => {
    vi.resetModules();
    vi.doMock('../../../src/config/sharedResearchFlags.js', () => ({ SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_MODE: 'on' }));
    const fresh = await import('./gate.js');
    expect(fresh.sharedResearchQuestionsMode()).toBe('off');
    vi.doUnmock('../../../src/config/sharedResearchFlags.js');
  });
});
