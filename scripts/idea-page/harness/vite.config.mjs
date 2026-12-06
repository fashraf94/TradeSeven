// scripts/idea-page/harness/vite.config.mjs
//
// THE IDEA'S PAGE, slice I2 — the harness's own Vite config (the build prompt's section 2). It builds one page, this
// folder's index.html, that draws the real IdeaPage for one sample chosen by `?sample=NN`, with the app's own stylesheets
// (src/main.jsx's three), so the page lays out as it will inside the app. The app's vite.config.js is not read here and is
// not changed; nothing in the app imports this folder.
//
// It builds to a folder OUTSIDE the repository, named by IDEA_PAGE_HARNESS_OUT, and refuses one inside it. The build
// empties that folder first, so it also refuses a folder that holds anything but an earlier harness build, alone (see
// below). Run it from the repository's root, so the app's style scanner reads the same files the app's own build reads:
//
//   IDEA_PAGE_HARNESS_OUT=<folder> npx vite build --config scripts/idea-page/harness/vite.config.mjs
//   node scripts/idea-page/harness/shoot.mjs <that folder> <a folder for the pictures>
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../..');
const OUT = process.env.IDEA_PAGE_HARNESS_OUT;
if (!OUT) throw new Error('Set IDEA_PAGE_HARNESS_OUT to a folder outside the repository.');
const fromRepo = path.relative(REPO, path.resolve(OUT));
const outside = path.isAbsolute(fromRepo) || fromRepo === '..' || fromRepo.startsWith(`..${path.sep}`);
if (!outside) throw new Error(`IDEA_PAGE_HARNESS_OUT must be outside the repository: ${OUT}`);
// An earlier harness build holds the build's own two names and nothing else: its page, marked as the harness's and
// loading its script from assets/, and that folder. A copy of this source folder (whose page loads ./main.jsx) or a
// build with anything put beside it is refused, so the build empties nothing it did not write.
const entries = existsSync(OUT) ? readdirSync(OUT) : [];
const earlier = path.join(OUT, 'index.html');
const page = existsSync(earlier) ? readFileSync(earlier, 'utf8') : '';
const ours = entries.every((e) => e === 'index.html' || e === 'assets')
  && page.includes('data-idea-page-harness') && /<script[^>]*\ssrc="\.\/assets\/[^"]+\.js"/.test(page);
if (entries.length > 0 && !ours) {
  throw new Error(`IDEA_PAGE_HARNESS_OUT holds files that are not an earlier harness build, and the build would empty it: ${OUT}`);
}

export default defineConfig({
  root: HERE,
  base: './',
  plugins: [react()],
  resolve: { alias: { '@': path.join(REPO, 'src') } },
  build: { outDir: path.resolve(OUT), emptyOutDir: true },
});
