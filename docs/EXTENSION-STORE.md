# The extension: install steps and store pictures

Nothing is uploaded to any store. A judge installs it from the zip on `/extension`.

## Install (about a minute, Chrome on a computer)

1. Open `/extension` and press "Download the extension (zip)". Unzip it.
2. In Chrome, open `chrome://extensions` and turn on Developer mode (top right).
3. Click "Load unpacked" and choose the unzipped folder.
4. Open a plant page. The made-up one works: `/demo-shop/scotch-broom`.
5. Click the puzzle piece at the top right of Chrome, then Bad Seed. Pick your state and press "Check this page".

The demo shop already shows the card before you press anything, because it loads the same script for people who can't install. Press "Close" on it first; the card that comes back after "Check this page" is the installed extension.

On a phone, use `/demo-shop`: the same card runs there with nothing to install.

## What was checked (`e2e/zip-install.mjs`)

- The zip downloaded from `/extension`, unzipped and loaded with no changes: switched on, no errors, no warnings, and the popup opens.
- Seven listings, six of the seven kinds of answer: a noxious weed list (Scotch broom, CA; butterfly bush, OR), advice (butterfly bush, CA: the watch list), banned from sale (tree of heaven, PA), depends on the variety (English ivy, WA), on no list (Pacific ninebark, CA) and can't tell (Mystery Vine, CA).
- Not checked: "Allowed, with rules". No plant in the demo shop gives it.
- A script can't press Chrome's toolbar button, and that press is what lets the extension read the page. So the answers were checked on a copy whose only change is permission for the demo shop's address, with the shop's own copy of the script blocked, so every card came from the extension. The press itself still needs one try by hand.

## Store pictures

In `~/Hackathons/_data/cracklehacks/extension-store/` (not in git). Every card in them is the real extension on the demo shop, from the same copy with that one added permission.

| File | Size | Shows |
|---|---|---|
| `1-check-the-page.png` | 1280x800 | The card on a Scotch broom listing |
| `2-your-state-decides.png` | 1280x800 | Butterfly bush in California (advice) and Oregon (law). Taken again Dec 23 from a local build of `next`: the California card says "On California's invasive plant watch list (advice, not a law)". Upload it only after that build is live |
| `3-swap-it.png` | 1280x800 | "Fix my cart" with native plants |
| `4-report-it.png` | 1280x800 | The report draft |
| `5-says-cant-tell.png` | 1280x800 | "Can't tell" |
| `small-tile-440x280.png` | 440x280 | Name and one line |

To make them again: `BASE=<running build> node capture.mjs`, then `node compose.mjs`, in the `tools` folder there.
