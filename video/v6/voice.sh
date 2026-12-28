#!/bin/zsh
# Cuts his real takes (last take of each line) into one wav per line. Only: trim, gentle rumble/noise cleanup, same loudness. No AI voice.
V=~/Hackathons/_coord/voice-dec23; cd ~/Hackathons/_data/cracklehacks/video/v6; mkdir -p voice
cut() { # n file from to
  local af="highpass=f=70,afftdn=nr=8:nf=-52"
  ffmpeg -y -loglevel error -ss $3 -to $4 -i $V/$2 -ac 1 -ar 48000 -af "$af" voice/raw-$1.wav
  local I=$(ffmpeg -hide_banner -i voice/raw-$1.wav -af "apad=pad_dur=1,ebur128" -f null - 2>&1 | grep "I:" | tail -1 | awk '{print $2}')
  local g=$(( -18.0 - I ))
  ffmpeg -y -loglevel error -i voice/raw-$1.wav -af "volume=${g}dB,alimiter=limit=0.8:level=false,afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse" -ac 1 -ar 48000 -c:a pcm_s16le voice/$1.wav
  rm voice/raw-$1.wav; echo "$1 I=$I gain=$g"
}
B=bad-seed.m4a
cut 01 bad-seed-line01-redo.m4a $1 $2
cut 02 $B 7.40 9.06;   cut 03 $B 9.68 13.52;  cut 04 $B 14.02 14.98; cut 05 $B 15.48 18.96
cut 06 $B 19.61 22.24; cut 07 $B 22.64 24.36; cut 08 $B 24.92 30.62; cut 09 $B 31.10 33.17
cut 10 $B 37.71 43.42; cut 11 $B 43.90 45.58; cut 12 $B 53.74 60.24; cut 13 $B 68.03 76.22
cut 14 $B 76.80 78.36; cut 15 $B 78.80 83.42; cut 16 $B 84.68 86.34; cut 18 $B 95.51 96.72
cut 22 $B 115.03 118.46; cut 23 $B 119.07 126.75; cut 24 $B 126.88 132.57; cut 25 $B 133.46 142.30
cut 27 $B 146.29 148.60; cut 28 $B 149.22 153.02; cut 29 bad-seed-line29-redo.m4a $3 $4; cut 30 $B 156.99 159.70
