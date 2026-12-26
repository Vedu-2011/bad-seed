#!/bin/sh
# Runs the race test on Netlify's real store, from a throwaway draft deploy (never --prod). Run it from the repo folder:
#   sh scripts/helper-eval/race/run.sh ~/Hackathons/_coord/netlify-preview.sh bad-seed
set -e
WORD=$(openssl rand -hex 16); ENDS=$(node -p 'Date.now() + 3600000')
trap 'rm -f app/api/helper-race/route.ts; rmdir app/api/helper-race 2>/dev/null || true' EXIT
mkdir -p app/api/helper-race
sed -e "s/__WORD__/$WORD/" -e "s/__ENDS__/$ENDS/" scripts/helper-eval/race/route.ts > app/api/helper-race/route.ts
URL=$("$1" "$2" helper-race | tail -1)
node scripts/helper-eval/race/run.mjs "$URL" "$WORD"
