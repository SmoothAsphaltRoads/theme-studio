This repository is my browser extension Judge Studio 2.1.0. Extend it to version 2.2.0.

Do all the work in your own environment. Don't stop to ask me questions: decide sensibly and tell me at the end. Read `README.md` and `docs/NOTES.md` before you write any code.

**What to add, in this order**

1. **AtCoder: difficulty and tags.** On every problem page, put two buttons beside the time and memory limits: Difficulty and Tags. A click shows the value, another click hides it. Show and fetch nothing before the click, and leave the buttons out during a live contest. The difficulty is the real one from AtCoder Problems (kenkoooo.com). The tags come from https://atcoder-tagged-backend.onrender.com.
2. **oj.uz: stitched subtask score.** On every problem page, show a card with my best result in each subtask across all my submissions, added up the way the IOI does it, with a link to the submission each result comes from.
3. **QOJ (qoj.ac): full support.** All themes and layouts on every kind of page, PDF statements as text, translation, and the *To cph-ng* button that oj.uz problems already have.
4. **DMOJ (dmoj.ca): themes and layouts only,** on every kind of page. Don't add a cph-ng button there, because Competitive Companion already reads DMOJ.

Add switches for both new sites to the popup and the Studio.

**Rules**

- Never add, move or rewrite anything in a site's own HTML. Competitive Companion reads a copy of the page and must keep getting the same result. The README explains how the extension manages that today.
- Everything that works now on CSES, oj.uz and AtCoder must keep working.
- I want bold, finished designs that look made for each site, not the old page in new colours. They must work in all nine themes and all three layouts, on a wide screen and at 390 px, with text that is easy to read.
- Write all code yourself. Don't copy from DMOJ, cph-ng or other GPL or AGPL projects.
- Ask the two AtCoder services only after I click, and send them nothing about me.
- Don't get around Cloudflare or robots.txt, and don't ask me for passwords.

**Testing**

- If you can run a browser, load the extension in it, serve test pages at the sites' real addresses (build them yourself from the facts in the notes), take screenshots in every theme and layout, look at them, and fix what looks wrong.
- Run Competitive Companion's own parsers for CSES, AtCoder and DMOJ on pages with and without the extension, and compare the results.
- Test the cph-ng button against a small local server.

**What I want back**

- Work on a branch and push after each of the four parts, so that I always have a complete, working extension. Update the README for 2.2.0.
- At the end, open a pull request with a short summary: what's new, what you tested, what you couldn't test, and what you decided for me.
