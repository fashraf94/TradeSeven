// api/_utils/sharedResearch/formPrompt.pin.test.js
//
// The peer map, first version (beta task 1.4), rule 3: NO PROMPT WORD CHANGES. The form's four step prompts (find, link,
// fill, retry), their user messages, their search words and their answer schemas are pinned by SHA-256 to the bytes they
// had on main before the map was built (main @ 4e40d93b, 12 Dec 2026). Code adds the map's peers after the agent's work,
// so none of these may move. Among the fixtures are forms whose chosen stock has a map peer on the session's list:
// Constellation Energy (CEG, its map peer Microsoft) on the game list, and Corning (GLW, its map peer Meta) on the
// research list, one of them a form the price-close rule reopened. FORM_WORDS_VERSION stays 3.
//
// A pin that fails means a prompt's words changed: that is a new words version and a ruling, never a re-pin here.
//
// Beta task 1.5 (a typed direction as a way in) extends this file, as its addendum asks (one pin file, all 49 rows
// unchanged): the forms the new read step leaves behind — routed to idea, after a failed read, and one company read from
// a sentence — each send main's words, so their rows hold main's own pins above, copied, never computed on the branch.
// The new prompts (the read, the area step) are pinned apart, as THIS BRANCH'S OWN BASELINE, not main's.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { buildFormSystemPrompt, renderFormUser, formFocusOf } from './formPrompt.js';
import { FORM_SCHEMAS } from './formSchema.js';
import { openingFormOf, openFieldsOf, awaitingReadOf, formReadOf } from './form.js';
import { FORM_WORDS_VERSION, FORM_STEP_MAX } from '../../../src/constants/sharedResearch.js';
import { formRouteOf } from './formRoute.js';
import { FORM_READ_SCHEMA, FORM_AREA_SCHEMA } from './formSchema.js';
import { buildFormReadSystemPrompt, renderFormReadUser } from './formPrompt.js';

const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const NOW = '2026-12-12T15:00:00.000Z';
const OBS = 'Data centers are running short of power.';
const ITEMS = [1, 2].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const FINDINGS = [
  { findingId: 'f-1', kind: 'release', symbol: 'CEG', status: 'verified', asOf: '2026-11-20T00:00:00.000Z', fact: 'Constellation Energy signed a 20-year power deal with Microsoft.' },
  { findingId: 'f-2', kind: 'relationship', symbol: 'ETN', status: 'verified', asOf: '2026-11-18T00:00:00.000Z', fact: 'Eaton supplies switchgear to data center builders.' },
];

const sentence = (universe) => openingFormOf({ text: OBS, input: { read: 'sentence', symbol: null }, universe, nowIso: NOW });
const ticker = (symbol, universe) => openingFormOf({ text: symbol, input: { read: 'ticker', symbol }, universe, nowIso: NOW });
const linking = (universe) => ({
  ...sentence(universe),
  flow: { payers: [{ name: 'Microsoft Corporation', symbol: 'MSFT' }], bought: 'power for data centers', paid: [{ name: 'Constellation Energy Corp', symbol: 'CEG' }, { name: 'Eaton Corporation PLC', symbol: 'ETN' }] },
  candidates: [{ name: 'Constellation Energy Corp', symbol: 'CEG', role: 'Supplier' }],
  pending: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier' }],
});
/** A ticker form the price-close rule reopened: its question and fact filled, its wrong-if emptied, its peers still open. */
const reopened = (symbol, universe) => reopenedOf(ticker(symbol, universe));
/** A form the price-close rule reopened, from any form at pass 2 (beta task 1.5, session 2: one read from a sentence too). */
const reopenedOf = (f) => {
  return {
    ...f,
    stepsUsed: 1,
    fields: {
      ...f.fields,
      question: { ...f.fields.question, state: 'filled', reason: null, text: 'Will the power deal start on time?' },
      fact: { ...f.fields.fact, state: 'filled', reason: null, findingId: 'f-1' },
      wrongIf: { ...f.fields.wrongIf, state: 'not_verified', reason: 'The latest close could not be read, so the price level could not be set.', awaitingClose: false },
      nextCheck: { ...f.fields.nextCheck, what: 'Whether the deal starts on time.' },
    },
  };
};

/**
 * Beta task 1.5: a sentence form as the route opens it, then read (formRouteOf on a fixed answer, formReadOf), with the
 * read's own accounting on its route block. `turn` null: no call was made.
 */
const afterRead = (text, turn, universe) => formReadOf(awaitingReadOf(openingFormOf({ text, input: { read: 'sentence', symbol: null }, universe, nowIso: NOW })), {
  ...formRouteOf({ sentence: text, turn, universe }), stepId: 'read-1', calls: turn ? 1 : 0, costUsd: turn ? 0.002 : 0, elapsedMs: 700, at: NOW,
}, { nowIso: NOW });
const readAnswer = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'How I read it.', ...extra } });
/** The steps left the route computes for a form (shared-research.js stepForm). */
const stepsLeftOf = (form) => Math.max(0, FORM_STEP_MAX - form.stepsUsed - 1);

/** Every message the four steps send, by name: the fixture, the user message and the search words. */
function messages() {
  const out = {};
  const add = (name, { kind, form, universe, pending = [], stepsLeft = 4, retrieval = 'items', items: given, findings = FINDINGS, questionTooLong = false }) => {
    const open = kind === 'fill' || kind === 'retry' ? openFieldsOf(form) : [];
    const items = given ?? (kind === 'retry' ? [] : ITEMS);
    out[`${name}:user`] = renderFormUser({ kind, observation: OBS, form, findings, items, retrieval, universe, stepsLeft, open, pending, questionTooLong });
    out[`${name}:focus`] = formFocusOf({ kind, observation: OBS, form, pending, open });
  };
  add('find/game', { kind: 'find', form: sentence(gameUniverse), universe: gameUniverse, stepsLeft: 5 });
  add('link/game', { kind: 'link', form: linking(gameUniverse), universe: gameUniverse, pending: linking(gameUniverse).pending });
  add('fill/game/CEG', { kind: 'fill', form: ticker('CEG', gameUniverse), universe: gameUniverse });
  add('fill/game/CEG-reopened', { kind: 'fill', form: reopened('CEG', gameUniverse), universe: gameUniverse, stepsLeft: 3 });
  add('retry/game/CEG-reopened', { kind: 'retry', form: reopened('CEG', gameUniverse), universe: gameUniverse, stepsLeft: 0 });
  add('fill/research/GLW', { kind: 'fill', form: ticker('GLW', RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE });
  add('retry/research/GLW-reopened', { kind: 'retry', form: reopened('GLW', RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE, stepsLeft: 0 });
  // added in review (C-3), their pins taken the same way on main @ 4e40d93b: the lines a step shows when its search
  // failed, ran not, or found nothing; the shorter-question line; find and link on the research list
  add('fill/game/CEG-search-failed', { kind: 'fill', form: ticker('CEG', gameUniverse), universe: gameUniverse, retrieval: 'failed', items: [] });
  add('fill/game/CEG-no-search', { kind: 'fill', form: ticker('CEG', gameUniverse), universe: gameUniverse, retrieval: 'none', items: [] });
  add('fill/game/CEG-no-items', { kind: 'fill', form: ticker('CEG', gameUniverse), universe: gameUniverse, items: [], findings: [] });
  add('fill/game/CEG-question-too-long', { kind: 'fill', form: reopened('CEG', gameUniverse), universe: gameUniverse, stepsLeft: 3, questionTooLong: true });
  add('find/research', { kind: 'find', form: sentence(RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE, stepsLeft: 5 });
  add('link/research', { kind: 'link', form: linking(RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE, pending: linking(RESEARCH_SESSION_UNIVERSE).pending });
  // beta task 1.5: the forms the read step leaves behind, their steps left as the route computes them; each must send
  // main's words (their pins below are main's, copied)
  add('find/game/after-read-idea', { kind: 'find', form: afterRead(OBS, readAnswer('idea'), gameUniverse), universe: gameUniverse, stepsLeft: stepsLeftOf(afterRead(OBS, readAnswer('idea'), gameUniverse)) });
  add('find/research/after-read-idea', { kind: 'find', form: afterRead(OBS, readAnswer('idea'), RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE, stepsLeft: stepsLeftOf(afterRead(OBS, readAnswer('idea'), RESEARCH_SESSION_UNIVERSE)) });
  add('find/game/after-read-failed', { kind: 'find', form: afterRead(OBS, { ok: false, reason: 'aborted' }, gameUniverse), universe: gameUniverse, stepsLeft: stepsLeftOf(afterRead(OBS, { ok: false, reason: 'aborted' }, gameUniverse)) });
  add('find/research/after-read-no-call', { kind: 'find', form: afterRead(OBS, null, RESEARCH_SESSION_UNIVERSE), universe: RESEARCH_SESSION_UNIVERSE, stepsLeft: stepsLeftOf(afterRead(OBS, null, RESEARCH_SESSION_UNIVERSE)) });
  const linkingRead = { ...linking(gameUniverse), route: afterRead(OBS, readAnswer('idea'), gameUniverse).route };
  add('link/game/after-read-idea', { kind: 'link', form: linkingRead, universe: gameUniverse, pending: linkingRead.pending });
  // one company read from a sentence sends the fill a ticker's form sends (the steps left as main's fixture has them)
  const ceg = 'Constellation Energy';
  add('fill/game/CEG-after-read-one-company', { kind: 'fill', form: afterRead(`What about ${ceg}?`, readAnswer('one_company', { company: { name: ceg, symbol: 'CEG' } }), gameUniverse), universe: gameUniverse });
  // beta task 1.5, session 2 (review DWC-14): the retry of one company read from a sentence, after the price-close rule
  // reopened it, sends the retry a ticker's reopened form sends (main's pins, copied)
  add('retry/game/CEG-after-read-one-company-reopened', { kind: 'retry', form: reopenedOf(afterRead(`What about ${ceg}?`, readAnswer('one_company', { company: { name: ceg, symbol: 'CEG' } }), gameUniverse)), universe: gameUniverse, stepsLeft: 0 });
  // and on the research list, where both sittings run (the review's lens D, D6): main's retry/research/GLW-reopened pins
  add('retry/research/GLW-after-read-one-company-reopened', { kind: 'retry', form: reopenedOf(afterRead('What about Corning?', readAnswer('one_company', { company: { name: 'Corning', symbol: 'GLW' } }), RESEARCH_SESSION_UNIVERSE)), universe: RESEARCH_SESSION_UNIVERSE, stepsLeft: 0 });
  return out;
}

/** Beta task 1.5: the new prompts' words — the read and the area step — THIS BRANCH'S OWN BASELINE, not main's. */
function newPrompts() {
  const out = { 'system:read': buildFormReadSystemPrompt(), 'read:user': renderFormReadUser({ observation: OBS }) };
  for (const [list, universe] of [['game', gameUniverse], ['research', RESEARCH_SESSION_UNIVERSE]]) {
    for (const partnerName of [null, 'Atlas']) out[`system:area/${list}/${partnerName ?? 'no-partner'}`] = buildFormSystemPrompt({ kind: 'area', partnerName, universe });
    const form = afterRead('I like AI stocks. How can we play them?', readAnswer('direction', { area: 'AI chips and servers' }), universe);
    out[`area/${list}:user`] = renderFormUser({ kind: 'area', observation: form.input.text, form, findings: FINDINGS, items: ITEMS, universe, stepsLeft: stepsLeftOf(form) });
    out[`area/${list}:focus`] = formFocusOf({ kind: 'area', observation: form.input.text, form });
  }
  out['schema:read'] = JSON.stringify(FORM_READ_SCHEMA);
  out['schema:area'] = JSON.stringify(FORM_AREA_SCHEMA);
  return out;
}

/** The SHA-256 of every pinned text, taken on main @ 4e40d93b (before any change of this build, and the review's additions on a git archive of it). */
const PINS = {
  'system:find/game/no-partner': 'df1c950c7e6876e3b77100b352e79bb67e42d845fc454ae5144d7cac4540b26c',
  'system:find/game/Atlas': '74b6517c5aeb00f4eb80a8961b18f28aa6f3478226c956e7ec5802ed88e4e83a',
  'system:find/research/no-partner': 'e2c58dc2d9f525d243027a50f1d6b676e6eabb38c7794dd6616e8d6b993952d8',
  'system:find/research/Atlas': '253639e7975abf2e01a8829136d13f189110c6ea222096e9a14855b4ff0c6c27',
  'schema:find': '2bf95cf71049d228724c922e86d21bc72100dc5890cee3e165643fae79c8ecea',
  'system:link/game/no-partner': 'acd86dfa4092923cfcee2eeff87616e66736182086d2449ea6216987403dedba',
  'system:link/game/Atlas': '2b6fd9735bdbe640cac288d578ec5c38e096b4584ba85a0acfa99b42cf5c6494',
  'system:link/research/no-partner': 'cd1ef3d5c588bd90cf816b59ef5516bf0fecdf0898a840f9c724be715c6d1e2e',
  'system:link/research/Atlas': 'f0e1236b7c4ed36e88c07fd2e8f94c77bfc708a3cd4d0630fb16752f67a05fcd',
  'schema:link': 'ef50a11872a586e8d9da7320ceb14d2416a77b0cabc0595d8b7cc826a62e2b0b',
  'system:fill/game/no-partner': '1014535101f294b95c6427e048b3d64ea1aac981fb9fa29853279ff12c3e959c',
  'system:fill/game/Atlas': '69e05ca472ef76aeeb0b04fa3ac8ac227a23343955b2c1dfa0275145816cedcd',
  'system:fill/research/no-partner': '11a21e8e77a95cb1498f87923998fa57e4bbf52bfbaa21d55931084678966a5e',
  'system:fill/research/Atlas': '4975075fbf148a0cc3f02e0a49b81e7c768403da1a1cba9e98ce95d4c5f62fb5',
  'schema:fill': '5f9c5503a0b0a77eef157c956e40a876bf060c30213086eb44a9a1db25363f81',
  'system:retry/game/no-partner': 'f4d35201061cbe6691add749c3ed100688ff37bb43529d4eaf32393196c2d09d',
  'system:retry/game/Atlas': '46d95dd2064a184dc3f3dcced845a90033b056d87004164958f26020b492280d',
  'system:retry/research/no-partner': '9b5e241bc2a18e6c7931359bd642a75cc6957f9c5e6c4eafe36fa0ba5d3d76d9',
  'system:retry/research/Atlas': '2715a9db09d06dfadfa1f05032852b629f6bc8e96e6dd2a8f0b87402bad5de43',
  'schema:retry': '4208130d8d5883a22f12b5ff7aa80b919bd9d2bd96386573e8da704e7cd4482d',
  'find/game:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/game:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'link/game:user': '3026975020cf533ac6f1424c33534000fa442d090a4be8fba4433adcc5420dff',
  'link/game:focus': '10b9a015325a4080383ff56553278973fa1095f9d10aadf2fcbff335fefa532f',
  'fill/game/CEG:user': '85c508120671107ff51fc13a236ec85e710ebc5978e31b26557876eda6186ee8',
  'fill/game/CEG:focus': 'd75ae5b4af1a85ecd3bda39f404c67e37e9454dcc83349c4277868801503cb8c',
  'fill/game/CEG-reopened:user': 'f2e2347a4b64c00ae68910a44d946da76f28c384c0a4c28419a21de1e822d6fc',
  'fill/game/CEG-reopened:focus': '3431b0764b631c941275a49edc4d825a99ff8d573f2568e38025e708e5450d56',
  'retry/game/CEG-reopened:user': '3b4dd8ccb39a09021c744bdf23fb45852a5c1924b86c56f44ab54b773911bad2',
  'retry/game/CEG-reopened:focus': '3431b0764b631c941275a49edc4d825a99ff8d573f2568e38025e708e5450d56',
  'fill/research/GLW:user': 'af3f95f0633f3cc2d6c61d49c712aa5b956d58b3f33cbaed5f90395088f90535',
  'fill/research/GLW:focus': '0204f78c0d61e6fdc36d125b9ad4edfc964e180267a62ad9752e81d2691e9bf5',
  'retry/research/GLW-reopened:user': 'a92ddb49c3300b52994ec542bd9cf40a3f73c91304d42821f377f011226e0992',
  'retry/research/GLW-reopened:focus': '046e648e2bd99dd36dcec047189fc23b8509655848fd7794d7a5b9d4025a84f5',
  // added in review (C-3), computed on a git archive of main @ 4e40d93b with this file copied in, never on this branch.
  // Eight of these twelve are the same words as a pin above (the focus does not read the search; find and link do not
  // read the list): each still pins its own inputs, so words that came to differ on that path would turn it red.
  'fill/game/CEG-search-failed:user': '725c06bd55801536728944b0421cbd26a40777fbf7f7e0ca3aa0571e26519a0b',
  'fill/game/CEG-search-failed:focus': 'd75ae5b4af1a85ecd3bda39f404c67e37e9454dcc83349c4277868801503cb8c',
  'fill/game/CEG-no-search:user': 'fc0d00c753750043ba8d0ca0e66fa67cd3342346861f081297519e3cb5294d84',
  'fill/game/CEG-no-search:focus': 'd75ae5b4af1a85ecd3bda39f404c67e37e9454dcc83349c4277868801503cb8c',
  'fill/game/CEG-no-items:user': 'a6ea46c3e8d7636200a44a71e247b4e8912297d2641ff0208306ce5134f80403',
  'fill/game/CEG-no-items:focus': 'd75ae5b4af1a85ecd3bda39f404c67e37e9454dcc83349c4277868801503cb8c',
  'fill/game/CEG-question-too-long:user': 'a7cff8838d61d94412a0c9e7438d88a862b0256cd774f4eae87659f0ed00a058',
  'fill/game/CEG-question-too-long:focus': '3431b0764b631c941275a49edc4d825a99ff8d573f2568e38025e708e5450d56',
  'find/research:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/research:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'link/research:user': '3026975020cf533ac6f1424c33534000fa442d090a4be8fba4433adcc5420dff',
  'link/research:focus': '10b9a015325a4080383ff56553278973fa1095f9d10aadf2fcbff335fefa532f',
  // beta task 1.5: the forms the read step leaves behind send main's words — each row holds main's own pin above, copied
  'find/game/after-read-idea:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/game/after-read-idea:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'find/research/after-read-idea:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/research/after-read-idea:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'find/game/after-read-failed:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/game/after-read-failed:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'find/research/after-read-no-call:user': 'da6b1e674fa533acca12a009499c71cb6e4c392f89904f89aa325401f6f52e2d',
  'find/research/after-read-no-call:focus': '11dbfb9f75e53cc7723847cdc05a1d6b4949c3c773a0d9d23052d01e654c724d',
  'link/game/after-read-idea:user': '3026975020cf533ac6f1424c33534000fa442d090a4be8fba4433adcc5420dff',
  'link/game/after-read-idea:focus': '10b9a015325a4080383ff56553278973fa1095f9d10aadf2fcbff335fefa532f',
  'fill/game/CEG-after-read-one-company:user': '85c508120671107ff51fc13a236ec85e710ebc5978e31b26557876eda6186ee8',
  'fill/game/CEG-after-read-one-company:focus': 'd75ae5b4af1a85ecd3bda39f404c67e37e9454dcc83349c4277868801503cb8c',
  // beta task 1.5, session 2 (review DWC-14): main's retry/game/CEG-reopened pins, copied
  'retry/game/CEG-after-read-one-company-reopened:user': '3b4dd8ccb39a09021c744bdf23fb45852a5c1924b86c56f44ab54b773911bad2',
  'retry/game/CEG-after-read-one-company-reopened:focus': '3431b0764b631c941275a49edc4d825a99ff8d573f2568e38025e708e5450d56',
  // the review's lens D, D6: main's retry/research/GLW-reopened pins, copied
  'retry/research/GLW-after-read-one-company-reopened:user': 'a92ddb49c3300b52994ec542bd9cf40a3f73c91304d42821f377f011226e0992',
  'retry/research/GLW-after-read-one-company-reopened:focus': '046e648e2bd99dd36dcec047189fc23b8509655848fd7794d7a5b9d4025a84f5',
};

/**
 * Beta task 1.5: the new prompts' SHA-256, taken on this branch (claude/direction-way-in) — its own baseline, not main's.
 * The area step's seven rows (its four system prompts, its two search texts, its schema) were taken again on
 * claude/offered-directions-area-fix for the area step's words version 2 (the plan's ruling, 24 Dec 2026: the step asks
 * for the area's companies, no longer for who sells into the area). That is the new words version and the ruling a moved
 * pin needs. The read step's three rows and the area step's two user messages are the bytes they were. The area words
 * themselves are held as text in formPrompt.area.test.js.
 */
const NEW_PINS = {
  'system:read': '7fc3f8a2a14cfb78963a665d6fa512739fca4f7d0f6b2685d616d24e185d761f',
  'read:user': '769db23b8b89bd5be96d5ea536347bf2bb1e44d309409f9a29f06e8cc3c45bfa',
  'system:area/game/no-partner': '60159a36713703a90ef4aa07fa17a689320bb99eea0deca800505e75ab8e6ea8',
  'system:area/game/Atlas': '160100da9aeed3ce125204f7dbba04b629ad09791cfcb6a8a8bee58688f0a14a',
  'system:area/research/no-partner': '1a0a6a2d240d0ccf4c58e16bdbdd81a139fc84d2b538d9b9345fd6fe584b7327',
  'system:area/research/Atlas': '1efc70aa5417d19f734ddc40741ec60724f7e0658bd68140c59d993deacfee9a',
  // the area's message and search words read no list, so the two lists send the same words
  'area/game:user': '359bdef5313d68dac04c7cec9694103a254987563f19edcd50e00df09a413bbe',
  'area/game:focus': 'f05ce642551e83eaa3e99031f7df9b13baef2aca1acc3c01c05ecc605fe52dee',
  'area/research:user': '359bdef5313d68dac04c7cec9694103a254987563f19edcd50e00df09a413bbe',
  'area/research:focus': 'f05ce642551e83eaa3e99031f7df9b13baef2aca1acc3c01c05ecc605fe52dee',
  'schema:read': '0a8faaa7bd22ba1ae540a7f0d6a82fbe03ae58fe72f16f111cac70e09b098b07',
  'schema:area': '9bfc72f0da8b76f5235da56d18d8b795cdaded53a64435bc323c720d7a139e1e',
};

function computed() {
  const out = {};
  for (const kind of ['find', 'link', 'fill', 'retry']) {
    for (const [list, universe] of [['game', gameUniverse], ['research', RESEARCH_SESSION_UNIVERSE]]) {
      for (const partnerName of [null, 'Atlas']) out[`system:${kind}/${list}/${partnerName ?? 'no-partner'}`] = sha(buildFormSystemPrompt({ kind, partnerName, universe }));
    }
    out[`schema:${kind}`] = sha(JSON.stringify(FORM_SCHEMAS[kind]));
  }
  for (const [name, text] of Object.entries(messages())) out[name] = sha(text);
  return out;
}

describe('rule 3: the form\'s prompt words stay as they were on main', () => {
  const now = computed();
  if (process.env.PRINT_FORM_PROMPT_PINS === '1') console.log(JSON.stringify(now, null, 2));
  it('every pinned text is computed, and nothing new is unpinned', () => {
    expect(Object.keys(now).sort()).toEqual(Object.keys(PINS).sort());
  });
  it.each(Object.keys(PINS))('%s', (name) => {
    expect(now[name]).toBe(PINS[name]);
  });
  it('the reopened fixtures ask the peers again: a map peer added before the form is final would change these words', () => {
    // the guard has teeth only if the peers being open or filled changes a pinned text (formPrompt.js: the open parts
    // line and the fill's search words)
    const f = reopened('CEG', gameUniverse);
    const filled = { ...f, fields: { ...f.fields, peers: { ...f.fields.peers, state: 'filled', reason: null, items: [{ symbol: 'MSFT', name: 'Microsoft Corporation', relation: 'customer' }] } } };
    const userOf = (form) => renderFormUser({ kind: 'fill', observation: OBS, form, findings: FINDINGS, items: ITEMS, universe: gameUniverse, stepsLeft: 3, open: openFieldsOf(form) });
    expect(openFieldsOf(f)).toContain('peers');
    expect(userOf(filled)).not.toBe(userOf(f));
  });
  it('FORM_WORDS_VERSION stays 3', () => {
    expect(FORM_WORDS_VERSION).toBe(3);
  });
  it('beta task 1.5: the after-read rows copy main\'s pins; a form after its read leaves the route the steps left main\'s form leaves', () => {
    const copies = {
      'find/game/after-read-idea': 'find/game', 'find/research/after-read-idea': 'find/research', 'find/game/after-read-failed': 'find/game',
      'find/research/after-read-no-call': 'find/research', 'link/game/after-read-idea': 'link/game', 'fill/game/CEG-after-read-one-company': 'fill/game/CEG',
      'retry/game/CEG-after-read-one-company-reopened': 'retry/game/CEG-reopened',
      'retry/research/GLW-after-read-one-company-reopened': 'retry/research/GLW-reopened',
    };
    for (const [row, of] of Object.entries(copies)) for (const part of ['user', 'focus']) expect(PINS[`${row}:${part}`], row).toBe(PINS[`${of}:${part}`]);
    expect(stepsLeftOf(afterRead(OBS, readAnswer('idea'), gameUniverse))).toBe(stepsLeftOf(sentence(gameUniverse)));
    expect(stepsLeftOf(afterRead(OBS, readAnswer('one_company', { company: { name: 'Constellation Energy', symbol: 'CEG' } }), gameUniverse))).toBe(stepsLeftOf(ticker('CEG', gameUniverse)));
  });
});

describe('beta task 1.5: the new prompts\' words (this branch\'s own baseline)', () => {
  const now = Object.fromEntries(Object.entries(newPrompts()).map(([k, v]) => [k, sha(v)]));
  if (process.env.PRINT_FORM_PROMPT_PINS === '1') console.log(JSON.stringify(now, null, 2));
  it('every new text is pinned', () => {
    expect(Object.keys(now).sort()).toEqual(Object.keys(NEW_PINS).sort());
  });
  it.each(Object.keys(NEW_PINS))('%s', (name) => {
    expect(now[name]).toBe(NEW_PINS[name]);
  });
});
