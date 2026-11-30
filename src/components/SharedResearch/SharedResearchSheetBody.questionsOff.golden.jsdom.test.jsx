// @vitest-environment jsdom
//
// Shared Research B7b — TODAY'S SCREENS, UNCHANGED (the build prompt's first STOP condition: an answer WITHOUT
// `thesis.questions` draws byte-identically). Every answer the B4 builder fixtures (thesisAnswers.json) and the B2
// ledger fixtures (answers.json) hold that opens an investigation is drawn by the sheet as a session read, phone and
// desktop; each builder draw is also captured with each part of its sentence opened (its panel). The HTML — React's
// useId tokens renumbered by first appearance (they come from a process-wide counter) — is hashed and compared with
// the golden written by `main`'s own client code, before any B7b client change (commit 35b246a9, the client tree
// equal to main df65ffcb). Nothing in this file may be regenerated on the branch: a mismatch is a STOP.
//
// Regenerate ONLY at a base whose client tree is main's: GENERATE_SR_QUESTIONS_OFF_GOLDEN=1 npx vitest run <this file>

import React from 'react';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchWithAuth = vi.hoisted(() => vi.fn());
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth }));
vi.mock('../../services/hypothesisVersionService', () => ({ transitionHypothesis: vi.fn() }));
vi.mock('../../services/loadoutService', () => ({ equipLoadoutBook: vi.fn() }));

const { default: Body } = await import('./SharedResearchSheetBody');
const kit = await import('./__fixtures__/srKit');
const { default: TA } = await import('./__fixtures__/thesisAnswers.json');
const { fakeServer, mount, flush, click, $$ } = kit;
const LEDGER = kit.A;

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const HERE = dirname(fileURLToPath(import.meta.url));
const GOLDEN = resolve(HERE, '__fixtures__/questionsOff.golden.json');

/** React's useId tokens renumbered by first appearance (memory: html-hash-react-useid). */
function stable(html) {
  const seen = new Map();
  return html.replace(/_r_[0-9a-z]+_/g, (t) => { if (!seen.has(t)) seen.set(t, `_id${seen.size}_`); return seen.get(t); });
}
const hashOf = (html) => ({ length: html.length, sha256: createHash('sha256').update(html).digest('hex') });

/** Every answer that opens an investigation (a session and a record), as the GET of a session read. */
const opening = (answers) => Object.entries(answers).filter(([, v]) => v?.status === 200 && v.body?.session && v.body.record !== undefined);
const CASES = [
  ...opening(TA).map(([k, v]) => ({ key: `thesis:${k}`, get: v, builder: true })),
  ...opening(LEDGER).map(([k, v]) => ({ key: `ledger:${k}`, get: v, builder: false })),
];

let mounted = [];
beforeEach(() => {
  const server = fakeServer({ list: TA.listEmpty });
  fetchWithAuth.mockImplementation(server.fetch);
  globalThis.__srServer = server;
});
afterEach(() => { for (const m of mounted) m.unmount(); mounted = []; vi.clearAllMocks(); });

async function drawsOf({ get, builder }, phone) {
  globalThis.__srServer.set('get', get);
  const m = mount(<Body mode="session" sessionId={get.body.session.sessionId} agentName="Atlas" agentId="agent-fixture-1" equippedListLabel="Momentum Basket" phone={phone} onClose={() => {}} />);
  mounted.push(m);
  await flush();
  const out = { first: stable(m.host.innerHTML) };
  if (builder) {
    const parts = [...new Set($$('[data-sr-slot]', m.host).map((el) => el.getAttribute('data-sr-slot')))];
    for (const part of parts) {
      const slot = m.host.querySelector(`[data-sr-slot="${part}"]`);
      if (!slot) continue;
      click(slot);
      await flush(2);
      out[`panel:${part}`] = stable(m.host.innerHTML);
      const close = m.host.querySelector(`[data-sr-panel-close="${part}"]`);
      if (close) { click(close); await flush(2); }
    }
  }
  return out;
}

describe('today\'s screens draw byte-identically for every existing fixture (B7b STOP condition 1)', () => {
  it('the cases are alive: every B4 builder answer and every B2 ledger answer that opens an investigation', () => {
    expect(CASES.filter((c) => c.builder).length).toBeGreaterThanOrEqual(45);
    expect(CASES.filter((c) => !c.builder).length).toBeGreaterThanOrEqual(20);
    // none of them carries the five questions: they are today's answers (the switch off)
    for (const c of CASES) expect(c.get.body.thesis?.questions, c.key).toBeUndefined();
  });

  const golden = process.env.GENERATE_SR_QUESTIONS_OFF_GOLDEN === '1' ? null : JSON.parse(readFileSync(GOLDEN, 'utf8'));
  const fresh = {};
  it.each(CASES.map((c) => [c.key, c]))("%s: every draw — phone and desktop, each builder part's panel opened — equals the golden written by main's client code", async (_k, c) => {
    const mine = {};
    for (const phone of [true, false]) {
      const draws = await drawsOf(c, phone);
      for (const [view, html] of Object.entries(draws)) mine[`${c.key}:${phone ? 'phone' : 'desktop'}:${view}`] = hashOf(html);
      for (const m of mounted) m.unmount();
      mounted = [];
    }
    Object.assign(fresh, mine);
    if (golden) expect(Object.fromEntries(Object.keys(mine).map((k) => [k, golden[k] ?? null]))).toEqual(mine);
  }, 60_000);

  it('the golden holds exactly the draws above, no more and no fewer', () => {
    if (process.env.GENERATE_SR_QUESTIONS_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(fresh, null, 1)}
`);
    const written = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(Object.keys(fresh).length).toBeGreaterThan(300);
    expect(Object.keys(written).sort()).toEqual(Object.keys(fresh).sort());
  });
});
