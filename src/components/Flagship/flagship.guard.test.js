// src/components/Flagship/flagship.guard.test.js
//
// WHAT KEEPS THE GAME APART from the rest of the app until it is a live one:
//   the boundary  the two folders of the game take only the modules named here from the app, and nothing in the app
//                 takes anything from them but the League screen, and that only when it is asked for
//   the quiet     no call to a server but for a real week's prices, and those from one file and one route; nothing saved,
//                 nothing written to the console, and no way around that
//   the look      every color is a token the app defines (BUILD_RULES §10), no motion of its own (§11), and no style that
//                 reaches the rest of the app
// It reads the files as text, in Node, so it sees what is written plainly. What a color comes to only when it is
// drawn is looked at on every screen the other tests visit (__fixtures__/onScreen.js sound).

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { stripComments } from '../SharedResearch/__fixtures__/sourceText';
import { TOKENS, strangeColors } from './__fixtures__/colors.js';
import { C, GAME_CSS } from './gameStyle.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..', '..', '..');
const rel = (file) => path.relative(REPO, file).split(path.sep).join('/');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(js|jsx|mjs)$/.test(e.name) ? [path.join(dir, e.name)] : []));
const isTest = (file) => /\.test\.|__fixtures__/.test(file);
const SCREENS = 'src/components/Flagship', RULES = 'src/flagship';
const inGame = (name) => name.startsWith(`${SCREENS}/`) || name.startsWith(`${RULES}/`);

const everything = ['src', 'api'].flatMap((dir) => walk(path.join(REPO, dir))).filter((file) => !isTest(file)).map((file) => ({ name: rel(file), text: readFileSync(file, 'utf8') }));
const read = new Map(), codeOf = ({ name, text }) => read.get(name) ?? read.set(name, stripComments(text)).get(name); // each file is read once, however often it is asked for
const game = everything.filter(({ name }) => inGame(name)).map((f) => ({ ...f, code: codeOf(f) }));

/** Every module a file names, as a path from the repo's root (the app's @/ is src/); packages keep their name. One that is worked out while the game runs is called "?". */
function modulesOf(file, { late = true } = {}) {
  const { name } = file, code = codeOf(file), named = [/\bfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*['"]([^'"]+)['"]/g].flatMap((way) => [...code.matchAll(way)].map((m) => m[1]));
  const called = late ? [...code.matchAll(/\b(?:import|require)\s*\(\s*(?:(['"`])([^'"`$]+)\1\s*\))?/g)].map((m) => m[2] ?? '?') : [];
  return [...named, ...called].map((to) => to.replace(/^@\//, 'src/')).map((to) => (to.startsWith('.') ? path.posix.join(path.posix.dirname(name), to) : to).replace(/\.(js|jsx|mjs)$/, ''));
}

/** Every file that is loaded together with one: along each import that is not put off until it is called for. */
function loadedWith(first) {
  const files = new Map(), seen = new Set(), next = [first];
  for (const file of everything) { const name = file.name.replace(/(\/index)?\.(js|jsx|mjs)$/, ''); files.set(name, [...(files.get(name) ?? []), file]); }
  while (next.length) for (const file of files.get(next.pop()) ?? []) if (!seen.has(file.name)) { seen.add(file.name); next.push(...modulesOf(file, { late: false })); }
  return [...seen];
}

describe('the boundary', () => {
  it('takes only these modules from the app, and none of its rules or data by hand', () => {
    expect(game.length).toBeGreaterThan(70);
    const taken = (folder) => [...new Set(game.filter(({ name }) => name.startsWith(`${folder}/`)).flatMap(modulesOf).filter((to) => !inGame(to)))].sort();
    expect(taken(RULES)).toEqual(['src/constants/baggerBombScoring', 'src/utils/baggerBombUtils', 'src/utils/marketCalendar']); // no React, no screen
    expect(taken(SCREENS)).toEqual([
      'framer-motion', 'lucide-react', 'react', 'react-dom',
      'src/components/AgentForm/AgentForm', 'src/components/AgentForm/agentFormSpec',
      // the player of Ideas, used as it is: what it takes as a pattern is drawn by model/replayModel.js
      'src/components/CommandCenter/hub/planChartModel', 'src/components/CommandCenter/hub/planPlayModel', 'src/components/CommandCenter/hub/usePlanPlay', 'src/components/CommandCenter/sections/PlanChart', 'src/components/CommandCenter/sections/PlanPlayer',
      'src/components/Research/ChartRead/ruleMarksPrimitive', 'src/components/Research/StockChart',
      'src/constants/baggerBombScoring', 'src/services/technicalIndicators', 'src/theme/cssTokens',
    ]);
  });

  it('is taken by the League screen alone, and only loaded when it is asked for', () => {
    const takers = everything.filter((f) => !inGame(f.name) && /[Ff]lagship/.test(f.text)).filter((f) => modulesOf(f).some((to) => inGame(`${to}/`) || inGame(to)));
    expect(takers.map((f) => f.name)).toEqual(['src/screens/LeagueScreen.jsx']);
    const { text } = takers[0];
    expect(modulesOf(takers[0]).filter(inGame)).toEqual([`${SCREENS}/FlagshipPreview`]);
    expect(text.match(/components\/Flagship/g)).toHaveLength(1);
    expect(text).toContain("React.lazy(() => import('../components/Flagship/FlagshipPreview'))");
  });

  it('plays a pattern with the player of Ideas in one file, and nothing of it is loaded with the app itself', () => {
    const play = `${SCREENS}/parts/PatternPlay.jsx`;
    expect(game.filter((f) => modulesOf(f).some((to) => to.startsWith('src/components/CommandCenter/'))).map((f) => f.name)).toEqual([play]);
    expect(everything.filter((f) => modulesOf(f).includes(play.replace('.jsx', ''))).map((f) => f.name).filter((name) => !inGame(name))).toEqual([]);
    const app = loadedWith('src/main'); // the main bundle: index.html asks for src/main.jsx, and the build cuts only where an import is put off
    expect(app).toContain('src/App.jsx');
    expect(app.length).toBeGreaterThan(200);
    expect(app.filter(inGame)).toEqual([]);
    expect(loadedWith('src/screens/LeagueScreen').filter(inGame)).toEqual([]); // and not with the League screen either, before ?flagship=1 asks for it
    expect(loadedWith(`${SCREENS}/FlagshipPreview`)).toContain(play); // it does see the way there
  }, 30000);

  it('keeps the rules and the screens free of which week is played: only the choice of weeks knows the sample and the real ones', () => {
    const knows = (week) => game.filter((f) => !f.name.startsWith(`${RULES}/${week}/`) && modulesOf(f).some((to) => to.startsWith(`${RULES}/${week}/`))).map((f) => f.name);
    expect(knows('real')).toEqual([`${SCREENS}/useWeeks.js`]);
    expect(knows('sample')).toEqual([`${SCREENS}/useWeeks.js`, `${RULES}/real/people.js`]);
    expect(modulesOf(game.find((f) => f.name === `${RULES}/real/people.js`)).filter((to) => to.includes('/sample/'))).toEqual([`${RULES}/sample/people`]); // what the player brings along, and no price of the sample's
  });

  it('is made of code alone: no style sheet, which would reach the whole app, and no picture', () => {
    const files = [SCREENS, RULES].flatMap((dir) => readdirSync(path.join(REPO, dir), { recursive: true }).map(String)).filter((name) => /\.\w+$/.test(name));
    expect(files.length).toBeGreaterThan(70);
    expect(files.filter((name) => !/\.jsx?$/.test(name))).toEqual(['__fixtures__/sampleWeek.json']);
  });
});

describe('the quiet', () => {
  const LOUD = /\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bnew Image\b|\baxios\b|localStorage|sessionStorage|indexedDB|\bcaches\b|document\.cookie|firebase|firestore|\bconsole\b|\bdebugger\b/gi;
  /** The one file that may ask, and only for a real week's prices: of the route the app's own charts ask. */
  const ASKS = `${RULES}/real/prices.js`;

  it('calls nobody, saves nothing and logs nothing, but for one call in one file', () => {
    expect(game.flatMap(({ name, code }) => (code.match(LOUD) ?? []).map((word) => `${name}: ${word}`))).toEqual([`${ASKS}: fetch`]);
    expect(game.flatMap(({ name, code }) => (code.match(/\/api\/[\w/-]*|\b(?:https?|wss?):/g) ?? []).map((to) => `${name}: ${to}`))).toEqual([`${ASKS}: /api/stocks/historical`]);
    expect(game.filter((f) => modulesOf(f).includes(ASKS.replace('.js', ''))).map((f) => f.name)).toEqual([`${SCREENS}/useWeeks.js`]); // and what it got goes through the choice of weeks alone
  });

  /** What the words above would not see: files taken by a pattern, a second program, another page, something the browser fetches by itself, a part of the page named by a string, and the app's own style classes. Reading what the address asks for is no way around. */
  const around = (code) => [...code.matchAll(/\bimport\.meta\b|\bclassName\b|\bWorker\b|\bwindow\s*\.\s*open\b|(?<!new URLSearchParams\(window\.)\blocation\b|\b(?:window|document|globalThis|navigator)\s*\[|\bdangerouslySetInnerHTML\b|\beval\s*\(|<(?:img|image|iframe|link|script|video|audio|object|embed|source)\b/g)].map((m) => m[0]);

  it('goes no way around it either', () => {
    expect(game.flatMap(({ name, code }) => around(code).map((way) => `${name}: ${way}`))).toEqual([]);
    const ways = ["import.meta.glob('../../services/*.js', { eager: true })", '<div className="bg-red-500" />', "new Worker(new URL('./x.js'))", "window.open('/')", "window.location.href = '/'", "document['cookie']", '<img src="/api/x" />', '<iframe src="/" />', '<link rel="stylesheet" href="x" />'];
    expect(ways.filter((code) => around(code).length !== 1)).toEqual([]); // it does see them
  });
});

describe('the look', () => {
  /** What the rules of a style sheet are for, without its moves and the sizes of a screen around them. */
  const reaches = (css) => css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').replace(/@media[^{]*\{/g, '').match(/[^{}]+(?=\{)/g).flatMap((rule) => rule.split(/,(?![^(]*\))/)).map((part) => part.trim()).filter(Boolean);

  it('reaches nothing outside the game with a style, but the one button the preview puts away', () => {
    const sheets = game.flatMap(({ name, code }) => [...code.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => `${name.split('/').pop()}: ${m[1]}`));
    expect(sheets.sort()).toEqual(['FlagshipGame.jsx: {GAME_CSS}', 'FlagshipPreview.jsx: {NO_BUG_BUTTON}']);
    expect(reaches(GAME_CSS).length).toBeGreaterThan(10);
    expect(reaches(GAME_CSS).filter((rule) => !rule.startsWith('[data-flagship]'))).toEqual([]);
    expect([...GAME_CSS.matchAll(/@keyframes\s+(\S+)/g)].map((m) => m[1]).filter((name) => !name.startsWith('fg-'))).toEqual([]); // the name of a move counts for the whole page too
    const [, hides] = /NO_BUG_BUTTON = '([^']*)'/.exec(game.find(({ name }) => name === `${SCREENS}/FlagshipPreview.jsx`).code);
    expect(reaches(hides)).toEqual(['button[aria-label="Report a bug"]']);
    expect(reaches('[data-flagship] a, body { margin: 0 } @media (max-width: 9px) { p { color: inherit } }')).toEqual(['[data-flagship] a', 'body', 'p']); // it does see them
  });

  it('asks gameStyle.js for no color it does not have, which would be drawn as none', () => {
    const asked = game.flatMap(({ name, code }) => [...code.matchAll(/\bC\.(\w+)/g)].map((m) => [name, m[1]]));
    expect(asked.length).toBeGreaterThan(300);
    expect(asked.filter(([, color]) => !Object.hasOwn(C, color)).map(([name, color]) => `${name}: C.${color}`)).toEqual([]);
  });

  it('names no color itself: each one is a token the app defines, or a mix of them', () => {
    expect(TOKENS.size).toBeGreaterThan(30);
    const raw = game.flatMap(({ name, code }) => [...code.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab)\((?!var\(--ft-)[^)]*\)?/g)].map((m) => `${name}: ${m[0]}`));
    expect(raw).toEqual([]);
    const named = game.filter(({ name }) => name.startsWith(SCREENS)).flatMap(({ name, code }) => [
      ...[...code.matchAll(/--ft-([a-z0-9-]+)/g)].map((m) => [name, m[1]]),
      ...[...code.matchAll(/\b(?:cssVar|readToken|tint|wash|mix)\((['"])([^'"]+)\1/g)].map((m) => [name, m[2]]),
    ]).filter(([, token]) => !TOKENS.has(token)).map(([name, token]) => `${name}: ${token}`);
    expect(named).toEqual([]);
    expect(strangeColors(GAME_CSS)).toEqual([]);
    expect(strangeColors('color: white; background: #fff; border: 1px solid rgb(1, 2, 3); fill: var(--ft-nothing)')).toHaveLength(4); // it does see them
  });

  it('moves with the app\'s own figures and plain CSS only, which stop for people who asked for less motion', () => {
    const own = game.filter(({ code }) => /transition=\{|\bmotion\.|\banimate=\{|AnimatePresence/.test(code));
    expect(own.map((f) => f.name)).toEqual([]);
    const taken = game.flatMap(({ code }) => [...code.matchAll(/import\s*([^;]*?)\s*from\s*['"]framer-motion['"]/g)].map((m) => m[1]));
    expect(new Set(taken)).toEqual(new Set(['{ useReducedMotion }'])); // it asks whether somebody wants less motion, and takes nothing that moves
    const style = game.find((f) => f.name === `${SCREENS}/gameStyle.js`).code, moves = new Set([...style.matchAll(/@keyframes (fg-[a-z]+)/g)].map((m) => m[1]));
    const used = game.flatMap(({ name, code }) => [...code.matchAll(/\b(fg-[a-z]+) [\d.]+s\b/g)].map((m) => [name, m[1]])).filter(([, move]) => !moves.has(move));
    expect(used).toEqual([]);
    expect(style.includes('@media (prefers-reduced-motion: reduce)')).toBe(true);
    expect(style.match(/animation: none !important; transition: none !important/g)).toHaveLength(2); // for the device's setting, and for the game's own `calm`
  });

  it('says at the top of every file which file it is', () => {
    expect(game.filter(({ name, text }) => !text.startsWith(`// ${name}\n`)).map((f) => f.name)).toEqual([]);
  });
});
