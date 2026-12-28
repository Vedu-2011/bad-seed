#!/bin/zsh
# LAST STEP of the video: film the home page, check every other screen still looks the same, render. About 5 minutes. No sound, $0.
#   zsh video/v6/finish.sh home   bad-seed-v6-voice     with the home-page scene (the new home page or the current one)
#   zsh video/v6/finish.sh nohome bad-seed-v6-voice     without it
# UPDATE=1  use the new recordings for screens that changed (look at them after). SKIP_BUILD=1  the local build is already right.
# RECHECK=0 don't film the other screens again. Needs port 3055 free.
set -e
H=${0:a:h}; cd $H/../..; D=~/Hackathons/_data/cracklehacks/video/v6; T=$D/tmp; mkdir -p $T $D/recheck
MODE=${1:?home or nohome}; export NAME=${2:-bad-seed-v6-draft-voice} HOME_SCENE=0; [[ $MODE == home ]] && export HOME_SCENE=1
lsof -ti tcp:3055 -sTCP:LISTEN >/dev/null && { echo "port 3055 is busy"; exit 1; }
[[ $SKIP_BUILD == 1 ]] || { npm run build > $T/build.log 2>&1 || { tail -20 $T/build.log; exit 1; } }
python3 $H/check_numbers.py > $D/numbers-check.txt || true; tail -1 $D/numbers-check.txt; grep -q "RESULT PASS" $D/numbers-check.txt || { grep "^BAD" $D/numbers-check.txt; exit 1; }
python3 $H/plan.py
npx next start -p 3055 > $T/server.log 2>&1 &
trap 'lsof -ti tcp:3055 -sTCP:LISTEN | xargs kill 2>/dev/null' EXIT
for i in {1..30}; do curl -sf -o /dev/null localhost:3055/demo-shop && break; sleep 1; done
pids=(); jobs_=(); shoot() { local dir=$1 log=$2; shift 2; CLIPS=$dir node $H/record.mjs "$@" > $T/$log.log 2>&1; }
film() { shoot "$@" & pids+=$!; jobs_+="$*"; }
[[ $MODE == home ]] && film clips rec-home x-home
if [[ $RECHECK != 0 ]]; then film recheck rec1 b-shop; film recheck rec2 d-fix c-advice; film recheck rec3 h-audit f-canttell; film recheck rec4 e-report i-lists j-popup; fi
# On a very busy Mac a recording can time out. Wait for all of them, then film each failed one again by itself, once.
again=(); for (( i = 1; i <= $#pids; i++ )); do wait $pids[$i] || again+=$jobs_[$i]; done
for j in $again; do echo "filming again, alone: $j"; shoot ${=j} || { echo "still fails:"; tail -8 $T/${${=j}[2]}.log; exit 1; }; done
if [[ $RECHECK != 0 ]]; then
  ALL=(b-shop c-advice d-fix e-report f-canttell h-audit i-lists j-popup); pids=(); for s in $ALL; do python3 $H/compare.py $s > $T/cmp-$s.txt & pids+=$!; done
  for p in $pids; do wait $p || true; done; cat $T/cmp-*.txt
  CH=(); for s in $ALL; do grep -q SAME $T/cmp-$s.txt || CH+=$s; done
  if (( $#CH )); then
    [[ $UPDATE == 1 ]] || { echo "STOPPED: these screens changed: $CH. Look at $D/recheck, then run again with UPDATE=1."; exit 1; }
    for s in $CH; do cp $D/recheck/$s.mp4 $D/clips/$s.mp4; done; echo "swapped in: $CH"
  fi
fi
python3 $H/compose.py; zsh $H/verify.sh $NAME
python3 - <<P
import json; p=json.load(open("$D/plan.json")); f=lambda t:f"{int(t//60)}:{t%60:04.1f}"
print("HOME PAGE ON SCREEN:",[f(s["start"])+" to "+f(s["end"]) for s in p["scenes"] if s["id"]=="x-home"] or "never")
P
