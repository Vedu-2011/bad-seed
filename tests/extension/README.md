# Extension checks

Run these commands from the app repo. The extension build normally
generates the ignored JSON import used by the content script. On a fresh
checkout, the copy below prepares that import for typechecking.

```sh
npm ci
cp -n public-data/live/bundle.json extension/bundle.json
npm run typecheck -- --incremental false
npm test
```

The tests exercise made-up page signals and the content script's DOM
writes. Tests marked `it.fails` record an existing bug. When a fix makes
one pass, switch it to `it` so the corrected behavior stays covered.

`app-matcher-dev.json` records the app matcher's score using the live
bundle at app commit `52ff586`. The development titles were made up and the
score covers name matching. The app matcher has no held-out result.
