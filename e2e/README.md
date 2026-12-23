# Browser checks

Real taps and clicks in Playwright's own Chromium. They never send anything. Playwright is not a dependency of the app: put it in a folder of your own, copy these files there, and run them from there.

- `node expected.mjs <repo folder>` works out the numbers the pages should show, from the app's own code and data.
- `BASE=<url> node walk.mjs <out folder> [phone|laptop]` is the judge walk: it times every step, takes pictures and a recording, and lists stalls over 2 s, dead taps, small tap targets, cut text, sideways scroll, console errors and wrong numbers.
- `BASE=<url> node zip-install.mjs <out folder>` downloads the extension zip from `/extension`, loads it unpacked and checks eight listings, one or more for six of the seven kinds of answer. The answers come from a copy with permission for the demo shop's address added, and the shop's own copy of the script is blocked, so every card is the extension's. No plant in the demo shop gives "Allowed, with rules".
- `ZIP=<zip> BASE=<url> node store-check.mjs <out folder>` is the check before the Chrome Web Store: the untouched zip, a new profile and the real toolbar button. `ABLATE=1` takes away one permission at a time.
- `ZIP=<zip> BASE=<url> node store-pictures.mjs <out folder>` takes the five store pictures. Run it from the repo folder; it reads the site's fonts.
