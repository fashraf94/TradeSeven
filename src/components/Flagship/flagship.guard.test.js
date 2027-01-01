// src/components/Flagship/flagship.guard.test.js
//
// WHAT KEEPS THE GAME APART from the rest of the app until it is a live one:
//   the boundary  the two folders of the game take only the modules named here from the app, and nothing in the app
//                 takes anything from them but the League screen, and that only when it is asked for
//   the quiet     no call to a server, nothing saved, nothing written to the console
//   the look      every color is a token the app defines (BUILD_RULES §10), and no motion of its own (§11)
// It reads the files as text, in Node.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { stripComments } from '../SharedResearch/__fixtures__/sourceText';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..', '..', '..');
const rel = (file) => path.relative(REPO, file).split(path.sep).join('/');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(js|jsx|mjs)$/.test(e.name) ? [path.join(dir, e.name)] : []));
const isTest = (file) => /\.test\.|__fixtures__/.test(file);
const SCREENS = 'src/components/Flagship', RULES = 'src/flagship';
const inGame = (name) => name.startsWith(`${SCREENS}/`) || name.startsWith(`${RULES}/`);

const everything = ['src', 'api'].flatMap((dir) => walk(path.join(REPO, dir))).filter((file) => !isTest(file)).map((file) => ({ name: rel(file), text: readFileSync(file, 'utf8') }));
const game = everything.filter(({ name }) => inGame(name)).map((f) => ({ ...f, code: stripComments(f.text) }));

/** Every module a file names, as a path from the repo's root; packages keep their name. */
function modulesOf({ name, text }) {
  const code = stripComments(text), named = [/\bfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*['"]([^'"]+)['"]/g, /\bimport\s*\(\s*['"]([^'"]+)['"]/g].flatMap((way) => [...code.matchAll(way)].map((m) => m[1]));
  return named.map((to) => (to.startsWith('.') ? path.posix.join(path.posix.dirname(name), to) : to).replace(/\.(js|jsx|mjs)$/, ''));
}

describe('the boundary', () => {
  it('takes only these modules from the app, and none of its rules or data by hand', () => {
    expect(game.length).toBeGreaterThan(70);
    const taken = (folder) => [...new Set(game.filter(({ name }) => name.startsWith(`${folder}/`)).flatMap(modulesOf).filter((to) => !inGame(to)))].sort();
    expect(taken(RULES)).toEqual(['src/constants/baggerBombScoring', 'src/utils/baggerBombUtils', 'src/utils/marketCalendar']); // no React, no screen
    expect(taken(SCREENS)).toEqual([
      'framer-motion', 'lucide-react', 'react', 'react-dom',
      'src/components/AgentForm/AgentForm', 'src/components/AgentForm/agentFormSpec', 'src/components/Research/ChartRead/ruleMarksPrimitive', 'src/components/Research/StockChart',
      'src/constants/baggerBombScoring', 'src/services/technicalIndicators', 'src/theme/cssTokens',
    ]);
  });

  it('is taken by the League screen alone, and only loaded when it is asked for', () => {
    const takers = everything.filter((f) => !inGame(f.name) && /[Ff]lagship/.test(f.text)).filter((f) => modulesOf(f).some((to) => inGame(`${to}/`) || inGame(to)));
    expect(takers.map((f) => f.name)).toEqual(['src/screens/LeagueScreen.jsx']);
    const { text } = takers[0];
    expect(text.match(/components\/Flagship/g)).toHaveLength(1);
    expect(text).toContain("React.lazy(() => import('../components/Flagship/FlagshipPreview'))");
  });

  it('keeps the rules free of the sample: only the sample itself and the preview know there is one', () => {
    const knows = game.filter((f) => !f.name.startsWith(`${RULES}/sample/`) && modulesOf(f).some((to) => to.startsWith(`${RULES}/sample/`)));
    expect(knows.map((f) => f.name)).toEqual([`${SCREENS}/FlagshipPreview.jsx`]);
  });
});

describe('the quiet', () => {
  it('calls nobody, saves nothing and logs nothing', () => {
    const loud = game.filter(({ code }) => /\bfetch\w*\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|firebase|firestore|\bconsole\.|\bdebugger\b/i.test(code));
    expect(loud.map((f) => f.name)).toEqual([]);
  });
});

describe('the look', () => {
  const tokens = new Set([...readFileSync(path.join(REPO, 'src/theme/tokens.css'), 'utf8').matchAll(/^\s*--ft-([a-z0-9-]+)\s*:/gm)].map((m) => m[1]));

  it('names no color itself: each one is a token the app defines, or a mix of them', () => {
    expect(tokens.size).toBeGreaterThan(30);
    const raw = game.flatMap(({ name, code }) => [...code.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab)\((?!var\(--ft-)[^)]*\)?/g)].map((m) => `${name}: ${m[0]}`));
    expect(raw).toEqual([]);
    const named = game.filter(({ name }) => name.startsWith(SCREENS)).flatMap(({ name, code }) => [
      ...[...code.matchAll(/--ft-([a-z0-9-]+)/g)].map((m) => [name, m[1]]),
      ...[...code.matchAll(/\b(?:cssVar|readToken|tint|wash|mix)\('([^']+)'/g)].map((m) => [name, m[1]]),
    ]).filter(([, token]) => !tokens.has(token)).map(([name, token]) => `${name}: ${token}`);
    expect(named).toEqual([]);
  });

  it('moves with the app\'s own figures and plain CSS only, which stop for people who asked for less motion', () => {
    const own = game.filter(({ code }) => /transition=\{|\bmotion\.|\banimate=\{|AnimatePresence/.test(code));
    expect(own.map((f) => f.name)).toEqual([]);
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
