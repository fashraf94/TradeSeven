// api/ai-advisor.maxTokens.test.js
//
// Open paid routes fix, row C (founder-approved 17 Dec 2026). The advisor is signed in, but the
// caller's `maxTokens` set the paid answer's length with no ceiling (up to the model's 64K/128K).
// Each branch now sends at most its named ceiling, the largest value the app sends today, and every
// value the app sends today goes through unchanged.
// The real requireAuth runs (only the Firebase token check beneath it is faked). No row can spend:
// the request to Anthropic is captured by a fake fetch and never leaves the test.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const TOKEN = 'player-token-0123456789abcdef';
vi.mock('./_utils/firebaseAdmin.js', () => ({
  getFirebaseAuth: () => ({
    verifyIdToken: async (t) => {
      if (t === TOKEN) return { uid: 'u_player' };
      throw new Error('bad token');
    },
  }),
}));
vi.mock('./_utils/security.js', () => ({ applySecurityMiddleware: () => false }));

const { default: handler, ADVISOR_MAX_TOKENS, outputCeiling } = await import('./ai-advisor.js');

let sent;
beforeEach(() => {
  sent = [];
  vi.stubEnv('CLAUDE_API_KEY', 'not-a-real-key');
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (String(url) !== 'https://api.anthropic.com/v1/messages') throw new Error(`no outside call in tests: ${url}`);
    sent.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'ok' }], usage: {} }) };
  }));
  for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function ask(body, { token = TOKEN } = {}) {
  const req = { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body };
  const captured = {};
  const res = {
    status(code) { captured.code = code; return this; },
    json(payload) { captured.body = payload; return this; },
  };
  await handler(req, res);
  return captured;
}
const lastMaxTokens = () => sent[sent.length - 1].max_tokens;

const PROMPT = 'What does the RSI say about AAPL on the daily chart right now?';
const tech = (mode, maxTokens) => ({ advisorType: 'technical-analysis', mode, prompt: PROMPT, ...(maxTokens === undefined ? {} : { maxTokens }) });
const gameplan = (maxTokens) => ({ advisorType: 'gameplan', prompt: 'Plan my week of trades', ...(maxTokens === undefined ? {} : { maxTokens }) });
const research = (maxTokens) => ({ advisorType: 'research', prompt: 'Write a strategy for momentum stocks', ...(maxTokens === undefined ? {} : { maxTokens }) });

describe('C — the advisor still needs a sign-in (unchanged)', () => {
  it('no token → 401 and no paid call', async () => {
    const r = await ask(tech('deep', 3000), { token: null });
    expect(r.code).toBe(401);
    expect(sent).toEqual([]);
  });
});

describe('C — every length the app sends today goes through unchanged (the real callers)', () => {
  it.each([
    ['technicalAnalysisAI.js deep', tech('deep', 3000), 3000, 'claude-sonnet-4-6'],
    ['AnalysisQATab.jsx deep', tech('deep', 1500), 1500, 'claude-sonnet-4-6'],
    ['technicalAnalysisAI.js quick', tech('quick', 1500), 1500, 'claude-haiku-4-5-20251001'],
    ['technicalAnalysisAI.js explore', tech('explore', 800), 800, 'claude-haiku-4-5-20251001'],
    ['aiStrategyService.js gameplan 300', gameplan(300), 300, 'claude-haiku-4-5-20251001'],
    ['aiStrategyService.js gameplan 200', gameplan(200), 200, 'claude-haiku-4-5-20251001'],
  ])('%s', async (_name, body, want, model) => {
    const r = await ask(body);
    expect(r.code).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].model).toBe(model);
    expect(lastMaxTokens()).toBe(want);
  });

  it.each([
    ['technical deep, no value', tech('deep'), 3000],
    ['technical quick, no value', tech('quick'), 800],
    ['technical, no mode, no value', tech(undefined), 800],
    ['gameplan, no value', gameplan(), 300],
    ['research, no value (no client sends one)', research(), 500],
  ])('%s → the branch default, as before', async (_name, body, want) => {
    expect((await ask(body)).code).toBe(200);
    expect(lastMaxTokens()).toBe(want);
  });
});

describe('C — a larger value is cut to the branch ceiling', () => {
  it.each([
    ['technical deep (Sonnet)', tech('deep', 128_000), ADVISOR_MAX_TOKENS.technicalDeep],
    ['technical quick (Haiku)', tech('quick', 64_000), ADVISOR_MAX_TOKENS.technicalOther],
    ['technical explore (Haiku)', tech('explore', 64_000), ADVISOR_MAX_TOKENS.technicalOther],
    ['technical, an invented mode (Haiku)', tech('anything', 64_000), ADVISOR_MAX_TOKENS.technicalOther],
    ['gameplan', gameplan(64_000), ADVISOR_MAX_TOKENS.gameplan],
    ['research', research(64_000), ADVISOR_MAX_TOKENS.research],
  ])('%s', async (_name, body, want) => {
    expect((await ask(body)).code).toBe(200);
    expect(lastMaxTokens()).toBe(want);
  });

  it('the ceilings are the named constants', () => {
    expect(ADVISOR_MAX_TOKENS).toEqual({ technicalDeep: 3000, technicalOther: 1500, gameplan: 300, research: 500 });
  });

  it.each([['a string', '9999'], ['a negative', -5], ['a fraction', 1.5], ['null', null], ['zero', 0], ['an object', { n: 1 }]])(
    '%s is not a length: the branch default is used',
    async (_name, value) => {
      await ask(tech('deep', value));
      expect(lastMaxTokens()).toBe(3000);
      await ask(gameplan(value));
      expect(lastMaxTokens()).toBe(300);
    },
  );

  it('a number sent as text is not a length on a branch whose default is under its ceiling either (technical quick: "1200" → 800)', async () => {
    await ask(tech('quick', '1200'));
    expect(lastMaxTokens()).toBe(800);
    await ask(research('300'));
    expect(lastMaxTokens()).toBe(500);
  });

  it('outputCeiling: the caller may ask for less, never more', () => {
    expect(outputCeiling(100, 300, 300)).toBe(100);
    expect(outputCeiling(301, 300, 300)).toBe(300);
    expect(outputCeiling(undefined, 300, 300)).toBe(300);
    expect(outputCeiling(undefined, 800, 1500)).toBe(800);
  });
});
