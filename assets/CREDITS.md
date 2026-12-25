# Where things come from

## Painted scenes (`scenes/`)

Made for this extension with AI image models, through the public AI Horde service (stablehorde.net), from descriptions of landscapes that name no artist, film or series.

- Sky Road, Firefly Forest and Neon Rain: Animagine XL.
- All others: Anima by CircleStone Labs. Its licence covers the model; pictures made with it may be used for any purpose (section 2.e).

## Woodblock prints (`prints/`)

Public domain. Scans from Wikimedia Commons, cropped:

| Print | Artist | File on Wikimedia Commons |
| --- | --- | --- |
| Red Fuji | Katsushika Hokusai, about 1831 | Red Fuji southern wind clear morning.jpg |
| Fisherman at Kajikazawa | Katsushika Hokusai, about 1831 | Kajikazawa in Kai province.jpg |
| The Great Wave | Katsushika Hokusai, about 1831 | Great Wave off Kanagawa2.jpg |
| Lightning below the Summit | Katsushika Hokusai, about 1831 | Lightnings below the summit.jpg |
| The Skeleton Spectre | Utagawa Kuniyoshi, about 1844 | Takiyasha the Witch and the Skeleton Spectre.jpg |

## Backdrops, icon and sounds

`backdrops/pixel.webp` is one of the scenes rebuilt as pixel art, `backdrops/race.webp` is drawn by code (`tools/backdrops.py`). The icon is one character set in Yuji Boku, or Dela Gothic One at the smallest size (both SIL Open Font License). Sounds are computed while they play; there are no recordings.

## Fonts (`fonts/`)

All under the SIL Open Font License 1.1. Names, owners and the licence are in `fonts/LICENSE.txt`.

## Libraries (`../pdf/lib/`)

- pdf.js 6.5.438 by Mozilla and contributors, Apache License 2.0, unchanged. Its character maps, stand-in fonts and image decoders carry their own licence files beside them.

`../pdf/glyphs.js` holds measurements of the letters in MathJax 2.7.9 (Apache License 2.0) and KaTeX (MIT), used to recognise formulas. It contains no part of either font.
