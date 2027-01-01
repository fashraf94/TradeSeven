# Build record: the stock notebook's screens

**Date:** 31 Dec 2026. **Branch:** `claude/stock-notebook-screens`, cut from main `bebe97ef26a3` (fetched first; still main's head at 2:31 AM Central on 1 January 2027). Pushed that night on the founder's yes ("Yes, as a draft"), as a draft pull request whose title begins with "Hold:". Lines are those of `0123e69`, filled in by a script. The review record is `20261231_STOCK_NOTEBOOK_SCREENS_REVIEW.md`.

**Where it comes from.** The founder asked on 31 Dec for a private notebook on every stock that fills itself while the app is used, ruled that habits are "Earned by your actions", and chose "Start now": "I build its screens here on sample data, hidden from players." The plan thread agreed, with its terms: a new folder that nothing imports, no push and no pull request before the founder's yes, then a draft titled "Hold:", and no new line in any import guard.

## 1. What it is

The notebook's screens, on a sample: Apple since 20 March 2026, with ten notes and three plans. The prices are real closes; the player and the plans are made up. Nothing in the app imports the folder, so a player sees nothing and the built app is byte for byte main's (section 6).

`src/components/Research/Notebook/`

| File | What it is |
|---|---|
| `NotebookView.jsx` | The view: the phone's form and the desktop's, and the state they share. It draws the notebook it is handed and reads and writes nothing itself: what the player does goes out through `onDig`, `onChart`, `onAddNote` and `onTake` (`src/components/Research/Notebook/NotebookView.jsx:52`) |
| `NotebookParts.jsx` | The pieces: title, shelves, a note as a card, as a row and opened, what is still unknown, the player's own note |
| `NotebookPictures.jsx` | The year with its pins, and the seven kinds of proof: visits to an average, moves after an event, years, shares, then and now, a quote, a plan |
| `NotebookMarks.jsx` | Shapes, icons, and who wrote a note |
| `notebookModel.js` | What a notebook is (the contract, at its top), and everything that is worked out from it. Pure, and it reads no clock |
| `notebookGeometry.js` | Where everything in a picture goes. Pure |
| `notebookHooks.js` | A picture's room, the focus, the moment after a layer opens, the one clock |
| `notebookCopy.js` | Every word the screens say by themselves. All of them are drafts until the founder says yes |
| `notebookTheme.js` | The colors: `--ft-*` tokens and mixes of them |
| `__fixtures__/appleNotebook.js` | The sample |
| four test files | 257 tests |

## 2. How it behaves

- **Three shelves:** The company, Its habits, Our plays. Each has a color and a shape, so nothing is told by color alone. What nobody has found yet stands on its shelf as an open question, with what can find it.
- **The year:** every note is a pin on the day it was found, and the thick line is when we owned the stock. "Watch it fill" plays the year again. With less motion asked for, each press goes on by one note.
- **The past is not told from today.** While the year is played, everything is drawn from the notebook as it stood on that day (`notebookOn`, `src/components/Research/Notebook/notebookModel.js:266`): the words of that day, no later price, and no end of a plan that still ran.
- **A habit that breaks stays,** marked "Stopped", after the ones that hold. A habit's count has a comparison beside it, and its number is worked out from its own picture (BUILD_RULES §9).
- **What shows is what stays.** A note that comes in while somebody reads, or one that stops holding, moves nobody (`src/components/Research/Notebook/NotebookView.jsx:99`).
- **The player's own words** stay until they are saved, also when the form is closed on the way, and a save that fails says so (`src/components/Research/Notebook/NotebookParts.jsx:479`).

## 3. Decisions where no page decides

- **The form hangs on the room, not on the device:** two pages from 820 px on, three shelves side by side from 1,040 px (`src/components/Research/Notebook/NotebookView.jsx:25`). Today's stock page is at most 900 px wide on a desktop, so the notebook opens there with its shelves as tabs. The mockup was drawn at 1,240 px. Whether the page gets wider is a question for the step that puts the view on it.
- **Places are found by code.** A real notebook can have any number of notes on any day, so no place is typed by hand: a pin takes the free place nearest its day, and a word the one where it covers nothing (`src/components/Research/Notebook/notebookGeometry.js:56`, `src/components/Research/Notebook/notebookGeometry.js:110`).
- **The agents' figures are handed in** (`figures`), so that this folder does not load their engine.
- **A count's picture shows the last 16 times** and says so when there were more (`src/components/Research/Notebook/notebookGeometry.js:179`).
- **`planPicture` is a name one existing guard looks for** in every file, so the picture of a plan is called `playPicture` here.

## 4. Not in this build

The reader that puts a notebook together from stored records, and the store itself. What counts as a habit (Astra has the page). The look at the chart that finds one. Notes beside a new plan. Loading and error states of a reader. Changing or taking back one's own note. Drawing many pins of one day as one. A switch: nothing is mounted, so there is nothing to switch yet.

## 5. What the step that puts it on the stock's page has to do

1. Add the switch, off, and the view beside Analysis and Chart. Outside the games the page has no BaggerBomb tab.
2. Take out the row "is imported by nothing yet" in `notebook.guards.test.js` (`src/components/Research/Notebook/notebook.guards.test.js:76`).
3. Hand in the same notebook object as long as nothing in it changes, and an `onAddNote` that fails when it could not save or took too long.
4. Ask the founder for the page's width on a desktop.
5. Look at the note form under the keyboard of a real phone.

## 6. Checks

| Check | What it showed |
|---|---|
| The folder's tests | 257 of 257 pass (255 before the change in section 8) |
| The app's whole suite, `npx vitest run`, once after the last change to the code | 75,054 tests pass and 208 are skipped, in 2,217 files. Five fail, all in one file, `src/components/League/battleArena/mobileHero.bounds.browser.test.jsx`, which measures a page in this machine's browser. The same five fail on main without the folder |
| The gate's lint, `eslint.gate.config.js`, on the folder | No finding. Plain eslint calls `motion` unused in three files, as it does in the existing files that write `<motion.div>` |
| `vite build` with the folder and without it | Both end with exit code 0, and all 129 files are the same (in the source maps the name of the working tree was made one first) |
| Colors, motion, words, numbers and imports | The folder's own guards, `notebook.guards.test.js`: colors only through `--ft-*` tokens, motion only through `src/theme/motion.js`, no promise, advice or dash in a line a player reads, the sample's words say what its own numbers say, and nothing imports the folder |
| Planted faults, the real page in a browser, seven rounds of readers | The review record |

## 7. Guard lists

None was changed: no existing file is edited by this branch. `git diff --stat` against main names 16 new files only.

## 8. Changed after the push, 1 January 2027: long words on a card

The next piece, the reader that makes a notebook of a player's own records, drew its first ones on these screens. What a record says can be 200 letters; the sample's lines are short. On a phone a long open question ran out of its frame, a long fact told in words alone ran over the lines around it, and on the narrowest phone the button under a question crossed the frame.

- A fact told in words alone is set smaller past 110 letters, and keeps to as many lines as its room holds (`InWords`, `src/components/Research/Notebook/NotebookParts.jsx`). Opened, the note still shows every word.
- An open question past 80 letters is set smaller and takes the figure's room too. The figure over a question stands only where it fits (`Unknown`, the same file).
- Two tests more, and the real page was looked at again at 390 x 760, 390 x 640, 360 x 560 and 320 x 532.

The whole suite ran on the next branch, which holds this change and the newest main.
