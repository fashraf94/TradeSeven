// src/flagship/__fixtures__/real.js
//
// A REAL WEEK FOR A TEST, on made-up prices (feed.js) that come in by hand
// instead of one request after the other (../real/prices.js does that).

import { readBars, readDays } from '../real/answers.js';
import { createRealGame } from '../real/realGame.js';
import { SYMBOLS } from '../real/realWeek.js';
import { weekSessions } from '../week.js';
import { madeUpFeed } from './feed.js';
import { NOW } from './route.js';

/** The last whole week before the made-up moment the feeds are asked at, five days long. */
export const WEEK = weekSessions('2026-12-14');

/**
 * A stand-in for ../real/prices.js whose answers come in when the test says so.
 * `days` and `bars` may change what is read: (symbol, rows) => other rows.
 */
export function byHand({ feed = madeUpFeed({ now: NOW }), ...changes } = {}) {
  const read = { days: (s) => readDays(feed.answerTo(`/x?symbol=${s}&timeframe=1d&days=400`).body), bars: (s) => readBars(feed.answerTo(`/x?symbol=${s}&timeframe=30m&days=20`).body) };
  const all = (what) => new Map(SYMBOLS.map((s) => { const rows = read[what](s); return [s, changes[what]?.(s, rows) ?? rows]; }));
  const none = { done: 0, of: 100, days: null, bars: null, left: 125_000, stoppedAt: null };
  let now = none, days, bars;
  return {
    snapshot: () => now,
    some: (done) => { now = { ...now, done, left: 125_000 - (done % 50) * 2500 }; },
    days: () => { now = { ...none, done: 50, days: days ??= all('days') }; },
    bars: () => { now = { ...none, done: 100, left: 0, days: days ??= all('days'), bars: bars ??= all('bars') }; },
    stop: () => { now = { ...now, stoppedAt: 'DECK' }; },
  };
}

/** A real week on its first morning, with every price there and the draft left to the teams. */
export function firstMorning({ feed, week = WEEK, loadout, calm = true } = {}) {
  const prices = byHand({ feed });
  prices.bars();
  const game = createRealGame({ week, prices, loadout, calm }), { act } = game, now = () => game.snapshot();
  game.subscribe(() => {});
  act.enterDraft();
  act.toWeek();
  return { game, act, now };
}
