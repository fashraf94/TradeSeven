// src/flagship/solo/scouting.js
//
// WHAT THE TEAM ANSWERS when the player asks about the free agents. Both agents
// look through all of them and each names one; the others follow in the order
// that fits the question. The second half of an answer is one of the player's
// own stocks, played bolder or safer, where its chart has a pattern for that. In
// the real game the server answers.

/** Highest first. Two that come out even go by name, so a rounding error in the last digit never decides a place. */
export const bestFirst = (list, of) => list.slice().sort((a, b) => Math.round((of(b) - of(a)) * 1e6) || a.localeCompare(b));

/** What each question looks for: how bold its plans are, which stocks fit it by their usual day, and how much a point of that day counts for or against. A chart with a pattern for such a plan comes before all of that. */
const LOOKS_FOR = Object.freeze({
  up: { style: 'bold', suits: (usual) => usual >= 3.4, order: 8, pick: 5 },
  safe: { style: 'safe', suits: (usual) => usual <= 2.5, order: -8, pick: -5 },
});
/** How bold the plans are that a question brings up; null when it does not ask for that. */
export const styleAsked = (question) => LOOKS_FOR[question]?.style ?? null;
/** For these the picks come from the four stocks that answer the question best. */
const SHORT_LIST = 4;

/** The two answers for one week's stocks; `stockOf` gives one of them. */
export function scoutingOf({ stockOf }) {
  const usualDay = (symbol) => stockOf(symbol).normalDayPct;

  /**
   * @param {Object} o
   * @param {'up'|'safe'|'beat'|'fit'|'move'|null} o.question  how can we catch up, how can we protect our lead, who beats
   *   ours, who fits us, who is moving; null when the team has no signing left
   * @param {Array<{ symbol: string, shadow: number, coach: number }>} o.free  every free agent, as each agent rates it
   * @param {(symbol: string) => boolean} o.likes  does the coach like it
   * @param {(symbol: string) => boolean} o.fits   is it in the player's direction
   * @param {(symbol: string) => number} o.pace    how fast it is moving
   * @param {(symbol: string, style: string) => boolean} o.shows  has its chart a pattern for a plan that bold
   * @returns {{ asks: string, pool: string[], shadow: string, coach: string, ready: string[] }}
   *   `asks` is the question answered: 'none' when nothing free fits, 'all' when there was none. `ready` are the stocks
   *   that come with a plan; any other gets one when the player asks for it.
   */
  function scout({ question, free, likes, fits, pace, shows }) {
    const rated = new Map(free.map((f) => [f.symbol, f])), all = free.map((f) => f.symbol), inDirection = all.filter(fits);
    const asks = question === 'fit' && !inDirection.length ? 'none' : question ?? 'all', wants = LOOKS_FOR[asks];
    const both = (symbol) => rated.get(symbol).shadow + rated.get(symbol).coach;
    const order = wants ? (symbol) => (shows(symbol, wants.style) ? 1000 : 0) + (wants.suits(usualDay(symbol)) ? 300 : 0) + both(symbol) + usualDay(symbol) * wants.order
      : asks === 'move' ? (symbol) => pace(symbol) * 1000 + rated.get(symbol).shadow : asks === 'all' ? (symbol) => rated.get(symbol).shadow : both;
    const pool = bestFirst(asks === 'fit' ? inDirection : all, order), near = wants || asks === 'move' ? pool.slice(0, SHORT_LIST) : pool, tilt = wants?.pick ?? 0;
    const shadow = bestFirst(near, (symbol) => rated.get(symbol).shadow + usualDay(symbol) * tilt)[0];
    const coach = bestFirst(near, (symbol) => rated.get(symbol).coach + usualDay(symbol) * tilt + (likes(symbol) ? 60 : 0))[0];
    return { asks, pool, shadow, coach, ready: [...new Set([...pool.slice(0, SHORT_LIST), shadow, coach])] };
  }

  /**
   * One of our own instead, with a bolder or a safer plan: Shadow names one it knows, the coach one it likes. Neither names
   * one whose chart has no pattern for such a plan: the score alone is no reason for it.
   * @param {Object} o
   * @param {string} o.question 'up' or 'safe'; the others have no such answer
   * @param {string[]} o.lineup the next lineup that can still change
   * @param {(symbol: string, place: number, style?: string) => { works: number, fails: number }} o.worth  what its plan pays; without a style, as bold as it came
   * @param {(symbol: string) => boolean} o.studied
   * @param {(symbol: string) => boolean} o.likes
   * @param {(symbol: string, style: string) => boolean} o.shows  has its chart a pattern for a plan that bold
   * @param {(symbol: string, place: number) => boolean} [o.runs]  can its plan still change, and would that be a change
   * @returns {Array<{ symbol: string, by: 'shadow'|'coach', style: string }>}
   */
  function playOurs({ question, lineup, worth, studied, likes, shows, runs = () => true }) {
    const style = styleAsked(question);
    if (!style) return [];
    const up = question === 'up';
    const gain = (symbol) => {
      const place = lineup.indexOf(symbol), was = worth(symbol, place), now = worth(symbol, place, style);
      return up ? now.works - was.works + (now.fails - was.fails) * 0.4 : now.fails - was.fails - (was.works - now.works) * 0.15;
    };
    const open = lineup.filter((symbol, place) => runs(symbol, place) && shows(symbol, style));
    const shadow = bestFirst(open.filter((symbol) => studied(symbol) && (!up || stockOf(symbol).setup !== 'falling')), gain)[0];
    const coach = bestFirst(open.filter((symbol) => symbol !== shadow && (!up || likes(symbol))), gain)[0];
    return [{ symbol: shadow, by: 'shadow', style }, { symbol: coach, by: 'coach', style }].filter((o) => o.symbol);
  }

  return { scout, playOurs };
}
