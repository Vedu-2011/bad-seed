# The extension: install steps and Chrome Web Store listing

**Nothing has been submitted.** No developer account was made and no fee was paid. This page holds everything needed to do it by hand. Until then, people install from the zip on `/extension`.

## Install from the zip (about a minute, Chrome on a computer)

1. Open `/extension` and press "Download the extension (zip)". Unzip it.
2. In Chrome, open `chrome://extensions` and turn on Developer mode (top right).
3. Click "Load unpacked" and choose the unzipped folder.
4. Open a plant page. The made-up one works: `/demo-shop/scotch-broom`.
5. Click the puzzle piece at the top right of Chrome, then Bad Seed. Pick your state and press "Check this page".

The demo shop already shows the card before you press anything, because it loads the same script for people who can't install. Press "Close" on it first; the card that comes back after "Check this page" is the installed extension.

On a phone, use `/demo-shop`: the same card runs there with nothing to install.

## The zip to upload

`npm run ext:build` writes `extension/dist/bad-seed-<version>.zip` (not in git) and copies the same bytes to `public/bad-seed-extension.zip` (in git, served on `/extension`). It prints the size and sha256.

| Version | Size | sha256 |
|---|---|---|
| 0.1.0 | 258,557 bytes | `380f03f5b4d42e312103c6f37356b0f6778d0f428a07b6c3a54768f6ccbe4fd6` |

Seven files, nothing else: `manifest.json`, `popup.html`, `popup.js`, `content.js`, `icons/16.png`, `icons/48.png`, `icons/128.png`. No source maps, tests or keys. The same code and data, built with the same tools, give the same sha256. New list data changes `content.js`, so the sha changes too. The build updates this table, and a test compares it with the zip. Before a merge, run the build and check `git diff --exit-code public/`: a difference means the committed zip was old. Every later upload needs a higher `version` in `extension/manifest.json`.

## Store listing tab

**Name:** Bad Seed

**Short description** (from the manifest, 132 characters at most):

> Flags plants that are banned or on invasive lists in your state, on the shop page you have open.

**Category:** Shopping. **Language:** English (United States).

**Long description:**

> Find out if a plant is banned or on an invasive list in your state before you buy it.
>
> Open a plant's page at an online shop. Click Bad Seed, pick your state and press "Check this page". A card on the page shows:
>
> • which lists in your state name that plant, and whether each one is law or advice
> • the list's name, its date (or the day I read it), and a link to the source
> • when it depends on the variety, which kinds the list names
>
> Then you can do something about it. "Fix my cart" names plants that USDA lists as native to your state. When a law list names the plant, "Report this listing" writes a draft that you read, change and send yourself. For California, Oregon and Washington it fills in the office's email. For other states it links to the list's own page.
>
> The lists cover the federal noxious weed list plus 48 states and Washington, D.C. The rest get the federal list only, and the card says so.
>
> When a name could be more than one plant, or I can't find it, the card says "Can't tell" instead of guessing. "Not on any list I check" doesn't mean a plant is native or harmless.
>
> Privacy: it reads only the page you have open, only when you press the button, and checks it on your computer. It sends nothing anywhere. It keeps one thing, the state in the picker. No account, no ads.
>
> Not legal advice. Check with your state agriculture office before you buy or sell.

**Pictures:** the five in `docs/screenshots/store/` (table below). **Store icon:** `extension/icons/128.png`.
**Website:** https://bad-seed.vercel.app · **Support:** https://github.com/Vedu-2011/bad-seed/issues

## Privacy practices tab

**Single purpose:**

> Bad Seed checks the plant on the shop page you have open against the noxious weed and invasive plant lists for the state you pick, and shows the answer on that page.

**Permission justifications:**

| Permission | Paste this | Without it (tested) |
|---|---|---|
| **activeTab** | Lets the extension read the plant's name on the page the user has open, only after they click the Bad Seed icon. It is used instead of access to all websites. | "I can't read this page", no card |
| **scripting** | Runs the packaged content.js on that one page to read the plant's name and show the answer card. | "I can't read this page", no card |
| **storage** | Saves one setting on the user's computer, the state they picked, so they don't have to pick it each time. | The popup stops working, no card |

There are no host permissions, no background script and no content script that runs by itself. Chrome shows no permission warning when it is installed.

**Remote code:** No, I am not using remote code. All of the code and all of the plant lists are in the zip.

**What user data do you collect?** The store counts data that is only used on the user's own computer, so three boxes get a tick even though nothing is sent:

| Box | Tick? | Why |
|---|---|---|
| Website content | **Yes** | Reads the product's name, botanical name and page address when the user presses the button. Used for the card and the report draft, not saved, not sent. |
| Location | **Yes** | The state in the picker (a region). Saved in Chrome on that computer, not sent. It never asks for the device's location. |
| Web history | No | It reads the address of the one page being checked, for the draft. It keeps no list of pages. |
| Personally identifiable information | **Yes** | The report draft ends with "(your name)". If the user types a name there, it goes only into their own email link or clipboard. Not saved, not sent. It never looks for a name on the page. |
| Health, financial, authentication, personal communications, user activity | No | It doesn't look for any of these. |

**Three promises to tick** (all true, see `/privacy`; the dashboard may word them a little differently, so read them there):
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes unrelated to the item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy:** https://bad-seed.vercel.app/privacy (it must open on the live site before submitting)

## Test instructions tab

> No login needed.
> 1. Open https://bad-seed.vercel.app/demo-shop/scotch-broom (a made-up shop). The demo page shows its own card for people without the extension. Press "Close" on it.
> 2. Click Bad Seed in the toolbar, pick California and press "Check this page". The card says Scotch broom is on California's noxious weed list.
> 3. Press "Report this listing" to see the draft. Nothing is sent.
> 4. Try /demo-shop/butterfly-bush with California, then Oregon. The answer changes from advice to law.

## Store pictures

In `docs/screenshots/store/`. Every card is the real extension from the zip above, opened with the toolbar button on the made-up demo shop.

| File | Shows |
|---|---|
| `1-check-the-page.png` | The card on a Scotch broom page |
| `2-your-state-decides.png` | Butterfly bush in California (advice) and Oregon (law) |
| `3-swap-it.png` | "Fix my cart" with native plants |
| `4-report-it.png` | The report draft |
| `5-says-cant-tell.png` | "Can't tell" |

All are 1280x800. To make them again: `ZIP=<zip> BASE=<running build> node e2e/store-pictures.mjs docs/screenshots/store`.
An optional 440x280 tile is in `~/Hackathons/_data/cracklehacks/extension-store/` (not in git).

## What was tested

`e2e/store-check.mjs`, December 23, 2026, Chromium 161 (Playwright's, not Chrome itself). It loads the zip above with nothing changed, in a new profile, and presses the real toolbar button.

| Check | Result |
|---|---|
| Loads with no errors, warnings or permission warnings | Pass |
| Scotch broom, CA: "On California's noxious weed list" | Pass |
| Butterfly bush, OR: "On Oregon's noxious weed list" | Pass |
| Butterfly bush, CA: "advice, not a law" | Pass |
| Tree of heaven, PA: "Banned from sale in Pennsylvania" | Pass |
| English ivy, WA: "Depends on the variety" | Pass |
| Pacific ninebark, CA: "Not on any list I check" | Pass |
| Mystery vine, CA: "Can't tell" | Pass |
| Popup: says it checked the page, links to `/privacy`, remembers a state picked on the card | Pass |
| Popup on a page Chrome protects, and on a page with no plant name: says so | Pass |
| Report draft: names the page, can be edited, the email link follows the edit, copies | Pass |
| "Fix my cart" names native plants | Pass |
| Nothing happens on a page until the button is pressed | Pass |
| The only thing saved is `{"state":"CA"}` (or the state picked) | Pass |
| Network: the popup and the card ask for nothing | Pass |
| The demo shop gets the same requests with and without the extension (a doctored copy that calls the site fails this) | Pass |
| Each permission taken away in turn: the extension stops working | Pass, all three |

Chrome's own network log is compared with a run that has no extension, so a hidden request to my own site would show too. It had one other address, `content-autofill.googleapis.com`. That is Chrome's autofill, which can look at any page with form boxes. The extension doesn't call it.

**Not tested:** Google Chrome itself, real shops with this exact zip, and "Allowed, with rules" (no plant in the demo shop gives it).

Run it again: `ZIP=<zip> BASE=<site> node e2e/store-check.mjs <outdir>`, and once more with `ABLATE=1` for the permissions.

## To submit it (by hand)

1. Wait until the live site has `/privacy` and the new zip. Both links above must open.
2. Pick the Google account that will own the extension. The developer email can't be changed later, and people can see the contact email. Turn on 2-Step Verification for it.
3. The account owner has to be old enough to sign Google's agreement.
4. Open the Chrome Web Store developer dashboard, accept the agreement and pay the one-time fee. It shows the amount before you pay.
5. On the Account page, fill in the publisher name and verify the contact email.
6. Press "Add new item" and upload `bad-seed-0.1.0.zip` (the zip from `/extension` is the same file).
7. Fill in Store listing, Privacy practices and Test instructions from this page. Add the five pictures.
8. Distribution: free, all regions or United States only. "Unlisted" means only people with the link can find it. The review is the same.
9. Press "Submit for review". Untick automatic publishing to choose the day yourself.
