# Judge Studio

A new look for CSES, oj.uz, AtCoder, QOJ and DMOJ, plus easier reading: PDF statements as text, translation, and a proper code viewer. It also sends oj.uz and QOJ problems to cph-ng.

## New in 2.2.0

- **QOJ**: all themes and layouts, PDF statements as text, translation, and *To cph-ng*.
- **DMOJ**: all themes and layouts.
- **AtCoder**: difficulty and tags, each behind a button.
- **oj.uz**: your best result in each subtask, added up on every problem page.

The popup and the Studio have a switch for each site.

## Install

**Chrome, Brave, Edge, Vivaldi:** open `chrome://extensions`, switch on Developer mode, choose *Load unpacked* and pick this folder.

**Firefox, Zen:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on* and pick `manifest.json`. It lasts until the browser restarts; a permanent install needs an add-on signed by Mozilla.

After changing or replacing files, press the reload arrow on the extension's card, then reload the site.

## What it does

- **Nine themes**: Anime, Woodblock, Manga, Arcade, Newspaper, Race day, Blueprint, Midnight, Daylight. Three layouts: Cinema, Split, Focus. The Studio (toolbar button, *Open the Studio*) has a live preview and takes your own pictures.
- **DMOJ** gets the themes and layouts only: no translation and no PDF text. The site's own *PDF* link stays.
- **PDF statements as text** on oj.uz and QOJ. The page shows the statement as normal text with formulas, tables, samples and figures; *Text | PDF* beside the title switches. The PDF is read on your computer. A few PDFs hold only pictures or drawn shapes instead of text; those stay PDFs.
- **oj.uz and QOJ problems to cph-ng**: *To cph-ng* beside *Submit*, `Alt+Shift+U`, or the button in the popup. See below.
- **Translation** of statements and editorials that have no version in your language. Where QOJ has its own version in another language, a link beside the title opens it. *Both* shows each paragraph with its translation. Formulas, samples and code are never sent or changed.
- **Code viewer** for editorials and submissions: colours, folding, the other uses of a name you click, full screen, copy.
- **Copy as Markdown**: the button beside the title copies the statement, formulas included.
- **Difficulty and tags on AtCoder**: two buttons beside the time and memory limits. A click shows the difficulty from AtCoder Problems, or the tags; another click hides them. They stay away during a live contest.
- **Best of each subtask on oj.uz**: every problem page shows your best result in each subtask over all your submissions, added up the way the IOI does it. Each result links to the submission it comes from.
- **Verdict scenes** after a submission, and a jump list for problems on `Ctrl K`.

## Competitive Companion

It parses a copy of the page's HTML, so this extension never adds, moves or rewrites anything in that HTML. The new layout, the text and the translations are drawn in shadow roots, which are not part of the copy; the site's own elements only get attributes (`data-jst-*`, `slot`). Keep to that and parsing keeps working.

Competitive Companion has no parser for oj.uz and QOJ. Judge Studio does that part itself, see below. CSES, AtCoder and DMOJ need no button, because Competitive Companion reads them.

## Sending oj.uz and QOJ problems to cph-ng

The button sends what Competitive Companion would send from another site: name, time and memory limit, and the samples, read from the statement or from the text of its PDF. It goes to `localhost:27121`, where cph-ng listens. For another port, change it in the Studio under *Sites*. It works with the look switched off too.

- On oj.uz the name is the problem's ID, such as `BOI18_paths`, because many problems there share a title. On QOJ it is number and title, such as `#1000. Some Title`.
- Sending a problem again replaces the tests cph-ng has for that file, the same as with Competitive Companion.
- With several VS Code windows open, cph-ng waits until you click its item in the status bar of the right one.
- Problems where you write a function (most of IOI and APIO) have no input and output samples. They arrive with their limits only.
- Compare a sample with the PDF if a correct solution fails on it: a PDF only stores letters and their places, so an unusual layout can be misread.

## What it asks the internet for

- **Google Translate** gets the text of a page that needs translating: no cookies, no page address, no code or formulas. *Reading, Translation* in the Studio has *When I ask* and *Off*.
- **AtCoder Problems** (kenkoooo.com) and **the tag server** (atcoder-tagged-backend.onrender.com) are asked for their whole list, each only after a click on its button, and at most once a week as long as the problem is in the list. They are not told who you are or which problem you are reading.
- **The sites themselves**: a problem's PDF, on oj.uz your own submissions to the problem you open (one page at a time, each finished submission only once), the problem list of a contest (once, for the list at the side), and on AtCoder your own rating history, at most four times a day, to notice a new rank.

A problem goes to cph-ng only when you ask for it, and only to your own computer. Nothing else is sent anywhere. Settings, translations, converted PDFs and the points of your oj.uz submissions are kept in the browser.

## Good to know

- On DMOJ the points decide the level: up to 5 is Easy, up to 12 Medium, more is Hard. During a contest no level is shown. The problem's types stay hidden until you open them, as on the site.
- QOJ gets no difficulty: its list says how many solved a problem, its problem pages do not.
- CSES and oj.uz publish no difficulty, so Easy, Medium and Hard are estimated from how many people solved a problem; on AtCoder they follow the problem's letter. These rules are the `diff` functions in `src/read.js`.
- Glass and drifting petals need a graphics card. Where drawing turns out to be slow, panels turn solid and the picture stands still by themselves, for twelve hours. Setting *Glass* to 100% does the same for good.
- During a live contest nothing moves and no verdict scenes play, unless you allow them.
- AtCoder Problems has no difficulty for some problems, and marks those from before the ratings as estimates. A language model wrote the tags, so they can be wrong. The tag server sleeps when nobody uses it and takes about a minute to wake up.
- The stitched score needs you to be signed in to oj.uz. Submissions from a time when the subtasks had other maximum points are left out, and the card says so. If oj.uz wants to check your browser first, the card says that too and offers to try again.

## Files

- `src/read.js` reads each site's pages. When a site changes its HTML, this is the file to fix.
- `src/shell.js`, `src/shell-css.js` draw the layout; `css/page.css` styles the site's own elements; `src/scene.js` moves the background
- `src/reading.js` decides what a statement shows, with `src/text.js` (layout of text), `src/translate.js`, `src/code.js` and `src/pdf.js`
- `pdf/` turns a PDF into text: `trace.js` finds letters and lines, `layout.js` makes paragraphs, formulas and tables of them. Raise `VERSION` in `src/pdf.js` after improving it, or old results stay in use.
- `src/hue.js` keeps the hues QOJ and DMOJ give to names and scores and picks a shade of them that reads on the theme
- `src/task.js` puts an oj.uz or QOJ problem together for cph-ng, `src/background.js` sends it
- `src/lookup.js` draws the two AtCoder buttons, `src/background.js` fetches the lists behind them
- `src/stitch.js` reads your oj.uz submissions and adds up the best of each subtask
- `src/watch.js` follows submissions, `src/moments.js` plays the verdict scenes, `src/sound*` the sounds
- `tools/scenes.py <folder with originals>` builds all picture sizes from `tools/catalog.json`

Where the pictures, fonts and libraries come from: `assets/CREDITS.md`.
