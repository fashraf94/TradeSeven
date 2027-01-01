// src/components/Flagship/words.js
//
// How the game writes numbers, days and places. One way for each, so the same
// number never reads two ways on two screens.

import { BAGGER_TIERS, BUST_TIERS, CONVICTION_MULTIPLIERS } from '../../constants/baggerBombScoring';
import { PLACES } from '../../flagship/rules.js';

export const DAYS = Object.freeze(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
export const SHORT = Object.freeze(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

const MINUS = '\u2212';
/** Points somebody made or lost: +58, −30, 0. */
export const signed = (n) => `${n > 0 ? '+' : n < 0 ? MINUS : ''}${Math.abs(n).toLocaleString('en-US')}`;
/** A score: 124, −8. */
export const score = (n) => `${n < 0 ? MINUS : ''}${Math.abs(n).toLocaleString('en-US')}`;
/** A move, one decimal: +2.9%, −0.5%, 0.0%. */
export const percent = (n) => { const tenths = Math.round((n + Math.sign(n) * 1e-9) * 10) / 10; return `${tenths > 0 ? '+' : tenths < 0 ? MINUS : ''}${Math.abs(tenths).toFixed(1)}%`; };
/** One for all: making a new one for every price took longer than everything else a screen works out. */
const CENTS = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (n) => `$${CENTS.format(n)}`;

const NEW_YORK = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
/** A moment in the market's own time: 2:00 PM. */
export const marketTime = (ms) => NEW_YORK.format(ms).replace(/\u202f/g, ' ');

/** The same without AM or PM, where the day and its hours are plain: Mon 2:00. */
export const shortTime = (ms) => marketTime(ms).replace(/ [AP]M$/, '');

/** A place in the lineup by number: Star, Core, Support. */
export const placeName = (place) => `${PLACES[place][0].toUpperCase()}${PLACES[place].slice(1)}`;
/** What a place multiplies: 2x, 1.5x, 1x. */
export const placeTimes = (place) => `${CONVICTION_MULTIPLIERS[PLACES[place]]}x`;

/** The bombs on the way up and down, nearest first, each with what it adds. */
const named = (tier) => Object.freeze({ at: tier.multiplier, name: tier.label, points: tier.points, emoji: tier.emoji });
export const BOMBS = Object.freeze(BAGGER_TIERS.map(named));
export const BUSTS = Object.freeze(BUST_TIERS.map(named));

/** What a stock's chart looks like: the full line, and the short one for a small card. */
export const SETUPS = Object.freeze({
  up: { line: 'Uptrend holding', short: 'Climbing' },
  turning: { line: 'Pullback, turning up', short: 'Turning up' },
  breakout: { line: 'Breaking out', short: 'Breaking out' },
  sideways: { line: 'Going sideways', short: 'Sideways' },
  falling: { line: 'Still falling', short: 'Falling' },
});

/** Who likes a stock, for a screen reader: the lists show it as two dots. */
export const likedText = ({ shadow, coach }) => (shadow && coach ? ', both like it' : shadow ? ', Shadow likes it' : coach ? ', Coach likes it' : '');

/** 'a', 'a and b', 'a, b and c'. */
export const listOf = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
