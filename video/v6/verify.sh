#!/bin/zsh
# contact sheet (1 frame per 5 s), loudness, stream facts, and whisper of the final sound. Plays nothing out loud.
cd ~/Hackathons/_data/cracklehacks/video; V=bad-seed-v6-voice.mp4; T=v6/tmp
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -of compact $V
ffmpeg -y -loglevel error -threads 2 -i $V -vf "fps=1/5:start_time=0:round=up,scale=640:-1,tile=5x6:padding=6" -frames:v 1 -q:v 3 bad-seed-v6-contact.jpg &
ffmpeg -hide_banner -nostats -i $V -vn -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|Peak:" &
(ffmpeg -y -loglevel error -i $V -vn -ar 16000 -ac 1 $T/final16.wav && whisper-cli -t 4 -l en -m ~/Hackathons/_data/models/whisper/ggml-large-v3-turbo-q5_0.bin -f $T/final16.wav 2>/dev/null > v6/whisper-final.txt) &
wait; ls -la bad-seed-v6-*
