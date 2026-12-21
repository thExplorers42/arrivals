#!/usr/bin/env bash
# Runs on the burst VM: download the BPI 2019 XES, check its MD5 against the 4TU page, summarise it.
set -euo pipefail
cd /work
curl -sSL -o bpi.xes "https://data.4tu.nl/file/35ed7122-966a-484e-a0e1-749b64e3366d/864493d1-3a58-47f6-ad6f-27f95f995828"
ls -l bpi.xes
echo "4eb909242351193a61e1c15b9c3cc814  bpi.xes" | md5sum -c - | tee "$OUT/md5_check.txt"
uv run --with lxml python "$IN/bpi2019_summarise.py" bpi.xes "$OUT"
ls -l "$OUT"
