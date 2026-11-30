// src/smoke/SharedResearchSmokeScreen.jsx — SMOKE ONLY, NEVER MERGE.
//
// Shared Research B7b (build prompt "The smoke preview"; B4's loader, rebuilt for the five questions): the sheet as
// the hub mounts it — HubOverlayProvider → HubSheet → the body, the stack handed in. EVERY request the sheet makes is
// answered HERE from the committed fixtures — src/components/SharedResearch/__fixtures__/questionsAnswers.json (B7b:
// the five questions, composed by the server's own functions with the switch ON) and thesisAnswers.json (B4: today's
// builder, the switch off) — so there is no production read, no write, and no model or provider call. Every other
// /api/ request answers 404. The switch itself is never read by the client: the fixtures carry the questions or not.
//
//   ?srFixture=<scenario>   (index: the list)   &name=<agent name>   &delay=<ms per answer, default 900>
//   &sheet=<px>   the sheet's width on a wide window (default 720, the hub's; 960 shows the two columns, K-16)
//
// ?srFixture=walk-own and ?srFixture=walk-story play the two walks from the fixtures' trees (walkRoute.js): at each
// point the taps the checklist names are answered; any other tap answers a line naming the taps this point answers.
//
// B4's scenarios are kept as B4 shipped them (today's builder and B2's ledger, the switch off), so B4's real-browser
// rows (thesisBuilder.browser.test.js, sheetLayer.browser.test.js) run against this page too: ?srFixture=walk is B4's walk.
//
// `phone` follows the window's width on every resize, as the hub's would.

import React, { useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from '../contexts/ThemeContext';
import HubSheet from '../components/CommandCenter/HubSheet';
import { HubOverlayProvider, useHubOverlays } from '../components/CommandCenter/hub/HubOverlays';
import SharedResearchSheetBody from '../components/SharedResearch/SharedResearchSheetBody';
import { SR_COPY } from '../components/SharedResearch/sharedResearchCopy';
import A from '../components/SharedResearch/__fixtures__/answers.json';
import TA from '../components/SharedResearch/__fixtures__/thesisAnswers.json';
import QA from '../components/SharedResearch/__fixtures__/questionsAnswers.json';
import { notInWalk, walkRouteOf } from '../components/SharedResearch/__fixtures__/walkRoute';

const QP = new URLSearchParams(window.location.search);
const DELAY = Number.isFinite(Number(QP.get('delay'))) && QP.get('delay') !== null ? Number(QP.get('delay')) : 900;
const SHEET = Number.isFinite(Number(QP.get('sheet'))) && QP.get('sheet') !== null ? Number(QP.get('sheet')) : 720;
const NETWORK = 'network';
const HOLD = 'hold';
const IDS = A.ids;
const HOUR = 3600 * 1000;

const storyAt = (i, at) => ({
  itemRef: { recordKind: 'fantasyTimesStories', recordId: i === 0 ? IDS.story.id : `${IDS.story.id}-${i}` },
  headline: [IDS.story.headline, 'Utilities line up gas turbines for new data centers', 'Cooling suppliers name a year-long wait', 'Transformer makers add shifts as orders pile up', 'Chip demand cools while power gear stays tight'][i],
  reporterName: ['Doug', 'Kim', 'Vera', 'Alex', 'Kai'][i], beat: ['Earnings Analyst', 'Sector Strategist', 'Thematic & Industry Research', 'Stock Spotlight', 'Market Pulse'][i],
  publishedAt: at(i), context: 'SMOKE ONLY fixture story: builders say switchgear lead times now set the pace.',
  question: ["What changed in this company's business, and does it reach its suppliers, customers or competitors?", 'Which companies earn from the development this story describes, and how directly?', 'What changed here, who does it reach, and which company earns from it?', 'What business development, if any, is behind this move, and who else does it touch?', 'What changed in the market this story describes, and which businesses does it reach?'][i],
  reason: i === 0 ? null : 'Chosen because you want to explore power equipment',
});
const freshStories = () => [0, 1, 2, 3, 4].map((i) => storyAt(i, (k) => new Date(Date.now() - (k + 1) * 2 * HOUR).toISOString()));
const staleStories = () => [0, 1, 2, 3, 4].map((i) => storyAt(i, (k) => new Date(Date.now() - (k + 3) * 24 * HOUR).toISOString()));
const PARSE = (dropId) => ({ ...A.parseDrop, dropId, parse: { ...A.parseDrop.parse, extractedText: 'SMOKE ONLY — a canned parse; no model was called.' } });
const stepSame = (get) => ({ status: 200, body: { ...get.body, changed: { summary: false, findings: 0, summaryWithheld: false } } });
const OK = { status: 200, body: { ok: true } };

// ── the thesis builder (B4) ─────────────────────────────────────────────────────
const AI_STORY = TA.ids.story.story;
const aiStory = () => ({
  itemRef: { recordKind: 'fantasyTimesStories', recordId: AI_STORY.id }, headline: AI_STORY.headline, reporterName: AI_STORY.reporterName, beat: AI_STORY.reporterBeat,
  publishedAt: new Date(Date.now() - 3 * HOUR).toISOString(), context: 'SMOKE ONLY fixture story: cloud companies raise AI data-center budgets again.',
  question: 'Which companies earn from the development this story describes, and how directly?', reason: null,
});
const NOT_IN_WALK = notInWalk(['the next tap in the checklist']);

const builder = (title, get, routes = {}, extra = {}) => ({ title, builder: true, props: { mode: 'session', sessionId: get.body.session.sessionId }, routes: { get, ...routes }, ...extra });

// ── the five questions (B7b): the switch on, every answer the server's own composition ──
const STORY = QA.ids.story.story;
const qStory = () => ({
  itemRef: { recordKind: 'fantasyTimesStories', recordId: STORY.id }, headline: STORY.headline, reporterName: STORY.reporterName, beat: STORY.reporterBeat,
  publishedAt: new Date(Date.now() - 3 * HOUR).toISOString(), context: 'SMOKE ONLY fixture story: cloud companies raise AI data-center budgets again.',
  question: QA.ids.story.question, reason: null,
});

const qSession = (title, get, routes = {}, extra = {}) => ({ title, props: { mode: 'session', sessionId: get.body.session.sessionId }, routes: { get, ...routes }, ...extra });

/** Each scenario: the body's props, and the route answers (a list = one per call, the last repeating). */
const SCENARIOS = {
  'walk-own': {
    title: 'WALK 1 · own words, Corning-like → a saved thesis (type the words, then follow the checklist)', walk: 'own', builder: true,
    props: { mode: 'start', stories: [] }, routes: { list: TA.listEmpty, transition: OK, equip: OK },
  },
  'walk-story': {
    title: 'WALK 2 · a story → a saved thesis, the readiness check naming the missing point against', walk: 'story', builder: true,
    props: { mode: 'item', item: qStory(), stories: [qStory()] }, routes: { list: TA.listEmpty, transition: OK, equip: OK },
  },
  // ── the five questions, state by state (each a session read of the server's own answer) ──
  'q-fresh': qSession('Questions · own words, fresh: the proposal is asked for, the claim check suggested', QA.ownGetOpen, { question: QA.ownProposed }),
  'q-proposal-limited': qSession('Questions · own words: the proposal answers null (the framing limit) — the player\'s words stay', QA.ownGetOpen, { question: QA.proposeLimited }),
  'q-edit-refused': qSession('Questions · Edit the question: the server refuses it (400)', QA.ownGetProposed, { question: QA.setRefused }),
  'q-check-none': qSession('Questions · the claim check found nothing: question 2 opens', QA.ownGetCheckNone),
  'q-check-found': qSession('Questions · the claim check found a source; the theme waits in question 1', QA.ownGetCheckFound),
  'q-map': qSession('Questions · the map landed: question 2 open with its report and the segments', QA.ownGetMap),
  'q-names': qSession('Questions · the names: a research company (the marker on question 2)', QA.ownGetNames),
  'q-why': qSession('Questions · the why proposal waits for the confirm', QA.ownGetWhy),
  'q-against': qSession('Questions · question 4 open: the point against and the wrong-if options', QA.ownGetAgainst),
  'q-ready': qSession('Questions · every question answered: Conclude is the primary button, nothing jumps', QA.ownGetReady, { adopt: QA.ownSaved, get: [QA.ownGetReady, QA.ownGetSaved] }),
  'q-ready-story': qSession('Questions · a story, ready: the readiness check names the missing point against', QA.storyGetReady, { adopt: QA.storySaved, get: [QA.storyGetReady, QA.storyGetSaved] }),
  'q-saved': qSession('Questions · saved: the five answers above the sentence', QA.ownGetSaved, { transition: OK, equip: OK }),
  'q-check-out-of-steps': qSession('Questions · the claim check out of steps', QA.getCheckOutOfSteps),
  'q-stale-segment': qSession('Questions · a stale segment (question 2 partly)', QA.getStaleSegment),
  'q-incomplete-why': qSession('Questions · an incomplete why (a name without a sourced reason)', QA.getIncompleteWhy),
  'q-no-against': qSession('Questions · find_against found no point against', QA.getNoAgainst),
  'q-direction-nothing': qSession('Questions · a typed direction that landed nothing (its report in the conversation)', QA.getDirectionNothing),
  'q-why-cleared': qSession('Questions · the why cleared: its kept point against is not drawn', QA.getWhyClearedKeptAgainst),
  'q-pick': qSession('Questions · You pick, and tell me why: the report names the pick', QA.ownGetPickTimeFrame),
  'q-save-refused': qSession('Questions · Save refused: not ready (the why changed elsewhere)', QA.ownGetReady, { adopt: QA.notReady.why, get: [QA.ownGetReady, QA.getNotReadyWhy] }),
  'q-save-stale': qSession('Questions · Save refused: the card changed (409 card_stale)', QA.ownGetReady, { adopt: QA.adoptRefused.card_stale }),
  'q-save-uncertain': qSession('Questions · an interrupted save → Check the record → found', QA.ownGetReady, { adopt: NETWORK, get: [QA.ownGetReady, QA.ownGetSaved], transition: OK, equip: OK }),
  'q-step-waiting': qSession('Questions · a step that takes 20 s', QA.ownGetCheckNone, { step: QA.ownMap }, { delay: { step: 20000 } }),
  // ── B4: today's builder, the switch off ──
  walk: {
    title: 'THE WALK · "I want to play AI" → a saved thesis (type the words, then follow the checklist)', builder: true, walk: true,
    props: { mode: 'start', stories: [] },
    routes: { list: TA.listEmpty, close: NOT_IN_WALK, transition: OK, equip: OK },
  },
  'builder-map': builder('Builder · the segment map with the agent\'s pick (T2)', TA.walkGetMap, { card: TA.walkSegment, step: [TA.pickAsked] }),
  'builder-names': builder('Builder · the names to tick, a lead (T3)', TA.walkGetNames, { card: [TA.walkOneStock] }),
  'builder-why': builder('Builder · the why proposal, Confirm these reasons', TA.walkGetWhy, { card: TA.walkConfirmWhy }),
  'builder-midway': builder('Builder · mid-way, 4 of 6: the wrong-if (T4); tap a part (T4T)', TA.walkGetConfirmWhy, { card: TA.walkWrongIf, step: TA.walkDirection }),
  'builder-ready': builder('Builder · ready, one stock (T5)', TA.walkGetReady, { adopt: TA.walkSaved, card: TA.walkPriceLine, get: [TA.walkGetReady, TA.walkGetSaved] }),
  'builder-group': builder('Builder · ready, the group of three (T5G)', TA.getGroupReady),
  'builder-save-issue': builder('Builder · ready, but Save would be refused (saveIssue)', TA.getSaveIssue),
  'builder-saved': builder('Builder · saved, today (T6a)', TA.walkGetSaved, { transition: OK, equip: OK }),
  'builder-uncertain': builder('Builder · an interrupted save → Check the record → found', TA.walkGetReady, { adopt: NETWORK, get: [TA.walkGetReady, TA.walkGetSaved], transition: OK, equip: OK }),
  'builder-waiting': builder('Builder · a step that takes 20 s (T7)', TA.walkGetSegment, { step: TA.walkNames }, { delay: { step: 20000 } }),
  'builder-step-failed': builder('Builder · a failed step, Try again (T10b)', TA.walkGetSegment, { step: [TA.stepFailed, TA.walkNames] }),
  'builder-dead-end': builder('Builder · a dead end (T9)', TA.getDeadEnd, { close: TA.closeDeadEnd, card: TA.tryAnotherSegment }),
  'builder-out-of-steps': builder('Builder · out of steps (T10a)', TA.getOutOfSteps, { close: TA.closeDeadEnd }),
  'builder-stale-card': builder('Builder · a stale card: tap a time frame (409 card_stale)', TA.walkGetOneStock, { card: TA.cardStale }),
  'builder-stale-part': builder('Builder · a part out of date (the segment)', TA.getStaleSegment),
  'builder-pick-asked': builder('Builder · You pick, and tell me why: the reasons (T2b)', TA.getPickAsked),
  'builder-incomplete-why': builder('Builder · a why with an unsourced name, the drop', TA.getIncompleteWhy, { card: TA.dropUnsourced }),
  'builder-revised-why': builder('Builder · a revised why waiting beside the set one', TA.getRevisedWhy, { card: TA.useRevisedWhy }),
  'builder-story': {
    title: 'Builder · a story start → check it against its source (T8a, T8b)', builder: true,
    props: { mode: 'item', item: aiStory(), stories: [aiStory()] },
    routes: { list: TA.listEmpty, open: TA.storyOpen, step: TA.storyVerified, card: TA.storyConfirmTheme },
  },
  // ── B2's ledger scenarios, as B2 shipped them: an old investigation looks exactly as it does today ──
  start: { title: 'Ledger · Start · open work and five stories', props: { mode: 'start', stories: freshStories() }, routes: { list: A.list, frame: A.framed, open: A.openFramed, get: A.getShopPay } },
  'start-empty': { title: 'Ledger · Start · nothing open, no stories', props: { mode: 'start', stories: [] }, routes: { list: A.listEmpty, frame: A.framed, open: A.openFramed } },
  'start-stale': { title: 'Ledger · Start · stories older than 48 h', props: { mode: 'start', stories: staleStories() }, routes: { list: A.listEmpty } },
  'start-gated': { title: 'Ledger · Start · gated', props: { mode: 'start', stories: freshStories(), gated: true }, routes: { list: A.disabled } },
  'start-daily-limit': { title: 'Ledger · Start · daily limit reached', props: { mode: 'start', stories: freshStories() }, routes: { list: A.listDailyLimit } },
  'start-framing-limit': { title: 'Ledger · Start · framing limit reached', props: { mode: 'start', stories: freshStories() }, routes: { list: A.listFramingLimit } },
  story: { title: 'Ledger · A story · preview → opening', props: { mode: 'item', item: freshStories()[0], stories: freshStories() }, routes: { list: A.listEmpty, open: A.openStory } },
  'story-previous': { title: 'Ledger · A story investigated before · the earlier one', props: { mode: 'item', item: freshStories()[0], stories: freshStories() }, routes: { list: A.listEmpty, open: A.openStoryPrevious, get: ({ url }) => (url.includes(IDS.previousSid) ? A.getConcluded : A.getStory) } },
  'story-existing': { title: 'Ledger · A story already open · Continue', props: { mode: 'item', item: freshStories()[0], stories: freshStories() }, routes: { list: A.listEmpty, open: A.openDropExisting } },
  drop: { title: 'Ledger · A SignalDrop · paste → Investigate this', props: { mode: 'start', stories: freshStories() }, routes: { list: A.listEmpty, parse: 'parse', open: A.openDrop } },
  'drop-now': { title: 'Ledger · A SignalDrop · the modal at once', props: { mode: 'signaldrop', stories: freshStories() }, routes: { list: A.listEmpty, parse: 'parse', open: A.openDrop } },
  'own-words': { title: 'Ledger · Your own words · framing → opening', props: { mode: 'start', stories: freshStories() }, routes: { list: A.listEmpty, frame: A.framed, open: A.openFramed } },
  'own-words-failed': { title: 'Ledger · Your own words · framing failed, then Try again', props: { mode: 'start', stories: freshStories() }, routes: { list: A.listEmpty, frame: [A.frameFailed, A.framed], open: A.openFramed } },
  work: { title: 'Ledger · Work · an answer, a supported company and a lead', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepped, step: stepSame(A.getStepped), close: A.closeConcluded } },
  'work-running': { title: 'Ledger · Work · a step that takes 20 s (running only while it runs)', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepped, step: stepSame(A.getStepped) }, delay: { step: 20000 } },
  'was-running': { title: 'Ledger · Work · reopened while a step was in progress', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getWasRunning, step: A.stepRefreshSame } },
  stale: { title: 'Ledger · Work · the answer relies on a corrected fact', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStale, step: stepSame(A.getStale) } },
  withheld: { title: 'Ledger · Work · next step: the answer withheld', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepped, step: A.stepWithheld } },
  replaced: { title: 'Ledger · Work · next step: the replaced reply', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepped, step: A.stepReplaced } },
  'step-failed': { title: 'Ledger · Work · the last step failed · Try again', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepFailed, step: A.stepNext } },
  'rate-limited': { title: 'Ledger · Work · next step: too many requests (wait 5 s)', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getStepped, step: [{ ...A.rateLimited, headers: { 'Retry-After': '5' } }, stepSame(A.getStepped)] } },
  spent: { title: 'Ledger · Work · the step budget used', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getSpent } },
  'no-next': { title: 'Ledger · Work · no next step proposed', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getNoNext } },
  aged: { title: 'Ledger · Work · an answer four days old · Refresh', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getAged, step: A.stepRefreshSame } },
  concluded: { title: 'Ledger · Work · concluded', props: { mode: 'session', sessionId: IDS.dcSid }, routes: { get: A.getConcluded } },
  companies: { title: 'Ledger · Companies · two supported', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: A.getShopPay, step: stepSame(A.getShopPay) } },
  adopt: { title: 'Ledger · Adopt · preview → Save → equip', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: [A.getShopPay, A.getShopPay, A.getShopPaySaved], adopt: A.adoptSaved, transition: OK, equip: OK } },
  'adopt-stale': { title: 'Ledger · Adopt · the investigation moved: preview_stale', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: A.getShopPay, adopt: [A.adoptStale, A.adoptSaved], transition: OK, equip: OK } },
  'adopt-uncertain': { title: 'Ledger · Adopt · interrupted save → Check the record → found', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: [A.getShopPay, A.getShopPay, A.getShopPaySaved], adopt: [NETWORK, A.adoptSaved], transition: OK, equip: OK } },
  'adopt-notsaved': { title: 'Ledger · Adopt · interrupted save → Check → nothing created', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: [A.getShopPay, A.getShopPay, A.getShopPay, A.getShopPaySaved], adopt: [NETWORK, A.adoptSaved], transition: OK, equip: OK } },
  'equip-failed': { title: 'Ledger · Adopt · saved, the equip fails', props: { mode: 'session', sessionId: IDS.spSid }, routes: { get: [A.getShopPay, A.getShopPay, A.getShopPaySaved], adopt: A.adoptSaved, transition: OK, equip: { status: 409, body: { error: 'league_locked', message: 'SMOKE ONLY — the League week holds this loadout.' } } } },
};

/** The smoke's fake route: window.fetch answers every request the sheet makes. */
function installRoutes(scenario) {
  const routes = scenario.routes ?? {};
  const count = {};
  const realFetch = window.fetch.bind(window);
  const reply = (a, extraHeaders = {}) => new Response(JSON.stringify(a.body), { status: a.status, headers: { 'Content-Type': 'application/json', ...(a.headers ?? {}), ...extraHeaders } });
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.includes('/api/')) return realFetch(input, init);
    const body = init.body ? JSON.parse(init.body) : null;
    let key = null;
    if (url.includes('/api/forge/parse-signal')) key = 'parse';
    else if (url.includes('/api/forge/shared-research')) key = (init.method ?? 'GET') === 'GET' ? (url.includes('list=open') ? 'list' : 'get') : body?.action;
    else if (url.includes('/hypothesis-transition')) key = 'transition';
    else if (url.includes('/api/agent/equip-watchlist')) key = 'equip';
    const route = key ? routes[key] : undefined;
    const n = (count[key] = (count[key] ?? 0) + 1);
    let a = Array.isArray(route) ? route[Math.min(n, route.length) - 1] : route;
    if (typeof a === 'function') a = a({ url, body, n, key });
    if (a === 'parse') a = { status: 200, body: PARSE(body?.dropId) };
    await new Promise((r) => setTimeout(r, scenario.delay?.[key] ?? DELAY));
    if (a === NETWORK) throw new TypeError('SMOKE ONLY — the connection was dropped on purpose');
    if (a === HOLD) return new Promise(() => {});
    if (!a) return reply({ status: 404, body: { error: 'not_found', message: 'SMOKE ONLY — this route is not answered here.' } });
    return reply(a);
  };
}

function Sheet({ scenario, onClose }) {
  const stack = useHubOverlays();
  // SMOKE ONLY: the page's `phone` follows the window's width on every resize (P-1)
  const [phone, setPhone] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const onResize = () => setPhone(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return (
    <HubSheet title={SR_COPY.title} eyebrow={SR_COPY.eyebrow} label={SR_COPY.label} phone={phone} width={SHEET} onClose={onClose} reducedMotion={window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true}>
      <SharedResearchSheetBody
        stories={freshStories()} agentName={QP.get('name') ?? 'Atlas'} agentId="agent-smoke-1" equippedListLabel="Momentum Basket" phone={phone}
        {...scenario.props} onClose={onClose} overlayStack={stack}
      />
    </HubSheet>
  );
}

function Index({ current }) {
  return (
    <div style={{ padding: 16, fontFamily: 'Inter, system-ui, sans-serif', color: '#e8e8ef', background: '#0d1117', minHeight: '100vh', boxSizing: 'border-box' }}>
      <p style={{ margin: '0 0 12px', fontWeight: 700 }}>SMOKE ONLY · Shared Research B7b · the five questions (and B4's scenarios, unchanged) · fixtures answer every request; nothing is read or written</p>
      {current && <p style={{ margin: '0 0 12px' }}>Closed: {SCENARIOS[current]?.title}. <a href={window.location.href} style={{ color: '#5eead4' }}>Open it again</a></p>}
      <ul style={{ margin: 0, padding: '0 0 0 18px', lineHeight: 1.9 }}>
        {Object.entries(SCENARIOS).map(([k, s]) => <li key={k}><a href={`?srFixture=${k}`} style={{ color: '#5eead4' }}>{k}</a> — {s.title}</li>)}
      </ul>
    </div>
  );
}

export default function SharedResearchSmokeScreen({ fixture }) {
  const scenario = SCENARIOS[fixture] ?? null;
  const [open, setOpen] = useState(Boolean(scenario));
  const [ready, setReady] = useState(scenario?.walk !== true);
  // SMOKE ONLY: the builder mode reads 'on' for this page's builder scenarios only (builderMode.js on the smoke branch), so
  // B2's ledger scenarios run as they shipped; the flag's literal is untouched.
  window.__srSmokeBuilderOn = scenario?.builder === true;
  useMemo(() => {
    if (!scenario || scenario.walk === true) return;
    if (scenario.walk) {
      const route = walkRouteOf(QA.walks[scenario.walk]);
      installRoutes({ ...scenario, routes: { ...scenario.routes, open: route, question: route, step: route, card: route, adopt: route, get: route } });
    } else installRoutes(scenario);
  }, [scenario]);
  // the walk's tree loads only for the walk (it is large); its route answers open, step, card, adopt and get
  useEffect(() => {
    if (scenario?.walk !== true) return;
    import('../components/SharedResearch/__fixtures__/thesisWalk.json').then((m) => {
      const route = walkRouteOf(m.default ?? m);
      installRoutes({ ...scenario, routes: { ...scenario.routes, open: route, step: route, card: route, adopt: route, get: route } });
      setReady(true);
    });
  }, [scenario]);
  useEffect(() => {
    // The smoke's own mark: a label above everything that takes no input.
    const mark = document.createElement('div');
    mark.textContent = `SMOKE ONLY · fixtures · ${fixture}`;
    Object.assign(mark.style, { position: 'fixed', left: '8px', bottom: '6px', zIndex: '1003', pointerEvents: 'none', font: '600 11px system-ui, sans-serif', color: '#f0c75e', background: 'rgba(13,17,23,0.85)', padding: '2px 6px', borderRadius: '6px' });
    document.body.appendChild(mark);
    return () => mark.remove();
  }, [fixture]);
  return (
    <ThemeProvider>
      {!open || !scenario ? <Index current={scenario ? fixture : null} /> : !ready ? <p style={{ padding: 16, color: '#e8e8ef', background: '#0d1117', minHeight: '100vh', margin: 0 }}>SMOKE ONLY · loading the walk…</p> : (
        <HubOverlayProvider>
          <div style={{ minHeight: '100vh', background: '#0d1117' }} />
          <Sheet scenario={scenario} onClose={() => setOpen(false)} />
        </HubOverlayProvider>
      )}
    </ThemeProvider>
  );
}
