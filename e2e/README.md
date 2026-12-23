# Browser checks

Real taps and clicks in Playwright's own Chromium. They never send anything. Playwright is not a dependency of the app: put it in a folder of your own, copy these files there, and run them from there.

- `node expected.mjs <repo folder>` works out the numbers the pages should show, from the app's own code and data.
- `BASE=<url> node walk.mjs <out folder> [phone|laptop]` is the judge walk: it times every step, takes pictures and a recording, and lists stalls over 2 s, dead taps, small tap targets, cut text, sideways scroll, console errors and wrong numbers.
- `BASE=<url> node zip-install.mjs <out folder>` downloads the extension zip from `/extension`, loads it unpacked and checks eight listings, one or more for six of the seven kinds of answer. The answers come from a copy with permission for the demo shop's address added, and the shop's own copy of the script is blocked, so every card is the extension's. No plant in the demo shop gives "Allowed, with rules".
- `BASE=<url> node phone-pages.mjs <out folder>` checks `/data` and `/audit` at 320, 375 and 414 (touch) and 1440: sideways scroll, text under 14 px, anything under 44 px to tap (its box, and what a finger really hits), tap areas that overlap, cut text, layout shift, heading and Tab order, focus rings, and axe. It needs `axe-core` as well. About 10 seconds. `BREAK=wide`, `BREAK=notab` or `BREAK=cover` breaks the page on purpose; the check must then fail.
