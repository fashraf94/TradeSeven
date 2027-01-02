// src/components/Flagship/words.js
//
// How the game writes numbers, days and places. One way for each, so the same
// number never reads two ways on two screens.

import { BAGGER_TIERS, BUST_TIERS, CONVICTION_MULTIPLIERS } from '../../constants/baggerBombScoring';
import { PLACES } from '../../flagship/rules.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/**
 * A day of the week by its number in it: 'Monday'. It goes by the day's own date, because a week with a holiday does not
 * start on a Monday, or misses a day. Empty for a day the week does not have.
 */
export const dayName = (facts, d) => { const date = facts.dateOf(d); return date ? WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()] : ''; };
/** The same in three letters: 'Mon'. */
export const shortDay = (facts, d) => dayName(facts, d).slice(0, 3);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A day of a chart: 'Jan 14', and 'Friday' for the newest one, `last`. Both are dates, 2027-01-14. */
export const chartDay = (date, last) => (date === last ? WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()] : `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8))}`);
/** A week by its first and its last day: 'Dec 14 to 18', 'Mar 30 to Apr 3'. */
export const weekName = (week) => { const [from, to] = [week[0], week[week.length - 1]].map(({ date }) => chartDay(date)); return `${from} to ${to.startsWith(from.slice(0, 3)) ? to.slice(4) : to}`; };
/** How long something still takes, in words: 'in about 2 minutes'. */
export const inAbout = (ms) => { const minutes = Math.round(ms / 60_000); return minutes > 1 ? `in about ${minutes} minutes` : ms > 30_000 ? 'in about a minute' : 'in a few seconds'; };
const DAY_MS = 86_400_000;
/** When the market is open again after a day: 'tomorrow', or 'on Friday' when a day without trading lies between. Empty after the last day of the week. */
export const whenNext = (facts, d) => { const next = facts.dateOf(d + 1); return !next ? '' : Date.parse(next) - Date.parse(facts.dateOf(d)) === DAY_MS ? 'tomorrow' : `on ${dayName(facts, d + 1)}`; };

const MINUS = '\u2212', NONE = '\u2013';
/** Points somebody made or lost: +58, −30, 0. */
export const signed = (n) => `${n > 0 ? '+' : n < 0 ? MINUS : ''}${Math.abs(n).toLocaleString('en-US')}`;
/** The same in a sentence: +58 points, −1 point. */
export const inPoints = (n) => `${signed(n)} ${Math.abs(n) === 1 ? 'point' : 'points'}`;
/** A score: 124, −8. */
export const score = (n) => `${n < 0 ? MINUS : ''}${Math.abs(n).toLocaleString('en-US')}`;
const tenthsOf = (n) => Math.round((n + Math.sign(n) * 1e-9) * 10) / 10;
/** A move, one decimal: +2.9%, −0.5%, 0.0%. A dash when there is none. */
export const percent = (n) => { const t = Number.isFinite(n) ? tenthsOf(n) : null; return t === null ? NONE : `${t > 0 ? '+' : t < 0 ? MINUS : ''}${Math.abs(t).toFixed(1)}%`; };
/** How far a stock moves on a normal day, in percent. No number (NaN) while nobody has worked that out. */
export const normalOf = ({ normalDayPct: n }) => (Number.isFinite(n) ? n : NaN);
/** The same in words: 3.2%, or nothing. */
export const usualDay = (stock) => { const n = normalOf(stock); return n ? `${n.toFixed(1)}%` : ''; };
/** Which way a move goes, as it is written: 1, -1, or 0 for one that reads 0.0% or is not there. What a screen colors goes by this. */
export const wayOf = (n) => (Number.isFinite(n) ? Math.sign(tenthsOf(n)) || 0 : 0);
/** One for all: making a new one for every price took longer than everything else a screen works out. */
const CENTS = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** A price, and a dash when there is none yet. */
export const money = (n) => (Number.isFinite(n) ? `$${CENTS.format(n)}` : NONE);

const NEW_YORK = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
/** A moment in the market's own time: 2:00 PM. */
export const marketTime = (ms) => NEW_YORK.format(ms).replace(/\u202f/g, ' ');

/** The same without AM or PM, where the day and its hours are plain: 2:00. */
export const shortTime = (ms) => marketTime(ms).replace(/ [AP]M$/, '');
const DAY_IN_NEW_YORK = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' });
/** A moment with its day: Mon 2:00. */
export const dayAndTime = (ms) => `${DAY_IN_NEW_YORK.format(ms)} ${shortTime(ms)}`;

/** A place in the lineup by number: Star, Core, Support. */
export const placeName = (place) => `${PLACES[place][0].toUpperCase()}${PLACES[place].slice(1)}`;
/** What a place multiplies: 2x, 1.5x, 1x. */
export const placeTimes = (place) => `${CONVICTION_MULTIPLIERS[PLACES[place]]}x`;

/** The bombs on the way up and down, nearest first, each with what it adds. */
const named = (tier) => Object.freeze({ at: tier.multiplier, name: tier.label, points: tier.points, emoji: tier.emoji });
export const BOMBS = Object.freeze(BAGGER_TIERS.map(named));
export const BUSTS = Object.freeze(BUST_TIERS.map(named));

/** What a stock's chart looks like: the full line, and the short one for a small card. */
const SETUPS = Object.freeze({
  up: { line: 'Uptrend holding', short: 'Climbing' },
  turning: { line: 'Pullback, turning up', short: 'Turning up' },
  breakout: { line: 'Breaking out', short: 'Breaking out' },
  sideways: { line: 'Going sideways', short: 'Sideways' },
  falling: { line: 'Still falling', short: 'Falling' },
  bounce: { line: 'Up after a long fall', short: 'Bouncing' },
});
/** The same for a stock as it stands now (facts.looks). Nothing for a chart that nobody has read yet. */
export const chartWords = (facts, symbol, size = 'line') => SETUPS[facts.looks(symbol)]?.[size] ?? '';

/** Whole sentences, one after the other. One that is not there leaves no gap. */
export const sentences = (...list) => list.filter(Boolean).join(' ');

/** Whose something is: "Maya's", "Steady Hands'". */
export const whose = (name) => `${name}'${name.endsWith('s') ? '' : 's'}`;

/** A company's name; nothing when it has none of its own, or the same as its symbol. */
export const nameOf = ({ symbol, name }) => (name && name !== symbol ? name : '');

/** Everything there is to say about one row, for a screen reader. What is not there leaves no gap. */
export const commas = (...list) => list.filter(Boolean).join(', ');

/** Who likes a stock, for a screen reader: the lists show it as two dots. */
export const likedText = ({ shadow, coach }) => (shadow && coach ? ', both like it' : shadow ? ', Shadow likes it' : coach ? ', Coach likes it' : '');

/** 'a', 'a and b', 'a, b and c'. */
export const listOf = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
