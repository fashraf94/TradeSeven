// src/config/onboardingGuideFlags.test.js — the guide's switch is off, and its module holds nothing else.
import { describe, expect, it } from 'vitest';
import * as flags from './onboardingGuideFlags';

describe('the onboarding guide\'s switch', () => {
  it('ships off (the last switch of its runway to go on: the module\'s header names the others)', () => {
    expect(flags.ONBOARDING_GUIDE_ENABLED).toBe(false);
  });

  it('is the module\'s one export', () => {
    expect(Object.keys(flags)).toEqual(['ONBOARDING_GUIDE_ENABLED']);
  });
});
