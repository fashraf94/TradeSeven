#!/usr/bin/env node
// scripts/plain-lines/held-out-pass.mjs
//
// Plain plan ideas, Part B: the held-out pass, as the founder starts it at a terminal. Everything it does is in
// heldOutPass.js beside it (read its header first). This file only hands it the arguments, the environment and the
// terminal.
//
//   node scripts/plain-lines/held-out-pass.mjs --out <a folder outside the repository> [--setting <both or question>] [--cap <dollars, at most 2>]
//
// It stops to ask for the setting when none was given (both lines, or the plain question alone), for the held-out
// records folders (typed there, one a line), for the symbols to mark, and for the typed word of the go. ONE PASS ONLY,
// after the words version is pinned. The build's chat never runs this file: its dry run on made-up forms is a test row
// (heldOutPass.test.js).

import { main } from './heldOutPass.js';

const { code } = await main({
  argv: process.argv.slice(2),
  env: process.env,
  io: { input: process.stdin, output: process.stdout, isTTY: process.stdin.isTTY === true && process.stdout.isTTY === true },
});
process.exitCode = code;
