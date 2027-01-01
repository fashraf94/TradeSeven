// src/components/Flagship/model/spokenModel.js
//
// WHAT A SCREEN READER SAYS BY ITSELF: what the player has just done, that a
// day began or ended, that the two need them, and what came up after a tap or a
// question. Each of those once, whatever else is open. The numbers of a day
// that runs change every half hour, and nobody wants to hear all of those.

import { tappedNow } from '../uiState';
import { nameOf, sentences } from '../words';
import { aboutModel, aboutWhom } from './aboutModel';
import { splitLine, tieModel } from './checkModel';
import { headOf as draftHead, turnOf } from './draftModel';
import { freeHero, freeLine, freeModel, nightLine } from './freeModel';
import { huddleModel, weekHead, weekMoment } from './huddleModel';
import { lineupModel } from './lineupModel';
import { pageModel } from './pageModel';
import { sheetModel } from './sheetModel';

const headline = ({ title, line }) => `${title}. ${line}`;
/** Both agents, in the words on the screen: once there is no signing left they give no verdict on one. */
const both = ({ shadow, coach }) => sentences(...[['Shadow', shadow], ['Coach', coach]].flatMap(([name, { verdict, line }]) => (verdict ? [`${name}: ${verdict}.`, line] : [`${name}: ${line}`])));
const named = (facts, symbol) => nameOf(facts.stock(symbol)) || symbol;
const WRITING = 'They are writing a plan.';
const NOTHING = Object.freeze({ key: '', say: () => '' });

/** The stock the two talk about: on a phone the one on its sheet or on the free agents' card, on a wide screen the one in the Huddle. */
function onStock(facts, ui, docked, tapped) {
  const hero = ui.tab === 'free' ? freeHero(facts, ui) : null, whom = docked ? aboutWhom(facts, ui, tapped) : tapped || (hero && { symbol: hero, side: 'free', how: 'card' });
  if (!whom) return NOTHING;
  const { symbol, side } = whom, free = side === 'free', writing = facts.state.writing[symbol];
  const voices = () => (docked ? aboutModel(facts, ui, whom) : free ? freeModel(facts, ui).card : sheetModel(facts, whom, facts.day));
  return { key: `${symbol} ${writing ? 'writing' : free ? facts.question : ''}`, say: () => (writing ? WRITING : `${named(facts, symbol)}. ${both(voices())}`) };
}

/**
 * Everything there is to say something about. Each has a `key`, which is another one as soon as there is news, and the
 * words. The order counts: what the player did goes before the week, and the week before what came up on the screen.
 */
const TOPICS = Object.freeze({
  /** The player's own turn in the draft, for the page that lies over the board: the board says it itself. */
  turn: (facts) => { const turn = turnOf(facts); return turn.mine ? { key: `${turn.pick}`, say: () => headline(draftHead(facts, turn)) } : NOTHING; },
  /** A new stock on the team, in the words of its card. */
  signed: (facts, ui) => (!facts.signed ? NOTHING : { key: facts.signed.symbol, say: () => { const { symbol, head, joined } = freeModel(facts, ui).card; return `${head.text}: ${named(facts, symbol)}. ${joined.line} Shadow: ${freeLine(facts, ui).text}`; } }),
  /** A night the player asked Shadow to spend on a stock. */
  study: (facts) => { const asked = Object.keys(facts.study), symbol = asked[asked.length - 1]; return !symbol ? NOTHING : { key: asked.join(' '), say: () => `${named(facts, symbol)}. ${nightLine(facts, symbol)}` }; },
  /** Where the week stands. Over a stock's page the split is only named, with the button that leads to it. */
  week: (facts, ui) => ({ key: `${weekMoment(facts)} ${facts.day}`, say: () => { const tie = ui.page && tieModel(facts); return tie ? splitLine(tie) : headline(weekHead(facts)); } }),
  /** Another lineup for the day that is still open, or the team's own again. */
  lineup: (facts, ui) => ({ key: (facts.state.lineups[facts.openDay] || []).join(' '), say: () => { const { canTrade, line } = lineupModel(facts, ui); return ui.tab === 'lineup' && canTrade ? line : ''; } }),
  /** A stock's own page takes the keyboard and says its name, so there is only something to say while its plan is written, and once it is. */
  page: (facts, ui, docked, was) => {
    if (!ui.page) return NOTHING;
    const { symbol } = ui.page, writing = `${symbol} writing`, now = facts.state.writing[symbol];
    return { key: now ? writing : symbol, say: () => (now ? WRITING : was?.page === writing ? `${pageModel(facts, symbol, ui).status.text}.` : '') };
  },
  asked: (facts, { question }) => (!question ? NOTHING : { key: question, say: () => both(huddleModel(facts, { question })) }),
  about: (facts, ui, docked, was) => {
    if (ui.page || (ui.huddle && !docked)) return { ...NOTHING, key: was?.about ?? '' }; // it lies under what is open, and was said before that
    const tapped = tappedNow(ui, facts), looking = ui.tab === 'free' && facts.canSign && facts.state.looking;
    if (tapped?.how === 'lift') return { key: `lift ${tapped.symbol}`, say: () => lineupModel(facts, ui).line };
    return looking ? { key: `looking ${facts.question}`, say: () => headline(freeModel(facts, ui).looking) } : onStock(facts, ui, docked, tapped);
  },
});

/** The ones that there are before the week. */
const BEFORE_IT = ['turn', 'page'];

/**
 * @param {boolean} docked the Huddle stands beside the screen and says what both think
 * @param {Object|null} was what this gave last; null = the game has just opened, and only the week is told
 * @returns {{ keys: Object, text: string, by: string }|null} null while nothing is new. Else the keys of now, the first news in words, and the topic it comes from
 */
export function spokenModel(facts, ui, docked, was) {
  const before = was?.keys, now = Object.entries(TOPICS).map(([name, topic]) => ({ name, ...(facts.stage === 'week' || BEFORE_IT.includes(name) ? topic(facts, ui, docked, before) : NOTHING) }));
  const news = now.filter(({ name, key }) => (before ? key !== before[name] : name === 'week'));
  if (was && !news.length) return null;
  const keys = Object.fromEntries(now.map(({ name, key }) => [name, key]));
  for (const { name, say } of news) { const text = say(); if (text) return { keys, text, by: name }; }
  // Something only went away. Its own words go with it, so that they can be said again, and a page that opens or closes ends
  // whatever was said before. All other words stay: somebody may be hearing them just now.
  const over = news.some(({ name }) => name === was?.by || name === 'page');
  return { text: '', by: '', ...(over ? null : was), keys };
}
