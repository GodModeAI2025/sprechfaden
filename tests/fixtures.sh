#!/bin/zsh
# Run from the repository root. Speech stays local. No downloads.
set -eu
mkdir -p .work/tmp
export TMPDIR="$PWD/.work/tmp"
say -v Anna -r 152 -o .work/probe.aiff 'Guten Morgen. Wir haben heute eine wichtige Besprechung. [[slnc 1300]] Wir treffen uns morgen um zehn Uhr im Garten. [[slnc 800]] Vielen Dank und auf Wiedersehen.'
ffmpeg -loglevel error -y -i .work/probe.aiff -ar 16000 -ac 1 .work/probe.wav
ffmpeg -loglevel error -y -i .work/probe.wav -filter_complex "[0:a]asplit=2[l][r];[l]volume=0:enable='gte(t,5)'[a];[r]volume=0:enable='lt(t,5)'[b];[a][b]join=inputs=2:channel_layout=stereo[out]" -map '[out]' .work/stereo.wav
say -v Samantha -r 150 -o .work/english.aiff 'Good morning. Welcome to our meeting. We will meet on Friday at ten.'
ffmpeg -y -loglevel error -i .work/english.aiff -ac 1 -ar 16000 .work/english.wav
