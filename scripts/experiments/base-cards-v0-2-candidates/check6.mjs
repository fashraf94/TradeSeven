// scripts/experiments/base-cards-v0-2-candidates/check6.mjs
//
// Two v0.2 candidates for the base cards — ONE CHECK ON THE LAST RUN, BEFORE THE NEW FETCH (prompt §6). No request.
//
// Three stop sales in the ten-session replay's readable file were made 4.5% to 6% above the prior night's close: ABBV
// sold 22 Jun, CHTR sold 2 Sep and EQIX sold 23 Nov. From the replay's own saved bars (its git-ignored run folder), this
// prints, for each sale: the trades sold there; the raw daily rows of the session before the stop close, the stop close
// and the sale session; and the 5-minute bars from 9:30 to 10:00 on the sale morning. Then three cross-checks, each a
// comparison of two saved sources, never a new price:
//   the close   the daily row's raw close on the stop-close session against that session's last regular 5-minute bar
//   the sale    the sale price against the 9:55 bar's close (the first window, prices.mjs firstWindowPrice), and the
//               sale session's daily open against its 9:30 bar's open; the daily row's low and high must bracket it
//   the basis   adjusted_close ÷ close on each daily row printed (a corporate action between the rows shows as a step)
//
// USAGE: node scripts/experiments/base-cards-v0-2-candidates/check6.mjs

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { firstWindowPrice } from '../base-cards-first-measurement/prices.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const REPLAY_RUN = 'C:/Users/fashr/portfolio-duel/.claude/worktrees/base-cards-ten-session-replay-5ccaab/scripts/output/base-cards-ten-session-replay/run-20261204';
export const SALES = Object.freeze([
  Object.freeze({ symbol: 'ABBV', sale: '2026-06-22' }),
  Object.freeze({ symbol: 'CHTR', sale: '2026-09-02' }),
  Object.freeze({ symbol: 'EQIX', sale: '2026-11-23' }),
]);

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const etTime = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
const money = (v) => (typeof v === 'number' ? v.toFixed(4) : '–');

/** The check for one sale, as lines of text. Pure over the saved files' contents. */
export function checkSale({ symbol, sale, trades, daily, candles }) {
  const lines = [`## ${symbol}, sold ${sale}`, ''];
  const mine = Object.entries(trades).filter(([k, t]) => k.endsWith(`|${symbol}`) && t.status === 'finished' && t.exit.kind === 'stop' && t.exit.session === sale);
  if (mine.length === 0) return { lines: [...lines, 'No stop sale of this stock on this session in the replay\'s trades.', ''], verdicts: null };
  const trigger = mine[0][1].exit.trigger.session;
  const before = getSessionForDate(trigger)?.previousEtDate;
  for (const [k, t] of mine) lines.push(`- trade ${k}: fill ${money(t.fill)}, stop ${money(t.S)}, closed below it on ${t.exit.trigger.session} (session ${t.exit.trigger.n}), sold ${t.exit.session} at ${t.exit.moment} ${money(t.exit.price)}`);
  lines.push('', '| Date | Open | High | Low | Close (raw) | Adjusted close | Adjusted ÷ raw | Volume |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
  const byDate = Object.fromEntries(daily.map((r) => [r.date, r]));
  for (const d of [before, trigger, sale]) {
    const r = byDate[d];
    lines.push(r ? `| ${d} | ${r.open} | ${r.high} | ${r.low} | ${r.close} | ${r.adjusted_close} | ${(r.adjusted_close / r.close).toFixed(6)} | ${r.volume} |` : `| ${d} | no row | | | | | | |`);
  }
  const saleDay = getSessionForDate(sale);
  const morning = candles.filter((b) => { const ms = barStartMs(b.datetime); return ms >= saleDay.openMs && ms <= saleDay.openMs + 25 * 60_000; });
  lines.push('', `5-minute bars on ${sale}, 9:30 to 10:00 Eastern (each bar stamped by its start):`, '', '| Start (ET) | Open | High | Low | Close | Volume |', '| --- | --- | --- | --- | --- | --- |');
  for (const b of morning) lines.push(`| ${etTime(barStartMs(b.datetime))} | ${b.open} | ${b.high} | ${b.low} | ${b.close} | ${b.volume} |`);
  if (morning.length === 0) lines.push('| none saved | | | | | |');

  const trigDay = getSessionForDate(trigger);
  const lastBar = candles.find((b) => barStartMs(b.datetime) === trigDay.closeMs - 5 * 60_000) ?? null;
  const firstBar = candles.find((b) => barStartMs(b.datetime) === saleDay.openMs) ?? null;
  const fw = firstWindowPrice(candles, sale);
  const price = mine[0][1].exit.price;
  const close = byDate[trigger]?.close ?? null;
  const open = byDate[sale]?.open ?? null;
  const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a / b - 1) < 0.002;
  const verdicts = {
    closeAgrees: near(close, lastBar?.close), lastBarClose: lastBar?.close ?? null, dailyClose: close,
    saleIsFirstWindow: fw !== null && fw === price, firstWindow: fw, salePrice: price,
    openAgrees: near(open, firstBar?.open), dailyOpen: open, firstBarOpen: firstBar?.open ?? null,
    // The daily open is the opening auction's print; the 9:30 bar's open is the feed's first trade. When they differ,
    // the auction's print should still lie inside that first bar's low and high. Compared at the cent: the feed carries
    // float tails (ABBV's 9:30 low 221.940002 is the daily open 221.94).
    openInsideFirstBar: typeof open === 'number' && firstBar ? open >= firstBar.low - 0.005 && open <= firstBar.high + 0.005 : null,
    saleInsideDayRange: typeof price === 'number' && byDate[sale] ? price >= byDate[sale].low && price <= byDate[sale].high : null,
    gapFromClose: typeof price === 'number' && typeof close === 'number' ? price / close - 1 : null,
    basisSteady: [before, trigger, sale].every((d) => byDate[d]) && Math.abs((byDate[sale].adjusted_close / byDate[sale].close) / (byDate[before].adjusted_close / byDate[before].close) - 1) < 0.01,
  };
  lines.push('', `- **The close:** daily raw close on ${trigger} ${money(close)}; that session's last regular 5-minute bar (15:55) closed ${money(verdicts.lastBarClose)}: ${verdicts.closeAgrees ? 'they agree (within 0.2%)' : 'they DISAGREE'}.`);
  lines.push(`- **The sale:** ${money(price)} against the 9:55 bar's close ${money(fw)}: ${verdicts.saleIsFirstWindow ? 'the same price' : 'NOT the same'}. The daily open ${money(open)} against the 9:30 bar's open ${money(verdicts.firstBarOpen)}: ${verdicts.openAgrees ? 'they agree (within 0.2%)' : 'they DISAGREE'}; the daily open inside the 9:30 bar's low and high: ${verdicts.openInsideFirstBar}. The sale inside the sale day's low and high: ${verdicts.saleInsideDayRange}.`);
  lines.push(`- **The gap:** the sale was ${(100 * verdicts.gapFromClose).toFixed(2)}% from the stop close. Adjusted ÷ raw is ${verdicts.basisSteady ? 'steady across the three rows (no corporate action between them)' : 'NOT steady across the three rows'}.`, '');
  return { lines, verdicts };
}

function main() {
  const out = ['# §6: three stop sales from the ten-session replay, checked on its saved bars', '', `Source: ${REPLAY_RUN} (no request made).`, ''];
  const tradesFile = path.join(REPLAY_RUN, 'trades.json');
  if (!existsSync(tradesFile)) { console.log(`The replay's saved output is not at ${REPLAY_RUN}: nothing to check.`); return; }
  const trades = readJson(tradesFile);
  const summary = {};
  for (const { symbol, sale } of SALES) {
    const df = path.join(REPLAY_RUN, 'daily', 'bars', `${symbol}.json`);
    const cf = path.join(REPLAY_RUN, 'intraday', 'bars', `${symbol}.json`);
    if (!existsSync(df) || !existsSync(cf)) { out.push(`## ${symbol}`, '', 'The saved bars are not there.', ''); continue; }
    const r = checkSale({ symbol, sale, trades, daily: readJson(df).payload, candles: readJson(cf).payload });
    out.push(...r.lines);
    summary[symbol] = r.verdicts;
  }
  const text = out.join('\n');
  console.log(text);
  const rel = 'scripts/output/base-cards-v0-2-candidates/check6';
  if (spawnSync('git', ['check-ignore', '-q', `${rel}/CHECK6.md`], { cwd: PROJECT_ROOT }).status !== 0) { console.error('the output folder is not ignored by git: nothing written'); process.exit(1); }
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'CHECK6.md'), `${text}\n`);
  writeFileSync(path.join(dir, 'check6.json'), `${JSON.stringify(summary, null, 1)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
